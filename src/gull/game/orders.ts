/**
 * Orders of the day (the owner, 26 December 2026: "I need to retain the player, which requires mechanisms such as daily
 * challenges"; backlog O-117). Section G issues three orders a day, of three weights: one that a five-minute visit will
 * do, one that wants a flight's worth of skill, and one that sends the operative back into a file. Four parts, all
 * DOM-free and deterministic:
 *  - KINDS, the table: what each kind of order asks, what it may be about today (`params`), and when it is done, a rule
 *    over an OrderTally (ordersWatch.ts keeps it), as a medal's is (medals.ts);
 *  - the deal: which three a day has. The day is a number the app gives (the player's own calendar date): nothing here
 *    reads a clock. Kinds go round in shuffled turns, so no day repeats the day before;
 *  - WEEKLY, the standing order of the week, kept between visits;
 *  - the OrdersBook as kept: read leniently, only ever added to. Nothing is taken away for a day missed.
 *
 * A new kind of order is one entry in KINDS, a line of `aim` in ordersWatch.ts if it has a place, and a test.
 */
import { Rng } from './rng';
import { secondOf } from './story';
import { STATIONS, type Station } from './survey';
import { SPECIES } from './wildlife';
import { HAUNTS } from './wildlifePlan';

// ------------------------------------------------------------------ what is asked of a run

/** What one run has done, for the orders' rules. */
export interface OrderTally {
  /** The operation ('m1'…, 'free'). */
  op: string;
  /** Survey stations stood on in this flight (free flight), fixed before or not. */
  stood: string[];
  /** The day's paper has been left at its drop. */
  delivered: boolean;
  /** Species seen in this run (the field book's watch: a creature entered already counts again). */
  seen: string[];
  /** Seconds stood on Tank 217, all boardings together. */
  tank: number;
  /** The cupola to Kingswear's tower, inside the time. */
  towers: boolean;
  /** Higher Ferry to the castle without rising over LOW_M. */
  low: boolean;
  /** Metres of that river run behind the gull (for the plate). */
  lowRun: number;
  /** Low passes, and helicopters' visits, watched from a perch. */
  jets: number;
  helis: number;
  /** The tank's practice rounds that missed the gull. */
  missed: number;
  /** Lunches eaten or stashed. */
  lunches: number;
  /** (firstweek) Seconds carried, under way, by each of RIDES. */
  rides: Record<string, number>;
  /** The file's end: its outcome, which sitting, its grade, and the highest rung of the alert ladder it reached. */
  closed?: { id: string; sitting: 1 | 2; grade: string; alert: number };
}

export const emptyOrderTally = (op: string): OrderTally => ({ op, stood: [], delivered: false, seen: [], tank: 0, towers: false, low: false, lowRun: 0, jets: 0, helis: 0, missed: 0, lunches: 0, rides: {} });

/** What the player has open: orders ask for nothing else. */
export interface Opened {
  /** Files that can be played now, in the cabinet's order. */
  files: readonly string[];
  /** Files closed. */
  done: readonly string[];
  /** Whether second sittings are offered (not on a glass with nothing but thumbs). */
  again: boolean;
}

/** Orders are issued once File 1 is closed. */
export const ordersOpen = (o: Pick<Opened, 'done'>): boolean => o.done.includes('m1');

// ------------------------------------------------------------------ figures

/** How long aboard Tank 217 (s): the commander has a gull off in two or three, so it is several boardings. */
export const TANK_S = 12;
/** The river run is flown under this over the water (m). */
export const LOW_M = 9;
/** From abreast of the Higher Ferry (north of this) to abreast of the castle (south of that). */
export const LOW_FROM_N = 940;
export const LOW_TO_N = -600;
/** The towers: a gull's cruise (m/s), what is allowed over it for the landing (s), and the least headway reckoned. */
export const TOWERS = { from: 'college', to: 'royal-dart', cruise: 12, spare: 40, least: 6 } as const;
/** A pass or a visit is watched from this near on the plan (m), a visit for this long (s). */
export const WATCH = { jets: 420, helis: 260, stay: 8 } as const;
/** The grade a file is asked for. */
export const GRADE_WANTED = 'B';
const GRADES = ['A+', 'A', 'B', 'C', 'D'];
export const gradeReaches = (g: string, want: string): boolean => GRADES.includes(g) && GRADES.indexOf(g) <= GRADES.indexOf(want);

const station = (id: string): Station | undefined => STATIONS.find((s) => s.id === id);
export const stationName = (id: string): string => station(id)?.name ?? id;

/** Stations a round may name: not the steamer, who sails, nor the battery, which is found and not ordered. */
const ROUND_STATIONS = STATIONS.filter((s) => !s.afloat && !s.indoor);
/** Four stations go round within this of one another (m): about five minutes with the landings. */
export const ROUND_SPAN_M = 520;
export const ROUND_N = 4;

/** The four stations of a round: the one it is named for, and the three nearest it. */
export function roundOf(id: string): string[] {
  const s = station(id);
  if (!s) return [];
  return [...ROUND_STATIONS].sort((a, b) => Math.hypot(a.e - s.e, a.n - s.n) - Math.hypot(b.e - s.e, b.n - s.n)).slice(0, ROUND_N).map((x) => x.id);
}
const spanOf = (ids: readonly string[]) => Math.max(...ids.flatMap((a) => ids.map((b) => Math.hypot(station(a)!.e - station(b)!.e, station(a)!.n - station(b)!.n))));
const ROUNDS: readonly string[] = (() => {
  const had = new Set<string>();
  return ROUND_STATIONS.filter((s) => {
    const ids = roundOf(s.id);
    const key = [...ids].sort().join();
    if (had.has(key) || spanOf(ids) > ROUND_SPAN_M) return false;
    had.add(key);
    return true;
  }).map((s) => s.id);
})();

/** Where the day's paper is fetched from: the leads of the Dolphin's back roof (free.ts lays it there). */
export const DOLPHIN_BACK = { e: -472, n: 443 } as const;
/** The day's dead drops: each at a survey station's own spot, which a gull can stand on, and what it is called. */
export const DEAD_DROPS: readonly { at: string; label: string; short: string }[] = [
  { at: 'bandstand', label: 'the loose lead on the bandstand', short: 'the bandstand' },
  { at: 'station', label: 'the third slate at Dartmouth Station', short: 'Dartmouth Station' },
  { at: 'custom-house', label: 'the Old Custom House’s chimney', short: 'the Old Custom House' },
  { at: 'bayards-fort', label: 'the parapet of Bayard’s Cove Fort', short: 'Bayard’s Cove Fort' },
  { at: 'butterwalk', label: 'the gutter of the Butterwalk', short: 'the Butterwalk' },
  { at: 'royal-castle', label: 'the battlements of the Royal Castle', short: 'the Royal Castle' },
  { at: 'royal-dart', label: 'the clock tower of the Royal Dart', short: 'the Royal Dart, Kingswear' },
  { at: 'north-embankment', label: 'the rail of the North Embankment', short: 'the North Embankment' },
];
export const dropAt = (id: string) => DEAD_DROPS.find((d) => d.at === id);

/** Creatures the pilot looked for in a breeze and did not confirm in five minutes: small, shy, or gone to ground. Not asked for. */
const TOO_SHY: ReadonlySet<string> = new Set(['black-headed-gull', 'house-sparrow', 'robin', 'cat-black', 'cat-ginger', 'rabbit']);
/** Creatures an order may name: neither rare nor the operative's own kind nor too shy, with a haunt kept in broad daylight. */
export const ORDERED_SPECIES: readonly string[] = SPECIES.filter((s) => s.rarity !== 'rare' && s.id !== 'herring-gull' && s.id !== 'shore-crab' && !TOO_SHY.has(s.id) && HAUNTS.some((h) => h.species === s.id && (h.hours === undefined || h.hours === 'any' || h.hours === 'light'))).map((s) => s.id);
const speciesName = (id: string) => (SPECIES.find((s) => s.id === id)?.name ?? id).toLowerCase();
const aOr = (s: string) => `${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s}`;

/** (firstweek) A pair's two haunts lie this far apart (m): one creature was fourteen seconds' work, and two in one tree would be. */
const PAIR_M = [160, 550] as const;
/** Ordered alone once, and too long to look for beside another: the pilot was four to six minutes over them. */
const ALONE: ReadonlySet<string> = new Set(['buzzard', 'cat-tortoiseshell', 'blackbird']);
const PAIRED = (a: string, b: string): string => `Confirm one ${speciesName(a)} and one ${speciesName(b)}`;
/** The creatures of a sighting, by its param: two ("jackdaw+mute-swan"), or one, as orders were dealt before there were pairs. */
export const creaturesOf = (p: string): string[] => p.split('+');
/** (firstweek) Two creatures to a sighting: each with the nearest other that is a flight away and not the same walk. */
const PAIRS: readonly string[] = (() => {
  const apart = (a: string, b: string) => Math.min(...HAUNTS.filter((h) => h.species === a).flatMap((h) => HAUNTS.filter((k) => k.species === b).map((k) => Math.hypot(h.e - k.e, h.n - k.n))));
  const had = new Set<string>();
  const out: string[] = [];
  const some = ORDERED_SPECIES.filter((x) => !ALONE.has(x));
  for (const a of some) {
    const b = some.filter((x) => x !== a && !had.has([a, x].sort().join()) && apart(a, x) >= PAIR_M[0] && apart(a, x) <= PAIR_M[1] && PAIRED(a, x).length <= 56).sort((x, y) => apart(a, x) - apart(a, y))[0];
    if (!b) continue;
    had.add([a, b].sort().join());
    out.push(`${a}+${b}`);
  }
  return out;
})();

/**
 * (firstweek) What carries a gull for nothing, and by what the watch knows it: a mover's group (riverTraffic.ts,
 * steamer.ts). Not the Totnes boat, who is gone up the river, nor the two that lie at their landings.
 */
export const RIDE_FOR_S = 30;
export const RIDES: readonly { id: string; group: string; name: string; how: string }[] = [
  { id: 'higher', group: 'Dartmouth Higher Ferry', name: 'the Higher Ferry', how: 'The fare for a gull has been under review since 1963.' },
  { id: 'lower', group: 'Dartmouth Lower Ferry', name: 'the Lower Ferry', how: 'If asked for a ticket, look at the river.' },
  { id: 'duke', group: 'steamer', name: 'the Duke of Devonshire', how: 'She goes round the river and comes back to where she was, as policy does.' },
];
const rideOf = (id: string) => RIDES.find((r) => r.id === id);


const fileNo = (id: string) => id.replace(/^m/, '');

// ------------------------------------------------------------------ the kinds

export type Weight = 1 | 2 | 3;
export type KindId = 'round' | 'delivery' | 'sighting' | 'ride' | 'low' | 'towers' | 'tank' | 'jets' | 'helis' | 'chalk' | 'next' | 'grade' | 'quiet' | 'again';

export interface OrderKind {
  id: KindId;
  weight: Weight;
  /** What it may be about, of what the player has open; none, and the kind is not dealt. */
  params: (o: Opened) => readonly string[];
  /** The order as the paper has it: a line, and how it is done. */
  title: (p: string) => string;
  how: (p: string) => string;
  /** The rule: done by this run. */
  done: (t: OrderTally, p: string) => boolean;
  /** How far on it is, where that can be said ("2 of 4"). */
  progress?: (t: OrderTally, p: string) => string | undefined;
}

const ANY = () => ['any'];
const count = (n: number, of: number) => (n > 0 && n < of ? `${n} of ${of}` : undefined);

export const KINDS: readonly OrderKind[] = [
  // ---- a five-minute visit
  {
    id: 'round',
    weight: 1,
    params: () => ROUNDS,
    title: (p) => `Walk the round from ${stationName(p).replace(/^The /, 'the ')}`,
    how: (p) => `Stand on all four in one flight, in any order: ${roundOf(p).map((s) => stationName(s).replace(/^The /, 'the ')).join(', ')}.`,
    done: (t, p) => roundOf(p).every((s) => t.stood.includes(s)),
    progress: (t, p) => count(roundOf(p).filter((s) => t.stood.includes(s)).length, ROUND_N),
  },
  {
    id: 'delivery',
    weight: 1,
    params: () => DEAD_DROPS.map((d) => d.at),
    title: (p) => `Take a paper to ${dropAt(p)?.short ?? p}`,
    how: (p) => `It is on the Dolphin’s back roof. Leave it at ${dropAt(p)?.label ?? p}. Do not set it down on the way, and do not read it.`,
    done: (t) => t.delivered,
  },
  {
    id: 'sighting',
    weight: 1,
    params: () => PAIRS,
    title: (p) => (creaturesOf(p).length > 1 ? PAIRED(creaturesOf(p)[0]!, creaturesOf(p)[1]!) : `Confirm one ${speciesName(p)}`),
    how: (p) =>
      creaturesOf(p).length > 1
        ? `Have a proper look at ${creaturesOf(p).map((x) => aOr(speciesName(x))).join(' and ')} in one flight. If they are in the field book already, enter them again. The Committee doubts the first ones.`
        : `Have a proper look at ${aOr(speciesName(p))} today. If it is in the field book already, enter it again. The Committee doubts the first one.`,
    done: (t, p) => creaturesOf(p).every((x) => t.seen.includes(x)),
    progress: (t, p) => count(creaturesOf(p).filter((x) => t.seen.includes(x)).length, creaturesOf(p).length),
  },
  {
    id: 'ride',
    weight: 1,
    params: () => RIDES.map((r) => r.id),
    title: (p) => `Travel by ${rideOf(p)?.name ?? p}, unpaid`,
    how: (p) => `Stand on her for ${RIDE_FOR_S} seconds while she is under way. ${rideOf(p)?.how ?? ''}`,
    done: (t, p) => (t.rides[p] ?? 0) >= RIDE_FOR_S,
    progress: (t, p) => count(Math.floor(t.rides[p] ?? 0), RIDE_FOR_S),
  },
  // ---- a flight's worth of skill
  {
    id: 'low',
    weight: 2,
    params: ANY,
    title: () => 'Fly the river under the radar',
    how: () => `From the Higher Ferry to the castle in one go, over the water, never higher than ${LOW_M} metres. Go round the boats.`,
    done: (t) => t.low,
    progress: (t) => (t.lowRun > 40 ? `${Math.round(t.lowRun / 10) * 10} m of ${LOW_FROM_N - LOW_TO_N}` : undefined),
  },
  {
    id: 'towers',
    weight: 2,
    params: ANY,
    title: () => 'College cupola to Kingswear, against the clock',
    how: () => 'Leave the College cupola and be standing on the Royal Dart’s clock tower inside the time. It allows for a breeze. It does not allow for a gale.',
    done: (t) => t.towers,
  },
  {
    id: 'tank',
    weight: 2,
    params: ANY,
    title: () => `Ride Tank 217 for ${TANK_S} seconds`,
    how: () => 'All boardings count together. The commander will object after two of them. Get back on.',
    done: (t) => t.tank >= TANK_S,
    progress: (t) => count(Math.floor(t.tank), TANK_S),
  },
  {
    id: 'jets',
    weight: 2,
    params: ANY,
    title: () => 'Sit out a low pass',
    how: () => 'When the Air Regiment comes down the river, be on your feet on a roof within sight of it. Do not duck. It encourages them.',
    done: (t) => t.jets > 0,
  },
  {
    id: 'helis',
    weight: 2,
    params: ANY,
    title: () => 'Watch a helicopter do nothing',
    how: () => `One will come and stand over the river. Perch within sight of it for ${WATCH.stay} seconds and note what it is for.`,
    done: (t) => t.helis > 0,
  },
  {
    id: 'chalk',
    weight: 2,
    params: ANY,
    title: () => 'Cost the garrison one practice round',
    how: () => 'Let Tank 217 see you, let it lay its gun, and be somewhere else when it fires. Chalked does not count.',
    done: (t) => t.missed > 0,
  },
  // ---- back into a file
  {
    id: 'next',
    weight: 3,
    params: (o) => o.files.filter((f) => !o.done.includes(f)).slice(0, 1),
    title: (p) => `Close File ${fileNo(p)}`,
    how: (p) => `File ${fileNo(p)} is in the cabinet and has your name on it. Any grade will do.`,
    done: (t, p) => t.closed?.id === p,
  },
  {
    id: 'grade',
    weight: 3,
    params: (o) => o.files.filter((f) => o.done.includes(f)),
    title: (p) => `Close File ${fileNo(p)} at ${GRADE_WANTED} or better`,
    how: (p) => `File ${fileNo(p)} again, in either sitting. The Committee would like to see it done properly.`,
    done: (t, p) => t.closed?.id === p && gradeReaches(t.closed.grade, GRADE_WANTED),
  },
  {
    id: 'quiet',
    weight: 3,
    params: (o) => (o.files.some((f) => o.done.includes(f)) ? ['any'] : []),
    title: () => 'Close any file without a fuss',
    how: () => 'Any file, start to finish, with the garrison calm throughout. If they so much as search, it was a fuss.',
    done: (t) => !!t.closed && t.closed.alert <= 1,
  },
  {
    id: 'again',
    weight: 3,
    params: (o) => (o.again ? o.files.filter((f) => o.done.includes(f) && !!secondOf(f)) : []),
    title: (p) => `Sit File ${fileNo(p)} a second time`,
    how: (p) => `The second sitting of File ${fileNo(p)}, beside it in the cabinet. The garrison has learned something since. Close it.`,
    done: (t, p) => t.closed?.id === p && t.closed.sitting === 2,
  },
];

// ------------------------------------------------------------------ an order, as a word

/** An order is kept as "kind:param". */
export interface Order {
  key: string;
  kind: OrderKind;
  param: string;
}
/** Read an order's key: undefined for anything this game does not issue. */
export function orderOf(key: unknown): Order | undefined {
  if (typeof key !== 'string') return undefined;
  const at = key.indexOf(':');
  const kind = KINDS.find((k) => k.id === key.slice(0, at));
  const param = key.slice(at + 1);
  if (!kind || !param) return undefined;
  const known = kind.weight === 3 ? param === 'any' || /^m\d+$/.test(param) : kind.params({ files: [], done: [], again: false }).includes(param) || (kind.id === 'sighting' && ORDERED_SPECIES.includes(param));
  return known ? { key, kind, param } : undefined;
}

// ------------------------------------------------------------------ the deal

const hash = (...n: number[]) => n.reduce((a, x) => Math.imul(a ^ (x | 0), 0x01000193) >>> 0, 0x811c9dc5);
const wordHash = (s: string) => [...s].reduce((a, c) => hash(a, c.charCodeAt(0)), 17);

/**
 * `list` in turns: item `i` of an endless list. (firstweek) The list is cut in two by the seed, and each turn is the one
 * half shuffled and then the other, so nothing comes back until more than half the list has been: of six kinds, one dealt
 * on Monday is not dealt again before Friday. Shuffled whole, the same skilled order came round two days later.
 */
export function inTurn<T>(list: readonly T[], i: number, seed: number): T {
  const n = list.length;
  if (n < 2) return list[0]!;
  const shuffled = (a: readonly T[], b: number): T[] => {
    const r = new Rng(hash(seed, b, 0x6f72));
    const out = [...a];
    for (let k = out.length - 1; k > 0; k--) {
      const j = Math.floor(r.next() * (k + 1));
      [out[k], out[j]] = [out[j]!, out[k]!];
    }
    return out;
  };
  const b = Math.floor(i / n);
  const at = i - b * n;
  const cut = Math.ceil(n / 2);
  const all = shuffled(list, 0x68616c66);
  return at < cut ? shuffled(all.slice(0, cut), b)[at]! : shuffled(all.slice(cut), ~b)[at - cut]!;
}

/**
 * `list` in rounds, each the whole of it shuffled, and no two neighbours the same: the weeks' (and, until the first week was
 * played, the days'). The weeks keep it: a week's count is kept under the week alone, and a new order of them would have
 * counted this week's lunches as stations.
 */
function inRounds<T>(list: readonly T[], i: number, seed: number): T {
  const n = list.length;
  const round = (b: number): T[] => {
    const r = new Rng(hash(seed, b, 0x6f72));
    const a = [...list];
    for (let k = n - 1; k > 0; k--) {
      const j = Math.floor(r.next() * (k + 1));
      [a[k], a[j]] = [a[j]!, a[k]!];
    }
    return a;
  };
  const b = Math.floor(i / n);
  const a = round(b);
  // (Only the first two ever change places, so the last round's end is as it was shuffled.)
  if (a[0] === round(b - 1)[n - 1]) [a[0], a[1]] = [a[1]!, a[0]!];
  return a[i - b * n]!;
}

/**
 * The day's three orders, lightest first. While a file is still to be closed for the first time, closing it is the
 * heavy order on the player's first day (`first`) and every other day after: the campaign comes before going over it.
 * (firstweek) Nor is a second sitting asked for until then: one was, of File 2, the day after it was first closed.
 */
export function deal(day: number, o: Opened, first = day): string[] {
  const out: string[] = [];
  for (const w of [1, 2, 3] as const) {
    let kinds = KINDS.filter((k) => k.weight === w && k.params(o).length > 0);
    let i = day;
    const on = kinds.find((k) => k.id === 'next');
    if (on) {
      if ((day - first) % 2 === 0) kinds = [on];
      else {
        kinds = kinds.filter((k) => k !== on && k.id !== 'again');
        i = Math.floor(day / 2);
      }
    }
    if (!kinds.length) continue;
    const kind = inTurn(kinds, i, 0x5ec + w);
    out.push(`${kind.id}:${inTurn(kind.params(o), Math.floor(i / kinds.length), wordHash(kind.id))}`);
  }
  return out;
}

// ------------------------------------------------------------------ the week

/** Weeks begin on a Monday (day 0, 1 January 1970, was a Thursday). */
export const weekOf = (day: number): number => Math.floor((day + 3) / 7);

/** What a run adds to a standing order: a station, a species, an order of the day, a lunch, a file closed. */
export interface Credit {
  kind: 'station' | 'species' | 'order' | 'lunch' | 'file';
  /** What it was; the same one twice counts once for `station` and `species`. */
  what: string;
}
export interface WeeklyOrder {
  id: string;
  title: string;
  how: string;
  of: Credit['kind'];
  need: number;
}
export const WEEKLY: readonly WeeklyOrder[] = [
  { id: 'stations', title: 'Twelve stations', how: 'Stand on twelve different survey stations this week. Those already fixed count: they may have moved.', of: 'station', need: 12 },
  { id: 'species', title: 'Fifteen kinds of witness', how: 'See fifteen different creatures this week. None of them need see you.', of: 'species', need: 15 },
  { id: 'orders', title: 'Seven orders of the day', how: 'Carry out seven orders of the day this week, on any days, in any amount.', of: 'order', need: 7 },
  { id: 'lunches', title: 'Ten lunches', how: 'Eat or stash ten things this week. Standing Order 4 applies, and always has.', of: 'lunch', need: 10 },
  { id: 'files', title: 'Three files closed', how: 'Close three files this week. The same one three times is acceptable, if odd.', of: 'file', need: 3 },
];
export const weeklyFor = (week: number): WeeklyOrder => inRounds(WEEKLY, week, 0x7ee6);

// ------------------------------------------------------------------ the pay

/** What an order pays, by its weight, in pence (old pence; halfpennies exist). Lunch, itemised. */
const PAY: Readonly<Record<Weight, readonly (readonly [string, number])[]>> = {
  1: [['One crust, second day', 1], ['Four chips, cold', 1.5], ['Half a bun, currants removed', 2], ['One biscuit, tea-damaged', 1], ['Rind of a cheese', 1.5], ['Batter, loose, one twist', 1]],
  2: [['One fish-paste sandwich', 7], ['A bag of chips, open', 6.5], ['One saveloy', 9], ['Mackerel head, choice', 5], ['One egg, boiled in error', 4.5], ['Whelks, a saucer', 8.5]],
  3: [['One pasty, crimp intact', 15.5], ['Fish supper, no vinegar', 27], ['One pork pie', 18], ['Crab, dressed, unattended', 30.5], ['Sausages, two, warm', 14], ['Sunday beef, the Colonel’s', 33.5]],
};
export const WEEK_PAY: readonly [string, number] = ['One hamper, contents not discussed', 66];
/** What this order paid on this day: the same whenever it is asked. */
export function payFor(day: number, key: string): { item: string; pence: number } {
  const w = orderOf(key)?.kind.weight ?? 1;
  const [item, pence] = PAY[w][hash(day, wordHash(key)) % PAY[w].length]!;
  return { item, pence };
}
/** Pounds, shillings and pence, to the halfpenny: "£1 4s 3½d", "7s", "1½d". */
export function money(pence: number): string {
  const half = Math.round(pence * 2);
  const d = Math.floor(half / 2) % 12;
  const s = Math.floor(half / 24) % 20;
  const l = Math.floor(half / 480);
  const dd = `${d || (half % 2 ? '' : 0)}${half % 2 ? '½' : ''}d`;
  return [l ? `£${l}` : '', s ? `${s}s` : '', d || half % 2 || (!l && !s) ? dd : ''].filter(Boolean).join(' ');
}

// ------------------------------------------------------------------ the book, as kept

export interface DayEntry {
  deal: string[];
  done: string[];
}
export interface WeekEntry {
  got: string[];
  done?: true;
}
export interface OrdersBook {
  version: 1;
  /** The day the first orders were issued. */
  first?: number;
  /** The last DAYS_KEPT days on which orders were drawn, by day number. */
  days: Record<string, DayEntry>;
  weeks: Record<string, WeekEntry>;
  /** Ever: orders done, their weights added up, standing orders done, days attended, and the pantry's total (pence). */
  total: number;
  weight: number;
  weeksDone: number;
  attended: number;
  pence: number;
}
export const DAYS_KEPT = 60;
export const WEEKS_KEPT = 10;
export const emptyOrders = (): OrdersBook => ({ version: 1, days: {}, weeks: {}, total: 0, weight: 0, weeksDone: 0, attended: 0, pence: 0 });

const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : 0);
const DAY_KEY = /^\d{1,6}$/;

/** A stored book, as far as it can be read: what cannot be is left out. Never throws. */
export function readOrders(raw: unknown): OrdersBook {
  const out = emptyOrders();
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 1) return out;
  const r = raw as Partial<Record<keyof OrdersBook, unknown>>;
  const map = (x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.entries(x as Record<string, unknown>).filter(([k]) => DAY_KEY.test(k)) : []);
  let done = 0;
  let weight = 0;
  let pence = 0;
  let attended = 0;
  for (const [k, v] of map(r.days)) {
    const e = v as Partial<Record<keyof DayEntry, unknown>> | null;
    const dealt = Array.isArray(e?.deal) ? e.deal.filter((x): x is string => !!orderOf(x)) : [];
    if (!dealt.length) continue;
    const got = Array.isArray(e?.done) ? dealt.filter((x) => (e.done as unknown[]).includes(x)) : [];
    out.days[k] = { deal: dealt, done: got };
    done += got.length;
    if (got.length) attended++;
    for (const x of got) {
      weight += orderOf(x)!.kind.weight;
      pence += payFor(+k, x).pence;
    }
  }
  let weeksDone = 0;
  for (const [k, v] of map(r.weeks)) {
    const e = v as Partial<Record<keyof WeekEntry, unknown>> | null;
    if (!Array.isArray(e?.got)) continue;
    out.weeks[k] = { got: e.got.filter((x): x is string => typeof x === 'string' && x.length < 60).slice(0, 60), ...(e.done === true ? { done: true as const } : {}) };
    if (e.done === true) weeksDone++;
  }
  // The totals are never less than what the days still kept prove.
  out.total = Math.max(Math.floor(num(r.total)), done);
  out.weight = Math.max(Math.floor(num(r.weight)), weight);
  out.weeksDone = Math.max(Math.floor(num(r.weeksDone)), weeksDone);
  out.attended = Math.max(Math.floor(num(r.attended)), attended);
  out.pence = Math.max(Math.round(num(r.pence) * 2) / 2, pence + weeksDone * WEEK_PAY[1]);
  const first = num(r.first);
  if (first) out.first = Math.floor(first);
  return out;
}

function prune<T>(m: Record<string, T>, keep: number): Record<string, T> {
  const ks = Object.keys(m).sort((a, b) => +a - +b);
  return ks.length <= keep ? m : Object.fromEntries(ks.slice(ks.length - keep).map((k) => [k, m[k]!]));
}

/**
 * The book with today's orders drawn: as they were first dealt that day, whatever has been opened since. Before File 1
 * is closed there are none, and the same book comes back.
 */
export function drawOrders(b: OrdersBook, day: number, o: Opened): OrdersBook {
  if (!ordersOpen(o) || b.days[day]) return b;
  return { ...b, first: b.first ?? day, days: prune({ ...b.days, [day]: { deal: deal(day, o, b.first), done: [] } }, DAYS_KEPT) };
}

export const today = (b: OrdersBook, day: number): Order[] => (b.days[day]?.deal ?? []).map(orderOf).filter((x): x is Order => !!x);
export const isDone = (b: OrdersBook, day: number, key: string): boolean => !!b.days[day]?.done.includes(key);

/** Enter an order done today: once only, and only one that was dealt. */
export function enterOrder(b: OrdersBook, day: number, key: string): OrdersBook {
  const d = b.days[day];
  const o = orderOf(key);
  if (!d || !o || !d.deal.includes(key) || d.done.includes(key)) return b;
  return { ...b, days: { ...b.days, [day]: { ...d, done: [...d.done, key] } }, total: b.total + 1, weight: b.weight + o.kind.weight, attended: b.attended + (d.done.length ? 0 : 1), pence: b.pence + payFor(day, key).pence };
}

const ONCE = new Set<Credit['kind']>(['station', 'species']);
/** Enter what counts towards the week's standing order; `finished` when this did it. */
export function enterCredit(b: OrdersBook, day: number, c: Credit): { next: OrdersBook; finished: boolean } {
  const week = weekOf(day);
  const w = weeklyFor(week);
  const was = b.weeks[week] ?? { got: [] };
  if (w.of !== c.kind || was.done || (ONCE.has(c.kind) && was.got.includes(c.what))) return { next: b, finished: false };
  const got = [...was.got, c.what];
  const finished = got.length >= w.need;
  const next: OrdersBook = { ...b, weeks: prune({ ...b.weeks, [week]: finished ? { got, done: true } : { got } }, WEEKS_KEPT) };
  if (finished) {
    next.weeksDone++;
    next.pence += WEEK_PAY[1];
  }
  return { next, finished };
}
export const weekGot = (b: OrdersBook, day: number): number => Math.min(b.weeks[weekOf(day)]?.got.length ?? 0, weeklyFor(weekOf(day)).need);

/** The Section's attendance register: it only ever forgives. */
export function attendance(b: OrdersBook, day: number): string | undefined {
  if (b.first === undefined || !b.attended) return undefined;
  const span = Math.max(1, day - b.first + 1);
  const away = Math.max(0, span - b.attended);
  const n = `Present on ${b.attended === 1 ? 'one day' : `${b.attended} days`}`;
  return away === 0 ? `${n}. No absences. The Committee suspects an error.` : `${n}. ${away === 1 ? 'One day' : `${away} days`} of leave, granted retrospectively.`;
}
