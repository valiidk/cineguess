/**
 * Einstieg: Hash-Router (#/, #/movie, #/higher-lower, #/actor, #/stills, #/connect, #/tictactoe),
 * Initialisierung von Sprache und Einstellungen.
 */
import './styles.css';
import { initI18n } from './i18n.js';
import { applySettings } from './lib/settings.js';
import * as home from './home.js';
import * as guessMovie from './games/guessMovie.js';
import * as higherLower from './games/higherLower.js';
import * as whoAmI from './games/whoAmI.js';
import * as stills from './games/stills.js';
import * as connect from './games/connect.js';
import * as tictactoe from './games/tictactoe.js';

const ROUTES = {
  '': home,
  movie: guessMovie,
  'higher-lower': higherLower,
  actor: whoAmI,
  stills,
  connect,
  tictactoe,
};

const view = document.getElementById('view');
const headerEl = document.getElementById('site-header');
let unmount = null;

function route() {
  const name = location.hash.replace(/^#\/?/, '');
  const mod = ROUTES[name] ?? home;
  unmount?.();
  // Offene Dialoge gehören zur vorherigen Seite
  document.querySelectorAll('.modal-backdrop').forEach((n) => n.remove());
  view.innerHTML = '';
  unmount = mod.mount(view, headerEl);
  window.scrollTo({ top: 0 });
}

applySettings();
initI18n();
window.addEventListener('hashchange', route);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', applySettings);
route();

// Nur im Entwicklungsmodus: Zugriff auf den Spielzustand für automatische Tests.
if (import.meta.env.DEV) {
  window.__cineguess = { movie: guessMovie.debugContext, hl: higherLower.debugContext, actor: whoAmI.debugContext, stills: stills.debugContext, connect: connect.debugContext, ttt: tictactoe.debugContext };
}
