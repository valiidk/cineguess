/**
 * Einstellungen als Modal: Sprache, Animationen, Eis-Effekt, Standardpakete,
 * Statistiken zurücksetzen.
 */
import { esc, toast } from './dom.js';
import { icon } from './icons.js';
import { openModal, confirmDialog } from './modal.js';
import { t, getLang, setLanguage, LANGS } from '../i18n.js';
import { getSettings, setSetting } from '../lib/settings.js';
import { resetAllStats } from '../lib/stats.js';
import { loadPacks } from '../lib/data.js';
import { getSelectedPacks, setSelectedPacks, isSelectable } from '../lib/packs.js';

/** Öffnet die Einstellungen. */
export function openSettings() {
  let packs = null; // wird beim Öffnen nachgeladen (kleine Datei)
  const m = openModal({
    title: () => t('settings.title'),
    render(body) {
      const s = getSettings();
      body.innerHTML = `
        <div class="modal-section" style="margin-top:0">
          <h3>${esc(t('settings.language'))}</h3>
          <div class="option-grid two" role="radiogroup" aria-label="${esc(t('settings.language'))}">
            ${LANGS.map(
              (l) => `
              <button type="button" class="option-tile${getLang() === l ? ' is-active' : ''}" role="radio"
                aria-checked="${getLang() === l}" data-lang="${l}" lang="${l}">
                ${icon('languages', 22)}
                <span class="opt-name">${esc(t(`lang.${l}`))}</span>
                ${getLang() === l ? `<span class="tick">${icon('check', 14)}</span>` : ''}
              </button>`
            ).join('')}
          </div>
        </div>
        <div class="modal-section">
          <h3>${esc(t('settings.display'))}</h3>
          ${switchRow('reduceMotion', s.reduceMotion)}
          ${switchRow('ice', s.ice)}
        </div>
        <div class="modal-section" data-packs-section>
          <h3>${esc(t('settings.packs'))}</h3>
          <p class="modal-sub" style="margin:0 0 8px">${esc(t('settings.packsDesc'))}</p>
          <div data-packs>${packs ? packsHTML() : `<span class="modal-sub">${esc(t('loading.packs'))}</span>`}</div>
        </div>
        <div class="modal-section">
          <h3>${esc(t('settings.stats'))}</h3>
          <button type="button" class="btn danger block" data-reset>${icon('rotate-ccw', 18)}${esc(t('settings.reset'))}</button>
        </div>`;

      body.querySelectorAll('[data-lang]').forEach((b) => {
        b.onclick = () => setLanguage(b.dataset.lang); // Modal rendert sich über languagechange neu
      });
      body.querySelectorAll('[data-setting]').forEach((input) => {
        input.onchange = () => setSetting(input.dataset.setting, input.checked);
      });
      wirePacks(body);
      body.querySelector('[data-reset]').onclick = async () => {
        const yes = await confirmDialog({
          titleKey: 'settings.resetTitle',
          textKey: 'settings.resetText',
          yesKey: 'settings.resetYes',
          noKey: 'settings.resetNo',
        });
        if (yes) {
          resetAllStats();
          window.dispatchEvent(new CustomEvent('statsreset'));
          toast(t('settings.resetDone'));
        }
      };
    },
  });

  function switchRow(key, on) {
    return `
      <div class="toggle-row">
        <div class="txt"><label for="set-${key}">${esc(t(`settings.${key}`))}</label><small>${esc(t(`settings.${key}Desc`))}</small></div>
        <span class="switch"><input type="checkbox" role="switch" id="set-${key}" data-setting="${key}" ${on ? 'checked' : ''}><span></span></span>
      </div>`;
  }

  function packsHTML() {
    return ['movie', 'actor']
      .map((type) => {
        const sel = new Set(getSelectedPacks(type));
        const chips = packs.packs
          .filter((p) => p.type === type)
          .map(
            (p) =>
              `<button type="button" class="pack-chip" data-chip="${esc(p.id)}" data-type="${type}" aria-pressed="${sel.has(p.id)}" ${isSelectable(p) ? '' : 'disabled'}>${icon(p.icon, 14)}${esc(t(p.nameKey))}</button>`
          )
          .join('');
        return `<p class="modal-sub" style="margin:10px 0 6px;font-weight:700">${esc(t(type === 'movie' ? 'settings.packsMovie' : 'settings.packsActor'))}</p><div class="pack-chips">${chips}</div>`;
      })
      .join('');
  }

  function wirePacks(body) {
    body.querySelectorAll('[data-chip]').forEach((b) => {
      b.onclick = () => {
        const type = b.dataset.type;
        const sel = new Set(getSelectedPacks(type));
        if (sel.has(b.dataset.chip)) {
          if (sel.size === 1) return; // mindestens ein Paket bleibt gewählt
          sel.delete(b.dataset.chip);
        } else sel.add(b.dataset.chip);
        setSelectedPacks(type, [...sel]);
        window.dispatchEvent(new CustomEvent('packdefaultschange', { detail: { type } }));
        m.rerender();
      };
    });
  }

  loadPacks()
    .then((p) => {
      packs = p;
      m.rerender();
    })
    .catch(() => {});
  return m;
}
