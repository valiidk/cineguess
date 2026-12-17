/**
 * Bewertet die Szenenbilder aus public/data/stills.json mit Gesichtserkennung
 * (face-api, läuft lokal, ohne Cloud). Pro Bild wird gespeichert, wie viele
 * Gesichter zu sehen sind, wie groß sie sind und ob der Hauptdarsteller
 * (Vergleich mit seinem TMDB-Profilfoto) oder eine Nebenrolle dabei ist.
 * Das Spiel "Filmszenen" zeigt damit zuerst Bilder ohne Menschen und den
 * Hauptdarsteller erst ab Bild 7.
 *
 * Aufruf: npm run analyze-stills   (nach fetch-stills; lässt sich abbrechen
 * und später fortsetzen, fertige Filme liegen in .cache/stills-faces.json)
 */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import os from 'node:os';
import { describeFaces } from './lib/faceInfo.mjs';

const IMAGE_BASE = process.env.TMDB_IMAGE_BASE || 'https://image.tmdb.org/t/p/';
const DATA = new URL('../public/data/', import.meta.url);
const CACHE_DIR = new URL('../.cache/', import.meta.url);
const CACHE = new URL('stills-faces.json', CACHE_DIR);
const VERSION = 1;

if (isMainThread) await main();
else await runWorker();

/* ---------------- Hauptprozess ---------------- */

async function main() {
  let movies;
  let stillsFile;
  try {
    movies = JSON.parse(await readFile(new URL('movies.json', DATA), 'utf8')).movies;
    stillsFile = JSON.parse(await readFile(new URL('stills.json', DATA), 'utf8'));
  } catch {
    console.error('movies.json oder stills.json fehlt. Bitte zuerst "npm run fetch-data" und "npm run fetch-stills" ausführen.');
    process.exit(1);
  }
  let cache = { version: VERSION, movies: {} };
  try {
    const c = JSON.parse(await readFile(CACHE, 'utf8'));
    if (c.version === VERSION) cache = c;
  } catch {
    /* noch kein Cache */
  }

  const jobs = [];
  for (const m of movies) {
    const paths = stillsFile.stills?.[m.id];
    if (!paths?.length) continue;
    const lead = m.leadActor?.photoUrl || null;
    const cast = (m.supportingCast || []).map((p) => p.photoUrl).filter(Boolean).slice(0, 3);
    const key = [paths.join(','), lead, cast.join(',')].join('|');
    if (cache.movies[m.id]?.key === key) continue;
    jobs.push({ id: m.id, paths, lead, cast, key });
  }

  const total = Object.keys(stillsFile.stills || {}).length;
  const threads = Math.max(1, Math.min(Number(process.env.FACE_THREADS) || Math.floor(os.cpus().length / 2), 6, jobs.length));
  console.log(`${total} Filme mit Szenenbildern, davon ${total - jobs.length} schon bewertet. Bewerte ${jobs.length} Filme mit ${threads} Threads …`);

  let done = 0;
  let failed = 0;
  let saving = Promise.resolve();
  const started = Date.now();
  const save = () => {
    saving = saving.then(async () => {
      await mkdir(CACHE_DIR, { recursive: true });
      await writeFile(CACHE, JSON.stringify(cache));
    });
    return saving;
  };

  if (jobs.length) {
    await new Promise((resolve, reject) => {
      let next = 0;
      let running = threads;
      for (let t = 0; t < threads; t++) {
        const w = new Worker(new URL(import.meta.url));
        const feed = () => {
          if (next < jobs.length) w.postMessage(jobs[next++]);
          else w.terminate();
        };
        w.on('message', (msg) => {
          if (msg.ready) return feed();
          const job = jobs.find((j) => j.id === msg.id);
          if (msg.error) failed++;
          else cache.movies[msg.id] = { key: job.key, info: msg.info };
          done++;
          if (done % 25 === 0 || done === jobs.length) {
            const min = (Date.now() - started) / 60000;
            const left = Math.round((min / done) * (jobs.length - done));
            console.log(`  ${done}/${jobs.length} Filme (noch ca. ${left} min)`);
            save();
          }
          feed();
        });
        w.on('error', reject);
        w.on('exit', () => {
          if (--running === 0) resolve();
        });
      }
    });
    await save();
  }

  // Ergebnis in stills.json schreiben
  const info = {};
  let withLead = 0;
  let calm = 0;
  for (const id of Object.keys(stillsFile.stills || {})) {
    const entry = cache.movies[id];
    if (!entry || entry.info.length !== stillsFile.stills[id].length) continue;
    info[id] = entry.info;
    if (entry.info.some((x) => x.l > 0)) withLead++;
    if (entry.info.filter((x) => x.f === 0).length >= 3) calm++;
  }
  stillsFile.info = info;
  await writeFile(new URL('stills.json', DATA), JSON.stringify(stillsFile));
  console.log(
    `Fertig: ${Object.keys(info).length} Filme bewertet` +
      (failed ? ` (${failed} fehlgeschlagen, beim nächsten Lauf neu)` : '') +
      `. Hauptdarsteller erkannt in ${withLead} Filmen, mindestens 3 Bilder ohne Gesicht in ${calm} Filmen.`
  );
}

/* ---------------- Worker: Gesichtserkennung ---------------- */

async function runWorker() {
  const require = createRequire(import.meta.url);
  const faceapi = require('@vladmandic/face-api/dist/face-api.node-wasm.js');
  const jpeg = require('jpeg-js');
  const tf = faceapi.tf;
  await tf.setBackend('wasm');
  await tf.ready();
  const modelDir = require.resolve('@vladmandic/face-api/package.json').replace(/package\.json$/, 'model');
  await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelDir);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(modelDir);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(modelDir);
  const options = new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 });

  async function load(path, size) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(IMAGE_BASE + size + path);
        if (res.status === 404) return null;
        if (!res.ok) throw new Error(String(res.status));
        const raw = jpeg.decode(new Uint8Array(await res.arrayBuffer()), { useTArray: true, formatAsRGBA: false, maxMemoryUsageInMB: 512 });
        return { tensor: tf.tensor3d(raw.data, [raw.height, raw.width, 3]), width: raw.width, height: raw.height };
      } catch {
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      }
    }
    return null;
  }

  async function faces(path, size) {
    const img = await load(path, size);
    if (!img) return null;
    try {
      const found = await faceapi.detectAllFaces(img.tensor, options).withFaceLandmarks().withFaceDescriptors();
      return {
        width: img.width,
        height: img.height,
        faces: found.map((f) => ({ box: f.detection.box, descriptor: Array.from(f.descriptor) })),
      };
    } finally {
      img.tensor.dispose();
    }
  }

  /** Deskriptor des größten Gesichts auf einem Profilfoto. */
  async function reference(path) {
    if (!path) return null;
    const r = await faces(path, 'w185');
    if (!r?.faces.length) return null;
    const best = r.faces.reduce((p, q) => (q.box.width * q.box.height > p.box.width * p.box.height ? q : p));
    return best.descriptor;
  }

  parentPort.on('message', async (job) => {
    try {
      const lead = await reference(job.lead);
      const cast = (await Promise.all(job.cast.map(reference))).filter(Boolean);
      const info = [];
      for (const path of job.paths) {
        const r = await faces(path, 'w780');
        // u = unbekannt (Bild nicht ladbar): zählt im Spiel als "mittel"
        info.push(r ? describeFaces(r.faces, r.width, r.height, { lead, cast }) : { f: 0, a: 0, l: 0, c: 0, b: [], u: 1 });
      }
      parentPort.postMessage({ id: job.id, info });
    } catch (err) {
      parentPort.postMessage({ id: job.id, error: String(err?.message || err) });
    }
  });
  parentPort.postMessage({ ready: true });
}
