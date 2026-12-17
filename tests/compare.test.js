import { describe, it, expect } from 'vitest';
import { compareValue, TOLERANCE, compareMovies } from '../src/lib/compare.js';
import seed from '../public/data/seed-movies.json';

const byTitle = (t) => seed.movies.find((m) => m.title.en === t);

describe('compareValue', () => {
  it('exakt, nah dran, höher, niedriger', () => {
    expect(compareValue(2008, 2008, TOLERANCE.year)).toBe('correct');
    expect(compareValue(2006, 2008, TOLERANCE.year)).toBe('close');
    expect(compareValue(2000, 2008, TOLERANCE.year)).toBe('higher');
    expect(compareValue(2015, 2008, TOLERANCE.year)).toBe('lower');
    expect(compareValue(80, 84, TOLERANCE.score)).toBe('close');
    expect(compareValue(400e6, 462e6, TOLERANCE.boxOffice)).toBe('close');
    expect(compareValue(100e6, 462e6, TOLERANCE.boxOffice)).toBe('higher');
  });
});

describe('compareMovies', () => {
  it('erkennt gemeinsame Regie und Besetzung', () => {
    const c = compareMovies(byTitle('Inception'), byTitle('The Dark Knight'));
    expect(c.director.match).toBe(true);
    expect(c.correct).toBe(false);
    // Michael Caine spielt in beiden mit
    expect(c.supportingCast.some((p) => p.match)).toBe(true);
  });
  it('gleicher Film ist korrekt', () => {
    const m = byTitle('Heat');
    expect(compareMovies(m, m).correct).toBe(true);
  });
});
