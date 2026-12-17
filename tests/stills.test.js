import { describe, it, expect } from 'vitest';
import { eligible, STILLS_PER_ROUND } from '../src/games/stills.js';
import { orderFrames, infoScore, cropOrigin, ZOOMS } from '../src/lib/stillOrder.js';
import { seededRandom } from '../src/lib/random.js';
import { pickStills } from '../scripts/lib/tmdb.mjs';
import { describeFaces } from '../scripts/lib/faceInfo.mjs';

const none = { f: 0, a: 0, l: 0, c: 0, b: [] };
const crowd = (a) => ({ f: 2, a, l: 0, c: 0, b: [[0.5, 0.5, 0.1, 0.2]] });
const lead = (l) => ({ f: 1, a: l, l, c: 0, b: [[0.3, 0.4, 0.2, 0.4]] });

describe('Filmszenen', () => {
  it('nur Filme mit mindestens 8 Bildern kommen in den Pool', () => {
    const stills = { 1: Array(8).fill('/a.jpg'), 2: Array(5).fill('/b.jpg') };
    expect(eligible([1, 2, 3], stills)).toEqual([1]);
  });

  it('ohne Bewertung: 8 verschiedene Bilder, die ersten drei als Ausschnitt', () => {
    const list = Array.from({ length: 12 }, (_, i) => `/${i}.jpg`);
    const frames = orderFrames(list, undefined, STILLS_PER_ROUND);
    expect(frames).toHaveLength(STILLS_PER_ROUND);
    expect(new Set(frames.map((f) => f.path)).size).toBe(STILLS_PER_ROUND);
    expect(frames.map((f) => f.zoom)).toEqual([...ZOOMS, 1, 1, 1, 1, 1]);
  });

  it('ordnet von "kein Gesicht" bis Hauptdarsteller; Hauptdarsteller erst ab Bild 7', () => {
    const list = Array.from({ length: 12 }, (_, i) => `/${i}.jpg`);
    const info = [lead(0.05), none, crowd(0.02), lead(0.2), none, crowd(0.1), none, none, crowd(0.01), none, crowd(0.05), lead(0.1)];
    for (let seed = 1; seed <= 20; seed++) {
      const frames = orderFrames(list, info, 8, seededRandom(seed));
      const scores = frames.map((f) => infoScore(info[list.indexOf(f.path)]));
      expect([...scores].sort((a, b) => a - b)).toEqual(scores);
      expect(scores.slice(0, 6).every((s) => s < 3)).toBe(true);
      expect(frames[7].path).toBe('/3.jpg'); // größtes Hauptdarsteller-Gesicht zuletzt
      expect(frames[6].path).toBe('/11.jpg');
    }
  });

  it('Ausschnitt meidet Gesichter', () => {
    // Gesicht oben links: Ausschnitt soll woanders liegen
    const { ox, oy } = cropOrigin([[0.15, 0.2, 0.2, 0.3]], 2.2, seededRandom(3));
    expect(ox > 15 || oy > 15).toBe(true);
    expect(ox === 15 && oy === 15).toBe(false);
  });

  it('erkennt Hauptdarsteller und Nebenrolle über den Gesichtsvergleich', () => {
    const v = (x) => Array.from({ length: 128 }, (_, i) => (i === 0 ? x : 0));
    const faces = [
      { box: { x: 0, y: 0, width: 100, height: 100 }, descriptor: v(1) },
      { box: { x: 200, y: 0, width: 50, height: 50 }, descriptor: v(5) },
      { box: { x: 400, y: 0, width: 20, height: 20 }, descriptor: v(9) },
    ];
    const r = describeFaces(faces, 1000, 500, { lead: v(1.1), cast: [v(5.2)] });
    expect(r.f).toBe(3);
    expect(r.l).toBeCloseTo(0.02);
    expect(r.c).toBeCloseTo(0.005);
    expect(r.b[0]).toEqual([0.05, 0.1, 0.1, 0.2]);
  });

  it('nimmt nur Backdrops ohne Text und in ausreichender Größe', () => {
    const res = pickStills({
      backdrops: [
        { file_path: '/text.jpg', iso_639_1: 'en', width: 1920 },
        { file_path: '/small.jpg', iso_639_1: null, width: 300 },
        { file_path: '/ok.jpg', iso_639_1: null, width: 1920, vote_count: 3 },
      ],
    });
    expect(res).toEqual(['/ok.jpg']);
  });
});
