/**
 * Spiel 2: "Higher or Lower" – endlos, bis man falsch liegt.
 * Die Filmpaare kommen aus den gewählten Paketen. Die verglichene Metrik
 * wechselt pro Runde (Box Office → Score → Jahr). Highscore pro Paket.
 */
import { defineGame } from './base.js';
import { esc } from '../components/dom.js';
import { icon } from '../components/icons.js';
import { openModal } from '../components/modal.js';
import { hlStatsHTML } from '../components/statsBar.js';
import { posterHTML } from '../components/media.js';
import { movieTitle } from '../components/movieCard.js';
import { arrowHTML } from '../components/tiles.js';
import { t } from '../i18n.js';
import { loadMovies } from '../lib/data.js';
import { selectionKey } from '../lib/packs.js';
import { getHighscore, submitHighscore } from '../lib/stats.js';
import { formatMoney } from '../lib/format.js';
import { shuffle } from '../lib/random.js';
import { motionEnabled } from '../lib/settings.js';
import { packNames } from './packLabel.js';

export const METRICS = ['boxOffice', 'score', 'year'];

/** Formatiert einen Wert der Metrik. */
function formatMetric(metric, v) {
  if (v == null) return '–';
  if (metric === 'boxOffice') return esc(formatMoney(v));
  if (metric === 'score') return `${v}<span class="of">/100</span>`;
  return esc(v);
}

/** Highscore-Schlüssel pro Paket-Kombination. */
export function hlKey(selected) {
  return `hl:${selectionKey(selected)}`;
}

/** Ist die Antwort richtig? Gleichstand zählt immer als richtig. */
export function isCorrect(choice, leftValue, rightValue) {
  return choice === 'higher' ? rightValue >= leftValue : rightValue <= leftValue;
}

const game = defineGame({
  id: 'hl',
  packType: 'movie',
  titleKey: 'home.hl.title',
  loadingKey: 'loading.movies',
  loadData: loadMovies,
  newRound(ctx) {
    // Nur Filme mit allen drei Werten kommen infrage.
    const usable = ctx.pool.filter((id) => {
      const m = ctx.data.byId.get(id);
      return m && m.boxOffice > 0 && Number.isFinite(m.score) && Number.isFinite(m.year);
    });
    const deck = shuffle(usable);
    const round = { deck, cursor: 0, metricIndex: 0, streak: 0, status: 'playing', reveal: null, usable: usable.length };
    round.left = takeNext(ctx, round, null);
    round.right = takeNext(ctx, round, round.left);
    ctx.round = round;
  },
  render,
  unmount: () => clearTimeout(timer),
});

export const mount = game.mount;
export const debugContext = game.ctx;
let timer = null;

/** Nächster Film aus dem gemischten Stapel; mischt neu, wenn er leer ist. */
function takeNext(ctx, round, avoid) {
  const metric = METRICS[round.metricIndex % METRICS.length];
  const leftVal = avoid != null ? ctx.data.byId.get(avoid)[metric] : null;
  for (let tries = 0; tries < round.deck.length * 2 + 2; tries++) {
    if (round.cursor >= round.deck.length) {
      round.deck = shuffle(round.deck);
      round.cursor = 0;
    }
    const id = round.deck[round.cursor++];
    if (id === avoid) continue;
    // Möglichst keinen Gleichstand erzeugen (bei kleinen Paketen notfalls doch)
    if (leftVal != null && ctx.data.byId.get(id)[metric] === leftVal && tries < round.deck.length) continue;
    return id;
  }
  return round.deck.find((id) => id !== avoid) ?? null;
}

function cardHTML(movie, metric, { hidden, value, status }) {
  const label = t(`hl.metric.${metric}`);
  const showYear = !(hidden && metric === 'year');
  const cls = status === 'correct' ? 'is-correct' : status === 'wrong' ? 'is-wrong' : '';
  return `
    <article class="card hl-card">
      <div style="width:86px">${posterHTML(movie, { size: 'w185', alt: movieTitle(movie) })}</div>
      <div style="min-width:0">
        <h3>${esc(movieTitle(movie))}</h3>
        <div class="year">${showYear ? esc(movie.year) : '&nbsp;'}</div>
        <div class="tile ${cls}">
          <span class="tile-label">${esc(label)}</span>
          <span class="tile-value" data-value>${hidden ? `<span aria-label="${esc(t('hl.hidden'))}">?</span>` : value}</span>
        </div>
      </div>
    </article>`;
}

function render(view, ctx, api) {
  const r = ctx.round;
  const key = hlKey(ctx.selected);
  if (r.usable < 2) {
    view.innerHTML = `<div class="error-box">${esc(t('hl.notEnough'))}</div>`;
    return;
  }
  const metric = METRICS[r.metricIndex % METRICS.length];
  const left = ctx.data.byId.get(r.left);
  const right = ctx.data.byId.get(r.right);
  const revealed = r.reveal;
  view.innerHTML = `
    ${hlStatsHTML(r.streak, Math.max(getHighscore(key), r.streak))}
    <p class="pack-line">${icon('package', 13)}${esc(t('packs.active', { names: packNames(ctx) }))}</p>
    <div class="hl-metric"><div class="label">${esc(t('hl.compare'))}</div><div class="metric" aria-live="polite">${esc(t(`hl.metric.${metric}`))}</div></div>
    <div class="hl-stage${r.slide ? ' slide' : ''}">
      ${cardHTML(left, metric, { hidden: false, value: formatMetric(metric, left[metric]) })}
      <div class="hl-vs" aria-hidden="true">VS</div>
      ${cardHTML(right, metric, {
        hidden: !revealed,
        value: revealed ? formatMetric(metric, right[metric]) + arrowHTML(right[metric] === left[metric] ? null : right[metric] > left[metric] ? 'up' : 'down') : '',
        status: revealed?.status,
      })}
    </div>
    <p class="hl-metric" style="margin:14px 0 0"><span class="label">${esc(t('hl.question'))}</span></p>
    <div class="hl-buttons">
      <button type="button" class="btn" data-choice="higher" ${r.status !== 'playing' ? 'disabled' : ''}>${icon('arrow-up', 18)}${esc(t('hl.higher'))}</button>
      <button type="button" class="btn" data-choice="lower" ${r.status !== 'playing' ? 'disabled' : ''}>${icon('arrow-down', 18)}${esc(t('hl.lower'))}</button>
    </div>
    ${r.status === 'over' ? `<div style="margin-top:12px"><button type="button" class="btn primary block" data-again>${icon('rotate-ccw', 18)}${esc(t('hl.again'))}</button></div>` : ''}`;
  r.slide = false;

  view.querySelectorAll('[data-choice]').forEach((b) => (b.onclick = () => answer(ctx, b.dataset.choice, api, view)));
  view.querySelector('[data-again]')?.addEventListener('click', () => api.next());
}

/** Auswertung einer Antwort mit Count-up-Animation. */
function answer(ctx, choice, api, view) {
  const r = ctx.round;
  if (r.status !== 'playing') return;
  const metric = METRICS[r.metricIndex % METRICS.length];
  const lv = ctx.data.byId.get(r.left)[metric];
  const rv = ctx.data.byId.get(r.right)[metric];
  const ok = isCorrect(choice, lv, rv);
  r.status = 'reveal';
  r.reveal = { status: ok ? 'correct' : 'wrong' };
  api.rerender();
  countUp(view.querySelectorAll('[data-value]')[1], metric, rv, () => {
    if (ok) {
      r.streak += 1;
      submitHighscore(hlKey(ctx.selected), r.streak);
      timer = setTimeout(() => {
        // Unterer Film rutscht nach oben, ein neuer folgt.
        r.left = r.right;
        r.metricIndex += 1;
        r.right = takeNext(ctx, r, r.left);
        r.reveal = null;
        r.status = 'playing';
        r.slide = motionEnabled();
        api.rerender();
      }, motionEnabled() ? 700 : 150);
    } else {
      r.status = 'over';
      const record = submitHighscore(hlKey(ctx.selected), r.streak);
      api.rerender();
      gameOver(ctx, api, record);
    }
  });
}

/** Zählt den Wert von 0 hoch (respektiert "Animationen reduzieren"). */
function countUp(el, metric, value, done) {
  if (!el || !motionEnabled()) {
    done();
    return;
  }
  const start = metric === 'year' ? Math.max(0, value - 60) : 0;
  const t0 = performance.now();
  const dur = 750;
  const arrow = el.querySelector('.arrow')?.outerHTML || '';
  function step(now) {
    const p = Math.min(1, (now - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    const v = p < 1 ? Math.round(start + (value - start) * eased) : value;
    el.innerHTML = formatMetric(metric, v) + (p < 1 ? '' : arrow);
    if (p < 1) requestAnimationFrame(step);
    else done();
  }
  requestAnimationFrame(step);
}

function gameOver(ctx, api, record) {
  const r = ctx.round;
  const m = openModal({
    title: () => t('hl.gameOver'),
    render(body) {
      body.innerHTML = `
        <p class="result-big">${esc(t('hl.score', { count: r.streak }))}<br>
        <strong>${esc(record && r.streak > 0 ? t('hl.newRecord') : t('hl.record', { count: getHighscore(hlKey(ctx.selected)) }))}</strong></p>
        <div class="btn-stack">
          <button type="button" class="btn primary block" data-again>${icon('rotate-ccw', 18)}${esc(t('hl.again'))}</button>
          <button type="button" class="btn block" data-packs>${icon('package', 18)}${esc(t('nav.packs'))}</button>
        </div>`;
      body.querySelector('[data-again]').onclick = () => {
        m.close();
        api.next();
      };
      body.querySelector('[data-packs]').onclick = () => {
        m.close();
        api.showPicker();
      };
    },
  });
}
