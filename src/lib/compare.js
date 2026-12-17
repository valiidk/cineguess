/**
 * Vergleichslogik für die Rate-Spiele.
 *
 * Begriffe: "guess" ist der getippte Film/Schauspieler, "target" der gesuchte.
 * Ein Pfeil zeigt immer an, ob der GESUCHTE Wert höher (↑) oder niedriger (↓) liegt.
 */

/** Toleranzen für "nah dran" (gelb). rel = relative Abweichung. */
export const TOLERANCE = {
  year: { abs: 3 },
  score: { abs: 5 },
  boxOffice: { rel: 0.25 },
  birthYear: { abs: 3 },
  debutYear: { abs: 3 },
  movieCount: { rel: 0.2 },
};

/**
 * Vergleicht zwei Zahlen.
 * @param {number} guess  getippter Wert
 * @param {number} target gesuchter Wert
 * @param {{abs?: number, rel?: number}} [tolerance] Toleranz für "close"
 * @returns {"correct"|"close"|"higher"|"lower"|"unknown"}
 *   "higher" = der gesuchte Wert ist höher, "lower" = niedriger.
 */
export function compareValue(guess, target, tolerance = {}) {
  if (!Number.isFinite(guess) || !Number.isFinite(target) || (guess === 0 && target === 0 && tolerance.rel)) {
    return guess === target && Number.isFinite(guess) ? 'correct' : 'unknown';
  }
  if (guess === target) return 'correct';
  const diff = Math.abs(target - guess);
  const close =
    (tolerance.abs != null && diff <= tolerance.abs) ||
    (tolerance.rel != null && target !== 0 && diff / Math.abs(target) <= tolerance.rel);
  if (close) return 'close';
  return target > guess ? 'higher' : 'lower';
}

/** Richtung für den Pfeil: "up", "down" oder null (gleich/unbekannt). */
export function direction(guess, target) {
  if (!Number.isFinite(guess) || !Number.isFinite(target) || guess === target) return null;
  return target > guess ? 'up' : 'down';
}

/** Ergebnis einer Zahlen-Kachel: Status (für die Farbe) und Pfeil. */
export function numberTile(guess, target, tolerance) {
  const status = compareValue(guess, target, tolerance);
  return {
    status: status === 'higher' || status === 'lower' ? 'miss' : status,
    arrow: status === 'correct' ? null : direction(guess, target),
  };
}

/** Vergleicht zwei Strings (Groß/Klein egal). */
function same(a, b) {
  return !!a && !!b && String(a).toLowerCase() === String(b).toLowerCase();
}

/**
 * Vergleicht zwei Filme Feld für Feld.
 * @returns {object} Status pro Feld plus `matches`/`total` für den Eis-Effekt.
 */
export function compareMovies(guess, target) {
  const targetCast = new Set(
    [target.leadActor, ...(target.supportingCast || [])].filter(Boolean).map((p) => p.name.toLowerCase())
  );
  const result = {
    correct: guess.id === target.id,
    year: numberTile(guess.year, target.year, TOLERANCE.year),
    boxOffice: numberTile(guess.boxOffice, target.boxOffice, TOLERANCE.boxOffice),
    score: numberTile(guess.score, target.score, TOLERANCE.score),
    rated: { status: same(guess.rated, target.rated) ? 'correct' : 'miss' },
    studio: { status: same(guess.studio?.name, target.studio?.name) ? 'correct' : 'miss' },
    genres: (guess.genres || []).map((g) => ({ id: g, match: (target.genres || []).includes(g) })),
    director: { match: same(guess.director?.name, target.director?.name) },
    leadActor: { match: !!guess.leadActor && targetCast.has(guess.leadActor.name.toLowerCase()) },
    supportingCast: (guess.supportingCast || []).map((p) => ({ match: targetCast.has(p.name.toLowerCase()) })),
  };
  // Trefferquote für das Eis: jede Kachel/Person/Genre zählt als ein Punkt.
  const flags = [
    result.year.status === 'correct',
    result.boxOffice.status === 'correct',
    result.score.status === 'correct',
    result.rated.status === 'correct',
    result.studio.status === 'correct',
    result.director.match,
    result.leadActor.match,
    ...result.genres.map((g) => g.match),
    ...result.supportingCast.map((p) => p.match),
  ];
  // "Nah dran" zählt halb.
  const close = ['year', 'boxOffice', 'score'].filter((k) => result[k].status === 'close').length * 0.5;
  result.total = flags.length;
  result.matches = result.correct ? flags.length : flags.filter(Boolean).length + close;
  return result;
}

/** Vergleicht zwei Schauspieler für "Wer bin ich?". */
export function compareActors(guess, target) {
  const result = {
    correct: guess.id === target.id,
    birthYear: numberTile(guess.birthYear, target.birthYear, TOLERANCE.birthYear),
    debutYear: numberTile(guess.debutYear, target.debutYear, TOLERANCE.debutYear),
    movieCount: numberTile(guess.movieCount, target.movieCount, TOLERANCE.movieCount),
    nationality: { status: same(guess.nationality?.code, target.nationality?.code) ? 'correct' : 'miss' },
    gender: { status: guess.gender === target.gender ? 'correct' : 'miss' },
    genres: (guess.knownGenres || []).map((g) => ({ id: g, match: (target.knownGenres || []).includes(g) })),
  };
  return result;
}

/** Anteil 0..1 der Übereinstimmungen (0 = alles falsch). */
export function matchRatio(cmp) {
  if (cmp.correct) return 1;
  return cmp.total ? Math.min(1, cmp.matches / cmp.total) : 0;
}
