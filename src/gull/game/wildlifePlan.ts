import { GROUND } from './wildlifeGround';

/**
 * Where the wildlife of the Dart is (agent fauna, O-113): the haunts, by hand, each a place of the real town with a
 * footing to find there, and what each species does (`TRAITS`). Research: docs/1967/wildlife.md.
 *
 * Every haunt has its own random stream, seeded by its place and its species, so that a change to one moves nobody
 * else. Nothing here is drawn, and nothing but the grazing beasts is solid.
 */

/**
 * What a haunt's spots stand on: a `roof` (the highest of a few tries: a ridge, a stack), the open `ground`, a `ledge`
 * (a wall, a sill, a lean-to: half a metre to four over what is beside it), the `mud` the tide has left, a `mark` (the
 * top of something afloat or a post in the water, however narrow), a `deck` (the top of something afloat for a cat's
 * length each way: a ship's deck, a turret's roof), the `water` or the `air`.
 */
export type Footing = 'roof' | 'ground' | 'ledge' | 'mud' | 'mark' | 'deck' | 'water' | 'air';
/** The hours a haunt is kept: while it is light (if not said); at the ends of the day and after it; or always. */
export type Hours = 'light' | 'dusk' | 'any';

export interface Haunt {
  species: string;
  e: number;
  n: number;
  /** Its spots lie within this of (e, n) (m); for what goes round in the air, the size of the round. */
  r: number;
  count: number;
  on: Footing;
  hours?: Hours;
  /** On the wing: the height over the ground or the water, and whether that is a height above datum. */
  up?: number;
  odn?: boolean;
  /**
   * The bare ground about a haunt that stands on something: its height at (e, n) and its slope to the east and to the
   * north (tests/gull/wildlifeGround.test.ts fits it): what is a roof, a wall or a lawn is told by it, in the game and in the
   * tests alike.
   */
  g?: readonly [number, number, number];
  /** Free flight only (the files have their own gulls). */
  free?: boolean;
}

/** How a species spends its day (src/gull/game/wildlifeHabits.ts). */
export type Habit = 'perch' | 'wheel' | 'swim' | 'graze' | 'bolt' | 'cat';

export interface Trait {
  habit: Habit;
  /** A gull on the wing puts it up within this (m), and a gull on its feet within `shy` (m). */
  flush: number;
  shy: number;
  /** On the wing, or running, or swimming hard (m/s). */
  speed: number;
  /** At one spot between moves (s). */
  stay: readonly [number, number];
  /** Pottering about its spot: how far (m), how fast (m/s). Nought: it stands where it is. */
  roam?: number;
  walk?: number;
  /** What it is doing while it stands ('perched' if not said). */
  idle?: string;
  /** On the wing: how much of the time it beats its wings (0 glides). */
  beat?: number;
  /** In the water: dives, for how long, and how long it is up between (s). */
  dive?: readonly [number, number];
  surface?: readonly [number, number];
  /** The gannet: seconds between its dives from the air. */
  plunge?: readonly [number, number];
  /** A grazing beast's shape: length, width, height (m). It is solid. */
  solid?: readonly [number, number, number];
  /** The hedgehog rolls up and stays; everything else that bolts goes to ground. */
  curls?: boolean;
}

const bird = (flush: number, shy: number, speed: number, stay: readonly [number, number], roam = 0, walk = 0.35, more: Partial<Trait> = {}): Trait => ({ habit: 'perch', flush, shy, speed, stay, roam, walk, beat: 1, ...more });
const wing = (speed: number, beat: number, more: Partial<Trait> = {}): Trait => ({ habit: 'wheel', flush: 5, shy: 0, speed, stay: [8, 20], beat, ...more });
const swim = (speed: number, flush: number, more: Partial<Trait> = {}): Trait => ({ habit: 'swim', flush, shy: flush, speed, stay: [6, 20], ...more });
const cat: Trait = { habit: 'cat', flush: 2.5, shy: 8, speed: 5.5, stay: [25, 70], roam: 5, walk: 0.8 };

export const TRAITS: Readonly<Record<string, Trait>> = {
  'herring-gull': bird(3, 1, 9, [40, 120], 1.2, 0.4),
  'great-black-backed-gull': bird(2.5, 1.2, 9, [80, 200], 0.6, 0.35),
  'lesser-black-backed-gull': bird(4, 1.2, 9, [40, 120], 1.2, 0.4),
  'black-headed-gull': bird(5, 1.8, 8, [20, 60], 1.2, 0.4),
  pigeon: bird(5, 1.8, 11, [30, 90], 1.6, 0.35),
  jackdaw: bird(6, 3, 10, [15, 50], 1.2, 0.5),
  'house-sparrow': bird(6, 3, 8, [6, 22], 0.9, 0.7),
  starling: bird(6, 3, 11, [12, 40], 2.2, 0.6),
  swift: wing(13, 0.55),
  swallow: wing(9, 0.5),
  'house-martin': wing(8, 0.5),
  blackbird: bird(7, 5, 8, [20, 60], 2.5, 0.9),
  robin: bird(6, 3.5, 6, [8, 30], 0.8, 0.9),
  cormorant: bird(10, 7, 11, [90, 240], 0, 0, { idle: 'drying' }),
  shag: bird(9, 6, 11, [90, 240]),
  'grey-heron': bird(15, 13, 8, [90, 240], 3, 0.18),
  'mute-swan': swim(0.55, 2.2),
  mallard: swim(0.4, 2.6),
  oystercatcher: bird(14, 10, 12, [25, 80], 4, 0.5),
  'rock-pipit': bird(7, 4, 7, [6, 25], 1.2, 0.8),
  gannet: wing(14, 0.3, { plunge: [14, 34] }),
  buzzard: wing(9, 0.04),
  kestrel: bird(12, 12, 9, [12, 30], 0, 0, { idle: 'hovering' }),
  rook: bird(9, 6, 10, [25, 80], 4, 0.4),
  'carrion-crow': bird(9, 6, 10, [25, 80], 3, 0.45),
  'cat-tabby': cat,
  'cat-black': cat,
  'cat-ginger': cat,
  'cat-black-white': cat,
  'cat-tortoiseshell': cat,
  'cat-station': cat,
  'cat-dolphin': cat,
  'cat-ship': cat,
  'south-devon-cattle': { habit: 'graze', flush: 0, shy: 0, speed: 0.4, stay: [20, 70], roam: 4, walk: 0.35, solid: [2.3, 0.62, 1.38] },
  sheep: { habit: 'graze', flush: 0, shy: 3, speed: 1.1, stay: [12, 50], roam: 4, walk: 0.3, solid: [1.15, 0.42, 0.78] },
  horse: { habit: 'graze', flush: 0, shy: 0, speed: 0.6, stay: [30, 90], roam: 6, walk: 0.5, solid: [2.2, 0.5, 1.5] },
  rabbit: { habit: 'bolt', flush: 12, shy: 9, speed: 7, stay: [6, 20], roam: 3, walk: 0.6 },
  'shore-crab': { habit: 'bolt', flush: 2.5, shy: 1.6, speed: 1.1, stay: [5, 16], roam: 1.2, walk: 0.25 },
  'grey-mullet': swim(0.35, 3, { dive: [6, 14], surface: [25, 60] }),
  mackerel: swim(1.6, 3, { dive: [8, 20], surface: [12, 25] }),
  kingfisher: bird(12, 10, 12, [30, 80]),
  peregrine: bird(12, 10, 17, [60, 160]),
  'grey-seal': swim(0.25, 14, { dive: [18, 40], surface: [25, 60] }),
  porpoise: swim(1.7, 0, { dive: [3, 5], surface: [1.3, 1.5] }),
  otter: swim(0.8, 10, { dive: [6, 16], surface: [10, 25] }),
  'cirl-bunting': bird(8, 6, 7, [25, 70]),
  'barn-owl': wing(4.5, 0.5),
  fox: { habit: 'bolt', flush: 11, shy: 9, speed: 8, stay: [8, 25], roam: 9, walk: 1.5 },
  hedgehog: { habit: 'bolt', flush: 1.5, shy: 2.2, speed: 0.3, stay: [4, 12], roam: 3, walk: 0.12, curls: true },
  'greater-horseshoe-bat': wing(6, 0.9),
};

const h = (species: string, e: number, n: number, r: number, count: number, on: Footing, more: Partial<Haunt> = {}): Haunt => ({ species, e, n, r, count, on, g: GROUND[`${e},${n}`], ...more });

/** The haunts of what is always about. */
export const HAUNTS: readonly Haunt[] = [
  // ---- the town
  h('pigeon', -334, 432, 12, 6, 'ground'),
  h('pigeon', -480, 398, 9, 5, 'ground'),
  h('pigeon', -375, 392, 12, 4, 'roof'),
  h('pigeon', 20, 58, 14, 4, 'roof'),
  h('pigeon', -314, 474, 10, 5, 'ground'),
  h('jackdaw', -430, 352, 14, 5, 'roof'),
  h('jackdaw', -640, 1012, 24, 6, 'roof'),
  h('jackdaw', 134, 58, 26, 4, 'roof'),
  h('house-sparrow', -331, 78, 9, 6, 'roof'),
  h('house-sparrow', -345, 446, 7, 6, 'ground'),
  h('house-sparrow', 62, 34, 10, 5, 'roof'),
  h('house-sparrow', -470, 430, 10, 5, 'roof'),
  h('starling', -318, 458, 9, 7, 'ground'),
  h('starling', -520, 330, 14, 5, 'roof'),
  h('swift', -411, 346, 34, 9, 'air', { up: 40, odn: true }),
  h('swift', 110, 40, 26, 6, 'air', { up: 52, odn: true }),
  h('swallow', -262, 150, 24, 5, 'air', { up: 1.6 }),
  h('swallow', -640, 1460, 30, 4, 'air', { up: 1.4 }),
  h('swallow', -40, 20, 24, 3, 'air', { up: 1.6 }),
  h('house-martin', -312, 60, 16, 6, 'air', { up: 15, odn: true }),
  h('house-martin', 20, 74, 16, 5, 'air', { up: 17, odn: true }),
  h('blackbird', -324, 480, 8, 1, 'ground', { hours: 'any' }),
  h('blackbird', -437, 338, 6, 1, 'ground', { hours: 'any' }),
  h('blackbird', -445, 80, 14, 1, 'ledge', { hours: 'any' }),
  h('blackbird', 150, 20, 16, 1, 'ledge', { hours: 'any' }),
  h('robin', -430, 330, 7, 1, 'ledge'),
  h('robin', -470, 110, 14, 1, 'ledge'),
  h('robin', 480, -640, 12, 1, 'ledge'),
  h('robin', 160, 90, 14, 1, 'ledge'),
  // ---- the river and the shore
  h('cormorant', -192, 1176, 26, 3, 'mark'),
  h('cormorant', -96, 530, 24, 2, 'mark'),
  h('cormorant', -760, 1405, 16, 2, 'mark'),
  h('shag', 562, -716, 24, 3, 'mud'),
  h('grey-heron', -1040, 1420, 60, 2, 'mud'),
  h('grey-heron', 200, 480, 50, 1, 'mud'),
  h('grey-heron', -480, 1420, 70, 1, 'mud'),
  h('mute-swan', -318, 392, 16, 2, 'water'),
  h('mute-swan', -860, 1440, 50, 4, 'water'),
  h('mute-swan', 180, 440, 40, 2, 'water'),
  h('mallard', -314, 382, 14, 5, 'water'),
  h('mallard', -720, 1450, 40, 5, 'water'),
  h('mallard', 215, 432, 30, 4, 'water'),
  h('oystercatcher', -560, 1400, 60, 4, 'mud'),
  h('oystercatcher', 200, 492, 40, 3, 'mud'),
  h('rock-pipit', -280, -14, 14, 2, 'roof'),
  h('rock-pipit', 556, -690, 16, 2, 'ledge'),
  h('gannet', 800, -1040, 70, 5, 'air', { up: 24 }),
  h('gannet', 980, -900, 60, 3, 'air', { up: 28 }),
  h('mackerel', 820, -1010, 60, 2, 'water'),
  h('mackerel', 640, -800, 40, 1, 'water'),
  h('grey-mullet', -300, 398, 10, 1, 'water'),
  h('grey-mullet', -250, 480, 14, 1, 'water'),
  h('grey-mullet', 10, 90, 22, 1, 'water'),
  h('shore-crab', 196, 488, 20, 3, 'mud', { hours: 'any' }),
  h('shore-crab', -258, 950, 14, 3, 'mud', { hours: 'any' }),
  h('shore-crab', 552, -714, 16, 2, 'mud', { hours: 'any' }),
  // ---- the hills
  h('buzzard', -900, 40, 70, 2, 'air', { up: 60 }),
  h('buzzard', 420, 60, 60, 1, 'air', { up: 60 }),
  h('buzzard', -1500, 700, 80, 2, 'air', { up: 60 }),
  h('kestrel', 560, -20, 60, 1, 'air', { up: 16 }),
  h('kestrel', -1250, 420, 70, 1, 'air', { up: 16 }),
  h('kestrel', 420, -700, 60, 1, 'air', { up: 18 }),
  h('rook', -715, 1185, 30, 7, 'ground'),
  h('rook', -1350, 640, 50, 6, 'ground'),
  h('carrion-crow', 380, 600, 60, 2, 'ground'),
  h('carrion-crow', -560, 1398, 40, 2, 'mud'),
  h('carrion-crow', -1040, 130, 40, 2, 'ground'),
  h('rabbit', -720, 1230, 30, 5, 'ground', { hours: 'any' }),
  h('rabbit', 480, -40, 40, 4, 'ground', { hours: 'any' }),
  h('rabbit', 330, -760, 40, 4, 'ground', { hours: 'any' }),
  h('horse', -1180, 520, 40, 2, 'ground', { hours: 'any' }),
  // ---- the cats
  h('cat-tabby', -298, 36, 4, 1, 'ground', { hours: 'any' }),
  h('cat-tabby', 86, 40, 10, 1, 'ledge', { hours: 'any' }),
  h('cat-black', -440, 316, 12, 1, 'ledge', { hours: 'any' }),
  h('cat-black', -560, 330, 14, 1, 'ledge', { hours: 'any' }),
  h('cat-ginger', -345, 128, 16, 1, 'ledge', { hours: 'any' }),
  h('cat-ginger', -486, 402, 8, 1, 'ground', { hours: 'any' }),
  h('cat-black-white', -345, 432, 8, 1, 'ground', { hours: 'any' }),
  h('cat-black-white', 120, 20, 14, 1, 'ledge', { hours: 'any' }),
  h('cat-tortoiseshell', -410, 210, 14, 1, 'ledge', { hours: 'any' }),
  h('cat-tortoiseshell', -512, 474, 20, 1, 'ledge', { hours: 'any' }),
  // ---- the other gulls of a free flight (a file has its own: ambient.ts)
  h('great-black-backed-gull', -411, 346, 5, 1, 'roof', { free: true }),
  h('great-black-backed-gull', 930, -1000, 60, 1, 'mark', { free: true }),
  h('herring-gull', -285, 380, 24, 4, 'roof', { free: true }),
  h('herring-gull', -390, 420, 20, 3, 'roof', { free: true }),
  h('herring-gull', -335, 90, 16, 3, 'roof', { free: true }),
  h('herring-gull', 40, 60, 24, 4, 'roof', { free: true }),
  h('herring-gull', -300, 960, 30, 3, 'roof', { free: true }),
  h('herring-gull', -640, 1000, 40, 3, 'roof', { free: true }),
  h('herring-gull', 541, -686, 18, 3, 'roof', { free: true }),
  h('lesser-black-backed-gull', -306, 1160, 24, 2, 'roof', { free: true }),
  h('lesser-black-backed-gull', -440, 440, 24, 1, 'roof', { free: true }),
  h('black-headed-gull', -560, 1405, 50, 4, 'mud', { free: true }),
  h('black-headed-gull', 160, 470, 40, 3, 'mud', { free: true }),
];

/** What is worth a badge: a species, how often a sitting has it (0 to 1), and the haunts, of which it keeps one. */
export interface Rare {
  species: string;
  odds: number;
  at: readonly Haunt[];
}

export const RARE: readonly Rare[] = [
  { species: 'cat-station', odds: 0.85, at: [h('cat-station', 30, 96, 7, 1, 'ground', { hours: 'any' })] },
  { species: 'cat-dolphin', odds: 0.85, at: [h('cat-dolphin', -473, 452, 9, 1, 'ground', { hours: 'any' })] },
  { species: 'cat-ship', odds: 0.85, at: [h('cat-ship', 890, -943, 12, 1, 'deck', { hours: 'any' })] },
  { species: 'kingfisher', odds: 0.5, at: [h('kingfisher', -1075, 1385, 30, 1, 'mud', { hours: 'light' }), h('kingfisher', -470, 1385, 40, 1, 'mud', { hours: 'light' })] },
  { species: 'peregrine', odds: 0.45, at: [h('peregrine', -640, 1001, 6, 1, 'roof', { hours: 'light' }), h('peregrine', 531, -635, 8, 1, 'roof', { hours: 'light' })] },
  { species: 'grey-seal', odds: 0.55, at: [h('grey-seal', 610, -760, 50, 1, 'water', { hours: 'any' }), h('grey-seal', 380, -470, 40, 1, 'water', { hours: 'any' })] },
  { species: 'porpoise', odds: 0.4, at: [h('porpoise', 760, -940, 90, 2, 'water', { hours: 'any' })] },
  { species: 'otter', odds: 0.35, at: [h('otter', -1450, 1300, 50, 1, 'water', { hours: 'any' }), h('otter', -960, 1470, 50, 1, 'water', { hours: 'any' })] },
  { species: 'cirl-bunting', odds: 0.45, at: [h('cirl-bunting', 470, -10, 30, 1, 'ground', { hours: 'light' }), h('cirl-bunting', -1240, 330, 40, 1, 'ground', { hours: 'light' })] },
  { species: 'barn-owl', odds: 0.4, at: [h('barn-owl', 480, 10, 45, 1, 'air', { up: 4, hours: 'any' }), h('barn-owl', -1180, 480, 45, 1, 'air', { up: 4, hours: 'any' })] },
  { species: 'fox', odds: 0.4, at: [h('fox', -720, 1210, 30, 1, 'ground', { hours: 'any' }), h('fox', 470, 20, 40, 1, 'ground', { hours: 'any' })] },
  { species: 'hedgehog', odds: 0.4, at: [h('hedgehog', -326, 486, 9, 1, 'ground', { hours: 'any' }), h('hedgehog', -436, 334, 8, 1, 'ground', { hours: 'any' })] },
  { species: 'greater-horseshoe-bat', odds: 0.75, at: [h('greater-horseshoe-bat', 520, -655, 22, 3, 'air', { up: 26, odn: true, hours: 'dusk' }), h('greater-horseshoe-bat', -900, 1440, 30, 3, 'air', { up: 4, hours: 'dusk' })] },
];

/** The light each file is played in (its clock: MissionConditions): the day, its ends, or after sunset. */
export type Light = 'day' | 'low' | 'dark';
export interface Policy {
  light: Light;
  /** A cat may stalk the gull. Everywhere it keeps CAT_CLEAR_M from a file's own points. */
  cats: boolean;
}
export const WILDLIFE_POLICY: Readonly<Record<string, Policy>> = {
  m1: { light: 'day', cats: true },
  m2: { light: 'day', cats: true },
  m3: { light: 'day', cats: true },
  m4: { light: 'low', cats: true },
  m5: { light: 'low', cats: true },
  m6: { light: 'dark', cats: true },
  m7: { light: 'day', cats: true },
  m8: { light: 'day', cats: true },
  m9: { light: 'low', cats: false },
  free: { light: 'day', cats: true },
  // (qualify) The exercise after File 2 is all on the water.
  q1: { light: 'day', cats: false },
};

/** Is a haunt kept in this light? */
export function keeps(hours: Hours | undefined, light: Light): boolean {
  if (hours === 'any') return true;
  return hours === 'dusk' ? light !== 'day' : light !== 'dark';
}

/** Nothing of ours is stood within this of a file's own things (m), and no cat springs within this of them. */
export const KEEP_OFF_M = 6;
export const CAT_CLEAR_M = 25;
/** In free flight, whose only things are its stations. */
export const KEEP_OFF_FREE_M = 3;
