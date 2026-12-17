/**
 * Paket-Auswahl als Kachelraster im Stil der Hint-Kacheln.
 *
 * - Antippen einer Kachel startet sofort mit genau diesem Paket.
 * - Der Haken oben rechts wählt Pakete für eine Kombination; sobald
 *   mindestens eins gewählt ist, erscheint unten "Start".
 * - Pakete mit weniger als MIN_PACK_SIZE Einträgen sind ausgegraut.
 */
import { esc, html } from './dom.js';
import { icon } from './icons.js';
import { t } from '../i18n.js';
import { isSelectable } from '../lib/packs.js';

/**
 * @param {object} o
 * @param {"movie"|"actor"} o.type
 * @param {Array} o.packs alle Pakete aus packs.json
 * @param {string[]} o.selected vorausgewählte Pakete
 * @param {(ids: string[]) => void} o.onStart
 * @param {() => void} [o.onCancel] zeigt "Zurück zum Spiel", wenn gesetzt
 */
export function createPackPicker({ type, packs, selected, onStart, onCancel }) {
  const list = packs.filter((p) => p.type === type);
  let chosen = new Set(selected.filter((id) => list.some((p) => p.id === id && isSelectable(p))));
  const root = html('<section class="pack-picker" aria-labelledby="picker-title"></section>');
  const bar = html('<div class="picker-bar"><div class="inner"></div></div>');

  function render() {
    root.innerHTML = `
      <div class="picker-head">
        <h2 id="picker-title">${esc(t('packs.title'))}</h2>
        <p>${esc(t('packs.subtitle'))}</p>
      </div>
      <div class="pack-grid">
        ${list.map(tileHTML).join('')}
      </div>`;
    root.querySelectorAll('[data-start]').forEach((b) => {
      b.onclick = () => onStart([b.dataset.start]);
    });
    root.querySelectorAll('[data-toggle]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.toggle;
        chosen.has(id) ? chosen.delete(id) : chosen.add(id);
        render();
        root.querySelector(`[data-toggle="${CSS.escape(id)}"]`)?.focus();
      };
    });
    renderBar();
  }

  function tileHTML(p) {
    const ok = isSelectable(p);
    const on = chosen.has(p.id);
    const name = t(p.nameKey);
    const count = ok ? t(`packs.count.${type}`, { count: p.ids.length }) : t('packs.tooSmall');
    return `
      <div class="pack-tile${on ? ' is-selected' : ''}" data-pack="${esc(p.id)}">
        <button type="button" class="option-tile" data-start="${esc(p.id)}" ${ok ? '' : 'disabled'}>
          ${icon(p.icon, 24)}
          <span class="opt-name">${esc(name)}</span>
          <span class="opt-count">${esc(count)}</span>
          <span class="opt-desc">${esc(t(p.descKey))}</span>
        </button>
        <button type="button" class="pack-check" role="checkbox" aria-checked="${on}" data-toggle="${esc(p.id)}"
          aria-label="${esc(t('packs.toggle', { name }))}" ${ok ? '' : 'disabled'}>${icon('check', 16)}</button>
      </div>`;
  }

  function renderBar() {
    const inner = bar.querySelector('.inner');
    const n = chosen.size;
    bar.hidden = !n && !onCancel;
    inner.innerHTML = `
      ${onCancel ? `<button type="button" class="btn" data-cancel>${esc(t('packs.back'))}</button>` : ''}
      ${n ? `<button type="button" class="btn primary" data-go>${icon('play', 18)}${esc(t('packs.start', { count: n }))}</button>` : ''}`;
    inner.querySelector('[data-go]')?.addEventListener('click', () => onStart([...chosen]));
    inner.querySelector('[data-cancel]')?.addEventListener('click', () => onCancel());
  }

  render();
  return {
    el: root,
    bar,
    render,
    getChosen: () => [...chosen],
  };
}
