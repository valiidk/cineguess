/**
 * Zufallshilfen: ein kleiner, deterministischer PRNG (mulberry32) für
 * stabile Pseudo-Werte (z. B. die simulierte Community-Statistik pro Film)
 * und Helfer für echte Zufallsauswahl.
 */

/** Einfacher String-Hash (FNV-1a, 32 Bit). */
export function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: liefert eine Funktion, die Zahlen in [0, 1) erzeugt. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Zufälliges Element aus einem Array. */
export function pick(arr, rng = Math.random) {
  return arr[Math.floor(rng() * arr.length)];
}

/** Gemischte Kopie eines Arrays (Fisher-Yates). */
export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
