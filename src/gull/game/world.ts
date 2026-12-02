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
}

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
}

export interface Contact {
  /** Outward normal of the surface touched. */
  normal: V3;
  floor: boolean;
  water: boolean;
}

export interface SphereResult {
  pos: V3;
  contacts: Contact[];
}

/** How far up a step counts as floor for the gull's sphere (m): the roofs' stair steps at the grid's cell size. */
export const STEP = 0.45;

export class World {
  readonly grids: Grid[];
  waterLevel: number;
  readonly solids: Solid[] = [];
  /** Roofed spaces: still air, and dry below the waterline (Room). */
  readonly rooms: Room[] = [];
  /** handoff: m5. Things that move and can be stood on (Platform), and which platform each of their solids is in. */
  readonly platforms: Platform[] = [];
  private readonly rideOf = new Map<Solid, Platform>();
  /** Ground where no grid reaches (m ODN), e.g. SailSim's terrain function. */
  private readonly beyond: (e: number, n: number) => number;
  /** Where the play area ends (soft limit, handled by the gull). */
  readonly bounds: { eMin: number; eMax: number; nMin: number; nMax: number };

  /** Bare ground where people walk (no roofs or tree crowns), m ODN. */
  private readonly ground?: (e: number, n: number) => number;

  /** The wind, if there is one (setWind). */
  private windField?: WindField;
  /**
   * The stream at (e, n) (m/s), if whoever built the world knows it: a gull afloat drifts with it. Optional; the
   * application can set it from SailSim's tidal stream.
   */
  current?: (e: number, n: number) => { e: number; n: number };

  constructor(o: { grids: Grid[]; waterLevel: number; beyond?: (e: number, n: number) => number; ground?: (e: number, n: number) => number; bounds?: World['bounds'] }) {
    // Finest first: cellTop and cellBox take the first grid that covers a point.
    this.grids = [...o.grids].sort((a, b) => a.cell - b.cell);
    this.waterLevel = o.waterLevel;
    this.beyond = o.beyond ?? (() => -50);
    this.ground = o.ground;
    const g = this.grids[this.grids.length - 1];
    this.bounds = o.bounds ?? (g ? { eMin: g.e0, eMax: g.e0 + g.nx * g.cell, nMin: g.n0, nMax: g.n0 + g.ny * g.cell } : { eMin: -1e4, eMax: 1e4, nMin: -1e4, nMax: 1e4 });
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
      const b = this.bounds;
      const k = (d: number) => Math.max(0, Math.min(1, d / m));
      if (w.e > 0) w.e *= k(b.eMax - e);
      else w.e *= k(e - b.eMin);
      if (w.n > 0) w.n *= k(b.nMax - n);
      else w.n *= k(n - b.nMin);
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

  /** The room (e, n, h) is in, if any: the first that holds it, `margin` metres of slack above and below. */
  roomAt(e: number, n: number, h: number, margin = 0.3): Room | undefined {
    for (const r of this.rooms) if (inRoom(r, e, n, h, margin)) return r;
    return undefined;
  }

  /** The water at (e, n, h): its level, or −Infinity inside a room, which is dry whatever the river outside does. */
  private waterAt(e: number, n: number, h: number): number {
    return this.rooms.length && this.roomAt(e, n, h) ? -Infinity : this.waterLevel;
  }

  /** Move the world's own clock on (the gusts, a shift of wind). A mission calls this once a step. */
  tick(dt: number): void {
    if (this.windField) this.windField.advance(dt);
    // handoff: m5. A platform has not moved in this step until the mission moves it.
    for (const p of this.platforms) {
      p.delta = v3();
      p.vel = v3();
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
    for (const p of this.platforms) {
      for (const s of p.solids) {
        if (Math.abs(s.h1 - h) > slack || s.h1 <= top) continue;
        const inside = insideSolid2d(s, e, n) || (reach > 0 && [[reach, 0], [-reach, 0], [0, reach], [0, -reach]].some(([de, dn]) => insideSolid2d(s, e + de!, n + dn!)));
        if (!inside) continue;
        best = p;
        top = s.h1;
      }
    }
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

  /** The ground people stand on at (e, n) (m ODN): the bare ground where it is known, else the top of the cell. */
  groundAt(e: number, n: number): number {
    return this.ground ? this.ground(e, n) : this.cellTop(e, n);
  }

  addSolid(s: Solid): Solid {
    this.solids.push(s);
    return s;
  }

  removeSolid(s: Solid): void {
    const i = this.solids.indexOf(s);
    if (i >= 0) this.solids.splice(i, 1);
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

  /** The grid cell (as a box in e/n) that holds (e, n), and its size. */
  private cellBox(e: number, n: number): { e0: number; n0: number; cell: number } {
    for (const g of this.grids) {
      const i = Math.floor((e - g.e0) / g.cell);
      const j = Math.floor((n - g.n0) / g.cell);
      if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) continue;
      return { e0: g.e0 + i * g.cell, n0: g.n0 + j * g.cell, cell: g.cell };
    }
    const c = 2;
    return { e0: Math.floor(e / c) * c, n0: Math.floor(n / c) * c, cell: c };
  }

  /** The highest surface at (e, n): scenery, a solid's top, or the water (whichever is highest). */
  surfaceAt(e: number, n: number): { h: number; water: boolean } {
    let h = this.cellTop(e, n);
    for (const s of this.solids) if (insideSolid2d(s, e, n)) h = Math.max(h, s.h1);
    if (this.waterLevel > h) return { h: this.waterLevel, water: true };
    return { h, water: false };
  }

  /** Is (e, n) over open water (the scenery there lies below the water's surface)? */
  isWater(e: number, n: number): boolean {
    return this.surfaceAt(e, n).water;
  }

  /**
   * Resolve a sphere (centre p, radius r) against the world: walls (cells and solids rising more than `step` above
   * its feet) push it sideways, floors (and the water) push it up. Returns the corrected centre and the contacts.
   */
  collideSphere(p: V3, r: number, step = STEP): SphereResult {
    const pos = { ...p };
    const contacts: Contact[] = [];
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      const feet = pos.h - r;
      // Walls first: the cells around the sphere's footprint.
      const reach = r + 0.01;
      let support = -Infinity;
      // The cells under the footprint (each once): sampled at its centre and edges, which reaches every cell
      // a disc of this size can overlap when cells are at least as wide as the disc's radius.
      const seen = new Set<string>();
      const cells: { e0: number; n0: number; cell: number; top: number }[] = [];
      for (const de of [-reach, 0, reach]) {
        for (const dn of [-reach, 0, reach]) {
          const box = this.cellBox(pos.e + de, pos.n + dn);
          const key = `${box.e0},${box.n0},${box.cell}`;
          if (seen.has(key)) continue;
          seen.add(key);
          cells.push({ ...box, top: this.cellTop(box.e0 + box.cell * 0.5, box.n0 + box.cell * 0.5) });
        }
      }
      {
        for (const box of cells) {
          const top = box.top;
          // Closest point of the cell's square to the centre (2-D).
          const qe = Math.max(box.e0, Math.min(pos.e, box.e0 + box.cell));
          const qn = Math.max(box.n0, Math.min(pos.n, box.n0 + box.cell));
          const d2 = Math.hypot(pos.e - qe, pos.n - qn);
          if (d2 > r) continue;
          if (top <= feet + step) {
            // Floor under the footprint: the sphere rests on the highest one (within the disc at the contact height).
            const lift = Math.sqrt(Math.max(0, r * r - d2 * d2));
            support = Math.max(support, top + lift - r);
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
                [box.e0 - r - pos.e, 0],
                [box.e0 + box.cell + r - pos.e, 0],
                [0, box.n0 - r - pos.n],
                [0, box.n0 + box.cell + r - pos.n],
              ].sort((a, b) => Math.hypot(a[0]!, a[1]!) - Math.hypot(b[0]!, b[1]!));
              const [oe, on] = opts[0]!;
              pos.e += oe!;
              pos.n += on!;
              contacts.push({ normal: norm(v3(oe!, on!, 0)), floor: false, water: false });
            }
          }
          moved = true;
        }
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

  /** Normal of the scenery's surface at (e, n), from the slope of the cell tops (for landing on roofs). */
  floorNormal(e: number, n: number): V3 {
    const d = 0.5;
    const he = this.cellTop(e + d, n) - this.cellTop(e - d, n);
    const hn = this.cellTop(e, n + d) - this.cellTop(e, n - d);
    // Steps taller than a step are walls, not slope.
    const ge = Math.abs(he) > 2 * STEP ? 0 : he / (2 * d);
    const gn = Math.abs(hn) > 2 * STEP ? 0 : hn / (2 * d);
    return norm(v3(-ge, -gn, 1));
  }

  /** The support height under a sphere at p (for walking and standing), or -Infinity. */
  supportUnder(p: V3, r: number, step = STEP): { h: number; water: boolean } {
    let best = -Infinity;
    let water = false;
    const feet = p.h - r;
    for (const [de, dn] of [[0, 0], [r * 0.6, 0], [-r * 0.6, 0], [0, r * 0.6], [0, -r * 0.6]] as const) {
      const top = this.cellTop(p.e + de, p.n + dn);
      if (top <= feet + step && top > best) best = top;
    }
    for (const s of this.solids) {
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
      if (this.cellTop(p.e, p.n) > p.h + 0.05) return false;
    }
    for (const s of this.solids) if (s.sight !== false && segmentHitsSolid(s, a, b)) return false;
    return true;
  }

  /**
   * First point on the segment a→b inside the scenery, a solid or the water, or undefined. handoff: m5. With `ahead`
   * (s), a platform's solids are tested where they will be by then, and a point on one is given where that spot of
   * it is now (a drop that will land on a moving deck is marked on the deck).
   */
  raycast(a: V3, b: V3, ahead = 0): { point: V3; normal: V3; water: boolean; solid?: Solid } | undefined {
    const d = dist(a, b);
    const steps = Math.max(1, Math.ceil(d / 0.2));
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
      const top = this.cellTop(p.e, p.n);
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

/** How far a point inside a box's footprint is from its nearest side (m). */
function sideDepth(s: BoxSolid, p: V3): number {
  const c = Math.cos(-s.yaw);
  const sn = Math.sin(-s.yaw);
  const x = (p.e - s.e) * c - (p.n - s.n) * sn;
  const y = (p.e - s.e) * sn + (p.n - s.n) * c;
  return Math.min(s.hx - Math.abs(x), s.hy - Math.abs(y));
}

/** Does the segment a→b pass through the solid? (Sampled: the segments here are short.) */
export function segmentHitsSolid(s: Solid, a: V3, b: V3): boolean {
  const d = dist(a, b);
  const steps = Math.max(1, Math.ceil(d / 0.1));
  for (let i = 0; i <= steps; i++) {
    const p = lerp3(a, b, i / steps);
    if (p.h >= s.h0 && p.h <= s.h1 && insideSolid2d(s, p.e, p.n)) return true;
  }
  return false;
}
