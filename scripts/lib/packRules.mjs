/**
 * Paket-Definitionen und Berechnung der Mitgliedschaft (ID-Listen).
 *
 * Wird vom Fetch-Skript (echte TMDB-Daten) und von build-seed.mjs
 * (Demo-Daten) benutzt. Der Browser filtert nichts selbst: er bekommt in
 * packs.json pro Paket die fertige ID-Liste.
 *
 * Felder pro Paket in packs.json:
 *   { id, nameKey, descKey, icon, type: "movie" | "actor", filter, ids }
 * `filter` beschreibt die Regel (zur Dokumentation), `ids` ist das Ergebnis.
 */

/** TMDB-Genre-IDs */
export const G = {
  action: 28, adventure: 12, animation: 16, comedy: 35, crime: 80, documentary: 99, drama: 18,
  family: 10751, fantasy: 14, history: 36, horror: 27, music: 10402, mystery: 9648, romance: 10749,
  scifi: 878, tv: 10770, thriller: 53, war: 10752, western: 37,
};

/**
 * Filmpakete. `discover` sind Zusatzparameter für /discover/movie, mit denen
 * das Fetch-Skript Pakete auffüllt, die sonst unter 100 Filmen blieben.
 */
export const MOVIE_PACKS = [
  { id: 'top500', icon: 'trophy', filter: { rule: 'topRated', minVotes: 5000, limit: 500 } },
  { id: 'blockbusters', icon: 'banknote', filter: { rule: 'topBoxOffice', limit: 250 } },
  { id: 'action', icon: 'swords', filter: { rule: 'genres', all: [G.action] }, discover: { with_genres: `${G.action}` } },
  { id: 'romcom', icon: 'heart-handshake', filter: { rule: 'genres', all: [G.romance, G.comedy] }, discover: { with_genres: `${G.romance},${G.comedy}` } },
  { id: 'thriller', icon: 'eye', filter: { rule: 'genres', all: [G.thriller] }, discover: { with_genres: `${G.thriller}` } },
  { id: 'horror', icon: 'ghost', filter: { rule: 'genres', all: [G.horror] }, discover: { with_genres: `${G.horror}` } },
  { id: 'scifi', icon: 'rocket', filter: { rule: 'genres', all: [G.scifi] }, discover: { with_genres: `${G.scifi}` } },
  { id: 'family', icon: 'sparkles', filter: { rule: 'genres', any: [G.animation, G.family] }, discover: { with_genres: `${G.animation}|${G.family}` } },
  { id: 'comedy', icon: 'popcorn', filter: { rule: 'genres', all: [G.comedy] }, discover: { with_genres: `${G.comedy}` } },
  { id: 'drama', icon: 'drama', filter: { rule: 'genres', all: [G.drama] }, discover: { with_genres: `${G.drama}` } },
  { id: 'classics', icon: 'film', filter: { rule: 'years', max: 1989 }, discover: { 'primary_release_date.lte': '1989-12-31' } },
  { id: '2000s', icon: 'disc-3', filter: { rule: 'years', min: 2000, max: 2009 }, discover: { 'primary_release_date.gte': '2000-01-01', 'primary_release_date.lte': '2009-12-31' } },
  { id: '2010s', icon: 'tv', filter: { rule: 'years', min: 2010, max: 2019 }, discover: { 'primary_release_date.gte': '2010-01-01', 'primary_release_date.lte': '2019-12-31' } },
  { id: '2020s', icon: 'smartphone', filter: { rule: 'years', min: 2020 }, discover: { 'primary_release_date.gte': '2020-01-01' } },
  { id: 'all', icon: 'library', filter: { rule: 'all' } },
];

/** Schauspieler-Pakete für "Wer bin ich?". */
export const ACTOR_PACKS = [
  { id: 'actors-top150', icon: 'crown', filter: { rule: 'topPopular', limit: 150 } },
  { id: 'actors-legends', icon: 'star', filter: { rule: 'born', max: 1959 } },
  { id: 'actors-current', icon: 'users-round', filter: { rule: 'born', min: 1981 } },
  { id: 'actors-all', icon: 'users', filter: { rule: 'all' } },
];

/** Prüft, ob ein Film zu einer Genre-/Jahres-Regel passt. */
export function movieMatches(filter, m) {
  switch (filter.rule) {
    case 'all':
      return true;
    case 'genres': {
      const g = m.genres || [];
      if (filter.all && !filter.all.every((x) => g.includes(x))) return false;
      if (filter.any && !filter.any.some((x) => g.includes(x))) return false;
      return true;
    }
    case 'years':
      if (!Number.isFinite(m.year)) return false;
      return (filter.min == null || m.year >= filter.min) && (filter.max == null || m.year <= filter.max);
    default:
      return false;
  }
}

/**
 * Berechnet alle Pakete.
 * @param {Array} movies Filme im App-Format
 * @param {Array} actors Schauspieler im App-Format
 * @param {object} [opts]
 * @param {(m) => number} [opts.ratingOf] Bewertung für die Top 500 (Standard: score)
 * @param {boolean} [opts.imdb] IMDb-Bewertung eingerechnet → anderer Paketname
 */
export function computePacks(movies, actors, { ratingOf = (m) => m.score, imdb = false } = {}) {
  const movieList = MOVIE_PACKS.map((p) => {
    let ids;
    const f = p.filter;
    if (f.rule === 'topRated') {
      ids = movies
        .filter((m) => (m.votes ?? 0) >= f.minVotes)
        .sort((a, b) => ratingOf(b) - ratingOf(a) || (b.votes ?? 0) - (a.votes ?? 0))
        .slice(0, f.limit)
        .map((m) => m.id);
    } else if (f.rule === 'topBoxOffice') {
      ids = movies
        .filter((m) => m.boxOffice > 0)
        .sort((a, b) => b.boxOffice - a.boxOffice)
        .slice(0, f.limit)
        .map((m) => m.id);
    } else {
      ids = movies.filter((m) => movieMatches(f, m)).map((m) => m.id);
    }
    const key = p.id === 'top500' && imdb ? 'top500imdb' : p.id;
    return pack(p, 'movie', key, ids);
  });

  const actorList = ACTOR_PACKS.map((p) => {
    const f = p.filter;
    let ids;
    if (f.rule === 'topPopular') {
      ids = actors
        .slice()
        .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
        .slice(0, f.limit)
        .map((a) => a.id);
    } else if (f.rule === 'born') {
      ids = actors
        .filter((a) => Number.isFinite(a.birthYear) && (f.min == null || a.birthYear >= f.min) && (f.max == null || a.birthYear <= f.max))
        .map((a) => a.id);
    } else ids = actors.map((a) => a.id);
    return pack(p, 'actor', p.id, ids);
  });

  return [...movieList, ...actorList];
}

function pack(def, type, key, ids) {
  return {
    id: def.id,
    nameKey: `packs.${key}.name`,
    descKey: `packs.${key}.desc`,
    icon: def.icon,
    type,
    filter: def.filter,
    ids,
  };
}

/** Kurzer Bericht: Anzahl pro Paket. */
export function packReport(packs) {
  return packs.map((p) => `${p.type === 'movie' ? '🎬' : '🎭'} ${p.id.padEnd(16)} ${String(p.ids.length).padStart(5)}`).join('\n');
}
