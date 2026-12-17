/**
 * App-Einstellungen in localStorage (Key "settings").
 * Änderungen lösen das Event "settingschange" auf window aus.
 */
import { readJSON, writeJSON, KEYS } from './storage.js';

const DEFAULTS = {
  reduceMotion: false, // Animationen reduzieren
  ice: true, // Eis-Effekt auf den Postern
};

/** Aktuelle Einstellungen (mit Standardwerten ergänzt). */
export function getSettings() {
  return { ...DEFAULTS, ...readJSON(KEYS.settings, {}) };
}

/** Setzt eine Einstellung und benachrichtigt die Oberfläche. */
export function setSetting(key, value) {
  const s = getSettings();
  s[key] = value;
  writeJSON(KEYS.settings, s);
  applySettings();
  window.dispatchEvent(new CustomEvent('settingschange', { detail: s }));
}

/** Überträgt Einstellungen als Klassen auf <html>. */
export function applySettings() {
  const s = getSettings();
  const root = document.documentElement;
  root.classList.toggle('reduce-motion', s.reduceMotion || prefersReducedMotion());
  root.classList.toggle('no-ice', !s.ice);
}

/** Respektiert die Systemeinstellung "Bewegung reduzieren". */
export function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Sollen Animationen laufen? */
export function motionEnabled() {
  return !getSettings().reduceMotion && !prefersReducedMotion();
}
