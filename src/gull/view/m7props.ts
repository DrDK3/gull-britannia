/**
 * File 7's props (src/gull/game/m7.ts), drawn: the three store lighters along the cruiser's port side, the two boat
 * booms and the whaler at the first, the painting stage on her side, the accommodation ladder that is the mark to
 * climb at, the painters' punt under her bows, and the steam that comes up the galley's ventilator afterwards.
 *
 * Every prop's frame is the cruiser's own (the mission gives each her heading): −z towards her bows, +x to starboard
 * (towards her, for whatever lies in the lane), y up from the prop's `pos`, which is on the water. Sizes come from the
 * mission's plan (LIGHTER, BOOMS, WHALER, STAGE, LADDER), so what is drawn is what is solid. Matt paint throughout
 * (finish.ts: roughness 0.85 and over takes no mirror of the sky).
 */
import * as THREE from 'three';
import { LIGHTER, WHALER } from '../game/m7';
import type { Prop } from '../game/mission';

export const M7_PROPS = new Set(['lighter', 'boat_boom', 'whaler', 'paint_stage', 'ship_ladder', 'vent_steam', 'paint_punt']);

const C = {
  tar: 0x1d2023,
  boot: 0x5c2a22,
  deck: 0x6f6658,
  tarp: [0x4f5a48, 0x5d5a44, 0x48524e],
  rope: 0xb9a57c,
  crate: 0x8b7350,
  house: 0x7d8a8c,
  roof: 0x3d4347,
  spar: 0xb89a66,
  white: 0xe9e7de,
  grey: 0x58636a,
  iron: 0x2b2d30,
  pot: 0x7c868c,
  plank: 0x9a8562,
};

const mat = (color: number, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });

function box(g: THREE.Group, m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, shadow = true): THREE.Mesh {
  const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
  b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  b.castShadow = shadow;
  b.receiveShadow = true;
  g.add(b);
  return b;
}

/** A rod from a to b (a rope, a spar, a rail). */
function rod(g: THREE.Group, m: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r: number, shadow = false): THREE.Mesh {
  const d = new THREE.Vector3().subVectors(b, a);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), m);
  c.position.copy(a).addScaledVector(d, 0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  c.castShadow = shadow;
  g.add(c);
  return c;
}

/** A dumb lighter: a tarred hull with a red boot-topping, a stack of stores under a lashed tarpaulin, a hut aft. */
function lighter(p: Prop): THREE.Group {
  const g = new THREE.Group();
  const L = Number(p.data?.length ?? 32);
  const n = Number(p.data?.n ?? 0);
  const hb = LIGHTER.beam / 2;
  const hl = L / 2;
  const tar = mat(C.tar, 0.92);
  box(g, mat(C.boot), -hb + 0.02, hb - 0.02, -LIGHTER.draught, 0.28, -hl + 0.02, hl - 0.02);
  box(g, tar, -hb, hb, 0.28, LIGHTER.freeboard - 0.06, -hl, hl);
  // The deck, a coaming's width inside the rail; and the rubbing strake.
  box(g, mat(C.deck), -hb + 0.25, hb - 0.25, LIGHTER.freeboard - 0.06, LIGHTER.freeboard, -hl + 0.25, hl - 0.25);
  box(g, mat(C.spar), -hb - 0.06, hb + 0.06, LIGHTER.freeboard - 0.42, LIGHTER.freeboard - 0.26, -hl - 0.06, hl + 0.06);
  // The stack: crates showing at the foot, the tarpaulin over them, lashed down across every three metres.
  const sx = hb - LIGHTER.stackIn;
  const z0 = -hl + LIGHTER.stackFore;
  const z1 = hl - LIGHTER.stackAft;
  box(g, mat(C.crate), -sx + 0.05, sx - 0.05, LIGHTER.freeboard, LIGHTER.freeboard + 0.7, z0 + 0.05, z1 - 0.05);
  box(g, mat(C.tarp[n % C.tarp.length]!, 0.95), -sx, sx, LIGHTER.freeboard + 0.7, LIGHTER.stack, z0, z1);
  const rope = mat(C.rope);
  for (let z = z0 + 1.5; z < z1 - 0.5; z += 3) box(g, rope, -sx - 0.02, sx + 0.02, LIGHTER.freeboard + 0.6, LIGHTER.stack + 0.02, z - 0.03, z + 0.03, false);
  // The hut aft, with its stove pipe; bollards; rope fenders on the side that lies against the booms' lane.
  const hz = hl - 3.4;
  box(g, mat(C.house), -1.5, 1.5, LIGHTER.freeboard, LIGHTER.house - 0.12, hz - 1.4, hz + 1.4);
  box(g, mat(C.roof), -1.62, 1.62, LIGHTER.house - 0.12, LIGHTER.house, hz - 1.52, hz + 1.52);
  rod(g, mat(C.iron), new THREE.Vector3(0.9, LIGHTER.house, hz + 0.8), new THREE.Vector3(0.9, LIGHTER.house + 0.9, hz + 0.8), 0.07);
  const iron = mat(C.iron);
  for (const z of [-hl + 1.2, hl - 1.2]) for (const x of [-hb + 0.6, hb - 0.6]) rod(g, iron, new THREE.Vector3(x, LIGHTER.freeboard, z), new THREE.Vector3(x, LIGHTER.freeboard + 0.45, z), 0.13);
  for (let z = -hl + 4; z < hl - 2; z += 6.5) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.8, 8), rope);
    f.position.set(hb + 0.2, LIGHTER.freeboard - 0.75, z);
    g.add(f);
  }
  return g;
}

/** A boat boom: a spar swung out from her side, its topping lift and guys, and a Jacob's ladder to the water. */
function boom(p: Prop): THREE.Group {
  const g = new THREE.Group();
  const len = Number(p.data?.len ?? 8.6);
  const y = Number(p.data?.y ?? 4.4);
  const r = Number(p.data?.r ?? 0.16);
  const spar = mat(C.spar, 0.86);
  const rope = mat(C.rope);
  const inn = new THREE.Vector3(len / 2, y, 0);
  const out = new THREE.Vector3(-len / 2, y, 0);
  rod(g, spar, inn, out, r, true);
  // The topping lift to her deck edge above, and a guy forward and aft.
  rod(g, rope, out, new THREE.Vector3(len / 2, y + 2.4, 0), 0.025);
  rod(g, rope, out, new THREE.Vector3(len / 2, y + 0.4, -7), 0.02);
  rod(g, rope, out, new THREE.Vector3(len / 2, y + 0.4, 7), 0.02);
  // The Jacob's ladder near its outer end.
  const lx = -len / 2 + 1.5;
  for (const dz of [-0.22, 0.22]) rod(g, rope, new THREE.Vector3(lx, y - r, dz), new THREE.Vector3(lx, 0.2, dz), 0.02);
  const rung = mat(C.plank);
  for (let h = 0.6; h < y - 0.3; h += 0.42) box(g, rung, lx - 0.03, lx + 0.03, h, h + 0.03, -0.24, 0.24, false);
  return g;
}

/** A whaler riding at the boom: white, double-ended, open, with her thwarts. */
function whaler(): THREE.Group {
  const g = new THREE.Group();
  const hw = (WHALER.x1 - WHALER.x0) / 2;
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(C.white, 0.88));
  hull.scale.set(hw, WHALER.top + 0.25, WHALER.half);
  hull.position.y = WHALER.top;
  hull.castShadow = true;
  g.add(hull);
  const inside = new THREE.Mesh(new THREE.CircleGeometry(1, 20), mat(C.plank));
  inside.rotation.x = -Math.PI / 2;
  inside.scale.set(hw * 0.9, WHALER.half * 0.94, 1);
  inside.position.y = WHALER.top - 0.3;
  g.add(inside);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 5, 28), mat(C.grey));
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(hw, WHALER.half, 1);
  rim.position.y = WHALER.top;
  g.add(rim);
  const thwart = mat(C.spar);
  for (const z of [-2.4, -0.8, 0.8, 2.4]) box(g, thwart, -hw * 0.86, hw * 0.86, WHALER.top - 0.16, WHALER.top - 0.11, z - 0.13, z + 0.13, false);
  // Her painter up to the boom.
  rod(g, mat(C.rope), new THREE.Vector3(0, WHALER.top, -WHALER.half + 0.2), new THREE.Vector3(0.6, 4.3, 0), 0.02);
  return g;
}

/** The painting stage: a plank on two ropes from her deck edge, and the paint. */
function stage(p: Prop): THREE.Group {
  const g = new THREE.Group();
  const len = Number(p.data?.len ?? 4);
  const y = Number(p.data?.y ?? 2.3);
  const out = Number(p.data?.out ?? 0.75);
  box(g, mat(C.plank), -out / 2, out / 2, y - 0.12, y, -len / 2, len / 2);
  const rope = mat(C.rope);
  for (const z of [-len / 2 + 0.25, len / 2 - 0.25]) for (const x of [-out / 2 + 0.05, out / 2 - 0.05]) rod(g, rope, new THREE.Vector3(x, y - 0.06, z), new THREE.Vector3(out / 2, 6.3, z), 0.02);
  const pot = mat(C.pot);
  for (const z of [-0.5, 0.7]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.22, 8), pot);
    c.position.set(-out / 2 + 0.18, y + 0.11, z);
    g.add(c);
  }
  return g;
}

/** The accommodation ladder: white stringers down aft from her deck edge to a grating over the water, with its rails. */
function ladder(p: Prop): THREE.Group {
  const g = new THREE.Group();
  const len = Number(p.data?.len ?? 7);
  const top = Number(p.data?.top ?? 6.2);
  const foot = Number(p.data?.foot ?? 0.7);
  const out = Number(p.data?.out ?? 1.25);
  const white = mat(C.white, 0.86);
  const a = (x: number) => new THREE.Vector3(x, top, -len / 2);
  const b = (x: number) => new THREE.Vector3(x, foot, len / 2 - 1.1);
  for (const x of [-out / 2 + 0.06, out / 2 - 0.06]) rod(g, white, a(x), b(x), 0.07, true);
  const run = len - 1.1;
  const treads = 14;
  const wood = mat(C.plank);
  for (let k = 1; k < treads; k++) {
    const t = k / treads;
    box(g, wood, -out / 2 + 0.08, out / 2 - 0.08, top - (top - foot) * t - 0.02, top - (top - foot) * t + 0.02, -len / 2 + run * t - 0.13, -len / 2 + run * t + 0.13, false);
  }
  // The grating at its foot, the rail's stanchions and its two ropes, on the outboard side.
  box(g, wood, -out / 2, out / 2, foot - 0.08, foot, len / 2 - 1.1, len / 2);
  const x = -out / 2 + 0.06;
  for (let k = 0; k <= 4; k++) {
    const t = k / 4;
    const q = new THREE.Vector3(x, top - (top - foot) * t, -len / 2 + run * t);
    rod(g, white, q, new THREE.Vector3(x, q.y + 0.95, q.z), 0.025);
  }
  const rope = mat(C.rope);
  rod(g, rope, new THREE.Vector3(x, top + 0.95, -len / 2), new THREE.Vector3(x, foot + 0.95, len / 2 - 1.1), 0.018);
  rod(g, rope, new THREE.Vector3(x, top + 0.5, -len / 2), new THREE.Vector3(x, foot + 0.5, len / 2 - 1.1), 0.018);
  // A white canvas dodger at its head: the mark, from down the lane.
  const dodger = new THREE.Mesh(new THREE.PlaneGeometry(out, 1.0), new THREE.MeshStandardMaterial({ color: C.white, roughness: 0.9, side: THREE.DoubleSide }));
  dodger.position.set(0, top + 0.5, -len / 2 - 0.02);
  g.add(dodger);
  return g;
}

/**
 * The painters' punt under her bows: planks on two oil drums, made fast to her stem by a long painter. A tin of grey
 * and the spoon that has been tapping on it since dawn; a long-handled brush; and a seaman's cap with nobody under
 * it, because the seaman under it is a gull.
 */
function punt(p: Prop): THREE.Group {
  const g = new THREE.Group();
  const hl = Number(p.data?.halfL ?? 1.5);
  const hw = Number(p.data?.halfW ?? 0.85);
  const top = Number(p.data?.top ?? 0.42);
  const drum = mat(C.tar, 0.9);
  for (const x of [-hw + 0.32, hw - 0.32]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, hl * 2 - 0.3, 12), drum);
    d.rotation.x = Math.PI / 2;
    d.position.set(x, top - 0.36, 0);
    d.castShadow = true;
    g.add(d);
    for (const z of [-hl * 0.55, hl * 0.55]) {
      const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.05, 12), mat(C.iron));
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(x, top - 0.36, z);
      g.add(hoop);
    }
  }
  // Bearers across the drums, then the planks along, each a little out of true and one shorter than the rest.
  const wood = mat(C.plank);
  for (const z of [-hl + 0.3, 0, hl - 0.3]) box(g, mat(C.spar), -hw, hw, top - 0.1, top - 0.05, z - 0.06, z + 0.06, false);
  const n = 6;
  for (let k = 0; k < n; k++) {
    const x0 = -hw + (k * 2 * hw) / n;
    const short = k === 4 ? 0.22 : 0;
    box(g, k % 2 ? wood : mat(0x8c7a5a), x0 + 0.01, x0 + (2 * hw) / n - 0.01, top - 0.05, top, -hl + (k % 3) * 0.03, hl - short - (k % 2) * 0.04);
  }
  // Splashes of the cruiser's grey on the planks, where a brush has been put down.
  const grey = mat(C.grey, 0.95);
  for (const [x, z, r] of [
    [0.3, 0.5, 0.16],
    [-0.4, -0.3, 0.1],
    [0.1, 1.0, 0.08],
  ] as const) {
    const blot = new THREE.Mesh(new THREE.CircleGeometry(r, 9), grey);
    blot.rotation.x = -Math.PI / 2;
    blot.position.set(x, top + 0.004, z);
    g.add(blot);
  }
  // The tin, with its wire handle down, and the spoon across it.
  const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 10), mat(C.pot, 0.5));
  tin.position.set(0.36, top + 0.1, 1.05);
  tin.castShadow = true;
  g.add(tin);
  const paint = new THREE.Mesh(new THREE.CircleGeometry(0.092, 10), grey);
  paint.rotation.x = -Math.PI / 2;
  paint.position.set(0.36, top + 0.196, 1.05);
  g.add(paint);
  rod(g, mat(0xb9bcc0, 0.45), new THREE.Vector3(0.2, top + 0.215, 0.98), new THREE.Vector3(0.42, top + 0.205, 1.12), 0.012);
  // The brush on its long handle, lying along the planks.
  rod(g, mat(C.spar), new THREE.Vector3(-0.55, top + 0.03, -1.1), new THREE.Vector3(-0.42, top + 0.03, 0.7), 0.018);
  box(g, grey, -0.6, -0.5, top + 0.005, top + 0.06, -1.24, -1.08, false);
  // The cap: a flat blue crown, a black band and two ribbons down the planks.
  const cap = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.045, 14), mat(0x1c2740, 0.9));
  crown.position.y = 0.062;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14), mat(0x0d0e11, 0.9));
  band.position.y = 0.02;
  cap.add(crown, band);
  for (const dx of [-0.03, 0.03]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.004, 0.2), mat(0x0d0e11, 0.9));
    r.position.set(dx, 0.004, 0.2);
    r.rotation.y = dx * 6;
    cap.add(r);
  }
  cap.position.set(-0.3, top, 1.05);
  cap.rotation.y = 0.5;
  g.add(cap);
  // The painter, from a ring at the punt's end up to her stem.
  const sx = Number(p.data?.stemX ?? 4.5);
  const sz = Number(p.data?.stemZ ?? 7);
  rod(g, mat(C.rope), new THREE.Vector3(0, top, hl - 0.05), new THREE.Vector3(sx, 2.4, sz), 0.02);
  return g;
}

const STEAM_N = 9;

/** The steam up the ventilator: puffs that rise, widen and thin, once there is anything to steam about. */
function steam(): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(1, 1);
  for (let k = 0; k < STEAM_N; k++) {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xf2f2ee, transparent: true, opacity: 0, depthWrite: false }));
    m.castShadow = false;
    g.add(m);
  }
  g.visible = false;
  g.userData.t = 0;
  return g;
}

export function buildM7Prop(p: Prop): THREE.Object3D {
  switch (p.kind) {
    case 'lighter':
      return lighter(p);
    case 'boat_boom':
      return boom(p);
    case 'whaler':
      return whaler();
    case 'paint_stage':
      return stage(p);
    case 'ship_ladder':
      return ladder(p);
    case 'paint_punt':
      return punt(p);
    default:
      return steam();
  }
}

/** Each frame: only the steam moves. With `still` (reduced motion) it stands as a column and does not rise. */
export function syncM7Prop(o: THREE.Object3D, p: Prop, dt: number, still = false): void {
  if (p.kind !== 'vent_steam') return;
  const on = !!p.data?.on;
  o.visible = on;
  if (!on) return;
  const t = (o.userData.t = Number(o.userData.t ?? 0) + (still ? 0 : dt));
  o.children.forEach((c, k) => {
    const life = still ? k / STEAM_N : (t * 0.22 + k / STEAM_N) % 1;
    const m = c as THREE.Mesh;
    const sway = Math.sin(k * 2.4 + t * 0.7);
    m.position.set(sway * 0.5 * life + life * 1.6, life * 9, Math.cos(k * 1.7) * 0.4 * life);
    m.scale.setScalar(0.45 + life * 1.9);
    (m.material as THREE.MeshLambertMaterial).opacity = 0.75 * (1 - life) * Math.min(1, life * 6);
  });
}
