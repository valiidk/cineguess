/**
 * Kopfzeile: Zurück-Button (in Spielen), Titel, Paket-Symbol (in Spielen)
 * und Zahnrad für die Einstellungen (überall).
 */
import { esc } from './dom.js';
import { icon } from './icons.js';
import { t } from '../i18n.js';
import { openSettings } from './settingsModal.js';

/**
 * Rendert den Header neu.
 * @param {HTMLElement} el
 * @param {{titleKey?: string, back?: boolean, onPacks?: (() => void)|null}} o
 */
export function renderHeader(el, { titleKey = null, back = false, onPacks = null }) {
  el.innerHTML = `
    <div>${back ? `<a class="icon-btn round" href="#/" aria-label="${esc(t('nav.back'))}">${icon('chevron-left', 22)}</a>` : ''}</div>
    <div class="title">${titleKey ? esc(t(titleKey)) : `Cine<span class="accent">Guess</span>`}</div>
    <div class="header-actions">
      ${onPacks ? `<button type="button" class="icon-btn" data-packs aria-label="${esc(t('nav.packs'))}" title="${esc(t('nav.packs'))}">${icon('package', 20)}</button>` : ''}
      <button type="button" class="icon-btn" data-settings aria-label="${esc(t('nav.settings'))}" title="${esc(t('nav.settings'))}">${icon('settings', 20)}</button>
    </div>`;
  el.querySelector('[data-settings]').onclick = () => openSettings();
  el.querySelector('[data-packs]')?.addEventListener('click', onPacks);
}

