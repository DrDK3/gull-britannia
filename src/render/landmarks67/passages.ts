import * as THREE from 'three';
import { Kit, battlements } from '../landmarks';
import { Front, ccw, prismOf } from './front';
import { batteryEmplacement, loop } from './castle';
import { ARCHIVE_PILE, EMBRASURES, PASSAGES, PASSAGE_DOORS, PASSAGE_ROOMS, STAIR, passageAt, passageBoxes, passageUI, type PassageBox } from '../../gull/game/passages';

/**
 * Gull Britannia (passages): the Old Battery of 1861 at Dartmouth Castle drawn hollow, after its plan
 * (src/gull/game/passages.ts; docs/1967/castle-passages.md): the three casemates behind real embrasures, the passage
 * behind them, the magazine and the stair up to the roof's guns, with the battery's walls, parapet, granite dressings
 * and the emplacement of 1940 as before. The town's builder used to draw it as a solid block (src/render/dart.ts).
 *
 *  - In `kit` (`landmark-details`, baked): the floor's mass, the walls and the mass round the rooms, the steps, the
 *    furniture, the parapet (the town's own `battlements`, so File 6's perch on its merlons is where it was) and the
 *    granite and the emplacement outside.
 *  - In `kit.thin` (`landmark-fine`, drawing only): what is over air (vaults, lintels, the gun's muzzle: solid by the
 *    plan's list), and the leads over the whole top.
 *  - In a mesh of its own (`passages-inside`, drawing only, no shadow), seen only within `INSIDE_M` of the battery (a
 *    `THREE.LOD`): the whitewash, the flagstones, the lamps, the box files. From further off nothing of it is drawn.
 */

type P2 = [number, number];
const S = PASSAGES;

/** Colours (sRGB). Snecked limestone and granite as the battery's landmark look had them; whitewash inside (A). */
export const BATTERY_COLOURS = {
  walls: 0x847f75,
  coping: 0x9a9488,
  leads: 0x6a6a64,
  granite: 0xb1aca2,
  whitewash: 0xe2ddd0,
  dado: 0x4f5a4c,
  flags: 0x8c8478,
  iron: 0x2b2d2c,
  timber: 0x6b4a31,
  crate: 0x9a7a52,
  lamp: 0xffe2a0,
  /** (finder, Y-9) The vaults' brick, two courses' reds; the light off an embrasure on the flags; paper and paint. */
  brick: 0x8e5440,
  brick2: 0x7a4535,
  sunlit: 0xd8ccb0,
  shade: 0x5f594f,
  paper: 0xe8e0c8,
  red: 0x9a2a22,
  green: 0x3f5a3f,
  brass: 0xa8843c,
};
const C = BATTERY_COLOURS;

/** Within this distance (m) of the battery the inside's detail is drawn. */
export const INSIDE_M = 70;

/** A ring (e, n) clipped to the half-plane where a·(u, i) ≤ c (Sutherland–Hodgman, in the battery's frame). */
function clip(ring: readonly P2[], au: number, ai: number, c: number): P2[] {
  const out: P2[] = [];
  const f = (p: P2) => {
    const [u, i] = passageUI(p[0], p[1]);
    return au * u + ai * i - c;
  };
  for (let k = 0; k < ring.length; k++) {
    const a = ring[k]!;
    const b = ring[(k + 1) % ring.length]!;
    const fa = f(a);
    const fb = f(b);
    if (fa <= 0) out.push(a);
    if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/** The battery's plan as a frame for boxes: the seaward face, with `v` outward (so v = −i). */
const face = (): Front => new Front(S.origin as unknown as P2, S.end as unknown as P2);

/** A box of the plan into a kit, in one colour. */
function putBox(kit: Kit, F: Front, b: PassageBox, hex: number, grow = 0): void {
  F.box(kit, (b.u0 + b.u1) / 2, b.h0 - grow, -(b.i0 + b.i1) / 2, b.u1 - b.u0 + 2 * grow, b.h1 - b.h0 + 2 * grow, b.i1 - b.i0 + 2 * grow, hex);
}

export interface OldBattery {
  /** The inside's detail, seen only near (add it to the scene). */
  inside: THREE.LOD;
  /** Triangles in the baked kit, the fine kit and the inside (for the report and the tests). */
  triangles: { baked: number; fine: number; inside: number };
}

/**
 * Draw the battery on the data's outline `ring` (its base `base`, m ODN). `kit` is the town's landmark kit (baked);
 * its `thin` is the fine kit (drawing only).
 */
export function buildOldBattery(kit: Kit, ring0: readonly (readonly [number, number])[], base: number): OldBattery {
  const ring = ccw(ring0);
  const b0 = { baked: kit.pos.length, fine: kit.thin.pos.length };
  const F = face();
  const { baked, plan } = passageBoxes();

  // ---- the mass: to the floor under everything; above it, round the rooms' block (the plan's rows fill the block).
  kit.add(prismOf(ring, base, S.floor), new THREE.Matrix4(), C.walls);
  const pieces: P2[][] = [
    // Behind the back wall.
    clip(ring, 0, -1, -S.BACK),
    // South-west of the block and north-east of it, in front of the back wall.
    clip(clip(ring, 0, 1, S.BACK), 1, 0, S.W),
    clip(clip(ring, 0, 1, S.BACK), -1, 0, -S.E),
    // The south lobe under the emplacement, below the magazine's end.
    clip(clip(clip(ring, 0, 1, S.LOBE), -1, 0, -S.W), 1, 0, 0),
  ];
  for (const p of pieces) if (p.length >= 3) kit.add(prismOf(p, S.floor, S.top), new THREE.Matrix4(), C.walls);

  // ---- the plan's boxes: walls (the front wall in stone, the rest whitewashed inside), steps, furniture; the over-air
  // parts in the fine kit.
  for (const b of baked) {
    const hex = b.what === 'wall' || b.what === 'sill' ? (b.i1 <= S.front + 1e-6 ? C.walls : C.whitewash) : b.what === 'step' ? C.coping : b.what === 'racer' ? C.iron : b.what === 'carriage' ? 0x3c4038 : b.what === 'crates' ? C.crate : C.timber;
    putBox(kit, F, b, hex);
  }
  for (const b of plan) {
    // (the lead, rooms) The barrel's box is solid by the plan and not drawn: the gun itself is, with the inside's
    // detail (gun64, in buildInside), about the racer's and the carriage's boxes above.
    if (b.what === 'barrel') continue;
    putBox(kit.thin, F, b, b.i1 <= S.front + 1e-6 ? C.walls : C.whitewash);
  }

  // ---- the leads over the top, with the stair's well left open; a kerb round the well
  const pt = (u: number, i: number) => new THREE.Vector2(...passageAt(u, i));
  const top = new THREE.Shape(ring.map(([e, n]) => new THREE.Vector2(e, n)));
  const hole = new THREE.Path([pt(STAIR.u0, STAIR.i0), pt(STAIR.u0, STAIR.landing), pt(STAIR.u1, STAIR.landing), pt(STAIR.u1, STAIR.i0)]);
  top.holes.push(hole);
  kit.thin.add(new THREE.ShapeGeometry(top).applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, S.top + 0.02, 0, -1, 0, 0, 0, 0, 0, 1)), new THREE.Matrix4(), C.leads);
  for (const [u0, u1, i0, i1] of [
    [STAIR.u0 - 0.15, STAIR.u0, STAIR.i0, STAIR.landing],
    [STAIR.u1, STAIR.u1 + 0.15, STAIR.i0, STAIR.landing],
    [STAIR.u0 - 0.15, STAIR.u1 + 0.15, STAIR.landing, STAIR.landing + 0.15],
  ] as const) {
    putBox(kit.thin, F, { what: 'kerb', u0, u1, i0, i1, h0: S.top, h1: S.top + 0.18 }, C.coping);
  }

  // ---- the parapet, as the town drew it (the same boxes: File 6's perch on its merlons is unchanged), but the seaward
  // edge's in the fine kit: it is over the embrasures, and solid by the plan (seawardParapet).
  const seaward = ring.findIndex((a, k) => {
    const b = ring[(k + 1) % ring.length]!;
    const [ua, ia] = passageUI(a[0], a[1]);
    const [ub, ib] = passageUI(b[0], b[1]);
    return Math.abs(ia) < 0.05 && Math.abs(ib) < 0.05 && Math.abs(ua - ub) > 10;
  });
  battlements(kit, ring, S.top, C.walls, false, C.coping, (k) => (k === seaward ? kit.thin : kit));

  // ---- outside: granite round each embrasure (a segmental arch), quoins, loops to landward, the emplacement of 1940
  for (const x of EMBRASURES) {
    const u = (x.u0 + x.u1) / 2;
    const w = x.u1 - x.u0;
    const h = S.head - S.sill;
    for (const sd of [-1, 1]) F.box(kit, u + sd * (w / 2 + 0.2), S.sill - 0.1, 0.12, 0.4, h + 0.1, 0.24, C.granite);
    F.box(kit, u, S.sill - 0.3, 0.12, w + 1.0, 0.3, 0.24, C.granite);
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI * (0.15 + (0.7 * k) / 8);
      // Drawing only: over the opening, baked, each would be a column to the ground in front of it.
      F.box(kit.thin, u - Math.cos(a) * (w / 2 + 0.2), S.head + Math.sin(a) * 0.45 - 0.25, 0.12, 0.42, 0.5, 0.24, C.granite);
    }
  }
  for (let y = base + 0.3, k = 0; y < S.top - 0.4; y += 0.55, k++) {
    for (const u of [0.35, F.length - 0.35]) F.box(kit, u + (k % 2 ? 0.2 : -0.2) * (u < 1 ? 1 : -1), y, 0.0, k % 2 ? 0.9 : 0.5, 0.5, 0.1, C.granite);
  }
  // Rifle loops in the landward wall (the battery's defence from the land; how many, E).
  const landward = ((): Front | undefined => {
    for (let k = 0; k < ring.length; k++) {
      const G = new Front(ring[k]!, ring[(k + 1) % ring.length]!);
      const mid = G.en(G.length / 2, 0);
      if (passageUI(mid[0], mid[1])[1] > S.BACK && G.length > 12) return G;
    }
    return undefined;
  })();
  if (landward) for (const f of [0.2, 0.4, 0.6, 0.8]) loop(kit, landward, landward.length * f, S.top - 2.6, 1.0, C.granite);
  batteryEmplacement(kit, S.top);

  const inside = buildInside();
  const t = (n: number) => Math.round(n / 9);
  return { inside: inside.lod, triangles: { baked: t(kit.pos.length - b0.baked), fine: t(kit.thin.pos.length - b0.fine), inside: inside.triangles } };
}

/** A casemate's vault springs this far above its floor (m; E: the crown is the plan's ceiling). */
export const VAULT_SPRING = 2.15;

/**
 * (the lead, rooms) A segmental barrel vault's soffit over the room u0..u1 by i0..i1, from the springing `spring` at the
 * side walls to `crown` at the middle (m ODN), its axis along i. One skin, facing down.
 */
function vault(kit: Kit, F: Front, u0: number, u1: number, i0: number, i1: number, spring: number, crown: number): void {
  const half = (u1 - u0) / 2;
  const rise = crown - spring;
  const R = (half * half + rise * rise) / (2 * rise);
  const a1 = Math.asin(half / R);
  const N = 12;
  const pos: number[] = [];
  const nor: number[] = [];
  const at = (k: number): [number, number, number, number] => {
    const a = -a1 + (2 * a1 * k) / N;
    return [Math.sin(a) * R, crown - R + Math.cos(a) * R, -Math.sin(a), -Math.cos(a)];
  };
  // In the frame: x along u, y up, z outward (-i). Wound to face down (towards the room), its normals to its centre.
  // (finder, Y-9) In brick: the soffit's courses in two reds, a course a strip, in bands along the vault's length.
  const BANDS = 6;
  const pos2: number[] = [];
  const nor2: number[] = [];
  for (let k = 0; k < N; k++) {
    const [xa, ya, na, ma] = at(k);
    const [xb, yb, nb, mb] = at(k + 1);
    for (let b = 0; b < BANDS; b++) {
      const za = -(i0 + ((i1 - i0) * b) / BANDS);
      const zb = -(i0 + ((i1 - i0) * (b + 1)) / BANDS);
      const P = (k + b) % 2 ? pos2 : pos;
      const Nn = (k + b) % 2 ? nor2 : nor;
      P.push(xa, ya, za, xa, ya, zb, xb, yb, zb, xa, ya, za, xb, yb, zb, xb, yb, za);
      Nn.push(na, ma, 0, na, ma, 0, nb, mb, 0, na, ma, 0, nb, mb, 0, nb, mb, 0);
    }
  }
  for (const [p, n, hex] of [
    [pos, nor, C.brick],
    [pos2, nor2, C.brick2],
  ] as const) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    kit.add(g, F.m((u0 + u1) / 2, 0, 0), hex, true);
  }
}

/** The 64-pounder's figures (m), in its own frame: x across, y up from the floor, z towards the muzzle. */
export const GUN_64 = {
  /** Where the frame's origin is in the battery's plan: on the floor under the middle of the barrel. */
  u: 2.4,
  i: 3.1,
  /** The barrel's axis above the floor, and its ends (the plan's tube of 2.0 m: a game's liberty, see the research). */
  axis: 0.77,
  breech: -1.0,
  muzzle: 1.0,
  /** The pivot the platform traverses about, under the embrasure's sill (z), and the two racers' radii (the trucks' own). */
  pivot: 1.9,
  racers: [1.67, 2.53] as const,
  /** Put out of true, the platform is traversed this far about its pivot (rad: its breech 0.3 m towards the south-west wall). */
  out: (6 * Math.PI) / 180,
} as const;

/** The names of the gun's own mesh (in the bake's SKIP: drawing only) and of the group that turns it about its pivot. */
export const GUN_MESH = 'passages-gun';
export const GUN_PIVOT = 'passages-gun-pivot';

/** Turn the drawn gun out of true by `turn` (0 square, 1 as far as it goes): File 8's state, set each frame. */
export function traverseGun(inside: THREE.Object3D, turn: number): void {
  const pivot = inside.getObjectByName(GUN_PIVOT);
  if (pivot) pivot.rotation.y = GUN_64.out * Math.min(1, Math.max(0, turn));
}

/**
 * (the lead, rooms) The Ministry's exhibit in the south-west casemate: a 64-pounder rifled muzzle-loader on a sliding
 * carriage and a traversing platform (docs/1967/castle-passages.md), drawn about the plan's three boxes, which are all
 * that is solid of it: the barrel turned in one piece (the breech coil, the trunnion coil, the chase, the muzzle's
 * swell, a cascabel and a tompion in the bore), trunnions in two iron cheeks, the slide's beams and transoms, four
 * trucks on two racers let into the floor, a quoin under the breech; and on the walls a rammer and a sponge on hooks
 * and a rack of five shells. No part reaches further than the plan's boxes by more than a hand, save the trucks, the
 * racers (flat in the floor) and what is against the walls. What traverses with the platform is given to `kit` (the
 * gun's own mesh, turned about the pivot by File 8: traverseGun); the racers, the pivot's plate and what is on the
 * walls and the floor to `still`.
 */
function gun64(still: Kit, kit: Kit, F: Front): void {
  const G = GUN_64;
  const at = (x: number, y: number, z: number, rot?: THREE.Euler) => F.m(G.u + x, S.floor + y, -G.i + z, rot);
  const metal = 0x34383a;
  const dark = 0x202324;
  // The barrel: a profile of (radius, place along the axis) turned about the axis.
  const prof: [number, number][] = [
    [0.0, G.breech - 0.16], [0.05, G.breech - 0.15], [0.07, G.breech - 0.11], [0.05, G.breech - 0.06], [0.045, G.breech - 0.02],
    [0.2, G.breech], [0.235, G.breech + 0.04], [0.235, -0.36], [0.205, -0.33], [0.205, 0.22], [0.18, 0.25],
    [0.145, G.muzzle - 0.14], [0.168, G.muzzle - 0.1], [0.168, G.muzzle - 0.015], [0.15, G.muzzle], [0.1, G.muzzle],
  ];
  kit.add(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 14).rotateX(Math.PI / 2), at(0, G.axis, 0), metal, true);
  // The tompion in the bore, and its lanyard's knob.
  kit.add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12).rotateX(Math.PI / 2), at(0, G.axis, G.muzzle + 0.005), C.timber);
  kit.add(new THREE.SphereGeometry(0.025, 6, 4), at(0, G.axis, G.muzzle + 0.03), C.timber);
  // The trunnions, through both cheeks, and a cap square over each.
  kit.add(new THREE.CylinderGeometry(0.07, 0.07, 1.06, 10).rotateZ(Math.PI / 2), at(0, G.axis, 0.1), metal, true);
  // The cheeks: a plate each side of the carriage's block, stepped down towards the breech.
  const cheek = new THREE.Shape([[-0.45, 0.15], [0.5, 0.15], [0.5, 0.34], [0.4, 0.34], [0.4, 0.56], [0.18, 0.56], [0.18, 0.72], [-0.02, 0.86], [-0.3, 0.86], [-0.45, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)));
  for (const sd of [-1, 1]) {
    // The shape's first figure is the way to the breech (-z); turned so that its depth is across.
    const g = new THREE.ExtrudeGeometry(cheek, { depth: 0.07, bevelEnabled: false }).rotateY(Math.PI / 2);
    kit.add(g, at(sd > 0 ? 0.41 : -0.48, 0, 0), 0x3c4038);
    kit.add(new THREE.BoxGeometry(0.09, 0.03, 0.2), at(sd * 0.445, G.axis + 0.1, 0.1), dark);
    for (const z of [0.03, 0.17]) kit.add(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 6), at(sd * 0.445, G.axis + 0.125, z), dark);
  }
  // The slide: two beams along the platform outside the cheeks, a transom at each end, and the stop at the front.
  for (const sd of [-1, 1]) kit.add(new THREE.BoxGeometry(0.14, 0.14, 1.2), at(sd * 0.62, 0.22, 0.1), C.timber);
  for (const z of [0.65, -0.45]) kit.add(new THREE.BoxGeometry(1.5, 0.1, 0.1), at(0, 0.2, z), dark);
  for (const sd of [-1, 1]) kit.add(new THREE.BoxGeometry(0.1, 0.16, 0.08), at(sd * 0.62, 0.37, 0.66), dark);
  // The quoin under the breech on its bed, between the cheeks.
  kit.add(new THREE.BoxGeometry(0.82, 0.07, 0.3), at(0, 0.415, -0.36), 0x3c4038);
  const quoin = new THREE.Shape([new THREE.Vector2(-0.14, 0), new THREE.Vector2(0.14, 0), new THREE.Vector2(0.14, 0.085), new THREE.Vector2(-0.14, 0.03)]);
  kit.add(new THREE.ExtrudeGeometry(quoin, { depth: 0.16, bevelEnabled: false }).rotateY(Math.PI / 2), at(-0.08, 0.45, -0.36), C.timber);
  // The platform's four trucks, outside its corners, on the racers.
  for (const sd of [-1, 1]) {
    for (const z of [0.6, -0.4]) {
      kit.add(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12).rotateZ(Math.PI / 2), at(sd * 1.05, 0.11, z), dark, true);
      kit.add(new THREE.BoxGeometry(0.12, 0.05, 0.08), at(sd * 1.01, 0.12, z), dark);
    }
  }
  // The racers: two arcs of iron let into the flags about the pivot under the sill, and the pivot's plate.
  const arcs: [number, number][] = [[G.racers[0], 56], [G.racers[1], 36]];
  for (const [r, deg] of arcs) {
    const a = (deg * Math.PI) / 180;
    still.add(new THREE.RingGeometry(r - 0.04, r + 0.04, 20, 1, Math.PI / 2 - a, 2 * a).rotateX(-Math.PI / 2), at(0, 0.018, G.pivot), dark);
  }
  still.add(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 10), at(0, 0.025, G.pivot - 0.2), dark);
  // On the south-west wall, the side arms on two hooks: a rammer and a sponge, their heads towards the embrasure.
  const wall = 0.8 - G.u + 0.07;
  for (const [y, head, hex, hr] of [[1.42, 0.16, C.timber, 0.065], [1.6, 0.28, 0xd8d2c0, 0.075]] as const) {
    still.add(new THREE.CylinderGeometry(0.02, 0.02, 2.1, 6).rotateX(Math.PI / 2), at(wall, y, 0.0), C.timber);
    still.add(new THREE.CylinderGeometry(hr, hr, head, 10).rotateX(Math.PI / 2), at(wall, y, 1.05 + head / 2), hex, true);
  }
  for (const z of [-0.7, 0.7]) still.add(new THREE.BoxGeometry(0.09, 0.3, 0.04), at(wall - 0.025, 1.5, z), dark);
  // By the north-east wall, a rack of five shells standing in a timber rail, points up: in the front corner, clear
  // of where File 8's gull stands to put the gun out (`M8.gunSpot`, abreast of the carriage).
  const rack = 4.0 - G.u - 0.16;
  still.add(new THREE.BoxGeometry(0.24, 0.08, 1.3), at(rack, 0.04, 1.2), C.timber);
  for (let k = 0; k < 5; k++) {
    const z = 0.7 + k * 0.25;
    still.add(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 10), at(rack, 0.21, z), dark, true);
    still.add(new THREE.ConeGeometry(0.08, 0.14, 10), at(rack, 0.41, z), dark, true);
    still.add(new THREE.CylinderGeometry(0.083, 0.083, 0.03, 10), at(rack, 0.11, z), 0x8f6a2f, true);
  }
}

/** The inside's detail: whitewash on the front wall's back, flagstones, a dado, the casemates' vaults, lamps, box files. Drawing only. */
function buildInside(): { lod: THREE.LOD; triangles: number } {
  const kit = new Kit();
  const F = face();
  const g = 0.012;
  // Flagstones on every room's and doorway's floor, and the stair's landing.
  // (finder, Y-9) The light through the embrasures fades down each casemate to its back wall; the doorways and the
  // passage behind are in the lamps' light only, darker; the stair's landing has the sky.
  const mix = (a: number, b: number, f: number) => {
    const ch = (x: number, s2: number) => (x >> s2) & 255;
    const m2 = (s2: number) => Math.round(ch(a, s2) + (ch(b, s2) - ch(a, s2)) * f);
    return (m2(16) << 16) | (m2(8) << 8) | m2(0);
  };
  for (const r of [...PASSAGE_ROOMS, ...PASSAGE_DOORS, { id: 'landing', u0: STAIR.u0, u1: STAIR.u1, i0: STAIR.i1, i1: STAIR.landing }]) {
    if (r.id.startsWith('casemate')) {
      const STRIPS = 6;
      for (let k = 0; k < STRIPS; k++) {
        const i0 = r.i0 + ((r.i1 - r.i0) * k) / STRIPS;
        putBox(kit, F, { what: 'flags', u0: r.u0, u1: r.u1, i0, i1: i0 + (r.i1 - r.i0) / STRIPS, h0: S.floor, h1: S.floor + g }, mix(C.flags, C.shade, k / (STRIPS - 1)));
      }
      // The patch of daylight on the flags before the embrasure.
      const x = EMBRASURES.find((e) => e.u0 > r.u0 && e.u1 < r.u1)!;
      putBox(kit, F, { what: 'sun', u0: x.u0 + 0.2, u1: x.u1 - 0.2, i0: r.i0, i1: r.i0 + 1.1, h0: S.floor + g, h1: S.floor + 2 * g }, C.sunlit);
    } else putBox(kit, F, { what: 'flags', u0: r.u0, u1: r.u1, i0: r.i0, i1: r.i1, h0: S.floor, h1: S.floor + g }, r.id === 'landing' ? C.flags : mix(C.flags, C.shade, 0.75));
  }
  // The front wall's back in each casemate, beside its embrasure: whitewash over a dark dado.
  for (const r of PASSAGE_ROOMS.filter((x) => x.id.startsWith('casemate'))) {
    const x = EMBRASURES.find((e) => e.u0 > r.u0 && e.u1 < r.u1)!;
    for (const [u0, u1] of [[r.u0, x.u0], [x.u1, r.u1]] as const) {
      putBox(kit, F, { what: 'wash', u0, u1, i0: S.front, i1: S.front + g, h0: S.floor + 0.9, h1: r.ceiling }, C.whitewash);
      putBox(kit, F, { what: 'dado', u0, u1, i0: S.front, i1: S.front + g, h0: S.floor, h1: S.floor + 0.9 }, C.dado);
    }
  }
  // A dado along each room's other walls, on the walls' faces (a hand proud of them).
  for (const r of PASSAGE_ROOMS) {
    putBox(kit, F, { what: 'dado', u0: r.u0, u1: r.u1, i0: r.i1 - g, i1: r.i1, h0: S.floor, h1: S.floor + 0.9 }, C.dado);
    for (const [u0, u1] of [[r.u0, r.u0 + g], [r.u1 - g, r.u1]] as const) putBox(kit, F, { what: 'dado', u0, u1, i0: r.i0, i1: r.i1, h0: S.floor, h1: S.floor + 0.9 }, C.dado);
  }
  // (the lead, rooms) Each casemate's vault: a segmental barrel from side wall to side wall, its axis the gun's line of
  // fire, whitewashed, under the flat soffit the plan has (which stays what is solid: the lining is a skin, seen from
  // below only, so a lens over it by the wall looks through it into the room).
  for (const r of PASSAGE_ROOMS.filter((x) => x.id.startsWith('casemate'))) vault(kit, F, r.u0, r.u1, r.i0, r.i1, S.floor + VAULT_SPRING, r.ceiling - 0.02);
  // The gun on its carriage (its own mesh, which File 8 traverses), its racers in the floor, its side arms on the wall
  // and its shells.
  const gun = new Kit();
  gun64(kit, gun, F);
  // Lamps: one over each casemate's doorway, two along the passage, one in the magazine's lamp recess (behind glass).
  const lamp = (u: number, i: number, h: number) => {
    kit.add(new THREE.BoxGeometry(0.26, 0.34, 0.26), F.m(u, h, -i), C.lamp);
    kit.add(new THREE.BoxGeometry(0.34, 0.06, 0.34), F.m(u, h + 0.34, -i), C.iron);
  };
  for (const d of PASSAGE_DOORS.filter((x) => x.id !== 'door-magazine')) lamp((d.u0 + d.u1) / 2 + 0.9, 4.4 - 0.15, S.floor + 2.2);
  for (const u of [-1.0, 4.0, 9.0]) lamp(u, 8.3 - 0.15, S.floor + 2.0);
  lamp(-2.2, 6.0 - 0.1, S.floor + 1.9);
  // Box files on the archive's rack and the magazine's shelves: rows of spines in buff and grey.
  for (const sh of [
    { u0: 7.45, u1: 7.5, i0: 1.5, i1: 4.2, top: 2.0 },
    { u0: -4.1, u1: -4.05, i0: 3.2, i1: 5.8, top: 1.8 },
  ]) {
    for (let y = 0.25; y < sh.top - 0.2; y += 0.45) {
      for (let i = sh.i0 + 0.1, k = 0; i < sh.i1 - 0.2; i += 0.32, k++) {
        putBox(kit, F, { what: 'file', u0: sh.u0 - 0.03, u1: sh.u1, i0: i, i1: i + 0.26, h0: S.floor + y, h1: S.floor + y + 0.32 }, k % 3 === 0 ? 0xa89a7a : k % 3 === 1 ? 0x77807c : 0xb8ad8e);
      }
    }
  }
  dressRooms(kit, F);
  const mesh = kit.mesh('passages-inside');
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  const [ce, cn] = passageAt(5, 4);
  mesh.position.set(-ce, -S.floor, cn);
  // The gun: one more mesh in the same material, under a group at the platform's pivot (on the floor under the sill).
  const gunMesh = gun.mesh(GUN_MESH);
  (gunMesh.material as THREE.Material).dispose();
  gunMesh.material = mesh.material;
  gunMesh.castShadow = false;
  gunMesh.receiveShadow = true;
  const [pe, pn] = F.en(GUN_64.u, -(GUN_64.i - GUN_64.pivot));
  gunMesh.position.set(-pe, -S.floor, pn);
  const pivot = new THREE.Group();
  pivot.name = GUN_PIVOT;
  pivot.position.set(pe - ce, 0, -(pn - cn));
  pivot.add(gunMesh);
  const near = new THREE.Group();
  near.name = 'passages-inside-near';
  near.add(mesh, pivot);
  const lod = new THREE.LOD();
  lod.name = 'passages-inside-lod';
  lod.position.set(ce, S.floor, -cn);
  lod.addLevel(near, 0);
  lod.addLevel(new THREE.Object3D(), INSIDE_M);
  return { lod, triangles: Math.round((kit.pos.length + gun.pos.length) / 9) };
}

/**
 * (finder, Y-9) What the garrison keeps in the battery, drawn near only and drawing only (the inside's mesh: no shadow,
 * nothing solid): the archivist's in-tray with the file's pile, his typewriter and stamp, a calendar three months behind,
 * the archive's rack carried up to the vault and another in the north-east casemate, the magazine's ledgers to its
 * ceiling, its door standing open, the tea (a samovar on a crate, where his line says it is), a second rack of shells,
 * and a board in two languages over the archive's doorway and the magazine's (lettering as lines of paint). Each is
 * kept off where the file's gull walks (M8's places and the doorways' mouths), where its people stand (the archivist's
 * desk and his errand by u 6.45 and the doorways) and where the landing assist brings a gull in (each casemate's perch,
 * in line with its gunport).
 */
function dressRooms(kit: Kit, F: Front): void {
  const f = S.floor;
  /** A box between u0..u1, i0..i1, h0..h1 (m over the floor). */
  const B = (u0: number, u1: number, i0: number, i1: number, h0: number, h1: number, hex: number) => putBox(kit, F, { what: 'dress', u0, u1, i0, i1, h0: f + h0, h1: f + h1 }, hex);
  const FILES = [0xa89a7a, 0x77807c, 0xb8ad8e, 0x8a6f4e];
  /** A row of box files standing on a shelf along i, their spines facing +u (or −u: `face`), from i0 to i1, at h. */
  const row = (u0: number, u1: number, i0: number, i1: number, h: number, seed: number) => {
    for (let i = i0, k = seed; i < i1 - 0.08; i += 0.09, k++) {
      const tall = 0.28 + ((k * 7) % 3) * 0.02;
      B(u0, u1, i, i + 0.08, h, h + tall, FILES[k % 4]!);
      // A label on the spine.
      if (k % 2 === 0) B(u1 < 0 ? u1 : u0 - 0.005, u1 < 0 ? u1 + 0.005 : u0, i + 0.02, i + 0.06, h + 0.12, h + 0.17, C.paper);
    }
  };

  // ---- the archivist's table: the in-tray (the file's pile), the typewriter, a stamp and its pad.
  const pile = ARCHIVE_PILE;
  const tt = 0.75;
  for (let k = 0; k < 3; k++) {
    const du = ((k * 5) % 3) * 0.015 - 0.015;
    B(pile.u - pile.w / 2 + du, pile.u + pile.w / 2 + du, pile.i - pile.d / 2, pile.i + pile.d / 2, tt + k * 0.11, tt + k * 0.11 + 0.105, FILES[k]!);
  }
  const tw = { u: 5.66, i: 2.62 };
  B(tw.u - 0.14, tw.u + 0.14, tw.i - 0.12, tw.i + 0.12, tt, tt + 0.07, 0x2a2e2b);
  B(tw.u - 0.13, tw.u + 0.13, tw.i - 0.1, tw.i + 0.02, tt + 0.07, tt + 0.1, 0x1e201f);
  kit.add(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 8).rotateZ(Math.PI / 2), F.m(tw.u, f + tt + 0.12, -(tw.i - 0.1)), 0x1a1a1a);
  B(tw.u - 0.1, tw.u + 0.1, tw.i - 0.13, tw.i - 0.12, tt + 0.1, tt + 0.3, C.paper);
  B(5.0, 5.08, 2.5, 2.58, tt, tt + 0.07, 0x3a2a1e);
  B(4.92, 5.04, 2.88, 3.0, tt, tt + 0.015, 0x3a3060);

  // ---- a calendar on the casemate's back wall, beside the doorway: March, and nobody has turned it.
  const cal = { u: 6.75, i: 4.4 - 0.012 };
  B(cal.u - 0.16, cal.u + 0.16, cal.i - 0.006, cal.i, 1.35, 1.75, C.paper);
  B(cal.u - 0.16, cal.u + 0.16, cal.i - 0.01, cal.i - 0.006, 1.64, 1.75, C.red);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) B(cal.u - 0.13 + c * 0.05, cal.u - 0.11 + c * 0.05, cal.i - 0.01, cal.i - 0.006, 1.4 + r * 0.055, 1.42 + r * 0.055, 0x3a3a3a);

  // ---- the archive's rack, carried up from its solid two metres to the vault: uprights, a shelf, a row more.
  for (const i of [1.5, 4.15]) B(7.45, 8.0, i, i + 0.05, 2.0, 2.55, C.timber);
  B(7.45, 8.0, 1.5, 4.2, 2.0, 2.03, C.timber);
  row(7.5, 7.97, 1.58, 4.12, 2.04, 3);
  // A second rack in the north-east casemate, against its north-east wall, clear of the gunport's way in (u 10.4).
  for (const i of [1.35, 3.25]) B(11.7, 12.0, i, i + 0.05, 0, 2.4, C.timber);
  for (const h of [0.02, 0.62, 1.22, 1.82]) {
    B(11.7, 12.0, 1.35, 3.3, h, h + 0.03, C.timber);
    row(11.72, 11.98, 1.42, 3.22, h + 0.03, Math.round(h * 10));
  }
  // The magazine's ledgers, up to its ceiling.
  B(-4.6, -4.05, 3.2, 5.8, 1.8, 1.83, C.timber);
  row(-4.55, -4.1, 3.3, 5.7, 1.84, 5);

  // ---- the magazine's door, a ledged leaf with iron straps, standing open against its wall; its frame on the passage.
  const md = { u0: -2.8, u1: -1.6, h: S.doorHead - f };
  for (const u of [md.u0 - 0.06, md.u1]) B(u, u + 0.06, 6.54, 6.63, 0, md.h, C.timber);
  B(md.u0 - 0.06, md.u1 + 0.06, 6.54, 6.63, md.h, md.h + 0.08, C.timber);
  B(md.u1 - 0.06, md.u1, 4.85, 6.0, 0.02, md.h - 0.06, 0x5c4a32);
  for (const h of [0.3, 1.0, 1.7]) B(md.u1 - 0.075, md.u1 - 0.06, 5.0, 5.98, h, h + 0.05, C.iron);

  // ---- the tea: a samovar on a crate in the magazine's east corner (Pichugin: "The tea is in the magazine.").
  const sv = { u: -0.85, i: 3.45 };
  B(sv.u - 0.25, sv.u + 0.25, sv.i - 0.22, sv.i + 0.22, 0, 0.45, C.crate);
  const at = (h: number) => F.m(sv.u, f + h, -sv.i);
  kit.add(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 12), at(0.45), C.brass, true);
  kit.add(new THREE.CylinderGeometry(0.13, 0.11, 0.3, 14), at(0.5 + 0.15), C.brass, true);
  kit.add(new THREE.CylinderGeometry(0.05, 0.06, 0.06, 10), at(0.83), C.brass, true);
  kit.add(new THREE.SphereGeometry(0.07, 10, 6), at(0.92), 0xece6d8, true);
  kit.add(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6).rotateX(Math.PI / 2), F.m(sv.u, f + 0.58, -(sv.i - 0.15)), C.brass);
  for (const sd of [-1, 1]) B(sv.u + sd * 0.14 - 0.015, sv.u + sd * 0.14 + 0.015, sv.i - 0.02, sv.i + 0.02, 0.68, 0.72, 0x1e1e1e);

  // ---- a second rack of shells in the north-east casemate, by its south-west wall.
  B(8.85, 9.15, 1.4, 2.7, 0, 0.08, C.timber);
  for (let k = 0; k < 5; k++) {
    const p = (h: number) => F.m(9.0, f + h, -(1.55 + k * 0.25));
    kit.add(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 10), p(0.21), C.iron, true);
    kit.add(new THREE.ConeGeometry(0.08, 0.14, 10), p(0.41), C.iron, true);
    kit.add(new THREE.CylinderGeometry(0.083, 0.083, 0.03, 10), p(0.11), 0x8f6a2f, true);
  }

  // ---- boards in two languages over the archive's doorway and the magazine's, on the passage's side: a line in red
  // (Russian) over a line in black (English), as lines of paint.
  const board = (u: number, words: readonly number[][]) => {
    const w = 1.0;
    const h0 = S.doorHead - f + 0.1;
    B(u - w / 2, u + w / 2, 6.6, 6.63, h0, h0 + 0.26, C.paper);
    words.forEach((line, r) => {
      let x = u - (line.reduce((a, b) => a + b + 0.04, -0.04) / 2);
      for (const len of line) {
        B(x, x + len, 6.595, 6.6, h0 + 0.15 - r * 0.1, h0 + 0.21 - r * 0.1, r === 0 ? C.red : 0x222222);
        x += len + 0.04;
      }
    });
  };
  board(5.6, [[0.5], [0.62]]);
  board(-2.2, [[0.56], [0.66]]);
}
