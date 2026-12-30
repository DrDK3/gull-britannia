import * as THREE from 'three';
import { KIT_FACE, facingDir, type Extra, type Kit } from '../landmarks';
import { DRESS } from '../landmarks67/surfaces';
import { Bits } from '../landmarks67/close'; // Gull Britannia: (bays)
import { Front } from '../landmarks67/front';
import { arc, cresting, sheet } from '../landmarks67/trim'; // Gull Britannia: (bays)
import { BAY, baysFor } from './bays'; // Gull Britannia: (kingswear7)
import { STOREY, profileAt } from './streetFit'; // Gull Britannia: (walls12)
import { RAISE_STEP, raiseFor } from './wallPlan'; // Gull Britannia: (walls12)
import { GARDEN_BRICK } from '../kingswearShore';
import { eastWarehouse, farmPorch, garageDetails, hallDetails, potteryStores, sailLoftBoarding, schoolDetails, storeDetails, westWarehouseBoarding } from '../layout67/was67Kit'; // Gull Britannia: (was67)
import { embankmentStore, paintWorks, paintWorksNorth, worksShed } from '../layout67/works67Kit'; // Gull Britannia: (roofs12)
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
  /** Gull Britannia: (walls12) the ground a wall of it believes: from 0 at the wall's start to 1 at its end, and m ODN (streetFit.ts faceProfile). */
  ground?: (a: readonly [number, number], b: readonly [number, number]) => readonly (readonly [number, number])[];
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
  front: { finish: number; wall: number; flags?: number; /** Its framing shown above the shop, dark on pale (a shop by rule only). */ timber?: 'dark' };
  /** Every other wall: a FINISH, and a colour where it is painted (the front's when none is given). */
  side: { finish: number; wall?: number };
  /** Walls that are fronts whether a street runs under them or not, by the bearing they face; in their own finish if given. */
  also?: readonly { faces: number; finish?: number }[];
  /** Walls that are backs even on a street, by the bearing they face: they take the side's finish. */
  back?: readonly number[];
  /**
   * Walls that are not fronts and are hung with slate, by the bearing they face; or its exposed gables. With `above`, from
   * the first floor up over the side's own finish (R-36, R-37 of docs/1967/buildings-record.md).
   */
  slate?: 'gables' | { faces: readonly number[]; above?: true };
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
  /** A hipped roof's one stack at the other end of its ridge (the bank's: clear of the line from File 3's nest to the tower). */
  stackFar?: true;
  /** The trade of its shop, where the rule makes it a shop (a word of src/render/fabric/shops.ts TRADES). */
  shop?: string;
  /** Drawn as its ranges (src/render/layout67/plan.ts KINGSWEAR_HOUSES, TOWN_BLOCKS): the line gives the walling, and what stands on each range. */
  parts?: true;
  /**
   * The outline is a row of houses: the terrace rule cuts it as it cuts any terrace (src/render/fabric/terrace.ts), and
   * every house takes this line's walling and extras, `storeys` high at its own step of the street (the rule's own count
   * where none is given). A row has no `datum`, `eaves`, `top` or `roof` of its own: each house has its own.
   */
  row?: true;
  /**
   * A row on a level street: the level every house stands at (m above datum). For a row the rule would step by a lane
   * climbing behind it (Roseville Street) or would not cut at all (Newport Street's south-east side); its eaves are
   * then its storeys over this level, whatever road runs along its back.
   */
  level?: number;
  /**
   * A row's houses that differ from the rest, by their place in it (0 at the start of the terrace's spine): a house's own
   * walling, and `tall`, its own storeys at the street, which make it taller or lower than its neighbours (Bay Tree
   * Cottage, four storeys at the end of a row of two; Ashleigh Flat, three among cottages of two and a half).
   */
  houses?: Readonly<Record<number, { front?: ListedHouse['front']; side?: ListedHouse['side']; tall?: number }>>;
  /** A row's painted fronts, house by house from the low end of its long axis, taken in turn (the front's colour when none). */
  paints?: readonly number[];
  /**
   * What stands on its walls (src/render/landmarks.ts Extra; solid unless built into `kit.thin`). `i` is the house of a
   * row (0 at the low end of its long axis) or the range of a house drawn as its parts, and the ring is that house's.
   */
  extras?: (h: ListedLevels, ring: Ring, i?: number) => Extra[];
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
/** Concrete steps and paths, and a garden's weathered rendered walls (kingswear6). */
const PAVING = 0x9a968d;
const GARDEN_WALL = 0x8e8a80;
const TILE = 0x8a5040;
const SLATE_HUNG = 0x5d6268;
const BRICK = 0x8e4a3c;
const RUBBLE = 0x8b857a;
const OAK = 0x2a211a;
/** The quay's side of Bayard's Cove's houses, and the sides of the houses round the lower ferry (bearings a wall faces). */
const QUAY = 70;
/** The fronts of the Quay's west side, and of Fairfax Place's two sides. */
const QUAYSIDE = 78;
const FAIRFAX_W = 92;
const FAIRFAX_E = 268;
const RIVER = 85;
const SLIP_S = 174;
const SLIP_N = 353;
/** Foss Street's two sides, Market Street's east side and Charles Street's west. */
const FOSS_W = 68;
const FOSS_E = 250;
const MARKET = 250;
const CHARLES = 71;
/** Victoria Road's two sides, and Clarence Street's south-east side. */
const VIC_S = 340;
const VIC_N = 160;
const CLAR_SE = 335;
/** The glazed tile of an inn's ground floor (pale green; the entry's brewery panel is not drawn: no trade names). */
const TILE_GREEN = 0xa3b392;
/** Yellow stock brick (Paradise Point at Warfleet). */
const YELLOW_BRICK = 0xc7b78d;

/** A wall of a house by the bearing it faces: the longest such, or the one whose middle is nearest a point (deg, e, n). */
type Face = number | readonly [number, number, number];

function wallOf(ring: Ring, face: Face): [[number, number], [number, number]] {
  if (typeof face === 'number') return facingDir(ring, face, 40);
  const [deg, e, n] = face;
  let best: [[number, number], [number, number]] | undefined;
  let bestD = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    // The ring is counter-clockwise: the outside is on the right of a to b.
    const brg = (Math.atan2(b[1] - a[1], -(b[0] - a[0])) * 180) / Math.PI;
    if (!facesBearing(brg, deg)) continue;
    const d = Math.hypot((a[0] + b[0]) / 2 - e, (a[1] + b[1]) / 2 - n);
    if (d < bestD) {
      bestD = d;
      best = [a, b];
    }
  }
  return best ?? facingDir(ring, deg, 40);
}

/** The piece of the wall facing `deg` from f0 to f1 of its length. */
function piece(ring: Ring, deg: Face, f0: number, f1: number): [[number, number], [number, number]] {
  const [a, b] = wallOf(ring, deg);
  const at = (f: number): [number, number] => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  return [at(f0), at(f1)];
}

/**
 * A canted bay window on the wall facing `deg`, at `f` along it, from the floor of storey `from` up to the floor of
 * storey `to` (0 is the ground floor, so a first-floor oriel is 1, 2 and a bay through the first and second floors
 * 1, 3): three faces of painted timber on a moulded base under a flat lead cap, and on every storey a sash to each face.
 * The body, base and cap are solid; the sashes (frame, glass, meeting rail and glazing bars) are drawing only, so a
 * change to the glazing is no bake. (bays) With `near` it has the landmarks' near level too: the sashes one before the
 * other in their frames, a panel in each apron and a moulded cornice (landmarks67/close.ts).
 */
function bay(ring: Ring, deg: Face, f: number, width: number, h: ListedLevels, from: number, to: number, body = h.wall, near = false): Extra {
  // A bay with no room is an error: written 1, 1, or under eaves too low for it, it once drew nothing and said nothing
  // (sixteen were so written).
  const y0 = h.datum + h.storey * from + 0.3;
  const y1 = Math.min(h.eaves - 0.25, h.datum + h.storey * to - 0.3);
  if (to <= from || y1 - y0 < 1.2) throw new Error(`bay: no room between floors ${from} and ${to} (${y0.toFixed(1)} to ${y1.toFixed(1)} m)`);
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const K = kit.thin;
      const uc = F.length * f;
      const depth = 0.55;
      const hw = width / 2;
      const fw = hw - depth * 0.6;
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
        const c = near ? kit.thin.close : undefined;
        const M = F.m(mu, 0, mv, turn);
        const apron = new Bits();
        if (c) {
          const top = new Bits().box(-l / 2 - 0.03, l / 2 + 0.03, y1 - 0.09, y1, 0.05, 0.15, true);
          for (let k = 0, n = Math.max(3, Math.round(l / 0.18)); k < n; k++) top.box(-l / 2 + (l * (k + 0.5)) / n - 0.04, -l / 2 + (l * (k + 0.5)) / n + 0.04, y1 - 0.17, y1 - 0.09, 0.05, 0.12, true);
          top.add(c, M, JOINERY);
        }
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
          if (!c) continue;
          const mid = sill + gh / 2;
          const b = new Bits().frame(-gw / 2, gw / 2, sill, head, 0.07, 0.05, 0.13);
          b.box(-gw / 2, gw / 2, mid - 0.025, mid + 0.03, 0.09, 0.15, true).box(-gw / 2 - 0.1, gw / 2 + 0.1, sill - 0.13, sill - 0.05, 0.05, 0.19, true);
          b.add(c, M, JOINERY);
          const foot = st === from ? y0 + 0.06 : floor - 0.2;
          if (sill - 0.2 - foot > 0.3) apron.frame(-gw / 2 + 0.05, gw / 2 - 0.05, foot + 0.07, sill - 0.22, 0.05, 0.05, 0.1, true);
        }
        if (c) apron.add(c, M, body);
      }
    },
  };
}

/** Louvred shutters' green (Kittery Court; the colour is an estimate). */
const SHUTTER = 0x4d5f4c;

/** Gull Britannia: (kingswear7) a stack of old brick `long` m by 0.6 m at (e, n), its long side on `bearing`, with its pots. Solid. */
function brickStack(at: readonly [number, number], bearing: number, y0: number, y1: number, long: number): Extra {
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const plain = kit.surface;
      kit.surface = KIT_FACE.brick;
      kit.box(at[0], y0, at[1], 0.6, y1 - y0, long, bearing, GARDEN_BRICK);
      kit.surface = plain;
      kit.box(at[0], y1, at[1], 0.74, 0.12, long + 0.14, bearing, 0x8a5342);
      const t = (bearing * Math.PI) / 180;
      const n = Math.max(1, Math.round(long / 0.55) - 1);
      for (let k = 0; k < n; k++) {
        const d = (k - (n - 1) / 2) * 0.5;
        kit.thin.add(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 8), new THREE.Matrix4().makeTranslation(at[0] + Math.sin(t) * d, y1 + 0.33, -(at[1] + Math.cos(t) * d)), 0xa8654a);
      }
    },
  };
}

/**
 * Gull Britannia: (kingswear7) louvred shutters folded back each side of every window of the wall facing `deg`: on the
 * wall's own bays (./bays.ts), from sill to head as the shader draws a sash (src/render/fabric/facade.ts). Drawing only.
 */
function shutters(ring: Ring, deg: Face, h: ListedLevels, hex: number): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const { n, w } = baysFor(F.length);
      const floors = Math.max(1, Math.round((h.eaves - h.datum) / h.storey));
      for (let st = 1; st < floors; st++) {
        const y0 = h.datum + h.storey * (st + 0.17);
        const y1 = h.datum + h.storey * (st + (st === floors - 1 ? 0.72 : 0.85));
        for (let k = 0; k < n; k++) for (const side of [-1, 1]) {
          const u = (k + 0.5) * w + side * (BAY * 0.2 + 0.3);
          F.box(kit.thin, u, y0, 0.03, 0.46, y1 - y0, 0.05, hex);
          const slats = Math.floor((y1 - y0 - 0.16) / 0.11);
          for (let q = 0; q < slats; q++) F.box(kit.thin, u, y0 + 0.1 + q * 0.11, 0.06, 0.34, 0.03, 0.03, 0x3c4b3b);
        }
      }
    },
  };
}

/**
 * Gull Britannia: (kingswear7) flat arches of brick over every window of the wall facing `deg`, on its own bays; with
 * `jambs`, brick down both sides too. Drawing only.
 * (walls12, H-17) Over a window the wall draws and nowhere else: the wall's shader leaves out a window whose sill the ground
 * has reached (facade.ts, `okHere`), and lifts the ground floor's sills where that saves them (wallPlan.ts raiseFor), so the
 * heads ask the same ground. Laid at every bay of every storey they stood over nothing up the Almshouses' west wall.
 */
function brickHeads(ring: Ring, deg: Face, h: ListedLevels, hex: number, jambs = false): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const { n, w } = baysFor(F.length);
      const floors = Math.max(1, Math.round((h.eaves - h.datum) / h.storey));
      const half = BAY * 0.2 + 0.04;
      const prof = h.ground?.(a, b);
      const under = (u: number) => (prof ? profileAt(prof, u / F.length) : -Infinity);
      const raise = prof ? (raiseFor(F.length, (u) => ((under(u) - h.datum) * STOREY) / h.storey) * RAISE_STEP * h.storey) / STOREY : 0;
      const lift = (st: number) => (st === 0 ? raise : 0);
      for (let st = 0; st < floors; st++) {
        const y0 = h.datum + h.storey * (st + 0.17);
        const y1 = h.datum + h.storey * (st + (st === floors - 1 && st > 0 ? 0.72 : 0.85));
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) * w;
          if (Math.max(under(u - half), under(u + half)) + (0.4 * h.storey) / STOREY > y0 + lift(st)) continue;
          F.box(kit.thin, u, y1, 0.02, half * 2 + 0.3, 0.26, 0.05, hex);
          if (jambs) for (const s of [-1, 1]) F.box(kit.thin, u + s * (half + 0.07), y0 + lift(st), 0.02, 0.16, y1 - y0 - lift(st), 0.05, hex);
        }
      }
    },
  };
}

/** Gull Britannia: (kingswear7) plain recessed archways on the ground floor of the wall facing `deg`, glazed, under flat brick arches. Drawing only. */
function archways(ring: Ring, deg: Face, h: ListedLevels, at: readonly number[], hex: number): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const { n, w } = baysFor(F.length);
      for (const f of at) {
        const u = (Math.min(n - 1, Math.floor(f * n)) + 0.5) * w;
        F.box(kit.thin, u, h.datum, 0.03, 1.7, 2.25, 0.05, 0x2a2f33);
        for (const x of [-0.85, -0.28, 0.28, 0.85]) F.box(kit.thin, u + x, h.datum, 0.06, 0.07, 2.25, 0.05, JOINERY);
        for (const y of [0.7, 1.4]) F.box(kit.thin, u, h.datum + y, 0.06, 1.7, 0.05, 0.05, JOINERY);
        F.box(kit.thin, u, h.datum + 2.25, 0.05, 2.1, 0.3, 0.09, hex);
      }
    },
  };
}

/**
 * Gull Britannia: (bays, R-38) the Floating Bridge Inn's range: the old carriage entrance at its left end under a
 * segmental head, its boarded doors shut, and pierced crested tiles along the ridge over the inn's part (E: how much of
 * it). Drawing only.
 */
function ferryInn(ring: Ring, deg: Face, h: ListedLevels): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const K = kit.thin;
      const u = 1.75;
      const w = 2.5;
      const y = h.datum - 0.1;
      const M = F.m(0, 0, 0);
      const head = arc(u, y + 1.95, w, 0.4, 10);
      // The surround stands before the painted window it takes the place of.
      sheet(K, M, [[u - w / 2 - 0.22, y], [u + w / 2 + 0.22, y], ...arc(u, y + 1.97, w + 0.44, 0.58, 10).reverse()], 0.16, h.wall);
      sheet(K, M, [[u - w / 2, y], [u + w / 2, y], ...head.slice().reverse()], 0.17, 0x2c3a33);
      const n = new Bits().run(arc(u, y + 1.96, w + 0.2, 0.5, 10), 0.2, 0.1, 0.22).box(u - w / 2 - 0.2, u - w / 2, y, y + 1.96, 0.1, 0.22).box(u + w / 2, u + w / 2 + 0.2, y, y + 1.96, 0.1, 0.22);
      n.add(K, M, h.wall);
      const d = new Bits();
      for (let k = 0; k < 12; k++) d.box(u - w / 2 + (w * k) / 12 + 0.012, u - w / 2 + (w * (k + 1)) / 12 - 0.012, y + 0.05, y + 1.9, 0.17, 0.185);
      for (const s of [-1, 1]) for (const q of [0.45, 1.55]) d.box(u + (s < 0 ? -w / 2 + 0.03 : 0.12), u + (s < 0 ? -0.12 : w / 2 - 0.03), y + q, y + q + 0.07, 0.185, 0.2);
      d.add(K.close, M, 0x2c3a33);
      // The ridge is over the middle of the range's depth.
      const depth = Math.max(...ring.map((p) => -F.uv(p[0], p[1])[1]));
      cresting(K, F.en(F.length * 0.62, -depth / 2), F.en(F.length - 0.5, -depth / 2), h.top, 0x7a4a3a);
    },
  };
}

/** Gull Britannia: (kingswear7) paired brackets under the eaves of the wall facing `deg`, a pair to each pier. Drawing only. */
function eavesBrackets(ring: Ring, deg: Face, h: ListedLevels): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const { n, w } = baysFor(F.length);
      for (let k = 0; k <= n; k++) for (const d of [-0.16, 0.16]) F.box(kit.thin, Math.max(0.12, Math.min(F.length - 0.12, k * w + d + (k === 0 ? 0.2 : k === n ? -0.2 : 0))), h.eaves - 0.42, 0.14, 0.1, 0.36, 0.28, JOINERY);
    },
  };
}

/** Gull Britannia: (kingswear7) a half-round porch on four columns before the door, `f` along the wall facing `deg`. Its roof is solid. */
function columnPorch(ring: Ring, deg: Face, f: number, h: ListedLevels): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const u = F.length * f;
      const y = h.datum + 2.55;
      const half = (r: number, y0: number, tall: number, hex: number, k: Kit) => k.add(new THREE.CylinderGeometry(r, r, tall, 16, 1, false, -Math.PI / 2, Math.PI), F.m(u, y0 + tall / 2, 0), hex);
      half(1.45, y, 0.26, JOINERY, kit);
      half(1.35, y + 0.26, 0.06, LEAD, kit);
      half(1.5, h.datum - 0.4, 0.45, 0x9a958a, kit);
      for (const q of [0.12, 0.38, 0.62, 0.88]) {
        const t = Math.PI * q;
        kit.thin.add(new THREE.CylinderGeometry(0.1, 0.12, 2.5, 10), F.m(u - Math.cos(t) * 1.25, h.datum + 1.3, Math.sin(t) * 1.25), JOINERY);
      }
    },
  };
}

/** A small gable standing on the eaves of the wall facing `deg` (a gabled dormer), from f0 to f1 of the wall. */
function dormer(ring: Ring, deg: Face, f0: number, f1: number, h: ListedLevels, wall: number, roof: number): Extra {
  const [a, b] = piece(ring, deg, f0, f1);
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { kind: 'gables', a, b, count: 1, eavesM: h.eaves - 0.05, rise: Math.min(1.5, w * 0.5), depth: 1.7, wall, roof, board: JOINERY };
}

/**
 * Bargeboards up the two slopes of the gable end that faces `deg`, and a finial at its apex, on a roof whose ridge runs
 * on the bearing `ridge` (as src/render/dart.ts draws a gabled roof: the ridge over the middle of the outline).
 * Drawing only.
 */
function bargeboards(ring: Ring, deg: Face, ridge: number, h: ListedLevels, hex: number): Extra {
  const [a, b] = wallOf(ring, deg);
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

/**
 * A gable over the whole front that faces `deg`, standing on its eaves with its roof running back `depth` m into the
 * house's own (a merchant's house end on to the street under a roof that runs with it), and an attic light in it.
 * Solid, but for the light.
 */
function frontGable(ring: Ring, deg: Face, h: ListedLevels, rise: number, depth: number, wall: number, timber?: number, f0 = 0, f1 = 1): Extra[] {
  const [a, b] = piece(ring, deg, f0, f1);
  const gable: Extra = { kind: 'gables', a, b, count: 1, eavesM: h.eaves - 0.05, rise, depth, wall, roof: h.roof, board: timber ?? JOINERY, ...(timber !== undefined ? { timber } : {}) };
  const light: Extra = {
    kind: 'kit',
    build: (kit: Kit) => {
      if (timber !== undefined || rise < 2.2) return;
      const F = new Front(a, b);
      const K = kit.thin;
      const y = h.eaves + 0.35;
      F.box(K, F.length / 2, y - 0.06, 0.16, 1.02, 1.22, 0.03, JOINERY);
      F.box(K, F.length / 2, y, 0.18, 0.9, 1.1, 0.03, GLASS);
      F.box(K, F.length / 2, y + 0.52, 0.2, 0.9, 0.05, 0.02, JOINERY);
      F.box(K, F.length / 2, y, 0.2, 0.04, 1.1, 0.02, JOINERY);
    },
  };
  return [gable, light];
}

/** `count` small gables side by side over the wall that faces `deg`, each over a first-floor window. Solid. */
function gablesOver(ring: Ring, deg: Face, h: ListedLevels, count: number, rise: number, wall: number): Extra {
  const [a, b] = wallOf(ring, deg);
  return { kind: 'gables', a, b, count, eavesM: h.eaves - 0.6, rise, depth: 2.4, wall, roof: h.roof, board: JOINERY };
}

/**
 * The jetties of a timber-framed front: at each of these floors a moulded beam across the wall that faces `deg`, a
 * hand proud of it, on shaped brackets. Drawing only: the wall itself stays where the outline has it.
 */
function jetties(ring: Ring, deg: Face, h: ListedLevels, floors: readonly number[], hex: number): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const K = kit.thin;
      for (const k of floors) {
        const y = h.datum + h.storey * k;
        if (y > h.eaves - 0.5) continue;
        F.box(K, F.length / 2, y - 0.14, 0.07, F.length, 0.24, 0.14, hex);
        F.box(K, F.length / 2, y + 0.1, 0.09, F.length, 0.05, 0.18, hex);
        const n = Math.max(2, Math.round(F.length / 1.5));
        for (let i = 0; i <= n; i++) {
          const u = 0.12 + ((F.length - 0.24) * i) / n;
          F.box(K, u, y - 0.44, 0.05, 0.12, 0.3, 0.1, hex);
        }
      }
    },
  };
}

const STONE_HEX = 0x9d978b;
/** A doorway under a cranked (four-centred) arch, `f` of the way along the wall: stone jambs, a planked leaf. Drawing only. */
function gothicDoor(ring: Ring, deg: Face, f: number, h: ListedLevels, stone: number, leaf: number): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const K = kit.thin;
      const u = F.length * f;
      const y = h.datum;
      F.box(K, u, y, 0.06, 1.28, 2.1, 0.12, stone);
      F.box(K, u, y, 0.08, 0.96, 1.85, 0.13, leaf);
      // The head: the stone and the leaf each come in to a point under a curve (the lead: in steps it read as a toy's).
      K.add(pointedHead(1.28, 0.52, 0.12, 0.12), F.m(u, y + 2.1, 0), stone);
      K.add(pointedHead(0.96, 0.44, 0.145, 0.13), F.m(u, y + 1.85, 0), leaf);
    },
  };
}

/**
 * The head of a pointed doorway in a wall's own frame: `w` wide at its springing and `rise` to its point, its face `z`
 * out from the wall and `d` deep. Upright at the springing and meeting at an angle, as a depressed pointed arch does.
 * The face and the arch's back are drawn; what lies against the wall is not.
 */
export function pointedHead(w: number, rise: number, z: number, d: number): THREE.BufferGeometry {
  const N = 6;
  const at = (i: number): [number, number] => {
    const t = i / N - 1;
    return [(t * w) / 2, rise * Math.sqrt(Math.max(0, 1 - Math.abs(t)))];
  };
  const q: number[] = [];
  for (let i = 0; i < 2 * N; i++) {
    const [x0, y0] = at(i);
    const [x1, y1] = at(i + 1);
    q.push(0, 0, z, x1, y1, z, x0, y0, z);
    q.push(x0, y0, z, x1, y1, z, x1, y1, z - d, x0, y0, z, x1, y1, z - d, x0, y0, z - d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
  return g;
}

/** A moulded cornice under the eaves or the parapet of the wall that faces `deg`. Drawing only. */
/**
 * The bank's lead flat (BANK_FLAT): a boxed flat of lead on the ridge of its hipped roof, where File 3's nest is. Solid;
 * its rolls and capping are drawing only. A flat on a bank's roof is common enough, but that this bank had one is the
 * game's own (docs/1967/landmarks-audit.md): the nest's old roof, forty metres to the south, cannot see the Boat Float
 * over the bank at its true three storeys.
 */
export const BANK_FLAT = { k: 3084, e: -320.89, n: 346.0, long: 3.4, wide: 1.7, over: 0.05 } as const;

function leadFlat(ring: Ring, deg: Face, h: ListedLevels): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const [u, v] = F.uv(BANK_FLAT.e, BANK_FLAT.n);
      const { long, wide, over } = BANK_FLAT;
      // From where the slopes meet its sides (the roof falls from the ridge at the hip's own pitch) to just over the ridge.
      const tall = 0.7;
      F.box(kit, u, h.top + over - tall, v, long, tall, wide, LEAD);
      const K = kit.thin;
      // (leads) Its rolls are the sheet's own now, in paint, lit by where the sun is (leadFlat.ts).
      const was = K.surface;
      K.surface = DRESS.leadFlat;
      F.box(K, u, h.top + over, v, long + 0.1, 0.03, wide + 0.1, 0x7a7e82);
      K.surface = was;
    },
  };
}

function cornice(ring: Ring, deg: Face, h: ListedLevels, hex: number): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      F.box(kit.thin, F.length / 2, h.eaves - 0.62, 0.05, F.length, 0.2, 0.1, hex);
      F.box(kit.thin, F.length / 2, h.eaves - 0.42, 0.07, F.length, 0.1, 0.14, hex);
    },
  };
}

/** Gabled porches standing out from the wall that faces `deg`, at these places along it, each on a landing `drop` m deep. Solid. */
function porches(ring: Ring, deg: Face, h: ListedLevels, at: readonly number[], foot: number, drop: number, wall: number, pairs: readonly number[] = []): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const w = 2.0;
      const out = 1.3;
      const tall = 2.3;
      for (const f of at) {
        const u = F.length * f;
        F.box(kit, u, foot - drop, out / 2 + 0.2, w + 0.5, drop, out + 0.4, wall);
        F.box(kit, u, foot, out / 2, w, tall, out, wall);
        // The porch's own gabled roof, its ridge square to the wall.
        const shape = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.15, 0), new THREE.Vector2(w / 2 + 0.15, 0), new THREE.Vector2(0, 1.0)]);
        kit.add(new THREE.ExtrudeGeometry(shape, { depth: out + 0.15, bevelEnabled: false }), F.m(u, foot + tall, 0), h.roof);
        // (the lead, O-62) A pair's doors side by side under the one hood, where `pairs` names this porch.
        if (pairs.includes(f)) for (const side of [-0.5, 0.5]) F.box(kit.thin, u + side, foot, out + 0.02, 0.8, 1.95, 0.04, DARK);
        else F.box(kit.thin, u, foot, out + 0.02, 0.9, 1.95, 0.04, DARK);
      }
    },
  };
}

/**
 * A verandah across the ground floor of the wall that faces `deg` (from f0 to f1 of it): slender posts in `bays` bays
 * under a shallow roof of glass with a leaded head, `out` m deep, on a paved step. Drawing only (the fine kit), as the
 * balconies are.
 */
function verandah(ring: Ring, deg: Face, h: ListedLevels, bays: number, hex: number, out = 1.7, f0 = 0, f1 = 1): Extra {
  const [a, b] = piece(ring, deg, f0, f1);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const F = new Front(a, b);
      const K = kit.thin;
      const x0 = 0.3;
      const x1 = F.length - 0.3;
      const mid = (x0 + x1) / 2;
      const y = h.datum + h.storey - 0.3;
      // The roof in two falls, a fascia along its edge, the posts under it and the step they stand on.
      F.box(K, mid, y, out * 0.25, x1 - x0, 0.05, out * 0.5, LEAD);
      F.box(K, mid, y - 0.16, out * 0.75, x1 - x0, 0.05, out * 0.5 + 0.1, 0x9fb0b4);
      F.box(K, mid, y - 0.32, out, x1 - x0, 0.16, 0.06, hex);
      for (let k = 0; k <= bays; k++) F.box(K, x0 + ((x1 - x0) * k) / bays, h.datum + 0.1, out, 0.09, y - 0.42 - h.datum, 0.09, hex);
      F.box(K, mid, h.datum, out / 2 + 0.05, x1 - x0, 0.1, out + 0.1, 0x8d8a82);
    },
  };
}

/**
 * Battlements round the whole house: a parapet standing on the eaves with merlons along it, which hides the roof.
 * Drawing only (the fine kit).
 */
function battlements(ring: Ring, h: ListedLevels, hex: number): Extra {
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      const K = kit.thin;
      for (let i = 0; i < ring.length; i++) {
        const F = new Front(ring[i]!, ring[(i + 1) % ring.length]!);
        if (F.length < 0.6) continue;
        F.box(K, F.length / 2, h.eaves - 0.05, -0.1, F.length + 0.1, 0.5, 0.3, hex);
        const n = Math.max(1, Math.round(F.length / 1.3));
        for (let k = 0; k < n; k++) F.box(K, ((k + 0.5) * F.length) / n, h.eaves + 0.45, -0.1, (F.length / n) * 0.55, 0.4, 0.3, hex);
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
    slate: { faces: [SLIP_N] },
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
    slate: { faces: [SLIP_N] },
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
  // ---- (market, O-66) The George & Dragon in Mayor's Avenue: not listed; the data's height there is the default, and
  // drawn from it the inn was a bungalow. Two storeys over the avenue, its door and board on the avenue (E,
  // docs/1967/market.md §7). A changed eaves and roof: a bake.
  {
    k: 2890,
    at: [-393.5, 536.8],
    name: 'The George & Dragon, Mayor\'s Avenue',
    entry: '-',
    front: { finish: FINISH.paint, wall: 0xf0ead8, flags: FLAG.plinth | FLAG.darkJoinery },
    side: { finish: FINISH.paint },
    storeys: 2,
    datum: 2.85,
    eaves: 9.0,
    top: 11.6,
    note: 'An inn since at least 1823: a painted front with dark joinery, two storeys over the avenue, its door and name board on the avenue (estimated: not listed, and no source within reach gives its height).',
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

  // ---- Kingswear's other old houses.
  {
    k: 3504,
    at: [60.8, 2.0],
    name: "Sarah Roope's Almshouses, Kingswear",
    entry: '1108542',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.slate },
    storeys: 3,
    datum: 16.4,
    eaves: 24.6,
    top: 26.2,
    roof: { s: 'h' },
    extras: (h, ring) => [brickHeads(ring, 270, h, 0x9a5a45), brickHeads(ring, 90, h, 0x9a5a45), archways(ring, 270, h, [0.25, 0.5, 0.75], 0x9a5a45), brickStack([60.7, -6.2], 90, h.top - 1.4, h.top + 1.3, 1.2), brickStack([60.7, 10.4], 90, h.top - 1.4, h.top + 1.3, 1.2), brickStack([62.4, 2.0], 0, h.eaves - 0.2, h.top + 1.1, 1.0)],
    note: '(kingswear7) Red brick flat arches to every opening, three plain recessed archways to the lower road (which wall and which floor are estimated) and brick stacks at the ends and the middle of the back, as the entry says. Five almshouses and a schoolroom of 1840 on the island between the two roads above the church: slate rubble, three storeys to the lower road, slate-hung at its south end, a hipped roof. One building: the terrace rule does not cut it.',
  },
  {
    k: 3820,
    at: [528.5, 377.4],
    name: 'Church Park Cottages, Kingswear',
    entry: '1146576',
    front: { finish: FINISH.rubble, wall: RUBBLE, flags: FLAG.quoins },
    side: { finish: FINISH.slate },
    also: [{ faces: 326 }],
    storeys: 2,
    datum: 13.2,
    eaves: 19.0,
    top: 22.2,
    extras: (h, ring) => [gablesOver(ring, 326, h, 6, 1.5, RUBBLE), porches(ring, 326, h, [0.085, 0.335, 0.665, 0.915], h.datum, 1.2, RUBBLE), brickHeads(ring, 326, h, 0xe6e2d8, true)],
    note: 'Six coastguard cottages of 1866 above Waterhead Creek: stone rubble with dressed quoins, slate-hung ends, a steep slate roof with a gable over each first-floor window and four gabled porches. The data stands them 2.4 m above the bank before them; they are let down to a few steps above it.',
  },
  {
    k: 3510,
    at: [33, -45],
    name: 'Kittery Court, Kingswear',
    entry: '1308826',
    front: { finish: FINISH.stucco, wall: CREAM },
    side: { finish: FINISH.paint },
    parts: true,
    extras: (h, ring, i) => (i === 0 ? [shutters(ring, 242, h, SHUTTER), eavesBrackets(ring, 242, h), eavesBrackets(ring, 152, h), columnPorch(ring, 242, 0.375, h), bay(ring, 152, 0.27, 2.6, h, 0, 2), bay(ring, 152, 0.73, 2.6, h, 0, 2)] : []),
    note: 'A stuccoed house on the edge of the river, three storeys, with an older and lower wing to the north: drawn as its ranges (KINGSWEAR_HOUSES); this line gives the stucco and (kingswear7) what the entry says is on it: louvred shutters to the windows, paired brackets under the eaves, a porch on columns before the garden door and two bay windows of two storeys at the south end.',
  },
  // Gull Britannia: (kingswear7, O-83; the owner, 23 December) the two old houses beside the Yacht Club's slip.
  {
    k: 3516,
    at: [27, -16],
    name: 'The Priory, Kingswear',
    entry: '-',
    front: { finish: FINISH.roughcast, wall: 0xe2dccd, flags: FLAG.plinth | FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    parts: true,
    extras: (h, _ring, i) => (i === 0 ? [brickStack([23.4, -16.2], 79, h.top - 1.6, h.top + 1.3, 1.5), brickStack([30.6, -14.8], 79, h.top - 1.6, h.top + 1.3, 1.5), brickStack([27.6, -18.9], 79, h.eaves - 0.2, h.top + 0.7, 1.1)] : [brickStack([35.0, -7.2], 171, h.eaves - 0.2, h.top + 1.1, 1.0)]),
    note: "The house behind the Yacht Club, in its walled garden (the garden's gateway is entry 1324862; the house has none). A pale hipped house with several stacks in the air photograph of 1928; its roughcast, sashes and red brick stacks are estimates.",
  },
  {
    k: 3518,
    at: [15, -39],
    name: 'The old house on the sea wall, Kingswear',
    entry: '-',
    front: { finish: FINISH.paint, wall: WHITE, flags: FLAG.plinth | FLAG.darkJoinery },
    side: { finish: FINISH.paint },
    also: [{ faces: 253 }],
    parts: true,
    datum: 2.6,
    extras: (h, _ring, i) => (i === 0 ? [brickStack([12.9, -29.8], 164, h.datum - 0.6, h.top + 1.0, 0.9), brickStack([14.75, -35.2], 164, h.datum - 0.6, h.top + 1.0, 0.9)] : [brickStack([16.35, -48.1], 162, h.top - 1.4, h.top + 1.1, 0.8)]),
    note: 'Two whitewashed ranges end to end on the sea wall between the slip and Kittery Court: gabled, two storeys to the north with its stacks on the landward side, lower to the south (the sheets of about 1904 and 1960; the photograph of 1928).',
  },
  // (kingswear7) The tall house over the Square, from the same photograph.
  {
    k: 3509,
    at: [45, 12],
    name: 'The tall house over the Square, Kingswear',
    entry: '-',
    front: { finish: FINISH.paint, wall: WHITE, flags: FLAG.plinth | FLAG.sixPane },
    side: { finish: FINISH.paint },
    also: [{ faces: 262 }],
    // (The height the hill's rule had raised it to: a listed house is not raised, src/render/layout67/hillLift.ts.)
    eaves: 14.65,
    top: 18.15,
    extras: (h, ring) => [0.2, 0.5, 0.8].map((f) => dormer(ring, 262, f - 0.075, f + 0.075, h, WHITE, h.roof)),
    note: 'White, under a steep dark roof with three dormers to the river, in the air photograph of 1928 (a mansard there; drawn as the steep hip the data has). It was bare rubble by the rule.',
  },
  // (kingswear7) The Mill at Mill Bay Cove, which the data calls the Folly.
  {
    k: 3961,
    at: [1216, -534],
    name: 'The Mill at Mill Bay Cove, Kingswear',
    entry: '1308899',
    front: { finish: FINISH.rubble, wall: RUBBLE, flags: FLAG.noBoard },
    side: { finish: FINISH.rubble },
    extras: (h, ring) => [battlements(ring, h, 0x7d776c), { kind: 'turret', at: [1212.2, -530.4], radius: 1.5, sides: 12, fromM: h.datum - 3, toM: h.eaves + 2.2, walls: 0x7d776c }],
    note: 'An old limekiln made into a mill and boat house as a sham castle: slate rubble, battlements and a round turret. Its two round towers are drawn on the outline the data has, a square one.',
  },
  // (kingswear7) The Square's long white range, from the same photograph.
  {
    k: 3515,
    at: [28, 30],
    name: 'The long range on the Square, Kingswear',
    entry: '-',
    front: { finish: FINISH.paint, wall: WHITE, flags: FLAG.plinth },
    side: { finish: FINISH.paint },
    roof: { s: 'h' },
    extras: (h) => [16.5, 24.2, 32.2].map((e, i) => brickStack([e, [28.6, 30.3, 32.2][i]!], 78, h.top - 1.6, h.top + 1.1, 1.2)),
    note: 'A white range of two storeys under one hipped roof with three stacks along its ridge (the photograph of 1928).',
  },
  // ---- The Quay's west side, from Duke Street south (Nos 13 to 5; the Royal Castle Hotel between is a landmark). The
  // road's line is the Boat Float's side of the Quay, so these fronts are named by the way they face. The data has most
  // of them a storey and a half high; the entries count three and four.
  {
    k: 2943,
    at: [-372.5, 409.7],
    name: 'No. 13, the Quay, with No. 1 Duke Street',
    entry: '1292142, 1197514',
    front: { finish: FINISH.paint, wall: CREAM },
    side: { finish: FINISH.paint },
    also: [{ faces: QUAYSIDE }],
    storeys: 3,
    datum: 2.6,
    eaves: 11.2,
    top: 14.8,
    roof: { s: 'g', d: QUAYSIDE },
    extras: (h, ring) => [jetties(ring, QUAYSIDE, h, [1, 2], JOINERY), jetties(ring, 352, h, [1, 2], JOINERY), bargeboards(ring, QUAYSIDE, QUAYSIDE, h, JOINERY)],
    note: "A merchant's house of about 1639, end on to the Quay with its side to Duke Street: plastered timber framing between stone party walls, each upper floor jettied, a plain tall gable. No. 1 Duke Street is the back of the same outline.",
  },
  {
    k: 2944,
    at: [-372, 402.5],
    name: 'No. 12, the Quay, with No. 3 Duke Street',
    entry: '1197587, 1197515',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.paint },
    also: [{ faces: QUAYSIDE }],
    storeys: 3,
    datum: 2.5,
    eaves: 11.1,
    top: 13.4,
    roof: { s: 'h' },
    extras: (h, ring) => [
      ...frontGable(ring, QUAYSIDE, h, 3.3, 5, h.wall),
      ...frontGable(ring, [351, -382.5, 411.5], h, 2.9, 5, h.wall),
      bay(ring, QUAYSIDE, 0.27, 2.2, h, 1, 2),
      bay(ring, QUAYSIDE, 0.73, 2.2, h, 1, 2),
      bay(ring, [351, -382.5, 411.5], 0.5, 2.4, h, 1, 2),
      jetties(ring, QUAYSIDE, h, [1, 2], JOINERY),
      jetties(ring, [351, -382.5, 411.5], h, [1, 2], JOINERY),
    ],
    note: "The pair to No. 13, of 1639: three storeys and attics, jettied, two canted bays on the first floor and a plain tall gable to the Quay; No. 3 Duke Street, once the Steam Packet Inn, is the same outline's gabled front on Duke Street.",
  },
  {
    k: 2942,
    at: [-372, 380.6],
    name: 'No. 10, the Quay',
    entry: '1297057',
    front: { finish: FINISH.paint, wall: BUFF, flags: FLAG.strings },
    side: { finish: FINISH.paint },
    also: [{ faces: QUAYSIDE }],
    back: [220],
    storeys: 3,
    datum: 2.8,
    eaves: 11.4,
    top: 14.0,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, QUAYSIDE, 0.5, 2.6, h, 1, 3, JOINERY), dormer(ring, QUAYSIDE, 0.2, 0.8, h, h.wall, h.roof)],
    note: 'A narrow shop and house of the 1870s, end on to the Quay: painted brick, three storeys and attics, a canted bay through the first and second floors, the roof hipped to the front with a gabled dormer.',
  },
  {
    k: 2974,
    at: [-365.9, 376.7],
    name: 'No. 9, the Quay',
    entry: '1218051',
    front: { finish: FINISH.paint, wall: WHITE, flags: FLAG.strings },
    side: { finish: FINISH.paint },
    also: [{ faces: QUAYSIDE }],
    storeys: 4,
    datum: 2.7,
    eaves: 12.7,
    top: 13.6,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, QUAYSIDE, 0.5, 2.8, h, 1, 3), cornice(ring, QUAYSIDE, h, JOINERY)],
    note: "Painted brick of the 1870s, four storeys to a parapet, a stuccoed canted bay through the first and second floors. (Its eaves are kept at 12.7 m and its ridge at 13.6: File 3's sergeant on St Saviour's tower reads the Boat Float over this roof and No. 8's, and higher eaves, or a stack on the ridge, hide the float from him.)",
  },
  {
    k: 2977,
    at: [-362.6, 370.8],
    name: 'No. 8, the Quay',
    entry: '1197586',
    front: { finish: FINISH.paint, wall: CREAM, flags: FLAG.strings },
    side: { finish: FINISH.paint },
    also: [{ faces: QUAYSIDE }],
    storeys: 4,
    datum: 2.8,
    eaves: 12.7,
    top: 13.6,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, QUAYSIDE, 0.5, 3.6, h, 1, 2), cornice(ring, QUAYSIDE, h, JOINERY)],
    note: "Painted brick of about 1900, four storeys to a parapet, a broad bay window across the first floor. (Its eaves and ridge are kept low, as No. 9's.)",
  },
  {
    k: 2981,
    at: [-358.1, 344.2],
    name: 'No. 5, the Quay',
    entry: '1292174',
    front: { finish: FINISH.brick, wall: BRICK, flags: FLAG.strings },
    side: { finish: FINISH.paint, wall: GREY },
    back: [265],
    storeys: 3,
    datum: 2.8,
    eaves: 11.4,
    top: 14.4,
    roof: { s: 'h' },
    extras: (h, ring) => [dormer(ring, [77, -352.1, 342.3], 0.15, 0.85, h, JOINERY, h.roof)],
    note: 'Red brick with painted dressings, probably of the late eighteenth century: three storeys and attics, a band at the second floor, the roof hipped to the Quay with a gabled dormer.',
  },
  // ---- The Quay's south side and the east side of Fairfax Place behind it.
  {
    k: 3057,
    at: [-339.0, 343.3],
    name: 'No. 4, the Quay',
    entry: '1297056',
    front: { finish: FINISH.paint, wall: WHITE, timber: 'dark' },
    side: { finish: FINISH.rubble },
    slate: 'gables',
    storeys: 3,
    datum: 2.9,
    eaves: 11.4,
    top: 14.8,
    roof: { s: 'g', d: 87 },
    extras: (h, ring) => [
      bay(ring, FAIRFAX_E, 0.5, 2.6, h, 1, 3, OAK),
      jetties(ring, FAIRFAX_E, h, [1, 2], OAK),
      jetties(ring, 352, h, [1, 2], OAK),
      bargeboards(ring, FAIRFAX_E, 87, h, OAK),
      dormer(ring, 352, 0.06, 0.3, h, WHITE, h.roof),
      dormer(ring, 352, 0.38, 0.62, h, WHITE, h.roof),
      dormer(ring, 352, 0.7, 0.94, h, WHITE, h.roof),
    ],
    note: "A merchant's house of 1664 on the corner of Fairfax Place: timber-framed on its two shown sides, jettied, with oriels on the gabled front to Fairfax Place and three gabled dormers on the long side to the Quay; three storeys and attics. (Its framing was repaired in 1979 to 1983; how much showed in 1967 is not known.)",
  },
  {
    k: 3084,
    at: [-320.3, 346.1],
    name: 'No. 2, the Quay (the bank)',
    entry: '1292198',
    front: { finish: FINISH.brick, wall: BRICK, flags: FLAG.quoins | FLAG.strings | FLAG.rustic },
    side: { finish: FINISH.brick },
    storeys: 3,
    datum: 2.9,
    eaves: 12.2,
    top: 15.0,
    roof: { s: 'h' },
    stackFar: true,
    shop: 'BANK',
    extras: (h, ring) => [
      dormer(ring, 351, 0.1, 0.26, h, JOINERY, h.roof),
      dormer(ring, 351, 0.32, 0.48, h, JOINERY, h.roof),
      dormer(ring, 351, 0.52, 0.68, h, JOINERY, h.roof),
      dormer(ring, 351, 0.74, 0.9, h, JOINERY, h.roof),
      cornice(ring, 351, h, 0xd9d2c0),
      leadFlat(ring, 351, h),
    ],
    note: "A bank of 1911: red brick with Portland stone dressings over a rusticated ground floor, three tall storeys and attics, four dormers in a steep roof hipped at each end. (The lead flat on its ridge is the game's own: File 3's nest is on it.)",
  },
  {
    k: 3059,
    at: [-336.7, 336.7],
    name: 'No. 29 Fairfax Place (the Stamp Office)',
    entry: '1208895',
    front: { finish: FINISH.paint, wall: WHITE, timber: 'dark', flags: FLAG.slateTop },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 3.0,
    extras: (h, ring) => [bay(ring, FAIRFAX_E, 0.5, 2.8, h, 1, 2, OAK), jetties(ring, FAIRFAX_E, h, [1, 2], OAK), dormer(ring, FAIRFAX_E, 0.25, 0.75, h, SLATE_HUNG, h.roof)],
    note: "A merchant's house refronted in 1901 in an Elizabethan manner: framed panels and an oriel on the first floor, slate-hanging above, three storeys and an attic under a roof that runs with the street.",
  },
  {
    k: 3060,
    at: [-334.0, 330.6],
    name: 'No. 28 Fairfax Place',
    entry: '1297106',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.strings | FLAG.sixPane | FLAG.slateTop },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 3.1,
    eaves: 11.7,
    top: 14.0,
    roof: { s: 'h' },
    extras: (h, ring) => [dormer(ring, FAIRFAX_E, 0.2, 0.8, h, CREAM, h.roof)],
    note: "A merchant's house of about 1660, end on to the street: a narrow stuccoed front lined as ashlar, one sash to a floor, three storeys and an attic dormer in a hipped roof.",
  },
  {
    k: 3056,
    at: [-339.1, 276.4],
    name: 'No. 17 Fairfax Place',
    entry: '1208881',
    front: { finish: FINISH.paint, wall: BUFF, flags: FLAG.strings | FLAG.sixPane },
    side: { finish: FINISH.paint },
    storeys: 3,
    datum: 3.1,
    eaves: 11.7,
    top: 13.9,
    note: 'One of a pair of the mid or late eighteenth century: a painted brick front of three storeys with a band at the second floor, the roof running with the street.',
  },
  {
    k: 3048,
    at: [-339.3, 271.0],
    name: 'No. 16 Fairfax Place',
    entry: '1208881',
    front: { finish: FINISH.paint, wall: BUFF, flags: FLAG.strings | FLAG.sixPane },
    side: { finish: FINISH.paint },
    storeys: 3,
    datum: 3.1,
    eaves: 11.7,
    top: 13.9,
    note: 'The other of the pair.',
  },
  // ---- Fairfax Place's west side, from Church Close south. Nos 1 to 3 are the three fronts of 1880 on the street;
  // the list's points for them fall eight metres west, on the outlines behind.
  {
    k: 2995,
    at: [-352.4, 329.1],
    name: 'No. 1 Fairfax Place',
    entry: '1297104',
    front: { finish: FINISH.paint, wall: WHITE, timber: 'dark' },
    side: { finish: FINISH.paint },
    storeys: 3,
    datum: 3.1,
    eaves: 11.8,
    top: 14.4,
    roof: { s: 'g', d: 1 },
    extras: (h, ring) => [...frontGable(ring, FAIRFAX_W, h, 2.4, 3, WHITE, OAK, 0.2, 0.8), jetties(ring, FAIRFAX_W, h, [1, 2], OAK), jetties(ring, [1, -353.3, 332.7], h, [1, 2], OAK)],
    note: 'One of three shops built in 1880 in an elaborate timber-framed manner: every floor jettied, three storeys and an attic, the middle of the front carried up into a gable; this one turns the corner into Church Close.',
  },
  {
    k: 2997,
    at: [-357.6, 328.6],
    name: 'No. 1 Fairfax Place (its back on Church Close)',
    entry: '1297104',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.paint },
    storeys: 3,
    datum: 3.6,
    eaves: 11.8,
    top: 14.0,
    roof: { s: 'h' },
    note: 'The back part of No. 1 along Church Close: grey limestone with brick dressings.',
  },
  {
    k: 2996,
    at: [-355.0, 319.8],
    name: 'No. 2 Fairfax Place',
    entry: '1197520',
    front: { finish: FINISH.paint, wall: WHITE, timber: 'dark' },
    side: { finish: FINISH.paint },
    storeys: 3,
    datum: 3.1,
    eaves: 11.8,
    top: 14.4,
    roof: { s: 'g', d: 1 },
    extras: (h, ring) => [...frontGable(ring, FAIRFAX_W, h, 2.6, 3, WHITE, OAK, 0.2, 0.8), bay(ring, FAIRFAX_W, 0.5, 2.6, h, 1, 2, OAK), jetties(ring, FAIRFAX_W, h, [1, 2], OAK)],
    note: 'The middle one of the three of 1880, built as a chemist: a jettied, gabled, timber-framed front with an oriel on the first floor, between stone party walls.',
  },
  {
    k: 2987,
    at: [-355.3, 311.1],
    name: 'No. 3 Fairfax Place',
    entry: '1197521',
    front: { finish: FINISH.paint, wall: WHITE, timber: 'dark' },
    side: { finish: FINISH.paint },
    storeys: 3,
    datum: 3.1,
    eaves: 11.8,
    top: 14.4,
    roof: { s: 'g', d: 1 },
    extras: (h, ring) => [...frontGable(ring, FAIRFAX_W, h, 2.4, 3, WHITE, OAK, 0.2, 0.8), jetties(ring, FAIRFAX_W, h, [1, 2], OAK), jetties(ring, 181, h, [1, 2], OAK)],
    note: 'The third of 1880, turning the corner into Smith Street: jettied and timber-framed like the others, its middle bay gabled.',
  },
  {
    k: 2985,
    at: [-356.6, 295.5],
    name: 'Fairfax House (Nos 5 and 6 Fairfax Place)',
    entry: '1208829',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.quoins | FLAG.strings },
    side: { finish: FINISH.paint },
    storeys: 3,
    datum: 3.3,
    eaves: 12.0,
    top: 14.4,
    roof: { s: 'h' },
    note: 'A large stuccoed corner building of the mid nineteenth century in a modest Italianate manner: three storeys and attics, fronts to Fairfax Place and to Smith Street.',
  },
  {
    k: 2986,
    at: [-356.8, 285.6],
    name: 'No. 7 Fairfax Place',
    entry: '1297105',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.strings },
    side: { finish: FINISH.paint },
    storeys: 3,
    datum: 3.1,
    eaves: 11.6,
    top: 13.8,
    roof: { s: 'h' },
    extras: (h, ring) => [cornice(ring, FAIRFAX_W, h, JOINERY)],
    note: 'Stucco of the mid nineteenth century: three storeys, four windows wide, a moulded eaves cornice, the roof running with the street and hipped at each end.',
  },
  {
    k: 2984,
    at: [-358.1, 278.8],
    name: 'No. 9 Fairfax Place',
    entry: '1208855',
    front: { finish: FINISH.paint, wall: CREAM },
    side: { finish: FINISH.paint },
    storeys: 3,
    datum: 3.1,
    eaves: 11.6,
    top: 13.8,
    roof: { s: 'h' },
    extras: (h, ring) => [jetties(ring, FAIRFAX_W, h, [1, 2], JOINERY)],
    note: "A seventeenth-century merchant's house end on to the street: a plastered, jettied front one window wide, three storeys, the roof hipped to the front.",
  },
  {
    k: 2982,
    at: [-359.9, 272.7],
    name: 'No. 10 Fairfax Place, with No. 2 Hornhill',
    entry: '1208871',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.paint },
    also: [{ faces: 182 }],
    storeys: 4,
    datum: 3.0,
    eaves: 14.0,
    top: 16.0,
    roof: { s: 'h' },
    extras: (h, ring) => [jetties(ring, FAIRFAX_W, h, [2], JOINERY)],
    note: "A merchant's house raised to four storeys: plastered, the second floor jettied, the roof hipped to the street, its painted rubble side to Hornhill.",
  },
  {
    k: 2983,
    at: [-357.7, 262.8],
    name: 'Nos 11 and 12 Fairfax Place',
    entry: '1197522',
    front: { finish: FINISH.paint, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.paint },
    storeys: 3,
    datum: 3.0,
    eaves: 11.5,
    top: 13.6,
    roof: { s: 'h' },
    extras: (h, ring) => [cornice(ring, FAIRFAX_W, h, JOINERY)],
    note: 'Two shops of about 1864 made one: plastered, three storeys, two sixteen-pane sashes to a floor, a timber eaves cornice and a hipped roof.',
  },
  // ---- Higher Street, Smith Street, Church Close and Lower Street. On Higher Street the data has eaves two or three
  // metres above the pavement on three-storey houses.
  {
    k: 2961,
    at: [-372.9, 281.4],
    name: 'No. 7 Higher Street',
    entry: '1197530',
    front: { finish: FINISH.roughcast, wall: GREY },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    datum: 7.4,
    eaves: 15.8,
    top: 17.8,
    roof: { s: 'h' },
    note: 'One of two houses over shops, probably of the late eighteenth century: roughcast, three storeys and attics, the roof hipped to the street.',
  },
  {
    k: 2950,
    at: [-373.4, 277.4],
    name: 'No. 9 Higher Street',
    entry: '1197530',
    front: { finish: FINISH.roughcast, wall: GREY },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    datum: 7.5,
    eaves: 15.8,
    top: 17.8,
    roof: { s: 'h' },
    note: 'The other of the two.',
  },
  {
    k: 2953,
    at: [-377.1, 257.0],
    name: 'No. 15 Higher Street',
    entry: '1197531',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    datum: 7.8,
    eaves: 16.0,
    top: 18.0,
    extras: (h, ring) => [cornice(ring, 267, h, JOINERY)],
    note: 'Probably of the early nineteenth century, next above the Cherub: a plastered front over roughcast rubble, three storeys, a timber eaves cornice, a gabled roof that runs with the street.',
  },
  {
    k: 2926,
    at: [-381.5, 315.9],
    name: 'No. 6 Smith Street',
    entry: '1197510',
    front: { finish: FINISH.roughcast, wall: WHITE },
    side: { finish: FINISH.rubble },
    tile: true,
    storeys: 3,
    datum: 7.0,
    eaves: 15.2,
    top: 17.2,
    roof: { s: 'h' },
    note: 'A small seventeenth-century house end on to the street: a roughcast front one window wide, three storeys, the roof hipped to the front and covered in pantiles.',
  },
  {
    k: 2927,
    at: [-380.9, 326.5],
    name: 'Rose Cottage, No. 5 Church Close',
    entry: '1197544',
    front: { finish: FINISH.paint, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 7.0,
    eaves: 15.2,
    top: 17.2,
    extras: (h, ring) => [bay(ring, 348, 0.45, 2.2, h, 1, 3, JOINERY)],
    note: 'A small house of the early or mid seventeenth century facing the church: a smooth rendered front, three storeys, a canted bay through the first and second floors.',
  },
  {
    k: 2947,
    at: [-375.9, 326.9],
    name: 'No. 7 Church Close',
    entry: '1293190',
    front: { finish: FINISH.paint, wall: WHITE, timber: 'dark' },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 6.4,
    eaves: 14.8,
    top: 17.3,
    roof: { s: 'g', d: 348 },
    extras: (h, ring) => [jetties(ring, 348, h, [1, 2, 3], OAK), bay(ring, 348, 0.6, 2.0, h, 1, 3, OAK), bargeboards(ring, 348, 348, h, OAK)],
    note: 'The house next to it, of the same age: jettied at every floor, its framing shown, canted bays, and a full-width gable to the street over a jettied attic.',
  },
  {
    k: 3033,
    at: [-346.1, 235.5],
    name: 'No. 1 Lower Street, with No. 1 Mansion House Street',
    entry: '1209670, 1297093',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.paint },
    slate: 'gables',
    storeys: 3,
    datum: 3.0,
    eaves: 11.6,
    top: 13.8,
    roof: { s: 'h' },
    note: "The front block and the back block of a seventeenth-century merchant's house, now two: plastered and lined as ashlar, three storeys and attics, the roof hipped to Lower Street.",
  },
  // ---- Foss Street, from Victoria Road north (the west side's odd numbers, then the east side's even). The data has
  // most of these eaves three or four metres above the street; every entry counts three storeys, and the one house
  // whose height the data has measured (No. 19) stands 7.3 m to its eaves: the others are given about that. The list's
  // map points lie some four metres west and two north of the outlines here, so each house is matched by its place in
  // the row and by its entry's own words (a corner, a pair, a width), not by the point. The street's shops are the
  // rule's (a named building is one): the data has no name for Nos 3, 5 and 22, and they stay houses.
  {
    k: 2802,
    at: [-441.0, 405.2],
    name: 'The Little Clock House, with No. 2 Victoria Road',
    entry: '1218164',
    front: { finish: FINISH.stucco, wall: CREAM },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.2,
    top: 12.2,
    roof: { s: 'h' },
    extras: (h, ring) => [jetties(ring, 162, h, [1], JOINERY), jetties(ring, FOSS_W, h, [1], JOINERY)],
    note: 'The corner of Victoria Road and Foss Street, of about 1825: plastered timber framing lined as ashlar, three storeys, the first floor jettied over the shop on both streets, a hipped roof.',
  },
  {
    k: 2752,
    at: [-445.9, 410.2],
    name: 'No. 1 Foss Street',
    entry: '1208977',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.2,
    top: 13.0,
    note: 'Probably of the late eighteenth century: a plastered timber-framed front lined as ashlar on a rubble house, three storeys, plain eaves, the roof running with the street.',
  },
  {
    k: 2750,
    at: [-447.8, 415.4],
    name: 'No. 3 Foss Street',
    entry: '1297108',
    front: { finish: FINISH.stucco, wall: BUFF },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.4,
    top: 13.3,
    extras: (h, ring) => [cornice(ring, FOSS_W, h, JOINERY), dormer(ring, FOSS_W, 0.3, 0.7, h, h.wall, h.roof)],
    note: 'Its neighbour, of the eighteenth century: three storeys and an attic, a timber eaves cornice with a big modillion frieze, a gabled dormer.',
  },
  {
    k: 2751,
    at: [-447.9, 421.7],
    name: 'No. 5 Foss Street',
    entry: '1025282',
    front: { finish: FINISH.stucco, wall: GREY },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 9.7,
    top: 12.3,
    note: 'Probably of the late eighteenth century: a plastered front, three low storeys, its roof a little under its neighbours.',
  },
  {
    k: 2723,
    at: [-457.9, 446.9],
    name: 'No. 11 Foss Street',
    entry: '1297109',
    front: { finish: FINISH.stucco, wall: CREAM },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.1,
    top: 12.5,
    roof: { s: 'h' },
    extras: (h, ring) => [cornice(ring, FOSS_W, h, JOINERY), cornice(ring, 162, h, JOINERY)],
    note: 'The corner of Union Street, of the 1820s: plastered fronts lined as ashlar to both streets, three storeys, the shop carried round the corner, a moulded timber eaves cornice, a hipped roof.',
  },
  {
    k: 2726,
    at: [-460.3, 452.9],
    name: 'No. 13 Foss Street',
    entry: '1209003',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.3,
    top: 13.0,
    extras: (h, ring) => [cornice(ring, FOSS_W, h, JOINERY)],
    note: 'One window wide, of about 1800: a plastered front over a shop, three storeys, a timber modillion cornice.',
  },
  {
    k: 2728,
    at: [-462.2, 457.5],
    name: 'No. 15 Foss Street (its south half)',
    entry: '1197527',
    front: { finish: FINISH.stucco, wall: BUFF, flags: FLAG.sixPane },
    side: { finish: FINISH.slate },
    storeys: 3,
    eaves: 10.6,
    top: 13.4,
    note: 'Probably of the early nineteenth century, two outlines in the data: a plastered front of small-paned sashes over a shop, three storeys and an attic, the gable end and the back hung with slate.',
  },
  {
    k: 2734,
    at: [-464.1, 462.1],
    name: 'No. 15 Foss Street (its north half)',
    entry: '1197527',
    front: { finish: FINISH.stucco, wall: BUFF, flags: FLAG.sixPane },
    side: { finish: FINISH.slate },
    storeys: 3,
    eaves: 10.6,
    top: 13.4,
    note: 'The other half of the same house.',
  },
  {
    k: 2700,
    at: [-465.8, 466.0],
    name: 'No. 17 Foss Street (its south half)',
    entry: '1209015',
    front: { finish: FINISH.slateAbove, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.slate },
    storeys: 3,
    eaves: 9.7,
    top: 12.2,
    note: 'About 1800, two narrow outlines in the data: a timber-framed front hung with slate over its shop, small-paned sashes, the back slate-hung too; its roof lies between taller houses.',
  },
  {
    k: 2699,
    at: [-467.2, 469.1],
    name: 'No. 17 Foss Street (its north half)',
    entry: '1209015',
    front: { finish: FINISH.slateAbove, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.slate },
    storeys: 3,
    eaves: 9.7,
    top: 12.2,
    note: 'The other half of the same house.',
  },
  {
    k: 2697,
    at: [-469.8, 474.7],
    name: 'No. 19 Foss Street',
    entry: '1197528',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.strings },
    side: { finish: FINISH.rubble },
    also: [{ faces: 337 }],
    storeys: 3,
    roof: { s: 'h' },
    note: "The street's north-west corner, on Broadstone, of about 1800: plastered timber framing lined as ashlar, three storeys with a band at each floor, a front to each street, the roof hipped towards Broadstone. (The data has measured its height, and holds its storeys.)",
  },
  {
    k: 2668,
    at: [-475.2, 472.3],
    name: 'No. 19 Foss Street (its back half, on Broadstone)',
    entry: '1197528',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.strings },
    side: { finish: FINISH.rubble },
    storeys: 3,
    roof: { s: 'h' },
    note: 'The back rooms of the same house, with its second front to Broadstone.',
  },
  {
    k: 2827,
    at: [-435.3, 429.6],
    name: 'No. 6 Foss Street',
    entry: '1355046',
    front: { finish: FINISH.paint, wall: CREAM },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.1,
    top: 13.3,
    roof: { s: 'g', d: 161 },
    note: 'Probably of the eighteenth century, its back rebuilt after the bombing: a plastered timber-framed front over a wide shop, three storeys, plain eaves, the roof running with the street.',
  },
  {
    k: 2800,
    at: [-440.3, 435.8],
    name: 'No. 8 Foss Street',
    entry: '1197526',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.4,
    top: 13.2,
    extras: (h, ring) => [bay(ring, FOSS_E, 0.5, 2.6, h, 1, 2, JOINERY), cornice(ring, FOSS_E, h, JOINERY), dormer(ring, FOSS_E, 0.3, 0.7, h, h.wall, h.roof)],
    note: "Of the 1830s: a plastered front lined as ashlar, three storeys and an attic, an oriel on the first floor over the shop's fascia, a modillion cornice and a gabled dormer.",
  },
  {
    k: 2799,
    at: [-439.4, 443.2],
    name: 'No. 10 Foss Street',
    entry: '1208994',
    front: { finish: FINISH.stucco, wall: BUFF },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.1,
    top: 12.5,
    roof: { s: 'h' },
    note: 'Dated 1839, once a hotel, on the corner of Flavel Street: plastered fronts lined as ashlar, three storeys, a shop to Foss Street and a carriage way beside it.',
  },
  {
    k: 2722,
    at: [-455.9, 477.3],
    name: 'No. 20 Foss Street',
    entry: '1209498',
    front: { finish: FINISH.paint, wall: GREY },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.4,
    top: 12.6,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, FOSS_E, 0.5, 2.2, h, 1, 2, JOINERY)],
    note: 'A seventeenth-century house behind a front of the late nineteenth: plastered, three storeys, a canted oriel on the first floor over the shop, a hipped roof.',
  },
  {
    k: 2725,
    at: [-460.0, 480.9],
    name: 'No. 22 Foss Street',
    entry: '1297070',
    front: { finish: FINISH.stucco, wall: CREAM },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.3,
    top: 13.0,
    note: 'One of a pair of the middle of the nineteenth century, a game dealer by its front: plastered timber framing between rubble side walls, three storeys. (The pair has one roof hipped at each end; over two outlines it is drawn with a gable at each end.)',
  },
  {
    k: 2727,
    at: [-462.0, 485.9],
    name: 'No. 24 Foss Street',
    entry: '1209507',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.3,
    top: 13.0,
    note: 'The other of the pair, one window wide, a baker by the wheatsheaves on its front.',
  },
  // ---- Market Street's east side, from the Market north, and Charles Street behind the Market (small houses of the
  // 1830s, two storeys, which the data has as one).
  {
    k: 2719,
    at: [-459.3, 402.1],
    name: 'The Market House Inn, No. 1 Market Street',
    entry: '1197498',
    front: { finish: FINISH.stucco, wall: BUFF },
    side: { finish: FINISH.paint },
    storeys: 3,
    eaves: 9.6,
    top: 10.9,
    roof: { s: 'h' },
    extras: (h, ring) => [cornice(ring, MARKET, h, JOINERY), cornice(ring, 161, h, JOINERY)],
    note: 'An inn of the middle of the nineteenth century facing the Market: stucco on rubble, a square three-storey block, a timber box cornice and a parapet before low hipped roofs.',
  },
  {
    k: 2698,
    at: [-466.3, 424.0],
    name: 'No. 3 Market Street',
    entry: '1297095',
    front: { finish: FINISH.paint, wall: CREAM },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.1,
    top: 13.0,
    extras: (h, ring) => [dormer(ring, MARKET, 0.32, 0.68, h, h.wall, h.roof)],
    note: 'A shop with its house above: a plastered front, three storeys and attics, deep eaves, a gabled dormer in a roof that runs with the street.',
  },
  {
    k: 2695,
    at: [-471.2, 429.6],
    name: 'No. 4 Market Street',
    entry: '1197499',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.paint },
    storeys: 3,
    eaves: 10.3,
    top: 12.0,
    roof: { s: 'h' },
    note: 'A small elegant block on the corner of Union Street, two outlines in the data: stucco lined as ashlar, three storeys, tall first-floor sashes, very deep eaves under a hipped roof.',
  },
  {
    k: 2701,
    at: [-466.1, 431.3],
    name: 'No. 4 Market Street (its side on Union Street)',
    entry: '1197499',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.paint },
    storeys: 3,
    eaves: 10.3,
    top: 12.0,
    roof: { s: 'h' },
    note: 'The rest of the same block along Union Street.',
  },
  {
    k: 2694,
    at: [-472.9, 444.0],
    name: 'The Royal Union Inn, No. 5 Market Street',
    entry: '1197500',
    front: { finish: FINISH.slateAbove, wall: TILE_GREEN },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.1,
    top: 12.5,
    roof: { s: 'h' },
    note: 'An inn of about 1830 on the other corner of Union Street: a ground floor fronted in pale green glazed tile late in the nineteenth century, the two floors above hung with slate, a hipped roof.',
  },
  {
    k: 2671,
    at: [-478.3, 453.3],
    name: 'No. 6 Market Street',
    entry: '1292484',
    front: { finish: FINISH.slateAbove, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.paint },
    storeys: 3,
    eaves: 10.4,
    top: 13.3,
    extras: (h, ring) => [ironBalcony(ring, MARKET, h), dormer(ring, MARKET, 0.36, 0.64, h, SLATE_HUNG, h.roof)],
    note: 'A town house: a plastered ground floor and slate-hanging above, three storeys and an attic, French windows on the first floor opening on a cast-iron balcony, deep eaves, a gabled dormer.',
  },
  {
    k: 2672,
    at: [-481.3, 461.3],
    name: 'No. 7 Market Street',
    entry: '1297096',
    front: { finish: FINISH.roughcast, wall: GREY, flags: FLAG.sixPane },
    side: { finish: FINISH.paint },
    storeys: 3,
    eaves: 10.4,
    top: 13.2,
    extras: (h, ring) => [ironBalcony(ring, MARKET, h)],
    note: 'Its pair: roughcast over a plastered ground floor, three storeys and an attic, the same balcony of cast iron on the first floor.',
  },
  {
    k: 2589,
    at: [-529.3, 399.0],
    name: 'Nos 1 and 2 Charles Street',
    entry: '1293211',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 2,
    eaves: 6.5,
    top: 9.1,
    extras: (h, ring) => [dormer(ring, CHARLES, 0.1, 0.4, h, h.wall, h.roof), dormer(ring, CHARLES, 0.6, 0.9, h, h.wall, h.roof)],
    note: 'A pair of small houses of the 1830s: plastered rubble lined as ashlar, two storeys and an attic, two gabled dormers.',
  },
  {
    k: 2585,
    at: [-530.0, 407.5],
    name: 'Nos 3 and 4 Charles Street',
    entry: '1197543',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane | FLAG.strings },
    side: { finish: FINISH.rubble },
    storeys: 2,
    eaves: 6.7,
    top: 9.2,
    extras: (h, ring) => [dormer(ring, CHARLES, 0.1, 0.42, h, h.wall, h.roof)],
    note: 'The next pair, of the same years: plastered and lined as ashlar, two storeys and attics, pilasters with moulded strings, a gabled dormer to No. 3.',
  },
  {
    k: 2567,
    at: [-529.5, 416.6],
    name: 'No. 5 Charles Street',
    entry: '1208304',
    front: { finish: FINISH.paint, wall: GREY, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 2,
    eaves: 6.9,
    top: 9.4,
    extras: (h, ring) => [dormer(ring, CHARLES, 0.3, 0.7, h, h.wall, h.roof)],
    note: 'A small house of the 1830s, one window wide: plastered rubble that has lost its stucco detail, two storeys and attics, a gabled dormer.',
  },
  {
    k: 2563,
    at: [-534.3, 422.6],
    name: 'No. 6 Charles Street',
    entry: '1297076',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.rubble },
    storeys: 2,
    eaves: 6.9,
    top: 9.3,
    note: 'Two small houses of the 1830s made one: plastered rubble, two storeys, a plain front of two windows, a roof that runs with the street.',
  },
  // ---- Browns Hill, at the head of Foss Street. (Broadstone House and the Sail Loft beside it are one flat outline in
  // the data and are not drawn apart.)
  {
    k: 2665,
    at: [-477.8, 514.1],
    name: 'Grants Cottage, No. 6 Browns Hill',
    entry: '1197537',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    also: [{ faces: 211 }],
    storeys: 3,
    datum: 3.2,
    eaves: 10.7,
    top: 12.7,
    note: 'Of the early eighteenth century, done up in 1886: rubble with a stucco front lined as ashlar, three storeys, a symmetrical front of three windows, deep eaves, a gabled roof.',
  },
  // ---- Victoria Road's corner and Anzac Street (the west side's No. 2, then the east side from the corner south).
  // Matched as Foss Street was: the list's points moved four metres east and two south fall on these outlines, a pair's
  // point between its two. The data had the corner as one-storey shops under tall roofs.
  {
    k: 2792,
    at: [-438.9, 389.2],
    name: 'No. 1 Victoria Road (the corner of Anzac Street)',
    entry: '1297059',
    front: { finish: FINISH.slateAbove, wall: CREAM },
    side: { finish: FINISH.paint },
    also: [{ faces: 69, finish: FINISH.stucco }],
    storeys: 3,
    eaves: 10.2,
    top: 12.6,
    roof: { s: 'h' },
    extras: (h, ring) => [dormer(ring, 339, 0.3, 0.7, h, SLATE_HUNG, h.roof)],
    note: 'One of a pair of about 1825, shops with houses over: a slate-hung timber front to Victoria Road above the shop, three storeys and an attic, its roof end on to the street and hipped to it with a dormer; its plastered side to Anzac Street.',
  },
  {
    k: 2804,
    at: [-445.3, 387.0],
    name: 'No. 3 Victoria Road',
    entry: '1297059',
    front: { finish: FINISH.slateAbove, wall: CREAM },
    side: { finish: FINISH.paint },
    storeys: 3,
    eaves: 10.2,
    top: 12.6,
    roof: { s: 'h' },
    extras: (h, ring) => [dormer(ring, 340, 0.3, 0.7, h, SLATE_HUNG, h.roof)],
    note: 'The other of the pair, its mirror: slate-hung above a plainer shop front, three storeys and an attic, hipped to the street.',
  },
  {
    k: 2793,
    at: [-438.8, 378.7],
    name: 'No. 2 Anzac Street',
    entry: '1207986',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.paint },
    storeys: 3,
    eaves: 10.5,
    top: 12.8,
    roof: { s: 'h' },
    extras: (h, ring) => [cornice(ring, 70, h, JOINERY)],
    note: 'Of the middle or late eighteenth century: one room wide and two deep, a plastered front lined as ashlar, three storeys, a moulded timber eaves cornice and a hipped roof.',
  },
  {
    k: 2821,
    at: [-426.5, 390.6],
    name: 'No. 1 Anzac Street',
    entry: '1279474',
    front: { finish: FINISH.roughcast, wall: CREAM },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.2,
    top: 12.6,
    extras: (h, ring) => [bay(ring, 253, 0.5, 2.0, h, 1, 3, SLATE_HUNG), cornice(ring, 253, h, JOINERY)],
    note: 'Probably of the eighteenth century, once a shop with a house over it: roughcast on timber framing, three storeys, a slate-hung canted bay through the upper two and a timber eaves cornice.',
  },
  {
    k: 2838,
    at: [-425.9, 386.7],
    name: "No. 3 Anzac Street (William Henley's workshop)",
    entry: '1197569',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.rubble },
    storeys: 2,
    eaves: 7.6,
    top: 9.6,
    extras: (h, ring) => [gothicDoor(ring, 253, 0.8, h, STONE_HEX, DARK)],
    note: 'A small low workshop of the late nineteenth century, of painted rubble: two storeys, its roof running with the street between taller neighbours.',
  },
  {
    k: 2841,
    at: [-423.7, 383.5],
    name: 'No. 5 Anzac Street',
    entry: '1208039',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.3,
    top: 12.9,
    extras: (h, ring) => [jetties(ring, 252, h, [2], JOINERY)],
    note: 'Of the seventeenth century, one room on each floor: plastered timber framing between rubble party walls, three storeys, the top one jettied, under a tall roof that runs with the street.',
  },
  {
    k: 2839,
    at: [-422.2, 379.0],
    name: 'No. 7 Anzac Street',
    entry: '1297050',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.5,
    top: 13.0,
    note: 'One of a pair, probably of the eighteenth century, shops with houses over: plastered timber framing, three storeys, plain eaves.',
  },
  {
    k: 2843,
    at: [-420.7, 374.8],
    name: 'No. 9 Anzac Street',
    entry: '1297050',
    front: { finish: FINISH.stucco, wall: BUFF },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 10.8,
    top: 13.3,
    note: 'The other of the pair, a step up the street.',
  },
  // ---- Smith Street above No. 6, Church Close and Collaford Lane. Nos 14 and 16 go through from Smith Street to
  // Church Close, a storey lower behind: four storeys counted from the Close are three on the street. The data had
  // No. 7's eaves little more than two metres over its pavement.
  {
    k: 2906,
    at: [-406.1, 306.8],
    name: 'No. 7 Smith Street',
    entry: '1292314',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.quoins },
    side: { finish: FINISH.roughcast },
    slate: 'gables',
    storeys: 3,
    eaves: 17.5,
    top: 20.0,
    roof: { s: 'h' },
    note: 'Rebuilt about 1800 against an older side wall: a plastered front lined as ashlar with quoins over a Victorian shop front, three storeys, a hipped roof; its east end roughcast.',
  },
  {
    k: 2852,
    at: [-414.6, 306.9],
    name: 'No. 9 Smith Street',
    entry: '1292318',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane | FLAG.strings },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 18.8,
    top: 22.0,
    note: 'Of about 1800: two rooms wide, a plastered front lined as ashlar with a door in the middle and a drip course over the ground floor, three storeys, plain eaves.',
  },
  {
    k: 2835,
    at: [-422.1, 311.7],
    name: 'No. 11 Smith Street',
    entry: '1210147',
    front: { finish: FINISH.roughcast, wall: GREY, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 2,
    note: 'A small house of the early nineteenth century with a shop below: roughcast over timber framing, two storeys, one window wide, its roof hipped.',
  },
  {
    k: 2858,
    at: [-412.0, 324.9],
    name: 'No. 14 Smith Street',
    entry: '1197511',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 4,
    datum: 8.8,
    eaves: 19.2,
    top: 21.7,
    extras: (h, ring) => [jetties(ring, 189, h, [2, 3], JOINERY)],
    note: 'Two small houses of the seventeenth century made one, from Smith Street through to Church Close: plastered and lined as ashlar, the upper floors jettied to the street, three storeys there and four to the Close.',
  },
  {
    k: 2849,
    at: [-417.7, 325.8],
    name: 'No. 16 Smith Street',
    entry: '1210155',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.slate },
    storeys: 4,
    datum: 9.5,
    eaves: 19.9,
    top: 22.4,
    note: 'Its neighbour, also two old houses made one: a plain plastered front of two windows, three storeys to Smith Street and four to the Close, its end slate-hung.',
  },
  {
    k: 2837,
    at: [-424.0, 332.6],
    name: 'Town Cottage, No. 9 Church Close',
    entry: '1197545',
    front: { finish: FINISH.paint, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.paint },
    storeys: 2,
    top: 14.9,
    roof: { s: 'h' },
    extras: (h, ring) => [dormer(ring, 359, 0.36, 0.64, h, h.wall, h.roof)],
    note: 'A small house of about 1800 in painted rubble: three windows wide with the door in the middle, two storeys, an attic light in a pediment over the middle, the roof hipped at both ends.',
  },
  {
    k: 2794,
    at: [-439.3, 336.2],
    name: 'Collaford House, No. 3 Collaford Lane',
    entry: '1197551',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.rubble },
    also: [{ faces: 81 }],
    storeys: 3,
    datum: 7.4,
    eaves: 14.6,
    top: 17.4,
    roof: { s: 'g', d: 82 },
    extras: (h, ring) => [jetties(ring, 81, h, [2], OAK), bay(ring, 81, 0.5, 2.0, h, 2, 3, JOINERY), bargeboards(ring, 81, 82, h, JOINERY)],
    note: "A merchant's house on a medieval basement, remodelled in the seventeenth century: thick rubble side walls, a plastered timber front end on to the lane, its first floor jettied with an oriel, an attic under a gable with bargeboards.",
  },
  {
    k: 2795,
    at: [-437.8, 329.9],
    name: 'Charity House, No. 2 Collaford Lane',
    entry: '1208590',
    front: { finish: FINISH.stucco, wall: CREAM },
    side: { finish: FINISH.rubble },
    also: [{ faces: 84 }],
    storeys: 3,
    datum: 9.7,
    eaves: 17.2,
    top: 19.8,
    roof: { s: 'g', d: 82 },
    extras: (h, ring) => [jetties(ring, 84, h, [1], OAK), bay(ring, 84, 0.6, 2.0, h, 1, 2, OAK), bargeboards(ring, 84, 82, h, OAK)],
    note: "A merchant's house of the middle of the seventeenth century, a step up the lane: a timber-framed front between rubble side walls, three storeys over a cellar, jettied at the first floor with an oriel, a gable above. Its framing is not drawn bare: the style is a shop's.",
  },
  // ---- Higher Street's west side at Hornhill, and Above Town.
  {
    k: 2920,
    at: [-390.7, 275.4],
    name: 'Cherub Cottage, No. 10 Higher Street',
    entry: '1292539',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 2,
    eaves: 12.8,
    top: 15.2,
    roof: { s: 'h' },
    note: 'Of the eighteenth century or a little later: stucco lined as ashlar, three windows wide with the door in the middle, two storeys and an attic under a hipped roof. Its two ground-floor bows are not drawn: the street is too narrow to stand them in.',
  },
  {
    k: 2923,
    at: [-387.1, 261.4],
    name: 'No. 12 Higher Street',
    entry: '1297071',
    front: { finish: FINISH.slateAbove, wall: CREAM },
    side: { finish: FINISH.rubble },
    also: [{ faces: 353 }],
    storeys: 3,
    eaves: 15.1,
    top: 17.7,
    roof: { s: 'g', d: 82 },
    extras: (h, ring) => [bargeboards(ring, 82, 82, h, JOINERY)],
    note: 'A house over a shop, rebuilt in 1904 against an old side wall: slate-hung timber framing over a stuccoed shop on the corner of Hornhill, three storeys, a gable to the street with plain bargeboards.',
  },
  {
    k: 2910,
    at: [-393.3, 264.2],
    name: 'Cairn House, No. 3 Hornhill',
    entry: '1297072',
    front: { finish: FINISH.slateAbove, wall: CREAM },
    side: { finish: FINISH.rubble },
    also: [{ faces: 353 }, { faces: 82 }],
    storeys: 3,
    datum: 8.6,
    eaves: 16.0,
    top: 18.2,
    roof: { s: 'h' },
    note: 'A house of 1632 rebuilt and raised a storey in 1904, behind No. 12 on the steps of Hornhill: stucco below and slate-hanging above, three storeys.',
  },
  {
    k: 2717,
    at: [-458.7, 251.7],
    name: 'No. 10 Above Town',
    entry: '1197567',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 35.8,
    top: 38.3,
    note: 'Of about 1800: local rubble, painted on the front, three windows wide with a round-headed door in the middle, three storeys, plain eaves and a roof that runs with the street between end stacks.',
  },
  {
    k: 2715,
    at: [-457.6, 245.0],
    name: 'Nos 12 and 14 Above Town',
    entry: '1297089',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 35.8,
    top: 37.7,
    roof: { s: 'h' },
    extras: (h, ring) => [cornice(ring, 83, h, JOINERY)],
    note: 'A pair of about 1800, each one window wide: plastered fronts on timber framing between rubble side walls, three storeys, a moulded timber eaves cornice, the roof hipped at both ends.',
  },
  {
    k: 2773,
    at: [-445.9, 244.4],
    name: 'No. 5 Above Town',
    entry: '1297088',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 2,
    datum: 28.3,
    eaves: 33.4,
    top: 35.2,
    roof: { s: 'h' },
    note: 'Of the early nineteenth century, across the street: plastered rubble, two storeys over a half basement to the street and three behind, plain eaves, the roof hipped at both ends.',
  },
  // ---- Newcomen Road's west side, from Chapel Lane south to the houses over Bayard's Cove. The data's heights here
  // are mostly measured and hold their storeys: the lines give the walling, the roofs and the bays, and eaves only
  // where the data's stood a storey and a half over the road (Nos 20, 21, 35 and 36).
  {
    k: 3413,
    at: [-387.9, 131.2],
    name: 'The Old Chapel, Chapel Lane',
    entry: '1297075',
    front: { finish: FINISH.rubble, wall: GREY },
    side: { finish: FINISH.rubble },
    also: [{ faces: 166 }],
    storeys: 2,
    datum: 14.6,
    eaves: 20.8,
    top: 23.6,
    roof: { s: 'h' },
    note: 'The Baptist chapel of 1824, enlarged in 1878: local limestone rubble, a front of two tall windows and a wide door to the lane, a hipped slate roof. Its round heads and tracery are not drawn, and its east side is against the next house in the data.',
  },
  {
    k: 3392,
    at: [-372.0, 120.9],
    name: 'No. 20 Newcomen Road',
    entry: '1297097',
    front: { finish: FINISH.rubble, wall: GREY },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 17.4,
    top: 19.9,
    roof: { s: 'g', d: 80 },
    note: "The priest's house of 1868 in the shell of almshouses of about 1630: limestone rubble laid to rough courses, a three-storey gable end to the road and a long low range behind it up Chapel Lane.",
  },
  {
    k: 3385,
    at: [-365.4, 105.6],
    name: 'No. 21 Newcomen Road',
    entry: '1209857',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 17.4,
    top: 19.6,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, 82, 0.5, 2.2, h, 1, 2, JOINERY)],
    note: 'Of the early eighteenth century, end on to the road: one room wide and two deep, a plastered timber front lined as ashlar between rubble side walls, three storeys, a bay on the first floor, a hipped roof.',
  },
  {
    k: 3383,
    at: [-362.6, 99.3],
    name: 'No. 22 Newcomen Road',
    entry: '1197502',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.rustic },
    side: { finish: FINISH.rubble },
    storeys: 3,
    roof: { s: 'h' },
    top: 20.8,
    extras: (h, ring) => [dormer(ring, 83, 0.3, 0.7, h, h.wall, h.roof)],
    note: 'Probably of 1792, the date on the conduit in its front: plastered, the ground floor channelled, three storeys and an attic, a hipped roof with a gabled dormer.',
  },
  {
    k: 3384,
    at: [-363.3, 93.1],
    name: 'No. 26 Newcomen Road',
    entry: '1209867',
    front: { finish: FINISH.roughcast, wall: GREY },
    side: { finish: FINISH.rubble },
    storeys: 3,
    roof: { s: 'h' },
    top: 20.6,
    extras: (h, ring) => [cornice(ring, 83, h, JOINERY)],
    note: 'End on to the road, one room wide and two deep: a roughcast front of two windows over an old shop front, three storeys, a timber eaves cornice and a hipped roof.',
  },
  {
    k: 3386,
    at: [-364.2, 87.2],
    name: 'Harbour View, No. 27 Newcomen Road',
    entry: '1197503',
    front: { finish: FINISH.stucco, wall: CREAM },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 17.8,
    top: 20.4,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, 82, 0.5, 2.2, h, 1, 2, JOINERY), cornice(ring, 82, h, JOINERY)],
    note: "A merchant's house of about 1640 behind a plastered front of the nineteenth century: one window wide, three storeys, a canted bay on the first floor, a hipped roof.",
  },
  {
    k: 3366,
    at: [-355.6, 60.4],
    name: 'No. 32 Newcomen Road',
    entry: '1209915',
    front: { finish: FINISH.slateAbove, wall: WHITE, flags: FLAG.rustic },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, 70, 0.5, 2.4, h, 1, 3, JOINERY), cornice(ring, 70, h, JOINERY)],
    note: 'Of the early nineteenth century, the last of its row: a rusticated stucco ground floor, slate-hanging above with a canted bay through two floors under a modillion cornice and a hipped roof; its south side pebble-dashed.',
  },
  {
    k: 3355,
    at: [-348.3, 39.1],
    name: 'No. 35 Newcomen Road',
    entry: '1197504',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.slateAbove },
    storeys: 3,
    eaves: 20.5,
    top: 24.2,
    extras: (h, ring) => [bay(ring, 68, 0.5, 2.2, h, 1, 2, JOINERY)],
    note: "One of a pair of the middle of the nineteenth century over Bayard's Cove: a plastered front, three storeys and attics, a canted bay on the first floor, deep bracketed eaves; its north side slate-hung over the passage.",
  },
  {
    k: 3356,
    at: [-346.3, 34.4],
    name: 'No. 36 Newcomen Road',
    entry: '1197504',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    slate: { faces: [338], above: true },
    storeys: 3,
    eaves: 20.5,
    top: 24.2,
    extras: (h, ring) => [bay(ring, 68, 0.5, 2.2, h, 1, 2, JOINERY), jetties(ring, 338, h, [1], JOINERY)],
    note: 'The other of the pair, their two doors side by side under one cornice.',
  },
  {
    k: 3346,
    at: [-342.8, 27.8],
    name: 'No. 37 Newcomen Road',
    entry: '1292387',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.strings },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 21.0,
    top: 24.6,
    extras: (h, ring) => [bay(ring, 70, 0.2, 2.0, h, 1, 2, JOINERY), bay(ring, 70, 0.8, 2.0, h, 1, 2, JOINERY), cornice(ring, 70, h, JOINERY)],
    note: 'Probably of the eighteenth century: stucco lined as ashlar with bands at each floor, three windows wide with a round-headed door in the middle, three storeys, a canted bay each side on the first floor, a modillion cornice and a gable-ended roof.',
  },
  // ---- Southtown's west side, from Fairholme up the hill. Measured heights again, but for five houses whose eaves
  // the data had two storeys over the street (Fairholme, Nos 20 to 23 and 25).
  {
    k: 3314,
    at: [-324.7, -29.8],
    name: 'Fairholme, No. 6 Southtown',
    entry: '1197578',
    front: { finish: FINISH.slateAbove, wall: WHITE },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 24.7,
    top: 27.3,
    extras: (h, ring) => [bay(ring, 84, 0.3, 2.2, h, 1, 3, SLATE_HUNG), bay(ring, 84, 0.72, 2.2, h, 1, 3, SLATE_HUNG), cornice(ring, 84, h, JOINERY)],
    note: 'Of the middle of the nineteenth century: stucco at the street, slate-hung timber framing above with two canted bays through the first and second floors, deep eaves and a gable-ended roof. The conduit in its front is not drawn.',
  },
  {
    k: 3318,
    at: [-323.5, -98.4],
    name: 'The Manor House, No. 14 Southtown',
    entry: '1197579',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.strings },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 29.2,
    top: 32.6,
    extras: (h, ring) => [bay(ring, 90, 0.25, 2.6, h, 1, 2, JOINERY), bay(ring, 90, 0.75, 2.6, h, 1, 2, JOINERY), cornice(ring, 90, h, JOINERY)],
    note: 'A large house of the late eighteenth century: a stucco front of five windows lined as ashlar with a band over the ground floor, three tall storeys and attics, a canted bay each side on the first floor, a modillion cornice and a gable-ended roof between brick end stacks.',
  },
  {
    k: 3324,
    at: [-320.3, -122.8],
    name: 'Whiteknights, No. 16 Southtown',
    entry: '1217885',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    extras: (h, ring) => [cornice(ring, 80, h, JOINERY)],
    note: 'Probably of the late eighteenth century: stucco lined as ashlar on rubble, three windows wide with the door in the middle, three storeys, a timber modillion cornice.',
  },
  {
    k: 3323,
    at: [-321.2, -130.9],
    name: 'No. 17 Southtown',
    entry: '1197580',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    extras: (h, ring) => [cornice(ring, 82, h, JOINERY)],
    note: 'Of about 1800: stucco on rubble lined as ashlar, three windows wide with a round-headed door at one end, three storeys and attics, a moulded timber eaves cornice.',
  },
  {
    k: 3273,
    at: [-308.5, -171.4],
    name: 'No. 20 Southtown',
    entry: '1197581',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane | FLAG.strings },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 29.8,
    top: 32.4,
    note: 'One of a pair of small houses of about 1820: a stucco front lined as ashlar, a pedimented doorcase breaking a rich timber cornice over the ground floor, three storeys.',
  },
  {
    k: 3275,
    at: [-306.0, -178.0],
    name: 'No. 21 Southtown',
    entry: '1197581',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane | FLAG.strings },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 29.8,
    top: 32.4,
    note: 'The other of the pair, one room wide, under the same eaves.',
  },
  {
    k: 3276,
    at: [-302.4, -190.7],
    name: 'No. 22 Southtown',
    entry: '1292235',
    front: { finish: FINISH.stucco, wall: CREAM },
    side: { finish: FINISH.slate },
    storeys: 3,
    eaves: 29.9,
    top: 33.0,
    extras: (h, ring) => [cornice(ring, 67, h, JOINERY)],
    note: 'Of the late eighteenth century: a plastered front of three windows lined as ashlar, three storeys, a timber modillion cornice; old slate-hanging behind.',
  },
  {
    k: 3268,
    at: [-295.9, -201.8],
    name: 'No. 23 Southtown',
    entry: '1197582',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.strings },
    side: { finish: FINISH.rubble },
    storeys: 3,
    eaves: 30.8,
    top: 33.4,
    extras: (h, ring) => [bay(ring, 69, 0.25, 2.4, h, 1, 3, JOINERY), bay(ring, 69, 0.75, 2.4, h, 1, 3, JOINERY), cornice(ring, 69, h, JOINERY)],
    note: 'Of about 1800: a stucco front lined as ashlar with the door in the middle, a canted bay each side through the first and second floors on a cornice over the ground floor, a modillion cornice at the eaves.',
  },
  {
    k: 3246,
    at: [-287.9, -231.1],
    name: 'No. 24 Southtown',
    entry: '1292240',
    front: { finish: FINISH.roughcast, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.slate },
    storeys: 3,
    extras: (h, ring) => [bay(ring, 68, 0.25, 2.6, h, 1, 2, JOINERY), bay(ring, 68, 0.75, 2.6, h, 1, 2, JOINERY), cornice(ring, 68, h, JOINERY)],
    note: 'Of about 1800: a roughcast front on rubble with a round-headed door in the middle, three storeys, two large bow windows on the first floor (drawn canted), a modillion cornice and a roof hipped at each end; its south end slate-hung.',
  },
  {
    k: 3247,
    at: [-282.5, -241.9],
    name: 'No. 25 Southtown',
    entry: '1292204',
    front: { finish: FINISH.stucco, wall: CREAM },
    side: { finish: FINISH.slate },
    storeys: 3,
    eaves: 35.3,
    top: 37.9,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, 69, 0.22, 2.8, h, 1, 2, JOINERY), bay(ring, 69, 0.78, 2.8, h, 1, 2, JOINERY), cornice(ring, 69, h, JOINERY)],
    note: 'Its neighbour of the same years: a plastered front of three bays lined as ashlar, three storeys, two large bows on the first floor (drawn canted), a modillion cornice and a roof hipped at each end.',
  },
  // ---- Victoria Road, laid out about 1830 over the old mill pool: the south side from Lake Street west (Nos 15 to
  // 41), then the north side's two. The data has the south side's three-storey houses three to four and a half metres
  // to the eaves; the one it has measured (No. 35) is 6.6 m. The row is drawn 7.8 m, one datum and one eaves from end to
  // end so that its floors run through, and at the height that keeps them in line with the houses round its corners.
  {
    k: 2674,
    at: [-482.4, 373.6],
    name: 'No. 15 Victoria Road',
    entry: '1218200',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    datum: 1.5,
    eaves: 9.3,
    top: 11.8,
    note: "A shop of about 1830 with a house over it on Lake Street's corner: a plastered timber front two windows wide over the shop, a low parapet, the roof hipped to the corner. The entry counts two storeys and describes a second floor; three are drawn, as at No. 17 beside it.",
  },
  {
    k: 2633,
    at: [-488.4, 371.5],
    name: 'No. 17 Victoria Road',
    entry: '1197590',
    front: { finish: FINISH.roughcast, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 1.5,
    eaves: 9.3,
    top: 12.0,
    note: 'Of about 1830, the pair of No. 15: a roughcast timber front two windows wide between rubble side walls, three storeys, a low parapet, the roof gabled to the west. The entry has a shop on its ground floor; the rule makes none here and it is drawn as a house.',
  },
  {
    k: 2608,
    at: [-504.6, 362.2],
    name: "The Commercial Hotel (today's Windjammer), No. 23 Victoria Road",
    entry: '1218211',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.quoins | FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    datum: 1.5,
    eaves: 9.3,
    top: 13.2,
    extras: (h, ring) => [dormer(ring, VIC_S, 0.14, 0.38, h, SLATE_HUNG, h.roof), dormer(ring, VIC_S, 0.62, 0.86, h, SLATE_HUNG, h.roof), cornice(ring, VIC_S, h, JOINERY)],
    note: 'A public house of about 1830, probably built as a pair of houses: a plastered front three windows wide with rusticated quoins, three storeys, deep eaves, and a roof taller than its neighbours with two slate-hung dormers.',
  },
  {
    k: 2611,
    at: [-513.3, 362.0],
    name: 'Nos 25 and 27 Victoria Road',
    entry: '1297060',
    front: { finish: FINISH.stucco, wall: BUFF, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 1.5,
    eaves: 9.3,
    top: 12.0,
    note: 'A pair of narrow houses of the middle of the nineteenth century with shops put in below: a plastered timber front lined as ashlar, three windows wide between the two, three storeys and attics behind a low parapet, rubble side walls.',
  },
  {
    k: 2549,
    at: [-551.7, 348.8],
    name: 'No. 35 Victoria Road',
    entry: '1292086',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    datum: 1.5,
    eaves: 9.3,
    top: 12.5,
    roof: { s: 'h' },
    note: 'Of the middle of the nineteenth century, on the corner its plaque calls Victoria Place: a plastered front three windows wide, three storeys, the roof hipped to the corner, three windows to the return.',
  },
  {
    k: 2533,
    at: [-559.0, 346.2],
    name: 'No. 37 Victoria Road',
    entry: '1197591',
    front: { finish: FINISH.roughcast, wall: BUFF, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 1.5,
    eaves: 9.3,
    top: 12.2,
    note: 'One of a pair of the middle of the nineteenth century, each the mirror of the other: a roughcast front three windows wide between the two, three storeys and attics, their doors side by side, shops put in below.',
  },
  {
    k: 2517,
    at: [-563.5, 344.5],
    name: 'No. 39 Victoria Road',
    entry: '1197591',
    front: { finish: FINISH.roughcast, wall: BUFF, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 1.5,
    eaves: 9.3,
    top: 12.2,
    note: 'The other of the pair. The entry has a shop here too; the rule makes none and it is drawn as a house.',
  },
  {
    k: 2521,
    at: [-570.1, 342.2],
    name: 'No. 41 Victoria Road',
    entry: '1218252',
    front: { finish: FINISH.roughcast, wall: GREY, flags: FLAG.strings | FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 1.5,
    eaves: 9.3,
    top: 12.2,
    roof: { s: 'h' },
    note: 'Of the middle of the nineteenth century, once the mirror of a No. 43 since pulled down: a roughcast front three windows wide, cut into panels by a band and a string at every floor, three storeys and attics behind a parapet, a hipped roof.',
  },
  {
    k: 2539,
    at: [-554.5, 370.9],
    name: 'No. 12 Victoria Road',
    entry: '1218186',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 249, finish: FINISH.slate }],
    storeys: 2,
    datum: 1.5,
    eaves: 7.2,
    top: 9.9,
    note: 'A house of about 1830, the Municipal Offices when it was listed: a plastered front three windows wide between plain end pilasters, two tall storeys, a round-headed door in the middle, the roof hipped at both ends and the west end wall slate-hung.',
  },
  {
    k: 2598,
    at: [-522.8, 384.7],
    name: 'The club house, No. 8 Victoria Road',
    entry: '1197589',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 2,
    datum: 1.5,
    eaves: 7.2,
    top: 9.8,
    roof: { s: 'h' },
    extras: (h, ring) => [cornice(ring, VIC_N, h, JOINERY), cornice(ring, 71, h, JOINERY)],
    note: 'Two or three houses of about 1830 made one, a club by the time it was listed: a front lined as ashlar, three windows wide between end pilasters, two tall storeys, small-paned sashes under hoodmoulds, a moulded cornice and a parapet carried round to Charles Street. Its name is not drawn.',
  },
  // ---- Clarence Street, from Broadstone north-east to Ridge Hill. The south-western houses' heights are measured and
  // are kept. From No. 32 on, the data has the three-storey row four and a half metres to the eaves (and Nos 41 and 43
  // with their eaves at the pavement, the ground falling a floor and a half to Undercliff behind): 7.6 m is drawn.
  {
    k: 2870,
    at: [-422.5, 590.0],
    name: 'Southernhay, No. 48 Clarence Street',
    entry: '1293077',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    extras: (h, ring) => [dormer(ring, 163, 0.12, 0.4, h, h.wall, h.roof), dormer(ring, 163, 0.6, 0.88, h, h.wall, h.roof)],
    note: 'Of about 1800: plastered rubble, the front lined as ashlar and three windows wide with the door in the middle, three storeys, two dormers in a gable-ended roof.',
  },
  {
    k: 2889,
    at: [-392.6, 603.5],
    name: 'Colbourne House, No. 40 Clarence Street',
    entry: '1293072',
    front: { finish: FINISH.brick, wall: BRICK, flags: FLAG.strings | FLAG.sixPane },
    side: { finish: FINISH.brick },
    extras: (h, ring) => [dormer(ring, 155, 0.36, 0.64, h, BRICK, h.roof)],
    note: 'Of the later eighteenth century: bare red brick, two windows wide with a band at each floor, three storeys, the door up steps at one end, a gabled dormer in a gable-ended roof.',
  },
  {
    k: 2896,
    at: [-399.3, 582.0],
    name: 'Nos 41 and 43 Clarence Street',
    entry: '1197550',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    datum: 8.8,
    eaves: 16.5,
    top: 18.9,
    roof: { s: 'h' },
    extras: (h, ring) => [ironBalcony(ring, CLAR_SE, h), cornice(ring, CLAR_SE, h, JOINERY)],
    note: 'Probably of the early nineteenth century, between Clarence Street and Undercliff below it: plastered rubble, two windows wide with the door in the middle, three storeys to the street with iron balconies at the first floor and a bracketed cornice, a hipped roof. The data had its eaves at the pavement.',
  },
  {
    k: 2891,
    at: [-396.9, 576.8],
    name: 'No. 5 Undercliff, the back of Nos 41 and 43 Clarence Street',
    entry: '1197550',
    front: { finish: FINISH.roughcast, wall: CREAM },
    side: { finish: FINISH.roughcast },
    storeys: 5,
    datum: 3.82,
    eaves: 16.5,
    top: 18.9,
    roof: { s: 'h' },
    note: 'The same house from Undercliff, where it stands five storeys; the data has it as two outlines, and each takes half the roof.',
  },
  {
    k: 3001,
    at: [-350.9, 626.6],
    name: 'No. 32 Clarence Street',
    entry: '1297080',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    datum: 6.9,
    eaves: 14.5,
    top: 17.2,
    note: 'One of a pair of the earlier eighteenth century, the smaller: plastered rubble lined as ashlar to the street, three windows wide, flush sashes, three storeys and attics, a round-headed door, a gable-ended roof.',
  },
  {
    k: 3028,
    at: [-344.8, 631.5],
    name: 'No. 30 Clarence Street',
    entry: '1297080',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    storeys: 3,
    datum: 6.9,
    eaves: 14.5,
    top: 17.2,
    note: 'The other of the pair, four windows wide.',
  },
  {
    k: 3087,
    at: [-325.4, 645.6],
    name: 'Southfleet House, No. 24 Clarence Street',
    entry: '1208563',
    front: { finish: FINISH.stucco, wall: GREY, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 5.8,
    eaves: 13.4,
    top: 16.0,
    note: 'Of about 1800, the end of its row: rubble with red brick dressings under a stucco front (since stripped; drawn as it was), three windows wide, three storeys, a round-headed door, a gable-ended roof, a bare rubble end wall.',
  },
  {
    k: 3093,
    at: [-313.5, 656.9],
    name: 'The Captains House, No. 18 Clarence Street',
    entry: '1197549',
    front: { finish: FINISH.paint, wall: WHITE, flags: FLAG.strings },
    side: { finish: FINISH.rubble },
    also: [{ faces: 225, finish: FINISH.slateAbove }],
    storeys: 3,
    datum: 5.6,
    eaves: 13.2,
    top: 15.6,
    roof: { s: 'h' },
    extras: (h, ring) => [dormer(ring, 136, 0.3, 0.7, h, h.wall, h.roof)],
    note: 'Of the 1730s, end on to the street: a front of painted brick three windows wide with a band at each floor, rubble side walls, the south one slate-hung above, three storeys, a hipped roof with a gabled dormer.',
  },
  {
    k: 3136,
    at: [-306.6, 663.9],
    name: 'No. 16 Clarence Street',
    entry: '1208548',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.quoins | FLAG.sixPane },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 5.3,
    eaves: 12.9,
    top: 15.6,
    note: 'Of the earlier nineteenth century: plastered rubble lined as ashlar with rusticated quoins, three windows wide with a round-headed door in the middle, three storeys, a gable-ended roof, its north end bare rubble.',
  },
  // ---- Ridge Hill's foot. The inn has no street under a wall by the road's line; its fronts are named.
  {
    k: 3134,
    at: [-300.2, 702.0],
    name: 'The Old Bakery, No. 2 Clarence Street',
    entry: '1197507',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.rubble },
    slate: { faces: [265] },
    roof: { s: 'h' },
    extras: (h, ring) => [cornice(ring, 85, h, JOINERY)],
    note: 'A house of the earlier eighteenth century behind the inn, its ground floor a shop and bakehouse from the nineteenth: a plastered front two windows wide, three storeys, deep bracketed eaves, the roof hipped to the street, bare rubble to the north. The rule makes no shop here.',
  },
  {
    k: 3139,
    at: [-303.1, 709.5],
    name: 'The Ship in Dock Inn, Nos 1 and 1A Ridge Hill',
    entry: '1210024',
    front: { finish: FINISH.stucco, wall: CREAM },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 351 }, { faces: 55 }],
    storeys: 3,
    datum: 5.8,
    eaves: 13.3,
    top: 15.9,
    roof: { s: 'h' },
    note: 'An inn rebuilt in 1871 on a house of 1656, as its plaque says: plastered rubble lined as ashlar, four windows wide to Ridge Hill and round the corner to Clarence Street, three storeys, the roof carried round the corner in a hip (its gable up the hill is not drawn).',
  },
  {
    k: 2939,
    at: [-377.0, 710.2],
    name: 'Newcomen Cottage, No. 4 Ridge Hill',
    entry: '1297101',
    front: { finish: FINISH.slateAbove, wall: BUFF },
    side: { finish: FINISH.rubble },
    also: [{ faces: 97 }, { faces: 188 }],
    storeys: 2,
    datum: 14.0,
    eaves: 19.6,
    top: 22.9,
    extras: (h, ring) => [
      ...frontGable(ring, 97, h, 2.8, 4.5, SLATE_HUNG),
      ...frontGable(ring, [188, -376.6, 706.1], h, 2.8, 4.5, SLATE_HUNG, undefined, 0.5, 1),
      bay(ring, 97, 0.5, 2.2, h, 1, 2, OAK),
      bay(ring, [188, -376.6, 706.1], 0.75, 2.2, h, 1, 2, OAK),
    ],
    note: "Built in 1866 by a surveyor for himself, in the manner of the town's merchants' houses of the seventeenth century and with their oriels and framing reused: sandstone and rubble below, timber and slate-hanging above, two storeys and attics, slate-hung gables to the east and the south.",
  },
  // ---- Coombe Road's three villas of about 1850, over the river north of the Floating Bridge. The data has them one
  // storey to the eaves; none has a street under a wall, so each front is named and its level given.
  {
    k: 3014,
    at: [-357.7, 899.9],
    name: 'Dartbank, No. 22 Coombe Road',
    entry: '1208684',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.quoins },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 124 }],
    storeys: 2,
    datum: 6.8,
    eaves: 12.8,
    top: 15.6,
    extras: (h, ring) => [verandah(ring, 124, h, 6, JOINERY)],
    note: 'One of three villas in a row over the river: stucco lined as ashlar with rusticated quoins, two tall storeys, two windows wide over a verandah of six bays with a glass roof, a hipped roof.',
  },
  {
    k: 3015,
    at: [-344.0, 916.4],
    name: 'No. 23 Coombe Road',
    entry: '1197553',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.quoins },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 133 }],
    storeys: 2,
    datum: 6.8,
    eaves: 12.8,
    top: 15.6,
    extras: (h, ring) => [verandah(ring, 133, h, 5, JOINERY)],
    note: 'The middle villa of the three, to the same plan: its verandah of five bays, part glazed and part slated.',
  },
  {
    k: 3152,
    at: [-326.2, 932.3],
    name: 'Primrose House, No. 24 Coombe Road',
    entry: '1208691',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.quoins },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 145 }],
    storeys: 2,
    datum: 6.2,
    eaves: 12.2,
    top: 15.0,
    extras: (h, ring) => [verandah(ring, 145, h, 6, JOINERY), cornice(ring, 145, h, JOINERY)],
    note: 'The northern villa of the three: the same front, its eaves on timber brackets, its verandah of six bays.',
  },
  // ---- Clarence Hill and Browns Hill, on the steps above the Market.
  {
    k: 2472,
    at: [-587.5, 506.1],
    name: 'No. 34 Clarence Hill',
    entry: '1197548',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.quoins | FLAG.sixPane },
    side: { finish: FINISH.slateAbove },
    storeys: 3,
    datum: 25.0,
    eaves: 32.5,
    top: 34.9,
    roof: { s: 'h' },
    note: 'Of the later eighteenth century, one room deep: a rendered front three windows wide with rusticated quoins, three storeys, a hipped roof, its east end slate-hung above.',
  },
  {
    k: 2518,
    at: [-565.3, 480.6],
    name: 'Summerland, No. 17 Browns Hill',
    entry: '1197538',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 164 }],
    storeys: 3,
    datum: 18.3,
    eaves: 25.9,
    top: 28.3,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, 164, 0.2, 2.4, h, 0, 2), ironBalcony(ring, 164, h), dormer(ring, 164, 0.14, 0.4, h, h.wall, h.roof), dormer(ring, 164, 0.6, 0.86, h, h.wall, h.roof)],
    note: 'Of about 1830: plastered rubble three windows wide, three storeys and attics, a canted bay through two floors at one side, an iron balcony across the first floor, two dormers in a hipped roof. The data had it one storey high.',
  },
  {
    k: 2562,
    at: [-539.7, 500.9],
    name: 'Mount Flagon House, No. 28 Browns Hill',
    entry: '1197541',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 154 }],
    storeys: 3,
    datum: 16.6,
    eaves: 24.2,
    top: 26.6,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, 154, 0.25, 2.6, h, 1, 2), bay(ring, 154, 0.75, 2.6, h, 1, 2)],
    note: 'Of about 1800: plastered rubble lined as ashlar, the door in the middle, three storeys, a bow window each side on the first floor (drawn canted), a hipped roof.',
  },
  // ---- Victoria Road's west end and Ford. The terrace of ten (Nos 63 to 81) stands back from Victoria Road behind its
  // gardens with Lake Street at its back, so no front has a street under it by the road's line: each is named. The data
  // has the terrace about right and the houses beyond it one storey to the eaves on the slope.
  {
    k: 2356,
    at: [-678.8, 298.9],
    name: 'No. 63 Victoria Road',
    entry: '1292066',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: VIC_S }],
    back: [VIC_N],
    storeys: 3,
    datum: 3.5,
    eaves: 11.9,
    top: 14.6,
    roof: { s: 'h' },
    note: 'The east end of a terrace of ten of the middle of the nineteenth century: plastered rubble two windows wide with a band at the first floor, three storeys under a hipped roof, a floor taller than the eight between. The rule had cut it into three stepped pieces.',
  },
  {
    k: 2353,
    at: [-685.8, 296.5],
    name: 'No. 65 Victoria Road',
    entry: '1197592',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: VIC_S }],
    back: [VIC_N],
    storeys: 2,
    datum: 3.5,
    eaves: 9.1,
    top: 13.7,
    extras: (h, ring) => [dormer(ring, VIC_S, 0.1, 0.42, h, h.wall, h.roof), dormer(ring, VIC_S, 0.58, 0.9, h, h.wall, h.roof)],
    note: "One of the eight between the terrace's taller ends: plastered rubble with a band at the first floor, a round-headed door and two windows, two storeys and an attic with two gabled dormers under one long roof (a mansard, drawn as a plain pitch).",
  },
  {
    k: 2342,
    at: [-692.4, 294.2],
    name: 'No. 67 Victoria Road',
    entry: '1197592',
    front: { finish: FINISH.stucco, wall: BUFF, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: VIC_S }],
    back: [VIC_N],
    storeys: 2,
    datum: 3.5,
    eaves: 9.1,
    top: 13.7,
    extras: (h, ring) => [dormer(ring, VIC_S, 0.1, 0.42, h, h.wall, h.roof), dormer(ring, VIC_S, 0.58, 0.9, h, h.wall, h.roof)],
    note: "As No. 65.",
  },
  {
    k: 2339,
    at: [-698.5, 292.1],
    name: 'No. 69 Victoria Road',
    entry: '1197592',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: VIC_S }],
    back: [VIC_N],
    storeys: 2,
    datum: 3.5,
    eaves: 9.1,
    top: 13.7,
    extras: (h, ring) => [dormer(ring, VIC_S, 0.1, 0.42, h, h.wall, h.roof), dormer(ring, VIC_S, 0.58, 0.9, h, h.wall, h.roof)],
    note: "As No. 65.",
  },
  {
    k: 2334,
    at: [-704.3, 290.1],
    name: 'No. 71 Victoria Road',
    entry: '1197592',
    front: { finish: FINISH.stucco, wall: GREY, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: VIC_S }],
    back: [VIC_N],
    storeys: 2,
    datum: 3.5,
    eaves: 9.1,
    top: 13.7,
    extras: (h, ring) => [dormer(ring, VIC_S, 0.1, 0.42, h, h.wall, h.roof), dormer(ring, VIC_S, 0.58, 0.9, h, h.wall, h.roof)],
    note: "As No. 65.",
  },
  {
    k: 2332,
    at: [-710.1, 288.2],
    name: 'No. 73 Victoria Road',
    entry: '1197592',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: VIC_S }],
    back: [VIC_N],
    storeys: 2,
    datum: 3.5,
    eaves: 9.1,
    top: 13.7,
    extras: (h, ring) => [dormer(ring, VIC_S, 0.1, 0.42, h, h.wall, h.roof), dormer(ring, VIC_S, 0.58, 0.9, h, h.wall, h.roof)],
    note: "As No. 65.",
  },
  {
    k: 2330,
    at: [-716.6, 286.0],
    name: 'No. 75 Victoria Road',
    entry: '1197592',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: VIC_S }],
    back: [VIC_N],
    storeys: 2,
    datum: 3.5,
    eaves: 9.1,
    top: 13.7,
    extras: (h, ring) => [dormer(ring, VIC_S, 0.1, 0.42, h, h.wall, h.roof), dormer(ring, VIC_S, 0.58, 0.9, h, h.wall, h.roof)],
    note: "As No. 65.",
  },
  {
    k: 2309,
    at: [-723.1, 283.7],
    name: 'No. 77 Victoria Road',
    entry: '1197592',
    front: { finish: FINISH.stucco, wall: BUFF, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: VIC_S }],
    back: [VIC_N],
    storeys: 2,
    datum: 3.5,
    eaves: 9.1,
    top: 13.7,
    extras: (h, ring) => [dormer(ring, VIC_S, 0.1, 0.42, h, h.wall, h.roof), dormer(ring, VIC_S, 0.58, 0.9, h, h.wall, h.roof)],
    note: "As No. 65.",
  },
  {
    k: 2307,
    at: [-729.1, 281.5],
    name: 'No. 79 Victoria Road',
    entry: '1197592',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: VIC_S }],
    back: [VIC_N],
    storeys: 2,
    datum: 3.5,
    eaves: 9.1,
    top: 13.7,
    extras: (h, ring) => [dormer(ring, VIC_S, 0.1, 0.42, h, h.wall, h.roof), dormer(ring, VIC_S, 0.58, 0.9, h, h.wall, h.roof)],
    note: "As No. 65.",
  },
  {
    k: 2303,
    at: [-735.4, 278.9],
    name: 'No. 81 Victoria Road',
    entry: '1218271',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: VIC_S }],
    back: [VIC_N],
    storeys: 3,
    datum: 3.5,
    eaves: 11.9,
    top: 14.6,
    roof: { s: 'h' },
    note: 'The west end of the terrace, the pair of No. 63: three storeys, two windows wide, a hipped roof.',
  },
  {
    k: 2191,
    at: [-786.9, 268.6],
    name: 'Nos 91 and 93 Victoria Road',
    entry: '1197636',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.stucco },
    storeys: 3,
    datum: 5.8,
    eaves: 14.2,
    top: 16.8,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, VIC_S, 0.76, 2.6, h, 2, 3)],
    note: 'Of about 1840, terraced into the slope: plaster lined as ashlar, three windows to the road and to each side, two storeys over a cellar at the upper end and three at the lower, a curved bay at the upper floor (drawn canted), a hipped roof with deep eaves. Its verandah to the garden is not drawn. The data had it a storey and a half high, with its eaves at the ground behind.',
  },
  {
    k: 2198,
    at: [-766.5, 265.9],
    name: "Mariners' Homes, Nos 85 to 89 Victoria Road",
    entry: '1197593',
    front: { finish: FINISH.slateAbove, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 352 }],
    back: [173],
    storeys: 3,
    datum: 5.6,
    eaves: 13.7,
    top: 15.6,
    extras: (h, ring) => [bay(ring, 352, 0.16, 1.9, h, 0, 3), bay(ring, 352, 0.72, 1.9, h, 0, 3)],
    note: 'Homes for poor mariners, rebuilt in 1810 and restored in 1962: painted rubble with the upper floors of the front slate-hung, three storeys, a canted bay the whole height at each end of the main block, a plain gabled roof. Which side is its front is taken from its address; the data had it two storeys.',
  },
  {
    k: 2159,
    at: [-844.5, 249.9],
    name: 'Nos 99 and 99A Victoria Road',
    entry: '1218293',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 251, finish: FINISH.slate }],
    extras: (h, ring) => [bay(ring, 71, 0.5, 2.2, h, 1, 2), bargeboards(ring, 71, 71, h, JOINERY)],
    note: 'A pair of the middle of the nineteenth century, now one: plaster lined as ashlar with flat pilasters, two storeys, three windows and one, deep eaves on a gabled roof; the west end slate-hung, the east with a canted bay at the first floor and wavy bargeboards. The data has its height right.',
  },
  {
    k: 2145,
    at: [-862.5, 259.5],
    name: 'Ford House, No. 44 Victoria Road',
    entry: '1297061',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.stucco },
    storeys: 2,
    datum: 12.2,
    eaves: 17.8,
    top: 20.4,
    roof: { s: 'h' },
    extras: (h, ring) => [ironBalcony(ring, 334, { ...h, datum: h.datum - h.storey }), dormer(ring, 334, 0.36, 0.64, h, h.wall, h.roof)],
    note: 'Of about 1840: plastered rubble, two storeys to the road over a basement that shows to the garden, where French windows open on an iron balcony between pilasters; deep eaves, a hipped roof with a gabled dormer to the garden. Its street front is all but blind in the entry and has windows here. The data had it one storey to the road.',
  },
  {
    k: 2129,
    at: [-880.0, 278.0],
    name: 'Nos 27 and 27A Ford',
    entry: '1197525',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 178 }],
    storeys: 2,
    datum: 12.4,
    eaves: 18.0,
    top: 20.6,
    roof: { s: 'h' },
    extras: (h, ring) => [verandah(ring, 178, h, 5, JOINERY, 1.7, 0.4, 0.96)],
    note: 'Of about 1840: plastered rubble lined as ashlar, two storeys with attics, a door between French windows under a verandah, deep eaves and a roof hipped at both ends. The bay on its end wall is not drawn, and the outline takes in later ranges.',
  },
  {
    k: 2192,
    at: [-785.2, 308.8],
    name: 'Nos 1 to 4 Ford',
    entry: '1208943, 1197524, 1208959',
    front: { finish: FINISH.roughcast, wall: WHITE },
    side: { finish: FINISH.rubble },
    storeys: 2,
    datum: 4.5,
    eaves: 9.9,
    top: 12.6,
    extras: (h, ring) => [
      bay(ring, 180, 0.2, 2.2, h, 0, 2),
      dormer(ring, 180, 0.15, 0.25, h, h.wall, h.roof),
      dormer(ring, 180, 0.38, 0.47, h, h.wall, h.roof),
      bay(ring, 180, 0.68, 2.4, h, 0, 2),
      bay(ring, 180, 0.92, 2.4, h, 0, 2),
      dormer(ring, 180, 0.755, 0.845, h, h.wall, h.roof),
    ],
    note: 'Three cottages in one row of the early nineteenth century under one roof, roughcast and pebbledashed rubble, two storeys with attics: No. 4 with a canted bay the whole height under a dormer, Blackberry Cottage three windows wide with a dormer, Nos 1 and 2 with two canted bays and a dormer between. The data had the row one storey high.',
  },
  // ---- Above the town: one house on South Ford Road and one on Above Town.
  {
    k: 2580,
    at: [-531.5, 291.4],
    name: "Captain Jago's House, No. 17 South Ford Road",
    entry: '1390879',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    also: [{ faces: 72 }],
    roof: { s: 'h' },
    extras: (h, ring) => [porches(ring, 72, h, [0.5], 20.2, 1.2, h.wall)],
    note: 'Of about 1860: stuccoed rubble, two storeys and an attic, an east front of three bays with a portico and a gabled storey over it in the middle (drawn as a gabled porch), a hipped roof. The data has its height about right and its roof gabled.',
  },
  {
    k: 2705,
    at: [-468.0, 211.3],
    name: 'Balmoral House, Nos 26 and 28 Above Town',
    entry: '1207960',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 172 }],
    storeys: 3,
    datum: 29.3,
    eaves: 37.7,
    top: 39.9,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, 82, 0.5, 2.6, h, 1, 2)],
    note: 'Of the early nineteenth century, one room wide and two deep: plastered timber framing over painted rubble, three storeys, a narrow front of one window with a curved bay at the first floor (drawn canted), its entrance front of four bays to the south, deep eaves, a hipped roof. The data had it two storeys.',
  },
  // ---- The Old Manse: a pair of houses of about 1864 on Newcomen Road built over a pair with shops on Lower Street,
  // two storeys to the one and four to the other. The data has it as four outlines, each a storey high.
  {
    k: 2990,
    at: [-352.5, 175.0],
    name: 'The Old Manse, No. 50 Newcomen Road',
    entry: '1297099',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.plinth },
    side: { finish: FINISH.rubble },
    storeys: 2,
    datum: 8.0,
    eaves: 14.3,
    top: 16.6,
    roof: { s: 'g', d: 175 },
    extras: (h, ring) => [...frontGable(ring, 270, h, 2.2, 2.2, h.wall, undefined, 0.08, 0.48), ...frontGable(ring, 270, h, 1.7, 2.2, h.wall, undefined, 0.56, 0.9)],
    note: 'High Victorian: plaster on a plinth of squared limestone, two storeys to Newcomen Road under two unequal gables with open bargeboards. The data had it one storey to the road.',
  },
  {
    k: 2989,
    at: [-351.9, 164.4],
    name: 'The Old Manse, No. 49 Newcomen Road',
    entry: '1297099',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.plinth },
    side: { finish: FINISH.rubble },
    storeys: 2,
    datum: 8.0,
    eaves: 14.3,
    top: 16.6,
    roof: { s: 'g', d: 175 },
    extras: (h, ring) => frontGable(ring, 269, h, 2.4, 2.2, h.wall, undefined, 0.2, 0.8),
    note: 'The cross wing of the pair, its gabled end to Newcomen Road with a window to each floor.',
  },
  {
    k: 3034,
    at: [-348.9, 176.9],
    name: 'No. 37 Lower Street, under the Old Manse',
    entry: '1297099',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.rubble },
    storeys: 4,
    datum: 3.4,
    eaves: 14.3,
    top: 16.6,
    roof: { s: 'g', d: 175 },
    extras: (h, ring) => [...frontGable(ring, 80, h, 2.4, 2.0, WHITE, undefined, 0.35, 0.95), jetties(ring, 80, h, [3], OAK)],
    note: 'The same building from Lower Street, where it stands four storeys: squared limestone with a stone shop front, the top floor of two windows jettied on brackets under a tall plastered gable. The data had it a single storey of shop.',
  },
  {
    k: 3035,
    at: [-347.5, 166.5],
    name: 'No. 36 Lower Street, under the Old Manse',
    entry: '1297099',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.rubble },
    storeys: 4,
    datum: 3.4,
    eaves: 14.3,
    top: 16.6,
    roof: { s: 'g', d: 175 },
    note: 'The southern half on Lower Street: four storeys of squared limestone. Its stone shop front is not drawn, since the rule has no shop here.',
  },
  // ---- The warehouses behind Mayors Avenue, and a house on Ridge Hill.
  {
    k: 3008,
    at: [-364.2, 568.9],
    name: 'The western warehouse behind Mayors Avenue',
    entry: '1253862',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.rubble },
    eaves: 8.2,
    top: 10.8,
    roof: { s: 'h' },
    extras: (h, ring) => westWarehouseBoarding(h, ring), // (was67, R-30)
    note: 'A warehouse end on to the street, its upper part rebuilt in the nineteenth century over a vaulted basement far older: rubble with stone piers, a roof hipped front and back. The data had it one low storey.',
  },
  {
    k: 3024,
    at: [-338.4, 580.4],
    name: 'The sail loft warehouse, No. 12 Mayors Avenue',
    entry: '1209781',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.rubble },
    storeys: 3,
    datum: 3.1,
    eaves: 11.5,
    top: 14.2,
    extras: (h, ring) => sailLoftBoarding(h, ring), // (was67, R-30)
    note: 'A long warehouse of about 1800 end on to the street: rubble with stone piers the whole height, three storeys. Its upper floors are weatherboarded, with loading doors and hoists (which walls, a guess). The data had it two storeys.',
  },
  {
    k: 2606,
    at: [-509.0, 628.5],
    name: 'Combecote and Hill House, No. 31 Ridge Hill',
    entry: '1292327',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 155 }],
    storeys: 2,
    datum: 34.6,
    eaves: 40.2,
    top: 42.9,
    extras: (h, ring) => [bay(ring, 155, 0.86, 3.0, h, 0, 2), cornice(ring, 155, h, JOINERY)],
    note: 'A large house of the eighteenth century, modernised in the 1840s and lengthened about 1860, now two: a plastered garden front of five windows and three with a band at the first floor, hoodmoulds and a cornice, a canted bay at the newer end, two storeys with attics. Its twin roofs behind a parapet are drawn as one. The data had it one storey.',
  },
  // ---- Warfleet and Weeke Hill, south of the town. The data has the three largest with flat tops.
  {
    k: 3541,
    at: [-55.5, -669.0],
    name: 'The pottery at Warfleet, built as a brewery in 1819',
    entry: '1197637',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.rubble },
    storeys: 4,
    datum: 9.0,
    eaves: 20.2,
    top: 23.6,
    roof: { s: 'g', d: 36 },
    extras: (h, ring) => frontGable(ring, 306, h, 2.6, 4.0, RUBBLE, undefined, 0.38, 0.62),
    note: 'A brewery dated 1819 built down the slope, a pottery by 1967: rubble with low arched openings, four storeys and attics, the middle of its long front under a gable, deep eaves on brackets and a gabled roof. The data had it a flat-topped block ten metres high.',
  },
  {
    k: 3538,
    at: [-38.0, -527.0],
    name: 'Warfleet House',
    entry: '1218349',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.paint },
    eaves: 29.9,
    top: 33.3,
    roof: { s: 'h' },
    extras: (h, ring) => [...frontGable(ring, 110, h, 2.4, 3.0, h.wall), ...frontGable(ring, 20, h, 2.2, 3.0, h.wall, undefined, 0.1, 0.5)],
    note: 'Of about 1870 in a Victorian Gothic: painted rubble with stone windows, two storeys with attics on a broken plan, gabled wings and a porch, a slate roof with a crested ridge. Which wall is its front is not known here: a gable is drawn to the river and one to the north. The data had it a flat-topped block.',
  },
  {
    k: 3535,
    at: [-53.5, -544.0],
    name: 'Warfleet Lodge',
    entry: '1297044',
    front: { finish: FINISH.stucco, wall: GREY, flags: FLAG.strings },
    side: { finish: FINISH.stucco },
    also: [{ faces: 110 }],
    storeys: 2,
    datum: 25.4,
    eaves: 31.6,
    top: 32.5,
    roof: { s: 'h' },
    extras: (h, ring) => [battlements(ring, h, 0xc9c5b8), bay(ring, 110, 0.5, 3.0, h, 0, 1)],
    note: "Built about 1870 as Warfleet House's ballroom and billiard room, in a castellated Tudor: plastered rubble with stone dressings, two tall storeys, three windows with a canted bay in the middle, string courses, and battlements that hide the roof. The data had it one storey under a pitched roof.",
  },
  {
    k: 3753,
    at: [290.5, -527.2],
    name: 'Gunfield, Castle Road',
    entry: '1208259',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.stucco },
    datum: 14.2,
    eaves: 20.0,
    top: 22.8,
    roof: { s: 'h' },
    extras: (h, ring) => [
      bay(ring, 358, 0.32, 4.2, h, 0, 2),
      dormer(ring, 358, 0.06, 0.17, h, h.wall, h.roof),
      dormer(ring, 358, 0.265, 0.375, h, h.wall, h.roof),
      dormer(ring, 358, 0.56, 0.68, h, h.wall, h.roof),
      dormer(ring, 358, 0.7, 0.83, h, h.wall, h.roof),
      dormer(ring, 358, 0.85, 0.97, h, h.wall, h.roof),
    ],
    note: 'Of about 1840, a hotel by 1967: plastered rubble lined as ashlar, two storeys with attics to the garden and the river and one above the road behind, a canted bay the whole height, gables with wavy bargeboards over the upper windows, deep eaves. The data had it a flat-topped block with its floor at the road.',
  },
  {
    k: 3197,
    at: [-139.0, -850.0],
    name: 'Rock Cottage, Weeke Hill',
    entry: '1197638',
    front: { finish: FINISH.slate, wall: SLATE_HUNG, flags: FLAG.sixPane },
    side: { finish: FINISH.rubble },
    also: [{ faces: 193 }, { faces: 103, finish: FINISH.rubble }],
    storeys: 2,
    datum: 36.3,
    eaves: 41.9,
    top: 45.3,
    roof: { s: 'g', d: 103 },
    note: 'Of the 1820s: rubble with brick dressings, its street front slate-hung and three windows wide with the door in the middle, the garden front to the east stripped to the stone; two storeys, deep eaves on brackets. Which wall is the street front is worked out from the entry.',
  },
  {
    k: 3198,
    at: [-151.7, -787.1],
    name: 'Woodlands, Weeke Hill',
    entry: '1218363',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.sixPane },
    side: { finish: FINISH.paint },
    also: [{ faces: 92 }],
    storeys: 2,
    datum: 35.5,
    eaves: 41.1,
    top: 44.3,
    extras: (h, ring) => [verandah(ring, 92, h, 5, JOINERY), dormer(ring, 92, 0.14, 0.38, h, h.wall, h.roof), dormer(ring, 92, 0.62, 0.86, h, h.wall, h.roof)],
    note: 'Of the 1820s: plastered rubble lined as ashlar, a garden front of three windows to the east behind a verandah of five bays on slender posts, two storeys with attics, two gabled dormers in a gabled roof; the entrance end to the north stands a floor taller.',
  },
  {
    k: 2265,
    at: [-499.2, -1119.5],
    name: 'Gothic Cottage, Weeke Hill',
    entry: '1218355',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.rubble },
    also: [{ faces: 150 }, { faces: 239, finish: FINISH.slateAbove }],
    storeys: 2,
    datum: 69.2,
    eaves: 74.6,
    top: 77.4,
    extras: (h, ring) => [bay(ring, 150, 0.25, 2.2, h, 0, 1), bay(ring, 150, 0.75, 2.2, h, 0, 1), gablesOver(ring, 150, h, 2, 1.3, h.wall), bargeboards(ring, 239, 60, h, JOINERY), bargeboards(ring, 59, 60, h, JOINERY)],
    note: 'Of the 1840s in a Tudor Gothic: painted rubble, two windows wide, a canted bay each side on the ground floor and a gable over each window above, zig-zag bargeboards (drawn plain), one end slate-hung above the first floor. Its porch is not drawn. The data had it a storey and a half.',
  },
  // ---- Batch seven: outlines that are more than one house. A row on a hill that the terrace rule cuts keeps its houses
  // and takes its line as a row (`row`); a pair on one outline is one line; a flat-topped block round a yard is drawn
  // as its ranges (src/render/layout67/plan.ts TOWN_BLOCKS). The data had Ridge Hill's houses a storey and a half high
  // and Clarence Hill's terrace with its eaves below its own pavement.
  {
    k: 3020,
    at: [-332.9, 705.1],
    name: 'Nos 3 to 13, Ridge Hill',
    entry: '1210034, 1292356, 1197508, 1297102',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.roughcast },
    row: true,
    paints: [CREAM, CREAM, WHITE, BUFF, WHITE, GREY],
    storeys: 2,
    note: 'Three small plastered houses of the mid nineteenth century stepping up the hill, each of two storeys and two windows, and above them an older house of painted brick. The data has one outline, which the terrace rule cuts into six fronts; each is two storeys at its own step of the street. The brick house is drawn as two of them, and its attics and third storey at the top end are not drawn.',
  },
  {
    k: 2584,
    at: [-524.2, 473.9],
    name: 'Nos 11 and 12, Newport Street, and Bells Court',
    entry: '1209982, 1210003',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.rubble },
    row: true,
    paints: [WHITE, CREAM, GREY, WHITE, BUFF, CREAM, WHITE],
    storeys: 3,
    note: 'The north-west side of Newport Street: a pair rebuilt in 1897 and a former public house with a carriageway, each of three storeys in stucco lined as ashlar on stone rubble, at the low end of a row the data has as one outline. The whole row is drawn in stucco at three storeys; the carriageway is not drawn.',
  },
  {
    k: 2515,
    at: [-565.6, 497.7],
    name: 'Nos 27 to 33, Clarence Hill, and No. 30, Browns Hill',
    entry: '1208498, 1297079, 1208512, 1293093, 1208253',
    front: { finish: FINISH.stucco, wall: WHITE, flags: FLAG.strings | FLAG.sixPane },
    side: { finish: FINISH.roughcast },
    storeys: 2,
    datum: 24.9,
    eaves: 30.5,
    top: 33.3,
    note: 'A terrace of the 1840s on the south side of Clarence Hill: stucco on rubble in a plain Tudor manner, two storeys and attics to the hill and a basement more to the gardens behind, roughcast at the back. The data had its eaves below its own pavement. Drawn as one range of two storeys from the hill; the attic dormers are of this century and are not drawn.',
  },
  {
    k: 2482,
    at: [-600.5, 490.5],
    name: 'Alma and Alma Cottage, Browns Hill',
    entry: '1197539, 1197540',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.quoins | FLAG.sixPane },
    side: { finish: FINISH.paint },
    also: [{ faces: 170 }, { faces: 79 }],
    storeys: 3,
    datum: 23.9,
    eaves: 32.3,
    top: 34.9,
    roof: { s: 'h' },
    extras: (h, ring) => [bay(ring, 170, 0.15, 2.4, h, 1, 2), bay(ring, 170, 0.5, 2.4, h, 1, 2)],
    note: 'Two houses on one outline at the corner of Browns Hill and Clarence Hill: Alma, of the early nineteenth century, plastered and lined as ashlar with a garden front of four windows to the south, and Alma Cottage at its east end with its front to Browns Hill; each of three storeys under deep eaves. The terrace rule had cut them into five small fronts a storey high. Drawn as one hipped range with two first-floor bays to the garden; the verandah, the balconies and the cottage flat roof are not drawn.',
  },
  {
    k: 2645,
    at: [-496, 552],
    name: 'No. 16, Clarence Hill, and Mount Galpine',
    entry: '1208484, 1197547',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.rubble },
    extras: (h, ring) => [...frontGable(ring, [150, -498.5, 544.8], h, 2.6, 3, WHITE, OAK), jetties(ring, [150, -498.5, 544.8], h, [1, 2], OAK)],
    note: 'The entrance wing of Mount Galpine, made in the late nineteenth century from the timbers of a demolished house of 1629: a tall and narrow framed front of three storeys with two jetties under a carved gable. Drawn as a framed gable and two jetties on the west end of the street front; the house behind keeps the data heights, and its own entry describes nothing.',
  },
  {
    k: 2881,
    at: [-382.0, 862.7],
    name: 'Coombe Villa and Nos 13 to 21, Coombe Road',
    entry: '1208669, 1293043, 1197552',
    front: { finish: FINISH.stucco, wall: CREAM, flags: FLAG.strings },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 124 }],
    storeys: 2,
    datum: 6.2,
    eaves: 11.8,
    top: 14.6,
    roof: { s: 'h' },
    extras: (h, ring) => [verandah(ring, 124, h, 2, JOINERY, 1.7, 0.01, 0.12)],
    note: 'A terrace of the 1850s over the river: a villa at each end and four pairs between, two storeys of stucco lined as ashlar under one slate roof hipped at both ends, the south villa with a verandah on plain posts. The data has a flat-topped block. Drawn as one range; the round-headed doors and windows are not drawn.',
  },
  {
    k: 2747,
    at: [-450, 503],
    name: 'The Sail Loft, Foss Street, and Broadstone House',
    entry: '1197529, 1197535',
    front: { finish: FINISH.brick, wall: BRICK },
    side: { finish: FINISH.rubble },
    slate: { faces: [28] },
    also: [{ faces: 205 }],
    back: [298, 262, 158, 28],
    parts: true,
    extras: (h, ring, i) => (i === 1 ? [bay(ring, 208, 0.2, 2.6, h, 0, 3, BRICK), bay(ring, 208, 0.8, 2.6, h, 0, 3, BRICK)] : []),
    note: 'A warehouse of limestone rubble on an east and west line, cut down from three storeys to two after bomb damage, and behind it a house of the late eighteenth century with a front of red brick to its garden, three storeys with a full-height canted bay each side of the door, its side wall of rubble on the street. The data has one flat-topped triangle for both. Drawn as its ranges (TOWN_BLOCKS): the warehouse, the house and the lower wing between.',
  },
  {
    k: 3177,
    at: [-286, 945],
    name: 'The Floating Bridge Inn and Nos 25 and 25A, Coombe Road',
    entry: '1297083',
    front: { finish: FINISH.slateAbove, wall: WHITE, flags: FLAG.limed },
    side: { finish: FINISH.paint },
    also: [{ faces: 156 }],
    parts: true,
    extras: (h, ring) => [bay(ring, 156, 0.9, 2.4, h, 1, 2), ferryInn(ring, 156, h)],
    note: '(bays, R-38: the entry read.) All painted, the hung slates too. One canted bay, at the inn end: the entry dates the other end’s to the late 20th century, so 1967 has none there; its count of seven windows is irregular, and the bay rule’s twelve are kept (E). The coach-house’s segmental arch at the left end and the crested ridge over the inn are drawing only. Two houses and the public house by the higher ferry: one long range of painted rubble, two storeys, slate-hung above, with a canted bay to the first floor at the inn end. The data has a flat-topped block 44 m across that takes in the later extensions behind. Drawn as the one range along the road (TOWN_BLOCKS); the yard behind is open.',
  },
  {
    k: 3174,
    at: [-269, 957],
    name: 'The Floating Bridge Inn: the bar at the ferry’s slip',
    entry: '1297083',
    front: { finish: FINISH.slateAbove, wall: WHITE, flags: FLAG.limed },
    side: { finish: FINISH.paint },
    also: [{ faces: 57 }, { faces: 147 }],
    note: 'The inn’s low range at the head of the higher ferry’s slip, the house the name board and the sign hang on: painted like the listed range it stands against, with windows to the slip and to the road. The data’s heights are kept (E: that this outline is part of the inn of 1967, and its paint; nobody has yet said what it was then).',
  },
  {
    k: 3520,
    at: [17.8, -496.3],
    name: 'Paradise Point and Oriel House, Warfleet',
    entry: '1292025',
    front: { finish: FINISH.brick, wall: YELLOW_BRICK },
    side: { finish: FINISH.brick, wall: YELLOW_BRICK },
    also: [{ faces: 210 }],
    storeys: 2,
    datum: 14.8,
    eaves: 20.4,
    top: 23.4,
    roof: { s: 'h' },
    extras: (h, ring) => [...frontGable(ring, 120, h, 3.2, 5, h.wall), ...frontGable(ring, [300, 7.9, -488.7], h, 2.6, 4, h.wall), gablesOver(ring, [210, 3.65, -499.65], h, 1, 1.6, h.wall)],
    note: 'A large house of about 1855 over the river north of Warfleet Creek, with a billiard room block of about 1900 at one corner: yellow brick, two storeys with attics under many gables with pierced bargeboards. The terrace rule had cut it into four small houses a storey and a half high. Drawn as one house with a gable to the river, one to the west and one over its entrance; the verandah and balcony round its north corner and the slate-hung service end are not drawn.',
  },
  {
    k: 2185,
    at: [-780, 511],
    name: 'The Keep, Mount Boone',
    entry: '1197501',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.rubble },
    also: [{ faces: 139 }],
    storeys: 2,
    datum: 58.9,
    eaves: 64.5,
    top: 66.4,
    roof: { s: 'h' },
    extras: (h, ring) => [battlements(ring, h, 0x8b857a)],
    note: 'A house of 1850 in its own grounds above the town, in a castle manner: brown stone rubble with brick dressings, two storeys with attics, battlements all round. The data had it a storey and a half of paint. Drawn in rubble at two storeys with battlements; its three drum turrets of three storeys and its pointed windows are not drawn.',
  },
  // Batch eight: rows on level streets, and one house that differs from the rest of its row. Newport Street's
  // south-east side stood a storey and a half over its street; Roseville Street's row was stepped by the lane that
  // climbs behind it, with four metres of blank wall under its windows on the street it fronts.
  {
    k: 2607,
    at: [-502.5, 468.2],
    name: 'Nos 8 and 10, Newport Street, and Newlands',
    entry: '1209972, 1197505',
    front: { finish: FINISH.stucco, wall: WHITE },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 324 }],
    back: [144],
    row: true,
    level: 3,
    paints: [CREAM, WHITE, WHITE, GREY, CREAM, WHITE, BUFF, WHITE, CREAM],
    storeys: 3,
    note: 'The south-east side of Newport Street: three small houses of the early or mid nineteenth century, one room wide and one deep, three storeys in stucco and roughcast on rubble, in a row the data has as one outline sixty metres long. The street is level here, so the row is given its level and cut into houses; all are drawn at three storeys.',
  },
  {
    k: 2550,
    at: [-550.9, 441.4],
    name: 'Bay Tree Cottage and its row, Roseville Street',
    entry: '1197509',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.roughcast },
    also: [{ faces: 155 }],
    row: true,
    level: 2.2,
    paints: [WHITE, CREAM, GREY, WHITE, CREAM],
    storeys: 2,
    houses: { 4: { tall: 4, front: { finish: FINISH.roughcast, wall: CREAM } } },
    extras: (h, ring, i) => (i === 4 ? [bay(ring, 155, 0.5, 2.2, h, 2, 3), ironBalcony(ring, 155, h)] : []),
    note: 'A house of about 1830 at the west end of a row on the north side of Roseville Street: four storeys and one window wide, plastered below and roughcast above, a cast-iron balcony at the first floor and a canted bay at the second. The row fronts Roseville Street, which is level, with a lane climbing behind it; it is given the street as its level, two storeys, and the cottage stands two storeys over its neighbours.',
  },
  {
    k: 3637,
    at: [234.9, 173.6],
    name: 'Ashleigh Flat and its terrace, Fore Street, Kingswear',
    entry: '1146653',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.rubble },
    row: true,
    houses: {
      3: { front: { finish: FINISH.slateAbove, wall: WHITE }, tall: 3 },
      4: { front: { finish: FINISH.slateAbove, wall: WHITE }, tall: 3 },
    },
    extras: (h, ring, i) => (i === 3 || i === 4 ? [cornice(ring, 338, h, JOINERY)] : []),
    note: 'A house of about 1800 in a terrace on Fore Street, once a shop: three storeys and three windows wide, the ground floor plastered and the two floors over it hung with slate, under an eaves cornice. It is the two middle fronts of the seven the terrace is cut into, and stands a metre over the cottages either side; the rest stay rubble, as the rule drew them.',
  },
  {
    k: 2032,
    at: [-1015, 730],
    name: 'The hospital of the Britannia Royal Naval College',
    entry: '1297082',
    front: { finish: FINISH.brick, wall: BRICK, flags: FLAG.strings | FLAG.quoins },
    side: { finish: FINISH.brick, wall: BRICK },
    note: 'The sanatorium of 1899 to 1905 by the architect of the College itself, above College Way: three parallel ward wings and an administrative block joined by corridors, in red brick with stone dressings under slate. The data has the plan; its walls were painted. Drawn in brick with bands and quoins at the heights the data gives, flat-topped as the data has it.',
  },
  // ---- Batch nine: found while the buildings drawn as landmarks were read against their entries again
  // (docs/1967/landmarks-audit.md, section 15).
  {
    k: 2967,
    at: [-366.7, 295.9],
    name: 'The Shambles, No. 1 Higher Street: its back part on Smith Street',
    entry: '1292572',
    front: { finish: FINISH.stucco, wall: CREAM },
    side: { finish: FINISH.stucco, wall: CREAM },
    storeys: 4,
    eaves: 15.0,
    top: 17.4,
    roof: { s: 'g', d: 94 },
    note: "The back part of the house whose front is on Higher Street (drawn as a landmark): rendered brick of the late nineteenth century, built when Smith Street was widened. The street falls towards Lower Street, so the cellar opens on it here as a shop, with the house's three floors over it under the one roof that runs back from the front. The data had it a storey and a half high, five metres under the front's eaves. Heights are the front's own; the colour is an estimate.",
  },
  ...thirtiesTerraces(),
  // ---- (was67) Outlines of today's data that were something else in June 1967, by the rows of
  // docs/1967/buildings-record.md: drawn as the ranges of src/render/layout67/was67.ts. What hangs on them is in
  // src/render/layout67/was67Kit.ts; what is read, inferred and guessed of each in docs/1967/was67.md.
  {
    k: 1909,
    at: [-1182, 553],
    name: 'Townstal Farmhouse',
    entry: '1218157',
    front: { finish: FINISH.roughcast, wall: WHITE },
    side: { finish: FINISH.roughcast, wall: WHITE },
    parts: true,
    extras: (h, _ring, i) => (i === 0 ? farmPorch(h) : []),
    note: 'A farmhouse on an L plan, two storeys of painted rubble under gabled slate, with a gabled stone porch. The data had one flat slab. Which side its front is on, and where the wing meets the range, are read from today\'s outline.',
  },
  {
    k: 5330,
    at: [-415.4, 447.8],
    name: 'The hall beside the Flavel church',
    entry: '-',
    front: { finish: FINISH.brick, wall: BRICK },
    side: { finish: FINISH.roughcast, wall: CREAM },
    also: [{ faces: 73 }],
    back: [163, 343, 253],
    parts: true,
    extras: (h, _ring, i) => (i === 0 ? hallDetails(h) : []),
    note: 'A plain hall of the 1950s that the church built where its Sunday school was bombed: brick and render, metal windows. Its place on the plot, its size and its front are guesses.',
  },
  {
    k: 2925,
    at: [-381, 196],
    name: 'The primary school, Higher Street',
    entry: '-',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.rubble },
    parts: true,
    extras: (h, _ring, i) => (i === 0 ? schoolDetails(h) : []),
    note: 'A school until 1974, flats since: drawn as a plain Victorian board school of local stone, two tall storeys, behind a walled yard on the street. Its form is a guess.',
  },
  {
    k: 3092,
    at: [-322, 587],
    name: "The removals store, Mayor's Avenue",
    entry: '-',
    front: { finish: FINISH.brick, wall: BRICK },
    side: { finish: FINISH.brick, wall: BRICK },
    parts: true,
    extras: (h, _ring, i) => (i === 0 ? storeDetails(h) : []),
    note: 'The premises of a haulage and removals firm in the 1960s, flats since: a brick store of two storeys along the avenue and its walled yard. Its form is a guess.',
  },
  {
    k: 2872,
    at: [-422, 535],
    name: "The motor agent's garage, between Zion Place and Undercliff",
    entry: '-',
    front: { finish: FINISH.paint, wall: WHITE },
    side: { finish: FINISH.brick, wall: BRICK },
    also: [{ faces: 148 }],
    parts: true,
    extras: (h, _ring, i) => (i === 0 ? garageDetails(h) : []),
    note: 'A motor dealer\'s garage until 1997, flats since: a rendered front with two wide openings under a stepped parapet, the works behind it. Its form is a guess.',
  },
  {
    k: 3000,
    at: [-352, 577],
    name: 'The eastern warehouse behind Mayors Avenue',
    entry: '-',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.rubble },
    parts: true,
    extras: (h, _ring, i) => (i === 0 ? eastWarehouse(h) : []),
    note: 'The eastern of a merchant\'s two stone warehouses, joined to the listed western one (1253862) and not listed itself: rubble with brick heads under two parallel slate roofs. Its openings are guesses. The data had it one flat box.',
  },
  {
    k: 3539,
    at: [-41, -694],
    name: "The pottery's stores, Warfleet",
    entry: '-',
    front: { finish: FINISH.rubble, wall: RUBBLE },
    side: { finish: FINISH.rubble },
    parts: true,
    extras: (_h, _ring, i) => (i === 0 ? potteryStores() : []),
    note: 'Works buildings of the pottery beside the creek, houses since: two long stores of rubble with few openings, stepping up the bank. Their form is a guess.',
  },
  // ---- (was67) end
  // ---- (roofs12, H-9) The works of 1967 on the North Embankment (BUILDINGS_1967), which the houses' rule gave sashes, front
  // doors and chimneys. What hangs on them is src/render/layout67/works67Kit.ts; that they stood is read, their look a guess.
  {
    k: 5317,
    at: [-266, 692],
    name: 'The paint works, North Embankment',
    entry: '-',
    front: { finish: FINISH.brick, wall: BRICK },
    side: { finish: FINISH.brick, wall: BRICK },
    extras: (h, ring) => paintWorks(h, ring),
    note: 'A paint works from 1930 to 1961, empty or let by 1967 (assumed): one tall storey of brick between piers, metal lights and wide doors. The sheet of about 1960 has the block; its look is a guess.',
  },
  {
    k: 5318,
    at: [-273, 710],
    name: 'The north block of the paint works, North Embankment',
    entry: '-',
    front: { finish: FINISH.brick, wall: BRICK },
    side: { finish: FINISH.brick, wall: BRICK },
    extras: (h, ring) => paintWorksNorth(h, ring),
    note: 'The narrow block along the lane beside the paint works: brick, a wide door in each end. The sheet of about 1960 has it; its look is a guess.',
  },
  {
    k: 5320,
    at: [-273, 635],
    name: 'The works shed, North Embankment',
    entry: '-',
    front: { finish: FINISH.brick, wall: BRICK },
    side: { finish: FINISH.brick, wall: BRICK },
    extras: (h, ring) => worksShed(h, ring),
    note: 'One of the sheds the sheet of about 1960 has along the Embankment: brick under a flat roof with a concrete band, long metal lights. Its look is a guess.',
  },
  {
    k: 5321,
    at: [-271, 583],
    name: 'The long store against the North Embankment',
    entry: '-',
    front: { finish: FINISH.roughcast, wall: CREAM },
    side: { finish: FINISH.roughcast, wall: CREAM },
    extras: (h, ring) => embankmentStore(h, ring),
    note: 'The coal lumpers\' rest room of before the war, the town\'s clinic in the 1960s (R-14): a low cream-rendered building with metal windows and plain doors. Read; the openings are guesses.',
  },
];

/**
 * Gull Britannia (kingswear6, O-62; the lead): the garden before a house of the 1930s on a bank above its road, `depth`
 * m from its front wall to the road's edge: a low rendered wall down each side of the plot, a wall along the road with
 * a gap at each gate, and a flight of concrete steps from each gate up to the doors at `f` along the front. All of it
 * follows the ground as drawn where the kit knows it (`Kit.ground`): on a straight line from the floor to the road the
 * steps were under the turf on the upper half of Spittis Park's bank and in the air over the lower. Without a ground
 * (the studio page) it is that straight line, the road `drop` m below the floor. `depth` is measured to the road's own
 * strip (`RoadNetwork.surfaceAt`): Orchard Terrace's was first given as 10.8 m where the tar begins at 7.2 m, and its
 * wall and steps stood across half the road. Drawing only (`kit.thin`): nothing here is solid, so a change is no bake.
 */
function frontGarden(ring: Ring, deg: Face, h: ListedLevels, gates: readonly number[], walls: readonly number[], depth: number, drop: number, wall: number): Extra {
  const [a, b] = wallOf(ring, deg);
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      if (depth < 1.5) return;
      const F = new Front(a, b);
      const K = kit.thin;
      const top = h.datum - 0.15;
      const road = top - Math.max(0, drop);
      const bank = (u: number, v: number): number => {
        const [e, n] = F.en(u, v);
        return kit.ground?.(e, n) ?? top + ((road - top) * v) / depth;
      };
      // A side wall, in pieces of about a metre down the bank: its top 0.6 m over the ground, its foot 0.9 m under it.
      // Gull Britannia: (finish12, H-16) the walls between the plots roughcast, as the houses are, and the one along the road in the
      // local rubble, as Kingswear's other roadside walls (both guessed: no picture of 1967), under a coping of cast concrete a finger
      // proud of the wall: what is underground or shut between two pieces is not drawn, which pays for the coping.
      const COPING = 0xb4afa3;
      const length = (at: THREE.Matrix4, w: number, d: number, y0: number, y1: number, stuff: number) => {
        const faces = (ww: number, dd: number, a: number, b: number, lid: boolean) => {
          const [x, z] = [ww / 2, dd / 2];
          const q = [[-x, a, z, x, a, z, x, b, z, -x, b, z], [x, a, -z, -x, a, -z, -x, b, -z, x, b, -z], [x, a, z, x, a, -z, x, b, -z, x, b, z], [-x, a, -z, -x, a, z, -x, b, z, -x, b, -z]];
          if (lid) q.push([-x, b, z, x, b, z, x, b, -z, -x, b, -z]);
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((c) => [0, 1, 2, 0, 2, 3].flatMap((i) => c.slice(i * 3, i * 3 + 3))), 3));
          return g;
        };
        const was = K.surface;
        K.surface = stuff;
        K.add(faces(w, d, y0, y1 - 0.09, false), at, wall);
        K.surface = DRESS.stone;
        K.add(faces(w + 0.02, d + 0.07, y1 - 0.09, y1, true), at, COPING);
        K.surface = was;
      };
      const pieces = Math.max(2, Math.round(depth / 1.0));
      const side = (u: number) => {
        for (let k = 0; k < pieces; k++) {
          const v0 = 0.25 + ((depth - 0.25) * k) / pieces;
          const v1 = 0.25 + ((depth - 0.25) * (k + 1)) / pieces;
          const y0 = bank(u, v0);
          const y1 = bank(u, v1);
          const run = Math.hypot(v1 - v0, y1 - y0);
          length(F.m(u, y0, v0, new THREE.Euler(Math.atan2(y0 - y1, v1 - v0), 0, 0)).multiply(new THREE.Matrix4().makeTranslation(0, 0, run / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), run + 0.04, 0.22, -0.9, 0.6, DRESS.render);
        }
      };
      for (const w of walls) side(Math.min(F.length - 0.12, Math.max(0.12, F.length * w)));
      // The wall along the road, with a gap at each gate, in lengths of 3 m or less that step with the road.
      const cuts = [0, ...gates.flatMap((g) => [F.length * g - 0.6, F.length * g + 0.6]), F.length];
      for (let k = 0; k + 1 < cuts.length; k += 2) {
        const from = cuts[k]!;
        const to = cuts[k + 1]!;
        const n = Math.max(1, Math.ceil((to - from) / 3));
        for (let q = 0; q < n; q++) {
          const u0 = from + ((to - from) * q) / n;
          const u1 = from + ((to - from) * (q + 1)) / n;
          length(F.m((u0 + u1) / 2, bank((u0 + u1) / 2, depth - 0.15), depth - 0.15), u1 - u0 - 0.02, 0.24, -0.8, 0.9, KIT_FACE.rubble);
        }
      }
      // The steps: a tread every 0.4 m from the gate up the bank to the porch's foot (1.75 m out), each on the ground
      // or, by the house, on the flight that climbs to the door from it (never steeper than 0.8 in 1).
      const from = 1.75;
      const foot = top - 0.32;
      const treads = Math.max(1, Math.round((depth - 0.3 - from) / 0.4));
      const going = (depth - 0.3 - from) / treads;
      for (const g of gates) {
        const u = F.length * g;
        for (let k = 0; k < treads; k++) {
          const v = from + going * (k + 0.5);
          const ground = bank(u, v);
          const y = Math.max(ground, foot - (v - from) * 0.8) + 0.03;
          F.box(K, u, ground - 0.6, v, 1.0, y - ground + 0.6, going + 0.04, PAVING);
        }
      }
    },
  };
}

/**
 * Gull Britannia (kingswear6, O-62): the owner's "Spittis Park and Orchard Park": "terrace houses on the right hand side
 * of lower contour road as you go up the road away from the lower ferry. They were built in the 1930s and are still
 * there today." By today's postcodes (the lead): Spittis Park (TQ6 0AP) is the outline of 73 m on the bank above the
 * road, and Orchard Terrace (the owner's Orchard Park: "Yes, Orchard Terrace is what I meant"; TQ6 0AW, Nos 1 to 5)
 * is the outline end to end with it and just below (V for which outlines). On the six-inch sheet of about
 * 1960 both are hatched with their plots ruled down to the road, and on the sheets of the 1900s the ground is fields
 * (NLS, read for positions only: docs/1967/kingswear6.md, E). Drawn as South Devon built a terrace in the 1930s (A):
 * two storeys of cream roughcast under red tile, a canted bay to each house through both floors, each pair's doors
 * together under one gabled hood, and a garden down the bank to the road with its walls, gates and steps.
 */
function thirtiesTerraces(): ListedHouse[] {
  // (Inside a function: LISTED_HOUSES, above, calls it while the module is still being read.)
  const walling = { front: { finish: FINISH.roughcast, wall: CREAM }, side: { finish: FINISH.roughcast, wall: CREAM }, tile: true } as const;
  // Spittis Park: twelve houses (sales records name Nos 1 to 11; 73.4 m is 6.1 m a house at twelve), drawn as three
  // blocks of four that step up the bank (src/render/layout67/plan.ts KINGSWEAR_HOUSES): a level terrace of twelve
  // hung its lowest house 1.9 m over the ground at its corner. Its road is 22.7 to 24.3 m at the garden's foot, its tar 10.7 to
  // 11.6 m out from the front wall.
  const spittis: ListedHouse = {
    k: 3684,
    at: [405.4, 262.7],
    name: 'Spittis Park, Lower Contour Road, Kingswear',
    entry: '-',
    ...walling,
    also: [{ faces: 333 }],
    parts: true,
    extras: (h, ring) => [
      ...[0, 1, 2, 3].map((q) => bay(ring, 333, q / 4 + (q % 2 ? 0.16 : 0.09), 2.0, h, 0, 2)),
      porches(ring, 333, h, [0.25, 0.75], h.datum, 0.3, h.wall, [0.25, 0.75]),
      frontGarden(ring, 333, h, [0.25, 0.75], [0, 0.25, 0.5, 0.75, 1], 10.7, h.datum - 23.6, GARDEN_WALL),
    ],
    note: 'A terrace of twelve houses of the 1930s on the bank above Lower Contour Road: two storeys of roughcast under red tile, in three blocks of four that step up the bank, a canted bay to each house, each pair of doors under one hood, gardens with steps down to the road.',
  };
  // Orchard Terrace: five houses of 4.5 m on one level, a floor over the bank at the front (24.2 m); the road is 22.2 m,
  // its tar 7.2 m out from the front wall (the lead: measured on the road's own strip). Pairs' doors at 0.2 and 0.6 of the front; the fifth house's at 0.85.
  const orchard: ListedHouse = {
    k: 3670,
    at: [358.4, 239.5],
    name: 'Orchard Terrace, Lower Contour Road, Kingswear',
    entry: '-',
    ...walling,
    also: [{ faces: 333 }],
    storeys: 2,
    datum: 24.2,
    eaves: 29.6,
    top: 33.3,
    extras: (h, ring) => [
      ...[0.08, 0.32, 0.48, 0.72, 0.95].map((f) => bay(ring, 333, f, 1.6, h, 0, 2)),
      porches(ring, 333, h, [0.2, 0.6, 0.85], h.datum, 0.3, h.wall, [0.2, 0.6]),
      frontGarden(ring, 333, h, [0.2, 0.6, 0.85], [0, 0.2, 0.4, 0.6, 0.8, 1], 7.1, h.datum - 22.2, GARDEN_WALL),
    ],
    note: 'Orchard Terrace (the owner\'s Orchard Park): five small houses of the 1930s below Spittis Park, two storeys of roughcast under red tile, a canted bay to each, the doors in pairs under hoods, gardens with steps down to Lower Contour Road. The data had one gabled house.',
  };
  return [spittis, orchard];
}

/**
 * Gull Britannia: (bays, R-26, D345) an ordinary house whose front has more to it than its street's rule gives: nothing of
 * the house is changed (its walling, storeys, eaves and roof are its street's, ./streets67.ts), and these pieces are hung
 * on it at the levels the builder gives it. A house nobody listed, so its walls stay the rule's; a listed one is a line above.
 */
export interface HungHouse {
  k: number;
  /** A point inside its outline. */
  at: readonly [number, number];
  name: string;
  extras: (h: ListedLevels, ring: Ring) => Extra[];
  note: string;
}

/** The bearing the South Embankment's fronts face: the river. */
const RIVER_ROW = 90;

/**
 * Gull Britannia: (blocks, D373) the coping and the string of a flat-topped block, round its whole outline: a parapet's head in
 * place of a wall that stops at a knife's edge. Drawing only, 0.1 m proud and 0.04 m over the roof as baked.
 */
function parapetHead(ring: Ring, h: ListedLevels): Extra {
  return {
    kind: 'kit',
    build: (kit: Kit) => {
      ring.forEach((a, i) => {
        const F = new Front(a, ring[(i + 1) % ring.length]!);
        if (F.length < 1) return;
        F.box(kit.thin, F.length / 2, h.top - 0.12, -0.08, F.length + 0.2, 0.16, 0.36, 0xa9a598);
        F.box(kit.thin, F.length / 2, h.top - 0.8, 0.02, F.length + 0.08, 0.14, 0.12, 0xa9a598);
      });
    },
  };
}

/** The flat-topped blocks of the College's hill and of Sandquay that are given one: number, a point inside, what the sheet of about 1960 has there. */
const PARAPETED: readonly [k: number, at: readonly [number, number], name: string, note: string][] = [
  [2184, [-795, 1050], "The College, the block on the hill at the west", 'Hatched on the sheet of about 1960 as a block with two short wings; an accommodation or instruction block of the College (E: which is not known).'],
  [2321, [-747, 1112], 'The College, the block west of the terraced gardens', 'Hatched on the sheet of about 1960, a little longer at both ends (E); its use is not known.'],
  [2382, [-643, 1078], 'The College, the block in the back court', 'Hatched on the sheet of about 1960 inside the court (E); its use is not known.'],
  [2469, [-578, 1138], 'The College, the building north of the chapel', 'Hatched on the sheet of about 1960 (E); apartments today, its use then is not known.'],
  [2650, [-469, 1302], 'The long building on the bank over Sandquay', 'Hatched on the sheet of about 1960, one long narrow building (E); its use is not known, and that it was flat-topped is the data\'s.'],
  [2876, [-437, 1327], 'Sandquay, the block north of the boat sheds', 'The sheet of about 1960 hatches its northern two thirds as one building of the works (E): stores or offices of the Navy\'s boatyard (A).'],
  [2885, [-391, 1206], 'Sandquay, the block south of the boat sheds', 'Hatched on the sheet of about 1960 beside the works\' own label (E): stores or a workshop of the yard (A).'],
];

export const HUNG_HOUSES: readonly HungHouse[] = [
  {
    k: 3125,
    at: [-297, 175],
    name: "The South Embankment, two doors south of the Harbour Office",
    extras: (h, ring) => [bay(ring, RIVER_ROW, 0.25, 2.3, h, 1, 3, WHITE, true), bay(ring, RIVER_ROW, 0.75, 2.3, h, 1, 3, WHITE, true)],
    note: 'A pair of canted bays through the first and second floors, over the pavement: white-painted timber under lead (that this front had them is inferred from the listed ones of the 1890s in the same row, R-1 to R-4; how many and where, a guess).',
  },
  {
    k: 3128,
    at: [-296, 161.5],
    name: 'The South Embankment, the fourth front south of the Harbour Office',
    extras: (h, ring) => [bay(ring, RIVER_ROW, 0.75, 2.3, h, 1, 3, WHITE, true)],
    note: 'One canted bay through the upper floors, a sash to each floor beside it (inferred and placed as at No. 3125).',
  },
  {
    k: 3127,
    at: [-297, 154],
    name: 'The South Embankment, the fifth front south of the Harbour Office',
    extras: (h, ring) => [bay(ring, RIVER_ROW, 0.5, 2.4, h, 1, 3, WHITE, true)],
    note: 'One canted bay through the upper floors in the middle of three windows (inferred and placed as at No. 3125).',
  },
  {
    k: 3124,
    at: [-299, 137],
    name: 'The South Embankment, the sixth front south of the Harbour Office',
    extras: (h, ring) => frontGable(ring, RIVER_ROW, h, 2.7, 5, h.wall, undefined, 0.08, 0.92),
    note: 'A gable on the eaves with an attic light, as the Raleigh has two (No. 5, R-4): inferred; its height a guess.',
  },
  {
    k: 3285,
    at: [-300, 128.5],
    name: 'The South Embankment, the corner house at the row’s south end',
    extras: (h, ring) => frontGable(ring, RIVER_ROW, h, 2.4, 5, h.wall, undefined, 0.08, 0.92),
    note: 'A gable on the eaves with an attic light over its end to the river (inferred, as its neighbour’s).',
  },
  ...PARAPETED.map(([k, at, name, note]): HungHouse => ({ k, at, name, extras: (h, ring) => [parapetHead(ring, h)], note: `${note} Its coping and string are drawing only and a guess (A).` })),
];

const HUNG_BY_NUMBER = new Map(HUNG_HOUSES.map((h) => [h.k, h]));

/** What hangs on an ordinary house with this number, if anything does. */
export function hungHouse(k: number): HungHouse | undefined {
  return HUNG_BY_NUMBER.get(k);
}

const BY_NUMBER = new Map(LISTED_HOUSES.map((h) => [h.k, h]));

/** The listed house with this number, if the table has one. */
export function listedHouse(k: number): ListedHouse | undefined {
  return BY_NUMBER.get(k);
}

/** A listed row's line as one of its houses takes it: the row's, with the house's own walling where it has one. */
export function listedRowHouse(h: ListedHouse, i: number): ListedHouse {
  const own = h.houses?.[i];
  if (!own?.front && !own?.side) return h;
  return { ...h, front: own.front ?? h.front, side: own.side ?? h.side, ...(own.front ? { paints: undefined } : {}) };
}

/** A building's data with a listed house's heights and roof in place of the data's. */
export function listedData<T extends { e?: number; t: number; s?: string; d?: number }>(b: T, h: ListedHouse): T {
  return { ...b, e: h.eaves ?? b.e, t: h.top ?? b.t, s: h.roof?.s ?? b.s, d: h.roof && 'd' in h.roof ? h.roof.d : b.d } as T;
}

/** The facade of a listed house: its entry's walling in place of the rule's draw; the rule's soot and nothing else. */
export function listedFacade(rule: FacadeChoice, h: ListedHouse, i?: number): FacadeChoice {
  // (A row's houses take its paints in turn.)
  const paint = h.paints && i !== undefined ? h.paints[i % h.paints.length]! : h.front.wall;
  const wall = h.front.finish === FINISH.rubble ? STONE : paintOf(paint);
  const side = h.side.finish === FINISH.rubble ? STONE : h.side.finish === FINISH.slate ? SLATE_WALL : paintOf(h.side.wall ?? h.front.wall);
  return { wall, roof: h.tile ? TILE_ROOF : slateRoof(h.k), finish: h.front.finish, flags: (h.front.flags ?? 0) | (rule.flags & FLAG.sooty), side: { wall: side, finish: h.side.finish } };
}

/** Does a wall whose outward bearing is `brg` face `deg` (within 40°)? */
export function facesBearing(brg: number, deg: number): boolean {
  return Math.abs(((brg - deg + 540) % 360) - 180) <= 40;
}
