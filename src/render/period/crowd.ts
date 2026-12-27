import { STATIONS } from '../../gull/game/survey';
import { inPlanting, planAvenueGardens } from '../green/placeGreen';
import { clearOfMissions, type RoadLine } from './street';
import { LOUNGE } from '../sitting';
import { nameKey, placeRng, streamBase } from './streams';
import { BAND } from './band'; // Gull Britannia: (the lead, O-43)
import { folkBandIn } from '../../gull/game/folkBand'; // Gull Britannia: (the lead, O-43)

/**
 * Gull Britannia (agent townsfolk): the seaside Saturday of June 1967 where a gull flies (fresh-eyes review R-2). The
 * walkers of src/render/population.ts are spread over every road of both towns; this plans the people who stand,
 * sit and wait in the places a gull is: leaning on the Embankments' rail, crabbing and fishing off the quays, sitting in
 * the deckchairs round the bandstand, talking in twos and threes on the pavements of Duke Street and the Quay, children,
 * a dog on a lead, fishermen at their pots, a postman, the deckchair attendant, and the garrison off duty in pairs with
 * tea or an ice cream. Pure: positions from the road data and the functions given, so it can be tested without drawing.
 * Seeded (the street's own rng). Illustrative (E): who and how many are not from any count of the day.
 *
 * Frame: metres east (e) and north (n) of the Royal Dart Yacht Club; heights (y) in m ODN, or above the water for
 * people on a floating pontoon; facing is a compass bearing (0 north, clockwise).
 */

/** Looks, as src/render/people.ts LOOKS: man in a jacket, woman, shirtsleeves, uniform, garrison off duty. */
export const LOOK = { man: 0, woman: 1, casual: 2, uniform: 3, garrison: 4 } as const;
/** Activities, as src/render/people.ts ACT. */
export const DO = { idle: 0, chat: 2, lean: 3, sit: 4, lounge: 5, fish: 6, hold: 7, watch: 18 } as const;

export type PropId = 'rod' | 'bucket' | 'ball' | 'dog' | 'cup' | 'cone' | 'case' | 'basket' | 'crabline' | 'glasses' | 'balalaika' | 'bayan' | 'contrabass' | 'tambourine' | 'permit' | 'clipboard'
  // Gull Britannia: (crew) the ferries' people's (src/gull/game/crew.ts), who are not of the crowd: never in its plan.
  | 'satchel' | 'greatcoat' | 'tickets' | 'heavingline';

export interface CrowdPerson {
  e: number;
  n: number;
  y: number;
  floating: boolean;
  facing: number;
  act: number;
  look: number;
  child: boolean;
  /** Which of the look's options (src/render/people.ts optionOf), when it matters: 2 is the postman's cap. */
  opt?: 1 | 2 | 3;
  /** A clothing colour (sRGB hex) instead of one of the look's: the fisherman's guernsey. */
  colour?: number;
  /** The group this person belongs to (people and props of a group are cleared together). */
  group: number;
  /**
   * Gull Britannia (agent figures2): where the plan put them (the rail, a pavement, an open place, a seat, the pots) and
   * the line of the rail or the pavement there (compass), for arrangeCrowd. They change nothing in planCrowd.
   */
  where?: Where;
  along?: number;
}

export type Where = 'rail' | 'pavement' | 'square' | 'seat' | 'gear';

export interface CrowdProp {
  id: PropId;
  e: number;
  n: number;
  y: number;
  /** Compass bearing of the person it belongs to (or of the thing itself). */
  yaw: number;
  /** Stature scale of the person holding it (1 for a thing on the ground; the drawing sets it from the holder). */
  scale: number;
  group: number;
}

/** The busy places (the review's list), where the crowd is planned and where it is counted. */
export const BUSY: readonly { name: string; e: number; n: number }[] = [
  { name: 'North Embankment', e: -268, n: 480 },
  { name: 'South Embankment', e: -286, n: 300 },
  { name: 'Boat Float', e: -322, n: 385 },
  { name: 'Duke Street and the Butterwalk', e: -395, n: 410 },
  { name: 'Royal Avenue Gardens', e: -306, n: 452 },
  { name: "Bayard's Cove", e: -305, n: 45 },
  { name: 'Lower Ferry, Dartmouth', e: -305, n: 104 },
  { name: 'Kingswear front and station', e: 35, n: 65 },
];

/** Within this of a busy place (m), walkers are weighted up (src/render/population.ts). */
export const BUSY_RADIUS = 75;
export const nearBusy = (e: number, n: number, r = BUSY_RADIUS): boolean => BUSY.some((b) => Math.hypot(e - b.e, n - b.n) < r);

/** A riverside road whose river edge has people along it (name, near: to pick the right line). */
const RAILS: readonly { road: string; near: { e: number; n: number }; pitch: number; fill: number }[] = [
  // Round 2 (lead's review): a group at the Embankments' rail about every 6 to 8 m (a slot every 5.5 m, some blocked).
  { road: 'South Embankment', near: { e: -290, n: 260 }, pitch: 5.5, fill: 0.95 },
  { road: 'North Embankment', near: { e: -265, n: 470 }, pitch: 5.5, fill: 0.95 },
  { road: 'The Quay', near: { e: -339, n: 377 }, pitch: 5.5, fill: 0.9 },
  { road: 'Lower Ferry Slip', near: { e: -310, n: 105 }, pitch: 5, fill: 0.9 },
  { road: "Bayard's Cove", near: { e: -300, n: 30 }, pitch: 6, fill: 0.85 },
  { road: 'Bayards Cove', near: { e: -305, n: 40 }, pitch: 6, fill: 0.85 },
  { road: 'The Square', near: { e: 23, n: 29 }, pitch: 6, fill: 0.85 },
];

/** Shopping and front streets, whose pavements have people standing about (name, near). */
const PAVEMENTS: readonly { road: string; near: { e: number; n: number }; pitch: number }[] = [
  { road: 'Duke Street', near: { e: -402, n: 410 }, pitch: 1.5 },
  { road: 'The Quay', near: { e: -339, n: 377 }, pitch: 3.0 },
  { road: 'Fairfax Place', near: { e: -348, n: 289 }, pitch: 3.5 },
  { road: 'South Embankment', near: { e: -290, n: 260 }, pitch: 4.5 },
  { road: 'North Embankment', near: { e: -265, n: 470 }, pitch: 5 },
  { road: 'Lower Street', near: { e: -330, n: 120 }, pitch: 4 },
  { road: 'Hauley Road', near: { e: -319, n: 262 }, pitch: 4 },
  { road: 'Fore Street', near: { e: 60, n: 75 }, pitch: 3.5 },
  { road: 'The Square', near: { e: 23, n: 29 }, pitch: 3.0 },
  { road: 'Lower Ferry Slip', near: { e: -310, n: 105 }, pitch: 3.0 },
];

/** Open places where people stand about in groups (centre, radius m, how many groups at most). */
const SQUARES: readonly { why: string; e: number; n: number; r: number; groups: number }[] = [
  { why: 'the Boat Float quays', e: -322, n: 385, r: 34, groups: 14 },
  { why: 'Royal Avenue Gardens', e: -312, n: 448, r: 26, groups: 18 },
  { why: "Bayard's Cove", e: -306, n: 52, r: 26, groups: 13 },
  { why: 'the Lower Ferry slip', e: -303, n: 106, r: 16, groups: 10 },
  { why: 'Kingswear station forecourt', e: 50, n: 88, r: 22, groups: 11 },
  { why: 'Kingswear front', e: 18, n: 40, r: 20, groups: 12 },
  { why: 'the South Embankment promenade', e: -284, n: 280, r: 40, groups: 10 },
  { why: 'the North Embankment by the river boats', e: -250, n: 400, r: 30, groups: 8 },
];

/** The bandstand in the Royal Avenue Gardens (src/render/landmarks67/bandstand.ts). */
const BANDSTAND: readonly [number, number] = [-305.8, 451.8];

/** Where the deckchair attendant stands: by the board at the Gardens' gate (src/render/dressing/plan.ts). */
const ATTENDANT = { e: -317, n: 452.5 };

export interface CrowdInput {
  roads: readonly RoadLine[];
  /**
   * Where a person can stand at (e, n), keeping `room` m clear of everything solid (a building, a parked vehicle, a
   * lamp, a bench, a piece of dressing) and off the carriageway: the height of what they stand on (m ODN), or
   * undefined. Bare ground is accepted only well clear of walls (the drawn ground and the terrain can differ there).
   */
  standAt: (e: number, n: number, room: number) => number | undefined;
  /** The ground (m ODN) as drawn, for finding the quay's edge. */
  ground: (e: number, n: number) => number;
  /** The deckchairs (src/render/dressing/plan.ts), each facing (compass) the bandstand. */
  seats: readonly { e: number; n: number; yaw: number; h: number }[];
  /** Fishermen's gear on the quays (crab pots, nets). */
  gear: readonly { e: number; n: number; h: number }[];
  low: boolean;
  rng: { next(): number };
}

export interface CrowdPlan {
  people: CrowdPerson[];
  props: CrowdProp[];
  /** Benches set at the Embankments' rail (facing the river), drawn with the quays' own. */
  benches: { e: number; n: number; y: number; facing: number; group: number }[];
  /** How many of each scene were placed, for the report and the tests. */
  scenes: Record<string, number>;
}

/** A quay wall's coping is this wide from its face (m; src/render/quays.ts COPING_W): people stand behind it. */
export const QUAY_COPING_M = 0.9;
/** How far behind a quay's face a person's feet are kept (m): clear of the coping. A bench's middle, a little more. */
export const QUAY_ROOM_M = QUAY_COPING_M + 0.25;
export const QUAY_BENCH_ROOM_M = QUAY_COPING_M + 0.5;

/**
 * Gull Britannia: (the lead; owner, 10 Dec 2026: "People are walking in mid-air at times") nobody stands outside a
 * quay's wall, or in its coping. The plan finds the river's edge from the grid's heights, whose made ground runs a
 * metre or two past the wall's face (the wall is drawn at its line, src/sim/env/quays.ts, land on the left going
 * along it): at Bayard's Cove and by the Lower Ferry thirteen people and a bench stood beyond the coping, over the
 * river. Each group with anyone nearer a face than `room` (or past it, up to `reach` m) is moved back as one, square
 * to that wall, by as much as its outermost needs: its people, the things they hold and their bench. A group with
 * anyone afloat or on a jetty's deck (`onDeck`) is left where it is. No draw from any stream. Returns the groups moved.
 */
export function keepBehindQuays(
  plan: { people: { e: number; n: number; group: number; floating?: boolean }[]; props: { e: number; n: number; group: number }[]; benches: { e: number; n: number; group: number }[] },
  quays: readonly { line: readonly (readonly [number, number])[] }[],
  onDeck: (e: number, n: number) => boolean = () => false,
  reach = 3,
): number {
  /** How far (e, n) must go to be `room` behind the nearest face within reach, and which way (inland, a unit vector). */
  const need = (e: number, n: number, room: number): { by: number; ie: number; in: number } | undefined => {
    let best: { d: number; ie: number; in: number } | undefined;
    for (const q of quays) {
      for (let i = 1; i < q.line.length; i++) {
        const [ae, an] = q.line[i - 1]!;
        const [be, bn] = q.line[i]!;
        const len = Math.hypot(be - ae, bn - an);
        if (len < 1e-6) continue;
        const ue = (be - ae) / len;
        const un = (bn - an) / len;
        const t = (e - ae) * ue + (n - an) * un;
        // Beside this stretch of the face only (past its ends the next stretch, or no wall, decides).
        if (t < 0 || t > len) continue;
        // + on the land (the left going along the line).
        const left = -(e - ae) * un + (n - an) * ue;
        if (left < -reach || left > room) continue;
        if (!best || Math.abs(left) < Math.abs(best.d)) best = { d: left, ie: -un, in: ue };
      }
    }
    return best && best.d < room ? { by: room - best.d, ie: best.ie, in: best.in } : undefined;
  };
  const groups = new Map<number, { by: number; ie: number; in: number } | null>();
  const note = (g: number, e: number, n: number, room: number, fixed: boolean) => {
    if (groups.get(g) === null) return;
    if (fixed) {
      groups.set(g, null);
      return;
    }
    const w = need(e, n, room);
    const had = groups.get(g);
    if (w && (!had || w.by > had.by)) groups.set(g, w);
  };
  for (const x of plan.people) note(x.group, x.e, x.n, QUAY_ROOM_M, x.floating === true || onDeck(x.e, x.n));
  for (const b of plan.benches) note(b.group, b.e, b.n, QUAY_BENCH_ROOM_M, onDeck(b.e, b.n));
  let moved = 0;
  for (const m of groups.values()) if (m) moved++;
  if (!moved) return 0;
  for (const list of [plan.people, plan.props, plan.benches]) {
    for (const x of list) {
      const m = groups.get(x.group);
      if (!m) continue;
      x.e += m.ie * m.by;
      x.n += m.in * m.by;
    }
  }
  return moved;
}

/**
 * Gull Britannia (kingswear5): nobody of the crowd stands on Kingswear's track, used or not. Each group with anyone
 * nearer a road's centre line than `room` (2.6 m, as the platform's own people keep: ./platformFolk.ts) is moved as one,
 * square to that road and away from it, by as much as its nearest needs: its people, the things they hold and their
 * bench. The move is kept only if every one of them then stands `room` clear of every road, and where `standAt` allows
 * (clear of houses, vehicles and things); else the group goes the other way across the track, and failing that stays.
 * No draw from any stream, so nobody else moves. Returns the groups moved. (A man stood on the release road's stub at
 * (48.7, 95.5) on both presets: reports/agents/kingswear5.md.)
 */
export function keepOffTracks(
  plan: { people: { e: number; n: number; y?: number; group: number; floating?: boolean }[]; props: { e: number; n: number; group: number }[]; benches: { e: number; n: number; y?: number; group: number }[] },
  roads: readonly (readonly (readonly [number, number])[])[],
  standAt: (e: number, n: number, room: number) => number | undefined,
  room = TRACK_ROOM_M,
): number {
  if (!roads.length) return 0;
  /** The nearest point of any road to (e, n): its distance and the unit vector from it to (e, n). */
  const nearest = (e: number, n: number): { d: number; ue: number; un: number } => {
    let best = { d: Infinity, ue: 0, un: 1 };
    for (const line of roads) {
      for (let i = 1; i < line.length; i++) {
        const [ae, an] = line[i - 1]!;
        const [be, bn] = line[i]!;
        const de = be - ae;
        const dn = bn - an;
        const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
        const pe = ae + de * t;
        const pn = an + dn * t;
        const d = Math.hypot(e - pe, n - pn);
        if (d < best.d) {
          // On the line itself, the way is square to it (to its left).
          const L = Math.hypot(de, dn) || 1;
          best = d > 1e-6 ? { d, ue: (e - pe) / d, un: (n - pn) / d } : { d, ue: -dn / L, un: de / L };
        }
      }
    }
    return best;
  };
  const byGroup = new Map<number, { e: number; n: number; floating?: boolean }[]>();
  for (const x of plan.people) {
    const list = byGroup.get(x.group) ?? [];
    list.push(x);
    byGroup.set(x.group, list);
  }
  const moves = new Map<number, [number, number]>();
  for (const [g, list] of byGroup) {
    if (list.some((x) => x.floating)) continue;
    let worst: { d: number; ue: number; un: number } | undefined;
    for (const x of list) {
      const q = nearest(x.e, x.n);
      if (q.d < room && (!worst || q.d < worst.d)) worst = q;
    }
    if (!worst) continue;
    const ok = (de: number, dn: number) => list.every((x) => nearest(x.e + de, x.n + dn).d >= room && standAt(x.e + de, x.n + dn, 0.3) !== undefined);
    for (const by of [room - worst.d + 0.05, -(room + worst.d + 0.05)]) {
      if (ok(worst.ue * by, worst.un * by)) {
        moves.set(g, [worst.ue * by, worst.un * by]);
        break;
      }
    }
  }
  if (!moves.size) return 0;
  for (const list of [plan.people, plan.props, plan.benches] as { e: number; n: number; y?: number; group: number }[][]) {
    for (const x of list) {
      const m = moves.get(x.group);
      if (!m) continue;
      x.e += m[0];
      x.n += m[1];
      // Standing on the ground where they now are (a thing held keeps its holder's height: it has none here).
      if (x.y !== undefined) x.y = standAt(x.e, x.n, 0.3) ?? x.y;
    }
  }
  return moves.size;
}

/** Someone standing in the street, as keepAboveTide moves them. */
interface Stander { e: number; n: number; y: number; group: number; facing: number; floating?: boolean; queue?: boolean }

/**
 * Gull Britannia: (edge) nobody stands in the tide. Whoever stands lower than `level` where the tide reaches is moved
 * to dry ground, whatever the water is doing now:
 * - a queue on a slip goes back up its own line as one, in its order, by as little as gets the last of them dry, and to
 *   one side and turned a little where something stands on that line (at the Lower Ferry the vans waiting for her);
 * - anyone else goes to the nearest dry footing within `reach`, with what they hold.
 * A place is good if `dry` gives its height and it is half a metre from everybody who has not moved. `standAt` is for
 * those by themselves (off the carriageways, too), `clear` for a queue, which waits in the road it is waiting to use.
 * It draws from no stream and takes nobody away, so nobody else in the town moves and no place in the list changes.
 * Benches are solid and are not asked. Returns those moved, and those for whom there was nowhere.
 */
export function keepAboveTide(
  people: readonly Stander[],
  props: readonly { e: number; n: number; y: number; yaw: number; group: number }[],
  o: {
    level: number;
    tidal: (e: number, n: number) => boolean;
    /** On a deck, whose height is its own. */
    onDeck: (e: number, n: number) => boolean;
    /** The ground as drawn. */
    foot: (e: number, n: number) => number | undefined;
    standAt: (e: number, n: number) => boolean;
    clear: (e: number, n: number) => boolean;
    reach?: number;
  },
): { moved: Stander[]; left: Stander[] } {
  const reach = o.reach ?? 5;
  const wet = (x: Stander) => !x.floating && x.y < o.level && o.tidal(x.e, x.n) && !o.onDeck(x.e, x.n);
  const dry = (e: number, n: number) => (o.foot(e, n) ?? -Infinity) >= o.level;
  const footing = (e: number, n: number) => dry(e, n) && [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].every(([de, dn]) => dry(e + de!, n + dn!) && Math.abs(o.foot(e + de!, n + dn!)! - o.foot(e, n)!) < 0.2);
  const moved: Stander[] = [];
  const left: Stander[] = [];
  const crowded = (e: number, n: number, but: ReadonlySet<Stander>) => people.some((p) => !but.has(p) && Math.abs(p.e - e) < ROOM_M && Math.abs(p.n - n) < ROOM_M && Math.hypot(p.e - e, p.n - n) < ROOM_M);
  /** Someone's own things: those of their group nearer to them than to any other of it. */
  const thingsOf = (x: Stander) => {
    const own = props.filter((p) => p.group === x.group);
    if (!own.length) return own;
    const others = people.filter((p) => p.group === x.group && p !== x);
    return own.filter((p) => others.every((q) => Math.hypot(q.e - p.e, q.n - p.n) > Math.hypot(x.e - p.e, x.n - p.n)));
  };
  const put = (x: Stander, things: ReturnType<typeof thingsOf>, e: number, n: number, turn: number) => {
    const y = o.foot(e, n)!;
    for (const p of things) {
      const [de, dn] = [p.e - x.e, p.n - x.n];
      p.e = e + de * Math.cos(turn) + dn * Math.sin(turn);
      p.n = n - de * Math.sin(turn) + dn * Math.cos(turn);
      p.y += y - x.y;
      p.yaw += turn;
    }
    x.e = e;
    x.n = n;
    x.y = y;
    x.facing += turn;
    moved.push(x);
  };
  const done = new Set<Stander>();
  for (const [i, x] of people.entries()) {
    if (done.has(x) || !wet(x)) continue;
    if (!x.queue) {
      done.add(x);
      const me = new Set([x]);
      let at: [number, number] | undefined;
      for (let r = 0.25; r <= reach && !at; r += 0.25) {
        const k = Math.ceil((2 * Math.PI * r) / 0.3);
        for (let j = 0; j < k && !at; j++) {
          const [e, n] = [x.e + r * Math.sin((j / k) * 2 * Math.PI), x.n + r * Math.cos((j / k) * 2 * Math.PI)];
          // (With ground on every side of the feet, not on a wall's edge.)
          if (footing(e, n) && o.standAt(e, n) && !crowded(e, n, me)) at = [e, n];
        }
      }
      if (at) put(x, thingsOf(x), at[0], at[1], 0);
      else left.push(x);
      continue;
    }
    // The queue: those of it are next to one another in the list, and within a stride or two of each other.
    const line = [x];
    for (const step of [-1, 1]) for (let j = i + step, last = x; people[j]?.queue && Math.hypot(people[j]!.e - last.e, people[j]!.n - last.n) < 3; last = people[j]!, j += step) line.push(people[j]!);
    for (const p of line) done.add(p);
    const head = line.reduce((a, b) => (b.y < a.y ? b : a));
    const tail = line.reduce((a, b) => (Math.hypot(b.e - head.e, b.n - head.n) > Math.hypot(a.e - head.e, a.n - head.n) ? b : a));
    const L = Math.hypot(tail.e - head.e, tail.n - head.n);
    const all = new Set(line);
    if (L < 0.5 || line.some((p) => p.floating)) {
      left.push(...line.filter(wet));
      continue;
    }
    const [ue, un] = [(tail.e - head.e) / L, (tail.n - head.n) / L];
    const ways: [number, number, number, number][] = [];
    for (let back = 0; back <= 8; back += 0.25) for (let side = -3; side <= 3; side += 0.25) for (let turn = -6; turn <= 6; turn++) ways.push([back + 1.5 * Math.abs(side) + 0.25 * Math.abs(turn), back, side, turn * 0.07]);
    ways.sort((a, b) => a[0] - b[0]);
    const placed = (p: Stander, [, back, side, turn]: (typeof ways)[number]): [number, number] => {
      const [de, dn] = [p.e - head.e, p.n - head.n];
      return [head.e + ue * back - un * side + de * Math.cos(turn) + dn * Math.sin(turn), head.n + un * back + ue * side - de * Math.sin(turn) + dn * Math.cos(turn)];
    };
    const way = ways.find((w) => line.every((p) => {
      const [e, n] = placed(p, w);
      return dry(e, n) && o.clear(e, n) && !crowded(e, n, all);
    }));
    if (!way) left.push(...line.filter(wet));
    else for (const [p, things, at] of line.map((p) => [p, thingsOf(p), placed(p, way)] as const)) put(p, things, at[0], at[1], way[3]);
  }
  return { moved, left };
}

/** Nobody is put nearer than this to somebody else (m). */
const ROOM_M = 0.6;

/** How far a person standing about keeps from a railway road's centre line (m), as the platform's people do. */
export const TRACK_ROOM_M = 2.6;

/** A road's longest named line near a point, as a list of points with cumulative lengths. */
function lineOf(roads: readonly RoadLine[], name: string, near: { e: number; n: number }): { pts: [number, number][]; cum: number[]; half: number }[] {
  const out: { pts: [number, number][]; cum: number[]; half: number }[] = [];
  for (const r of roads) {
    if (r.n !== name || r.l.length < 2) continue;
    if (Math.min(...r.l.map((p) => Math.hypot(p[0] - near.e, p[1] - near.n))) > 260) continue;
    const cum = [0];
    for (let i = 1; i < r.l.length; i++) cum.push(cum[i - 1]! + Math.hypot(r.l[i]![0] - r.l[i - 1]![0], r.l[i]![1] - r.l[i - 1]![1]));
    out.push({ pts: r.l, cum, half: ROAD_HALF[r.c] ?? 2.25 });
  }
  return out;
}

function pointAt(line: { pts: [number, number][]; cum: number[] }, s: number): { e: number; n: number; de: number; dn: number } {
  let i = 1;
  while (i < line.pts.length - 1 && line.cum[i]! < s) i++;
  const a = line.pts[i - 1]!;
  const b = line.pts[i]!;
  const l = line.cum[i]! - line.cum[i - 1]! || 1;
  const f = Math.max(0, Math.min(1, (s - line.cum[i - 1]!) / l));
  return { e: a[0] + (b[0] - a[0]) * f, n: a[1] + (b[1] - a[1]) * f, de: (b[0] - a[0]) / l, dn: (b[1] - a[1]) / l };
}

/**
 * How far up a place's own draw the garrison off duty and the postman go (the bands start at 0.78, 0.8 and 0.78): about
 * nine pairs of the garrison and a postman or two in the town, with no count kept from place to place.
 */
const GARRISON_AT_RAIL = 0.82;
const GARRISON_IN_SQUARE = 0.84;
const POSTMAN_AT = 0.805;

const ROAD_HALF: Record<string, number> = { p: 3.25, s: 3, t: 2.75, u: 2.25, r: 2.25, l: 2, v: 1.5, w: 2, f: 0.9, x: 0.75 };

/** Plan the crowd. */
export function planCrowd(o: CrowdInput): CrowdPlan {
  // Every place decides on a stream of its own (src/render/period/streams.ts): one number is taken from the stream
  // given, and what is planned at a seat, a step along a rail or a pavement, or in an open place depends on that place.
  const base = streamBase(o.rng);
  let rng: { next(): number } = o.rng;
  const r = () => rng.next();
  /** From here on, the stream of the place at (e, n) for the decision `what`. */
  const here = (what: number, e: number, n: number, ...more: number[]) => (rng = placeRng(base, what, e, n, ...more));
  const people: CrowdPerson[] = [];
  const props: CrowdProp[] = [];
  const scenes: Record<string, number> = {};
  const benches: CrowdPlan['benches'] = [];
  const scene = (k: string) => (scenes[k] = (scenes[k] ?? 0) + 1);
  // Round 2 (lead's review): the lower preset has the same standing crowd (it is the preset of every software-rendered
  // machine, and people cost little drawn by PeopleDraw); it has fewer walkers instead (src/render/population.ts).
  const keep = 1;
  let group = 0;

  // A spatial hash of the people placed, so nobody stands in anybody else.
  const CELL = 4;
  const hash = new Map<number, [number, number][]>();
  const key = (e: number, n: number) => Math.floor(e / CELL) * 100003 + Math.floor(n / CELL);
  const crowded = (e: number, n: number, gap: number) => {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const list = hash.get((Math.floor(e / CELL) + i) * 100003 + Math.floor(n / CELL) + j);
        if (list?.some(([x, y]) => Math.hypot(x - e, y - n) < gap)) return true;
      }
    return false;
  };
  const mark = (e: number, n: number) => {
    const k = key(e, n);
    const list = hash.get(k) ?? [];
    list.push([e, n]);
    hash.set(k, list);
  };
  const civilian = () => {
    const x = r();
    return x < 0.27 ? LOOK.man : x < 0.7 ? LOOK.woman : LOOK.casual;
  };
  // The Royal Avenue Gardens' flower beds and palms: nobody stands in one.
  const planting = planAvenueGardens(BANDSTAND);
  /** Stand a person at (e, n) if there is room: returns them, or undefined. */
  /** The lowest a person may stand (set along the river so nobody stands on the face of a quay wall). */
  let floor = -Infinity;
  // (figures2) Where the scene being planned is, and the line there: tags for arrangeCrowd (no draw of the rng).
  let where: Where = 'seat';
  let alongHere: number | undefined;
  const put = (e: number, n: number, p: Omit<CrowdPerson, 'e' | 'n' | 'y' | 'floating' | 'group'>, room = 0.35, gap = 0.55): CrowdPerson | undefined => {
    if (crowded(e, n, gap) || inPlanting(planting, e, n, 0.3)) return undefined;
    const y = o.standAt(e, n, room);
    if (y === undefined || y < floor) return undefined;
    const person: CrowdPerson = { e, n, y, floating: false, group, where, along: alongHere, ...p };
    people.push(person);
    mark(e, n);
    return person;
  };
  const prop = (id: PropId, e: number, n: number, y: number, yaw: number, scale = 1) => props.push({ id, e, n, y, yaw, scale, group });
  /** A point `fwd` m ahead and `right` m to the right of (e, n) facing `yaw`. */
  const off = (e: number, n: number, yaw: number, fwd: number, right: number): [number, number] => [e + Math.sin(yaw) * fwd + Math.cos(yaw) * right, n + Math.cos(yaw) * fwd - Math.sin(yaw) * right];

  // ---- the deckchair attendant, at his board before anybody else is anywhere.
  if (o.seats.length) {
    const a = put(ATTENDANT.e, ATTENDANT.n, { facing: Math.atan2(BANDSTAND[0] - ATTENDANT.e, BANDSTAND[1] - ATTENDANT.n), act: DO.idle, look: LOOK.uniform, opt: 2, child: false, colour: 0x2a3550 }, 0.3, 0.6);
    if (a) scene('deckchair attendant');
    group++;
  }

  // ---- the deckchairs round the bandstand: about half taken, now and then a child on the grass in front.
  for (const s of o.seats) {
    here(1, s.e, s.n);
    if (r() > 0.66) continue;
    // The sitter's hips are in the sling's hollow: the person's origin a little back from the chair's (the chair is
    // drawn, and the sitter posed, about this figure: src/render/sitting.ts).
    const [e, n] = off(s.e, s.n, s.yaw, -LOUNGE.origin, 0);
    people.push({ e, n, y: s.h, floating: false, where: 'seat', facing: s.yaw, act: DO.lounge, look: r() < 0.55 ? LOOK.woman : r() < 0.6 ? LOOK.man : LOOK.casual, child: false, group });
    mark(e, n);
    scene('deckchair');
    if (r() < 0.12) {
      const [ce, cn] = off(s.e, s.n, s.yaw, 1.3, (r() - 0.5) * 0.8);
      const c = put(ce, cn, { facing: s.yaw + Math.PI + (r() - 0.5), act: DO.idle, look: LOOK.casual, child: true }, 0.3, 0.6);
      if (c) {
        if (r() < 0.6) prop('ball', ...off(ce, cn, c.facing, 0.6, 0.2), c.y, c.facing);
        scene('child at the deckchairs');
      }
    }
    group++;
  }

  // ---- fishermen at their pots and nets.
  where = 'gear';
  for (const g of o.gear) {
    here(2, g.e, g.n);
    for (let k = 0; k < 2; k++) {
      const a = r() * Math.PI * 2;
      const e = g.e + Math.sin(a) * 1.6;
      const n = g.n + Math.cos(a) * 1.6;
      const p = put(e, n, { facing: Math.atan2(g.e - e, g.n - n), act: k === 0 ? DO.lean : DO.idle, look: LOOK.casual, opt: 2, colour: [0x26304a, 0x1f2a3a, 0x5a4a32][k % 3]!, child: false }, 0.3, 0.7);
      if (p) scene('fisherman at the pots');
    }
    group++;
  }

  // ---- the river's edge: leaning on the rail, watching, crabbing children, a man fishing, the garrison with tea.
  // The garrison off duty and the postman were once counted and capped across the town, so that one pair more at one
  // rail was one fewer at another. Each place now decides for itself, and the chance is set for about as many.
  for (const rail of RAILS) {
    for (const line of lineOf(o.roads, rail.road, rail.near)) {
      const len = line.cum[line.cum.length - 1]!;
      // The steps along a line are the line's own; what is at a step is that step's.
      const steps = placeRng(base, 3, line.pts[0]![0], line.pts[0]![1], nameKey(rail.road));
      for (let s = 1.5; s < len - 1; s += rail.pitch * (0.8 + 0.4 * steps.next())) {
        const c = pointAt(line, s);
        here(4, c.e, c.n);
        if (r() > keep * rail.fill) continue;
        // The river side: whichever side's ground 14 m off is lower.
        const lg = o.ground(c.e - c.dn * 14, c.n + c.de * 14);
        const rg = o.ground(c.e + c.dn * 14, c.n - c.de * 14);
        const side = lg < rg ? 1 : -1;
        const out = [-c.dn * side, c.de * side];
        const road0 = o.ground(c.e, c.n);
        // Out to the edge: the last dry point before the ground falls away (within 18 m of the road's middle).
        let edge: number | undefined;
        for (let d = 2; d <= 18; d += 0.5) {
          const g = o.ground(c.e + out[0]! * d, c.n + out[1]! * d);
          if (g < road0 - 0.35) {
            edge = d - 0.5;
            break;
          }
        }
        if (edge === undefined || edge < 2.5) continue;
        const d = edge - 0.6;
        floor = road0 - 0.3;
        const facing = Math.atan2(out[0]!, out[1]!);
        const along = Math.atan2(c.de, c.dn);
        where = 'rail';
        alongHere = along;
        // At the rail, or a step or two along it where a parked car, a lamp or a bin is in the way.
        const spot = [0, 1.5, -1.5, 3, -3]
          .map((k) => [c.e + out[0]! * d + Math.sin(along) * k, c.n + out[1]! * d + Math.cos(along) * k] as const)
          .find(([pe, pn]) => !crowded(pe, pn, 0.55) && (o.standAt(pe, pn, 0.35) ?? -Infinity) >= floor);
        if (!spot) {
          floor = -Infinity;
          continue;
        }
        const [e, n] = spot;
        const x = r();
        // A bench just behind the rail, facing the river, with one or two on it (where there is room; if not, a leaner).
        const bench = (): boolean => {
          if (!clearOfMissions(e, n, 2)) return false;
          const [be, bn] = off(e, n, facing, -0.35, 0);
          const y = o.standAt(be, bn, 0.5);
          if (y === undefined || y < floor || crowded(be, bn, 1.4)) return false;
          benches.push({ e: be, n: bn, y, facing, group });
          for (const side of r() < 0.6 ? [-0.38, 0.38] : [(r() - 0.5) * 0.6]) {
            const [se, sn] = off(be, bn, facing, 0, side);
            people.push({ e: se, n: sn, y, floating: false, where: 'seat', along, facing, act: DO.sit, look: civilian(), child: false, group });
            mark(se, sn);
          }
          scene('on a bench by the rail');
          return true;
        };
        if (x < 0.2 && bench()) {
          // (placed)
        } else if (x < 0.24) {
          if (put(e, n, { facing: facing + (r() - 0.5) * 0.3, act: DO.lean, look: civilian(), child: false })) scene('leaning on the rail');
        } else if (x < 0.42) {
          // A family at the rail: two leaning, a child between them looking through.
          const [e2, n2] = [e + Math.sin(along) * 1.1, n + Math.cos(along) * 1.1];
          const a = put(e, n, { facing, act: DO.lean, look: LOOK.man, child: false });
          const b = a && put(e2, n2, { facing: facing - 0.1, act: DO.lean, look: LOOK.woman, child: false });
          if (a && b) {
            put((e + e2) / 2, (n + n2) / 2, { facing, act: DO.idle, look: LOOK.casual, child: true }, 0.25, 0.4);
            scene('a family at the rail');
          }
        } else if (x < 0.6) {
          // A couple side by side.
          const [e2, n2] = [e + Math.sin(along) * 0.62, n + Math.cos(along) * 0.62];
          if (put(e, n, { facing, act: DO.lean, look: LOOK.man, child: false }) && put(e2, n2, { facing: facing + 0.1, act: r() < 0.5 ? DO.lean : DO.idle, look: LOOK.woman, child: false })) scene('a couple at the rail');
        } else if (x < 0.7) {
          // Crabbing: a child at the edge with a line and a bucket, a parent behind.
          const c1 = put(e, n, { facing, act: DO.lean, look: LOOK.casual, child: true });
          if (c1) {
            prop('bucket', ...off(e, n, facing, -0.1, 0.45), c1.y, facing);
            prop('crabline', e, n, c1.y, facing);
            const [pe, pn] = off(e, n, facing, -1.1, -0.3);
            put(pe, pn, { facing, act: DO.idle, look: r() < 0.6 ? LOOK.woman : LOOK.man, child: false });
            scene('crabbing');
          }
        } else if (x < 0.78) {
          // A man fishing off the quay, his bucket beside him.
          const f = put(e, n, { facing, act: DO.fish, look: r() < 0.5 ? LOOK.casual : LOOK.man, opt: 2, child: false });
          if (f) {
            prop('rod', e, n, f.y, facing);
            prop('bucket', ...off(e, n, facing, -0.2, 0.55), f.y, facing);
            scene('fishing off the quay');
          }
        } else if (x < GARRISON_AT_RAIL) {
          // Two of the garrison off duty, with tea or an ice cream, looking at the river.
          const [e2, n2] = [e + Math.sin(along) * 0.7, n + Math.cos(along) * 0.7];
          const what: PropId = r() < 0.55 ? 'cup' : 'cone';
          const a = put(e, n, { facing: facing - 0.25, act: DO.hold, look: LOOK.garrison, child: false });
          const b = a && put(e2, n2, { facing: facing + 0.25, act: r() < 0.5 ? DO.hold : DO.idle, look: LOOK.garrison, child: false });
          if (a && b) {
            prop(what, a.e, a.n, a.y, a.facing);
            if (b.act === DO.hold) prop(what, b.e, b.n, b.y, b.facing);
            scene('garrison off duty');
          }
        } else {
          // Two watching the river, one talking.
          const a = put(e, n, { facing: facing + (r() - 0.5) * 0.8, act: DO.idle, look: civilian(), child: false });
          if (a) {
            const [e2, n2] = off(e, n, facing, -0.3, r() < 0.5 ? 0.75 : -0.75);
            put(e2, n2, { facing: facing + (r() - 0.5) * 1.2, act: DO.chat, look: civilian(), child: r() < 0.15 });
            scene('watching the river');
          }
        }
        floor = -Infinity;
        group++;
      }
    }
  }

  // ---- the pavements: twos and threes talking, window shoppers, a mother and child, a dog on a lead, the postman.
  for (const pave of PAVEMENTS) {
    for (const line of lineOf(o.roads, pave.road, pave.near)) {
      const len = line.cum[line.cum.length - 1]!;
      const steps = placeRng(base, 5, line.pts[0]![0], line.pts[0]![1], nameKey(pave.road));
      for (let s = 1; s < len - 1; s += pave.pitch * (0.7 + 0.6 * steps.next())) {
        const c = pointAt(line, s);
        here(6, c.e, c.n);
        if (r() > keep * 0.42) continue;
        const side = r() < 0.5 ? 1 : -1;
        // On the pavement beyond the kerb: its middle where there is room, nearer the kerb or the wall where it is narrow
        // (Duke Street, under the Butterwalk).
        const half = [0.8, 0.6, 1.1, 1.5, 2].map((x) => line.half + x).find((h) => o.standAt(c.e - c.dn * side * h, c.n + c.de * side * h, 0.35) !== undefined);
        if (half === undefined) continue;
        const e = c.e - c.dn * side * half;
        const n = c.n + c.de * side * half;
        const along = Math.atan2(c.de, c.dn);
        where = 'pavement';
        alongHere = along;
        // The shop fronts are on the outside of the pavement: away from the road.
        const toShops = Math.atan2(-c.dn * side, c.de * side);
        const x = r();
        if (x < 0.36) {
          // Two talking, along the pavement (or three, where there is room).
          const three = r() < 0.3;
          const a = put(e, n, { facing: along, act: DO.chat, look: civilian(), child: false });
          const [e2, n2] = [e + Math.sin(along) * 0.85, n + Math.cos(along) * 0.85];
          const b = a && put(e2, n2, { facing: along + Math.PI, act: DO.chat, look: civilian(), child: false }, 0.35, 0.5);
          if (a && b && three) {
            const [e3, n3] = off((a.e + b.e) / 2, (a.n + b.n) / 2, toShops, 0.55, 0);
            put(e3, n3, { facing: toShops + Math.PI, act: DO.chat, look: civilian(), child: false }, 0.3, 0.5);
          }
          if (a && b) scene('talking on the pavement');
        } else if (x < 0.56) {
          if (put(e, n, { facing: toShops + (r() - 0.5) * 0.4, act: DO.idle, look: r() < 0.7 ? LOOK.woman : LOOK.man, opt: r() < 0.5 ? 3 : undefined, child: false })) scene('looking in a window');
        } else if (x < 0.7) {
          // A mother and child (or two), the child at her side.
          const m = put(e, n, { facing: along + (r() < 0.5 ? 0 : Math.PI), act: DO.idle, look: LOOK.woman, opt: 3, child: false });
          if (m) {
            const [ce, cn] = off(e, n, m.facing, 0.1, 0.45);
            put(ce, cn, { facing: m.facing + (r() - 0.5) * 0.6, act: DO.idle, look: LOOK.casual, child: true }, 0.25, 0.35);
            if (r() < 0.3) prop('basket', ...off(e, n, m.facing, 0.05, -0.32), m.y, m.facing);
            scene('mother and child');
          }
        } else if (x < 0.78) {
          // A man with his dog on a lead.
          const m = put(e, n, { facing: along + (r() < 0.5 ? 0 : Math.PI), act: DO.hold, look: r() < 0.6 ? LOOK.man : LOOK.casual, child: false });
          if (m) {
            // At the man's place, facing his way: the dog stands ahead on his right (src/render/period/crowdProps.ts).
            prop('dog', e, n, m.y, m.facing);
            scene('a dog on a lead');
          }
        } else if (x < POSTMAN_AT) {
          if (put(e, n, { facing: along, act: DO.idle, look: LOOK.uniform, opt: 2, child: false })) scene('postman');
        } else {
          if (put(e, n, { facing: r() * Math.PI * 2, act: DO.idle, look: civilian(), child: r() < 0.1 })) scene('standing about');
        }
        group++;
      }
    }
  }

  // ---- the open places: groups talking, children with a ball, people with cases at the station.
  for (const sq of SQUARES) {
    const want = Math.round(sq.groups * keep * 0.8);
    here(7, sq.e, sq.n);
    for (let k = 0, tries = 0; k < want && tries < want * 12; tries++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * sq.r;
      const e = sq.e + Math.sin(a) * d;
      const n = sq.n + Math.cos(a) * d;
      if (o.standAt(e, n, 1.0) === undefined || crowded(e, n, 1.8)) continue;
      where = 'square';
      alongHere = undefined;
      const x = r();
      if (x < 0.55) {
        // Two or three talking, facing the middle.
        const m = r() < 0.55 ? 2 : 3;
        const turn = r() * Math.PI * 2;
        const rad = m === 2 ? 0.45 : 0.55;
        let placed = 0;
        for (let i = 0; i < m; i++) {
          const b = turn + (i * 2 * Math.PI) / m;
          const kid = i === m - 1 && r() < 0.2;
          if (put(e + Math.sin(b) * rad, n + Math.cos(b) * rad, { facing: b + Math.PI, act: kid ? DO.idle : DO.chat, look: kid ? LOOK.casual : civilian(), child: kid }, 0.3, 0.5)) placed++;
        }
        if (placed) scene('a group talking');
      } else if (x < 0.68 && /Gardens|Boat Float|promenade/.test(sq.why)) {
        // Two children with a ball.
        const turn = r() * Math.PI * 2;
        const [e2, n2] = [e + Math.sin(turn) * 3, n + Math.cos(turn) * 3];
        const c1 = put(e, n, { facing: turn, act: DO.idle, look: LOOK.casual, child: true }, 0.3);
        const c2 = c1 && put(e2, n2, { facing: turn + Math.PI, act: DO.hold, look: LOOK.casual, child: true }, 0.3);
        if (c1 && c2) {
          prop('ball', e + Math.sin(turn) * 1.2, n + Math.cos(turn) * 1.2, c1.y, turn);
          scene('children with a ball');
        }
      } else if (x < 0.8 && /station|Ferry|river boats/.test(sq.why)) {
        // Waiting with luggage.
        const p = put(e, n, { facing: r() * Math.PI * 2, act: DO.idle, look: r() < 0.5 ? LOOK.man : LOOK.woman, child: false });
        if (p) {
          prop('case', ...off(e, n, p.facing, 0.05, 0.42), p.y, p.facing + Math.PI / 2);
          scene('waiting with a case');
        }
      } else if (x < GARRISON_IN_SQUARE) {
        const turn = r() * Math.PI * 2;
        const what: PropId = r() < 0.5 ? 'cup' : 'cone';
        const g1 = put(e, n, { facing: turn, act: DO.hold, look: LOOK.garrison, child: false });
        const g2 = g1 && put(e + Math.sin(turn) * 0.9, n + Math.cos(turn) * 0.9, { facing: turn + Math.PI, act: DO.chat, look: LOOK.garrison, child: false });
        if (g1 && g2) {
          prop(what, g1.e, g1.n, g1.y, g1.facing);
          scene('garrison off duty');
        }
      } else {
        if (put(e, n, { facing: r() * Math.PI * 2, act: DO.idle, look: civilian(), child: false })) scene('standing about');
      }
      group++;
      k++;
    }
  }
  return { people, props, benches, scenes };
}

/** How near (m) one of the survey's stations arrangeCrowd will not move anybody. */
const STATION_CLEAR = 2;

/**
 * Gull Britannia (agent figures2): the crowd with one another (fresh-eyes review S-5: "they stand in a line along the
 * wall or the rail, each facing the road, like a queue for a photograph"). Takes planCrowd's plan and, on its own
 * random stream, turns and moves people a little so that they stand in twos and threes turned to one another:
 *
 * - On the pavements and in the open places, a group talking is turned as a whole to a bearing of its own (across the
 *   pavement, aslant), each of it facing the others; a single person standing about walks over to the next single within
 *   a few metres and they talk; the rest step a little off the line the plan walked along and turn a little.
 * - At the rail, of two or three together one turns from the river to the others (a couple talking, the garrison with
 *   their tea); the rest still look at the river. Nobody at the rail is moved: the quay's edge is a hand's breadth away.
 * - The deckchairs, the benches and who sits on them, the fishermen at their pots and the men fishing are not touched.
 *
 * The benches are not in it at all: they and the plan's draws are as planCrowd left them, so nothing solid moves
 * (tests/gull/townsfolk.test.ts holds the solid street). Everyone stands where `standAt` allows, clear of the others
 * and of the Gardens' beds, within a couple of metres of where the plan put them (so the missions' cleared ground and
 * the survey's stations are as clear as before). Things held move with their holder; things set down, with the group.
 */
export function arrangeCrowd(plan: Pick<CrowdPlan, 'people' | 'props'>, o: { standAt: CrowdInput['standAt']; rng: { next(): number } }): { people: CrowdPerson[]; props: CrowdProp[]; turned: number; moved: number; paired: number } {
  // A group's turn, a single person's step: each on the stream of where the plan put them (src/render/period/streams.ts).
  const base = streamBase(o.rng);
  let rng: { next(): number } = o.rng;
  const r = () => rng.next();
  const here = (what: number, e: number, n: number) => (rng = placeRng(base, what, e, n));
  const people = plan.people.map((p) => ({ ...p }));
  const props = plan.props.map((p) => ({ ...p }));
  const planting = planAvenueGardens(BANDSTAND);
  // Who holds what: a thing at its holder's very spot (a cup, a cone, a rod, the dog's lead); the rest are the group's.
  const holder = props.map((q) => people.findIndex((p) => p.group === q.group && p.e === q.e && p.n === q.n));
  const groups = new Map<number, number[]>();
  people.forEach((p, i) => groups.set(p.group, [...(groups.get(p.group) ?? []), i]));
  // Where everyone stands now, hashed, so that nobody is moved into anybody.
  const CELL = 4;
  const hash = new Map<number, Set<number>>();
  const key = (e: number, n: number) => Math.floor(e / CELL) * 100003 + Math.floor(n / CELL);
  const mark = (i: number, on: boolean) => {
    const k = key(people[i]!.e, people[i]!.n);
    const s = hash.get(k) ?? new Set<number>();
    if (on) s.add(i);
    else s.delete(i);
    hash.set(k, s);
  };
  people.forEach((_, i) => mark(i, true));
  const clear = (e: number, n: number, gap: number, except: readonly number[]) => {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const j of hash.get((Math.floor(e / CELL) + a) * 100003 + Math.floor(n / CELL) + b) ?? []) {
          if (except.includes(j)) continue;
          if (Math.hypot(people[j]!.e - e, people[j]!.n - n) < gap) return false;
        }
    return true;
  };
  /**
   * Room to stand at (e, n), on about the same level as `y`: the height there, or undefined. Nobody steps onto one of
   * the survey's stations (Form 27G, src/gull/game/survey.ts): the gull lands there, and the plan left it clear.
   */
  const room = (e: number, n: number, y: number, except: readonly number[]) => {
    if (inPlanting(planting, e, n, 0.3) || !clear(e, n, 0.55, except)) return undefined;
    if (STATIONS.some((s) => Math.hypot(e - s.e, n - s.n) < STATION_CLEAR)) return undefined;
    const h = o.standAt(e, n, 0.3);
    return h !== undefined && Math.abs(h - y) < 0.25 ? h : undefined;
  };
  const move = (i: number, e: number, n: number, y: number) => {
    const p = people[i]!;
    const de = e - p.e;
    const dn = n - p.n;
    mark(i, false);
    Object.assign(p, { e, n, y });
    mark(i, true);
    props.forEach((q, k) => {
      if (holder[k] === i) Object.assign(q, { e, n, y });
    });
    return [de, dn] as const;
  };
  const face = (i: number, yaw: number) => {
    const p = people[i]!;
    p.facing = yaw;
    props.forEach((q, k) => {
      if (holder[k] === i) q.yaw = yaw;
    });
  };
  const toward = (p: { e: number; n: number }, q: { e: number; n: number }) => Math.atan2(q.e - p.e, q.n - p.n);
  const standing = (p: CrowdPerson) => p.act === DO.idle || p.act === DO.chat || p.act === DO.hold || p.act === DO.lean;
  let turned = 0;
  let moved = 0;
  let paired = 0;
  const single = new Set<number>();

  for (const [, idx] of groups) {
    const first = people[idx[0]!]!;
    if (first.where === undefined || first.where === 'seat' || first.where === 'gear' || !idx.every((i) => standing(people[i]!))) continue;
    here(8, plan.people[idx[0]!]!.e, plan.people[idx[0]!]!.n);
    const adults = idx.filter((i) => !people[i]!.child);
    if (first.where === 'rail') {
      // Two or three at the rail: one turns from the river to the others.
      if (adults.length >= 2 && r() < 0.8) {
        const i = adults[adults.length - 1]!;
        const others = idx.filter((j) => j !== i);
        const c = { e: others.reduce((a, j) => a + people[j]!.e, 0) / others.length, n: others.reduce((a, j) => a + people[j]!.n, 0) / others.length };
        face(i, toward(people[i]!, c) + (r() - 0.5) * 0.3);
        if (people[i]!.act !== DO.hold) people[i]!.act = DO.chat;
        turned++;
      }
      continue;
    }
    if (idx.length === 1) {
      if (first.act === DO.idle && !first.child && first.look !== LOOK.uniform) single.add(idx[0]!);
      else {
        // A step off the line and a turn of its own.
        const i = idx[0]!;
        const p = people[i]!;
        const a = p.along ?? r() * Math.PI * 2;
        const s = (r() - 0.5) * 1.6;
        const x = (r() - 0.5) * 0.7;
        const e = p.e + Math.sin(a) * s + Math.cos(a) * x;
        const n = p.n + Math.cos(a) * s - Math.sin(a) * x;
        const y = room(e, n, p.y, [i]);
        if (y !== undefined) {
          move(i, e, n, y);
          moved++;
        }
        face(i, p.facing + (r() - 0.5) * 0.6);
      }
      continue;
    }
    // A group: turned as a whole about its middle to a bearing of its own, each of it to the others.
    const c = { e: idx.reduce((a, j) => a + people[j]!.e, 0) / idx.length, n: idx.reduce((a, j) => a + people[j]!.n, 0) / idx.length };
    const want = (r() - 0.5) * Math.PI;
    for (const turn of [want, want / 2, 0]) {
      const at = idx.map((j) => {
        const p = people[j]!;
        const de = p.e - c.e;
        const dn = p.n - c.n;
        // A compass turn by `turn`: clockwise seen from above.
        return [c.e + de * Math.cos(turn) + dn * Math.sin(turn), c.n - de * Math.sin(turn) + dn * Math.cos(turn)] as const;
      });
      const ys = at.map(([e, n], k) => (turn === 0 ? people[idx[k]!]!.y : room(e, n, people[idx[k]!]!.y, idx)));
      if (ys.some((y) => y === undefined)) continue;
      // Things set down (a basket, a case) go round with the group.
      props.forEach((q, k) => {
        if (holder[k]! >= 0 || q.group !== first.group || turn === 0) return;
        const de = q.e - c.e;
        const dn = q.n - c.n;
        Object.assign(q, { e: c.e + de * Math.cos(turn) + dn * Math.sin(turn), n: c.n - de * Math.sin(turn) + dn * Math.cos(turn), yaw: q.yaw + turn });
      });
      idx.forEach((j, k) => {
        if (turn !== 0) move(j, at[k]![0], at[k]![1], ys[k]!);
        const p = people[j]!;
        // Talkers face the others; a mother and child, a man and his dog keep their own way, turned with them.
        if (p.act === DO.chat) face(j, toward(p, c) + (r() - 0.5) * 0.35);
        else face(j, p.facing + turn);
      });
      if (turn !== 0) moved += idx.length;
      turned += idx.length;
      break;
    }
  }

  // People standing about on their own: the next one within a few metres comes over, and they talk.
  const lone = [...single].sort((a, b) => a - b);
  const taken = new Set<number>();
  for (const i of lone) {
    if (taken.has(i)) continue;
    taken.add(i);
    const p = people[i]!;
    here(9, plan.people[i]!.e, plan.people[i]!.n);
    let best = -1;
    let bd = 5.5;
    for (const j of lone) {
      if (taken.has(j)) continue;
      const d = Math.hypot(people[j]!.e - p.e, people[j]!.n - p.n);
      if (d < bd) {
        bd = d;
        best = j;
      }
    }
    if (best >= 0 && r() < 0.75) {
      const q = people[best]!;
      const a0 = toward(p, q);
      // They meet halfway, 0.8 to 0.95 m apart, square to the way between them or a little round.
      const mid = { e: (p.e + q.e) / 2, n: (p.n + q.n) / 2 };
      for (const da of [0, 0.6, -0.6, 1.2, -1.2]) {
        const h = (0.8 + 0.15 * r()) / 2;
        const pe = mid.e - Math.sin(a0 + da) * h;
        const pn = mid.n - Math.cos(a0 + da) * h;
        const qe = mid.e + Math.sin(a0 + da) * h;
        const qn = mid.n + Math.cos(a0 + da) * h;
        const py = room(pe, pn, p.y, [i, best]);
        const qy = py === undefined ? undefined : room(qe, qn, q.y, [i, best]);
        if (py === undefined || qy === undefined || Math.abs(py - qy) > 0.2) continue;
        move(i, pe, pn, py);
        move(best, qe, qn, qy);
        taken.add(best);
        face(i, toward(p, q) + (r() - 0.5) * 0.3);
        face(best, toward(q, p) + (r() - 0.5) * 0.3);
        p.act = DO.chat;
        q.act = r() < 0.7 ? DO.chat : DO.idle;
        paired++;
        moved += 2;
        turned += 2;
        break;
      }
      if (taken.has(best)) continue;
    }
    // Still on their own: a step off the line, and a turn of their own.
    const a = p.along ?? r() * Math.PI * 2;
    const s = (r() - 0.5) * 1.6;
    const x = (r() - 0.5) * 0.7;
    const e = p.e + Math.sin(a) * s + Math.cos(a) * x;
    const n = p.n + Math.cos(a) * s - Math.sin(a) * x;
    const y = room(e, n, p.y, [i]);
    if (y !== undefined) {
      move(i, e, n, y);
      moved++;
    }
    face(i, p.facing + (r() - 0.5) * 1.2);
  }
  return { people, props, turned, moved, paired };
}

/**
 * Rows (agent figures2): people standing abreast and facing the same way, as a queue for a photograph is: chains of
 * people each within `gap` m of the next across their facing, within `depth` m of the same line, and facing within
 * `angle` rad of one another. Sitters are left out (a bench is a row by nature). Returns the size of each row of
 * `least` or more.
 */
export function rowsOf<T extends { e: number; n: number; facing: number; act: number }>(people: readonly T[], least = 4, gap = 2.2, depth = 0.6, angle = 0.4, members?: T[][]): number[] {
  const up = people.filter((p) => p.act !== DO.sit && p.act !== DO.lounge);
  const parent = up.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
  const CELL = 4;
  const hash = new Map<number, number[]>();
  up.forEach((p, i) => {
    const k = Math.floor(p.e / CELL) * 100003 + Math.floor(p.n / CELL);
    hash.set(k, [...(hash.get(k) ?? []), i]);
  });
  up.forEach((p, i) => {
    const fe = Math.sin(p.facing);
    const fn = Math.cos(p.facing);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const j of hash.get((Math.floor(p.e / CELL) + a) * 100003 + Math.floor(p.n / CELL) + b) ?? []) {
          if (j <= i) continue;
          const q = up[j]!;
          const turn = Math.abs(Math.atan2(Math.sin(q.facing - p.facing), Math.cos(q.facing - p.facing)));
          if (turn > angle) continue;
          const de = q.e - p.e;
          const dn = q.n - p.n;
          const ahead = de * fe + dn * fn;
          const across = de * fn - dn * fe;
          if (Math.abs(ahead) < depth && Math.abs(across) < gap) parent[find(j)] = find(i);
        }
  });
  const rows = new Map<number, T[]>();
  up.forEach((p, i) => rows.set(find(i), [...(rows.get(find(i)) ?? []), p]));
  const big = [...rows.values()].filter((s) => s.length >= least).sort((a, b) => b.length - a.length);
  members?.push(...big);
  return big.map((s) => s.length);
}

/**
 * Gull Britannia (agent parade2): File 2's occasion (fresh-eyes review R-10). The town turned out for the Inspection,
 * because it was told to: behind a rope on posts along both sides of the South Embankment road, children at the front,
 * the garrison off duty among them; on the town side of the road two or three deep on the pavement (the band stands in
 * the mouth of Raleigh Street, opposite the stand, and people crowd the street behind it), and on the river side behind
 * the companies lining the road, back to the rail. They keep off the road, the stand and its steps, the banner's peg,
 * the borough's chairs, the Adjutant's way to the tea urn, the sentries, Borovsky and Mr Widger (m2.ts). Scenery only:
 * drawn by src/render/population.ts while File 2 is played, and by no one else. Its ropes are drawn by the mission's
 * view (src/gull/view/paradeDressing.ts).
 */
/**
 * The column's own lane (src/gull/game/m2.ts: three files 1.6 m apart about the crown of the road, `paradeE(n)`, 256
 * to 356 m north), and the room the town gives it. The road bears a little east going north (about 1 in 23) and the
 * column with it. tests/gull/occasion.test.ts holds these figures to the game's, and nobody, no mast and no rope to
 * the lane. (Until 9 December the column marched due north, and from the stand northwards the west kerb's line ran
 * into its lane: a rope, two masts and a child stood where the left-hand file marched.)
 */
export const COLUMN_LANE = { e0: -288.7, bendN: 261, slope: 0.04365, half: 1.6, n0: 254, n1: 358, room: 1.0 };
/** The middle of the lane at `n` (m east): the game's paradeE. */
export const laneE = (n: number): number => COLUMN_LANE.e0 + Math.max(0, n - COLUMN_LANE.bendN) * COLUMN_LANE.slope;
/**
 * The lines the two sides of the road keep to (m east at n): the outer edge of the road's pavements as drawn, 4.7 m
 * each side of the crown. The rope stands 0.2 m outside each.
 */
const kerbW = (n: number) => -293.0 + (n - 270) * 0.045;
const kerbE = (n: number) => -283.5 + (n - 270) * 0.045;
const rope = (kerb: (n: number) => number, off: number, n0: number, n1: number): [number, number][] => [
  [kerb(n0) + off, n0],
  [kerb(n1) + off, n1],
];

/** The masts of the red banners, on the rope's line (src/gull/view/paradeDressing.ts): west and east of the road. */
const MASTS_W = [264, 274, 297, 316, 336, 348].map((n) => ({ e: kerbW(n) - 0.25, n, side: -1 as const }));
const MASTS_E = [274, 284, 336, 348].map((n) => ({ e: kerbE(n) + 0.3, n, side: 1 as const }));
/** The two tall flagstaffs by the stand, on the promenade: the garrison's (south) and the borough's (north). */
const STAFFS = [
  { e: -278.0, n: 298.4, flag: 'garrison' as const },
  { e: -278.0, n: 315.4, flag: 'borough' as const },
];

export const OCCASION_M2 = {
  kerbW,
  kerbE,
  masts: [...MASTS_W, ...MASTS_E],
  staffs: STAFFS,
  /** The ropes, on posts every 3 m: polylines (e, n), just off the kerb (and clear of the stand and Raleigh Street). */
  ropes: [rope(kerbW, -0.2, 262, 302.4), rope(kerbW, -0.2, 312.0, 352), rope(kerbE, 0.25, 269, 292.6), rope(kerbE, 0.25, 322.5, 352)],
  /** Where nobody of the occasion stands (circles, m). */
  keepOut: [
    // The stand with its steps, and a margin; the peg of the banner's guy-rope (and the gull's landing there).
    ...[300, 303, 306, 309, 312].map((n) => ({ e: -280.3, n, r: 3.6 })),
    { e: -282.9, n: 298.6, r: 2.6 },
    // The borough's chairs, south of the stand.
    { e: -279.6, n: 296.1, r: 2.4 },
    // The Adjutant's way from the steps to the tea urn, and Mr Widger; the crust on the pavement.
    { e: -279.2, n: 314.5, r: 2.2 },
    { e: -279.3, n: 317.5, r: 2.2 },
    { e: -279.4, n: 320.5, r: 2.4 },
    { e: -281.5, n: 331, r: 1.6 },
    // The band in the mouth of Raleigh Street (m2.ts RANKS: the bandmaster, and two ranks of four behind him).
    ...[-292.9, -294.4, -295.8].flatMap((e) => [305.4, 306.6, 307.8, 309.0].map((n) => ({ e, n, r: 1.2 }))),
    // The sentries and Borovsky.
    { e: -282.5, n: 318.5, r: 2.5 },
    { e: -283.4, n: 293.5, r: 2.5 },
    { e: -280.6, n: 266, r: 3.0 },
    // The begging gulls off the south end of the stand.
    { e: -282.0, n: 297.5, r: 1.5 },
    // The masts and the flagstaffs.
    ...[...MASTS_W, ...MASTS_E].map((m) => ({ e: m.e, n: m.n, r: 0.55 })),
    ...STAFFS.map((m) => ({ e: m.e, n: m.n, r: 0.8 })),
  ] as ClearArea[],
  /** The ground the town's own crowd leaves to the occasion while File 2 is played (added to FILE_GROUND.m2). */
  ground: [...[264, 274, 284, 294, 304, 314, 324, 334, 344, 352].map((n) => ({ e: kerbE(n) + 4, n, r: 6 })), ...[304, 309].map((n) => ({ e: -300, n, r: 4 }))] as ClearArea[],
};

/**
 * The rows of File 2's crowd: a line along n, `off` m from a kerb (or at a fixed e, in Raleigh Street), facing
 * (compass), how close, how full, and whether it is the children's.
 */
const OCCASION_ROWS: readonly { kerb?: (n: number) => number; off: number; n0: number; n1: number; facing: number; pitch: number; fill: number; child?: boolean }[] = [
  // The town side: children at the rope, two rows behind (the pavement is about 3 m wide).
  { kerb: kerbW, off: -0.6, n0: 262.5, n1: 302, facing: Math.PI / 2, pitch: 1.3, fill: 0.75, child: true },
  { kerb: kerbW, off: -0.6, n0: 312.4, n1: 351.5, facing: Math.PI / 2, pitch: 1.3, fill: 0.75, child: true },
  { kerb: kerbW, off: -1.35, n0: 262.5, n1: 351.5, facing: Math.PI / 2, pitch: 0.8, fill: 0.78 },
  { kerb: kerbW, off: -2.1, n0: 262.5, n1: 351.5, facing: Math.PI / 2, pitch: 0.85, fill: 0.6 },
  // Raleigh Street, behind the band.
  { off: -298.6, n0: 303.4, n1: 310.6, facing: Math.PI / 2, pitch: 0.8, fill: 0.8 },
  { off: -300.0, n0: 303.4, n1: 310.6, facing: Math.PI / 2, pitch: 0.8, fill: 0.7 },
  { off: -301.4, n0: 303.4, n1: 310.6, facing: Math.PI / 2, pitch: 0.8, fill: 0.6 },
  // The river side, behind the companies: children at the rope, rows back to the rail.
  { kerb: kerbE, off: 0.75, n0: 269.5, n1: 352, facing: -Math.PI / 2, pitch: 1.3, fill: 0.75, child: true },
  { kerb: kerbE, off: 1.6, n0: 262.5, n1: 352, facing: -Math.PI / 2, pitch: 0.8, fill: 0.78 },
  { kerb: kerbE, off: 2.5, n0: 262.5, n1: 352, facing: -Math.PI / 2, pitch: 0.85, fill: 0.68 },
  { kerb: kerbE, off: 3.4, n0: 262.5, n1: 352, facing: -Math.PI / 2, pitch: 0.9, fill: 0.58 },
  { kerb: kerbE, off: 4.3, n0: 262.5, n1: 352, facing: -Math.PI / 2, pitch: 0.95, fill: 0.45 },
];

/**
 * Plan File 2's crowd (OCCASION_M2), where `standAt` allows (off the carriageway, clear of walls and things), seeded by
 * `rng` (the caller's own, so that nothing else's draws move). Groups are numbered from `group0`.
 */
export function planOccasion(o: Pick<CrowdInput, 'standAt'>, rng: { next(): number }, group0 = 0): { people: CrowdPerson[]; props: CrowdProp[] } {
  const r = () => rng.next();
  const people: CrowdPerson[] = [];
  const props: CrowdProp[] = [];
  let group = group0;
  const kept = (e: number, n: number, m: number) => inAreas(OCCASION_M2.keepOut, e, n, m);
  for (const row of OCCASION_ROWS) {
    for (let n = row.n0; n <= row.n1; n += row.pitch * (0.85 + 0.3 * r())) {
      if (r() > row.fill) continue;
      const nn = n + (r() - 0.5) * 0.2;
      const e = (row.kerb ? row.kerb(nn) : 0) + row.off + (r() - 0.5) * 0.3;
      if (kept(e, nn, 0.4)) continue;
      const y = o.standAt(e, nn, 0.28);
      if (y === undefined) continue;
      const x = r();
      // Off duty among them: about one in nine of the grown-ups, in his field shirt, with tea now and then.
      const garrison = !row.child && x < 0.11;
      const look = row.child ? LOOK.casual : garrison ? LOOK.garrison : x < 0.38 ? LOOK.man : x < 0.78 ? LOOK.woman : LOOK.casual;
      const act = row.child ? (r() < 0.25 ? DO.hold : DO.idle) : r() < 0.22 ? DO.chat : garrison && r() < 0.5 ? DO.hold : DO.idle;
      const facing = row.facing + (r() - 0.5) * (act === DO.chat ? 1.6 : 0.5);
      people.push({ e, n: nn, y, floating: false, facing, act, look, child: !!row.child, group });
      if (garrison && act === DO.hold) props.push({ id: 'cup', e, n: nn, y, yaw: facing, scale: 1, group });
      else if (row.child && act === DO.hold) props.push({ id: r() < 0.5 ? 'cone' : 'ball', e, n: nn, y, yaw: facing, scale: 1, group });
      group++;
    }
  }
  return { people, props };
}

/** Cleared ground: circles (m) where nobody of the crowd stands or walks while an operation is played there. */
export interface ClearArea {
  e: number;
  n: number;
  r: number;
}

/**
 * The fixed parts of each operation's ground the crowd keeps off, beyond its people, props and rounds (which
 * src/gull/app/game.ts adds from the mission): File 2's parade route and stand (the column marches the Embankment road
 * from n 256 to 355), File 3's dry Boat Float and fish quay, File 1's tables, kitchen and the sentry's round.
 */
export const FILE_GROUND: Readonly<Record<string, readonly ClearArea[]>> = {
  m1: [
    { e: -314, n: 58, r: 30 },
    { e: -300, n: 86, r: 14 },
  ],
  m2: [
    ...[256, 268, 280, 292, 304, 316, 328, 340, 352].map((n) => ({ e: -289.5, n, r: 9 })),
    { e: -280.3, n: 306, r: 12 },
    // (parade2) The promenade and Raleigh Street's mouth are the occasion's own crowd's (OCCASION_M2).
    ...OCCASION_M2.ground,
  ],
  m3: [
    { e: -322, n: 385, r: 24 },
    { e: -268, n: 372, r: 26 },
  ],
  m4: [{ e: -280, n: 1160, r: 40 }],
  m5: [{ e: -270.5, n: 955.75, r: 14 }],
  m6: [
    { e: -23.6, n: 80, r: 16 },
    { e: 67, n: 92, r: 16 },
    { e: -268, n: 372, r: 26 },
    { e: -302, n: 187, r: 10 },
  ],
};

/** The ground an operation's crowd keeps off: its fixed places, and round its people, rounds, props and items. */
/** (the lead, O-43) The bandstand, in the files the garrison's band does not play in (src/gull/game/folkBand.ts). */
const bandAway = (id: string): ClearArea[] => (folkBandIn(id) ? [] : [{ e: BAND.at[0], n: BAND.at[1], r: BAND.clear }]);

export function missionGround(id: string, m?: {
  guards?: readonly { pos: { e: number; n: number }; routine?: readonly { e: number; n: number }[] }[];
  npcs?: readonly { pos: { e: number; n: number } }[];
  props?: readonly { pos: { e: number; n: number } }[];
  items?: readonly { pos: { e: number; n: number } }[];
  marchers?: readonly { pos: { e: number; n: number } }[];
}): ClearArea[] {
  if (id === 'free' || !m) return [];
  const out: ClearArea[] = [...(FILE_GROUND[id] ?? []), ...bandAway(id)];
  for (const g of m.guards ?? []) {
    // A guard and their round, with room for what they look at close by: nobody of the town stands where it would
    // be unclear who is watching.
    out.push({ e: g.pos.e, n: g.pos.n, r: 12 });
    const steps = g.routine ?? [];
    for (let i = 0; i < steps.length; i++) {
      const a = steps[i]!;
      out.push({ e: a.e, n: a.n, r: 10 });
      const b = steps[(i + 1) % steps.length]!;
      const d = Math.hypot(b.e - a.e, b.n - a.n);
      for (let x = 6; x < d && d < 400; x += 6) out.push({ e: a.e + ((b.e - a.e) * x) / d, n: a.n + ((b.n - a.n) * x) / d, r: 8 });
    }
  }
  for (const p of m.npcs ?? []) out.push({ e: p.pos.e, n: p.pos.n, r: 5 });
  for (const p of m.marchers ?? []) out.push({ e: p.pos.e, n: p.pos.n, r: 6 });
  for (const p of m.props ?? []) out.push({ e: p.pos.e, n: p.pos.n, r: 3 });
  for (const p of m.items ?? []) out.push({ e: p.pos.e, n: p.pos.n, r: 3 });
  return out;
}

/** Whether (e, n) is in any of the areas (plus `margin` m). */
export const inAreas = (areas: readonly ClearArea[], e: number, n: number, margin = 0): boolean => areas.some((a) => (e - a.e) ** 2 + (n - a.n) ** 2 < (a.r + margin) ** 2);
