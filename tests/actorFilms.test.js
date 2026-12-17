import { describe, it, expect } from 'vitest';
import { actorFilms } from '../src/lib/actorFilms.js';
import { buildCastIndex } from '../src/lib/connect.js';

const p = (name) => ({ name });
const movies = [
  { id: 1, votes: 100, leadActor: p('Tom Hanks'), supportingCast: [] },
  { id: 2, votes: 900, leadActor: p('Tom Hanks'), supportingCast: [] },
  { id: 3, votes: 500, leadActor: p('Meg Ryan'), supportingCast: [p('Tom Hanks')] },
  { id: 4, votes: 50, leadActor: p('Someone'), supportingCast: [] },
];

describe('Wer bin ich: Filme als Hinweise', () => {
  it('findet die Filme des Stars, unbekannte zuerst', () => {
    const idx = buildCastIndex(movies, {});
    expect(actorFilms({ name: 'Tom Hanks' }, movies, idx, 9).map((m) => m.id)).toEqual([1, 3, 2]);
  });
  it('nimmt bei Begrenzung die bekanntesten', () => {
    const idx = buildCastIndex(movies, {});
    expect(actorFilms({ name: 'Tom Hanks' }, movies, idx, 2).map((m) => m.id)).toEqual([3, 2]);
  });
  it('ohne Treffer: Titel aus topMovies', () => {
    const idx = buildCastIndex(movies, {});
    const r = actorFilms({ name: 'Nobody', topMovies: [{ en: 'A' }, { en: 'B' }] }, movies, idx, 9);
    expect(r.map((m) => m.title.en)).toEqual(['B', 'A']);
  });
});
