/**
 * The river afloat in 1967 (src/gull/view/river1967.ts): no boat drawn through a pier, a quay, the bank, the Boat
 * Float's walls, a structure or another boat. Pure geometry over the real data (public/geo), the 1967 filter, the
 * trots' layout and the Boat Float's slots.
 */
import { describe, expect, it } from 'vitest';
import { data1967, features1967, ferryTracks } from '../../src/gull/view/era1967';
import { afloatClashes, hullClash, hullsOverlap, mooredPoses, swingPoses, trotSweep, type Footprint, type Obstacles } from '../../src/gull/view/river1967';
import { swingReach } from '../../src/gull/game/fleet67';
import { mooringTrot } from '../../src/sim/env/trots';
import { ferryStates } from '../../src/sim/env/ferries';
import { dartBerths } from '../../src/sim/env/traffic';
import { ANNEX_A } from '../../src/gull/game/m3';
import { FIXED_AFLOAT_1967, LANDINGS_CLEAR_1967, STATION_PONTOON, STRUCTURES_1967 } from '../../src/gull/view/river1967';
import { Boatfloat } from '../../src/render/boatfloat';
import { BOATFLOAT_FLOOR_ODN, boatfloatDepth } from '../../src/render/boatfloatPlan';
import { FRAME, LENGTH } from '../../src/gull/game/m4boat';
import { M1 } from '../../src/gull/game/m1';
import { riverData } from './riverData';

const R = riverData();
/**
 * The ground as drawn. Inside the Boat Float's rim that is its floor: the walls are drawn upright on the plan's lines
 * (src/render/boatfloatPlan.ts), while the grid's own ground slopes through each wall over a cell, and a boat lying
 * 0.3 m off the face would read as aground on it.
 */
const ground = (e: number, n: number) => (boatfloatDepth(e, n) > 0 ? Math.min(BOATFLOAT_FLOOR_ODN, R.geo.bedElevation(n, e)) : R.geo.bedElevation(n, e));
const ebbAt = (n: number, e: number) => {
  const t = R.geo.streamPattern(n, e).tidal;
  return Math.hypot(t.n, t.e) > 1e-6 ? t : undefined;
};

/** The Boat Float's small boats, laid along its walls as the scene lays them. */
function boatFloatBoats(): Footprint[] {
  return new Boatfloat(R.quays, ground).footprints();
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
    ...f.moorings.map((m) => mooredPoses(m, mooringTrot(m) !== undefined ? undefined : ebbAt(m.n, m.e))),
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

  it('berths no boat at the railway’s station pontoons, and moors none beside them', () => {
    // (the owner, 14 December 2026: "There is a boat stuck in the jetty on the Dartmouth side") As floating stages the
    // two station pontoons were given visitors' berths on both sides (src/sim/env/marinas.ts), and in June four of the
    // eight were taken: a yacht lay half under the Dartmouth stage's roof, and another's mast stood through the bridge
    // from the quay. 1967 has no marina and no visitors' pontoon: no berth is laid anywhere.
    const f = data1967(R.data).features!;
    expect(f.piers.filter((p) => /station pontoon/.test(p.name ?? '')).length).toBe(2);
    expect(dartBerths({ piers: f.piers, marinas: f.marinas ?? [], geo: R.geo }).length).toBe(0);
    // Nor may a mooring's boat lie in the water kept about each pontoon and under each bridge (none does today).
    const rings = LANDINGS_CLEAR_1967.map((r) => r.ring);
    expect(rings.length).toBe(4);
    for (const m of f.moorings) {
      const poses = mooringTrot(m) === undefined ? [...swingPoses(m), ...mooredPoses(m, ebbAt(m.n, m.e))] : mooredPoses(m, undefined);
      expect(poses.map((p) => hullClash(p, { piers: [], rings })).find((x) => x), `the boat at ${m.e.toFixed(1)}, ${m.n.toFixed(1)}`).toBeUndefined();
    }
    // Where the four berthed boats lay.
    for (const [e, n] of [[-233.9, 346.7], [-220.8, 345.6], [-28.6, 78.3], [-11.9, 82.9]]) expect(f.moorings.some((m) => Math.hypot(m.e - e!, m.n - n!) < 4), `no boat at ${e}, ${n}`).toBe(false);
    expect(f.moorings.length).toBe(137);
    // The ferry's own berth on the Dartmouth pontoon's river face is inside the water kept for her.
    const end = f.ferries.find((x) => x.name === 'Dartmouth Pedestrian Ferry')!.route.at(-1)!;
    expect(Math.hypot(end[0] - STATION_PONTOON.centre[0], end[1] - STATION_PONTOON.centre[1])).toBeLessThan(9);
    expect(hullClash({ id: 'the ferry', e: end[0], n: end[1], heading: (7 * Math.PI) / 180, length: 17.6, beam: 4.1 }, { piers: [], rings: [rings[0]!] })).toBe('structure');
  });

  it('swings every boat on a single buoy right round (every 15°, her dinghy astern within) clear of everything', () => {
    // (agent afloat2) Each boat comes round at her own pace, so her circle is kept clear of every other swinging
    // boat's circle, of the trot boats as their lines let them surge and sheer, of the piers, the bank, the structures,
    // S-197, the vessels lying still, the Boat Float, File 3's boats, the Dorothy May and the ferries' tracks.
    const f = data1967(R.data).features!;
    const o: Obstacles = { piers: f.piers, ground, rings: [submarine(), ...STRUCTURES_1967.map((s) => s.ring)] };
    const others: Footprint[] = [...FIXED_AFLOAT_1967, ...boatFloatBoats(), ...ANNEX_A.map((b) => ({ id: b.name, e: b.e, n: b.n, heading: b.yaw, length: 10, beam: 3.3 })), DOROTHY, ...ferryTracks(f)];
    const swingers = f.moorings.filter((m) => mooringTrot(m) === undefined);
    const found: string[] = [];
    for (const m of swingers) {
      const id = `${m.e},${m.n}`;
      const round = swingPoses(m);
      const reach = swingReach(m.l, m.v);
      const c = round.map((p) => hullClash(p, o)).find((x) => x);
      if (c) found.push(`${id}: ${c}`);
      for (const g of others) if (Math.hypot(g.e - m.e, g.n - m.n) < reach + g.length && round.some((p) => hullsOverlap(p, g))) found.push(`${id}: ${g.id}`);
      for (const k of f.moorings) {
        if (k === m) continue;
        if (mooringTrot(k) === undefined) {
          if (Math.hypot(k.e - m.e, k.n - m.n) < reach + swingReach(k.l, k.v)) found.push(`${id}: the circle of ${k.e},${k.n}`);
        } else if (round.some((p) => hullsOverlap(p, trotSweep(k)!))) found.push(`${id}: the trot boat at ${k.e},${k.n}`);
      }
    }
    console.log(`${swingers.length} boats on swinging moorings, ${swingers.filter((m) => /DHNA|Kingswear/.test(m.a)).length} of them in the harbour`);
    expect(found).toEqual([]);
  });

  it('lays the river boats alongside their landings, clear of the piers, the bank and the moored boats', () => {
    const f = data1967(R.data).features!;
    const moored = f.moorings.map((m) => (mooringTrot(m) === undefined ? swingPoses(m) : mooredPoses(m, undefined)));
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

  it('takes the Totnes boat out of her berth astern and round, clear of the piers, the bank, the moored boats and the vessels lying still', () => {
    // (the lead) Her own way out of her berth at the Embankment's wall (river1967.ts totnesWayOut; FerryRoute.leave):
    // every second of the first two and a half minutes of each sailing, her hull as the timetable has it. The moored
    // boats' plan does not know this way (it reads the timetable every 30 s), so it is held here.
    const f = data1967(R.data).features!;
    const moored = f.moorings.map((m) => (mooringTrot(m) === undefined ? swingPoses(m) : mooredPoses(m, undefined)));
    const o: Obstacles = { piers: f.piers, ground, rings: [submarine()] };
    const totnes = f.ferries.find((x) => x.name === 'Totnes to Dartmouth Ferry')!;
    expect(totnes.leave).toBeDefined();
    const end = totnes.route[totnes.route.length - 1]!;
    const at = (t: number) => ferryStates(f.ferries, t, f.piers).find((s) => s.id === 'Totnes to Dartmouth Ferry#0');
    const found = new Set<string>();
    let sailings = 0;
    let was = at(Date.parse('1967-06-03T09:00:00Z'));
    for (let t = Date.parse('1967-06-03T09:00:00Z') + 60_000; t < Date.parse('1967-06-03T17:30:00Z'); t += 60_000) {
      const now = at(t);
      const lay = was && was.phase === 'berthed' && Math.hypot(was.e - end[0], was.n - end[1]) < 0.01;
      if (lay && now && now.phase !== 'berthed') {
        sailings++;
        for (let s = 0; s <= 150; s++) {
          const v = at(t - 60_000 + s * 1000);
          if (!v) continue;
          const fp: Footprint = { id: v.id, e: v.e, n: v.n, heading: v.heading, length: v.length, beam: v.beam };
          const hit = hullClash(fp, o) ?? [...moored, ...FIXED_AFLOAT_1967.map((b) => [b])].find((b) => b.some((g) => hullsOverlap(fp, g)))?.[0]?.id;
          if (hit) found.add(`${s} s: ${hit}`);
        }
      }
      was = now;
    }
    expect(sailings).toBeGreaterThanOrEqual(2);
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
