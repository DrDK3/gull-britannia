import * as THREE from 'three';
import { VMAT, place, type Kit } from '../vessels';

/**
 * Gull Britannia: (vessels) the small gear on a working vessel's deck, seen from a gull's distance: bitts, fairleads,
 * a stockless anchor in her hawse, a ladder, stays, a sidelight's screen, a horn, a deck light, a hatch's dogs. The
 * owner, 16 December 2026: "Please improve graphic fidelity of all boats, ships, cars and lorries" (O-68, second
 * round). Every piece is low in triangles (six- and eight-sided) and is meant to be added inside `Kit.drawing`, so that
 * a vessel's measured shape and the bake's lists do not move with it, and drawn only close to (nearDetail.ts).
 * Model frame as traffic.ts: x starboard, y up, bow towards -z.
 */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A pair of bitts on a base plate at (x, y, z), the pair along `yaw` (0: fore and aft), each post r round, h high. */
export function bitts(kit: Kit, x: number, y: number, z: number, colour: number, o: { yaw?: number; r?: number; h?: number; gap?: number } = {}): void {
  const r = o.r ?? 0.09;
  const h = o.h ?? 0.38;
  const gap = o.gap ?? r * 3.2;
  const yaw = o.yaw ?? 0;
  const dx = Math.sin(yaw) * (gap / 2);
  const dz = Math.cos(yaw) * (gap / 2);
  kit.box(r * 2.6, 0.03, gap + r * 2.6, VMAT.paint, colour, x, y + 0.015, z, yaw);
  for (const s of [-1, 1]) {
    kit.add(new THREE.CylinderGeometry(r, r * 1.08, h, 8), VMAT.paint, colour, place(x + s * dx, y + h / 2, z + s * dz));
    // The cap, a lip wider than the post.
    kit.add(new THREE.CylinderGeometry(r * 1.3, r * 1.3, 0.04, 8), VMAT.paint, colour, place(x + s * dx, y + h, z + s * dz));
  }
}

/** A single bollard (a mushroom head) at (x, y, z). */
export function bollard(kit: Kit, x: number, y: number, z: number, colour: number, r = 0.1, h = 0.3): void {
  kit.add(new THREE.CylinderGeometry(r, r * 1.1, h, 8), VMAT.paint, colour, place(x, y + h / 2, z));
  kit.add(new THREE.CylinderGeometry(r * 1.35, r * 1.2, 0.05, 8), VMAT.paint, colour, place(x, y + h, z));
}

/** An open fairlead on the rail or the deck's edge at (x, y, z): two horns on a base, the gap along `yaw`. */
export function fairlead(kit: Kit, x: number, y: number, z: number, colour: number, yaw = 0, w = 0.32): void {
  kit.box(0.1, 0.04, w, VMAT.paint, colour, x, y + 0.02, z, yaw);
  for (const s of [-1, 1]) {
    const ox = Math.sin(yaw) * s * (w / 2 - 0.04);
    const oz = Math.cos(yaw) * s * (w / 2 - 0.04);
    kit.box(0.09, 0.12, 0.07, VMAT.paint, colour, x + ox, y + 0.08, z + oz, yaw);
  }
}

/**
 * A stockless anchor housed in her hawse, on side ±1 at (x, y, z) on the shell (y its crown), lying against the
 * plating with its shank up the side: the shank, the crown and two flukes pointing aft-ish and up.
 */
export function anchor(kit: Kit, x: number, y: number, z: number, side: number, size = 0.6, colour = 0x1f2022): void {
  const s = size;
  const o = side * 0.05;
  kit.box(0.06, s * 0.9, 0.09, VMAT.paint, colour, x + o, y + s * 0.45, z);
  kit.box(0.09, 0.12, s * 0.62, VMAT.paint, colour, x + o, y + 0.02, z);
  for (const e of [-1, 1]) kit.box(0.07, s * 0.42, 0.14, VMAT.paint, colour, x + o, y + s * 0.17, z + e * s * 0.3);
  // The hawse pipe's lip round the shank's head.
  kit.add(new THREE.TorusGeometry(0.11, 0.03, 4, 10), VMAT.paint, colour, place(x + side * 0.02, y + s * 0.92, z, side * (Math.PI / 2)));
}

/** A vertical ladder from a to b (feet at a), w wide, rungs every 0.3 m. */
export function ladder(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, w: number, colour: number, across = V(1, 0, 0)): void {
  const len = a.distanceTo(b);
  const side = across.clone().normalize().multiplyScalar(w / 2);
  for (const s of [-1, 1]) kit.rod(a.clone().addScaledVector(side, s), b.clone().addScaledVector(side, s), 0.018, VMAT.paint, colour, 5);
  for (let d = 0.25; d < len - 0.05; d += 0.3) {
    const p = a.clone().lerp(b, d / len);
    kit.rod(p.clone().sub(side), p.clone().add(side), 0.012, VMAT.paint, colour, 4);
  }
}

/** Wire stays from `top` to each foot. */
export function stays(kit: Kit, top: THREE.Vector3, feet: THREE.Vector3[], colour = 0x2b2d30, r = 0.012): void {
  for (const f of feet) kit.rod(top, f, r, VMAT.paint, colour, 3);
}

/**
 * A sidelight's screen on side ±1 at (x, y, z): the board painted black inboard, the lamp in its box on the outboard
 * face, red to port and green to starboard (the lit lamps are navLights.ts; this is the fitting by day).
 */
export function sidelightScreen(kit: Kit, x: number, y: number, z: number, side: number): void {
  kit.box(0.03, 0.34, 0.7, VMAT.paint, 0x1c1d1f, x, y, z);
  kit.box(0.16, 0.2, 0.16, VMAT.paint, side < 0 ? 0x8a1e18 : 0x1e6b34, x + side * 0.1, y, z - 0.2);
  kit.box(0.2, 0.03, 0.2, VMAT.paint, 0x1c1d1f, x + side * 0.1, y + 0.12, z - 0.2);
}

/** A horn (a trumpet) at (x, y, z) pointing ahead. */
export function horn(kit: Kit, x: number, y: number, z: number, colour = 0xd9d5c8): void {
  kit.add(new THREE.ConeGeometry(0.08, 0.36, 8, 1, true).rotateX(-Math.PI / 2), VMAT.paint, colour, place(x, y, z));
  kit.box(0.05, 0.16, 0.05, VMAT.paint, colour, x, y - 0.1, z + 0.12);
}

/**
 * (craft3) What a lifebuoy hangs on where there is no rail or wall behind it: a post from the deck (`foot`) up behind
 * the ring at (x, y, z), a bar across it and two hooks over the ring, `side` ±1 the way it faces.
 */
export function buoyStand(kit: Kit, x: number, y: number, z: number, side: number, foot: number, colour = 0xd9d4c6): void {
  const back = x - side * 0.1;
  kit.rod(V(back, foot - 0.03, z), V(back, y + 0.42, z), 0.03, VMAT.paint, colour, 6);
  kit.box(0.04, 0.05, 0.62, VMAT.paint, colour, back, y + 0.24, z);
  kit.box(0.04, 0.05, 0.62, VMAT.paint, colour, back, y - 0.24, z);
  for (const d of [-0.2, 0.2]) kit.box(0.16, 0.03, 0.03, VMAT.paint, colour, x - side * 0.03, y + 0.24, z + d);
}

/** A deck light (a lamp in a cage) on a wall or post at (x, y, z). */
export function deckLight(kit: Kit, x: number, y: number, z: number, colour = 0x2b2d30): void {
  kit.add(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 6), VMAT.paint, colour, place(x, y, z));
  kit.add(new THREE.SphereGeometry(0.06, 6, 4), VMAT.paint, 0xf1ead2, place(x, y - 0.1, z));
}

/** A coil of rope lying on deck at (x, y, z). */
export function coil(kit: Kit, x: number, y: number, z: number, r = 0.28, colour = 0xb59a68): void {
  for (let k = 0; k < 3; k++) kit.add(new THREE.TorusGeometry(r - k * 0.06, 0.025, 4, 12).rotateX(Math.PI / 2), VMAT.paint, colour, place(x, y + 0.025 + k * 0.02, z));
}

/** A car tyre hung as a fender over side ±1 at (x, y, z) by a short rope from the rail (ropeTop). */
export function tyreFender(kit: Kit, x: number, y: number, z: number, side: number, ropeTop: number): void {
  // In the paint, dark (a rubber part would be a mesh and a draw of its own on a vessel that has none).
  kit.add(new THREE.TorusGeometry(0.3, 0.11, 6, 12), VMAT.paint, 0x18191b, place(x, y, z, Math.PI / 2));
  kit.rod(V(x, y + 0.38, z), V(x - side * 0.05, ropeTop, z), 0.015, VMAT.paint, 0xb59a68, 3);
}

/**
 * Window frames on one straight side of a cabin (side ±1 at x, facing out): a sill and a head along the band from z0
 * to z1, and a mullion every `pitch`, standing `proud` off the glass. The glass is the cabin's own band (vessels.ts).
 */
export function windowFrames(kit: Kit, x: number, side: number, y0: number, y1: number, z0: number, z1: number, pitch: number, colour: number, proud = 0.025): void {
  const xx = x + side * proud;
  const len = z1 - z0;
  kit.box(0.035, 0.06, len, VMAT.paint, colour, xx, y0, (z0 + z1) / 2);
  kit.box(0.035, 0.05, len, VMAT.paint, colour, xx, y1, (z0 + z1) / 2);
  const n = Math.max(1, Math.round(len / pitch));
  for (let k = 0; k <= n; k++) kit.box(0.035, y1 - y0, 0.06, VMAT.paint, colour, xx, (y0 + y1) / 2, z0 + (len * k) / n);
}

/** A grab rail on short legs along a run of points (a cabin top's edge): r round, `h` up. */
export function grabRail(kit: Kit, pts: THREE.Vector3[], colour: number, h = 0.12, r = 0.018): void {
  const up = (p: THREE.Vector3) => p.clone().setY(p.y + h);
  for (let i = 1; i < pts.length; i++) kit.rod(up(pts[i - 1]!), up(pts[i]!), r, VMAT.paint, colour, 5);
  for (const p of pts) kit.rod(p, up(p), r * 0.9, VMAT.paint, colour, 4);
}
