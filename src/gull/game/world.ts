/**
 * The solid world the gull flies in. DOM-free (src/gull/game is checked by tsconfig.game.json).
 *
 * The town is a height grid captured from what the scene draws (src/gull/view/heightCapture.ts): each cell holds the
 * top of whatever stands there (ground, quay, roof, chimney, tree), so collisions match the picture. It is 2.5-D:
 * every cell is solid from below up to its top. The mission's own props (a table, a lamp, a mast) are exact solids
 * added on top. Water lies at `waterLevel`.
 *
 * Frame: SailSim's local metres, e east and n north of the RDYC origin; h is height above Ordnance Datum Newlyn
 * (m ODN). The scene draws y = h − waterLevel (src/render/scene.ts).
 *
 * The air moves too: `setWind` gives the world a wind (flight/wind.ts: slower near the ground and in the lee,
 * rising on windward slopes), `wind(e, n, h)` reads it, and `tick(dt)` moves its gusts on. A world with no wind set
 * has still air.
 */
import { WindField, type WindSpec } from './flight/wind';

// handoff: (movers) What moves and is solid (movers.ts imports only types from here, so there is no cycle at load).
import { Movers, type Mover } from './movers';

export interface V3 {
  e: number;
  n: number;
  h: number;
}

export const v3 = (e = 0, n = 0, h = 0): V3 => ({ e, n, h });
export const add = (a: V3, b: V3): V3 => ({ e: a.e + b.e, n: a.n + b.n, h: a.h + b.h });
export const sub = (a: V3, b: V3): V3 => ({ e: a.e - b.e, n: a.n - b.n, h: a.h - b.h });
export const scale = (a: V3, k: number): V3 => ({ e: a.e * k, n: a.n * k, h: a.h * k });
export const dot = (a: V3, b: V3): number => a.e * b.e + a.n * b.n + a.h * b.h;
export const len = (a: V3): number => Math.hypot(a.e, a.n, a.h);
export const dist = (a: V3, b: V3): number => Math.hypot(a.e - b.e, a.n - b.n, a.h - b.h);
export const dist2d = (a: { e: number; n: number }, b: { e: number; n: number }): number => Math.hypot(a.e - b.e, a.n - b.n);
export const norm = (a: V3): V3 => {
  const l = len(a);
  return l > 1e-9 ? scale(a, 1 / l) : v3(0, 1, 0);
};
export const lerp3 = (a: V3, b: V3, t: number): V3 => ({ e: a.e + (b.e - a.e) * t, n: a.n + (b.n - a.n) * t, h: a.h + (b.h - a.h) * t });

/** Unit vector for a compass heading (rad, 0 north, clockwise) and a pitch (rad, > 0 up). */
export function dirOf(yaw: number, pitch: number): V3 {
  const c = Math.cos(pitch);
  return { e: Math.sin(yaw) * c, n: Math.cos(yaw) * c, h: Math.sin(pitch) };
}

/** Compass heading of a direction (rad). */
export const headingOf = (d: { e: number; n: number }): number => Math.atan2(d.e, d.n);

export function wrapAngle(a: number): number {
  a = (a + Math.PI) % (2 * Math.PI);
  if (a < 0) a += 2 * Math.PI;
  return a - Math.PI;
}

export function lerpAngle(a: number, b: number, t: number): number {
  return a + wrapAngle(b - a) * t;
}

/** Closest point on segment ab to p. */
export function closestOnSegment(p: V3, a: V3, b: V3): V3 {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  if (l2 < 1e-12) return a;
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2));
  return add(a, scale(ab, t));
}

export interface Grid {
  /** South-west corner of cell (0, 0) (m), cell size (m), counts east and north. */
  e0: number;
  n0: number;
  cell: number;
  nx: number;
  ny: number;
  /** Top of each cell (m ODN), row-major from the south (index j * nx + i). NaN: nothing drawn there. */
  h: Float32Array;
  /**
   * handoff: (footing) What is under the feet inside each cell, where the bake knows it (heightCapture.ts foldTile):
   * the bake reads `ss` × `ss` samples a cell, and `cover` says what it found. 0: one level, flat. Every bit set: one
   * level, sloping (World.footAt reads the slope from the neighbouring cells). Otherwise two levels: a bit for each
   * sample (bit sj * ss + si, from the south-west) that belongs to the cell's top, and `drop` is how far below the top
   * the rest lie (m): on an eave the street, beside a chimney the slates. A grid without them (the stand-in towns of
   * the tests) is flat in every cell, as before.
   */
  cover?: Uint16Array;
  drop?: Float32Array;
  ss?: number;
}

/**
 * handoff: (footing) A post the scenery's plan put up (a lamp standard, a telegraph pole, a flagstaff, a sign): an
 * upright cylinder from its foot `h0` to its top `h1` (m ODN), of radius `r` (m), as drawn. The bake lists them beside
 * the grids (heightCapture.ts gatherPosts) and leaves them out of the grids, where they were missed or became columns.
 */
export interface Post {
  e: number;
  n: number;
  h0: number;
  h1: number;
  r: number;
}

/** handoff: (footing) Posts at least this thick (radius, m) block a guard's view; thinner ones (a lamp, a sign) do not. */
export const POST_SIGHT_R = 0.1;
/** The posts' spatial hash: square buckets this wide (m). */
const POST_BUCKET = 4;
const bucketKey = (i: number, j: number) => (i + 32768) * 65536 + (j + 32768);

export interface BoxSolid {
  kind: 'box';
  e: number;
  n: number;
  /** Rotation of the box's local x (half-width hx) from east, anticlockwise from above (rad). */
  yaw: number;
  hx: number;
  hy: number;
  h0: number;
  h1: number;
  /** Whether it blocks a guard's view (tables and lamps do not). */
  sight?: boolean;
  tag?: string;
}

export interface CylSolid {
  kind: 'cyl';
  e: number;
  n: number;
  r: number;
  h0: number;
  h1: number;
  sight?: boolean;
  tag?: string;
}

export type Solid = BoxSolid | CylSolid;

/**
 * handoff: (solids) A solid of the fixed scenery that the height grids do not hold: a parked car's body, bonnet and
 * boot, a moored boat's hull, deck and cabin, her mast (a cyl tagged 'post', met as a post is), a fingerpost's arm. The
 * scenery's own plans give them (src/gull/view/solidShapes.ts); the World keeps them in buckets (sceneryNear), apart
 * from a file's own `solids`, which the controller clears for each file.
 * - `group`: whose it is (a vessel's name, 'cars', 'moorings'): `hideScenery` takes a group out for a file that draws
 *   its own (File 5's steamer), `setScenery` replaces a group (the moored boats lie to the ebb or the flood).
 * - `float`: afloat. Its foot and top are `d0` and `d1` above its waterline, which is the water's level, or `bed` (m
 *   ODN) where she lies on the mud at low water (the Boat Float's boats): h0 and h1 follow the tide (World.waterLevel).
 */
export type ScenerySolid = Solid & { group?: string; float?: { d0: number; d1: number; bed: number }; off?: boolean; mover?: Mover };

/** handoff: (solids) A spatial hash of solids in square buckets: each is listed in every bucket its footprint reaches. */
class SolidHash<T extends Solid> {
  readonly all: T[] = [];
  private readonly buckets = new Map<number, T[]>();
  private stamp = 0;
  private readonly seen = new Map<T, number>();
  constructor(private readonly size: number) {}
  private static reach(s: Solid): number {
    return s.kind === 'cyl' ? s.r : Math.hypot(s.hx, s.hy);
  }
  add(s: T): void {
    this.all.push(s);
    const r = SolidHash.reach(s);
    const z = this.size;
    for (let i = Math.floor((s.e - r) / z); i <= Math.floor((s.e + r) / z); i++) {
      for (let j = Math.floor((s.n - r) / z); j <= Math.floor((s.n + r) / z); j++) {
        const k = bucketKey(i, j);
        const b = this.buckets.get(k);
        if (b) b.push(s);
        else this.buckets.set(k, [s]);
      }
    }
  }
  /** Take out every solid for which `drop` holds. */
  remove(drop: (s: T) => boolean): void {
    if (!this.all.some(drop)) return;
    const keep = this.all.filter((s) => !drop(s));
    this.all.length = 0;
    this.buckets.clear();
    this.seen.clear();
    for (const s of keep) this.add(s);
  }
  /** The solids whose footprint may come within `reach` (m, in plan) of (e, n), each once. */
  near(e: number, n: number, reach: number, out: T[]): T[] {
    out.length = 0;
    if (!this.all.length) return out;
    const z = this.size;
    const i0 = Math.floor((e - reach) / z);
    const i1 = Math.floor((e + reach) / z);
    const j0 = Math.floor((n - reach) / z);
    const j1 = Math.floor((n + reach) / z);
    const one = i0 === i1 && j0 === j1;
    if (!one && ++this.stamp > 1e9) {
      this.stamp = 1;
      this.seen.clear();
    }
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const b = this.buckets.get(bucketKey(i, j));
        if (!b) continue;
        for (const s of b) {
          if (Math.hypot(s.e - e, s.n - n) > SolidHash.reach(s) + reach) continue;
          if (!one) {
            if (this.seen.get(s) === this.stamp) continue;
            this.seen.set(s, this.stamp);
          }
          out.push(s);
        }
      }
    }
    return out;
  }
  /**
   * The solids in the buckets within `reach` (m, in plan) of the segment a→b, each once: what a sight line or a ray
   * may meet (a coarse list, to be tested against the segment itself).
   */
  along(a: { e: number; n: number }, b: { e: number; n: number }, reach: number, out: T[]): T[] {
    out.length = 0;
    if (!this.all.length) return out;
    if (++this.stamp > 1e9) {
      this.stamp = 1;
      this.seen.clear();
    }
    const z = this.size;
    const d = Math.hypot(b.e - a.e, b.n - a.n);
    const n = Math.max(1, Math.ceil(d / (z / 2)));
    const done: number[] = [];
    const r = reach + z / 2;
    for (let k = 0; k <= n; k++) {
      const e = a.e + ((b.e - a.e) * k) / n;
      const nn = a.n + ((b.n - a.n) * k) / n;
      for (let i = Math.floor((e - r) / z); i <= Math.floor((e + r) / z); i++) {
        for (let j = Math.floor((nn - r) / z); j <= Math.floor((nn + r) / z); j++) {
          const key = bucketKey(i, j);
          if (done.includes(key)) continue;
          done.push(key);
          const bucket = this.buckets.get(key);
          if (!bucket) continue;
          for (const s of bucket) {
            if (this.seen.get(s) === this.stamp) continue;
            this.seen.set(s, this.stamp);
            out.push(s);
          }
        }
      }
    }
    return out;
  }
}

/** handoff: (solids) The scenery's solids' buckets (m): a car's parts and a boat's slices are a metre or two long, and the Boat Float is packed. */
const SCENERY_BUCKET = 2;
/** A scenery cyl met as a post (thin: a mast, a staff), not as a drum. */
const isPost = (s: Solid): s is CylSolid => s.kind === 'cyl' && s.tag === 'post';

/**
 * A roofed space inside the world (a submarine's compartment, a shed): an upright box, long along the compass heading
 * `yaw`, from its floor `h0` to its ceiling `h1`. Its walls, floor and roof are ordinary solids (enclosure.ts builds
 * them); the room itself only says what is true inside: the air is still, and it is dry even below the water outside
 * (the floor may lie under the waterline, as a hull's does). The view keeps its camera inside a room with `view` set.
 */
export interface Room {
  id: string;
  name: string;
  e: number;
  n: number;
  yaw: number;
  halfLen: number;
  halfWid: number;
  h0: number;
  h1: number;
  view?: boolean;
  /** A room with windows (a railway carriage): the river outside it is still drawn. */
  open?: boolean;
}

/** Is (e, n, h) inside the room (with `margin` metres of slack above and below)? */
export function inRoom(r: Room, e: number, n: number, h: number, margin = 0): boolean {
  if (h < r.h0 - margin || h > r.h1 + margin) return false;
  const de = e - r.e;
  const dn = n - r.n;
  const along = de * Math.sin(r.yaw) + dn * Math.cos(r.yaw);
  const across = de * Math.cos(r.yaw) - dn * Math.sin(r.yaw);
  return Math.abs(along) <= r.halfLen && Math.abs(across) <= r.halfWid;
}

/**
 * handoff: m5. Something that moves and can be stood on (a ferry): a set of the world's solids that travel together.
 * A platform only translates; it never turns (a cable ferry keeps her heading both ways). The mission moves it with
 * `movePlatform` once a step, before the gull's step; `delta` is how far it went in this step (zero after `tick` until
 * it is moved) and `vel` how fast. What stands on it is carried: the gull by itself (Gull.riding), perches, drop
 * points, items and roosting gulls by the mission (Mission.carryOnPlatforms), people by the mission that put them there.
 */
export interface Platform {
  id: string;
  solids: Solid[];
  delta: V3;
  vel: V3;
  /**
   * handoff: m6. How far it turned in this step (compass, clockwise, rad) and about which point (where that point was
   * before the step's move): a boat under way follows the river round. Undefined while it has not turned.
   */
  turn?: { e: number; n: number; yaw: number };
  /**
   * handoff: (movers) The mover this is the platform of (src/gull/game/movers.ts): its solids are the mover's own, met
   * through the scenery (World.movers), not in `World.solids`.
   */
  mover?: Mover;
}

export interface Contact {
  /** Outward normal of the surface touched. */
  normal: V3;
  floor: boolean;
  water: boolean;
  /** handoff: (footing) The side of a post (World.posts): a gull clips it and goes round. */
  post?: boolean;
}

export interface SphereResult {
  pos: V3;
  contacts: Contact[];
}

/** How far up a step counts as floor for the gull's sphere (m): the roofs' stair steps at the grid's cell size. */
export const STEP = 0.45;
/** How far above the bare ground what is drawn may be and still be where people stand (a quay, a terrace, a flight of steps), m. */
const PEOPLE_STEP = 1.2;

const NONE: CylSolid[] = [];

/** handoff: (footing) A part of a cell the sphere may touch: a rectangle (m) at a height, or the cell's slope. */
interface CellPart {
  e0: number;
  n0: number;
  e1: number;
  n1: number;
  /** Its height (m ODN), or NaN for a slope: read with footAt at the point nearest the sphere. */
  h: number;
}

/** A box of the play area (local metres). */
export interface PlayBox {
  eMin: number;
  eMax: number;
  nMin: number;
  nMax: number;
}

export class World {
  readonly grids: Grid[];
  /** handoff: (solids) The water's level (m ODN); setting it floats the scenery afloat (ScenerySolid.float). */
  get waterLevel(): number {
    return this.wl;
  }
  set waterLevel(v: number) {
    this.wl = v;
    if (this.afloat.length && Math.abs(v - this.floatedAt) > 0.001) this.float();
  }
  private wl = 0;
  private floatedAt = NaN;
  readonly solids: Solid[] = [];
  /** Roofed spaces: still air, and dry below the waterline (Room). */
  readonly rooms: Room[] = [];
  /** handoff: m5. Things that move and can be stood on (Platform), and which platform each of their solids is in. */
  readonly platforms: Platform[] = [];
  private readonly rideOf = new Map<Solid, Platform>();
  /**
   * handoff: (movers) Everything that moves and is solid (src/gull/game/movers.ts): the road traffic, the river's
   * vessels, the boats on swinging moorings. Met with the scenery (sceneryNear, sceneryAlong); each is a platform.
   */
  readonly movers = new Movers(this.platforms);
  /** Ground where no grid reaches (m ODN), e.g. SailSim's terrain function. */
  private readonly beyond: (e: number, n: number) => number;
  /** Where the play area ends (soft limit, handled by the gull). */
  /**
   * The play area: one box, or that box and others that reach out of it (`also`: the Range off the river's mouth,
   * src/gull/game/playArea.ts). Ask `inPlay`, `edgeRoom`, `roomTowards` and `homeFrom` rather than reading the box.
   */
  readonly bounds: PlayBox & { also?: readonly PlayBox[] };
  private readonly boxes: PlayBox[];

  /** Bare ground where people walk (no roofs or tree crowns), m ODN. */
  private readonly ground?: (e: number, n: number) => number;

  /** The wind, if there is one (setWind). */
  private windField?: WindField;
  /**
   * The stream at (e, n) (m/s), if whoever built the world knows it: a gull afloat drifts with it. Optional; the
   * application can set it from SailSim's tidal stream.
   */
  current?: (e: number, n: number) => { e: number; n: number };

  /** handoff: (footing) The scenery's posts (Post), as solids, and the buckets of the spatial hash that holds them. */
  readonly posts: CylSolid[] = [];
  private readonly postBuckets = new Map<number, CylSolid[]>();

  /** handoff: (solids) The scenery's own solids (ScenerySolid): parked cars, moored boats, arms. */
  private readonly scenery = new SolidHash<ScenerySolid>(SCENERY_BUCKET);
  /** Those afloat, which follow the tide. */
  private afloat: ScenerySolid[] = [];
  /** Scratch lists for sceneryNear inside the world's own loops (one per caller, so that none overwrites another's). */
  private readonly nearA: ScenerySolid[] = [];
  private readonly nearB: ScenerySolid[] = [];

  /**
   * Where the tide reaches (src/gull/game/tideMask.ts): low ground that the picture keeps dry (Victoria Road, the
   * Pannier Market's yard) is ground whatever the water's level. Without it, every cell under the level is water.
   */
  private readonly tidal?: (e: number, n: number) => boolean;

  constructor(o: { grids: Grid[]; waterLevel: number; beyond?: (e: number, n: number) => number; ground?: (e: number, n: number) => number; bounds?: World['bounds']; posts?: readonly Post[]; tidal?: (e: number, n: number) => boolean }) {
    // Finest first: cellTop and cellBox take the first grid that covers a point.
    this.grids = [...o.grids].sort((a, b) => a.cell - b.cell);
    this.wl = o.waterLevel;
    this.tidal = o.tidal;
    this.beyond = o.beyond ?? (() => -50);
    this.ground = o.ground;
    const g = this.grids[this.grids.length - 1];
    this.bounds = o.bounds ?? (g ? { eMin: g.e0, eMax: g.e0 + g.nx * g.cell, nMin: g.n0, nMax: g.n0 + g.ny * g.cell } : { eMin: -1e4, eMax: 1e4, nMin: -1e4, nMax: 1e4 });
    this.boxes = [this.bounds, ...(this.bounds.also ?? [])];
    if (o.posts) this.addPosts(o.posts);
  }

  // ------------------------------------------------------------------ the play area

  /**
   * handoff: (File 9) A box of a file's own beside the play area's (Start Bay, south of the Range): the one there is at a
   * time, gone when the next file is laid (`dropBox`). Open water only: there is no grid under it.
   */
  addBox(b: PlayBox): void {
    this.dropBox();
    this.extraBox = b;
    this.boxes.push(b);
  }
  dropBox(): void {
    if (this.extraBox) this.boxes.splice(this.boxes.indexOf(this.extraBox), 1);
    this.extraBox = undefined;
  }
  private extraBox: PlayBox | undefined;

  /** Whether (e, n) is in the play area: in any of its boxes. */
  inPlay(e: number, n: number): boolean {
    for (const b of this.boxes) if (e >= b.eMin && e <= b.eMax && n >= b.nMin && n <= b.nMax) return true;
    return false;
  }

  /** How far inside the play area (e, n) is (m): the most room any of its boxes gives it; 0 or less outside. */
  edgeRoom(e: number, n: number): number {
    let best = -Infinity;
    for (const b of this.boxes) best = Math.max(best, Math.min(e - b.eMin, b.eMax - e, n - b.nMin, b.nMax - n));
    return best;
  }

  /** How far (e, n) may go east (de > 0), west, north (dn > 0) or south before it leaves the play area (m; 0 outside). */
  roomTowards(e: number, n: number, de: number, dn: number): number {
    let best = 0;
    for (const b of this.boxes) {
      if (e < b.eMin || e > b.eMax || n < b.nMin || n > b.nMax) continue;
      best = Math.max(best, de > 0 ? b.eMax - e : de < 0 ? e - b.eMin : dn > 0 ? b.nMax - n : n - b.nMin);
    }
    return best;
  }

  /** The box (e, n) is in, or the nearest to it: a gull turned back makes for its middle and is kept inside it. */
  homeBox(e: number, n: number): PlayBox {
    let best = this.boxes[0]!;
    let d = Infinity;
    for (const b of this.boxes) {
      // Inside: the deeper the better (negative). Outside: the distance to it.
      const out = Math.hypot(Math.max(b.eMin - e, 0, e - b.eMax), Math.max(b.nMin - n, 0, n - b.nMax));
      const k = out > 0 ? out : -Math.min(e - b.eMin, b.eMax - e, n - b.nMin, b.nMax - n);
      if (k < d) {
        d = k;
        best = b;
      }
    }
    return best;
  }

  // ------------------------------------------------------------------ posts (handoff: footing)

  /** Put up posts: solid to the gull at their drawn thickness, standable on top, out of sight lines if thin. */
  addPosts(list: readonly Post[]): void {
    for (const p of list) {
      const s: CylSolid = { kind: 'cyl', e: p.e, n: p.n, r: p.r, h0: p.h0, h1: p.h1, sight: p.r >= POST_SIGHT_R, tag: 'post' };
      this.posts.push(s);
      const i0 = Math.floor((p.e - p.r) / POST_BUCKET);
      const i1 = Math.floor((p.e + p.r) / POST_BUCKET);
      const j0 = Math.floor((p.n - p.r) / POST_BUCKET);
      const j1 = Math.floor((p.n + p.r) / POST_BUCKET);
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          const k = bucketKey(i, j);
          const b = this.postBuckets.get(k);
          if (b) b.push(s);
          else this.postBuckets.set(k, [s]);
        }
      }
    }
  }

  /** The posts within `reach` (m, in plan) of (e, n), each once. Costs nothing where there are none. */
  postsNear(e: number, n: number, reach: number): CylSolid[] {
    if (!this.posts.length) return NONE;
    const i0 = Math.floor((e - reach) / POST_BUCKET);
    const i1 = Math.floor((e + reach) / POST_BUCKET);
    const j0 = Math.floor((n - reach) / POST_BUCKET);
    const j1 = Math.floor((n + reach) / POST_BUCKET);
    let out: CylSolid[] | undefined;
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const b = this.postBuckets.get(bucketKey(i, j));
        if (!b) continue;
        for (const s of b) {
          if (Math.hypot(s.e - e, s.n - n) > s.r + reach) continue;
          if (!out) out = [s];
          else if (!out.includes(s)) out.push(s);
        }
      }
    }
    return out ?? NONE;
  }

  // ------------------------------------------------------------------ the scenery's solids (handoff: solids)

  /** Add solids of the fixed scenery (ScenerySolid): in buckets, met by the gull, the camera, sight lines and drops. */
  addScenery(list: readonly ScenerySolid[]): void {
    for (const s of list) {
      this.scenery.add(s);
      if (s.float) this.afloat.push(s);
    }
    if (list.some((s) => s.float)) this.float();
  }

  /** Replace every scenery solid of `group` by `list` (the moored boats, when a file's tide turns them). */
  setScenery(group: string, list: readonly ScenerySolid[]): void {
    this.scenery.remove((s) => s.group === group);
    this.afloat = this.afloat.filter((s) => s.group !== group);
    this.addScenery(list.map((s) => ({ ...s, group })));
  }

  /** Leave these groups out (a file that draws a vessel itself, src/gull/game/mission.ts hiddenVessels); the rest in. */
  hideScenery(groups: readonly string[]): void {
    for (const s of this.scenery.all) s.off = s.group !== undefined && groups.includes(s.group);
    this.movers.hide(groups); // handoff: (movers) a vessel under way a file draws itself
  }

  /** Every scenery solid (for tests and the tools). */
  get scenerySolids(): readonly ScenerySolid[] {
    return this.scenery.all;
  }

  /**
   * The scenery's solids (left out ones aside) whose footprint may come within `reach` (m, in plan) of (e, n). A fresh
   * list unless `out` is given. Costs a bucket or two where there are none.
   */
  sceneryNear(e: number, n: number, reach: number, out: ScenerySolid[] = []): ScenerySolid[] {
    this.scenery.near(e, n, reach, out);
    let k = 0;
    for (const s of out) if (!s.off) out[k++] = s;
    out.length = k;
    // handoff: (movers) and the solids of whatever moves near it, where it is now.
    if (this.movers.all.length) this.movers.near(e, n, reach, out);
    return out;
  }

  /** The scenery's solids (left out ones aside) that may lie on or near the segment a→b (in plan; a coarse list). */
  sceneryAlong(a: V3, b: V3, reach: number, out: ScenerySolid[] = []): ScenerySolid[] {
    this.scenery.along(a, b, reach, out);
    let k = 0;
    for (const s of out) if (!s.off) out[k++] = s;
    out.length = k;
    if (this.movers.all.length) this.movers.along(a, b, reach, out); // handoff: (movers)
    return out;
  }

  /** Put the solids afloat at the water's level (or on the mud under them). */
  private float(): void {
    this.floatedAt = this.wl;
    for (const s of this.afloat) {
      const f = s.float!;
      const base = Math.max(this.wl, f.bed);
      s.h0 = base + f.d0;
      s.h1 = base + f.d1;
    }
  }

  // ------------------------------------------------------------------ where the feet go (handoff: footing)

  /**
   * The walkable surface at (e, n) (m ODN): what the feet stand on, as drawn, to a few centimetres where the bake
   * says what lies inside each cell (Grid.cover, Grid.drop). On an eave, the roof as far as it is drawn and the street
   * beyond; on a slope, the slates, not the top of the slope in the cell. `cellTop` is still the top of everything in
   * the cell, for walls, the wind and the camera.
   */
  footAt(e: number, n: number): number {
    for (const g of this.grids) {
      const fi = (e - g.e0) / g.cell;
      const fj = (n - g.n0) / g.cell;
      const i = Math.floor(fi);
      const j = Math.floor(fj);
      if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) continue;
      const k = j * g.nx + i;
      const top = g.h[k]!;
      if (Number.isNaN(top)) return this.beyond(e, n);
      if (!g.cover) return top;
      const ss = g.ss ?? 4;
      const full = (1 << (ss * ss)) - 1;
      const cover = g.cover[k]!;
      if (cover === 0) return top;
      if (cover !== full) {
        // Two levels in the cell: the top where its samples are, the rest `drop` below.
        const si = Math.min(ss - 1, Math.floor((fi - i) * ss));
        const sj = Math.min(ss - 1, Math.floor((fj - j) * ss));
        return (cover >> (sj * ss + si)) & 1 ? top : top - (g.drop ? g.drop[k]! : 0);
      }
      // A slope: the top is where the slope is highest in the cell (at its outermost samples, `a` from the middle, or in
      // the middle on a ridge); the slope is read from the neighbours that carry it on (not a wall, not an edge).
      const c = g.cell;
      const a = c / 2 - c / (2 * ss);
      const dx = (fi - i - 0.5) * c;
      const dy = (fj - j - 0.5) * c;
      const h = top + this.slopePart(g, i, j, top, 1, 0, dx, a) + this.slopePart(g, i, j, top, 0, 1, dy, a);
      return Math.max(top - 2 * c, Math.min(top, h));
    }
    return this.beyond(e, n);
  }

  /**
   * How far below the cell's top a point `d` (m) from its middle lies along one axis (m, ≤ 0): from the slopes to the
   * neighbours either side (rise per metre), each if that neighbour is one level and no more than a 63° slope away.
   */
  private slopePart(g: Grid, i: number, j: number, top: number, di: number, dj: number, d: number, a: number): number {
    const c = g.cell;
    const ss = g.ss ?? 4;
    const nb = (s: number): number | undefined => {
      const ni = i + di * s;
      const nj = j + dj * s;
      if (ni < 0 || nj < 0 || ni >= g.nx || nj >= g.ny) return undefined;
      const k = nj * g.nx + ni;
      const t = g.h[k]!;
      if (Number.isNaN(t)) return undefined;
      const cv = g.cover![k]!;
      if (cv !== 0 && cv !== (1 << (ss * ss)) - 1) return undefined;
      if (Math.abs(t - top) > 2 * c) return undefined;
      return (t - top) / c;
    };
    const up = nb(1);
    const down = nb(-1);
    if (up === undefined && down === undefined) return 0;
    if (up !== undefined && down !== undefined) {
      // Falling away both sides: a ridge, its top in the middle. Rising both sides: a valley, its top at the sides.
      if (up < 0 && down < 0) return (d >= 0 ? up : down) * Math.abs(d);
      if (up > 0 && down > 0) {
        const s = d >= 0 ? up : down;
        return s * Math.abs(d) - s * a;
      }
      // One slope through the cell: its top at the outermost samples on the high side.
      const g2 = (up - down) / 2;
      return g2 * d - Math.abs(g2) * a;
    }
    // One side only: that slope, carried through.
    const s = up !== undefined ? up : -down!;
    return s * d - Math.abs(s) * a;
  }


  // ------------------------------------------------------------------ the air

  /** Give the world a wind (or none). Its gusts start from time zero, so the same seed plays the same way. */
  setWind(spec?: WindSpec): void {
    this.windEdge = 0;
    this.windField = spec && spec.speed > 0 ? new WindField((e, n) => Math.max(this.cellTop(e, n), this.waterLevel), spec) : undefined;
  }

  /** The wind as it is now (speed at 10 m in m/s, where from, gustiness), or undefined in still air. */
  get windSpec(): Readonly<Required<WindSpec>> | undefined {
    return this.windField?.spec;
  }

  /**
   * handoff: m5. Change the wind smoothly during a level, over `over` seconds: where it comes from (the shorter way
   * round), and how hard. The gusts carry on as they were (the same seed and clock), so nothing jumps; the HUD's wind
   * mark and gust cue read the new wind as it comes. Without a wind set, this sets one at once.
   */
  shiftWind(to: { speed?: number; fromDeg?: number }, over = 0): void {
    if (!this.windField) {
      if ((to.speed ?? 0) > 0) this.setWind({ speed: to.speed!, fromDeg: to.fromDeg ?? 0 });
      return;
    }
    this.windField.shift(to, over);
  }

  /**
   * handoff: ux-2. Within this distance of the play area's edge (m), the part of the wind blowing out of it fades away,
   * so that a gull left to the weather is not carried off the map (0: off; free flight's weather sets it).
   */
  windEdge = 0;

  /** The air's velocity at a point (m/s; h is up), `ahead` seconds from now. Zero in still air. */
  wind(e: number, n: number, h: number, ahead = 0): V3 {
    if (!this.windField || (this.rooms.length && this.roomAt(e, n, h))) return { e: 0, n: 0, h: 0 };
    const w = this.windField.at(e, n, h, ahead);
    const m = this.windEdge;
    if (m > 0) {
      const k = (d: number) => Math.max(0, Math.min(1, d / m));
      w.e *= k(this.roomTowards(e, n, w.e > 0 ? 1 : -1, 0));
      w.n *= k(this.roomTowards(e, n, 0, w.n > 0 ? 1 : -1));
    }
    return w;
  }

  /** The gusts alone at (e, n), `ahead` seconds from now: the factor on the day's speed (1 in still or steady air). */
  gustFactor(e: number, n: number, ahead = 0): number {
    return this.windField ? this.windField.gustFactor(e, n, ahead) : 1;
  }

  addRoom(r: Room): Room {
    this.rooms.push(r);
    return r;
  }

  /** Take a room away again (the carriage the gull has left). */
  removeRoom(r: Room): void {
    const i = this.rooms.indexOf(r);
    if (i >= 0) this.rooms.splice(i, 1);
  }

  /**
   * (B-44) Take away every room but the scenery's own: a file's rooms go with the file. File 4's were left behind, so on
   * a second go in one visit `roomAt` found the first go's room, the mission did not know it for its own, and the gull
   * was not aboard inside the boat.
   */
  keepRooms(keep: readonly Room[]): void {
    this.rooms.splice(0, this.rooms.length, ...keep);
  }

  /** The room (e, n, h) is in, if any: the first that holds it, `margin` metres of slack above and below. */
  roomAt(e: number, n: number, h: number, margin = 0.3): Room | undefined {
    for (const r of this.rooms) if (inRoom(r, e, n, h, margin)) return r;
    return undefined;
  }

  /**
   * The water at (e, n, h): its level, or −Infinity inside a room, which is dry whatever the river outside does, and
   * on ground the tide does not reach (`tidal`).
   */
  private waterAt(e: number, n: number, h: number): number {
    if (this.rooms.length && this.roomAt(e, n, h)) return -Infinity;
    return this.tideReaches(e, n) ? this.waterLevel : -Infinity;
  }

  /** Whether the tide reaches (e, n): everywhere, in a world that was told nothing of it. */
  tideReaches(e: number, n: number): boolean {
    return !this.tidal || this.tidal(e, n);
  }

  /** Move the world's own clock on (the gusts, a shift of wind). A mission calls this once a step. */
  tick(dt: number): void {
    if (this.windField) this.windField.advance(dt);
    // handoff: m5. A platform has not moved in this step until the mission moves it.
    for (const p of this.platforms) {
      // (movers: new vectors only where it moved, for there may be some hundreds of platforms)
      if (p.delta.e || p.delta.n || p.delta.h) p.delta = v3();
      if (p.vel.e || p.vel.n || p.vel.h) p.vel = v3();
      p.turn = undefined;
    }
  }

  // ------------------------------------------------------------------ things that move (handoff: m5)

  /** Make these solids one platform (adding any that are not yet in the world). */
  addPlatform(id: string, solids: Solid[]): Platform {
    const p: Platform = { id, solids: [...solids], delta: v3(), vel: v3() };
    for (const s of p.solids) {
      if (!this.solids.includes(s)) this.addSolid(s);
      this.rideOf.set(s, p);
    }
    this.platforms.push(p);
    return p;
  }

  /** Move a platform by `d` in this step of `dt` seconds: every solid of it goes with it. */
  movePlatform(p: Platform, d: V3, dt: number): void {
    for (const s of p.solids) {
      s.e += d.e;
      s.n += d.n;
      s.h0 += d.h;
      s.h1 += d.h;
    }
    p.delta = add(p.delta, d);
    p.vel = dt > 0 ? scale(p.delta, 1 / dt) : v3();
  }

  /**
   * handoff: m6. Turn a platform by `dyaw` (compass, clockwise, rad) about the point `about` in this step: every solid
   * goes round with it. Call it before `movePlatform` in the same step (the turn is about where it was).
   */
  turnPlatform(p: Platform, about: { e: number; n: number }, dyaw: number): void {
    if (!dyaw) return;
    const c = Math.cos(dyaw);
    const s = Math.sin(dyaw);
    for (const sd of p.solids) {
      const de = sd.e - about.e;
      const dn = sd.n - about.n;
      sd.e = about.e + de * c + dn * s;
      sd.n = about.n - de * s + dn * c;
      // A box's yaw is anticlockwise from east: a clockwise turn takes it back.
      if (sd.kind === 'box') sd.yaw -= dyaw;
    }
    p.turn = { e: about.e, n: about.n, yaw: (p.turn?.yaw ?? 0) + dyaw };
  }

  /** handoff: m6. The platform moved or turned in this step. */
  platformMoved(p: Platform): boolean {
    return !!(p.delta.e || p.delta.n || p.delta.h || p.turn);
  }

  /** handoff: m6. Where a point resting on the platform is after this step's turn and move. */
  carried(p: Platform, pos: V3): V3 {
    let e = pos.e;
    let n = pos.n;
    if (p.turn) {
      const c = Math.cos(p.turn.yaw);
      const s = Math.sin(p.turn.yaw);
      const de = e - p.turn.e;
      const dn = n - p.turn.n;
      e = p.turn.e + de * c + dn * s;
      n = p.turn.n - de * s + dn * c;
    }
    return v3(e + p.delta.e, n + p.delta.n, pos.h + p.delta.h);
  }

  /** The platform a solid belongs to, if any. */
  platformOf(s: Solid): Platform | undefined {
    return this.rideOf.get(s);
  }

  /**
   * The platform whose top a thing at (e, n) with its base at `h` rests on: the top of one of its solids within
   * `slack` metres of `h`, under the point or within `reach` of it. Undefined if it rests on anything else.
   */
  platformAt(e: number, n: number, h: number, slack = 0.3, reach = 0): Platform | undefined {
    if (!this.platforms.length) return undefined;
    let best: Platform | undefined;
    let top = -Infinity;
    const look = (p: Platform, solids: readonly Solid[]) => {
      for (const s of solids) {
        if (Math.abs(s.h1 - h) > slack || s.h1 <= top) continue;
        const inside = insideSolid2d(s, e, n) || (reach > 0 && [[reach, 0], [-reach, 0], [0, reach], [0, -reach]].some(([de, dn]) => insideSolid2d(s, e + de!, n + dn!)));
        if (!inside) continue;
        best = p;
        top = s.h1;
      }
    };
    // A file's own platforms; then the movers' (handoff: (movers)), only those about and near, where they are now.
    if (this.platforms.length > this.movers.all.length) for (const p of this.platforms) if (!p.mover) look(p, p.solids);
    this.movers.forNear(e, n, reach, (m) => look(m.platform, m.solids()));
    return best;
  }

  /** The platform a sphere of radius `r` centred at `p` is standing on, if any. */
  platformUnder(p: V3, r: number): Platform | undefined {
    if (!this.platforms.length) return undefined;
    const support = this.supportUnder(p, r);
    if (support.water) return undefined;
    return this.platformAt(p.e, p.n, support.h, 0.05, r * 0.6);
  }

  /** The highest top within `r` of (e, n): where to put a perch on a narrow wall or a ridge. */
  highestNear(e: number, n: number, r = 1.5): V3 {
    let best = v3(e, n, this.cellTop(e, n));
    const step = 0.25;
    for (let de = -r; de <= r; de += step) {
      for (let dn = -r; dn <= r; dn += step) {
        if (de * de + dn * dn > r * r) continue;
        const h = this.cellTop(e + de, n + dn);
        if (h > best.h + 0.05) best = v3(e + de, n + dn, h);
      }
    }
    return best;
  }

  /**
   * handoff: (footing) A spot to stand at height `h` at or near (e, n): (e, n) itself if what is drawn there is at that
   * height (footAt), or a little below it (down to it), else the nearest point within 0.75 m that is, a little in from its edge; else (e, n) as given (a
   * point on a solid, a deck, a table). For perches set at a cell's top (cellTop, highestNear), which can be the top of
   * a roof that covers only part of the cell.
   */
  standOn(e: number, n: number, h: number): V3 {
    const at = (pe: number, pn: number) => Math.abs(this.footAt(pe, pn) - h) <= 0.05;
    if (at(e, n)) return v3(e, n, h);
    // On the slates a little below the given height (a perch set at the top of a cell of a sloping roof): down onto them.
    const here = this.footAt(e, n);
    if (here < h && here > h - 0.3) return v3(e, n, here);
    for (let r = 0.125; r <= 0.75 + 1e-6; r += 0.125) {
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8;
        const pe = e + Math.sin(a) * r;
        const pn = n + Math.cos(a) * r;
        if (!at(pe, pn)) continue;
        // A little further in, where that is the same height too: the feet clear of the edge.
        const qe = e + Math.sin(a) * (r + 0.08);
        const qn = n + Math.cos(a) * (r + 0.08);
        return at(qe, qn) ? v3(qe, qn, h) : v3(pe, pn, h);
      }
    }
    return v3(e, n, h);
  }

  /**
   * The ground people stand on at (e, n) (m ODN): what is drawn under their feet (footAt: a pavement, a quay, a step),
   * not the top of the cell (an eave, a rail or a wall top beside them: owner, 10 Dec 2026, "People are walking in
   * mid-air at times"). Not a roof over them either: where what is drawn is more than a step above the bare ground
   * (`ground`, SailSim's terrain in the game), the cell's lower level if that is a step from the ground, else the ground.
   * Without bare ground (the tests' town), the lower level where the cell's two are a storey apart (an eave over a
   * street). handoff: (garrison) was the bare ground, or the cell's top, which lifted the files' guards onto eaves.
   */
  groundAt(e: number, n: number): number {
    const foot = this.footAt(e, n);
    if (this.ground) {
      const bare = this.ground(e, n);
      if (foot <= bare + PEOPLE_STEP) return foot;
      const low = this.lowerAt(e, n);
      return low <= bare + PEOPLE_STEP ? low : bare;
    }
    const low = this.lowerAt(e, n);
    return foot - low >= 2 ? low : foot;
  }

  /** The lower of the two levels in the cell at (e, n) (m ODN), where it holds two; else footAt. */
  lowerAt(e: number, n: number): number {
    for (const g of this.grids) {
      const i = Math.floor((e - g.e0) / g.cell);
      const j = Math.floor((n - g.n0) / g.cell);
      if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) continue;
      const k = j * g.nx + i;
      const top = g.h[k]!;
      const full = (1 << ((g.ss ?? 4) * (g.ss ?? 4))) - 1;
      if (Number.isNaN(top) || !g.cover || !g.drop || g.cover[k] === 0 || g.cover[k] === full) break;
      return top - g.drop[k]!;
    }
    return this.footAt(e, n);
  }

  addSolid(s: Solid): Solid {
    this.solids.push(s);
    return s;
  }

  removeSolid(s: Solid): void {
    const i = this.solids.indexOf(s);
    if (i >= 0) this.solids.splice(i, 1);
  }

  /**
   * The size of the cells that know (e, n) (m): the finest grid that covers it, or Infinity beyond them all. Feet can
   * be held to footAt within a hand's breadth only where this is half a metre or less.
   */
  cellSizeAt(e: number, n: number): number {
    for (const g of this.grids) {
      const i = Math.floor((e - g.e0) / g.cell);
      const j = Math.floor((n - g.n0) / g.cell);
      if (i >= 0 && j >= 0 && i < g.nx && j < g.ny) return g.cell;
    }
    return Infinity;
  }

  /** Top of the scenery in the cell holding (e, n) (m ODN): the finest grid that covers it, else the terrain. */
  cellTop(e: number, n: number): number {
    for (const g of this.grids) {
      const i = Math.floor((e - g.e0) / g.cell);
      const j = Math.floor((n - g.n0) / g.cell);
      if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) continue;
      const v = g.h[j * g.nx + i]!;
      return Number.isNaN(v) ? this.beyond(e, n) : v;
    }
    return this.beyond(e, n);
  }

  /**
   * handoff: (footing) The top of what is drawn at (e, n), to the bake's sample: cellTop, except where the cell holds
   * two levels (an eave, a chimney on the slates) and (e, n) is off the upper one, where it is the lower level. For sight
   * lines: a line that passes beside an eave, inside the eave's cell, is not blocked by it.
   */
  drawnTop(e: number, n: number): number {
    for (const g of this.grids) {
      const i = Math.floor((e - g.e0) / g.cell);
      const j = Math.floor((n - g.n0) / g.cell);
      if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) continue;
      const k = j * g.nx + i;
      const v = g.h[k]!;
      if (Number.isNaN(v)) return this.beyond(e, n);
      const ss = g.ss ?? 4;
      const full = (1 << (ss * ss)) - 1;
      const cover = g.cover ? g.cover[k]! : 0;
      if (cover === 0 || cover === full) return v;
      const si = Math.min(ss - 1, Math.floor(((e - g.e0) / g.cell - i) * ss));
      const sj = Math.min(ss - 1, Math.floor(((n - g.n0) / g.cell - j) * ss));
      return (cover >> (sj * ss + si)) & 1 ? v : v - (g.drop ? g.drop[k]! : 0);
    }
    return this.beyond(e, n);
  }

  /**
   * handoff: (footing) The parts of the cell that holds (e, n), for the sphere: the whole cell at its top (or its
   * slope), or, where the bake says the cell holds two levels (an eave, a chimney on the slates), the samples at the top
   * (their bounding rectangle) and the whole cell at the lower level.
   */
  private cellParts(e: number, n: number, out: CellPart[], seen: Set<string>): void {
    for (const g of this.grids) {
      const i = Math.floor((e - g.e0) / g.cell);
      const j = Math.floor((n - g.n0) / g.cell);
      if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) continue;
      const key = `${g.cell},${g.e0},${g.n0},${i},${j}`;
      if (seen.has(key)) return;
      seen.add(key);
      const k = j * g.nx + i;
      const e0 = g.e0 + i * g.cell;
      const n0 = g.n0 + j * g.cell;
      const c = g.cell;
      const top0 = g.h[k]!;
      const top = Number.isNaN(top0) ? this.beyond(e0 + c / 2, n0 + c / 2) : top0;
      const ss = g.ss ?? 4;
      const full = (1 << (ss * ss)) - 1;
      const cover = g.cover && !Number.isNaN(top0) ? g.cover[k]! : 0;
      const drop = g.drop && !Number.isNaN(top0) ? g.drop[k]! : 0;
      if (cover === 0 || cover === full) {
        out.push({ e0, n0, e1: e0 + c, n1: n0 + c, h: cover === full ? NaN : top });
        return;
      }
      let si0 = ss;
      let si1 = -1;
      let sj0 = ss;
      let sj1 = -1;
      for (let b = 0; b < ss * ss; b++) {
        if (!((cover >> b) & 1)) continue;
        const si = b % ss;
        const sj = (b - si) / ss;
        si0 = Math.min(si0, si);
        si1 = Math.max(si1, si);
        sj0 = Math.min(sj0, sj);
        sj1 = Math.max(sj1, sj);
      }
      const u = c / ss;
      out.push({ e0, n0, e1: e0 + c, n1: n0 + c, h: top - drop });
      if (si1 >= 0) out.push({ e0: e0 + si0 * u, n0: n0 + sj0 * u, e1: e0 + (si1 + 1) * u, n1: n0 + (sj1 + 1) * u, h: top });
      return;
    }
    // Beyond every grid: the terrain, in 2 m squares.
    const c = 2;
    const e0 = Math.floor(e / c) * c;
    const n0 = Math.floor(n / c) * c;
    const key = `beyond,${e0},${n0}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ e0, n0, e1: e0 + c, n1: n0 + c, h: this.beyond(e0 + c / 2, n0 + c / 2) });
  }

  /** The surface at (e, n), as cellTop, but where it is a solid's or a post's top the highest of those. */
  surfaceAt(e: number, n: number): { h: number; water: boolean } {
    let h = this.cellTop(e, n);
    for (const s of this.solids) if (insideSolid2d(s, e, n)) h = Math.max(h, s.h1);
    for (const s of this.postsNear(e, n, 0)) if (insideSolid2d(s, e, n)) h = Math.max(h, s.h1);
    for (const s of this.sceneryNear(e, n, 0, this.nearA)) if (insideSolid2d(s, e, n)) h = Math.max(h, s.h1);
    if (this.waterLevel > h && this.tideReaches(e, n)) return { h: this.waterLevel, water: true };
    return { h, water: false };
  }

  /** Is (e, n) over open water (the scenery there lies below the water's surface)? */
  isWater(e: number, n: number): boolean {
    return this.surfaceAt(e, n).water;
  }

  /**
   * Resolve a sphere (centre p, radius r) against the world: walls (cells, posts and solids rising more than `step`
   * above its feet) push it sideways, floors (and the water) push it up. Returns the corrected centre and the contacts.
   *
   * handoff: (footing) The feet are at the bottom of the sphere, under its centre, and stand only on what is under
   * them (footAt, a solid's or a post's top, the water): a roof that reaches under the side of the body but not under
   * the feet does not hold the gull up, so it does not stand out in the air beyond an eave. A step up within the body's
   * reach (a kerb, a stair, the slates uphill) still lifts it, unless the feet are over a drop.
   */
  collideSphere(p: V3, r: number, step = STEP): SphereResult {
    const pos = { ...p };
    const contacts: Contact[] = [];
    const parts: CellPart[] = [];
    const seen = new Set<string>();
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      const feet = pos.h - r;
      // What is under the feet: the scenery, else a solid's or a post's top within a step, else the water.
      const under = this.footAt(pos.e, pos.n);
      let base = Math.max(under, this.waterAt(pos.e, pos.n, pos.h));
      for (const s of this.solids) if (s.h1 <= feet + step && s.h1 > base && insideSolid2d(s, pos.e, pos.n)) base = s.h1;
      // handoff: (solids) The scenery's solids near the sphere: a car's roof or a deck is a base as a solid's top is.
      const scen = this.sceneryNear(pos.e, pos.n, r + 0.01, this.nearA);
      for (const s of scen) if (s.h1 <= feet + step && s.h1 > base && insideSolid2d(s, pos.e, pos.n)) base = s.h1;
      let support = under <= feet + step ? under : -Infinity;
      // The cells under the footprint (each once): sampled at its centre and edges, which reaches every cell a disc
      // of this size can overlap when cells are at least as wide as the disc's radius.
      const reach = r + 0.01;
      parts.length = 0;
      seen.clear();
      for (const de of [-reach, 0, reach]) for (const dn of [-reach, 0, reach]) this.cellParts(pos.e + de, pos.n + dn, parts, seen);
      for (const part of parts) {
        // Closest point of the part to the centre (2-D).
        const qe = Math.max(part.e0, Math.min(pos.e, part.e1));
        const qn = Math.max(part.n0, Math.min(pos.n, part.n1));
        const d2 = Math.hypot(pos.e - qe, pos.n - qn);
        if (d2 > r) continue;
        const inside = d2 <= 1e-6;
        const top = Number.isNaN(part.h) ? (inside ? under : this.footAt(qe, qn)) : part.h;
        if (top <= feet + step) {
          if (inside) continue;
          // A step up within reach: the sphere rests on it (within the disc at the contact height).
          if (top > base + step) continue;
          const lift = Math.sqrt(Math.max(0, r * r - d2 * d2));
          support = Math.max(support, top + lift - r);
          continue;
        }
        if (inside && under < top - 1e-3) {
          // The centre is over the lower part of a cell of two levels (beside a chimney's rectangle, an L of roof).
          continue;
        }
        // A wall: push out sideways.
        if (d2 > 1e-6) {
          const k = (r - d2 + 1e-4) / d2;
          pos.e += (pos.e - qe) * k;
          pos.n += (pos.n - qn) * k;
          contacts.push({ normal: norm(v3(pos.e - qe, pos.n - qn, 0)), floor: false, water: false });
        } else {
          // Inside the column: out by the nearest side, or up if the top is near.
          if (top - feet < 0.9) {
            pos.h = top + r;
            contacts.push({ normal: v3(0, 0, 1), floor: true, water: false });
          } else {
            const opts = [
              [part.e0 - r - pos.e, 0],
              [part.e1 + r - pos.e, 0],
              [0, part.n0 - r - pos.n],
              [0, part.n1 + r - pos.n],
            ].sort((a, b) => Math.hypot(a[0]!, a[1]!) - Math.hypot(b[0]!, b[1]!));
            const [oe, on] = opts[0]!;
            pos.e += oe!;
            pos.n += on!;
            contacts.push({ normal: norm(v3(oe!, on!, 0)), floor: false, water: false });
          }
        }
        moved = true;
      }
      // Posts: thin uprights at their drawn thickness.
      for (const s of this.postsNear(pos.e, pos.n, reach)) {
        const c = collidePost(s, pos, r, step);
        if (!c) continue;
        pos.e = c.pos.e;
        pos.n = c.pos.n;
        pos.h = c.pos.h;
        contacts.push(c.contact);
        if (!c.contact.floor) moved = true;
      }
      // handoff: (solids) The scenery's solids: masts as posts, bodies and hulls as solids (looked up where the sphere is now).
      for (const s of this.sceneryNear(pos.e, pos.n, r + 0.01, this.nearA)) {
        const c = isPost(s) ? collidePost(s, pos, r, step) : collideSolid(s, pos, r, step);
        if (!c) continue;
        pos.e = c.pos.e;
        pos.n = c.pos.n;
        pos.h = c.pos.h;
        contacts.push(c.contact);
        if (!c.contact.floor) moved = true;
      }
      // Solids.
      for (const s of this.solids) {
        const c = collideSolid(s, pos, r, step);
        if (c) {
          pos.e = c.pos.e;
          pos.n = c.pos.n;
          pos.h = c.pos.h;
          contacts.push(c.contact);
          if (!c.contact.floor) moved = true;
        }
      }
      // Floors and water.
      const water = this.waterAt(pos.e, pos.n, pos.h);
      if (support > -Infinity && pos.h - r < support) {
        const n = this.floorNormal(pos.e, pos.n);
        pos.h = support + r;
        contacts.push({ normal: n, floor: true, water: false });
      }
      if (pos.h - r < water && water >= support) {
        pos.h = water + r;
        contacts.push({ normal: v3(0, 0, 1), floor: true, water: true });
      }
      if (!moved) break;
    }
    return { pos, contacts };
  }

  /** Normal of the scenery's surface at (e, n), from the slope of what the feet stand on (for landing on roofs). */
  floorNormal(e: number, n: number): V3 {
    const d = 0.25;
    const he = this.footAt(e + d, n) - this.footAt(e - d, n);
    const hn = this.footAt(e, n + d) - this.footAt(e, n - d);
    // Steps taller than a step are walls, not slope.
    const ge = Math.abs(he) > STEP ? 0 : he / (2 * d);
    const gn = Math.abs(hn) > STEP ? 0 : hn / (2 * d);
    return norm(v3(-ge, -gn, 1));
  }

  /**
   * The support height under a sphere at p (for walking and standing), or -Infinity: what is under its feet (the
   * middle of it), within `step` of them. handoff: (footing) Not what is under the edge of the body: a gull whose feet
   * are over the drop beyond an eave has nothing under it.
   */
  supportUnder(p: V3, r: number, step = STEP): { h: number; water: boolean } {
    let best = -Infinity;
    let water = false;
    const feet = p.h - r;
    const top = this.footAt(p.e, p.n);
    if (top <= feet + step) best = top;
    for (const s of this.solids) {
      if (insideSolid2d(s, p.e, p.n) && s.h1 <= feet + step && s.h1 > best) best = s.h1;
    }
    for (const s of this.postsNear(p.e, p.n, 0)) {
      if (insideSolid2d(s, p.e, p.n) && s.h1 <= feet + step && s.h1 > best) best = s.h1;
    }
    for (const s of this.sceneryNear(p.e, p.n, 0, this.nearA)) {
      if (insideSolid2d(s, p.e, p.n) && s.h1 <= feet + step && s.h1 > best) best = s.h1;
    }
    const wl = this.waterAt(p.e, p.n, p.h);
    if (wl > best) {
      best = wl;
      water = true;
    }
    return { h: best, water };
  }

  /** Whether a straight line from a to b is clear of the scenery and of solids that block sight. */
  lineOfSight(a: V3, b: V3): boolean {
    const d = dist(a, b);
    const steps = Math.max(2, Math.ceil(d / 0.4));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      // The last half metre at each end is the eye and the target themselves.
      if (t * d < 0.5 || (1 - t) * d < 0.5) continue;
      const p = lerp3(a, b, t);
      if (this.drawnTop(p.e, p.n) > p.h + 0.05) return false;
      // handoff: (footing) A post as thick as a head hides what is behind it; a lamp standard does not.
      if (this.posts.length) for (const s of this.postsNear(p.e, p.n, 0.25)) if (s.sight && segmentHitsSolid(s, a, b)) return false;
    }
    // handoff: (solids) The scenery's solids that hide what is behind them (a car's body, a hull: `sight` set), each
    // tested once, on the line less its last half metre at each end (the eye and the target).
    if ((this.scenery.all.length || this.movers.all.length) && d > 1) {
      const a0 = lerp3(a, b, 0.5 / d);
      const b0 = lerp3(a, b, 1 - 0.5 / d);
      for (const s of this.sceneryAlong(a0, b0, 0.25, this.nearB)) if (s.sight && segmentMeetsSolid(s, a0, b0)) return false;
    }
    for (const s of this.solids) if (s.sight !== false && segmentHitsSolid(s, a, b)) return false;
    return true;
  }

  /**
   * First point on the segment a→b inside the scenery, a solid or the water, or undefined. handoff: m5. With `ahead`
   * (s), a platform's solids are tested where they will be by then, and a point on one is given where that spot of
   * it is now (a drop that will land on a moving deck is marked on the deck). With `through`, the scenery's solids it
   * holds for are passed through, as if not there (the landing assist's look passes people: U-1).
   */
  raycast(a: V3, b: V3, ahead = 0, through?: (s: ScenerySolid) => boolean): { point: V3; normal: V3; water: boolean; solid?: Solid } | undefined {
    const d = dist(a, b);
    const steps = Math.max(1, Math.ceil(d / 0.2));
    // handoff: (solids) The scenery's solids the ray meets, found once for the whole ray (then which it meets first).
    const any = this.scenery.all.length > 0 || this.movers.all.length > 0;
    // handoff: (movers) With `ahead`, a mover's solid is met where it will be by then: the ray is moved back by as far.
    const back = (s: ScenerySolid): V3 | undefined => (ahead > 0 && s.mover && (s.mover.vel.e || s.mover.vel.n || s.mover.vel.h) ? scale(s.mover.vel, -ahead) : undefined);
    const scenery = any ? this.sceneryAlong(a, b, 0.25 + (ahead > 0 ? 15 * ahead : 0), this.nearB) : this.nearB;
    let k = 0;
    for (const s of scenery) {
      if (through?.(s)) continue;
      const bk = back(s);
      if (bk ? segmentMeetsSolid(s, add(a, bk), add(b, bk)) : segmentMeetsSolid(s, a, b)) scenery[k++] = s;
    }
    scenery.length = k;
    let prev = a;
    for (let i = 1; i <= steps; i++) {
      const p = lerp3(a, b, i / steps);
      for (const s of this.solids) {
        const pl = ahead > 0 ? this.rideOf.get(s) : undefined;
        if (pl && (pl.vel.e || pl.vel.n || pl.vel.h)) {
          const back = scale(pl.vel, -ahead);
          const q = add(p, back);
          if (segmentHitsSolid(s, add(prev, back), q)) return { point: { ...q, h: Math.min(q.h, s.h1) }, normal: v3(0, 0, 1), water: false, solid: s };
          continue;
        }
        if (segmentHitsSolid(s, prev, p)) return { point: { ...p, h: Math.min(p.h, s.h1) }, normal: v3(0, 0, 1), water: false, solid: s };
      }
      // handoff: (footing) The posts, and the scenery where the feet would meet it (footAt: an eave as drawn).
      for (const s of this.postsNear(p.e, p.n, 0.2)) if (segmentHitsSolid(s, prev, p)) return { point: { ...p, h: Math.min(p.h, s.h1) }, normal: v3(0, 0, 1), water: false, solid: s };
      // handoff: (solids) The scenery's solids: a drop lands on a car's roof or a deck.
      // Where the line meets one, found to a millimetre or so, and given at its top, as a look that meets a wall of the
      // grid is (a look along a deck meets the side of its next step up, or the bow; the landing assist stands the gull on it).
      for (const s of scenery) {
        const bk = back(s);
        const p0 = bk ? add(prev, bk) : prev;
        const p1 = bk ? add(p, bk) : p;
        if (!segmentMeetsSolid(s, p0, p1)) continue;
        let lo = 0;
        let hi = 1;
        for (let k = 0; k < 8; k++) {
          const mid = (lo + hi) / 2;
          if (segmentMeetsSolid(s, p0, lerp3(p0, p1, mid))) hi = mid;
          else lo = mid;
        }
        // handoff: (movers) On a mover, the spot of it that will be there, where that spot is now.
        const q = lerp3(p0, p1, hi);
        // A roof with air under it (tag 'roof': Kingswear's train shed; 'train': a carriage's, from inside it), met from underneath: its underside, facing
        // down. Given at its top, the landing assist took a look up at the roof for a place to stand, and put the gull
        // through it.
        if ((s.tag === 'roof' || s.tag === 'train') && p0.h < s.h0 && q.h < s.h0 + 0.01) return { point: { ...q, h: s.h0 }, normal: v3(0, 0, -1), water: false, solid: s };
        return { point: { ...q, h: s.h1 }, normal: v3(0, 0, 1), water: false, solid: s };
      }
      const top = this.footAt(p.e, p.n);
      const wl = this.waterAt(p.e, p.n, p.h);
      if (p.h <= top && top >= wl) return { point: { ...p, h: top }, normal: this.floorNormal(p.e, p.n), water: false };
      if (p.h <= wl) return { point: { ...p, h: wl }, normal: v3(0, 0, 1), water: true };
      prev = p;
    }
    return undefined;
  }
}

/** Is (e, n) inside the solid's footprint? */
export function insideSolid2d(s: Solid, e: number, n: number): boolean {
  if (s.kind === 'cyl') return Math.hypot(e - s.e, n - s.n) <= s.r;
  const c = Math.cos(-s.yaw);
  const sn = Math.sin(-s.yaw);
  const de = e - s.e;
  const dn = n - s.n;
  const x = de * c - dn * sn;
  const y = de * sn + dn * c;
  return Math.abs(x) <= s.hx && Math.abs(y) <= s.hy;
}

/** Closest point of a solid's footprint to (e, n), and whether (e, n) is inside. */
function closest2d(s: Solid, e: number, n: number): { e: number; n: number; inside: boolean } {
  if (s.kind === 'cyl') {
    const de = e - s.e;
    const dn = n - s.n;
    const d = Math.hypot(de, dn);
    if (d <= s.r) return { e, n, inside: true };
    return { e: s.e + (de / d) * s.r, n: s.n + (dn / d) * s.r, inside: false };
  }
  const c = Math.cos(-s.yaw);
  const sn = Math.sin(-s.yaw);
  const de = e - s.e;
  const dn = n - s.n;
  const x = de * c - dn * sn;
  const y = de * sn + dn * c;
  const qx = Math.max(-s.hx, Math.min(s.hx, x));
  const qy = Math.max(-s.hy, Math.min(s.hy, y));
  const inside = qx === x && qy === y;
  // Back to e/n.
  const c2 = Math.cos(s.yaw);
  const s2 = Math.sin(s.yaw);
  return { e: s.e + qx * c2 - qy * s2, n: s.n + qx * s2 + qy * c2, inside };
}

function collideSolid(s: Solid, p: V3, r: number, step: number): { pos: V3; contact: Contact } | undefined {
  if (p.h - r > s.h1 || p.h + r < s.h0) return undefined;
  const q = closest2d(s, p.e, p.n);
  const d = Math.hypot(p.e - q.e, p.n - q.n);
  if (!q.inside && d > r) return undefined;
  const feet = p.h - r;
  if (s.h1 <= feet + step || (q.inside && s.h1 - feet < 0.6)) {
    // On top of it.
    const lift = q.inside ? r : Math.sqrt(Math.max(0, r * r - d * d));
    const h = s.h1 + lift;
    if (p.h >= h) return undefined;
    return { pos: { ...p, h }, contact: { normal: v3(0, 0, 1), floor: true, water: false } };
  }
  if (q.inside) {
    // Up into it from underneath (a roof, a deckhead, a pipe overhead): back down, when that is the shorter way out.
    if (p.h < s.h0) {
      const below = p.h + r - s.h0;
      const side = s.kind === 'cyl' ? s.r - Math.hypot(p.e - s.e, p.n - s.n) : sideDepth(s, p);
      if (below < side + r) return { pos: { ...p, h: s.h0 - r - 1e-4 }, contact: { normal: v3(0, 0, -1), floor: false, water: false } };
    }
    // Inside: out the nearest way sideways (rare: only at speed).
    if (s.kind === 'cyl') {
      const de = p.e - s.e || 1e-3;
      const dn = p.n - s.n;
      const l = Math.hypot(de, dn);
      const k = (s.r + r) / l;
      const pos = { e: s.e + de * k, n: s.n + dn * k, h: p.h };
      return { pos, contact: { normal: norm(v3(de, dn, 0)), floor: false, water: false } };
    }
    const c = Math.cos(-s.yaw);
    const sn = Math.sin(-s.yaw);
    const x = (p.e - s.e) * c - (p.n - s.n) * sn;
    const y = (p.e - s.e) * sn + (p.n - s.n) * c;
    const ox = s.hx - Math.abs(x);
    const oy = s.hy - Math.abs(y);
    let nx = 0;
    let ny = 0;
    let lx = x;
    let ly = y;
    if (ox < oy) {
      nx = Math.sign(x) || 1;
      lx = nx * (s.hx + r);
    } else {
      ny = Math.sign(y) || 1;
      ly = ny * (s.hy + r);
    }
    const c2 = Math.cos(s.yaw);
    const s2 = Math.sin(s.yaw);
    const pos = { e: s.e + lx * c2 - ly * s2, n: s.n + lx * s2 + ly * c2, h: p.h };
    return { pos, contact: { normal: norm(v3(nx * c2 - ny * s2, nx * s2 + ny * c2, 0)), floor: false, water: false } };
  }
  const k = (r - d + 1e-4) / Math.max(d, 1e-6);
  const pos = { e: p.e + (p.e - q.e) * k, n: p.n + (p.n - q.n) * k, h: p.h };
  return { pos, contact: { normal: norm(v3(p.e - q.e, p.n - q.n, 0)), floor: false, water: false } };
}

/**
 * handoff: (footing) A sphere against a post: on its top if the feet are over it (a gull may stand on a lamp), else
 * pushed out round its side, unless the body passes over its top. A thin thing, so no step up onto it from beside.
 */
function collidePost(s: CylSolid, p: V3, r: number, step: number): { pos: V3; contact: Contact } | undefined {
  if (p.h - r > s.h1 || p.h + r < s.h0) return undefined;
  const de = p.e - s.e;
  const dn = p.n - s.n;
  const d = Math.hypot(de, dn);
  const feet = p.h - r;
  if (d <= s.r && (s.h1 <= feet + step || s.h1 - feet < 0.6)) {
    const h = s.h1 + r;
    if (p.h >= h) return undefined;
    return { pos: { ...p, h }, contact: { normal: v3(0, 0, 1), floor: true, water: false } };
  }
  if (d > s.r + r) return undefined;
  // The body clears its top.
  if (s.h1 <= feet + 0.12) return undefined;
  // Under its foot (a post hanging over nothing: never, but a sphere below h0 is not inside it).
  if (p.h < s.h0) return undefined;
  const ue = d > 1e-6 ? de / d : 1;
  const un = d > 1e-6 ? dn / d : 0;
  const out = s.r + r + 1e-4;
  return { pos: { e: s.e + ue * out, n: s.n + un * out, h: p.h }, contact: { normal: v3(ue, un, 0), floor: false, water: false, post: true } };
}

/** How far a point inside a box's footprint is from its nearest side (m). */
function sideDepth(s: BoxSolid, p: V3): number {
  const c = Math.cos(-s.yaw);
  const sn = Math.sin(-s.yaw);
  const x = (p.e - s.e) * c - (p.n - s.n) * sn;
  const y = (p.e - s.e) * sn + (p.n - s.n) * c;
  return Math.min(s.hx - Math.abs(x), s.hy - Math.abs(y));
}

/** Does the segment a→b pass through the solid? (Sampled: the segments here are short.) */
/**
 * handoff: (solids) Whether the segment a→b meets a solid, exactly (no sampling): the part of the segment within the
 * solid's heights, clipped to its footprint. segmentHitsSolid's answer, without its sample every 10 cm along the whole
 * segment (a guard's look across the Boat Float met hundreds of hulls' boxes, a thousand samples each).
 */
export function segmentMeetsSolid(s: Solid, a: V3, b: V3): boolean {
  // Heights: t in [t0, t1].
  let t0 = 0;
  let t1 = 1;
  const dh = b.h - a.h;
  if (Math.abs(dh) < 1e-12) {
    if (a.h < s.h0 || a.h > s.h1) return false;
  } else {
    const ta = (s.h0 - a.h) / dh;
    const tb = (s.h1 - a.h) / dh;
    t0 = Math.max(t0, Math.min(ta, tb));
    t1 = Math.min(t1, Math.max(ta, tb));
    if (t0 > t1) return false;
  }
  const de = b.e - a.e;
  const dn = b.n - a.n;
  if (s.kind === 'cyl') {
    // |a + t d − c| ≤ r.
    const fe = a.e - s.e;
    const fn = a.n - s.n;
    const A = de * de + dn * dn;
    const B = 2 * (fe * de + fn * dn);
    const C = fe * fe + fn * fn - s.r * s.r;
    if (A < 1e-12) return C <= 0;
    const disc = B * B - 4 * A * C;
    if (disc < 0) return false;
    const q = Math.sqrt(disc);
    return Math.max(t0, (-B - q) / (2 * A)) <= Math.min(t1, (-B + q) / (2 * A));
  }
  // Into the box's own frame (as insideSolid2d), then the slabs |x| ≤ hx, |y| ≤ hy.
  const c = Math.cos(-s.yaw);
  const sn = Math.sin(-s.yaw);
  const ae = a.e - s.e;
  const an = a.n - s.n;
  const slabs: [number, number, number][] = [
    [ae * c - an * sn, de * c - dn * sn, s.hx],
    [ae * sn + an * c, de * sn + dn * c, s.hy],
  ];
  for (const [p, v, h] of slabs) {
    if (Math.abs(v) < 1e-12) {
      if (Math.abs(p) > h) return false;
      continue;
    }
    const ta = (-h - p) / v;
    const tb = (h - p) / v;
    t0 = Math.max(t0, Math.min(ta, tb));
    t1 = Math.min(t1, Math.max(ta, tb));
    if (t0 > t1) return false;
  }
  return true;
}

export function segmentHitsSolid(s: Solid, a: V3, b: V3): boolean {
  const d = dist(a, b);
  const steps = Math.max(1, Math.ceil(d / 0.1));
  for (let i = 0; i <= steps; i++) {
    const p = lerp3(a, b, i / steps);
    if (p.h >= s.h0 && p.h <= s.h1 && insideSolid2d(s, p.e, p.n)) return true;
  }
  return false;
}
