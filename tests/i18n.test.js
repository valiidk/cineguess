import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { keys, t } from '../src/i18n.js';
import seedPacks from '../public/data/seed-packs.json';

function files(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') ? [p] : [];
  });
}

describe('i18n', () => {
  it('Deutsch und Englisch haben dieselben Schlüssel', () => {
    expect(keys('de').sort()).toEqual(keys('en').sort());
  });

  it('alle im Code benutzten Schlüssel existieren', () => {
    const used = new Set();
    for (const f of files('src')) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9_.-]+)'/g)) used.add(m[1]);
    }
    const all = new Set(keys('en'));
    const missing = [...used].filter((k) => !all.has(k));
    expect(missing).toEqual([]);
  });

  it('jedes Paket hat Name und Beschreibung in beiden Sprachen', () => {
    for (const p of seedPacks.packs) {
      expect(keys('de')).toContain(p.nameKey);
      expect(keys('de')).toContain(p.descKey);
      expect(keys('en')).toContain(p.nameKey);
    }
    // auch die IMDb-Variante der Top 500
    expect(keys('de')).toContain('packs.top500imdb.name');
  });

  it('Plural', () => {
    expect(t('hint.remaining', { count: 1 })).toMatch(/1/);
    expect(t('hint.remaining', { count: 2 })).not.toBe(t('hint.remaining', { count: 1 }).replace('1', '2'));
  });
});
