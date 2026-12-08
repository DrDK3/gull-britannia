import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ferryQueues, fixedDeckAt, floatingDeckAt, standingSpots, walkKeepOut } from '../../src/render/dart';
import { planDressing } from '../../src/render/dressing/plan';
import { BUSY, FILE_GROUND, inAreas, missionGround } from '../../src/render/period/crowd';
import { StreetLife } from '../../src/render/population';
import { realTownData } from '../fabric/realData';

/**
 * The townspeople where a gull flies (agent townsfolk; fresh-eyes review R-2): the real town's street built as
 * src/render/dart.ts builds it, and the people counted within 60 m of the eight busy places.
 */
const t = realTownData();
const f = t.features;
const deckAt = fixedDeckAt(f);
const surfaceAt = (e: number, n: number) => deckAt(e, n) ?? t.net.surfaceAt(e, n);
const rings = f.buildings.filter((b) => b.r.length >= 3).map((b) => b.r);
const dressing = planDressing({ buildings: f.buildings, roads: t.roads.roads, stand: (e, n) => Math.max(t.groundAt(e, n), t.net.surfaceAt(e, n) ?? -Infinity) }).pieces;

function town(detail: 'high' | 'low'): StreetLife {
  return new StreetLife({
    roads: t.roads,
    groundAt: t.groundAt,
    surfaceAt,
    standing: standingSpots(f),
    queues: ferryQueues(f),
    detail,
    era: '1967',
    buildings: rings,
    dressing,
    floatingAt: floatingDeckAt(f),
    keepOut: walkKeepOut({ club: () => false, standAt: (e, n) => t.net.surfaceAt(e, n) ?? t.groundAt(e, n), deckAt }),
  });
}

const near = (pts: [number, number][], e: number, n: number) => pts.filter((p) => Math.hypot(p[0] - e, p[1] - n) < 60).length;

/** Before this work (987e730), counted the same way: walkers at their start and everyone standing. */
const BEFORE: Record<'high' | 'low', number[]> = {
  high: [7, 10, 6, 6, 8, 12, 12, 13],
  low: [1, 8, 3, 0, 3, 7, 7, 7],
};

describe('the townspeople of a June Saturday', () => {
  const lives = { high: town('high'), low: town('low') };

  it('puts about three times as many people in the busy places as before, on both presets', () => {
    for (const detail of ['high', 'low'] as const) {
      const life = lives[detail];
      const pts = life.peopleNow();
      const nw = life.counts.walkers;
      console.log(`${detail} walkers near: ${BUSY.map((b) => near(pts.slice(0, nw), b.e, b.n)).join(',')}`);
      const counts = BUSY.map((b) => near(pts, b.e, b.n));
      console.log(`${detail}: ${pts.length} people; ${BUSY.map((b, i) => `${b.name} ${BEFORE[detail][i]} -> ${counts[i]}`).join('; ')}; scenes ${JSON.stringify(life.counts.scenes)}`);
      const before = BEFORE[detail].reduce((a, b) => a + b, 0);
      const after = counts.reduce((a, b) => a + b, 0);
      expect(after / before).toBeGreaterThan(detail === 'high' ? 2.6 : 2.2);
      expect(after / before).toBeLessThan(detail === 'high' ? 8 : 9);
      // Every busy place has people, and none is more than about 12 times as full as it was.
      counts.forEach((c, i) => {
        expect(c, BUSY[i]!.name).toBeGreaterThanOrEqual(detail === 'high' ? 12 : 5);
        expect(c, BUSY[i]!.name).toBeLessThan(Math.max(12, BEFORE[detail][i]!) * 12);
      });
    }
    // The lower preset has fewer.
    expect(lives.low.peopleNow().length).toBeLessThan(lives.high.peopleNow().length * 0.6);
  });

  it('is the same each time (seeded)', () => {
    expect(town('low').peopleNow()).toEqual(lives.low.peopleNow());
  });

  it('stands nobody in a building, on the carriageway of a moving road or in the river', () => {
    const inside = (ring: readonly (readonly [number, number])[], e: number, n: number) => {
      let c = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ei, ni] = ring[i]!;
        const [ej, nj] = ring[j]!;
        if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) c = !c;
      }
      return c;
    };
    const life = lives.high;
    const still = (life as unknown as { still: { e: number; n: number; y: number; floating: boolean }[] }).still;
    let bad = 0;
    for (const s of still) {
      if (s.floating) continue;
      const box = rings.filter((r) => r.some(([e, n]) => Math.abs(e - s.e) < 40 && Math.abs(n - s.n) < 40));
      if (box.some((r) => inside(r, s.e, s.n))) {
        console.log('in a building', s.e.toFixed(1), s.n.toFixed(1));
        bad++;
      }
      // On a drawn surface (pavement, quay, deck) or dry ground, at its height.
      const want = surfaceAt(s.e, s.n);
      if (want !== undefined && Math.abs(want - s.y) > 0.05 && Math.abs(t.groundAt(s.e, s.n) - s.y) > 0.6) {
        console.log('off the surface', s.e.toFixed(1), s.n.toFixed(1), s.y.toFixed(2), want.toFixed(2));
        bad++;
      }
    }
    expect(bad).toBe(0);
  });

  it('clears an operation’s ground: the parade route in File 2, the Cove in File 1', () => {
    const life = town('low');
    const all = life.peopleNow().length;
    const m2 = missionGround('m2', {});
    expect(m2.length).toBe(FILE_GROUND.m2!.length);
    life.setCleared(m2);
    const pts = life.peopleNow();
    expect(pts.length).toBeLessThan(all);
    // Nobody standing on the parade's road or the stand (walkers in it are not drawn, and turn back at its edge).
    const still = (life as unknown as { still: { e: number; n: number; cleared: boolean }[] }).still.filter((s) => !s.cleared);
    expect(still.filter((s) => inAreas(m2, s.e, s.n)).length).toBe(0);
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(-289, 20, -300);
    for (let i = 0; i <= 120; i++) life.update(i / 4, cam);
    expect(life.counts.drawn.near + life.counts.drawn.far).toBeGreaterThan(0);
    life.setCleared([]);
    expect(life.peopleNow().length).toBe(all);
    expect(missionGround('free', {})).toEqual([]);
  });

  it('draws the near ones in detail and the far ones plainly, and nobody beyond range', () => {
    const life = lives.high;
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(-300, 15, -420);
    life.update(0, cam);
    life.update(0.1, cam);
    const d = life.counts.drawn;
    expect(d.near).toBeGreaterThan(20);
    expect(d.far).toBeGreaterThan(d.near);
    cam.position.set(20000, 15, -20000);
    life.update(0.2, cam);
    expect(life.counts.drawn).toEqual({ near: 0, far: 0 });
  });
});
