/**
 * Logik für "Tic-Tac-Toe" (1 gegen 1 an einem Gerät).
 *
 * Das Brett hat 3 Zeilen und 3 Spalten. Jede Zeile ist ein Star (meist
 * männlich), jede Spalte eine Eigenschaft (Genre, Jahr, Titel, Regie, …).
 * Ein Feld gehört dem Spieler, der zuerst einen Film nennt, in dem der Star
 * der Zeile mitspielt und der die Eigenschaft der Spalte erfüllt. Jeder Film
 * darf nur einmal auf dem Brett liegen. Drei Felder in einer Reihe gewinnen.
 *
 * Kriterien sind reine Daten ({ kind, … }), damit der Spielzustand
 * serialisierbar bleibt; matches() prüft sie gegen einen Film.
 */
import { normalize } from './format.js';
import { shuffle } from './random.js';

/** Mindestanzahl passender Filme pro Feld, damit ein Brett fair ist. */
export const MIN_SOLUTIONS = 2;

/** Mindestanzahl Filme eines Stars im Datensatz, damit er als Zeile taugt. */
export const MIN_ACTOR_FILMS = 10;

/** Anteil männlicher Stars in den Zeilen. */
export const MALE_SHARE = 0.85;

/**
 * Nur die bekanntesten Stars kommen in die Zeilen: so viele Männer und Frauen,
 * gereiht nach Bekanntheit (Summe der Stimmen ihrer Filme mit Haupt- oder
 * großer Nebenrolle laut movies.json).
 */
export const FAMOUS_MEN = 60;
export const FAMOUS_WOMEN = 20;

/** Alle acht Gewinnlinien (Feld-Indizes 0–8, zeilenweise). */
export const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const GENRES = [28, 35, 18, 53, 878, 80, 12, 14, 27, 10749, 10751, 16, 36, 10752];
const YEARS = [
  { to: 1999 }, { from: 2010 }, { from: 2000, to: 2009 }, { from: 1990, to: 1999 },
  { from: 2015 }, { to: 2004 }, { from: 2005, to: 2014 },
];
const STARTS = [['a', 'h'], ['i', 'p'], ['q', 'z'], ['a', 'f'], ['m', 's']];
const LETTERS = [['f', 'v', 'w', 'y'], ['j', 'k', 'q', 'x', 'z'], ['b', 'p'], ['g', 'u']];

/**
 * Feste Kriterien (ohne Personen). Gewicht = wie oft die Art gezogen wird,
 * group = höchstens eine Art dieser Gruppe pro Brett.
 */
const STATIC_KINDS = [
  { kind: 'genre', weight: 5, list: GENRES.map((genre) => ({ kind: 'genre', genre })) },
  { kind: 'year', weight: 4, list: YEARS.map((y) => ({ kind: 'year', ...y })) },
  { kind: 'start', group: 'title', weight: 2, list: STARTS.map(([from, to]) => ({ kind: 'start', from, to })) },
  { kind: 'letters', group: 'title', weight: 2, list: LETTERS.map((letters) => ({ kind: 'letters', letters })) },
  { kind: 'oneWord', group: 'title', weight: 1.5, list: [{ kind: 'oneWord' }] },
  { kind: 'digit', group: 'title', weight: 0.7, list: [{ kind: 'digit' }] },
  { kind: 'score', weight: 1.5, list: [{ kind: 'score', min: 75 }, { kind: 'score', max: 65 }] },
  { kind: 'box', weight: 1.5, list: [{ kind: 'box', min: 500e6 }, { kind: 'box', max: 100e6 }] },
  { kind: 'rated', weight: 1, list: [{ kind: 'rated', rating: 'R' }, { kind: 'rated', rating: 'PG-13' }] },
];

const ANIMATION = 16;

const ARTICLE = /^(the|a|an|der|die|das|le|la|les|el)\s+/;

/** Titel eines Films (englisch, deutsch, Original), normalisiert. */
export function titlesOf(movie) {
  return [...new Set([movie.title?.en, movie.title?.de, movie.originalTitle].filter(Boolean).map(normalize))].filter(Boolean);
}

/** Titel ohne Artikel am Anfang. */
export function stripArticle(title) {
  return title.replace(ARTICLE, '');
}

/** Prüft ein Kriterium (ohne die Star-Zeile) gegen einen Film. */
export function matches(crit, movie, cast) {
  switch (crit.kind) {
    case 'genre':
      return (movie.genres || []).includes(crit.genre);
    case 'year':
      return movie.year != null && (crit.from == null || movie.year >= crit.from) && (crit.to == null || movie.year <= crit.to);
    case 'start':
      return titlesOf(movie).some((t) => {
        const c = stripArticle(t).charAt(0);
        return c >= crit.from && c <= crit.to;
      });
    case 'letters':
      return titlesOf(movie).some((t) => crit.letters.some((l) => t.includes(l)));
    case 'oneWord':
      return titlesOf(movie).some((t) => !stripArticle(t).includes(' '));
    case 'digit':
      return titlesOf(movie).some((t) => /\d/.test(t));
    case 'score':
      return movie.score != null && (crit.min == null || movie.score >= crit.min) && (crit.max == null || movie.score < crit.max);
    case 'box':
      return !!movie.boxOffice && (crit.min == null || movie.boxOffice >= crit.min) && (crit.max == null || movie.boxOffice < crit.max);
    case 'rated':
      return movie.rated === crit.rating;
    case 'director':
      return normalize(movie.director?.name || '') === normalize(crit.name);
    case 'costar':
      return !!cast?.has(normalize(crit.name));
    default:
      return false;
  }
}

/** Spielt der Star in dem Film mit? */
export function hasActor(cast, actor) {
  return !!cast?.has(normalize(actor.name));
}

/** Passt der Film in das Feld (Zeilen-Star + Spalten-Kriterium)? */
export function fitsCell(board, cellIndex, movie, castIndex) {
  const cast = castIndex.get(movie.id);
  const row = board.rows[Math.floor(cellIndex / 3)];
  const col = board.cols[cellIndex % 3];
  return hasActor(cast, row) && matches(col, movie, cast);
}

/** Alle Filme, die in ein Feld passen. */
export function cellSolutions(board, cellIndex, movies, castIndex) {
  return movies.filter((m) => fitsCell(board, cellIndex, m, castIndex));
}

/** Filme pro Star (normalisierter Name → Filme). */
export function filmsByActor(movies, castIndex) {
  const map = new Map();
  for (const m of movies) {
    for (const name of castIndex.get(m.id) || []) {
      if (!map.has(name)) map.set(name, []);
      map.get(name).push(m);
    }
  }
  return map;
}

/**
 * "Bekannte Rollen" pro Star (normalisierter Name → Filme): Haupt- oder große
 * Nebenrolle laut movies.json, keine Animationsfilme (dort sind es nur
 * Sprechrollen). Nur diese Filme zählen, wenn geprüft wird, ob ein Feld fair
 * lösbar ist. Als Antwort gilt trotzdem jeder Film, in dem der Star mitspielt.
 */
export function knownRoles(movies) {
  const map = new Map();
  for (const m of movies) {
    if ((m.genres || []).includes(ANIMATION)) continue;
    for (const x of [m.leadActor, ...(m.supportingCast || [])]) {
      if (!x?.name) continue;
      const key = normalize(x.name);
      if (!map.has(key)) map.set(key, []);
      if (!map.get(key).includes(m)) map.get(key).push(m);
    }
  }
  return map;
}

/**
 * Bekanntheit pro Star (normalisierter Name → Punkte): Summe der Stimmen
 * aller Filme, in denen er die Hauptrolle oder eine der großen Nebenrollen
 * spielt. Kurze Auftritte (nur in credits.json) zählen nicht.
 */
export function fameIndex(movies) {
  const fame = new Map();
  for (const m of movies) {
    const people = [m.leadActor, ...(m.supportingCast || [])].filter((x) => x?.name);
    for (const x of people) {
      const key = normalize(x.name);
      fame.set(key, (fame.get(key) || 0) + (m.votes || 1));
    }
  }
  return fame;
}

/** Die bekanntesten Stars einer Liste (absteigend nach Bekanntheit). */
export function mostFamous(actors, fame, n) {
  return actors
    .map((a) => ({ a, f: fame.get(normalize(a.name)) || 0 }))
    .filter((x) => x.f > 0)
    .sort((x, y) => y.f - x.f)
    .slice(0, n)
    .map((x) => x.a);
}

/** Zieht eine Art nach Gewicht, ohne Zurücklegen. */
function weightedOrder(kinds, rng) {
  const rest = kinds.slice();
  const out = [];
  while (rest.length) {
    const total = rest.reduce((s, k) => s + k.weight, 0);
    let r = rng() * total;
    let i = 0;
    while (i < rest.length - 1 && (r -= rest[i].weight) > 0) i++;
    out.push(rest.splice(i, 1)[0]);
  }
  return out;
}

/**
 * Baut ein zufälliges, lösbares Brett.
 * @param {object[]} movies alle Filme
 * @param {object[]} actors alle Schauspieler (mit gender "m"/"f")
 * @param {Map<number, Set<string>>} castIndex Film-ID → Besetzung
 * @param {() => number} [rng]
 * @returns {{rows: object[], cols: object[]}|null}
 */
export function generateBoard(movies, actors, castIndex, rng = Math.random) {
  const films = filmsByActor(movies, castIndex);
  const filmsOf = (a) => films.get(normalize(a.name)) || [];
  const eligible = actors.filter((a) => filmsOf(a).length >= MIN_ACTOR_FILMS);
  const fame = fameIndex(movies);
  const known = knownRoles(movies);
  const men = mostFamous(eligible.filter((a) => a.gender === 'm'), fame, FAMOUS_MEN);
  const women = mostFamous(eligible.filter((a) => a.gender !== 'm'), fame, FAMOUS_WOMEN);
  const famous = [...men, ...women];
  if (famous.length < 3) return null;

  // Personen-Kriterien: viel beschäftigte Regisseure und Co-Stars
  const dirCount = new Map();
  for (const m of movies) if (m.director?.name) dirCount.set(m.director.name, (dirCount.get(m.director.name) || 0) + 1);
  const directors = [...dirCount].filter(([, n]) => n >= 6).map(([name]) => ({ kind: 'director', name, photoUrl: null }));
  for (const m of movies) {
    const d = directors.find((x) => x.name === m.director?.name);
    if (d && !d.photoUrl) d.photoUrl = m.director.photoUrl || null;
  }
  const kinds = [
    ...STATIC_KINDS,
    { kind: 'director', weight: 1, list: directors },
    { kind: 'costar', weight: 1.5, list: famous.map((a) => ({ kind: 'costar', name: a.name, photoUrl: a.photoUrl || null })) },
  ].filter((k) => k.list.length);

  for (let attempt = 0; attempt < 300; attempt++) {
    const rows = [];
    while (rows.length < 3) {
      const fromMen = (rng() < MALE_SHARE && men.length) || !women.length;
      const list = fromMen ? men : women;
      const a = list[Math.floor(rng() * list.length)];
      if (!rows.includes(a)) rows.push(a);
    }
    // Fair = genug Filme mit bekannter Rolle (keine Kurzauftritte, keine Sprechrollen)
    const rowFilms = rows.map((a) => known.get(normalize(a.name)) || []);
    const rowNames = new Set(rows.map((a) => normalize(a.name)));
    const cols = [];
    const groups = new Set();
    for (const k of weightedOrder(kinds, rng)) {
      if (cols.length === 3) break;
      // höchstens ein Titel-Kriterium pro Brett
      if (k.group && groups.has(k.group)) continue;
      const found = shuffle(k.list, rng).find(
        (c) =>
          !(c.kind === 'costar' && rowNames.has(normalize(c.name))) &&
          rowFilms.every((fs) => fs.filter((m) => matches(c, m, castIndex.get(m.id))).length >= MIN_SOLUTIONS)
      );
      if (found) {
        cols.push(found);
        if (k.group) groups.add(k.group);
      }
    }
    if (cols.length === 3) {
      // Personen-Kriterien und Genres nicht immer an derselben Stelle
      return {
        rows: rows.map((a) => ({ id: a.id, name: a.name, photoUrl: a.photoUrl || null, gender: a.gender })),
        cols: shuffle(cols, rng),
      };
    }
  }
  return null;
}

/**
 * Stars, gegen die eine Zeile getauscht werden kann: jeder Star, der zu allen
 * drei Spalten mindestens einen Film mit bekannter Rolle hat (sonst wäre ein
 * Feld unlösbar oder unfair) und noch nicht auf dem Brett steht. Die bekanntesten zuerst.
 * @param {{rows: object[], cols: object[]}} board
 * @param {object[]} actors alle Schauspieler
 * @param {Map<string, object[]>} films aus filmsByActor
 * @param {Map<number, Set<string>>} castIndex
 * @param {Map<string, number>} fame aus fameIndex
 * @param {Map<string, object[]>} known aus knownRoles
 * @returns {{actor: object, count: number}[]} count = passende Filme über alle drei Spalten
 */
export function swapCandidates(board, actors, films, castIndex, fame, known) {
  const onBoard = new Set(board.rows.map((a) => normalize(a.name)));
  const out = [];
  for (const a of actors) {
    const key = normalize(a.name);
    if (onBoard.has(key)) continue;
    const fs = films.get(key) || [];
    const per = board.cols.map((c) => fs.filter((m) => matches(c, m, castIndex.get(m.id))).length);
    const kn = known.get(key) || [];
    const fair = board.cols.every((c) => kn.some((m) => matches(c, m, castIndex.get(m.id))));
    if (fair) out.push({ actor: a, count: per.reduce((x, y) => x + y, 0), fame: fame.get(key) || 0 });
  }
  out.sort((x, y) => y.fame - x.fame || y.count - x.count);
  return out.map(({ actor, count }) => ({ actor, count }));
}

/** Gewinner (0 oder 1) und Linie, sonst null. cells: Array mit owner 0/1/null. */
export function winnerOf(cells) {
  for (const line of LINES) {
    const [a, b, c] = line.map((i) => cells[i]?.owner);
    if (a != null && a === b && b === c) return { player: a, line };
  }
  return null;
}

/** Brett voll? */
export function isFull(cells) {
  return cells.every((c) => c.owner != null);
}
