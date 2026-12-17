/**
 * Ergebnis-Dialog nach jeder Runde: Ergebnis, Anzahl Versuche,
 * Teilen (Emoji-Raster) und "Nächster Film" für das Endlos-Spiel.
 */
import { esc, toast } from './dom.js';
import { icon } from './icons.js';
import { openModal } from './modal.js';
import { t } from '../i18n.js';

/**
 * @param {object} o
 * @param {"won"|"lost"|"gaveup"} o.status
 * @param {() => string} o.mediaHTML Poster/Foto + Titel des gesuchten Eintrags
 * @param {number} o.guesses Anzahl Versuche
 * @param {number} o.streak aktuelle Siegesserie
 * @param {() => string} o.shareText Text zum Kopieren
 * @param {string|null} [o.resultKey] eigener Text für den Sieg (Plural mit count)
 * @param {string} o.nextKey i18n-Schlüssel für den Weiter-Button
 * @param {() => void} o.onNext
 */
export function openResultDialog({ status, mediaHTML, guesses, streak, shareText, nextKey, onNext, resultKey = null }) {
  let goingNext = false;
  const m = openModal({
    title: () => t(status === 'won' ? 'result.win' : status === 'gaveup' ? 'result.gaveUp' : 'result.lose'),
    render(body) {
      body.innerHTML = `
        <div class="result-movie">${mediaHTML()}</div>
        <p class="result-big">${esc(t(resultKey || (status === 'won' ? 'result.inGuesses' : 'result.used'), { count: guesses }))}
          <strong>${esc(t('result.streak', { count: streak }))}</strong></p>
        <div class="btn-stack">
          <button type="button" class="btn primary block" data-next>${icon('play', 18)}${esc(t(nextKey))}</button>
          <button type="button" class="btn block" data-share>${icon('share-2', 18)}${esc(t('result.share'))}</button>
          <button type="button" class="btn small block" data-board>${esc(t('result.viewBoard'))}</button>
        </div>`;
      body.querySelector('[data-next]').onclick = () => {
        goingNext = true;
        m.close();
        onNext();
      };
      body.querySelector('[data-board]').onclick = () => m.close();
      body.querySelector('[data-share]').onclick = () => copyText(shareText());
    },
  });
  return { modal: m, isGoingNext: () => goingNext };
}

/** Kopiert Text in die Zwischenablage (mit Fallback). */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t('result.copied'));
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand && document.execCommand('copy');
    ta.remove();
    toast(t(ok ? 'result.copied' : 'result.copyFailed'));
  }
}

/** Emoji für einen Kachel-Status. */
export function emoji(status) {
  return status === 'correct' ? '🟩' : status === 'close' ? '🟨' : '⬛';
}
