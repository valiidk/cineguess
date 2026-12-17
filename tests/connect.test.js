import { describe, it, expect } from 'vitest';
import { castOf, buildCastIndex, eligibleFor, pickActors, whoIsIn, solutions, LEVELS } from '../src/lib/connect.js';
import { seededRandom } from '../src/lib/random.js';

const p = (name) => ({ name, photoUrl: null });
const movies = [
  { id: 1, leadActor: p('Keanu Reeves'), supportingCast: [p('Laurence Fishburne'), p('Carrie-Anne Moss'), p('Hugo Weaving'), p('Joe Pantoliano')] },
  { id: 2, leadActor: p('Keanu Reeves'), supportingCast: [p('Willem Dafoe'), p('Ian McShane'), p('Alfie Allen'), p('Michael Nyqvist')] },
  { id: 3, leadActor: p('Albert Brooks'), supportingCast: [p('Ellen DeGeneres'), p('Willem Dafoe')] },
  { id: 4, leadActor: p('Keanu Reeves'), supportingCast: [p('Laurence Fishburne'), p('Ian McShane')] },
];
const byId = new Map(movies.map((m) => [m.id, m]));

describe('Verbindung', () => {
  it('Level 2, 3 und 4', () => expect(LEVELS).toEqual([2, 3, 4]));

  it('zeigt den Hauptdarsteller plus n-1 Nebenrollen aus demselben Film', () => {
    for (const n of LEVELS) {
      const actors = pickActors(movies[0], n, seededRandom(n));
      expect(actors).toHaveLength(n);
      expect(actors.map((a) => a.name)).toContain('Keanu Reeves');
      expect(new Set(actors.map((a) => a.name)).size).toBe(n);
    }
  });

  it('nur Filme mit genug Nebenrollen kommen für ein Level in Frage', () => {
    expect(eligibleFor([1, 2, 3, 4], byId, 2)).toEqual([1, 2, 3, 4]);
    expect(eligibleFor([1, 2, 3, 4], byId, 4)).toEqual([1, 2]);
  });

  it('jeder Film mit allen Stars zählt als Lösung', () => {
    const index = buildCastIndex(movies, {});
    expect(solutions(index, [p('Keanu Reeves'), p('Laurence Fishburne')]).sort()).toEqual([1, 4]);
    expect(solutions(index, [p('Keanu Reeves'), p('Laurence Fishburne'), p('Ian McShane')])).toEqual([4]);
  });

  it('volle Besetzung aus credits.json wird genutzt, Namen ohne Akzente und Groß/klein', () => {
    const index = buildCastIndex(movies, { 3: ['Albert Brooks', 'Ellen DeGeneres', 'Keanu Reeves'] });
    expect(solutions(index, [p('keanu reeves'), p('Willem Dafoe')]).sort()).toEqual([2]);
    expect(whoIsIn(castOf(movies[2], { 3: ['Renée Zellweger'] }), [p('Renee Zellweger'), p('Willem Dafoe')])).toEqual([true, false]);
  });
});
