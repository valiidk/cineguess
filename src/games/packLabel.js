/** Namen der aktiven Pakete als Text (für Screenreader und Anzeigen). */
import { t } from '../i18n.js';

export function packNames(ctx) {
  return ctx.selected
    .map((id) => ctx.packs?.packs.find((p) => p.id === id))
    .filter(Boolean)
    .map((p) => t(p.nameKey))
    .join(', ');
}
