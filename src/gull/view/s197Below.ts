/**
 * (interiors, O-131) S-197 below decks: her paint, her light and what her crew have left about. The rooms' plan, their
 * fittings and everything the game knows are m4boat.ts's, unchanged; the big things (pipes, bulkheads, the set, the
 * range) are drawn in m4props.ts. Here is what makes six compartments six places:
 *
 *  - **Light.** One even row of bulbs lit her from end to end. Now each compartment has its own (`LAMPS`), and each lamp
 *    stands over what matters: the evening down the loading hatch on the crates, a caged lamp by the way aft, a blue
 *    night lamp over the hammocks and a shade over the mess table, amber in the wardroom, a gooseneck on the cipher
 *    machine and its wheel (the best light in the boat) with Golubev's desk lamp and the green of his dials beside it,
 *    the chart lamp, a red lamp over the lever, the evening again down the tower, and the range's fire. A round door
 *    lets the next room's light through, so the way on is the lit way. Worked out once (roomlight.ts).
 *  - **Paint.** Steel plates with seams, rivets, chips and rust, a chequered deck worn bright down the middle, smoked
 *    cork overhead, oak, oilcloth and leather (roomPaint.ts), in the free three-quarters of the inside's sheet.
 *  - **Things** (`leaveThings`): drawing only, small, on tables and against walls, off the gull's road on the pipes, the
 *    passage, the men's places and every perch.
 */
import * as THREE from 'three';
import { BRIDGE, CEIL, COMPARTMENTS, DECK, FITTINGS, FLOOR, HATCH, INSIDE, M4_WATER, PIPES, SHAFT, SPOT, type CompartmentId } from '../game/m4boat';
import { letter, sagging, steps, type Atlas } from './art4';
import type { Mesher } from './props';
import { MEN_LIGHT } from './rig';
import { RoomLight, Shell, lightAlong, lightRoom, plainLight, type Box, type Lamp, type V } from './roomlight';
import { boards, chequerPlate, lagging, leather, lockerDoor, oilcloth, pixels, rgb, noise, mixRgb, steelWall, type RGB } from './roomPaint';

const Y = (h: number) => h - M4_WATER;
const w = INSIDE;
const fy = Y(FLOOR);
const cy = Y(CEIL);
const high = CEIL - FLOOR;
/** (oddments) The lockers along the crew space (m4props.ts), and how many pictures of a door they share. */
export const LOCKERS = 12;
export const LOCKER_DOORS = 4;
/** Which door's picture the k-th locker has: no two alike side by side. */
export const lockerDoorOf = (k: number): number => (k * 3 + (k >> 2) * 2) % LOCKER_DOORS;
/** A paint tile along her: two frames. */
const TILE = 2.4;
type P3 = readonly [number, number, number];
const P = (a: number, c: number, h: number): P3 => [c, Y(h), -a];
const fit = (id: string) => FITTINGS.find((f) => f.id === id)!;

// ------------------------------------------------------------------ paint

const CREAM = rgb(0xe6dcbc);
const GREEN = rgb(0xa9bda4);

/** The rooms' pictures, in the free part of a 2048 sheet (the first 1024 square is the jetty's, the signs' and the crates'). */
export function paintBelow(a: Atlas): void {
  const wall = (paint: RGB, dado: RGB) => steelWall({ paint, dado, long: TILE, high, dadoAt: 0.92, seams: [0, 1.2], ups: [1.42] });
  a.region('steelC', 1024, 0, 512, 555, wall(CREAM, rgb(0x5f6a62)));
  a.region('steelG', 1536, 0, 512, 555, wall(GREEN, rgb(0x4a5a50)));
  a.region('lagged', 1024, 556, 512, 683, lagging(TILE, 2 * w));
  a.region('chequer', 1536, 556, 512, 683, chequerPlate(TILE, 2 * w, undefined, 0.03));
  // (oddments) Four lockers' doors, dealt along the crew space (m4props.ts LOCKERS).
  for (let i = 0; i < LOCKER_DOORS; i++) a.region(`locker${i}`, 1032 + i * 172, 1250, 160, 262, lockerDoor([7, 12, 4, 19][i]!));
  // Each has a number of its own, on a plate: enamel, chipped round its two screws.
  a.region('lockerNos', 1032, 1520, LOCKERS * 40, 26, (c, W, H) => {
    c.fillStyle = '#d8d0b6';
    c.fillRect(0, 0, W, H);
    c.textAlign = 'center';
    for (let k = 0; k < LOCKERS; k++) {
      c.fillStyle = '#25282a';
      c.font = 'bold 21px "Arial Narrow", Arial, sans-serif';
      c.fillText(String(k + 1), k * 40 + 20, 20.5);
      c.fillStyle = '#6a4028';
      for (const x of [3, 36]) c.fillRect(k * 40 + x, 11, 2.5, 3.5);
      c.strokeStyle = '#4a4438';
      c.strokeRect(k * 40 + 0.5, 0.5, 39, H - 1);
    }
  });
  const bulk = (paint: RGB, dado: RGB) => steelWall({ paint, dado, long: 2 * w, high, dadoAt: 0.92, seams: [0.06, 2 * w - 0.06], ups: [2.05] });
  a.region('bulkC', 0, 1024, 512, 416, bulk(CREAM, rgb(0x5f6a62)));
  a.region('bulkG', 512, 1024, 512, 416, bulk(GREEN, rgb(0x4a5a50)));
  a.region('oak', 0, 1440, 256, 256, boards(rgb(0x8a6038), 5, 3));
  a.region('oakDark', 256, 1440, 256, 256, boards(rgb(0x5a3c24), 4, 17));
  a.region('hide', 512, 1440, 256, 256, leather(rgb(0x7a3022)));
  a.region('oilcloth', 768, 1440, 256, 128, oilcloth(rgb(0xb8443a), rgb(0xe8ddc4)));
  a.region('worktop', 768, 1568, 256, 128, (c, W, H) =>
    pixels(c, W, H, (u, v) => {
      const t = 0.8 + 0.2 * noise(u * 6, v * 4, 6, 4, 51) + 0.16 * (noise(u * 9, v * 240, 9, 240, 52) - 0.5);
      return mixRgb([172 * t, 174 * t, 172 * t], [96, 84, 66], 0.35 * Math.max(0, noise(u * 12, v * 7, 12, 7, 53) - 0.55) * 2);
    }),
  );
  // ---- small pictures, for the things
  a.region('draughts', 0, 1700, 128, 128, (c, W) => {
    c.fillStyle = '#4a2c18';
    c.fillRect(0, 0, W, W);
    const s = (W - 16) / 8;
    for (let i = 0; i < 64; i++) {
      c.fillStyle = (i + Math.floor(i / 8)) % 2 ? '#3a2114' : '#d9bd8c';
      c.fillRect(8 + (i % 8) * s, 8 + Math.floor(i / 8) * s, s, s);
    }
  });
  // A view of the river he cannot see from in here: hills, a white boat.
  a.region('view', 130, 1700, 160, 104, (c, W, H) => {
    c.fillStyle = '#f0ead8';
    c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 6, 0, H - 6);
    g.addColorStop(0, '#8fb7c9');
    g.addColorStop(0.45, '#e9dcb4');
    g.addColorStop(0.5, '#4f8396');
    g.addColorStop(1, '#2c5a72');
    c.fillStyle = g;
    c.fillRect(6, 6, W - 12, H - 12);
    c.fillStyle = '#4d6b3a';
    c.beginPath();
    c.moveTo(6, H * 0.52);
    c.quadraticCurveTo(W * 0.25, H * 0.2, W * 0.55, H * 0.52);
    c.fill();
    c.fillStyle = '#5f7d46';
    c.beginPath();
    c.moveTo(W * 0.45, H * 0.52);
    c.quadraticCurveTo(W * 0.75, H * 0.28, W - 6, H * 0.46);
    c.lineTo(W - 6, H * 0.52);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(W * 0.56, H * 0.74);
    c.lineTo(W * 0.61, H * 0.4);
    c.lineTo(W * 0.72, H * 0.7);
    c.fill();
    c.fillRect(W * 0.55, H * 0.74, W * 0.18, 4);
  });
  // Two people and a pram, black and white.
  a.region('snap', 292, 1700, 80, 104, (c, W, H) => {
    c.fillStyle = '#efe9da';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#9a958a';
    c.fillRect(6, 6, W - 12, H - 12);
    c.fillStyle = '#6a665e';
    c.fillRect(6, H * 0.68, W - 12, H * 0.32 - 6);
    for (const [x, y, k] of [[W * 0.36, H * 0.34, '#2a2824'], [W * 0.6, H * 0.4, '#d8d2c4']] as const) {
      c.fillStyle = k;
      c.fillRect(x - 9, y + 7, 18, H * 0.4);
      c.fillStyle = '#c9c0b0';
      c.beginPath();
      c.arc(x, y, 7, 0, 7);
      c.fill();
    }
    c.fillStyle = '#22201d';
    c.fillRect(W * 0.62, H * 0.66, 18, 11);
  });
  // The month, crossed off; and then, in another pencil, some more days added at the foot.
  a.region('month', 376, 1700, 104, 128, (c, W, H) => {
    c.fillStyle = '#ece4cc';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#a3261b';
    c.fillRect(0, 0, W, 22);
    c.strokeStyle = '#6a6152';
    c.lineWidth = 1;
    for (let i = 0; i < 35; i++) {
      const x = 7 + (i % 7) * 13;
      const y = 30 + Math.floor(i / 7) * 15;
      c.strokeRect(x, y, 12, 13);
      if (i < 30) {
        c.strokeStyle = '#27306a';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x + 2, y + 2);
        c.lineTo(x + 10, y + 11);
        c.moveTo(x + 10, y + 2);
        c.lineTo(x + 2, y + 11);
        c.stroke();
        c.strokeStyle = '#6a6152';
        c.lineWidth = 1;
      }
    }
    c.strokeStyle = '#a3261b';
    c.lineWidth = 2;
    for (let i = 0; i < 6; i++) c.strokeRect(7 + i * 13, 109, 11, 12);
  });
  // A crossword, a third done and one long word crossed out.
  a.region('cross', 484, 1700, 128, 128, (c, W, H) => {
    c.fillStyle = '#e6e0cf';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#55524a';
    for (let i = 0; i < 9; i++) c.fillRect(W * 0.72, 8 + i * 12, W * (0.12 + 0.1 * ((i * 7) % 3)), 3);
    const s = 9;
    for (let i = 0; i < 81; i++) {
      const [x, y] = [4 + (i % 9) * s, 8 + Math.floor(i / 9) * s];
      c.fillStyle = (i * 5 + Math.floor(i / 9) * 3) % 7 < 2 ? '#1d1c1a' : '#faf6ea';
      c.fillRect(x, y, s - 1, s - 1);
    }
    c.fillStyle = '#27306a';
    for (let i = 0; i < 6; i++) c.fillRect(7 + i * s, 47, 3, 4);
    c.strokeStyle = '#27306a';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(6, 30);
    c.lineTo(66, 28);
    c.stroke();
    for (let i = 0; i < 4; i++) c.fillRect(6, 98 + i * 7, 60 - 9 * i, 2);
  });
  // The stores list: a line for every crate, and a tick against each but the fish.
  a.region('list', 616, 1700, 96, 128, (c, W, H) => {
    c.fillStyle = '#efe8d2';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#3a3833';
    c.fillRect(20, 9, W - 40, 5);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = '#4a4740';
      c.fillRect(10, 24 + i * 11, 40 + ((i * 13) % 26), 3);
      c.strokeStyle = i === 6 ? '#a3261b' : '#27306a';
      c.lineWidth = 2.4;
      c.beginPath();
      if (i === 6) c.arc(W - 14, 25 + i * 11, 5, 0, 7);
      else {
        c.moveTo(W - 20, 24 + i * 11);
        c.lineTo(W - 16, 28 + i * 11);
        c.lineTo(W - 8, 19 + i * 11);
      }
      c.stroke();
    }
  });
  // Chalk on a green wall: crates counted in fives.
  a.region('tally', 716, 1700, 192, 96, (c, W, H) => {
    c.fillStyle = '#39433d';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(240,236,222,0.85)';
    c.lineWidth = 3;
    for (let g = 0; g < 7; g++) {
      const x = 14 + (g % 4) * 44;
      const y = 12 + Math.floor(g / 4) * 42;
      c.beginPath();
      for (let i = 0; i < (g === 6 ? 2 : 4); i++) {
        c.moveTo(x + i * 8, y + ((i * 3) % 4));
        c.lineTo(x + i * 8 + 1, y + 30);
      }
      if (g < 6) {
        c.moveTo(x - 5, y + 24);
        c.lineTo(x + 31, y + 5);
      }
      c.stroke();
    }
  });
  a.region('tea', 912, 1700, 96, 40, (c, W, H) => letter(c, W, H, 'ЧАЙ', '#8a2a20', '#f0e0b0', 'bold 26px Georgia, serif', { aspect: 0.2 / 0.085 }));
}

// ------------------------------------------------------------------ light

/** A bulb in its cage under the deckhead: where (a, c) and how far it hangs under it. */
export interface Fixture {
  a: number;
  c: number;
  h: number;
  kind: 'cage' | 'shade' | 'night' | 'neck' | 'red';
}
export const FIXTURES: readonly Fixture[] = [
  { a: 22.3, c: 0.75, h: CEIL - 0.15, kind: 'cage' },
  { a: 13.1, c: 0.55, h: CEIL - 0.15, kind: 'cage' },
  { a: 8.4, c: -1.32, h: FLOOR + 1.62, kind: 'shade' },
  { a: 5.1, c: 0.5, h: CEIL - 0.15, kind: 'night' },
  { a: 10.9, c: 0.5, h: CEIL - 0.15, kind: 'night' },
  { a: 0.9, c: 0.45, h: FLOOR + 2.12, kind: 'shade' },
  { a: -5.62, c: -1.42, h: FLOOR + 1.36, kind: 'neck' },
  { a: -3.55, c: -1.3, h: FLOOR + 1.52, kind: 'neck' },
  { a: -7.0, c: 0.6, h: CEIL - 0.15, kind: 'cage' },
  { a: -12.9, c: 1.46, h: FLOOR + 1.98, kind: 'red' },
  { a: -16.9, c: -1.38, h: FLOOR + 1.62, kind: 'shade' },
  { a: -14.7, c: 0.55, h: CEIL - 0.15, kind: 'cage' },
];

const AMBER: V = [1.0, 0.76, 0.45];
const TUNGSTEN: V = [1.0, 0.83, 0.58];
const EVENING: V = [0.88, 0.86, 0.92];
const by = (c: V, k: number): V => [c[0] * k, c[1] * k, c[2] * k];
const DOWN: V = [0, -1, 0];

/** Her lamps (the prop's frame). */
export function lampsBelow(): Lamp[] {
  const out: Lamp[] = [];
  const at = (a: number, c: number, h: number): V => [c, Y(h), -a];
  // The evening down the loading hatch, over its whole length, and down the tower's shaft.
  for (const a of [17.9, 18.6, 19.3]) for (const c of [-0.35, 0.35]) out.push({ at: at(a, c, CEIL + 0.38), colour: by(EVENING, 0.62), r: 1.9, reach: 6.5, dir: DOWN, from: 0.05, whole: 0.8 });
  for (const a of [-10.9, -10.5]) out.push({ at: at(a, 0, BRIDGE - 0.4), colour: by(EVENING, 2.0), r: 2.4, reach: 8, dir: DOWN, from: 0.5, whole: 0.97 });
  for (const f of FIXTURES) {
    const p = at(f.a, f.c, f.h);
    if (f.kind === 'cage') out.push({ at: [p[0], p[1] - 0.04, p[2]], colour: by(TUNGSTEN, 1.0), r: 1.25, reach: 5 });
    else if (f.kind === 'night') out.push({ at: [p[0], p[1] - 0.04, p[2]], colour: [0.1, 0.2, 0.46], r: 1.3, reach: 4.5 });
    else if (f.kind === 'red') out.push({ at: [p[0] - 0.05, p[1] - 0.03, p[2]], colour: [1.5, 0.2, 0.1], r: 0.7, reach: 3 });
  }
  const shade = (k: number, colour: V, r: number, whole = 0.62) => {
    const f = FIXTURES[k]!;
    const p = at(f.a, f.c, f.h);
    out.push({ at: [p[0], p[1] - 0.05, p[2]], colour, r, reach: 4.5, dir: DOWN, from: 0.12, whole });
    // What the pool throws back up.
    out.push({ at: [p[0], p[1] - 0.75, p[2]], colour: by(colour, 0.14), r: 0.9, reach: 2.6, soft: true });
  };
  shade(2, by(AMBER, 2.2), 0.95);
  shade(5, by(AMBER, 2.1), 1.3);
  shade(10, by(TUNGSTEN, 2.2), 1.0);
  // The wheel's lamp and Golubev's: goosenecks, turned at what they are for.
  out.push({ at: at(-5.6, -1.4, FLOOR + 1.33), colour: by(TUNGSTEN, 3.6), r: 0.55, reach: 3.4, dir: [0.12, -0.94, -0.32], from: 0.35, whole: 0.8 });
  out.push({ at: at(-5.3, -1.1, FLOOR + 1.1), colour: by(TUNGSTEN, 0.3), r: 0.7, reach: 2.4, soft: true });
  out.push({ at: at(-3.5, -1.28, FLOOR + 1.49), colour: by(TUNGSTEN, 1.9), r: 0.75, reach: 3.2, dir: [0.12, -0.84, -0.53], from: 0.3, whole: 0.8 });
  // His dials, and the light of them on whoever sits before them.
  out.push({ at: at(-2.9, -1.2, FLOOR + 1.12), colour: [0.09, 0.34, 0.16], r: 0.6, reach: 2.2, soft: true });
  // The chart's lamp, the strip over the gauge board, the range's fire.
  out.push({ at: at(-13.25, -1.38, FLOOR + 1.36), colour: by(TUNGSTEN, 2.4), r: 0.65, reach: 3, dir: [0.25, -0.9, -0.35], from: 0.2, whole: 0.75 });
  for (const a of [-9.2, -10.4, -11.6]) out.push({ at: at(a, 1.22, FLOOR + 2.28), colour: by(TUNGSTEN, 0.62), r: 0.7, reach: 2.4, dir: [0.35, -0.93, 0], from: 0.1, whole: 0.7 });
  for (const a of [-17.6, -18.5]) out.push({ at: at(a, 0.86, FLOOR + 0.42), colour: [1.15, 0.42, 0.1], r: 0.55, reach: 2.6, soft: true });
  return out;
}

/** The light that is everywhere in each compartment, before its corners are taken off it. */
const AMBIENT: Record<CompartmentId, V> = {
  torpedo: [0.2, 0.2, 0.205],
  crew: [0.125, 0.135, 0.17],
  wardroom: [0.24, 0.195, 0.14],
  wireless: [0.14, 0.165, 0.125],
  control: [0.175, 0.185, 0.18],
  galley: [0.23, 0.18, 0.125],
};
/** What the men below stand in, forward to aft, as rig.ts takes it (the compartments' own light, on a face at chest height). */
export function ambientBelow(a: number): V {
  const k = COMPARTMENTS.find((q) => a >= q.a0 && a < q.a1) ?? COMPARTMENTS[a < 0 ? 0 : COMPARTMENTS.length - 1]!;
  return AMBIENT[k.id];
}

const inRect = (r: { a0: number; a1: number; c0: number; c1: number }, a: number, c: number) => a > r.a0 && a < r.a1 && c > r.c0 && c < r.c1;
const HEADS = COMPARTMENTS.slice(1).map((k) => k.a0);

/** Whether her steel is between two points: her sides, her deckhead but for its two openings, and the bulkheads but for a round door and the pipes' gap. */
function steel(ax: number, ay: number, az: number, bx: number, by_: number, bz: number): boolean {
  if (Math.abs(bx) > w || by_ < fy || bz > 20 || bz < -24) return true;
  if (by_ > cy) {
    const t = (cy - ay) / (by_ - ay);
    const [x, a] = [ax + (bx - ax) * t, -(az + (bz - az) * t)];
    if (!inRect(HATCH, a, x) && !inRect(SHAFT, a, x)) return true;
    // The shaft goes on up: its sides.
    if (by_ > Y(DECK) && !inRect(SHAFT, -bz, bx)) return true;
  }
  for (const a of HEADS) {
    const z = -a;
    if (az === bz || (az - z) * (bz - z) >= 0) continue;
    const t = (z - az) / (bz - az);
    const x = ax + (bx - ax) * t;
    const y = ay + (by_ - ay) * t;
    const round = (x / 0.5) ** 2 + ((y - fy - 0.92) / 0.64) ** 2 < 1;
    const gap = x > PIPES.c0 - 0.05 && x < PIPES.c1 + 0.05 && y > Y(PIPES.bottom);
    if (!round && !gap) return true;
  }
  return false;
}

// ------------------------------------------------------------------ the shell

/** Her walls, deck, deckhead and bulkheads, and the tops of her tables, on their places in the light. */
export function layShell(ia: Atlas): Shell {
  const S = new Shell();
  const a0 = COMPARTMENTS[0]!.a0;
  const len = 44;
  const broad = (seed: number, k: number) => (s: number, t: number) => 1 - k + k * 2 * noise(s * 0.45 + seed, t * 0.8 + seed, 999, 999, seed);
  const along: V = [0, 0, -1];
  const deck = S.patch({ o: P(a0, -w, FLOOR), u: along, v: [1, 0, 0], lu: len, lv: 2 * w, n: [0, 1, 0], wear: broad(1, 0.16) });
  const head = S.patch({ o: P(a0, -w, CEIL), u: along, v: [1, 0, 0], lu: len, lv: 2 * w, n: [0, -1, 0], wear: broad(2, 0.12) });
  const port = S.patch({ o: P(a0, -w, FLOOR), u: along, v: [0, 1, 0], lu: len, lv: high, n: [1, 0, 0], wear: broad(3, 0.14) });
  const starb = S.patch({ o: P(a0, w, FLOOR), u: along, v: [0, 1, 0], lu: len, lv: high, n: [-1, 0, 0], wear: broad(4, 0.14) });
  /** The paint at (s, t): a tile every TILE m along, `tall` across. */
  const paint = (region: string, from: number, tall: number) => (s: number, t: number) => ia.uv(region, (s - from) / TILE, t / tall);
  for (const k of COMPARTMENTS) {
    const region = k.id === 'control' || k.id === 'wireless' ? 'steelG' : 'steelC';
    const cuts = steps(k.a0 - a0, k.a1 - a0, 99, Array.from({ length: 40 }, (_, i) => i * TILE).concat([HATCH.a0 - a0, HATCH.a1 - a0, SHAFT.a0 - a0, SHAFT.a1 - a0]));
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [s0, s1] = [cuts[i]!, cuts[i + 1]!];
      const from = Math.floor((s0 + 1e-6) / TILE) * TILE;
      S.rect(port, s0, s1, 0, high, paint(region, from, high));
      S.rect(starb, s0, s1, 0, high, paint(region, from, high));
      S.rect(deck, s0, s1, 0, 2 * w, paint('chequer', from, 2 * w));
      const hole = [HATCH, SHAFT].find((r) => inRect(r, (s0 + s1) / 2 + a0, 0));
      if (!hole) S.rect(head, s0, s1, 0, 2 * w, paint('lagged', from, 2 * w));
      else {
        S.rect(head, s0, s1, 0, hole.c0 + w, paint('lagged', from, 2 * w));
        S.rect(head, s0, s1, hole.c1 + w, 2 * w, paint('lagged', from, 2 * w));
      }
    }
  }
  // Bulkheads: each face its own patch, the round door and the pipes' gap cut out.
  const face = (a: number, dir: 1 | -1, region: string, holes: THREE.Path[]) => {
    // (dir 1 faces aft, towards +z.)
    const i = S.patch({ o: [-w, fy, -a + dir * 0.01], u: [1, 0, 0], v: [0, 1, 0], lu: 2 * w, lv: high, n: [0, 0, dir], wear: broad(a + dir + 40, 0.12) });
    const sh = new THREE.Shape([[0, 0], [2 * w, 0], [2 * w, high], [0, high]].map(([x, y]) => new THREE.Vector2(x, y)));
    sh.holes.push(...holes);
    const g = new THREE.ShapeGeometry(sh, 24);
    const p = g.getAttribute('position');
    const ix = g.index!;
    const at = (q: number): [number, number] => [p.getX(ix.getX(q)), p.getY(ix.getX(q))];
    for (let q = 0; q < ix.count; q += 3) S.tri(i, [at(q), at(q + 1), at(q + 2)], (s, t) => ia.uv(region, s / (2 * w), t / high));
    g.dispose();
  };
  const round = (x: number, y: number, rx: number, ry: number) => {
    const p = new THREE.Path();
    p.absellipse(x + w, y, rx, ry, 0, Math.PI * 2, false, 0);
    return p;
  };
  const way = () => {
    const gap = new THREE.Path([[PIPES.c0 - 0.05, PIPES.bottom - FLOOR], [PIPES.c0 - 0.05, high - 0.02], [PIPES.c1 + 0.05, high - 0.02], [PIPES.c1 + 0.05, PIPES.bottom - FLOOR]].map(([x, y]) => new THREE.Vector2(x! + w, y!)));
    return [round(0, 0.92, 0.5, 0.64), gap];
  };
  COMPARTMENTS.forEach((k, i) => {
    const green = (id: string | undefined) => (id === 'control' || id === 'wireless' ? 'bulkG' : 'bulkC');
    // Its after bulkhead, seen from this compartment (looking aft: it faces the bow) and from the one behind.
    face(k.a0, -1, green(k.id), i > 0 ? way() : []);
    if (i > 0) face(k.a0, 1, green(COMPARTMENTS[i - 1]!.id), way());
  });
  face(24, 1, 'bulkC', [round(-0.55, 0.55, 0.3, 0.3), round(0.55, 0.55, 0.3, 0.3)]);
  // The tops of her tables, in their own stuff.
  const top = (id: string, region: string, tile: number, inset = 0) => {
    const f = fit(id);
    const [lu, lv] = [f.a1 - f.a0 - 2 * inset, f.c1 - f.c0 - 2 * inset];
    const i = S.patch({ o: P(f.a0 + inset, f.c0 + inset, f.top + 0.004), u: along, v: [1, 0, 0], lu, lv, n: [0, 1, 0] });
    const cuts = steps(0, lu, tile);
    for (let q = 0; q + 1 < cuts.length; q++) S.rect(i, cuts[q]!, cuts[q + 1]!, 0, lv, (s, t) => ia.uv(region, (s - cuts[q]!) / tile, t / lv));
  };
  top('messTable', 'oilcloth', 2, 0.05);
  top('desk', 'oakDark', 1.4);
  top('cipherTable', 'oak', 1.0);
  top('counter', 'worktop', 1.8);
  top('bench', 'hide', 0.7, 0.01);
  return S;
}

// ------------------------------------------------------------------ what stands in her

/** Her fittings as the light meets them. */
function fittingBoxes(): Box[] {
  const out: Box[] = [];
  const box = (a0: number, a1: number, c0: number, c1: number, h0: number, h1: number) => out.push({ x0: c0, x1: c1, y0: Y(h0), y1: Y(h1), z0: -a1, z1: -a0 });
  for (const f of FITTINGS) {
    const table = f.id === 'messTable' || f.id === 'desk' || f.id === 'cipherTable';
    if (f.id === 'pipes') {
      for (const [c0, c1] of [[PIPES.c0, PIPES.c0 + 0.2], [PIPES.c0 + 0.23, PIPES.c1 - 0.23], [PIPES.c1 - 0.2, PIPES.c1]] as const) box(f.a0, f.a1, c0, c1, f.top - 0.2, f.top - 0.01);
    } else if (table) {
      box(f.a0, f.a1, f.c0, f.c1, f.top - 0.05, f.top);
      if (f.id !== 'messTable') for (const a of [f.a0 + 0.03, f.a1 - 0.08]) box(a, a + 0.05, f.c0 + 0.04, f.c1 - 0.04, FLOOR, f.top - 0.05);
    } else box(f.a0, f.a1, f.c0, f.c1, f.h0 ?? FLOOR, f.top);
  }
  // The lockers, the gauge board, the periscope, the planes' pedestals, the ramp of crates (a step at a time).
  box(4.4, 11.9, w - 0.17, w, FLOOR, FLOOR + 0.95);
  box(-12, -8.8, w - 0.12, w, FLOOR + 1.15, FLOOR + 2.15);
  box(-8.15, -7.85, 0.2, 0.5, FLOOR, CEIL);
  for (const a of [-13.5, -12.85]) box(a - 0.12, a + 0.12, w - 0.32, w - 0.08, FLOOR, FLOOR + 1.0);
  for (let k = 0; k < 8; k++) box(HATCH.a0 + 0.3 * k, k === 7 ? HATCH.a1 : HATCH.a0 + 0.3 * (k + 1), HATCH.c0, HATCH.c1, FLOOR, FLOOR + 0.36 * (k + 1));
  return out;
}

export interface Lit {
  geometry: THREE.BufferGeometry;
  sheet: THREE.DataTexture;
  /** Light for the people below, from the galley's after end to the tubes (rig.ts RIG_LAMP.along). */
  along: THREE.Vector3[];
  /** A part built about its own origin, lit where it stands. */
  part(g: THREE.BufferGeometry, at: THREE.Vector3): THREE.BufferGeometry;
}

/** Light the shell and the things: the picture of light, and the one geometry to draw with it (`glass` glows already). */
export function lightBelow(shell: Shell, things: THREE.BufferGeometry, glass: THREE.BufferGeometry, small: readonly Box[]): Lit {
  const light = new RoomLight({ lamps: lampsBelow(), boxes: [...fittingBoxes(), ...small], walls: steel, ambient: (_x, _y, z) => ambientBelow(-z) });
  const room = lightRoom(shell, things, glass, light, 11, 492);
  // The men: at the passage and at a table's edge, at chest and shin, from over them and from each side.
  const along = lightAlong(light, MEN_LIGHT, (k) => [-0.6, 0, 0.6].flatMap((c) => [0.6, 1.3].map((h): V => [c, Y(FLOOR + h), 20 - 44 * k])));
  return {
    geometry: room.geometry,
    sheet: room.sheet,
    along,
    part(g, at) {
      g.translate(at.x, at.y, at.z);
      light.shade(g);
      g.translate(-at.x, -at.y, -at.z);
      return plainLight(g, room.white);
    },
  };
}

// ------------------------------------------------------------------ lamps, drawn

const IRON = 0x2b2d30;
const BRASS = 0xc49a3c;

/** The lamps themselves, dark: their glass is glowGlass, laid after the light is worked out. */
export function hangLamps(m: Mesher): void {
  for (const f of FIXTURES) {
    const [x, y, z] = P(f.a, f.c, f.h);
    if (f.kind === 'cage' || f.kind === 'night') {
      m.post(IRON, 0.08, 0.08, cy - 0.06, cy, x, z, 10);
      for (let q = 0; q < 4; q++) {
        const t = (q / 4) * Math.PI * 2;
        m.rod(IRON, 0.006, [x + Math.cos(t) * 0.07, cy - 0.06, z + Math.sin(t) * 0.07], [x + Math.cos(t) * 0.075, cy - 0.24, z + Math.sin(t) * 0.075], 3);
      }
      for (const d of [0.16, 0.24]) m.add(new THREE.TorusGeometry(0.075, 0.007, 3, 12).rotateX(Math.PI / 2).translate(x, cy - d, z), IRON);
    } else if (f.kind === 'shade') {
      // An enamel shade on a flex from the deckhead (over the mess table and the counter, from the wall under the pipes).
      const hung = f.c > 0;
      if (hung) m.rod(IRON, 0.006, [x, y + 0.1, z], [x, cy, z], 4);
      else {
        m.rod(IRON, 0.012, [x, y + 0.1, z], [-w, y + 0.16, z], 5);
        m.post(IRON, 0.04, 0.04, y + 0.12, y + 0.2, -w + 0.03, z, 8);
      }
      m.add(new THREE.ConeGeometry(0.17, 0.13, 16, 1, true).translate(x, y + 0.04, z), 0x2f5a44);
      m.add(new THREE.ConeGeometry(0.165, 0.125, 16, 1, true).scale(-1, 1, 1).translate(x, y + 0.035, z), 0xefe6cf);
      m.post(BRASS, 0.03, 0.02, y + 0.09, y + 0.15, x, z, 8);
    } else if (f.kind === 'neck') {
      const foot: P3 = [-w + 0.02, y - 0.05, z];
      sagging(m, BRASS, 0.01, foot, [x, y + 0.06, z], -0.07, 5, 5);
      m.add(new THREE.ConeGeometry(0.085, 0.1, 12, 1, true).rotateX(0.35).translate(x, y + 0.02, z), 0x2b3a30);
      m.add(new THREE.ConeGeometry(0.08, 0.095, 12, 1, true).scale(-1, 1, 1).rotateX(0.35).translate(x, y + 0.015, z), 0xefe6cf);
    } else {
      m.box(IRON, 0.14, 0.04, 0.12, w - 0.07, y + 0.06, z);
      m.add(new THREE.TorusGeometry(0.055, 0.006, 3, 10).rotateX(Math.PI / 2).translate(x, y - 0.02, z), IRON);
    }
  }
  // The strip over the gauge board, and the chart's lamp in its green shade (its rod is the chart table's own).
  m.box(IRON, 0.1, 0.05, 3.0, w - 0.36, fy + 2.32, 10.4);
}

/** The lit glass of her lamps, far brighter than paint. */
export function glowGlass(m: Mesher): void {
  const lit = (g: THREE.BufferGeometry, c: V) => {
    const n = g.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    m.add(g, null);
  };
  for (const f of FIXTURES) {
    const [x, y, z] = P(f.a, f.c, f.h);
    const small = f.kind === 'neck' ? 0.03 : f.kind === 'shade' ? 0.045 : 0.052;
    const c: V = f.kind === 'night' ? [0.35, 0.8, 2.2] : f.kind === 'red' ? [3.6, 0.35, 0.12] : [4, 3.3, 2.2];
    lit(new THREE.SphereGeometry(small, 10, 7).scale(1, 1.25, 1).translate(x, y, z), c);
  }
  lit(new THREE.BoxGeometry(0.05, 0.02, 2.8).translate(w - 0.36, fy + 2.29, 10.4), [2.4, 2.0, 1.3]);
  // The fire behind the range's two doors.
  const sv = fit('stove');
  for (let q = 0; q < 2; q++) for (let b = 0; b < 4; b++) lit(new THREE.BoxGeometry(0.012, 0.022, 0.34).translate(sv.c0 - 0.036, fy + 0.31 + b * 0.05, -(sv.a0 + 0.5 + q)), [3.0, 0.95, 0.2]);
}

// ------------------------------------------------------------------ things

/**
 * About a dozen things at a gull's height, compartment by compartment from the hatch aft. Each is small and stands on
 * something or hangs on a wall; each that stands is put in `small`, so that it has a shadow.
 */
export function leaveThings(m: Mesher, ia: Atlas, small: Box[]): void {
  /** A thing's own box, for its shadow. */
  const on = (a: number, c: number, h0: number, h1: number, ra: number, rc = ra) => small.push({ x0: c - rc, x1: c + rc, y0: Y(h0), y1: Y(h1), z0: -a - ra, z1: -a + ra });
  const flat = (region: string, a: number, c: number, h: number, la: number, lc: number, turn = 0) => {
    const g = ia.mapInto(new THREE.PlaneGeometry(lc, la), region).rotateX(-Math.PI / 2).rotateY(turn).translate(c, Y(h) + 0.004, -a);
    m.add(g, 0xffffff, undefined, { uv: 'own' });
  };
  const pinned = (region: string, a: number, h: number, wd: number, ht: number, side: 1 | -1, tilt = 0) => {
    const g = ia.mapInto(new THREE.PlaneGeometry(wd, ht), region).rotateZ(tilt).rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2).translate(side * (w - 0.012), Y(h), -a);
    m.add(g, 0xffffff, undefined, { uv: 'own' });
  };
  /** A tea glass in its metal holder. */
  const glass = (a: number, c: number, h: number, full: number) => {
    m.post(0xc9d2cf, 0.032, 0.029, Y(h), Y(h) + 0.105, c, -a, 12);
    if (full) m.post(0x7a3a14, 0.0335, 0.0305, Y(h) + 0.012, Y(h) + 0.1 * full, c, -a, 12);
    m.post(BRASS, 0.037, 0.036, Y(h), Y(h) + 0.05, c, -a, 12);
    m.add(new THREE.TorusGeometry(0.025, 0.005, 4, 8).translate(c + 0.055, Y(h) + 0.045, -a), BRASS);
    on(a, c, h, h + 0.1, 0.034);
  };
  const boot = (a: number, c: number, turn: number, col: number) => {
    const b = new THREE.Matrix4().makeRotationY(turn).setPosition(c, fy, -a);
    m.add(new THREE.CylinderGeometry(0.06, 0.055, 0.24, 9).translate(0, 0.16, 0.05), col, b);
    m.add(new THREE.SphereGeometry(0.062, 9, 6).scale(0.85, 0.75, 1.75).translate(0, 0.045, -0.03), col, b);
    m.add(new THREE.CylinderGeometry(0.066, 0.066, 0.02, 9).translate(0, 0.275, 0.05), 0x55504a, b);
    on(a, c, FLOOR, FLOOR + 0.25, 0.09, 0.06);
  };

  // ---- the torpedo room: the stores are being counted, by hand, twice.
  pinned('tally', 15.9, FLOOR + 1.12, 0.62, 0.31, 1);
  // The list, on a clip against the stack, with its pencil on a string.
  {
    const st = fit('stowed');
    const [c, a, y] = [st.c1 + 0.004, 20.75, FLOOR + 0.72];
    m.box(0x6a4a2c, 0.012, 0.33, 0.24, c, Y(y), -a);
    m.box(0x9ea3a6, 0.02, 0.035, 0.08, c + 0.008, Y(y) + 0.155, -a);
    const g = ia.mapInto(new THREE.PlaneGeometry(0.21, 0.28), 'list').rotateY(Math.PI / 2).translate(c + 0.009, Y(y) - 0.01, -a);
    m.add(g, 0xffffff, undefined, { uv: 'own' });
    sagging(m, 0xe8e0c8, 0.002, [c + 0.012, Y(y) + 0.15, -a - 0.05], [c + 0.02, Y(y) - 0.2, -a - 0.15], 0.03, 5, 3);
    m.rod(0xc08a2a, 0.005, [c + 0.02, Y(y) - 0.2, -a - 0.15], [c + 0.02, Y(y) - 0.31, -a - 0.15], 5);
  }
  // A balalaika leant on the stowed crates, for when the counting is done.
  {
    const st = fit('stowed');
    const lean = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, Math.PI / 2, -0.2, 'YXZ')).setPosition(st.c0 + 0.14, Y(st.top), -21.15);
    const body = new THREE.Shape([[-0.2, 0], [0.2, 0], [0.03, 0.3], [-0.03, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)));
    m.add(new THREE.ExtrudeGeometry(body, { depth: 0.08, bevelEnabled: false }), 0xc08a4a, lean);
    m.add(new THREE.CircleGeometry(0.032, 14).translate(0, 0.16, 0.083), 0x2a1a10, lean);
    m.add(new THREE.BoxGeometry(0.035, 0.4, 0.025).translate(0, 0.48, 0.055), 0x4a2c18, lean);
    m.add(new THREE.BoxGeometry(0.06, 0.1, 0.02).translate(0, 0.71, 0.05), 0x7a3024, lean);
    for (const x of [-0.009, 0, 0.009]) m.add(new THREE.BoxGeometry(0.0015, 0.6, 0.0015).translate(x, 0.39, 0.088), 0xe8dfc4, lean);
    on(21.15, st.c0 + 0.14, st.top, st.top + 0.3, 0.2, 0.07);
  }
  // By the way aft: somebody's sea boots, and a mop in its bucket.
  boot(14.35, 1.4, 0.25, 0x23272a);
  boot(14.53, 1.42, -0.1, 0x23272a);
  m.add(new THREE.CylinderGeometry(0.15, 0.11, 0.26, 14, 1, true).translate(1.36, fy + 0.13, -12.75), 0x8f9698);
  m.add(new THREE.CylinderGeometry(0.145, 0.105, 0.26, 14, 1, true).scale(-1, 1, 1).translate(1.36, fy + 0.13, -12.75), 0x4c5254);
  m.add(new THREE.CircleGeometry(0.135, 14).rotateX(-Math.PI / 2).translate(1.36, fy + 0.18, -12.75), 0x39423f);
  m.rod(0xa5855a, 0.013, [1.36, fy + 0.12, -12.75], [1.53, fy + 1.42, -12.62], 6);
  on(12.75, 1.36, FLOOR, FLOOR + 0.26, 0.14);

  // ---- the crew space: a game of draughts, left at a bad moment for Black; washing; slippers.
  const mt = fit('messTable').top;
  flat('draughts', 8.32, -1.05, mt, 0.32, 0.32, 0.08);
  for (const [i, dark] of [[1, 0], [10, 0], [12, 0], [17, 0], [19, 0], [28, 0], [33, 1], [51, 1], [62, 1]] as const) {
    const [x, z] = [((i % 8) - 3.5) * 0.035, (Math.floor(i / 8) - 3.5) * 0.035];
    m.post(dark ? 0x241a14 : 0xe6d8b4, 0.014, 0.014, Y(mt) + 0.004, Y(mt) + 0.014, -1.05 + x, -8.32 + z, 8);
  }
  // White's prisoners, in a neat stack; Black's, two.
  for (let q = 0; q < 6; q++) m.post(0x241a14, 0.014, 0.014, Y(mt) + q * 0.0105, Y(mt) + q * 0.0105 + 0.0095, -1.3, -8.5, 8);
  for (let q = 0; q < 2; q++) m.post(0xe6d8b4, 0.014, 0.014, Y(mt) + q * 0.0105, Y(mt) + q * 0.0105 + 0.0095, -0.81, -8.12, 8);
  pinned('snap', 8.05, FLOOR + 1.12, 0.1, 0.13, -1, 0.05);
  pinned('view', 8.75, FLOOR + 1.16, 0.17, 0.11, -1, -0.06);
  // A line along the starboard side between the hammocks: a striped vest and three socks.
  sagging(m, 0xb59a68, 0.005, [1.43, Y(FLOOR + 1.62), -7.15], [1.43, Y(FLOOR + 1.62), -8.5], 0.05, 6, 4);
  {
    const [a, c, y] = [7.55, 1.43, FLOOR + 1.58];
    for (let q = 0; q < 9; q++) {
      const wide = q < 2 ? 0.46 : 0.31;
      m.box(q % 2 ? 0x2c3d66 : 0xe6e2d4, 0.022, 0.045, wide, c, Y(y) - 0.03 - q * 0.045, -a);
    }
  }
  for (const [q, col, long] of [[0, 0x6b2a22, 0.24], [1, 0x6b2a22, 0.24], [2, 0x7a7a70, 0.3]] as const) {
    const a = 7.95 + q * 0.15;
    m.box(col, 0.025, long, 0.075, 1.43, Y(FLOOR + 1.57) - long / 2, -a);
    m.box(col, 0.025, 0.06, 0.13, 1.43, Y(FLOOR + 1.57) - long, -a - 0.03);
    m.box(0xb8926a, 0.03, 0.05, 0.012, 1.43, Y(FLOOR + 1.575), -a);
  }
  // Under the sleeper: a pair of carpet slippers, side by side, toes out.
  for (const d of [0, 0.13]) {
    m.add(new THREE.SphereGeometry(0.06, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(2.0, 0.95, 0.85).translate(1.2, fy, -(5.55 + d)), 0x8a3a2c);
    m.box(0xd2b27a, 0.2, 0.014, 0.1, 1.24, fy + 0.008, -(5.55 + d));
    on(5.55 + d, 1.22, FLOOR, FLOOR + 0.05, 0.05, 0.11);
  }

  // ---- the wardroom: the captain has been ashore, and brought something back.
  {
    // On the shelf: a ship in a bottle, on two chocks.
    const [a, c, y] = [0.55, -w + 0.13, Y(FLOOR + 1.795)];
    m.add(new THREE.CapsuleGeometry(0.052, 0.2, 4, 12).rotateX(Math.PI / 2).translate(c, y + 0.07, -a), 0x7fa08c);
    m.add(new THREE.CylinderGeometry(0.018, 0.022, 0.1, 9).rotateX(Math.PI / 2).translate(c, y + 0.07, -a + 0.2), 0x7fa08c);
    m.add(new THREE.CylinderGeometry(0.017, 0.017, 0.03, 8).rotateX(Math.PI / 2).translate(c, y + 0.07, -a + 0.26), 0xa87a4a);
    for (const d of [-0.08, 0.08]) m.box(0x4e3a26, 0.09, 0.025, 0.03, c, y + 0.012, -a + d);
  }
  // Hooks on the starboard side: his cap in its white cover, and an umbrella, furled, English, and not his.
  m.box(0x5a3c24, 0.03, 0.08, 0.7, w - 0.02, Y(FLOOR + 1.62), -2.75);
  for (const a of [2.5, 2.98]) m.rod(BRASS, 0.008, [w - 0.03, Y(FLOOR + 1.62), -a], [w - 0.1, Y(FLOOR + 1.655), -a], 5);
  m.add(new THREE.SphereGeometry(0.13, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1).rotateZ(1.25).translate(w - 0.1, Y(FLOOR + 1.6), -2.5), 0xeeeade);
  m.add(new THREE.CylinderGeometry(0.105, 0.105, 0.04, 14).rotateZ(1.25).translate(w - 0.075, Y(FLOOR + 1.59), -2.5), 0x14161c);
  {
    const a = 2.98;
    m.add(new THREE.ConeGeometry(0.036, 0.62, 8).rotateX(Math.PI).translate(w - 0.09, Y(FLOOR + 1.2), -a), 0x16171a);
    m.add(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 5).translate(w - 0.09, Y(FLOOR + 0.86), -a), 0x9ea3a6);
    m.add(new THREE.TorusGeometry(0.036, 0.009, 5, 10, Math.PI).translate(w - 0.125, Y(FLOOR + 1.655), -a), 0x7a4a24);
    m.rod(0x7a4a24, 0.009, [w - 0.09, Y(FLOOR + 1.5), -a], [w - 0.09, Y(FLOOR + 1.655), -a], 5);
  }
  // At the bench's after end, a tray with the wardroom's tea in three glasses, one of them the captain's (the full one).
  {
    const [a, c, h] = [-1.12, -1.3, fit('bench').top];
    m.box(0x8c3024, 0.32, 0.014, 0.24, c, Y(h) + 0.012, -a);
    glass(a - 0.05, c - 0.08, h + 0.02, 0);
    glass(a + 0.05, c, h + 0.02, 0.9);
    glass(a - 0.04, c + 0.09, h + 0.02, 0.15);
  }

  // ---- the wireless office: he has been in here some time.
  const dk = fit('desk').top;
  glass(-2.3, -1.07, dk, 0.55);
  flat('cross', -3.42, -1.12, dk, 0.2, 0.2, 0.3);
  m.rod(0xc08a2a, 0.005, [-1.2, Y(dk) + 0.012, 3.34], [-1.06, Y(dk) + 0.012, 3.42], 5);
  // A geranium on the set, where it is warm, in a ration tin.
  {
    const [a, c, h] = [-2.42, -1.5, fit('set').top];
    m.post(0x9ea3a6, 0.05, 0.05, Y(h), Y(h) + 0.09, c, -a, 12);
    m.post(0x8a2a20, 0.0515, 0.0515, Y(h) + 0.02, Y(h) + 0.07, c, -a, 12);
    for (let q = 0; q < 7; q++) {
      const t = q * 2.4;
      const r = 0.03 + (q % 3) * 0.022;
      const y = Y(h) + 0.13 + (q % 4) * 0.025;
      m.rod(0x55702f, 0.004, [c, Y(h) + 0.08, -a], [c + Math.cos(t) * r, y, -a + Math.sin(t) * r], 4);
      m.add(new THREE.SphereGeometry(0.03, 7, 4).scale(1, 0.4, 1).translate(c + Math.cos(t) * r, y, -a + Math.sin(t) * r), q % 2 ? 0x4c7a34 : 0x5f8f3e);
    }
    for (const [x, y, z] of [[0.01, 0.245, 0.01], [-0.035, 0.225, -0.03]] as const) {
      m.rod(0x55702f, 0.004, [c, Y(h) + 0.1, -a], [c + x, Y(h) + y - 0.01, -a + z], 4);
      m.add(new THREE.SphereGeometry(0.024, 8, 6).translate(c + x, Y(h) + y, -a + z), 0xd8402c);
    }
  }
  // The month on the forward bulkhead, crossed off to the end and then continued by hand.
  {
    const g = ia.mapInto(new THREE.PlaneGeometry(0.21, 0.26), 'month').translate(-1.12, Y(FLOOR + 1.42), 2 + 0.024);
    m.add(g, 0xffffff, undefined, { uv: 'own' });
  }

  // ---- the control room: the chart has been used for lunch; one gauge has been given up on.
  const ch = fit('chart').top;
  m.add(new THREE.SphereGeometry(0.055, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 1.25).translate(-1.12, Y(ch) + 0.006, 12.72), 0xc98a44);
  m.box(0xf0ead8, 0.2, 0.003, 0.2, -1.12, Y(ch) + 0.006, 12.72, 0, 0.5);
  m.add(new THREE.TorusGeometry(0.038, 0.004, 3, 18).rotateX(Math.PI / 2).scale(1, 0.3, 1).translate(-1.02, Y(ch) + 0.006, 13.15), 0x8a5a2c);
  on(-12.72, -1.12, ch, ch + 0.05, 0.06);
  // Sticking plaster over a dial that worried people.
  for (const r of [0.7, -0.7]) m.add(new THREE.BoxGeometry(0.006, 0.2, 0.035).rotateX(r).translate(w - 0.135, fy + 1.8, 9.62), 0xe2c6a0);
  // His oilskin on a pipe hook by the ladder, still wet, and what has run off it.
  {
    const [a, c, y] = [-10.55, -w + 0.1, FLOOR + 1.5];
    m.rod(IRON, 0.008, [-w, Y(y), -a], [-w + 0.1, Y(y) + 0.02, -a], 5);
    m.add(new THREE.CylinderGeometry(0.09, 0.21, 0.88, 12, 3, false).scale(0.46, 1, 1).translate(c, Y(y) - 0.47, -a), 0xc99a24);
    for (const s of [-1, 1]) m.add(new THREE.CapsuleGeometry(0.045, 0.46, 3, 8).rotateX(s * 0.16).translate(c + 0.02, Y(y) - 0.36, -a + s * 0.17), 0xb88a1e);
    m.box(0x7a5c14, 0.012, 0.8, 0.02, c + 0.09, Y(y) - 0.45, -a);
    m.add(new THREE.SphereGeometry(0.11, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1.1).translate(c + 0.03, Y(y) - 0.02, -a), 0xc99a24);
    m.add(new THREE.CylinderGeometry(0.15, 0.17, 0.012, 14).scale(1, 1, 1.12).translate(c + 0.05, Y(y) - 0.02, -a), 0xb88a1e);
    m.add(new THREE.CircleGeometry(0.2, 18).rotateX(-Math.PI / 2).scale(0.75, 1, 1.4).translate(c + 0.12, fy + 0.006, -a), 0x1d2224);
    on(a, c, y - 0.9, y, 0.2, 0.09);
  }

  // ---- the galley: tea for six, onions, and a great many potatoes to go.
  const co = fit('counter').top;
  m.box(0xd8d2c0, 0.2, 0.006, 0.42, -1.12, Y(co) + 0.008, 16.72);
  for (let q = 0; q < 6; q++) {
    const [a, c] = [-16.6 - (q % 3) * 0.12, -1.17 + Math.floor(q / 3) * 0.1];
    m.post(0xc9d2cf, 0.03, 0.033, Y(co) + 0.011, Y(co) + 0.1, c, -a, 10);
    on(a, c, co, co + 0.1, 0.032);
  }
  // The caddy.
  m.box(0x8a2a20, 0.12, 0.17, 0.12, -1.48, Y(co) + 0.085, 16.33);
  m.box(BRASS, 0.125, 0.012, 0.125, -1.48, Y(co) + 0.176, 16.33);
  {
    const g = ia.mapInto(new THREE.PlaneGeometry(0.118, 0.05), 'tea').rotateY(Math.PI / 2).translate(-1.419, Y(co) + 0.1, 16.33);
    m.add(g, 0xffffff, undefined, { uv: 'own' });
  }
  on(-16.33, -1.48, co, co + 0.17, 0.06);
  // A bread knife in the loaf that is already there; a string of onions down the wall.
  m.rod(0x3a2418, 0.011, [-1.2, Y(co) + 0.17, 16.52], [-1.17, Y(co) + 0.26, 16.5], 6);
  m.box(0xc6cacb, 0.004, 0.1, 0.028, -1.21, Y(co) + 0.11, 16.53, 0, 0, 0.3);
  for (let q = 0; q < 9; q++) {
    const t = q * 1.9;
    m.add(new THREE.SphereGeometry(0.043, 8, 6).scale(1, 0.9, 1).translate(w - 0.08 - 0.03 * Math.abs(Math.sin(t)), Y(FLOOR + 1.62) - q * 0.062, 16.55 + Math.cos(t) * 0.035), q % 3 ? 0xb9783a : 0xcf9a58);
  }
  m.rod(0xb59a68, 0.006, [w - 0.07, Y(FLOOR + 1.62), 16.55], [w - 0.03, Y(FLOOR + 1.82), 16.55], 4);
  // His stool, the sack, the bucket of peelings: he sits down to it.
  {
    // A slumped sack: its sides belly out, its neck is rolled down on what is left, and the potatoes show.
    const prof = [[0.02, 0], [0.15, 0.01], [0.185, 0.08], [0.18, 0.2], [0.15, 0.32], [0.125, 0.38], [0.15, 0.4], [0.155, 0.43], [0.125, 0.45], [0.1, 0.42]] as const;
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 14);
    const q = g.getAttribute('position');
    for (let i = 0; i < q.count; i++) {
      const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)];
      const k = 1 + 0.07 * Math.sin(Math.atan2(z, x) * 3 + y * 9);
      q.setXYZ(i, x * k * 0.88, y, z * k);
    }
    g.computeVertexNormals();
    m.add(g.translate(1.4, fy, 16.05), 0xa38a5c);
    for (let i = 0; i < 6; i++) m.add(new THREE.SphereGeometry(0.045, 7, 5).scale(1, 0.8, 1.2).translate(1.4 + Math.cos(i * 1.05) * 0.055, fy + 0.425 + (i % 2) * 0.012, 16.05 + Math.sin(i * 1.05) * 0.06), i % 2 ? 0x9a7a4a : 0xa98a58);
  }
  m.add(new THREE.CylinderGeometry(0.14, 0.1, 0.22, 14, 1, true).translate(1.36, fy + 0.11, 15.55), 0x5a6b78);
  m.add(new THREE.CircleGeometry(0.13, 14).rotateX(-Math.PI / 2).translate(1.36, fy + 0.17, 15.55), 0x8a6a3c);
  for (let q = 0; q < 6; q++) m.add(new THREE.TorusGeometry(0.03, 0.006, 3, 7, 4).rotateX(-1.3 + q * 0.2).rotateY(q * 1.7).translate(1.36 + Math.cos(q * 2.1) * 0.07, fy + 0.185, 15.55 + Math.sin(q * 2.1) * 0.07), 0xb98f56);
  on(-15.55, 1.36, FLOOR, FLOOR + 0.2, 0.13);
}

/** Where nothing may be left: the things men come to and the gull stands by, for the test that holds this file to it. */
export const KEEP_CLEAR = [SPOT.wheel, SPOT.log, SPOT.samovar, SPOT.crust, SPOT.potato, SPOT.lever] as const;
