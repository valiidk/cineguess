/**
 * Holt die Besetzungslisten (bis zu 20 Namen pro Film) für die vorhandenen
 * Filme (public/data/movies.json) und schreibt public/data/credits.json.
 * Das Spiel "Verbindung" erkennt damit jeden Film, in dem die gezeigten
 * Stars zusammen spielen, nicht nur über die 5 Hauptrollen.
 *
 * Aufruf: npm run fetch-credits
 */
import { readFile, writeFile } from 'node:fs/promises';
import { requireKey, createApi, mapLimit } from './lib/tmdb.mjs';

const MAX_CAST = 20;
const OUT = new URL('../public/data/', import.meta.url);
const api = createApi(await requireKey());

let movies;
try {
  movies = JSON.parse(await readFile(new URL('movies.json', OUT), 'utf8')).movies;
} catch {
  console.error('public/data/movies.json fehlt. Bitte zuerst "npm run fetch-data" ausführen.');
  process.exit(1);
}

console.log(`Besetzungen für ${movies.length} Filme …`);
const rows = await mapLimit(
  movies,
  8,
  async (m) => {
    const credits = await api(`/movie/${m.id}/credits`);
    const cast = (credits?.cast || [])
      .slice()
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .slice(0, MAX_CAST)
      .map((p) => p.name);
    return [m.id, cast];
  },
  'Filme'
);
const cast = Object.fromEntries(rows.filter(([, list]) => list.length));
await writeFile(new URL('credits.json', OUT), JSON.stringify({ source: 'tmdb', generatedAt: new Date().toISOString(), cast }));

const packsUrl = new URL('packs.json', OUT);
const packs = JSON.parse(await readFile(packsUrl, 'utf8'));
packs.files = { ...packs.files, credits: 'credits.json' };
await writeFile(packsUrl, JSON.stringify(packs));

console.log(`Fertig: Besetzungen für ${Object.keys(cast).length} Filme gespeichert.`);
