/**
 * Schreibt die Demo-Daten (ohne API-Key nutzbar):
 *   public/data/seed-movies.json, seed-actors.json, seed-packs.json
 * Die Paket-Mitgliedschaft wird mit denselben Regeln berechnet wie im Fetch-Skript.
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { movies, actors, genres } from './seed-source.mjs';
import { computePacks, packReport } from './lib/packRules.mjs';

const OUT = new URL('../public/data/', import.meta.url);
await mkdir(OUT, { recursive: true });

const generatedAt = new Date().toISOString();
const packs = computePacks(movies, actors);
await writeFile(new URL('seed-movies.json', OUT), JSON.stringify({ source: 'seed', generatedAt, genres, movies }));
await writeFile(new URL('seed-actors.json', OUT), JSON.stringify({ source: 'seed', generatedAt, genres, actors }));
await writeFile(
  new URL('seed-packs.json', OUT),
  JSON.stringify({ source: 'seed', generatedAt, files: { movies: 'seed-movies.json', actors: 'seed-actors.json' }, packs }, null, 1)
);
console.log(`Seed: ${movies.length} Filme, ${actors.length} Schauspieler\n${packReport(packs)}`);
