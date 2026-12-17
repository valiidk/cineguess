/**
 * Datenladen. Die großen JSON-Dateien werden erst beim Start eines Spiels
 * geladen (nicht auf der Startseite) und danach im Speicher gehalten.
 *
 * Reihenfolge: zuerst die echten Daten aus dem Fetch-Skript (packs.json,
 * movies.json, actors.json). Fehlen sie, nimmt die App die kleinen
 * Seed-Dateien (seed-packs.json, seed-movies.json, seed-actors.json).
 */

const BASE = `${import.meta.env?.BASE_URL ?? '/'}data/`;
const cache = new Map();

/** Lädt eine JSON-Datei; liefert null, wenn sie fehlt oder kein JSON ist. */
async function tryFetchJSON(file) {
  try {
    const res = await fetch(BASE + file, { cache: 'no-cache' });
    if (!res.ok) return null;
    // Der Vite-Dev-Server liefert für fehlende Dateien index.html: das fängt JSON.parse ab.
    return JSON.parse(await res.text());
  } catch {
    return null;
  }
}

/** Einmal laden, danach aus dem Cache. */
function once(key, loader) {
  if (!cache.has(key)) {
    cache.set(
      key,
      loader().catch((err) => {
        cache.delete(key);
        throw err;
      })
    );
  }
  return cache.get(key);
}

/** packs.json (oder Seed-Version). Enthält auch die Namen der Daten-Dateien. */
export function loadPacks() {
  return once('packs', async () => {
    const real = await tryFetchJSON('packs.json');
    if (real?.packs?.length) return real;
    const seed = await tryFetchJSON('seed-packs.json');
    if (!seed) throw new Error('No pack data found');
    return seed;
  });
}

/** Filme (alle, für Suche und Spiele). */
export function loadMovies() {
  return once('movies', async () => {
    const packs = await loadPacks();
    const data = await tryFetchJSON(packs.files?.movies || 'seed-movies.json');
    if (!data?.movies) throw new Error('No movie data found');
    data.byId = new Map(data.movies.map((m) => [m.id, m]));
    return data;
  });
}

/** Schauspieler (alle, für Suche und "Wer bin ich?"). */
export function loadActors() {
  return once('actors', async () => {
    const packs = await loadPacks();
    const data = await tryFetchJSON(packs.files?.actors || 'seed-actors.json');
    if (!data?.actors) throw new Error('No actor data found');
    data.byId = new Map(data.actors.map((a) => [a.id, a]));
    return data;
  });
}

/**
 * Szenenbilder pro Film (nur für das Spiel "Filmszenen") plus die Bewertung
 * aus analyze-stills (info). Fehlt die Datei (z. B. bei den Demo-Daten),
 * sind beide Objekte leer.
 */
export function loadStills() {
  return once('stills', async () => {
    const packs = await loadPacks();
    const data = await tryFetchJSON(packs.files?.stills || 'stills.json');
    return { stills: data?.stills || {}, info: data?.info || {} };
  });
}

/**
 * Besetzungslisten (bis zu 20 Namen pro Film) für das Spiel "Verbindung".
 * Fehlt credits.json, kommt ein leeres Objekt zurück (dann zählen die
 * Darsteller aus movies.json).
 */
export function loadCredits() {
  return once('credits', async () => {
    const packs = await loadPacks();
    const data = await tryFetchJSON(packs.files?.credits || 'credits.json');
    return data?.cast || {};
  });
}

/**
 * Baut eine Bild-URL fürs TMDB-Image-CDN. Die Daten speichern nur den Pfad
 * ("/abc.jpg"), um die Dateien klein zu halten. Volle URLs bleiben unverändert.
 * @param {string|null} path
 * @param {string} size z. B. "w185", "w342", "w92"
 */
export function imageUrl(path, size = 'w185') {
  if (!path) return null;
  if (/^https?:/.test(path)) return path;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}
