import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ferryQueues, fixedDeckAt, floatingDeckAt, standingSpots, walkKeepOut } from '../../src/render/dart';
import { planDressing } from '../../src/render/dressing/plan';
import { drawnGround } from '../../src/render/fabric/groundFit';
import { keepBehindQuays, QUAY_BENCH_ROOM_M, QUAY_ROOM_M } from '../../src/render/period/crowd';
import { StreetLife } from '../../src/render/population';
import { dressingInput, drawnFootInput, feetInput, realTownData } from '../fabric/realData';
import { realTown } from './realtown';

/**
 * Feet on the ground (the lead; owner, 10 Dec 2026: "People are walking in mid-air at times"). Three causes, found by
 * measuring everyone's feet against the baked town (World.footAt: what is drawn under a point):
 *
 *  - the plan found a quay's edge from the grid's heights, whose made ground runs a metre or two past the wall's
 *    face: at Bayard's Cove and by the Lower Ferry thirteen people and a bench stood beyond the coping, 4 to 5.5 m
 *    over the river;
 *  - anyone on bare ground stood on the grid's own slope, which runs through walls; the ground is drawn up to the
 *    wall and stops (src/render/fabric/groundFit.ts): on the stepped paths between houses walkers were up to 2.7 m
 *    above it;
 *  - walkers kept a fixed distance from a road's line, by today's widths: beside 1967's narrower streets, and
 *    wherever a pavement is not drawn, that was out over whatever lies beside the road (2.5 m up over the houses
 *    below Newcomen Road).
 *
 * What those three leave (a pavement the road network has and the picture has not; another road's bank) is held by
 * the bake itself: StreetLife.setDrawnFoot takes World.footAt once the collision is loaded, stands people down onto
 * it, and walkers step in towards their road's line, or take the drawn ground's height, where their feet would be
 * more than FEET_UP_M above it. Nobody in the half-metre grids is left in the air on either preset.
 */
const t = realTownData();
const f = t.features;
const deckAt = fixedDeckAt(f);
const feet = feetInput(t);

function town(detail: 'high' | 'low', withFeet = true): StreetLife {
  return new StreetLife({
    roads: t.roads,
    groundAt: t.groundAt,
    surfaceAt: (e, n) => deckAt(e, n) ?? t.net.surfaceAt(e, n),
    standing: standingSpots(f),
    queues: ferryQueues(f),
    detail,
    era: '1967',
    buildings: f.buildings.filter((b) => b.r.length >= 3).map((b) => b.r),
    dressing: planDressing(dressingInput(t)).pieces,
    floatingAt: floatingDeckAt(f),
    apronAt: (e, n) => t.net.apronAt(e, n),
    ...(withFeet ? feet : {}),
    keepOut: walkKeepOut({ club: () => false, standAt: (e, n) => t.net.surfaceAt(e, n) ?? t.groundAt(e, n), deckAt }),
  });
}

/** Distance behind the nearest quay face beside (e, n), within 3 m (+ on the land), or undefined. */
function behindFace(e: number, n: number): number | undefined {
  let best: number | undefined;
  for (const q of t.quays) {
    for (let i = 1; i < q.line.length; i++) {
      const [ae, an] = q.line[i - 1]!;
      const [be, bn] = q.line[i]!;
      const len = Math.hypot(be - ae, bn - an);
      if (len < 1e-6) continue;
      const ue = (be - ae) / len;
      const un = (bn - an) / len;
      const s = (e - ae) * ue + (n - an) * un;
      if (s < 0 || s > len) continue;
      const left = -(e - ae) * un + (n - an) * ue;
      if (Math.abs(left) > 3) continue;
      if (best === undefined || Math.abs(left) < Math.abs(best)) best = left;
    }
  }
  return best;
}


interface Inside {
  still: { e: number; n: number; y: number; floating: boolean; occasion?: string; person: { act: number } }[];
  walkers: { seg: number; side: number; y?: number }[];
  segs: { len: number; c: string; pts: [number, number][]; cum: number[]; a: string; b: string }[];
  walkAt(w: object, dt?: number): { e: number; n: number };
  at(w: object): { e: number; n: number };
  walkerFeet(e: number, n: number): number;
  heightAt(e: number, n: number): number;
  arranged: { behindQuays: number };
  setDrawnFoot(foot: (e: number, n: number) => number | undefined): number;
  update(time: number, camera: THREE.Camera, waterLevel?: number): void;
}

describe('the drawn ground', () => {
  it('stops at a wall where the grid slopes through it', () => {
    // A terrace at 10 m west of a wall at e = 9, a yard at 2 m east of it: the grid's points 4 m apart.
    const spec = { e0: 0, n0: 0, cell: 4, nx: 6, ny: 4 };
    const h = (i: number) => (i <= 1 ? 10 : 2);
    // The first yard point (i = 2, at e = 10) is drawn at the wall's foot, just outside it.
    const snap = new Map<number, [number, number, number?]>();
    for (let j = 0; j < spec.ny; j++) snap.set(j * spec.nx + 2, [9.06, 2 + j * 4]);
    const plain = drawnGround(spec, (i) => h(i), new Map());
    const drawn = drawnGround(spec, (i) => h(i), snap);
    // Unsnapped, the slope runs from e = 6 (10 m) to e = 10 (2 m): 4 m at e = 9.5, in the air over the yard.
    expect(plain(9.5, 7)).toBeCloseTo(3, 1);
    // Drawn up to the wall, the yard is the yard.
    expect(drawn(9.5, 7)).toBeCloseTo(2, 2);
    expect(drawn(12, 7)).toBeCloseTo(2, 2);
    expect(drawn(5, 7)).toBeCloseTo(10, 2);
    expect(drawn(-50, 7)).toBeUndefined();
  });
});

describe('nobody outside a quay wall', () => {
  it('moves a group back whole, with its things and its bench, and leaves a jetty alone', () => {
    // A face running north along e = 0, the land to the west (the left going north).
    const quays = [{ line: [[0, 0], [0, 40]] as [number, number][] }];
    const plan = {
      people: [
        { e: 0.6, n: 10, group: 1 }, // over the river
        { e: -0.4, n: 10.6, group: 1 }, // in the coping
        { e: -5, n: 20, group: 2 }, // well back
        { e: 1.5, n: 30, group: 3 }, // on a jetty
      ],
      props: [{ e: 0.6, n: 10, group: 1 }],
      benches: [{ e: -0.2, n: 11.5, group: 1 }],
    };
    const moved = keepBehindQuays(plan, quays, (e) => e > 1);
    expect(moved).toBe(1);
    // The outermost of group 1 is the first, 0.6 m past the face: the group goes QUAY_ROOM_M + 0.6 west.
    const by = QUAY_ROOM_M + 0.6;
    expect(plan.people[0]!.e).toBeCloseTo(0.6 - by, 6);
    expect(plan.people[1]!.e).toBeCloseTo(-0.4 - by, 6);
    expect(plan.props[0]!.e).toBeCloseTo(plan.people[0]!.e, 6);
    expect(plan.benches[0]!.e).toBeCloseTo(-0.2 - by, 6);
    expect(plan.people[2]!.e).toBe(-5);
    expect(plan.people[3]!.e).toBe(1.5);
    for (const x of plan.people.slice(0, 2)) expect(x.n).toBeCloseTo(x === plan.people[0] ? 10 : 10.6, 6);
  });
});

describe('feet on the ground, on the real town', () => {
  const w = realTown();
  /** Inside one of the half-metre grids (src/gull/app/game.ts CAPTURE_AREAS), where footAt knows the ground to a hand. */
  const fine = (e: number, n: number) => w.cellSizeAt(e, n) <= 0.5;
  for (const detail of ['low', 'high'] as const) {
    const life = town(detail) as unknown as Inside;
    // As the game gives it once the collision is loaded (src/gull/app/game.ts).
    const stoodDown = life.setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : drawnFootInput(realTownData())(e, n)));
    it(`${detail}: nobody stands outside a quay's wall or in its coping`, () => {
      const out: string[] = [];
      for (const s of life.still) {
        if (s.floating || s.occasion || deckAt(s.e, s.n) !== undefined) continue;
        const d = behindFace(s.e, s.n);
        if (d !== undefined && d < QUAY_ROOM_M - 0.02) out.push(`${s.e.toFixed(1)},${s.n.toFixed(1)}: ${d.toFixed(2)} m behind the face`);
      }
      expect(out).toEqual([]);
      expect(life.arranged.behindQuays).toBeGreaterThan(0);
      expect(QUAY_BENCH_ROOM_M).toBeGreaterThan(QUAY_ROOM_M);
    });

    it(`${detail}: nobody standing is in the air over what is drawn`, () => {
      const up: string[] = [];
      let seen = 0;
      for (const s of life.still) {
        if (s.floating || s.occasion || !fine(s.e, s.n)) continue;
        seen++;
        const gap = s.y - w.footAt(s.e, s.n);
        if (gap > 0.2) up.push(`${s.e.toFixed(1)},${s.n.toFixed(1)}: ${gap.toFixed(2)} m up (y ${s.y.toFixed(2)})`);
      }
      console.log(`${detail}: ${seen} standing in the fine grids, ${up.length} more than 0.2 m above the drawn ground${up.length ? ': ' + up.join('; ') : ''}`);
      expect(seen).toBeGreaterThan(500);
      expect(stoodDown).toBeGreaterThan(0);
      expect(up).toEqual([]);
    });

    it(`${detail}: walkers keep to what is drawn along their whole routes`, () => {
      const before = town(detail, false) as unknown as Inside;
      const count = (l: Inside, feetOf: (e: number, n: number) => number, where: (m: object) => { e: number; n: number }) => {
        let n = 0;
        let up = 0;
        let worst = 0;
        const left: string[] = [];
        const seen = new Set<string>();
        for (const x of l.walkers) {
          const key = `${x.seg}:${x.side}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const seg = l.segs[x.seg]!;
          for (let s = 0; s <= seg.len; s += 1.5) {
            for (const dir of [1, -1]) {
              const p = where({ seg: x.seg, s, dir, side: x.side, v: 1.4, phase: 0 });
              if (!fine(p.e, p.n)) continue;
              n++;
              const gap = feetOf(p.e, p.n) - w.footAt(p.e, p.n);
              if (gap > 0.3) {
                up++;
                worst = Math.max(worst, gap);
                left.push(`${seg.c} ${p.e.toFixed(1)},${p.n.toFixed(1)} ${gap.toFixed(2)}`);
              }
            }
          }
        }
        return { n, up, worst, left };
      };
      const was = count(before, (e, n) => before.heightAt(e, n), (m) => before.at(m));
      const now = count(life, (e, n) => life.walkerFeet(e, n), (m) => life.walkAt(m));
      console.log(`${detail}: walkers' routes in the fine grids: ${was.up} of ${was.n} samples more than 0.3 m up before (worst ${was.worst.toFixed(2)} m), ${now.up} of ${now.n} now (worst ${now.worst.toFixed(2)} m)`);
      if (process.env.FEET_LEFT) console.log(now.left.join('\n'));
      expect(now.n).toBeGreaterThan(2000);
      expect(was.up).toBeGreaterThan(50);
      expect(now.left).toEqual([]);
    });

    it(`${detail}: a minute's walking, turning back and crossing over, leaves nobody in the air`, () => {
      // The street as the game moves it: walkers ease across to where the footway goes and turn at their routes' ends.
      const camera = new THREE.PerspectiveCamera();
      camera.position.set(-420, 60, -200);
      const up: string[] = [];
      let samples = 0;
      let lag = 0;
      for (let k = 1; k <= 300; k++) {
        life.update(k * 0.2, camera, 0);
        for (const x of life.walkers) {
          const at = life.walkAt(x);
          if (!fine(at.e, at.n) || deckAt(at.e, at.n) !== undefined) continue;
          samples++;
          const y = life.walkerFeet(at.e, at.n);
          const gap = y - w.footAt(at.e, at.n);
          if (gap > 0.3 && up.length < 12) up.push(`${life.segs[x.seg]!.c} ${at.e.toFixed(1)},${at.n.toFixed(1)} ${gap.toFixed(2)}`);
          // Their drawn height follows at a walker's pace: never far behind the ground on the way down.
          if (x.y !== undefined) lag = Math.max(lag, x.y - y);
        }
      }
      expect(samples).toBeGreaterThan(10000);
      expect(up).toEqual([]);
      expect(lag).toBeLessThan(1.5);
    });
  }
});
