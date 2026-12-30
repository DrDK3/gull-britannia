import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Prop } from '../../src/gull/game/mission';
import { buildM4Prop, syncM4Prop } from '../../src/gull/view/m4props';
import { buildM5Prop, syncM5Prop } from '../../src/gull/view/m5props';
import { buildM6Prop, syncM6Prop } from '../../src/gull/view/m6props';
import { BRIDGE, DECK, M4_WATER, PLANK } from '../../src/gull/game/m4boat';
import { HALF_BEAM, HALF_LEN, PADDLE_PORT, TOWER as FT } from '../../src/gull/game/m5ferry';
import { RIG_LAMP } from '../../src/gull/view/rig';

const prop = (kind: string, data: Record<string, unknown> = {}): Prop => ({ id: kind, kind, pos: { e: 0, n: 0, h: 0 }, yaw: 0, data }) as unknown as Prop;

function meshes(o: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  o.updateMatrixWorld(true);
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) out.push(c as THREE.Mesh);
  });
  return out;
}

function finite(g: THREE.BufferGeometry): boolean {
  for (const name of ['position', 'normal', 'color', 'uv']) {
    const a = g.getAttribute(name);
    if (!a) continue;
    const arr = a.array as Float32Array;
    for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i]!)) return false;
  }
  return true;
}

const camera = new THREE.PerspectiveCamera();

describe('the set pieces of Files 4 to 6', () => {
  it('S-197 is a handful of meshes, well formed, within her solids, her casing at the jetty’s height', () => {
    const o = buildM4Prop(prop('submarine', { hatch: true, bridge: true, samovar: false, lever: false, wheel: true }));
    const ms = meshes(o);
    // Outside, inside, two lids, the samovar, the tea, the lever, the wheel and two water masks.
    expect(ms.length).toBeLessThanOrEqual(12);
    for (const m of ms) expect(finite(m.geometry)).toBe(true);
    const hull = o.getObjectByName('hull') as THREE.Mesh;
    // (Under way, without her lines to the jetty.)
    const free = buildM6Free().getObjectByName('hull') as THREE.Mesh;
    free.geometry.computeBoundingBox();
    const b = free.geometry.boundingBox!;
    // Her breadth is within the saddle tanks' solids (3.1 m a side); her length within ±33.5 m; the jumping wire
    // and the periscope reach above the bridge.
    expect(b.max.x).toBeLessThan(3.2);
    expect(b.min.x).toBeGreaterThan(-3.2);
    expect(b.min.z).toBeGreaterThan(-33.6);
    expect(b.max.z).toBeLessThan(33.6);
    expect(b.max.y).toBeGreaterThan(BRIDGE - M4_WATER + 3);
    // The casing amidships, at the jetty's height: a ray down at a = 5 meets the deck there.
    const ray = new THREE.Raycaster(new THREE.Vector3(1.0, 10, -5), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(hull, false)[0];
    expect(hit).toBeDefined();
    expect(Math.abs(hit!.point.y - (DECK - M4_WATER))).toBeLessThan(0.03);
    // The loading hatch is open: the ray down through it reaches the ramp inside, not the casing.
    const down = new THREE.Raycaster(new THREE.Vector3(0.3, 10, -18.0), new THREE.Vector3(0, -1, 0));
    const first = down.intersectObjects([hull, o.getObjectByName('inside')!], false)[0];
    expect(first?.object.name).toBe('inside');
    expect(first!.point.y).toBeLessThan(DECK - M4_WATER - 0.5);
  });

  it('under way (File 6) she has no rooms, and the crew below are lit only while File 4 draws her', () => {
    RIG_LAMP.colour.value.set(0, 0, 0);
    const o = buildM6Free();
    expect(o.getObjectByName('samovar')).toBeUndefined();
    syncM4Prop(o, prop('submarine', { under_way: true }), 1 / 60);
    expect(RIG_LAMP.colour.value.length()).toBe(0);
    const g = new THREE.Group();
    const s = buildM4Prop(prop('submarine', { hatch: true }));
    g.add(s);
    syncM4Prop(s, prop('submarine', { hatch: true }), 1 / 60);
    expect(RIG_LAMP.colour.value.length()).toBeGreaterThan(0);
    // A point in the control room is inside her lamp's box; one on the jetty is not.
    const inBox = (x: number, y: number, z: number) => {
      const p = new THREE.Vector3(x, y, z).applyMatrix4(RIG_LAMP.box.value);
      return Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 1;
    };
    expect(inBox(0, 0, 8)).toBe(true);
    expect(inBox(8.5, 2.2, 0)).toBe(false);
    RIG_LAMP.colour.value.set(0, 0, 0);
  });

  it('the jetty, the stores and the bucket are a mesh or two each; the stack shrinks', () => {
    const j = buildM4Prop(prop('fuel_jetty', { len: 60, wid: 6, plank: PLANK }));
    expect(meshes(j).length).toBe(1);
    const st = buildM4Prop(prop('stores', { n: 24 }));
    syncM4Prop(st, prop('stores', { n: 7 }), 1 / 60);
    expect((st.getObjectByName('stack') as THREE.InstancedMesh).count).toBe(7);
  });

  it('the floating bridge keeps her parts where the game has them; her wheels turn and her chains follow the ramps', () => {
    const p = prop('floating_bridge', { paddle: 0.5, rampK: true, rampD: false, splats: [{ x: 0, c: -3, up: 0 }] });
    const o = buildM5Prop(p);
    for (let i = 0; i < 30; i++) syncM5Prop(o, p, 1 / 30);
    const ms = meshes(o);
    // (edge) Sixteen: her two gates run back with her ramps, so each is a mesh of its own.
    expect(ms.length).toBeLessThanOrEqual(16);
    for (const m of ms) expect(finite(m.geometry)).toBe(true);
    const hull = o.getObjectByName('hull') as THREE.Mesh;
    hull.geometry.computeBoundingBox();
    const b = hull.geometry.boundingBox!;
    // Her deck is at y 0; the paddle boxes reach out to 7.4 m and up to 2.6 m; the tower's roof at 6.2 m.
    const ray = new THREE.Raycaster(new THREE.Vector3(-2, 10, -12), new THREE.Vector3(0, -1, 0));
    expect(Math.abs(ray.intersectObject(hull, false)[0]!.point.y)).toBeLessThan(0.08);
    expect(b.max.x).toBeLessThan(-PADDLE_PORT.c0 + 0.2);
    const roof = new THREE.Raycaster(new THREE.Vector3((FT.c0 + FT.c1) / 2, 20, -(FT.x0 + FT.x1) / 2), new THREE.Vector3(0, -1, 0));
    expect(roof.intersectObject(hull, false)[0]!.point.y).toBeGreaterThan(FT.top - 0.4);
    const box = new THREE.Raycaster(new THREE.Vector3(-6.1, 20, 0), new THREE.Vector3(0, -1, 0));
    expect(Math.abs(box.intersectObject(hull, false)[0]!.point.y - PADDLE_PORT.top)).toBeLessThan(0.15);
    void HALF_BEAM;
    void HALF_LEN;
    const wheel = o.children.find((c) => c.name === 'wheel')!;
    expect(wheel.rotation.x).toBeCloseTo(-0.5);
    const chain = o.getObjectByName('chain:ramp-k:1')!;
    expect(chain.scale.y).toBeGreaterThan(4);
    expect(o.getObjectByName('splats')!.children.length).toBe(1);
  });

  it('the staff car is the street fleet’s coachwork, inside the solid its mission gives it (review 10, B-16)', () => {
    const o = buildM5Prop(prop('staff_car'));
    const ms = meshes(o);
    expect(ms.map((m) => m.name).sort()).toEqual(['car', 'pennant']);
    for (const m of ms) expect(finite(m.geometry)).toBe(true);
    const car = ms.find((m) => m.name === 'car')!;
    // A street car has 4,000 triangles and more; the wedge it replaces had 608.
    expect(car.geometry.getAttribute('position').count / 3).toBeGreaterThan(4000);
    // The mission's box (src/gull/game/m5.ts): 0.9 m either side, 2.3 m fore and aft, 1.5 m high: the roof is its top.
    const box = new THREE.Box3().setFromObject(car);
    expect(box.max.y).toBeCloseTo(1.5, 3);
    expect(box.min.y).toBeGreaterThan(-0.01);
    expect(Math.max(-box.min.x, box.max.x)).toBeLessThan(0.9);
    expect(Math.max(-box.min.z, box.max.z)).toBeLessThan(2.3);
    // Black paint, and bright metal about it: no part is left the fleet's unpainted white.
    const col = car.geometry.getAttribute('color');
    let dark = 0;
    for (let i = 0; i < col.count; i++) if (col.getX(i) + col.getY(i) + col.getZ(i) < 0.12) dark++;
    expect(dark / col.count).toBeGreaterThan(0.3);
    // The pennant stands on the wing, not in the air: its staff's foot is in the body.
    const flag = new THREE.Box3().setFromObject(ms.find((m) => m.name === 'pennant')!);
    const ray = new THREE.Raycaster(new THREE.Vector3(0.62, 5, -1.7), new THREE.Vector3(0, -1, 0));
    const wing = ray.intersectObject(car)[0]!.point.y;
    expect(flag.min.y).toBeLessThan(wing);
    expect(flag.min.y).toBeGreaterThan(wing - 0.1);
  });

  it('the halt and the 07.05 are drawn whole: a platform, a three-car unit', () => {
    const h = buildM5Prop(prop('halt'));
    const hb = new THREE.Box3().setFromObject(h);
    expect(hb.max.y).toBeLessThan(3);
    expect(hb.min.y).toBeGreaterThan(-1.4);
    const t = buildM5Prop(prop('dmu'));
    const tb = new THREE.Box3().setFromObject(t);
    expect(tb.max.z - tb.min.z).toBeGreaterThan(60);
    expect(tb.max.y).toBeGreaterThan(3.8);
    expect(meshes(t).length).toBe(2);
  });

  it('the searchlight’s beam stops at the water, and lights a patch where it lands', () => {
    const o = buildM6Prop(prop('searchlight'));
    o.position.set(0, 6.4, 0);
    const p = prop('searchlight', { on: true, pitch: -0.1, lo: -0.14, hi: -0.06, len: 700, half: 0.035 });
    syncM6Prop(o, p, 1 / 60, 1, camera);
    const cone = o.getObjectByName('cone') as THREE.Mesh;
    const pos = cone.geometry.getAttribute('position');
    let low = 0;
    for (let i = 0; i < pos.count; i++) low = Math.min(low, pos.getY(i));
    expect(low).toBeGreaterThan(-6.4 - 1e-3);
    expect(low).toBeLessThan(-6.3);
    const patch = o.getObjectByName('patch')!;
    expect(patch.visible).toBe(true);
    expect(patch.position.y).toBeCloseTo(-6.34, 1);
    // Off: nothing lit.
    syncM6Prop(o, prop('searchlight', { on: false }), 1 / 60, 1, camera);
    expect(cone.visible).toBe(false);
    expect(patch.visible).toBe(false);
  });

  it('(latefiles) the light on the ground at a gap: along the beam, as far as the gap, as bright as the beam is near', () => {
    const o = buildM6Prop(prop('searchlight'));
    o.position.set(0, 6.4, 0);
    const wash = o.getObjectByName('wash') as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
    const beam = { on: true, pitch: -0.1, lo: -0.14, hi: -0.06, len: 700, half: 0.035 };
    syncM6Prop(o, prop('searchlight', beam), 1 / 60, 1, camera);
    expect(wash.visible).toBe(false);
    syncM6Prop(o, prop('searchlight', { ...beam, wash: { d: 420, up: 12, a: 1 } }), 1 / 60, 1, camera);
    expect(wash.visible).toBe(true);
    expect(wash.position.toArray()).toEqual([0, 12, -420]);
    const full = wash.material.opacity;
    syncM6Prop(o, prop('searchlight', { ...beam, wash: { d: 420, up: 12, a: 0.5 } }), 1 / 60, 1, camera);
    expect(wash.material.opacity).toBeCloseTo(full / 2, 5);
  });

  // (nearlens) Drawn, and no solid: the lens cannot keep out of them, so all of each goes thin before it (closeFade.ts).
  it('the gramophone and its table, the flag and its pole in the Colonel’s office fade whole', () => {
    const o = buildM6Prop(prop('pavilion'));
    const whole = o.getObjectByName('inside') as THREE.Mesh;
    const soft = whole.getObjectByName('inside-soft') as THREE.Mesh;
    const floor = Math.min(...[...soft.geometry.index!.array].map((i) => soft.geometry.getAttribute('position').getY(i)));
    const near = (m: THREE.Mesh, c: number, z: number) => {
      const p = m.geometry.getAttribute('position');
      const used = new Set(m.geometry.index!.array);
      let n = 0;
      for (const i of used) if (Math.abs(p.getX(i) - c) < 0.42 && Math.abs(p.getZ(i) - z) < 0.24 && p.getY(i) > floor + 0.1 && p.getY(i) < floor + 2.4) n++;
      return n;
    };
    for (const [c, z] of [[6.1, 3.4], [7.4, 3.4]] as const) {
      expect(near(soft, c, z)).toBeGreaterThan(8);
      expect(near(whole, c, z)).toBe(0);
    }
  });

  it('the boom, the College wing, the ferry and the moon build and sync', () => {
    const boom = buildM6Prop(prop('boom', { len: 200, up: 0 }));
    syncM6Prop(boom, prop('boom', { len: 200, up: 0.8 }), 1 / 60, 1, camera);
    expect(boom.getObjectByName('chain')!.visible).toBe(true);
    expect(meshes(boom).length).toBe(3);
    for (const k of ['pavilion', 'launch', 'winch', 'jetty_rail', 'winch_key', 'paperweight']) {
      const o = buildM6Prop(prop(k, { len: 10, name: 'KINGSWEAR CASTLE' }));
      for (const m of meshes(o)) expect(finite(m.geometry)).toBe(true);
      syncM6Prop(o, prop(k), 1 / 60, 1, camera);
    }
    const moon = buildM6Prop(prop('moon'));
    moon.position.set(1000, 800, -1500);
    const scene = new THREE.Scene();
    scene.add(moon);
    camera.position.set(0, 20, 0);
    syncM6Prop(moon, prop('moon'), 1 / 60, 1, camera);
    expect(moon.getObjectByName('moonpath')!.visible).toBe(true);
  });
});

function buildM6Free(): THREE.Group {
  return buildM4Prop(prop('submarine', { under_way: true, hatch: false, bridge: true }));
}
