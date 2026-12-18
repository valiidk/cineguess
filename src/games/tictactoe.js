/**
 * Spiel 6: "Tic-Tac-Toe" – 1 gegen 1 an einem Gerät.
 *
 * 3×3-Brett: links drei Stars (meist männlich), oben drei Eigenschaften.
 * Spieler 1 (Rot) und Spieler 2 (Blau) sind abwechselnd dran. Wer dran ist,
 * wählt ein freies Feld und nennt einen Film. Passt er, bekommt das Feld das
 * Poster mit dem Rahmen in der Spielerfarbe. Passt er nicht (oder jemand
 * passt), ist der andere dran. Drei Felder in einer Reihe gewinnen.
 *
 * Keine Pakete: Die Suche und die Prüfung laufen immer über alle Filme.
 */
import { renderHeader } from '../components/header.js';
import { loaderHTML, errorHTML } from '../components/loader.js';
import { esc, toast } from '../components/dom.js';
import { icon } from '../components/icons.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { createSearch } from '../components/searchBox.js';
import { movieTitle } from '../components/movieCard.js';
import { miniPosterHTML, posterHTML, photoHTML } from '../components/media.js';
import { t, localized } from '../i18n.js';
import { loadMovies, loadActors, loadCredits } from '../lib/data.js';
import { buildIndex, movieTexts } from '../lib/search.js';
import { buildCastIndex } from '../lib/connect.js';
import { getTttScore, recordTtt } from '../lib/stats.js';
import { generateBoard, fitsCell, cellSolutions, winnerOf, isFull, filmsByActor, fameIndex, knownRoles, swapCandidates } from '../lib/tictactoe.js';
import { normalize } from '../lib/format.js';

/** Zustand überlebt Seiten- und Sprachwechsel. */
const ctx = { data: null, round: null, nextStarter: 0 };
export const debugContext = ctx;

const CRIT_ICON = {
  genre: 'tag', year: 'calendar', start: 'film', letters: 'film', oneWord: 'film', digit: 'film',
  score: 'star', box: 'banknote', rated: 'eye', director: 'clapperboard', costar: 'user',
};

const playerName = (p) => t(`ttt.player${p}`);

/** Beschriftung eines Spalten-Kriteriums: { label, value }. */
export function critText(c) {
  const genres = ctx.data?.genres || {};
  switch (c.kind) {
    case 'genre':
      return { label: t('ttt.l.genre'), value: localized(genres[c.genre]) || String(c.genre) };
    case 'year':
      return {
        label: t('ttt.l.year'),
        value: c.from != null && c.to != null ? `${c.from}–${c.to}` : c.from != null ? t('ttt.v.from', { n: c.from }) : t('ttt.v.to', { n: c.to }),
      };
    case 'start':
      return { label: t('ttt.l.start'), value: `${c.from.toUpperCase()}–${c.to.toUpperCase()}` };
    case 'letters': {
      const up = c.letters.map((l) => l.toUpperCase());
      return { label: t('ttt.l.letters'), value: `${up.slice(0, -1).join(', ')} ${t('ttt.v.or')} ${up[up.length - 1]}` };
    }
    case 'oneWord':
      return { label: t('ttt.l.title'), value: t('ttt.v.oneWord') };
    case 'digit':
      return { label: t('ttt.l.title'), value: t('ttt.v.digit') };
    case 'score':
      return { label: t('ttt.l.score'), value: c.min != null ? t('ttt.v.from', { n: `${c.min}/100` }) : t('ttt.v.under', { n: `${c.max}/100` }) };
    case 'box':
      return { label: t('ttt.l.box'), value: t(c.min != null ? 'ttt.v.boxOver' : 'ttt.v.boxUnder', { n: Math.round((c.min ?? c.max) / 1e6) }) };
    case 'rated':
      return { label: t('ttt.l.rated'), value: c.rating };
    case 'director':
      return { label: t('ttt.l.director'), value: c.name };
    case 'costar':
      return { label: t('ttt.l.costar'), value: c.name };
    default:
      return { label: '', value: '' };
  }
}

function newRound() {
  const { movies, actors, castIndex } = ctx.data;
  const board = generateBoard(movies, actors, castIndex);
  const starter = ctx.nextStarter;
  ctx.nextStarter = 1 - starter;
  ctx.round = board && {
    board,
    cells: Array.from({ length: 9 }, () => ({ owner: null, movieId: null })),
    turn: starter,
    status: 'playing', // "won" | "draw"
    winner: null,
    line: null,
    flash: null, // { cell, ok } für die kurze Animation nach einem Versuch
    examples: null, // Beispiel-Lösungen für leere Felder am Ende
  };
  if (!board) ctx.round = { empty: true };
}

async function loadData() {
  const [m, a, credits] = await Promise.all([loadMovies(), loadActors(), loadCredits()]);
  return {
    get filmsByActor() {
      if (!this.films) this.films = filmsByActor(this.movies, this.castIndex);
      return this.films;
    },
    movies: m.movies,
    byId: m.byId,
    genres: m.genres,
    actors: a.actors,
    castIndex: buildCastIndex(m.movies, credits),
    // für das Tauschen der Stars
    films: null,
    fame: fameIndex(m.movies),
    known: knownRoles(m.movies),
    searchIndex: buildIndex(m.movies, movieTexts),
  };
}

export function mount(view, headerEl) {
  let alive = true;

  const header = () => renderHeader(headerEl, { titleKey: 'home.ttt.title', back: true });

  async function init() {
    header();
    if (!ctx.data) {
      view.innerHTML = loaderHTML('loading.ttt');
      try {
        ctx.data = await loadData();
      } catch {
        if (alive) {
          view.innerHTML = errorHTML();
          view.querySelector('[data-retry]').onclick = init;
        }
        return;
      }
      if (!alive) return;
    }
    if (!ctx.round) newRound();
    draw();
  }

  function draw() {
    if (!alive || !ctx.data || !ctx.round) return;
    header();
    render(view, draw);
  }

  const onLang = () => draw();
  const onReset = () => draw();
  window.addEventListener('languagechange', onLang);
  window.addEventListener('statsreset', onReset);
  init();

  return () => {
    alive = false;
    window.removeEventListener('languagechange', onLang);
    window.removeEventListener('statsreset', onReset);
  };
}

function scoreHTML() {
  const s = getTttScore();
  const turn = ctx.round?.status === 'playing' ? ctx.round.turn : null;
  return `
    <div class="ttt-score">
      <div class="ttt-player p0${turn === 0 ? ' is-turn' : ''}"><span class="dot"></span><span class="nm">${esc(playerName(0))}</span><b>${s.red}</b></div>
      <div class="ttt-draws">${esc(t('ttt.draws'))} <b>${s.draws}</b></div>
      <div class="ttt-player p1${turn === 1 ? ' is-turn' : ''}"><b>${s.blue}</b><span class="nm">${esc(playerName(1))}</span><span class="dot"></span></div>
    </div>`;
}

function statusHTML(round) {
  if (round.status === 'won') {
    return `<div class="ttt-status p${round.winner}">${icon('trophy', 18)}<b>${esc(t('ttt.win', { player: playerName(round.winner) }))}</b></div>`;
  }
  if (round.status === 'draw') return `<div class="ttt-status">${icon('users', 18)}<b>${esc(t('ttt.draw'))}</b></div>`;
  return `<div class="ttt-status p${round.turn}" aria-live="polite"><span class="dot"></span><b>${esc(t('ttt.turn', { player: playerName(round.turn) }))}</b>
    <span class="sub">${esc(t('ttt.turnHint'))}</span></div>`;
}

function colHeadHTML(c) {
  const { label, value } = critText(c);
  const person = c.kind === 'costar' || c.kind === 'director';
  return `<div class="ttt-col">
    ${person ? photoHTML(c, 'w185', 'ttt-col-photo') : `<span class="ttt-col-icon">${icon(CRIT_ICON[c.kind] || 'tag', 16)}</span>`}
    <span class="ttt-col-label">${esc(label)}</span><span class="ttt-col-value">${esc(value)}</span></div>`;
}

/** Zeilen-Star; solange die Zeile leer ist, lässt er sich per Tipp tauschen. */
function rowHeadHTML(round, a, r) {
  const free = round.status === 'playing' && [0, 1, 2].every((c) => round.cells[r * 3 + c].owner == null);
  if (!free) return `<div class="ttt-row">${photoHTML(a, 'w185', 'ttt-row-photo')}<span>${esc(a.name)}</span></div>`;
  return `<button type="button" class="ttt-row can-swap" data-row="${r}" aria-label="${esc(t('ttt.swapLabel', { actor: a.name }))}" title="${esc(t('ttt.swapLabel', { actor: a.name }))}">
    <span class="ttt-row-photo-wrap">${photoHTML(a, 'w185', 'ttt-row-photo')}<span class="ttt-swap-icon">${icon('rotate-ccw', 12)}</span></span><span>${esc(a.name)}</span></button>`;
}

function cellHTML(round, i) {
  const cell = round.cells[i];
  const { board } = round;
  const actor = board.rows[Math.floor(i / 3)];
  const crit = critText(board.cols[i % 3]);
  const label = t('ttt.cellLabel', { actor: actor.name, crit: `${crit.label} ${crit.value}` });
  const flash = round.flash?.cell === i ? (round.flash.ok ? ' flash-ok' : ' flash-bad') : '';
  const win = round.line?.includes(i) ? ' is-win' : '';
  if (cell.owner != null) {
    const m = ctx.data.byId.get(cell.movieId);
    return `<div class="ttt-cell owned p${cell.owner}${win}${flash}" role="gridcell" aria-label="${esc(`${label}: ${movieTitle(m)} (${playerName(cell.owner)})`)}">
      ${posterHTML(m, { size: 'w185' })}<span class="ttt-badge">${cell.owner + 1}</span>
      <span class="ttt-cell-title">${esc(movieTitle(m))}</span></div>`;
  }
  const example = round.examples?.[i];
  if (round.status !== 'playing') {
    return `<div class="ttt-cell is-empty is-over" role="gridcell" aria-label="${esc(label)}">
      ${example ? `<span class="ttt-example"><small>${esc(t('ttt.example'))}</small>${esc(movieTitle(example))}</span>` : ''}</div>`;
  }
  return `<button type="button" class="ttt-cell is-empty turn-p${round.turn}${flash}" data-cell="${i}" aria-label="${esc(label)}">${icon('search', 18)}</button>`;
}

function render(view, redraw) {
  const round = ctx.round;
  if (round.empty) {
    view.innerHTML = `<div class="error-box"><p>${esc(t('ttt.noBoard'))}</p></div>`;
    return;
  }
  const { board } = round;
  view.innerHTML = `
    ${scoreHTML()}
    ${statusHTML(round)}
    <div class="ttt-board" role="grid">
      <div class="ttt-corner">${icon('grid-3x3', 22)}</div>
      ${board.cols.map(colHeadHTML).join('')}
      ${board.rows.map((a, r) => rowHeadHTML(round, a, r) + [0, 1, 2].map((c) => cellHTML(round, r * 3 + c)).join('')).join('')}
    </div>
    <div class="ttt-actions">
      ${round.status === 'playing' ? `<button type="button" class="btn small" data-pass>${icon('rotate-ccw', 16)}${esc(t('ttt.pass'))}</button>` : ''}
      <button type="button" class="btn ${round.status === 'playing' ? 'small' : 'primary block'}" data-new>${icon('play', 16)}${esc(t('ttt.newGame'))}</button>
    </div>
    <p class="ttt-rules">${esc(t('ttt.rules'))}</p>`;
  round.flash = null;

  view.querySelectorAll('[data-row]').forEach((b) => {
    b.onclick = () => openSwap(Number(b.dataset.row), redraw);
  });
  view.querySelectorAll('[data-cell]').forEach((b) => {
    b.onclick = () => openCell(Number(b.dataset.cell), redraw);
  });
  view.querySelector('[data-pass]')?.addEventListener('click', () => {
    round.turn = 1 - round.turn;
    toast(t('ttt.passed', { player: playerName(round.turn) }));
    redraw();
  });
  view.querySelector('[data-new]').onclick = async () => {
    const started = round.cells.some((c) => c.owner != null);
    if (round.status === 'playing' && started) {
      const ok = await confirmDialog({ titleKey: 'ttt.confirmTitle', textKey: 'ttt.confirmText', yesKey: 'ttt.confirmYes', noKey: 'ttt.confirmNo' });
      if (!ok) return;
    }
    newRound();
    redraw();
    window.scrollTo({ top: 0 });
  };
}

/** Star antippen: Liste aller passenden Stars, einer ersetzt die Zeile. */
function openSwap(r, redraw) {
  const round = ctx.round;
  if (round.status !== 'playing') return;
  const current = round.board.rows[r];
  const list = swapCandidates(round.board, ctx.data.actors, ctx.data.filmsByActor, ctx.data.castIndex, ctx.data.fame, ctx.data.known);
  let query = '';
  const modal = openModal({
    className: 'ttt-modal ttt-swap',
    title: () => t('ttt.swapTitle'),
    render(body) {
      body.innerHTML = `
        <div class="ttt-ask">${photoHTML(current, 'w185', 'ttt-row-photo')}
          <div><b>${esc(current.name)}</b><span class="ttt-ask-crit">${esc(t('ttt.swapSub'))}</span></div></div>
        <label class="search-field small"><span class="sr-only">${esc(t('ttt.swapSearch'))}</span>
          <input type="text" autocomplete="off" spellcheck="false" placeholder="${esc(t('ttt.swapSearch'))}" value="${esc(query)}">${icon('search', 20)}</label>
        <ul class="ttt-swap-list" role="listbox"></ul>`;
      const input = body.querySelector('input');
      const ul = body.querySelector('ul');
      const fill = () => {
        const q = normalize(query);
        const hits = q ? list.filter((x) => normalize(x.actor.name).includes(q)) : list;
        ul.innerHTML = hits.length
          ? hits
              .map(
                (x, n) => `<li><button type="button" class="ttt-swap-item" data-n="${list.indexOf(x)}">${photoHTML(x.actor, 'w185', 'ttt-swap-photo')}
                  <span class="txt"><span class="name">${esc(x.actor.name)}</span><span class="sub">${esc(t('ttt.swapCount', { count: x.count }))}</span></span></button></li>`
              )
              .join('')
          : `<li class="search-empty">${esc(t('search.none'))}</li>`;
      };
      fill();
      input.addEventListener('input', () => {
        query = input.value;
        fill();
      });
      ul.addEventListener('click', (e) => {
        const b = e.target.closest('[data-n]');
        if (!b) return;
        const a = list[Number(b.dataset.n)].actor;
        round.board.rows[r] = { id: a.id, name: a.name, photoUrl: a.photoUrl || null, gender: a.gender };
        modal.close();
        toast(t('ttt.swapped', { old: current.name, actor: a.name }));
        redraw();
      });
    },
  });
}

/** Feld gewählt: Dialog mit Suche öffnen. */
function openCell(i, redraw) {
  const round = ctx.round;
  if (round.status !== 'playing' || round.cells[i].owner != null) return;
  const actor = round.board.rows[Math.floor(i / 3)];
  const crit = critText(round.board.cols[i % 3]);
  const player = round.turn;
  let search = null;
  const modal = openModal({
    className: `ttt-modal p${player}`,
    title: () => t('ttt.turn', { player: playerName(player) }),
    onClose: () => search?.destroy(),
    render(body) {
      search?.destroy();
      body.innerHTML = `
        <div class="ttt-ask">
          ${photoHTML(actor, 'w185', 'ttt-row-photo')}
          <div><b>${esc(t('ttt.cellAsk', { actor: actor.name }))}</b>
          <span class="ttt-ask-crit">${icon(CRIT_ICON[round.board.cols[i % 3].kind] || 'tag', 14)}${esc(crit.label)}: <b>${esc(crit.value)}</b></span></div>
        </div>
        <div data-slot></div>`;
      search = createSearch({
        placeholderKey: 'search.movie',
        getIndex: () => ctx.data.searchIndex,
        getExclude: () => new Set(round.cells.map((c) => c.movieId).filter(Boolean)),
        renderItem: (m) =>
          `${miniPosterHTML(m)}<div class="txt"><div class="name">${esc(movieTitle(m))}</div><div class="sub">${esc(m.year ?? '')}</div></div>`,
        onSelect: (m) => {
          modal.close();
          submit(i, m, redraw);
        },
      });
      body.querySelector('[data-slot]').replaceWith(search.el);
      setTimeout(() => search.focus(), 30);
    },
  });
}

/** Film für ein Feld prüfen, Feld vergeben oder Zug weitergeben. */
function submit(i, movie, redraw) {
  const round = ctx.round;
  if (round.status !== 'playing' || round.cells[i].owner != null) return;
  if (round.cells.some((c) => c.movieId === movie.id)) return;
  const player = round.turn;
  if (fitsCell(round.board, i, movie, ctx.data.castIndex)) {
    round.cells[i] = { owner: player, movieId: movie.id };
    round.flash = { cell: i, ok: true };
    const win = winnerOf(round.cells);
    if (win) return finish(win.player, win.line, redraw);
    if (isFull(round.cells)) return finish(null, null, redraw);
    round.turn = 1 - player;
    toast(t('ttt.correct', { player: playerName(player) }));
  } else {
    round.flash = { cell: i, ok: false };
    round.turn = 1 - player;
    toast(t('ttt.wrong', { title: movieTitle(movie), player: playerName(round.turn) }), 2800);
  }
  redraw();
}

function finish(winner, line, redraw) {
  const round = ctx.round;
  round.status = winner == null ? 'draw' : 'won';
  round.winner = winner;
  round.line = line;
  recordTtt(winner);
  document.querySelectorAll('.toast').forEach((n) => n.remove());
  // Für leere Felder je einen bekannten passenden Film zeigen
  const used = new Set(round.cells.map((c) => c.movieId).filter(Boolean));
  round.examples = round.cells.map((c, i) => {
    if (c.owner != null) return null;
    const list = cellSolutions(round.board, i, ctx.data.movies, ctx.data.castIndex).filter((m) => !used.has(m.id));
    list.sort((a, b) => (b.votes || 0) - (a.votes || 0));
    const pick = list[0] || null;
    if (pick) used.add(pick.id); // jedes Beispiel nur einmal
    return pick;
  });
  redraw();
  const m = openModal({
    className: winner == null ? 'ttt-modal' : `ttt-modal p${winner}`,
    title: () => (winner == null ? t('ttt.draw') : t('ttt.win', { player: playerName(winner) })),
    render(body) {
      const s = getTttScore();
      body.innerHTML = `
        <p class="modal-sub">${esc(t(winner == null ? 'ttt.drawText' : 'ttt.winText'))}</p>
        <div class="ttt-score in-modal">
          <div class="ttt-player p0"><span class="dot"></span><span class="nm">${esc(playerName(0))}</span><b>${s.red}</b></div>
          <div class="ttt-draws">${esc(t('ttt.draws'))} <b>${s.draws}</b></div>
          <div class="ttt-player p1"><b>${s.blue}</b><span class="nm">${esc(playerName(1))}</span><span class="dot"></span></div>
        </div>
        <div class="btn-stack">
          <button type="button" class="btn primary block" data-again>${icon('play', 18)}${esc(t('ttt.newGame'))}</button>
          <button type="button" class="btn small block" data-board>${esc(t('ttt.viewBoard'))}</button>
        </div>`;
      body.querySelector('[data-again]').onclick = () => {
        m.close();
        newRound();
        redraw();
      };
      body.querySelector('[data-board]').onclick = () => m.close();
    },
  });
}

