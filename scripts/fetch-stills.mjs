/**
 * Holt nur die Szenenbilder für die schon vorhandenen Filme (public/data/movies.json)
 * und schreibt public/data/stills.json. Schneller als ein komplettes fetch-data.
 *
 * Aufruf: npm run fetch-stills
 */
import { readFile, writeFile } from 'node:fs/promises';
import { requireKey, createApi, mapLimit, pickStills } from './lib/tmdb.mjs';

const OUT = new URL('../public/data/', import.meta.url);
const api = createApi(await requireKey());

let movies;
try {
  movies = JSON.parse(await readFile(new URL('movies.json', OUT), 'utf8')).movies;
} catch {
  console.error('public/data/movies.json fehlt. Bitte zuerst "npm run fetch-data" ausführen.');
  process.exit(1);
}

console.log(`Szenenbilder für ${movies.length} Filme …`);
const rows = await mapLimit(
  movies,
  8,
  async (m) => [m.id, pickStills(await api(`/movie/${m.id}/images`, { include_image_language: 'null' }))],
  'Filme'
);
const stills = Object.fromEntries(rows.filter(([, list]) => list.length));
const generatedAt = new Date().toISOString();
await writeFile(new URL('stills.json', OUT), JSON.stringify({ source: 'tmdb', generatedAt, stills }));

// packs.json um den Dateinamen ergänzen
const packsUrl = new URL('packs.json', OUT);
const packs = JSON.parse(await readFile(packsUrl, 'utf8'));
packs.files = { ...packs.files, stills: 'stills.json' };
await writeFile(packsUrl, JSON.stringify(packs));

const enough = Object.values(stills).filter((l) => l.length >= 8).length;
console.log(`Fertig: ${Object.keys(stills).length} Filme mit Szenenbildern, davon ${enough} mit mindestens 8 (nur diese kommen im Spiel vor).`);
