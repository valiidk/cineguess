/**
 * Gemeinsamer Ablauf für alle Spiele:
 *   Pakete laden → Paket-Auswahl → große Daten laden → Runde spielen.
 *
 * Der Spielzustand liegt in einem Objekt pro Spiel und überlebt Seiten- und
 * Sprachwechsel (eine laufende Runde geht dabei nicht verloren).
 */
import { renderHeader } from '../components/header.js';
import { createPackPicker } from '../components/packPicker.js';
import { loaderHTML, errorHTML } from '../components/loader.js';
import { loadPacks } from '../lib/data.js';
import { getSelectedPacks, setSelectedPacks, sanitizeSelection, poolFor } from '../lib/packs.js';

/**
 * @param {object} def
 * @param {string} def.id Spiel-ID ("movie" | "hl" | "actor")
 * @param {"movie"|"actor"} def.packType
 * @param {string} def.titleKey
 * @param {string} def.loadingKey
 * @param {() => Promise<any>} def.loadData lädt die großen JSON-Dateien
 * @param {(ctx) => void} def.newRound startet eine neue Runde (ctx.pool ist gesetzt)
 * @param {(view: HTMLElement, ctx, api) => void} def.render zeichnet das Spiel
 */
export function defineGame(def) {
  const ctx = { packs: null, data: null, selected: [], pool: [], round: null };

  function mount(view, headerEl) {
    let mode = 'loading';
    let picker = null;
    let pickerFromGame = false;
    let alive = true;

    const api = {
      rerender: () => alive && draw(),
      /** Startet sofort eine neue Runde mit den aktuellen Paketen. */
      next() {
        def.newRound(ctx);
        mode = 'game';
        draw();
      },
      showPicker: () => openPicker(true),
    };

    function header() {
      renderHeader(headerEl, {
        titleKey: def.titleKey,
        back: true,
        onPacks: ctx.packs ? () => openPicker(!!ctx.round) : null,
      });
    }

    function draw() {
      header();
      if (mode === 'picker' && picker) {
        picker.render();
        return;
      }
      if (mode === 'game') {
        def.render(view, ctx, api);
      }
    }

    function showLoader(key) {
      mode = 'loading';
      view.innerHTML = loaderHTML(key);
    }

    function showError(retry) {
      mode = 'error';
      view.innerHTML = errorHTML();
      view.querySelector('[data-retry]').onclick = retry;
    }

    function openPicker(fromGame) {
      if (!ctx.packs) return;
      pickerFromGame = fromGame;
      const selected = sanitizeSelection(ctx.packs.packs, getSelectedPacks(def.packType), def.packType);
      picker = createPackPicker({
        type: def.packType,
        packs: ctx.packs.packs,
        selected,
        onStart: (ids) => start(ids),
        onCancel: pickerFromGame && ctx.round ? () => ((mode = 'game'), (picker = null), draw()) : null,
      });
      mode = 'picker';
      view.innerHTML = '';
      view.append(picker.el, picker.bar);
      header();
      window.scrollTo({ top: 0 });
    }

    /** Paket-Auswahl bestätigt: Auswahl merken, Daten laden, neue Runde. */
    async function start(ids) {
      ctx.selected = ids;
      setSelectedPacks(def.packType, ids);
      ctx.pool = poolFor(ctx.packs.packs, ids);
      picker = null;
      if (!ctx.data) {
        showLoader(def.loadingKey);
        try {
          ctx.data = await def.loadData();
        } catch {
          if (alive) showError(() => start(ids));
          return;
        }
        if (!alive) return;
      }
      api.next();
      window.scrollTo({ top: 0 });
    }

    async function init() {
      header();
      if (!ctx.packs) {
        showLoader('loading.packs');
        try {
          ctx.packs = await loadPacks();
        } catch {
          if (alive) showError(init);
          return;
        }
        if (!alive) return;
        header();
      }
      // Footer-Hinweis, solange nur die Demo-Daten aktiv sind
      document.getElementById('seed-note')?.toggleAttribute('hidden', ctx.packs.source !== 'seed');
      if (ctx.round && ctx.data) {
        mode = 'game';
        draw();
      } else {
        openPicker(false);
      }
    }

    const onLang = () => draw();
    const onReset = () => mode === 'game' && draw();
    window.addEventListener('languagechange', onLang);
    window.addEventListener('statsreset', onReset);
    init();

    return function unmount() {
      alive = false;
      window.removeEventListener('languagechange', onLang);
      window.removeEventListener('statsreset', onReset);
      def.unmount?.(ctx);
    };
  }

  return { mount, ctx };
}
