import * as THREE from 'three';
import { DRESS } from './landmarks67/surfaces'; // Gull Britannia: (leads)
import { Kit, longAxisDeg, prism } from './landmarks';

/**
 * Dartmouth station on the South Embankment by the Boat Float: the railway's booking office for the trains across the
 * river at Kingswear. It never had a train. In June 1967 it was a working station of British Railways' Western Region
 * (tickets, parcels, and the ferry from its covered pontoon); the restaurant came after 1972 and gave it the large
 * plain windows and today's paint.
 *
 * Gull Britannia (the lead, the owner's list of 14 December 2026, O-23: "the pontoon cafe ... a well known building"):
 * drawn as its list entry has it (Historic England 1297055, read for what the building is; no text, plan or picture
 * copied) and as the Western Region kept a timber station: one storey of large-panel timber framing with a middle rail,
 * painted, on a brick plinth; a front of six bays to the road with the two original doorways (the bay right of centre
 * and the right end bay); a canopy across the front on cast-iron brackets, roofed with corrugated iron and glass, with
 * a timber valance; a timber box cornice; a hipped slate roof with a flat top for the ventilators inside a cast-iron
 * balustrade, a star on each standard and a taller finial at each end; and at the south end the covered approach to
 * the landing stage, a pitched roof of corrugated iron carried at its far end on a single iron upright.
 *
 * Estimates (E): every height, the windows' pattern (the entry's are of after 1972), the ventilators' shape, and the
 * paint, which is the Western Region's chocolate and cream. Whether it had a chimney in 1967 nothing read says: none
 * is drawn. The footprint and its bearing are the data's, within a metre of the sheet of about 1904.
 *
 * Solid (the collision bake takes them): the walls, the roof and its flat, the ventilators, the canopy's roof and the
 * covered approach's roof and upright. Drawing only (`landmark-fine`): the framing, joinery, glazing bars, valances,
 * brackets, the balustrade and its finials, and the roofs' courses and ribs.
 */

/** A point inside its footprint (local e, n): the same as its landmark look ('dartmouth-station'). */
export const STATION_AT: [number, number] = [-276, 371];

/** Its heights above the ground and the canopy's depth (m), for the lettering (src/render/landmarks67/index.ts). */
export const STATION_DIMS = { plinth: 0.45, wall: 3.2, canopy: 2.4, canopySlope: 0.14, approach: 4.5 };

const CREAM = 0xe2d6b0;
const CHOC = 0x4b2f24;
const BRICK = 0x7d4b3d;
const SASH = 0xf0ebdc;
// Gull Britannia (agent landmarks2): slate as the landmarks have it (src/render/landmarks.ts SLATE), mid grey: the bluer
// grey read as "a flat blue slab" from the roof (the review of 10 Dec 2026), and the courses are drawn (slateCourses).
const SLATE = 0x4f4c47;
const SLATE_LINE = 0x2f2d2a;
const LEAD = 0x6d716c;
const GLASS = 0x26313b;
/** Gull Britannia: (fronts) the canopy's roof lights: no window's colour, or they are lit at dusk as a room is. */
const ROOF_GLASS = 0x27333c;
const IRON = 0x1b1c1e;
const TIN = 0x7f827d;
const TIN_LINE = 0x5b5e5a;
const ZINC = 0x8c8e86;
const STEP = 0x9a958a;

/** A hipped roof over a rectangle centred at the origin (x across, z along), eaves at y = 0, ridge at `rise`. */
export function hipRoofGeometry(length: number, width: number, rise: number): THREE.BufferGeometry {
  const hl = length / 2;
  const hw = width / 2;
  const rl = Math.max(0.01, hl - hw);
  const A = [-hw, 0, -hl];
  const B = [hw, 0, -hl];
  const C = [hw, 0, hl];
  const D = [-hw, 0, hl];
  const R1 = [0, rise, -rl];
  const R2 = [0, rise, rl];
  // Wound to face outward and up.
  const tris = [A, R1, B, C, R2, D, B, R1, R2, B, R2, C, D, R2, R1, D, R1, A];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  return g;
}

/**
 * The four slopes of a hipped roof cut off level at `rise` (x across, z along, eaves at y = 0): each slope runs `run`
 * in from the eaves, and the flat left on top is (length - 2 run) by (width - 2 run). The flat itself is not drawn.
 */
export function hipFlatGeometry(length: number, width: number, rise: number, run: number): THREE.BufferGeometry {
  const hl = length / 2;
  const hw = width / 2;
  const tl = hl - run;
  const tw = hw - run;
  const A = [-hw, 0, -hl];
  const B = [hw, 0, -hl];
  const C = [hw, 0, hl];
  const D = [-hw, 0, hl];
  const a = [-tw, rise, -tl];
  const b = [tw, rise, -tl];
  const c = [tw, rise, tl];
  const d = [-tw, rise, tl];
  // Wound to face outward and up: the north end, the south end, the east side, the west side.
  const tris = [A, a, b, A, b, B, C, c, d, C, d, D, B, b, c, B, c, C, D, d, a, D, a, A];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  return g;
}

/**
 * The station on its footprint (`ring`, local e, n), standing on the ground there (`ground`, m ODN). Built in the
 * footprint's own frame: x across it (+x to the river, east), z along it (+z to its south end).
 */
export function buildStation(ring: readonly [number, number][], ground: number, close?: Kit): THREE.Object3D {
  const kit = new Kit();
  const ce = ring.reduce((a, p) => a + p[0], 0) / ring.length;
  const cn = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  const brg = longAxisDeg(ring);
  const t = (brg * Math.PI) / 180;
  // Extents along the long axis (bearing brg) and across it.
  const along = ring.map(([e, n]) => (e - ce) * Math.sin(t) + (n - cn) * Math.cos(t));
  const across = ring.map(([e, n]) => (e - ce) * Math.cos(t) - (n - cn) * Math.sin(t));
  const L = Math.max(...along) - Math.min(...along);
  const W = Math.max(...across) - Math.min(...across);
  // Local frame: +z points against the bearing (the bearing is northward, so +z is the south end), +x to the east.
  const frame = new THREE.Matrix4().compose(new THREE.Vector3(ce, ground, -cn), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -t), new THREE.Vector3(1, 1, 1));
  const local = (x: number, y: number, z: number, rot?: THREE.Euler) => frame.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(rot ?? new THREE.Euler()), new THREE.Vector3(1, 1, 1)));
  const at = (geo: THREE.BufferGeometry, x: number, y: number, z: number, hex: number, rot?: THREE.Euler) => kit.add(geo, local(x, y, z, rot), hex);
  const box = (w: number, h: number, l: number, x: number, y: number, z: number, hex: number, rot?: THREE.Euler) => at(new THREE.BoxGeometry(w, h, l), x, y + h / 2, z, hex, rot);
  // Gull Britannia (agent landmarks2): drawing-only detail in a kit of its own, drawn as `landmark-fine`, which the
  // collision bake leaves out (src/gull/view/heightCapture.ts): a few centimetres proud, the roof's courses moved the
  // baked roof, and the wind over it, under File 2's flights.
  const fine = new Kit();
  kit.fine = fine;
  kit.dress(close); // Gull Britannia: (fronts)
  const fineAt = (geo: THREE.BufferGeometry, x: number, y: number, z: number, hex: number, rot?: THREE.Euler) => fine.add(geo, local(x, y, z, rot), hex);
  const fineBox = (w: number, h: number, l: number, x: number, y: number, z: number, hex: number, rot?: THREE.Euler) => fineAt(new THREE.BoxGeometry(w, h, l), x, y + h / 2, z, hex, rot);
  /** A flat triangle seen from both sides (frame space). */
  const leaf = (p: [number, number, number], q: [number, number, number], r: [number, number, number], hex: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...q, ...r, ...p, ...r, ...q], 3));
    fine.add(g, frame.clone(), hex);
  };
  /**
   * A valance's boards hanging under a level line from (x0, z0) to (x1, z1) at height y: each `pitch` wide and some `drop`
   * deep, in the plane of the run. (oddments, item 20) As bare triangles with as much dark between them they read as a row
   * of black teeth: now they are boards side by side with a crack between, cut to a point at the foot, each where the
   * carpenter and sixty winters left it: a little longer or shorter, its point off the middle, and one in forty gone.
   */
  const teeth = (x0: number, z0: number, x1: number, z1: number, y: number, hex: number, pitch = 0.16, drop = 0.17) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / pitch));
    const chance = (k: number, j: number) => Math.abs(Math.sin((k + 1) * 12.9898 + x0 * 7.1 + z0 * 3.7 + j * 78.233) * 43758.5453) % 1;
    for (let k = 0; k < n; k++) {
      if (n > 20 && chance(k, 0) < 0.025) continue;
      const P = (f: number, down: number): [number, number, number] => [x0 + ((x1 - x0) * (k + f)) / n, y - down, z0 + ((z1 - z0) * (k + f)) / n];
      const foot = drop + 0.018 * (chance(k, 1) - 0.5);
      const shoulder = foot - 0.075;
      const tip = P(0.5 + 0.06 * (chance(k, 2) - 0.5), foot);
      const a = P(0.045, -0.01);
      const b = P(0.045, shoulder);
      const c = P(0.955, shoulder);
      const d = P(0.955, -0.01);
      leaf(a, b, c, hex);
      leaf(a, c, d, hex);
      leaf(b, tip, c, hex);
    }
  };

  /**
   * Gull Britannia (agent landmarks2): the courses of a hipped slate roof (eaves at y0, length l along z, width w
   * across, rising `rise` over `run`): the shadow line under each course's tail, a little proud of the slope on every
   * face, and lead down the hips. Drawing only, under 1 cm proud.
   */
  const slateCourses = (l: number, w: number, rise: number, run: number, y0: number, step: number) => {
    const hw = w / 2;
    const hl = l / 2;
    const slopeLen = Math.hypot(run, rise);
    const n = Math.floor(slopeLen / step);
    const tilt = Math.atan2(rise, run);
    // Gull Britannia: (fronts) the slates are the kit's own surface now (KIT_FACE.slate): no line boxes.
    if (!kit.dressed) for (let k = 1; k < n; k++) {
      const f = k / n;
      const y = y0 + rise * f + 0.012;
      const iw = hw - run * f;
      const il = hl - run * f;
      // Along the long sides (tilted with the slope) and across the hipped ends.
      for (const sd of [-1, 1]) {
        fineAt(new THREE.BoxGeometry(0.035, 0.012, 2 * il), sd * (iw + 0.006), y, 0, SLATE_LINE, new THREE.Euler(0, 0, sd * tilt));
        fineAt(new THREE.BoxGeometry(2 * iw, 0.012, 0.035), 0, y, sd * (il + 0.006), SLATE_LINE, new THREE.Euler(-sd * tilt, 0, 0));
      }
    }
    // Lead rolls down the four hips.
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const a = new THREE.Vector3(sx * hw, y0 + 0.03, sz * hl);
      const b = new THREE.Vector3(sx * (hw - run), y0 + rise + 0.03, sz * (hl - run));
      const len = a.distanceTo(b);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      fine.add(new THREE.CylinderGeometry(0.05, 0.05, len, 5), frame.clone().multiply(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1))), LEAD);
    }
  };

  const { plinth, wall: wallH, canopy: cd, canopySlope: slope } = STATION_DIMS;
  const top = plinth + wallH;
  const bays = 6;
  const pitch = L / bays;
  // ---- The body: a brick plinth, cream boarding, and the box cornice under the eaves.
  box(W + 0.12, plinth, L + 0.12, 0, 0, 0, BRICK);
  box(W, wallH, L, 0, plinth, 0, CREAM);
  box(W + 0.5, 0.18, L + 0.5, 0, top - 0.18, 0, CREAM);
  fineBox(W + 0.56, 0.05, L + 0.56, 0, top - 0.2, 0, CHOC);

  // ---- The frame, a hand proud of the boards: sill, middle rail, head, and a post between bays.
  const rail = plinth + 1.0;
  const sill = rail + 0.18; // a window's sill, on the middle rail
  const winH = 1.4;
  const head = sill + winH + 0.04;
  const T = 0.07;
  /** A window between (a0, a1) along a wall: its frame, glass, a transom with small lights over it, two mullions. */
  const windowAt = (place: (a: number, out: number) => [number, number], alongX: boolean, a0: number, a1: number, lights: boolean) => {
    const w = a1 - a0;
    const mid = (a0 + a1) / 2;
    const part = (aw: number, h: number, a: number, y: number, out: number, th: number, hex: number) => {
      const [x, z] = place(a, out);
      if (alongX) fineBox(aw, h, th, x, y, z, hex);
      else fineBox(th, h, aw, x, y, z, hex);
    };
    part(w, winH, mid, sill, 0.03, 0.06, SASH);
    part(w - 0.16, winH - 0.16, mid, sill + 0.08, 0.04, 0.06, GLASS);
    const tr = sill + winH * 0.68;
    part(w - 0.16, 0.06, mid, tr, 0.05, 0.06, SASH);
    for (const f of [-1, 1]) part(0.06, winH - 0.16, mid + (f * (w - 0.16)) / 6, sill + 0.08, 0.05, 0.06, SASH);
    if (lights) for (const f of [-2, 0, 2]) part(0.035, sill + winH - 0.08 - tr, mid + (f * (w - 0.16)) / 6, tr, 0.05, 0.06, SASH);
  };
  /** A pair of doors between (a0, a1) along a wall, with a light over them and a stone step. */
  const doorAt = (place: (a: number, out: number) => [number, number], a0: number, a1: number) => {
    const w = a1 - a0;
    const mid = (a0 + a1) / 2;
    const dh = 2.1;
    const part = (aw: number, h: number, a: number, y: number, out: number, th: number, hex: number) => {
      const [x, z] = place(a, out);
      fineBox(th, h, aw, x, y, z, hex);
    };
    part(w + 0.16, head - plinth, mid, plinth, 0.045, 0.06, SASH);
    for (const f of [-1, 1]) {
      part(w / 2 - 0.02, dh, mid + (f * w) / 4, plinth, 0.06, 0.06, CHOC);
      part(w / 2 - 0.22, 0.62, mid + (f * w) / 4, plinth + 1.2, 0.075, 0.06, GLASS);
      part(w / 2 - 0.22, 0.5, mid + (f * w) / 4, plinth + 0.2, 0.075, 0.05, 0x3d261d);
    }
    part(w, head - plinth - dh - 0.1, mid, plinth + dh + 0.05, 0.06, 0.06, GLASS);
    part(0.05, head - plinth - dh - 0.1, mid, plinth + dh + 0.05, 0.07, 0.06, SASH);
    // Two steps up to the threshold.
    const [x1, z1] = place(mid, 0.3);
    box(0.6, plinth, w + 0.5, x1, 0, z1, STEP);
    const [x2, z2] = place(mid, 0.75);
    box(0.36, plinth / 2, w + 0.5, x2, 0, z2, STEP);
  };
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + T / 2);
    const place = (a: number, out: number): [number, number] => [s * (W / 2 + out), a];
    fineBox(T, 0.16, L + 0.14, x, plinth, 0, CHOC);
    fineBox(T, 0.14, L, x, rail, 0, CHOC);
    fineBox(T, 0.2, L + 0.14, x, head, 0, CHOC);
    for (let k = 0; k <= bays; k++) fineBox(T + 0.02, top - 0.18 - plinth, 0.22, x, plinth, -L / 2 + k * pitch, CHOC);
    for (let k = 0; k < bays; k++) {
      const z = -L / 2 + (k + 0.5) * pitch;
      // The front (west) has its two doorways: the bay right of centre and the right end bay, seen from the road.
      if (s < 0 && (k === 3 || k === 5)) doorAt(place, z - 0.8, z + 0.8);
      else windowAt(place, false, z - 0.95, z + 0.95, true);
      // A stud in the panel under the rail.
      if (!(s < 0 && (k === 3 || k === 5))) fineBox(T, rail - plinth - 0.16, 0.1, x, plinth + 0.16, z, CHOC);
    }
  }
  // The ends: a post at each corner and in the middle, a window in each half.
  for (const e of [-1, 1]) {
    const z = e * (L / 2 + T / 2);
    const place = (a: number, out: number): [number, number] => [a, e * (L / 2 + out)];
    fineBox(W + 0.14, 0.16, T, 0, plinth, z, CHOC);
    fineBox(W, 0.14, T, 0, rail, z, CHOC);
    fineBox(W + 0.14, 0.2, T, 0, head, z, CHOC);
    for (const f of [-1, 0, 1]) fineBox(0.22, top - 0.18 - plinth, T + 0.02, (f * W) / 2, plinth, z, CHOC);
    for (const f of [-1, 1]) windowAt(place, true, (f * W) / 4 - 0.8, (f * W) / 4 + 0.8, false);
  }

  // ---- The roof: hipped, slate, cut off level for the ventilators; lead on the flat.
  const eaves = 0.45;
  const run = 2.85;
  const rise = 1.78;
  const y0 = top + 0.02;
  const RL = L + 2 * eaves;
  const RW = W + 2 * eaves;
  at(hipFlatGeometry(RL, RW, rise, run), 0, y0, 0, SLATE);
  slateCourses(RL, RW, rise, run, y0, 0.34);
  const fl = RL / 2 - run; // the flat's half length
  const fw = RW / 2 - run; // and half width
  const flat = y0 + rise;
  kit.surface = DRESS.leadFlat; // Gull Britannia: (leads) File 1's first landing: sheets, rolls and all, in paint (fabric/leadFlat.ts)
  box(2 * fw + 0.1, 0.05, 2 * fl + 0.1, 0, flat - 0.01, 0, LEAD);
  kit.surface = 0;
  // Two louvred ventilators on the flat, clear of the middle (where a gull lands: M1.stationRoof).
  for (const z of [-fl + 2.4, fl - 3.4]) {
    box(0.9, 0.42, 2.0, 0, flat + 0.04, z, ZINC);
    at(prism([[-0.55, 0, 1.1], [0.55, 0, 1.1], [0, 0.26, 1.1]], [[-0.55, 0, -1.1], [0.55, 0, -1.1], [0, 0.26, -1.1]], 'roof'), 0, flat + 0.46, z, LEAD);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) fineBox(0.02, 0.035, 1.84, s * 0.455, flat + 0.12 + k * 0.1, z, SLATE_LINE);
  }
  // The cast-iron balustrade round the flat: two rails, a standard about every metre with a star on it, and a taller
  // finial at each end (the four corners).
  const bh = 0.52;
  const bx = fw - 0.03;
  const bz = fl - 0.03;
  for (const s of [-1, 1]) {
    for (const y of [0.1, bh - 0.04]) {
      fineBox(0.03, 0.03, 2 * bz, s * bx, flat + 0.04 + y, 0, IRON);
      fineBox(2 * bx, 0.03, 0.03, 0, flat + 0.04 + y, s * bz, IRON);
    }
  }
  const star = (x: number, y: number, z: number, alongZ: boolean, r: number) => {
    // Eight points: two squares, one turned an eighth, flat in the railing's plane.
    for (const turn of [0, Math.PI / 4]) {
      const pts: [number, number, number][] = [];
      for (let k = 0; k < 4; k++) {
        const a = turn + (k * Math.PI) / 2;
        pts.push(alongZ ? [x, y + r * Math.sin(a), z + r * Math.cos(a)] : [x + r * Math.cos(a), y + r * Math.sin(a), z]);
      }
      leaf(pts[0]!, pts[1]!, pts[2]!, IRON);
      leaf(pts[0]!, pts[2]!, pts[3]!, IRON);
    }
  };
  const standard = (x: number, z: number, alongZ: boolean, tall: boolean) => {
    const h = tall ? 1.05 : bh + 0.12;
    fineBox(tall ? 0.06 : 0.04, h, tall ? 0.06 : 0.04, x, flat + 0.04, z, IRON);
    star(x, flat + 0.04 + (tall ? 0.62 : 0.3), z, alongZ, tall ? 0.17 : 0.12);
    if (tall) {
      fineAt(new THREE.ConeGeometry(0.05, 0.3, 4), x, flat + 0.04 + h + 0.15, z, IRON);
      fineAt(new THREE.OctahedronGeometry(0.075), x, flat + 0.04 + 0.9, z, IRON);
    }
  };
  const nz = Math.max(2, Math.round((2 * bz) / 1.05));
  for (const s of [-1, 1]) {
    for (let k = 0; k <= nz; k++) standard(s * bx, -bz + (k * 2 * bz) / nz, true, k === 0 || k === nz);
    standard(0, s * bz, false, false);
  }

  // ---- The canopy across the front (west): glass next the wall, corrugated iron beyond, on cast-iron brackets; a
  // timber valance with pointed boards along its front and round its ends.
  const cy = top - 0.24; // its top at the wall
  const glassD = 1.0;
  const cl = L + 0.5;
  at(new THREE.BoxGeometry(cd - glassD, 0.06, cl), -(W / 2 + glassD + (cd - glassD) / 2), cy - (glassD + (cd - glassD) / 2) * slope, 0, TIN, new THREE.Euler(0, 0, slope));
  at(new THREE.BoxGeometry(glassD, 0.05, cl), -(W / 2 + glassD / 2), cy - (glassD / 2) * slope, 0, ROOF_GLASS, new THREE.Euler(0, 0, slope));
  for (let z = -cl / 2 + 0.3; z < cl / 2; z += 0.62) fineAt(new THREE.BoxGeometry(glassD, 0.03, 0.045), -(W / 2 + glassD / 2), cy - (glassD / 2) * slope + 0.035, z, SASH, new THREE.Euler(0, 0, slope));
  if (!kit.dressed) for (let z = -cl / 2 + 0.2; z < cl / 2; z += 0.4) fineAt(new THREE.BoxGeometry(cd - glassD, 0.014, 0.07), -(W / 2 + glassD + (cd - glassD) / 2), cy - (glassD + (cd - glassD) / 2) * slope + 0.036, z, TIN_LINE, new THREE.Euler(0, 0, slope));
  const fy = cy - cd * slope; // the canopy's top at its front edge
  const vTop = fy + 0.02;
  const vH = 0.4;
  const xf = -(W / 2 + cd);
  fineBox(0.05, vH, cl + 0.05, xf, vTop - vH, 0, CREAM);
  teeth(xf, -cl / 2, xf, cl / 2, vTop - vH, CREAM);
  for (const s of [-1, 1]) {
    fineBox(cd, vH, 0.05, -(W / 2 + cd / 2), vTop - vH, s * (cl / 2), CREAM);
    teeth(-W / 2, s * (cl / 2), xf, s * (cl / 2), vTop - vH, CREAM);
    // The end's boards up to the roof's slope.
    leaf([-W / 2, vTop, s * (cl / 2)], [-W / 2, cy + 0.03, s * (cl / 2)], [xf, vTop, s * (cl / 2)], CREAM);
  }
  // The front beam the valance hangs from, and a bracket at each post: an arm, a quarter round and a ring.
  fineBox(0.1, 0.16, cl, xf + 0.1, fy - 0.2, 0, CHOC);
  for (let k = 0; k <= bays; k++) {
    const z = -L / 2 + k * pitch;
    const r = 1.05;
    const by = fy - 0.22;
    fineAt(new THREE.BoxGeometry(cd - 0.1, 0.07, 0.07), -(W / 2 + cd / 2), by + 0.14, z, CHOC, new THREE.Euler(0, 0, slope));
    fineAt(new THREE.TorusGeometry(r, 0.035, 4, 8, Math.PI / 2), -(W / 2 + r), by - r + 0.1, z, CHOC);
    fineAt(new THREE.TorusGeometry(0.2, 0.025, 4, 10), -(W / 2 + 0.34), by - 0.2, z, CHOC);
    fineBox(0.07, r + 0.1, 0.09, -(W / 2 + 0.06), by - r, z, CHOC);
  }

  // ---- The covered approach to the landing stage at the south end: a pitched roof of corrugated iron from the end
  // wall to a single iron upright, the way to the jetty passing under it from the road to the river.
  const gw = 5.2;
  const gd = STATION_DIMS.approach;
  const ge = top - 0.75;
  const gr = 1.0;
  const zEnd = L / 2;
  at(prism([[-gw / 2 - 0.2, 0, gd + 0.2], [gw / 2 + 0.2, 0, gd + 0.2], [0, gr, gd + 0.2]], [[-gw / 2 - 0.2, 0, -0.3], [gw / 2 + 0.2, 0, -0.3], [0, gr, -0.3]], 'roof'), 0, ge, zEnd, TIN);
  // Ribs down both slopes, and boards in the gable with a valance under them.
  const sl = Math.hypot(gw / 2 + 0.2, gr);
  const sa = Math.atan2(gr, gw / 2 + 0.2);
  if (!kit.dressed) for (const s of [-1, 1]) for (let z = 0.25; z < gd + 0.2; z += 0.4) fineAt(new THREE.BoxGeometry(sl, 0.014, 0.07), (s * (gw / 2 + 0.2)) / 2, ge + gr / 2 + 0.012, zEnd + z, TIN_LINE, new THREE.Euler(0, 0, -s * sa));
  fineAt(prism([[-gw / 2, 0.02, gd + 0.23], [gw / 2, 0.02, gd + 0.23], [0, gr - 0.1, gd + 0.23]], [[-gw / 2, 0.02, gd + 0.19], [gw / 2, 0.02, gd + 0.19], [0, gr - 0.1, gd + 0.19]], 'wall'), 0, ge, zEnd, CREAM);
  for (const s of [-1, 1]) fineAt(new THREE.BoxGeometry(sl + 0.1, 0.2, 0.05), (s * (gw / 2 + 0.2)) / 2, ge + gr / 2 - 0.02, zEnd + gd + 0.26, CHOC, new THREE.Euler(0, 0, -s * sa));
  fineBox(gw + 0.4, 0.3, 0.05, 0, ge - 0.28, zEnd + gd + 0.23, CREAM);
  teeth(-gw / 2 - 0.2, zEnd + gd + 0.23, gw / 2 + 0.2, zEnd + gd + 0.23, ge - 0.28, CREAM);
  for (const s of [-1, 1]) {
    fineBox(0.05, 0.3, gd + 0.2, s * (gw / 2 + 0.2), ge - 0.28, zEnd + (gd + 0.2) / 2, CREAM);
    teeth(s * (gw / 2 + 0.2), zEnd, s * (gw / 2 + 0.2), zEnd + gd + 0.2, ge - 0.28, CREAM);
    // A purlin under each eaves, from the end wall to the cross girder.
    fineBox(0.1, 0.14, gd, s * (gw / 2 - 0.05), ge - 0.16, zEnd + gd / 2, CHOC);
  }
  // The cross girder under the gable and the single upright: an iron stanchion (a web and two flanges) with a curved
  // bracket to each side.
  const zc = zEnd + gd - 0.05;
  box(gw + 0.2, 0.2, 0.14, 0, ge - 0.36, zc, CHOC);
  box(0.05, ge - 0.36, 0.16, 0, 0, zc, CHOC);
  for (const f of [-1, 1]) box(0.2, ge - 0.36, 0.035, 0, 0, zc + f * 0.085, CHOC);
  box(0.36, 0.12, 0.36, 0, 0, zc, STEP);
  for (const s of [-1, 1]) fineAt(new THREE.TorusGeometry(0.9, 0.035, 4, 8, Math.PI / 2), s * 0.9, ge - 0.36 - 0.9, zc, CHOC, new THREE.Euler(0, s > 0 ? Math.PI : 0, 0));

  const mesh = kit.mesh('dartmouth-station');
  mesh.castShadow = mesh.receiveShadow = true;
  if (!fine.pos.length) return mesh;
  const g = new THREE.Group();
  g.name = 'dartmouth-station-group';
  g.add(mesh, fine.mesh('landmark-fine'));
  return g;
}
