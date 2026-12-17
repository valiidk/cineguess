/**
 * Vergleichs-Kacheln (YEAR, BOX OFFICE, …) und Genre-Pillen.
 */
import { esc } from './dom.js';
import { t } from '../i18n.js';

const STATUS_CLASS = { correct: 'is-correct', close: 'is-close', wrong: 'is-wrong', miss: '', unknown: '' };

/** Pfeil ↑/↓ mit Screenreader-Text. */
export function arrowHTML(arrow) {
  if (!arrow) return '';
  const label = t(arrow === 'up' ? 'tile.higher' : 'tile.lower');
  return `<span class="arrow" aria-hidden="true">${arrow === 'up' ? '↑' : '↓'}</span><span class="sr-only">${esc(label)}</span>`;
}

/**
 * Eine Kachel.
 * @param {object} o
 * @param {string} o.label Beschriftung (bereits übersetzt)
 * @param {string} o.value Inhalt als HTML
 * @param {string} [o.status] correct | close | miss | wrong
 * @param {string|null} [o.arrow] up | down
 * @param {string} [o.cls] zusätzliche Klassen
 * @param {number} [o.i] Index für die Aufdeck-Verzögerung
 */
export function tileHTML({ label, value, status = 'miss', arrow = null, cls = '', i = 0 }) {
  return `
    <div class="tile ${STATUS_CLASS[status] || ''} ${cls}" style="--i:${i}">
      <span class="tile-label">${esc(label)}</span>
      <span class="tile-value">${value}${arrowHTML(arrow)}</span>
    </div>`;
}

/** Genre-Pillen; `match` hebt grün hervor. */
export function pillsHTML(items, startIndex = 0) {
  return `<div class="pills">${items
    .map((p, n) => `<span class="pill${p.match ? ' is-match' : ''}" style="--i:${startIndex + n}">${esc(p.label)}</span>`)
    .join('')}</div>`;
}
