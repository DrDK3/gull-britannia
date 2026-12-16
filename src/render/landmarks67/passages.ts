import * as THREE from 'three';
import { Kit, battlements } from '../landmarks';
import { Front, ccw, prismOf } from './front';
import { batteryEmplacement, loop } from './castle';
import { EMBRASURES, PASSAGES, PASSAGE_DOORS, PASSAGE_ROOMS, STAIR, passageAt, passageBoxes, passageUI, type PassageBox } from '../../gull/game/passages';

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
    const hex = b.what === 'barrel' ? C.iron : b.i1 <= S.front + 1e-6 ? C.walls : C.whitewash;
    putBox(kit.thin, F, b, hex);
  }
  // The gun's barrel along the carriage, and its muzzle (drawing; the plan's box is its solid where it is over air).
  kit.thin.add(new THREE.CylinderGeometry(0.15, 0.22, 2.0, 10).rotateX(Math.PI / 2), F.m(2.4, S.floor + 1.15, -3.1), C.iron);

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

/** The inside's detail: whitewash on the front wall's back, flagstones, a dado, lamps, box files. Drawing only. */
function buildInside(): { lod: THREE.LOD; triangles: number } {
  const kit = new Kit();
  const F = face();
  const g = 0.012;
  // Flagstones on every room's and doorway's floor, and the stair's landing.
  for (const r of [...PASSAGE_ROOMS, ...PASSAGE_DOORS, { u0: STAIR.u0, u1: STAIR.u1, i0: STAIR.i1, i1: STAIR.landing }]) {
    putBox(kit, F, { what: 'flags', u0: r.u0, u1: r.u1, i0: r.i0, i1: r.i1, h0: S.floor, h1: S.floor + g }, C.flags);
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
  const mesh = kit.mesh('passages-inside');
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  const [ce, cn] = passageAt(5, 4);
  mesh.position.set(-ce, -S.floor, cn);
  const lod = new THREE.LOD();
  lod.name = 'passages-inside-lod';
  lod.position.set(ce, S.floor, -cn);
  lod.addLevel(mesh, 0);
  lod.addLevel(new THREE.Object3D(), INSIDE_M);
  return { lod, triangles: Math.round(kit.pos.length / 9) };
}
