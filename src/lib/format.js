/**
 * Formatierung von Zahlen, Geld und Namen (sprachabhängig über Intl).
 */
import { getLang } from '../i18n.js';

/** Locale für Intl: Deutsch im österreichischen Format, sonst US-Englisch. */
export function locale(lang = getLang()) {
  return lang === 'de' ? 'de-AT' : 'en-US';
}

/** Ganzzahl mit Tausendertrennzeichen. */
export function formatNumber(n, lang) {
  return new Intl.NumberFormat(locale(lang)).format(n);
}

/**
 * Box Office kompakt: "$462M" (en) bzw. "$462 Mio." (de), "$1.5B" / "$1,5 Mrd.".
 * Fehlt der Wert, kommt "–".
 */
export function formatMoney(value, lang) {
  if (!value) return '–';
  const digits = value >= 1e9 ? 1 : 0;
  const num = new Intl.NumberFormat(locale(lang), {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: digits,
  }).format(value);
  return `$${num.replace(/\u00a0/g, ' ')}`;
}

/** Kurzname: "John Lasseter" → "J. Lasseter". Einzelne Namen bleiben. */
export function shortName(name = '') {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  return `${parts[0][0]}. ${parts.slice(1).join(' ')}`;
}

/** Initialen für Platzhalter-Avatare. */
export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

/** Für die Suche: Kleinbuchstaben, ohne Akzente und Satzzeichen. */
export function normalize(str = '') {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9äöüß ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
