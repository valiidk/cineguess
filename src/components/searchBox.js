/**
 * Suchleiste mit Autocomplete (Combobox-Pattern, tastaturbedienbar:
 * Pfeil hoch/runter, Enter, Escape).
 */
import { esc, html, onLanguageChange } from './dom.js';
import { icon } from './icons.js';
import { t } from '../i18n.js';
import { search } from '../lib/search.js';

let uid = 0;

/**
 * @param {object} opts
 * @param {string} opts.placeholderKey i18n-Schlüssel für den Platzhalter
 * @param {() => Array} opts.getIndex liefert den Suchindex (alle Einträge)
 * @param {() => Set} [opts.getExclude] bereits getippte IDs
 * @param {(item) => string} opts.renderItem HTML für einen Treffer
 * @param {(item) => void} opts.onSelect
 */
export function createSearch({ placeholderKey, getIndex, getExclude = () => new Set(), renderItem, onSelect }) {
  const id = `search-${++uid}`;
  const root = html(`
    <div class="search">
      <label class="search-field">
        <span class="sr-only" data-label></span>
        <input type="text" role="combobox" autocomplete="off" spellcheck="false"
          aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-list" id="${id}">
        ${icon('search', 22)}
      </label>
      <ul class="search-list" id="${id}-list" role="listbox" hidden></ul>
      <div class="sr-only" aria-live="polite" data-live></div>
    </div>`);
  const input = root.querySelector('input');
  const list = root.querySelector('.search-list');
  const live = root.querySelector('[data-live]');
  let results = [];
  let active = -1;
  let disabled = false;

  function applyTexts() {
    input.placeholder = t(placeholderKey);
    root.querySelector('[data-label]').textContent = t(placeholderKey);
    if (!list.hidden) renderList();
  }

  function renderList() {
    if (!input.value.trim()) {
      close();
      return;
    }
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (!results.length) {
      list.innerHTML = `<li class="search-empty" role="option" aria-disabled="true">${esc(t('search.none'))}</li>`;
    } else {
      list.innerHTML = results
        .map(
          (item, n) =>
            `<li class="search-item" role="option" id="${id}-opt-${n}" data-n="${n}" aria-selected="${n === active}">${renderItem(item)}</li>`
        )
        .join('');
    }
    if (active >= 0) {
      input.setAttribute('aria-activedescendant', `${id}-opt-${active}`);
      list.querySelector(`[data-n="${active}"]`)?.scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
    live.textContent = t('search.results', { count: results.length });
  }

  function update() {
    results = search(getIndex(), input.value, { exclude: getExclude() });
    active = results.length ? 0 : -1;
    renderList();
  }

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function choose(n) {
    const item = results[n];
    if (!item || disabled) return;
    input.value = '';
    results = [];
    close();
    onSelect(item);
  }

  input.addEventListener('input', update);
  input.addEventListener('focus', () => input.value && update());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault();
      active = (active + 1) % results.length;
      renderList();
    } else if (e.key === 'ArrowUp' && results.length) {
      e.preventDefault();
      active = (active - 1 + results.length) % results.length;
      renderList();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (active >= 0) choose(active);
    } else if (e.key === 'Escape') {
      close();
    }
  });
  // mousedown statt click, damit das Blur-Event die Liste nicht vorher schließt
  list.addEventListener('mousedown', (e) => {
    const li = e.target.closest('.search-item');
    if (li) {
      e.preventDefault();
      choose(Number(li.dataset.n));
    }
  });
  // Zusätzlich "click" für Hilfstechnologien, die nur Klicks auslösen
  list.addEventListener('click', (e) => {
    const li = e.target.closest('.search-item');
    if (li) choose(Number(li.dataset.n));
  });
  input.addEventListener('blur', () => setTimeout(close, 120));

  const off = onLanguageChange(applyTexts);
  applyTexts();

  return {
    el: root,
    input,
    focus: () => input.focus({ preventScroll: true }),
    setDisabled(v) {
      disabled = v;
      input.disabled = v;
      if (v) close();
    },
    destroy: off,
  };
}
