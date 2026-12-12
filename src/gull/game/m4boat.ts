/**
 * S-197 and her berth at Sandquay: where everything is, in the boat's own terms (enclosure.ts `Frame`): `a` metres
 * along her from amidships towards the bow, `c` metres across to starboard, and heights in m ODN. The game (m4.ts) and
 * the drawing (view/m4props.ts) both read this file, so the boat a player sees is the boat the gull collides with.
 *
 * She lies at the outer berth of the marina at Sandquay, bow downstream (south), starboard side to a timber fuel jetty
 * that the stores come along. Her casing is level with the jetty. Inside, about 44 m of her from the galley to the
 * forward torpedo room is open to a gull: six compartments behind round hatches in the bulkheads, the deck plates two
 * metres and a half below the deckhead, and a run of pipes along the port side overhead, through every bulkhead.
 *
 * DOM-free.
 */
import { Frame, type EnclosurePlan, type Rect } from './enclosure';

/** The water at the start (m ODN): a quarter of an hour after a spring high water of 4.9 m above chart datum. */
export const M4_WATER = 2.26;
/** The deck plates, the deckhead, the casing (and the jetty, level with it) and the bridge's floor (m ODN). */
export const FLOOR = M4_WATER - 0.8;
export const CEIL = FLOOR + 2.6;
export const DECK = FLOOR + 2.9;
export const BRIDGE = DECK + 2.6;
/** Half her width inside (m), and her length overall, bow to stern. */
export const INSIDE = 1.6;
export const LENGTH = 67;

/** Amidships at (−222, 1169.5), bow to the south. */
export const FRAME = new Frame(-222, 1169.5, Math.PI);

export const COMPARTMENTS = [
  { id: 'galley', name: 'the galley', a0: -20, a1: -14 },
  { id: 'control', name: 'the control room', a0: -14, a1: -6 },
  { id: 'wireless', name: 'the wireless office', a0: -6, a1: -2 },
  { id: 'wardroom', name: 'the wardroom', a0: -2, a1: 4 },
  { id: 'crew', name: 'the crew space', a0: 4, a1: 12 },
  { id: 'torpedo', name: 'the forward torpedo room', a0: 12, a1: 24 },
] as const;
export type CompartmentId = (typeof COMPARTMENTS)[number]['id'];

/** The forward loading hatch (the stores go down it, by a ramp of crates and planks) and the conning tower's shaft. */
export const HATCH: Rect = { a0: 17.4, a1: 19.8, c0: -0.75, c1: 0.75 };
export const SHAFT: Rect = { a0: -11.4, a1: -10.0, c0: -0.7, c1: 0.7 };
/** The pipe run overhead, along the port side of the passage: from bow to galley, through every bulkhead. */
export const PIPES = { a0: -19.9, a1: 23.9, c0: -1.2, c1: -0.55, bottom: FLOOR + 1.75, top: FLOOR + 1.9 };
/** The wireless office's partition, to port of the passage, and its door. */
export const PARTITION = { c: -0.5, door0: -4.6, door1: -3.6 };

export const PLAN: EnclosurePlan = {
  frame: FRAME,
  compartments: COMPARTMENTS.map((k) => ({ ...k })),
  halfWidth: INSIDE,
  wall: 0.15,
  bottom: FLOOR - 1.2,
  floor: FLOOR,
  ceiling: CEIL,
  roof: DECK,
  hatches: [HATCH, SHAFT],
  door: { c0: -0.45, c1: 0.45, sill: 0.3, lintel: 1.55 },
  gaps: [{ c0: PIPES.c0 - 0.05, c1: PIPES.c1 + 0.05, from: PIPES.bottom - FLOOR }],
};

/** A thing inside to stand on or bump into: a0..a1 along, c0..c1 across, from `h0` (default the floor) to `top`. */
export interface Fitting extends Rect {
  id: string;
  top: number;
  h0?: number;
}

/** The ramp of planks and crates up to the loading hatch: eight steps, the last level with the casing. */
export const RAMP: Fitting[] = Array.from({ length: 8 }, (_, k) => ({ id: `ramp${k}`, a0: HATCH.a0 + 0.3 * k, a1: HATCH.a1, c0: HATCH.c0, c1: HATCH.c1, top: FLOOR + 0.36 * (k + 1) }));

/** Everything else inside a gull can stand on. None of it is deck plate: all of it is quiet underfoot. */
export const FITTINGS: Fitting[] = [
  { id: 'pipes', ...PIPES, top: PIPES.top, h0: PIPES.bottom },
  // The forward torpedo room: the stores stowed so far, and tube three's door open on the potatoes.
  { id: 'stowed', a0: 20.3, a1: 21.7, c0: -1.6, c1: -0.5, top: FLOOR + 1.0 },
  { id: 'tube3', a0: 23.3, a1: 24, c0: -0.95, c1: -0.15, top: FLOOR + 0.55 },
  // The crew space: two hammocks to starboard (men asleep in the others) and the mess table to port.
  { id: 'hammock', a0: 8.6, a1: 10.6, c0: 0.85, c1: 1.55, top: FLOOR + 1.3, h0: FLOOR + 1.2 },
  { id: 'hammock2', a0: 5, a1: 7, c0: 0.85, c1: 1.55, top: FLOOR + 1.3, h0: FLOOR + 1.2 },
  { id: 'messTable', a0: 7.4, a1: 9.4, c0: -1.5, c1: -0.7, top: FLOOR + 0.75 },
  // The wardroom's bench, and its only cushion (the dog is on it).
  { id: 'bench', a0: -1.4, a1: 1.4, c0: -1.6, c1: -0.95, top: FLOOR + 0.45 },
  // The wireless office: the operator's desk and his set, the table with the cipher machine on it.
  { id: 'desk', a0: -3.6, a1: -2.2, c0: -1.6, c1: -1.0, top: FLOOR + 0.75 },
  { id: 'set', a0: -3.5, a1: -2.3, c0: -1.6, c1: -1.4, top: FLOOR + 1.4 },
  { id: 'cipherTable', a0: -5.8, a1: -4.8, c0: -1.6, c1: -0.95, top: FLOOR + 0.75 },
  { id: 'machine', a0: -5.5, a1: -5.1, c0: -1.45, c1: -1.1, top: FLOOR + 0.95 },
  // The control room's chart table; the galley's counter (the samovar on it) and its stove.
  { id: 'chart', a0: -13.6, a1: -12.4, c0: -1.6, c1: -0.9, top: FLOOR + 0.9 },
  { id: 'counter', a0: -19.2, a1: -15.6, c0: -1.6, c1: -0.95, top: FLOOR + 0.9 },
  { id: 'stove', a0: -19, a1: -17, c0: 0.95, c1: 1.6, top: FLOOR + 0.95 },
];

/** Named places inside and on the boat (a, c), with a height where one is needed. */
export const SPOT = {
  hatch: { a: 18.6, c: 0 },
  /** Where the stores are taken in at the casing (the gangplank's end), and where the casing watch stands at the hatch. */
  plankEnd: { a: 13.8, c: 1.3 },
  hatchSide: { a: 18.6, c: 1.25 },
  rampFoot: { a: 16.5, c: 0.2 },
  tubes: { a: 22.4, c: 0.95 },
  tubes2: { a: 22.4, c: -0.1 },
  potato: { a: 23.62, c: -0.55, h: FLOOR + 0.57 },
  onions: { a: 23.62, c: 0.55 },
  stencilSmoking: { a: 1.0, c: 1.6 },
  stencilEscape: { a: 21, c: 1.6 },
  cushion: { a: 0, c: -1.27 },
  valves: { a: 1.2, c: 1.15 },
  wardroomDoor: { a: -1.4, c: 0.2 },
  set: { a: -2.95, c: -0.82 },
  officeDoor: { a: -4.1, c: -0.25 },
  wheel: { a: -5.3, c: -1.27, h: FLOOR + 0.97 },
  // (middles) At the after end of his desk, 0.7 m from his head: a drop from the pipe over it misses him (was a -2.55).
  log: { a: -2.38, c: -1.3, h: FLOOR + 0.77 },
  periscope: { a: -8, c: 0.35 },
  captain: { a: -8.7, c: -0.35 },
  chartTable: { a: -12.6, c: -0.55 },
  helm: { a: -13.2, c: 1.0 },
  ladder: { a: -10.7, c: 0 },
  lever: { a: -12.9, c: 1.5, h: FLOOR + 1.25 },
  gauge: { a: -9.6, c: 1.05 },
  stove: { a: -18, c: 0.55 },
  samovar: { a: -17.3, c: -1.27, h: FLOOR + 0.9 },
  crust: { a: -18.5, c: -1.3, h: FLOOR + 0.91 },
  galleyMid: { a: -17, c: 0.1 },
  bridge: { a: -9.0, c: 0 },
  bridgeRail: { a: -6.35, c: 0.45 },
  bow: { a: 31.5, c: 0 },
};

/** The bridge's coaming: the conning tower from a0 to a1 along, half its width across. */
export const TOWER = { a0: -14, a1: -6, half: 1.35 };

/** The timber fuel jetty she lies against (in her frame: to starboard), and the plank from it to her casing. */
export const JETTY = { a0: -30.5, a1: 29.5, c0: 5.5, c1: 11.5, top: DECK };
export const PLANK = { a0: 13.2, a1: 14.4, c0: 1.75, c1: 5.5 };
/** The short bridge from the marina's finger pontoon to the jetty (in the town's terms: the pontoon's end and the jetty's edge). */
export const LINK = { from: { e: -235.9, n: 1165.6 }, to: { e: -233.5, n: 1165.6 } };
/** The stores on the jetty, the lamp on its edge, and where the chain of six stands to pass them. */
export const STORES = { a: -24, c: 8.5 };
export const LAMP = { a: 9.5, c: 10.9 };
export const CHAIN = [-19.5, -12.5, -5.5, 1.5, 8, 13.4].map((a, i) => ({ a, c: i === 5 ? 6.1 : 8.0 }));

/** The pieces of her hull outside the rooms, as solids: bow and stern, the sides, the casing, the tower, the gun. */
export function hullPieces(): { a0: number; a1: number; c0: number; c1: number; h0: number; h1: number; tag: string }[] {
  const W = M4_WATER;
  const w = INSIDE + 0.15;
  const out = [
    // Amidships, outside the pressure hull's walls: the saddle tanks, stepping down to the water.
    { a0: -28, a1: 30, c0: w, c1: 2.45, h0: W - 2.5, h1: DECK - 0.05, tag: 'hull' },
    { a0: -28, a1: 30, c0: -2.45, c1: -w, h0: W - 2.5, h1: DECK - 0.05, tag: 'hull' },
    { a0: -26, a1: 28, c0: 2.45, c1: 3.1, h0: W - 2.2, h1: W + 0.9, tag: 'hull' },
    { a0: -26, a1: 28, c0: -3.1, c1: -2.45, h0: W - 2.2, h1: W + 0.9, tag: 'hull' },
    // Forward of the torpedo room and aft of the galley: solid, up to the casing.
    { a0: 24.15, a1: 30, c0: -w, c1: w, h0: W - 2.5, h1: DECK, tag: 'hull' },
    { a0: 30, a1: 33.5, c0: -1.1, c1: 1.1, h0: W - 2, h1: DECK - 0.25, tag: 'bow' },
    { a0: -28, a1: -20.15, c0: -w, c1: w, h0: W - 2.5, h1: DECK, tag: 'hull' },
    { a0: -33.5, a1: -28, c0: -1.2, c1: 1.2, h0: W - 2, h1: DECK - 0.35, tag: 'stern' },
    // The conning tower, round its shaft, up to the bridge's floor; the coaming round the bridge.
    { a0: TOWER.a0, a1: SHAFT.a0, c0: -TOWER.half, c1: TOWER.half, h0: DECK, h1: BRIDGE, tag: 'tower' },
    { a0: SHAFT.a1, a1: TOWER.a1, c0: -TOWER.half, c1: TOWER.half, h0: DECK, h1: BRIDGE, tag: 'tower' },
    { a0: SHAFT.a0, a1: SHAFT.a1, c0: -TOWER.half, c1: SHAFT.c0, h0: DECK, h1: BRIDGE, tag: 'tower' },
    { a0: SHAFT.a0, a1: SHAFT.a1, c0: SHAFT.c1, c1: TOWER.half, h0: DECK, h1: BRIDGE, tag: 'tower' },
    { a0: TOWER.a0, a1: TOWER.a1, c0: -TOWER.half - 0.08, c1: -TOWER.half, h0: BRIDGE, h1: BRIDGE + 1.05, tag: 'coaming' },
    { a0: TOWER.a0, a1: TOWER.a1, c0: TOWER.half, c1: TOWER.half + 0.08, h0: BRIDGE, h1: BRIDGE + 1.05, tag: 'coaming' },
    { a0: TOWER.a1, a1: TOWER.a1 + 0.08, c0: -TOWER.half, c1: TOWER.half, h0: BRIDGE, h1: BRIDGE + 1.05, tag: 'coaming' },
    // The deck gun, forward of the tower.
    { a0: -3.4, a1: -2.6, c0: -0.4, c1: 0.4, h0: DECK, h1: DECK + 1.15, tag: 'gun' },
  ];
  return out;
}
