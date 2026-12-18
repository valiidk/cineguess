/**
 * Startseite: drei große Spielkarten mit Icon, Kurzbeschreibung und Serie.
 * Lädt bewusst keine großen JSON-Dateien.
 */
import { renderHeader } from './components/header.js';
import { esc } from './components/dom.js';
import { icon } from './components/icons.js';
import { t } from './i18n.js';
import { getStats, bestHighscore, getTttScore } from './lib/stats.js';

const GAMES = [
  { route: '#/movie', key: 'movie', icon: 'clapperboard' },
  { route: '#/higher-lower', key: 'hl', icon: 'trending-up' },
  { route: '#/actor', key: 'actor', icon: 'users' },
  { route: '#/stills', key: 'stills', icon: 'film' },
  { route: '#/connect', key: 'connect', icon: 'link' },
  { route: '#/tictactoe', key: 'ttt', icon: 'grid-3x3' },
];

export function mount(view, headerEl) {
  function draw() {
    renderHeader(headerEl, {});
    view.innerHTML = `
      <section class="hero">
        <h1>Cine<span class="accent">Guess</span></h1>
        <p>${esc(t('app.tagline'))}</p>
      </section>
      <nav class="game-cards">
        ${GAMES.map((g) => {
          let streak;
          if (g.key === 'hl') streak = t('home.highscore', { count: bestHighscore() });
          else if (g.key === 'ttt') streak = t('home.ttt.score', getTttScore());
          else {
            const s = getStats(g.key).streak;
            streak = s ? t('home.streak', { count: s }) : t('home.noStreak');
          }
          return `
            <a class="card game-card" href="${g.route}">
              <span class="gi">${icon(g.icon, 28)}</span>
              <span>
                <h2>${esc(t(`home.${g.key}.title`))}</h2>
                <p>${esc(t(`home.${g.key}.desc`))}</p>
                <span class="streak">${icon('trophy', 14)}${esc(streak)}</span>
              </span>
            </a>`;
        }).join('')}
      </nav>`;
  }
  draw();
  window.addEventListener('languagechange', draw);
  window.addEventListener('statsreset', draw);
  return () => {
    window.removeEventListener('languagechange', draw);
    window.removeEventListener('statsreset', draw);
  };
}
