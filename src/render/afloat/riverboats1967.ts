import * as THREE from 'three';
import { Kit, VMAT, cabin, hull, lifebuoy, navLights, place, rail, type Hull } from '../vessels';
import { addPerson, deckHalfOver, ensign, wake } from '../traffic';
import { bakedPerson } from '../crew';
import { K67, nameStrip } from './ferries1967';
import { bitts, coil, deckLight, fairlead, horn, ladder, sidelightScreen } from './deckGear';
import { shade } from './fitOut';
import { capstan, draughtMarks, drum, faces, halyard, hatch, hawseAnchor, shellScuttles, ventilator, wire } from './warGear';
import { nearOnly } from './nearDetail';
import { decking, guardRail, halfAt, painted, shell, wall, wheelhouseInside, type Opening } from './shipwright';

/**
 * Gull Britannia: (ships2) the River Dart Steamboat Company's motor vessels of June 1967, redrawn as ships: MV Dartmouth
 * Castle (1948) and MV Berry Castle (1949) at the quay, MV Cardiff Castle (1964) under way, and the small boats of the
 * Greenway and Dittisham ferries. As coasters1967.ts and paddlers1967.ts do, each keeps the outline she had when the grids
 * were baked for her measured shape alone (`Kit.solid`: `rdsOutline`), and the boat is drawn to it.
 *
 * What is known (docs/1967/afloat.md): white hulls and cabin sides, an open deck of benches under an awning on a pipe frame,
 * a teak wheelhouse, no funnel, the R·D·S pennant. From a colour photograph of the Berry Castle of 1949 (as sold and
 * renamed, 1977): a full round stern, slatted teak benches back to back on iron ends, tall white cowls red inside,
 * lifebuoys hung along the rails, buoyant seats in orange boxes, a wheelhouse of teak panels with a white front, fenders on
 * ropes. She has there a saloon with ten square lights under a promenade deck, which these outlines do not (their
 * deck is the low one): to draw her so moves the deck a gull stands on.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const P = VMAT.paint;
const IRON = 0x2b2d30;
const TEAK = 0x8f6236;
const PANEL = 0x7a4a26;
const RAIL = 0xeceae0;
const BENCH_IRON = 0x2f4438;
const BUOYANT = 0xb5602c;

/** How far inside the deck's edge a saloon's sides stand where they follow it (m): clear of the bulwark's inner face. */
const SALOON_IN = 0.04;
/** Between one bench and the next (m). */
const BENCH_M = 1.3;

/** The hull she had when the grids were baked, by her length and beam: measured, never drawn. */
export function rdsHull(kit: Kit, length: number, beam: number): Hull {
  const big = length >= 24;
  return hull(kit, {
    length, beam, freeboard: big ? 1.3 : 1.1, draft: big ? 1.4 : 1.1, sheerBow: big ? 0.6 : 0.45, sheerStern: 0.2, stemRake: big ? 1.0 : 0.7, entry: 0.4, transom: 0.6, transomRake: -0.5, sternRise: 0.25,
    flare: 0.08, bulwark: 0.95, colours: { bottom: K67.antifouling, boot: 0x8a2a1f, topsides: K67.hullWhite, deck: K67.scrubbed, bulwarkInside: K67.hullWhite, stripe: 0x1a1a1a },
    bootTop: 0.2, stripe: [0.28, 0.16],
  });
}

/** Where things stand on her: read from the outline, so that what is drawn stands where it is met. */
interface Plan {
  L: number;
  beam: number;
  big: boolean;
  was: Hull;
  /** The saloon forward: its middle, length, floor and its roof, which is the flying bridge. */
  fz: number;
  fl: number;
  fy: number;
  wy: number;
  /** The wheelhouse's middle, its half length and half width. */
  wz: number;
  hl: number;
  hw: number;
  mastTop: number;
  /** The open deck of benches under the awning. */
  a0: number;
  a1: number;
  ay: number;
  aw: number;
  top: number;
}

function plan(was: Hull, L: number, beam: number): Plan {
  const big = L >= 24;
  const fz = -0.25 * L;
  const fl = 0.22 * L;
  const fy = was.deck(fz);
  const wy = fy + 2.0;
  const a0 = fz + fl / 2 + 2.0;
  const a1 = L / 2 - 1.5;
  const ay = was.deck((a0 + a1) / 2);
  return { L, beam, big, was, fz, fl, fy, wy, wz: fz - fl * 0.18, hl: big ? 1.2 : 0.95, hw: big ? 1.2 : 1.0, mastTop: wy + 5.0, a0, a1, ay, aw: deckHalfOver(was, a0, a1) - 0.3, top: ay + 2.3 };
}

/** Each bench's place along her. */
const benches = (p: Plan): number[] => {
  const out: number[] = [];
  for (let z = p.a0 + 0.6; z < p.a1 - 0.4; z += BENCH_M) out.push(z);
  return out;
};

/** Who sits where: the third of the seats that are taken, by her seed. */
const seated = (p: Plan, seed: number): { x: number; z: number; seed: number }[] =>
  benches(p).flatMap((z, k) => [0, 1, 2].filter((i) => (seed + k * 3 + i) % 3 === 0).map((i) => ({ x: -p.aw + 0.9 + i * ((2 * p.aw - 1.8) / 2), z, seed: seed + k * 7 + i })));

/** The boat as she was when the grids were baked: hull, saloon, wheelhouse, benches, those on them, the awning, tyres. */
function rdsOutline(kit: Kit, length: number, beam: number, seed: number, people: boolean, name: string): Plan {
  const h = rdsHull(kit, length, beam);
  const p = plan(h, length, beam);
  const { L, big, fz, fl, fy, wz, wy, a0, a1, ay, aw, top } = p;
  cabin(kit, { z: fz, y: fy, length: fl, width: beam - 1.2, height: 1.9, rFront: 0.9, rBack: 0.2, rake: 0.15, colour: K67.hullWhite, windows: [0.4, 0.85], front: [0.38, 0.88], roof: { overhang: 0.1, thickness: 0.1, colour: 0xd8d4c8 }, fit: (z) => h.deckHalf(z) - SALOON_IN });
  cabin(kit, { z: wz, y: wy, length: big ? 2.4 : 1.9, width: big ? 2.4 : 2.0, height: 1.7, rFront: 0.4, rBack: 0.2, rake: 0.1, colour: K67.varnish, windows: [0.35, 0.9], front: [0.32, 0.92], roof: { overhang: 0.12, thickness: 0.08, colour: K67.white } });
  rail(kit, [V(-(beam - 1.4) / 2, wy, fz + fl / 2 - 0.2), V((beam - 1.4) / 2, wy, fz + fl / 2 - 0.2)], 0.9, { spacing: 1.0, colour: K67.white, material: P, r: 0.03 });
  kit.rod(V(0, wy + 1.8, wz + 0.3), V(0, p.mastTop, wz + 0.3), 0.05, P, K67.varnish, 6);
  for (const s of [-1, 1]) {
    const vz = fz + fl / 2 + 0.9;
    kit.rod(V(s * 0.9, h.deck(vz), vz), V(s * 0.9, h.deck(vz) + 2.0, vz), 0.14, P, K67.white, 10);
    kit.add(new THREE.TorusGeometry(0.22, 0.12, 6, 10, Math.PI), P, K67.white, place(s * 0.9, h.deck(vz) + 2.05, vz - 0.12, 0, 0, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
  }
  for (const z of benches(p)) {
    kit.box(2 * aw - 0.8, 0.06, 0.4, P, K67.varnish, 0, ay + 0.45, z);
    kit.box(2 * aw - 0.8, 0.4, 0.06, P, K67.varnish, 0, ay + 0.7, z + 0.2);
  }
  if (people) for (const q of seated(p, seed)) addPerson(kit, q.x, ay, q.z, 0, q.seed, true);
  for (const s of [-1, 1]) for (let z = a0; z <= a1 + 0.01; z += (a1 - a0) / 3) kit.rod(V(s * aw, h.sheer(z), z), V(s * aw, top, z), 0.03, P, K67.white, 5);
  kit.box(2 * aw + 0.2, 0.04, a1 - a0 + 0.3, VMAT.canvas, K67.awning, 0, top + 0.02, (a0 + a1) / 2);
  for (const s of [-1, 1]) {
    for (const z of tyres(p)) kit.add(new THREE.TorusGeometry(0.3, 0.11, 6, 12), VMAT.rubber, undefined, place(s * (h.half(z) + 0.12), h.sheer(z) - 0.6, z, Math.PI / 2));
    lifebuoy(kit, s * (h.deckHalf(fz) - 0.05), fy + 1.0, fz + fl / 2 + 0.2, s);
  }
  // Her name, which was a strip of its own (a browser's: the bake measured it).
  if (name) for (const s of [-1, 1]) kit.add(nameStrip(h, -L * 0.3, Math.min(5, L * 0.2), 0.4, 0.63, s), P, 0);
  return p;
}

const tyres = (p: Plan): number[] => {
  const out: number[] = [];
  for (let z = -p.L * 0.12; z < p.L * 0.4; z += 2.6) out.push(z);
  return out;
};

/** Her shell as drawn, by her length and beam: the old sheer and beam, a finer entry and a full round stern. */
export function rdsShell(kit: Kit, was: Hull, length: number, beam: number): Hull {
  const big = length >= 24;
  return shell(kit, {
    length, beam, top: was.sheer, deep: 0.8, entry: 0.4, full: 0.62, fine: 0.66, run: 0.3, square: 2.5, rake: big ? 0.9 : 0.6, counter: big ? 1.7 : 1.1, flare: big ? 0.27 : 0.23,
    bottom: K67.antifouling, boot: [0.2, 0x8a2a1f], side: K67.hullWhite, wear: 0.14, stations: big ? 22 : 16, strakes: 3, seam: 0.84,
  });
}

/** Points along the shell `drop` m under its rail, at the shell's own stations, `out` m off it square to its plan. */
export function strake(h: Hull, side: number, drop: number, n: number, out: number, deep = 0.8): THREE.Vector3[] {
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n - (0.62 * Math.sin((2 * Math.PI * i) / n)) / (2 * Math.PI);
    const top = h.sheer(-h.length / 2 + t * h.length);
    return h.along((top - drop + deep) / (top + deep), side, 0, t, t, 0)[0]!;
  });
  return pts.map((p, i) => {
    const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(n, i + 1)]!];
    const l = Math.hypot(b.z - a.z, b.x - a.x) || 1;
    return V(p.x + (side * out * Math.abs(b.z - a.z)) / l, p.y, p.z - (side * out * (b.x - a.x)) / l);
  });
}

/** A flat polygon at height y, `t` thick, from its outline seen from above (starboard side forward to aft, then port aft to forward). */
function plate(kit: Kit, outline: readonly (readonly [number, number])[], y: number, t: number, colour: number, edge: number): void {
  const at = (q: readonly [number, number], yy: number) => V(q[0], yy, q[1]);
  const mid = outline.reduce((a, q) => a + q[1], 0) / outline.length;
  const n = outline.length;
  const top: THREE.Vector3[][] = [];
  const rim: THREE.Vector3[][] = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = [outline[i]!, outline[(i + 1) % n]!];
    top.push([at(b, y), at(a, y), V(0, y, mid)]);
    rim.push([at(a, y - t), at(a, y), at(b, y), at(b, y - t)]);
  }
  faces(kit, top, colour, true);
  faces(kit, rim, edge, true);
}

/** What stands for a passenger beyond her near distance: a coat and a head in the figure's own colours, and inside the figure near to. */
const CORES = new Map<number, [number, number]>();
function core(kit: Kit, x: number, y: number, z: number, seed: number): void {
  let c = CORES.get(seed);
  if (!c) {
    const g = bakedPerson(seed, true);
    const [p, k] = [g.getAttribute('position'), g.getAttribute('color')];
    const mean = (a: number, b: number) => {
      const m = [0, 0, 0, 0];
      for (let i = 0; i < p.count; i++) if (p.getY(i) >= a && p.getY(i) < b) [k.getX(i), k.getY(i), k.getZ(i), 1].forEach((v, j) => (m[j] = m[j]! + v));
      return new THREE.Color(m[0]! / m[3]!, m[1]! / m[3]!, m[2]! / m[3]!).getHex(THREE.SRGBColorSpace);
    };
    CORES.set(seed, (c = [mean(0.6, 1.0), mean(1.02, 1.4)]));
  }
  kit.box(0.24, 0.42, 0.1, P, c[0], x, y + 0.72, z + 0.09);
  kit.box(0.11, 0.13, 0.11, P, c[1], x, y + 1.1, z + 0.08);
}

/** A slatted teak bench across her: `w` wide, its seat at 0.48 m, facing forward, on iron ends; and near to its slats. */
function bench(kit: Kit, p: Plan, deck: (z: number) => number, z: number, w: number): void {
  const y = p.ay;
  // Far off: the frame the slats lie on, a seat and a back.
  faces(kit, [[V(-w / 2, y + 0.455, z - 0.18), V(-w / 2, y + 0.455, z + 0.16), V(w / 2, y + 0.455, z + 0.16), V(w / 2, y + 0.455, z - 0.18)]], shade(TEAK, 0.72), true);
  faces(kit, [[V(-w / 2, y + 0.56, z + 0.19), V(w / 2, y + 0.56, z + 0.19), V(w / 2, y + 0.88, z + 0.215), V(-w / 2, y + 0.88, z + 0.215)]], shade(TEAK, 0.86), true);
  kit.drawing(() => {
    for (let k = 0; k < 4; k++) kit.box(w, 0.022, 0.075, P, shade(TEAK, 0.96 + 0.07 * (k % 2)), 0, y + 0.47, z - 0.15 + k * 0.095);
    for (let k = 0; k < 3; k++) kit.box(w, 0.085, 0.02, P, shade(TEAK, 1.03 - 0.06 * (k % 2)), 0, y + 0.61 + k * 0.115, z + 0.178 + k * 0.009);
    // The iron ends: a foot fore and aft, the upright raked back up the bench's back, an arm.
    for (const f of [-1, -0.36, 0.36, 1]) {
      const x = f * (w / 2 - 0.04);
      const foot = deck(z) - 0.03;
      kit.box(0.04, 0.05, 0.42, P, BENCH_IRON, x, foot + 0.03, z);
      wire(kit, V(x, foot, z - 0.15), V(x, y + 0.45, z - 0.1), 0.022, BENCH_IRON, 4);
      wire(kit, V(x, foot, z + 0.17), V(x, y + 0.45, z + 0.12), 0.022, BENCH_IRON, 4);
      wire(kit, V(x, y + 0.44, z + 0.17), V(x, y + 0.92, z + 0.225), 0.02, BENCH_IRON, 4);
      if (Math.abs(f) === 1) wire(kit, V(x, y + 0.7, z + 0.2), V(x, y + 0.7, z - 0.16), 0.02, TEAK, 4);
      if (Math.abs(f) === 1) wire(kit, V(x, y + 0.7, z - 0.16), V(x, y + 0.45, z - 0.14), 0.016, BENCH_IRON, 4);
    }
  });
}

/** The saloon forward: walls that follow the deck's edge, a square light in each panel, a door aft; its roof the flying bridge. */
function saloon(kit: Kit, h: Hull, p: Plan): void {
  const { fz, fl, fy, wy, was, beam } = p;
  const [z0, z1] = [fz - fl / 2, fz + fl / 2];
  const hull = (z: number) => Math.min(was.deckHalf(z), halfAt(h, fy, z) - 0.05);
  const edge = (z: number) => Math.min(beam / 2 - 0.6, hull(z) - SALOON_IN);
  const cut = 0.4;
  const n = Math.max(3, Math.round((fl - cut) / 1.12));
  const zs = Array.from({ length: n + 1 }, (_, i) => z0 + cut + ((z1 - z0 - cut) * i) / n);
  // The plan, starboard side from the front's corner aft.
  const front = edge(z0 + cut) * 0.7;
  const side: [number, number][] = [[front, z0], ...zs.map((z): [number, number] => [edge(z), z])];
  const [y0, y1] = [fy - 0.25, wy - 0.1];
  const WHITE = K67.hullWhite;
  const o = { frame: PANEL, deep: 0.07 };
  const light = (l: number, w = Math.min(0.78, l - 0.3)): Opening[] => [{ s: l / 2, sill: 1.05, w, h: 0.72, kind: 'glass' }];
  for (let i = 0; i + 1 < side.length; i++) {
    const [a, b] = [side[i]!, side[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // The front's cut corner is too narrow for a square light.
    const open = i ? light(l) : light(l, Math.min(0.42, l - 0.16));
    wall(kit, [b[0], b[1]], [a[0], a[1]], y0, y1, open, WHITE, o);
    wall(kit, [-a[0], a[1]], [-b[0], b[1]], y0, y1, open, WHITE, o);
  }
  const fw = front * 2;
  wall(kit, [front, z0], [-front, z0], y0, y1, [0.25, 0.75].map((f) => ({ s: fw * f, sill: 1.05, w: Math.min(0.85, fw * 0.4), h: 0.72, kind: 'glass' as const })), WHITE, o);
  const bw = edge(z1) * 2;
  wall(kit, [-bw / 2, z1], [bw / 2, z1], y0, y1, [{ s: bw * 0.26, sill: 1.05, w: 0.7, h: 0.72, kind: 'glass' }, { s: bw / 2, sill: 0.3, w: 0.8, h: 1.7, kind: 'door', colour: PANEL }, { s: bw * 0.74, sill: 1.05, w: 0.7, h: 0.72, kind: 'glass' }], WHITE, o);
  // The roof: laid canvas with a teak edge, over the walls by a hand.
  const over = side.map(([x, z], i): [number, number] => [x + 0.1, i === 0 ? z - 0.1 : i === side.length - 1 ? z + 0.1 : z]);
  const ring = [...over, ...over.map(([x, z]): [number, number] => [-x, z]).reverse()];
  plate(kit, ring, wy, 0.1, 0xc9c4b4, PANEL);
  kit.drawing(() => {
    // The side door's step, a grab rail at the head of the lights, the canvas's laps, the rails of the flying bridge.
    for (const s of [-1, 1]) {
      for (let i = 1; i + 1 < side.length; i++) wire(kit, V(s * (side[i]![0] + 0.035), wy - 0.24, side[i]![1]), V(s * (side[i + 1]![0] + 0.035), wy - 0.24, side[i + 1]![1]), 0.02, PANEL, 4);
      const pts = side.slice(1).map(([x, z], i, all) => V(s * (x - 0.02), wy - 0.01, i === 0 ? z + 0.25 : i === all.length - 1 ? z - 0.1 : z));
      guardRail(kit, pts, 0.92, RAIL, { every: 1.0, cap: TEAK });
      // The lifebuoy each side, on the saloon's after end.
      lifebuoy(kit, s * (edge(z1) - 0.36), fy + 1.72, z1 + 0.085, 0);
    }
    for (let z = z0 + 0.9; z < z1; z += 0.95) kit.box(edge(z) * 2, 0.007, 0.03, P, 0xa9a48f, 0, wy + 0.003, z);
    kit.box(0.9, 0.05, 0.3, P, TEAK, 0, fy + 0.02, z1 + 0.16);
  });
  // The rail across the after edge, with a gap for the ladder.
  const x1 = (beam - 1.4) / 2;
  kit.drawing(() => {
    guardRail(kit, [V(-x1, wy - 0.01, z1 - 0.1), V(0.55, wy - 0.01, z1 - 0.1)], 0.92, RAIL, { every: 1.0, cap: TEAK });
    guardRail(kit, [V(1.15, wy - 0.01, z1 - 0.1), V(x1, wy - 0.01, z1 - 0.1)], 0.92, RAIL, { every: 0.8, cap: TEAK });
    ladder(kit, V(0.85, fy - 0.02, z1 + 0.52), V(0.85, wy + 0.02, z1 + 0.09), 0.44, TEAK);
  });
}

/** The teak wheelhouse on the flying bridge: panelled, glazed all round, its front painted white; one can see in. */
function wheelhouse(kit: Kit, p: Plan, manned: boolean, seed: number): void {
  const { wy, wz, hl, hw, big } = p;
  const [z0, z1, y1] = [wz - hl, wz + hl, wy + 1.7];
  const inside = { inside: 0xb98a52, frame: shade(PANEL, 1.15), deep: 0.06 };
  const lights = (l: number, n: number): Opening[] => Array.from({ length: n }, (_, i) => ({ s: 0.14 + ((l - 0.28) * (i + 0.5)) / n, sill: 0.72, w: (l - 0.28) / n - 0.1, h: 0.78, kind: 'open' as const }));
  const l = hl * 2;
  const door: Opening = { s: l - 0.48, sill: 0.08, w: 0.66, h: 1.5, kind: 'way' };
  const sideLights = [...lights(l - 0.75, big ? 2 : 1)];
  wall(kit, [-hw, z0], [-hw, z1], wy, y1, [...sideLights, door], PANEL, inside);
  wall(kit, [hw, z1], [hw, z0], wy, y1, [...sideLights, door].map((q) => ({ ...q, s: l - q.s })), PANEL, inside);
  wall(kit, [hw, z0], [-hw, z0], wy, y1, lights(hw * 2, 3), K67.hullWhite, inside);
  wall(kit, [-hw, z1], [hw, z1], wy, y1, lights(hw * 2, 2), PANEL, inside);
  const r = 0.12;
  const c = 0.18;
  const [X, A, B] = [hw + r, z0 - r - 0.04, z1 + r];
  plate(kit, [[X - c, A], [X, A + c], [X, B - c], [X - c, B], [-(X - c), B], [-X, B - c], [-X, A + c], [-(X - c), A]], y1 + 0.08, 0.08, 0xe9e6da, TEAK);
  kit.drawing(() => {
    wheelhouseInside(kit, z0, z1, hw, wy, y1 - 0.03);
    // The panels under the lights, the corner posts, the sliding door run back on its rail.
    for (const s of [-1, 1]) {
      for (const [k, m] of [[0.27, 0.36], [0.62, 0.3]] as const) if (big || k < 0.5) kit.box(0.02, 0.42, l * m * 0.72, P, shade(PANEL, 0.82), s * (hw + 0.006), wy + 0.38, z0 + l * k * 0.86);
      for (const z of [z0, z1]) kit.box(0.09, 1.7, 0.09, P, shade(PANEL, 0.9), s * hw, wy + 0.85, z);
      wire(kit, V(s * (hw + 0.03), y1 - 0.1, z0 + 0.2), V(s * (hw + 0.03), y1 - 0.1, z1 - 0.05), 0.022, IRON, 4);
      sidelightScreen(kit, s * (hw + 0.03), wy + 1.0, wz - hl * 0.55, s);
    }
    // On the roof: the horn, a searchlight on its yoke, the bell's bracket before the front.
    horn(kit, 0.5, y1 + 0.27, wz - hl * 0.6);
    kit.box(0.08, 0.2, 0.08, P, IRON, -0.5, y1 + 0.17, wz - hl * 0.55);
    kit.add(new THREE.CylinderGeometry(0.15, 0.13, 0.22, 12).rotateX(-Math.PI / 2), VMAT.gloss, 0xb08d3e, place(-0.5, y1 + 0.4, wz - hl * 0.55));
    kit.add(new THREE.CylinderGeometry(0.125, 0.125, 0.012, 12).rotateX(-Math.PI / 2), VMAT.glass, 0xaebcc2, place(-0.5, y1 + 0.4, wz - hl * 0.55 - 0.115));
    kit.box(0.05, 0.05, 0.26, P, IRON, 0, wy + 1.62, z0 - 0.12);
    kit.add(new THREE.CylinderGeometry(0.05, 0.13, 0.19, 10), VMAT.gloss, 0xc9a24a, place(0, wy + 1.5, z0 - 0.2));
    if (manned) addPerson(kit, 0, wy + 0.03, wz + (big ? 0.62 : 0.55), 0, seed + 90);
  });
}

/** The awning: canvas on pipe hoops, flat along the middle where it is stood on, its sides drooping to a scalloped valance. */
function awning(kit: Kit, h: Hull, p: Plan): void {
  const { a0, a1, aw, top } = p;
  const [z0, z1] = [a0 - 0.15, a1 + 0.15];
  const bays = Math.max(3, Math.round((z1 - z0) / 2.4));
  const n = bays * 2;
  // Across: the edge, where it breaks over the pipe, the middle; it sags a little between hoops.
  const xs = [-1, -0.86, 0, 0.86, 1].map((f) => f * (aw + 0.1));
  const ys = [-0.07, 0.03, 0.05, 0.03, -0.07];
  const at = (i: number, k: number) => V(xs[k]!, top + ys[k]! - (i % 2 ? (k === 2 ? 0.035 : 0.02) : 0), z0 + ((z1 - z0) * i) / n);
  for (const [k, tone] of [[0, 0.93], [1, 1], [2, 0.985], [3, 0.93]] as const) {
    const quads = Array.from({ length: n }, (_, i) => [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]);
    faces(kit, quads.filter((_, i) => i % 4 < 2), shade(K67.awning, tone), true, VMAT.canvas);
    faces(kit, quads.filter((_, i) => i % 4 >= 2), shade(K67.awning, tone * 0.965), true, VMAT.canvas);
  }
  const step = (a1 - a0) / 3;
  const posts = [0, 1, 2, 3].map((k) => a0 + k * step);
  for (const s of [-1, 1]) for (const z of posts) wire(kit, V(s * aw, h.sheer(z) - 0.95, z), V(s * aw, top - 0.01, z), 0.032, RAIL, 4);
  kit.drawing(() => {
    for (let b = 0; b <= bays; b++) {
      const i = b * 2;
      for (let k = 0; k < 4; k++) wire(kit, at(i, k).setY(at(i, k).y - 0.03), at(i, k + 1).setY(at(i, k + 1).y - 0.03), 0.022, RAIL, 4);
    }
    for (const s of [-1, 1]) {
      wire(kit, V(s * aw, top - 0.02, z0 + 0.1), V(s * aw, top - 0.02, z1 - 0.1), 0.026, RAIL, 4);
      // The valance, scalloped: hung from the canvas's edge, a dip every 0.4 m, bound in blue.
      const m = Math.round((z1 - z0) / 0.4);
      const x = s * (aw + 0.1);
      const edge = top - 0.07;
      for (let i = 0; i < m; i++) {
        const [a, b] = [z0 + ((z1 - z0) * i) / m, z0 + ((z1 - z0) * (i + 1)) / m];
        const c = (a + b) / 2;
        faces(kit, [[V(x, edge, a), V(x, edge, b), V(x, edge - 0.1, b), V(x, edge - 0.17, c + (b - a) * 0.24), V(x, edge - 0.17, c - (b - a) * 0.24), V(x, edge - 0.1, a)]], shade(K67.awning, 0.94), true);
        faces(kit, [[V(x, edge - 0.1, a), V(x, edge - 0.17, c - (b - a) * 0.24), V(x, edge - 0.17, c + (b - a) * 0.24), V(x, edge - 0.1, b), V(x + s * 0.004, edge - 0.125, b), V(x + s * 0.004, edge - 0.195, c + (b - a) * 0.24), V(x + s * 0.004, edge - 0.195, c - (b - a) * 0.24), V(x + s * 0.004, edge - 0.125, a)]], 0x31506e, true);
      }
      // Lifebuoys on the posts, and a rail between the posts at the height of a hand.
      posts.slice(1, -1).forEach((z) => lifebuoy(kit, s * (aw + 0.06), h.sheer(z) + 0.55, z, s));
      for (let k = 0; k < 3; k++) for (const d of [0.42, 0.82]) wire(kit, V(s * aw, h.sheer(posts[k]!) + d, posts[k]!), V(s * aw, h.sheer(posts[k + 1]!) + d, posts[k + 1]!), d > 0.6 ? 0.026 : 0.016, d > 0.6 ? TEAK : RAIL, 4);
    }
    // The lacing at each end.
    for (const e of [0, n]) for (let k = 0; k < 4; k++) for (const f of [0.25, 0.75]) kit.box(0.03, 0.09, 0.05, P, 0x9c8a62, at(e, k).x + (at(e, k + 1).x - at(e, k).x) * f, at(e, k).y + (at(e, k + 1).y - at(e, k).y) * f - 0.02, at(e, k).z);
  });
}

/** Her name each side of the bow, under the black band: black on white, cut as paint. */
function bowName(kit: Kit, h: Hull, text: string, z: number, wide: number, tall: number, drop: number): void {
  for (const side of [-1, 1]) painted(kit, text, wide, tall, 0x1a1a1a, (u, v) => {
    const zz = z - side * (u - wide / 2);
    const y = h.sheer(zz) - drop + v;
    return V(side * (halfAt(h, y, zz) + 0.014), y, zz);
  });
}

let pennantMat: THREE.MeshStandardMaterial | undefined;
/** The Steamboat Company's pennant: red, swallow-tailed, R·D·S in white. */
function pennantMaterial(): THREE.Material {
  if (pennantMat) return pennantMat;
  pennantMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4 });
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 48;
    const x = c.getContext('2d');
    if (x) {
      x.fillStyle = '#c8102e';
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(192, 4);
      x.lineTo(150, 24);
      x.lineTo(192, 44);
      x.lineTo(0, 48);
      x.closePath();
      x.fill();
      x.fillStyle = '#ffffff';
      x.font = '700 30px Georgia, serif';
      x.textBaseline = 'middle';
      x.fillText('R·D·S', 12, 25);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      pennantMat.map = t;
    }
  }
  return pennantMat;
}

/**
 * A River Dart Steamboat Company motor vessel of the 1960s (Cardiff Castle 1964, Dartmouth Castle 1948 and the
 * rest): white hull and cabin sides, a black rubbing band, red boot-topping; an open main deck of benches under a
 * white awning on a pipe frame; a teak wheelhouse forward on the saloon's roof; tall ventilators; no funnel;
 * the R·D·S pennant at the masthead and the harbour ensign aft (occupationEnsigns.ts); tyres along her side for the quays.
 */
export function rds1967(length: number, beam: number, seed: number, people = true, name = length >= 29 ? 'CARDIFF CASTLE' : ''): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  kit.ship = true;
  let p!: Plan;
  kit.solid(() => {
    p = rdsOutline(kit, length, beam, seed, people, name);
    // The staff and the flag on it, as every boat's: the staff is in the outline, and drawn below.
    ensign(g, kit, 0, p.was.sheer(length / 2 - 0.3), length / 2 - 0.4);
  });
  const { L, big, was, fz, fl, wy, wz, mastTop, ay, aw } = p;
  // The planks, on the outline's own deck; it is cambered to the side.
  const deck = (z: number) => was.deck(z);
  let h!: Hull;
  kit.always(() => {
    h = rdsShell(kit, was, length, beam);
    decking(kit, h, { z0: -L / 2 + 0.35, z1: L / 2 - 0.3, y: deck, camber: 0.12, colour: 0xb59d78, planks: true, inside: 0xe6e3d8, cap: TEAK, n: big ? 16 : 10 });
    // The black rubbing band, a strake proud of her side, stem to stern.
    for (const s of [-1, 1]) {
      const lo = strake(h, s, 0.29, big ? 22 : 16, 0.045);
      const hi = strake(h, s, 0.16, big ? 22 : 16, 0.045);
      const back = strake(h, s, 0.14, big ? 22 : 16, -0.01);
      const run = Array.from({ length: hi.length - 1 }, (_, i) => i);
      faces(kit, run.map((i) => [lo[i]!, lo[i + 1]!, hi[i + 1]!, hi[i]!]), 0x1a1a1a, true);
      faces(kit, run.map((i) => [hi[i]!, hi[i + 1]!, back[i + 1]!, back[i]!]), 0x34342f, true);
    }
    saloon(kit, h, p);
    wheelhouse(kit, p, people, seed);
    awning(kit, h, p);
    for (const z of benches(p)) bench(kit, p, deck, z, 2 * aw - 0.8);
    if (people) for (const q of seated(p, seed)) core(kit, q.x, ay, q.z, q.seed);
    // The mast on the wheelhouse, the ensign's staff.
    drum(kit, 0.055, 0.035, mastTop - wy - 1.75, 6, K67.varnish, 0, (mastTop + wy + 1.75) / 2, wz + 0.3);
    kit.rod(V(0, was.sheer(L / 2 - 0.3) - 0.32, L / 2 - 0.4615), V(0, was.sheer(L / 2 - 0.3) + 1.3, L / 2 - 0.15), 0.022, P, K67.varnish, 5);
    // The two tall cowls abaft the saloon: white, red within.
    const vz = fz + fl / 2 + 0.9;
    for (const s of [-1, 1]) drum(kit, 0.13, 0.13, 2.0, 6, K67.white, s * 0.9, deck(vz) + 0.98, vz);
    // Tyres along her sides: near to, each has a proper tyre round it.
    for (const s of [-1, 1]) for (const z of tyres(p)) kit.add(new THREE.TorusGeometry(0.3, 0.1, 3, 8), VMAT.rubber, undefined, place(s * (halfAt(h, h.sheer(z) - 0.6, z) + 0.12), h.sheer(z) - 0.6, z, Math.PI / 2));
  });
  kit.drawing(() => {
    if (people) for (const q of seated(p, seed)) addPerson(kit, q.x, ay, q.z, 0, q.seed, true);
    const vz = fz + fl / 2 + 0.9;
    for (const s of [-1, 1]) {
      ventilator(kit, s * 0.9, deck(vz) - 0.02, vz, 2.0, 0.15, K67.white, Math.PI);
      for (const z of tyres(p)) {
        const [y, x] = [h.sheer(z) - 0.6, halfAt(h, h.sheer(z) - 0.6, z) + 0.12];
        kit.add(new THREE.TorusGeometry(0.3, 0.11, 7, 16), VMAT.rubber, undefined, place(s * x, y, z, Math.PI / 2));
        for (const d of [-0.1, 0.1]) wire(kit, V(s * x, y + 0.22, z + d * 0.4), V(s * (h.half(z) + 0.03), h.sheer(z) + 0.02, z + d), 0.014, 0xa8905f);
      }
      // The gangway's gate in the bulwark, port and starboard: its frame, hinges and bolt, and the rail's joints.
      const gz = p.a0 - 0.75;
      const c = (y: number, z: number, o: number) => V(s * (halfAt(h, y, z) + o), y, z);
      const sheer = h.sheer(gz);
      for (const e of [-0.45, 0.45]) wire(kit, c(sheer - 0.86, gz + e, 0.008), c(sheer - 0.02, gz + e, 0.008), 0.014, 0x8d8b82, 4);
      wire(kit, c(sheer - 0.86, gz - 0.45, 0.008), c(sheer - 0.86, gz + 0.45, 0.008), 0.014, 0x8d8b82, 4);
      for (const d of [0.5, 0.72]) kit.box(0.03, 0.05, 0.2, P, IRON, s * (halfAt(h, sheer - d, gz + 0.4) + 0.012), sheer - d, gz + 0.4);
      for (const z of [-L / 2 + 1.1, L / 2 - 1.1]) fairlead(kit, s * (halfAt(h, h.sheer(z) - 0.02, z) - 0.05), h.sheer(z), z, 0x9a9a92, 0, 0.3);
      if (big) hawseAnchor(kit, h, s, h.sheer(-L / 2 + 1.7) - 0.72, -L / 2 + 1.7, 0.42);
      bitts(kit, s * (halfAt(h, deck(L / 2 - 2.2), L / 2 - 2.2) - 0.42), deck(L / 2 - 2.2) - 0.05, L / 2 - 2.2, IRON, { r: 0.075, h: 0.34 });
    }
    draughtMarks(kit, h, [-L * 0.455, L * 0.42], 0.3, 1.0);
    if (big) shellScuttles(kit, h, (z) => h.sheer(z) - 0.72, [L * 0.44], 0.1);
    if (name) bowName(kit, h, name, -L * 0.3, Math.min(4.6, L * 0.19), 0.27, 0.72);
    // Her deck's seams, each as long as the deck is wide enough there.
    for (let x = 0.25; x < p.beam / 2; x += 0.5) for (const s of [-1, 1]) for (const [a, b] of [[-L / 2 + 0.8, fz - fl / 2 - 0.05], [fz + fl / 2 + 0.05, L / 2 - 0.6]] as const) {
      const zs: number[] = [];
      for (let z = a; z <= b; z += 0.7) if (halfAt(h, deck(z) - 0.1, z) - 0.12 > x) zs.push(z);
      for (let i = 0; i + 1 < zs.length; i += 4) {
        const j = Math.min(zs.length - 1, i + 4);
        const e = (z: number) => Math.max(0.3, halfAt(h, deck(z) - 0.12, z) - 0.05);
        const y = (z: number) => deck(z) - 0.12 * Math.min(1, x / e(z)) ** 2 + 0.006;
        const [za, zb] = [zs[i]!, zs[j]!];
        faces(kit, [[V(s * x - 0.009, y(za), za), V(s * x - 0.009, y(zb), zb), V(s * x + 0.009, y(zb), zb), V(s * x + 0.009, y(za), za)]], 0x5e4e38, true);
      }
    }
    // Forward: the bitts, the capstan and its rope, the hatch to the store, the jackstaff. Aft: the steering gear's hatch, a coil.
    const bz = -L / 2 + (big ? 1.7 : 1.5);
    bitts(kit, 0, deck(bz) - 0.02, bz, IRON, { yaw: Math.PI / 2, r: big ? 0.1 : 0.08, h: 0.38 });
    if (big) {
      capstan(kit, 0, deck(bz + 0.9) - 0.02, bz + 0.9, 0.2);
      hatch(kit, 0, deck(fz - fl / 2 - 0.55) - 0.02, fz - fl / 2 - 0.52, 0.7, 0.6, PANEL, 0.32);
    }
    coil(kit, big ? 0.7 : 0.45, deck(bz + 0.9) - 0.05, bz + 0.9, 0.24);
    wire(kit, V(0, deck(-L / 2 + 0.7) + 0.1, -L / 2 + 0.62), V(0, h.sheer(-L / 2 + 0.3) + 1.15, -L / 2 + 0.32), 0.022, K67.varnish, 5);
    hatch(kit, 0, deck(L / 2 - 1.75) - 0.03, L / 2 - 1.65, 0.75, 0.75, PANEL, 0.24);
    coil(kit, -0.8, deck(L / 2 - 1.9) - 0.05, L / 2 - 1.9, 0.26);
    // Buoyant seats lashed on the flying bridge, port and starboard abaft the wheelhouse.
    const [b0, b1] = [wz + p.hl + 0.35, fz + fl / 2 - 0.45];
    if (b1 - b0 > 0.7) for (const s of [-1, 1]) {
      const [x, m] = [s * ((p.beam - 1.4) / 2 - 0.55), (b0 + b1) / 2];
      const l = Math.min(1.7, b1 - b0);
      kit.box(0.62, 0.3, l, P, BUOYANT, x, wy + 0.17, m);
      for (const e of [-0.3, 0.3]) kit.box(0.64, 0.32, 0.05, P, 0x3c3a34, x, wy + 0.17, m + e * l);
      for (const q of [-1, 1]) wire(kit, V(x + q * 0.33, wy + 0.2, m - l * 0.45), V(x + q * 0.33, wy + 0.2, m + l * 0.45), 0.014, 0xd9cfae);
    }
    // The mast's gear: its truck, a yard with halyards, the forestay and the shrouds, the steaming light's bracket.
    kit.add(new THREE.SphereGeometry(0.07, 8, 5), VMAT.gloss, 0xc9a24a, place(0, mastTop + 0.03, wz + 0.3));
    const yy = mastTop - 1.1;
    wire(kit, V(-0.75, yy, wz + 0.3), V(0.75, yy, wz + 0.3), 0.028, K67.varnish, 5);
    for (const s of [-1, 1]) {
      halyard(kit, V(s * 0.68, yy, wz + 0.3), V(s * (p.hw + 0.05), wy + 1.76, wz + p.hl * 0.7));
      wire(kit, V(0, mastTop - 0.6, wz + 0.3), V(s * ((p.beam - 1.4) / 2 - 0.05), wy, wz + p.hl + 0.5), 0.01, IRON);
    }
    wire(kit, V(0, mastTop - 0.35, wz + 0.3), V(0, h.sheer(-L / 2 + 0.3) + 0.0, -L / 2 + 0.36), 0.01, IRON);
    kit.box(0.16, 0.22, 0.16, P, IRON, 0, mastTop - 0.75, wz + 0.2);
    deckLight(kit, 0, wy - 0.28, fz + fl / 2 + 0.09);
  });
  g.add(nearOnly(kit.build(big ? 'river-cruiser' : 'river-boat'), big ? 80 : 60));
  // The pennant at the masthead: a flag like her ensign (a pivot named 'ensign', turned by the wind she feels and
  // hung from its hoist: traffic.ts flyEnsign), built flying aft.
  const pen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4).translate(0.8, -0.2, 0), pennantMaterial());
  pen.name = 'rds-pennant';
  const truck = new THREE.Group();
  truck.position.set(0, mastTop, wz + 0.3);
  truck.rotation.y = -Math.PI / 2;
  truck.name = 'ensign';
  truck.add(pen);
  g.add(truck);
  navLights(g, { length: L, beam, mastY: mastTop - 0.3, mastZ: wz + 0.3, sideY: wy + 1.0 });
  g.add(wake(beam));
  return g;
}
