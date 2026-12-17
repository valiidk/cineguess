/**
 * Lade-Zustand im Stil der App (drehende Filmrolle) und Fehleranzeige.
 */
import { esc } from './dom.js';
import { t } from '../i18n.js';

const REEL = `<svg class="reel" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="32" cy="32" r="5" fill="currentColor"/><g fill="currentColor" opacity=".85"><circle cx="32" cy="15" r="7"/><circle cx="32" cy="49" r="7"/><circle cx="15" cy="32" r="7"/><circle cx="49" cy="32" r="7"/></g></svg>`;

/** Lade-Anzeige; textKey z. B. "loading.movies". */
export function loaderHTML(textKey) {
  return `<div class="loader" role="status" aria-live="polite">${REEL}<b>${esc(t('loading.title'))}</b><span>${esc(t(textKey))}</span></div>`;
}

/** Fehleranzeige mit "Erneut versuchen". */
export function errorHTML() {
  return `<div class="error-box" role="alert"><p>${esc(t('loading.error'))}</p><button type="button" class="btn small" data-retry>${esc(t('loading.retry'))}</button></div>`;
}
