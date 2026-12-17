/**
 * "Wer bin ich?": Filme des geheimen Stars als Hinweise.
 * Nach jedem Fehlversuch wird ein weiterer Film aufgedeckt, zuerst eher
 * unbekannte, die bekanntesten zuletzt.
 */
import { normalize } from './format.js';

/**
 * @param {{name:string, topMovies?:object[]}} actor
 * @param {object[]} movies alle Filme aus movies.json
 * @param {Map<number, Set<string>>} castIndex Film-ID → Besetzung (normalisierte Namen)
 * @param {number} max höchstens so viele Filme
 * @returns {object[]} Filme (aus movies.json) in Aufdeck-Reihenfolge
 */
export function actorFilms(actor, movies, castIndex, max) {
  const name = normalize(actor?.name || '');
  const found = movies.filter((m) => castIndex.get(m.id)?.has(name));
  // Die bekanntesten max Filme nehmen, dann von unbekannt nach bekannt ordnen
  found.sort((a, b) => (b.votes || 0) - (a.votes || 0));
  const list = found.slice(0, max).reverse();
  if (list.length) return list;
  // Notlösung: Titel aus den Schauspielerdaten (ohne Poster)
  return (actor?.topMovies || []).slice(0, max).reverse().map((title, i) => ({ id: `top-${i}`, title, posterUrl: null }));
}
