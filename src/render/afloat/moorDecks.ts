import * as THREE from 'three';
import { Kit, VMAT, place, type Hull } from '../vessels';
import { coil, fairlead, grabRail, windowFrames } from './deckGear';
import { shade } from './fitOut';

/**
 * Gull Britannia: (craft3; review 10, B-14) the moored fleet's decks, seen by a gull that has come down among them: the
 * cockpit's coamings, sole and seats, the companionway, a skylight, handrails, the samson post and the anchor in its
 * chocks, a crabber's hauler, fish boxes and net, an open boat's bottom boards and rowlocks.
 *
 * Each is one geometry in the fleet's paint, drawn as a third instance beside the boat's near model and only within
 * DECK_NEAR_M of the camera (src/render/berthed.ts): no draw call more, and nothing in a view from the nest. None of it
 * is in a boat's model, so her measured shape and the bake know nothing of it: everything stands on the deck or on the
 * parts already there, low where a gull walks, and nothing a gull stands on is lowered.
 * Model frame as fleet1967.ts: 10 m long, x starboard, y up, bow towards -z.
 */

/** How near (m, on the plan) a moored boat's deck gear is drawn. */
export const DECK_NEAR_M = 45;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const P = VMAT.paint;
const MAHOGANY = 0x7a4a2a;
const TEAK = 0x9a7a4e;
const BRONZE = 0xa88a4a;
const IRON = 0x3a3d3f;
const GALV = 0x8f9396;
const ROPE = 0xb59a68;
const DARK = 0x2a231c;
const PANE = 0x26343f;

/** A box without its underside (ten triangles): for what stands on something. */
function stand(k: Kit, w: number, h: number, l: number, c: number, x: number, foot: number, z: number, yaw = 0): void {
  const g = new THREE.BoxGeometry(w, h, l);
  const i = Array.from(g.index!.array);
  g.setIndex([...i.slice(0, 18), ...i.slice(24)]); // faces in order: +x -x +y -y +z -z
  k.add(g, P, c, place(x, foot + h / 2, z, yaw));
}

/** A flat sheet facing up. */
function mat(k: Kit, w: number, l: number, c: number, x: number, y: number, z: number): void {
  k.add(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), P, c, place(x, y, z));
}

/** Slats fore and aft over a dark sole: a grating or a teak sole. */
function sole(k: Kit, w: number, l: number, x: number, y: number, z: number, c = TEAK, pitch = 0.13): void {
  mat(k, w, l, DARK, x, y + 0.004, z);
  const n = Math.max(2, Math.round(w / pitch));
  for (let i = 0; i < n; i++) stand(k, (w / n) * 0.8, 0.018, l, c, x - w / 2 + (w * (i + 0.5)) / n, y + 0.002, z);
}

/** Four boards on edge round a w by l opening (outside), t thick, h high, with a paler capping. */
function coaming(k: Kit, w: number, l: number, h: number, t: number, c: number, x: number, y: number, z: number): void {
  for (const s of [-1, 1]) {
    stand(k, t, h, l, c, x + s * (w / 2 - t / 2), y, z);
    stand(k, w - 2 * t, h, t, c, x, y, z + s * (l / 2 - t / 2));
    stand(k, t * 1.6, 0.025, l + t * 0.6, shade(c, 1.35), x + s * (w / 2 - t / 2), y + h, z);
    stand(k, w - 2.6 * t, 0.025, t * 1.6, shade(c, 1.35), x, y + h, z + s * (l / 2 - t / 2));
  }
}

/** A round post with a pin through its head, on a pad: the samson post, the cable round it. */
function samson(k: Kit, y: number, z: number, c: number, u = 1): void {
  stand(k, 0.34 * u, 0.03, 0.34 * u, shade(c, 0.8), 0, y - 0.01, z);
  stand(k, 0.15 * u, 0.42 * u, 0.15 * u, c, 0, y, z);
  k.rod(V(-0.17 * u, y + 0.3 * u, z), V(0.17 * u, y + 0.3 * u, z), 0.02 * u, P, BRONZE, 5);
  for (const d of [0.12, 0.17]) k.add(new THREE.TorusGeometry(0.115 * u, 0.026 * u, 3, 8).rotateX(Math.PI / 2), P, ROPE, place(0, y + d * u, z));
}

/** The bow: samson post, the cable forward to a roller at the stem, fairleads, an anchor in its chocks, a coil. */
function bow(k: Kit, h: Hull, o: { post: number; timber?: number; metal?: number; anchorZ?: number }): void {
  const metal = o.metal ?? BRONZE;
  const y = h.deck(o.post);
  samson(k, y, o.post, o.timber ?? TEAK);
  const rz = -4.72;
  const ry = h.sheer(rz) + 0.05;
  // The roller between two cheeks on the stem head, the mooring over it.
  for (const s of [-1, 1]) stand(k, 0.025, 0.14, 0.34, metal, s * 0.07, h.deck(rz) - 0.02, rz);
  stand(k, 0.14, Math.max(0.03, ry - h.deck(rz)), 0.3, shade(metal, 0.8), 0, h.deck(rz) - 0.02, rz);
  k.add(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 6).rotateZ(Math.PI / 2), P, IRON, place(0, ry + 0.05, rz - 0.08));
  k.rod(V(0, y + 0.15, o.post), V(0, ry + 0.11, rz - 0.06), 0.026, P, ROPE, 4);
  for (const s of [-1, 1]) {
    const fz = -4.2;
    fairlead(k, s * Math.max(0.1, h.half(fz) - 0.05), h.sheer(fz), fz, metal, s * -0.32, 0.26);
  }
  if (o.anchorZ !== undefined) {
    // A fisherman's anchor stowed flat: shank, stock folded along it, two arms and their palms, on two chocks.
    const az = o.anchorZ;
    const ay = h.deck(az) + 0.05;
    const x = 0.42;
    for (const d of [-0.38, 0.32]) stand(k, 0.24, 0.05, 0.07, TEAK, x, ay - 0.06, az + d);
    k.rod(V(x, ay + 0.02, az - 0.5), V(x, ay + 0.02, az + 0.45), 0.025, P, GALV, 5);
    k.rod(V(x + 0.07, ay + 0.02, az - 0.5), V(x + 0.07, ay + 0.02, az + 0.3), 0.018, P, GALV, 4);
    for (const s of [-1, 1]) {
      k.rod(V(x, ay + 0.02, az + 0.45), V(x + s * 0.24, ay + 0.02, az + 0.28), 0.024, P, GALV, 4);
      stand(k, 0.1, 0.03, 0.13, GALV, x + s * 0.24, ay, az + 0.26, s * 0.6);
    }
    coil(k, -0.4, h.deck(az) - 0.005, az, 0.22, ROPE);
  }
}

/** Horns on the cleats fitOut left as blocks (at the bow and the quarters), a line made fast on the after ones. */
function cleats(k: Kit, h: Hull, metal = BRONZE): void {
  for (const z of [-4.45, 4.4]) for (const s of [-1, 1]) {
    const x = s * Math.max(0.15, h.deckHalf(z) - 0.18);
    const y = h.deck(z) + 0.075;
    k.rod(V(x, y + 0.02, z - 0.19), V(x, y + 0.02, z + 0.19), 0.022, P, metal, 5);
    if (z > 0) k.add(new THREE.TorusGeometry(0.075, 0.02, 3, 8).rotateX(Math.PI / 2), P, ROPE, place(x, y, z));
  }
}

/** The socket an ensign staff stands in: a chock from the deck to the staff's foot and a brass collar round it. */
function socket(k: Kit, h: Hull, at: { y: number; z: number }, size = 1): void {
  const foot = h.deck(at.z) - 0.03;
  stand(k, 0.09 * size, Math.max(0.05, at.y - foot + 0.03), 0.12 * size, MAHOGANY, 0, foot, at.z);
  k.add(new THREE.CylinderGeometry(0.036 * size, 0.045 * size, 0.12, 6), P, BRONZE, place(0, at.y + 0.07, at.z + 0.012 * size));
  // The halyard's cleat a hand up the staff.
  k.box(0.02, 0.02, 0.1, P, BRONZE, 0, at.y + 0.3 * size, at.z + 0.075 * size);
}

/** Handrails along a coachroof's top, each side. */
function handrails(k: Kit, x: number, y: number, z0: number, z1: number, c: number, n = 4): void {
  for (const s of [-1, 1]) grabRail(k, Array.from({ length: n + 1 }, (_, i) => V(s * x, y - 0.01, z0 + ((z1 - z0) * i) / n)), c, 0.08, 0.02);
}

/** A skylight: a coaming and two sloping lids with a barred pane in each. */
function skylight(k: Kit, y: number, z: number, w = 0.56, l = 0.62, c = MAHOGANY): void {
  stand(k, w, 0.1, l, c, 0, y - 0.01, z);
  const a = 0.42;
  for (const s of [-1, 1]) {
    const lid = (ww: number, ll: number, t: number, up: number, col: number) => k.add(new THREE.BoxGeometry(ww, t, ll), P, col, place(s * (w / 4), y + 0.13 + up, z, 0, 0, -s * a));
    lid(w / 2 + 0.05, l + 0.06, 0.03, 0, shade(c, 1.2));
    lid(w / 2 - 0.1, l - 0.12, 0.012, 0.02, PANE);
    for (const d of [-0.12, 0, 0.12]) k.add(new THREE.BoxGeometry(w / 2 - 0.08, 0.012, 0.014), P, BRONZE, place(s * (w / 4), y + 0.163, z + d, 0, 0, -s * a));
  }
  for (const s of [-1, 1]) k.add(new THREE.CircleGeometry(w / 2, 3).rotateZ(Math.PI / 2).scale(1, 0.32, 1), P, shade(c, 0.9), place(0, y + 0.13, z + s * (l / 2), s > 0 ? 0 : Math.PI));
}

/** A mushroom ventilator. */
function vent(k: Kit, x: number, y: number, z: number, c = BRONZE): void {
  k.add(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 6, 1, true), P, c, place(x, y + 0.04, z));
  k.add(new THREE.ConeGeometry(0.11, 0.05, 8), P, shade(c, 1.15), place(x, y + 0.11, z));
}

/** The way below on a bulkhead facing aft at z: a sliding hatch on its runners, two doors with louvres and a latch. */
function companion(k: Kit, x: number, foot: number, top: number, z: number, w: number, c: number): void {
  const H = top - foot;
  k.add(new THREE.PlaneGeometry(w + 0.1, H), P, shade(c, 0.55), place(x, foot + H / 2, z + 0.006));
  for (const s of [-1, 1]) {
    const dx = x + s * (w / 4 + 0.005);
    k.add(new THREE.BoxGeometry(w / 2 - 0.02, H - 0.06, 0.03), P, shade(c, 1.2), place(dx, foot + H / 2, z + 0.014));
    for (let i = 0; i < 3; i++) k.add(new THREE.PlaneGeometry(w / 2 - 0.12, 0.022), P, shade(c, 0.5), place(dx, foot + H * (0.55 + i * 0.11), z + 0.031));
    stand(k, 0.035, 0.03, w * 0.9, shade(c, 1.35), x + s * (w / 2), top + 0.02, z - w * 0.45);
  }
  k.box(0.05, 0.05, 0.03, P, BRONZE, x + 0.03, foot + H * 0.42, z + 0.04);
  stand(k, w - 0.02, 0.045, w * 0.8, shade(c, 1.1), x, top + 0.015, z - w * 0.38);
}

/** A sheet winch on its pad. */
function winch(k: Kit, x: number, y: number, z: number): void {
  k.add(new THREE.CylinderGeometry(0.055, 0.075, 0.13, 8), P, BRONZE, place(x, y + 0.06, z));
  k.add(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 8), P, shade(BRONZE, 1.2), place(x, y + 0.13, z));
}

/** Halyards coiled on their pins at a mast's foot, and the mast's coat. */
function mastFoot(k: Kit, y: number, z: number): void {
  k.add(new THREE.CylinderGeometry(0.11, 0.17, 0.12, 8, 1, true), P, 0xc9b98f, place(0, y + 0.05, z));
  for (const s of [-1, 1]) for (const d of [0.55, 0.85]) {
    k.box(0.05, 0.03, 0.12, P, BRONZE, s * 0.11, y + d, z + 0.02);
    k.add(new THREE.TorusGeometry(0.09, 0.018, 3, 8).rotateY(Math.PI / 2).scale(1, 1.5, 1), P, ROPE, place(s * 0.13, y + d - 0.12, z + 0.02));
  }
}

/** Seats along both sides of a well, on their fronts. */
function sideSeats(k: Kit, w: number, l: number, y: number, z: number, h: number, d: number, c: number): void {
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - d / 2);
    stand(k, d - 0.03, h, l, shade(c, 0.75), x, y, z);
    for (let i = 0; i < 3; i++) stand(k, d / 3 - 0.018, 0.022, l, TEAK, x + (i - 1) * (d / 3), y + h, z);
  }
}

/** A steering wheel facing aft at (x, y, z): rim, spokes, boss. */
function wheel(k: Kit, x: number, y: number, z: number, r = 0.2): void {
  k.add(new THREE.TorusGeometry(r, 0.018, 4, 12), P, MAHOGANY, place(x, y, z + 0.07));
  for (let i = 0; i < 3; i++) k.add(new THREE.BoxGeometry(r * 2.3, 0.022, 0.018), P, MAHOGANY, new THREE.Matrix4().makeTranslation(x, y, z + 0.07).multiply(new THREE.Matrix4().makeRotationZ((i * Math.PI) / 3)));
  k.add(new THREE.CylinderGeometry(0.035, 0.035, 0.11, 6).rotateX(Math.PI / 2), P, BRONZE, place(x, y, z + 0.045));
}

/** A lifebuoy flat against a face: cork painted white with red bands; `yaw` 0 faces aft. */
function buoy(k: Kit, x: number, y: number, z: number, yaw: number, r = 0.22): void {
  for (let i = 0; i < 4; i++) for (const [a0, a1, c] of [[0, 0.62, 0xeeece4], [0.62, 1, 0xa3202a]] as const) {
    k.add(new THREE.TorusGeometry(r, r * 0.26, 5, a0 === 0 ? 3 : 2, ((a1 - a0) * Math.PI) / 2).rotateZ(((i + a0) * Math.PI) / 2), P, c, place(x, y, z, yaw));
  }
}

/** A wooden fish box, open, with slatted sides; something in it or nothing. */
function fishBox(k: Kit, x: number, y: number, z: number, yaw: number, inside: number): void {
  const at = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  const b = (w: number, h: number, l: number, c: number, px: number, py: number, pz: number) => k.add(new THREE.BoxGeometry(w, h, l), P, c, at.clone().multiply(place(px, py, pz)));
  for (const s of [-1, 1]) {
    for (const h of [0.05, 0.15]) {
      b(0.02, 0.08, 0.7, 0xa8895c, s * 0.21, h, 0);
      b(0.4, 0.08, 0.02, 0x9a7a4e, 0, h, s * 0.34);
    }
    b(0.42, 0.03, 0.03, 0x8a6a42, 0, 0.17, s * 0.37);
  }
  b(0.4, 0.02, 0.68, inside, 0, 0.09, 0);
}

export interface CutterDeck { deck: number; roofW: number; cz: number; cl: number; cy: number; ch: number; cockpitZ: number; ensign: { y: number; z: number }; staysails?: boolean; mastZ: number }

/** A cutter's (yawl's, ketch's) deck: the doghouse's lights and doors, skylight, rails, cockpit and foredeck. */
export function cutterDeck(k: Kit, h: Hull, o: CutterDeck): void {
  const top = o.cy + o.ch + 0.05;
  const aft = o.cz + o.cl / 2;
  handrails(k, o.roofW / 2 - 0.2, top, o.cz - 1.1, aft - 1.0, MAHOGANY);
  skylight(k, top, o.cz - 0.35);
  for (const s of [-1, 1]) {
    vent(k, s * 0.5, top, o.cz - 1.25);
    windowFrames(k, s * (o.roofW / 2), s, o.cy + 0.3 * o.ch, o.cy + 0.7 * o.ch, o.cz - o.cl / 2 + 0.45, aft - 0.12, 0.62, shade(MAHOGANY, 1.35), 0.012);
    // The doghouse's lights: a dark pane in a pale frame each side, and two looking forward.
    k.box(0.02, 0.22, 0.6, P, 0xc9a877, s * 0.452, o.cy + 0.7, aft - 0.4);
    k.box(0.02, 0.16, 0.24, P, PANE, s * 0.458, o.cy + 0.7, aft - 0.55);
    k.box(0.02, 0.16, 0.24, P, PANE, s * 0.458, o.cy + 0.7, aft - 0.25);
    k.box(0.36, 0.17, 0.02, P, PANE, s * 0.21, o.cy + 0.7, aft - 0.806);
  }
  // The doghouse top: a canvas deck and its moulding, the hatch in it.
  stand(k, 0.98, 0.035, 0.88, 0xd9cfb4, 0, o.cy + 0.845, aft - 0.4);
  companion(k, 0, o.cy + 0.2, o.cy + 0.86, aft, 0.56, MAHOGANY);
  mastFoot(k, top - 0.01, o.mastZ);
  // The cockpit round the well that is already there: coaming, a laid sole on it, seats, winches, the sheet's horse.
  const z = o.cockpitZ;
  const y = h.deck(z);
  const c = MAHOGANY;
  coaming(k, 1.36, 1.6, 0.34, 0.07, c, 0, y - 0.02, z);
  sole(k, 0.6, 1.4, 0, y + 0.18, z);
  sideSeats(k, 1.2, 1.4, y + 0.18, z, 0.07, 0.3, c);
  for (const s of [-1, 1]) {
    stand(k, 0.15, 0.2, 0.2, shade(c, 0.9), s * 0.75, y - 0.02, z - 0.35);
    winch(k, s * 0.75, y + 0.17, z - 0.35);
    coil(k, s * 0.86, y - 0.03, z + 0.35, 0.13, ROPE);
  }
  // The rudder's head the tiller comes out of, and the mainsheet's block and falls.
  const rz = 3.62;
  stand(k, 0.15, 0.36, 0.17, shade(c, 0.85), 0, h.deck(rz) - 0.02, rz);
  k.box(0.17, 0.05, 0.19, P, BRONZE, 0, h.deck(rz) + 0.31, rz);
  const hy = h.deck(4.0) - 0.01;
  k.rod(V(-0.45, hy + 0.09, 4.0), V(0.45, hy + 0.09, 4.0), 0.02, P, BRONZE, 5);
  for (const s of [-1, 1]) k.rod(V(s * 0.45, hy - 0.02, 4.0), V(s * 0.45, hy + 0.1, 4.0), 0.025, P, BRONZE, 5);
  k.box(0.07, 0.12, 0.08, P, TEAK, 0, hy + 0.15, 4.0);
  coil(k, 0.35, hy - 0.02, 4.32, 0.15, ROPE);
  bow(k, h, { post: -3.75, anchorZ: -3.35 });
  cleats(k, h);
  socket(k, h, o.ensign);
}

/** A sloop's deck: her cockpit aft of the coachroof, laid on the deck, the tiller over it. */
export function sloopDeck(k: Kit, h: Hull, o: { cz: number; cl: number; cy: number; ch: number; roofW: number; mastZ: number; trim: number; ensign: { y: number; z: number; k: number }; washing?: { a: THREE.Vector3; b: THREE.Vector3; n: number; shroud: THREE.Vector3 } }): void {
  const top = o.cy + o.ch + 0.05;
  const aft = o.cz + o.cl / 2;
  handrails(k, o.roofW / 2 - 0.3, top, o.cz - 0.9, aft - 0.75, MAHOGANY);
  skylight(k, top, o.cz + 0.15);
  for (const s of [-1, 1]) {
    vent(k, s * 0.45, top, o.cz - 1.2);
    windowFrames(k, s * (o.roofW / 2 - 0.04), s, o.cy + 0.3 * o.ch, o.cy + 0.7 * o.ch, o.cz - o.cl / 2 + 0.65, aft - 0.12, 0.6, shade(MAHOGANY, 1.35), 0.024);
  }
  companion(k, 0, o.cy + 0.03, top - 0.05, aft, 0.6, MAHOGANY);
  mastFoot(k, top - 0.01, o.mastZ);
  const z0 = aft + 0.02;
  const z1 = 3.45;
  const z = (z0 + z1) / 2;
  const l = z1 - z0;
  const y = h.deck(z);
  const w = 1.7;
  coaming(k, w, l, 0.3, 0.06, MAHOGANY, 0, y - 0.03, z);
  sole(k, w - 0.9, l - 0.12, 0, y, z);
  sideSeats(k, w - 0.12, l - 0.12, y, z, 0.16, 0.4, MAHOGANY);
  for (const s of [-1, 1]) {
    stand(k, 0.15, 0.2, 0.2, shade(MAHOGANY, 0.9), s * (w / 2 + 0.08), y - 0.05, z - 0.2);
    winch(k, s * (w / 2 + 0.08), y + 0.14, z - 0.2);
    // Cushions left out on one side, a coil on the other.
    if (s > 0) for (const d of [-0.45, 0.35]) stand(k, 0.34, 0.06, 0.7, o.trim, s * (w / 2 - 0.27), y + 0.18, z + d);
    else coil(k, s * (w / 2 - 0.27), y + 0.18, z + 0.3, 0.14, ROPE);
  }
  const hy = h.deck(3.9) - 0.02;
  k.rod(V(-0.5, hy + 0.09, 3.9), V(0.5, hy + 0.09, 3.9), 0.02, P, BRONZE, 5);
  for (const s of [-1, 1]) k.rod(V(s * 0.5, hy - 0.02, 3.9), V(s * 0.5, hy + 0.1, 3.9), 0.025, P, BRONZE, 5);
  k.box(0.07, 0.12, 0.08, P, TEAK, 0, hy + 0.15, 3.9);
  bow(k, h, { post: -3.85, anchorZ: -3.75 });
  cleats(k, h);
  socket(k, h, o.ensign, o.ensign.k);
  if (o.washing) {
    // The crew's line made fast: a lanyard to the shroud forward, a boathook lashed upright aft; a peg to a corner.
    const { a, b, n, shroud } = o.washing;
    k.rod(a, shroud, 0.012, P, 0xd8d4c8, 3);
    k.rod(V(b.x, h.deck(b.z) - 0.03, b.z), b.clone().setY(b.y + 0.25), 0.022, P, 0xb08a55, 5);
    for (let i = 0; i < n; i++) {
      const p = a.clone().lerp(b, (i + 0.7) / (n + 0.6));
      for (const d of [-0.1, 0.1]) k.box(0.035, 0.09, 0.018, P, 0xc9a877, p.x, p.y - 0.01 - (d * (b.y - a.y)) / a.distanceTo(b) * -1, p.z + d);
    }
  }
}

/** A cabin launch's open cockpit: laid sole, side benches, engine casing, wheel and doors on the bulkhead. */
export function launchDeck(k: Kit, h: Hull, o: { cz: number; cl: number; cy: number; ch: number; w: number; beam: number; house: number; ensign: { y: number; z: number } }): void {
  const aft = o.cz + o.cl / 2;
  const top = o.cy + o.ch + 0.06;
  const pale = o.house === MAHOGANY ? 0xc9a877 : MAHOGANY;
  handrails(k, o.w / 2 - 0.2, top, o.cz - 0.9, aft - 0.2, MAHOGANY, 5);
  for (const s of [-1, 1]) windowFrames(k, s * (o.w / 2), s, o.cy + 0.35 * o.ch, o.cy + 0.78 * o.ch, o.cz - o.cl / 2 + 0.7, aft - 0.1, 0.75, pale, 0.012);
  companion(k, -0.25, o.cy + 0.02, top - 0.12, aft, 0.62, MAHOGANY);
  wheel(k, 0.6, o.cy + 0.72, aft, 0.21);
  k.box(0.34, 0.1, 0.05, P, DARK, 0.6, o.cy + 1.0, aft + 0.02);
  const z0 = aft + 0.05;
  const z1 = 3.3;
  const z = (z0 + z1) / 2;
  const y = h.deck(z);
  sole(k, 1.3, z1 - z0, 0, y, z, TEAK, 0.16);
  for (const s of [-1, 1]) {
    stand(k, 0.4, 0.2, z1 - z0, shade(MAHOGANY, 0.8), s * 0.95, y - 0.03, z);
    for (let i = 0; i < 3; i++) stand(k, 0.115, 0.022, z1 - z0, TEAK, s * 0.95 + (i - 1) * 0.135, y + 0.17, z);
    // The coaming along the side deck, outside the benches.
    stand(k, 0.05, 0.34, 3.85 - z0, MAHOGANY, s * 1.18, y - 0.04, (z0 + 3.85) / 2);
    stand(k, 0.09, 0.025, 3.9 - z0, shade(MAHOGANY, 1.35), s * 1.18, y + 0.3, (z0 + 3.9) / 2);
  }
  // The engine under a low casing with a brass vent, the after seat's cushions, a boathook on the roof.
  stand(k, 0.72, 0.24, 1.0, MAHOGANY, 0, y, 1.75);
  stand(k, 0.8, 0.03, 1.08, shade(MAHOGANY, 1.3), 0, y + 0.24, 1.75);
  for (const s of [-1, 1]) k.box(0.02, 0.05, 0.3, P, BRONZE, s * 0.365, y + 0.13, 1.75);
  const sy = h.deck(3.6) + 0.355;
  for (const x of [-0.68, 0, 0.68]) stand(k, 0.64, 0.055, 0.46, 0x2f5a3a, x, sy, 3.6);
  k.rod(V(0.3, top + 0.03, o.cz - 1.0), V(0.3, top + 0.03, o.cz + 1.4), 0.022, P, 0xb08a55, 5);
  for (const d of [-0.7, 1.1]) stand(k, 0.07, 0.05, 0.05, MAHOGANY, 0.3, top - 0.01, o.cz + d);
  buoy(k, -0.85, o.cy + 0.75, aft + 0.055, 0, 0.17);
  bow(k, h, { post: -4.05 });
  coil(k, 0.3, h.deck(-3.7) - 0.01, -3.7, 0.17, ROPE);
  cleats(k, h);
  socket(k, h, o.ensign);
}

/** A motor-sailer: frames to the wheelhouse, its door, a well aft with seats, the foredeck's gear. */
export function motorSailerDeck(k: Kit, h: Hull, o: { wz: number; wl: number; wy: number; wh: number; w: number; mastZ: number; ensign: { y: number; z: number } }): void {
  const aft = o.wz + o.wl / 2;
  const top = o.wy + o.wh + 0.07;
  const pale = 0xc9a877;
  for (const s of [-1, 1]) windowFrames(k, s * (o.w / 2), s, o.wy + 0.4 * o.wh, o.wy + 0.85 * o.wh, o.wz - o.wl / 2 + 0.4, aft - 0.15, 0.8, pale, 0.012);
  for (const x of [-0.95, -0.32, 0.32, 0.95]) k.box(0.05, 0.75, 0.04, P, pale, x, o.wy + 0.62 * o.wh, o.wz - o.wl / 2 + 0.05);
  companion(k, 0, o.wy + 0.03, top - 0.15, aft, 0.66, MAHOGANY);
  handrails(k, 0.85, top, o.wz - 0.9, o.wz + 0.9, MAHOGANY, 3);
  // On the wheelhouse top: a lamp, a horn, the liferaft that was a cork float.
  stand(k, 0.7, 0.13, 1.1, 0xe9e4d6, -0.1, top - 0.01, o.wz + 0.2);
  for (const d of [-0.3, 0.3]) k.box(0.72, 0.145, 0.035, P, ROPE, -0.1, top + 0.062, o.wz + 0.2 + d);
  const y = h.deck(2.75);
  const [z0, z1] = [aft + 0.12, 3.9];
  const z = (z0 + z1) / 2;
  coaming(k, 1.9, z1 - z0, 0.32, 0.06, MAHOGANY, 0, y - 0.03, z);
  sole(k, 0.95, z1 - z0 - 0.12, 0, y, z, TEAK, 0.14);
  sideSeats(k, 1.78, z1 - z0 - 0.12, y, z, 0.18, 0.42, MAHOGANY);
  for (const d of [-0.55, 0.45]) stand(k, 0.36, 0.06, 0.85, 0x8a2f26, -0.68, y + 0.2, z + d);
  buoy(k, 0.75, o.wy + 0.55, aft + 0.055, 0, 0.19);
  mastFoot(k, h.deck(o.mastZ) - 0.02, o.mastZ);
  vent(k, 0.4, h.deck(-1.6), -1.6);
  vent(k, -0.4, h.deck(-1.6), -1.6);
  bow(k, h, { post: -4.1, anchorZ: -2.9 });
  cleats(k, h);
  socket(k, h, o.ensign);
}

/** A crabber's working deck: the hauler on its stand, netting on the pots, fish boxes, the hold, net and dans. */
export function crabberDeck(k: Kit, h: Hull, o: { wz: number; wy: number; house: number }): void {
  // The hauler: its pedestal and gearbox under the drum that is there, cheeks, a lever, a guide roller at the rail.
  const zy = h.deck(-0.5);
  stand(k, 0.34, 0.05, 0.4, IRON, 0.8, zy - 0.02, -0.5);
  stand(k, 0.16, 0.72, 0.18, 0x4a6b52, 0.7, zy, -0.5);
  k.box(0.2, 0.26, 0.3, P, 0x4a6b52, 0.7, zy + 0.7, -0.5);
  for (const x of [0.79, 1.01]) k.add(new THREE.CylinderGeometry(0.27, 0.27, 0.025, 10).rotateZ(Math.PI / 2), P, GALV, place(x, zy + 0.7, -0.5));
  k.rod(V(0.7, zy + 0.8, -0.38), V(0.66, zy + 1.08, -0.28), 0.018, P, 0xa3202a, 5);
  const rail = h.half(-0.5);
  k.rod(V(rail - 0.06, h.sheer(-0.5) - 0.03, -0.72), V(rail - 0.06, h.sheer(-0.5) + 0.34, -0.72), 0.025, P, GALV, 5);
  k.rod(V(rail - 0.06, h.sheer(-0.5) - 0.03, -0.28), V(rail - 0.06, h.sheer(-0.5) + 0.34, -0.28), 0.025, P, GALV, 5);
  k.rod(V(rail - 0.06, h.sheer(-0.5) + 0.3, -0.74), V(rail - 0.06, h.sheer(-0.5) + 0.3, -0.26), 0.05, P, IRON, 7);
  k.rod(V(1.0, zy + 0.93, -0.5), V(rail - 0.04, h.sheer(-0.5) + 0.35, -0.5), 0.018, P, ROPE, 4);
  // The pots: hoops and twine over each, a dark mouth in the top ones.
  const py = h.deck(-0.8);
  for (let i = 0; i < 4; i++) {
    const x = i % 2 ? 0.45 : -0.45;
    const y = py + (i > 1 ? 0.5 : 0);
    const z = -1.2 - (i % 2) * 0.1;
    for (const dy of [0.02, 0.48]) {
      for (const s of [-1, 1]) {
        k.box(0.035, 0.035, 0.74, P, 0x8a6f4a, x + s * 0.355, y + dy, z);
        k.box(0.74, 0.035, 0.035, P, 0x8a6f4a, x, y + dy, z + s * 0.355);
      }
    }
    // Twine crossed on each face.
    for (let j = -2; j <= 2; j++) {
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        k.add(new THREE.PlaneGeometry(0.014, 0.5).rotateZ(t * 0.5), P, 0x2f3a2c, place(x + j * 0.14, y + 0.25, z + s * 0.353, s > 0 ? 0 : Math.PI));
        k.add(new THREE.PlaneGeometry(0.014, 0.5).rotateZ(t * 0.5), P, 0x2f3a2c, place(x + s * 0.353, y + 0.25, z + j * 0.14, (s * Math.PI) / 2));
      }
    }
    if (i > 1) {
      k.add(new THREE.TorusGeometry(0.15, 0.025, 4, 9).rotateX(Math.PI / 2), P, 0x8a6f4a, place(x, y + 0.505, z));
      k.add(new THREE.CircleGeometry(0.14, 9).rotateX(-Math.PI / 2), P, 0x15120f, place(x, y + 0.504, z));
    }
  }
  // The fish hold amidships under its boards, a fish box or two, the net flaked down aft with its corks, dans.
  const hy = h.deck(0.45);
  coaming(k, 1.1, 1.0, 0.14, 0.06, 0x5a4a35, -0.25, hy - 0.03, 0.45);
  for (let i = 0; i < 4; i++) stand(k, 0.235, 0.03, 0.9, i % 2 ? 0x7c6647 : 0x876f4e, -0.25 - 0.375 + i * 0.25, hy + 0.09, 0.45);
  fishBox(k, 1.0, h.deck(0.75) - 0.03, 0.7, 0.12, 0xb9c0c2);
  fishBox(k, -1.1, h.deck(0.6) - 0.04, 0.55, -0.08, 0x6b5a48);
  fishBox(k, -1.09, h.deck(0.6) + 0.15, 0.58, 0.05, 0xa8593a);
  const ny = h.deck(3.7) - 0.03;
  for (const [x, z, r, t] of [[-0.75, 3.6, 0.42, 0.2], [-0.5, 3.95, 0.34, 0.15], [-0.95, 3.3, 0.28, 0.13]] as const) {
    k.add(new THREE.SphereGeometry(1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(r, t, r), P, 0x3a5148, place(x, ny, z, x * 3));
    for (let i = 0; i < 4; i++) k.add(new THREE.SphereGeometry(0.05, 5, 3), P, 0xb5783c, place(x + Math.cos(i * 1.7 + x) * r * 0.75, ny + t * 0.62, z + Math.sin(i * 1.7 + x) * r * 0.75));
  }
  // Two dans in the lee of the wheelhouse: a cane, a cork float, a black flag rolled round it.
  for (const [x, d] of [[1.05, 0], [1.17, 0.12]] as const) {
    const y = h.deck(2.4) - 0.04;
    k.rod(V(x, y, 3.2 + d), V(x - 0.18, y + 1.85, 2.9 + d), 0.016, P, 0xb08a55, 4);
    k.add(new THREE.SphereGeometry(0.11, 6, 4), P, 0xc9602c, place(x - 0.045, y + 0.46, 3.125 + d));
    k.box(0.06, 0.34, 0.06, P, 0x1c1d1f, x - 0.16, y + 1.6, 2.94 + d);
  }
  // The wheelhouse: frames, a door aft, a lamp and an exhaust on the roof, a lifebuoy on its side.
  const [w0, w1] = [o.wz - 0.8, o.wz + 0.8];
  const wood = shade(o.house, 0.72);
  for (const s of [-1, 1]) windowFrames(k, s * 0.85, s, o.wy + 0.85, o.wy + 1.445, w0 + 0.2, w1 - 0.15, 0.6, wood, 0.012);
  for (const x of [-0.7, 0, 0.7]) k.box(0.05, 0.75, 0.035, P, wood, x, o.wy + 1.13, w0 - 0.012);
  k.box(0.62, 1.4, 0.035, P, wood, -0.35, o.wy + 0.73, w1 + 0.01);
  k.box(0.4, 0.42, 0.02, P, PANE, -0.35, o.wy + 1.12, w1 + 0.03);
  k.box(0.04, 0.04, 0.06, P, BRONZE, -0.12, o.wy + 0.72, w1 + 0.045);
  stand(k, 0.16, 0.05, 0.16, IRON, 0.5, o.wy + 1.755, w1 - 0.3);
  k.rod(V(0.5, o.wy + 1.75, w1 - 0.3), V(0.5, o.wy + 2.35, w1 - 0.3), 0.05, P, IRON, 7);
  k.add(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 7), P, 0xeeece4, place(-0.35, o.wy + 1.83, w0 + 0.3));
  buoy(k, -0.905, o.wy + 0.45, o.wz + 0.1, -Math.PI / 2, 0.21);
  // The bulwark's timbers, the rail's capping between them, and the bow's gear.
  for (const s of [-1, 1]) for (let z = -3.4; z < 4.3; z += 0.85) {
    const y = h.deck(z) - 0.1;
    k.box(0.07, h.sheer(z) - 0.05 - y, 0.09, P, shade(o.house, 0.88), s * (h.deckHalf(z) - 0.02), (y + h.sheer(z) - 0.05) / 2, z);
  }
  bow(k, h, { post: -3.7, timber: 0x6b5a48, metal: GALV, anchorZ: -2.35 });
  coil(k, -0.95, h.deck(-0.35) - 0.03, -0.35, 0.26, 0x4a6b8a);
  cleats(k, h, GALV);
}

/** An open clinker dinghy (4.4 m wide in the model's frame: two and a half times life). */
export function dinghyDeck(k: Kit, h: Hull, o: { inside: number; strake: number }): void {
  const y = h.deck(0);
  // Bottom boards, in two leaves with a gap down the keelson.
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const x = i * 0.36;
    const z0 = Math.abs(i) > 2 ? -1.9 : Math.abs(i) > 1 ? -2.9 : -3.5;
    stand(k, 0.29, 0.06, 4.1 - z0, shade(o.inside, i % 2 ? 1.05 : 0.92), x, y - 0.02, (z0 + 4.1) / 2);
  }
  for (const z of [-1.4, 1.2, 3.9]) stand(k, 2.3, 0.08, 0.2, shade(o.inside, 0.75), 0, y - 0.01, z);
  // Timbers from the boards to the gunwale, and the inwale they are riveted to.
  for (const s of [-1, 1]) {
    for (let z = -3.7; z < 4.6; z += 0.75) {
      const foot = V(s * (h.deckHalf(z) - 0.12), h.deck(z) - 0.12, z);
      const head = V(s * (h.half(z) - 0.14), h.sheer(z) - 0.06, z);
      k.rod(foot, head, 0.05, P, shade(o.inside, 0.85), 4);
    }
    const line = h.sheerLine(s, 0.09, 0.05, 0.97).filter((_, i) => i % 3 === 0);
    for (let i = 1; i < line.length; i++) k.rod(line[i - 1]!.clone().setY(line[i - 1]!.y - 0.05), line[i]!.clone().setY(line[i]!.y - 0.05), 0.07, P, o.strake, 4);
    // The thwarts' knees and the riser under their ends.
    for (const z of [-2.2, 0.4, 3.2]) {
      const x = h.deckHalf(z);
      k.box(0.36, 0.1, 0.34, P, shade(o.inside, 0.9), s * (x - 0.1), h.deck(z) + 0.45, z);
      k.box(0.1, 0.5, 0.12, P, shade(o.inside, 0.8), s * (x - 0.02), h.deck(z) + 0.8, z);
    }
    // Rowlocks on their chocks.
    for (const z of [-0.75, 1.75]) {
      const x = s * (h.half(z) - 0.1);
      const t = h.sheer(z);
      k.box(0.24, 0.1, 0.55, P, o.strake, x, t + 0.02, z);
      k.add(new THREE.TorusGeometry(0.13, 0.03, 4, 7, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2), P, GALV, place(x, t + 0.24, z));
      k.rod(V(x, t + 0.04, z), V(x, t + 0.12, z), 0.035, P, GALV, 5);
    }
    // The oars that lie along the thwarts: a blade forward, a leather and a grip.
    const oy = h.deck(0) + 0.7;
    k.box(0.3, 0.05, 1.3, P, 0xc9a877, s * 0.6, oy, -3.0);
    k.rod(V(s * 0.53, oy, 1.7), V(s * 0.518, oy, 2.2), 0.075, P, 0x5a3a22, 6);
    for (const z of [-2.2, 0.4, 3.2]) k.box(0.1, 0.08, 0.14, P, o.inside, s * 0.55, h.deck(z) + 0.645, z);
  }
  // The stern sheets, a bailer, the painter from the ring in the stem to a coil.
  for (let i = 0; i < 4; i++) k.box(h.deckHalf(4.0) * 1.8, 0.06, 0.2, P, shade(o.inside, 1.08), 0, h.deck(4) + 0.52, 3.68 + i * 0.25);
  k.add(new THREE.CylinderGeometry(0.2, 0.17, 0.3, 8, 1, true), P, GALV, place(-0.75, y + 0.17, 2.4));
  k.add(new THREE.CircleGeometry(0.17, 8).rotateX(-Math.PI / 2), P, 0x5f6466, place(-0.75, y + 0.06, 2.4));
  k.add(new THREE.CylinderGeometry(0.2, 0.17, 0.3, 8).scale(0.98, 1, 0.98), P, 0x74797b, place(-0.75, y + 0.16, 2.4));
  const by = h.deck(-3.4);
  coil(k, 0.1, by + 0.02, -3.2, 0.34, ROPE);
  k.rod(V(0.35, by + 0.06, -3.3), V(0, h.sheer(-4.6) - 0.05, -4.62), 0.035, P, ROPE, 4);
  stand(k, 0.7, 0.12, 0.5, shade(o.inside, 1.1), 0, h.sheer(-4.4) - 0.14, -4.35);
}

/** The tender astern on her painter (2.8 m, her model closed at the gunwale): boards, thwarts, oars and a rail on her. */
export function tenderDeck(k: Kit, h: Hull, z: number, inside = 0x8a6a48): void {
  const y = (d: number) => h.deck(d) + 0.004;
  // Her well, in shadow, with the boards showing pale in it.
  for (let i = 0; i < 6; i++) {
    const d = -0.95 + i * 0.38;
    mat(k, 2 * Math.max(0.1, h.deckHalf(d) - 0.1), 0.385, DARK, 0, y(d), z + d);
    for (const x of [-0.26, -0.09, 0.09, 0.26]) if (Math.abs(x) < h.deckHalf(d) - 0.16) mat(k, 0.12, 0.385, shade(inside, 0.72), x, y(d) + 0.004, z + d);
  }
  for (const [d, l] of [[-0.55, 0.2], [0.15, 0.22], [0.98, 0.34]] as const) stand(k, 2 * (h.deckHalf(d) - 0.03), 0.03, l, shade(inside, 1.2), 0, y(d), z + d);
  for (const s of [-1, 1]) {
    const line = h.sheerLine(s, 0.02, 0.02, 0.98).filter((_, i) => i % 6 === 0);
    for (let i = 1; i < line.length; i++) k.rod(line[i - 1]!.clone().setZ(line[i - 1]!.z + z), line[i]!.clone().setZ(line[i]!.z + z), 0.028, P, 0xb08a55, 4);
    k.rod(V(s * 0.2, y(-0.9) + 0.06, z - 0.95), V(s * 0.16, y(0.9) + 0.07, z + 1.05), 0.02, P, 0xc9a877, 5);
    k.box(0.1, 0.02, 0.42, P, 0xc9a877, s * 0.2, y(-0.9) + 0.06, z - 0.95);
    k.box(0.05, 0.1, 0.06, P, GALV, s * (h.half(-0.1) - 0.03), h.sheer(-0.1) + 0.04, z - 0.1);
  }
  coil(k, 0, y(-0.95) - 0.01, z - 1.0, 0.1, ROPE);
}

/** An open day boat: boards, the engine's box, cushions, the cuddy's doors. */
export function dayboatDeck(k: Kit, h: Hull, o: { cz: number; cl: number; cy: number; ch: number; w: number; ensign: { y: number; z: number } }): void {
  const aft = o.cz + o.cl / 2;
  const top = o.cy + o.ch + 0.06;
  const y = h.deck(1.5);
  sole(k, 1.5, 5.2, 0, y - 0.03, 1.75, 0x9a8258, 0.25);
  companion(k, 0, o.cy + 0.04, top - 0.1, aft, 0.8, MAHOGANY);
  handrails(k, o.w / 2 - 0.4, top, o.cz - 0.5, aft - 0.2, 0xc9a877, 3);
  for (const s of [-1, 1]) windowFrames(k, s * (o.w / 2), s, o.cy + 0.4 * o.ch, o.cy + 0.75 * o.ch, o.cz - o.cl / 2 + 0.95, aft - 0.15, 0.8, 0xc9a877, 0.012);
  // The engine box: a lid with a handle and louvres, the gear lever beside it.
  const ey = h.deck(0.5) + 0.7;
  stand(k, 1.28, 0.05, 1.48, shade(MAHOGANY, 1.3), 0, ey, 0.5);
  k.rod(V(-0.14, ey + 0.1, 0.5), V(0.14, ey + 0.1, 0.5), 0.022, P, BRONZE, 5);
  for (const s of [-1, 1]) {
    k.rod(V(s * 0.14, ey + 0.04, 0.5), V(s * 0.14, ey + 0.11, 0.5), 0.02, P, BRONZE, 5);
    for (let i = 0; i < 4; i++) k.box(0.02, 0.045, 0.7, P, shade(MAHOGANY, 0.5), s * 0.602, ey - 0.16 - i * 0.1, 0.5);
    // Buttoned cushions on the side benches and their backs along the bulwark.
    const bx = s * (h.deckHalf(3) - 0.3);
    for (const d of [-0.95, 0, 0.95]) stand(k, 0.42, 0.08, 0.9, 0x8a2f26, bx, h.deck(3) + 0.295, 3 + d);
    for (let z = -0.6; z < 4.7; z += 0.85) k.rod(V(s * (h.deckHalf(z) - 0.02), h.deck(z) - 0.1, z), V(s * (h.half(z) - 0.1), h.sheer(z) - 0.03, z), 0.035, P, 0xb8ad90, 4);
    fairlead(k, s * (h.half(4.1) - 0.05), h.sheer(4.1), 4.1, BRONZE, 0, 0.3);
  }
  k.rod(V(0.78, h.deck(0.9) - 0.03, 0.9), V(0.78, h.deck(0.9) + 0.75, 1.05), 0.025, P, IRON, 5);
  k.add(new THREE.SphereGeometry(0.05, 6, 4), P, 0x1c1d1f, place(0.78, h.deck(0.9) + 0.77, 1.055));
  wheel(k, -0.75, o.cy + 0.72, aft, 0.22);
  fishBox(k, -0.5, y - 0.02, 1.75, 0.2, 0x6b5a48);
  coil(k, 0.45, y - 0.01, 1.9, 0.2, ROPE);
  // The rudder's iron tiller over the transom.
  k.rod(V(0, h.sheer(4.85) - 0.02, 4.9), V(0.32, h.sheer(4.4) + 0.1, 3.9), 0.03, P, 0xb08a55, 5);
  bow(k, h, { post: -4.35 });
  socket(k, h, o.ensign);
}

/** The naval sort of launch: gratings and benches under the canopy, its hoops, rails and the lifebuoys. */
export function greyLaunchDeck(k: Kit, h: Hull, o: { cz: number; cl: number; cy: number; ch: number; w: number; beam: number; az: number; paint: number; canopy: number; ensign: { y: number; z: number; k: number }; garrison: boolean }): void {
  const aft = o.cz + o.cl / 2;
  const top = o.cy + o.ch + 0.07;
  const pale = shade(o.paint, 1.25);
  for (const s of [-1, 1]) {
    windowFrames(k, s * (o.w / 2), s, o.cy + 0.45 * o.ch, o.cy + 0.8 * o.ch, o.cz - o.cl / 2 + 0.55, aft - 0.12, 0.7, pale, 0.012);
    buoy(k, s * (o.w / 2 + 0.055), o.cy + 0.27, aft - 0.7, (s * Math.PI) / 2, 0.19);
  }
  handrails(k, o.w / 2 - 0.15, top, o.cz - 0.9, aft - 0.2, GALV, 4);
  k.box(0.66, 1.0, 0.04, P, shade(o.paint, 0.85), -0.4, o.cy + 0.54, aft + 0.012);
  k.box(0.04, 0.04, 0.07, P, BRONZE, -0.15, o.cy + 0.55, aft + 0.05);
  wheel(k, 0.55, o.cy + 0.78, aft, 0.22);
  // Under the canopy: gratings, slatted benches down each side, the hoops and lacing of the canvas.
  const [z0, z1] = [aft + 0.1, 3.75];
  const z = (z0 + z1) / 2;
  const y = h.deck(z);
  sole(k, 1.1, z1 - z0, 0, y - 0.01, z, 0x8f7a56, 0.14);
  for (const s of [-1, 1]) {
    const x = s * 0.78;
    for (let i = 0; i < 3; i++) stand(k, 0.11, 0.03, z1 - z0 - 0.3, 0x9a7a4e, x + (i - 1) * 0.13, y + 0.24, z + 0.1);
    for (const d of [-1.3, -0.4, 0.5, 1.4]) stand(k, 0.36, 0.27, 0.05, shade(o.paint, 0.8), x, y - 0.03, z + d);
    // The canvas's valance, laced down at the stanchions.
    k.box(0.02, 0.16, 3.0, P, shade(o.canopy, 0.85), s * (o.beam / 2 - 0.35), h.deck(o.az) + 1.53, o.az);
  }
  for (const d of [-1.4, -0.47, 0.47, 1.4]) k.box(o.beam - 0.72, 0.04, 0.04, P, GALV, 0, h.deck(o.az) + 1.555, o.az + d);
  // Two boathooks on the cabin top in their crutches, a vent, a compass box.
  for (const x of [0.32, 0.42]) k.rod(V(x, top + 0.05, o.cz - 1.2), V(x, top + 0.05, o.cz + 1.4), 0.02, P, 0xb08a55, 5);
  for (const d of [-0.9, 1.1]) stand(k, 0.22, 0.05, 0.05, GALV, 0.37, top - 0.01, o.cz + d);
  vent(k, -0.5, top, o.cz - 0.9, GALV);
  vent(k, -0.5, top, o.cz + 0.9, GALV);
  bow(k, h, { post: -3.85, timber: 0x5d6366, metal: GALV });
  coil(k, 0.35, h.deck(-3.45) - 0.01, -3.45, 0.2, ROPE);
  cleats(k, h, GALV);
  socket(k, h, o.ensign, o.ensign.k);
  if (o.garrison) {
    // The searchlight's yoke and lens, and a locker for forms.
    k.add(new THREE.CircleGeometry(0.15, 10), P, 0xf1ead2, place(0, o.cy + 1.45, o.cz + 0.5 - 0.165, Math.PI));
    for (const s of [-1, 1]) k.box(0.03, 0.3, 0.05, P, IRON, s * 0.195, o.cy + 1.36, o.cz + 0.5);
    stand(k, 0.42, 0.04, 0.14, IRON, 0, top - 0.01, o.cz + 0.5);
    stand(k, 0.5, 0.26, 0.34, 0x3a3f36, 0.1, y - 0.01, 3.95);
    stand(k, 0.54, 0.03, 0.38, 0x4a5146, 0.1, y + 0.25, 3.95);
  }
}
