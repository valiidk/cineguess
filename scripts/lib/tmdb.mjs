/**
 * Gemeinsame Hilfen für die TMDB-Skripte: API-Key aus .env lesen,
 * API-Aufrufe mit Wiederholung, begrenzte Parallelität.
 * Der Key wird nie ausgegeben.
 */
import { readFile } from 'node:fs/promises';

export const API_BASE = process.env.TMDB_API_BASE || 'https://api.themoviedb.org/3';

/** Liest TMDB_API_KEY aus der Umgebung oder aus .env im Projektordner. */
export async function readKey() {
  if (process.env.TMDB_API_KEY) return process.env.TMDB_API_KEY.trim();
  try {
    const env = await readFile(new URL('../../.env', import.meta.url), 'utf8');
    for (const line of env.split(/\r?\n/)) {
      const m = line.match(/^\s*TMDB_API_KEY\s*=\s*(.*)\s*$/);
      if (m) return m[1].replace(/^['"]|['"]$/g, '').trim();
    }
  } catch {
    /* keine .env */
  }
  return null;
}

/** Liest den Key oder beendet das Skript mit einer Erklärung. */
export async function requireKey() {
  const key = await readKey();
  if (!key) {
    console.error('TMDB_API_KEY fehlt. Lege ihn in .env ab (TMDB_API_KEY=...). Die App läuft solange mit den Demo-Daten.');
    process.exit(1);
  }
  return key;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Erzeugt eine API-Funktion. Unterstützt v3-Key und v4-Lese-Token ("eyJ…").
 * @returns {(path: string, params?: object) => Promise<any>}
 */
export function createApi(key) {
  const bearer = key.startsWith('eyJ');
  return async function api(path, params = {}) {
    const url = new URL(API_BASE + path);
    for (const [k, v] of Object.entries(params)) if (v != null) url.searchParams.set(k, v);
    if (!bearer) url.searchParams.set('api_key', key);
    const headers = { accept: 'application/json', ...(bearer ? { authorization: `Bearer ${key}` } : {}) };
    for (let attempt = 0; attempt < 6; attempt++) {
      let res;
      try {
        res = await fetch(url, { headers });
      } catch {
        await sleep(500 * (attempt + 1));
        continue;
      }
      if (res.ok) return res.json();
      if (res.status === 401) throw new Error('TMDB lehnt den API-Key ab (401). Bitte TMDB_API_KEY in .env prüfen.');
      if (res.status === 404) return null;
      if (res.status === 429 || res.status >= 500) {
        await sleep(Number(res.headers.get('retry-after')) * 1000 || 800 * (attempt + 1));
        continue;
      }
      throw new Error(`TMDB ${res.status} für ${path}`);
    }
    throw new Error(`TMDB nicht erreichbar: ${path}`);
  };
}

/** Führt fn für alle Elemente mit begrenzter Parallelität aus. */
export async function mapLimit(items, limit, fn, label) {
  const out = new Array(items.length);
  let next = 0;
  let done = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
      done++;
      if (label && (done % 100 === 0 || done === items.length)) console.log(`  ${label}: ${done}/${items.length}`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** Maximal so viele Szenenbilder werden pro Film gespeichert. */
export const MAX_STILLS = 16;

/**
 * Wählt aus /movie/{id}/images die Szenenbilder: Backdrops ohne Sprache
 * (also ohne eingebrannten Titel), möglichst groß, beliebteste zuerst.
 */
export function pickStills(images) {
  const list = (images?.backdrops || []).filter((b) => !b.iso_639_1 && b.width >= 1000);
  list.sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0) || (b.vote_average || 0) - (a.vote_average || 0));
  return list.slice(0, MAX_STILLS).map((b) => b.file_path);
}
