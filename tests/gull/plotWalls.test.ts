/**
 * The rubble walls between Dartmouth's back plots (agent plots12, H-2): off every street, path, house and landmark, clear of whoever
 * stands or walks and of what the files use, the same on both presets, in the half-metre grids, and cheap.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Kit, landmarkFor } from '../../src/render/landmarks';
import { PLOT_WALLS_DRAWN, buildPlotWalls, plotWall } from '../../src/render/landmarks67/plotWalls';
import { PLOT_WALL, PLOT_WALLS, plotWallHeight, plotWallRings } from '../../src/render/layout67/plotWalls';
import { BACK_PLOT, DARTMOUTH_GARDENS, inside } from '../../src/render/layout67/plan';
import { buildGreenMask, maskAt } from '../../src/render/green/greenMask';
import { planDressing } from '../../src/render/dressing/plan';
import { notSolid } from '../../src/gull/view/heightCapture';
import { STATIONS } from '../../src/gull/game/survey';
import { dressingInput, realTownData } from '../fabric/realData';
import { addTankPatrol, street } from './moverPlans';
import { realTown } from './realtown';

type P = readonly [number, number];
const t = realTownData();
const rings = plotWallRings();
function gap(r: readonly P[], e: number, n: number): number {
  if (inside(r as [number, number][], e, n)) return 0;
  let best = Infinity;
  for (let i = 0; i < r.length; i++) {
    const a = r[i]!;
    const b = r[(i + 1) % r.length]!;
    const f = Math.max(0, Math.min(1, ((e - a[0]) * (b[0] - a[0]) + (n - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1)));
    best = Math.min(best, Math.hypot(e - a[0] - (b[0] - a[0]) * f, n - a[1] - (b[1] - a[1]) * f));
  }
  return best;
}
const nearest = (e: number, n: number) => rings.reduce((d, r) => (Math.abs(r[0]![0] - e) > 60 || Math.abs(r[0]![1] - n) > 60 ? d : Math.min(d, gap(r, e, n))), Infinity);
/** Points along every wall, a quarter of a metre apart. */
const along = PLOT_WALLS.flatMap(({ line: [a, b] }, i) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return Array.from({ length: Math.floor(l / 0.25) + 1 }, (_, k) => ({ i, x: k * 0.25, e: a[0] + ((b[0] - a[0]) * k * 0.25) / l, n: a[1] + ((b[1] - a[1]) * k * 0.25) / l }));
});

describe('the walls between the back plots (H-2)', () => {
  it('are 3 to 20 m long, 1.2 to 1.5 m high, 0.4 m thick and inside the half-metre grids', () => {
    expect(PLOT_WALLS.length).toBeGreaterThan(60);
    for (const { line: [a, b], far } of PLOT_WALLS) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      expect(l).toBeGreaterThan(far ? 2.5 : 5.9);
      expect(l).toBeLessThan(far ? 20 : 14.1);
      expect(plotWallHeight(...a)).toBeGreaterThanOrEqual(PLOT_WALL.low);
      expect(plotWallHeight(...a)).toBeLessThanOrEqual(PLOT_WALL.high);
    }
    for (const p of along) expect((p.e > -639 && p.e < -201 && p.n > -79 && p.n < 639) || (p.e > -359 && p.e < -201 && p.n > 641 && p.n < 1199), `${p.e}, ${p.n}`).toBe(true);
  });

  it('stand on ground painted as back plots', () => {
    const mask = buildGreenMask({ buildings: t.features.buildings.map((b) => b.r as [number, number][]), onRoad: (e, n) => t.net.surfaceAt(e, n) !== undefined, groundAt: t.groundAt });
    const plot = (e: number, n: number) => [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => maskAt(mask, e + a!, n + b!, 3) === BACK_PLOT.alpha);
    let on = 0;
    for (const p of along) if (plot(p.e, p.n)) on++;
    expect(on / along.length).toBeGreaterThan(0.85);
    for (const p of along) expect(DARTMOUTH_GARDENS.some((g) => inside(g.ring, p.e, p.n))).toBe(true);
  });

  it('are off every street, path, apron and house, and not beside a landmark', () => {
    for (const p of along) {
      const at = `wall ${p.i} at ${p.e.toFixed(1)}, ${p.n.toFixed(1)}`;
      for (const [a, b] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
        expect(t.net.surfaceAt(p.e + a!, p.n + b!), at).toBeUndefined();
        expect(t.net.stepsTop(p.e + a!, p.n + b!), at).toBeUndefined();
        expect(t.net.apronAt(p.e + a!, p.n + b!), at).toBeUndefined();
      }
      for (const b of t.features.buildings) {
        if (Math.abs(b.r[0]![0] - p.e) > 70 || Math.abs(b.r[0]![1] - p.n) > 70) continue;
        expect(inside(b.r, p.e, p.n), `${at} in ${b.k}`).toBe(false);
        if (landmarkFor(b.r)) expect(gap(b.r, p.e, p.n), `${at} by ${b.k}`).toBeGreaterThan(3.5);
      }
    }
  });

  it('have nobody standing at them, no route, no tank and nothing of the street through them, on both presets', () => {
    for (const d of ['high', 'low'] as const) {
      const s = street(d);
      for (const [e, n] of s.standingNow()) expect(nearest(e, n), `${d}: someone stands at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeGreaterThan(0.6);
      for (const f of s.furnitureStanding()) expect(nearest(f.e, f.n), `${d}: ${f.id}`).toBeGreaterThan(0.8);
      for (const c of s.parkedRest) expect(nearest(c.e, c.n), `${d}: a car`).toBeGreaterThan(2);
      let near = Infinity;
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        if (!(len > 0)) continue;
        for (let x = 0; x <= len; x += 0.4) {
          const p = s.routeAt(k, x);
          near = Math.min(near, nearest(p.e, p.n));
        }
      }
      expect(near, d).toBeGreaterThan(0.6);
    }
    for (const p of planDressing(dressingInput(t)).pieces) expect(nearest(p.e, p.n), `${p.kind}`).toBeGreaterThan(1);
    const swept = addTankPatrol(realTown()).sweep();
    for (const p of along) expect(swept(p.e, p.n, 0.8)).toBe(false);
    for (const s of STATIONS) expect(nearest(s.e, s.n), s.id).toBeGreaterThan(8);
  });

  it('follow their ground: a wall is never buried nor in the air, and steps by less than its height', () => {
    for (const { line: [a, b] } of PLOT_WALLS) {
      const kit = new Kit();
      plotWall(kit, a, b, t.groundAt);
      let [lo, hi] = [Infinity, -Infinity];
      for (let i = 0; i < kit.pos.length; i += 3) {
        const over = kit.pos[i + 1]! - t.groundAt(kit.pos[i]!, -kit.pos[i + 2]!);
        lo = Math.min(lo, over);
        hi = Math.max(hi, over);
      }
      expect(lo).toBeLessThan(-0.3);
      expect(hi, `${a}`).toBeLessThan(plotWallHeight(...a) + 0.75);
      expect(hi, `${a}`).toBeGreaterThan(plotWallHeight(...a) - 0.05);
      for (let i = 0; i + 1 < 8; i++) expect(Math.abs(t.groundAt(a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8) - t.groundAt(a[0] + ((b[0] - a[0]) * (i + 1)) / 8, a[1] + ((b[1] - a[1]) * (i + 1)) / 8))).toBeLessThan(2.2);
    }
  });

  it('are solid, the same walls on both presets, and cheap: none beyond 120 m on Smooth', () => {
    expect(notSolid('plot-walls')).toBe(false);
    const [high, low] = [buildPlotWalls(t.groundAt, false), buildPlotWalls(t.groundAt, true)];
    expect(high.triangles).toBe(low.triangles);
    expect(high.triangles).toBeLessThan(30_000);
    console.log(`${PLOT_WALLS.length} walls, ${along.length / 4} m, ${high.triangles} triangles, ${high.group.children.length} and ${low.group.children.length} draws`);
    const camera = new THREE.PerspectiveCamera();
    for (const x of low.group.children) {
      const lod = x as THREE.LOD;
      const mesh = lod.levels[0]!.object as THREE.Mesh;
      expect(mesh.castShadow).toBe(false);
      const p = mesh.geometry.getAttribute('position');
      // From any place where some of it is 120 m off, the empty level is the one drawn.
      let far = 0;
      for (let i = 0; i < p.count; i++) far = Math.max(far, Math.hypot(p.getX(i), p.getY(i), p.getZ(i)));
      expect(lod.levels[1]!.distance + far).toBeLessThanOrEqual(PLOT_WALLS_DRAWN.low.reach + 0.01);
      camera.position.copy(lod.position).add(new THREE.Vector3(120, 0, 0));
      camera.updateMatrixWorld();
      lod.updateMatrixWorld();
      lod.update(camera);
      expect(mesh.visible).toBe(false);
    }
  });
});
