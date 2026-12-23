import * as THREE from 'three';
import { VMAT, place, type Kit } from '../vessels';
import { bitts, coil, fairlead } from './deckGear';
import { door, drum, halyard, hatch, latticeAerial, lifeFloat, locker, scuttle, signalLamp, wire } from './warGear';
import {
  AFTER, BOATS, BREAK_Z, BRIDGE, CRANES, DECKHOUSE, FOCSLE_Y, FUNNEL, FUNNELS, MAINMAST, MOUNT100, MOUNT37, MOUNTS_100, MOUNTS_37, PLATFORMS, QUARTER_Y, SHELTER_Y,
  SIDE_DIRECTOR, SIDE_DIRECTORS, TIER2_Y, TURRET, TURRETS, deckAt, deckHalfAt,
} from '../../gull/game/cruiser';

/**
 * Gull Britannia: (airnavy) what is seen of the cruiser from her own deck, a bridge wing or the air close by, and no
 * further (cruiser1967.ts puts it in `Kit.drawing` and draws it within CRUISER_GEAR_M of her middle): the plating of
 * her side with rims to her scuttles, anchors, draught marks, bitts and fairleads, the turrets' hatches, sights, rungs
 * and pleated blast bags, the lighter guns' doors, shields and sights, windows round the pilot house, rails round
 * every platform, the radars as lattices and dishes with ribs, the funnels' cages and rungs, the boats' gunwales and
 * lashings, floats on the deckhouse, signal halyards. Nothing of it is solid, and nothing of it stands in a way that
 * is walked: her solid shape is her plan's (src/gull/game/cruiser.ts), as before.
 */
type ShellAt = (z: number, y: number, s: number) => { p: THREE.Vector3; yaw: number; tilt: number };

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const LINE = 0x4d575e;
const LIGHT = 0x6c777e;
const DARK = 0x363e43;
const IRON = 0x1c1e20;
const CANVAS = 0x8a8872;
const FLOAT = 0x9a4a2e;
const WHITE = 0xdedcd2;

/** The way the shell faces at a point of it. */
const facing = (h: { yaw: number; tilt: number }): THREE.Vector3 => V(0, 0, 1).applyEuler(new THREE.Euler(h.tilt, h.yaw, 0, 'YXZ'));

/** Her side: strakes and butts a hand wide, rims to the scuttles, the anchors, the marks at stem and stern. */
function side(kit: Kit, shell: ShellAt): void {
  const pos: number[] = [];
  const at = (z: number, y: number, s: number) => {
    const h = shell(z, y, s);
    return h.p.addScaledVector(facing(h), 0.03);
  };
  const strip = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, s: number) => {
    const q = s > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
    for (const p of q) pos.push(p.x, p.y, p.z);
  };
  const w = 0.022;
  for (const s of [-1, 1]) {
    for (const y of [1.5, 3.1, 5.1]) for (let z = -100; z < 102; z += 6) {
      if (z + 6 > BREAK_Z && y > QUARTER_Y - 0.3) continue;
      strip(at(z, y - w, s), at(z + 6, y - w, s), at(z + 6, y + w, s), at(z, y + w, s), s);
    }
    for (let k = 0, z = -98; z < 102; z += 4, k++) {
      const top = z < BREAK_Z ? deckAt(z) - 0.2 : QUARTER_Y - 0.2;
      const [y0, y1] = k % 2 ? [0.6, 3.1] : [1.5, Math.min(top, 5.1)];
      strip(at(z - w, y0, s), at(z + w, y0, s), at(z + w, y1, s), at(z - w, y1, s), s);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  kit.add(g, VMAT.paint, LINE);
  for (const s of [-1, 1]) {
    for (let z = -88; z <= 100; z += 3.2) for (const y of z < BREAK_Z ? [2.3, 4.5] : [2.2]) {
      const h = shell(z, y, s);
      kit.add(new THREE.RingGeometry(0.17, 0.25, 8), VMAT.paint, LIGHT, place(h.p.x + s * 0.05, h.p.y, h.p.z, h.yaw, h.tilt));
    }
    // The anchor in its recess: a ring to the hawse, shank, crown, flukes.
    const h = shell(-97, deckAt(-97) - 2.3, s);
    const m = place(h.p.x + s * 0.32, h.p.y, h.p.z, h.yaw, h.tilt);
    const put = (q: THREE.BufferGeometry, c: number) => kit.add(q, VMAT.paint, c, m);
    put(new THREE.TorusGeometry(0.34, 0.09, 6, 16).translate(0, 0.62, 0), LIGHT);
    put(new THREE.BoxGeometry(0.2, 1.2, 0.16).translate(0, 0, 0.06), 0x30373b);
    put(new THREE.BoxGeometry(1.25, 0.26, 0.28).translate(0, -0.66, 0.08), 0x30373b);
    for (const e of [-1, 1]) put(new THREE.ConeGeometry(0.19, 0.85, 4).translate(e * 0.5, -0.2, 0.12), 0x30373b);
    // Decimetre marks up the stem and the stern, white.
    for (const z of [-99, 99]) for (let k = 0; k < 9; k++) {
      const q = shell(z, 0.7 + k * 0.28, s);
      kit.add(new THREE.PlaneGeometry(k % 5 === 0 ? 0.44 : 0.24, 0.1), VMAT.paint, WHITE, place(q.p.x + s * 0.05, q.p.y, q.p.z, q.yaw, q.tilt));
    }
  }
}

/** A round platform's rail: a toe, two rounds of wire and its stanchions. */
function roundRail(kit: Kit, z: number, r: number, y: number, n: number): void {
  for (const h of [0.5, 1.0]) kit.add(new THREE.TorusGeometry(r, h > 0.9 ? 0.024 : 0.015, 3, 24).rotateX(Math.PI / 2), VMAT.paint, LIGHT, place(0, y + h, z));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + 0.2;
    const [x, dz] = [Math.cos(a) * r, Math.sin(a) * r];
    wire(kit, V(x, y, z + dz), V(x, y + 1.0, z + dz), 0.022, LIGHT, 4);
  }
}

/** Rungs up a face or a pole between two heights. */
function rungs(kit: Kit, x: number, z: number, y0: number, y1: number, along: 'x' | 'z', w = 0.4): void {
  for (let y = y0; y < y1; y += 0.34) kit.box(along === 'x' ? w : 0.05, 0.03, along === 'z' ? w : 0.05, VMAT.paint, LIGHT, x, y, z);
}

function guns(kit: Kit): void {
  const T = TURRET;
  for (const t of TURRETS) {
    const d = t.dir;
    const top = t.floor + T.height;
    const face = t.z + d * T.face;
    const by = t.floor + T.barrelY;
    for (const k of [-1, 0, 1]) {
      const x = k * T.spacing;
      // The blast bag's pleats and the bands it is held by, the muzzle's tampion.
      for (let j = 0; j < 4; j++) kit.add(new THREE.TorusGeometry(0.3 - j * 0.012, 0.035, 3, 10), VMAT.paint, j % 3 ? CANVAS : 0x5a5848, place(x, by, face + d * (0.05 + j * 0.4)));
      drum(kit, 0.1, 0.1, 0.06, 10, 0xb9963e, x, by, face + d * (T.barrel + 0.02), V(0, 0, d));
      for (const j of [3.2, 6.0]) drum(kit, 0.155, 0.155, 0.16, 10, DARK, x, by, face + d * j, V(0, 0, d));
    }
    for (const s of [-1, 1]) {
      // The sights' hoods on the roof, the hatches behind, a rail and rungs at the back corner, the side's door.
      kit.box(0.5, 0.3, 0.7, VMAT.paint, LIGHT, s * 2.6, top + 0.12, t.z + d * 1.9);
      kit.box(0.3, 0.12, 0.03, VMAT.paint, IRON, s * 2.6, top + 0.17, t.z + d * 2.26);
      kit.box(0.8, 0.06, 0.8, VMAT.paint, LIGHT, s * 1.9, top + 0.04, t.z - d * 1.3);
      kit.box(0.1, 0.06, 0.4, VMAT.paint, IRON, s * 1.9, top + 0.09, t.z - d * 1.3);
      rungs(kit, s * 2.8, t.z - d * (T.back + 0.06), t.floor + 0.3, top, 'x');
      wire(kit, V(s * 0.8, top + 0.4, t.z - d * 3.3), V(s * 3.6, top + 0.4, t.z - d * 3.3), 0.025, LIGHT, 4);
      for (const x of [0.8, 2.2, 3.6]) wire(kit, V(s * x, top - 0.05, t.z - d * 3.3), V(s * x, top + 0.4, t.z - d * 3.3), 0.022, LIGHT, 4);
      drum(kit, 0.16, 0.16, 0.25, 8, LIGHT, s * 0.9, top + 0.12, t.z + d * 0.9);
    }
    // The ring the house turns on, bolted, and the barbette's flange.
    kit.add(new THREE.TorusGeometry(T.barbette + 0.02, 0.06, 4, 28).rotateX(Math.PI / 2), VMAT.paint, LIGHT, place(0, t.floor - 0.08, t.z));
    kit.add(new THREE.TorusGeometry(T.barbette + 0.02, 0.05, 4, 28).rotateX(Math.PI / 2), VMAT.paint, LIGHT, place(0, t.foot + 0.06, t.z));
  }
  for (const m of MOUNTS_100) {
    const y0 = FOCSLE_Y + MOUNT100.ringH;
    const back = m.z - m.dir * MOUNT100.halfLength;
    const top = y0 + MOUNT100.height;
    for (const s of [-1, 1]) {
      door(kit, m.x + s * 0.9, y0 - 0.1, back, m.dir > 0 ? Math.PI : 0, 0x58636a, 1.5);
      kit.box(0.4, 0.22, 0.5, VMAT.paint, LIGHT, m.x + s * 1.2, top + 0.08, m.z + m.dir * 0.4);
      kit.box(0.26, 0.09, 0.03, VMAT.paint, IRON, m.x + s * 1.2, top + 0.11, m.z + m.dir * 0.66);
    }
    kit.box(0.7, 0.06, 0.7, VMAT.paint, LIGHT, m.x, top + 0.03, m.z - m.dir * 0.9);
    rungs(kit, m.x, back - m.dir * 0.04, y0 + 0.2, top, 'x', 0.34);
    for (const k of [-0.55, 0.55]) for (let j = 0; j < 3; j++) kit.add(new THREE.TorusGeometry(0.2, 0.028, 3, 8), VMAT.paint, 0x5a5848, place(m.x + k, y0 + 1.17 + j * 0.03, m.z + m.dir * (MOUNT100.halfLength + j * 0.4)));
  }
  for (const m of MOUNTS_37) {
    const s = Math.sign(m.x);
    const y = m.y;
    // The shield before the layers, their seats and wheels, the sights' rings, ready rounds in a rack round the tub.
    for (const e of [-1, 1]) {
      kit.box(0.05, 0.62, 0.5, VMAT.paint, LIGHT, m.x + s * 0.5, y + 1.25, m.z + e * 0.62);
      kit.box(0.28, 0.05, 0.26, VMAT.paint, DARK, m.x - s * 0.55, y + 0.62, m.z + e * 0.6);
      kit.add(new THREE.TorusGeometry(0.13, 0.014, 3, 7).rotateY(Math.PI / 2), VMAT.paint, LIGHT, place(m.x + s * 0.2, y + 0.95, m.z + e * 0.58));
      kit.add(new THREE.TorusGeometry(0.11, 0.01, 3, 7).rotateY(Math.PI / 2), VMAT.paint, IRON, place(m.x + s * 0.55, y + 1.72, m.z + e * 0.3));
      drum(kit, 0.085, 0.05, 0.18, 6, DARK, m.x + s * 2.32, y + 2.02, m.z + e * 0.22, V(s * 0.92, 0.4, 0));
      kit.box(0.14, 0.3, 0.12, VMAT.paint, 0x8a7a45, m.x - s * 0.1, y + 1.28, m.z + e * 0.22);
    }
    kit.add(new THREE.TorusGeometry(MOUNT37.tub, 0.04, 3, 16).rotateX(Math.PI / 2), VMAT.paint, LIGHT, place(m.x, y + MOUNT37.tubH, m.z));
    for (let k = 0; k < 5; k++) {
      const a = Math.PI / 2 + s * (0.5 + k * 0.5);
      kit.box(0.2, 0.24, 0.07, VMAT.paint, 0x7d6c3a, m.x + Math.cos(a) * 1.16, y + 0.62, m.z + Math.sin(a) * 1.16, Math.PI / 2 - a);
    }
  }
  for (const d of SIDE_DIRECTORS) {
    const y = (SIDE_DIRECTOR.top + SIDE_DIRECTOR.headTop) / 2;
    kit.add(new THREE.TorusGeometry(SIDE_DIRECTOR.head * 0.99, 0.05, 4, 24).rotateX(Math.PI / 2), VMAT.paint, DARK, place(d.x, y, d.z));
    for (const e of [-1, 1]) drum(kit, 0.2, 0.2, 0.22, 10, IRON, d.x + e * 0.85, y + 0.25, d.z - 1.36, V(0, 0, -1));
    kit.add(new THREE.TorusGeometry(SIDE_DIRECTOR.r + 0.35, 0.03, 4, 18).rotateX(Math.PI / 2), VMAT.paint, LIGHT, place(d.x, SIDE_DIRECTOR.top - 0.9, d.z));
    rungs(kit, d.x, d.z + SIDE_DIRECTOR.r + 0.04, FOCSLE_Y + 0.4, SIDE_DIRECTOR.top - 0.2, 'x', 0.36);
  }
}

function bridge(kit: Kit): void {
  const B = BRIDGE;
  const [w0, w1] = [B.tier3.top - 1.25, B.tier3.top - 0.5];
  // The pilot house: frames round its band of glass, wipers, a brow over it, doors aft; the lower windows likewise.
  for (let x = -B.tier3.x; x <= B.tier3.x + 0.01; x += B.tier3.x / 5) kit.box(0.09, w1 - w0 + 0.08, 0.07, VMAT.paint, LIGHT, x, (w0 + w1) / 2, B.tier3.z0 - 0.04);
  for (const y of [w0 - 0.03, w1 + 0.03]) {
    kit.box(B.tier3.x * 2 + 0.12, 0.07, 0.07, VMAT.paint, LIGHT, 0, y, B.tier3.z0 - 0.04);
    for (const s of [-1, 1]) kit.box(0.07, 0.07, 5.5, VMAT.paint, LIGHT, s * (B.tier3.x + 0.04), y, B.tier3.z0 + 2.72);
  }
  for (const s of [-1, 1]) {
    for (let z = B.tier3.z0; z <= B.tier3.z0 + 5.51; z += 1.1) kit.box(0.07, w1 - w0 + 0.08, 0.09, VMAT.paint, LIGHT, s * (B.tier3.x + 0.04), (w0 + w1) / 2, z);
    for (const x of [1.2, 2.9]) wire(kit, V(s * x, w1, B.tier3.z0 - 0.08), V(s * (x - 0.3), w0 + 0.12, B.tier3.z0 - 0.08), 0.014, IRON, 4);
    door(kit, s * 2.4, TIER2_Y - 0.1, B.tier3.z1, 0, 0x58636a, 1.75);
    door(kit, s * 3.6, SHELTER_Y - 0.1, B.tier2.z1, 0, 0x58636a, 1.75);
    for (let z = B.tier2.z0 + 2.4; z < B.tier2.z1 - 1; z += 2.4) scuttle(kit, V(s * B.tier2.x, SHELTER_Y + 1.55, z), V(s, 0, 0), 0.17);
    // The wings: capping on the bulwark, a big signal lamp, a sidelight's screen, the chart of flags, a compass repeat.
    kit.box(0.16, 0.05, B.tier2.z1 - B.tier2.z0, VMAT.paint, LIGHT, s * B.tier2.x, TIER2_Y + 1.07, (B.tier2.z0 + B.tier2.z1) / 2);
    signalLamp(kit, s * (B.tier2.x - 0.7), TIER2_Y + 0.7, B.tier2.z1 - 3, (s * Math.PI) / 2, 0.24, 0.55);
    kit.box(0.05, 0.6, 1.3, VMAT.paint, IRON, s * (B.tier2.x + 0.08), TIER2_Y + 0.3, B.tier2.z0 + 4.5);
    drum(kit, 0.12, 0.12, 0.26, 8, s < 0 ? 0x8a1e18 : 0x1e6b34, s * (B.tier2.x + 0.22), TIER2_Y + 0.3, B.tier2.z0 + 4.2);
    kit.box(0.3, 0.9, 1.6, VMAT.paint, 0x59625f, s * (B.tier2.x - 0.3), TIER2_Y + 0.5, B.tier2.z1 - 5.2);
    for (let k = 0; k < 6; k++) kit.box(0.02, 0.22, 0.18, VMAT.paint, [0xb3261e, WHITE, 0x2a4b8c, 0xd9b53a, 0x2a4b8c, WHITE][k]!, s * (B.tier2.x - 0.46), TIER2_Y + 0.55, B.tier2.z1 - 5.83 + k * 0.25);
    drum(kit, 0.06, 0.05, 1.0, 8, LIGHT, s * (B.tier2.x - 0.6), TIER2_Y + 0.5, B.tier2.z0 + 0.7);
    drum(kit, 0.14, 0.14, 0.14, 12, WHITE, s * (B.tier2.x - 0.6), TIER2_Y + 1.07, B.tier2.z0 + 0.7);
  }
  kit.box(B.tier3.x * 2 + 0.7, 0.06, 0.5, VMAT.paint, LIGHT, 0, w1 + 0.2, B.tier3.z0 - 0.25);
  // The open bridge: its dodger of canvas on the rail, three pairs of glasses on posts, voice pipes, a table.
  const y = B.conning.top;
  const r = PLATFORMS[0]!.r;
  kit.add(new THREE.CylinderGeometry(r - 0.03, r - 0.03, 0.72, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9), VMAT.paint, CANVAS, place(0, y + 0.55, B.conning.z));
  kit.add(new THREE.CylinderGeometry(r - 0.05, r - 0.05, 0.72, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9).scale(-1, 1, 1), VMAT.paint, 0x6e6d5c, place(0, y + 0.55, B.conning.z));
  for (const a of [-0.9, 0, 0.9]) {
    const [x, z] = [Math.sin(a) * (r - 0.6), B.conning.z - Math.cos(a) * (r - 0.6)];
    drum(kit, 0.06, 0.05, 1.05, 8, LIGHT, x, y + 0.52, z);
    for (const e of [-0.08, 0.08]) drum(kit, 0.055, 0.045, 0.36, 8, IRON, x + Math.cos(a) * e, y + 1.14, z + Math.sin(a) * e, V(Math.sin(a), 0, -Math.cos(a)));
  }
  for (const x of [-0.5, -0.3]) drum(kit, 0.04, 0.07, 1.0, 8, 0xb9963e, x, y + 0.5, B.conning.z - 1.9);
  for (const q of PLATFORMS) if (q.r > 1) roundRail(kit, q.z, q.r - 0.06, q.top, Math.round(q.r * 4));
  // Up the tower: a ladder on its after side, lamps and boxes on it.
  rungs(kit, 0, B.tower.z + B.tower.r + 0.05, B.tier3.top + 3.2, B.tower.top, 'x', 0.42);
  for (const s of [-1, 1]) {
    drum(kit, 0.3, 0.3, 0.42, 14, DARK, s * 2.0, 20.2 + 1.05, B.tower.z - 1.3, V(s * 0.6, 0, -1));
    drum(kit, 0.26, 0.26, 0.02, 14, 0xcfd6d2, s * 2.0 + s * 0.115, 20.2 + 1.05, B.tower.z - 1.3 - 0.19, V(s * 0.6, 0, -1));
    wire(kit, V(s * 2.0, 20.2, B.tower.z - 1.3), V(s * 2.0, 20.95, B.tower.z - 1.3), 0.05, DARK, 5);
    // Signal halyards from the yard to the bridge's after rail.
    for (const x of [2.4, 3.6, 4.8]) halyard(kit, V(s * x, 33.95, B.mast.z), V(s * (x * 0.7 + 1.6), TIER2_Y + 1.05, B.tier2.z1 - 0.3));
    for (const x of [1.4, 3.0, 4.4]) drum(kit, 0.06, 0.09, 0.12, 6, 0xe6dfc6, s * x, 34.12, B.mast.z);
    drum(kit, 0.1, 0.1, 0.16, 8, WHITE, s * 5.45, 34.15, B.mast.z);
  }
}

/** The directors' dishes with ribs and feeds; the radars' lattices over the frames; lamps up the masts. */
function aerials(kit: Kit): void {
  for (const [z, top, arms] of [[BRIDGE.director.z, BRIDGE.director.top, BRIDGE.director.arms], [AFTER.director.z, AFTER.director.top, AFTER.director.arms]] as const) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      wire(kit, V(Math.cos(a) * 0.12, top + 1.0 + Math.sin(a) * 0.12, z - 1.32), V(Math.cos(a) * 1.04, top + 1.0 + Math.sin(a) * 1.04, z - 0.56), 0.02, DARK, 3);
    }
    kit.add(new THREE.TorusGeometry(1.06, 0.035, 4, 20), VMAT.paint, DARK, place(0, top + 1.0, z - 0.54));
    for (const s of [-1, 1]) {
      drum(kit, 0.2, 0.2, 0.06, 12, 0x27424a, s * arms, top - 1.3, z - 0.53, V(0, 0, -1));
      kit.box(0.5, 0.35, 0.4, VMAT.paint, LIGHT, s * 1.0, top + 0.17, z + 0.7);
      wire(kit, V(s * 2.1, top - 1.7, z + 0.35), V(s * (arms - 0.4), top - 1.7, z + 0.35), 0.03, LIGHT, 4);
    }
    rungs(kit, 0, z + 2.14, top - 2.5, top, 'x', 0.4);
  }
  latticeAerial(kit, 0, 35.8, BRIDGE.mast.z - 0.35, 6.4, 1.7, LIGHT);
  latticeAerial(kit, 0, 30.75, BRIDGE.mast.z - 0.55, 3.2, 1.2, LIGHT);
  latticeAerial(kit, 0, 27.4, MAINMAST.z - 0.2, 4.6, 1.5, LIGHT);
  rungs(kit, 0, BRIDGE.mast.z + BRIDGE.mast.r + 0.05, 25.8, 40, 'x', 0.36);
  rungs(kit, 0, MAINMAST.z + MAINMAST.r + 0.05, SHELTER_Y + 0.5, 26.6, 'x', 0.4);
  for (const [y, z] of [[32.6, BRIDGE.mast.z - 0.34], [37.8, BRIDGE.mast.z - 0.34], [32, MAINMAST.z - 0.5]] as const) {
    drum(kit, 0.12, 0.12, 0.2, 8, DARK, 0, y, z);
    drum(kit, 0.08, 0.08, 0.1, 8, WHITE, 0, y - 0.14, z);
  }
}

/** The funnels: a cage over the top, bands, rungs, stays; the boats, cranes, floats, lockers; what the lines take. */
function decks(kit: Kit): void {
  for (const f of FUNNELS) {
    const rake = (y: number) => f.z + (FUNNEL.rake * (y - FUNNEL.casingTop)) / (f.top - FUNNEL.casingTop);
    for (let k = -3; k <= 3; k++) {
      const zz = (k / 3.6) * FUNNEL.half;
      const x = FUNNEL.x * Math.sqrt(1 - (zz / FUNNEL.half) ** 2);
      wire(kit, V(-x, f.top + 0.05, rake(f.top) + zz), V(x, f.top + 0.05, rake(f.top) + zz), 0.035, IRON, 4);
    }
    for (const y of [FUNNEL.casingTop + 0.3, 15.2, 18.6]) kit.add(new THREE.TorusGeometry(1, 0.03, 3, 22).rotateX(Math.PI / 2).scale(FUNNEL.x + 0.03, 1.4, FUNNEL.half + 0.03), VMAT.paint, LIGHT, place(0, y, rake(y)));
    for (let y = FUNNEL.casingTop + 0.4; y < f.top - 0.3; y += 0.36) kit.box(0.4, 0.03, 0.05, VMAT.paint, LIGHT, 0, y, rake(y) - FUNNEL.half - 0.06);
    for (const s of [-1, 1]) for (const e of [-1, 1]) wire(kit, V(s * 1.5, f.top - 2.2, rake(f.top - 2.2) + e * 2.3), V(s * (DECKHOUSE.x - 0.3), SHELTER_Y, f.z + e * 6.5), 0.02, IRON, 3);
    // Slats in the casing's gratings; the siren.
    for (const s of [-1, 1]) for (let z = f.z - 4.2; z < f.z + 4.3; z += 0.42) kit.box(0.03, 0.36, 0.05, VMAT.paint, LIGHT, s * (FUNNEL.casingX + 0.03), FUNNEL.casingTop - 0.7, z);
    drum(kit, 0.09, 0.2, 0.5, 10, 0xb9963e, 0.7, f.top - 2.0, rake(f.top - 2) - FUNNEL.half - 0.1, V(0, 0.35, -1));
  }
  for (const b of BOATS) {
    const xm = (b.x0 + b.x1) / 2;
    const y = b.y1 - 0.4;
    const hw = (b.x1 - b.x0) / 2;
    for (const s of [-1, 1]) {
      // The gunwale's rubber, the cover's skirt and its lashings, the grab lines in bights along her side.
      wire(kit, V(xm + s * hw * 0.32, y, b.z0), V(xm + s * hw, y, b.z1), 0.06, 0x3a3226, 5);
      for (let k = 0; k < 8; k++) {
        const z = b.z0 + 2.9 + k * 1.08;
        const at = hw * (0.3 + (0.7 * (z - b.z0)) / (b.z1 - b.z0));
        wire(kit, V(xm + s * at, y - 0.5, z), V(xm, b.y1 + 0.06, z), 0.016, 0xc9bf9c, 3);
        wire(kit, V(xm + s * (at + 0.02), y - 0.1, z), V(xm + s * (at + 0.05), y - 0.32, z + 0.54), 0.014, 0xc9bf9c, 3);
        wire(kit, V(xm + s * (at + 0.05), y - 0.32, z + 0.54), V(xm + s * (at + 0.08), y - 0.1, z + 1.08), 0.014, 0xc9bf9c, 3);
      }
    }
    // Forward of the cover, open: a thwart, the engine's box and the coxswain's wheel; aft, rudder and screw.
    kit.box(hw * 0.75, 0.05, 0.3, VMAT.paint, 0x8a6a42, xm, y + 0.02, b.z0 + 1.9);
    kit.box(0.05, 0.62, 0.4, VMAT.paint, DARK, xm, b.y0 + 0.36, b.z1 + 0.18);
    drum(kit, 0.24, 0.24, 0.05, 8, 0xb9963e, xm, b.y0 + 0.36, b.z1 + 0.04, V(0, 0, 1));
  }
  for (const c of CRANES) {
    const s = Math.sign(c.x);
    const head = V(c.x - s * 1.2, c.top - 2.2, c.z - 9);
    drum(kit, 0.16, 0.16, 0.1, 10, DARK, head.x, head.y, head.z, V(1, 0, 0));
    wire(kit, head, V(head.x, head.y - 1.7, head.z), 0.018, IRON, 3);
    kit.add(new THREE.TorusGeometry(0.12, 0.03, 4, 10, Math.PI * 1.4), VMAT.paint, IRON, place(head.x, head.y - 1.84, head.z));
    // Bracing along the jib, and the winch at its foot.
    for (let k = 1; k < 8; k++) kit.box(0.05, 0.3, 0.05, VMAT.paint, LIGHT, c.x - (s * 1.2 * k) / 8, c.top - 0.6 - (1.6 * k) / 8 + 0.12, c.z - (9 * k) / 8);
    drum(kit, 0.28, 0.28, 0.6, 12, DARK, c.x, SHELTER_Y + 0.55, c.z + 0.6, V(1, 0, 0));
  }
  for (const s of [-1, 1]) {
    const x = s * (DECKHOUSE.x + 0.06);
    // Rims, dogs and coamings to the deckhouse's scuttles and doors; floats stowed flat against it; hose boxes; lamps.
    for (let z = DECKHOUSE.z0 + 2.5; z < DECKHOUSE.z1 - 2; z += 3) kit.add(new THREE.RingGeometry(0.17, 0.25, 8).rotateY((s * Math.PI) / 2), VMAT.paint, LIGHT, place(x, FOCSLE_Y + 1.65, z));
    for (let z = DECKHOUSE.z0 + 4; z < DECKHOUSE.z1 - 2; z += 9) {
      door(kit, s * (DECKHOUSE.x + 0.04), FOCSLE_Y - 0.1, z, (s * Math.PI) / 2, 0x58636a, 1.75);
      kit.box(0.12, 0.14, 0.12, VMAT.paint, 0xe8e4d2, x + s * 0.06, FOCSLE_Y + 2.2, z);
      kit.box(0.18, 0.5, 0.4, VMAT.paint, 0xa3261b, x + s * 0.06, FOCSLE_Y + 0.95, z + 0.95);
    }
    for (const z of [-33.5, -8, 19.5, 34.5]) lifeFloat(kit, x + s * 0.12, FOCSLE_Y + 1.2, z + 1.2, 1.5, 2.3, 0, Math.PI / 2);
    // Bitts, fairleads and coils along the deck's edge where nobody goes; reels of wire by them.
    for (const z of [-95, -76, 80, 100]) {
      const y = z < BREAK_Z ? deckAt(z) : QUARTER_Y;
      const h = deckHalfAt(z);
      bitts(kit, s * Math.max(0.8, h - 0.75), y, z, IRON, { r: 0.17, h: 0.62, gap: 0.62 });
      fairlead(kit, s * (h - 0.16), y, z - 1.8, DARK, 0, 0.7);
      if (Math.abs(z) < 90) coil(kit, s * Math.max(0.3, h - 1.6), y, z, 0.34);
    }
    for (const z of [-24.6, 0.4, 31]) locker(kit, s * 5.05, FOCSLE_Y, z, 0.6, 0.7, 1.2, 0x58636a);
  }
  hatch(kit, 0, deckAt(-93), -93, 1.1, 1.3, 0x58636a, 0.3);
  hatch(kit, 0, QUARTER_Y, 98, 1.1, 1.3, 0x58636a, 0.3);
  // The awning, furled along its ridge wire at the break, stopped every metre.
  for (const [a, b] of [[-7.2, -0.2], [0.2, 7.2]] as const) {
    drum(kit, 0.13, 0.13, b - a, 8, CANVAS, (a + b) / 2, FOCSLE_Y + 1.12, BREAK_Z, V(1, 0, 0));
    for (let x = a + 0.6; x < b; x += 1.1) kit.add(new THREE.TorusGeometry(0.135, 0.016, 3, 8).rotateY(Math.PI / 2), VMAT.paint, 0xc9bf9c, place(x, FOCSLE_Y + 1.12, BREAK_Z));
  }
  // Lifebuoys on the quarterdeck's rail and by the ladder.
  for (const s of [-1, 1]) for (const z of [60, 90]) {
    const m = place(s * (deckHalfAt(z) - 0.02), QUARTER_Y + 0.66, z, Math.PI / 2);
    kit.add(new THREE.TorusGeometry(0.3, 0.07, 6, 16), VMAT.paint, WHITE, m);
    for (let k = 0; k < 4; k++) kit.add(new THREE.TorusGeometry(0.3, 0.073, 6, 3, 0.4).rotateZ((k * Math.PI) / 2 + 0.6), VMAT.paint, FLOAT, m);
  }
}

export function cruiserGear(kit: Kit, shell: ShellAt): void {
  side(kit, shell);
  guns(kit);
  bridge(kit);
  aerials(kit);
  decks(kit);
}
