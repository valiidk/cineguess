/**
 * Paket-Logik im Browser: Auswahl speichern, Pool bilden, nächsten Film ziehen.
 *
 * Der Browser filtert nichts selbst: packs.json enthält pro Paket bereits die
 * fertige ID-Liste (vom Fetch-Skript berechnet). Hier werden nur Listen
 * vereinigt und die Rotation ("jeder Film einmal, dann von vorn") verwaltet.
 */
import { readJSON, writeJSON, KEYS } from './storage.js';

/** Mindestgröße, ab der ein Paket wählbar ist (kleinere werden ausgegraut). */
export const MIN_PACK_SIZE = 10;

/** Standardpakete beim allerersten Start. */
export const DEFAULT_PACKS = { movie: ['all'], actor: ['actors-all'] };

/** Eindeutiger Schlüssel für eine Paket-Kombination (Reihenfolge egal). */
export function selectionKey(ids) {
  return [...new Set(ids)].sort().join('+');
}

/** Ist das Paket wählbar? */
export function isSelectable(pack) {
  return (pack.ids?.length ?? 0) >= MIN_PACK_SIZE;
}

/**
 * Vereinigt die ID-Listen der gewählten Pakete (ohne Duplikate).
 * @param {Array} packs alle Pakete aus packs.json
 * @param {string[]} selected gewählte Paket-IDs
 */
export function poolFor(packs, selected) {
  const set = new Set();
  for (const id of selected) {
    const pack = packs.find((p) => p.id === id);
    if (pack) pack.ids.forEach((x) => set.add(x));
  }
  return [...set];
}

/**
 * Zieht die nächste ID aus dem Pool, ohne Wiederholung, bis alle gespielt sind.
 * Reine Funktion: gibt die neue "played"-Liste zurück, statt sie zu speichern.
 * @param {Array} pool alle möglichen IDs
 * @param {Array} played bereits gespielte IDs (in diesem Paket/dieser Kombination)
 * @param {() => number} rng Zufallsquelle
 * @returns {{id: any, played: Array, wrapped: boolean}}
 */
export function pickNext(pool, played = [], rng = Math.random) {
  if (!pool.length) return { id: null, played: [], wrapped: false };
  const playedSet = new Set(played);
  let available = pool.filter((id) => !playedSet.has(id));
  let wrapped = false;
  let base = played.filter((id) => pool.includes(id));
  if (!available.length) {
    // Alle Filme einmal gespielt: Liste zurücksetzen. Den zuletzt gespielten
    // Film nicht direkt wiederholen (falls es mehr als einen gibt).
    wrapped = true;
    const last = played[played.length - 1];
    available = pool.length > 1 ? pool.filter((id) => id !== last) : pool.slice();
    base = [];
  }
  const id = available[Math.floor(rng() * available.length)];
  return { id, played: [...base, id], wrapped };
}

/** Gespeicherte Paket-Auswahl für einen Typ ("movie" | "actor"). */
export function getSelectedPacks(type) {
  const all = readJSON(KEYS.packs, {});
  const sel = all[type];
  return Array.isArray(sel) && sel.length ? sel : DEFAULT_PACKS[type].slice();
}

/** Speichert die Paket-Auswahl für einen Typ. */
export function setSelectedPacks(type, ids) {
  const all = readJSON(KEYS.packs, {});
  all[type] = [...new Set(ids)];
  writeJSON(KEYS.packs, all);
}

/** Entfernt unbekannte oder zu kleine Pakete aus einer Auswahl. */
export function sanitizeSelection(packs, selected, type) {
  const ok = selected.filter((id) => {
    const p = packs.find((x) => x.id === id && x.type === type);
    return p && isSelectable(p);
  });
  if (ok.length) return ok;
  const fallback = packs.find((p) => p.type === type && p.id === DEFAULT_PACKS[type][0]);
  return fallback ? [fallback.id] : [];
}

/**
 * Zieht die nächste ID für eine Paket-Kombination und merkt sie in localStorage
 * (Key "cg.played", pro Spiel und Paket-Kombination).
 */
export function drawNext(game, pool, selected, rng = Math.random) {
  const store = readJSON(KEYS.played, {});
  const key = `${game}:${selectionKey(selected)}`;
  const res = pickNext(pool, store[key] || [], rng);
  store[key] = res.played;
  writeJSON(KEYS.played, store);
  return res;
}
