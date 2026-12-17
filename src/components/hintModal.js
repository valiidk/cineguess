/**
 * Hint-Modal ("CHOOSE A HINT"): drei Kacheln, verbleibende Nutzungen,
 * "Keep guessing"-Button und X.
 */
import { esc } from './dom.js';
import { icon } from './icons.js';
import { openModal } from './modal.js';
import { t } from '../i18n.js';

/**
 * @param {object} o
 * @param {Array<{kind: string, icon: string, used: boolean}>} o.options
 * @param {() => number} o.remaining
 * @param {(kind: string) => void} o.onPick
 */
export function openHintModal({ options, remaining, onPick }) {
  const m = openModal({
    title: () => t('hint.title'),
    render(body) {
      const left = remaining();
      body.innerHTML = `
        <p class="modal-sub">${esc(t('hint.remaining', { count: left }))}</p>
        <div class="option-grid">
          ${options
            .map(
              (o) => `
            <button type="button" class="option-tile" data-kind="${o.kind}" ${o.used || left <= 0 ? 'disabled' : ''}>
              ${icon(o.icon, 22)}
              <span class="opt-name">${esc(t(`hint.${o.kind}.name`))}</span>
              <span class="opt-desc">${esc(t(`hint.${o.kind}.desc`))}</span>
            </button>`
            )
            .join('')}
        </div>
        <button type="button" class="btn block" style="margin-top:14px" data-keep>${esc(t('hint.keep'))}</button>`;
      body.querySelectorAll('[data-kind]').forEach((b) => {
        b.onclick = () => {
          onPick(b.dataset.kind);
          m.close();
        };
      });
      body.querySelector('[data-keep]').onclick = () => m.close();
    },
  });
  return m;
}
