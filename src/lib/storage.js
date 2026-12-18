/**
 * Kleine, fehlertolerante Hülle um localStorage (z. B. für privaten Modus,
 * in dem localStorage Ausnahmen werfen kann).
 */

/** Liest einen JSON-Wert, liefert bei Fehler/Fehlen den Fallback. */
export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Schreibt einen JSON-Wert. */
export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Speicher voll oder gesperrt: Spiel läuft trotzdem weiter */
  }
}

/** Liest einen String-Wert. */
export function readString(key, fallback = null) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Schreibt einen String-Wert. */
export function writeString(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignorieren */
  }
}

/** Entfernt einen Schlüssel. */
export function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignorieren */
  }
}

/** Alle localStorage-Schlüssel dieser App (Präfix "cg.") plus Sonder-Keys. */
export const KEYS = {
  lang: 'lang',
  settings: 'settings',
  packs: 'cg.packs',
  played: 'cg.played',
  stats: 'cg.stats',
  highscores: 'cg.highscores',
  tttScore: 'cg.ttt.score',
};
