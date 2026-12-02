/**
 * The river afloat in 1967 (src/gull/view/river1967.ts): no boat drawn through a pier, a quay, the bank, the Boat
 * Float's walls, a structure or another boat. Pure geometry over the real data (public/geo), the 1967 filter, the
 * trots' layout and the Boat Float's slots.
 */
import { describe, expect, it } from 'vitest';
import { data1967, features1967 } from '../../src/gull/view/era1967';
import { afloatClashes, hullClash, hullsOverlap, mooredPoses, type Footprint, type Obstacles } from '../../src/gull/view/river1967';
import { ferryStates } from '../../src/sim/env/ferries';
import { ANNEX_A } from '../../src/gull/game/m3';
import { FIXED_AFLOAT_1967, STRUCTURES_1967 } from '../../src/gull/view/river1967';
import { Boatfloat, boatfloatWalls, missingBasinWalls } from '../../src/render/boatfloat';
import { FRAME, LENGTH } from '../../src/gull/game/m4boat';
import { M1 } from '../../src/gull/game/m1';
import { riverData } from './riverData';

const R = riverData();
const ground = (e: number, n: number) => R.geo.bedElevation(n, e);
const ebbAt = (n: number, e: number) => {
  const t = R.geo.streamPattern(n, e).tidal;
  return Math.hypot(t.n, t.e) > 1e-6 ? t : undefined;
};

/** The Boat Float's small boats, laid along its walls as the scene lays them. */
function boatFloatBoats(): Footprint[] {
  const walls = boatfloatWalls(R.quays);
  const extra = missingBasinWalls(walls, ground);
  return new Boatfloat([...walls, ...extra], R.quays, ground).footprints();
}

/** S-197 at Sandquay (File 4): her hull's outline, about 7 m in the beam. */
function submarine(): [number, number][] {
  const half = LENGTH / 2;
  return [[-half, -3.5], [half, -3.5], [half, 3.5], [-half, 3.5]].map(([a, c]) => {
    const p = FRAME.at(a!, c!);
    return [p.e, p.n] as [number, number];
  });
}

/** The Dorothy May, as File 1 lays her (File 3's list has her in the same place). */
const DOROTHY: Footprint = { id: 'Dorothy May', e: M1.dorothy.e, n: M1.dorothy.n, heading: M1.dorothy.yaw, length: 8, beam: 2.8 };

function clashes(f: ReturnType<typeof features1967>, extra: readonly Footprint[], rings: readonly (readonly [number, number][])[]): [string, string][] {
  const boats: Footprint[][] = [
    ...f.moorings.map((m) => mooredPoses(m, ebbAt(m.n, m.e))),
    ...boatFloatBoats().map((b) => [b]),
    // File 3's twelve boats in the middle of the basin (the Dorothy May among them, where she lies in every file).
    ...ANNEX_A.map((b) => [{ id: b.name, e: b.e, n: b.n, heading: b.yaw, length: 10, beam: 3.3 }]),
    ...extra.map((b) => [b]),
  ];
  const o: Obstacles = { piers: f.piers, ground, rings: [submarine(), ...rings] };
  return afloatClashes(boats, o);
}

describe('the river afloat in 1967', () => {
  it('draws no boat through a pier, a quay, the bank, a structure or another boat', () => {
    const f = data1967(R.data).features!;
    const found = clashes(f, FIXED_AFLOAT_1967, STRUCTURES_1967.map((s) => s.ring));
    if (found.length) console.log(found.slice(0, 30));
    expect(found).toEqual([]);
  });

  it('lays the river boats alongside their landings, clear of the piers, the bank and the moored boats', () => {
    const f = data1967(R.data).features!;
    const moored = f.moorings.map((m) => mooredPoses(m, ebbAt(m.n, m.e)));
    const o: Obstacles = { piers: f.piers, ground, rings: [submarine()] };
    const found = new Map<string, string>();
    // A summer's day, every minute: each boat lying at a landing (the car ferries lie on their slips by design).
    for (let t = Date.parse('1967-06-03T06:00:00Z'); t < Date.parse('1967-06-03T20:00:00Z'); t += 60_000) {
      for (const s of ferryStates(f.ferries, t, f.piers)) {
        if (s.kind === 'tug-float' || s.kind === 'floating-bridge' || s.phase !== 'berthed') continue;
        for (const p of s.parts) {
          const fp: Footprint = { id: s.id, e: p.e, n: p.n, heading: p.heading, length: p.length, beam: p.beam };
          const hit = hullClash(fp, o) ?? [...moored, ...FIXED_AFLOAT_1967.map((b) => [b])].find((b) => b.some((g) => hullsOverlap(fp, g)))?.[0]?.id;
          if (hit) found.set(s.label, hit);
        }
      }
    }
    expect([...found]).toEqual([]);
  });

  it('keeps the ferries’ and river boats’ tracks clear of the vessels lying still', () => {
    const f = data1967(R.data).features!;
    const found = new Set<string>();
    for (let t = Date.parse('1967-06-03T06:00:00Z'); t < Date.parse('1967-06-03T20:00:00Z'); t += 20_000) {
      for (const s of ferryStates(f.ferries, t, f.piers)) {
        for (const p of s.parts) {
          const fp: Footprint = { id: s.id, e: p.e, n: p.n, heading: p.heading, length: p.length, beam: p.beam };
          for (const b of FIXED_AFLOAT_1967) if (hullsOverlap(fp, b)) found.add(`${s.label} / ${b.name}`);
        }
      }
    }
    expect([...found]).toEqual([]);
  });

  it('has the Dorothy May where File 1 and File 3 both lay her', () => {
    const d = ANNEX_A.find((b) => b.name === 'DOROTHY MAY')!;
    expect(Math.hypot(d.e - DOROTHY.e, d.n - DOROTHY.n)).toBeLessThan(0.5);
  });

  it('keeps a river full of moored boats (most of the kept moorings survive the check)', () => {
    const before = features1967(R.features).moorings.length;
    const after = data1967(R.data).features!.moorings.length;
    expect(after).toBeGreaterThan(before * 0.75);
  });

  it('keeps no pier of today in mid-river and no floating stage of today', () => {
    const f = data1967(R.data).features!;
    expect(f.piers.filter((p) => p.floating).map((p) => p.name)).toEqual(['Dartmouth station pontoon', 'Kingswear station pontoon']);
    for (const name of ['Riverboat Pontoon', 'Low Water Landing']) expect(f.piers.some((p) => p.name === name), name).toBe(false);
  });

  it('leaves no fixed walkway standing out in deep water but Sandquay’s two (File 4 uses them)', () => {
    const f = data1967(R.data).features!;
    const deep = f.piers.filter((p) => !p.floating && 'line' in p && Math.max(...p.line.map(([e, n]) => ground(e, n))) < -1);
    expect(deep.length).toBe(2);
    for (const p of deep) expect('line' in p && p.line.some(([e, n]) => Math.hypot(e + 282, n - 1169) < 2)).toBe(true);
  });

  it('keeps the walkway File 4’s Marshal uses at Sandquay', () => {
    const f = data1967(R.data).features!;
    const t = f.piers.find((p) => 'line' in p && p.line.some(([e, n]) => Math.hypot(e + 246, n - 1187) < 2));
    expect(t).toBeDefined();
  });
});
