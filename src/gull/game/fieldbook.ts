/**
 * The spotter's book (the owner, 26 December 2026: "I also want spotter badges for rare finds"; backlog O-114).
 *
 * Every creature the player has had a proper look at is entered in a book that is kept between visits; a rare find
 * earns a cloth badge, and so does a list completed. Four parts, all DOM-free and deterministic:
 *  - the pages, the badges and the sets, computed from the registry (wildlife.ts SPECIES) and the plan of its haunts
 *    (wildlifePlan.ts): a species added there appears here, is spotted and, if it is rare, has its badge, with no line
 *    of this file changed;
 *  - the rule of a sighting (`reachOf`, `inPicture`, `dwellOf`): in the picture, near enough for its size, in a clear
 *    line, for long enough. Nothing is asked of the player but to look;
 *  - the book as kept (FieldBook): read leniently, only ever added to;
 *  - FieldWatch, a mission's observer (as MedalWatch is, medals.ts): it reads and changes nothing that is played. All
 *    it may do is have Mother say one line of colour about a rare find.
 */
import { Mode, type Gull } from './gull';
import type { Mission } from './mission';
import { beat } from './story';
import { placeAt, SHORE_NAME, shoreAt } from './places';
import { SPECIES, speciesOf, type Creature, type Species } from './wildlife';
import { HAUNTS, RARE, TRAITS, type Haunt } from './wildlifePlan';
import { v3, type V3, type World } from './world';

// ------------------------------------------------------------------ the rule of a sighting

/**
 * How near is near enough, by a creature's size (m): a sparrow from 10 m, a heron from 50 m, a porpoise from 150 m,
 * and in proportion between; smaller than a sparrow, in proportion down to a crab at 6 m; nothing from beyond 150 m.
 */
export const REACH_AT: readonly (readonly [size: number, m: number])[] = [
  [0, 0],
  [0.15, 10],
  [0.95, 50],
  [1.5, 150],
];
/**
 * A shy thing, one that is off before the gull is well inside its reach (SHY of it), is spotted from outside the distance
 * it keeps: this much beyond where it leaves (m), a second of a gull’s cruise. (By its size alone a
 * kingfisher is seen from 11 m, and it goes at 12: it could never be entered. Rabbits bolted from under the look.)
 */
export const SHY = 0.6;
export const BEYOND_FLIGHT_M = 12;
/** In view for this long (s); for a thing on the wing, which passes, this long. */
export const LOOK_S = 1.5;
export const LOOK_PASSING_S = 0.7;
/** Glimpses add up while no more than this is between them (s): a porpoise is up for a second and down for four. */
export const GLIMPSE_S = 6;
/**
 * In the picture: within this of the line of view, across and up (rad), as seen from this far behind the gull (m),
 * where the chase camera is. (The tank's test, GarrisonPlay.inView, is 65 degrees either way of the gull's own nose,
 * level, and anything within 25 m whichever way it faces: right for a tank, which is heard. A plate that names a wren
 * behind the bird would name something that is not on the screen.)
 */
export const PICTURE_HALF = { across: (44 * Math.PI) / 180, up: (33 * Math.PI) / 180 } as const;
export const PICTURE_BACK_M = 5;
/** The world is looked over this often (simulation steps), and this many lines of sight are tried a species a look. */
export const LOOK_EVERY = 6;
export const LINES_A_LOOK = 3;
/** A species seen again is counted again once it has been out of view this long (s). */
export const AGAIN_S = 60;
/** Nothing is entered in a file's lessons, nor until the plates have come in after them (arrival.ts ARRIVAL_S, s). */
export const AFTER_LESSONS_S = 10;
/** Mother remarks on a rare find once in this long at most, and only while it is news (s). */
export const REMARK_GAP_S = 180;
export const REMARK_STALE_S = 20;

/** From how far a creature of this species and size is spotted (m). */
export function reachOf(size: number, species?: string): number {
  let r = REACH_AT[REACH_AT.length - 1]![1];
  for (let i = 1; i < REACH_AT.length; i++) {
    const [s1, m1] = REACH_AT[i]!;
    if (size > s1) continue;
    const [s0, m0] = REACH_AT[i - 1]!;
    r = m0 + ((m1 - m0) * Math.max(0, size - s0)) / (s1 - s0);
    break;
  }
  const t = species === undefined ? undefined : TRAITS[species];
  const keeps = t ? Math.max(t.flush, t.shy) : 0;
  return keeps > SHY * r ? Math.max(r, keeps + BEYOND_FLIGHT_M) : r;
}

const PASSING = new Set(['flying', 'diving']);
/** How long it must be in view (s). */
export const dwellOf = (c: Pick<Creature, 'state'>): number => (PASSING.has(c.state) ? LOOK_PASSING_S : LOOK_S);

/** Is a point in the picture: the gull's view as the chase camera, a few metres behind it, has it? */
export function inPicture(g: Pick<Gull, 'pos' | 'yaw' | 'pitch'>, p: V3): boolean {
  const cp = Math.cos(g.pitch);
  const de = p.e - (g.pos.e - Math.sin(g.yaw) * cp * PICTURE_BACK_M);
  const dn = p.n - (g.pos.n - Math.cos(g.yaw) * cp * PICTURE_BACK_M);
  const dh = p.h - (g.pos.h - Math.sin(g.pitch) * PICTURE_BACK_M);
  const fwd = de * Math.sin(g.yaw) + dn * Math.cos(g.yaw);
  const side = de * Math.cos(g.yaw) - dn * Math.sin(g.yaw);
  const deep = fwd * cp + dh * Math.sin(g.pitch);
  const over = dh * cp - fwd * Math.sin(g.pitch);
  return deep > 0 && Math.abs(side) < deep * Math.tan(PICTURE_HALF.across) && Math.abs(over) < deep * Math.tan(PICTURE_HALF.up);
}

/** Can a gull see anything at all: not in a tumble, and not in a room, where it is dark. */
export const hasEyes = (g: Gull, w: World): boolean => g.mode !== Mode.Tumble && !(w.rooms.length && w.roomAt(g.pos.e, g.pos.n, g.pos.h));

/** Whether a creature is being seen now: about, near enough, in the picture. (The clear line is asked last: it costs.) */
export function mightSee(g: Gull, c: Creature): boolean {
  if (c.seen === false) return false;
  const d = Math.hypot(c.pos.e - g.pos.e, c.pos.n - g.pos.n, c.pos.h - g.pos.h);
  return d <= reachOf(c.size, c.species) && inPicture(g, c.pos);
}
/** And in a clear line from the gull's eye to its middle. */
export const inLine = (g: Gull, w: World, c: Creature): boolean => w.lineOfSight(g.eye(), v3(c.pos.e, c.pos.n, c.pos.h + Math.min(0.5, 0.15 + 0.25 * c.size)));

// ------------------------------------------------------------------ the pages

export type PageId = 'gulls' | 'town' | 'river' | 'shore' | 'hills' | 'cats';
export interface Page {
  id: PageId;
  title: string;
}
export const PAGES: readonly Page[] = [
  { id: 'gulls', title: 'Gulls' },
  { id: 'town', title: 'The town' },
  { id: 'river', title: 'The river' },
  { id: 'hills', title: 'The hills' },
  { id: 'shore', title: 'The castle and the Range' },
  { id: 'cats', title: 'Cats' },
];

/** The two towns as built up, and the coast from Warfleet out: [west, east, south, north]. */
const TOWNS = [
  [-570, -225, -60, 620],
  [-60, 230, -50, 200],
] as const;
const COAST = [300, 4000, -4000, -430] as const;
const within = (h: Haunt, [w, e, s, n]: readonly [number, number, number, number]) => h.e >= w && h.e <= e && h.n >= s && h.n <= n;

/** Which page one haunt speaks for: by where it is and what it stands on. */
function pageOfHaunt(h: Haunt): PageId {
  if (within(h, COAST)) return h.on === 'ground' ? 'hills' : 'shore';
  if (h.on === 'water' || h.on === 'mark' || h.on === 'mud') return 'river';
  if (h.on === 'roof' || h.on === 'ledge' || TOWNS.some((t) => within(h, t))) return 'town';
  return h.on === 'air' && placeAt(h.e, h.n)?.shore === 'river' ? 'river' : 'hills';
}

/**
 * The page a species is on, asked of the registry and the plan of its haunts: a gull, a cat, or by where most of its
 * kind are found. One with no haunt yet goes by what it is.
 */
export function pageOf(s: Species, haunts: readonly Haunt[] = ALL_HAUNTS): PageId {
  if (/-gull$/.test(s.id)) return 'gulls';
  if (TRAITS[s.id]?.habit === 'cat' || /^cat-/.test(s.id)) return 'cats';
  if (TRAITS[s.id]?.habit === 'graze') return 'hills';
  const votes = new Map<PageId, number>();
  for (const h of haunts) if (h.species === s.id) votes.set(pageOfHaunt(h), (votes.get(pageOfHaunt(h)) ?? 0) + h.count);
  let best: PageId | undefined;
  // (A tie goes to the wilder page: the later in the book.)
  for (const p of PAGES) if ((votes.get(p.id) ?? 0) > 0 && (best === undefined || votes.get(p.id)! >= votes.get(best)!)) best = p.id;
  return best ?? (s.kind === 'bird' ? 'town' : s.kind === 'mammal' ? 'hills' : 'river');
}
const ALL_HAUNTS: readonly Haunt[] = [...HAUNTS, ...RARE.flatMap((r) => r.at)];

/** The species on a page, in the book's order. */
export const onPage = (page: PageId, table: readonly Species[] = SPECIES): Species[] => table.filter((s) => pageOf(s) === page);

/** The player's own kind, entered from the start. */
export const SELF = 'herring-gull';
export const SELF_NOTE = 'Self.';

// ------------------------------------------------------------------ the badges

/** Every rare species has a badge. */
export const badges = (table: readonly Species[] = SPECIES): Species[] => table.filter((s) => s.rarity === 'rare');

/** A badge for a list completed. What is on the list is asked of the table. */
export interface BookSet {
  id: string;
  name: string;
  /** What the list is, in a line. */
  what: string;
  of: (s: Species) => boolean;
  /** Whose figure is on the badge (the first of the list, if that one is not in the registry). */
  figure?: string;
}
const listed = (page: PageId) => (s: Species) => s.rarity !== 'rare' && pageOf(s) === page;
/** The rare ones have badges of their own and are not about every day: only the last two lists wait for them. */
export const SETS: readonly BookSet[] = [
  { id: 'gulls', name: 'Colleagues', what: 'Every gull on the river. Two of them were surprised to be asked.', of: listed('gulls'), figure: SELF },
  { id: 'garden', name: 'The Garden Birds', what: 'Every bird of the two towns, less the rare ones, who do not garden.', of: (s) => s.kind === 'bird' && listed('town')(s), figure: 'robin' },
  { id: 'river', name: 'The River List', what: 'Everything of the river and its mud that may be seen on an ordinary day.', of: listed('river'), figure: 'grey-heron' },
  { id: 'shore', name: 'The Shore List', what: 'Everything off the castle that is not the garrison’s.', of: listed('shore'), figure: 'gannet' },
  { id: 'hills', name: 'The Hill List', what: 'Everything of the fields and the sky over them. Most of it was eating.', of: listed('hills'), figure: 'south-devon-cattle' },
  { id: 'cats', name: 'Every Cat', what: 'Every cat, the three with names included. None of them was looking for a badge.', of: (s) => pageOf(s) === 'cats', figure: 'cat-ginger' },
  { id: 'whole', name: 'The Whole Book', what: 'Every line of it. The Committee has asked for the book back, to check.', of: () => true },
];
export const setById = (id: string): BookSet | undefined => SETS.find((s) => s.id === id);
export const membersOf = (set: BookSet, table: readonly Species[] = SPECIES): Species[] => table.filter(set.of);
/** A list of one or two is not a list. */
export const SET_MIN = 3;

// ------------------------------------------------------------------ the book, as kept

/** One species entered: the operation and the place (as the HUD names it) of the first sighting, and how many since. */
export interface Entry {
  first: string;
  at?: string;
  n: number;
}
export interface FieldBook {
  version: 1;
  seen: Record<string, Entry>;
  /** The lists completed, and the operation each was completed in. Once sewn on, a badge is not unpicked. */
  sets: Record<string, string>;
}

const OPS = new Set(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'free']);
const ID = /^[a-z]+(-[a-z0-9]+)*$/;

export const emptyBook = (): FieldBook => ({ version: 1, seen: { [SELF]: { first: 'self', n: 0 } }, sets: {} });

/**
 * A stored book, as far as it can be read: bad entries are left out, never thrown on. An entry for a species the
 * registry has not got (a newer game's, or one on its way) is kept as it is: the book is only ever added to.
 */
export function readBook(raw: unknown): FieldBook {
  const out = emptyBook();
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 1) return out;
  const { seen, sets } = raw as { seen?: unknown; sets?: unknown };
  if (seen && typeof seen === 'object' && !Array.isArray(seen))
    for (const [id, v] of Object.entries(seen as Record<string, Partial<Entry> | null>)) {
      if (!ID.test(id) || !v || typeof v !== 'object') continue;
      const n = typeof v.n === 'number' && Number.isFinite(v.n) ? Math.max(0, Math.floor(v.n)) : 0;
      if (id === SELF) {
        out.seen[SELF]!.n = n;
        continue;
      }
      const e: Entry = { first: typeof v.first === 'string' && OPS.has(v.first) ? v.first : 'free', n };
      if (typeof v.at === 'string' && v.at.trim() && v.at.length <= 60) e.at = v.at;
      out.seen[id] = e;
    }
  if (sets && typeof sets === 'object' && !Array.isArray(sets)) for (const [id, op] of Object.entries(sets as Record<string, unknown>)) if (ID.test(id)) out.sets[id] = typeof op === 'string' && OPS.has(op) ? op : 'free';
  return out;
}

const has = (b: FieldBook, id: string) => Object.hasOwn(b.seen, id);
export const entryOf = (b: FieldBook, id: string): Entry | undefined => (has(b, id) ? b.seen[id] : undefined);

/** Something newly in the book: a species, or a list completed. */
export type Found = { kind: 'species' | 'set'; id: string };

/** Enter a sighting (a new book; the old is not touched): what is new of it. */
export function enter(b: FieldBook, id: string, op: string, at?: string, table: readonly Species[] = SPECIES): { next: FieldBook; fresh: Found[] } {
  const was = entryOf(b, id);
  if (was) return { next: { ...b, seen: { ...b.seen, [id]: { ...was, n: was.n + 1 } } }, fresh: [] };
  const next: FieldBook = { version: 1, seen: { ...b.seen, [id]: at ? { first: op, at, n: 0 } : { first: op, n: 0 } }, sets: { ...b.sets } };
  const fresh: Found[] = [{ kind: 'species', id }];
  for (const set of SETS) {
    if (Object.hasOwn(next.sets, set.id)) continue;
    const on = membersOf(set, table);
    if (on.length < SET_MIN || !on.every((s) => has(next, s.id))) continue;
    next.sets[set.id] = op;
    fresh.push({ kind: 'set', id: set.id });
  }
  return { next, fresh };
}

/** How many species of the registry are entered. */
export const enteredCount = (b: FieldBook, table: readonly Species[] = SPECIES): number => table.filter((s) => has(b, s.id)).length;
/** How many badges are held: the rare finds and the lists. */
export const badgeCount = (b: FieldBook, table: readonly Species[] = SPECIES): number => badges(table).filter((s) => has(b, s.id)).length + SETS.filter((s) => Object.hasOwn(b.sets, s.id)).length;
/** What Mother calls it on the radio, and the plate: its name as the book has it. */
export const nameOf = (f: Found): string => (f.kind === 'set' ? setById(f.id)?.name : speciesOf(f.id)?.name) ?? f.id;
/** Is it sewn on: a rare find, or a list completed? */
export const isBadge = (f: Found): boolean => f.kind === 'set' || speciesOf(f.id)?.rarity === 'rare';

// ------------------------------------------------------------------ the watch

/** Mother's remarks on a rare find (story/common.ts), in turn. */
export const REMARK = 'common.fieldbook_rare';

/** The book's observer of one run: attach it to a mission. */
export class FieldWatch {
  book: FieldBook;
  /** Newly entered since the controller last took them. */
  fresh: Found[] = [];
  /** The book has changed since the controller last took from it (a species counted again changes it too). */
  changed = false;
  /** Everything new in this run, and every species seen in it, in order. */
  readonly run: { fresh: Found[]; seen: string[] } = { fresh: [], seen: [] };
  /** Each species being looked at: how long in view (s), and when it was last in view. */
  private readonly looks = new Map<string, { t: number; last: number; entered?: boolean }>();
  private steps = 0;
  private looked = 0;
  private lessonsEnd = 0;
  private remark: { id: string; at: number } | undefined;
  private remarked = -Infinity;
  /** Remarks made (the next one in turn). */
  remarks = 0;

  constructor(
    readonly m: Mission,
    book: FieldBook,
  ) {
    this.book = book;
  }

  attach(): this {
    this.m.watchers.push(this);
    return this;
  }

  /** Take what is new since the last call. */
  take(): Found[] {
    const f = this.fresh;
    this.fresh = [];
    this.changed = false;
    return f;
  }

  step(dt: number): void {
    const m = this.m;
    if (m.inLessons()) this.lessonsEnd = m.elapsed + AFTER_LESSONS_S;
    this.steps++;
    if (this.steps % LOOK_EVERY === 0) this.look(dt * LOOK_EVERY);
    if (this.remark) this.tell();
  }

  /** Everything alive near the gull, looked over. */
  private look(dt: number): void {
    const m = this.m;
    const g = m.gull;
    if (!m.running || m.completed || m.elapsed < this.lessonsEnd || !hasEyes(g, m.world)) return;
    this.looked++;
    const here = new Map<string, Creature[]>();
    for (const c of m.wildlife.creatures) {
      if (!mightSee(g, c)) continue;
      const l = here.get(c.species);
      if (l) l.push(c);
      else here.set(c.species, [c]);
    }
    for (const [id, all] of here) {
      if (!speciesOf(id)) continue;
      // A few of a flock a look, a different few each time.
      let c: Creature | undefined;
      for (let k = 0; k < Math.min(LINES_A_LOOK, all.length) && !c; k++) {
        const x = all[(this.looked * LINES_A_LOOK + k) % all.length]!;
        if (inLine(g, m.world, x)) c = x;
      }
      if (c) this.inView(id, c, dt);
    }
  }

  private inView(id: string, c: Creature, dt: number): void {
    const now = this.m.elapsed;
    let l = this.looks.get(id);
    if (!l || now - l.last > (l.entered ? AGAIN_S : GLIMPSE_S)) this.looks.set(id, (l = { t: 0, last: now }));
    l.last = now;
    if (l.entered) return;
    l.t += dt;
    if (l.t < dwellOf(c) - 1e-9) return;
    l.entered = true;
    this.enter(id);
  }

  private enter(id: string): void {
    const m = this.m;
    const g = m.gull.pos;
    const at = placeAt(g.e, g.n)?.name ?? SHORE_NAME[shoreAt(g.e, g.n, m.world.isWater(g.e, g.n))];
    const { next, fresh } = enter(this.book, id, m.id, at);
    this.book = next;
    this.changed = true;
    if (!this.run.seen.includes(id)) this.run.seen.push(id);
    this.fresh.push(...fresh);
    this.run.fresh.push(...fresh);
    if (fresh.some((f) => f.kind === 'species' && isBadge(f))) this.remark = { id, at: m.elapsed };
  }

  /**
   * Mother on a rare find: colour, into a quiet radio, never over a lesson, a story's turn or a hunted gull, one in
   * REMARK_GAP_S, and not at all once it is no longer news.
   */
  private tell(): void {
    const m = this.m;
    const r = this.remark!;
    if (m.completed || m.elapsed - r.at > REMARK_STALE_S || r.at - this.remarked < REMARK_GAP_S) {
      this.remark = undefined;
      return;
    }
    if (m.lessonShowing || m.alert.roused || m.turnWaiting() || !m.radioQuiet()) return;
    this.remark = undefined;
    this.remarked = m.elapsed;
    m.sayLine(REMARK, this.remarks++ % (beat(REMARK).lines.length), { what: speciesOf(r.id)!.name });
  }
}
