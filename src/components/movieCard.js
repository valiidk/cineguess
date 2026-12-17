/**
 * Tipp-Karte für Spiel 1 (Poster, Titel, Genre-Pillen, Kachel-Raster,
 * Personen-Zeile).
 */
import { esc } from './dom.js';
import { posterHTML, personHTML, studioHTML } from './media.js';
import { tileHTML, pillsHTML } from './tiles.js';
import { t, localized } from '../i18n.js';
import { formatMoney } from '../lib/format.js';
import { matchRatio } from '../lib/compare.js';

/** Titel eines Films in der aktuellen Sprache. */
export function movieTitle(m) {
  return localized(m.title) || m.originalTitle || '';
}

/**
 * @param {object} movie getippter (oder aufgedeckter) Film
 * @param {object|null} cmp Ergebnis von compareMovies (null = neutral, z. B. Aufdecken)
 * @param {object} o
 * @param {(id:number) => string} o.genreName
 * @param {boolean} [o.isNew] Aufdeck-Animation abspielen
 * @param {boolean} [o.revealed] Karte des aufgedeckten Films (Niederlage)
 * @param {boolean} [o.ice] Eis-Effekt anwenden
 */
export function movieCardHTML(movie, cmp, { genreName, isNew = false, revealed = false, ice = true }) {
  const correct = !!cmp?.correct;
  const st = (k) => cmp?.[k]?.status ?? 'miss';
  const ar = (k) => cmp?.[k]?.arrow ?? null;
  const iceLevel = !ice || correct || revealed || !cmp ? null : Math.max(0.15, 1 - matchRatio(cmp));
  const title = movieTitle(movie);
  let i = 0;
  const genres = (movie.genres || []).map((g, n) => ({ label: genreName(g), match: correct || !!cmp?.genres?.[n]?.match }));
  const people = cmp
    ? {
        director: correct || cmp.director.match,
        lead: correct || cmp.leadActor.match,
        cast: (movie.supportingCast || []).map((_, n) => correct || !!cmp.supportingCast[n]?.match),
      }
    : { director: false, lead: false, cast: [] };
  const scoreValue = `${movie.score ?? '–'}<span class="of">/100</span>`;

  return `
    <article class="card guess-card${correct ? ' is-correct' : ''}${revealed ? ' is-revealed' : ''}${isNew ? ' is-new' : ''}"
      aria-label="${esc(title)}">
      <div class="gc-top">
        ${posterHTML(movie, { ice: iceLevel, alt: title })}
        <div class="gc-head">
          ${revealed ? `<div class="reveal-label">${esc(t('reveal.movie'))}</div>` : ''}
          <h3 class="gc-title">${esc(title)}</h3>
          ${pillsHTML(genres)}
        </div>
        <div class="gc-grid">
          ${tileHTML({ label: t('tile.year'), value: esc(movie.year ?? '–'), status: correct ? 'correct' : st('year'), arrow: ar('year'), i: i++ })}
          ${tileHTML({ label: t('tile.boxOffice'), value: esc(formatMoney(movie.boxOffice)), status: correct ? 'correct' : st('boxOffice'), arrow: ar('boxOffice'), i: i++ })}
          <div class="tile studio ${correct || st('studio') === 'correct' ? 'is-correct' : ''}" style="--i:${i++}">
            <span class="tile-label">${esc(t('tile.studio'))}</span>
            ${studioHTML(movie.studio)}
          </div>
          ${tileHTML({ label: t('tile.rated'), value: esc(movie.rated || 'NR'), status: correct ? 'correct' : st('rated'), i: i++ })}
          ${tileHTML({ label: t('tile.score'), value: scoreValue, status: correct ? 'correct' : st('score'), arrow: ar('score'), i: i++ })}
        </div>
      </div>
      <div class="gc-people">
        <div class="people-group">
          <span class="people-label">${esc(t('people.director'))}</span>
          ${personHTML(movie.director, { match: people.director, i: i++ })}
        </div>
        <div class="people-group">
          <span class="people-label">${esc(t('people.lead'))}</span>
          ${personHTML(movie.leadActor, { match: people.lead, i: i++ })}
        </div>
        <div class="people-group">
          <span class="people-label">${esc(t('people.cast'))}</span>
          <div class="people-row">
            ${(movie.supportingCast || []).slice(0, 4).map((p, n) => personHTML(p, { match: people.cast[n], i: i++ })).join('')}
          </div>
        </div>
      </div>
    </article>`;
}
