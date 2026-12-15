/** Kingswear's second round (agent kingswear2; docs/1967/kingswear-audit.md), on the real map data without a browser. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { features1967, modernBuilding } from '../../src/gull/view/era1967';
import { landmarkFor } from '../../src/render/landmarks';
import { BUILDINGS_1967, KINGSWEAR_LATER, inside } from '../../src/render/layout67/plan';
import { DISCS, FOOTBRIDGE, KEEP_CLEAR, SIGNALS, SIGNAL_BOX, kingswearTrackPlan } from '../../src/render/layout67/kingswearTrack';
import { BUS_STOP } from '../../src/render/landmarks67/kingswear';
import { FOOTBRIDGE as DRAWN_FOOTBRIDGE, SIGNALS as DRAWN_SIGNALS } from '../../src/render/landmarks67/kingswearYard';

const raw = JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url), 'utf8')) as DartFeatures;
const f = features1967(raw);
const station = f.railway!.stations.find((s) => s.name === 'Kingswear')!;

function dist(e: number, n: number, line: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ae, an] = line[i - 1]!;
    const [be, bn] = line[i]!;
    const de = be - ae;
    const dn = bn - an;
    const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
    best = Math.min(best, Math.hypot(e - ae - de * t, n - an - dn * t));
  }
  return best;
}

describe('Kingswear 1967: the buildings', () => {
  it('takes out each later house by its own footprint, and only that one', () => {
    for (const x of KINGSWEAR_LATER) {
      const hits = raw.buildings.map((b, i) => (inside(b.r, x.at[0], x.at[1]) ? i : -1)).filter((i) => i >= 0);
      expect(hits, `${x.was}`).toEqual([x.was]);
      expect(modernBuilding(raw.buildings[x.was]!)).toBe(true);
    }
  });

  it('keeps every other building its number (its front, shop and chimneys)', () => {
    // The 1967 list holds every kept building with its number; a later house leaves a gap and nothing else moves.
    const gone = new Set(KINGSWEAR_LATER.map((x) => x.was));
    // The numbers as they were before this round: counted over every building the numbering counts, the later houses
    // included (an area's keepNumbers rule), then kept for the buildings drawn.
    const expected: { i: number; k: number }[] = [];
    let k = 0;
    for (let i = 0; i < raw.buildings.length; i++) {
      const b = raw.buildings[i]!;
      if (modernBuilding(b, true)) continue;
      const mine = k++;
      if (!modernBuilding(b)) expected.push({ i, k: mine });
    }
    expect(expected.some((x) => gone.has(x.i))).toBe(false);
    const drawn = f.buildings.slice(0, expected.length) as { r: unknown; k?: number }[];
    expect(drawn.map((b) => b.k)).toEqual(expected.map((x) => x.k));
    expect(drawn.every((b, j) => b.r === raw.buildings[expected[j]!.i]!.r)).toBe(true);
    // The numbering counts the later houses still: the drawn list has a gap where each was.
    expect(k).toBe(expected.length + raw.buildings.filter((b) => modernBuilding(b) && !modernBuilding(b, true)).length);
    expect(expected.length).toBeGreaterThan(1000);
  });

  it('puts back the terrace end where Marina View stands, clear of every kept house', () => {
    const end = BUILDINGS_1967.find((b) => b.id === 'kingswear-terrace-end')!;
    const [ce, cn] = end.r.reduce((a, p) => [a[0] + p[0] / end.r.length, a[1] + p[1] / end.r.length], [0, 0]);
    // Its middle is inside no kept building, and none of its corners is more than a few centimetres inside one.
    const kept = f.buildings.filter((b) => !end.r.every((p, j) => p === b.r[j]));
    expect(kept.filter((b) => b.r !== end.r && inside(b.r, ce, cn)).length).toBe(1); // itself
    for (const b of f.buildings) {
      if (b.r.length === end.r.length && b.r.every((p, j) => p[0] === end.r[j]![0] && p[1] === end.r[j]![1])) continue;
      const shrunk = end.r.map(([e, n]) => [e + (ce - e) * 0.05, n + (cn - n) * 0.05] as const);
      for (const [e, n] of shrunk) expect(inside(b.r, e, n), `corner in a kept building`).toBe(false);
    }
  });

  it('stands the bus stop on the pavement, in no building and off the road\'s middle', () => {
    for (const b of f.buildings) expect(inside(b.r, BUS_STOP[0], BUS_STOP[1])).toBe(false);
    // Fore Street's middle line here runs (35, 58) to (72, 82).
    expect(dist(BUS_STOP[0], BUS_STOP[1], [[35, 58], [72, 82]])).toBeGreaterThan(2.5);
    for (const k of KEEP_CLEAR) expect(Math.hypot(BUS_STOP[0] - k.e, BUS_STOP[1] - k.n)).toBeGreaterThan(k.r);
  });

  it('finds the chapel and the school on one footprint each', () => {
    for (const id of ['kingswear-chapel', 'kingswear-school']) {
      const hits = f.buildings.filter((b) => landmarkFor(b.r as [number, number][])?.id === id);
      expect(hits.length, id).toBe(1);
    }
  });
});

describe('Kingswear 1967: the track plan', () => {
  const plan = kingswearTrackPlan(f.railway!.lines, station.platforms[0], () => 3.8);
  const road = (id: string) => plan.roads.find((r) => r.id === id);

  it('finds every named road among the map\'s lines, laid, with its ground', () => {
    for (const id of ['platform-1', 'platform-2', 'release', 'crossover', 'wharf-side', 'back-siding', 'over-bridge', 'hoodown', 'running', 'wharf', 'turntable-road', 'carriage-1', 'carriage-2', 'yard-1', 'wharf-road']) {
      const r = road(id);
      expect(r, id).toBeDefined();
      expect(r!.laid1967).toBe(true);
      expect(r!.ground!.length).toBe(r!.line.length);
    }
    // Platform 1's road starts at the buffers by the booking office; the running line runs out to Britannia Crossing.
    expect(Math.hypot(road('platform-1')!.line[0]![0] - 20.9, road('platform-1')!.line[0]![1] - 72.3)).toBeLessThan(1);
    expect(road('running')!.line.at(-1)![1]).toBeGreaterThan(1330);
  });

  it('has buffer stops at the platform roads and the sidings, and points where roads meet', () => {
    const at = (id: string) => plan.buffers.filter((b) => b.road === id).length;
    expect(at('platform-1')).toBe(1);
    expect(at('platform-2')).toBe(1);
    // Gull Britannia (kingswear6): the release road and the wharf's of 1967 end at points (the crossover, the bridge's
    // road; the setts and the release road); every siding ends at a stop.
    expect(at('release')).toBe(0);
    expect(at('wharf')).toBe(0);
    for (const id of ['wharf-side', 'back-siding', 'carriage-1', 'carriage-2', 'yard-1']) expect(at(id), id).toBe(1);
    expect(at('turntable-road')).toBe(0); // it ends on the turntable
    expect(plan.points.length).toBeGreaterThanOrEqual(8);
    for (const p of plan.points) expect(dist(p.e, p.n, road(p.joins)!.line)).toBeLessThan(1);
    expect(plan.points.some((p) => p.road === 'crossover')).toBe(true);
  });

  it('gives the island two faces, one beside each platform road', () => {
    const one = plan.faces.filter((x) => x.road === 'platform-1');
    const two = plan.faces.filter((x) => x.road === 'platform-2');
    expect(one.length).toBeGreaterThan(0);
    expect(two.length).toBeGreaterThan(0);
    const len = (l: readonly (readonly [number, number])[]) => l.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - l[i]![0], p[1] - l[i]![1]), 0);
    expect(Math.max(...one.map((x) => len(x.line)))).toBeGreaterThan(150);
  });

  it('stands every signal and disc beside a road, and is what the yard draws', () => {
    for (const s of [...SIGNALS, ...DISCS]) {
      const d = Math.min(...plan.roads.map((r) => dist(s.e, s.n, r.line)));
      expect(d).toBeGreaterThan(1.0);
      expect(d).toBeLessThan(4.5);
    }
    expect(DRAWN_SIGNALS).toBe(SIGNALS);
    expect(DRAWN_FOOTBRIDGE).toBe(FOOTBRIDGE);
    expect(SIGNAL_BOX.e).toBeCloseTo(216.6);
  });

  it('leaves the garrison\'s places clear of the plan\'s roads where they are off the track', () => {
    for (const k of KEEP_CLEAR) {
      if (k.id.startsWith('platform')) continue;
      const d = Math.min(...plan.roads.map((r) => dist(k.e, k.n, r.line)));
      expect(d, k.id).toBeGreaterThan(2);
    }
  });
});
