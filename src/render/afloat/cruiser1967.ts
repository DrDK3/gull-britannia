import * as THREE from 'three';
import { Kit, place } from '../vessels';
import { ensign, lettering } from '../traffic';
import { shared } from '../dispose';
import { cruiserGear } from './cruiserGear';
import { WEAR, hullAttribute, hullPaint } from './cruiserWear';
import { nearOnly } from './nearDetail';
import {
  AFTER, BOATS, BREAKWATER, BREAK_Z, BRIDGE, CAPSTANS, CRANES, CRUISER, DECKHOUSE, DECK_EDGE, FOCSLE_Y, FUNNEL, FUNNELS, GALLEY_VENT, HALF_LENGTH, MAINMAST, MOUNT100, MOUNT37, MOUNTS_100,
  MOUNTS_37, PLATFORMS, PLATFORM_THICK, QUARTER_Y, SHELTER_Y, SIDE_DIRECTOR, SIDE_DIRECTORS, STAFFS, TIER2_Y, TURRET, TURRETS, cruiserParts, deckAt, deckHalfAt, type Turret,
} from '../../gull/game/cruiser';

/**
 * Gull Britannia: the cruiser off the river's mouth, drawn from her plan (src/gull/game/cruiser.ts; the owner,
 * 14 December 2026; docs/1967/cruiser.md). A light cruiser of the Soviet Navy's Project 68bis as she was in the
 * 1960s: a long grey hull with a raked stem, a forecastle deck that runs to the after turrets, two triple 152 mm
 * turrets forward and two aft, a tower bridge with the main director on it, two raked funnels with black tops, a
 * tripod mainmast, the 100 mm mounts along the deck's edge and the 37 mm mounts in their tubs. Decks are red-brown
 * steel; her number is on her bows and her name on her quarters in brass. No torpedo tubes: the class had landed them
 * by the early 1960s.
 *
 * Everything solid is drawn from the plan's own figures, so the drawing and the solid agree; what is added here
 * (rails, yards, aerials, scuttles, the lesser barrels, ladders) is drawing only and thin.
 * Model frame: x starboard, y up (0 the waterline), bow towards −z.
 */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Navy grey paint, matt enough to take little of the sky's mirror (src/gull/view/finish.ts), with her plates and her wear in it (cruiserWear.ts). */
const PAINT = shared(hullPaint({ roughness: 0.8, metalness: 0.05 }));
/** (strakes) The far model's: the same grey, plain. */
const FAR_PAINT = shared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.05 }));

const C = {
  grey: 0x58636a,
  greyDark: 0x434c52,
  greyLight: 0x6c777e,
  deck: 0x6a3b30,
  deckWorn: 0x5a3229,
  boot: 0x191a1b,
  under: 0x6b2622,
  black: 0x16171a,
  glass: 0x1b2730,
  canvas: 0x8a8872,
  brass: 0xb9963e,
  rust: 0x6a4030,
  white: 0xdedcd2,
  red: 0xb3261e,
};

/**
 * Gull Britannia: (craft) the deck's plating: seams across every 3.2 m and fore and aft at 2.6 m and 5.2 m out, a
 * darker line a hand wide just over the deck, on the forecastle and the quarterdeck (drawing only).
 */
function deckSeams(kit: Kit): void {
  const pos: number[] = [];
  const up = V(0, 1, 0);
  const w = 0.05;
  const y = (z: number) => (z < BREAK_Z ? deckAt(Math.min(z, BREAK_Z - 1e-6)) : QUARTER_Y) + 0.03;
  for (let z = -98; z < 103; z += 3.2) {
    if (Math.abs(z - BREAK_Z) < 0.6) continue;
    const h = deckHalfAt(z) - 0.25;
    if (h < 0.5) continue;
    quad(pos, V(-h, y(z), z - w), V(h, y(z), z - w), V(h, y(z), z + w), V(-h, y(z), z + w), up);
  }
  for (const x of [2.6, 5.2]) {
    for (const s of [-1, 1]) {
      for (let z = -96; z < 102; z += 2) {
        const z1 = z + 2;
        if (z < BREAK_Z && z1 > BREAK_Z) continue;
        if (deckHalfAt(z) < x + 0.4 || deckHalfAt(z1) < x + 0.4) continue;
        const xa = s * x;
        quad(pos, V(xa - w, y(z), z), V(xa + w, y(z), z), V(xa + w, y(z1), z1), V(xa - w, y(z1), z1), up);
      }
    }
  }
  kit.add(geometryOf(pos), PAINT, C.deckWorn);
}

/** A flat quad a→b→c→d, wound so that it faces the way `out` points. */
function quad(pos: number[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, out: THREE.Vector3): void {
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a));
  const pts = n.dot(out) >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
  for (const p of pts) pos.push(p.x, p.y, p.z);
}

function geometryOf(pos: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A block with eight corners: the bottom's four (going round) and the top's four over them; every face turned outwards. */
function block(bottom: THREE.Vector3[], top: THREE.Vector3[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const mid = new THREE.Vector3();
  for (const p of [...bottom, ...top]) mid.addScaledVector(p, 1 / 8);
  const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    const fm = new THREE.Vector3().add(a).add(b).add(c).add(d).multiplyScalar(0.25);
    quad(pos, a, b, c, d, fm.sub(mid));
  };
  face(bottom[0]!, bottom[1]!, bottom[2]!, bottom[3]!);
  face(top[0]!, top[1]!, top[2]!, top[3]!);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(bottom[i]!, bottom[j]!, top[j]!, top[i]!);
  }
  return geometryOf(pos);
}

/** The stations the hull is lofted through: the deck edge's own, and (near) one every 5 m between. */
function stations(z0: number, z1: number, fine: boolean): number[] {
  const set = new Set<number>([z0, z1]);
  for (const [z] of DECK_EDGE) if (z > z0 && z < z1) set.add(z);
  if (fine) for (let z = Math.ceil(z0 / 5) * 5; z < z1; z += 5) if (z > z0) set.add(z);
  return [...set].sort((a, b) => a - b);
}

/** How far the bow has narrowed and raked at the waterline (0 abaft z −35, 1 at the stem), and the stern likewise. */
const bowT = (z: number) => Math.max(0, Math.min(1, (-35 - z) / 70));
const sternT = (z: number) => Math.max(0, Math.min(1, (z - 88) / 17));
/** The waterline under the deck edge's point at z: its half-breadth and where it is along her. */
function waterline(z: number): { half: number; z: number } {
  const b = bowT(z);
  const s = sternT(z);
  return { half: deckHalfAt(z) * (1 - 0.42 * b * b) * (1 - 0.3 * s * s), z: z + 3.6 * b * b - 1.6 * s * s };
}

const BOOT_TOP = 0.5;
const KEEL = -1.2;

/**
 * The shell from below the water to the deck edge, the decks and the bulkhead at the break. Returns how many vertices are
 * plating and how many the stem's and stern's faces: the first of the mesh, in that order (cruiserWear.ts `hullAttribute`).
 */
function hullInto(kit: Kit, fine = true): { shell: number; ends: number } {
  const side: number[] = [];
  const boot: number[] = [];
  const under: number[] = [];
  const deck: number[] = [];
  // A point of the shell at height h, between the waterline and the deck edge.
  const at = (w: { half: number; z: number }, half: number, z: number, deckY: number, h: number, s: number): THREE.Vector3 => {
    const f = h / deckY;
    return V(s * (w.half + (half - w.half) * f), h, w.z + (z - w.z) * f);
  };
  const run = (zs: number[], y: (z: number) => number) => {
    for (let i = 1; i < zs.length; i++) {
      const za = zs[i - 1]!;
      const zb = zs[i]!;
      const wa = waterline(za);
      const wb = waterline(zb);
      const ha = deckHalfAt(za);
      const hb = deckHalfAt(zb);
      for (const s of [-1, 1]) {
        const out = V(s, 0.15, 0);
        // The boot topping, then the topsides to the deck's edge.
        quad(under, V(s * wa.half * 0.96, KEEL, wa.z), V(s * wb.half * 0.96, KEEL, wb.z), V(s * wb.half, 0, wb.z), V(s * wa.half, 0, wa.z), out);
        const ba = at(wa, ha, za, y(za), BOOT_TOP, s);
        const bb = at(wb, hb, zb, y(zb), BOOT_TOP, s);
        quad(boot, V(s * wa.half, 0, wa.z), V(s * wb.half, 0, wb.z), bb, ba, out);
        quad(side, ba, bb, V(s * hb, y(zb), zb), V(s * ha, y(za), za), out);
      }
      quad(deck, V(-ha, y(za), za), V(ha, y(za), za), V(hb, y(zb), zb), V(-hb, y(zb), zb), V(0, 1, 0));
    }
  };
  run(stations(-HALF_LENGTH, BREAK_Z, fine), (z) => deckAt(Math.min(z, BREAK_Z - 1e-6)));
  run(stations(BREAK_Z, HALF_LENGTH, fine), () => QUARTER_Y);
  // (strakes) The stem's narrow face and the stern's, cut where the plating beside them is (at the keel, the water, the boot
  // topping and the deck): one straight board from keel to deck stood clear of the shell, with the sky between the two.
  const ends: number[] = [];
  const toe: number[] = [];
  for (const z of [-HALF_LENGTH, HALF_LENGTH]) {
    const w = waterline(z);
    const half = deckHalfAt(z);
    const d = deckAt(z);
    const out = V(0, 0, Math.sign(z));
    const low = [V(-w.half * 0.96, KEEL, w.z), V(w.half * 0.96, KEEL, w.z)] as const;
    const water = [V(-w.half, 0, w.z), V(w.half, 0, w.z)] as const;
    const band = [at(w, half, z, d, BOOT_TOP, -1), at(w, half, z, d, BOOT_TOP, 1)] as const;
    quad(under, low[0], low[1], water[1], water[0], out);
    quad(toe, water[0], water[1], band[1], band[0], out);
    quad(ends, band[0], band[1], V(half, d, z), V(-half, d, z), out);
  }
  kit.add(geometryOf(side), PAINT, C.grey);
  kit.add(geometryOf(boot), PAINT, C.boot);
  kit.add(geometryOf(ends), PAINT, C.grey);
  kit.add(geometryOf(toe), PAINT, C.boot);
  kit.add(geometryOf(under), PAINT, C.under);
  kit.add(geometryOf(deck), PAINT, C.deck);
  // The bulkhead where the forecastle steps down to the quarterdeck.
  const bulkhead: number[] = [];
  const hb = deckHalfAt(BREAK_Z);
  quad(bulkhead, V(-hb, QUARTER_Y, BREAK_Z), V(hb, QUARTER_Y, BREAK_Z), V(hb, FOCSLE_Y, BREAK_Z), V(-hb, FOCSLE_Y, BREAK_Z), V(0, 0, 1));
  kit.add(geometryOf(bulkhead), PAINT, C.grey);
  return { shell: (side.length + boot.length) / 3, ends: (ends.length + toe.length) / 3 };
}

/** A point on the shell's outside at (z, height y), one side (+1 starboard), and the way the shell faces there. */
function shell(z: number, y: number, s: number): { p: THREE.Vector3; yaw: number; tilt: number } {
  const w = waterline(z);
  const d = deckAt(z);
  const f = Math.max(0, Math.min(1, y / d));
  const half = w.half + (deckHalfAt(z) - w.half) * f;
  const dz = 1;
  const wa = waterline(z - dz);
  const wb = waterline(z + dz);
  const fa = wa.half + (deckHalfAt(z - dz) - wa.half) * f;
  const fb = wb.half + (deckHalfAt(z + dz) - wb.half) * f;
  // The shell's plane turns by this much from fore-and-aft where it narrows.
  const turn = Math.atan2(fb - fa, 2 * dz);
  // …and leans outwards by this much as it rises (the flare).
  const tilt = Math.atan2(deckHalfAt(z) - w.half, d);
  return { p: V(s * half, y, w.z + (z - w.z) * f), yaw: s > 0 ? Math.PI / 2 + turn : -Math.PI / 2 - turn, tilt };
}

/**
 * Gull Britannia: (ships2) a painted field laid on the shell as it is drawn: `width` along her about z, `height` tall about
 * y, in four courses up the flare and cut where the plating turns (every 5 m), 4 cm off it. A flat board set to the
 * shell's lean stood 13 cm off it at the number's ends and 21 cm at the name's.
 */
function onShell(z: number, y: number, width: number, height: number, s: number): THREE.BufferGeometry {
  const zs = stations(-HALF_LENGTH, HALF_LENGTH, true);
  /** The plating's two triangles between a pair of stations, as `hullInto` cuts them: [half-breadth, height, z]. */
  type P = readonly [number, number, number];
  const tris: [P, P, P][] = [];
  for (let i = 1; i < zs.length; i++) {
    const [low, top] = [0, 1].map((k) => [zs[i - 1]!, zs[i]!].map((sz): P => {
      const w = waterline(sz);
      const d = deckAt(sz);
      const f = k ? 1 : BOOT_TOP / d;
      return [w.half + (deckHalfAt(sz) - w.half) * f, d * f, w.z + (sz - w.z) * f];
    })) as [[P, P], [P, P]];
    tris.push([low[0], low[1], top[1]], [low[0], top[1], top[0]]);
  }
  /** Her half-breadth at a place on her side. */
  const x = (pz: number, h: number): number => {
    for (const [a, b, c] of tris) {
      const d = (b[1] - c[1]) * (a[2] - c[2]) + (c[2] - b[2]) * (a[1] - c[1]);
      const u = ((b[1] - c[1]) * (pz - c[2]) + (c[2] - b[2]) * (h - c[1])) / d;
      const v = ((c[1] - a[1]) * (pz - c[2]) + (a[2] - c[2]) * (h - c[1])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return u * a[0] + v * b[0] + (1 - u - v) * c[0];
    }
    return deckHalfAt(pz);
  };
  const g = new THREE.PlaneGeometry(width, height, Math.ceil(width / 0.4), 4);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    // Left to right as read: towards the bow (−z) to starboard, aft to port.
    const pz = z - s * p.getX(i);
    const h = y + p.getY(i);
    p.setXYZ(i, s * (x(pz, h) + 0.04), h, pz);
  }
  g.computeVertexNormals();
  return g;
}

const box = (kit: Kit, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, colour: number) => kit.box(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), PAINT, colour, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const drum = (kit: Kit, x: number, z: number, r: number, y0: number, y1: number, colour: number, seg = 14, rTop = r) => kit.add(new THREE.CylinderGeometry(rTop, r, y1 - y0, seg), PAINT, colour, place(x, (y0 + y1) / 2, z));
const rod = (kit: Kit, a: THREE.Vector3, b: THREE.Vector3, r: number, colour: number, seg = 5) => kit.rod(a, b, r, PAINT, colour, seg);
/** An open-topped tub or trunk: its wall seen from outside and from inside. */
function tube(kit: Kit, x: number, z: number, r: number, y0: number, y1: number, outside: number, inside: number, seg = 12): void {
  kit.add(new THREE.CylinderGeometry(r, r, y1 - y0, seg, 1, true), PAINT, outside, place(x, (y0 + y1) / 2, z));
  const inner = new THREE.CylinderGeometry(r - 0.04, r - 0.04, y1 - y0, seg, 1, true).toNonIndexed();
  inner.scale(-1, 1, 1);
  inner.deleteAttribute('normal');
  inner.deleteAttribute('uv');
  inner.computeVertexNormals();
  kit.add(inner, PAINT, inside, place(x, (y0 + y1) / 2, z));
}

/** A triple turret: its barbette, a gunhouse with a sloped face, three barrels with their blast bags, the rangefinder's ears. */
function turretInto(kit: Kit, t: Turret): void {
  const T = TURRET;
  drum(kit, 0, t.z, T.barbette, t.foot, t.floor, C.greyDark, 20);
  const d = t.dir;
  const zFace = t.z + d * T.face;
  const zBack = t.z - d * T.back;
  const y0 = t.floor;
  const y1 = t.floor + T.height;
  const w = T.halfWidth;
  // The face slopes back to the roof, and the sides draw in a little towards the face.
  const bottom = [V(-w + 0.5, y0, zFace), V(w - 0.5, y0, zFace), V(w, y0, zBack), V(-w, y0, zBack)];
  const top = [V(-w + 0.9, y1, zFace - d * 1.5), V(w - 0.9, y1, zFace - d * 1.5), V(w - 0.3, y1, zBack + d * 0.4), V(-w + 0.3, y1, zBack + d * 0.4)];
  kit.add(block(bottom, top), PAINT, C.grey);
  const by = t.floor + T.barrelY;
  for (const k of [-1, 0, 1]) {
    const x = k * T.spacing;
    kit.rod(V(x, by, zFace - d * 0.6), V(x, by, zFace + d * T.barrel), 0.13, PAINT, C.greyDark, 8);
    kit.rod(V(x, by, zFace - d * 0.2), V(x, by, zFace + d * 1.3), 0.3, PAINT, C.canvas, 8);
    kit.rod(V(x, by, zFace + d * (T.barrel - 0.25)), V(x, by, zFace + d * T.barrel), 0.16, PAINT, C.black, 8);
  }
  // The rangefinder's ears at the back of the roof, and a hatch.
  box(kit, -w - 0.35, w + 0.35, zBack + d * 1.2 - 0.3, zBack + d * 1.2 + 0.3, y1 - 0.75, y1 - 0.2, C.greyDark);
  box(kit, -0.5, 0.5, t.z - 0.5, t.z + 0.5, y1, y1 + 0.12, C.greyDark);
}

/** A funnel: its casing, the uptake as a raked oval in two lifts, the black top, a steam pipe up its after side. */
function funnelInto(kit: Kit, z: number, top: number): void {
  const F = FUNNEL;
  box(kit, -F.casingX, F.casingX, z - F.casingHalf, z + F.casingHalf, SHELTER_Y, F.casingTop, C.grey);
  const oval = (y0: number, y1: number, zMid0: number, zMid1: number, colour: number, grow = 0) => {
    const g = new THREE.CylinderGeometry(1, 1, y1 - y0, 18, 1);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const f = (p.getY(i) + (y1 - y0) / 2) / (y1 - y0);
      p.setXYZ(i, p.getX(i) * (F.x + grow), p.getY(i), p.getZ(i) * (F.half + grow) + (zMid0 + (zMid1 - zMid0) * f - z));
    }
    g.computeVertexNormals();
    kit.add(g, PAINT, colour, place(0, (y0 + y1) / 2, z));
  };
  const rakeAt = (y: number) => z + (F.rake * (y - F.casingTop)) / (top - F.casingTop);
  oval(F.casingTop, top - F.cap, rakeAt(F.casingTop), rakeAt(top - F.cap), C.grey);
  oval(top - F.cap, top, rakeAt(top - F.cap), rakeAt(top), C.black, 0.06);
  rod(kit, V(0.5, F.casingTop, rakeAt(F.casingTop) + F.half + 0.15), V(0.5, top + 0.4, rakeAt(top) + F.half + 0.15), 0.12, C.greyDark, 6);
  rod(kit, V(-0.5, F.casingTop, rakeAt(F.casingTop) + F.half + 0.15), V(-0.5, top - 1, rakeAt(top - 1) + F.half + 0.15), 0.09, C.greyDark, 6);
  // A siren on the fore side, and the band of the casing's gratings.
  box(kit, -F.casingX - 0.02, F.casingX + 0.02, z - F.casingHalf + 0.6, z + F.casingHalf - 0.6, F.casingTop - 0.9, F.casingTop - 0.5, C.greyDark);
}

/** A director: a drum with a rangefinder's arms through it and a small radar dish on its roof. */
function directorInto(kit: Kit, z: number, r: number, y0: number, y1: number, arms: number): void {
  drum(kit, 0, z, r, y0, y1, C.grey, 16);
  box(kit, -arms, arms, z - 0.4, z + 0.4, y1 - 1.7, y1 - 0.9, C.greyDark);
  for (const s of [-1, 1]) box(kit, s * arms - 0.25, s * arms + 0.25, z - 0.5, z + 0.5, y1 - 1.8, y1 - 0.8, C.black);
  kit.add(new THREE.SphereGeometry(1.1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2.4).rotateX(-Math.PI / 2), PAINT, C.greyLight, place(0, y1 + 1.0, z - 0.2));
  rod(kit, V(0, y1, z), V(0, y1 + 1.0, z), 0.12, C.greyDark);
}

/** A lattice radar aerial: a thin frame, tilted back a little, on a short post. */
function aerial(kit: Kit, y: number, z: number, width: number, height: number): void {
  // (airnavy) Its frame, open: it was a solid plate. The lattice in it is drawn near to (cruiserGear.ts).
  for (const f of [0, 0.34, 0.67, 1]) rod(kit, V(-width / 2, y + 0.4 + f * height, z - 0.24 + f * 0.3), V(width / 2, y + 0.4 + f * height, z - 0.24 + f * 0.3), 0.05, C.greyDark, 4);
  for (const f of [-0.5, -0.25, 0, 0.25, 0.5]) rod(kit, V(f * width, y + 0.4, z - 0.24), V(f * width, y + 0.4 + height, z + 0.06), 0.04, C.black, 4);
  rod(kit, V(0, y, z), V(0, y + 0.5, z), 0.1, C.greyDark);
}

/** The guard rails along a run of deck edge: two wires on stanchions. */
function rails(kit: Kit, pts: THREE.Vector3[], every = 2): void {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    rod(kit, V(a.x, a.y + 1.0, a.z), V(b.x, b.y + 1.0, b.z), 0.025, C.greyLight, 4);
    rod(kit, V(a.x, a.y + 0.5, a.z), V(b.x, b.y + 0.5, b.z), 0.02, C.greyLight, 4);
    if (i % every === 0 || i === 1) rod(kit, a, V(a.x, a.y + 1.0, a.z), 0.03, C.greyLight, 4);
  }
  const l = pts[pts.length - 1]!;
  rod(kit, l, V(l.x, l.y + 1.0, l.z), 0.03, C.greyLight, 4);
}

/** A red star, `r` m to its points, facing +z until `m` turns it. */
function star(r: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const pt = (i: number) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.4;
    return [Math.cos(a) * rr, Math.sin(a) * rr, 0] as const;
  };
  for (let i = 0; i < 10; i++) pos.push(0, 0, 0, ...pt(i), ...pt(i + 1));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Beyond this far from the eye (m) she is drawn plain (`farModel`): from the town she is 1.5 km and more away. */
export const CRUISER_FAR_M = 900;
/** (airnavy) Within this of her middle her fine gear is drawn too (cruiserGear.ts): she is 105 m from it to either end. */
export const CRUISER_GEAR_M = 165;

/**
 * Her far model: the hull lofted through the deck edge's own stations and every solid part of her plan as a plain box
 * or drum (some 2,500 triangles for the near model's 17,600). No rails, aerials, scuttles or lettering.
 */
function farModel(): THREE.Object3D {
  const kit = new Kit();
  hullInto(kit, false);
  for (const q of cruiserParts()) {
    if (q.what === 'hull' || q.what === 'capstan' || q.what === 'galley ventilator' || q.what.endsWith('staff')) continue;
    const colour = q.what === 'boat' ? C.greyLight : /barbette|ring|platform|rangefinder|mast|crane/.test(q.what) ? C.greyDark : C.grey;
    if (q.kind === 'box') box(kit, q.x0, q.x1, q.z0, q.z1, q.y0, q.y1, colour);
    else drum(kit, q.x, q.z, Math.max(q.r, 0.3), q.y0, q.y1, colour, q.r < 1 ? 5 : 8);
  }
  // The funnels' black tops.
  for (const f of FUNNELS) box(kit, -FUNNEL.x + 0.05, FUNNEL.x - 0.05, f.z - FUNNEL.half + FUNNEL.rake - 0.05, f.z + FUNNEL.half + FUNNEL.rake + 0.05, f.top - FUNNEL.cap, f.top + 0.02, C.black);
  // (strakes) Too far to see a plate: plain paint, and what it cost before (D701).
  const far = kit.build('cruiser-far');
  far.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material === PAINT) o.material = FAR_PAINT;
  });
  return far;
}

/**
 * The cruiser, built once: one painted mesh near and a plainer one far (a THREE.LOD, which the renderer switches by
 * the eye's distance), her number and name, and her ensign and jack on pivots the wind turns.
 */
export function cruiser1967(): THREE.Group {
  const g = new THREE.Group();
  const near = new THREE.Group();
  const kit = new Kit();
  // (airnavy) What her gear is painted with (cruiserGear.ts): her own grey, so that it goes in her one mesh.
  kit.paint = PAINT;
  const hull = hullInto(kit);
  const D = FOCSLE_Y;

  // ---- the superstructure
  box(kit, -DECKHOUSE.x, DECKHOUSE.x, DECKHOUSE.z0, DECKHOUSE.z1, D, SHELTER_Y, C.grey);
  box(kit, -DECKHOUSE.x - 0.02, DECKHOUSE.x + 0.02, DECKHOUSE.z0 + 0.5, DECKHOUSE.z1 - 0.5, SHELTER_Y - 0.06, SHELTER_Y + 0.02, C.deckWorn);
  // Doors and scuttles along the deckhouse's sides.
  for (const s of [-1, 1]) {
    for (let z = DECKHOUSE.z0 + 4; z < DECKHOUSE.z1 - 2; z += 9) box(kit, s * (DECKHOUSE.x + 0.03) - 0.03, s * (DECKHOUSE.x + 0.03) + 0.03, z - 0.4, z + 0.4, D + 0.15, D + 2.0, C.greyDark);
    for (let z = DECKHOUSE.z0 + 2.5; z < DECKHOUSE.z1 - 2; z += 3) kit.add(new THREE.CircleGeometry(0.17, 6).rotateY((s * Math.PI) / 2), PAINT, C.glass, place(s * (DECKHOUSE.x + 0.03), D + 1.65, z));
  }
  const B = BRIDGE;
  box(kit, -B.tier2.x, B.tier2.x, B.tier2.z0, B.tier2.z1, SHELTER_Y, TIER2_Y, C.grey);
  box(kit, -B.tier3.x, B.tier3.x, B.tier3.z0, B.tier3.z1, TIER2_Y, B.tier3.top, C.grey);
  // The pilot house's windows: a dark band round its front and sides.
  box(kit, -B.tier3.x - 0.03, B.tier3.x + 0.03, B.tier3.z0 - 0.03, B.tier3.z0 + 5.5, B.tier3.top - 1.25, B.tier3.top - 0.5, C.glass);
  box(kit, -B.tier2.x + 0.6, B.tier2.x - 0.6, B.tier2.z0 - 0.03, B.tier2.z0 + 0.03, SHELTER_Y + 1.3, SHELTER_Y + 1.9, C.glass);
  // The bridge wings' bulwark and the signal lamps on them.
  for (const s of [-1, 1]) {
    box(kit, s * B.tier2.x - 0.05, s * B.tier2.x + 0.05, B.tier2.z0, B.tier2.z1, TIER2_Y, TIER2_Y + 1.05, C.grey);
    drum(kit, s * (B.tier2.x - 0.7), B.tier2.z0 + 2, 0.28, TIER2_Y + 1.0, TIER2_Y + 1.5, C.greyDark, 8);
    rod(kit, V(s * (B.tier2.x - 0.7), TIER2_Y, B.tier2.z0 + 2), V(s * (B.tier2.x - 0.7), TIER2_Y + 1.0, B.tier2.z0 + 2), 0.06, C.greyDark);
  }
  box(kit, -B.tier2.x, B.tier2.x, B.tier2.z0 - 0.05, B.tier2.z0 + 0.05, TIER2_Y, TIER2_Y + 1.05, C.grey);
  drum(kit, 0, B.conning.z, B.conning.r, B.tier3.top, B.conning.top, C.grey, 18);
  kit.add(new THREE.CylinderGeometry(B.conning.r + 0.03, B.conning.r + 0.03, 0.22, 18, 1, true), PAINT, C.black, place(0, B.conning.top - 0.75, B.conning.z));
  // The tower mast, every round platform (the open bridge, the tower's, the director's, the masts'), the main director.
  drum(kit, 0, B.tower.z, B.tower.r, B.conning.top, B.tower.top, C.grey, 14);
  for (const q of PLATFORMS) drum(kit, 0, q.z, q.r, q.top - PLATFORM_THICK, q.top, C.greyDark, 16);
  directorInto(kit, B.director.z, B.director.r, B.tower.top, B.director.top, B.director.arms);
  // The foremast: a pole with struts to the tower, a yard, and the air-warning aerial at its head.
  rod(kit, V(0, B.tier3.top, B.mast.z), V(0, B.mast.top, B.mast.z), B.mast.r, C.greyDark, 8);
  for (const s of [-1, 1]) rod(kit, V(s * 1.2, B.tower.top - 0.2, B.tower.z + 0.6), V(0, 33.5, B.mast.z), 0.1, C.greyDark);
  rod(kit, V(-5.5, 34, B.mast.z), V(5.5, 34, B.mast.z), 0.07, C.greyDark);
  aerial(kit, 35.4, B.mast.z, 6.4, 1.7);
  aerial(kit, 30.35, B.mast.z - 0.2, 3.2, 1.2);
  rod(kit, V(0, B.mast.top, B.mast.z), V(0, B.mast.top + 2.2, B.mast.z), 0.04, C.black, 4);

  for (const f of FUNNELS) funnelInto(kit, f.z, f.top);

  // The boats between the funnels under their covers, on cradles; the cranes with their jibs.
  for (const b of BOATS) {
    const xm = (b.x0 + b.x1) / 2;
    const hw = (b.x1 - b.x0) / 2;
    const bottom = [V(xm - hw * 0.35, b.y0, b.z0 + 0.9), V(xm + hw * 0.35, b.y0, b.z0 + 0.9), V(xm + hw * 0.7, b.y0, b.z1), V(xm - hw * 0.7, b.y0, b.z1)];
    const top = [V(xm - hw * 0.3, b.y1 - 0.4, b.z0), V(xm + hw * 0.3, b.y1 - 0.4, b.z0), V(xm + hw, b.y1 - 0.4, b.z1), V(xm - hw, b.y1 - 0.4, b.z1)];
    kit.add(block(bottom, top), PAINT, C.greyLight);
    box(kit, b.x0 + 0.2, b.x1 - 0.2, b.z0 + 2.6, b.z1 - 0.2, b.y1 - 0.4, b.y1, C.canvas);
    for (const z of [b.z0 + 3, b.z1 - 2.5]) box(kit, b.x0, b.x1, z - 0.15, z + 0.15, SHELTER_Y, b.y0 + 0.25, C.greyDark);
  }
  for (const c of CRANES) {
    const s = Math.sign(c.x);
    drum(kit, c.x, c.z, c.r, SHELTER_Y, c.top, C.greyDark, 8);
    rod(kit, V(c.x, c.top - 0.6, c.z), V(c.x - s * 1.2, c.top - 2.2, c.z - 9), 0.14, C.greyDark, 6);
    rod(kit, V(c.x, c.top, c.z), V(c.x - s * 1.2, c.top - 2.2, c.z - 9), 0.03, C.black, 4);
  }
  // The galley's ventilator: an open trunk, its lid up on its hinge, and the other cowls about the funnels.
  const gv = GALLEY_VENT;
  tube(kit, gv.x, gv.z, gv.r, SHELTER_Y, gv.top, C.greyLight, C.black);
  kit.add(new THREE.CylinderGeometry(gv.r - 0.06, gv.r - 0.06, 0.05, 12), PAINT, C.black, place(gv.x, gv.top - 0.35, gv.z));
  kit.add(new THREE.CylinderGeometry(gv.r + 0.05, gv.r + 0.05, 0.06, 12), PAINT, C.greyDark, place(gv.x - gv.r - 0.28, gv.top + 0.35, gv.z, 0, 0, 1.25));
  kit.add(new THREE.TorusGeometry(gv.r, 0.045, 5, 12).rotateX(Math.PI / 2), PAINT, C.brass, place(gv.x, gv.top, gv.z));
  for (const [x, z, h] of [[2.9, 20.4, 1.7], [-3.4, -10.5, 1.6], [3.4, -10.5, 1.6], [-3.2, 6.0, 1.3], [0, -25.5, 1.5]] as const) {
    drum(kit, x, z, 0.32, SHELTER_Y, SHELTER_Y + h, C.grey, 8);
    kit.add(new THREE.SphereGeometry(0.5, 8, 6, 0, Math.PI * 2, 0, Math.PI / 1.7), PAINT, C.grey, place(x, SHELTER_Y + h, z - 0.1, 0, -0.9));
  }

  // The mainmast: a pole on a tripod, a platform, the surface-search aerial.
  const M = MAINMAST;
  rod(kit, V(0, SHELTER_Y, M.z), V(0, M.top, M.z), M.r, C.greyDark, 8);
  for (const s of [-1, 1]) rod(kit, V(s * 3.0, SHELTER_Y, M.z + 4.2), V(0, 27, M.z), 0.2, C.greyDark, 6);
  aerial(kit, 27, M.z + 0.2, 4.6, 1.5);
  rod(kit, V(-4.2, 31, M.z), V(4.2, 31, M.z), 0.06, C.greyDark);
  drum(kit, 0, M.z, 0.5, M.top - 0.5, M.top, C.black, 8);
  const A = AFTER;
  box(kit, -A.tier2.x, A.tier2.x, A.tier2.z0, A.tier2.z1, SHELTER_Y, TIER2_Y, C.grey);
  drum(kit, 0, A.pedestal.z, A.pedestal.r, TIER2_Y, A.pedestal.top, C.grey, 14);
  directorInto(kit, A.director.z, A.director.r, A.pedestal.top, A.director.top, A.director.arms);

  // ---- the guns
  for (const t of TURRETS) turretInto(kit, t);
  for (const m of MOUNTS_100) {
    const y0 = D + MOUNT100.ringH;
    const y1 = y0 + MOUNT100.height;
    drum(kit, m.x, m.z, MOUNT100.ring, D, y0, C.greyDark, 14);
    const w = MOUNT100.halfWidth;
    const l = MOUNT100.halfLength;
    const f = m.z + m.dir * l;
    const bk = m.z - m.dir * l;
    kit.add(block([V(m.x - w, y0, f), V(m.x + w, y0, f), V(m.x + w, y0, bk), V(m.x - w, y0, bk)], [V(m.x - w + 0.5, y1, f - m.dir * 1.0), V(m.x + w - 0.5, y1, f - m.dir * 1.0), V(m.x + w - 0.3, y1, bk), V(m.x - w + 0.3, y1, bk)]), PAINT, C.grey);
    for (const k of [-0.55, 0.55]) {
      kit.rod(V(m.x + k, y0 + 1.15, f - m.dir * 0.4), V(m.x + k, y0 + 1.6, f + m.dir * MOUNT100.barrel), 0.11, PAINT, C.black, 6);
      kit.rod(V(m.x + k, y0 + 1.15, f - m.dir * 0.2), V(m.x + k, y0 + 1.25, f + m.dir * 0.9), 0.2, PAINT, C.canvas, 6);
    }
  }
  for (const m of MOUNTS_37) {
    const P = MOUNT37;
    if (m.platform) {
      const s = Math.sign(m.x);
      box(kit, s * P.platformIn, s * P.platformOut, m.z - P.platformHalf, m.z + P.platformHalf, m.y - P.platformThick, m.y, C.greyDark);
      // Two stanchions under its outer edge, down to the deck.
      for (const dz of [-1.6, 1.6]) rod(kit, V(s * (P.platformOut - 0.25), D, m.z + dz), V(s * (P.platformOut - 0.25), m.y - P.platformThick, m.z + dz), 0.07, C.greyDark);
    }
    tube(kit, m.x, m.z, P.tub, m.y, m.y + P.tubH, C.grey, C.greyDark);
    drum(kit, m.x, m.z, P.tub - 0.05, m.y, m.y + 0.06, C.deckWorn, 12);
    // The twin mount: a cradle and two barrels, trained outboard and up.
    const s = Math.sign(m.x);
    box(kit, m.x - 0.45, m.x + 0.45, m.z - 0.5, m.z + 0.5, m.y + 0.06, m.y + 1.0, C.greyDark);
    for (const k of [-0.22, 0.22]) rod(kit, V(m.x, m.y + 1.0, m.z + k), V(m.x + s * 2.3, m.y + 2.0, m.z + k), 0.06, C.black, 5);
  }
  for (const d of SIDE_DIRECTORS) {
    drum(kit, d.x, d.z, SIDE_DIRECTOR.r, D, SIDE_DIRECTOR.top, C.grey, 12);
    kit.add(new THREE.SphereGeometry(SIDE_DIRECTOR.head, 12, 8).scale(1, (SIDE_DIRECTOR.headTop - SIDE_DIRECTOR.top) / (2 * SIDE_DIRECTOR.head), 1), PAINT, C.greyLight, place(d.x, (SIDE_DIRECTOR.top + SIDE_DIRECTOR.headTop) / 2, d.z));
  }

  // ---- the forecastle and the quarterdeck
  const bw = BREAKWATER;
  // A shallow V, its point forward: each wing swept aft by `sweep`, the two about the solid's line.
  const wing = bw.half / Math.cos(bw.sweep);
  for (const s of [-1, 1]) kit.add(new THREE.BoxGeometry(wing, bw.height, 0.12), PAINT, C.grey, place((s * bw.half) / 2, deckAt(bw.z) + bw.height / 2, bw.z, -s * bw.sweep));
  // Gull Britannia: (craft) the breakwater's brackets on its after face, the deck's plating seams, the cables' links:
  // drawing only (her solid shape is her plan's, src/gull/game/cruiser.ts).
  for (const s of [-1, 1]) {
    for (let t = 0.6; t < bw.half / Math.cos(bw.sweep) - 0.2; t += 1.3) {
      const x = s * t * Math.cos(bw.sweep);
      const z = bw.z + t * Math.sin(bw.sweep) + 0.3;
      kit.add(new THREE.BoxGeometry(0.07, bw.height * 0.8, 0.45), PAINT, C.grey, place(x, deckAt(z) + bw.height * 0.4, z, -s * bw.sweep));
    }
  }
  deckSeams(kit);
  for (const s of [-1, 1]) {
    const a = V(s * 2.2, deckAt(-89) + 0.12, -89);
    const b = V(s * 2.6, deckAt(-98) + 0.12, -98);
    const n = Math.round(a.distanceTo(b) / 0.34);
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    for (let k = 0; k <= n; k++) {
      const p = a.clone().lerp(b, k / n);
      const flat = k % 2 === 0;
      kit.add(new THREE.BoxGeometry(flat ? 0.3 : 0.07, flat ? 0.07 : 0.3, 0.42), PAINT, C.black, place(p.x, p.y + (flat ? 0.04 : 0.12), p.z, yaw));
    }
  }
  for (const c of CAPSTANS) {
    drum(kit, c.x, c.z, c.r, deckAt(c.z), deckAt(c.z) + c.h, C.greyDark, 10, c.r * 0.7);
    drum(kit, c.x, c.z, c.r * 0.9, deckAt(c.z) + c.h, deckAt(c.z) + c.h + 0.1, C.black, 10);
  }
  // The anchor cables along the forecastle, the anchors in their hawse pipes and the stem's star.
  for (const s of [-1, 1]) {
    rod(kit, V(s * 2.2, deckAt(-89) + 0.15, -89), V(s * 2.6, deckAt(-98) + 0.15, -98), 0.11, C.black, 5);
    const h = shell(WEAR.hawse, deckAt(WEAR.hawse) - 2.3, s);
    // (strakes) The pipe's mouth; its bolster and the anchor in it are her gear's (cruiserGear.ts).
    kit.add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16).rotateX(Math.PI / 2), PAINT, C.black, place(h.p.x, h.p.y, h.p.z, h.yaw, h.tilt).multiply(place(0, 0.6, 0.02)));
    const st = shell(-100.5, deckAt(-100.5) - 1.4, s);
    kit.add(star(0.85), PAINT, C.red, place(st.p.x + s * 0.05, st.p.y, st.p.z, st.yaw, st.tilt));
  }
  // (strakes) Her scuttles, her scuppers and the rust under them are in her paint (cruiserWear.ts).
  // The guard rails round both decks, and down the break's ladders.
  for (const s of [-1, 1]) {
    const fo: THREE.Vector3[] = [];
    for (let z = -103; z <= BREAK_Z; z += 5) fo.push(V(s * (deckHalfAt(z) - 0.12), deckAt(Math.min(z, BREAK_Z - 0.01)), z));
    fo.push(V(s * (deckHalfAt(BREAK_Z) - 0.12), FOCSLE_Y, BREAK_Z));
    rails(kit, fo);
    const qd: THREE.Vector3[] = [];
    for (let z = BREAK_Z; z <= 104; z += 5) qd.push(V(s * (deckHalfAt(z) - 0.12), QUARTER_Y, z));
    qd.push(V(s * (deckHalfAt(104.6) - 0.12), QUARTER_Y, 104.6));
    rails(kit, qd);
    // The ladder from the forecastle deck down to the quarterdeck.
    kit.add(new THREE.BoxGeometry(0.9, 0.08, 3.4), PAINT, C.greyDark, place(s * 8.3, (FOCSLE_Y + QUARTER_Y) / 2, BREAK_Z + 1.4, 0, Math.atan2(FOCSLE_Y - QUARTER_Y, 2.6)));
    // The shelter deck's rails.
    const sd: THREE.Vector3[] = [];
    for (let z = DECKHOUSE.z0; z <= DECKHOUSE.z1; z += 7) sd.push(V(s * (DECKHOUSE.x - 0.1), SHELTER_Y, z));
    rails(kit, sd, 1);
  }
  rails(kit, [V(-deckHalfAt(104.6) + 0.12, QUARTER_Y, 104.6), V(deckHalfAt(104.6) - 0.12, QUARTER_Y, 104.6)]);
  rails(kit, [V(-deckHalfAt(BREAK_Z) + 0.12, FOCSLE_Y, BREAK_Z), V(-9.2, FOCSLE_Y, BREAK_Z)]);
  rails(kit, [V(9.2, FOCSLE_Y, BREAK_Z), V(deckHalfAt(BREAK_Z) - 0.12, FOCSLE_Y, BREAK_Z)]);
  rails(kit, [V(-7.4, FOCSLE_Y, BREAK_Z), V(7.4, FOCSLE_Y, BREAK_Z)]);
  // The mine rails down the quarterdeck, and the accommodation ladder on the starboard quarter.
  for (const x of [-4.4, -3.2, 3.2, 4.4]) rod(kit, V(x, QUARTER_Y + 0.08, 76), V(x * 0.75, QUARTER_Y + 0.08, 104.4), 0.045, C.black, 4);
  kit.add(new THREE.BoxGeometry(0.9, 0.1, 6.6), PAINT, C.white, place(deckHalfAt(84) + 0.75, QUARTER_Y / 2 + 0.3, 84, 0, Math.atan2(QUARTER_Y - 0.7, 5.6)));
  box(kit, deckHalfAt(87.5) + 0.2, deckHalfAt(87.5) + 1.4, 87, 88.6, 0.55, 0.65, C.white);
  // The wireless aerials from the foremast's yard to the mainmast's, and the dressing line's halyards.
  for (const s of [-1, 1]) rod(kit, V(s * 5.3, 34, B.mast.z), V(s * 4.0, 31, M.z), 0.02, C.black, 3);
  rod(kit, V(0, deckAt(-103.6) + 4.2, -103.6), V(0, B.mast.top, B.mast.z), 0.015, C.black, 3);
  rod(kit, V(0, M.top, M.z), V(0, QUARTER_Y + 5.6, 104), 0.015, C.black, 3);

  // ---- the staffs, the jack and the ensign (pivots named 'ensign': Lying1967 flies them in the wind)
  for (const st of STAFFS) {
    const y = deckAt(st.z);
    rod(kit, V(0, y, st.z), V(0, y + st.h, st.z), st.r, C.white, 5);
    const tmp = new THREE.Group();
    ensign(tmp, new Kit(), 0, 0, 0, true);
    const pivot = tmp.children.find((o) => o.name === 'ensign');
    if (pivot) {
      const k = st.what === 'jackstaff' ? 2.6 : 4.4;
      pivot.scale.setScalar(k);
      pivot.position.set(0, y + st.h - 0.05, st.z);
      // The staff here is upright: the hoist lies along it.
      pivot.userData.staff = new THREE.Vector3(0, 1, 0);
      g.add(pivot);
    }
  }

  // (airnavy) Her fine gear, drawing only, near to only.
  kit.flat = true;
  kit.drawing(() => cruiserGear(kit, shell));
  const built = kit.build('cruiser');
  built.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material === PAINT) hullAttribute(o.geometry as THREE.BufferGeometry, hull.shell, hull.ends);
  });
  near.add(nearOnly(built, CRUISER_GEAR_M));

  // ---- her number on her bows, her name on her quarters (no canvas, in tests: nothing drawn)
  for (const s of [-1, 1]) {
    const num = lettering(CRUISER.pennant, 6.4, 3.0, '#e6e4da', '700 440px Arial, Helvetica, sans-serif');
    if (num) {
      num.geometry.dispose();
      num.geometry = onShell(shell(-78, deckAt(-78) - 2.6, s).p.z, deckAt(-78) - 2.6, 6.4, 3.0, s);
      near.add(num);
    }
    const name = lettering(CRUISER.cyrillic, 7.6, 0.8, '#c8a64a', '700 112px Georgia, "Times New Roman", serif');
    if (name) {
      name.geometry.dispose();
      name.geometry = onShell(shell(95, 2.9, s).p.z, 2.9, 7.6, 0.8, s);
      near.add(name);
    }
  }
  const lod = new THREE.LOD();
  lod.name = 'cruiser-lod';
  lod.addLevel(near, 0);
  lod.addLevel(farModel(), CRUISER_FAR_M, 0.05);
  g.add(lod);
  g.name = 'cruiser';
  return g;
}
