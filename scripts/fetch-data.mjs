/**
 * Holt Filme und Schauspieler von der TMDB-API und schreibt:
 *   public/data/movies.json  – ca. 1500 Filme (vote_count > 2000, Pakete aufgefüllt)
 *   public/data/actors.json  – ca. 400 Schauspieler
 *   public/data/stills.json  – Szenenbilder pro Film (für das Spiel "Filmszenen")
 *   public/data/packs.json   – Paket-Definitionen inkl. fertiger ID-Listen
 *
 * Aufruf:  npm run fetch-data
 *          npm run fetch-data -- --imdb   (rechnet IMDb-Bewertungen in die Top 500 ein)
 *
 * Der API-Key kommt aus .env (TMDB_API_KEY). Unterstützt werden der v3-Key
 * und das v4-Lese-Token ("eyJ…"). Der Key wird nie ausgegeben.
 *
 * IMDb-Daten (optional): offizielle Datasets von datasets.imdbws.com,
 * nur für private, nicht-kommerzielle Nutzung.
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { createGunzip } from 'node:zlib';
import { Readable } from 'node:stream';
import { createInterface } from 'node:readline';
import { computePacks, packReport, MOVIE_PACKS, movieMatches } from './lib/packRules.mjs';
import { requireKey, createApi, mapLimit, pickStills } from './lib/tmdb.mjs';

// ------------------------------------------------------------------ Konfiguration
const TARGET_MOVIES = 1500;
const MIN_VOTES = 2000; // vote_count > 2000
const TOPUP_MIN_VOTES = [1000, 500, 300]; // zum Auffüllen kleiner Pakete
const MIN_PACK = 100;
const TARGET_ACTORS = 400;
const ACTOR_CANDIDATES = 650;
const CONCURRENCY = 8;
const IMDB_URL = process.env.IMDB_RATINGS_URL || 'https://datasets.imdbws.com/title.ratings.tsv.gz';
const USE_IMDB = process.argv.includes('--imdb');
const OUT = new URL('../public/data/', import.meta.url);

// ------------------------------------------------------------------ Hilfen
const log = (...a) => console.log(...a);
const api = createApi(await requireKey());

const yearOf = (date) => (date && /^\d{4}/.test(date) ? Number(date.slice(0, 4)) : null);

// ------------------------------------------------------------------ 1. Genres (de/en)
log('1/6 Genres …');
const [genEn, genDe] = await Promise.all([api('/genre/movie/list', { language: 'en-US' }), api('/genre/movie/list', { language: 'de-DE' })]);
const genres = {};
for (const g of genEn.genres) genres[g.id] = { en: g.name, de: genDe.genres.find((x) => x.id === g.id)?.name || g.name };

// ------------------------------------------------------------------ 2. Filmliste
log(`2/6 Filmliste (vote_count > ${MIN_VOTES}) …`);
/** id → Kurzinfo aus /discover (für die Vorab-Paketzählung) */
const listed = new Map();

async function discover(params, maxNew, maxPages = 500) {
  let added = 0;
  for (let page = 1; page <= maxPages && added < maxNew; page++) {
    const res = await api('/discover/movie', {
      sort_by: 'vote_count.desc',
      include_adult: 'false',
      include_video: 'false',
      language: 'en-US',
      page,
      ...params,
    });
    if (!res?.results?.length) break;
    for (const r of res.results) {
      if (listed.has(r.id) || added >= maxNew) continue;
      listed.set(r.id, { id: r.id, genres: r.genre_ids || [], year: yearOf(r.release_date) });
      added++;
    }
    if (page >= res.total_pages) break;
  }
  return added;
}

await discover({ 'vote_count.gte': MIN_VOTES + 1 }, TARGET_MOVIES);
log(`  ${listed.size} Filme`);

// ------------------------------------------------------------------ 3. Kleine Pakete auffüllen
log(`3/6 Pakete auf mindestens ${MIN_PACK} Filme auffüllen …`);
for (const p of MOVIE_PACKS) {
  if (!p.discover) continue;
  const count = () => [...listed.values()].filter((m) => movieMatches(p.filter, m)).length;
  for (const minVotes of TOPUP_MIN_VOTES) {
    const have = count();
    if (have >= MIN_PACK) break;
    const added = await discover({ ...p.discover, 'vote_count.gte': minVotes }, MIN_PACK - have, 20);
    log(`  ${p.id}: ${have} → ${count()} (+${added}, vote_count ≥ ${minVotes})`);
  }
}

// ------------------------------------------------------------------ 4. Filmdetails
log(`4/6 Details für ${listed.size} Filme …`);

/** US-Altersfreigabe (Kinostart bevorzugt). */
function usCertification(releaseDates) {
  const us = releaseDates?.results?.find((r) => r.iso_3166_1 === 'US');
  if (!us) return null;
  const sorted = us.release_dates.filter((d) => d.certification).sort((a, b) => (a.type === 3 ? -1 : b.type === 3 ? 1 : 0));
  return sorted[0]?.certification || null;
}

/** Deutsche Übersetzung (bevorzugt de-DE, sonst de-AT/de-CH). */
function germanTranslation(translations) {
  const list = translations?.translations?.filter((t) => t.iso_639_1 === 'de') || [];
  return (list.find((t) => t.iso_3166_1 === 'DE') || list[0])?.data || {};
}

const person = (p) => (p ? { name: p.name, photoUrl: p.profile_path || null } : null);
const castIndex = new Map(); // Schauspieler-ID → Gewicht (für die Auswahl der Stars)

const details = await mapLimit(
  [...listed.keys()],
  CONCURRENCY,
  async (id) => {
    const d = await api(`/movie/${id}`, {
      language: 'en-US',
      append_to_response: 'credits,keywords,release_dates,translations,images',
      include_image_language: 'null', // nur Bilder ohne Text = echte Szenenbilder
    });
    if (!d) return null;
    const de = germanTranslation(d.translations);
    const cast = (d.credits?.cast || []).slice().sort((a, b) => a.order - b.order);
    const director = (d.credits?.crew || []).find((c) => c.job === 'Director');
    const studio = (d.production_companies || []).find((c) => c.logo_path) || d.production_companies?.[0];
    cast.slice(0, 6).forEach((c, i) => {
      const w = (d.vote_count || 0) * (i === 0 ? 1.4 : 1);
      castIndex.set(c.id, (castIndex.get(c.id) || 0) + w);
    });
    return {
      movie: {
        id: d.id,
        title: { en: d.title, de: de.title || '' },
        originalTitle: d.original_title,
        year: yearOf(d.release_date),
        genres: (d.genres || []).map((g) => g.id),
        boxOffice: d.revenue || 0,
        rated: usCertification(d.release_dates),
        score: Math.round((d.vote_average || 0) * 10),
        votes: d.vote_count || 0,
        studio: studio ? { name: studio.name, logoUrl: studio.logo_path || null } : null,
        director: person(director),
        leadActor: person(cast[0]),
        supportingCast: cast.slice(1, 5).map(person),
        posterUrl: d.poster_path || null,
        tagline: { en: d.tagline || '', de: de.tagline || '' },
        // TMDB liefert Keywords nur auf Englisch; die App fällt auf Englisch zurück.
        keywords: { en: (d.keywords?.keywords || []).slice(0, 8).map((k) => k.name) },
      },
      stills: pickStills(d.images),
      imdbId: d.imdb_id || null,
      rating: d.vote_average || 0,
    };
  },
  'Filme'
);
const movieRows = details.filter(Boolean);
const movies = movieRows.map((r) => r.movie);

// ------------------------------------------------------------------ 5. Schauspieler
log('5/6 Schauspieler …');
const candidates = [...castIndex.entries()].sort((a, b) => b[1] - a[1]).slice(0, ACTOR_CANDIDATES).map(([id, w]) => ({ id, w }));

const dnEn = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
const dnDe = new Intl.DisplayNames(['de'], { type: 'region', fallback: 'none' });
const COUNTRY = buildCountryLookup();

/** Ländername (englisch, aus place_of_birth) → ISO-Code. */
function buildCountryLookup() {
  const map = new Map();
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const a of A)
    for (const b of A) {
      const code = a + b;
      const name = dnEn.of(code);
      if (name) map.set(name.toLowerCase(), code);
    }
  const alias = {
    usa: 'US', 'u.s.a.': 'US', 'u.s.': 'US', us: 'US', 'united states of america': 'US', america: 'US',
    uk: 'GB', 'u.k.': 'GB', england: 'GB', scotland: 'GB', wales: 'GB', 'northern ireland': 'GB', 'great britain': 'GB', britain: 'GB',
    'west germany': 'DE', 'east germany': 'DE', 'federal republic of germany': 'DE', deutschland: 'DE',
    ussr: 'RU', 'soviet union': 'RU', 'russian federation': 'RU', 'russian sfsr': 'RU',
    'south korea': 'KR', 'republic of korea': 'KR', korea: 'KR', 'people\'s republic of china': 'CN', 'prc': 'CN',
    'hong kong': 'HK', 'british hong kong': 'HK', 'british crown colony of hong kong': 'HK', czechoslovakia: 'CZ',
    'czech republic': 'CZ', yugoslavia: 'RS', 'irish free state': 'IE', 'the netherlands': 'NL', holland: 'NL',
    'mandatory palestine': 'IL', 'british india': 'IN', 'federation of malaya': 'MY', 'ivory coast': 'CI', 'puerto rico': 'PR',
  };
  for (const [k, v] of Object.entries(alias)) map.set(k, v);
  return map;
}

function countryFromBirthplace(place) {
  if (!place) return null;
  const parts = place.split(',').map((s) => s.trim().replace(/[.\s]+$/, '').replace(/^\[|\]$/g, ''));
  for (let i = parts.length - 1; i >= 0; i--) {
    const code = COUNTRY.get(parts[i].toLowerCase());
    if (code) return code;
  }
  return null;
}

const actorRows = await mapLimit(
  candidates,
  CONCURRENCY,
  async ({ id, w }) => {
    const [p, de] = await Promise.all([
      api(`/person/${id}`, { language: 'en-US', append_to_response: 'movie_credits' }),
      api(`/person/${id}/movie_credits`, { language: 'de-DE' }),
    ]);
    if (!p || p.known_for_department !== 'Acting') return null;
    const birthYear = yearOf(p.birthday);
    if (!birthYear) return null;
    const credits = (p.movie_credits?.cast || []).filter((c) => c.release_date && !c.genre_ids?.includes(99) && !c.genre_ids?.includes(10770));
    if (!credits.length) return null;
    const deTitles = new Map((de?.cast || []).map((c) => [c.id, c.title]));
    const genreCount = new Map();
    for (const c of credits.filter((c) => (c.vote_count || 0) >= 50)) for (const g of c.genre_ids || []) genreCount.set(g, (genreCount.get(g) || 0) + 1);
    const top = credits.slice().sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0)).slice(0, 3);
    const code = countryFromBirthplace(p.place_of_birth);
    return {
      weight: w,
      actor: {
        id: p.id,
        name: p.name,
        photoUrl: p.profile_path || null,
        gender: p.gender === 1 ? 'f' : p.gender === 2 ? 'm' : 'x',
        birthYear,
        nationality: code ? { code, en: dnEn.of(code), de: dnDe.of(code) || dnEn.of(code) } : null,
        debutYear: Math.min(...credits.map((c) => yearOf(c.release_date)).filter(Boolean)),
        movieCount: credits.length,
        knownGenres: [...genreCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g),
        topMovies: top.map((c) => ({ en: c.title, de: deTitles.get(c.id) || c.title })),
        popularity: Math.round((p.popularity || 0) * 10) / 10,
      },
    };
  },
  'Schauspieler'
);
const actors = actorRows
  .filter(Boolean)
  .sort((a, b) => b.weight - a.weight)
  .slice(0, TARGET_ACTORS)
  .map((r) => r.actor);

// ------------------------------------------------------------------ 6. IMDb (optional) und Pakete
let ratingOf = (m) => m.score;
let imdbUsed = false;
if (USE_IMDB) {
  log('6/6 IMDb-Bewertungen laden (datasets.imdbws.com, nicht-kommerziell) …');
  try {
    const wanted = new Map(movieRows.filter((r) => r.imdbId).map((r) => [r.imdbId, r]));
    const res = await fetch(IMDB_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const lines = createInterface({ input: Readable.fromWeb(res.body).pipe(createGunzip()) });
    let hits = 0;
    for await (const line of lines) {
      const tab = line.indexOf('\t');
      const row = wanted.get(line.slice(0, tab));
      if (!row) continue;
      const [, avg] = line.split('\t');
      row.imdbRating = Number(avg);
      hits++;
    }
    const tmdbRating = new Map(movieRows.map((r) => [r.movie.id, r.imdbRating ? (r.rating + r.imdbRating) / 2 : r.rating]));
    ratingOf = (m) => tmdbRating.get(m.id) ?? m.score / 10;
    imdbUsed = hits > 0;
    log(`  IMDb-Bewertungen für ${hits} Filme eingerechnet`);
  } catch (err) {
    log(`  IMDb nicht verfügbar (${err.message}), Top 500 nutzt nur TMDB.`);
  }
} else {
  // Genauere Sortierung als der gerundete Score
  const exact = new Map(movieRows.map((r) => [r.movie.id, r.rating]));
  ratingOf = (m) => exact.get(m.id) ?? m.score / 10;
  log('6/6 Pakete berechnen (Top 500 nach TMDB-Bewertung) …');
}

const packs = computePacks(movies, actors, { ratingOf, imdb: imdbUsed });

await mkdir(OUT, { recursive: true });
const generatedAt = new Date().toISOString();
await writeFile(new URL('movies.json', OUT), JSON.stringify({ source: 'tmdb', generatedAt, genres, movies }));
await writeFile(new URL('actors.json', OUT), JSON.stringify({ source: 'tmdb', generatedAt, genres, actors }));
const stills = Object.fromEntries(movieRows.filter((r) => r.stills.length).map((r) => [r.movie.id, r.stills]));
await writeFile(new URL('stills.json', OUT), JSON.stringify({ source: 'tmdb', generatedAt, stills }));
await writeFile(
  new URL('packs.json', OUT),
  JSON.stringify({ source: 'tmdb', generatedAt, files: { movies: 'movies.json', actors: 'actors.json', stills: 'stills.json' }, packs })
);

log(`\nFertig: ${movies.length} Filme (${Object.keys(stills).length} mit Szenenbildern), ${actors.length} Schauspieler\n${packReport(packs)}`);
const small = packs.filter((p) => p.type === 'movie' && p.ids.length < MIN_PACK);
if (small.length) log(`\nHinweis: unter ${MIN_PACK} Filmen: ${small.map((p) => p.id).join(', ')}`);
