/**
 * Modal im Stil des "Choose a hint"-Dialogs: Backdrop-Blur, kondensierte
 * Überschrift, runder X-Button. Rendert sich bei Sprachwechsel neu.
 */
import { esc, html, onLanguageChange } from './dom.js';
import { icon } from './icons.js';
import { t } from '../i18n.js';

let openCount = 0;

/**
 * Öffnet ein Modal.
 * @param {object} opts
 * @param {() => string} opts.title Funktion, die den (übersetzten) Titel liefert
 * @param {(body: HTMLElement, api: object) => void} opts.render füllt den Inhalt
 * @param {() => void} [opts.onClose]
 * @param {boolean} [opts.dismissible=true] Schließen per X/Escape/Backdrop
 * @param {string} [opts.className]
 */
export function openModal({ title, render, onClose, dismissible = true, className = '' }) {
  const id = `modal-title-${++openCount}`;
  const previousFocus = document.activeElement;
  const backdrop = html(`
    <div class="modal-backdrop">
      <div class="modal ${className}" role="dialog" aria-modal="true" aria-labelledby="${id}">
        <div class="modal-head">
          <h2 class="modal-title" id="${id}"></h2>
          ${dismissible ? `<button type="button" class="modal-close">${icon('x', 20)}</button>` : ''}
        </div>
        <div class="modal-body"></div>
      </div>
    </div>`);
  const dialog = backdrop.querySelector('.modal');
  const body = backdrop.querySelector('.modal-body');
  const closeBtn = backdrop.querySelector('.modal-close');
  let closed = false;

  const api = {
    el: dialog,
    close() {
      if (closed) return;
      closed = true;
      offLang();
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      if (previousFocus && previousFocus.focus) previousFocus.focus();
      onClose?.();
    },
    rerender() {
      backdrop.querySelector('.modal-title').textContent = title();
      if (closeBtn) closeBtn.setAttribute('aria-label', t('hint.close'));
      body.innerHTML = '';
      render(body, api);
    },
  };

  function onKey(e) {
    if (e.key === 'Escape' && dismissible) api.close();
    if (e.key === 'Tab') trapFocus(e, dialog);
  }
  const offLang = onLanguageChange(() => api.rerender());

  closeBtn?.addEventListener('click', () => api.close());
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop && dismissible) api.close();
  });
  document.addEventListener('keydown', onKey);
  document.body.append(backdrop);
  api.rerender();
  // Fokus ins Modal (erstes Bedienelement im Inhalt, sonst X-Button)
  const first = body.querySelector('button:not([disabled]), input, [tabindex]') || closeBtn;
  first?.focus({ preventScroll: true });
  return api;
}

/** Hält den Tab-Fokus im Dialog. */
function trapFocus(e, root) {
  const items = [...root.querySelectorAll('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

/**
 * Bestätigungsdialog im App-Stil (statt window.confirm).
 * @returns {Promise<boolean>}
 */
export function confirmDialog({ titleKey, textKey, yesKey, noKey }) {
  return new Promise((resolve) => {
    let answered = false;
    const m = openModal({
      title: () => t(titleKey),
      onClose: () => !answered && resolve(false),
      render(body) {
        body.innerHTML = `
          <p class="modal-sub">${esc(t(textKey))}</p>
          <div class="btn-stack">
            <button type="button" class="btn danger block" data-yes>${esc(t(yesKey))}</button>
            <button type="button" class="btn block" data-no>${esc(t(noKey))}</button>
          </div>`;
        body.querySelector('[data-yes]').onclick = () => {
          answered = true;
          resolve(true);
          m.close();
        };
        body.querySelector('[data-no]').onclick = () => m.close();
      },
    });
  });
}
