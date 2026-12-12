import * as THREE from 'three';
import { facingDir, type Extra, type Kit } from '../landmarks';
import { Front } from '../landmarks67/front';
import { FINISH, FLAG, SLATE_WALL, STONE, TILE_ROOF, paintOf, slateRoof, type FacadeChoice } from './facade';

/**
 * Gull Britannia: (the lead, 12 Dec; the owner's O-11) the old houses whose list entries say what they are built of and
 * how many storeys they have, drawn by the town's rule but with the entry's walling, roof, storeys and the few things
 * that make each one itself (a gable to the quay, a canted bay, a dormer, an iron balcony). By the building's own number,
 * with a point inside it that tests/gull/listed.test.ts holds the number to.
 *
 * The entries (Historic England's list as reproduced on British Listed Buildings) were read for what each house is; no
 * text is copied. Which outline is which house, every colour, and every height given here are estimates
 * (docs/1967/landmarks-audit.md says which and why). Heights are given only where the data's cannot hold the storeys
 * the entry counts: round the lower ferry the data has eaves three or four metres above the street on three-storey houses.
 *
 * Nothing here makes or unmakes a shop, renumbers a building or moves a wall: the dressing's plan and the people's are
 * as they were. Eaves, roofs, bays and dormers are solid (a bake); balconies and bargeboards are drawing only.
 */

/** A listed house's levels as the town's builder drew them (m ODN), and its colours as the kit takes them (sRGB). */
export interface ListedLevels {
  /** The street's level at its front, the height of a storey, the eaves and the ridge. */
  datum: number;
  storey: number;
  eaves: number;
  top: number;
  wall: number;
  roof: number;
}

type Ring = [number, number][];

export interface ListedHouse {
  /** The building's own number (`k`, src/gull/view/era1967.ts features1967). */
  k: number;
  /** A point inside its outline (m east, m north). */
  at: readonly [number, number];
  name: string;
  /** Its list entry or entries ('-' where it has none). */
  entry: string;
  /** Its fronts (its street walls, and those of `also`): a FINISH, the paint or the plastered ground floor (sRGB), FLAG bits. */
  front: { finish: number; wall: number; flags?: number };
  /** Every other wall: a FINISH, and a colour where it is painted (the front's when none is given). */
  side: { finish: number; wall?: number };
  /** Walls that are fronts whether a street runs under them or not, by the bearing they face; in their own finish if given. */
  also?: readonly { faces: number; finish?: number }[];
  /** Walls that are backs even on a street, by the bearing they face: they take the side's finish. */
  back?: readonly number[];
  /** A roof of red tile in place of slate. */
  tile?: boolean;
  /** Storeys between the street and the eaves by the entry. */
  storeys?: number;
  /** The street's level at its front (m ODN), where the house has no street wall or stands with its floor above one (E). */
  datum?: number;
  /** Eaves and top (m ODN) where the data's cannot hold those storeys (E). */
  eaves?: number;
  top?: number;
  /** Its roof where the data's is not the entry's: hipped, or gabled with the ridge on this bearing. */
  roof?: { s: 'h' } | { s: 'g'; d: number };
  /** What stands on its walls (src/render/landmarks.ts Extra; solid unless built into `kit.thin`). */
  extras?: (h: ListedLevels, ring: Ring) => Extra[];
  /** What the entry says it is, in the game's own words. */
  note: string;
}

const WHITE = 0xe9e6dc;
const CREAM = 0xe4d9b8;
const BUFF = 0xdccfae;
const GREY = 0xcfccc2;
const JOINERY = 0xece8dd;
const DARK = 0x2b2d2b;
const IRON = 0x23262a;
const GLASS = 0x1d2731;
const LEAD = 0x6b6f73;
const TILE = 0x8a5040;
const SLATE_HUNG = 0x5d6268;
/** The quay's side of Bayard's Cove's houses, and the sides of the houses round the lower ferry (bearings a wall faces). */
const QUAY = 70;
const RIVER = 85;
const SLIP_S = 174;
const SLIP_N = 353;

/** The piece of the wall facing `deg` from f0 to f1 of its length. */
function piece(ring: Ring, deg: number, f0: number, f1: number): [[number, number], [number, number]] {
  const [a, b] = facingDir(ring, deg, 40);
  const at = (f: number): [number, number] => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  return [at(f0), at(f1)];
}

/**
 * A canted bay window on the wall facing `deg`, at `f` along it, through the storeys `from` to `to` (0 is the ground
 * floor): three faces of painted timber on a moulded base under a flat lead cap, and on every storey a sash to each face.
 * The body, base and cap are solid; the sashes (frame, glass, meeting rail and glazing bars) are drawing only, so a
 * change to the glazing is no bake.
 */
function bay(ring: Ring, deg: number, f: number, width: number, h: ListedLevels, from: number, to: number, body = h.wall): Extra {
  const [a, b] = facingDir(ring, deg, 40);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const K = kit.thin;
      const uc = F.length * f;
      const depth = 0.55;
      const hw = width / 2;
      const fw = hw - depth * 0.6;
      const y0 = h.datum + h.storey * from + 0.3;
      const y1 = Math.min(h.eaves - 0.25, h.datum + h.storey * to - 0.3);
      if (y1 - y0 < 1.2) return;
      // Base and cap: the bay's plan, a hand wider, as a slab.
      const slab = (y: number, thick: number, over: number, hex: number) => {
        const shape = new THREE.Shape([new THREE.Vector2(-hw - over, 0), new THREE.Vector2(-fw - over, depth + over), new THREE.Vector2(fw + over, depth + over), new THREE.Vector2(hw + over, 0)]);
        kit.add(new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateX(Math.PI / 2), F.m(uc, y + thick, 0), hex);
      };
      slab(y0 - 0.14, 0.14, 0.06, JOINERY);
      slab(y0 - 0.32, 0.18, -0.1, body);
      slab(y1, 0.16, 0.1, JOINERY);
      slab(y1 + 0.16, 0.07, 0.02, LEAD);
      const faces: [[number, number], [number, number]][] = [[[-hw, 0], [-fw, depth]], [[-fw, depth], [fw, depth]], [[fw, depth], [hw, 0]]];
      for (const [p0, p1] of faces) {
        const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        const turn = new THREE.Euler(0, -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), 0);
        const mu = uc + (p0[0] + p1[0]) / 2;
        const mv = (p0[1] + p1[1]) / 2;
        // A piece on the face: w along it, from y up `tall`, its back `out` proud of the face's middle line, `thick` deep.
        const on = (k: Kit, du: number, y: number, w: number, tall: number, out: number, thick: number, hex: number) =>
          k.add(new THREE.BoxGeometry(w, tall, thick).translate(du, tall / 2, out + thick / 2), F.m(mu, y, mv, turn), hex);
        on(kit, 0, y0, l, y1 - y0, -0.06, 0.12, body);
        for (let st = from; st < to; st++) {
          const floor = h.datum + h.storey * st;
          const sill = Math.max(y0 + 0.25, floor + 0.8);
          const head = Math.min(y1 - 0.2, floor + Math.min(h.storey - 0.4, 2.2));
          if (head - sill < 0.7) continue;
          const gw = l - (l > 1 ? 0.3 : 0.2);
          const gh = head - sill;
          on(K, 0, sill - 0.07, gw + 0.14, gh + 0.14, 0.06, 0.02, JOINERY);
          on(K, 0, sill, gw, gh, 0.06, 0.03, GLASS);
          on(K, 0, sill - 0.12, gw + 0.24, 0.06, 0.06, 0.06, JOINERY);
          // A sash of two lights: the meeting rail, a bar across each light, and upright bars every pane's width.
          on(K, 0, sill + gh / 2 - 0.03, gw, 0.06, 0.1, 0.018, JOINERY);
          for (const q of [0.25, 0.75]) on(K, 0, sill + gh * q - 0.015, gw, 0.03, 0.1, 0.015, JOINERY);
          const panes = Math.max(1, Math.round(gw / 0.4));
          for (let k = 1; k < panes; k++) on(K, -gw / 2 + (gw * k) / panes, sill, 0.03, gh, 0.1, 0.015, JOINERY);
        }
      }
    },
  };
}

/** A small gable standing on the eaves of the wall facing `deg` (a gabled dormer), from f0 to f1 of the wall. */
function dormer(ring: Ring, deg: number, f0: number, f1: number, h: ListedLevels, wall: number, roof: number): Extra {
  const [a, b] = piece(ring, deg, f0, f1);
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { kind: 'gables', a, b, count: 1, eavesM: h.eaves - 0.05, rise: Math.min(1.5, w * 0.5), depth: 1.7, wall, roof, board: JOINERY };
}

/**
 * Bargeboards up the two slopes of the gable end that faces `deg`, and a finial at its apex, on a roof whose ridge runs
 * on the bearing `ridge` (as src/render/dart.ts draws a gabled roof: the ridge over the middle of the outline).
 * Drawing only.
 */
function bargeboards(ring: Ring, deg: number, ridge: number, h: ListedLevels, hex: number): Extra {
  const [a, b] = facingDir(ring, deg, 40);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const t = (ridge * Math.PI) / 180;
      const vOf = (q: readonly [number, number]) => q[0] * Math.cos(t) - q[1] * Math.sin(t);
      const vs = ring.map(vOf);
      const vMid = (Math.min(...vs) + Math.max(...vs)) / 2;
      const half = (Math.max(...vs) - Math.min(...vs)) / 2;
      const va = vOf(a) - vMid;
      const vb = vOf(b) - vMid;
      if (va * vb >= 0 || half < 0.5) return;
      const apex = (va / (va - vb)) * F.length;
      const yAt = (v: number) => h.eaves + (h.top - h.eaves) * Math.max(0, 1 - Math.abs(v) / half);
      const K = kit.thin;
      for (const [u0, y0] of [[0, yAt(va)], [F.length, yAt(vb)]] as const) {
        const du = apex - u0;
        const dy = h.top - y0;
        const len = Math.hypot(du, dy);
        // A board down the slope, its top edge on the roof's line, a hand's breadth proud of the wall.
        K.add(new THREE.BoxGeometry(len + 0.12, 0.24, 0.05).translate(0, -0.12, 0), F.m((u0 + apex) / 2, (y0 + h.top) / 2, 0.06, new THREE.Euler(0, 0, Math.atan2(dy, du))), hex);
      }
      F.box(K, apex, h.top - 0.3, 0.06, 0.09, 1.0, 0.09, hex);
    },
  };
}

/**
 * A cast-iron balcony across the first floor of the wall facing `deg`: a plate on brackets and a rail of uprights.
 * Drawing only (the fine kit), as the churches' railings are: File 1's windowsill is under Morocco House's.
 */
function ironBalcony(ring: Ring, deg: number, h: ListedLevels): Extra {
  const [a, b] = facingDir(ring, deg, 40);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const K = kit.thin;
      const y = h.datum + h.storey + 0.15;
      const x0 = 0.35;
      const x1 = F.length - 0.35;
      const out = 0.62;
      F.box(K, (x0 + x1) / 2, y - 0.07, out / 2, x1 - x0, 0.07, out, IRON);
      for (const u of [x0 + 0.3, (x0 + x1) / 2, x1 - 0.3]) F.box(K, u, y - 0.42, out * 0.3, 0.06, 0.35, out * 0.6, IRON);
      // The rail: bars along the front and the two returns, and uprights between them.
      const runs: [number, number, number, number][] = [
        [x0, out, x1, out],
        [x0, 0.04, x0, out],
        [x1, 0.04, x1, out],
      ];
      for (const [u0, v0, u1, v1] of runs) {
        const along = u1 !== u0;
        const len = along ? u1 - u0 : v1 - v0;
        for (const dy of [0.1, 0.94]) {
          if (along) F.box(K, (u0 + u1) / 2, y + dy, v0, len, 0.04, 0.04, IRON);
          else F.box(K, u0, y + dy, (v0 + v1) / 2, 0.04, 0.04, len, IRON);
        }
        const n = Math.max(2, Math.round(len / 0.34));
        for (let k = 0; k <= n; k++) F.box(K, u0 + ((u1 - u0) * k) / n, y, v0 + ((v1 - v0) * k) / n, 0.03, 0.96, 0.03, IRON);
      }
    },
  };
}

export const LISTED_HOUSES: readonly ListedHouse[] = [
  // ---- Bayard's Cove, from the fort northwards (Nos 12 to 1; the two Custom Houses are landmarks of their own).
  {
    k: 3266,
    at: [-298.9, -6.5],
    name: "No. 12, Bayard's Cove",
    entry: '1297053',
    front: { finish: FINISH.slateAbove, wall: 0xe2dccb, flags: FLAG.plinth },
    side: { finish: FINISH.paint },
    storeys: 3,
    extras: (h, ring) => [bay(ring, 76, 0.5, 2.7, h, 1, 3, JOINERY), bargeboards(ring, 76, 76, h, JOINERY)],
    note: 'About 1839, built against the fort when the quay was carried on to it: its gable to the river, plastered below and slate-hung above, a canted bay through two floors; plastered rubble sides.',
  },
  {
    k: 3265,
    at: [-298.6, 2.8],
    name: "No. 11, Bayard's Cove",
    entry: '1197573',
    front: { finish: FINISH.slateAbove, wall: WHITE, flags: FLAG.plinth },
    side: { finish: FINISH.paint },
    storeys: 2,
    extras: (h, ring) => [dormer(ring, QUAY, 0.34, 0.66, h, SLATE_HUNG, h.roof)],
    note: 'A three-window front along the quay: plastered ground floor with quoins, the first floor slate-hung, and a gabled dormer in the middle of a roof that runs with the quay. The quoins are not drawn: the shader would carry them up over the slate.',
  },
  {
    k: 3283,
    at: [-300.6, 8.4],
    name: 'The Cobbles (No. 10)',
    entry: '1208147',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.quoins },
    side: { finish: FINISH.paint },
    storeys: 2,
    roof: { s: 'g', d: QUAY },
    extras: (h, ring) => [bay(ring, QUAY, 0.5, 2.3, h, 1, 2), bargeboards(ring, QUAY, QUAY, h, DARK)],
    note: 'One of a seventeenth-century pair behind a plastered front lined as ashlar, with quoins: a gable to the quay with bargeboards and a finial, a canted bay on the first floor.',
  },
  {
    k: 3284,
    at: [-302.4, 13.2],
    name: 'The Cobbles (No. 9)',
    entry: '1208147',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.quoins },
    side: { finish: FINISH.paint },
    storeys: 2,
    roof: { s: 'g', d: QUAY },
    extras: (h, ring) => [bay(ring, QUAY, 0.5, 2.3, h, 1, 2), bargeboards(ring, QUAY, QUAY, h, DARK)],
    note: 'The other of the pair: the second of the two gables.',
  },
  {
    k: 3280,
    at: [-305.0, 18.5],
    name: 'Holset House (No. 8)',
    entry: '1297052',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    roof: { s: 'g', d: QUAY },
    extras: (h, ring) => [bay(ring, QUAY, 0.6, 2.3, h, 1, 2), bargeboards(ring, QUAY, QUAY, h, DARK)],
    note: 'Seventeenth-century behind an early nineteenth-century plastered front lined as ashlar: three storeys, a canted bay on the first floor, the top window under a gable with bargeboards; rubble side walls.',
  },
  {
    k: 3292,
    at: [-312.5, 24.5],
    name: 'Port View House (No. 7)',
    entry: '1208113',
    front: { finish: FINISH.roughcast, wall: GREY, flags: FLAG.plinth },
    side: { finish: FINISH.rubble },
    storeys: 4,
    roof: { s: 'h' },
    note: 'Four storeys and two windows wide, roughcast over a timber-framed front, rubble sides, a hipped roof.',
  },
  {
    k: 3300,
    at: [-315.9, 34.1],
    name: "No. 6, Bayard's Cove",
    entry: '1197572',
    front: { finish: FINISH.stucco, wall: 0xdedbd0, flags: FLAG.sixPane | FLAG.plinth },
    side: { finish: FINISH.paint },
    storeys: 4,
    roof: { s: 'h' },
    extras: (h, ring) => [ironBalcony(ring, QUAY, h)],
    note: 'Late eighteenth or early nineteenth-century: plaster lined as ashlar, twelve-pane sashes, a cast-iron balcony across the first floor, a hipped roof. Once the Seamen’s Mission.',
  },
  {
    k: 3298,
    at: [-318.2, 40.4],
    name: 'Morocco House (No. 5)',
    entry: '1293310',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.plinth },
    side: { finish: FINISH.paint },
    storeys: 4,
    roof: { s: 'h' },
    extras: (h, ring) => [ironBalcony(ring, QUAY, h)],
    note: 'About 1820 to 1830: plaster lined as ashlar, a full-width cast-iron balcony on the first floor, deep eaves to a hipped roof. The Cottage Hospital from 1887 to 1894.',
  },
  {
    k: 3308,
    at: [-326.1, 63.7],
    name: 'Sabine House (No. 2)',
    entry: '1297051',
    front: { finish: FINISH.slateAbove, wall: WHITE, flags: 0 },
    side: { finish: FINISH.paint },
    storeys: 3,
    roof: { s: 'h' },
    note: 'One window wide: plastered at the ground floor and slate-hung above, a plastered return, a hipped slate roof.',
  },
  {
    k: 3336,
    at: [-332.9, 68.3],
    name: "No. 1, Bayard's Cove",
    entry: '1208052',
    front: { finish: FINISH.paint, wall: WHITE, flags: 0 },
    side: { finish: FINISH.paint },
    also: [{ faces: QUAY }],
    tile: true,
    extras: (h, ring) => [dormer(ring, QUAY, 0.3, 0.7, h, TILE, TILE)],
    note: 'A small seventeenth-century house, plastered, under a tile roof, its top window in a large tile-hung half dormer.',
  },
  // ---- The lower ferry. The data has these eaves three or four metres above the street; the entries count three storeys.
  {
    k: 3338,
    at: [-334.0, 88.0],
    name: 'The Dartmouth Arms',
    entry: '1197495',
    front: { finish: FINISH.paint, wall: 0xe6dfc8, flags: FLAG.plinth },
    side: { finish: FINISH.paint },
    also: [{ faces: 171 }],
    storeys: 3,
    eaves: 11.4,
    top: 14.0,
    roof: { s: 'h' },
    note: 'A plastered public house of the mid or late nineteenth century: three storeys, a narrow front to the cove, a long side with a broad corner to Lower Street, the roof hipped to the street.',
  },
  {
    k: 3302,
    at: [-317.5, 97.3],
    name: '21 and 22 Lower Street',
    entry: '1209678',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.paint },
    storeys: 3,
    eaves: 11.2,
    top: 13.8,
    note: 'A shop with a house over on the corner of the Ferry Slip: three storeys, plaster lined as ashlar, twelve-pane sashes, a roof that runs on over its neighbours.',
  },
  {
    k: 3301,
    at: [-316.8, 89.5],
    name: '23 and 24 Lower Street',
    entry: '1297073',
    front: { finish: FINISH.roughcast, wall: GREY, flags: 0 },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    eaves: 11.2,
    top: 13.8,
    note: 'A shop with a house over: three storeys, roughcast.',
  },
  {
    k: 3288,
    at: [-307.3, 90.3],
    name: 'Island House (25 and 25A Lower Street)',
    entry: '1292522',
    front: { finish: FINISH.paint, wall: WHITE, flags: FLAG.plinth },
    side: { finish: FINISH.paint },
    also: [{ faces: 175 }, { faces: RIVER }],
    storeys: 3,
    datum: 3.0,
    eaves: 10.6,
    top: 13.3,
    roof: { s: 'g', d: 85 },
    note: 'Two houses, plastered, three storeys, the long entrance front facing south to the cove and the east end standing over the river.',
  },
  {
    k: 3286,
    at: [-303.4, 98.5],
    name: 'The Running Tide (1 Ferry Slip)',
    entry: '1197523',
    front: { finish: FINISH.stucco, wall: WHITE, flags: 0 },
    side: { finish: FINISH.paint },
    also: [{ faces: RIVER, finish: FINISH.slateAbove }],
    storeys: 3,
    eaves: 10.6,
    top: 13.3,
    extras: (h, ring) => [bay(ring, RIVER, 0.27, 2.0, h, 1, 2, JOINERY), bay(ring, RIVER, 0.73, 2.0, h, 1, 2, JOINERY)],
    note: 'One room wide to the slip, plaster lined as ashlar; its long side to the river slate-hung above the ground floor, with two canted bays on the first floor.',
  },
  {
    k: 3289,
    at: [-307.9, 98.1],
    name: '3 Ferry Slip',
    entry: '1208930',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.paint },
    storeys: 3,
    eaves: 10.6,
    top: 13.3,
    note: 'One of a pair, each one room wide: three storeys, plaster lined as ashlar, twelve-pane sashes.',
  },
  {
    k: 3290,
    at: [-312.5, 97.7],
    name: '5 Ferry Slip',
    entry: '1208930',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.paint },
    storeys: 3,
    eaves: 10.6,
    top: 13.3,
    note: 'The other of the pair.',
  },
  {
    k: 3287,
    at: [-305.0, 112.4],
    name: '1 and 2 Sunderland Terrace',
    entry: '1197583',
    front: { finish: FINISH.paint, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    also: [{ faces: SLIP_S }],
    back: [SLIP_N],
    storeys: 3,
    eaves: 10.6,
    top: 13.4,
    note: 'Sixteenth or seventeenth-century in origin: three storeys, a plastered front to the south, bare rubble behind.',
  },
  {
    k: 3264,
    at: [-290.6, 114.2],
    name: 'Hope Cottage (3 Sunderland Terrace)',
    entry: '1292222',
    front: { finish: FINISH.paint, wall: BUFF, flags: 0 },
    side: { finish: FINISH.rubble },
    also: [{ faces: SLIP_S }],
    back: [SLIP_N],
    storeys: 3,
    eaves: 10.6,
    top: 13.4,
    note: 'Three storeys, a plastered front of three windows, rubble behind, gable-ended.',
  },
  {
    k: 3255,
    at: [-283.0, 115.2],
    name: '4 Sunderland Terrace and Tippers Quay',
    entry: '1197584',
    front: { finish: FINISH.paint, wall: WHITE, flags: 0 },
    side: { finish: FINISH.rubble },
    also: [{ faces: SLIP_S }, { faces: 83 }],
    back: [SLIP_N],
    storeys: 2,
    eaves: 7.9,
    top: 11.0,
    extras: (h, ring) => [dormer(ring, SLIP_S, 0.12, 0.4, h, WHITE, h.roof), dormer(ring, SLIP_S, 0.6, 0.88, h, WHITE, h.roof), dormer(ring, SLIP_N, 0.12, 0.4, h, 0x8a8378, h.roof), dormer(ring, SLIP_N, 0.6, 0.88, h, 0x8a8378, h.roof)],
    note: 'A warehouse, probably of the eighteenth century: two storeys and attics, plastered to the front and rubble behind, two gabled dormers front and back.',
  },
  // ---- Kingswear. No list entry and no source within reach describes the Ship Inn: a village inn's plain painted
  // front with dark joinery, on the two outlines beside the church (E, docs/1967/landmarks-audit.md §4).
  {
    k: 3499,
    at: [76.1, 56.2],
    name: 'The Ship Inn, Higher Street, Kingswear',
    entry: '-',
    front: { finish: FINISH.paint, wall: 0xeae6da, flags: FLAG.plinth | FLAG.darkJoinery },
    side: { finish: FINISH.paint },
    storeys: 2,
    datum: 12.6,
    note: 'A village inn beside the church: a white-painted front with dark joinery, its door on the street (estimated: not listed, and nothing within reach describes it).',
  },
  {
    k: 3497,
    at: [83.1, 62.1],
    name: 'The Ship Inn (its range on Higher Street)',
    entry: '-',
    front: { finish: FINISH.paint, wall: 0xeae6da, flags: FLAG.plinth | FLAG.darkJoinery },
    side: { finish: FINISH.paint },
    note: 'The range next to it, taken as part of the inn (estimated).',
  },
];

const BY_NUMBER = new Map(LISTED_HOUSES.map((h) => [h.k, h]));

/** The listed house with this number, if the table has one. */
export function listedHouse(k: number): ListedHouse | undefined {
  return BY_NUMBER.get(k);
}

/** A building's data with a listed house's heights and roof in place of the data's. */
export function listedData<T extends { e?: number; t: number; s?: string; d?: number }>(b: T, h: ListedHouse): T {
  return { ...b, e: h.eaves ?? b.e, t: h.top ?? b.t, s: h.roof?.s ?? b.s, d: h.roof && 'd' in h.roof ? h.roof.d : b.d } as T;
}

/** The facade of a listed house: its entry's walling in place of the rule's draw; the rule's soot and nothing else. */
export function listedFacade(rule: FacadeChoice, h: ListedHouse): FacadeChoice {
  const wall = paintOf(h.front.wall);
  const side = h.side.finish === FINISH.rubble ? STONE : h.side.finish === FINISH.slate ? SLATE_WALL : paintOf(h.side.wall ?? h.front.wall);
  return { wall, roof: h.tile ? TILE_ROOF : slateRoof(h.k), finish: h.front.finish, flags: (h.front.flags ?? 0) | (rule.flags & FLAG.sooty), side: { wall: side, finish: h.side.finish } };
}

/** Does a wall whose outward bearing is `brg` face `deg` (within 40°)? */
export function facesBearing(brg: number, deg: number): boolean {
  return Math.abs(((brg - deg + 540) % 360) - 180) <= 40;
}
