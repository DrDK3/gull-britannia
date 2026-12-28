import * as THREE from 'three';
import type { Part, Role } from './geom';
import { COATS, FROCKS, HUB, inner, lot, markPane, split, type Aboard, type Seat, type Sitter } from './inside';
import type { VehicleId } from './vehicles';

/**
 * Gull Britannia: (windscreen) the moving buses near to, seen into. A bus's model hangs its glass on a closed body; here
 * each window is cut out of that body's own skin (so a pane lies in the coachwork's curve) and the cut piece is the pane.
 * Behind it are the decks, the rows of seats, the driver's place and the skin's inner face. Drawing only, and only for the
 * street's moving buses: a parked bus is baked as it is drawn, so it keeps its closed body and the solid pane.
 */
type Cond = (x: number, y: number, z: number) => number;
interface Deck {
  floor: number;
  z0: number;
  z1: number;
  /** The first row's hips, the last's, and the pitch (z from the nose). */
  rows: readonly [number, number, number];
}
interface Bus {
  /** The first condition picks whole triangles by their middles (a flank, an end); the rest cut. */
  windows: readonly { screen?: boolean; at: readonly Cond[] }[];
  decks: readonly Deck[];
  driver: Seat;
}
const between = (a: number, b: number, w: (x: number, y: number, z: number) => number): Cond[] => [(x, y, z) => w(x, y, z) - a, (x, y, z) => b - w(x, y, z)];
const X: Cond = (x) => x;
const Y: Cond = (_x, y) => y;
const Z: Cond = (_x, _y, z) => z;
/** Both flanks (or one: `side`), a run of glass between two heights and two places along it. */
const flank = (half: number, y0: number, y1: number, z0: number, z1: number, side = 0): { at: Cond[] } => ({
  at: [side ? (x) => x * side - half + 0.2 : (x) => Math.abs(x) - half + 0.2, ...between(y0, y1, Y), ...between(z0, z1, Z)],
});

const BUSES: Partial<Record<VehicleId, (L: number, W: number) => Bus>> = {
  single: (L, W) => ({
    windows: [
      { screen: true, at: [(_x, _y, z) => 0.5 - z, ...between(-W / 2 + 0.13, -0.03, X), ...between(1.47, 2.42, Y)] },
      { screen: true, at: [(_x, _y, z) => 0.5 - z, ...between(0.03, W / 2 - 0.13, X), ...between(1.47, 2.42, Y)] },
      { at: [(_x, _y, z) => z - L + 0.4, ...between(-W / 2 + 0.2, W / 2 - 0.2, X), ...between(1.8, 2.4, Y)] },
      flank(W / 2, 1.55, 2.5, 1.4, L - 0.6),
      flank(W / 2, 0.5, 2.28, 0.46, 1.24, -1),
      flank(W / 2, 1.5, 2.4, 0.5, 1.3, 1),
    ],
    decks: [{ floor: 0.82, z0: 0.12, z1: L - 0.12, rows: [2.3, L - 0.75, 0.8] }],
    driver: { x: W / 4 + 0.05, y: 1.24, z: 1.15 },
  }),
  decker: (L, W) => ({
    windows: [
      { screen: true, at: [(_x, _y, z) => 0.3 - z, ...between(0.07, W / 2 - 0.07, X), ...between(1.28, 1.96, Y)] },
      { at: [(_x, _y, z) => 0.6 - z, ...between(-W / 2 + 0.12, W / 2 - 0.12, X), ...between(2.7, 3.46, Y)] },
      { at: [(_x, _y, z) => z - L + 0.3, ...between(-W / 2 + 0.17, W / 2 - 0.17, X), ...between(2.7, 3.46, Y)] },
      flank(W / 2, 1.32, 1.98, 2.24, 7.2),
      flank(W / 2, 1.3, 1.9, 0.45, 1.25, 1),
      flank(W / 2, 2.66, 3.48, 0.42, 7.75),
    ],
    decks: [
      { floor: 0.72, z0: 2.18, z1: L - 1.0, rows: [2.95, 6.6, 0.8] },
      { floor: 2.24, z0: 0.3, z1: L - 0.1, rows: [1.15, 7.4, 0.8] },
    ],
    driver: { x: W / 4, y: 1.08, z: 1.25 },
  }),
};
export const seenIntoBus = (id: VehicleId): boolean => id in BUSES;

const big = (p: Part): boolean => {
  p.geo.computeBoundingBox();
  const s = p.geo.boundingBox!.getSize(new THREE.Vector3());
  return Math.max(s.y, s.z) > 0.5;
};

/** A near bus with its windows cut: the panes last. `parts` is the model as drawn. */
export function glazeBus(id: VehicleId, parts: readonly Part[], L: number, W: number): Part[] {
  const bus = BUSES[id]!(L, W);
  const out: Part[] = [];
  const panes: Part[] = [];
  for (const p of parts) {
    if (p.role === 'glass' && big(p)) continue;
    if (p.role !== 'body' || p.geo.type === 'BoxGeometry' || !big(p)) {
      out.push(p);
      continue;
    }
    let rest: THREE.BufferGeometry[] = [p.geo.index ? p.geo.toNonIndexed() : p.geo];
    for (const w of bus.windows) {
      const next: THREE.BufferGeometry[] = [];
      for (const g of rest) {
        let inn = g;
        for (const [i, f] of w.at.entries()) {
          const [a, b] = split(inn, (x, y, z) => f(x, y, z + L / 2), i === 0);
          if (b.getAttribute('position').count) next.push(b);
          inn = a;
        }
        if (inn.getAttribute('position').count) panes.push({ role: 'glass', geo: markPane(inn, L, [0.1, w.screen ? (id === 'decker' ? 1.28 : 1.47) : 0], !!w.screen) });
      }
      rest = next;
    }
    for (const geo of rest) out.push({ ...p, geo });
  }
  return [...out, ...panes];
}

const LINO = 0x4c3a31;
/** The company's seats, the same in every bus: a dull red cushion, a darker back with a rail along it. */
const MOQUETTE = 0x74403a;
const MOQUETTE_BACK = 0x4b2c2b;
const CEILING = 0xd8d0b6;

/** The decks, the seats, the driver's wheel, and the inner face of the skin (the glazed bus's own painted parts). */
export function busInside(id: VehicleId, glazed: readonly Part[], L: number, W: number): Part[] {
  const bus = BUSES[id]!(L, W);
  const out: Part[] = [];
  const add = (role: Role, geo: THREE.BufferGeometry, colour?: number) => out.push({ role, geo, colour, use: 'draw', inside: true });
  const box = (role: Role, w: number, h: number, l: number, x: number, y: number, z: number, colour?: number) => add(role, new THREE.BoxGeometry(w, h, l).translate(x, y, z - L / 2), colour);
  const low = bus.decks[0]!.floor;
  for (const p of glazed) if (p.role === 'body' && p.geo.type !== 'BoxGeometry' && !p.geo.getAttribute('aPane') && big(p)) {
    const over = split(p.geo, (_x, y) => y - low)[0];
    if (over.getAttribute('position').count) add('cream', inner(over, 0.02), CEILING);
  }
  for (const d of bus.decks) {
    box('black', W - 0.14, 0.03, d.z1 - d.z0, 0, d.floor, (d.z0 + d.z1) / 2, LINO);
    for (let z = d.rows[0]; z <= d.rows[1] + 1e-6; z += d.rows[2]) for (const sx of [-1, 1]) {
      const x = sx * (W / 2 - 0.55);
      box('body', 0.86, 0.12, 0.42, x, d.floor + 0.34, z - 0.12, MOQUETTE);
      box('body', 0.86, 0.5, 0.08, x, d.floor + 0.62, z + 0.18, MOQUETTE_BACK);
      box('chrome', 0.86, 0.025, 0.03, x, d.floor + 0.89, z + 0.18);
    }
  }
  const s = bus.driver;
  box('body', 0.5, 0.1, 0.42, s.x, s.y - 0.07, s.z - 0.12);
  box('body', 0.5, 0.46, 0.08, s.x, s.y + 0.2, s.z + 0.18);
  const y = s.y + HUB.up;
  const z = s.z - HUB.ahead;
  box('black', 0.8, 0.12, 0.2, s.x, y - 0.14, z - 0.28, 0x2a2a2b);
  add('black', new THREE.TorusGeometry(HUB.r, 0.013, 5, 20).rotateX(-HUB.tilt).translate(s.x, y, z - L / 2), 0x1a1a1a);
  return out;
}

/** Who is aboard bus `n`, and where: the driver, and half a dozen passengers about the seats. */
export function busAboard(id: VehicleId, n: number, L: number, W: number): (Omit<Aboard, 'seat'> & { at: Seat })[] {
  const bus = BUSES[id]!(L, W);
  const out: (Omit<Aboard, 'seat'> & { at: Seat })[] = [{ who: 'capDrives', coat: 0x2c3444, at: bus.driver }];
  const seats: Seat[] = [];
  for (const d of bus.decks) for (let z = d.rows[0]; z <= d.rows[1] + 1e-6; z += d.rows[2]) for (const x of [-0.75, -0.35, 0.35, 0.75]) seats.push({ x: x * (W / 2 - 0.12), y: d.floor + 0.42, z });
  const riders: readonly Sitter[] = ['setRides', 'hatRides', 'bareWaits', 'capWaits', 'setRides', 'child'];
  for (const [i, who] of riders.entries()) {
    // Each from their own sixth of the bus, so no two share a place.
    const k = Math.floor(((i + lot(n, 20 + i)) * seats.length) / riders.length);
    const list = who === 'setRides' || who === 'child' ? FROCKS : COATS;
    out.push({ who, coat: list[Math.floor(lot(n, 30 + i) * list.length)]!, at: seats[Math.min(k, seats.length - 1)]! });
  }
  return out;
}
