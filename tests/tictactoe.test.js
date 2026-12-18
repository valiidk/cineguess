import { describe, it, expect } from 'vitest';
import { matches, stripArticle, fameIndex, mostFamous, swapCandidates, filmsByActor, knownRoles, generateBoard, fitsCell, cellSolutions, winnerOf, isFull, MIN_SOLUTIONS, MIN_ACTOR_FILMS } from '../src/lib/tictactoe.js';
import { buildCastIndex } from '../src/lib/connect.js';
import { seededRandom } from '../src/lib/random.js';

const p = (name) => ({ name, photoUrl: null });

describe('Tic-Tac-Toe: Kriterien', () => {
  const dark = { id: 1, title: { en: 'The Dark Knight', de: 'The Dark Knight' }, originalTitle: 'The Dark Knight', year: 2008, genres: [28, 80], score: 85, boxOffice: 1004e6, rated: 'PG-13', director: p('Christopher Nolan') };
  const se7en = { id: 2, title: { en: 'Se7en', de: 'Sieben' }, originalTitle: 'Se7en', year: 1995, genres: [80], score: 84, boxOffice: 327e6, rated: 'R', director: p('David Fincher') };

  it('Artikel am Anfang zählen nicht', () => {
    expect(stripArticle('the dark knight')).toBe('dark knight');
    expect(stripArticle('die hard')).toBe('hard');
  });

  it('Genre, Jahr, Bewertung, Einspiel, Freigabe, Regie', () => {
    expect(matches({ kind: 'genre', genre: 28 }, dark)).toBe(true);
    expect(matches({ kind: 'genre', genre: 28 }, se7en)).toBe(false);
    expect(matches({ kind: 'year', to: 1999 }, se7en)).toBe(true);
    expect(matches({ kind: 'year', from: 2000, to: 2009 }, dark)).toBe(true);
    expect(matches({ kind: 'year', from: 2010 }, dark)).toBe(false);
    expect(matches({ kind: 'score', min: 75 }, dark)).toBe(true);
    expect(matches({ kind: 'score', max: 65 }, dark)).toBe(false);
    expect(matches({ kind: 'box', min: 500e6 }, dark)).toBe(true);
    expect(matches({ kind: 'box', max: 100e6 }, { ...dark, boxOffice: 0 })).toBe(false);
    expect(matches({ kind: 'rated', rating: 'R' }, se7en)).toBe(true);
    expect(matches({ kind: 'director', name: 'David Fincher' }, se7en)).toBe(true);
  });

  it('Titel-Kriterien nutzen englischen, deutschen und Originaltitel', () => {
    expect(matches({ kind: 'start', from: 'a', to: 'h' }, dark)).toBe(true); // "Dark …"
    expect(matches({ kind: 'start', from: 'q', to: 'z' }, se7en)).toBe(true); // "Se7en" / "Sieben"
    expect(matches({ kind: 'digit' }, se7en)).toBe(true);
    expect(matches({ kind: 'oneWord' }, se7en)).toBe(true);
    expect(matches({ kind: 'oneWord' }, dark)).toBe(false);
    expect(matches({ kind: 'letters', letters: ['k', 'z'] }, dark)).toBe(true);
  });

  it('Co-Star über die Besetzung', () => {
    const cast = new Set(['heath ledger']);
    expect(matches({ kind: 'costar', name: 'Heath Ledger' }, dark, cast)).toBe(true);
    expect(matches({ kind: 'costar', name: 'Brad Pitt' }, dark, cast)).toBe(false);
  });
});

describe('Tic-Tac-Toe: Brett', () => {
  // Kleiner Datensatz: drei Stars mit je vielen Filmen über alle Jahrzehnte und Genres
  const stars = ['Tom Hardy', 'Chris Hemsworth', 'Robert De Niro', 'Kurt Russell'];
  const movies = [];
  let id = 1;
  for (const s of stars) {
    for (let k = 0; k < MIN_ACTOR_FILMS + 6; k++) {
      movies.push({
        id: id++,
        title: { en: `${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[k % 26]}ilm ${s} ${k}`, de: '' },
        year: 1985 + k * 2,
        genres: [[28, 35, 18][k % 3], [53, 878, 80][k % 3]],
        score: 55 + k * 2,
        boxOffice: (k + 1) * 60e6,
        rated: k % 2 ? 'R' : 'PG-13',
        leadActor: p(s),
        supportingCast: [p(stars[(stars.indexOf(s) + 1) % stars.length])],
      });
    }
  }
  const actors = stars.map((name, i) => ({ id: i + 1, name, gender: 'm', photoUrl: null }));
  const castIndex = buildCastIndex(movies, {});

  it('jedes Feld hat genug Lösungen', () => {
    for (let s = 1; s <= 20; s++) {
      const board = generateBoard(movies, actors, castIndex, seededRandom(s));
      expect(board).not.toBeNull();
      expect(board.rows).toHaveLength(3);
      expect(board.cols).toHaveLength(3);
      expect(new Set(board.rows.map((a) => a.name)).size).toBe(3);
      for (let i = 0; i < 9; i++) expect(cellSolutions(board, i, movies, castIndex).length).toBeGreaterThanOrEqual(MIN_SOLUTIONS);
      expect(board.cols.filter((c) => ['start', 'letters', 'oneWord', 'digit'].includes(c.kind)).length).toBeLessThanOrEqual(1);
    }
  });

  it('ein Film passt nur, wenn Star und Eigenschaft stimmen', () => {
    const board = { rows: [actors[0], actors[1], actors[2]], cols: [{ kind: 'genre', genre: 28 }, { kind: 'year', to: 1999 }, { kind: 'rated', rating: 'R' }] };
    const hardyAction = movies.find((m) => m.leadActor.name === 'Tom Hardy' && m.genres.includes(28));
    expect(fitsCell(board, 0, hardyAction, castIndex)).toBe(true);
    expect(fitsCell(board, 3, hardyAction, castIndex)).toBe(true); // Hemsworth spielt mit
    expect(fitsCell(board, 6, hardyAction, castIndex)).toBe(false); // De Niro nicht
  });

  it('ohne genug Daten kein Brett', () => {
    expect(generateBoard([], actors, new Map())).toBeNull();
  });
});

describe('Tic-Tac-Toe: Gewinn', () => {
  const cells = (owners) => owners.map((owner) => ({ owner }));
  it('drei in einer Reihe, Spalte oder Diagonale', () => {
    expect(winnerOf(cells([0, 0, 0, 1, 1, null, null, null, null]))).toEqual({ player: 0, line: [0, 1, 2] });
    expect(winnerOf(cells([1, 0, null, 1, 0, null, 1, null, null]))?.player).toBe(1);
    expect(winnerOf(cells([1, 0, 0, null, 1, 0, null, null, 1]))?.line).toEqual([0, 4, 8]);
    expect(winnerOf(cells([0, 1, 0, 0, 1, 1, 1, 0, 0]))).toBeNull();
  });
  it('volles Brett', () => {
    expect(isFull(cells([0, 1, 0, 0, 1, 1, 1, 0, 0]))).toBe(true);
    expect(isFull(cells([0, 1, null, 0, 1, 1, 1, 0, 0]))).toBe(false);
  });
});

describe('Tic-Tac-Toe: nur bekannte Stars', () => {
  it('Bekanntheit = Stimmen der Filme mit Haupt- oder großer Nebenrolle', () => {
    const movies = [
      { id: 1, votes: 30000, leadActor: p('Brad Pitt'), supportingCast: [p('Edward Norton')] },
      { id: 2, votes: 20000, leadActor: p('Brad Pitt'), supportingCast: [] },
      { id: 3, votes: 500, leadActor: p('Max Unbekannt'), supportingCast: [] },
    ];
    const fame = fameIndex(movies);
    expect(fame.get('brad pitt')).toBe(50000);
    const actors = ['Max Unbekannt', 'Edward Norton', 'Brad Pitt', 'Nur Cameo'].map((name) => ({ name }));
    expect(mostFamous(actors, fame, 2).map((a) => a.name)).toEqual(['Brad Pitt', 'Edward Norton']);
  });
});

describe('Tic-Tac-Toe: Star tauschen', () => {
  const movies = [
    { id: 1, votes: 100, year: 1999, genres: [28], leadActor: p('Keanu Reeves'), supportingCast: [p('Laurence Fishburne')] },
    { id: 2, votes: 90, year: 2014, genres: [28], leadActor: p('Keanu Reeves'), supportingCast: [] },
    { id: 3, votes: 80, year: 2010, genres: [18], leadActor: p('Tom Hardy'), supportingCast: [p('Laurence Fishburne')] },
    { id: 4, votes: 70, year: 1995, genres: [18], leadActor: p('Brad Pitt'), supportingCast: [] },
  ];
  const castIndex = buildCastIndex(movies, {});
  const board = { rows: [p('Tom Hardy'), p('X'), p('Y')], cols: [{ kind: 'genre', genre: 28 }, { kind: 'year', to: 1999 }, { kind: 'year', from: 2000 }] };
  const actors = ['Keanu Reeves', 'Laurence Fishburne', 'Brad Pitt', 'Tom Hardy'].map((name) => ({ name }));

  it('nur Stars, die zu allen drei Spalten passen und noch nicht auf dem Brett sind', () => {
    const list = swapCandidates(board, actors, filmsByActor(movies, castIndex), castIndex, fameIndex(movies), knownRoles(movies));
    expect(list.map((x) => x.actor.name)).toEqual(['Keanu Reeves', 'Laurence Fishburne']); // Pitt fehlt Action und ab 2000
    expect(list[0].count).toBe(4); // 2 Action + 1 vor 2000 + 1 ab 2000
  });
});

describe('Tic-Tac-Toe: faire Felder', () => {
  it('Sprechrollen in Animationsfilmen zählen nicht als bekannte Rolle', () => {
    const movies = [
      { id: 1, genres: [16, 10751], leadActor: p('Jack Black'), supportingCast: [p('Seth Rogen')] },
      { id: 2, genres: [35], leadActor: p('Seth Rogen'), supportingCast: [] },
    ];
    const known = knownRoles(movies);
    expect(known.get('seth rogen').map((m) => m.id)).toEqual([2]);
    expect(known.has('jack black')).toBe(false);
  });
});
