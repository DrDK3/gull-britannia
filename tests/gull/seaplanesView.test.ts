/** The courier seaplane as drawn (src/gull/view/floatModel.ts, seaplanesView.ts) against the plan the gull stands on. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { floatCrews, floatVesselNow, hooking } from '../../src/gull/game/floatCrew';
import { crewPose } from '../../src/gull/game/crew';
import { FLOAT_LAUNCH, FP, floatShape, launchShape, wingTop } from '../../src/gull/game/seaplanes';
import { buoys, floatLaunch, propeller, seaplane } from '../../src/gull/view/floatModel';
import type { Airframe } from '../../src/gull/view/heliKit';
import { SeaplanesView } from '../../src/gull/view/seaplanesView';
import { made } from '../../src/render/additions67/kit67';
import { notSolid } from '../../src/gull/view/heightCapture';
import { flyVisit } from './seaplaneKit';

const verts = (a: Airframe): [number, number, number][] => Array.from({ length: a.pos.length / 3 }, (_, i) => [a.pos[3 * i]!, a.pos[3 * i + 1]!, a.pos[3 * i + 2]!]);
const mesh = (a: Airframe) => new THREE.Mesh(a.geometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
const down = (m: THREE.Mesh, x: number, z: number, from = 9) => new THREE.Raycaster(new THREE.Vector3(x, from, z), new THREE.Vector3(0, -1, 0)).intersectObject(m)[0]?.point.y;

describe('the courier seaplane as drawn', () => {
  const near = made(seaplane, true);
  const far = made(seaplane, false);
  const m = mesh(near);

  it('is her plan’s length and span, and a sound skin', () => {
    const box = new THREE.Box3().setFromObject(m);
    expect(box.max.x - box.min.x).toBeGreaterThan(FP.span - 0.1);
    expect(box.max.x - box.min.x).toBeLessThan(FP.span + 0.1);
    expect(box.max.z).toBeCloseTo(FP.tail, 0);
    expect(box.max.y).toBeCloseTo(FP.fin.top, 1);
    expect(box.min.y).toBeGreaterThan(-0.8);
    for (const a of [near, far, made(floatLaunch, true), made(floatLaunch, false), made(buoys, true), propeller()]) for (const k of ['pos', 'nor', 'col', 'gloss'] as const) expect(a[k].every(Number.isFinite)).toBe(true);
    expect(near.triangles).toBeLessThan(26_000);
    expect(far.triangles).toBeLessThan(4_400);
  });

  it('is where the gull stands: both wings’ tops, the tailplane and the floats’ decks', () => {
    for (const s of [-1, 1]) {
      for (const x of [1.4, 3, 5, 7, 8.2]) expect(Math.abs(down(m, s * x, -1.9)! - wingTop('upper', x)), `upper, ${s * x}`).toBeLessThan(0.08);
      for (const x of [1.4, 3, 4.6, 6.4]) expect(Math.abs(down(m, s * x, -1.7, 3.6)! - wingTop('lower', x)), `lower, ${s * x}`).toBeLessThan(0.1);
      expect(Math.abs(down(m, s * 2, 5.2)! - FP.tailplane.y - 0.07)).toBeLessThan(0.05);
      for (const z of [-3.5, 0.5, 2]) expect(Math.abs(down(m, s * FP.float.x, z, 1.4)! - FP.float.deck), `float, ${z}`).toBeLessThan(0.1);
    }
  });

  it('has her plan about her: nothing thick is drawn that is not solid, and nothing solid that is not drawn', () => {
    const { boxes, posts } = floatShape();
    const out = verts(near).filter(([x, y, z]) => !boxes.some((b) => x > b.x0 - 0.3 && x < b.x1 + 0.3 && y > b.y0 - 0.3 && y < b.y1 + 0.3 && z > b.z0 - 0.45 && z < b.z1 + 0.45) && !posts.some((p) => Math.hypot(x - p.x, z - p.z) < 0.8 && y > p.y0 - 0.3 && y < p.y1 + 0.3));
    expect(out.length / verts(near).length).toBeLessThan(0.06);
    const v = verts(near);
    for (const b of boxes) expect(v.some(([x, y, z]) => x > b.x0 - 0.1 && x < b.x1 + 0.1 && y > b.y0 - 0.12 && y < b.y1 + 0.12 && z > b.z0 - 0.1 && z < b.z1 + 0.1), JSON.stringify(b)).toBe(true);
    const lm = new THREE.Box3().setFromObject(mesh(made(floatLaunch, true)));
    expect(lm.max.z - lm.min.z).toBeLessThan(FLOAT_LAUNCH.length + 0.4);
    for (const b of launchShape().boxes) expect(b.z0 >= lm.min.z - 0.1 && b.z1 <= lm.max.z + 0.1 && b.x1 <= lm.max.x + 0.05).toBe(true);
  });

  it('through a visit: the propeller, the lines, the hook and the crew are out when they should be, and nothing is baked', () => {
    const seen = { line: 0, hook: 0, blur: 0, hand: 0, wake: 0, spray: 0 };
    let view: SeaplanesView | undefined;
    const to = (e: number, n: number, h: number, out: THREE.Vector3) => out.set(e, h, -n);
    const hand = floatCrews()[0]!.people.find((p) => p.id === 'float:hand')!;
    const o = crewPose();
    flyVisit({ seed: 6 }, (s, t) => {
      view ??= new SeaplanesView(s);
      if (Math.round(t * 60) % 6) return;
      view.sync(1, to, 1, 0, t);
      const f = s.flight!;
      const inside = view as unknown as { line: THREE.Mesh; hook: THREE.Mesh; discs: { blur: THREE.Mesh }; prop: THREE.Mesh; puffs: { count: number } };
      expect(view.drawn('float:plane')!.position.y).toBeCloseTo(s.plane.pose.h, 3);
      if (inside.line.visible) {
        seen.line++;
        expect(f.phase).toBe('moored');
      }
      if (inside.hook.visible) {
        seen.hook++;
        expect(s.engine, 'nobody is on a float with the propeller turning').toBeLessThan(0.1);
      }
      if (inside.discs.blur.visible) seen.blur++;
      if (view.underWay().length) seen.wake++;
      if (inside.puffs.count > 4) seen.spray++;
      const now = floatVesselNow(s, t, false);
      hand.at(now, o);
      if (o.shown) {
        seen.hand++;
        expect(s.engine).toBeLessThan(0.1);
        expect(s.airborne).toBe(false);
        if (hooking(now.float!)) expect(o.x).toBeCloseTo(FP.float.x);
      }
    });
    for (const [k, n] of Object.entries(seen)) expect(n, k).toBeGreaterThan(5);
    view!.group.traverse((x) => expect(notSolid(x.name), x.name).toBe(true));
  });
});
