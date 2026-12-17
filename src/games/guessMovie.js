/**
 * Spiel 1: "Guess the Movie" – endlos.
 * Ein geheimer Film aus den gewählten Paketen, 10 Versuche, 2 Hinweise.
 * Die Suche durchsucht immer ALLE Filme.
 */
import { defineGame } from './base.js';
import { esc } from '../components/dom.js';
import { icon } from '../components/icons.js';
import { createSearch } from '../components/searchBox.js';
import { openHintModal } from '../components/hintModal.js';
import { openResultDialog, emoji } from '../components/resultDialog.js';
import { statsHTML } from '../components/statsBar.js';
import { movieCardHTML, movieTitle } from '../components/movieCard.js';
import { miniPosterHTML, posterHTML, photoHTML } from '../components/media.js';
import { t, localized } from '../i18n.js';
import { loadMovies } from '../lib/data.js';
import { compareMovies } from '../lib/compare.js';
import { drawNext } from '../lib/packs.js';
import { getStats, recordRound } from '../lib/stats.js';
import { buildIndex, movieTexts } from '../lib/search.js';
import { getSettings } from '../lib/settings.js';
import { packNames } from './packLabel.js';

export const MAX_GUESSES = 10;
export const HINT_UNLOCK = 3; // Hinweise ab dem 3. Tipp
export const HINT_USES = 2;
const HINTS = [
  { kind: 'tags', icon: 'tag' },
  { kind: 'tagline', icon: 'message-square-quote' },
  { kind: 'cast', icon: 'user' },
];

let searchBox = null;
let searchIndex = null;

const game = defineGame({
  id: 'movie',
  packType: 'movie',
  titleKey: 'home.movie.title',
  loadingKey: 'loading.movies',
  loadData: async () => {
    const data = await loadMovies();
    searchIndex = buildIndex(data.movies, movieTexts);
    return data;
  },
  newRound(ctx) {
    const { id, wrapped } = drawNext('movie', ctx.pool, ctx.selected);
    ctx.round = {
      secretId: id,
      wrapped,
      guesses: [],
      hints: [],
      status: 'playing',
      fresh: null, // ID der zuletzt hinzugefügten Karte (für die Animation)
      dialogShown: false,
    };
  },
  render,
});

export const mount = game.mount;
/** Für Tests im Browser (nur Entwicklungsmodus). */
export const debugContext = game.ctx;

function genreName(data) {
  return (id) => localized(data.genres?.[id]) || String(id);
}

function render(view, ctx, api) {
  const { data, round } = ctx;
  const secret = data.byId.get(round.secretId);
  const playing = round.status === 'playing';
  const made = round.guesses.length;
  const hintsLeft = HINT_USES - round.hints.length;
  const hintReady = playing && made >= HINT_UNLOCK && hintsLeft > 0;
  const focusSearch = document.activeElement === searchBox?.input;

  let hintBtn;
  if (hintsLeft <= 0) hintBtn = `<button type="button" class="chip-btn" disabled>${icon('lock', 15)}${esc(t('game.noHints'))}</button>`;
  else if (made < HINT_UNLOCK)
    hintBtn = `<button type="button" class="chip-btn" disabled>${icon('lock', 15)}${esc(t('game.hintIn', { count: HINT_UNLOCK - made }))}</button>`;
  else hintBtn = `<button type="button" class="chip-btn${playing ? ' is-ready' : ''}" data-hint ${playing ? '' : 'disabled'}>${icon('lock-open', 15)}${esc(t('game.hint'))}</button>`;

  const current = Math.min(made + (playing ? 1 : 0), MAX_GUESSES);
  view.innerHTML = `
    ${statsHTML(getStats('movie'))}
    <p class="pack-line">${icon('package', 13)}${esc(t('packs.active', { names: packNames(ctx) }))}</p>
    <div class="game-bar">
      ${hintBtn}
      <span class="counter" aria-live="polite">${t('guess.counter', { current: Math.max(current, 1), max: MAX_GUESSES })}</span>
      <button type="button" class="chip-btn" data-giveup ${playing ? '' : 'disabled'}>${icon('flag', 15)}${esc(t('game.giveUp'))}</button>
    </div>
    <div class="hint-cards">${round.hints.map((h) => hintCardHTML(h, secret)).join('')}</div>
    <div data-search-slot></div>
    ${playing ? '' : `<div style="margin:0 0 14px"><button type="button" class="btn primary block" data-next>${icon('play', 18)}${esc(t('result.nextMovie'))}</button></div>`}
    <div class="guess-list">
      ${round.status === 'lost' || round.status === 'gaveup' ? movieCardHTML(secret, null, { genreName: genreName(data), revealed: true }) : ''}
      ${round.guesses
        .slice()
        .reverse()
        .map((gid) => {
          const m = data.byId.get(gid);
          const cmp = compareMovies(m, secret);
          return movieCardHTML(m, cmp, { genreName: genreName(data), isNew: gid === round.fresh, ice: getSettings().ice });
        })
        .join('')}
    </div>`;
  round.fresh = null;

  // Suche (bleibt als Element erhalten, damit Eingaben einen Sprachwechsel überstehen)
  if (!searchBox) {
    searchBox = createSearch({
      placeholderKey: 'search.movie',
      getIndex: () => searchIndex || [],
      getExclude: () => new Set(game.ctx.round?.guesses || []),
      renderItem: (m) =>
        `${miniPosterHTML(m)}<div class="txt"><div class="name">${esc(movieTitle(m))}</div><div class="sub">${esc(m.year ?? '')}${
          m.originalTitle && m.originalTitle !== movieTitle(m) ? ' · ' + esc(m.originalTitle) : ''
        }</div></div>`,
      onSelect: (m) => game.ctx.round && guess(game.ctx, m.id, apiRef),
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

let apiRef = null;

/** Verarbeitet einen Tipp. */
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

/** Beendet die Runde, zählt die Statistik und zeigt den Ergebnis-Dialog. */
function finish(ctx, status, api) {
  const round = ctx.round;
  round.status = status;
  const stats = recordRound('movie', status === 'won');
  api.rerender();
  const secret = ctx.data.byId.get(round.secretId);
  openResultDialog({
    status,
    guesses: round.guesses.length,
    streak: stats.streak,
    mediaHTML: () =>
      `${posterHTML(secret, { size: 'w185' })}<div><span>${esc(t('reveal.movie'))}</span><b>${esc(movieTitle(secret))}</b><span>${esc(secret.year ?? '')}</span></div>`,
    shareText: () => shareText(ctx),
    nextKey: 'result.nextMovie',
    onNext: () => api.next(),
  });
}

/** Emoji-Raster zum Teilen (Jahr, Box Office, Studio, Freigabe, Score). */
function shareText(ctx) {
  const { round, data } = ctx;
  const secret = data.byId.get(round.secretId);
  const lines = round.guesses.map((gid) => {
    const c = compareMovies(data.byId.get(gid), secret);
    if (c.correct) return '🟩🟩🟩🟩🟩';
    return [c.year.status, c.boxOffice.status, c.studio.status, c.rated.status, c.score.status].map(emoji).join('');
  });
  const score = round.status === 'won' ? round.guesses.length : 'X';
  return `CineGuess 🎬 ${t('home.movie.title')} ${score}/${MAX_GUESSES}\n${lines.join('\n')}`;
}

/** Hinweis-Karte über der Suche. */
function hintCardHTML(h, secret) {
  let value;
  if (h.kind === 'tags') value = (localized(secret.keywords) || []).slice(0, 6).join(', ');
  else if (h.kind === 'tagline') value = localized(secret.tagline);
  else value = secret.leadActor?.name;
  const ic = HINTS.find((x) => x.kind === h.kind).icon;
  // Besetzung: Foto und Name des Hauptdarstellers
  if (h.kind === 'cast' && secret.leadActor) {
    return `
    <div class="hint-card hint-person">${photoHTML(secret.leadActor, 'w185', 'hint-photo')}
      <div><div class="label">${esc(t('hint.cast.name'))}</div><div class="value">${esc(secret.leadActor.name)}</div></div>
    </div>`;
  }
  return `
    <div class="hint-card">${icon(ic, 18)}
      <div><div class="label">${esc(t(`hint.${h.kind}.name`))}</div><div class="value">${esc(value || t('hint.none'))}</div></div>
    </div>`;
}
