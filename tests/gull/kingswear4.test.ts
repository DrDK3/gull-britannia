/**
 * Kingswear's fourth round (agent kingswear4; reports/agents/kingswear4.md): the goods shed beside the train shed and
 * the terraces drawn as houses on Kingswear's level roads, on the real map data without a browser.
 */
import { describe, expect, it } from 'vitest';
import { kingswearPlatform } from '../../src/render/landmarks67/kingswear';
import { GOODS_SHED, goodsShedRing } from '../../src/render/landmarks67/kingswearYard';
import { kingswearTrackPlan } from '../../src/render/layout67/kingswearTrack';
import { KINGSWEAR_BOX, inKingswear, inside } from '../../src/render/layout67/plan';
import { kingswearPlatformFolk } from '../../src/render/period/platformFolk';
import { WALL_ANCHORS, WALL_KINDS, planDressing, ringDistance } from '../../src/render/dressing/plan';
import { landmarkFor } from '../../src/render/landmarks';
import { fitBuilding, type P2, type Surfaces } from '../../src/render/fabric/streetFit';
import { planTerrace, ringArea } from '../../src/render/fabric/terrace';
import { BUILDINGS_1967 } from '../../src/render/layout67/plan';
import { SANDQUAY_BUILDINGS } from '../../src/render/sandquay67/plan';
import { street } from './moverPlans';
import { realTownData } from '../fabric/realData';

const t = realTownData();
const features = t.features.railway!;

function dist(e: number, n: number, line: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ae, an] = line[i - 1]!;
    const [be, bn] = line[i]!;
    const de = be - ae;
    const dn = bn - an;
    const s = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
    best = Math.min(best, Math.hypot(e - ae - de * s, n - an - dn * s));
  }
  return best;
}

/** Distance from a point to a ring's edge, 0 inside it. */
function toRing(e: number, n: number, ring: readonly (readonly [number, number])[]): number {
  if (inside(ring, e, n)) return 0;
  return dist(e, n, [...ring, ring[0]!]);
}

/** Points every half metre round a ring's edge. */
function edgePoints(ring: readonly (readonly [number, number])[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < ring.length; i++) {
    const [ae, an] = ring[i]!;
    const [be, bn] = ring[(i + 1) % ring.length]!;
    const L = Math.hypot(be - ae, bn - an);
    for (let s = 0; s < L; s += 0.5) out.push([ae + ((be - ae) * s) / L, an + ((bn - an) * s) / L]);
  }
  return out;
}

describe('Kingswear 1967: the goods shed', () => {
  const frame = kingswearPlatform(features, t.groundAt)!;
  const ring = goodsShedRing(frame.at);

  it('stands on the river side of the platform road, the size of a country goods shed', () => {
    expect(ring).toHaveLength(4);
    const area = Math.abs(ringArea(ring as P2[]));
    expect(area).toBeGreaterThan(120);
    expect(area).toBeLessThan(220);
    // The river is to the north-west: the shed's middle is further north-west than the road beside it.
    const mid = ring.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    const q = frame.at((GOODS_SHED.from + GOODS_SHED.to) / 2);
    expect((mid[0]! - q.p.e) * q.re + (mid[1]! - q.p.n) * q.rn).toBeLessThan(-GOODS_SHED.inner);
  });

  it('keeps out of the trains\' envelope, eaves and all', () => {
    const roads = kingswearTrackPlan(features.lines).roads;
    let least = Infinity;
    for (const [e, n] of edgePoints(ring)) for (const r of roads) least = Math.min(least, dist(e, n, r.line));
    console.log(`goods shed: ${least.toFixed(2)} m from the nearest running road's centre line`);
    // 2.5 m, and the eaves' 0.4 m oversail over the top of the envelope.
    expect(least).toBeGreaterThan(2.5 + 0.4);
  });

  it('keeps clear of the platform\'s people and of everyone who stands or walks about the wharf', () => {
    const folk = kingswearPlatformFolk(features, t.groundAt);
    for (const p of folk) expect(toRing(p.e, p.n, ring), p.role).toBeGreaterThan(0.6);
    const s = street('high');
    const plan = s.peoplePlan();
    let least = Infinity;
    for (const p of plan.standing) least = Math.min(least, toRing(p.e, p.n, ring));
    console.log(`goods shed: the nearest person standing is ${least.toFixed(2)} m from its walls`);
    expect(least).toBeGreaterThan(0.6);
    for (const w of plan.walkers) {
      const L = s.routeLength(w.seg);
      for (let x = 0; x < L; x += 0.5) {
        const q = s.routeAt(w.seg, x);
        expect(toRing(q.e, q.n, ring), `walker on ${w.seg} at ${x}`).toBeGreaterThan(0.3);
      }
    }
  }, 300_000);
});

describe('Kingswear 1967: terraces on the level roads are houses', () => {
  const GIVEN = [...BUILDINGS_1967, ...SANDQUAY_BUILDINGS];
  const S: Surfaces = { surfaceAt: (e, n) => t.net.surfaceAt(e, n), groundAt: t.groundAt };
  const stand = (e: number, n: number) => Math.max(t.groundAt(e, n), t.net.surfaceAt(e, n) ?? -Infinity);
  const dressing = planDressing({ buildings: t.features.buildings, roads: t.roads.roads, stand });
  const walls = dressing.pieces.filter((p) => WALL_KINDS.has(p.kind));

  it('takes in Kingswear and nothing of Dartmouth', () => {
    expect(inKingswear(57, 42)).toBe(true);
    expect(inKingswear(273, 217)).toBe(true);
    for (const b of t.features.buildings) {
      const c = b.r.reduce((a, p) => [a[0] + p[0] / b.r.length, a[1] + p[1] / b.r.length], [0, 0]);
      if (c[0]! < -120) expect(b.r.some(([e, n]) => inKingswear(e, n))).toBe(false);
    }
    expect(KINGSWEAR_BOX.eMin).toBeGreaterThan(-120);
  });

  it('splits the long slabs over the station into houses, and none has a wall piece hung on it', () => {
    const split: number[] = [];
    for (const b of t.features.buildings) {
      if (!b.r.every(([e, n]) => inKingswear(e, n))) continue;
      let a = 0;
      for (let i = 0; i < b.r.length; i++) a += b.r[i]![0] * b.r[(i + 1) % b.r.length]![1] - b.r[(i + 1) % b.r.length]![0] * b.r[i]![1];
      const ring = (a >= 0 ? b.r : [...b.r].reverse()) as P2[];
      if (ringArea(ring) < 150) continue;
      const eaves0 = b.s ? (b.e ?? b.t) : b.t;
      const lift = fitBuilding({ ring, b: b.b, eaves: eaves0, t: b.t }, S).lift;
      const given = (x: { r: readonly (readonly [number, number])[] }) => GIVEN.some((g) => g.r[0]![0] === x.r[0]![0] && g.r[0]![1] === x.r[0]![1]);
      const r = planTerrace({ ...b, k: b.k ?? 0 }, S, { landmark: (q) => !!landmarkFor(q), anchors: WALL_ANCHORS, given, eaves: eaves0 + lift, level: true, anchorMargin: 3 });
      if (typeof r === 'string') continue;
      split.push(b.k ?? -1);
      for (const p of walls) expect(ringDistance(b.r, p.e, p.n), `${p.kind} by ${b.k}`).toBeGreaterThan(3);
    }
    console.log(`Kingswear: ${split.length} terraces drawn as houses (${split.join(' ')})`);
    // The review's slabs (E-26, K-3): 3646 by the yard, 3473 and 3494 over the station.
    for (const k of [3646, 3473, 3494]) expect(split).toContain(k);
  }, 300_000);
});
