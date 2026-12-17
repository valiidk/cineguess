import { describe, it, expect } from 'vitest';
import { pickNext, poolFor, selectionKey, sanitizeSelection, isSelectable } from '../src/lib/packs.js';
import seedPacks from '../public/data/seed-packs.json';
import seedMovies from '../public/data/seed-movies.json';

const packs = seedPacks.packs;
const ids = (id) => packs.find((p) => p.id === id).ids;

describe('Pakete', () => {
  it('ein einzelnes Paket erzeugt nur Filme daraus', () => {
    const pool = poolFor(packs, ['action']);
    let played = [];
    for (let i = 0; i < 50; i++) {
      const r = pickNext(pool, played);
      expect(ids('action')).toContain(r.id);
      played = r.played;
    }
  });

  it('die Kombination zweier Pakete mischt beide', () => {
    const pool = poolFor(packs, ['romcom', 'action']);
    expect(new Set(pool)).toEqual(new Set([...ids('romcom'), ...ids('action')]));
    let played = [];
    const seen = new Set();
    for (let i = 0; i < pool.length; i++) {
      const r = pickNext(pool, played);
      played = r.played;
      seen.add(r.id);
    }
    expect(ids('romcom').some((x) => seen.has(x))).toBe(true);
    expect(ids('action').some((x) => seen.has(x))).toBe(true);
    expect(seen.size).toBe(pool.length); // jeder Film genau einmal
  });

  it('nach dem letzten Film eines Pakets geht es wieder von vorn los', () => {
    const pool = ids('thriller');
    let played = [];
    const first = [];
    for (let i = 0; i < pool.length; i++) {
      const r = pickNext(pool, played);
      expect(r.wrapped).toBe(false);
      expect(first).not.toContain(r.id); // keine Wiederholung vor Ende
      first.push(r.id);
      played = r.played;
    }
    const again = pickNext(pool, played);
    expect(again.wrapped).toBe(true);
    expect(again.played).toEqual([again.id]);
    expect(again.id).not.toBe(first[first.length - 1]); // nicht direkt derselbe Film
  });

  it('Auswahl-Schlüssel ist unabhängig von der Reihenfolge', () => {
    expect(selectionKey(['b', 'a'])).toBe(selectionKey(['a', 'b']));
  });

  it('Pakete unter 10 Einträgen sind nicht wählbar', () => {
    expect(isSelectable(packs.find((p) => p.id === 'romcom'))).toBe(false);
    expect(isSelectable(packs.find((p) => p.id === 'action'))).toBe(true);
    expect(sanitizeSelection(packs, ['romcom'], 'movie')).toEqual(['all']);
  });

  it('Seed-Daten: je mindestens 5 Action-, Rom-Com- und Thriller-Filme', () => {
    expect(ids('action').length).toBeGreaterThanOrEqual(5);
    expect(ids('romcom').length).toBeGreaterThanOrEqual(5);
    expect(ids('thriller').length).toBeGreaterThanOrEqual(5);
    expect(ids('all').length).toBe(seedMovies.movies.length);
  });
});
