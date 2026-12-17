/**
 * Kleine DOM-Helfer ohne Framework.
 */

/** HTML-Escaping für Text aus Daten. */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Erzeugt ein Element aus einem HTML-String (erstes Kind). */
export function html(markup) {
  const tpl = document.createElement('template');
  tpl.innerHTML = markup.trim();
  return tpl.content.firstElementChild;
}

/** Kurzer Hinweis unten am Bildschirm. */
export function toast(message, ms = 2200) {
  document.querySelectorAll('.toast').forEach((n) => n.remove());
  const node = html(`<div class="toast" role="status" aria-live="polite">${esc(message)}</div>`);
  document.body.append(node);
  setTimeout(() => node.remove(), ms);
}

/**
 * Hört auf Sprachwechsel; liefert eine Funktion zum Abmelden.
 * @param {() => void} fn
 */
export function onLanguageChange(fn) {
  window.addEventListener('languagechange', fn);
  return () => window.removeEventListener('languagechange', fn);
}
