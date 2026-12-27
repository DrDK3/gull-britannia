import * as THREE from 'three';
import { Kit, VMAT, cabin, hull, lifebuoy, navLights, place, type Hull } from '../vessels';
import { addPerson, bench, deckHalfOver, ensign } from '../traffic';
import { K67, nameStrip } from './ferries1967';
import { bitts, bollard, coil, deckLight, fairlead, grabRail, horn, sidelightScreen, tyreFender } from './deckGear';
import { shade } from './fitOut';
import { draughtMarks, drum, faces, halyard, hatch, hawseAnchor, ventilator, wire } from './warGear';
import { bowWave, waterline } from './bowWave';
import { nearOnly } from './nearDetail';
import { core } from './riverboats1967';
import { decking, funnel, halfAt, longHouse, longPlan, painted, plate, shell, strake, wall, wheelhouseInside, type Opening, SOLID_SLICE } from './shipwright';

/**
 * Gull Britannia: (ships2) the passenger ferry between Dartmouth's pontoon and Kingswear's: one of British Railways' two
 * Gilberts, redrawn to the lines she was first measured by (`gilbertOutline`) and solid by what is drawn, as the river boats are.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const P = VMAT.paint;
const TEAK = 0x8f6236;
const CREAM = 0xe9e4d6;
const IRON = 0x2b2d30;
const GALV = 0x9a9a92;

interface Plan {
  h: Hull;
  sy: number;
  z0: number;
  z1: number;
  wz: number;
  fz: number;
  /** The benches in the cockpit aft: their middle, length and distance out. */
  az: number;
  al: number;
  ax: number;
}

/** The boat as she was first measured: only her lines and places are read. */
function gilbertOutline(kit: Kit, length: number, beam: number, seed: number): Plan {
  const h = hull(kit, {
    length, beam, freeboard: 1.1, draft: 1.3, sheerBow: 0.45, sheerStern: 0.15, stemRake: 0.6, entry: 0.4, transom: 0.55, transomRake: -0.4, sternRise: 0.3,
    flare: 0.06, bulwark: 0.35, colours: { bottom: K67.antifouling, boot: K67.bootRed, topsides: K67.black, deck: K67.scrubbed, bulwarkInside: K67.white, stripe: K67.buff },
    bootTop: 0.12, stripe: [0.08, 0.0],
  });
  const L = length;
  // The saloon: low, cream, ten square windows a side, from the bow well to the cockpit.
  const sz = 0.02 * L;
  const sl = 0.62 * L;
  const sy = h.deck(sz);
  cabin(kit, { z: sz, y: sy, length: sl, width: beam - 0.9, height: 1.75, rFront: 0.6, rBack: 0.3, rake: 0.1, colour: 0xe9e4d6, windows: [0.42, 0.82], roof: { overhang: 0.12, thickness: 0.09, colour: 0x8f8a80 } });
  // The wheelhouse at the saloon's fore end, a little higher, varnished, a lifebuoy either side.
  const wz = sz - sl / 2 + 1.1;
  cabin(kit, { z: wz, y: sy + 1.84, length: 1.6, width: 1.9, height: 1.25, rFront: 0.3, rBack: 0.15, rake: 0.1, colour: K67.varnish, windows: [0.35, 0.9], front: [0.3, 0.92], roof: { overhang: 0.1, thickness: 0.07, colour: K67.white } });
  for (const s of [-1, 1]) lifebuoy(kit, s * 0.98, sy + 2.4, wz + 0.2, s);
  // The funnel behind the wheelhouse: short and broad, buff, a black top.
  const fz = wz + 1.8;
  kit.add(new THREE.CylinderGeometry(0.42, 0.46, 1.0, 14), VMAT.paint, K67.buff, place(0, sy + 1.84 + 0.5, fz));
  kit.add(new THREE.CylinderGeometry(0.43, 0.43, 0.35, 14), VMAT.paint, K67.black, place(0, sy + 1.84 + 1.17, fz));
  kit.rod(V(0, sy + 3.1, wz), V(0, sy + 4.4, wz), 0.035, VMAT.paint, K67.varnish, 6);
  // Passengers in the open well forward and the cockpit aft, benches along the cockpit's sides.
  const az = sz + sl / 2 + (L / 2 - (sz + sl / 2)) / 2;
  const al = L / 2 - (sz + sl / 2) - 0.8;
  for (const s of [-1, 1]) bench(kit, s * (deckHalfOver(h, az - al / 2, az + al / 2) - 0.3), h.deck(az), az, al, -s, 2, seed + 10 + s);
  for (let i = 0; i < 3; i++) addPerson(kit, (i - 1) * 0.7, h.deck(-L * 0.38), -L * 0.36 + (i % 2) * 0.5, Math.PI, seed + 30 + i);
  // Her name's strips, which were a mesh of their own.
  for (const s of [-1, 1]) kit.add(nameStrip(h, -L * 0.3, 4.2, 0.42, 0.42, s), P, 0);
  return { h, sy, z0: sz - sl / 2, z1: sz + sl / 2, wz, fz, az, al, ax: deckHalfOver(h, az - al / 2, az + al / 2) - 0.3 };
}

/** Who is in her cockpit and her bow well, by her outline's plan. */
function aboard(p: ReturnType<typeof gilbertOutline>, L: number, seed: number) {
  const { az, al, ax } = p;
  return {
    sitters: [-1, 1].flatMap((s) => [0, 1].map((i) => ({ x: s * ax - s * 0.05, z: az - al / 2 + ((i + 0.5) * al) / 2, yaw: (s * Math.PI) / 2, seed: seed + 10 + s + i * 3 }))),
    standers: [0, 1, 2].map((i) => ({ x: (i - 1) * 0.7, z: -L * 0.36 + (i % 2) * 0.5, seed: seed + 30 + i })),
  };
}

/** (crew) The same for src/gull/game/crew.ts, whose figures are drawn where these are met (tests/gull/crew.test.ts), and her helmsman's place. */
export function gilbertPlaces(length: number, beam: number): { seats: { x: number; y: number; z: number }[]; stands: { x: number; y: number; z: number }[]; wheel: { y: number; z: number } } {
  const p = gilbertOutline(new Kit(), length, beam, 0);
  const { sitters, standers } = aboard(p, length, 0);
  return {
    seats: sitters.map((q) => ({ x: q.x, y: p.h.deck(p.az), z: q.z })),
    stands: standers.map((q) => ({ x: q.x, y: p.h.deck(-length * 0.38), z: q.z })),
    wheel: { y: p.sy + 1.84 - 0.42, z: p.wz + 0.42 },
  };
}

/**
 * Adrian Gilbert or Humphrey Gilbert (1957, Blackmore of Bideford; 17.6 m by 4.1 m, 128 passengers): a long, low
 * wooden launch, black, an open well at the bow, a low saloon over two-thirds of her length with square windows,
 * a small wheelhouse at its fore end, a short broad buff funnel with a black top, an open cockpit aft. Colours are
 * the reference's assumption (BR's ship livery before 1965).
 */
export function gilbert1967(length: number, beam: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  kit.ship = true;
  const L = length;
  // Her plan as it was first baked: only read from.
  const p = gilbertOutline(new Kit(), length, beam, seed);
  ensign(g, kit, 0, p.h.sheer(L / 2 - 0.3), L / 2 - 0.4);
  const { h: was, sy, z0, z1, wz, fz, az, al, ax } = p;
  const deck = (z: number) => was.deck(z);
  const roof = sy + 1.84;
  const { sitters, standers } = aboard(p, L, seed);
  let h!: Hull;
  // (ships2) What is drawn of her is what is solid: no tier, so measured and drawn at every distance.
  {
    h = shell(kit, {
      length, beam, top: was.sheer, deep: 0.7, entry: 0.4, full: 0.62, fine: 0.72, run: 0.3, square: 2.7, rake: 0.5, counter: 0.9, flare: 0.16,
      bottom: K67.antifouling, boot: [0.12, K67.bootRed], side: K67.black, line: [K67.buff, 0.1], wear: 0.12, stations: 16, strakes: 3, seam: 0.6,
    });
    decking(kit, h, { z0: -L / 2 + 0.3, z1: L / 2 - 0.25, y: deck, camber: 0.08, colour: K67.scrubbed, planks: true, inside: 0xe6e3d8, cap: TEAK, n: 12 });
    // Her rubbing band: varnished oak, a hand under the rail.
    for (const s of [-1, 1]) {
      const [lo, hi, back] = [strake(h, s, 0.26, 16, 0.04, 0.7), strake(h, s, 0.14, 16, 0.04, 0.7), strake(h, s, 0.12, 16, -0.01, 0.7)];
      const run = Array.from({ length: 16 }, (_, i) => i);
      faces(kit, run.map((i) => [lo[i]!, lo[i + 1]!, hi[i + 1]!, hi[i]!]), K67.varnish, true);
      faces(kit, run.map((i) => [hi[i]!, hi[i + 1]!, back[i + 1]!, back[i]!]), shade(K67.varnish, 1.15), true);
    }
    // The saloon: ten square lights a side between two half-doors, following her side at the ends.
    const hw = (beam - 0.9) / 2;
    const plan = longPlan({ z0, z1, n: 10, cut: 0.35, edge: (z) => Math.min(hw, was.deckHalf(z) - 0.12, halfAt(h, sy, z) - 0.08) });
    const [fw, bw] = [plan[0]![0] * 2, plan[plan.length - 1]![0] * 2];
    longHouse(kit, plan, sy - 0.2, roof - 0.09, CREAM, {
      side: (l, i) => [{ s: l / 2, sill: 0.93, w: i ? 0.72 : Math.min(0.4, l - 0.12), h: 0.68, kind: 'glass' }],
      front: [{ s: fw * 0.24, sill: 0.93, w: 0.5, h: 0.68, kind: 'glass' }, { s: fw / 2, sill: 0.25, w: 0.7, h: 1.55, kind: 'door', colour: 0x7a4a26 }, { s: fw * 0.76, sill: 0.93, w: 0.5, h: 0.68, kind: 'glass' }],
      back: [{ s: bw * 0.22, sill: 0.93, w: 0.62, h: 0.68, kind: 'glass' }, { s: bw / 2, sill: 0.25, w: 0.8, h: 1.55, kind: 'door', colour: 0x7a4a26 }, { s: bw * 0.78, sill: 0.93, w: 0.62, h: 0.68, kind: 'glass' }],
      frame: K67.varnish, roof, over: 0.12, t: 0.09, roofColour: 0x8f8a80, edge: K67.varnish,
    });
    kit.drawing(() => {
      // A batten under the lights, the roof's canvas laid in widths, its grab rails and a rack of lifejackets' lockers' lids.
      for (const s of [-1, 1]) for (let i = 1; i + 1 < plan.length; i++) wire(kit, V(s * (plan[i]![0] + 0.012), sy + 0.6, plan[i]![1]), V(s * (plan[i + 1]![0] + 0.012), sy + 0.6, plan[i + 1]![1]), 0.018, K67.varnish, 4);
      for (let i = 2; i < plan.length - 1; i++) kit.box(plan[i]![0] * 2 + 0.14, 0.006, 0.03, P, 0x77736a, 0, roof + 0.002, plan[i]![1]);
      for (const s of [-1, 1]) grabRail(kit, [V(s * (hw - 0.15), roof, wz + 1.1), V(s * (hw - 0.15), roof, z1 - 0.4)], K67.varnish, 0.1);
      for (const z of [z0 + 5.6, z1 - 1.6]) ventilator(kit, 0, roof - 0.01, z, 0.42, 0.09, K67.white, Math.PI);
    });
    // The wheelhouse on the roof: varnished, glazed all round, a door aft on the starboard side.
    const [a, b, w, top] = [wz - 0.8, wz + 0.8, 0.95, roof + 1.25];
    const o = { inside: 0xb98a52, frame: shade(K67.varnish, 1.1), deep: 0.05 };
    const lights = (l: number, n: number): Opening[] => Array.from({ length: n }, (_, i) => ({ s: 0.1 + ((l - 0.2) * (i + 0.5)) / n, sill: 0.3, w: (l - 0.2) / n - 0.08, h: 0.9, kind: 'open' as const }));
    wall(kit, [-w, a], [-w, b], roof, top, lights(1.6, 2), K67.varnish, o);
    wall(kit, [w, b], [w, a], roof, top, lights(1.6, 2), K67.varnish, o);
    wall(kit, [w, a], [-w, a], roof, top, lights(1.9, 3), K67.varnish, o);
    wall(kit, [-w, b], [w, b], roof, top, lights(1.9, 2), K67.varnish, o);
    const [x, c] = [w + 0.1, 0.15];
    plate(kit, [[x - c, a - 0.14], [x, a - 0.14 + c], [x, b + 0.1 - c], [x - c, b + 0.1], [-(x - c), b + 0.1], [-x, b + 0.1 - c], [-x, a - 0.14 + c], [-(x - c), a - 0.14]], top + 0.07, 0.07, 0xe9e6da, TEAK);
    // The funnel: short and broad, buff, black at the top; the mast; the ensign's staff.
    const f = funnel(kit, 0, fz, roof - 0.02, roof + 1.34, 0.45, 0.42, K67.buff, { top: 0.36, seg: 12 });
    kit.drawing(() => {
      for (const y of [roof + 0.12, roof + 0.62]) for (let i = 0; i < 12; i++) wire(kit, f(y, (i / 12) * Math.PI * 2, 0.008), f(y, ((i + 1) / 12) * Math.PI * 2, 0.008), 0.016, shade(K67.buff, 0.8), 3);
      for (let k = 0; k < 4; k++) wire(kit, f(roof + 0.25 + k * 0.26, Math.PI / 2 - 0.22, 0.06), f(roof + 0.25 + k * 0.26, Math.PI / 2 + 0.22, 0.06), 0.014, IRON, 4);
    });
    drum(kit, 0.04, 0.028, 1.36, 6, K67.varnish, 0, top + 0.68, wz);
    // The cockpit's benches, teak on white lockers, and who is aboard.
    for (const s of [-1, 1]) {
      kit.box(0.4, 0.42, al - 0.1, P, 0xe6e3d8, s * ax, deck(az) + 0.19, az);
      kit.box(0.46, 0.03, al, P, shade(TEAK, 0.8), s * ax, deck(az) + 0.43, az);
    }
    // (crew) Her people are the game's now, alive (src/gull/game/crew.ts); what the gull meets of them stays as it was measured.
    kit.solid(() => {
      for (const q of sitters) core(kit, q.x, deck(az), q.z, q.seed, q.yaw);
      for (const q of standers) core(kit, q.x, deck(-L * 0.38), q.z, q.seed, Math.PI, false);
    });
  }
  kit.drawing(() => {
    wheelhouseInside(kit, wz - 0.8, wz + 0.8, 0.95, roof - 0.02, roof + 1.22);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) kit.box(0.09, 0.022, al, P, shade(TEAK, 0.95 + 0.08 * (k % 2)), s * (ax - 0.165 + k * 0.11), deck(az) + 0.46, az);
      for (const d of [-0.28, 0.28]) kit.box(0.012, 0.26, al * 0.42, P, 0xcfcabb, s * (ax - 0.205), deck(az) + 0.2, az + d * al * 0.86);
      lifebuoy(kit, s * ((beam - 0.9) / 2 + 0.07), sy + 0.34, 0.4, s); // (edge) under the saloon's lights: beside the wheelhouse it hung over her skipper's window
      sidelightScreen(kit, s * 1.0, roof + 0.75, wz - 0.4, s);
      for (const z of [-L / 2 + 0.95, L / 2 - 0.9]) fairlead(kit, s * (halfAt(h, h.sheer(z) - 0.02, z) - 0.04), h.sheer(z), z, GALV, 0, 0.24);
      const qz = L / 2 - 1.0;
      bollard(kit, s * (halfAt(h, deck(qz), qz) - 0.32), deck(qz) - 0.03, qz, GALV, 0.07, 0.28);
      hawseAnchor(kit, h, s, h.sheer(-L / 2 + 1.35) - 0.66, -L / 2 + 1.35, 0.32);
      // (The first hangs clear of her name's last letter.)
      for (const z of [-L * 0.13, L * 0.05, L * 0.28]) tyreFender(kit, s * (halfAt(h, h.sheer(z) - 0.55, z) + 0.14), h.sheer(z) - 0.55, z, s, h.sheer(z) + 0.02);
      halyard(kit, V(s * 0.34, sy + 4.0, wz), V(s * 0.85, roof + 1.32, wz + 0.5));
      // The side decks' handrail stanchions let into the capping, by the saloon's ends.
      for (const z of [z0 + 0.3, z1 - 0.3]) wire(kit, V(s * (halfAt(h, h.sheer(z) - 0.02, z) - 0.04), h.sheer(z) - 0.02, z), V(s * (halfAt(h, h.sheer(z) - 0.02, z) - 0.04), h.sheer(z) + 0.5, z), 0.018, GALV, 4);
    }
    wire(kit, V(-0.38, sy + 4.0, wz), V(0.38, sy + 4.0, wz), 0.022, K67.varnish, 4);
    wire(kit, V(0, sy + 4.25, wz), V(0, h.sheer(-L / 2 + 0.3), -L / 2 + 0.34), 0.01, IRON);
    kit.add(new THREE.SphereGeometry(0.055, 8, 5), VMAT.gloss, 0xc9a24a, place(0, sy + 4.46, wz));
    draughtMarks(kit, h, [-L * 0.45], 0.25, 0.85);
    bitts(kit, 0, deck(-L / 2 + 1.6) - 0.02, -L / 2 + 1.6, GALV, { yaw: Math.PI / 2, r: 0.075, h: 0.34 });
    coil(kit, 0.42, deck(-L / 2 + 2.05) - 0.03, -L / 2 + 2.05, 0.2);
    hatch(kit, 0, deck(L / 2 - 1.3) - 0.03, L / 2 - 1.15, 0.62, 0.6, 0x7a4a26, 0.18);
    horn(kit, 0.5, roof + 1.42, wz - 0.4);
    deckLight(kit, 0, roof - 0.22, z1 + 0.07);
    // A half-hatch and steps from the saloon's roof: two rungs up the back of the wheelhouse for the skipper.
    for (const y of [0.35, 0.75]) wire(kit, V(-0.62, sy + y + 0.9, z1 + 0.05), V(-0.3, sy + y + 0.9, z1 + 0.05), 0.016, GALV, 4);
    for (const side of [-1, 1]) painted(kit, seed % 2 ? 'HUMPHREY GILBERT' : 'ADRIAN GILBERT', 3.7, 0.26, K67.white, (u, v) => {
      const z = -L * 0.3 - side * (u - 1.85);
      const y = h.sheer(z) - 0.56 + v;
      return V(side * (halfAt(h, y, z) + 0.014), y, z);
    });
  });
  g.userData.solidSlice = SOLID_SLICE;
  g.add(nearOnly(kit.build('passenger-ferry')));
  navLights(g, { length: L, beam, mastY: sy + 4.4, mastZ: wz, sideY: sy + 2.6 });
  g.add(bowWave(waterline(h), beam));
  return g;
}
