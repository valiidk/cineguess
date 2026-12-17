/**
 * Tipp-Karte für "Wer bin ich?": Foto, Name, Genre-Pillen und Kacheln
 * BIRTH YEAR, DEBUT YEAR, MOVIES, NATIONALITY, GENDER.
 */
import { esc } from './dom.js';
import { photoHTML } from './media.js';
import { tileHTML, pillsHTML } from './tiles.js';
import { t, localized } from '../i18n.js';

/**
 * @param {object} actor
 * @param {object|null} cmp Ergebnis von compareActors (null = neutral)
 * @param {{genreName: (id:number)=>string, isNew?: boolean, revealed?: boolean}} o
 */
export function actorCardHTML(actor, cmp, { genreName, isNew = false, revealed = false }) {
  const correct = !!cmp?.correct;
  const st = (k) => (correct ? 'correct' : cmp?.[k]?.status ?? 'miss');
  const ar = (k) => (correct ? null : cmp?.[k]?.arrow ?? null);
  const genres = (actor.knownGenres || []).map((g, n) => ({ label: genreName(g), match: correct || !!cmp?.genres?.[n]?.match }));
  let i = 0;
  return `
    <article class="card guess-card actor-card${correct ? ' is-correct' : ''}${revealed ? ' is-revealed' : ''}${isNew ? ' is-new' : ''}"
      aria-label="${esc(actor.name)}">
      <div class="gc-top">
        <div class="poster-wrap">${photoHTML(actor)}</div>
        <div class="gc-head">
          ${revealed ? `<div class="reveal-label">${esc(t('reveal.actor'))}</div>` : ''}
          <h3 class="gc-title">${esc(actor.name)}</h3>
          ${pillsHTML(genres)}
        </div>
        <div class="gc-grid">
          ${tileHTML({ label: t('tile.birthYear'), value: esc(actor.birthYear ?? '–'), status: st('birthYear'), arrow: ar('birthYear'), i: i++ })}
          ${tileHTML({ label: t('tile.debut'), value: esc(actor.debutYear ?? '–'), status: st('debutYear'), arrow: ar('debutYear'), i: i++ })}
          ${tileHTML({ label: t('tile.movies'), value: esc(actor.movieCount ?? '–'), status: st('movieCount'), arrow: ar('movieCount'), i: i++ })}
          ${tileHTML({ label: t('tile.nationality'), value: esc(localized(actor.nationality) || '–'), status: st('nationality'), cls: 'wide', i: i++ })}
          ${tileHTML({ label: t('tile.gender'), value: esc(t(`gender.${actor.gender || 'x'}`)), status: st('gender'), i: i++ })}
        </div>
      </div>
    </article>`;
}
