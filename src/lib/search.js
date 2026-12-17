/**
 * Suche über ALLE Einträge (unabhängig vom gewählten Paket).
 * Findet Filme über Originaltitel und lokalisierte Titel (de/en),
 * Schauspieler über den Namen.
 */
import { normalize } from './format.js';

/** Baut einen Suchindex: pro Eintrag eine Liste normalisierter Suchtexte. */
export function buildIndex(items, textsOf) {
  return items.map((item) => ({ item, texts: [...new Set(textsOf(item).filter(Boolean).map(normalize))] }));
}

/** Suchtexte eines Films. */
export function movieTexts(m) {
  return [m.title?.en, m.title?.de, m.originalTitle];
}

/** Suchtexte eines Schauspielers. */
export function actorTexts(a) {
  return [a.name];
}

/**
 * Sucht im Index. Treffer am Wortanfang/Titelanfang zuerst.
 * @param {Array} index aus buildIndex
 * @param {string} query Eingabe
 * @param {{limit?: number, exclude?: Set}} [opts]
 */
export function search(index, query, { limit = 8, exclude = new Set() } = {}) {
  const q = normalize(query);
  if (!q) return [];
  const scored = [];
  for (const entry of index) {
    if (exclude.has(entry.item.id)) continue;
    let best = -1;
    for (const text of entry.texts) {
      if (text === q) best = Math.max(best, 3);
      else if (text.startsWith(q)) best = Math.max(best, 2);
      else if (text.includes(' ' + q)) best = Math.max(best, 1);
      else if (text.includes(q)) best = Math.max(best, 0);
    }
    if (best >= 0) scored.push({ entry, best });
  }
  scored.sort((a, b) => b.best - a.best || (b.entry.item.votes || b.entry.item.popularity || 0) - (a.entry.item.votes || a.entry.item.popularity || 0));
  return scored.slice(0, limit).map((s) => s.entry.item);
}
