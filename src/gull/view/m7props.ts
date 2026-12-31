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
import { Puffs } from '../../render/puff';
import type { Prop } from '../game/mission';
import { boatBoom, lighter, paintStage, shipLadder, whaler } from './m7craft';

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
/** (They are laid from the foot up, near enough, whatever the eye.) */
const NO_EYE = new THREE.Vector3(0, 60, 0);
const STEAM_LOOK = { axis: new THREE.Vector3() };
const STEAM_COLOUR = new THREE.Color(0xf2f2ee);

/** The steam up the ventilator: puffs that rise, widen and thin, once there is anything to steam about. */
function steam(): THREE.Group {
  const g = new THREE.Group();
  const puffs = new Puffs(STEAM_N, 'vent-steam');
  g.add(puffs.mesh);
  g.visible = false;
  g.userData.t = 0;
  g.userData.puffs = puffs;
  return g;
}

export function buildM7Prop(p: Prop): THREE.Object3D {
  switch (p.kind) {
    case 'lighter':
      return lighter(p);
    case 'boat_boom':
      return boatBoom(p);
    case 'whaler':
      return whaler();
    case 'paint_stage':
      return paintStage(p);
    case 'ship_ladder':
      return shipLadder(p);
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
  const puffs = o.userData.puffs as Puffs;
  puffs.begin();
  for (let k = 0; k < STEAM_N; k++) {
    const turn = t * 0.22 + k / STEAM_N;
    const life = still ? k / STEAM_N : turn % 1;
    const sway = Math.sin(k * 2.4 + t * 0.7);
    // Drawn out up its own way, so that it is one column.
    STEAM_LOOK.axis.set(0.12, 0.75, 0);
    puffs.put(sway * 0.5 * life + life * 1.6, life * 9, Math.cos(k * 1.7) * 0.4 * life, 0.5 + life * 1.9, 0.95 * (1 - life) * Math.min(1, life * 6 + 0.25), ((k + (still ? 0 : Math.floor(turn)) * 5) * 0.618) % 1, STEAM_COLOUR, STEAM_LOOK);
  }
  puffs.end(NO_EYE);
}
