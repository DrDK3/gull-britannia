/**
 * Gull Britannia: (goods) the goods yard's buildings and tools as drawn, from their plan (./goodsPlan.ts): the shunters'
 * cabin and its stove pipe, the lamp hut, the weighbridge and its office, the loading gauge, the platelayers' trolley,
 * the coal merchant's sacks and scales, the point levers, and the goods shed's parcels. `kit` is solid (the bake takes
 * it into the cells), `fine` is drawing only; the loading gauge's post is a post (`GOODS_POSTS`, gatherPosts).
 */
import * as THREE from 'three';
import type { Kit } from '../landmarks';
import { CRANE_ROAD, GOODS_THINGS, LOADING_GAUGE, yardAt } from './goodsPlan';

export const GOODS_POSTS: { what: string; e: number; n: number; ground: number; height: number; radius: number }[] = [];
/** The cabin's stove pipe, where its smoke starts (m ODN). */
export const CABIN_PIPE = { e: 0, n: 0, h: 0 };

const C = { tar: 0x2c2823, tarLight: 0x3b352d, felt: 0x35342f, iron: 0x77796f, ironDark: 0x5c5f57, cream: 0xcdbf97, brown: 0x4d3524, glass: 0x23292e, steel: 0x3a3b3c, white: 0xd9d6cb, wood: 0x6f5a42, sack: 0x2a2825, sackTie: 0x7a6a4c, lamp: 0xb23a22, brick: 0x7d4a37 };

export function buildGoodsYard(kit: Kit, fine: Kit, ground: (e: number, n: number) => number): void {
  /** A frame at a thing: x m across (to the right of the line), z m along it. */
  const frame = (p: { e: number; n: number; bearing: number }) => {
    const t = (p.bearing * Math.PI) / 180;
    const [ue, un] = [Math.sin(t), Math.cos(t)];
    const g = ground(p.e, p.n);
    const at = (x: number, z: number): [number, number] => [p.e + un * x + ue * z, p.n - ue * x + un * z];
    const box = (k: Kit, x: number, y: number, z: number, w: number, h: number, l: number, hex: number, turn = 0) => {
      const [e, n] = at(x, z);
      k.box(e, g + y, n, w, h, l, p.bearing + turn, hex);
    };
    const rod = (k: Kit, x: number, y: number, z: number, r: number, h: number, hex: number, sides = 8) => {
      const [e, n] = at(x, z);
      k.add(new THREE.CylinderGeometry(r, r, h, sides), new THREE.Matrix4().makeTranslation(e, g + y + h / 2, -n), hex);
    };
    return { g, at, box, rod };
  };

  {
    // The cabin: sleepers on end, their joints dark, a felt roof, a door on the line's side with a window by it.
    const T = GOODS_THINGS.cabin;
    const f = frame(T);
    f.box(kit, 0, -0.2, 0, T.w, T.h + 0.2, T.l, C.tar);
    f.box(kit, 0, T.h, 0, T.w + 0.4, 0.14, T.l + 0.4, C.felt);
    for (let z = -T.l / 2 + 0.13; z < T.l / 2; z += 0.27) for (const s of [-1, 1]) f.box(fine, s * (T.w / 2 + 0.01), 0, z, 0.03, T.h, 0.22, Math.round(z * 10) % 3 ? C.tarLight : C.tar);
    f.box(fine, -T.w / 2 - 0.03, 0.05, -0.8, 0.05, 1.95, 0.8, C.brown);
    f.box(fine, -T.w / 2 - 0.03, 1.0, 0.65, 0.05, 0.75, 1.0, C.cream);
    f.box(fine, -T.w / 2 - 0.045, 1.07, 0.42, 0.05, 0.6, 0.4, C.glass);
    f.box(fine, -T.w / 2 - 0.045, 1.07, 0.88, 0.05, 0.6, 0.4, C.glass);
    // A bench by the door, a bucket, and the stove's pipe with its hat.
    f.box(fine, -T.w / 2 - 0.35, 0.42, 1.0, 0.3, 0.06, 1.3, C.wood);
    for (const z of [0.5, 1.5]) f.box(fine, -T.w / 2 - 0.35, 0, z, 0.26, 0.42, 0.06, C.wood);
    f.rod(fine, -T.w / 2 - 0.3, 0, -1.45, 0.15, 0.28, C.iron);
    f.rod(fine, 0.6, T.h, 0.9, 0.08, 1.0, C.steel);
    f.rod(fine, 0.6, T.h + 1.06, 0.9, 0.16, 0.05, C.steel);
    const [e, n] = f.at(0.6, 0.9);
    Object.assign(CABIN_PIPE, { e, n, h: f.g + T.h + 1.15 });
  }
  {
    // The lamp hut, and what it is for: six hand lamps and two tail lamps on the shelf outside it.
    const T = GOODS_THINGS.lampHut;
    const f = frame(T);
    f.box(kit, 0, -0.2, 0, T.w, T.h + 0.2, T.l, C.iron);
    f.box(kit, 0, T.h, 0, T.w + 0.24, 0.1, T.l + 0.24, C.ironDark);
    for (let z = -T.l / 2 + 0.1; z < T.l / 2; z += 0.2) for (const s of [-1, 1]) f.box(fine, s * (T.w / 2 + 0.01), 0, z, 0.03, T.h, 0.08, C.ironDark);
    f.box(fine, -T.w / 2 - 0.03, 0.05, -0.3, 0.05, 1.8, 0.75, C.brown);
    f.box(fine, -T.w / 2 - 0.2, 0.8, 0.55, 0.36, 0.05, 0.75, C.wood);
    for (const [i, z] of [0.28, 0.46, 0.64, 0.82].entries()) {
      f.box(fine, -T.w / 2 - 0.2, 0.85, z, 0.13, 0.22, 0.13, i % 3 ? C.steel : C.lamp);
      f.rod(fine, -T.w / 2 - 0.2, 1.07, z, 0.04, 0.08, C.steel, 6);
    }
  }
  {
    // The weighbridge: its plate in a kerb, and the office with a window over the plate.
    const P = GOODS_THINGS.weighbridge;
    const f = frame(P);
    f.box(fine, 0, -0.05, 0, P.w + 0.3, 0.07, P.l + 0.3, C.white);
    f.box(fine, 0, 0, 0, P.w, P.h, P.l, C.steel);
    for (const z of [-2, 0, 2]) f.box(fine, 0, 0.03, z, P.w, 0.025, 0.06, C.ironDark);
    const T = GOODS_THINGS.weighHut;
    const h = frame(T);
    h.box(kit, 0, -0.2, 0, T.w, T.h + 0.2, T.l, C.brick);
    h.box(kit, 0, T.h, 0, T.w + 0.4, 0.14, T.l + 0.4, C.felt);
    h.box(fine, -T.w / 2 - 0.02, 1.0, 0.2, 0.05, 0.9, 1.3, C.cream);
    for (const z of [-0.12, 0.52]) h.box(fine, -T.w / 2 - 0.04, 1.07, z, 0.05, 0.76, 0.54, C.glass);
    h.box(fine, 0.1, 0.05, -T.l / 2 - 0.02, 0.8, 1.95, 0.05, C.brown);
  }
  {
    // The loading gauge: a post, an arm over the road, and the iron hung from it in the shape a load must keep inside.
    const L = LOADING_GAUGE;
    const f = frame(L);
    f.box(fine, 0, -0.2, 0, 0.24, L.height + 0.2, 0.24, C.white);
    GOODS_POSTS.push({ what: 'loading gauge', e: +L.e.toFixed(2), n: +L.n.toFixed(2), ground: +f.g.toFixed(2), height: L.height, radius: L.radius });
    f.box(fine, L.arm / 2 - 0.1, L.height - 0.3, 0, L.arm, 0.16, 0.14, C.white);
    for (const x of [1.75, 3.1, 4.45]) f.box(fine, x, 4.62, 0, 0.03, L.height - 0.3 - 4.62, 0.03, C.steel);
    const iron = [[1.68, 4.3], [2.1, 4.52], [3.1, 4.62], [4.1, 4.52], [4.52, 4.3]] as const;
    for (let i = 1; i < iron.length; i++) {
      const [a, b] = [iron[i - 1]!, iron[i]!];
      const [e, n] = f.at((a[0] + b[0]) / 2, 0);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(e, f.g + (a[1] + b[1]) / 2, -n), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (-L.bearing * Math.PI) / 180, Math.atan2(b[1] - a[1], b[0] - a[0]), 'YXZ')), new THREE.Vector3(1, 1, 1));
      fine.add(new THREE.BoxGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.04, 0.07, 0.07), m, C.steel);
    }
  }
  {
    // The platelayers' trolley off the road, its wheels, and what is on it: a jack, bars and a keg of keys.
    const T = GOODS_THINGS.trolley;
    const f = frame(T);
    f.box(kit, 0, 0.35, 0, T.w, 0.18, T.l, C.wood);
    for (const x of [-0.72, 0.72]) for (const z of [-0.65, 0.65]) {
      const [e, n] = f.at(x, z);
      fine.add(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12).rotateZ(Math.PI / 2), new THREE.Matrix4().makeRotationY((-T.bearing * Math.PI) / 180).setPosition(e, f.g + 0.22, -n), C.steel);
    }
    for (const x of [-0.4, -0.3, -0.2]) f.box(fine, x, 0.53, 0, 0.04, 0.04, 1.7, C.steel, 2);
    f.rod(fine, 0.35, 0.53, 0.4, 0.17, 0.36, C.wood);
    f.box(fine, 0.35, 0.53, -0.4, 0.22, 0.32, 0.3, C.lamp);
  }
  {
    // The coal merchant's sacks, filled and tied, and his scales with one on them.
    const f = frame(GOODS_THINGS.sacks);
    for (let i = 0; i < 9; i++) {
      const [x, z] = [-0.42 + (i % 3) * 0.42, -0.9 + Math.floor(i / 3) * 0.46];
      const h = 0.78 + ((i * 7) % 5) * 0.03;
      f.rod(fine, x, 0, z, 0.19, h, C.sack, 7);
      f.rod(fine, x, h, z, 0.07, 0.1, C.sackTie, 6);
    }
    f.box(fine, 0, 0.08, 1.0, 0.6, 0.08, 0.7, C.steel);
    f.box(fine, 0.28, 0.1, 1.0, 0.06, 1.1, 0.06, C.steel);
    f.box(fine, 0, 1.15, 1.0, 0.7, 0.05, 0.06, C.white);
    f.rod(fine, -0.1, 0.16, 1.0, 0.19, 0.8, C.sack, 7);
  }
  {
    // The crane's own short road: two rails and the sleepers under them.
    const f = frame(CRANE_ROAD);
    for (let z = -CRANE_ROAD.length / 2 + 0.3; z < CRANE_ROAD.length / 2; z += 0.8) f.box(fine, 0, -0.1, z, 2.5, 0.13, 0.24, C.tarLight);
    for (const x of [-0.72, 0.72]) f.box(fine, x, 0.03, 0, 0.07, 0.1, CRANE_ROAD.length, 0x7a6656);
  }
  // A lever at each of the yard's hand points, its weight painted white, on the river's side of the wharf's line.
  for (const [s, c] of [[196, 2.75], [226, 2.75], [84, 2.75]] as const) {
    const f = frame(yardAt(s, c));
    f.box(fine, 0, 0, 0, 0.35, 0.16, 0.9, C.steel);
    f.box(fine, 0, 0.12, 0.2, 0.05, 0.75, 0.05, C.steel);
    f.box(fine, 0, 0.3, 0.2, 0.16, 0.16, 0.16, C.white);
  }
  // Parcels and a sack truck before the goods shed, for the porters: crates, a tea chest, a bicycle's box, three mailbags.
  {
    const f = frame(yardAt(13.5, -9.0));
    const things = [[0, 0, 0.7, 0.55, 0.9, 0x8b7354], [0.1, 0.55, 0.5, 0.4, 0.6, 0x9a8260], [0.9, 0, 0.55, 0.6, 0.55, 0xa88c5c], [1.6, 0, 0.4, 0.45, 1.2, 0x7d6a4e]] as const;
    for (const [z, y, w, h, l, hex] of things) f.box(fine, 0, y, z, w, h, l, hex, z * 9);
    for (const z of [-0.9, -1.3]) f.rod(fine, 0.1, 0, z, 0.2, 0.55, 0x6b6250, 7);
    f.box(fine, -0.9, 0.12, 0.4, 0.5, 0.05, 0.5, C.steel);
    for (const x of [-1.1, -0.7]) f.box(fine, x, 0.12, 0.7, 0.05, 1.15, 0.05, C.wood);
  }
}
