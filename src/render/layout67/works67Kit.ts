import type { Extra, Kit } from '../landmarks';
import { Front } from '../landmarks67/front';

/**
 * Gull Britannia: (roofs12, H-9) what hangs on the North Embankment's works of 1967 (BUILDINGS_1967 in ./plan.ts: the two
 * blocks of the paint works, the works shed and the long store), which the rule for houses drew as cottages: wide boarded doors
 * under a concrete lintel, metal lights in small panes, brick piers and a band. Called from their lines in
 * src/render/fabric/listed.ts. All of it goes to `kit.thin`: drawing only, a hand proud of its wall, and none of it is solid.
 * That these stood is read from the six-inch sheet of about 1960; every opening here is a guess at the plain thing of its kind.
 */

const GLASS = 0x2a343b;
const METAL = 0x6f7a74;
const GREEN = 0x2f4a3a;
const OXIDE = 0x6b3a2e;
const CONCRETE = 0x9a968d;
const BRICK = 0x84443a;
const TARRED = 0x33312e;

type Ring = readonly (readonly [number, number])[];
interface Levels {
  datum: number;
  eaves: number;
}

/** The wall of a counter-clockwise outline that looks most nearly towards `bearing` (degrees), the longest of those within 40. */
function wallTo(ring: Ring, bearing: number): Front {
  let best: Front | undefined;
  ring.forEach((p, i) => {
    const F = new Front([p[0], p[1]], [...ring[(i + 1) % ring.length]!] as [number, number]);
    const faces = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
    if (Math.abs(((faces - bearing + 540) % 360) - 180) <= 40 && (!best || F.length > best.length)) best = F;
  });
  return best!;
}

/** The ground before a wall at u (m ODN), at its higher side over `w`. */
const groundAt = (kit: Kit, F: Front, u: number, w: number, foot: number) => Math.max(...[-w / 2, w / 2].map((d) => kit.ground?.(...F.en(Math.min(F.length, Math.max(0, u + d)), 0.5)) ?? foot));

/** A pair of ledged doors `w` wide, their head at `head` (m ODN), on the ground there: lintel, frame, two leaves and their ledges. */
function wideDoors(kit: Kit, F: Front, u: number, w: number, h: number, y: Levels, hex: number): void {
  const K = kit.thin;
  const g = groundAt(kit, F, u, w, y.datum) + 0.02;
  const high = Math.min(h, y.eaves - 0.45 - g);
  F.box(K, u, g, 0.03, w + 0.2, high + 0.1, 0.05, TARRED);
  F.box(K, u, g + high + 0.08, 0.04, w + 0.6, 0.26, 0.09, CONCRETE);
  const leaves = w > 1.4 ? 2 : 1;
  for (let i = 0; i < leaves; i++) {
    const c = u - w / 2 + (w / leaves) * (i + 0.5);
    F.box(K, c, g + 0.04, 0.07, w / leaves - 0.05, high - 0.06, 0.05, hex);
    for (const f of w > 1.4 ? [0.16, 0.8] : [0.8]) F.box(K, c, g + high * f, 0.1, w / leaves - 0.2, 0.12, 0.02, TARRED);
  }
}

/** A metal light `w` by `h`, its head at `head` (m ODN): frame, glass, thin bars, a concrete sill. Left out where the ground is over its sill. */
function metalLight(kit: Kit, F: Front, u: number, head: number, w: number, h: number, y: Levels): void {
  const K = kit.thin;
  const sill = head - h;
  if (sill < groundAt(kit, F, u, w, y.datum) + 0.5) return;
  F.box(K, u, sill - 0.04, 0.02, w + 0.1, h + 0.08, 0.04, METAL);
  F.box(K, u, sill, 0.05, w, h, 0.03, GLASS);
  const cols = Math.max(2, Math.round(w / 0.55));
  for (let i = 1; i < cols; i++) F.box(K, u - w / 2 + (w * i) / cols, sill, 0.075, 0.035, h, 0.015, METAL);
  for (const f of h > 1.3 ? [1 / 3, 2 / 3] : [0.5]) F.box(K, u, sill + h * f, 0.075, w, 0.035, 0.015, METAL);
  F.box(K, u, sill - 0.13, 0.05, w + 0.3, 0.1, 0.12, CONCRETE);
}

/** Brick piers along a wall, `n` bays between them, from under the ground to just below the eaves. */
function piers(kit: Kit, F: Front, n: number, y: Levels): void {
  for (let i = 0; i <= n; i++) {
    const u = Math.min(F.length - 0.22, Math.max(0.22, (F.length * i) / n));
    const g = groundAt(kit, F, u, 0.4, y.datum) - 0.6;
    F.box(kit.thin, u, g, 0.05, 0.44, y.eaves - 0.3 - g, 0.12, BRICK);
  }
}

const kitOf = (build: (kit: Kit) => void): Extra[] => [{ kind: 'kit', build }];

/** The paint works' long block: six bays to the Embankment between piers, wide doors in two; its end and its yard. */
export const paintWorks = (y: Levels, ring: Ring): Extra[] =>
  kitOf((kit) => {
    const E = wallTo(ring, 90);
    piers(kit, E, 6, y);
    for (let i = 0; i < 6; i++) {
      const u = (E.length * (i + 0.5)) / 6;
      if (i === 1 || i === 4) wideDoors(kit, E, u, 3.2, 2.9, y, GREEN);
      else metalLight(kit, E, u, y.eaves - 0.65, 2.7, 1.6, y);
    }
    const S = wallTo(ring, 180);
    wideDoors(kit, S, S.length / 2, 3.4, 3.0, y, GREEN);
    for (const s of [-1, 1]) metalLight(kit, S, S.length / 2 + s * 4.6, y.eaves - 0.65, 2.2, 1.6, y);
    metalLight(kit, S, S.length / 2, y.eaves + 1.5, 1.7, 1.0, y);
    const W = wallTo(ring, 270);
    for (let i = 0; i < 5; i++) {
      const u = (W.length * (i + 0.5)) / 5;
      if (i === 2) wideDoors(kit, W, u, 2.6, 2.8, y, GREEN);
      else metalLight(kit, W, u, y.eaves - 0.65, 2.7, 1.6, y);
    }
  });

/** The block to its north, end on to the Embankment: doors in both ends, lights along the lane. */
export const paintWorksNorth = (y: Levels, ring: Ring): Extra[] =>
  kitOf((kit) => {
    for (const b of [90, 270]) {
      const G = wallTo(ring, b);
      wideDoors(kit, G, G.length / 2, 2.8, 2.7, y, OXIDE);
      metalLight(kit, G, G.length / 2, y.eaves + 1.15, 1.3, 0.8, y);
    }
    const N = wallTo(ring, 0);
    for (let i = 0; i < 6; i++) metalLight(kit, N, (N.length * (i + 0.5)) / 6, y.eaves - 0.55, 2.2, 1.2, y);
  });

/** The works shed under its flat roof: a concrete band, long lights, wide doors to the Embankment and to the yard. */
export const worksShed = (y: Levels, ring: Ring): Extra[] =>
  kitOf((kit) => {
    const E = wallTo(ring, 115);
    const W = wallTo(ring, 297);
    for (const [F, n, at] of [[E, 5, 3], [W, 4, 1]] as const) {
      F.box(kit.thin, F.length / 2, y.eaves - 0.5, 0.03, F.length, 0.34, 0.08, CONCRETE);
      piers(kit, F, n, { ...y, eaves: y.eaves - 0.25 });
      for (let i = 0; i < n; i++) {
        const u = (F.length * (i + 0.5)) / n;
        if (i === at) wideDoors(kit, F, u, 3.3, 2.9, y, OXIDE);
        else metalLight(kit, F, u, y.eaves - 0.75, F.length / n - 1.1, 1.4, y);
      }
    }
  });

/**
 * The long, low store against the Embankment: the coal lumpers' rest room of before the war, in use as the town's clinic in the
 * 1960s (R-14 of docs/1967/buildings-record.md: windows and a door in a cream wall). Its board is left for whoever letters it.
 */
export const embankmentStore = (y: Levels, ring: Ring): Extra[] =>
  kitOf((kit) => {
    const E = wallTo(ring, 100);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const u = (E.length * (i + 0.5)) / n;
      if (i === 1) wideDoors(kit, E, u, 1.9, 2.15, y, GREEN);
      else if (i === 5) wideDoors(kit, E, u, 1.0, 2.1, y, GREEN);
      else metalLight(kit, E, u, y.eaves - 0.45, 1.5, 1.2, y);
    }
    const W = wallTo(ring, 280);
    for (let i = 0; i < 5; i++) metalLight(kit, W, (W.length * (i + 0.5)) / 5, y.eaves - 0.45, 1.1, 0.8, y);
    const S = wallTo(ring, 190);
    wideDoors(kit, S, S.length / 2, 1.8, 2.15, y, GREEN);
  });
