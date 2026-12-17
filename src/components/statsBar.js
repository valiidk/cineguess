/**
 * Kleine Statistik oben im Spiel: Runden, Siege, aktuelle Siegesserie.
 */
import { esc } from './dom.js';
import { icon } from './icons.js';
import { t } from '../i18n.js';

/** @param {{rounds:number, wins:number, streak:number}} s */
export function statsHTML(s) {
  return `
    <div class="stats-row" aria-label="${esc(t('stats.rounds'))}">
      <span class="stat">${icon('play', 13)}${esc(t('stats.rounds'))} <b>${s.rounds}</b></span>
      <span class="stat">${icon('trophy', 13)}${esc(t('stats.wins'))} <b>${s.wins}</b></span>
      <span class="stat">${icon('trending-up', 13)}${esc(t('stats.streak'))} <b>${s.streak}</b></span>
    </div>`;
}

/** Variante für Higher or Lower: Serie und Highscore. */
export function hlStatsHTML(streak, best) {
  return `
    <div class="stats-row">
      <span class="stat">${icon('trending-up', 13)}${esc(t('hl.streak'))} <b data-streak>${streak}</b></span>
      <span class="stat">${icon('trophy', 13)}${esc(t('hl.highscore'))} <b data-best>${best}</b></span>
    </div>`;
}
