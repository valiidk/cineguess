/**
 * Reihenfolge und Ausschnitt der Szenenbilder im Spiel "Filmszenen".
 *
 * Ziel: Bild 1 verrät fast nichts, danach wird es Schritt für Schritt leichter,
 * und der Hauptdarsteller ist erst ab Bild 7 zu sehen. Grundlage ist die
 * Bewertung aus scripts/analyze-stills.mjs (pro Bild: Gesichter, Größe,
 * Hauptdarsteller ja/nein). Ohne Bewertung wird zufällig gemischt.
 * Die ersten Bilder werden zusätzlich als vergrößerter Ausschnitt gezeigt,
 * möglichst an einer Stelle ohne Gesichter.
 */
import { shuffle, pick } from './random.js';

/** Vergrößerung der ersten Bilder (Bild 1, 2, 3); danach ganzes Bild. */
export const ZOOMS = [2.2, 1.7, 1.3];

/** So viele Bilder am Ende sind für den Hauptdarsteller reserviert. */
export const LEAD_SLOTS = 2;

/**
 * Wie viel ein Bild verrät (klein = schwer):
 * 0 kein Gesicht · 1–2 fremde Gesichter · 2–3 Nebenrolle · ab 3 Hauptdarsteller.
 */
export function infoScore(x) {
  if (!x || x.u) return 1.5;
  if (x.l > 0) return 3 + Math.min(x.l * 5, 5);
  if (x.c > 0) return 2 + Math.min(x.c * 5, 0.9);
  if (x.f > 0) return 1 + Math.min(x.a * 5, 0.9);
  return 0;
}

const CANDIDATES = [0.15, 0.5, 0.85];

/** Sichtbarer Bereich (0..1) einer Achse bei Vergrößerung z um den Punkt o. */
function span(o, z) {
  return [o - o / z, o + (1 - o) / z];
}

function overlap([a1, a2], [b1, b2]) {
  return Math.max(0, Math.min(a2, b2) - Math.max(a1, b1));
}

/**
 * Wählt den Ausschnitt so, dass möglichst wenig Gesichtsfläche im Bild ist.
 * @returns {{ox:number, oy:number}} Ursprung in Prozent für transform-origin
 */
export function cropOrigin(boxes, zoom, rng = Math.random) {
  const options = [];
  for (const ox of CANDIDATES) {
    for (const oy of CANDIDATES) {
      const sx = span(ox, zoom);
      const sy = span(oy, zoom);
      let face = 0;
      for (const [cx, cy, w, h] of boxes || []) face += overlap(sx, [cx - w / 2, cx + w / 2]) * overlap(sy, [cy - h / 2, cy + h / 2]);
      options.push({ ox, oy, face });
    }
  }
  const least = Math.min(...options.map((o) => o.face));
  const best = pick(
    options.filter((o) => o.face <= least + 1e-6),
    rng
  );
  return { ox: Math.round(best.ox * 100), oy: Math.round(best.oy * 100) };
}

function frame(path, x, slot, rng) {
  const zoom = ZOOMS[slot] ?? 1;
  if (zoom === 1) return { path, zoom: 1, ox: 50, oy: 50 };
  return { path, zoom, ...cropOrigin(x?.b, zoom, rng) };
}

/**
 * Wählt n Bilder und ordnet sie von "verrät wenig" bis "Hauptdarsteller".
 * @param {string[]} list Bildpfade des Films
 * @param {object[]|undefined} info Bewertung pro Bild (gleiche Reihenfolge wie list)
 * @returns {{path:string, zoom:number, ox:number, oy:number}[]}
 */
export function orderFrames(list, info, n, rng = Math.random) {
  if (!Array.isArray(info) || info.length !== list.length) {
    return shuffle(list, rng)
      .slice(0, n)
      .map((path, i) => frame(path, null, i, rng));
  }
  // Mischen vor dem (stabilen) Sortieren: gleich bewertete Bilder wechseln von Runde zu Runde
  const items = shuffle(
    list.map((path, i) => ({ path, x: info[i], s: infoScore(info[i]) })),
    rng
  ).sort((a, b) => a.s - b.s);
  const top = items.slice(-LEAD_SLOTS);
  const rest = items.slice(0, -LEAD_SLOTS);
  // Aus den ruhigsten Bildern zufällig wählen, dann wieder aufsteigend ordnen
  const low = shuffle(rest.slice(0, n), rng)
    .slice(0, n - LEAD_SLOTS)
    .sort((a, b) => a.s - b.s);
  return [...low, ...top].map((it, i) => frame(it.path, it.x, i, rng));
}
