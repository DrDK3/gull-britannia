import * as THREE from 'three';
import { Kit, VMAT, cabin, hull, lifebuoy, place, type Hull } from '../vessels';
import { ensign } from '../traffic';
import { K67 } from './ferries1967';
import { bitts, buoyStand, coil, deckLight, fairlead, ladder } from './deckGear';
import { capstan, chain, dodger, draughtMarks, drum, faces, halyard, hawseAnchor, onShell, shellScuttles, ventilator, weep, wire } from './warGear';
import { shade } from './fitOut';
import { nearOnly } from './nearDetail';
import { bulwarkGear, cargoHatch, davitBoat, decking, funnel, guardRail, halfAt, house, shell, shrouds, sideLamp, skylight, slab, spread, timberStack, nameOnShell, metAndDrawn, SOLID_SLICE, wall, wheelhouseInside, winch, windlass, drawnIn } from './shipwright';

/**
 * Gull Britannia: (ships) the coaster on the buoys and the small tanker at Sandquay, redrawn as ships (they were a loft
 * with boxes on it: a forecastle that was a box wider than the bow, a windlass that was a box, hatches of two boxes,
 * houses with a painted strip of windows, a funnel of two cylinders). Each builder reads the model as it was for its lines
 * alone (a throwaway kit), and draws the ship to it: every deck, hatch and roof is at the old height, and the mast, the
 * derricks and the funnel are in the old places. (ships2, D258) What is drawn of her at every distance is what is solid;
 * derrick booms, crosstrees, boats in their davits and lamps are `Kit.always`: drawn, and no perch.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const IRON = 0x2b2d30;
const WHITE = 0xeeece4;
const BUFF = 0xd8c9a0;

/** The coaster as she was first baked (docs/1967/ships.md): only her lines are read, for the deck heights. */
function coasterOutline(kit: Kit, length: number, beam: number): Hull {
  const L = length;
const h = hull(kit, {
    length, beam, freeboard: 1.3, draft: 3.0, sheerBow: 1.6, sheerStern: 0.9, stemRake: 1.6, entry: 0.32, transom: 0.7, transomRake: -0.8, sternRise: 0.15,
    flare: 0.06, bulwark: 0.9, colours: { bottom: 0x7a2420, boot: 0x7a2420, topsides: K67.black, deck: 0x6b5a48, bulwarkInside: 0x3a3836, stripe: 0xeeece4 },
    bootTop: 0.4, stripe: [0.1, 0.0], stations: 30, sections: 12,
  });
  // The forecastle: a raised deck forward with a windlass.
  kit.box(beam * 0.78, 1.1, L * 0.12, VMAT.paint, K67.black, 0, h.deck(-L * 0.42) + 0.55, -L * 0.42);
  kit.box(1.4, 0.5, 0.8, VMAT.paint, 0x3a3836, 0, h.deck(-L * 0.42) + 1.35, -L * 0.42);
  // Two hatches with tarpaulins, deck timber stacked on them, the mast and derricks between.
  for (const z of [-L * 0.22, L * 0.04]) {
    kit.box(beam - 2.4, 0.9, L * 0.17, VMAT.paint, 0x3e4a3a, 0, h.deck(z) + 0.45, z);
    kit.box(beam - 2.8, 0.8, L * 0.15, VMAT.paint, 0xb89a6a, 0, h.deck(z) + 1.3, z);
  }
  const mz = -L * 0.09;
  kit.rod(V(0, h.deck(mz), mz), V(0, h.deck(mz) + 11, mz), 0.18, VMAT.paint, 0xd8c9a0, 8);
  for (const d of [-1, 1]) kit.rod(V(0, h.deck(mz) + 1.5, mz), V(0, h.deck(mz) + 7.5, mz + d * 5.5), 0.1, VMAT.paint, 0xd8c9a0, 6);
  // The bridge and engine room aft: white, two decks, a short funnel, a mast on the bridge.
  const bz = L * 0.33;
  const by = h.deck(bz);
  cabin(kit, { z: bz, y: by, length: L * 0.22, width: beam - 1.0, height: 2.3, rFront: 0.2, rBack: 0.2, colour: 0xeeece4, windows: [0.45, 0.8], roof: { overhang: 0.2, thickness: 0.12, colour: 0xd8d4c8 } });
  cabin(kit, { z: bz - L * 0.04, y: by + 2.42, length: L * 0.09, width: beam - 1.8, height: 2.0, rFront: 0.15, rBack: 0.15, colour: 0xeeece4, windows: [0.4, 0.85], front: [0.35, 0.88], roof: { overhang: 0.3, thickness: 0.1, colour: 0xd8d4c8 } });
  kit.add(new THREE.CylinderGeometry(0.75, 0.85, 2.6, 14), VMAT.paint, K67.buff, place(0, by + 3.7, bz + L * 0.06));
  kit.add(new THREE.CylinderGeometry(0.76, 0.76, 0.6, 14), VMAT.paint, 0x1a1a1a, place(0, by + 5.3, bz + L * 0.06));
  kit.rod(V(0, by + 4.5, bz - L * 0.04), V(0, by + 8.5, bz - L * 0.04), 0.07, VMAT.paint, 0xeeece4, 6);
  for (const s of [-1, 1]) lifebuoy(kit, s * (beam / 2 - 0.6), by + 3.2, bz - L * 0.02, s);
  return h;
}

/** The tanker as she was first baked: only her lines are read, for the deck heights. */
function tankerOutline(kit: Kit, length: number, beam: number): Hull {
  const L = length;
const h = hull(kit, {
    length, beam, freeboard: 0.9, draft: 2.6, sheerBow: 1.1, sheerStern: 0.5, stemRake: 1.3, entry: 0.32, transom: 0.7, transomRake: -0.7, sternRise: 0.15,
    flare: 0.05, bulwark: 0.3, colours: { bottom: 0x7a2420, boot: 0x7a2420, topsides: K67.black, deck: 0x5a3a2a, bulwarkInside: 0x3a3836 },
    bootTop: 0.3, stations: 30, sections: 12,
  });
  // The trunk along her middle, the pipes along it, the catwalk above, the valves.
  const t0 = -L * 0.36;
  const t1 = L * 0.18;
  kit.box(beam * 0.55, 0.7, t1 - t0, VMAT.paint, 0x5a3a2a, 0, h.deck(0) + 0.35, (t0 + t1) / 2);
  for (const x of [-1.6, -1.3, 1.3]) kit.rod(V(x, h.deck(0) + 0.25, t0), V(x, h.deck(0) + 0.25, t1), 0.08, VMAT.paint, 0x2b2b2b, 5);
  kit.box(0.9, 0.06, t1 - t0, VMAT.paint, 0x6b6560, 0, h.deck(0) + 2.0, (t0 + t1) / 2);
  for (let z = t0; z <= t1; z += 3) kit.rod(V(0, h.deck(0) + 0.7, z), V(0, h.deck(0) + 2.0, z), 0.05, VMAT.paint, 0x6b6560, 4);
  for (let z = t0 + 2; z < t1; z += 4.5) kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 8), VMAT.paint, 0xb0402a, place(-1.3, h.deck(0) + 0.9, z));
  // Bridge and funnel aft, a short mast forward.
  const bz = L * 0.34;
  const by = h.deck(bz);
  cabin(kit, { z: bz, y: by, length: L * 0.2, width: beam - 1.0, height: 2.2, rFront: 0.2, rBack: 0.2, colour: 0xeeece4, windows: [0.45, 0.8], roof: { overhang: 0.2, thickness: 0.1, colour: 0xd8d4c8 } });
  cabin(kit, { z: bz - L * 0.04, y: by + 2.3, length: L * 0.08, width: beam - 1.8, height: 1.9, rFront: 0.15, rBack: 0.15, colour: 0xeeece4, windows: [0.4, 0.85], front: [0.35, 0.88], roof: { overhang: 0.25, thickness: 0.1, colour: 0xd8d4c8 } });
  kit.add(new THREE.CylinderGeometry(0.6, 0.7, 2.2, 14), VMAT.paint, K67.buff, place(0, by + 3.4, bz + L * 0.06));
  kit.add(new THREE.CylinderGeometry(0.61, 0.61, 0.5, 14), VMAT.paint, 0x1a1a1a, place(0, by + 4.75, bz + L * 0.06));
  kit.rod(V(0, h.deck(-L * 0.4), -L * 0.4), V(0, h.deck(-L * 0.4) + 6, -L * 0.4), 0.08, VMAT.paint, 0xeeece4, 6);
  return h;
}

/**
 * The bridge, the boat deck and the engine-room casing aft of either: a steel house with scuttles and doors, a boat deck over
 * it, a wheelhouse of varnished teak with its windows let down (June) and the wheel to be seen in it, a chartroom behind.
 * Heights are over `by`: the boat deck at `boat`, the wheelhouse's roof at `roof`, as in the outline.
 */
function afterHouse(kit: Kit, h: Hull, o: { z0: number; z1: number; hw: number; by: number; boat: number; wz0: number; wz1: number; whw: number; roof: number; lights: number }): void {
  const { z0, z1, hw, by, boat, wz0, wz1, whw, roof } = o;
  const low = 0.3;
  // Aft she draws in, and her house with her (its outline as measured does not).
  const inn = drawnIn(h, hw, by - low, z0, z1);
  const wide = inn.map((q) => q + 0.2) as [number, number];
  const l = z1 - z0;
  const wallTop = by + boat - 0.12;
  {
    // The house: two doors a side in dark reveals, square lights between them; doors and lights to the well deck and the poop.
    const side = [...spread(l, o.lights, 0.5, 0.55, low + 1.15, 'glass', 1.7), { s: 1.0, sill: low + 0.2, w: 0.68, h: 1.75, kind: 'door' as const }, { s: l - 0.95, sill: low + 0.2, w: 0.68, h: 1.75, kind: 'door' as const }];
    const ends = (n: number) => spread(hw * 2, n, 0.5, 0.55, low + 1.15, 'glass', 0.6);
    house(kit, { z0, z1, hw, y0: by - low, y1: wallTop, colour: WHITE, side, front: ends(5), back: [{ s: hw, sill: low + 0.2, w: 0.72, h: 1.75, kind: 'door' }, { s: 1.1, sill: low + 1.15, w: 0.5, h: 0.55, kind: 'glass' }, { s: hw * 2 - 1.1, sill: low + 1.15, w: 0.5, h: 0.55, kind: 'glass' }], frame: 0xcac5b6, ends: inn });
    slab(kit, z0 - 0.2, z1 + 0.2, hw + 0.2, by + boat, 0.12, 0x8d7a5c, WHITE, wide);
    // The wheelhouse, its windows down, and the chartroom behind it.
    const mid = wz0 + Math.min(2.3, (wz1 - wz0) * 0.56);
    const y0 = by + boat;
    const y1 = by + roof - 0.1;
    const TEAK = 0x86552b;
    const hh = y1 - y0;
    const front = spread(whw * 2, 5, 0.86, 0.72, hh - 0.98, 'open', 0.3);
    const door = { s: mid - wz0 - 0.5, sill: 0.08, w: 0.7, h: hh - 0.24, kind: 'way' as const };
    const light = { s: (mid - wz0 - 0.85) / 2 + 0.05, sill: hh - 0.98, w: Math.min(0.8, mid - wz0 - 1.2), h: 0.72, kind: 'open' as const };
    const w = { inside: 0xd9cfb4, frame: 0x5e3717, deep: 0.07 };
    wall(kit, [-whw, wz0], [-whw, mid], y0, y1, [light, door], TEAK, w);
    wall(kit, [whw, mid], [whw, wz0], y0, y1, [light, door].map((q) => ({ ...q, s: mid - wz0 - q.s })), TEAK, w);
    wall(kit, [whw, wz0], [-whw, wz0], y0, y1, front, TEAK, w);
    wall(kit, [whw, mid], [-whw, mid], y0, y1, [{ s: whw, sill: 0.05, w: 0.7, h: hh - 0.25, kind: 'door' }], 0xc9b98f, { frame: 0x5e3717 });
    const cl = wz1 - mid;
    const chart = spread(cl, cl > 1.7 ? 2 : 1, 0.55, 0.55, hh - 0.95, 'glass', 0.25);
    wall(kit, [-whw, mid], [-whw, wz1], y0, y1, chart, WHITE, { frame: 0xcac5b6 });
    wall(kit, [whw, wz1], [whw, mid], y0, y1, chart, WHITE, { frame: 0xcac5b6 });
    wall(kit, [-whw, wz1], [whw, wz1], y0, y1, [{ s: whw * 0.55, sill: 0.12, w: 0.68, h: hh - 0.3, kind: 'door' }], WHITE, { frame: 0xcac5b6 });
    slab(kit, wz0 - 0.3, wz1 + 0.3, whw + 0.3, by + roof, 0.1, 0xb9b4a4, WHITE);
    wheelhouseInside(kit, wz0, mid, whw, y0, y1);
    kit.always(() => [-1, 1].forEach((s) => sideLamp(kit, s * (whw + 0.06), y1 - 0.55, wz0 + 0.55, s)));
  }
  // The bridge's canvas, laced to its rails: at every distance, or her front turns from canvas to teak at the change-over.
  kit.always(() => {
    const [x, y, a] = [inn[0] + 0.12, by + boat + 0.12, z0 - 0.12];
    dodger(kit, V(-x, y, a), V(x, y, a), 0.82, 0xcfc6ac);
    for (const s of [-1, 1]) dodger(kit, V(s * x, y, a), V(s * x, y, a + 1.6), 0.82, 0xcfc6ac);
  });
  kit.drawing(() => {
    const y = by + boat;
    const [x, a, b] = [inn[0] + 0.12, z0 - 0.12, z1 + 0.12];
    const xb = inn[1] + 0.12;
    const xm = x + ((xb - x) * (wz1 + 0.4 - a)) / (b - a);
    guardRail(kit, [V(-xm, y, wz1 + 0.4), V(-xb, y, b), V(xb, y, b), V(xm, y, wz1 + 0.4)], 0.95, WHITE, { cap: 0x7d4a22 });
    guardRail(kit, [V(-xm, y, wz1 + 0.4), V(-x, y, a), V(x, y, a), V(xm, y, wz1 + 0.4)], 1.0, WHITE, { cap: 0x7d4a22 });
    // Ladders: from the well to the bridge, from the poop to the boat deck; the monkey island's.
    ladder(kit, V(-hw + 0.5, by - 0.2, a - 0.14), V(-hw + 0.5, y, a - 0.14), 0.42, WHITE);
    ladder(kit, V(inn[1] - 0.45, by + 0.25, b + 0.14), V(inn[1] - 0.45, y, b + 0.14), 0.42, WHITE);
    ladder(kit, V(-0.8, y, wz1 + 0.12), V(-0.8, by + roof, wz1 + 0.12), 0.4, WHITE);
    // On the wheelhouse roof: the standard compass in its canvas, the searchlight, rails.
    const r = by + roof;
    guardRail(kit, [V(-whw - 0.15, r, wz0 - 0.15), V(-whw - 0.15, r, wz1 + 0.15), V(whw + 0.15, r, wz1 + 0.15), V(whw + 0.15, r, wz0 - 0.15), V(-whw - 0.15, r, wz0 - 0.15)], 0.85, WHITE, { every: 1.5 });
    drum(kit, 0.19, 0.15, 1.05, 8, 0xb8ad92, 0, r + 0.52, wz0 + 0.75);
    kit.add(new THREE.SphereGeometry(0.17, 8, 5), VMAT.paint, 0xc9bfa4, place(0, r + 1.08, wz0 + 0.75));
    // Deck lamps under the boat deck's edge, a hose box, buckets for fire on their rail.
    for (const s of [-1, 1]) for (const z of [z0 + 0.45, z1 - 0.45]) deckLight(kit, s * ((z < (z0 + z1) / 2 ? inn[0] : inn[1]) + 0.02), by + boat - 0.32, z);
    for (let k = 0; k < 4; k++) drum(kit, 0.1, 0.14, 0.24, 8, 0x9c2a22, 0.7 + k * 0.32, y + 0.62, wz1 + 0.2);
    kit.box(1.3, 0.04, 0.2, VMAT.paint, 0x7d4a22, 1.18, y + 0.48, wz1 + 0.2);
  });
}

/** A line's mark on her funnel: the game's own, a white teapot (nobody's: decision D259). Flat, a finger off the casing. */
function teapot(kit: Kit, at: (y: number, a: number, out?: number) => THREE.Vector3, y: number, size: number, r: number): void {
  const put = (pts: readonly (readonly [number, number])[], side: number) => faces(kit, [pts.map(([u, v]) => at(y + v * size, side > 0 ? -(u * size) / r : Math.PI - (u * size) / r, 0.025))], 0xf2efe4, true);
  for (const side of [-1, 1]) {
    const n = 10;
    const body = Array.from({ length: n }, (_, k) => [Math.cos((k / n) * Math.PI * 2) * 0.42, Math.sin((k / n) * Math.PI * 2) * 0.34 - 0.06] as const);
    put(body, side);
    put([[0.3, -0.12], [0.36, 0.02], [0.68, 0.3], [0.6, 0.32]], side);
    put([[-0.34, 0.12], [-0.66, 0.1], [-0.66, 0.02], [-0.36, 0.03]], side);
    put([[-0.66, 0.1], [-0.58, 0.1], [-0.5, -0.2], [-0.58, -0.22]], side);
    put([[-0.18, 0.27], [0.18, 0.27], [0.1, 0.36], [-0.1, 0.36]], side);
    put([[-0.05, 0.36], [0.05, 0.36], [0.05, 0.45], [-0.05, 0.45]], side);
  }
}

/** The disc and line by which she is loaded, amidships, both sides. */
function loadLine(kit: Kit, h: Hull, y: number, z: number): void {
  for (const side of [-1, 1]) {
    const s = onShell(h, side, y, z);
    if (!s) continue;
    const at = (a: number, b: number) => V(s.p.x + side * 0.02, s.p.y + b, s.p.z + a);
    const ring = (r: number, k: number) => at(Math.cos((k / 14) * Math.PI * 2) * r, Math.sin((k / 14) * Math.PI * 2) * r);
    for (let k = 0; k < 14; k++) faces(kit, [[ring(0.15, k), ring(0.15, k + 1), ring(0.12, k + 1), ring(0.12, k)]], WHITE, true);
    faces(kit, [[at(-0.23, -0.013), at(0.23, -0.013), at(0.23, 0.013), at(-0.23, 0.013)]], WHITE, true);
    for (const d of [-0.12, -0.05, 0.03, 0.1]) faces(kit, [[at(0.42, d), at(0.64, d), at(0.64, d + 0.025), at(0.42, d + 0.025)]], WHITE, true);
  }
}

/** Rust from her scuppers and her hawse, drawn at every distance: long thin weeps down the black. */
function rust(kit: Kit, h: Hull, zs: readonly number[], drop: number): void {
  zs.forEach((z, k) => {
    for (const s of [-1, 1]) weep(kit, h, s, h.sheer(z) - drop, z + s * 0.2, 0.55 + 0.35 * ((k * 7) % 5) / 5, k % 3 ? 0x5c3524 : 0x74452c, 0.05 + 0.03 * (k % 3));
  });
}

/**
 * A North Sea coaster of the 1950s–60s, about 49 m by 8 m, loaded with timber for Totnes: raised forecastle, a long
 * well deck with two hatches, a mast with derricks between them, the bridge and engine room aft with a short funnel.
 * Black hull, red bottom, white bridge, buff funnel with a black top (the reference's look; her flag not drawn).
 */
export function coaster1967(length: number, beam: number, named = true): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  kit.ship = true;
  const L = length;
  // Her lines as they were first baked: only the heights of her decks are read from them.
  const was = coasterOutline(new Kit(), length, beam);
  // The forecastle's deck and its after end, as the outline has them.
  const F = was.deck(-L * 0.42) + 1.1;
  const zb = -L * 0.36;
  const deck = (z: number) => was.deck(z);
  const lift = (z: number) => Math.min(1, Math.max(0, (zb + 2.6 - z) / 2.6));
  const top = (z: number) => {
    const k = lift(z);
    const up = F + 0.62 + 0.5 * Math.max(0, (zb - z) / (L / 2 + zb)) ** 2;
    return was.sheer(z) + (up - was.sheer(z)) * k * k * (3 - 2 * k);
  };
  let h!: Hull;
  const mz = -L * 0.09;
  const my = deck(mz);
  const bz = L * 0.33;
  const by = deck(bz);
  let stack!: ReturnType<typeof funnel>;
  // (ships2) What is drawn of her is what is solid: no tier, so measured and drawn at every distance.
  {
    h = shell(kit, { length, beam, top, deep: 1.6, entry: 0.32, full: 0.36, fine: 0.95, run: 0.2, square: 4, rake: 2.1, counter: 1.9, flare: 0.05, bottom: 0x7a2420, boot: [0.4, 0x7a2420], side: K67.black, line: [0xd9d4c6, 0.09], wear: 0.75, stations: 30 });
    decking(kit, h, { z0: -L / 2 + 0.35, z1: zb, y: () => F, camber: 0.06, colour: 0x5d5a54, inside: 0x4a4a46, cap: 0x2e2f30, n: 9 });
    decking(kit, h, { z0: zb, z1: L / 2 - 0.25, y: deck, camber: 0.15, colour: 0x6b5a48, inside: 0x4a4a46, cap: 0x2e2f30, n: 22 });
    // The forecastle's break: a bulkhead with a door each side of the ladder and the lamp store's light.
    const fb = halfAt(h, deck(zb) - 0.05, zb) - 0.05;
    wall(kit, [-fb, zb], [fb, zb], deck(zb) - 0.2, F + 0.03, [{ s: fb - 1.5, sill: 0.28, w: 0.62, h: 0.95, kind: 'door', colour: 0x5e5f58 }, { s: fb + 1.5, sill: 0.28, w: 0.62, h: 0.95, kind: 'door', colour: 0x5e5f58 }], 0xd9d4c6, { frame: 0xa8a394 });
    windlass(kit, F, -L * 0.42, 1.7, 1.5);
    // Two hatches with their timber, the mast with its winches between.
    for (const z of [-L * 0.22, L * 0.04]) {
      cargoHatch(kit, 0, z, beam - 2.4, L * 0.17, deck(z) - 0.25, deck(z) + 0.9, 0x55604f, 0x47513e);
      timberStack(kit, 0, z, beam - 2.8, L * 0.15, deck(z) + 0.9, deck(z) + 1.7, z < 0 ? 1 : 5);
    }
    drum(kit, 0.21, 0.13, 11, 10, BUFF, 0, my + 5.5, mz);
    kit.box(0.6, 1.5, 0.6, VMAT.paint, BUFF, 0, my + 0.7, mz);
    kit.always(() => kit.box(2.2, 0.12, 0.3, VMAT.paint, BUFF, 0, my + 9.4, mz)); // the crosstrees: solid, they would be a wall to the deck
    for (const d of [-1, 1]) {
      kit.rod(V(0, my + 1.5, mz), V(0, my + 7.5, mz + d * 5.5), 0.1, VMAT.paint, BUFF, 8);
      winch(kit, 0, my - 0.04, mz + d * 1.15, d);
    }
    afterHouse(kit, h, { z0: bz - L * 0.11, z1: bz + L * 0.11, hw: (beam - 1) / 2, by, boat: 2.42, wz0: bz - L * 0.085, wz1: bz + L * 0.005, whw: (beam - 1.8) / 2, roof: 4.52, lights: 6 });
    stack = funnel(kit, 0, bz + L * 0.06, by + 2.4, by + 5.6, 0.86, 0.76, K67.buff, { top: 0.2, bands: [[0.34, 0.66, 0x7c2f27]], seg: 18 });
    teapot(kit, stack, by + 4.03, 0.78, 0.82);
    for (const s of [-1, 1]) davitBoat(kit, s * 2.72, by + 3.02, bz + L * 0.062, s, 4.0, by + 2.42);
    kit.rod(V(0, by + 4.5, bz - L * 0.04), V(0, by + 8.5, bz - L * 0.04), 0.065, VMAT.paint, WHITE, 7);
    rust(kit, h, [-19.4, -13, -8.6, -2, 3.4, 9, 14.6, 19.5], 1.0);
  }
  ensign(g, kit, 0, was.sheer(L / 2 - 0.4), L / 2 - 0.5);
  kit.drawing(() => {
    bulwarkGear(kit, h, { z0: zb + 1.4, z1: L * 0.46, y: deck, every: 1.75, ports: [-13.6, -8.2, -2.8, 2.6, 8, 13.4, 18.8], colour: 0x45453f });
    // (ships2) Her name: invented, and no ship's we could find (docs/1967/ships.md). She has been on the buoys three days.
    // (noss2) Her sister at Noss has none.
    if (named) nameOnShell(kit, h, 'PENDING REPLY', -20.7, 3.4, 0.3, 0, 0xe6e1d2, F - 0.12);
    draughtMarks(kit, h, [-L * 0.44, L * 0.44], 0.5, 1.9);
    loadLine(kit, h, 0.75, 0);
    shellScuttles(kit, h, () => 1.75, [-19.2, -17.4], 0.14);
    for (const s of [-1, 1]) {
      hawseAnchor(kit, h, s, F - 0.95, -L / 2 + 2.6, 0.95);
      weep(kit, h, s, F - 1.6, -L / 2 + 2.7, 1.1, 0x7a4a2e, 0.12);
      for (const z of [-L * 0.33, L * 0.2, L * 0.45]) fairlead(kit, s * Math.max(0.3, halfAt(h, h.sheer(z) - 0.02, z) - 0.05), h.sheer(z), z, IRON, 0, 0.36);
      for (const z of [-L * 0.315, L * 0.435]) bitts(kit, s * (halfAt(h, deck(z), z) - 0.85), deck(z) - 0.08, z, IRON, { r: 0.13, h: 0.5 });
      for (const z of [-20.6]) bitts(kit, s * 1.75, F, z, IRON, { r: 0.12, h: 0.45 });
      ventilator(kit, s * 2.3, F, zb - 0.6, 0.85, 0.15, 0xd9d4c6, 0);
      ventilator(kit, s * 2.75, deck(bz - 6) - 0.1, bz - L * 0.11 - 0.7, 1.7, 0.2, 0xd9d4c6, Math.PI);
      ventilator(kit, s * 1.35, by + 2.42, bz + L * 0.095, 1.5, 0.2, 0xd9d4c6, Math.PI);
      lifebuoyOn(kit, s * (beam / 2 - 0.6), by + 3.2, bz - L * 0.02, s, by + 2.42);
    }
    ladder(kit, V(0, deck(zb), zb + 0.14), V(0, F, zb + 0.14), 0.45, BUFF);
    guardRail(kit, [V(-2.9, F, zb - 0.08), V(-0.4, F, zb - 0.08)], 0.9, WHITE);
    guardRail(kit, [V(0.4, F, zb - 0.08), V(2.9, F, zb - 0.08)], 0.9, WHITE);
    // The bow's own: a jackstaff, the bell, a coil and a hatch to the store.
    kit.rod(V(0, F - 0.05, -L / 2 + 0.75), V(0, F + 2.6, -L / 2 + 0.3), 0.025, VMAT.paint, BUFF, 5);
    kit.add(new THREE.CylinderGeometry(0.06, 0.15, 0.24, 10), VMAT.gloss, 0xb08d3e, place(0, F + 1.1, -L * 0.42 - 0.62));
    for (const s of [-1, 1]) wire(kit, V(s * 0.24, F, -L * 0.42 - 0.62), V(0, F + 1.28, -L * 0.42 - 0.62), 0.03, IRON, 4);
    metAndDrawn(kit, () => kit.box(0.8, 0.35, 0.8, VMAT.paint, 0x55604f, -1.2, F + 0.17, -L * 0.42 + 1.6));
    coil(kit, 1.3, F + 0.02, -L * 0.42 + 1.7, 0.38);
    coil(kit, 1.6, deck(L * 0.45), L * 0.45 - 0.6, 0.36);
    capstan(kit, 0, deck(L * 0.455), L * 0.455, 0.26);
    metAndDrawn(kit, () => skylight(kit, 0, by + 2.42, bz + L * 0.095, 1.5, 0.9, 0.5, 0xd9d4c6));
    // The mast's rigging: shrouds with their ratlines, the stay to the stem, the topping lifts, the runners to the
    // hooks and the guys that hold the booms over the hatches, blocks at every turn.
    shrouds(kit, my + 9.4, mz, beam / 2 - 0.2, h.sheer(mz), [-1.3, 0.1, 1.4]);
    wire(kit, V(0, my + 10.7, mz), V(0, F + 0.9, -L / 2 + 0.7), 0.016, IRON);
    wire(kit, V(0, my + 10.7, mz), V(0, by + 7.9, bz - L * 0.04), 0.009, IRON);
    ladder(kit, V(0.32, my + 1.5, mz), V(0.2, my + 9.3, mz), 0.3, BUFF);
    kit.add(new THREE.CylinderGeometry(0.1, 0.11, 0.24, 8), VMAT.gloss, 0xb08d3e, place(0, my + 10.2, mz - 0.24));
    for (const d of [-1, 1]) {
      const head = V(0, my + 7.5, mz + d * 5.5);
      for (const e of [-0.07, 0.07]) wire(kit, V(e, my + 9.5, mz + d * 0.16), V(e, head.y + 0.1, head.z), 0.013, IRON);
      const hook = V(0, my + 3.3, mz + d * 5.55);
      wire(kit, V(0, head.y - 0.1, head.z), hook, 0.014, IRON);
      wire(kit, V(0.1, head.y - 0.12, head.z), V(0.1, my + 1.7, mz + d * 0.2), 0.013, IRON);
      wire(kit, V(0.1, my + 1.7, mz + d * 0.2), V(0.1, my + 0.8, mz + d * 1.15), 0.013, IRON);
      for (const p of [head, V(0, my + 9.5, mz + d * 0.2), hook]) kit.box(0.12, 0.26, 0.2, VMAT.paint, 0x3b3f41, p.x, p.y - 0.12, p.z);
      kit.add(new THREE.TorusGeometry(0.1, 0.028, 5, 10, Math.PI * 1.5), VMAT.paint, IRON, place(0, hook.y - 0.36, hook.z));
      for (const s of [-1, 1]) wire(kit, V(0, head.y - 0.05, head.z), V(s * (beam / 2 - 0.12), h.sheer(mz + d * 3.6), mz + d * 3.6), 0.011, 0xa8905f);
      drum(kit, 0.15, 0.15, 0.24, 8, IRON, 0, my + 1.5, mz + d * 0.24);
    }
    // The bridge mast: a yard with its halyards, the masthead lamp, the aerial's spreader.
    const bm = bz - L * 0.04;
    wire(kit, V(-1.2, by + 7.4, bm), V(1.2, by + 7.4, bm), 0.03, WHITE, 5);
    for (const s of [-1, 1]) {
      halyard(kit, V(s * 1.05, by + 7.38, bm), V(s * 2.6, by + 4.55, bm + 1.6));
      wire(kit, V(0, by + 8.2, bm), V(s * 3.1, by + 4.55, bm + 1.9), 0.012, IRON);
      wire(kit, stack(by + 5.4, s > 0 ? 0 : Math.PI), V(s * 3.5, by + 2.45, bz + L * 0.03), 0.012, IRON);
    }
    kit.box(0.2, 0.26, 0.2, VMAT.paint, IRON, 0, by + 8.1, bm - 0.16);
    // The ship's washing, and the cook's bucket: she has been on the buoys three days.
    for (const x of [-2.4, 2.2]) wire(kit, V(x, by + 2.4, bz + L * 0.02), V(x, by + 3.5, bz + L * 0.02), 0.03, 0x8a6a48, 5);
    wire(kit, V(-2.4, by + 3.38, bz + L * 0.02), V(2.2, by + 3.38, bz + L * 0.02), 0.008, 0xcfcabb);
    [0xe8e4da, 0x5f7690, 0xe8e4da, 0x9a3a2c].forEach((c, k) => faces(kit, [[V(-1.9 + k * 0.62, by + 3.36, bz + L * 0.02), V(-1.45 + k * 0.62, by + 3.36, bz + L * 0.02), V(-1.47 + k * 0.62, by + 2.84, bz + L * 0.02 + 0.05), V(-1.88 + k * 0.62, by + 2.86, bz + L * 0.02 + 0.05)]], c, true));
    // Under the bow her cable goes down to the buoy.
    chain(kit, V(0.05, F - 1.2, -L / 2 + 1.2), V(0.3, 0.1, -L / 2 - 0.5), 0.07);
  });
  g.userData.solidSlice = SOLID_SLICE;
  g.add(nearOnly(kit.build('coaster'), 80));
  return g;
}

/** A lifebuoy on its stand, facing outboard, where neither rail nor wall holds it. */
function lifebuoyOn(kit: Kit, x: number, y: number, z: number, side: number, foot: number): void {
  lifebuoy(kit, x, y, z, side);
  buoyStand(kit, x, y, z, side, foot);
}

/**
 * A small coastal tanker with fuel for the College, about 40 m by 7.5 m: a low hull, the deck trunk and its pipework
 * and catwalk forward, the bridge and funnel aft. Black hull, white bridge, a buff funnel (her company's band not drawn).
 */
export function tanker1967(length: number, beam: number): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  kit.ship = true;
  const L = length;
  const was = tankerOutline(new Kit(), length, beam);
  const deck = (z: number) => was.deck(z);
  const zf = -L * 0.375;
  // A low forecastle sheer: the bulwark lifts forward of the trunk.
  const top = (z: number) => {
    const k = Math.min(1, Math.max(0, (zf + 1.5 - z) / 1.5));
    return was.sheer(z) + 0.5 * k * k * (3 - 2 * k);
  };
  const DECK = 0x5a382b;
  const t0 = -L * 0.36;
  const t1 = L * 0.18;
  const d0 = deck(0);
  const bz = L * 0.34;
  const by = deck(bz);
  let h!: Hull;
  let stack!: ReturnType<typeof funnel>;
  const tanks = Array.from({ length: 5 }, (_, k) => t0 + 2 + k * 4.5).filter((z) => z < t1);
  // (ships2) What is drawn of her is what is solid: no tier, so measured and drawn at every distance.
  {
    h = shell(kit, { length, beam, top, deep: 1.5, entry: 0.32, full: 0.5, fine: 0.95, run: 0.2, square: 4, rake: 1.6, counter: 1.6, flare: 0.04, bottom: 0x7a2420, boot: [0.3, 0x7a2420], side: K67.black, wear: 0.8, stations: 28, strakes: 4 });
    decking(kit, h, { z0: -L / 2 + 0.3, z1: L / 2 - 0.25, y: deck, camber: 0.15, colour: DECK, inside: 0x4a3a34, cap: 0x2e2f30, n: 26 });
    // The trunk over her tanks, its plates and its coaming's round edge; a hatch to each tank with its lid dogged down.
    const tw = beam * 0.55;
    for (let k = 0; k < 6; k++) {
      const [a, b] = [t0 + ((t1 - t0) * k) / 6, t0 + ((t1 - t0) * (k + 1)) / 6];
      kit.box(tw, 0.95, b - a, VMAT.paint, shade(DECK, k % 2 ? 0.94 : 1.06), 0, d0 + 0.225, (a + b) / 2);
    }
    for (const x of [-1.6, -1.3, 1.3]) kit.rod(V(x, d0 + 0.8, t0 + 0.4), V(x, d0 + 0.8, t1 + 0.6), 0.075, VMAT.paint, x > 0 ? 0x3a4a3c : 0x3b3f41, 7);
    for (const z of tanks) drum(kit, 0.42, 0.42, 0.42, 12, 0x7d5140, 0.62, d0 + 0.9, z);
    // The catwalk on its trestles.
    kit.box(0.9, 0.05, t1 - t0, VMAT.paint, 0x7a736a, 0, d0 + 2.0, (t0 + t1) / 2);
    for (let z = t0; z <= t1; z += 3) for (const s of [-1, 1]) wire(kit, V(s * 0.62, d0 + 0.68, z), V(s * 0.4, d0 + 2.0, z), 0.04, 0x6b6560, 5);
    // The manifold amidships: the cross-over with its valves and its flanges to each side, the drip tray under.
    for (const z of [-3.4, -2.7]) {
      kit.rod(V(-2.6, d0 + 1.05, z), V(2.6, d0 + 1.05, z), 0.1, VMAT.paint, 0x3b3f41, 8);
      for (const s of [-1, 1]) drum(kit, 0.2, 0.2, 0.09, 10, 0x8a2a20, s * 2.62, d0 + 1.05, z, V(1, 0, 0));
    }
    windlass(kit, deck(-17.2) - 0.03, -17.2, 1.3, 1.1);
    afterHouse(kit, h, { z0: bz - L * 0.1, z1: bz + L * 0.1, hw: (beam - 1) / 2, by, boat: 2.3, wz0: bz - L * 0.08, wz1: bz, whw: (beam - 1.8) / 2, roof: 4.3, lights: 4 });
    stack = funnel(kit, 0, bz + L * 0.06, by + 2.3, by + 5.0, 0.71, 0.61, K67.buff, { top: 0.2, bands: [[0.4, 0.5, 0xeeece4], [0.5, 0.6, 0x2f5a48], [0.6, 0.7, 0xeeece4]] });
    for (const s of [-1, 1]) davitBoat(kit, s * 2.5, by + 2.9, bz + L * 0.055, s, 3.4, by + 2.3, { cover: 0x7a7360 });
    kit.rod(V(0, deck(-L * 0.4), -L * 0.4), V(0, deck(-L * 0.4) + 6, -L * 0.4), 0.075, VMAT.paint, WHITE, 8);
    rust(kit, h, [-14.6, -11, -6, -1, 4, 8.5, 13, 17], 0.42);
  }
  ensign(g, kit, 0, was.sheer(L / 2 - 0.4), L / 2 - 0.5);
  kit.drawing(() => {
    bulwarkGear(kit, h, { z0: -L * 0.45, z1: zf + 1, y: deck, every: 1.1, colour: 0x4a3a34 });
    // (ships2) She is the garrison's: «Заварка», the strong brew a glass of tea is let down from, and under it what that says.
    nameOnShell(kit, h, 'ЗАВАРКА', -16.9, 2.1, 0.33, 0, 0xe6e1d2, h.sheer(-L / 2 + 2.2) - 0.56);
    nameOnShell(kit, h, 'STRONG TEA', -16.45, 1.2, 0.15, 0, 0xe6e1d2, h.sheer(-L / 2 + 2.2) - 0.83);
    draughtMarks(kit, h, [-L * 0.44, L * 0.44], 0.4, 1.4);
    loadLine(kit, h, 0.5, 0);
    // The trunk's own: the coaming's stays, the tank lids' dogs and wheels, valve wheels on their spindles, vent pipes with
    // goosenecks, the pipes' saddles and flanges, the expansion bends.
    const tw = (beam * 0.55) / 2;
    for (let z = t0 + 0.7; z < t1; z += 1.5) for (const s of [-1, 1]) faces(kit, [[V(s * tw, d0 + 0.6, z), V(s * tw, d0 - 0.05, z), V(s * (tw + 0.3), d0 - 0.05, z)]], shade(DECK, 0.8), true);
    for (const z of tanks) {
      drum(kit, 0.46, 0.46, 0.05, 14, 0x8c5c48, 0.62, d0 + 1.13, z);
      for (let k = 0; k < 6; k++) kit.box(0.07, 0.14, 0.07, VMAT.paint, IRON, 0.62 + Math.cos(k * 1.047) * 0.44, d0 + 1.1, z + Math.sin(k * 1.047) * 0.44);
      wire(kit, V(0.62, d0 + 1.1, z + 0.52), V(0.62, d0 + 1.42, z + 0.52), 0.025, IRON);
      for (const x of [-1.6, -1.3, 1.3]) {
        wire(kit, V(x, d0 + 0.7, z + 1.1), V(x, d0 + 1.35, z + 1.1), 0.022, 0x8f8b80, 4);
        kit.add(new THREE.TorusGeometry(0.15, 0.02, 4, 10).rotateX(Math.PI / 2), VMAT.paint, 0x9c2a22, place(x, d0 + 1.35, z + 1.1));
        for (const [w, l] of [[0.3, 0.03], [0.03, 0.3]] as const) kit.box(w, 0.02, l, VMAT.paint, 0x9c2a22, x, d0 + 1.35, z + 1.1);
        for (const e of [0.95, 1.25]) drum(kit, 0.12, 0.12, 0.05, 8, 0x55595a, x, d0 + 0.8, z + e, V(0, 0, 1));
      }
      wire(kit, V(-0.85, d0 + 0.7, z), V(-0.85, d0 + 1.75, z), 0.045, 0xd9d4c6, 6);
      kit.add(new THREE.TorusGeometry(0.12, 0.045, 5, 8, Math.PI), VMAT.paint, 0xd9d4c6, place(-0.97, d0 + 1.75, z));
    }
    for (let z = t0 + 1; z < t1; z += 2.2) for (const x of [-1.45, 1.3]) kit.box(x < 0 ? 0.55 : 0.24, 0.12, 0.1, VMAT.paint, 0x4b3a33, x, d0 + 0.7, z);
    kit.box(5.4, 0.12, 1.5, VMAT.paint, 0x4b3a33, 0, d0 + 0.76, -3.05);
    for (const s of [-1, 1]) {
      guardRail(kit, [V(s * 0.42, d0 + 2.03, t0), V(s * 0.42, d0 + 2.03, t1)], 0.95, 0xb8b2a4, { every: 1.5 });
      wire(kit, V(s * 0.46, d0 + 2.03, t0), V(s * 0.46, d0 + 2.03, t1), 0.03, 0x5b554d, 4);
      // The rails along her side, where the bulwark is a hand high.
      const line = (a: number, b: number) => Array.from({ length: 9 }, (_, k) => { const z = a + ((b - a) * k) / 8; return V(s * (halfAt(h, h.sheer(z) - 0.02, z) - 0.05), h.sheer(z), z); });
      guardRail(kit, line(zf + 1.6, L * 0.455), 0.75, 0xc9c3b4, { every: 1.6 });
      hawseAnchor(kit, h, s, h.sheer(-L / 2 + 2.2) - 0.95, -L / 2 + 2.2, 0.8);
      weep(kit, h, s, h.sheer(-L / 2 + 2.2) - 1.5, -L / 2 + 2.3, 0.7, 0x7a4a2e, 0.1);
      for (const z of [-L * 0.42, L * 0.45]) fairlead(kit, s * Math.max(0.3, halfAt(h, h.sheer(z) - 0.02, z) - 0.05), h.sheer(z), z, IRON, 0, 0.34);
      for (const z of [-L * 0.395, L * 0.2, L * 0.445]) bitts(kit, s * (halfAt(h, deck(z), z) - 0.55), deck(z) - 0.1, z, IRON, { r: 0.11, h: 0.45 });
      ventilator(kit, s * 1.2, by + 2.3, bz + L * 0.088, 1.3, 0.18, 0xd9d4c6, Math.PI);
      ventilator(kit, s * 1.5, deck(-L * 0.4), -L * 0.4 + 0.3, 0.75, 0.13, 0xd9d4c6, 0);
      lifebuoyOn(kit, s * (beam / 2 - 0.55), by + 3.05, bz - L * 0.035, s, by + 2.3);
      wire(kit, stack(by + 4.8, s > 0 ? 0 : Math.PI), V(s * 3.2, by + 2.33, bz + L * 0.025), 0.012, IRON);
      wire(kit, V(0, deck(-L * 0.4) + 5.6, -L * 0.4), V(s * 1.9, h.sheer(-13.6), -13.6), 0.012, IRON);
    }
    ladder(kit, V(0, d0 + 0.7, t0 - 0.05), V(0, d0 + 2.0, t0 - 0.05), 0.5, 0x7a736a);
    metAndDrawn(kit, () => skylight(kit, 0, by + 2.3, bz + L * 0.09, 1.2, 0.6, 0.42, 0xd9d4c6));
    // The foremast's lamp and its cage; the derrick for her hoses, stowed on the trunk.
    kit.box(0.2, 0.26, 0.2, VMAT.paint, IRON, 0, deck(-L * 0.4) + 5.3, -L * 0.4 - 0.16);
    wire(kit, V(0, deck(-L * 0.4) + 5.8, -L * 0.4), V(0, h.sheer(-L / 2 + 0.5), -L / 2 + 0.5), 0.012, IRON);
    // Her hoses, flaked down by the manifold.
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) kit.add(new THREE.TorusGeometry(0.55 - k * 0.03, 0.075, 6, 16).rotateX(Math.PI / 2), VMAT.paint, 0x1d1e20, place(s * 2.75, d0 - 0.02 + k * 0.13, -5.0));
    capstan(kit, 0, deck(L * 0.45), L * 0.45, 0.22);
    coil(kit, 1.2, deck(L * 0.44), L * 0.44, 0.32);
    // No smoking, in red, on the bridge front: a plain board, for a cargo of fuel.
    kit.box(1.5, 0.34, 0.04, VMAT.paint, 0x9c2a22, 1.6, by + 0.75, bz - L * 0.1 - 0.05);
    kit.box(1.36, 0.05, 0.05, VMAT.paint, 0xeeece4, 1.6, by + 0.75, bz - L * 0.1 - 0.06);
  });
  g.userData.solidSlice = SOLID_SLICE;
  g.add(nearOnly(kit.build('tanker'), 80));
  return g;
}
