/**
 * Spiel 5: "Verbindung" – endlos.
 * Gezeigt werden 2, 3 oder 4 Stars (Level). Gesucht ist ein Film, in dem alle
 * mitspielen; jeder passende Film zählt. Die Stars stammen aus einem Film der
 * gewählten Pakete, die Suche durchsucht immer ALLE Filme.
 * Nach jedem Fehlversuch kommt ein Hinweis zu diesem Film dazu
 * (Jahr, Genre, Regie, Anfangsbuchstabe). Aufgeben geht immer.
 */
import { defineGame } from './base.js';
import { esc } from '../components/dom.js';
import { icon } from '../components/icons.js';
import { createSearch } from '../components/searchBox.js';
import { openResultDialog } from '../components/resultDialog.js';
import { statsHTML } from '../components/statsBar.js';
import { movieTitle } from '../components/movieCard.js';
import { miniPosterHTML, posterHTML, photoHTML } from '../components/media.js';
import { t, localized } from '../i18n.js';
import { loadMovies, loadCredits } from '../lib/data.js';
import { drawNext } from '../lib/packs.js';
import { getStats, recordRound } from '../lib/stats.js';
import { buildIndex, movieTexts } from '../lib/search.js';
import { readJSON, writeJSON } from '../lib/storage.js';
import { packNames } from './packLabel.js';
import { LEVELS, MAX_GUESSES, buildCastIndex, eligibleFor, pickActors, whoIsIn, solutions } from '../lib/connect.js';

const LEVEL_KEY = 'cg.connect.level';
const HINTS = [
  { kind: 'year', icon: 'calendar' },
  { kind: 'genre', icon: 'tag' },
  { kind: 'director', icon: 'clapperboard' },
  { kind: 'letter', icon: 'film' },
];

let searchBox = null;
let searchIndex = null;
let apiRef = null;

export function getLevel() {
  const n = readJSON(LEVEL_KEY, 2);
  return LEVELS.includes(n) ? n : 2;
}

const game = defineGame({
  id: 'connect',
  packType: 'movie',
  titleKey: 'home.connect.title',
  loadingKey: 'loading.connect',
  loadData: async () => {
    const [data, credits] = await Promise.all([loadMovies(), loadCredits()]);
    searchIndex = buildIndex(data.movies, movieTexts);
    return { ...data, castIndex: buildCastIndex(data.movies, credits) };
  },
  newRound(ctx) {
    const level = getLevel();
    const pool = eligibleFor(ctx.pool, ctx.data.byId, level);
    if (!pool.length) {
      ctx.round = { empty: true, level };
      return;
    }
    // Eigene "schon gespielt"-Liste pro Level
    const { id } = drawNext(`connect${level}`, pool, ctx.selected);
    const actors = pickActors(ctx.data.byId.get(id), level);
    ctx.round = {
      level,
      secretId: id,
      actors,
      answers: solutions(ctx.data.castIndex, actors),
      guesses: [], // Film-IDs
      fresh: null,
      solvedWith: null,
      status: 'playing',
    };
  },
  render,
});

export const mount = game.mount;
export const debugContext = game.ctx;

function levelBarHTML(level) {
  return `
    <div class="level-bar" role="radiogroup" aria-label="${esc(t('connect.level'))}">
      ${LEVELS.map(
        (n) => `<button type="button" role="radio" class="level-btn${n === level ? ' is-active' : ''}" aria-checked="${n === level}" data-level="${n}">
          ${icon('users', 15)}${esc(t('connect.levelN', { count: n }))}</button>`
      ).join('')}
    </div>`;
}

function hintValue(kind, m, data) {
  if (kind === 'year') return m.year;
  if (kind === 'genre') return (m.genres || []).slice(0, 2).map((g) => localized(data.genres?.[g]) || g).join(', ');
  if (kind === 'director') return m.director?.name;
  return t('connect.letterValue', { letter: movieTitle(m).trim().charAt(0).toUpperCase() });
}

function render(view, ctx, api) {
  const round = ctx.round;
  apiRef = api;
  const bindLevels = () =>
    view.querySelectorAll('[data-level]').forEach((b) => {
      b.onclick = () => {
        const n = Number(b.dataset.level);
        if (n === round.level && !round.empty) return;
        writeJSON(LEVEL_KEY, n);
        api.next(); // neues Level = neue Runde
      };
    });

  if (round.empty) {
    view.innerHTML = `
      ${levelBarHTML(round.level)}
      <p class="pack-line">${icon('package', 13)}${esc(t('packs.active', { names: packNames(ctx) }))}</p>
      <div class="error-box"><p>${esc(t('connect.notEnough', { count: round.level }))}</p>
      <button type="button" class="btn small" data-packs>${icon('package', 16)}${esc(t('nav.packs'))}</button></div>`;
    view.querySelector('[data-packs]').onclick = () => api.showPicker();
    bindLevels();
    return;
  }

  const { data } = ctx;
  const playing = round.status === 'playing';
  const wrong = round.guesses.filter((g) => g !== round.solvedWith).length;
  const secret = data.byId.get(round.secretId);
  const focusSearch = document.activeElement === searchBox?.input;
  const hints = playing ? HINTS.slice(0, Math.min(wrong, HINTS.length)) : [];
  const shownAnswer = data.byId.get(round.solvedWith ?? round.secretId);
  const others = round.answers.filter((id) => id !== shownAnswer.id);

  view.innerHTML = `
    ${statsHTML(getStats('connect'))}
    ${levelBarHTML(round.level)}
    <p class="pack-line">${icon('package', 13)}${esc(t('packs.active', { names: packNames(ctx) }))}</p>
    <div class="game-bar">
      <span></span>
      <span class="counter" aria-live="polite">${t('guess.counter', { current: Math.min(round.guesses.length + 1, MAX_GUESSES), max: MAX_GUESSES })}</span>
      <button type="button" class="chip-btn" data-giveup ${playing ? '' : 'disabled'}>${icon('flag', 15)}${esc(t('game.giveUp'))}</button>
    </div>
    <div class="card connect-cast n${round.actors.length}">
      <p class="connect-ask">${esc(round.actors.length === 2 ? t('connect.askTwo') : t('connect.ask', { count: round.actors.length }))}</p>
      <div class="connect-people">
        ${round.actors
          .map((a) => `<figure class="connect-person">${photoHTML(a, 'w185', 'connect-photo')}<figcaption>${esc(a.name)}</figcaption></figure>`)
          .join(`<span class="connect-plus" aria-hidden="true">+</span>`)}
      </div>
    </div>
    ${hints.length ? `<div class="hint-cards">${hints.map((h) => `
      <div class="hint-card">${icon(h.icon, 18)}
        <div><div class="label">${esc(t(`connect.hint.${h.kind}`))}</div><div class="value">${esc(hintValue(h.kind, secret, data) || t('hint.none'))}</div></div>
      </div>`).join('')}</div>` : ''}
    <div data-search-slot></div>
    ${
      playing
        ? ''
        : `<div class="card still-reveal">${posterHTML(shownAnswer, { size: 'w185' })}<div><div class="reveal-label">${esc(t(round.status === 'won' ? 'connect.found' : 'connect.answer'))}</div>
            <b>${esc(movieTitle(shownAnswer))}</b><span>${esc(shownAnswer.year ?? '')}</span>
            ${others.length ? `<span class="connect-others">${esc(t('connect.alsoRight', { titles: others.slice(0, 3).map((id) => movieTitle(data.byId.get(id))).join(', ') }))}</span>` : ''}</div></div>
           <div style="margin:0 0 14px"><button type="button" class="btn primary block" data-next>${icon('play', 18)}${esc(t('connect.next'))}</button></div>`
    }
    <ol class="still-attempts connect-guesses">
      ${round.guesses
        .map((gid) => {
          const m = data.byId.get(gid);
          const ins = whoIsIn(data.castIndex.get(gid), round.actors);
          const ok = gid === round.solvedWith;
          return `<li class="${ok ? 'is-correct' : 'is-wrong'}${gid === round.fresh ? ' is-new' : ''}">${icon(ok ? 'check' : 'x', 15)}
            <span class="connect-title">${esc(movieTitle(m))} <small>${esc(m.year ?? '')}</small></span>
            <span class="connect-hits">${round.actors.map((a, i) => `<i class="${ins[i] ? 'hit' : 'miss'}" title="${esc(a.name)}">${esc(initialsOf(a.name))}</i>`).join('')}</span></li>`;
        })
        .join('')}
    </ol>`;
  round.fresh = null;

  if (!searchBox) {
    searchBox = createSearch({
      placeholderKey: 'search.movie',
      getIndex: () => searchIndex || [],
      getExclude: () => new Set(game.ctx.round?.guesses || []),
      renderItem: (m) =>
        `${miniPosterHTML(m)}<div class="txt"><div class="name">${esc(movieTitle(m))}</div><div class="sub">${esc(m.year ?? '')}</div></div>`,
      onSelect: (m) => game.ctx.round && guess(game.ctx, m.id, apiRef),
    });
  }
  searchBox.setDisabled(!playing);
  if (playing) view.querySelector('[data-search-slot]').replaceWith(searchBox.el);
  if (focusSearch && playing) searchBox.focus();

  bindLevels();
  view.querySelector('[data-giveup]')?.addEventListener('click', () => finish(ctx, 'gaveup', api));
  view.querySelector('[data-next]')?.addEventListener('click', () => api.next());
}

function initialsOf(name = '') {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function guess(ctx, id, api) {
  const round = ctx.round;
  if (round.status !== 'playing' || round.guesses.includes(id)) return;
  round.guesses.push(id);
  round.fresh = id;
  if (whoIsIn(ctx.data.castIndex.get(id), round.actors).every(Boolean)) {
    round.solvedWith = id;
    return finish(ctx, 'won', api);
  }
  if (round.guesses.length >= MAX_GUESSES) return finish(ctx, 'lost', api);
  api.rerender();
  searchBox.focus();
}

function finish(ctx, status, api) {
  const round = ctx.round;
  round.status = status;
  const stats = recordRound('connect', status === 'won');
  api.rerender();
  const answer = ctx.data.byId.get(round.solvedWith ?? round.secretId);
  openResultDialog({
    status,
    guesses: round.guesses.length,
    streak: stats.streak,
    mediaHTML: () =>
      `${posterHTML(answer, { size: 'w185' })}<div><span>${esc(t(status === 'won' ? 'connect.found' : 'connect.answer'))}</span><b>${esc(movieTitle(answer))}</b><span>${esc(round.actors.map((a) => a.name).join(' + '))}</span></div>`,
    shareText: () => {
      const squares = round.guesses.map((gid) => (gid === round.solvedWith ? '🟩' : '🟥'));
      while (squares.length < MAX_GUESSES) squares.push('⬜');
      return `CineGuess 🔗 ${t('home.connect.title')} (${t('connect.levelN', { count: round.level })}) ${status === 'won' ? round.guesses.length : 'X'}/${MAX_GUESSES}\n${squares.join('')}`;
    },
    nextKey: 'connect.next',
    onNext: () => api.next(),
  });
}
