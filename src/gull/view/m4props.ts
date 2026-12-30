/**
 * File 4's props (src/gull/game/m4.ts), drawn: S-197 outside and in, the fuel jetty and its lamp, the stores, a crate
 * and the potato bucket. Everything inside the boat is drawn from the same plan the game collides with
 * (src/gull/game/m4boat.ts), in her own frame: x across to starboard, −z along towards the bow, y up from the water
 * she was built round (M4_WATER).
 *
 * Outside (round 4 of the art): a Type VII-like hull lofted through real sections, the saddle tanks bulging at the
 * waterline and stepping up to a slatted casing whose sides are pierced with limber holes; red below the water, a
 * black boot-topping, tired grey above, rust running from every hole. Draught marks at stem and stern. A conning tower
 * with a flared foot, the bridge's coaming with its spray lip, a rail round the aft platform and its gun, periscope
 * standards, the direction-finder's loop, the jumping wires, the deck gun on its pedestal, bollards, and her lines to
 * the jetty. One painted mesh (one texture); the hatch lids move.
 *
 * Inside: steel rooms, each compartment's walls, deckhead and plates on their inner faces (from outside the hull
 * hides them), cream paint on riveted plates with a grey dado, a frame every 1.2 m with knees at the deckhead, the
 * pipe run to port with its flanges and hangers, more pipes and cables to starboard with their valves, gauges where
 * men read them, and caged lamps whose pools of light are baked into the paint. One lamplit mesh.
 *
 * Looking down the loading hatch or the tower's shaft from outside shows the boat, not the river: a stencil mask over
 * each opening keeps the water's surface out (as SailSim's boats do).
 */
import * as THREE from 'three';
import type { Prop } from '../game/mission';
import { BRIDGE, CEIL, COMPARTMENTS, DECK, FITTINGS, FLOOR, HATCH, INSIDE, M4_WATER, PIPES, RAMP, SHAFT, SPOT, TOWER } from '../game/m4boat';
import { Mesher } from './props';
import { Atlas, bake, cellGrid, handwheel, hash, lampLitMaterial, letter, meshOf, paintedMaterial, quad, sagging, steps, waterMask, whiteTexel, type Bulb } from './art4';
import { RIG_LAMP } from './rig';
import { Cast, LOOKS, type FigureLook } from './figures';
import { flip } from './shapes';
import { sleepingDachshund } from './dachshund';
import { fadeSoft } from '../../render/closeFade'; // handoff: (nearlens)
import { shared, sharedAll } from '../../render/dispose';
import { markSolid, nearOnly } from '../../render/afloat/nearDetail';
import { RUNGS_AT, s197Gear, s197Lines, type HoleRow, type S197Shape } from './s197Gear';

type P3 = readonly [number, number, number];
const W = M4_WATER;
/** Her frame to the prop's: a along (bow at −z), c across (starboard at +x), h in m ODN. */
const P = (a: number, c: number, h: number): P3 => [c, h - W, -a];
const L = (a: number, c: number, h: number) => new THREE.Vector3(c, h - W, -a);
const Y = (h: number) => h - W;

// ------------------------------------------------------------------ colours

const C = {
  grey: 0x66706d,
  greyDark: 0x3c4442,
  greyLight: 0x7f8986,
  iron: 0x2b2d30,
  black: 0x121314,
  rope: 0xb59a68,
  ropeWet: 0x8a7550,
  brass: 0xc49a3c,
  copper: 0xb8743c,
  wood: 0x7a5a3a,
  woodDark: 0x4e3a26,
  cream: 0xe6dfc6,
  creamDark: 0xc9c1a4,
  green: 0xa9bba6,
  red: 0xa3261b,
  white: 0xffffff,
  canvas: 0xbcb08a,
  leather: 0x7c3324,
  pipeRed: 0x8c2b22,
  pipeWhite: 0xd8d6cc,
  pipeGreen: 0x4e6e52,
  pipeBlue: 0x51647a,
  stove: 0x262626,
  steel: 0x9ea3a6,
  potato: 0x9a7a4a,
  onion: 0xc9a46a,
  bulb: 0xffffff,
};

// ------------------------------------------------------------------ the hull's shape

/** One side's section amidships, from the keel up to the casing's edge: (c, h above the water). */
const SECTION: readonly (readonly [number, number])[] = [
  [0.0, -2.5],
  [0.95, -2.38],
  [1.85, -2.0],
  [2.62, -1.38],
  [3.0, -0.7],
  [3.08, -0.15],
  [3.085, 0.03],
  [3.08, 0.22],
  [3.0, 0.62],
  [2.82, 1.02],
  [2.52, 1.42],
  [2.18, 1.7],
  [1.95, 1.77],
  [1.86, 1.78],
  [1.86, 1.96],
  [1.82, 2.1],
];
/** Where along the girth each point of the section is (0 at the keel, 1 at the casing's edge): the skin's v. */
const GIRTH: number[] = (() => {
  const d = [0];
  for (let i = 1; i < SECTION.length; i++) d.push(d[i - 1]! + Math.hypot(SECTION[i]![0] - SECTION[i - 1]![0], SECTION[i]![1] - SECTION[i - 1]![1]));
  return d.map((x) => x / d[d.length - 1]!);
})();
const BOW = 33.4;
const STERN = -33.5;
const DECK_Y = Y(DECK);
const ss = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** The saddle tanks' breadth as a share of amidships. */
function tankScale(a: number): number {
  if (a >= 0) {
    if (a < 20) return 1;
    if (a < 27) return 1 - 0.32 * ss(20, 27, a);
    const t = Math.min(1, (a - 27) / (BOW - 27));
    return Math.max(0.015, 0.68 * Math.sqrt(1 - t * t));
  }
  if (a > -20) return 1;
  if (a > -27) return 1 - 0.34 * ss(-20, -27, a);
  const t = Math.min(1, (-27 - a) / (-27 - STERN));
  return Math.max(0.2, 0.66 * Math.sqrt(1 - t * t * 0.92));
}

/** The casing's half breadth (m). */
export function deckHalf(a: number): number {
  if (a > 26) {
    const t = Math.min(1, (a - 26) / (BOW - 26));
    return Math.max(0.04, 1.82 * Math.sqrt(1 - t * t));
  }
  if (a < -26) return 1.82 - 1.27 * Math.pow(Math.min(1, (-26 - a) / (-26 - STERN)), 1.5);
  return 1.82;
}

/** The casing's height above the water (m): level with the jetty, stepping down at the bow and the stern as the solids do. */
export function deckY(a: number): number {
  let y = DECK_Y;
  y -= 0.25 * ss(29.7, 30.1, a);
  y += 0.2 * ss(32.4, BOW, a);
  y -= 0.35 * ss(-27.7, -28.1, a);
  return y;
}

/** Her bottom rises to the forefoot and to the stern. */
function depthScale(a: number): number {
  if (a > 24) return 1 - 0.62 * ss(24, BOW, a);
  if (a < -24) return 1 - 0.55 * ss(-24, STERN, a);
  return 1;
}

/** One side's section at `a`: (c, y) from the keel to the casing's edge. */
function sectionAt(a: number): [number, number][] {
  const st = tankScale(a);
  const dh = deckHalf(a) / 1.82;
  const dy = deckY(a) - DECK_Y;
  const dep = depthScale(a);
  const out: [number, number][] = [];
  for (let i = 0; i < SECTION.length; i++) {
    const [c, y] = SECTION[i]!;
    let cc = i <= 10 ? c * st : c * dh;
    const yy = i >= 11 ? y + dy : y < 0 ? y * dep : y;
    if (i >= 6) cc = Math.min(cc, out[i - 1]![0]);
    out.push([cc, yy]);
  }
  for (let i = 10; i >= 0; i--) out[i]![1] = Math.min(out[i]![1], out[i + 1]![1] - 0.03);
  return out;
}

// ------------------------------------------------------------------ the skin: her paint, as one texture

const SKIN_W = 2048;
const SKIN_H = 1024;
/** Rows of the skin: her sides (keel at the foot), the casing's deck, the tower, the bridge's grating. */
const SIDE = { x: 0, y: 0, w: SKIN_W, h: 384 };
const DECKR = { x: 0, y: 384, w: SKIN_W, h: 160 };
const TOWERR = { x: 0, y: 560, w: SKIN_W, h: 256 };
const TOWER_V = 3.65;

/** The conning tower's plan (c, a), inset or outset by `d`: a square back, straight sides, a rounded front. */
function towerOutline(d: number): [number, number][] {
  const w = TOWER.half + d;
  const a0 = TOWER.a0 - d;
  const a1 = TOWER.a1 + d;
  const pts: [number, number][] = [
    [-w, a0],
    [w, a0],
    [w, a1 - 1.6],
  ];
  const k = 8;
  for (let i = 1; i <= k; i++) {
    const t = i / k;
    // Quadratic from (w, a1-1.6) through control (w, a1) to (0, a1+0.4+d*0.5).
    const p0: [number, number] = [w, a1 - 1.6];
    const p1: [number, number] = [w, a1];
    const p2: [number, number] = [0, a1 + 0.4 + d * 0.5];
    pts.push([(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]]);
  }
  for (let i = k - 1; i >= 0; i--) {
    const q = pts[3 + i - 1] ?? [w, a1 - 1.6];
    pts.push([-q[0], q[1]]);
  }
  return pts;
}
/** The tower's perimeter: cumulative length at each point of its outline (the skin's u runs round it). */
function perimeter(pts: readonly (readonly [number, number])[]): number[] {
  const d = [0];
  for (let i = 1; i <= pts.length; i++) {
    const p = pts[i % pts.length]!;
    const q = pts[i - 1]!;
    d.push(d[i - 1]! + Math.hypot(p[0] - q[0], p[1] - q[1]));
  }
  return d;
}

/** (airnavy) Her limber holes and flooding slots: painted by the skin, and drawn sharp near to (s197Gear.ts). */
const HOLES: readonly HoleRow[] = [
  { y0: 1.82, y1: 1.92, len: 0.26, gap: 0.16, from: 7, to: 60, group: 6 },
  { y0: 1.2, y1: 1.32, len: 0.5, gap: 0.7, from: 12, to: 55, group: 4 },
];
/** How near the camera is to her middle before her fine gear is drawn (m). */
const GEAR_M = 80;

let SKIN: Atlas | undefined;
function skin(): Atlas {
  if (SKIN) return SKIN;
  const a = new Atlas(SKIN_W, SKIN_H);
  const pxA = SKIN_W / (BOW - STERN);
  // Where a height of her side falls in the girth (amidships).
  const vOf = (y: number) => {
    for (let i = 1; i < SECTION.length; i++) {
      const y0 = SECTION[i - 1]![1];
      const y1 = SECTION[i]![1];
      if (y <= y1) return GIRTH[i - 1]! + ((GIRTH[i]! - GIRTH[i - 1]!) * (y - y0)) / Math.max(1e-6, y1 - y0);
    }
    return 1;
  };
  const rowOf = (v: number) => SIDE.h * (1 - v);
  a.region('side', SIDE.x, SIDE.y, SIDE.w, SIDE.h, (c, w) => {
    // Grey above, a black boot-topping at the waterline, red below; the casing's side a shade darker.
    const band = (v0: number, v1: number, col: string) => {
      c.fillStyle = col;
      c.fillRect(0, rowOf(v1), w, rowOf(v0) - rowOf(v1));
    };
    band(0, vOf(-0.15), '#5c2a22');
    band(vOf(-0.15), vOf(0.22), '#1c1f20');
    // Gull Britannia (agent figures2): the dark grey of a 1950s boat of the Northern Fleet, not a wartime light grey.
    band(vOf(0.22), 1, '#4b5352');
    band(GIRTH[13]!, GIRTH[15]!, '#3e4544');
    // Patches of paint of slightly different ages.
    for (let i = 0; i < 160; i++) {
      const x = hash(i) * w;
      const y = rowOf(vOf(0.22)) * hash(i + 400);
      c.fillStyle = `rgba(${hash(i + 7) > 0.5 ? '255,255,255' : '20,24,24'}, ${0.03 + 0.04 * hash(i + 9)})`;
      c.fillRect(x, y, 20 + 60 * hash(i + 3), 8 + 30 * hash(i + 5));
    }
    // Plate seams: a strake line along her and a butt every 2.4 m.
    c.fillStyle = 'rgba(0,0,0,0.18)';
    for (const y of [0.62, 1.02, -0.7]) c.fillRect(0, rowOf(vOf(y)), w, 1.5);
    for (let x = 0; x < w; x += 2.4 * pxA) c.fillRect(x, rowOf(vOf(1.42)), 1.5, rowOf(vOf(-0.7)) - rowOf(vOf(1.42)));
    // (airnavy) Weed at the water: short tufts of uneven length, thicker aft and in patches, over a green scum line.
    c.fillStyle = 'rgba(60,80,40,0.4)';
    c.fillRect(0, rowOf(vOf(0.07)), w, 4);
    for (let x = 0; x < w; x += 2) {
      const thick = 0.35 + 0.65 * Math.abs(Math.sin(x * 0.011) * Math.sin(x * 0.0037 + 1));
      c.fillStyle = `rgba(${58 + 26 * hash(x)},${84 + 24 * hash(x + 1)},40,${0.35 + 0.35 * hash(x + 2)})`;
      c.fillRect(x, rowOf(vOf(0.07 + 0.09 * thick * hash(x + 3))), 2, 4 + 16 * thick * hash(x + 4));
    }
    // (airnavy) Soot up her quarter from the diesels' exhausts.
    for (const u of [(-23.4 - STERN) / (BOW - STERN)]) {
      const g = c.createRadialGradient(u * w, rowOf(vOf(0.85)), 4, u * w, rowOf(vOf(0.95)), 46);
      g.addColorStop(0, 'rgba(12,12,12,0.7)');
      g.addColorStop(1, 'rgba(12,12,12,0)');
      c.fillStyle = g;
      c.fillRect(u * w - 50, rowOf(vOf(1.6)), 100, rowOf(vOf(0.35)) - rowOf(vOf(1.6)));
    }
    // The limber holes along the casing's side, in groups, and the free-flooding slots in the tanks' shoulders.
    const holes = (y0: number, y1: number, len: number, gap: number, from: number, to: number, group: number) => {
      const r0 = rowOf(y1);
      const r1 = rowOf(y0);
      for (let x = from * pxA, k = 0; x < to * pxA; k++) {
        const hw = len * pxA;
        c.fillStyle = '#0d0f0f';
        c.beginPath();
        const rr = Math.min(hw, r1 - r0) / 2;
        c.roundRect(x, r0, hw, r1 - r0, rr);
        c.fill();
        // Rust running down from it.
        const g = c.createLinearGradient(0, r1, 0, r1 + 40 + 60 * hash(k + 31));
        g.addColorStop(0, 'rgba(120,62,28,0.55)');
        g.addColorStop(1, 'rgba(120,62,28,0)');
        c.fillStyle = g;
        c.fillRect(x + hw * (0.2 + 0.5 * hash(k)), r1, 1.5 + 2 * hash(k + 3), 40 + 60 * hash(k + 31));
        x += hw + gap * pxA + ((k + 1) % group === 0 ? gap * 3 * pxA : 0);
      }
    };
    for (const r of HOLES) holes(vOf(r.y0), vOf(r.y1), r.len, r.gap, r.from, r.to, r.group);
    // Long streaks from the casing down the shoulders.
    for (let i = 0; i < 90; i++) {
      const x = hash(i + 50) * w;
      const top = rowOf(GIRTH[13]!);
      const len = 30 + 90 * hash(i + 70);
      const g = c.createLinearGradient(0, top, 0, top + len);
      g.addColorStop(0, `rgba(110,58,26,${0.25 + 0.3 * hash(i + 90)})`);
      g.addColorStop(1, 'rgba(110,58,26,0)');
      c.fillStyle = g;
      c.fillRect(x, top, 2 + 3 * hash(i + 11), len);
    }
    // Gull Britannia (agent figures2): the anchor's recess in the bow, both sides: a dark hollow, the hawse pipe at its
    // head and the stock-less anchor housed in it, with rust run down from the pipe.
    for (const u of [(29.2 - STERN) / (BOW - STERN)]) {
      const x = u * w;
      const top = rowOf(vOf(1.25));
      const bot = rowOf(vOf(0.45));
      const hw = 0.55 * pxA;
      c.fillStyle = '#181b1b';
      c.beginPath();
      c.roundRect(x - hw, top, hw * 2, bot - top, hw * 0.6);
      c.fill();
      c.fillStyle = '#2c2a28';
      c.beginPath();
      c.ellipse(x, top + 6, hw * 0.38, 5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#3a3634';
      c.fillRect(x - 2.5, top + 8, 5, (bot - top) * 0.62);
      c.beginPath();
      c.moveTo(x - hw * 0.62, bot - 14);
      c.quadraticCurveTo(x, bot - 2, x + hw * 0.62, bot - 14);
      c.lineTo(x + hw * 0.5, bot - 20);
      c.quadraticCurveTo(x, bot - 10, x - hw * 0.5, bot - 20);
      c.fill();
      const g = c.createLinearGradient(0, bot, 0, bot + 70);
      g.addColorStop(0, 'rgba(125,62,26,0.6)');
      g.addColorStop(1, 'rgba(125,62,26,0)');
      c.fillStyle = g;
      c.fillRect(x - hw * 0.5, bot, hw, 70);
    }
  });
  a.region('deck', DECKR.x, DECKR.y, DECKR.w, DECKR.h, (c, w, h) => {
    // Fore-and-aft planks, weathered grey, with a dark gap between and butts staggered along.
    c.fillStyle = '#7d766a';
    c.fillRect(0, 0, w, h);
    const n = 26;
    for (let j = 0; j < n; j++) {
      const y = (j * h) / n;
      for (let x = -((j * 97) % 160); x < w; x += 160) {
        const v = 0.85 + 0.25 * hash(j * 31 + x);
        c.fillStyle = `rgb(${Math.round(132 * v)},${Math.round(124 * v)},${Math.round(110 * v)})`;
        c.fillRect(x + 1, y + 1, 158, h / n - 2);
      }
      c.fillStyle = '#26221d';
      c.fillRect(0, y, w, 1.2);
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = 'rgba(40,30,20,0.18)';
      c.fillRect(hash(i + 3) * w, hash(i + 5) * h, 30 + 80 * hash(i), 3);
    }
  });
  const out = towerOutline(0);
  const per = perimeter(out);
  const total = per[per.length - 1]!;
  a.region('tower', TOWERR.x, TOWERR.y, TOWERR.w, TOWERR.h, (c, w, h) => {
    c.fillStyle = '#4d5655';
    c.fillRect(0, 0, w, h);
    const vy = (y: number) => h * (1 - y / TOWER_V);
    // Plate seams and a row of drain holes at the coaming's foot; rust from them and from the spray lip.
    c.fillStyle = 'rgba(0,0,0,0.2)';
    for (const y of [0.55, 1.6, 2.6]) c.fillRect(0, vy(y), w, 1.5);
    for (let x = 0; x < w; x += (1.3 / total) * w) c.fillRect(x, vy(2.6), 1.5, vy(0) - vy(2.6));
    for (let x = 6, k = 0; x < w; x += (0.45 / total) * w, k++) {
      c.fillStyle = '#121414';
      c.beginPath();
      c.ellipse(x, vy(2.68), 4, 3, 0, 0, Math.PI * 2);
      c.fill();
      const len = 30 + 70 * hash(k + 5);
      const g = c.createLinearGradient(0, vy(2.68), 0, vy(2.68) + len);
      g.addColorStop(0, 'rgba(115,60,26,0.5)');
      g.addColorStop(1, 'rgba(115,60,26,0)');
      c.fillStyle = g;
      c.fillRect(x - 1, vy(2.68), 2 + 2 * hash(k), len);
    }
    for (let i = 0; i < 70; i++) {
      const len = 20 + 60 * hash(i + 200);
      const g = c.createLinearGradient(0, vy(3.6), 0, vy(3.6) + len);
      g.addColorStop(0, 'rgba(105,55,25,0.45)');
      g.addColorStop(1, 'rgba(105,55,25,0)');
      c.fillStyle = g;
      c.fillRect(hash(i + 300) * w, vy(3.6), 2, len);
    }
    // Her number on both sides of the tower, in cream, a little worn.
    for (const side of [1, -1]) {
      // The middle of each straight side of the outline: starboard runs from point 1 to 2, port from the last back to 0.
      const u = side > 0 ? (per[1]! + per[2]!) / 2 / total : (per[out.length - 1]! + per[out.length]!) / 2 / total;
      c.save();
      c.translate(u * w, vy(1.55));
      // (figures2) In plain white block figures, as the 1950s boats carried them, and a plain red star above.
      c.font = 'bold 118px Arial, Helvetica, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      // (signs) True on the plating: the skin's pixels are closer together round the tower than up it.
      c.scale((0.9 * 0.82 * (w / total)) / (h / TOWER_V), 0.82);
      c.fillStyle = '#f1f0ea';
      c.fillText('С-197', 0, 0);
      c.restore();
      const r = 0.3 * (w / total);
      const cy = vy(2.72);
      const ry = 0.3 * (h / TOWER_V);
      c.fillStyle = '#c4231a';
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const t = -Math.PI / 2 + (k * Math.PI) / 5;
        const f = k % 2 ? 0.4 : 1;
        c.lineTo(u * w + Math.cos(t) * r * f, cy + Math.sin(t) * ry * f);
      }
      c.closePath();
      c.fill();
    }
  });
  a.region('grating', 0, 830, 256, 180, (c, w, h) => {
    c.fillStyle = '#3b3630';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#7a6d5b';
    for (let x = 0; x < w; x += 9) c.fillRect(x, 0, 6, h);
    c.fillStyle = 'rgba(0,0,0,0.5)';
    for (let y = 0; y < h; y += 30) c.fillRect(0, y, w, 3);
  });
  // Stencils on the casing's planks (1.7 m across by 0.2 m): the planks run fore and aft, so across the plate.
  const stencil = (text: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    for (let x = 0, k = 0; x < w; x += 42, k++) {
      const v = 0.85 + 0.25 * hash(k + 501);
      c.fillStyle = `rgb(${Math.round(112 * v)},${Math.round(104 * v)},${Math.round(92 * v)})`;
      c.fillRect(x + 1, 0, 40, h);
      c.fillStyle = '#26221d';
      c.fillRect(x, 0, 1.5, h);
    }
    letter(c, w, h, text, null, 'rgba(232,228,214,0.82)', 'bold 46px Arial, sans-serif');
  };
  // (figures2) Her own crew's stencils now: "hatch" and "keep off".
  a.region('stencil1', 270, 830, 512, 60, stencil('ЛЮК'));
  a.region('stencil2', 270, 900, 512, 60, stencil('НЕ ХОДИТЬ'));
  whiteTexel(a);
  SKIN = a;
  return a;
}

// ------------------------------------------------------------------ the inside's paint

let INNER: Atlas | undefined;
function inner(): Atlas {
  if (INNER) return INNER;
  const a = new Atlas(1024, 1024);
  a.region('plate', 0, 0, 128, 128, (c, w, h) => {
    c.fillStyle = '#7a7e7f';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#9da1a2';
    c.lineWidth = 4;
    for (let i = 0; i < w; i += 21)
      for (let j = 0; j < h; j += 21) {
        c.beginPath();
        const flip = ((i + j) / 21) % 2;
        c.moveTo(i + 4, j + (flip ? 14 : 4));
        c.lineTo(i + 14, j + (flip ? 4 : 14));
        c.stroke();
      }
    c.fillStyle = '#3e4142';
    c.fillRect(0, 0, w, 3);
    c.fillRect(0, 0, 3, h);
    c.fillStyle = 'rgba(60,40,20,0.15)';
    c.fillRect(0, 0, w, h);
  });
  const wall = (fill: string, dado: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    // 1.2 m along by 2.6 m up: the plates, a seam at mid height, rivets down the frame's line, a grey dado.
    c.fillStyle = fill;
    c.fillRect(0, 0, w, h);
    const vy = (m: number) => h * (1 - m / 2.6);
    c.fillStyle = dado;
    c.fillRect(0, vy(0.45), w, h - vy(0.45));
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(0, vy(0.45), w, 2);
    c.fillStyle = 'rgba(0,0,0,0.16)';
    c.fillRect(0, vy(1.35), w, 2);
    c.fillRect(w / 2, vy(2.6), 2, vy(1.35) - vy(2.6));
    c.fillStyle = 'rgba(0,0,0,0.28)';
    for (let y = 6; y < h; y += 13) {
      c.beginPath();
      c.arc(9, y, 2.4, 0, Math.PI * 2);
      c.fill();
    }
    for (let x = 6; x < w; x += 13) {
      c.beginPath();
      c.arc(x, vy(1.35) - 6, 2.2, 0, Math.PI * 2);
      c.fill();
    }
    // Grime towards the plates, and a weep of rust here and there.
    const g = c.createLinearGradient(0, vy(0.9), 0, h);
    g.addColorStop(0, 'rgba(40,30,20,0)');
    g.addColorStop(1, 'rgba(40,30,20,0.3)');
    c.fillStyle = g;
    c.fillRect(0, vy(0.9), w, h - vy(0.9));
    for (let i = 0; i < 3; i++) {
      const x = 30 + hash(i + 17) * (w - 60);
      const gg = c.createLinearGradient(0, vy(1.35), 0, vy(0.6));
      gg.addColorStop(0, 'rgba(120,70,30,0.35)');
      gg.addColorStop(1, 'rgba(120,70,30,0)');
      c.fillStyle = gg;
      c.fillRect(x, vy(1.35), 3, vy(0.6) - vy(1.35));
    }
  };
  a.region('wall', 128, 0, 192, 416, wall('#e3dcc2', '#7d7b70'));
  a.region('wallG', 320, 0, 192, 416, wall('#b5c4ae', '#6c7468'));
  a.region('head', 512, 0, 192, 256, (c, w, h) => {
    c.fillStyle = '#e0d8bd';
    c.fillRect(0, 0, w, h);
    // Cork lagging: a fine speckle, and the seam of the frame.
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(120,95,60,${0.15 + 0.2 * hash(i)})`;
      c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 2, 2);
    }
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.fillRect(0, 0, 3, h);
  });
  a.region('bulk', 704, 0, 192, 160, (c, w, h) => {
    c.fillStyle = '#d6ceb2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#7d7b70';
    c.fillRect(0, h * (1 - 0.45 / 2.6), w, h);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 8; x < w; x += 12) {
      c.beginPath();
      c.arc(x, h * 0.5, 2, 0, Math.PI * 2);
      c.fill();
    }
    c.fillRect(0, h * 0.5 + 6, w, 2);
  });
  const dial = (red: boolean) => (c: CanvasRenderingContext2D, w: number) => {
    const r = w / 2;
    c.fillStyle = '#1d1d1b';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#f2ead0';
    c.beginPath();
    c.arc(r, r, r * 0.86, 0, Math.PI * 2);
    c.fill();
    if (red) {
      c.strokeStyle = '#b02a1e';
      c.lineWidth = r * 0.12;
      c.beginPath();
      c.arc(r, r, r * 0.68, -0.3, 0.7);
      c.stroke();
    }
    c.strokeStyle = '#1d1d1b';
    c.lineWidth = 2;
    for (let k = 0; k <= 10; k++) {
      const t = Math.PI * 0.75 + (k / 10) * Math.PI * 1.5;
      c.beginPath();
      c.moveTo(r + Math.cos(t) * r * 0.62, r + Math.sin(t) * r * 0.62);
      c.lineTo(r + Math.cos(t) * r * 0.8, r + Math.sin(t) * r * 0.8);
      c.stroke();
    }
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(r, r);
    const t = Math.PI * (red ? 1.6 : 1.1);
    c.lineTo(r + Math.cos(t) * r * 0.7, r + Math.sin(t) * r * 0.7);
    c.stroke();
  };
  a.region('dial', 896, 0, 128, 128, dial(false));
  a.region('dial2', 896, 128, 128, 128, dial(true));
  a.region('canvas', 704, 160, 128, 96, (c, w, h) => {
    c.fillStyle = '#bcb08a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,0.08)';
    for (let x = 0; x < w; x += 3) c.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
  });
  const planked = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#9a7a52';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += h / 4) {
      c.fillStyle = 'rgba(40,25,10,0.5)';
      c.fillRect(0, y, w, 2);
    }
    c.fillStyle = 'rgba(60,40,20,0.45)';
    c.fillRect(0, 0, 10, h);
    c.fillRect(w - 10, 0, 10, h);
  };
  a.region('crate', 0, 420, 256, 160, (c, w, h) => {
    planked(c, w, h);
    c.save();
    c.translate(w * 0.16, 0);
    letter(c, w * 0.68, h, 'ПРОВИАНТ', null, 'rgba(25,25,25,0.85)', 'bold 34px Arial, sans-serif');
    c.restore();
  });
  a.region('crate-end', 768, 420, 256, 160, planked);
  a.region('chart', 256, 420, 256, 160, (c, w, h) => {
    c.fillStyle = '#eee9d6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#bcd3d8';
    c.beginPath();
    c.moveTo(0, h * 0.3);
    for (let x = 0; x <= w; x += 16) c.lineTo(x, h * (0.3 + 0.2 * Math.sin(x * 0.05) + 0.1 * hash(x)));
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.fill();
    c.strokeStyle = 'rgba(60,60,60,0.5)';
    c.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, h);
      c.stroke();
    }
    c.strokeStyle = '#a3261b';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(30, h * 0.8);
    c.lineTo(140, h * 0.55);
    c.lineTo(220, h * 0.62);
    c.stroke();
  });
  a.region('books', 512, 420, 256, 64, (c, w, h) => {
    let x = 0;
    for (let i = 0; x < w; i++) {
      const bw = 8 + 10 * hash(i);
      const cols = ['#6b2a22', '#2b3d5a', '#4a5a32', '#7a6a42', '#3b2b20', '#8a7a62'];
      c.fillStyle = cols[i % cols.length]!;
      c.fillRect(x, h * (0.1 * hash(i + 9)), bw - 1, h);
      x += bw;
    }
  });
  a.region('smoking', 0, 600, 512, 56, (c, w, h) => letter(c, w, h, 'RAUCHEN VERBOTEN', '#e3dcc2', '#1d1d1d', 'bold 40px Arial, sans-serif', { aspect: 1.12 / 0.2 }));
  a.region('escape', 0, 660, 512, 56, (c, w, h) => letter(c, w, h, 'NOTAUSSTIEG', '#e3dcc2', '#1d1d1d', 'bold 40px Arial, sans-serif', { aspect: 1.2 / 0.2 }));
  a.region('heads', 0, 720, 256, 56, (c, w, h) => letter(c, w, h, 'ГАЛЬЮН', '#e3dcc2', '#1d1d1d', 'bold 40px Arial, sans-serif', { aspect: 0.6 / 0.16 }));
  a.region('alarm', 256, 720, 256, 56, (c, w, h) => letter(c, w, h, 'ALARM', '#d9bf3c', '#151515', 'bold 42px Arial, sans-serif', { aspect: 0.42 / 0.13 }));
  a.region('tubes', 512, 600, 256, 56, (c, w, h) => letter(c, w, h, 'ROHR 1   ROHR 2', '#e3dcc2', '#1d1d1d', 'bold 34px Arial, sans-serif', { aspect: 1.4 / 0.2 }));
  a.region('planks', 0, 780, 512, 128, (c, w, h) => {
    // The jetty's deck: planks across it, weathered, a dark gap between each, nails at the joists.
    c.fillStyle = '#231c15';
    c.fillRect(0, 0, w, h);
    const n = 12;
    for (let i = 0; i < n; i++) {
      const v = 0.75 + 0.3 * hash(i + 41);
      c.fillStyle = `rgb(${Math.round(110 * v)},${Math.round(88 * v)},${Math.round(64 * v)})`;
      c.fillRect((i * w) / n, 0, w / n - 3, h);
      c.fillStyle = 'rgba(20,15,10,0.6)';
      for (const y of [h * 0.15, h * 0.85]) c.fillRect((i * w) / n + w / n / 2 - 2, y, 3, 3);
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(40,30,20,0.25)';
      c.fillRect(hash(i) * w, hash(i + 3) * h, 2, 20 + 40 * hash(i + 5));
    }
  });
  whiteTexel(a);
  INNER = a;
  return a;
}

let MATS: ReturnType<typeof makeMats> | undefined;
function makeMats() {
  const skinTex = skin().texture();
  const innerTex = inner().texture();
  if (skinTex) shared(skinTex);
  if (innerTex) shared(innerTex);
  const outside = paintedMaterial(skinTex, 0.7, 0.05);
  outside.name = 's197';
  const lit = lampLitMaterial(innerTex, 0xffd7a0, 0.62, 0.72);
  lit.name = 's197-inside';
  const props = paintedMaterial(innerTex, 0.85, 0.05);
  props.name = 'm4-props';
  return sharedAll({
    outside,
    lit,
    props,
    glow: new THREE.MeshBasicMaterial({ color: 0xffb860, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }),
    pool: new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending }),
    lantern: new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: new THREE.Color(0xffc260), emissiveIntensity: 3 }),
    tea: new THREE.MeshStandardMaterial({ color: 0x6b3d1c, roughness: 0.12, emissive: new THREE.Color(0x3a2010), emissiveIntensity: 0.6 }),
  });
}
function MAT() {
  return (MATS ??= makeMats());
}

// ------------------------------------------------------------------ outside

/** Her hull, both sides, lofted through the sections, with the skin's u along her and v round the girth. */
function hullSides(m: Mesher, sk: Atlas): void {
  const as = steps(STERN, BOW, 0.5, [29.7, 29.9, 30.1, -27.7, -27.9, -28.1, 32.4, 32.9, 33.1, 33.3]);
  const secs = as.map((a) => sectionAt(a));
  for (const side of [1, -1]) {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const n = SECTION.length;
    as.forEach((a, i) => {
      // (airnavy) The same for both sides: port's ran the other way, and each side had an anchor painted aft as well.
      const u = (a - STERN) / (BOW - STERN);
      for (let j = 0; j < n; j++) {
        const [c, y] = secs[i]![j]!;
        pos.push(side * c, y, -a);
        uv.push(...sk.uv('side', u, GIRTH[j]!));
      }
    });
    for (let i = 0; i + 1 < as.length; i++)
      for (let j = 0; j + 1 < n; j++) {
        const p = i * n + j;
        const q = p + n;
        // Outward on each side (the stations run towards the bow, −z; the points up the girth).
        if (side > 0) idx.push(p, q, p + 1, q, q + 1, p + 1);
        else idx.push(p, p + 1, q, q, p + 1, q + 1);
      }
    // Close the ends: a fan to the centreline at the stern's last section and the bow's.
    for (const end of [0, as.length - 1]) {
      const base = pos.length / 3;
      const a = as[end]!;
      const s = secs[end]!;
      pos.push(0, (s[0]![1] + s[n - 1]![1]) / 2, -a);
      uv.push(...sk.uv('side', (a - STERN) / (BOW - STERN), 0.5));
      for (let j = 0; j + 1 < n; j++) {
        const p = end * n + j;
        const fwd = end > 0;
        if ((side > 0) !== fwd) idx.push(base, p, p + 1);
        else idx.push(base, p + 1, p);
      }
      // (airnavy) And up to the casing's own middle line: without it her stern had a notch cut in it.
      pos.push(0, s[n - 1]![1], -a);
      uv.push(...sk.uv('side', (a - STERN) / (BOW - STERN), 1));
      if ((side > 0) !== end > 0) idx.push(base, end * n + n - 1, base + 1);
      else idx.push(base, base + 1, end * n + n - 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    m.add(g, C.white, undefined, { uv: 'own' });
  }
}

/** The casing's slatted deck, with the loading hatch left open. */
function casingDeck(m: Mesher, sk: Atlas): void {
  const as = steps(STERN + 0.2, BOW - 0.15, 0.5, [HATCH.a0, HATCH.a1, 29.7, 29.9, 30.1, -27.7, -27.9, -28.1]);
  for (let i = 0; i + 1 < as.length; i++) {
    const a0 = as[i]!;
    const a1 = as[i + 1]!;
    const w0 = deckHalf(a0);
    const w1 = deckHalf(a1);
    const y0 = deckY(a0) + 0.005;
    const y1 = deckY(a1) + 0.005;
    const inHatch = (a0 + a1) / 2 > HATCH.a0 && (a0 + a1) / 2 < HATCH.a1;
    const strips: [number, number][] = inHatch
      ? [
          [-1, HATCH.c0],
          [HATCH.c1, 1],
        ]
      : [[-1, 1]];
    for (const [s0, s1] of strips) {
      // s is −1..1 of the breadth, or a hatch edge in metres (inside the breadth everywhere it matters).
      const c00 = s0 === -1 ? -w0 : s0;
      const c01 = s0 === -1 ? -w1 : s0;
      const c10 = s1 === 1 ? w0 : s1;
      const c11 = s1 === 1 ? w1 : s1;
      const u0 = (a0 - STERN) / (BOW - STERN);
      const u1 = (a1 - STERN) / (BOW - STERN);
      const v = (c: number) => (c + 1.82) / 3.64;
      const g = new THREE.BufferGeometry();
      const P0: P3 = [c00, y0, -a0];
      const P1: P3 = [c10, y0, -a0];
      const P2: P3 = [c11, y1, -a1];
      const P3_: P3 = [c01, y1, -a1];
      g.setAttribute('position', new THREE.Float32BufferAttribute([...P0, ...P1, ...P2, ...P0, ...P2, ...P3_], 3));
      const t0 = sk.uv('deck', u0, v(c00));
      const t1 = sk.uv('deck', u0, v(c10));
      const t2 = sk.uv('deck', u1, v(c11));
      const t3 = sk.uv('deck', u1, v(c01));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([...t0, ...t1, ...t2, ...t0, ...t2, ...t3], 2));
      g.computeVertexNormals();
      m.add(g, C.white, undefined, { uv: 'own' });
    }
  }
  // The casing's edge: a thin rubbing bar along each side, and stencils by the hatch.
  for (const side of [-1, 1]) {
    for (let a = STERN + 0.6; a < BOW - 1; a += 1) {
      const b = Math.min(a + 1, BOW - 1);
      m.rod(C.greyDark, 0.035, [side * deckHalf(a), deckY(a) - 0.02, -a], [side * deckHalf(b), deckY(b) - 0.02, -b], 5);
    }
  }
  quad(m, C.white, P(HATCH.a0 - 0.9, -0.85, DECK + 0.012), P(HATCH.a0 - 0.9, 0.85, DECK + 0.012), P(HATCH.a0 - 0.7, 0.85, DECK + 0.012), P(HATCH.a0 - 0.7, -0.85, DECK + 0.012), [0, 1, 0], sk, 'stencil1');
  quad(m, C.white, P(-24.3, -0.85, DECK + 0.012), P(-24.3, 0.85, DECK + 0.012), P(-24.1, 0.85, DECK + 0.012), P(-24.1, -0.85, DECK + 0.012), [0, 1, 0], sk, 'stencil2');
}

/** A ring of the tower's outline at height y (outset d), as points (x, y, z) in the prop's frame. */
function towerRing(d: number, h: number): P3[] {
  return towerOutline(d).map(([c, a]) => P(a, c, h));
}

/** (figures2) The plan of the fin's after housing (c, a): a rounded front, straight sides, a tapered tail. */
const FAIR = { a0: -13.95, a1: -11.65, half: 0.46, top: 1.95 };
function fairingOutline(k: number): [number, number][] {
  const pts: [number, number][] = [];
  const { a0, a1, half } = FAIR;
  const w = half * k;
  const nose = a1 - 0.5;
  // Starboard side from the tail to the nose, round the front, and back down to port.
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    pts.push([w * Math.sin((t * Math.PI) / 2) ** 0.6 * (0.18 + 0.82 * t), a0 + (nose - 0.3 - a0) * t]);
  }
  for (let i = 1; i <= 7; i++) {
    const t = (i / 7) * (Math.PI / 2);
    pts.push([w * Math.cos(t), nose - 0.3 + (a1 - nose + 0.3) * Math.sin(t) * (0.92 + 0.08 * k)]);
  }
  const n = pts.length;
  for (let i = n - 2; i >= 0; i--) pts.push([-pts[i]![0], pts[i]![1]]);
  return pts;
}
function fairing(m: Mesher): void {
  const rings: [number, number][] = [
    [1.0, BRIDGE],
    [1.0, BRIDGE + FAIR.top - 0.35],
    [0.86, BRIDGE + FAIR.top - 0.08],
    [0.62, BRIDGE + FAIR.top],
  ];
  const pos: number[] = [];
  const idx: number[] = [];
  const outs = rings.map(([k, h]) => fairingOutline(k).map(([c, a]) => P(a, c, h)));
  const n = outs[0]!.length;
  for (const ring of outs) for (const p of ring) pos.push(...p);
  for (let r = 0; r + 1 < outs.length; r++)
    for (let i = 0; i + 1 < n; i++) {
      const p = r * n + i;
      const q = p + n;
      idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
  // The top: a fan from its middle.
  const mid = pos.length / 3;
  pos.push(...P((FAIR.a0 + FAIR.a1) / 2 + 0.2, 0, BRIDGE + FAIR.top + 0.02));
  const last = (outs.length - 1) * n;
  for (let i = 0; i + 1 < n; i++) idx.push(mid, last + i, last + i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  m.add(g, 0x4a5251);
  // A seam round it and the drain slots at its foot.
  for (const side of [-1, 1]) {
    m.box(0x232828, 0.02, 0.08, 1.3, side * FAIR.half, Y(BRIDGE) + 0.32, -(FAIR.a0 + 1.05));
    m.box(0x2e3434, 0.012, 0.03, 1.9, side * (FAIR.half + 0.005), Y(BRIDGE + 1.1), -(FAIR.a0 + 1.2));
  }
  // Out of its top: the attack periscope (slim, raised), the search periscope (stouter, housed low), the snort's head
  // and the radar mast with its little dish, each in its collar.
  const top = BRIDGE + FAIR.top;
  const masts: [number, number, number, number][] = [
    [-11.95, 0.07, 0.055, 1.75],
    [-12.45, 0.1, 0.09, 0.85],
    [-13.0, 0.13, 0.12, 1.1],
    [-13.5, 0.06, 0.05, 1.45],
  ];
  for (const [a, r0, r1, len] of masts) {
    m.post(0x2c3131, r0 + 0.04, r0 + 0.04, Y(top) - 0.02, Y(top) + 0.1, 0, -a, 10);
    m.post(0x3b4342, r0, r1, Y(top), Y(top) + len, 0, -a, 10);
  }
  // The attack periscope's head and window; the search periscope's head; the snort's cowl; the radar's dish.
  m.box(0x3b4342, 0.1, 0.22, 0.12, 0, Y(top) + 1.83, 11.95);
  m.box(C.black, 0.06, 0.07, 0.02, 0, Y(top) + 1.87, 11.95 - 0.065);
  m.add(new THREE.SphereGeometry(0.11, 10, 6).translate(0, Y(top) + 0.88, 12.45), 0x3b4342);
  m.box(0x2c3131, 0.34, 0.2, 0.42, 0, Y(top) + 1.15, 13.0 + 0.08);
  m.add(new THREE.CylinderGeometry(0.2, 0.06, 0.12, 12, 1, true).rotateX(Math.PI / 2).translate(0, Y(top) + 1.5, 13.5 - 0.06), 0x3b4342);
}

/** The conning tower: flared foot, body, coaming with a spray lip (no coaming across the open aft platform). */
function conningTower(m: Mesher, sk: Atlas): void {
  const out0 = towerOutline(0);
  const per = perimeter(out0);
  const total = per[per.length - 1]!;
  // Rings: (outset, height, v), outside up and over the lip and down the inside of the coaming.
  const rings: [number, number][] = [
    [0.16, DECK],
    [0.05, DECK + 0.45],
    [0, DECK + 0.8],
    [0, BRIDGE],
    [0, BRIDGE + 0.95],
    [0.1, BRIDGE + 1.0],
    [0.12, BRIDGE + 1.05],
    [-0.08, BRIDGE + 1.05],
    [-0.08, BRIDGE],
  ];
  const n = out0.length;
  for (let r = 0; r + 1 < rings.length; r++) {
    const A = towerRing(rings[r]![0], rings[r]![1]);
    const B = towerRing(rings[r + 1]![0], rings[r + 1]![1]);
    const vA = Math.min(1, (rings[r]![1] - DECK) / TOWER_V);
    const vB = Math.min(1, (rings[r + 1]![1] - DECK) / TOWER_V);
    const coaming = rings[r]![1] >= BRIDGE - 1e-3;
    for (let i = 0; i < n; i++) {
      // The aft edge (point 0 to 1) has no coaming: the platform there is open behind a rail.
      if (i === 0 && coaming) continue;
      const j = (i + 1) % n;
      const u0 = per[i]! / total;
      const u1 = per[i + 1]! / total;
      // Outward: away from the tower's middle. The inner faces (the last two rings) face in.
      const mid: P3 = [(A[i]![0] + A[j]![0]) / 2, 0, (A[i]![2] + A[j]![2]) / 2];
      const ctr = P((TOWER.a0 + TOWER.a1) / 2, 0, DECK);
      const nOut: [number, number, number] = [mid[0] - ctr[0], 0, mid[2] - ctr[2]];
      const inward = r >= 7;
      const top = r === 6;
      const nrm: P3 = top ? [0, 1, 0] : inward ? [-nOut[0], 0, -nOut[2]] : nOut;
      quad(m, C.white, A[i]!, A[j]!, B[j]!, B[i]!, nrm, sk, 'tower', [u0, vA, u1, vB]);
    }
  }
  // The roof of the body: the bridge's floor, a grating round the shaft.
  const fl = towerOutline(-0.08);
  const shape = new THREE.Shape(fl.map(([c, a]) => new THREE.Vector2(c, a)));
  const hole = new THREE.Path();
  hole.moveTo(SHAFT.c0, SHAFT.a0);
  hole.lineTo(SHAFT.c1, SHAFT.a0);
  hole.lineTo(SHAFT.c1, SHAFT.a1);
  hole.lineTo(SHAFT.c0, SHAFT.a1);
  hole.closePath();
  shape.holes.push(hole);
  const floor = new THREE.ShapeGeometry(shape, 6);
  const fuv = floor.getAttribute('uv');
  for (let i = 0; i < fuv.count; i++) {
    const [u, v] = sk.uv('grating', (fuv.getX(i) + 1.5) / 3, (fuv.getY(i) - TOWER.a0) / 9);
    fuv.setXY(i, u, v);
  }
  // Shape (c, a) to the frame: x = c, z = −a, at the bridge's floor.
  floor.rotateX(-Math.PI / 2);
  floor.translate(0, Y(BRIDGE) + 0.01, 0);
  m.add(floor, C.white, undefined, { uv: 'own' });
  // The shaft's coaming, and a rim round the base of the tower.
  for (const [a0, a1, c0, c1] of [
    [SHAFT.a0 - 0.06, SHAFT.a1 + 0.06, SHAFT.c0 - 0.06, SHAFT.c0],
    [SHAFT.a0 - 0.06, SHAFT.a1 + 0.06, SHAFT.c1, SHAFT.c1 + 0.06],
    [SHAFT.a0 - 0.06, SHAFT.a0, SHAFT.c0, SHAFT.c1],
    [SHAFT.a1, SHAFT.a1 + 0.06, SHAFT.c0, SHAFT.c1],
  ] as const)
    m.box(C.greyDark, c1 - c0, 0.14, a1 - a0, (c0 + c1) / 2, Y(BRIDGE) + 0.07, -(a0 + a1) / 2);
  // The aft platform's rail: stanchions and two rails across the open back and round its corners.
  const ra = TOWER.a0 + 0.06;
  for (let c = -TOWER.half; c <= TOWER.half + 0.01; c += TOWER.half / 2) m.rod(C.greyDark, 0.022, P(ra, c, BRIDGE + 0.02), P(ra, c, BRIDGE + 1.05), 5);
  for (const h of [0.55, 1.05]) m.rod(C.greyDark, 0.02, P(ra, -TOWER.half, BRIDGE + h), P(ra, TOWER.half, BRIDGE + h), 5);
  // Gull Britannia (agent figures2): the fin of a 1950s boat. Where the wartime boat had an open platform and a gun
  // behind the bridge, a faired housing rises over the periscopes' and masts' standards, narrow and streamlined, and the
  // periscopes, the snort and the radar mast stand out of its top. Aft of the shaft (the gull's way down) and of the
  // bridge's perch; drawn only (the solids end at the coaming, as before).
  fairing(m);
  // The direction-finder's loop on the bridge, to port; the binocular pedestal at the front; a compass.
  const df = P(-7.6, -0.95, BRIDGE);
  m.post(C.greyDark, 0.04, 0.035, df[1], df[1] + 1.4, df[0], df[2], 6);
  m.add(new THREE.TorusGeometry(0.3, 0.025, 6, 20).rotateY(Math.PI / 2).translate(df[0], df[1] + 1.72, df[2]), C.greyDark);
  const bp = P(TOWER.a1 - 0.55, 0, BRIDGE);
  m.post(C.greyDark, 0.09, 0.07, bp[1], bp[1] + 1.15, bp[0], bp[2], 8);
  m.box(C.black, 0.28, 0.12, 0.18, bp[0], bp[1] + 1.2, bp[2]);
  m.post(C.brass, 0.12, 0.1, bp[1], bp[1] + 0.95, -0.5, bp[2] - 0.6, 10);
  m.add(new THREE.SphereGeometry(0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(-0.5, bp[1] + 0.95, bp[2] - 0.6), C.brass);
  // Footholds up the tower's side, and handrails by them.
  for (const side of [-1, 1])
    for (let k = 0; k < 6; k++) {
      const h = DECK + 0.35 + k * 0.38;
      m.box(C.greyDark, 0.06, 0.04, 0.32, side * (TOWER.half + 0.05), Y(h), -(TOWER.a0 + RUNGS_AT));
    }
  // The bridge lamp's bracket (the lamp itself glows: it is in the lamplit mesh).
  m.rod(C.greyDark, 0.02, P(TOWER.a1 - 0.3, 0.9, BRIDGE + 1.05), P(TOWER.a1 - 0.3, 0.9, BRIDGE + 1.17), 5);
  // The ensign staff at the stern.
  m.post(C.wood, 0.04, 0.03, deckY(-28.6), deckY(-28.6) + 2.3, 0, 28.6, 6);
}

/** The deck gun on its pedestal forward of the tower, trained fore and aft, a tampion in its muzzle. */
function deckGun(m: Mesher): void {
  const z = 3;
  const y = DECK_Y;
  m.post(C.greyDark, 0.5, 0.44, y, y + 0.12, 0, z, 18);
  m.post(C.grey, 0.32, 0.26, y + 0.12, y + 0.62, 0, z, 14);
  m.post(C.greyDark, 0.36, 0.36, y + 0.62, y + 0.72, 0, z, 14);
  // The cradle and its trunnions, the barrel, the recoil cylinders above it, the breech behind.
  m.box(C.grey, 0.55, 0.36, 0.95, 0, y + 0.95, z);
  for (const s of [-1, 1]) m.box(C.grey, 0.12, 0.42, 0.42, s * 0.32, y + 0.88, z);
  m.add(new THREE.CylinderGeometry(0.075, 0.1, 3.4, 12).rotateX(Math.PI / 2).translate(0, y + 1.0, z - 2.0), C.greyDark);
  m.add(new THREE.CylinderGeometry(0.095, 0.095, 0.25, 12).rotateX(Math.PI / 2).translate(0, y + 1.0, z - 3.6), C.greyDark);
  m.add(new THREE.CircleGeometry(0.07, 10).rotateY(Math.PI).translate(0, y + 1.0, z - 3.73), C.red);
  for (const s of [-1, 1]) m.add(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8).rotateX(Math.PI / 2).translate(s * 0.13, y + 1.17, z - 0.75), C.grey);
  m.box(C.greyDark, 0.3, 0.3, 0.38, 0, y + 1.0, z + 0.62);
  // The layers' handwheels and seats.
  for (const s of [-1, 1]) {
    m.add(new THREE.TorusGeometry(0.13, 0.015, 4, 14).rotateY(Math.PI / 2).translate(s * 0.42, y + 0.9, z + 0.15), C.greyDark);
    m.box(C.greyDark, 0.25, 0.05, 0.22, s * 0.55, y + 0.62, z + 0.45);
  }
}

/** Her lines: from her bollard at the first station to the jetty's at the second. */
const MOORING = [
  [27, 26.5],
  [24, 17.5],
  [-20, -9.5],
  [-27, -27.5],
] as const;
function mooringLines(): { from: P3; to: P3; sag: number }[] {
  return MOORING.map(([a, ja]) => ({ from: [deckHalf(a) - 0.35, deckY(a) + 0.22, -a], to: [5.85, DECK_Y + 0.4, -ja], sag: 0.55 + Math.abs(a - ja) * 0.02 }));
}

/** Bollards along the casing, the jumping wires with their insulators, stanchions, and the net-cutter at the stem. */
function casingFittings(m: Mesher, moored: boolean): void {
  for (const a of [27, 24, -20, -27]) {
    const y = deckY(a);
    for (const s of [-1, 1]) {
      const c = s * (deckHalf(a) - 0.35);
      m.post(C.iron, 0.11, 0.1, y, y + 0.28, c, -a - 0.22, 10);
      m.post(C.iron, 0.11, 0.1, y, y + 0.28, c, -a + 0.22, 10);
      m.box(C.iron, 0.18, 0.06, 0.6, c, y + 0.03, -a);
    }
  }
  // Jumping wires: the stem head to the tower's front, the tower's back to the ensign staff; insulators in each.
  const stem: P3 = [0, deckY(BOW - 0.6) + 1.05, -(BOW - 0.6)];
  const twrF: P3 = P(TOWER.a1 - 0.2, 0, BRIDGE + 2.2);
  const twrA: P3 = P(TOWER.a0 + 0.2, 0, BRIDGE + 1.7);
  const aft: P3 = [0, deckY(-28.6) + 2.2, 28.6];
  for (const [p, q] of [
    [stem, twrF],
    [twrA, aft],
  ] as const) {
    m.rod(C.iron, 0.014, p, q, 4);
    for (const t of [0.25, 0.7]) m.add(new THREE.SphereGeometry(0.06, 6, 4).scale(1, 1, 2.2).translate(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t), C.cream);
  }
  // A post at the tower's front for the wire, and the net-cutter at the stem: a saw-toothed plate.
  m.rod(C.greyDark, 0.04, P(TOWER.a1 - 0.2, 0, BRIDGE + 1.05), twrF, 6);
  m.add(
    new THREE.ExtrudeGeometry(
      new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.6, 0), new THREE.Vector2(1.5, 0.15), new THREE.Vector2(1.3, 0.12), new THREE.Vector2(1.1, 0.42), new THREE.Vector2(0.9, 0.38), new THREE.Vector2(0.6, 0.85), new THREE.Vector2(0.2, 1.05), new THREE.Vector2(0, 1.05)]),
      { depth: 0.05, bevelEnabled: false },
    )
      .rotateY(Math.PI / 2)
      .translate(-0.025, deckY(BOW - 1.6), -(BOW - 1.65)),
    C.greyDark,
  );
  // Stanchions and a wire along the casing's edges, the gap at the gangplank left clear.
  for (const side of [-1, 1]) {
    let prev: P3 | undefined;
    for (let a = -24.2; a <= 24; a += 2.2) {
      const near = (a > TOWER.a0 - 0.6 && a < TOWER.a1 + 0.6) || (side > 0 && a > 11.6 && a < 16.2) || (a > -4.2 && a < -1.6);
      if (near) {
        prev = undefined;
        continue;
      }
      const c = side * (deckHalf(a) - 0.06);
      const top: P3 = [c, DECK_Y + 0.85, -a];
      m.rod(C.greyDark, 0.02, [c, DECK_Y, -a], top, 5);
      if (prev) sagging(m, C.iron, 0.01, prev, top, 0.05, 3, 4);
      prev = top;
    }
  }
  if (!moored) return;
  // Her lines to the jetty's bollards: bow and stern lines and two springs, sagging and wet at the bight.
  for (const l of mooringLines()) sagging(m, C.rope, 0.03, l.from, l.to, l.sag, 10, 6);
  // Gull Britannia (agent figures2): fenders. Old tyres hung from the casing's edge on the jetty side, against her
  // tanks' shoulders, and timber camels floating between her and the jetty's piles to hold her off.
  for (const a of [-17.5, -6.5, 5.5, 21.5]) {
    const top: P3 = [deckHalf(a) - 0.1, DECK_Y + 0.05, -a];
    const tyre: P3 = [3.22, Y(W + 0.55), -a];
    m.rod(C.ropeWet, 0.018, top, [tyre[0] - 0.05, tyre[1] + 0.32, tyre[2]], 4);
    m.add(new THREE.TorusGeometry(0.27, 0.1, 6, 14).rotateY(Math.PI / 2).rotateZ(0.12).translate(...tyre), C.black);
  }
  for (const a of [-14, 2.5, 22.5]) {
    m.box(0x3a2f24, 2.05, 0.42, 3.6, 4.32, Y(W) + 0.08, -a);
    for (const s of [-1, 1]) m.box(0x2a221a, 2.1, 0.08, 0.16, 4.32, Y(W) + 0.3, -a + s * 1.5);
    m.box(0x33452f, 2.06, 0.1, 3.61, 4.32, Y(W) - 0.07, -a);
  }
}

/** (figures2) The jack staff, forward to port of the bow's perch, bare (no colours shown here). */
function jackStaff(m: Mesher): void {
  const a = 30.9;
  const c = -0.95;
  m.post(C.wood, 0.035, 0.025, deckY(a), deckY(a) + 1.9, c, -a, 6);
  m.add(new THREE.SphereGeometry(0.045, 8, 6).translate(c, deckY(a) + 1.93, -a), C.brass);
  m.box(C.iron, 0.16, 0.05, 0.16, c, deckY(a) + 0.025, -a);
}

/** Everything outside in one geometry. */
function buildOutside(moored: boolean): { geometry: THREE.BufferGeometry; solid: number } {
  const sk = skin();
  const m = new Mesher();
  hullSides(m, sk);
  casingDeck(m, sk);
  conningTower(m, sk);
  deckGun(m);
  casingFittings(m, moored);
  jackStaff(m);
  // (figures2) The box the seated deckhand sits on (he is drawn while she lies alongside).
  if (moored) {
    const s0 = DECKHANDS[1]!;
    m.box(0x4a3a26, 0.62, 0.42, 0.46, s0.c, DECK_Y + 0.21, -(s0.a - 0.12));
    m.box(0x3a2c1c, 0.64, 0.05, 0.48, s0.c, DECK_Y + 0.4, -(s0.a - 0.12));
  }
  // The open loading hatch's coaming.
  for (const [a0, a1, c0, c1] of [
    [HATCH.a0 - 0.08, HATCH.a1 + 0.08, HATCH.c0 - 0.08, HATCH.c0],
    [HATCH.a0 - 0.08, HATCH.a1 + 0.08, HATCH.c1, HATCH.c1 + 0.08],
    [HATCH.a0 - 0.08, HATCH.a0, HATCH.c0, HATCH.c1],
    [HATCH.a1, HATCH.a1 + 0.08, HATCH.c0, HATCH.c1],
  ] as const)
    m.box(C.greyDark, c1 - c0, 0.25, a1 - a0, (c0 + c1) / 2, DECK_Y + 0.125, -(a0 + a1) / 2);
  // (airnavy) Her fine gear last: drawn within GEAR_M of her, in the same draw.
  const solid = m.vertices;
  const shape: S197Shape = { stern: STERN, section: sectionAt, deckHalf, deckY, outline: towerOutline, fair: FAIR };
  s197Gear(m, shape, HOLES);
  if (moored) s197Lines(m, shape, mooringLines(), MOORING.map(([a]) => ({ a, c: deckHalf(a) - 0.35 })));
  return { geometry: m.build(), solid };
}

// ------------------------------------------------------------------ inside

const WALL_TILE = 1.2;
const frac = (x: number, p: number) => ((x % p) + p) % p;

/** Where the lamps are: under the deckhead every 2.6 m, a little to starboard of the passage. */
function bulbs(): Bulb[] {
  const out: Bulb[] = [];
  for (const k of COMPARTMENTS) for (let a = k.a0 + 1.2; a < k.a1 - 0.6; a += 2.6) out.push({ x: 0.55, y: Y(CEIL) - 0.16, z: -a, r: 1.7, k: 1.05 });
  return out;
}

/**
 * A crate: planks, battens and the stencil on its two long faces (the `crate` region; its ends, top and foot are bare).
 * (signs) A long face takes as much of the region's middle as has the face's own shape: the word was once on all six,
 * drawn half as wide as it is on one and half as wide again on the next.
 */
function crateBox(m: Mesher, ia: Atlas, w: number, h: number, d: number, at: P3, ry = 0): void {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv');
  const long = Math.max(w, d) / h / 1.6;
  const [cu, cv] = [Math.max(0.7, Math.min(1, long)), Math.max(0.3, Math.min(1, 1 / long))];
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4); // +x, -x, +y, -y, +z, -z
    const marked = w >= d ? face >= 4 : face < 2;
    const [u, v] = marked ? ia.uv('crate', 0.5 + (uv.getX(i) - 0.5) * cu, 0.5 + (uv.getY(i) - 0.5) * cv) : ia.uv('crate-end', uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
  if (ry) g.rotateY(ry);
  g.translate(at[0], at[1], at[2]);
  m.add(g, C.white, undefined, { uv: 'own', flat: true });
}

/** A gauge on a wall: bezel and face, facing `n` (x or z). */
function gauge(m: Mesher, ia: Atlas, at: P3, r: number, n: 'x+' | 'x-' | 'z+' | 'z-', red = false): void {
  const face = ia.mapInto(new THREE.CircleGeometry(r, 16), red ? 'dial2' : 'dial');
  const rim = new THREE.TorusGeometry(r, r * 0.14, 4, 16);
  const back = new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.05, 14).rotateX(Math.PI / 2).translate(0, 0, -0.03);
  const turn = (g: THREE.BufferGeometry) => {
    if (n === 'x+') g.rotateY(Math.PI / 2);
    else if (n === 'x-') g.rotateY(-Math.PI / 2);
    else if (n === 'z-') g.rotateY(Math.PI);
    return g.translate(at[0], at[1], at[2]);
  };
  m.add(turn(face), C.white, undefined, { uv: 'own' });
  m.add(turn(rim), red ? C.brass : C.iron);
  m.add(turn(back), C.iron);
}

/** A painted plate of words on a wall (a region of the inside's atlas), facing `n`. */
function plate(m: Mesher, ia: Atlas, region: string, at: P3, w: number, h: number, n: 'x+' | 'x-' | 'z+' | 'z-'): void {
  const g = ia.mapInto(new THREE.PlaneGeometry(w, h), region);
  if (n === 'x+') g.rotateY(Math.PI / 2);
  else if (n === 'x-') g.rotateY(-Math.PI / 2);
  else if (n === 'z-') g.rotateY(Math.PI);
  g.translate(at[0], at[1], at[2]);
  m.add(g, C.white, undefined, { uv: 'own' });
}

/** Comrade Coco asleep on the wardroom's cushion: how large she is drawn (File 5 draws her half as large again; the cushion is 0.55 m wide) and how she is turned. */
const COCO_ASLEEP = { scale: 1.3, turn: 0.6 } as const;

function buildInside(m: Mesher, ia: Atlas): void {
  const w = INSIDE;
  const fy = Y(FLOOR);
  const cy = Y(CEIL);
  const hh = CEIL - FLOOR;
  const inHatch = (a: number, c: number) => a > HATCH.a0 && a < HATCH.a1 && c > HATCH.c0 && c < HATCH.c1;
  const inShaft = (a: number, c: number) => a > SHAFT.a0 && a < SHAFT.a1 && c > SHAFT.c0 && c < SHAFT.c1;
  for (const k of COMPARTMENTS) {
    const green = k.id === 'control' || k.id === 'wireless';
    const region = green ? 'wallG' : 'wall';
    const A = steps(k.a0, k.a1, 0.4);
    // The walls, in cells (for the baked light), the tile 1.2 m along.
    const H = steps(FLOOR, CEIL, 0.65);
    const wallUv = (a0: number, a1: number, h0: number, h1: number) => {
      const u0 = frac(a0, WALL_TILE) / WALL_TILE;
      return [u0, (h0 - FLOOR) / hh, u0 + (a1 - a0) / WALL_TILE, (h1 - FLOOR) / hh] as const;
    };
    cellGrid(m, C.white, A, H, (a, h) => P(a, w, h), [-1, 0, 0], ia, region, wallUv);
    cellGrid(m, C.white, A, H, (a, h) => P(a, -w, h), [1, 0, 0], ia, region, wallUv);
    // The plates and the deckhead (holes for the hatch and the shaft).
    const Ah = steps(k.a0, k.a1, 0.4, [HATCH.a0, HATCH.a1, SHAFT.a0, SHAFT.a1]);
    const Cf = steps(-w, w, 0.4);
    const Cc = steps(-w, w, 0.4, [HATCH.c0, HATCH.c1, SHAFT.c0, SHAFT.c1]);
    cellGrid(m, C.white, A, Cf, (a, c) => P(a, c, FLOOR), [0, 1, 0], ia, 'plate');
    cellGrid(
      m,
      C.white,
      Ah,
      Cc,
      (a, c) => P(a, c, CEIL),
      [0, -1, 0],
      ia,
      'head',
      (a0, a1, c0, c1) => {
        const u0 = frac(a0, WALL_TILE) / WALL_TILE;
        return [u0, (c0 + w) / (2 * w), u0 + (a1 - a0) / WALL_TILE, (c1 + w) / (2 * w)];
      },
      (a, c) => inHatch(a, c) || inShaft(a, c),
    );
    // Frames: a rib up each side every 1.2 m, a beam across the deckhead, a knee in each upper corner.
    for (let a = Math.ceil(k.a0 / WALL_TILE) * WALL_TILE; a < k.a1; a += WALL_TILE) {
      if (a - k.a0 < 0.25 || k.a1 - a < 0.25) continue;
      for (const s of [-1, 1]) {
        m.box(C.creamDark, 0.07, hh - 0.45, 0.09, s * (w - 0.035), fy + 0.45 + (hh - 0.45) / 2, -a);
        m.box(C.creamDark, 0.06, 0.42, 0.09, s * (w - 0.17), cy - 0.17, -a, 0, 0, s * (Math.PI / 4));
      }
      if (!inHatch(a, 0) && !inShaft(a, 0)) m.box(C.creamDark, 2 * w, 0.1, 0.09, 0, cy - 0.05, -a);
    }
    // The lamps: a fitting on the deckhead, the bulb, and a wire cage round it.
    for (let a = k.a0 + 1.2; a < k.a1 - 0.6; a += 2.6) {
      const x = 0.55;
      m.post(C.iron, 0.07, 0.07, cy - 0.06, cy, x, -a, 10);
      m.add(new THREE.SphereGeometry(0.055, 8, 6).scale(1, 1.25, 1).translate(x, cy - 0.15, -a), 0xffffff);
      for (let q = 0; q < 4; q++) {
        const t = (q / 4) * Math.PI * 2;
        m.rod(C.iron, 0.006, [x + Math.cos(t) * 0.07, cy - 0.06, -a + Math.sin(t) * 0.07], [x + Math.cos(t) * 0.075, cy - 0.24, -a + Math.sin(t) * 0.075], 3);
      }
      m.add(new THREE.TorusGeometry(0.075, 0.007, 3, 12).rotateX(Math.PI / 2).translate(x, cy - 0.16, -a), C.iron);
      m.add(new THREE.TorusGeometry(0.075, 0.007, 3, 12).rotateX(Math.PI / 2).translate(x, cy - 0.24, -a), C.iron);
    }
  }
  // Bulkheads: a round door in each, the pipe run's gap, rivets and a sill; the after end has neither.
  for (const [i, k] of COMPARTMENTS.entries()) {
    const sh = new THREE.Shape();
    sh.moveTo(-w, fy);
    sh.lineTo(w, fy);
    sh.lineTo(w, cy);
    sh.lineTo(-w, cy);
    sh.closePath();
    if (i > 0) {
      const door = new THREE.Path();
      door.absellipse(0, fy + 0.92, 0.5, 0.64, 0, Math.PI * 2, false, 0);
      sh.holes.push(door);
      const gap = new THREE.Path();
      gap.moveTo(PIPES.c0 - 0.05, Y(PIPES.bottom));
      gap.lineTo(PIPES.c0 - 0.05, cy - 0.02);
      gap.lineTo(PIPES.c1 + 0.05, cy - 0.02);
      gap.lineTo(PIPES.c1 + 0.05, Y(PIPES.bottom));
      gap.closePath();
      sh.holes.push(gap);
    }
    for (const face of [1, -1]) {
      const g = new THREE.ShapeGeometry(sh, 24);
      const uv = g.getAttribute('uv');
      for (let q = 0; q < uv.count; q++) {
        const [u, v] = ia.uv('bulk', (uv.getX(q) + w) / (2 * w), (uv.getY(q) - fy) / hh);
        uv.setXY(q, u, v);
      }
      if (face < 0) flip(g);
      g.translate(0, 0, -k.a0 + face * 0.01);
      m.add(g, C.white, undefined, { uv: 'own' });
    }
    if (i > 0) {
      // The door's frame, its sill, the dogs round it and the hinge.
      for (const face of [1, -1]) {
        m.add(new THREE.TorusGeometry(0.57, 0.06, 6, 24).scale(1, 1.22, 1).translate(0, fy + 0.92, -k.a0 + face * 0.04), C.iron);
        for (let d = 0; d < 6; d++) {
          const t = (d / 6) * Math.PI * 2 + 0.3;
          m.box(C.iron, 0.05, 0.12, 0.05, Math.cos(t) * 0.64, fy + 0.92 + Math.sin(t) * 0.78, -k.a0 + face * 0.08, 0, 0, t);
        }
      }
      m.box(C.creamDark, 0.12, 0.6, 0.12, 0.62, fy + 0.92, -k.a0 - 0.06);
    }
  }
  // The forward end: four tube doors, two shut and two open (tube three on the potatoes, four on the onions).
  const fwd = 24;
  const sh = new THREE.Shape();
  sh.moveTo(-w, fy);
  sh.lineTo(w, fy);
  sh.lineTo(w, cy);
  sh.lineTo(-w, cy);
  sh.closePath();
  for (const [c, h] of [
    [-0.55, FLOOR + 0.55],
    [0.55, FLOOR + 0.55],
  ] as const) {
    const ph = new THREE.Path();
    ph.absellipse(c, Y(h), 0.3, 0.3, 0, Math.PI * 2, false, 0);
    sh.holes.push(ph);
  }
  const fg = new THREE.ShapeGeometry(sh, 20);
  const fuv = fg.getAttribute('uv');
  for (let q = 0; q < fuv.count; q++) {
    const [u, v] = ia.uv('bulk', (fuv.getX(q) + w) / (2 * w), (fuv.getY(q) - fy) / hh);
    fuv.setXY(q, u, v);
  }
  fg.translate(0, 0, -fwd);
  m.add(fg, C.white, undefined, { uv: 'own' });
  for (const [c, h, open] of [
    [-0.55, FLOOR + 0.55, 'potato'],
    [0.55, FLOOR + 0.55, 'onion'],
    [-0.55, FLOOR + 1.6, ''],
    [0.55, FLOOR + 1.6, ''],
  ] as const) {
    const y = Y(h);
    m.add(new THREE.TorusGeometry(0.36, 0.05, 6, 24).translate(c, y, -fwd + 0.03), C.brass);
    for (let d = 0; d < 8; d++) {
      const t = (d / 8) * Math.PI * 2;
      m.box(C.brass, 0.05, 0.05, 0.06, c + Math.cos(t) * 0.42, y + Math.sin(t) * 0.42, -fwd + 0.05);
    }
    if (open) {
      // The mouth: a dark tube going on forward, and the door swung open on its hinge.
      m.add(flip(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 16, 1, true).rotateX(Math.PI / 2).translate(c, y, -fwd - 0.25)), 0x2a2620);
      m.add(new THREE.CircleGeometry(0.3, 16).translate(c, y, -fwd - 0.5), C.black);
      const sx = c < 0 ? -1 : 1;
      m.add(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 20).rotateZ(Math.PI / 2).translate(c + sx * 0.4, y, -fwd + 0.4), C.brass);
      m.box(C.iron, 0.04, 0.12, 0.12, c + sx * 0.4, y, -fwd + 0.05);
      for (let q = 0; q < 9; q++) m.add(new THREE.SphereGeometry(0.07, 7, 5).scale(1, 0.85, 1.1).translate(c - 0.16 + (q % 3) * 0.14, y - 0.18 + Math.floor(q / 3) * 0.06, -fwd + 0.12 + (q % 2) * 0.12), open === 'potato' ? C.potato : C.onion);
    } else {
      m.add(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 20).rotateX(Math.PI / 2).translate(c, y, -fwd + 0.05), C.brass);
      handwheel(m, C.brass, 0.14, [c, y, -fwd + 0.12], 'z', 4);
      gauge(m, ia, [c + (c < 0 ? -0.5 : 0.5), y + 0.2, -fwd + 0.03], 0.07, 'z+');
    }
  }
  plate(m, ia, 'tubes', [0, Y(FLOOR + 2.25), -fwd + 0.02], 1.4, 0.2, 'z+');
  // Under tube three: a crate of potatoes as high as the tube's lip (the game's `tube3`).
  const t3 = FITTINGS.find((f) => f.id === 'tube3')!;
  crateBox(m, ia, t3.c1 - t3.c0, t3.top - FLOOR, t3.a1 - t3.a0, P((t3.a0 + t3.a1) / 2, (t3.c0 + t3.c1) / 2, (FLOOR + t3.top) / 2));
  // The torpedo loading rail overhead, with its chain hoist.
  m.box(C.iron, 0.12, 0.16, 11.5, 0.2, cy - 0.08, -(12 + 11.5 / 2 + 0.2));
  m.box(C.iron, 0.18, 0.22, 0.3, 0.2, cy - 0.25, -22.5);
  for (let q = 0; q < 8; q++) m.add(new THREE.TorusGeometry(0.03, 0.008, 3, 6).rotateY(q % 2 ? Math.PI / 2 : 0).translate(0.2, cy - 0.4 - q * 0.06, -22.5), C.iron);
  m.add(new THREE.TorusGeometry(0.06, 0.012, 4, 8).translate(0.2, cy - 0.92, -22.5), C.iron);
  // The escape trunk over the torpedo room, by its stencil.
  m.post(C.iron, 0.34, 0.34, cy - 0.2, cy + 0.01, 0.8, -21, 16);
  m.add(new THREE.TorusGeometry(0.34, 0.03, 4, 18).rotateX(Math.PI / 2).translate(0.8, cy - 0.2, -21), C.iron);

  // The pipe run to port (the gull's road): three pipes with flanges, and hangers to the deckhead.
  const runLen = PIPES.a1 - PIPES.a0;
  const runMid = (PIPES.a0 + PIPES.a1) / 2;
  const py = Y(PIPES.top) - 0.1;
  for (const [c, col] of [
    [PIPES.c0 + 0.11, C.pipeRed],
    [(PIPES.c0 + PIPES.c1) / 2, C.pipeWhite],
    [PIPES.c1 - 0.11, C.pipeGreen],
  ] as const) {
    m.add(new THREE.CylinderGeometry(0.1, 0.1, runLen, 10).rotateX(Math.PI / 2).translate(c, py, -runMid), col);
    for (let a = PIPES.a0 + 1.0; a < PIPES.a1; a += 2.4) m.add(new THREE.CylinderGeometry(0.125, 0.125, 0.05, 10).rotateX(Math.PI / 2).translate(c, py, -a), col);
  }
  for (let a = Math.ceil(PIPES.a0 / WALL_TILE) * WALL_TILE; a < PIPES.a1; a += WALL_TILE) {
    m.rod(C.iron, 0.012, [PIPES.c0 + 0.02, py + 0.1, -a], [PIPES.c0 + 0.02, cy, -a], 4);
    m.rod(C.iron, 0.012, [PIPES.c1 - 0.02, py + 0.1, -a], [PIPES.c1 - 0.02, cy, -a], 4);
  }
  // Under the run, valves now and then: a body on the green pipe and a red wheel facing the passage.
  for (let a = -18.2; a < 23; a += 4.8) {
    m.add(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8).translate(PIPES.c1 - 0.11, py - 0.2, -a), C.pipeGreen);
    handwheel(m, C.red, 0.1, [PIPES.c1 + 0.02, py - 0.3, -a], 'x', 4);
  }
  // To starboard, high: three smaller pipes and a cable tray, with valves at intervals; a bilge line low to port.
  const all0 = COMPARTMENTS[0]!.a0;
  const all1 = 24;
  const allMid = (all0 + all1) / 2;
  const allLen = all1 - all0 - 0.1;
  for (const [c, y, r, col] of [
    [1.47, cy - 0.16, 0.045, C.pipeWhite],
    [1.35, cy - 0.3, 0.035, C.pipeBlue],
    [1.5, cy - 0.38, 0.05, C.copper],
    [-1.52, fy + 0.3, 0.06, C.pipeGreen],
  ] as const)
    m.add(new THREE.CylinderGeometry(r, r, allLen, 8).rotateX(Math.PI / 2).translate(c, y, -allMid), col);
  m.box(C.iron, 0.3, 0.03, allLen, 0.95, cy - 0.14, -allMid);
  for (const c of [0.88, 0.95, 1.02]) m.add(new THREE.CylinderGeometry(0.018, 0.018, allLen, 5).rotateX(Math.PI / 2).translate(c, cy - 0.11, -allMid), C.black);
  for (let a = -19; a < 23.5; a += 3.6) {
    m.add(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 8).rotateZ(Math.PI / 2).translate(1.38, cy - 0.38, -a), C.brass);
    handwheel(m, C.red, 0.09, [1.27, cy - 0.38, -a], 'x', 4);
  }

  // ---- the torpedo room: the stores stowed so far, the firing panel, a reload torpedo's cradle along the deckhead.
  const st = FITTINGS.find((f) => f.id === 'stowed')!;
  const sw = (st.c1 - st.c0) / 2;
  const sl = (st.a1 - st.a0) / 2;
  for (let layer = 0; layer < 2; layer++)
    for (let q = 0; q < 4; q++) {
      const a = st.a0 + sl / 2 + (q % 2) * sl;
      const c = st.c0 + sw / 2 + Math.floor(q / 2) * sw;
      crateBox(m, ia, sw - 0.03, 0.48, sl - 0.03, P(a, c, FLOOR + 0.25 + layer * 0.5), ((q + layer) % 2) * Math.PI);
    }
  m.box(0x4a4f49, 0.08, 0.6, 0.9, w - 0.04, fy + 1.4, -19.6);
  for (let q = 0; q < 4; q++) gauge(m, ia, [w - 0.09, fy + 1.55 - Math.floor(q / 2) * 0.24, -19.35 - (q % 2) * 0.48], 0.07, 'x-', q === 0);
  plate(m, ia, 'escape', [w - 0.01, fy + 1.55, -21], 1.2, 0.2, 'x-');

  // ---- the crew space: hammocks slung on hooks, a sleeper in the second, lockers below, the mess table.
  for (const id of ['hammock', 'hammock2']) {
    const f = FITTINGS.find((x) => x.id === id)!;
    const cc = (f.c0 + f.c1) / 2;
    const rings: [number, number, number][] = [];
    for (let s = 0; s <= 8; s++) {
      const t = s / 8;
      const a = f.a0 + (f.a1 - f.a0) * t;
      rings.push([a, Math.sin(t * Math.PI) * 0.33 + 0.05, (1 - Math.sin(t * Math.PI)) * 0.1]);
    }
    for (let s = 0; s + 1 < rings.length; s++) {
      const [a0, w0, d0] = rings[s]!;
      const [a1, w1, d1] = rings[s + 1]!;
      const y0 = Y(f.top) - 0.05 + d0;
      const y1 = Y(f.top) - 0.05 + d1;
      quad(m, C.white, [cc - w0, y0 + 0.06, -a0], [cc + w0, y0 + 0.06, -a0], [cc + w1, y1 + 0.06, -a1], [cc - w1, y1 + 0.06, -a1], [0, 1, 0], ia, 'canvas');
      quad(m, C.white, [cc - w0, y0 + 0.04, -a0], [cc + w0, y0 + 0.04, -a0], [cc + w1, y1 + 0.04, -a1], [cc - w1, y1 + 0.04, -a1], [0, -1, 0], ia, 'canvas');
    }
    for (const end of [f.a0, f.a1]) {
      const out = end === f.a0 ? end - 0.5 : end + 0.5;
      m.rod(C.rope, 0.012, [cc, Y(f.top) + 0.1, -end], [cc + 0.1, cy - 0.05, -out], 4);
      m.add(new THREE.TorusGeometry(0.03, 0.008, 3, 8).translate(cc + 0.1, cy - 0.06, -out), C.iron);
    }
    if (id === 'hammock2') {
      // Asleep: a long shape under a grey blanket, a head on a rolled jacket, an arm over the side.
      m.add(new THREE.CapsuleGeometry(0.17, 1.05, 4, 8).rotateX(Math.PI / 2).scale(1, 0.75, 1).translate(cc, Y(f.top) + 0.15, -(f.a0 + f.a1) / 2 - 0.1), 0x6b6d70);
      m.add(new THREE.SphereGeometry(0.11, 10, 8).translate(cc, Y(f.top) + 0.22, -(f.a1 - 0.25)), 0xe4b594);
      m.add(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(cc, Y(f.top) + 0.24, -(f.a1 - 0.27)), 0x2e2620);
      m.rod(0x24304a, 0.035, [cc - 0.2, Y(f.top) + 0.15, -(f.a0 + 0.9)], [cc - 0.35, Y(f.top) - 0.25, -(f.a0 + 1.0)], 6);
    }
  }
  for (let a = 4.4; a < 11.6; a += 0.6) {
    m.box(0x5f6a5c, 0.16, 0.95, 0.58, w - 0.09, fy + 0.475, -(a + 0.3));
    m.box(C.iron, 0.02, 0.06, 0.05, w - 0.18, fy + 0.7, -(a + 0.48));
  }
  const mt = FITTINGS.find((f) => f.id === 'messTable')!;
  const mtc = (mt.c0 + mt.c1) / 2;
  m.box(C.wood, mt.c1 - mt.c0, 0.05, mt.a1 - mt.a0, mtc, Y(mt.top) - 0.025, -(mt.a0 + mt.a1) / 2);
  for (const s of [-1, 1]) m.box(C.woodDark, 0.04, 0.05, mt.a1 - mt.a0, mtc + s * ((mt.c1 - mt.c0) / 2 - 0.02), Y(mt.top) + 0.02, -(mt.a0 + mt.a1) / 2);
  for (const [da, dc] of [
    [0.1, 0.08],
    [0.1, -0.08],
    [-0.1, 0.08],
    [-0.1, -0.08],
  ] as const)
    m.box(C.woodDark, 0.06, mt.top - FLOOR - 0.05, 0.06, mtc + dc * 4, fy + (mt.top - FLOOR - 0.05) / 2, -((mt.a0 + mt.a1) / 2 + da * 8));
  for (const [da, dc] of [
    [7.8, -1.2],
    [8.7, -0.9],
  ] as const) {
    m.post(0xf0eee6, 0.045, 0.04, Y(mt.top), Y(mt.top) + 0.1, dc, -da, 10);
    m.add(new THREE.TorusGeometry(0.045, 0.006, 3, 10).rotateX(Math.PI / 2).translate(dc, Y(mt.top) + 0.1, -da), 0x27408a);
  }
  m.box(0xece5d0, 0.22, 0.004, 0.3, -1.05, Y(mt.top) + 0.003, -8.3, 0, 0.2);
  m.box(C.brass, 0.06, 0.15, 0.04, -0.8, Y(mt.top) + 0.075, -9.1);
  gauge(m, ia, [w - 0.03, fy + 1.75, -6.0], 0.1, 'x-');

  // ---- the wardroom: the bench and its cushion (the dog on it), a shelf of books, a curtain, a clock.
  const bn = FITTINGS.find((f) => f.id === 'bench')!;
  m.box(C.leather, bn.c1 - bn.c0, 0.12, bn.a1 - bn.a0, (bn.c0 + bn.c1) / 2, Y(bn.top) - 0.06, -(bn.a0 + bn.a1) / 2);
  m.box(C.woodDark, bn.c1 - bn.c0 - 0.04, bn.top - FLOOR - 0.12, bn.a1 - bn.a0 - 0.04, (bn.c0 + bn.c1) / 2, fy + (bn.top - FLOOR - 0.12) / 2, -(bn.a0 + bn.a1) / 2);
  m.box(C.leather, 0.12, 0.55, bn.a1 - bn.a0, -w + 0.08, Y(bn.top) + 0.3, -(bn.a0 + bn.a1) / 2);
  m.box(C.leather, 0.55, 0.12, 0.9, SPOT.cushion.c, Y(bn.top) + 0.06, -SPOT.cushion.a);
  m.box(C.wood, 0.22, 0.03, 2.4, -w + 0.12, fy + 1.55, 0);
  plate(m, ia, 'books', [-w + 0.05, fy + 1.66, 0], 2.3, 0.2, 'x+');
  m.box(C.wood, 0.22, 0.03, 2.4, -w + 0.12, fy + 1.78, 0);
  for (let q = 0; q < 5; q++) m.box(0x3d5a3f, 0.05, 1.5, 0.12, -0.45 + (q % 2) * 0.05, fy + 1.0 + 0.6, -(3.4 + q * 0.12));
  m.rod(C.brass, 0.012, [-0.45, cy - 0.12, -3.2], [-0.45, cy - 0.12, -4.0], 4);
  gauge(m, ia, [0.9, fy + 1.9, -3.97], 0.12, 'z+');
  // Comrade Coco asleep on the cushion: curled nose to tail, in her own skins and markings (dachshund.ts).
  m.add(sleepingDachshund(), null, new THREE.Matrix4().compose(new THREE.Vector3(SPOT.cushion.c, Y(bn.top) + 0.12, -SPOT.cushion.a), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), COCO_ASLEEP.turn), new THREE.Vector3().setScalar(COCO_ASLEEP.scale)));

  // ---- the wireless office: the set (receivers stacked, dials and knobs), the desk, the cipher table and machine.
  const dk = FITTINGS.find((f) => f.id === 'desk')!;
  m.box(C.woodDark, dk.c1 - dk.c0, 0.05, dk.a1 - dk.a0, (dk.c0 + dk.c1) / 2, Y(dk.top) - 0.025, -(dk.a0 + dk.a1) / 2);
  m.box(0x3a2c1f, dk.c1 - dk.c0 - 0.08, dk.top - FLOOR - 0.05, 0.05, (dk.c0 + dk.c1) / 2, fy + (dk.top - FLOOR - 0.05) / 2, -(dk.a0 + 0.05));
  m.box(0x3a2c1f, dk.c1 - dk.c0 - 0.08, dk.top - FLOOR - 0.05, 0.05, (dk.c0 + dk.c1) / 2, fy + (dk.top - FLOOR - 0.05) / 2, -(dk.a1 - 0.05));
  const set = FITTINGS.find((f) => f.id === 'set')!;
  for (let q = 0; q < 3; q++) {
    const y0 = Y(dk.top) + q * 0.22;
    m.box(0x55604f, set.c1 - set.c0, 0.21, set.a1 - set.a0, (set.c0 + set.c1) / 2, y0 + 0.105, -(set.a0 + set.a1) / 2);
    for (let d = 0; d < 4; d++) {
      gauge(m, ia, [set.c1 + 0.005, y0 + 0.12, -(set.a0 + 0.18 + d * 0.28)], 0.045, 'x+');
      m.add(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 8).rotateZ(Math.PI / 2).translate(set.c1 + 0.015, y0 + 0.04, -(set.a0 + 0.3 + d * 0.28)), C.black);
    }
  }
  m.add(new THREE.TorusGeometry(0.28, 0.025, 6, 20).rotateY(Math.PI / 2).translate(-1.3, cy - 0.45, 2.9), C.brass);
  m.rod(C.black, 0.012, [set.c1, Y(dk.top) + 0.5, -2.6], [-1.0, Y(dk.top) + 0.05, -2.8], 4);
  m.add(new THREE.TorusGeometry(0.07, 0.015, 4, 10).rotateY(Math.PI / 2).translate(-1.05, Y(dk.top) + 0.12, -3.2), C.black);
  const log = FITTINGS.find((f) => f.id === 'desk')!;
  void log;
  const ct = FITTINGS.find((f) => f.id === 'cipherTable')!;
  m.box(C.wood, ct.c1 - ct.c0, 0.05, ct.a1 - ct.a0, (ct.c0 + ct.c1) / 2, Y(ct.top) - 0.025, -(ct.a0 + ct.a1) / 2);
  for (const da of [0.08, ct.a1 - ct.a0 - 0.08]) m.box(C.woodDark, ct.c1 - ct.c0 - 0.1, ct.top - FLOOR - 0.05, 0.05, (ct.c0 + ct.c1) / 2, fy + (ct.top - FLOOR - 0.05) / 2, -(ct.a0 + da));
  const mc = FITTINGS.find((f) => f.id === 'machine')!;
  m.box(0x3a2c1f, mc.c1 - mc.c0, mc.top - ct.top - 0.04, mc.a1 - mc.a0, (mc.c0 + mc.c1) / 2, Y(ct.top) + (mc.top - ct.top - 0.04) / 2, -(mc.a0 + mc.a1) / 2);
  m.box(0x1a1a1a, mc.c1 - mc.c0 - 0.04, 0.04, mc.a1 - mc.a0 - 0.04, (mc.c0 + mc.c1) / 2, Y(mc.top) - 0.02, -(mc.a0 + mc.a1) / 2);
  for (let q = 0; q < 26; q++) m.add(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 6).translate(mc.c0 + 0.04 + (q % 9) * 0.03, Y(mc.top) + 0.006, -(mc.a0 + 0.06 + Math.floor(q / 9) * 0.05)), 0xeeeeee);
  for (const da of [-0.07, 0.07]) m.add(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 16).rotateZ(Math.PI / 2).translate(SPOT.wheel.c, Y(mc.top) + 0.06, -(SPOT.wheel.a + da)), C.brass);
  m.box(0xece5d0, 0.24, 0.005, 0.32, SPOT.log.c, Y(SPOT.log.h) + 0.045, -SPOT.log.a);
  m.box(0x2c3a5a, 0.26, 0.04, 0.34, SPOT.log.c, Y(SPOT.log.h) + 0.02, -SPOT.log.a);

  // ---- the control room: periscope, ladder up the shaft, chart table, the planes' wheels, the gauge board.
  const ps = P(-8, SPOT.periscope.c, FLOOR);
  m.post(C.iron, 0.17, 0.15, fy, cy, ps[0], ps[2], 14);
  m.post(C.iron, 0.28, 0.28, fy, fy + 0.08, ps[0], ps[2], 14);
  m.box(C.iron, 0.3, 0.3, 0.22, ps[0], fy + 1.6, ps[2] - 0.12);
  m.box(C.black, 0.16, 0.08, 0.04, ps[0], fy + 1.66, ps[2] - 0.24);
  for (const s of [-1, 1]) m.rod(C.iron, 0.025, [ps[0] + s * 0.15, fy + 1.55, ps[2] - 0.12], [ps[0] + s * 0.42, fy + 1.55, ps[2] - 0.12], 6);
  for (const c of [-0.25, 0.25]) m.box(C.steel, 0.04, BRIDGE - FLOOR, 0.04, c, Y((FLOOR + BRIDGE) / 2), -SPOT.ladder.a);
  for (let h = FLOOR + 0.3; h < BRIDGE; h += 0.32) m.box(C.steel, 0.5, 0.03, 0.03, 0, Y(h), -SPOT.ladder.a);
  // The shaft: a steel tube from the deckhead up to the bridge (seen from inside), and the hatchway's well.
  m.add(flip(new THREE.CylinderGeometry(0.7, 0.7, BRIDGE - CEIL, 18, 3, true)).translate(0, Y((CEIL + BRIDGE) / 2), -(SHAFT.a0 + SHAFT.a1) / 2), C.creamDark);
  for (const [n, a0, a1, c0, c1] of [
    [[1, 0, 0], HATCH.a0, HATCH.a1, HATCH.c0, HATCH.c0],
    [[-1, 0, 0], HATCH.a0, HATCH.a1, HATCH.c1, HATCH.c1],
    [[0, 0, -1], HATCH.a0, HATCH.a0, HATCH.c0, HATCH.c1],
    [[0, 0, 1], HATCH.a1, HATCH.a1, HATCH.c0, HATCH.c1],
  ] as const)
    quad(m, C.creamDark, P(a0, c0, CEIL), P(a1, c1, CEIL), P(a1, c1, DECK), P(a0, c0, DECK), n as unknown as P3);
  const ch = FITTINGS.find((f) => f.id === 'chart')!;
  m.box(C.wood, ch.c1 - ch.c0, ch.top - FLOOR - 0.05, ch.a1 - ch.a0, (ch.c0 + ch.c1) / 2, fy + (ch.top - FLOOR - 0.05) / 2, -(ch.a0 + ch.a1) / 2);
  m.add(ia.mapInto(new THREE.PlaneGeometry(ch.a1 - ch.a0 - 0.08, ch.c1 - ch.c0 - 0.08), 'chart').rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate((ch.c0 + ch.c1) / 2, Y(ch.top) + 0.003, -(ch.a0 + ch.a1) / 2), C.white, undefined, { uv: 'own' });
  m.rod(C.steel, 0.006, [-1.2, Y(ch.top) + 0.01, 13.0], [-1.0, Y(ch.top) + 0.01, 12.85], 3);
  m.rod(C.brass, 0.01, [-1.5, Y(ch.top) + 0.02, 13.3], [-1.5, Y(ch.top) + 0.5, 13.3], 4);
  m.add(new THREE.ConeGeometry(0.1, 0.12, 10, 1, true).translate(-1.4, Y(ch.top) + 0.5, 13.3), C.pipeGreen);
  // The planes: two big wheels facing inboard on a pedestal, their depth gauges above.
  for (const [a, r] of [
    [-13.5, 0.32],
    [-12.85, 0.32],
  ] as const) {
    m.box(C.iron, 0.25, 1.0, 0.25, w - 0.2, fy + 0.5, -a);
    handwheel(m, C.iron, r, [w - 0.36, fy + 1.0, -a], 'x', 6);
    gauge(m, ia, [w - 0.06, fy + 1.75, -a], 0.17, 'x-', a > -13);
  }
  // The gauge board along the starboard wall.
  m.box(0x4a5446, 0.06, 1.0, 3.2, w - 0.04, fy + 1.65, 10.4);
  for (let q = 0; q < 10; q++) gauge(m, ia, [w - 0.08, fy + 1.4 + (q % 2) * 0.4, -(9.0 + Math.floor(q / 2) * 0.62)], q % 3 === 0 ? 0.13 : 0.09, 'x-', q % 4 === 1);
  // The lever marked ALARM (its handle moves: separate), its base and its sign.
  const lv = SPOT.lever;
  m.box(C.red, 0.08, 0.3, 0.2, lv.c - 0.04, Y(lv.h), -lv.a);
  plate(m, ia, 'alarm', [w - 0.01, Y(lv.h) + 0.222, -lv.a], 0.42, 0.13, 'x-');

  // ---- the galley: the counter with its cupboards and pots, the range with its rail and kettle, the flue.
  const co = FITTINGS.find((f) => f.id === 'counter')!;
  m.box(0x6b5a44, co.c1 - co.c0, co.top - FLOOR - 0.05, co.a1 - co.a0, (co.c0 + co.c1) / 2, fy + (co.top - FLOOR - 0.05) / 2, -(co.a0 + co.a1) / 2);
  m.box(C.steel, co.c1 - co.c0 + 0.02, 0.05, co.a1 - co.a0 + 0.02, (co.c0 + co.c1) / 2, Y(co.top) - 0.025, -(co.a0 + co.a1) / 2);
  for (let a = co.a0 + 0.45; a < co.a1 - 0.2; a += 0.9) m.box(C.woodDark, 0.02, 0.55, 0.8, co.c1 + 0.005, fy + 0.45, -a);
  for (const [a, r, h] of [
    [-18.9, 0.14, 0.18],
    [-16.1, 0.11, 0.14],
  ] as const)
    m.post(C.steel, r, r * 0.95, Y(co.top), Y(co.top) + h, -1.3, -a, 12);
  m.box(0xd0a060, 0.12, 0.1, 0.32, -1.25, Y(co.top) + 0.05, 16.6);
  for (let q = 0; q < 4; q++) {
    m.rod(C.iron, 0.006, [-1.0 - q * 0.12, cy - 0.02, 17.6 + q * 0.3], [-1.0 - q * 0.12, cy - 0.3, 17.6 + q * 0.3], 3);
    m.post(C.steel, 0.07 + q * 0.01, 0.07 + q * 0.01, cy - 0.45, cy - 0.3, -1.0 - q * 0.12, 17.6 + q * 0.3, 10);
  }
  const sv = FITTINGS.find((f) => f.id === 'stove')!;
  m.box(C.stove, sv.c1 - sv.c0, sv.top - FLOOR, sv.a1 - sv.a0, (sv.c0 + sv.c1) / 2, fy + (sv.top - FLOOR) / 2, -(sv.a0 + sv.a1) / 2);
  m.rod(C.steel, 0.015, [sv.c0 - 0.06, Y(sv.top) - 0.1, -sv.a0], [sv.c0 - 0.06, Y(sv.top) - 0.1, -sv.a1], 5);
  for (let q = 0; q < 2; q++) m.box(0x3a3a3a, 0.05, 0.3, 0.6, sv.c0 - 0.005, fy + 0.4, -(sv.a0 + 0.5 + q * 1.0));
  m.post(C.stove, 0.13, 0.13, Y(sv.top), Y(sv.top) + 0.12, 1.25, 18.4, 12);
  m.post(C.steel, 0.11, 0.09, Y(sv.top), Y(sv.top) + 0.18, 1.3, 17.5, 12);
  m.rod(C.steel, 0.012, [1.3, Y(sv.top) + 0.18, 17.5], [1.18, Y(sv.top) + 0.12, 17.38], 4);
  m.post(C.stove, 0.08, 0.08, Y(sv.top), cy, 1.45, 18.8, 8);
  gauge(m, ia, [-w + 0.03, fy + 1.7, 15.2], 0.08, 'x+');
  plate(m, ia, 'heads', [w - 0.01, fy + 1.6, 15.2], 0.6, 0.16, 'x-');
  plate(m, ia, 'smoking', [w - 0.01, fy + 1.55, -SPOT.stencilSmoking.a + 0.4], 1.12, 0.2, 'x-'); // (signs) between two frames: one stood through it

  // ---- the hatch's ramp: planks laid over a stair of crates.
  // Each step is a stack of crates down to the plates, two abreast, so that it is a heap and not a stair in the air.
  for (const [k, r] of RAMP.entries()) {
    const len = Math.min(0.3, r.a1 - r.a0);
    const half = (r.c1 - r.c0) / 2;
    for (let q = 0; q <= k; q++)
      for (const s of [0, 1]) crateBox(m, ia, half - 0.04, 0.34, len - 0.02, P(r.a0 + len / 2, r.c0 + half / 2 + s * half, FLOOR + 0.18 + q * 0.36 - 0.02), (k + q + s) % 2 ? Math.PI : 0);
    m.box(k % 2 ? C.wood : C.woodDark, r.c1 - r.c0, 0.04, len, (r.c0 + r.c1) / 2, Y(r.top) - 0.02, -(r.a0 + len / 2));
  }
}

/** The bulbs, glowing: bright vertex colours in the lamplit material (which glows in proportion to its colour). */
function glowBulbs(m: Mesher, inside: boolean): void {
  if (inside)
    for (const b of bulbs()) {
      const g = new THREE.SphereGeometry(0.05, 8, 6).scale(1, 1.25, 1).translate(b.x, b.y + 0.01, b.z);
      const col = new Float32Array(g.getAttribute('position').count * 3).fill(4);
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      m.add(g, null);
    }
  // The bridge lamp (lit at dusk as in the old drawing; small and steady).
  const g = new THREE.SphereGeometry(0.12, 10, 8).translate(...P(TOWER.a1 - 0.3, 0.9, BRIDGE + 1.25));
  const col = new Float32Array(g.getAttribute('position').count * 3);
  for (let i = 0; i < col.length; i += 3) col.set([5, 4.2, 2.6], i);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  m.add(g, null);
}

/** The moving parts inside: the samovar (and its tea), the lever, the machine's wheel. */
function movingParts(g: THREE.Group, T: ReturnType<typeof MAT>): void {
  const sam = new THREE.Group();
  sam.name = 'samovar';
  sam.position.copy(L(SPOT.samovar.a, SPOT.samovar.c, SPOT.samovar.h));
  const sm = new Mesher();
  sm.post(C.brass, 0.17, 0.15, 0, 0.42, 0, 0, 16);
  sm.post(C.brass, 0.1, 0.12, -0.0, 0.06, 0, 0, 12);
  sm.add(new THREE.SphereGeometry(0.11, 12, 8).translate(0, 0.46, 0), C.brass);
  sm.post(C.black, 0.03, 0.03, 0.5, 0.6, 0, 0, 8);
  sm.add(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6).rotateZ(Math.PI / 2).translate(0.18, 0.12, 0), C.brass);
  for (const s of [-1, 1]) sm.add(new THREE.TorusGeometry(0.05, 0.012, 4, 8, Math.PI).rotateY(Math.PI / 2).translate(0, 0.32, s * 0.17), C.black);
  sam.add(meshOf(sm.build(), T.lit, 'samovar-body'));
  g.add(sam);
  const tea = meshOf(new THREE.CircleGeometry(0.9, 20).rotateX(-Math.PI / 2), T.tea, 'tea', false);
  tea.position.copy(L(SPOT.samovar.a, -0.4, FLOOR + 0.012));
  tea.scale.set(1.4, 1, 0.8);
  tea.visible = false;
  g.add(tea);
  const lv = SPOT.lever;
  const handle = new THREE.Group();
  handle.name = 'lever';
  handle.position.copy(L(lv.a, lv.c - 0.12, lv.h + 0.05));
  const hm = new Mesher();
  hm.post(C.iron, 0.02, 0.02, 0, 0.32, 0, 0, 6);
  hm.add(new THREE.SphereGeometry(0.045, 8, 6).translate(0, 0.33, 0), C.red);
  handle.add(meshOf(hm.build(), T.lit, 'lever-handle', false));
  g.add(handle);
  const wm = new Mesher();
  wm.add(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 16).rotateZ(Math.PI / 2), C.brass);
  const wheel = meshOf(wm.build(), T.lit, 'machineWheel', false);
  const mc = FITTINGS.find((f) => f.id === 'machine')!;
  wheel.position.copy(L(SPOT.wheel.a, SPOT.wheel.c, mc.top + 0.06));
  g.add(wheel);
}

/**
 * (figures2) Her deckhands: a rating in his white blouse with a mug, his mate sitting on an ammunition box with his,
 * and a third in a jersey watching the jetty; on the after casing, clear of the plank, the hatch and the alarm's places.
 */
const DECKHANDS: { look: FigureLook; a: number; c: number; yaw: number; anim: string; mug: boolean }[] = [
  { look: { ...LOOKS['rating1']!, id: 'deck1', right: 'mug' }, a: -21.6, c: -0.5, yaw: 0, anim: 'sip', mug: true },
  { look: { ...LOOKS['mess']!, id: 'deck2', right: 'mug' }, a: -22.85, c: 0.35, yaw: 0, anim: 'sit', mug: true },
  { look: { ...LOOKS['helm']!, id: 'deck3' }, a: -19.2, c: 1.05, yaw: 0, anim: 'idle', mug: false },
];
{
  // Facing one another, the third the jetty: as compass headings in the prop's frame (bow towards −z is heading 0).
  const [d1, d2, d3] = DECKHANDS as [(typeof DECKHANDS)[0], (typeof DECKHANDS)[0], (typeof DECKHANDS)[0]];
  const head = (from: { a: number; c: number }, to: { a: number; c: number }) => Math.atan2(to.c - from.c, to.a - from.a);
  d1.yaw = head(d1, d2);
  d2.yaw = head(d2, d1);
  d3.yaw = Math.PI / 2 + 0.35;
}
const DH_POS = new THREE.Vector3();

function buildSubmarine(g: THREE.Group, p: Prop): void {
  const T = MAT();
  const underWay = !!p.data?.['under_way'];
  const out = buildOutside(!underWay);
  g.add(markSolid(meshOf(out.geometry, T.outside, 'hull'), out.solid));
  nearOnly(g, GEAR_M);
  // The hatch lids, on their hinges.
  const sk = skin();
  const hinge = new THREE.Group();
  hinge.name = 'hatchLid';
  hinge.position.copy(L(HATCH.a1 + 0.04, 0, DECK + 0.25));
  const lm = new Mesher();
  const lw = HATCH.c1 - HATCH.c0 + 0.2;
  const ll = HATCH.a1 - HATCH.a0 + 0.2;
  lm.add(sk.mapInto(new THREE.BoxGeometry(lw, 0.08, ll), 'deck', 0.27, 0.3, 0.31, 0.7).translate(0, 0, ll / 2), C.white, undefined, { uv: 'own', flat: true });
  lm.box(C.greyDark, lw, 0.1, 0.06, 0, -0.04, 0.03);
  lm.box(C.greyDark, 0.08, 0.14, ll, -lw / 2 + 0.06, -0.02, ll / 2);
  lm.box(C.greyDark, 0.08, 0.14, ll, lw / 2 - 0.06, -0.02, ll / 2);
  hinge.add(meshOf(lm.build(), T.outside, 'hatch-lid'));
  g.add(hinge);
  const bl = new THREE.Group();
  bl.name = 'bridgeLid';
  bl.position.copy(L(SHAFT.a0 - 0.02, 0, BRIDGE + 0.05));
  const bm = new Mesher();
  bm.post(C.grey, 0.62, 0.62, -0.035, 0.035, 0, -0.65, 18);
  handwheel(bm, C.greyDark, 0.2, [0, -0.08, -0.65], 'y', 4);
  bl.add(meshOf(bm.build(), T.outside, 'bridge-lid'));
  bl.rotation.x = -1.35;
  g.add(bl);
  // The lamplit inside (and the bulbs, and the bridge lamp).
  const lit = new Mesher();
  if (!underWay) {
    buildInside(lit, inner());
  }
  glowBulbs(lit, !underWay);
  const geo = lit.build();
  if (!underWay) bake(geo, bulbs(), 0.48);
  const im = meshOf(geo, T.lit, 'inside', false);
  g.add(im);
  if (!underWay) fadeSoft(im, [[-0.55, -0.3, Y(FLOOR) + 0.8, Y(FLOOR) + 2.4, -4, -3.3]]); // handoff: (nearlens) the wardroom's curtain thins before the lens
  if (!underWay) movingParts(g, T);
  // Gull Britannia (agent figures2): a halo round the fin's lamp, for dusk and night.
  const halo = meshOf(new THREE.SphereGeometry(0.32, 12, 8).translate(...P(TOWER.a1 - 0.3, 0.9, BRIDGE + 1.25)), T.glow, 'finHalo', false);
  halo.renderOrder = 6;
  g.add(halo);
  // Three of her crew on the after casing while she lies alongside, off watch with their tea: scenery only (the crew
  // the game watches are below, and the alarm's places are forward of the fin).
  if (!underWay) {
    const cast = new Cast(DECKHANDS.map((d) => d.look));
    cast.mesh.name = 'deckhands';
    g.add(cast.mesh);
    g.userData['deckhands'] = cast;
    g.userData['deckT'] = 0;
  }
  // Keep the river out of the open hatch and the tower's shaft.
  g.add(waterMask(HATCH.c0, HATCH.c1, -HATCH.a1, -HATCH.a0, DECK_Y + 0.02));
  g.add(waterMask(SHAFT.c0, SHAFT.c1, -SHAFT.a1, -SHAFT.a0, Y(BRIDGE) + 0.02));
}

// ------------------------------------------------------------------ the jetty and the rest

function buildJetty(g: THREE.Group, p: Prop): void {
  const T = MAT();
  const ia = inner();
  const len = (p.data?.len as number) ?? 60;
  const wid = (p.data?.wid as number) ?? 6;
  const m = new Mesher();
  // Origin: the deck's middle, at deck height. Same axes as the boat's. Planks across, on joists and piles.
  const zs = steps(-len / 2, len / 2, 2.0);
  // (u runs along the jetty, so that the planks lie across it.)
  for (let i = 0; i + 1 < zs.length; i++) quad(m, C.white, [-wid / 2, 0, zs[i]!], [-wid / 2, 0, zs[i + 1]!], [wid / 2, 0, zs[i + 1]!], [wid / 2, 0, zs[i]!], [0, 1, 0], ia, 'planks', [0, 0, 1, 1]);
  for (const s of [-1, 1]) m.box(C.woodDark, 0.25, 0.3, len, s * (wid / 2 - 0.12), -0.16, 0);
  m.box(C.woodDark, wid, 0.28, len, 0, -0.45, 0);
  for (let z = -len / 2 + 1; z <= len / 2 - 1; z += 4) {
    for (const x of [-wid / 2 + 0.3, wid / 2 - 0.3]) m.post(0x3e3226, 0.22, 0.2, -4.8, 0, x, z, 8);
    m.box(C.woodDark, wid, 0.22, 0.25, 0, -0.42, z);
    // Cross-bracing between the piles, and the green of the tide on them.
    m.rod(C.woodDark, 0.06, [-wid / 2 + 0.3, -0.6, z], [wid / 2 - 0.3, -2.4, z], 5);
    for (const x of [-wid / 2 + 0.3, wid / 2 - 0.3]) m.post(0x33452f, 0.235, 0.235, -2.6, -1.6, x, z, 8);
  }
  // Fender piles along the boat's side.
  for (let z = -len / 2 + 3; z < len / 2; z += 3) m.post(0x4a3a2a, 0.13, 0.13, -3.2, 0.5, -wid / 2 - 0.12, z, 7);
  m.box(C.woodDark, 0.18, 0.2, len, -wid / 2 - 0.12, 0.35, 0);
  // Bollards, the fuel line along its outer edge on chocks, a ladder down to the water.
  for (let z = -len / 2 + 3; z < len / 2; z += 9) {
    m.post(C.iron, 0.18, 0.16, 0, 0.42, -wid / 2 + 0.35, z, 12);
    m.post(C.iron, 0.22, 0.22, 0.42, 0.48, -wid / 2 + 0.35, z, 12);
  }
  m.add(new THREE.CylinderGeometry(0.09, 0.09, len, 8).rotateX(Math.PI / 2).translate(wid / 2 - 0.4, 0.14, 0), 0x2d2d2d);
  for (let z = -len / 2 + 2; z < len / 2; z += 5) m.box(C.woodDark, 0.3, 0.06, 0.12, wid / 2 - 0.4, 0.03, z);
  for (let q = 0; q < 8; q++) m.box(C.iron, 0.5, 0.04, 0.04, -wid / 2 - 0.05, -0.3 - q * 0.32, len / 2 - 6);
  for (const dz of [-0.25, 0.25]) m.box(C.iron, 0.05, 2.7, 0.05, -wid / 2 - 0.05, -1.35, len / 2 - 6 + dz);
  // The plank to S-197's casing (in her frame; the jetty's middle is at its own along and across).
  const pl = p.data?.plank as { a0: number; a1: number; c0: number; c1: number } | undefined;
  if (pl) {
    const ja = -0.5;
    const jc = (5.5 + 11.5) / 2;
    const cx = (pl.c0 + pl.c1) / 2 - jc;
    const cz = -((pl.a0 + pl.a1) / 2 - ja);
    m.box(C.wood, pl.c1 - pl.c0, 0.1, pl.a1 - pl.a0, cx, -0.05, cz);
    for (let q = -2; q <= 2; q++) m.box(C.woodDark, 0.04, 0.03, pl.a1 - pl.a0, cx + q * 0.7, 0.01, cz);
    for (const s of [-1, 1]) {
      m.rod(C.rope, 0.02, [pl.c0 - jc, 0.85, cz + s * 0.55], [pl.c1 - jc, 0.85, cz + s * 0.55], 4);
      for (const x of [pl.c0 - jc + 0.1, cx, pl.c1 - jc - 0.1]) m.rod(C.iron, 0.02, [x, 0, cz + s * 0.55], [x, 0.85, cz + s * 0.55], 4);
    }
  }
  g.add(meshOf(m.build(), T.props, 'deck'));
}

function buildLamp(g: THREE.Group): void {
  const T = MAT();
  const m = new Mesher();
  m.post(C.iron, 0.16, 0.12, 0, 0.5, 0, 0, 10);
  m.post(C.iron, 0.1, 0.08, 0.5, 4.2, 0, 0, 8);
  m.rod(C.iron, 0.025, [0, 4.15, 0], [0.55, 4.15, 0], 5);
  m.rod(C.iron, 0.02, [0, 3.7, 0], [0.4, 4.12, 0], 5);
  m.add(new THREE.ConeGeometry(0.26, 0.2, 4).rotateY(Math.PI / 4).translate(0.5, 4.2, 0), C.iron);
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const)
    m.rod(C.iron, 0.012, [0.5 + x * 0.15, 3.73, z * 0.15], [0.5 + x * 0.15, 4.11, z * 0.15], 3);
  m.box(C.iron, 0.34, 0.04, 0.34, 0.5, 3.72, 0);
  g.add(meshOf(m.build(), T.props, 'lamp-post'));
  const glass = meshOf(new THREE.BoxGeometry(0.28, 0.36, 0.28).translate(0.5, 3.92, 0), T.lantern, 'lantern', false);
  g.add(glass);
  const halo = meshOf(new THREE.SphereGeometry(0.8, 16, 12).translate(0.5, 3.92, 0), T.glow, 'halo', false);
  halo.renderOrder = 6;
  g.add(halo);
  const pool = meshOf(new THREE.CircleGeometry(3.2, 32).rotateX(-Math.PI / 2).translate(0.5, 0.03, 0), T.pool, 'pool', false);
  pool.renderOrder = 5;
  g.add(pool);
}

/** One crate's geometry (planks and battens, the stencil), its foot at y = 0: 0.7 × 0.48 × 0.5. */
let CRATE_GEO: THREE.BufferGeometry | undefined;
export function m4CrateGeometry(): THREE.BufferGeometry {
  if (CRATE_GEO) return CRATE_GEO;
  const m = new Mesher();
  crateBox(m, inner(), 0.7, 0.48, 0.5, [0, 0.24, 0]);
  for (const y of [0.05, 0.43]) m.box(0x5a4228, 0.72, 0.05, 0.52, 0, y, 0);
  CRATE_GEO = shared(m.build());
  return CRATE_GEO;
}
export function m4PropsMaterial(): THREE.Material {
  return MAT().props;
}

function buildStores(g: THREE.Group): void {
  // Twenty-four crates as one instanced mesh: the stack shrinks as they go.
  const mesh = new THREE.InstancedMesh(m4CrateGeometry(), MAT().props, 24);
  mesh.name = 'stack';
  mesh.castShadow = mesh.receiveShadow = true;
  const mm = new THREE.Matrix4();
  for (let i = 0; i < 24; i++) {
    const layer = Math.floor(i / 6);
    const k = i % 6;
    mm.makeRotationY(((i * 7) % 3) * 0.04 - 0.04).setPosition(-0.75 + (k % 3) * 0.75, layer * 0.5, -0.27 + Math.floor(k / 3) * 0.54);
    mesh.setMatrixAt(i, mm);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  g.add(mesh);
}

function buildBucket(g: THREE.Group): void {
  const m = new Mesher();
  m.add(new THREE.CylinderGeometry(0.32, 0.24, 0.5, 16, 1, true).translate(0, 0.25, 0), C.steel);
  m.add(new THREE.CylinderGeometry(0.31, 0.23, 0.5, 16, 1, true).scale(-1, 1, 1).translate(0, 0.25, 0), 0x7d8285);
  m.add(new THREE.CircleGeometry(0.24, 16).rotateX(-Math.PI / 2).translate(0, 0.02, 0), C.steel);
  m.add(new THREE.TorusGeometry(0.32, 0.012, 4, 20, Math.PI).translate(0, 0.5, 0), C.iron);
  for (let i = 0; i < 5; i++) m.add(new THREE.SphereGeometry(0.08, 7, 5).translate(Math.cos(i * 1.3) * 0.12, 0.1, Math.sin(i * 1.3) * 0.12), C.potato);
  g.add(meshOf(m.build(), MAT().props, 'bucket'));
}

/** The kinds this file draws. */
export const M4_PROPS = new Set(['submarine', 'fuel_jetty', 'quay_lamp', 'stores', 'crate', 'bucket']);

export function buildM4Prop(p: Prop): THREE.Group {
  const g = new THREE.Group();
  switch (p.kind) {
    case 'submarine':
      // handoff: m6. Under way (File 6) nobody goes below: her inside is not drawn.
      buildSubmarine(g, p);
      break;
    case 'fuel_jetty':
      buildJetty(g, p);
      break;
    case 'quay_lamp':
      buildLamp(g);
      break;
    case 'stores':
      buildStores(g);
      break;
    case 'crate': {
      const c = new THREE.Mesh(m4CrateGeometry(), MAT().props);
      c.castShadow = c.receiveShadow = true;
      g.add(c);
      break;
    }
    case 'bucket':
      buildBucket(g);
      break;
  }
  return g;
}

const BOX = new THREE.Matrix4();
const BOX2 = new THREE.Matrix4();

/** What changes as the file goes on: the hatches, the samovar, the lever, the wheel, the stores; the crew's lamplight. */
export function syncM4Prop(o: THREE.Object3D, p: Prop, dt: number): void {
  const d = p.data ?? {};
  if (p.kind === 'submarine') {
    const lid = o.getObjectByName('hatchLid');
    if (lid) lid.rotation.x += ((d['hatch'] === false ? 0 : -1.9) - lid.rotation.x) * Math.min(1, dt * 3);
    const bl = o.getObjectByName('bridgeLid');
    if (bl) bl.rotation.x += ((d['bridge'] === false ? 0 : -1.35) - bl.rotation.x) * Math.min(1, dt * 3);
    const sam = o.getObjectByName('samovar');
    if (sam) sam.rotation.x += ((d['samovar'] ? 1.45 : 0) - sam.rotation.x) * Math.min(1, dt * 5);
    const tea = o.getObjectByName('tea');
    if (tea) tea.visible = !!d['samovar'];
    const lever = o.getObjectByName('lever');
    if (lever) lever.rotation.x = d['lever'] ? 2.4 : 0.3;
    // (figures2) The deckhands, at their tea.
    const cast = o.userData['deckhands'] as Cast | undefined;
    if (cast) {
      const t = (o.userData['deckT'] as number) + dt;
      o.userData['deckT'] = t;
      DECKHANDS.forEach((d, i) => {
        DH_POS.set(d.c, DECK_Y + 0.01 + (d.anim === 'sit' ? 0.05 : 0), -d.a);
        cast.figures[i]!.pose(DH_POS, d.yaw, { anim: d.anim, phase: 0, moving: false, running: false, time: t + i * 3.1, headYaw: 0, headPitch: 0, mug: d.mug }, dt);
      });
      cast.commit();
    }
    const wh = o.getObjectByName('machineWheel');
    if (wh) wh.visible = d['wheel'] !== false;
    // The people below are lit by her lamps (rig.ts RIG_LAMP): a box round her rooms, in the world.
    if (!d['under_way'] && o.parent) {
      o.updateWorldMatrix(true, false);
      BOX2.makeScale(INSIDE + 0.1, (BRIDGE - FLOOR) / 2 + 0.2, (24 + 20) / 2 + 0.2).setPosition(0, Y((FLOOR + BRIDGE) / 2), -2);
      BOX.multiplyMatrices(o.matrixWorld, BOX2).invert();
      RIG_LAMP.box.value.copy(BOX);
      RIG_LAMP.colour.value.set(1.0, 0.8, 0.55).multiplyScalar(0.75);
    }
  } else if (p.kind === 'stores') {
    const n = (d['n'] as number) ?? 24;
    const st = o.getObjectByName('stack') as THREE.InstancedMesh | undefined;
    if (st) st.count = Math.max(0, Math.min(24, n));
  }
}
