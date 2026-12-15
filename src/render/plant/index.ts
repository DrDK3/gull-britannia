import * as THREE from 'three';
import { Kit } from '../landmarks';
import {
  BACK_R,
  BOOM_MID,
  JIB_FOOT,
  JIB_HEAD,
  LEG_R,
  MAST_FOOT,
  MAST_TOP,
  RING_H,
  TOWER_SIDE,
  TRUCK_H,
  along,
  derrickFrame,
  jibCraneFrame,
  lerp3,
  machineSolids,
  off,
  sheerlegsFrame,
  type DerrickSpec,
  type JibCraneSpec,
  type Machine,
  type P3,
  type SheerlegsSpec,
} from '../../gull/game/plant';

/**
 * Gull Britannia (agent noss): a yard's plant drawn as machines (the owner, 15 December 2026: "improve graphic fidelity
 * of cranes etc."). Each machine is drawn from its plan (src/gull/game/plant.ts), the same figures the bake lists as
 * its solids, so what is drawn is what the gull meets: lattice towers, jibs and masts of four chords with their
 * bracing, a machinery house with its cab's windows, door, roof, slewing ring and counterweight, a portal on bogies
 * or a truck on wheels, foot pins and head sheaves, luffing and hoist ropes, a hook block and a hook, a load; a
 * derrick's guys and winch house; a sheerlegs' legs, crosshead, tackle and shoes.
 *
 *   buildPlant(machines, { low, ground, name })  →  { group, stats }
 *
 * The group is a THREE.LOD named `name` (default 'plant', which the bake leaves out: the solids are the plan's, in
 * collision.json's `plant` list). Near: the machine (`<name>-near`, casting shadows) and its fine work (`<name>-fine`:
 * bracing, ropes, rails, ladders; drawing only and no shadow). Beyond FAR_M: the plan's solid boxes alone
 * (`<name>-far`, a few hundred triangles a machine). The low preset leaves out the battens and takes bays twice as
 * long. Paint as a yard has it: red oxide, black, grey, rust low down, a yellow hook block; everything matt
 * (roughness 0.85, the Kit's): no part shines.
 */

export interface PlantInput {
  low?: boolean;
  /** Ground (m ODN) under a point, for the derrick's anchors and the sheerlegs' back screw (default: each base). */
  ground?: (e: number, n: number) => number;
  name?: string;
  /** Where the plain shapes take over (m from the group's middle). */
  far?: number;
}

export interface PlantDrawn {
  group: THREE.LOD;
  stats: { near: number; fine: number; far: number };
}

/** Where the plain shapes take over by default (m). */
export const FAR_M = 420;

export const PAINT = {
  black: 0x232323,
  rust: 0x6a3520,
  rope: 0x2a2826,
  glass: 0x24303a,
  yellow: 0xd6aa22,
  roof: 0x3a3c3c,
  timber: 0x5b4636,
  concrete: 0x8a877e,
  plate: 0x5d4436,
  rail: 0x4a4540,
} as const;

const V3 = (p: P3) => new THREE.Vector3(p.e, p.h, -p.n);
const UP = new THREE.Vector3(0, 1, 0);

/** A strut from a to b (scene space): a prism of `sides` faces, radius r, no caps. */
export function strut(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, r: number, hex: number, sides = 4, rb = r): void {
  const d = b.clone().sub(a);
  if (d.lengthSq() < 1e-8) return;
  const t = d.clone().normalize();
  const p = Math.abs(t.y) > 0.95 ? new THREE.Vector3(1, 0, 0).cross(t).normalize() : t.clone().cross(UP).normalize();
  const q = t.clone().cross(p).normalize();
  const pos: number[] = [];
  const ring = (c: THREE.Vector3, rr: number) => {
    const out: THREE.Vector3[] = [];
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2 + Math.PI / sides;
      out.push(c.clone().addScaledVector(p, Math.cos(a0) * rr).addScaledVector(q, Math.sin(a0) * rr));
    }
    return out;
  };
  const A = ring(a, r);
  const B = ring(b, rb);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    for (const v of [A[i]!, B[i]!, B[j]!, A[i]!, B[j]!, A[j]!]) pos.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  kit.add(g, new THREE.Matrix4(), hex);
}

/** A box w (across) × h (up) × l (along a bearing), its base centre at p. */
function box(kit: Kit, p: P3, w: number, h: number, l: number, bearing: number, hex: number): void {
  kit.box(p.e, p.h, p.n, w, h, l, bearing, hex);
}

/** A cylinder about an axis from a to b (scene space). */
function cyl(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, r: number, hex: number, seg = 10, rb = r): void {
  const d = b.clone().sub(a);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), new THREE.Vector3(1, 1, 1));
  kit.add(new THREE.CylinderGeometry(rb, r, d.length(), seg), m, hex);
}

/** A rope: a thin three-sided strut. */
function rope(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, r = 0.035): void {
  strut(kit, a, b, r, PAINT.rope, 3);
}

interface Kits {
  near: Kit;
  fine: Kit;
  low: boolean;
}

/**
 * A lattice of four chords from a to b (scene space), its section w across and d deep at a, wb and db at b, with
 * Warren bracing in every face and a batten at each panel point (high detail). `side` is the across direction where
 * the member is upright.
 */
export function lattice(k: Kits, a: THREE.Vector3, b: THREE.Vector3, w: number, d: number, wb: number, db: number, hex: number, opts: { side?: THREE.Vector3; bay?: number; chord?: number; brace?: number } = {}): void {
  const t = b.clone().sub(a);
  const len = t.length();
  t.normalize();
  let s = t.clone().cross(UP);
  if (s.lengthSq() < 0.02) s = (opts.side ?? new THREE.Vector3(1, 0, 0)).clone();
  s.addScaledVector(t, -s.dot(t)).normalize();
  const u = s.clone().cross(t).normalize();
  const corner = (x: number, i: number) => {
    const ww = (w + (wb - w) * x) / 2;
    const dd = (d + (db - d) * x) / 2;
    const sx = i === 0 || i === 3 ? -1 : 1;
    const ux = i < 2 ? -1 : 1;
    return a.clone().addScaledVector(t, len * x).addScaledVector(s, sx * ww).addScaledVector(u, ux * dd);
  };
  const chord = opts.chord ?? 0.07;
  const brace = opts.brace ?? 0.035;
  for (let i = 0; i < 4; i++) strut(k.near, corner(0, i), corner(1, i), chord, hex);
  const bay = (opts.bay ?? 1.6) * (k.low ? 2 : 1);
  const n = Math.max(1, Math.round(len / bay));
  for (let j = 0; j < n; j++) {
    const x0 = j / n;
    const x1 = (j + 1) / n;
    for (let i = 0; i < 4; i++) {
      const i2 = (i + 1) % 4;
      if (j % 2 === 0) strut(k.fine, corner(x0, i), corner(x1, i2), brace, hex, 3);
      else strut(k.fine, corner(x0, i2), corner(x1, i), brace, hex, 3);
      if (!k.low) strut(k.fine, corner(x1, i), corner(x1, i2), brace, hex, 3);
    }
  }
}

/** Two cheeks and a pin: a sheave at p, its axle along `axis` (scene). */
function sheave(kit: Kit, p: THREE.Vector3, axis: THREE.Vector3, r: number, hex: number): void {
  const half = axis.clone().normalize().multiplyScalar(0.12);
  cyl(kit, p.clone().sub(half), p.clone().add(half), r, hex, 10);
}

/** A hook block hanging at p (scene), with its hook and a load under it. */
function hookBlock(k: Kits, p: THREE.Vector3, bearing: number, load: 'plate' | 'frame' | undefined, ground: number): void {
  const e = p.x;
  const n = -p.z;
  // The block: a yellow body between two cheeks, a black crosshead.
  k.near.box(e, p.y - 0.9, n, 0.55, 0.9, 0.35, bearing, PAINT.yellow);
  k.near.box(e, p.y - 0.15, n, 0.7, 0.15, 0.25, bearing, PAINT.black);
  // The hook: a shank and a curve of three short pieces.
  const sh = new THREE.Vector3(e, p.y - 0.9, -n);
  const [ue, un] = along(bearing + 90);
  const h0 = sh.clone().add(new THREE.Vector3(0, -0.45, 0));
  strut(k.near, sh, h0, 0.06, PAINT.black, 4);
  const pts = [h0, h0.clone().add(new THREE.Vector3(ue * 0.18, -0.18, -un * 0.18)), h0.clone().add(new THREE.Vector3(ue * 0.36, -0.02, -un * 0.36)), h0.clone().add(new THREE.Vector3(ue * 0.34, 0.16, -un * 0.34))];
  for (let i = 1; i < pts.length; i++) strut(k.near, pts[i - 1]!, pts[i]!, 0.055, PAINT.black, 4);
  if (!load) return;
  const bottom = pts[1]!;
  const lh = Math.max(ground + 0.4, bottom.y - 2.2);
  const [ae, an] = along(bearing);
  if (load === 'plate') {
    // A steel plate on two chains from the hook.
    const c = new THREE.Vector3(e + ue * 0.18, lh, -(n + un * 0.18));
    for (const sgn of [-1, 1]) rope(k.fine, bottom, c.clone().add(new THREE.Vector3(ae * sgn * 1.3, 0.6, -an * sgn * 1.3)), 0.02);
    k.near.box(c.x, c.y - 0.6, -c.z, 0.04, 1.4, 3.0, bearing, PAINT.plate);
  } else {
    // A ship's frame: a bent bar like a U, on two slings.
    const c = new THREE.Vector3(e + ue * 0.18, lh, -(n + un * 0.18));
    for (const sgn of [-1, 1]) rope(k.fine, bottom, c.clone().add(new THREE.Vector3(ae * sgn * 1.8, 0.3, -an * sgn * 1.8)), 0.02);
    const p0 = (x: number, y: number) => c.clone().add(new THREE.Vector3(ae * x, y, -an * x));
    const frame = [p0(-2.2, 0.4), p0(-2.0, -1.4), p0(-1.2, -2.4), p0(0, -2.6), p0(1.2, -2.4), p0(2.0, -1.4), p0(2.2, 0.4)];
    for (let i = 1; i < frame.length; i++) strut(k.near, frame[i - 1]!, frame[i]!, 0.09, PAINT.plate, 4);
  }
}

/** A machinery house on the slewing ring: walls, roof, cab windows on its jib end, a door, the counterweight. */
function house(k: Kits, at: P3, slew: number, w: number, l: number, h: number, paint: number, ringAt: P3, counter: P3, steam: boolean): void {
  // The slewing ring and the turntable under the house.
  cyl(k.near, V3({ ...ringAt, h: ringAt.h }), V3({ ...ringAt, h: ringAt.h + RING_H }), 1.3, PAINT.black, 16);
  box(k.near, at, w, h, l, slew, paint);
  // The roof: a little wider and longer than the walls, a shallow ridge along the house.
  box(k.near, { ...at, h: at.h + h }, w + 0.3, 0.14, l + 0.3, slew, PAINT.roof);
  box(k.near, { ...at, h: at.h + h + 0.14 }, w * 0.55, 0.12, l + 0.2, slew, PAINT.roof);
  // The cab's windows on the jib end and down the right side; a door on the left; vents on the back.
  const [ue, un] = along(slew);
  const [re, rn] = along(slew + 90);
  const face = (a: number, c: number, y: number, ww: number, hh: number, bearing: number, hex: number) => k.near.box(at.e + ue * a + re * c, at.h + y, at.n + un * a + rn * c, ww, hh, 0.06, bearing, hex);
  face(l / 2 + 0.02, w * 0.22, h * 0.45, w * 0.36, h * 0.38, slew, PAINT.glass);
  face(l / 2 + 0.02, -w * 0.22, h * 0.45, w * 0.3, h * 0.38, slew, PAINT.glass);
  for (const a of [l * 0.25, -l * 0.05]) face(a, w / 2 + 0.02, h * 0.5, l * 0.22, h * 0.3, slew + 90, PAINT.glass);
  face(l * 0.1, -w / 2 - 0.02, 0, l * 0.22, h * 0.82, slew + 90, PAINT.black);
  for (const c of [-w * 0.25, 0, w * 0.25]) face(-l / 2 - 0.02, c, h * 0.62, w * 0.14, h * 0.2, slew, PAINT.black);
  // The counterweight, low at the back.
  box(k.near, counter, w - 0.4, 1.8, 1.4, slew, 0x3c3e3d);
  if (steam) {
    const c = off([at.e, at.n], slew, -l * 0.1, 0, at.h + h);
    cyl(k.near, V3(c), V3({ ...c, h: c.h + 1.6 }), 0.22, PAINT.black, 10);
    cyl(k.near, V3({ ...c, h: c.h + 1.45 }), V3({ ...c, h: c.h + 1.62 }), 0.3, PAINT.black, 10);
  }
  // A handrail along the roof's edge (drawing only).
  for (const sgn of [-1, 1]) {
    const a = off([at.e, at.n], slew, -l / 2, (sgn * w) / 2, at.h + h + 1.0);
    const b = off([at.e, at.n], slew, l / 2, (sgn * w) / 2, at.h + h + 1.0);
    strut(k.fine, V3(a), V3(b), 0.025, 0xb0a890, 3);
    for (const x of [-l / 2, 0, l / 2]) {
      const p = off([at.e, at.n], slew, x, (sgn * w) / 2, at.h + h + 0.14);
      strut(k.fine, V3(p), V3({ ...p, h: p.h + 0.86 }), 0.025, 0xb0a890, 3);
    }
  }
}

/** A jib from its foot pins to its head sheaves, with the luffing, hoist and fall ropes and the hook. */
function jibWithRopes(k: Kits, foot: P3, head: P3, slew: number, paint: number, apex: P3 | undefined, hookH: number, load: 'plate' | 'frame' | undefined, ground: number, section: { foot: readonly [number, number]; head: readonly [number, number] }): void {
  const [re, rn] = along(slew + 90);
  const side = new THREE.Vector3(re, 0, -rn);
  // Foot pins: two lugs and the pin through them.
  for (const sgn of [-1, 1]) {
    const lug = off([foot.e, foot.n], slew, 0, (sgn * section.foot[0]) / 2, foot.h);
    box(k.near, { ...lug, h: lug.h - 0.5 }, 0.12, 0.7, 0.6, slew, paint);
  }
  cyl(k.near, V3(off([foot.e, foot.n], slew, 0, -section.foot[0] / 2 - 0.15, foot.h)), V3(off([foot.e, foot.n], slew, 0, section.foot[0] / 2 + 0.15, foot.h)), 0.1, PAINT.black, 8);
  // The jib: thick to the middle, tapering to the head.
  const mid = lerp3(foot, head, 0.45);
  lattice(k, V3(foot), V3(mid), section.foot[0], section.foot[1], (section.foot[0] + section.head[0]) / 2 + 0.2, (section.foot[1] + section.head[1]) / 2 + 0.2, paint, { side });
  lattice(k, V3(mid), V3(head), (section.foot[0] + section.head[0]) / 2 + 0.2, (section.foot[1] + section.head[1]) / 2 + 0.2, section.head[0], section.head[1], paint, { side });
  // The head: a short box and its sheaves.
  box(k.near, { ...head, h: head.h - 0.35 }, section.head[0] + 0.1, 0.5, 0.9, slew, paint);
  const sh = V3(off([head.e, head.n], slew, 0.35, 0, head.h - 0.1));
  sheave(k.near, sh.clone(), side, 0.38, PAINT.black);
  // Luffing ropes from the gantry's apex to the head, two of them; the hoist rope up along the jib.
  if (apex) {
    for (const sgn of [-1, 1]) {
      const a = off([apex.e, apex.n], slew, 0, sgn * 0.3, apex.h);
      const b = off([head.e, head.n], slew, -0.2, sgn * 0.3, head.h + 0.15);
      rope(k.fine, V3(a), V3(b));
    }
  }
  rope(k.fine, V3({ ...foot, h: foot.h - 0.3 }), V3({ ...head, h: head.h - 0.45 }));
  // The falls: two parts of rope from the head sheave to the block.
  const hookTop = V3(off([head.e, head.n], slew, 0.35, 0, Math.min(head.h - 1.5, ground + hookH + 1.0)));
  for (const sgn of [-1, 1]) {
    const top = sh.clone().addScaledVector(side, sgn * 0.12);
    rope(k.fine, top, hookTop.clone().addScaledVector(side, sgn * 0.12));
  }
  hookBlock(k, hookTop, slew + 90, load, ground);
}

function drawJibCrane(k: Kits, m: JibCraneSpec): void {
  const f = jibCraneFrame(m);
  const rust = PAINT.rust;
  const R = (a: number, c: number, h: number) => off(m.at, m.rails, a, c, h);
  if (m.portal > 0) {
    const g = m.gauge / 2;
    // Four legs, box section tapering up, on bogies of two wheels each; a deck of two girders and cross-girders.
    for (const a of [-g, g]) {
      for (const c of [-g, g]) {
        const foot = R(a, c, m.base + 0.9);
        const top = R(a * 0.92, c * 0.92, f.deck - 1.0);
        strut(k.near, V3(foot), V3(top), 0.36, m.paint, 4, 0.28);
        box(k.near, R(a, c, m.base + 0.15), 0.6, 0.75, 1.8, m.rails, rust);
        for (const w of [-0.55, 0.55]) {
          const wc = R(a + w, c, m.base + 0.35);
          cyl(k.near, V3(off([wc.e, wc.n], m.rails + 90, -0.1, 0, wc.h)), V3(off([wc.e, wc.n], m.rails + 90, 0.1, 0, wc.h)), 0.33, PAINT.black, 10);
        }
      }
    }
    for (const c of [-g, g]) box(k.near, R(0, c, f.deck - 1.0), 0.6, 1.0, m.gauge + 1.0, m.rails, m.paint);
    for (const a of [-g, g]) box(k.near, R(a, 0, f.deck - 0.9), m.gauge + 0.4, 0.8, 0.5, m.rails, m.paint);
    box(k.near, R(0, 0, f.deck - 0.1), m.gauge + 1.0, 0.1, m.gauge + 1.0, m.rails, 0x4a4f50);
    // Each face of the portal braced with a knee (drawing only), and a ladder up one leg.
    for (const a of [-g, g]) {
      for (const sgn of [-1, 1]) strut(k.fine, V3(R(a, sgn * g * 0.95, f.deck - 2.6)), V3(R(a, sgn * g * 0.45, f.deck - 1.0)), 0.06, m.paint, 4);
    }
    for (const c of [-g, g]) {
      for (const sgn of [-1, 1]) strut(k.fine, V3(R(sgn * g * 0.95, c, f.deck - 2.6)), V3(R(sgn * g * 0.45, c, f.deck - 1.0)), 0.06, m.paint, 4);
    }
    ladder(k, R(g + 0.45, -g, m.base + 0.4), R(g + 0.45, -g, f.deck), m.rails + 90);
  } else {
    // A truck on four wheels, buffers at its ends.
    box(k.near, R(0, 0, m.base + 0.45), m.gauge + 0.9, TRUCK_H - 0.45, 5.2, m.rails, PAINT.black);
    for (const a of [-1.6, 1.6]) {
      const wc = R(a, 0, m.base + 0.45);
      cyl(k.near, V3(off([wc.e, wc.n], m.rails + 90, -(m.gauge / 2 + 0.1), 0, wc.h)), V3(off([wc.e, wc.n], m.rails + 90, m.gauge / 2 + 0.1, 0, wc.h)), 0.42, rust, 10);
    }
    for (const a of [-2.75, 2.75]) {
      for (const c of [-0.7, 0.7]) {
        const p = R(a, c, m.base + 0.95);
        cyl(k.near, V3(R(a * 0.94, c, p.h)), V3(R(a * 1.04, c, p.h)), 0.16, PAINT.black, 8);
      }
    }
  }
  if (m.tower > 0) {
    const [re, rn] = along(m.rails + 90);
    lattice(k, V3({ e: m.at[0], n: m.at[1], h: f.deck }), V3({ e: m.at[0], n: m.at[1], h: f.ring }), TOWER_SIDE, TOWER_SIDE, TOWER_SIDE, TOWER_SIDE, m.paint, { side: new THREE.Vector3(re, 0, -rn), bay: 2.0, chord: 0.11, brace: 0.045 });
    ladder(k, off(m.at, m.rails, TOWER_SIDE / 2 + 0.2, 0, f.deck), off(m.at, m.rails, TOWER_SIDE / 2 + 0.2, 0, f.ring), m.rails + 90);
  }
  house(k, f.houseMid, m.slew, f.hw, f.hl, f.hh, m.housePaint, { e: m.at[0], n: m.at[1], h: f.ring }, f.counter, m.steam === true);
  // The luffing gantry: an A-frame over the house's back, stayed to its back corners.
  const apexL = off([f.apex.e, f.apex.n], m.slew, 0, -0.5, f.apex.h);
  const apexR = off([f.apex.e, f.apex.n], m.slew, 0, 0.5, f.apex.h);
  for (const [sgn, ap] of [[-1, apexL], [1, apexR]] as const) {
    const front = off(m.at, m.slew, -f.hl * 0.05, (sgn * f.hw) / 2, f.floor + f.hh);
    const back = off(m.at, m.slew, -f.hl * 0.6, (sgn * f.hw) / 2, f.floor + f.hh);
    strut(k.near, V3(front), V3(ap), 0.1, m.paint, 4);
    strut(k.near, V3(back), V3(ap), 0.08, m.paint, 4);
  }
  strut(k.near, V3(apexL), V3(apexR), 0.1, m.paint, 4);
  jibWithRopes(k, f.footPin, f.head, m.slew, m.paint, f.apex, m.hook, m.load, m.base, { foot: JIB_FOOT, head: JIB_HEAD });
}

function ladder(k: Kits, a: P3, b: P3, across: number): void {
  const [ue, un] = along(across);
  for (const sgn of [-0.22, 0.22]) strut(k.fine, V3({ e: a.e + ue * sgn, n: a.n + un * sgn, h: a.h }), V3({ e: b.e + ue * sgn, n: b.n + un * sgn, h: b.h }), 0.025, 0x8c8a80, 3);
  for (let h = a.h + 0.3; h < b.h; h += 0.4) {
    const t = (h - a.h) / (b.h - a.h);
    const p = lerp3(a, b, t);
    strut(k.fine, V3({ e: p.e - ue * 0.22, n: p.n - un * 0.22, h: p.h }), V3({ e: p.e + ue * 0.22, n: p.n + un * 0.22, h: p.h }), 0.02, 0x8c8a80, 3);
  }
}

function drawDerrick(k: Kits, m: DerrickSpec, ground: (e: number, n: number) => number): void {
  const f = derrickFrame(m);
  const [re, rn] = along(m.slew + 90);
  const side = new THREE.Vector3(re, 0, -rn);
  // The mast's foot on a concrete block, the mast a square lattice tapering up, a cap with the guys' spider.
  box(k.near, { e: m.at[0], n: m.at[1], h: m.base - 0.6 }, 2.4, 0.9, 2.4, m.slew, PAINT.concrete);
  lattice(k, V3({ e: m.at[0], n: m.at[1], h: m.base + 0.3 }), V3({ ...f.top, h: f.top.h - 0.4 }), MAST_FOOT, MAST_FOOT, MAST_TOP, MAST_TOP, m.paint, { side, bay: 1.8, chord: 0.09, brace: 0.04 });
  box(k.near, { ...f.top, h: f.top.h - 0.4 }, 1.3, 0.9, 1.3, m.slew, m.paint);
  strut(k.near, V3(f.top), V3({ ...f.top, h: f.top.h + 1.6 }), 0.07, m.paint, 4);
  // The boom: a lattice thickest in its middle.
  const mid = lerp3(f.footPin, f.head, 0.5);
  lattice(k, V3(f.footPin), V3(mid), 0.5, 0.5, BOOM_MID, BOOM_MID, m.paint, { side, bay: 1.5 });
  lattice(k, V3(mid), V3(f.head), BOOM_MID, BOOM_MID, 0.5, 0.5, m.paint, { side, bay: 1.5 });
  box(k.near, { ...f.head, h: f.head.h - 0.5 }, 0.9, 1.0, 1.2, m.slew, m.paint);
  cyl(k.near, V3(off([f.footPin.e, f.footPin.n], m.slew, 0, -0.5, f.footPin.h)), V3(off([f.footPin.e, f.footPin.n], m.slew, 0, 0.5, f.footPin.h)), 0.12, PAINT.black, 8);
  sheave(k.near, V3(off([f.head.e, f.head.n], m.slew, 0.4, 0, f.head.h)), side, 0.36, PAINT.black);
  // The guys from the cap to their anchors (blocks of concrete), the topping lift and the falls.
  f.anchors.forEach((a) => {
    const g = Math.min(m.base, ground(a.e, a.n));
    const lift = Math.max(g, 1.2);
    box(k.near, { e: a.e, n: a.n, h: lift - 0.6 }, 1.4, 1.0, 1.4, m.slew, PAINT.concrete);
    rope(k.fine, V3({ ...f.top, h: f.top.h + 0.2 }), V3({ e: a.e, n: a.n, h: lift + 0.4 }), 0.04);
  });
  for (const sgn of [-1, 1]) rope(k.fine, V3(off([f.top.e, f.top.n], m.slew, 0.3, sgn * 0.25, f.top.h)), V3(off([f.head.e, f.head.n], m.slew, 0, sgn * 0.25, f.head.h + 0.3)));
  const hookTop = V3(off([f.head.e, f.head.n], m.slew, 0.4, 0, Math.min(f.head.h - 1.5, m.base + m.hook + 1)));
  for (const sgn of [-1, 1]) rope(k.fine, V3(off([f.head.e, f.head.n], m.slew, 0.4, sgn * 0.12, f.head.h)), hookTop.clone().addScaledVector(side, sgn * 0.12));
  hookBlock(k, hookTop, m.slew + 90, m.load, m.base);
  // The winch house behind the mast: boarded walls, a door and a window, a pitched roof; its ropes to the mast's foot.
  const w = f.winch;
  box(k.near, w, 3.2, 2.7, 4.2, m.slew, 0x3b3a36);
  for (const sgn of [-1, 1]) {
    const [ue, un] = along(m.slew + 90 * sgn);
    const rm = new THREE.Matrix4().compose(V3({ e: w.e + ue * 0.85, n: w.n + un * 0.85, h: w.h + 3.05 }), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (-m.slew * Math.PI) / 180, sgn * 0.42, 'YXZ')), new THREE.Vector3(1, 1, 1));
    k.near.add(new THREE.BoxGeometry(1.95, 0.1, 4.5), rm, PAINT.roof);
  }
  const fr = off([w.e, w.n], m.slew, 2.12, 0, w.h);
  k.near.box(fr.e, fr.h, fr.n, 1.0, 2.0, 0.06, m.slew, PAINT.black);
  const win = off([w.e, w.n], m.slew, 0.6, 1.62, w.h + 1.3);
  k.near.box(win.e, win.h, win.n, 0.9, 0.7, 0.06, m.slew + 90, PAINT.glass);
  for (const sgn of [-1, 1]) rope(k.fine, V3(off([w.e, w.n], m.slew, 2.1, sgn * 0.4, w.h + 1.1)), V3(off(m.at, m.slew, 0, sgn * 0.3, m.base + 0.8)), 0.03);
}

function drawSheerlegs(k: Kits, m: SheerlegsSpec, ground: (e: number, n: number) => number): void {
  const f = sheerlegsFrame(m);
  // The front legs: tubes tapering to the head, on shoes pinned to the quay.
  for (const foot of f.feet) {
    box(k.near, foot, 1.6, 0.7, 1.6, m.toward, 0x3c3e3d);
    cyl(k.near, V3({ ...foot, h: foot.h + 0.4 }), V3({ ...f.head, h: f.head.h - 0.3 }), LEG_R, m.paint, 10, LEG_R * 0.7);
    cyl(k.near, V3(off([foot.e, foot.n], m.toward + 90, -0.9, 0, foot.h + 0.55)), V3(off([foot.e, foot.n], m.toward + 90, 0.9, 0, foot.h + 0.55)), 0.14, PAINT.black, 8);
    // Rust where the water lies, at each shoe.
    cyl(k.near, V3({ ...foot, h: foot.h + 0.4 }), V3(lerp3({ ...foot, h: foot.h + 0.4 }, f.head, 0.05)), LEG_R + 0.02, PAINT.rust, 10, LEG_R + 0.01);
  }
  // The back leg to its screw: a long box on the quay in which its foot is drawn back to luff the head.
  const bg = Math.min(m.base + 0.7, ground(f.backFoot.e, f.backFoot.n));
  box(k.near, { ...f.backFoot, h: bg - 0.1 }, 1.4, 0.9, 3.6, m.toward, 0x3c3e3d);
  cyl(k.near, V3(off([f.backFoot.e, f.backFoot.n], m.toward, -1.8, 0, bg + 0.6)), V3(off([f.backFoot.e, f.backFoot.n], m.toward, 1.8, 0, bg + 0.6)), 0.12, PAINT.black, 8);
  cyl(k.near, V3({ ...f.backFoot, h: bg + 0.8 }), V3({ ...f.head, h: f.head.h - 0.2 }), BACK_R, m.paint, 10, BACK_R * 0.75);
  // The crosshead and the upper block; the lower block hanging on four parts of rope; stays down the legs.
  box(k.near, { ...f.head, h: f.head.h - 0.6 }, 1.8, 1.2, 1.4, m.toward, m.paint);
  const [ue, un] = along(m.toward);
  const upper = V3(off([f.head.e, f.head.n], m.toward, 0.9, 0, f.head.h - 1.2));
  box(k.near, { e: f.head.e + ue * 0.9, n: f.head.n + un * 0.9, h: f.head.h - 2.4 }, 0.8, 1.2, 0.5, m.toward + 90, PAINT.black);
  const lowerH = Math.max(m.base + m.hook, 1.5) + 2.0;
  const lower = new THREE.Vector3(upper.x, lowerH, upper.z);
  const [re, rn] = along(m.toward + 90);
  for (const c of [-0.3, -0.1, 0.1, 0.3]) rope(k.fine, upper.clone().add(new THREE.Vector3(re * c, -1.2, -rn * c)), lower.clone().add(new THREE.Vector3(re * c, 0, -rn * c)), 0.04);
  hookBlock(k, lower, m.toward + 90, undefined, m.base);
  // Hauling part down the back leg to a winch beside its screw.
  rope(k.fine, upper.clone().add(new THREE.Vector3(0, -1.2, 0)), V3(off([f.backFoot.e, f.backFoot.n], m.toward, 2.2, 1.4, bg + 0.8)), 0.035);
  const wch = off([f.backFoot.e, f.backFoot.n], m.toward, 2.2, 1.6, bg);
  box(k.near, wch, 1.2, 1.1, 1.6, m.toward, 0x3c3e3d);
  cyl(k.near, V3(off([wch.e, wch.n], m.toward + 90, -0.7, 0, wch.h + 0.9)), V3(off([wch.e, wch.n], m.toward + 90, 0.7, 0, wch.h + 0.9)), 0.3, PAINT.black, 10);
  // A ladder up the back leg (drawing only).
  ladder(k, { ...f.backFoot, h: bg + 1 }, lerp3({ ...f.backFoot, h: bg + 1 }, f.head, 0.85), m.toward + 90);
}

/** The plain shape of a machine: the plan's solid boxes, and its posts as square struts. */
function drawFar(kit: Kit, m: Machine): void {
  const { boxes, posts } = machineSolids(m);
  const paint = m.paint;
  for (const b of boxes) {
    const mm = new THREE.Matrix4().compose(new THREE.Vector3(b.e, (b.h0 + b.h1) / 2, -b.n), new THREE.Quaternion().setFromAxisAngle(UP, -b.heading), new THREE.Vector3(1, 1, 1));
    kit.add(new THREE.BoxGeometry(b.hx * 2, b.h1 - b.h0, b.hz * 2), mm, paint);
  }
  for (const p of posts) strut(kit, new THREE.Vector3(p.e, p.h0, -p.n), new THREE.Vector3(p.e, p.h1, -p.n), p.r, paint, 4);
}

const tris = (mesh: THREE.Mesh) => (mesh.geometry.getAttribute('position')?.count ?? 0) / 3;

/** Draw a yard's machines: near, fine and far, in one LOD. */
export function buildPlant(machines: readonly Machine[], input: PlantInput = {}): PlantDrawn {
  const name = input.name ?? 'plant';
  const k: Kits = { near: new Kit(), fine: new Kit(), low: input.low === true };
  const far = new Kit();
  for (const m of machines) {
    const ground = input.ground ?? (() => m.base);
    if (m.kind === 'jib-crane') drawJibCrane(k, m);
    else if (m.kind === 'derrick') drawDerrick(k, m, ground);
    else drawSheerlegs(k, m, ground);
    drawFar(far, m);
  }
  const group = new THREE.LOD();
  group.name = name;
  const near = new THREE.Group();
  near.name = `${name}-near-level`;
  const nearMesh = k.near.mesh(`${name}-near`);
  const fineMesh = k.fine.mesh(`${name}-fine`);
  fineMesh.castShadow = false;
  near.add(nearMesh, fineMesh);
  const farMesh = far.mesh(`${name}-far`);
  farMesh.castShadow = false;
  // The LOD measures from its own place: put it at the machines' middle, the meshes back by as much.
  const c = new THREE.Vector3();
  for (const m of machines) c.add(new THREE.Vector3(m.at[0], m.base, -m.at[1]));
  if (machines.length) c.multiplyScalar(1 / machines.length);
  group.position.copy(c);
  for (const mesh of [nearMesh, fineMesh, farMesh]) mesh.position.copy(c).multiplyScalar(-1);
  group.addLevel(near, 0);
  group.addLevel(farMesh, input.far ?? FAR_M);
  return { group, stats: { near: tris(nearMesh), fine: tris(fineMesh), far: tris(farMesh) } };
}
