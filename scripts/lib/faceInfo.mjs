/**
 * Reine Hilfsfunktionen für analyze-stills: aus erkannten Gesichtern eine
 * kleine Beschreibung pro Szenenbild machen. Ohne TensorFlow, damit testbar.
 */

/** Ab diesem Abstand der Gesichtsmerkmale gilt ein Gesicht als "dieselbe Person". */
export const MATCH_DISTANCE = 0.55;

/** Euklidischer Abstand zweier Gesichts-Deskriptoren (128 Zahlen). */
export function distance(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s);
}

const r4 = (n) => Math.round(n * 10000) / 10000;
const r3 = (n) => Math.round(n * 1000) / 1000;

/**
 * @param {{box:{x:number,y:number,width:number,height:number}, descriptor?:Float32Array|number[]}[]} faces
 * @param {number} width Bildbreite in Pixeln
 * @param {number} height Bildhöhe in Pixeln
 * @param {{lead?: number[]|null, cast?: number[][]}} refs Deskriptoren von Hauptdarsteller und Nebenrollen
 * @returns {{f:number,a:number,l:number,c:number,b:number[][]}}
 *   f = Anzahl Gesichter, a = größte Gesichtsfläche (Anteil am Bild),
 *   l = Fläche des Hauptdarsteller-Gesichts (0 = nicht zu sehen),
 *   c = Fläche eines Nebendarsteller-Gesichts, b = Gesichter als [Mitte x, Mitte y, Breite, Höhe] (0..1)
 */
export function describeFaces(faces, width, height, refs = {}) {
  const total = width * height;
  let a = 0;
  let l = 0;
  let c = 0;
  const b = [];
  for (const face of faces) {
    const { x, y, width: w, height: h } = face.box;
    const area = (w * h) / total;
    a = Math.max(a, area);
    b.push([r3((x + w / 2) / width), r3((y + h / 2) / height), r3(w / width), r3(h / height)]);
    if (!face.descriptor) continue;
    if (refs.lead && distance(face.descriptor, refs.lead) < MATCH_DISTANCE) l = Math.max(l, area);
    else if ((refs.cast || []).some((d) => distance(face.descriptor, d) < MATCH_DISTANCE)) c = Math.max(c, area);
  }
  b.sort((p, q) => q[2] * q[3] - p[2] * p[3]);
  return { f: faces.length, a: r4(a), l: r4(l), c: r4(c), b: b.slice(0, 6) };
}
