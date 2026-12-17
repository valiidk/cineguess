/**
 * Bilder mit Fallback: Poster, Personen-Avatare, Studio-Logos.
 * Fehlt ein Bild oder lädt es nicht, erscheint ein gestalteter Platzhalter.
 */
import { esc } from './dom.js';
import { imageUrl } from '../lib/data.js';
import { initials, shortName } from '../lib/format.js';

/** <img> mit Platzhalter beim Ladefehler (onerror tauscht gegen Platzhalter). */
function img(url, alt, placeholderHTML) {
  if (!url) return placeholderHTML;
  const ph = esc(placeholderHTML);
  return `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" decoding="async" onerror="this.outerHTML=this.dataset.ph" data-ph="${ph}">`;
}

/**
 * Poster mit optionalem Eis-Effekt.
 * @param {object} movie
 * @param {{ice?: number|null, size?: string, alt?: string}} [opts] ice 0..1 (null = kein Eis)
 */
export function posterHTML(movie, { ice = null, size = 'w342', alt = '' } = {}) {
  const title = movie?.title?.en || movie?.originalTitle || '';
  const ph = `<div class="placeholder">${esc(title)}</div>`;
  const iced = ice != null && ice > 0.01;
  return `
    <div class="poster-wrap">
      <div class="poster${iced ? ' ice' : ''}" style="--ice:${iced ? ice.toFixed(2) : 0}">
        ${img(imageUrl(movie?.posterUrl, size), alt, ph)}
        ${iced ? '<div class="frost" aria-hidden="true"></div>' : ''}
      </div>
      ${iced ? `<div class="icicles" style="--ice:${ice.toFixed(2)}" aria-hidden="true"></div>` : ''}
    </div>`;
}

/** Mini-Poster für die Suchliste. */
export function miniPosterHTML(movie) {
  const ph = `<div class="placeholder small">${esc(initials(movie?.title?.en || ''))}</div>`;
  return `<div class="mini">${img(imageUrl(movie?.posterUrl, 'w92'), '', ph)}</div>`;
}

/** Runder Personen-Avatar mit Kurzname ("J. Lasseter"). */
export function personHTML(person, { match = false, i = 0, label = '' } = {}) {
  if (!person) return '';
  const ph = `<div class="placeholder">${esc(initials(person.name))}</div>`;
  return `
    <div class="person${match ? ' is-match' : ''}" style="--i:${i}" title="${esc(person.name)}">
      <div class="avatar">${img(imageUrl(person.photoUrl, 'w185'), '', ph)}</div>
      <span class="person-name">${esc(shortName(person.name))}</span>
      ${label ? `<span class="sr-only">${esc(label)}</span>` : ''}
    </div>`;
}

/** Großes rundes Foto (Schauspieler-Karten, Suche). */
export function photoHTML(person, size = 'w185', cls = 'actor-photo') {
  const ph = `<div class="placeholder">${esc(initials(person?.name || ''))}</div>`;
  return `<div class="${cls}">${img(imageUrl(person?.photoUrl, size), '', ph)}</div>`;
}

/** Studio-Logo (oder Name als Text). */
export function studioHTML(studio) {
  if (!studio) return '<span class="studio-name">–</span>';
  const ph = `<span class="studio-name">${esc(studio.name)}</span>`;
  return `<div class="studio-logo">${img(imageUrl(studio.logoUrl, 'w185'), studio.name, ph)}</div>`;
}
