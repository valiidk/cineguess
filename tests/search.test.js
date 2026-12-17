import { describe, it, expect } from 'vitest';
import { buildIndex, movieTexts, search } from '../src/lib/search.js';
import { poolFor } from '../src/lib/packs.js';
import seed from '../public/data/seed-movies.json';
import seedPacks from '../public/data/seed-packs.json';

const index = buildIndex(seed.movies, movieTexts);

describe('Suche', () => {
  it('findet auch Filme außerhalb des gewählten Pakets', () => {
    const pool = new Set(poolFor(seedPacks.packs, ['action']));
    const hit = search(index, 'Notting');
    expect(hit[0].title.en).toBe('Notting Hill');
    expect(pool.has(hit[0].id)).toBe(false);
  });
  it('findet lokalisierte Titel und ignoriert Akzente', () => {
    expect(search(index, 'stirb')[0].title.en).toBe('Die Hard');
    expect(search(index, 'schweigen der lammer')[0].title.en).toBe('The Silence of the Lambs');
  });
  it('schließt bereits getippte Filme aus', () => {
    const id = search(index, 'heat')[0].id;
    expect(search(index, 'heat', { exclude: new Set([id]) }).some((m) => m.id === id)).toBe(false);
  });
});
