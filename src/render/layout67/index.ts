import * as THREE from 'three';
import { Kit } from '../landmarks';
import { buildCarParks } from './carparks';
import { AREAS, FIELD_HEDGES, inside, jettyParts, LAMPS, SIDINGS, TURNTABLE, WHARF_JETTY, WAGONS, WHARF_ROAD, YARD_THINGS, along, lineLength, type Pt, type WagonKind } from './plan';
import { kingswearTrackPlan, type MapLine } from './kingswearTrack'; // Gull Britannia (kingswear6)
import { TrackProfile, trackGround } from '../railway';

/**
 * Gull Britannia: what stood in June 1967 where today's map has something else (docs/1967/layout.md), drawn from
 * ./plan.ts. Kingswear's goods yard: the sidings on cinders, buffer stops, the turntable's pit and its bridge, a few
 * idle wagons and the yard lamps. Devon hedgebanks round the ground that was fields.
 *
 * Cost: one merged vertex-coloured mesh (one draw call, plus its shadow pass). Built once at load. At detail 'low' the
 * sleepers are left out (a darker strip on the ballast stands for them). Visual only: the gull meets what the
 * collision bake reads from this picture.
 */

export interface Layout67Input {
  /** Ground (m ODN) at (e, n), as the picture draws it. */
  ground: (e: number, n: number) => number;
  detail?: 'high' | 'low';
  /** Whether a hedgebank may stand at (e, n): not on a road or in a building (default: anywhere). */
  free?: (e: number, n: number) => boolean;
  /** Today's (1967-filtered) building footprints: hedgebanks keep 1.5 m off them. */
  buildings?: readonly (readonly Pt[])[];
  /**
   * Gull Britannia (kingswear6): the railway's lines of 1967 (src/gull/view/era1967.ts). Given, the yard's roads are
   * read from Kingswear's plan (./kingswearTrack.ts) and drawn as track with the rest of the railway
   * (src/render/railway.ts); here stand only their buffer stops and wagons. Without it (a test), the sidings' points
   * (./plan.ts SIDINGS) are drawn here as before.
   */
  railway?: readonly MapLine[];
}

export interface Layout67 {
  group: THREE.Group;
  stats: { triangles: number; sidingsM: number; wagons: number; hedgeM: number };
}

const C = {
  ballast: 0x6f675c,
  ballastDark: 0x4e463e,
  sleeper: 0x3e3226,
  rail: 0x6a4a36, // rusted: no train has run here for two years
  railTop: 0x7a6656,
  pit: 0x4a463f,
  pitWall: 0x8a8274,
  girder: 0x2d2d2b,
  bufferBeam: 0x6e2a1f,
  bufferPost: 0x3a3632,
  wagonGrey: 0x7f7b72,
  wagonBauxite: 0x6b3d2c,
  wagonFrame: 0x262422,
  vanRoof: 0x5d5a55,
  coal: 0x1c1b1a,
  sheet: 0x24272a, // a black tarpaulin, greyed by the weather
  brake: 0x5e5a52,
  bayWall: 0x8f8a80,
  lampPost: 0x2b2b2b,
  lantern: 0xd8d2b8,
  bank: 0x5b5a3a,
  hedge: 0x34421f,
  hedgeLight: 0x46552a,
};

const GAUGE = 1.435;

/** A smoothed level along a line: the ground, never buried in it. */
function levels(line: readonly Pt[], ground: (e: number, n: number) => number, step: number): { s: number[]; h: number[] } {
  const len = lineLength(line);
  const s: number[] = [];
  const raw: number[] = [];
  for (let x = 0; x <= len + 1e-6; x += step) {
    const p = along(line, Math.min(x, len));
    s.push(Math.min(x, len));
    raw.push(ground(p.e, p.n));
  }
  if (s[s.length - 1]! < len) {
    const p = along(line, len);
    s.push(len);
    raw.push(ground(p.e, p.n));
  }
  const h = raw.map((_, i) => {
    let a = 0;
    let c = 0;
    for (let k = Math.max(0, i - 3); k <= Math.min(raw.length - 1, i + 3); k++) {
      a += raw[k]!;
      c++;
    }
    return Math.max(a / c, raw[i]! - 0.1);
  });
  return { s, h };
}

function levelAt(lv: { s: number[]; h: number[] }, x: number): number {
  let i = 1;
  while (i < lv.s.length - 1 && lv.s[i]! < x) i++;
  const s0 = lv.s[i - 1]!;
  const s1 = lv.s[i]!;
  const f = s1 > s0 ? Math.min(1, Math.max(0, (x - s0) / (s1 - s0))) : 0;
  return lv.h[i - 1]! * (1 - f) + lv.h[i]! * f;
}

const deg = (de: number, dn: number) => (Math.atan2(de, dn) * 180) / Math.PI;

function track(kit: Kit, line: readonly Pt[], ground: (e: number, n: number) => number, low: boolean): { lv: { s: number[]; h: number[] }; len: number } {
  const step = 2;
  const lv = levels(line, ground, step);
  const len = lineLength(line);
  for (let x = 0; x < len - 0.05; x += step) {
    const l = Math.min(step, len - x);
    const mid = along(line, x + l / 2);
    const g = levelAt(lv, x + l / 2);
    const b = deg(mid.de, mid.dn);
    // Ballast bed (its top 0.12 m above the ground), then (detail 'high') sleepers, or a darker strip for them.
    kit.box(mid.e, g - 0.3, mid.n, 3.2, 0.42, l + 0.05, b, C.ballast);
    if (low) kit.box(mid.e, g + 0.12, mid.n, 2.5, 0.03, l + 0.05, b, C.ballastDark);
    // Rails, their tops 0.32 m above the ground, rusted (no train has run here for two years).
    for (const side of [-1, 1]) {
      const off = (side * (GAUGE + 0.07)) / 2;
      const e = mid.e + mid.dn * off;
      const n = mid.n - mid.de * off;
      kit.box(e, g + 0.18, n, 0.07, 0.14, l + 0.02, b, C.rail);
    }
  }
  if (!low) {
    for (let x = 0.4; x < len; x += 0.8) {
      const p = along(line, x);
      kit.box(p.e, levelAt(lv, x) + 0.11, p.n, 2.6, 0.08, 0.24, deg(p.de, p.dn) + 90, C.sleeper);
    }
  }
  return { lv, len };
}

function bufferStop(kit: Kit, e: number, n: number, de: number, dn: number, top: number): void {
  const b = deg(de, dn);
  // Two raking struts of old rail and a timber beam at buffer height.
  for (const side of [-1, 1]) {
    const off = (side * GAUGE) / 2;
    kit.box(e + dn * off - de * 0.6, top - 0.35, n - de * off - dn * 0.6, 0.14, 1.25, 1.4, b, C.bufferPost);
  }
  kit.box(e, top + 0.75, n, 2.6, 0.32, 0.3, b, C.bufferBeam);
}

function wagon(kit: Kit, e: number, n: number, de: number, dn: number, top: number, kind: WagonKind, tone: number): void {
  const b = deg(de, dn);
  const body = tone > 0.5 ? C.wagonBauxite : C.wagonGrey;
  // Underframe, four wheels (as blocks) and buffers at each end, then the body. Gull Britannia (agent grounds): coal
  // heaped in an open, a tarpaulin over one, a brake van with its veranda ends and stove pipe.
  kit.box(e, top + 0.45, n, 2.3, 0.35, 5.6, b, C.wagonFrame);
  for (const s of [-1.5, 1.5]) {
    for (const side of [-1, 1]) {
      const off = (side * GAUGE) / 2;
      kit.box(e + de * s + dn * off, top, n + dn * s - de * off, 0.12, 0.9, 0.9, b, C.wagonFrame);
    }
  }
  for (const s of [-1, 1]) {
    for (const side of [-1, 1]) {
      const off = side * 0.87;
      kit.box(e + de * s * 3.0 + dn * off, top + 0.62, n + dn * s * 3.0 - de * off, 0.3, 0.3, 0.45, b, C.wagonFrame);
    }
  }
  if (kind === 'open' || kind === 'coal' || kind === 'sheeted') {
    kit.box(e, top + 0.8, n, 2.4, 1.05, 5.8, b, body);
    if (kind === 'open') kit.box(e, top + 1.3, n, 2.2, 0.6, 5.6, b, 0x2e2a26); // the empty well
    else if (kind === 'coal') {
      kit.box(e, top + 1.75, n, 2.25, 0.25, 5.6, b, C.coal);
      kit.box(e, top + 1.95, n, 1.6, 0.3, 4.6, b, C.coal);
      kit.box(e, top + 2.2, n, 0.9, 0.2, 3.2, b, C.coal);
    } else {
      // A tarpaulin over a ridge pole: a low pitched roof, its sides hanging over the planks.
      kit.box(e, top + 1.25, n, 2.55, 0.65, 5.9, b, C.sheet);
      kit.box(e, top + 1.85, n, 1.6, 0.35, 5.9, b, C.sheet);
      kit.box(e, top + 2.15, n, 0.6, 0.2, 5.9, b, C.sheet);
    }
  } else if (kind === 'van') {
    kit.box(e, top + 0.8, n, 2.5, 2.0, 5.6, b, body);
    kit.box(e, top + 2.8, n, 2.6, 0.18, 5.7, b, C.vanRoof);
    kit.box(e, top + 2.95, n, 1.6, 0.12, 5.7, b, C.vanRoof);
  } else {
    // Brake van: a body short of each end (the verandas), duckets on its sides, a stove pipe through the roof.
    kit.box(e, top + 0.8, n, 2.5, 0.12, 6.0, b, C.wagonFrame);
    kit.box(e, top + 0.9, n, 2.45, 2.0, 3.8, b, C.brake);
    for (const side of [-1, 1]) kit.box(e + dn * side * 1.32, top + 1.5, n - de * side * 1.32, 0.22, 0.9, 1.0, b, C.brake);
    kit.box(e, top + 2.9, n, 2.6, 0.16, 6.0, b, C.vanRoof);
    for (const s of [-1, 1]) for (const side of [-1, 1]) kit.box(e + de * s * 2.85 + dn * side * 1.15, top + 0.9, n + dn * s * 2.85 - de * side * 1.15, 0.08, 2.0, 0.08, b, C.wagonFrame);
    kit.box(e + de * 0.8, top + 3.0, n + dn * 0.8, 0.16, 0.55, 0.16, b, 0x1a1a1a);
  }
}

/** Gull Britannia (agent grounds): what lies about the yard (./plan.ts YARD_THINGS); small things into `fine` (drawing only). */
function yardThing(kit: Kit, fine: Kit, kind: (typeof YARD_THINGS)[number]['kind'], e: number, n: number, b: number, g: number, seed: number): void {
  const rad = (b * Math.PI) / 180;
  const ue = Math.sin(rad);
  const un = Math.cos(rad);
  // `a` m along the bearing, `c` m to its left.
  const at = (a: number, c: number): [number, number] => [e + ue * a - un * c, n + un * a + ue * c];
  if (kind === 'coal-bay') {
    // A bay of old sleepers, three sides, open to the siding; coal heaped in it. Solid: a gull can stand on it.
    for (const c of [-3, 3]) {
      const [x, y] = at(c, 0);
      kit.box(x, g - 0.2, y, 0.3, 1.5, 6, b + 90, C.bayWall);
    }
    const [bx, by] = at(0, 3.1);
    kit.box(bx, g - 0.2, by, 6.2, 1.5, 0.3, b + 90, C.bayWall);
    kit.box(e, g - 0.2, n, 5.4, 0.9, 5.6, b, C.coal);
    kit.box(e, g + 0.6, n, 4.2, 0.5, 4.2, b + 12, C.coal);
    kit.box(e, g + 1.0, n, 2.6, 0.35, 2.4, b - 8, C.coal);
  } else if (kind === 'sleepers') {
    for (let k = 0; k < 5; k++) {
      const [x, y] = at((k - 2) * 0.27, 0);
      kit.box(x, g, y, 0.25, 0.14 + (k % 2) * 0.13, 2.6, b + 90, C.sleeper);
    }
    for (let k = 0; k < 4; k++) {
      const [x, y] = at((k - 1.5) * 0.27, 0);
      kit.box(x, g + 0.26, y, 0.25, 0.13, 2.6, b + 90, C.sleeper);
    }
  } else if (kind === 'drums') {
    for (let k = 0; k < 6; k++) {
      const [x, y] = at((k % 3) * 0.66, Math.floor(k / 3) * 0.66);
      fine.add(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 8), new THREE.Matrix4().makeTranslation(x, g + 0.44, -y), [0x6b3a24, 0x2f4b3a, 0x2a2a2a][(k + seed) % 3]!);
    }
  } else if (kind === 'fish-boxes') {
    for (let k = 0; k < 7; k++) {
      const [x, y] = at((k % 4) * 0.85, Math.floor(k / 4) * 0.6);
      const h = 2 + ((k * 7 + seed) % 4);
      for (let j = 0; j < h; j++) fine.box(x, g + j * 0.3, y, 0.55, 0.28, 0.8, b + (j % 2) * 4, j % 3 ? 0x9a8f78 : 0x7f7560);
    }
  } else if (kind === 'crates') {
    for (let k = 0; k < 5; k++) {
      const [x, y] = at(k * 1.15, (k % 2) * 0.4);
      const s = 0.8 + 0.15 * ((k + seed) % 3);
      fine.box(x, g, y, s, s * 0.85, s * 1.2, b + k * 7, 0x8b7354);
      if (k % 2 === 0) fine.box(x, g + s * 0.85, y, s * 0.8, s * 0.6, s, b + k * 5, 0x9a8260);
    }
  } else {
    // A four-wheeled platform barrow, its handle up.
    fine.box(e, g + 0.35, n, 1.0, 0.1, 2.0, b, 0x6a5440);
    for (const a of [-0.75, 0.75]) {
      for (const c of [-0.4, 0.4]) {
        const [x, y] = at(a, c);
        fine.box(x, g, y, 0.08, 0.35, 0.35, b, 0x222222);
      }
    }
    const [hx, hy] = at(-1.1, 0);
    fine.box(hx, g + 0.4, hy, 0.5, 1.0, 0.06, b, 0x3a3a3a);
  }
}

function lamp(kit: Kit, e: number, n: number, g: number): void {
  kit.box(e, g, n, 0.16, 6.8, 0.16, 0, C.lampPost);
  kit.box(e, g + 6.8, n, 0.08, 0.08, 0.9, 30, C.lampPost);
  kit.box(e, g + 6.4, n, 0.42, 0.55, 0.42, 30, C.lantern);
  kit.box(e, g + 6.95, n, 0.52, 0.12, 0.52, 30, C.lampPost);
}

/**
 * Gull Britannia (kingswear3): the wharf's timber jetty (./plan.ts WHARF_JETTY): its deck of planks on cross-heads
 * (solid: a gull lands on it), and the piles, braces, fender piles and bollards (drawing only, `fine`: thin things the
 * bake would freeze into posts).
 */
function jetty(kit: Kit, fine: Kit, ground: (e: number, n: number) => number): void {
  const deck = WHARF_JETTY.deck;
  for (const [k, p] of jettyParts().entries()) {
    const t = (p.bearing * Math.PI) / 180;
    const ae = Math.sin(t);
    const an = Math.cos(t);
    // Across: to the right of the part's bearing.
    const ce = an;
    const cn = -ae;
    kit.box(p.e, deck - 0.25, p.n, p.width, 0.25, p.length, p.bearing, 0x5c4f42);
    // Planks: a few darker boards, so the deck reads as timber.
    for (let x = -p.width / 2 + 0.4; x < p.width / 2; x += 0.9) kit.box(p.e + ce * x, deck - 0.01, p.n + cn * x, 0.06, 0.02, p.length - 0.2, p.bearing, 0x4a3f35);
    // Bents of piles every 3 m along, with a cross-head under the deck and a pair of braces.
    const piles = k === 0 ? [-p.width / 2 + 0.3, p.width / 2 - 0.3] : [-p.width / 2 + 0.3, 0, p.width / 2 - 0.3];
    for (let s = -p.length / 2 + 1.2; s <= p.length / 2 - 0.5; s += 3) {
      const se = p.e + ae * s;
      const sn = p.n + an * s;
      const bed = Math.max(-9, ground(se, sn));
      if (bed > deck - 1) continue;
      fine.box(se, deck - 0.55, sn, p.width + 0.3, 0.3, 0.3, p.bearing, 0x4b4036);
      for (const x of piles) fine.box(se + ce * x, bed - 0.5, sn + cn * x, 0.32, deck - 0.55 - bed + 0.5, 0.32, p.bearing, 0x3d342c);
      const mid = (bed + deck - 0.55) / 2;
      const h = deck - 0.55 - bed;
      for (const sg of [-1, 1]) {
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(se, mid, -sn),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (-p.bearing * Math.PI) / 180, sg * Math.atan2(h, p.width - 0.6), 'YXZ')),
          new THREE.Vector3(1, 1, 1),
        );
        fine.add(new THREE.BoxGeometry(Math.hypot(h, p.width - 0.6), 0.14, 0.14), m, 0x3d342c);
      }
    }
    if (k === 1) {
      // The head's river face: fender piles to the deck's top, and four bollards.
      for (let s = -p.length / 2 + 0.6; s <= p.length / 2; s += 1.6) {
        const fe = p.e + ae * s - ce * (p.width / 2 + 0.2);
        const fn = p.n + an * s - cn * (p.width / 2 + 0.2);
        const bed = Math.max(-9, ground(fe, fn));
        fine.box(fe, bed - 0.5, fn, 0.3, deck + 0.3 - bed + 0.5, 0.3, p.bearing, 0x4a4036);
      }
      for (const s of [-12, -4, 4, 12]) fine.add(new THREE.CylinderGeometry(0.18, 0.22, 0.55, 8), new THREE.Matrix4().makeTranslation(p.e + ae * s - ce * (p.width / 2 - 0.5), deck + 0.27, -(p.n + an * s - cn * (p.width / 2 - 0.5))), 0x262422);
    }
  }
}

function turntable(kit: Kit, ground: (e: number, n: number) => number, low: boolean): void {
  const { e, n, r } = TURNTABLE;
  const g = ground(e, n);
  const seg = low ? 16 : 32;
  const put = (geo: THREE.BufferGeometry, y: number, hex: number) => kit.add(geo, new THREE.Matrix4().makeTranslation(e, y, -n), hex);
  // The pit: a stone kerb ring, its floor 0.9 m down with the circular rail, and the bridge across it.
  // Gull Britannia (agent grounds): a wide pale stone coping, so the ring reads from the air, a darker pit and a pivot.
  put(new THREE.CylinderGeometry(r + 0.9, r + 0.9, 0.3, seg, 1, true), g + 0.03, C.pitWall);
  // Gull Britannia (kingswear3): weathered granite, not white: from above the pale ring read as a painted roundabout.
  put(new THREE.RingGeometry(r, r + 0.9, seg).rotateX(-Math.PI / 2), g + 0.18, 0x77726a);
  put(new THREE.CylinderGeometry(r, r, 1.0, seg, 1, true).scale(-1, 1, -1), g - 0.4, 0x6f6a60);
  put(new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2), g - 0.88, 0x2d2a26);
  put(new THREE.RingGeometry(r - 0.45, r - 0.3, seg).rotateX(-Math.PI / 2), g - 0.85, C.rail);
  put(new THREE.CylinderGeometry(0.9, 1.1, 0.75, 10), g - 0.5, 0x3a3632);
  const b = 42; // the bridge lies along the turntable road (as left)
  const rad = (b * Math.PI) / 180;
  const de = Math.sin(rad);
  const dn = Math.cos(rad);
  for (const side of [-1, 1]) {
    const off = side * 1.1;
    kit.box(e + dn * off, g - 0.85, n - de * off, 0.35, 1.05, 2 * r - 0.3, b, C.girder);
  }
  kit.box(e, g + 0.12, n, 2.9, 0.08, 2 * r - 0.3, b, 0x4a3a2c);
  // Gull Britannia (agent grounds): the bridge's handrails.
  for (const side of [-1, 1]) {
    const off = side * 1.55;
    kit.box(e + dn * off, g + 0.15, n - de * off, 0.06, 1.0, 2 * r - 0.6, b, 0x2a2a28);
    kit.box(e + dn * off, g + 1.1, n - de * off, 0.08, 0.06, 2 * r - 0.6, b, 0x2a2a28);
  }
  for (const side of [-1, 1]) {
    const off = (side * (GAUGE + 0.07)) / 2;
    kit.box(e + dn * off, g + 0.2, n - de * off, 0.07, 0.14, 2 * r - 0.3, b, C.rail);
  }
}

/**
 * Devon hedgebanks round a field area's ring: an earth bank about 1.2 m high and 2 m wide at the foot, a hedge of
 * thorn and hazel on top, in 3 m pieces following the ground; left out where a road or a building is.
 */
function hedgebanks(kit: Kit, ring: readonly Pt[], ground: (e: number, n: number) => number, free: (e: number, n: number) => boolean, low: boolean, closed = true): number {
  const step = 3;
  let laid = 0;
  for (let i = 0; i < (closed ? ring.length : ring.length - 1); i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const line: readonly Pt[] = [a, b];
    const len = lineLength(line);
    for (let x = 0; x < len - 0.5; x += step) {
      const l = Math.min(step, len - x);
      const p = along(line, x + l / 2);
      if (!free(p.e, p.n)) continue;
      const g = ground(p.e, p.n);
      const bd = deg(p.de, p.dn);
      kit.box(p.e, g - 0.4, p.n, 2.0, 1.6, l + 0.3, bd, C.bank);
      kit.box(p.e, g + 1.2, p.n, 1.3, low ? 1.2 : 1.0, l + 0.2, bd, (i + Math.floor(x / step)) % 3 ? C.hedge : C.hedgeLight);
      if (!low) kit.box(p.e, g + 2.2, p.n, 0.9, 0.35, l * 0.8, bd, C.hedgeLight);
      laid += l;
    }
  }
  return laid;
}

export function buildLayout67(input: Layout67Input): Layout67 {
  const { ground } = input;
  const low = input.detail === 'low';
  const kit = new Kit();
  const tracks = new Map<string, { lv: { s: number[]; h: number[] }; len: number; line: readonly Pt[] }>();
  let sidingsM = 0;
  const plan = input.railway ? kingswearTrackPlan(input.railway) : undefined;
  if (plan) {
    // The rail top as src/render/railway.ts lays it, for the stops and the wagons.
    const tg = trackGround(ground);
    const railTop = (line: readonly Pt[]) => {
      const pts = line.map((p) => [p[0], p[1]] as [number, number]);
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
      const prof = new TrackProfile({ pts, cum, length: cum[cum.length - 1]!, tunnels: [] }, tg);
      const len = lineLength(line);
      const lv = { s: [] as number[], h: [] as number[] };
      for (let x = 0; x <= len + 1e-6; x += 1) {
        lv.s.push(x);
        lv.h.push(prof.at(x) - 0.32);
      }
      return { lv, len };
    };
    for (const r of plan.roads) {
      if (r.id === 'wharf-road' || r.id === 'running') continue;
      const t = railTop(r.line);
      tracks.set(r.id, { ...t, line: r.line });
      if (SIDINGS.some((x) => x.id === r.id) || r.id.startsWith('yard')) sidingsM += t.len;
    }
    // A stop at every road's dead end (the wharf road's rails end flush in its setts).
    for (const b of plan.buffers) {
      const t = tracks.get(b.road);
      if (!t) continue;
      const atEnd = Math.hypot(t.line[0]![0] - b.e, t.line[0]![1] - b.n) > 1;
      const s = atEnd ? t.len - 1.2 : 1.2;
      const p = along(t.line, s);
      const sgn = atEnd ? 1 : -1;
      bufferStop(kit, p.e, p.n, p.de * sgn, p.dn * sgn, levelAt(t.lv, s) + 0.32);
    }
  } else {
    for (const sd of SIDINGS) {
      const t = track(kit, sd.line, ground, low);
      tracks.set(sd.id, { ...t, line: sd.line });
      sidingsM += t.len;
      if (sd.buffer) {
        const p = along(sd.line, t.len - 1.2);
        bufferStop(kit, p.e, p.n, p.de, p.dn, levelAt(t.lv, t.len - 1.2) + 0.32);
      }
    }
  }
  turntable(kit, ground, low);
  // Gull Britannia (agent grounds): the wharf road's rails lie flush in its setts (src/render/ground67): no track drawn.
  const flush = levels(WHARF_ROAD, ground, 2);
  tracks.set('wharf-road', { lv: { s: flush.s, h: flush.h.map((h) => h - 0.32) }, len: lineLength(WHARF_ROAD), line: WHARF_ROAD });
  let wagons = 0;
  WAGONS.forEach((w, i) => {
    const t = tracks.get(w.siding);
    if (!t) return;
    const p = along(t.line, w.s);
    // On the rails (0.32 m above the ground).
    wagon(kit, p.e, p.n, p.de, p.dn, levelAt(t.lv, w.s) + 0.32, w.kind, (i * 0.37) % 1);
    wagons++;
  });
  const fine = new Kit();
  YARD_THINGS.forEach((y, i) => {
    const t = tracks.get(y.line);
    if (!t) return;
    const p = along(t.line, y.s);
    // `c` m to the left of the line.
    const e = p.e - p.dn * y.c;
    const n = p.n + p.de * y.c;
    yardThing(kit, fine, y.kind, e, n, deg(p.de, p.dn), ground(e, n), i);
  });
  for (const [e, n] of LAMPS) lamp(kit, e, n, ground(e, n));
  jetty(kit, fine, ground); // Gull Britannia (kingswear3)
  let hedgeM = 0;
  for (const a of AREAS) {
    if (a.ground !== 'field' || a.hedged === false) continue; // handoff: (roads) Gull Britannia: hedged
    const xs = a.ring.map((p) => p[0]);
    const ys = a.ring.map((p) => p[1]);
    const [e0, e1, n0, n1] = [Math.min(...xs) - 30, Math.max(...xs) + 30, Math.min(...ys) - 30, Math.max(...ys) + 30];
    const near = (input.buildings ?? []).filter((r) => r.some(([e, n]) => e > e0 && e < e1 && n > n0 && n < n1));
    const inBuilding = (e: number, n: number) =>
      near.some((r) => inside(r, e, n) || inside(r, e + 1.5, n) || inside(r, e - 1.5, n) || inside(r, e, n + 1.5) || inside(r, e, n - 1.5));
    const off = (e: number, n: number) => !input.free || [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([de, dn]) => input.free!(e + de!, n + dn!));
    const free = (e: number, n: number) => off(e, n) && !inBuilding(e, n);
    hedgeM += hedgebanks(kit, a.ring, ground, free, low);
    for (const h of FIELD_HEDGES) {
      const mid = along(h, lineLength(h) / 2);
      if (inside(a.ring, mid.e, mid.n)) hedgeM += hedgebanks(kit, h, ground, free, low, false);
    }
  }
  const group = new THREE.Group();
  group.name = 'layout67';
  const mesh = kit.mesh('layout67');
  group.add(mesh);
  // Gull Britannia (agent grounds): the small things (drums, fish boxes, crates, the barrow): drawing only, left out of
  // the collision bake by name (src/gull/view/heightCapture.ts).
  if (fine.pos.length) group.add(fine.mesh('layout67-fine'));
  // Gull Britannia (agent grounds): cars parked in rows on a forecourt (./carparks.ts), drawing only.
  const cars = buildCarParks(ground, low);
  if (cars) group.add(cars);
  return { group, stats: { triangles: (kit.pos.length + fine.pos.length) / 9, sidingsM: Math.round(sidingsM), wagons, hedgeM: Math.round(hedgeM) } };
}
