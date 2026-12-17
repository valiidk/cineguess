/**
 * Logik für das Spiel "Verbindung": Gezeigt werden 2, 3 oder 4 Stars, gesucht
 * ist ein Film, in dem alle mitspielen. Jeder passende Film zählt.
 *
 * Die Besetzung eines Films kommt aus credits.json (bis zu 20 Namen pro Film,
 * npm run fetch-credits). Fehlt die Datei, zählen Hauptdarsteller und
 * Nebenrollen aus movies.json.
 */
import { normalize } from './format.js';
import { shuffle } from './random.js';

/** Level = Anzahl gezeigter Stars. */
export const LEVELS = [2, 3, 4];

/** Versuche pro Runde. Nach jedem Fehlversuch kommt ein Hinweis dazu. */
export const MAX_GUESSES = 5;

/** Besetzung eines Films als Menge normalisierter Namen. */
export function castOf(movie, credits) {
  const list = credits?.[movie.id];
  const names = list?.length ? list : [movie.leadActor?.name, ...(movie.supportingCast || []).map((p) => p?.name)];
  return new Set(names.filter(Boolean).map(normalize));
}

/** Map Film-ID → Besetzung, für die Prüfung beliebiger Filme. */
export function buildCastIndex(movies, credits) {
  return new Map(movies.map((m) => [m.id, castOf(m, credits)]));
}

/** Filme, aus denen sich ein Rätsel mit n Stars bauen lässt (mit Fotos aus movies.json). */
export function eligibleFor(pool, byId, n) {
  return pool.filter((id) => {
    const m = byId.get(id);
    return m?.leadActor?.name && (m.supportingCast || []).filter((p) => p?.name).length >= n - 1;
  });
}

/** Hauptdarsteller plus n-1 zufällige Nebenrollen, in zufälliger Reihenfolge. */
export function pickActors(movie, n, rng = Math.random) {
  const support = (movie.supportingCast || []).filter((p) => p?.name);
  return shuffle([movie.leadActor, ...shuffle(support, rng).slice(0, n - 1)], rng);
}

/** Welche der Stars spielen in dem Film mit? (Array von true/false) */
export function whoIsIn(cast, actors) {
  return actors.map((a) => cast.has(normalize(a.name)));
}

/** Alle Filme, in denen alle Stars mitspielen. */
export function solutions(castIndex, actors) {
  const ids = [];
  for (const [id, cast] of castIndex) if (whoIsIn(cast, actors).every(Boolean)) ids.push(id);
  return ids;
}
