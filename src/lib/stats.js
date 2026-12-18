/**
 * Statistiken (Runden, Siege, Siegesserie) pro Spiel und Highscores für
 * Higher or Lower pro Paket-Kombination. Alles in localStorage.
 */
import { readJSON, writeJSON, remove, KEYS } from './storage.js';

const EMPTY = { rounds: 0, wins: 0, streak: 0, best: 0 };

/** Statistik eines Spiels ("movie" | "actor"). */
export function getStats(game) {
  return { ...EMPTY, ...(readJSON(KEYS.stats, {})[game] || {}) };
}

/** Trägt das Ergebnis einer Runde ein und liefert die neue Statistik. */
export function recordRound(game, won) {
  const all = readJSON(KEYS.stats, {});
  const s = { ...EMPTY, ...(all[game] || {}) };
  s.rounds += 1;
  if (won) {
    s.wins += 1;
    s.streak += 1;
    s.best = Math.max(s.best, s.streak);
  } else {
    s.streak = 0;
  }
  all[game] = s;
  writeJSON(KEYS.stats, all);
  return s;
}

/** Highscore für Higher or Lower (pro Paket-Kombination). */
export function getHighscore(key) {
  return readJSON(KEYS.highscores, {})[key] || 0;
}

/** Speichert einen Highscore, falls er besser ist. Liefert true bei neuem Rekord. */
export function submitHighscore(key, score) {
  const all = readJSON(KEYS.highscores, {});
  if (score > (all[key] || 0)) {
    all[key] = score;
    writeJSON(KEYS.highscores, all);
    return true;
  }
  return false;
}

/** Bester Highscore über alle Pakete (für die Startseite). */
export function bestHighscore() {
  return Math.max(0, ...Object.values(readJSON(KEYS.highscores, {})));
}

/** Spielstand für Tic-Tac-Toe: Siege von Rot (0) und Blau (1) und Remis. */
export function getTttScore() {
  return { red: 0, blue: 0, draws: 0, ...readJSON(KEYS.tttScore, {}) };
}

/** Trägt ein Tic-Tac-Toe-Ergebnis ein (winner 0, 1 oder null für Remis). */
export function recordTtt(winner) {
  const s = getTttScore();
  if (winner === 0) s.red += 1;
  else if (winner === 1) s.blue += 1;
  else s.draws += 1;
  writeJSON(KEYS.tttScore, s);
  return s;
}

/** Setzt Statistiken, Serien, Highscores und die gespielten Filme zurück. */
export function resetAllStats() {
  remove(KEYS.stats);
  remove(KEYS.highscores);
  remove(KEYS.played);
  remove(KEYS.tttScore);
}
