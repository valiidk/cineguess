/**
 * Spiel 3: "Wer bin ich?" – endlos.
 * Ein geheimer Schauspieler aus den gewählten Paketen, 10 Versuche.
 * Das Foto ist zuerst eine Silhouette, ab Versuch 4 unscharf, ab Versuch 7 schärfer.
 * Nach jedem Fehlversuch wird ein Film des Stars aufgedeckt (Titel + Poster).
 */
import { defineGame } from './base.js';
import { esc } from '../components/dom.js';
import { icon } from '../components/icons.js';
import { createSearch } from '../components/searchBox.js';
import { openHintModal } from '../components/hintModal.js';
import { openResultDialog, emoji } from '../components/resultDialog.js';
import { statsHTML } from '../components/statsBar.js';
import { actorCardHTML } from '../components/actorCard.js';
import { photoHTML, posterHTML } from '../components/media.js';
import { movieTitle } from '../components/movieCard.js';
import { t, localized } from '../i18n.js';
import { loadActors, loadMovies, loadCredits } from '../lib/data.js';
import { buildCastIndex } from '../lib/connect.js';
import { actorFilms } from '../lib/actorFilms.js';
import { compareActors } from '../lib/compare.js';
import { drawNext } from '../lib/packs.js';
import { getStats, recordRound } from '../lib/stats.js';
import { buildIndex, actorTexts } from '../lib/search.js';
import { packNames } from './packLabel.js';

export const MAX_GUESSES = 10;
export const HINT_UNLOCK = 3;
export const HINT_USES = 2;
const HINTS = [
  { kind: 'film', icon: 'clapperboard' },
  { kind: 'decade', icon: 'calendar' },
  { kind: 'nationality', icon: 'globe' },
];

let searchBox = null;
let searchIndex = null;
let apiRef = null;

/** Sichtbarkeit des geheimen Fotos je nach Versuch (0 Silhouette … 3 klar). */
export function photoStage(currentGuess, finished) {
  if (finished) return 3;
  if (currentGuess >= 7) return 2;
  if (currentGuess >= 4) return 1;
  return 0;
}

const game = defineGame({
  id: 'actor',
  packType: 'actor',
  titleKey: 'home.actor.title',
  loadingKey: 'loading.actors',
  loadData: async () => {
    const [data, movieData, credits] = await Promise.all([loadActors(), loadMovies(), loadCredits()]);
    searchIndex = buildIndex(data.actors, actorTexts);
    return { ...data, films: movieData.movies, castIndex: buildCastIndex(movieData.movies, credits) };
  },
  newRound(ctx) {
    const { id, wrapped } = drawNext('actor', ctx.pool, ctx.selected);
    // Ein Film pro Fehlversuch: höchstens MAX_GUESSES - 1
    const films = actorFilms(ctx.data.byId.get(id), ctx.data.films, ctx.data.castIndex, MAX_GUESSES - 1);
    ctx.round = { secretId: id, wrapped, films, guesses: [], hints: [], status: 'playing', fresh: null };
  },
  render,
});

export const mount = game.mount;
export const debugContext = game.ctx;

function genreName(data) {
  return (id) => localized(data.genres?.[id]) || String(id);
}

function render(view, ctx, api) {
  const { data, round } = ctx;
  const secret = data.byId.get(round.secretId);
  const playing = round.status === 'playing';
  const made = round.guesses.length;
  const current = Math.min(made + (playing ? 1 : 0), MAX_GUESSES);
  const hintsLeft = HINT_USES - round.hints.length;
  const focusSearch = document.activeElement === searchBox?.input;

  let hintBtn;
  if (hintsLeft <= 0) hintBtn = `<button type="button" class="chip-btn" disabled>${icon('lock', 15)}${esc(t('game.noHints'))}</button>`;
  else if (made < HINT_UNLOCK)
    hintBtn = `<button type="button" class="chip-btn" disabled>${icon('lock', 15)}${esc(t('game.hintIn', { count: HINT_UNLOCK - made }))}</button>`;
  else hintBtn = `<button type="button" class="chip-btn${playing ? ' is-ready' : ''}" data-hint ${playing ? '' : 'disabled'}>${icon('lock-open', 15)}${esc(t('game.hint'))}</button>`;

  const stage = photoStage(current, !playing);
  view.innerHTML = `
    ${statsHTML(getStats('actor'))}
    <p class="pack-line">${icon('package', 13)}${esc(t('packs.active', { names: packNames(ctx) }))}</p>
    <div class="game-bar">
      ${hintBtn}
      <span class="counter" aria-live="polite">${t('guess.counter', { current: Math.max(current, 1), max: MAX_GUESSES })}</span>
      <button type="button" class="chip-btn" data-giveup ${playing ? '' : 'disabled'}>${icon('flag', 15)}${esc(t('game.giveUp'))}</button>
    </div>
    <div class="card mystery">
      <div class="mystery-photo" data-stage="${stage}" aria-hidden="true">
        ${secret.photoUrl ? photoHTML(secret, 'w185', 'mp') : `<div class="silhouette">${icon('user', 44)}</div>`}
      </div>
      <div class="mystery-text"><b>${esc(playing ? t('home.actor.title') : secret.name)}</b><span>${esc(t('home.actor.desc'))}</span></div>
    </div>
    ${filmCluesHTML(playing ? (round.films || []).slice(0, made) : round.films || [])}
    <div class="hint-cards">${round.hints.map((h) => hintCardHTML(h, secret)).join('')}</div>
    <div data-search-slot></div>
    ${playing ? '' : `<div style="margin:0 0 14px"><button type="button" class="btn primary block" data-next>${icon('play', 18)}${esc(t('result.nextActor'))}</button></div>`}
    <div class="guess-list">
      ${round.status === 'lost' || round.status === 'gaveup' ? actorCardHTML(secret, null, { genreName: genreName(data), revealed: true }) : ''}
      ${round.guesses
        .slice()
        .reverse()
        .map((gid) => actorCardHTML(data.byId.get(gid), compareActors(data.byId.get(gid), secret), { genreName: genreName(data), isNew: gid === round.fresh }))
        .join('')}
    </div>`;
  round.fresh = null;

  if (!searchBox) {
    searchBox = createSearch({
      placeholderKey: 'search.actor',
      getIndex: () => searchIndex || [],
      getExclude: () => new Set(game.ctx.round?.guesses || []),
      renderItem: (a) =>
        `${photoHTML(a, 'w92', 'mini round')}<div class="txt"><div class="name">${esc(a.name)}</div><div class="sub">${esc(a.birthYear ?? '')}</div></div>`,
      onSelect: (a) => game.ctx.round && guess(game.ctx, a.id, apiRef),
    });
  }
  apiRef = api;
  searchBox.setDisabled(!playing);
  if (playing) view.querySelector('[data-search-slot]').replaceWith(searchBox.el);
  if (focusSearch && playing) searchBox.focus();

  view.querySelector('[data-hint]')?.addEventListener('click', () =>
    openHintModal({
      options: HINTS.map((h) => ({ ...h, used: round.hints.some((x) => x.kind === h.kind) })),
      remaining: () => HINT_USES - round.hints.length,
      onPick: (kind) => {
        round.hints.push({ kind });
        api.rerender();
      },
    })
  );
  view.querySelector('[data-giveup]')?.addEventListener('click', () => finish(ctx, 'gaveup', api));
  view.querySelector('[data-next]')?.addEventListener('click', () => api.next());
}

function guess(ctx, id, api) {
  const round = ctx.round;
  if (round.status !== 'playing' || round.guesses.includes(id)) return;
  round.guesses.push(id);
  round.fresh = id;
  if (id === round.secretId) return finish(ctx, 'won', api);
  if (round.guesses.length >= MAX_GUESSES) return finish(ctx, 'lost', api);
  api.rerender();
  searchBox.focus();
}

function finish(ctx, status, api) {
  const round = ctx.round;
  round.status = status;
  const stats = recordRound('actor', status === 'won');
  api.rerender();
  const secret = ctx.data.byId.get(round.secretId);
  openResultDialog({
    status,
    guesses: round.guesses.length,
    streak: stats.streak,
    mediaHTML: () => `${photoHTML(secret, 'w185', 'avatar')}<div><span>${esc(t('reveal.actor'))}</span><b>${esc(secret.name)}</b><span>${esc(secret.birthYear ?? '')}</span></div>`,
    shareText: () => {
      const lines = round.guesses.map((gid) => {
        const c = compareActors(ctx.data.byId.get(gid), secret);
        if (c.correct) return '🟩🟩🟩🟩🟩';
        return [c.birthYear.status, c.debutYear.status, c.movieCount.status, c.nationality.status, c.gender.status].map(emoji).join('');
      });
      return `CineGuess 🎭 ${t('home.actor.title')} ${status === 'won' ? round.guesses.length : 'X'}/${MAX_GUESSES}\n${lines.join('\n')}`;
    },
    nextKey: 'result.nextActor',
    onNext: () => api.next(),
  });
}

function hintCardHTML(h, secret) {
  let value;
  if (h.kind === 'film') value = localized(secret.topMovies?.[0]);
  else if (h.kind === 'decade') value = secret.birthYear ? t('hint.decadeValue', { decade: Math.floor(secret.birthYear / 10) * 10 }) : null;
  else value = localized(secret.nationality);
  const ic = HINTS.find((x) => x.kind === h.kind).icon;
  return `
    <div class="hint-card">${icon(ic, 18)}
      <div><div class="label">${esc(t(`hint.${h.kind}.name`))}</div><div class="value">${esc(value || t('hint.none'))}</div></div>
    </div>`;
}

/** Aufgedeckte Filme des Stars, der neueste zuerst. */
function filmCluesHTML(films) {
  if (!films.length) return '';
  return `
    <section class="film-clues" aria-label="${esc(t('actor.films'))}">
      <p class="film-clues-label">${icon('clapperboard', 14)}${esc(t('actor.films'))}</p>
      <div class="film-clues-grid">
        ${films
          .slice()
          .reverse()
          .map((m, i) => `<figure class="film-clue${i === 0 ? ' is-new' : ''}">${posterHTML(m, { size: 'w185' })}<figcaption>${esc(movieTitle(m))}${m.year ? ` <small>${esc(m.year)}</small>` : ''}</figcaption></figure>`)
          .join('')}
      </div>
    </section>`;
}
