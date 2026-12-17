/**
 * Spiel 4: "Filmszenen" – endlos.
 * Der geheime Film kommt aus den gewählten Paketen. Man sieht zuerst ein
 * Szenenbild, kann raten oder überspringen; jeder Fehlversuch und jedes
 * Überspringen deckt das nächste Bild auf, bis zu 8 Bilder. Aufgeben geht immer.
 * Die Bilder werden schwer → leicht geordnet (siehe lib/stillOrder.js):
 * erst Ausschnitte ohne Menschen, der Hauptdarsteller erst ab Bild 7.
 * Die Suche durchsucht immer ALLE Filme.
 */
import { defineGame } from './base.js';
import { esc } from '../components/dom.js';
import { icon } from '../components/icons.js';
import { createSearch } from '../components/searchBox.js';
import { openResultDialog } from '../components/resultDialog.js';
import { statsHTML } from '../components/statsBar.js';
import { movieTitle } from '../components/movieCard.js';
import { miniPosterHTML, posterHTML } from '../components/media.js';
import { t } from '../i18n.js';
import { loadMovies, loadStills, imageUrl } from '../lib/data.js';
import { drawNext } from '../lib/packs.js';
import { getStats, recordRound } from '../lib/stats.js';
import { buildIndex, movieTexts } from '../lib/search.js';
import { packNames } from './packLabel.js';
import { orderFrames } from '../lib/stillOrder.js';

/** Bilder pro Runde. Nur Filme mit mindestens so vielen Bildern kommen vor. */
export const STILLS_PER_ROUND = 8;

let searchBox = null;
let searchIndex = null;
let apiRef = null;

/** IDs aus dem Pool, für die genug Szenenbilder vorhanden sind. */
export function eligible(pool, stills, min = STILLS_PER_ROUND) {
  return pool.filter((id) => (stills[id]?.length ?? 0) >= min);
}

const game = defineGame({
  id: 'stills',
  packType: 'movie',
  titleKey: 'home.stills.title',
  loadingKey: 'loading.stills',
  loadData: async () => {
    const [data, s] = await Promise.all([loadMovies(), loadStills()]);
    searchIndex = buildIndex(data.movies, movieTexts);
    return { ...data, stills: s.stills, stillInfo: s.info };
  },
  newRound(ctx) {
    const pool = eligible(ctx.pool, ctx.data.stills);
    if (!pool.length) {
      ctx.round = { empty: true, noData: !Object.keys(ctx.data.stills).length };
      return;
    }
    const { id } = drawNext('stills', pool, ctx.selected);
    ctx.round = {
      secretId: id,
      frames: orderFrames(ctx.data.stills[id], ctx.data.stillInfo[id], STILLS_PER_ROUND), // { path, zoom, ox, oy }
      revealed: 1, // wie viele Bilder schon sichtbar sind
      view: 0, // gerade angezeigtes Bild
      attempts: [], // { type: 'guess', id } | { type: 'skip' }
      status: 'playing',
    };
  },
  render,
});

export const mount = game.mount;
export const debugContext = game.ctx;

function render(view, ctx, api) {
  const round = ctx.round;
  apiRef = api;
  if (round.empty) {
    view.innerHTML = `
      <p class="pack-line">${icon('package', 13)}${esc(t('packs.active', { names: packNames(ctx) }))}</p>
      <div class="error-box"><p>${esc(t(round.noData ? 'stills.noData' : 'stills.notEnough'))}</p>
      <button type="button" class="btn small" data-packs>${icon('package', 16)}${esc(t('nav.packs'))}</button></div>`;
    view.querySelector('[data-packs]').onclick = () => api.showPicker();
    return;
  }
  const { data } = ctx;
  const secret = data.byId.get(round.secretId);
  const playing = round.status === 'playing';
  const max = round.frames.length;
  const focusSearch = document.activeElement === searchBox?.input;
  const shown = playing ? round.revealed : max;
  const frame = round.frames[round.view];
  // Während des Ratens: frühe Bilder als vergrößerter Ausschnitt; danach das ganze Bild
  const zoomed = playing && frame.zoom > 1;
  const zoomStyle = zoomed ? ` style="transform:scale(${frame.zoom});transform-origin:${frame.ox}% ${frame.oy}%"` : '';

  view.innerHTML = `
    ${statsHTML(getStats('stills'))}
    <p class="pack-line">${icon('package', 13)}${esc(t('packs.active', { names: packNames(ctx) }))}</p>
    <div class="game-bar">
      <button type="button" class="chip-btn" data-skip ${playing ? '' : 'disabled'}>${icon('play', 15)}${esc(t('stills.skip'))}</button>
      <span class="counter" aria-live="polite">${t('stills.counter', { current: round.view + 1, max })}</span>
      <button type="button" class="chip-btn" data-giveup ${playing ? '' : 'disabled'}>${icon('flag', 15)}${esc(t('game.giveUp'))}</button>
    </div>
    <figure class="card still-card">
      <div class="still-frame">
        <img src="${esc(imageUrl(frame.path, zoomed ? 'w1280' : 'w780'))}"${zoomStyle} alt="${esc(t('stills.alt', { n: round.view + 1 }))}" decoding="async"
          onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'placeholder',textContent:'${round.view + 1}'}))">
      </div>
      <div class="still-tabs" role="tablist">
        ${round.frames
          .map((_, n) => {
            const open = n < shown;
            const a = round.attempts[n];
            const cls = !playing && round.status === 'won' && n === round.attempts.length - 1 ? 'is-correct' : a?.type === 'guess' ? 'is-wrong' : a?.type === 'skip' ? 'is-skip' : '';
            const label = open ? t('stills.frame', { n: n + 1 }) : t('stills.locked', { n: n + 1 });
            return `<button type="button" role="tab" class="still-tab ${cls}${n === round.view ? ' is-active' : ''}" data-frame="${n}"
              aria-selected="${n === round.view}" aria-label="${esc(label)}" ${open ? '' : 'disabled'}>${open ? n + 1 : icon('lock', 12)}</button>`;
          })
          .join('')}
      </div>
    </figure>
    <div data-search-slot></div>
    ${
      playing
        ? ''
        : `<div class="card still-reveal">${posterHTML(secret, { size: 'w185' })}<div><div class="reveal-label">${esc(t('reveal.movie'))}</div>
            <b>${esc(movieTitle(secret))}</b><span>${esc(secret.year ?? '')}</span></div></div>
           <div style="margin:0 0 14px"><button type="button" class="btn primary block" data-next>${icon('play', 18)}${esc(t('result.nextMovie'))}</button></div>`
    }
    <ol class="still-attempts">
      ${round.attempts
        .map((a, n) => {
          const won = round.status === 'won' && n === round.attempts.length - 1;
          const text = a.type === 'skip' ? t('stills.skipped') : movieTitle(data.byId.get(a.id));
          return `<li class="${won ? 'is-correct' : a.type === 'skip' ? 'is-skip' : 'is-wrong'}"><span>${n + 1}</span>${icon(won ? 'check' : a.type === 'skip' ? 'play' : 'x', 15)}${esc(text)}</li>`;
        })
        .join('')}
    </ol>`;

  // Nächstes Bild schon vorladen
  const upcoming = round.frames[round.revealed];
  if (playing && upcoming) new Image().src = imageUrl(upcoming.path, upcoming.zoom > 1 ? 'w1280' : 'w780');

  if (!searchBox) {
    searchBox = createSearch({
      placeholderKey: 'search.movie',
      getIndex: () => searchIndex || [],
      getExclude: () => new Set((game.ctx.round?.attempts || []).filter((a) => a.type === 'guess').map((a) => a.id)),
      renderItem: (m) =>
        `${miniPosterHTML(m)}<div class="txt"><div class="name">${esc(movieTitle(m))}</div><div class="sub">${esc(m.year ?? '')}</div></div>`,
      onSelect: (m) => game.ctx.round && attempt(game.ctx, { type: 'guess', id: m.id }, apiRef),
    });
  }
  searchBox.setDisabled(!playing);
  if (playing) view.querySelector('[data-search-slot]').replaceWith(searchBox.el);
  if (focusSearch && playing) searchBox.focus();

  view.querySelectorAll('[data-frame]').forEach((b) => {
    b.onclick = () => {
      round.view = Number(b.dataset.frame);
      api.rerender();
    };
  });
  view.querySelector('[data-skip]')?.addEventListener('click', () => attempt(ctx, { type: 'skip' }, api));
  view.querySelector('[data-giveup]')?.addEventListener('click', () => finish(ctx, 'gaveup', api));
  view.querySelector('[data-next]')?.addEventListener('click', () => api.next());
}

/** Tipp oder Überspringen. Falsch/Überspringen deckt das nächste Bild auf. */
function attempt(ctx, a, api) {
  const round = ctx.round;
  if (round.status !== 'playing') return;
  round.attempts.push(a);
  if (a.type === 'guess' && a.id === round.secretId) return finish(ctx, 'won', api);
  if (round.attempts.length >= round.frames.length) return finish(ctx, 'lost', api);
  round.revealed = round.attempts.length + 1;
  round.view = round.revealed - 1;
  api.rerender();
  if (a.type === 'guess') searchBox.focus();
}

function finish(ctx, status, api) {
  const round = ctx.round;
  round.status = status;
  const stats = recordRound('stills', status === 'won');
  api.rerender();
  const secret = ctx.data.byId.get(round.secretId);
  const used = round.attempts.length;
  openResultDialog({
    status,
    guesses: used,
    streak: stats.streak,
    resultKey: status === 'won' ? 'stills.inStills' : null,
    mediaHTML: () =>
      `${posterHTML(secret, { size: 'w185' })}<div><span>${esc(t('reveal.movie'))}</span><b>${esc(movieTitle(secret))}</b><span>${esc(secret.year ?? '')}</span></div>`,
    shareText: () => {
      const squares = round.frames.map((_, n) => {
        const a = round.attempts[n];
        if (!a) return '⬜';
        if (status === 'won' && n === used - 1) return '🟩';
        return a.type === 'skip' ? '⬛' : '🟥';
      });
      return `CineGuess 🎞️ ${t('home.stills.title')} ${status === 'won' ? used : 'X'}/${round.frames.length}\n${squares.join('')}`;
    },
    nextKey: 'result.nextMovie',
    onNext: () => api.next(),
  });
}
