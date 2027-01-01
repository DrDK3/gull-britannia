/**
 * Gull Britannia: (interiors, O-131) the Old Battery, inside: its paint, its light, and what the garrison and its
 * archivist keep there. The rooms are src/gull/game/passages.ts's and the building round them is
 * src/render/landmarks67/passages.ts's, whose near detail (`passages-inside`) this is. All of it is drawing only: the
 * bake leaves it out by its name, nothing is solid by it, and what is solid and baked (the walls, the furniture's boxes,
 * the steps) is where it was, under a skin a finger thick.
 *
 *  - **Light.** Each casemate has the day at its gunport and is dark at its back; the passage has two caged lamps and the
 *    day that comes down the stair at its end, which is the way out. The one shaded lamp in the place hangs over Junior
 *    Sergeant Pichugin's table, on the file, and spills through his doorway on to the passage floor: from the gun a gull
 *    looks along a dim passage to a lit doorway. The magazine has its lamp where a magazine had it, behind glass.
 *  - **Things.** The Ministry's gun, the chalk he has drawn round it and the book he enters it in; his table, his racks,
 *    his calendar, his visitors' book; crates of forms, a game of chess that wants a second player; the tea.
 *
 * Its frame: x is the battery's `u`, y the height over the floor, z is −i (outward, to the sea).
 */
import * as THREE from 'three';
import { ARCHIVE_PILE, EMBRASURES, PASSAGES as S, PASSAGE_DOORS, PASSAGE_PROPS, PASSAGE_ROOMS, STAIR, passageAt, passageBoxes, type PassageRoom } from '../game/passages';
import { Atlas, hash, letter, paintedBox, quad, sagging, whiteTexel } from './art4';
import { Mesher } from './props';
import { DayRoom, RoomLight, Shell, cutFine, type Box, type Lamp, type V } from './roomlight';
import { boards, flagstones, inStrip, limewash, mixRgb, noise, pixels, rgb, washedBrick, type RGB } from './roomPaint';
import { MEN_LIGHT, RIG_LAMP } from './rig';

/** A casemate's vault springs this far above its floor (m; E: the crown is the plan's ceiling). */
export const VAULT_SPRING = 2.15;

/** The 64-pounder's figures (m), in its own frame: x across, y up from the floor, z towards the muzzle. */
export const GUN_64 = {
  /** Where the frame's origin is in the battery's plan: on the floor under the middle of the barrel. */
  u: 2.4,
  i: 3.1,
  /** The barrel's axis above the floor, and its ends (the plan's tube of 2.0 m: a game's liberty, see the research). */
  axis: 0.77,
  breech: -1.0,
  muzzle: 1.0,
  /** The pivot the platform traverses about, under the embrasure's sill (z), and the two racers' radii (the trucks' own). */
  pivot: 1.9,
  racers: [1.67, 2.53] as const,
  /** Put out of true, the platform is traversed this far about its pivot (rad: its breech 0.3 m towards the south-west wall). */
  out: (6 * Math.PI) / 180,
} as const;

/** The names of the gun's own mesh (in the bake's SKIP: drawing only) and of the group that turns it about its pivot. */
export const GUN_MESH = 'passages-gun';
export const GUN_PIVOT = 'passages-gun-pivot';

/** Turn the drawn gun out of true by `turn` (0 square, 1 as far as it goes): File 8's state, set each frame. */
export function traverseGun(inside: THREE.Object3D, turn: number): void {
  const pivot = inside.getObjectByName(GUN_PIVOT);
  if (pivot) pivot.rotation.y = GUN_64.out * Math.min(1, Math.max(0, turn));
}

const IRON = 0x34383a;
const DARK = 0x202324;
const TIMBER = 0x7a573a;
const BRASS = 0xb08d45;
const PAPER = 0xefe7d0;
/** The wall's picture is this long before it comes round again (m). */
const WALL = 4;
/** A skin's thickness over what is baked (m). */
const g = 0.012;
const TOP = S.vault - S.floor;
const HEAD = S.doorHead - S.floor;
const SILL = S.sill - S.floor;
const PORT = S.head - S.floor;

// ------------------------------------------------------------------ paint

/** Every sign's own shape (m): its picture is drawn to it. */
const SIGNS = {
  exhibit: [0.62, 0.4],
  archive: [1.0, 0.26],
  magazine: [1.0, 0.26],
  naked: [0.44, 0.3],
  out: [0.7, 0.2],
  calendar: [0.32, 0.42],
  visitors: [0.4, 0.27],
  square: [0.36, 0.46],
  page: [0.2, 0.26],
  forms: [0.62, 0.3],
} as const;

const PIC = 'Georgia, "Times New Roman", serif';
const STENCIL = 'bold 40px "Arial Narrow", Arial, sans-serif';

const near = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Gull Britannia: (oddments, item 16) the barrel, unrolled: along it from the breech (left) to the muzzle, and round it, its
 * top in the middle. Blacking laid on with a brush over pitted iron: it shines along the shoulders, where the port's
 * light and the lamp's lie (the rooms' paint has no gleam of its own: roomlight.ts), is rubbed to the metal on the rings
 * and wherever a visitor's hand goes, and has rusted from underneath, where nobody blacks it.
 */
function barrelIron(c: CanvasRenderingContext2D, w: number, h: number): void {
  const G = GUN_64;
  const long = G.muzzle - G.breech;
  pixels(c, w, h, (u, v) => {
    const z = G.breech + u * long;
    const round = Math.abs(v - 0.5) * 2; // 0 the top, 1 underneath
    const broad = noise(u * 9, v * 5, 9, 5, 61);
    const fine = noise(u * 150, v * 110, 150, 110, 62);
    const pit = noise(u * 64, v * 48, 64, 48, 63);
    const brush = noise(u * 14, v * 90, 14, 90, 64);
    let q: RGB = [74, 78, 80];
    const tone = 0.76 + 0.3 * broad + 0.16 * (fine - 0.5) + 0.2 * (brush - 0.5);
    q = [q[0] * tone, q[1] * tone, q[2] * tone];
    // The gleam of the blacking: a band along each shoulder, broken where the iron is pitted, and a thin one on the crown.
    const gleam = near(0.17, 0, Math.abs(round - 0.24)) * (0.45 + 0.75 * broad) * (pit > 0.72 ? 0.35 : 1);
    q = mixRgb(q, [206, 212, 212], 0.62 * gleam);
    q = mixRgb(q, [18, 19, 20], 0.5 * near(0.5, 0.95, round));
    // Rubbed to the metal on the rings' edges and, by the breech, where hands go.
    const ring = Math.min(...RINGS.map((r) => Math.abs(z - r)));
    const hand = near(0.5, 0.2, round) * near(0.34, 0.1, Math.abs(z + 0.66));
    const worn = Math.max(0.95 * near(0.022, 0.004, ring), 0.6 * hand) * (1 - 0.7 * near(0.5, 0.9, round));
    if (fine * 0.5 + broad * 0.5 > 0.78 - 0.5 * worn) q = mixRgb(q, [168, 162, 148], 0.75 * worn);
    // The step at each ring, in shadow on the low side.
    for (const r of [-0.345, 0.235]) q = mixRgb(q, [20, 20, 20], 0.5 * near(0.03, 0.006, Math.abs(z - r - 0.02)));
    // Rust: pinholes all over, and a bloom from underneath.
    const rust = noise(u * 34, v * 26, 34, 26, 65) * 0.6 + pit * 0.4;
    q = mixRgb(q, [124, 70, 38], 0.62 * near(0.66 - 0.2 * near(0.45, 0.9, round), 0.86, rust));
    return q;
  });
  // What the founders cut in the breech coil, filled with white by the Ministry: the broad arrow, the number, the weight.
  c.save();
  c.translate(w * ((-0.64 - G.breech) / long), h * 0.5);
  c.rotate(-Math.PI / 2);
  c.textAlign = 'center';
  c.strokeStyle = c.fillStyle = 'rgba(226,220,200,0.86)';
  c.lineWidth = 1.6;
  c.beginPath();
  for (const d of [-4, 0, 4]) {
    c.moveTo(0, -13);
    c.lineTo(d, -3);
  }
  c.stroke();
  c.font = 'bold 9px Georgia, serif';
  c.fillText('64 Pr', 0, 8);
  c.fillText('1863', 0, 18);
  c.restore();
}
/** Where the barrel's rings have their edges (z, m). */
const RINGS = [-0.96, -0.36, 0.2, 0.9, 0.985] as const;

/** A cheek's iron plate: the garrison's green over the Ministry's black, chipped along its edges, rivets down two rows. */
function cheekIron(c: CanvasRenderingContext2D, w: number, h: number): void {
  const [long, high] = CHEEK;
  const rivets: [number, number][] = [];
  for (let x = 0.06; x < long; x += 0.11) rivets.push([x, 0.05]);
  for (let y = 0.05; y < high; y += 0.11) rivets.push([0.06, y], [0.44, y], [0.72, y]);
  pixels(c, w, h, (u, v) => {
    const x = u * long;
    const y = (1 - v) * high;
    const broad = noise(u * 5, v * 4, 5, 4, 71);
    const fine = noise(u * 110, v * 80, 110, 80, 72);
    const t = 0.78 + 0.32 * broad + 0.14 * (fine - 0.5);
    let q: RGB = [86 * t, 98 * t, 78 * t];
    q = mixRgb(q, [150, 158, 136], 0.3 * near(0.2, high, y) * broad);
    let d = 1;
    let over = 0;
    for (const [a, b] of rivets) {
      const r = Math.hypot(x - a, y - b);
      if (r < d) {
        d = r;
        over = y - b;
      }
    }
    if (d < 0.013) q = mixRgb(q, over > -0.002 ? [196, 200, 180] : [34, 38, 32], 0.5);
    else if (d < 0.02) q = mixRgb(q, [30, 32, 26], 0.5);
    const chip = noise(u * 30, v * 24, 30, 24, 73) * 0.65 + noise(u * 90, v * 70, 90, 70, 74) * 0.35;
    const edge = Math.max(near(0.14, 0, y), 0.8 * near(0.03, 0, d), 0.7 * near(0.35, 0.6, y) * broad);
    const at = 0.86 - 0.2 * edge;
    if (chip > at) q = mixRgb([38, 40, 40], [118, 66, 36], noise(u * 50, v * 40, 50, 40, 75));
    else if (chip > at - 0.016) q = mixRgb(q, [206, 208, 186], 0.35);
    const run = noise(u * 26, v * 1.5, 26, 9, 76);
    return mixRgb(q, [112, 66, 36], 0.45 * near(0.66, 0.9, run) * near(0.55, 0.1, y));
  });
}
/** The cheek's picture is this long and high (m). */
const CHEEK = [0.96, 0.72] as const;

/** Tarred canvas: a close weave, soft folds along it, tar worn off where it was creased, a hem with its stitches. */
function tarredCanvas(c: CanvasRenderingContext2D, w: number, h: number): void {
  pixels(c, w, h, (u, v, x, y) => {
    const broad = noise(u * 3 + 2, v * 3, 3, 3, 82);
    // The folds run one way, and a little out of true.
    const roll = Math.sin((v * 5 + 0.5 * noise(u * 3, v * 4, 3, 4, 81)) * Math.PI * 2);
    const weave = ((x + y) % 2 ? 0.05 : -0.05) + 0.14 * (noise(u * 65, v * 50, 65, 50, 83) - 0.5);
    const t = 0.86 + 0.12 * broad + 0.05 * roll + weave;
    let q: RGB = [126 * t, 121 * t, 94 * t];
    const crease = Math.min(Math.abs(u - 0.5), Math.abs(v - 0.34));
    q = mixRgb(q, [172, 164, 134], 0.3 * near(0.018, 0.004, crease) * (0.4 + broad));
    const hem = Math.min(v, 1 - v);
    if (Math.abs(hem - 0.075) < 0.008) q = mixRgb(q, x % 5 < 3 ? [166, 158, 128] : [84, 78, 58], 0.35);
    return q;
  });
}

/** Three-strand rope: along the picture, the strands running across it. */
function ropeLay(c: CanvasRenderingContext2D, w: number, h: number): void {
  pixels(c, w, h, (u, v) => {
    const s = (((u * 20 + v * 2) % 1) + 1) % 1;
    const k = Math.sin(s * Math.PI);
    const t = 0.34 + 0.72 * Math.sqrt(k) + 0.14 * (noise(u * 120, v * 12, 120, 12, 91) - 0.5);
    return [176 * t, 148 * t, 102 * t];
  });
}

/** The paint, a picture at a time: each is one job for whoever has the time (roomlight.ts DayRoom). */
export function paintJobs(a: Atlas): (() => void)[] {
  const jobs: (() => void)[] = [];
  const at = (name: string, x: number, y: number, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) => {
    a.region(name, x, y, w, h);
    // A big picture is a dozen jobs, a strip at a time.
    const n = Math.max(1, Math.round((w * h) / 12000));
    for (let k = 0; k < n; k++) jobs.push(() => inStrip(k / n, (k + 1) / n, () => a.region(name, x, y, w, h, draw)));
  };
  at('wall', 0, 0, 512, 372, limewash({ long: WALL, high: TOP, dadoAt: 0.9, lime: rgb(0xe6e0cf), dado: rgb(0x52614f), stone: rgb(0x8d8678) }));
  at('lime', 516, 260, 256, 200, limewash({ long: 2, high: 2, dadoAt: -1, lime: rgb(0xd8d1be), dado: rgb(0x52614f), stone: rgb(0x8d8678) }));
  at('flags', 516, 0, 256, 256, flagstones(rgb(0x9a9284), 3));
  at('vault', 776, 0, 240, 200, washedBrick(7, 16, 5));
  at('boards', 776, 204, 240, 110, boards(rgb(0x7d5b3c), 3, 17));
  at('crate', 776, 318, 200, 120, (c, w, h) => {
    boards(rgb(0xa9865a), 4, 29)(c, w, h);
    c.fillStyle = 'rgba(60,40,22,0.8)';
    for (const x of [6, w - 26]) c.fillRect(x, 0, 2, h);
  });
  // The archive's rack: five shelves of box files, every spine lettered, and one gap with a card in it.
  at('rack', 0, 468, 512, 384, (c, W, H) => {
    c.fillStyle = '#120d09';
    c.fillRect(0, 0, W, H);
    const rows = 5;
    const bay = H / rows;
    for (let r = 0; r < rows; r++) {
      const y1 = (r + 1) * bay - 7;
      for (let x = 4, k = 0; x < W - 14; k++) {
        const q = hash(r * 31 + k * 7.3);
        const wide = 13 + Math.floor(q * 8);
        const tall = bay * (0.68 + 0.14 * hash(r * 17 + k * 3.1));
        if (!(r === 2 && k > 11 && k < 14)) {
          const base = [[176, 160, 124], [126, 134, 128], [192, 180, 146], [146, 116, 80], [104, 74, 56]][Math.floor(hash(r + k * 5.7) * 5)]!;
          const s = 0.78 + 0.3 * hash(k * 9.1 + r);
          c.fillStyle = `rgb(${base.map((b) => Math.round(b * s)).join(',')})`;
          c.fillRect(x, y1 - tall, wide - 1, tall);
          c.fillStyle = 'rgba(0,0,0,0.35)';
          c.fillRect(x + wide - 3, y1 - tall, 2, tall);
          c.fillStyle = '#e9e0c4';
          c.fillRect(x + 3, y1 - tall * 0.78, wide - 7, tall * 0.26);
          c.fillStyle = '#3b352b';
          for (let l = 0; l < 3; l++) c.fillRect(x + 4, y1 - tall * (0.74 - l * 0.07), (wide - 9) * (0.6 + 0.4 * hash(k + l * 3 + r)), 1.5);
          c.beginPath();
          c.arc(x + wide / 2 - 0.5, y1 - tall * 0.28, 2.4, 0, 7);
          c.fill();
        } else if (k === 12) {
          c.fillStyle = '#e8dcae';
          c.fillRect(x, y1 - bay * 0.42, 26, bay * 0.42);
          c.fillStyle = '#a3281f';
          c.fillRect(x + 3, y1 - bay * 0.34, 20, 3);
          c.fillStyle = '#4a4336';
          c.fillRect(x + 3, y1 - bay * 0.22, 16, 2);
        }
        x += wide;
      }
      c.fillStyle = '#5e4229';
      c.fillRect(0, y1, W, 7);
      c.fillStyle = 'rgba(0,0,0,0.45)';
      c.fillRect(0, y1 + 5, W, 3);
    }
    c.fillStyle = '#5e4229';
    for (const x of [0, W / 2 - 3, W - 7]) c.fillRect(x, 0, 7, H);
  });
  const sheet = (c: CanvasRenderingContext2D, w: number, h: number, seed: number, tint = '#ece3c8') => {
    c.fillStyle = tint;
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 14; k++) {
      c.fillStyle = `rgba(120,96,50,${(0.05 + 0.06 * hash(k + seed)).toFixed(3)})`;
      c.fillRect(w * hash(k * 3.3 + seed), h * hash(k * 5.1 + seed), w * 0.3 * hash(k * 7 + seed), h * 0.2 * hash(k + seed * 2));
    }
  };
  /** Lines of words, one under another: how high each stands (of the plate), its colour and its fount. */
  const words = (c: CanvasRenderingContext2D, w: number, h: number, sign: keyof typeof SIGNS, lines: readonly (readonly [string, number, string, string])[], from: number) => {
    let y = from * h;
    for (const [t, tall, col, font] of lines) {
      c.save();
      c.translate(0, y);
      letter(c, w, tall * h, t, null, col, font, { aspect: SIGNS[sign][0] / (SIGNS[sign][1] * tall) });
      c.restore();
      y += tall * h;
    }
  };
  // (oddments) The gun's own paint: its barrel unrolled, its cheeks, a tarred canvas, a rope's lay.
  at('barrel', 0, 854, 512, 168, barrelIron);
  at('cheek', 834, 902, 168, 118, cheekIron);
  at('canvas', 690, 918, 130, 100, tarredCanvas);
  at('rope', 776, 444, 200, 24, ropeLay);
  at('exhibit', 516, 492, 248, 160, (c, w, h) => {
    sheet(c, w, h, 3);
    c.strokeStyle = '#3a352c';
    c.lineWidth = 3;
    c.strokeRect(5, 5, w - 10, h - 10);
    words(c, w, h, 'exhibit', [
      ['ЭКСПОНАТ. ПУШКУ НЕ ДВИГАТЬ.', 0.24, '#9b2820', `bold 30px ${PIC}`],
      ['Она стоит ровно.', 0.18, '#9b2820', `italic 24px ${PIC}`],
      ['EXHIBIT. DO NOT MOVE THE GUN.', 0.2, '#26231e', `bold 26px ${PIC}`],
      ['It is straight.', 0.16, '#26231e', `italic 22px ${PIC}`],
    ], 0.1);
  });
  const board = (name: 'archive' | 'magazine', x: number, y: number, ru: string, en: string) =>
    at(name, x, y, 256, 68, (c, w, h) => {
      sheet(c, w, h, x, '#e6dec6');
      c.strokeStyle = '#5a5344';
      c.lineWidth = 2;
      c.strokeRect(2, 2, w - 4, h - 4);
      words(c, w, h, name, [
        [ru, 0.46, '#9b2820', 'bold 34px Arial, sans-serif'],
        [en, 0.38, '#26231e', 'bold 28px Arial, sans-serif'],
      ], 0.07);
    });
  board('archive', 768, 492, 'АРХИВ', 'ARCHIVE');
  board('magazine', 768, 564, 'ПОРОХОВОЙ ПОГРЕБ', 'MAGAZINE');
  at('naked', 768, 636, 128, 88, (c, w, h) => {
    sheet(c, w, h, 9, '#a3281f');
    words(c, w, h, 'naked', [
      ['НЕ КУРИТЬ', 0.32, '#f2ead6', 'bold 24px Arial, sans-serif'],
      ['NO NAKED LIGHTS', 0.24, '#f2ead6', 'bold 20px Arial, sans-serif'],
      ['1861', 0.2, '#f2ead6', 'bold 18px Arial, sans-serif'],
    ], 0.1);
  });
  at('out', 516, 656, 248, 72, (c, w, h) => {
    // Stencilled on the wall itself.
    limewash({ long: 0.7, high: 0.2, dadoAt: 0, lime: rgb(0xe2dccb), dado: rgb(0x52614f), stone: rgb(0x8d8678) })(c, w, h);
    c.save();
    c.translate(0, 0);
    letter(c, w * 0.7, h * 0.62, 'ВЫХОД', null, '#8f2a20', STENCIL, { aspect: (0.7 * 0.7) / (0.2 * 0.62) });
    c.translate(0, h * 0.56);
    letter(c, w * 0.7, h * 0.4, 'WAY OUT', null, '#2c2a26', STENCIL, { aspect: (0.7 * 0.7) / (0.2 * 0.4) });
    c.restore();
    c.fillStyle = '#8f2a20';
    c.beginPath();
    c.moveTo(w * 0.72, h * 0.4);
    c.lineTo(w * 0.85, h * 0.4);
    c.lineTo(w * 0.85, h * 0.2);
    c.lineTo(w * 0.97, h * 0.5);
    c.lineTo(w * 0.85, h * 0.8);
    c.lineTo(w * 0.85, h * 0.6);
    c.lineTo(w * 0.72, h * 0.6);
    c.fill();
  });
  at('calendar', 900, 636, 96, 126, (c, w, h) => {
    sheet(c, w, h, 21, '#eee6cf');
    c.fillStyle = '#a3281f';
    c.fillRect(0, 0, w, h * 0.27);
    letter(c, w, h * 0.27, 'МАРТ', null, '#f4ecd8', 'bold 28px Arial, sans-serif', { aspect: SIGNS.calendar[0] / (SIGNS.calendar[1] * 0.27) });
    c.fillStyle = '#35312a';
    for (let r = 0; r < 5; r++) for (let d = 0; d < 7; d++) if (r * 7 + d < 31) c.fillRect(w * (0.09 + d * 0.12), h * (0.36 + r * 0.11), 6, 6);
    // Every day of it crossed off, and then the month began again.
    c.strokeStyle = '#2f4a80';
    c.lineWidth = 1.4;
    for (let r = 0; r < 5; r++) for (let d = 0; d < 7; d++) if (r * 7 + d < 31) {
      const x = w * (0.09 + d * 0.12) - 2;
      const y = h * (0.36 + r * 0.11) - 2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 10, y + 10);
      if (hash(r * 7 + d) > 0.3) {
        c.moveTo(x + 10, y);
        c.lineTo(x, y + 10);
      }
      c.stroke();
    }
  });
  at('visitors', 516, 732, 170, 114, (c, w, h) => {
    sheet(c, w, h, 31, '#f0e9d4');
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(w / 2 - 2, 0, 4, h);
    c.fillStyle = 'rgba(70,90,130,0.45)';
    for (let k = 0; k < 9; k++) for (const x of [8, w / 2 + 8]) c.fillRect(x, h * (0.24 + k * 0.08), w / 2 - 16, 1);
    c.fillStyle = '#26231e';
    c.save();
    letter(c, w / 2, h * 0.2, 'ГОСТИ', null, '#9b2820', `bold 16px ${PIC}`, { aspect: (SIGNS.visitors[0] / 2) / (SIGNS.visitors[1] * 0.2) });
    c.translate(w / 2, 0);
    letter(c, w / 2, h * 0.2, 'VISITORS', null, '#26231e', `bold 15px ${PIC}`, { aspect: (SIGNS.visitors[0] / 2) / (SIGNS.visitors[1] * 0.2) });
    c.restore();
    // One entry, and it is a cat's.
    c.strokeStyle = '#2f3f70';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(12, h * 0.31);
    for (let k = 1; k < 9; k++) c.lineTo(12 + k * 6, h * (0.31 + (k % 2 ? -0.05 : 0.01)));
    c.stroke();
    c.fillStyle = '#5a4a38';
    for (const [x, y] of [[0.72, 0.5], [0.8, 0.6], [0.7, 0.72]] as const) {
      c.beginPath();
      c.arc(w * x, h * y, 5, 0, 7);
      c.fill();
      for (let t = -1; t <= 1; t++) {
        c.beginPath();
        c.arc(w * x + t * 5, h * y - 8 + Math.abs(t) * 2, 2, 0, 7);
        c.fill();
      }
    }
  });
  at('square', 690, 732, 140, 180, (c, w, h) => {
    // How often the gun has been squared: a slate, in fives.
    sheet(c, w, h, 41, '#23292a');
    letter(c, w, h * 0.16, 'РОВНО', null, '#e6e4da', `22px ${PIC}`, { aspect: SIGNS.square[0] / (SIGNS.square[1] * 0.16) });
    c.strokeStyle = '#dfddd2';
    c.lineWidth = 2;
    for (let k = 0; k < 38; k++) {
      const five = Math.floor(k / 5);
      const x = 14 + (five % 3) * 42 + (k % 5) * 7;
      const y = h * (0.22 + Math.floor(five / 3) * 0.24);
      c.beginPath();
      if (k % 5 === 4) {
        c.moveTo(x - 31, y + 24);
        c.lineTo(x + 2, y + 6);
      } else {
        c.moveTo(x + 2 * hash(k), y + 2);
        c.lineTo(x - 2 * hash(k + 9), y + 28);
      }
      c.stroke();
    }
  });
  at('page', 834, 768, 100, 130, (c, w, h) => {
    sheet(c, w, h, 51, '#f3ecd9');
    c.fillStyle = '#3b362d';
    for (let k = 0; k < 13; k++) c.fillRect(9, 12 + k * 8.4, (w - 20) * (k % 5 === 4 ? 0.5 : 0.8 + 0.2 * hash(k + 3)), 2);
    c.strokeStyle = 'rgba(120,70,30,0.35)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(w * 0.72, h * 0.75, 15, 0.4, 6);
    c.stroke();
  });
  at('forms', 516, 850, 170, 84, (c, w, h) => {
    boards(rgb(0xa9865a), 3, 37)(c, w, h);
    words(c, w, h, 'forms', [
      ['БЛАНКИ. ЧИСТЫЕ.', 0.4, 'rgba(28,24,20,0.88)', STENCIL],
      ['FORMS, BLANK', 0.3, 'rgba(28,24,20,0.88)', STENCIL],
    ], 0.12);
  });
  jobs.push(() => whiteTexel(a.bleed()));
  return jobs;
}

// ------------------------------------------------------------------ the walls

type UV = (s: number, t: number) => readonly [number, number];

/** The rooms' own faces: floors, walls with their doorways left open, the ports' cheeks, ceilings and vaults. */
function laySurfaces(a: Atlas): Shell {
  const sh = new Shell();
  /** A rectangle of patch `i` in tiles of the picture `name`, `long` by `high` metres, from (`s0`, `t0`) of the picture. */
  const tile = (i: number, name: string, lu: number, lv: number, long: number, high: number, s0 = 0, t0 = 0) => {
    const cutsOf = (from: number, len: number, step: number) => {
      const out = [0];
      for (let k = Math.floor(from / step + 1e-6) + 1; k * step - from < len - 1e-4; k++) out.push(k * step - from);
      out.push(len);
      return out;
    };
    const S1 = cutsOf(s0, lu, long);
    const T1 = cutsOf(t0, lv, high);
    for (let p = 0; p + 1 < S1.length; p++)
      for (let q = 0; q + 1 < T1.length; q++) {
        const fs = Math.floor((s0 + (S1[p]! + S1[p + 1]!) / 2) / long) * long;
        const ft = Math.floor((t0 + (T1[q]! + T1[q + 1]!) / 2) / high) * high;
        const uv: UV = (s, t) => a.uv(name, (s0 + s - fs) / long, (t0 + t - ft) / high);
        sh.rect(i, S1[p]!, S1[p + 1]!, T1[q]!, T1[q + 1]!, uv);
      }
  };
  const flat = (u0: number, u1: number, i0: number, i1: number, h: number, up: boolean, name = 'flags', long = 2, high = 2) => {
    const i = sh.patch({ o: [u0, h, -i1], u: [1, 0, 0], v: [0, 0, 1], lu: u1 - u0, lv: i1 - i0, n: [0, up ? 1 : -1, 0] });
    tile(i, name, u1 - u0, i1 - i0, long, high, ((u0 % long) + long) % long, ((-i1 % high) + high) % high);
  };
  /** An upright face from (u0, i0) to (u1, i1), h0 to h1, facing n, its wall's paint running on from its neighbours'. */
  const up = (u0: number, i0: number, u1: number, i1: number, h0: number, h1: number, n: V) => {
    const lu = Math.hypot(u1 - u0, i1 - i0);
    if (lu < 0.02 || h1 - h0 < 0.02) return;
    const d: V = [(u1 - u0) / lu, 0, -(i1 - i0) / lu];
    const i = sh.patch({ o: [u0, h0, -i0], u: d, v: [0, 1, 0], lu, lv: h1 - h0, n });
    tile(i, 'wall', lu, h1 - h0, WALL, TOP, (((u0 * 1.37 + i0) % WALL) + WALL) % WALL, h0);
  };
  /** A wall along u at i (facing `z`), with openings (from, to, foot, head). */
  const wallU = (u0: number, u1: number, i: number, z: number, high: number, holes: readonly (readonly [number, number, number, number])[]) => {
    let x = u0;
    // (To the skins of the opening's own sides: short of them, a line of the bare wall showed down every corner.)
    for (const [b0, b1, k0, k1] of [...holes].sort((p, q) => p[0] - q[0])) {
      const [a0, a1, h0, h1] = [b0 + g, b1 - g, k0 && k0 + g, k1 - g];
      up(x, i, a0, i, 0, high, [0, 0, z]);
      up(a0, i, a1, i, 0, h0, [0, 0, z]);
      up(a0, i, a1, i, h1, high, [0, 0, z]);
      x = a1;
    }
    up(x, i, u1, i, 0, high, [0, 0, z]);
  };
  const doors = (of: (d: PassageRoom) => boolean) => PASSAGE_DOORS.filter(of).map((d) => [d.u0, d.u1, 0, HEAD] as const);
  for (const r of PASSAGE_ROOMS) {
    const high = r.ceiling - S.floor;
    const casemate = r.id.startsWith('casemate');
    flat(r.u0, r.u1, r.i0, r.i1, g, true);
    const inDoors = doors((d) => Math.abs(d.i0 - r.i1) < 1e-6 && d.u0 > r.u0 - 1e-6 && d.u1 < r.u1 + 1e-6);
    const outDoors = doors((d) => Math.abs(d.i1 - r.i0) < 1e-6 && d.u0 > r.u0 - 1e-6 && d.u1 < r.u1 + 1e-6);
    // Inland wall, seaward wall (a casemate's has its port), the two ends.
    wallU(r.u0, r.u1, r.i1 - g, 1, high, inDoors);
    wallU(r.u0, r.u1, r.i0 + g, -1, high, casemate ? EMBRASURES.filter((e) => e.u0 > r.u0 && e.u1 < r.u1).map((e) => [e.u0, e.u1, SILL, PORT] as const) : outDoors);
    const side = casemate ? VAULT_SPRING : high;
    up(r.u0 + g, r.i0, r.u0 + g, r.i1, 0, side, [1, 0, 0]);
    // (The passage is open to the stair's foot at its north-east end.)
    if (r.id !== 'passage') up(r.u1 - g, r.i0, r.u1 - g, r.i1, 0, side, [-1, 0, 0]);
    if (casemate) {
      // The vault: a segmental barrel from side wall to side wall, its axis the gun's line of fire: brick, a flat a course.
      const half = (r.u1 - r.u0) / 2;
      const rise = high - 0.02 - VAULT_SPRING;
      const R = (half * half + rise * rise) / (2 * rise);
      const a1 = Math.asin(half / R);
      const N = 12;
      const pt = (k: number): [number, number] => {
        const x = -a1 + (2 * a1 * k) / N;
        return [(r.u0 + r.u1) / 2 + Math.sin(x) * R, high - 0.02 - R + Math.cos(x) * R];
      };
      for (let k = 0; k < N; k++) {
        const [xa, ya] = pt(k);
        const [xb, yb] = pt(k + 1);
        const l = Math.hypot(xb - xa, yb - ya);
        const i = sh.patch({ o: [xa, ya, -r.i1], u: [0, 0, 1], v: [(xb - xa) / l, (yb - ya) / l, 0], lu: r.i1 - r.i0, lv: l, n: [(yb - ya) / l, -(xb - xa) / l, 0] });
        const t0 = (k % 4) / 4;
        for (const [s0, s1] of [[0, 1.6], [1.6, r.i1 - r.i0]] as const) sh.rect(i, s0, s1, 0, l, (s, t) => a.uv('vault', (s - s0) / 1.6, t0 + (t / l) * 0.25));
      }
    } else flat(r.u0, r.u1, r.i0, r.i1, high - g, false, 'lime');
  }
  for (const d of PASSAGE_DOORS) {
    flat(d.u0, d.u1, d.i0, d.i1, g, true);
    flat(d.u0, d.u1, d.i0 - g, d.i1 + g, HEAD - g, false, 'lime');
    up(d.u0 + g, d.i0 - g, d.u0 + g, d.i1 + g, 0, HEAD, [1, 0, 0]);
    up(d.u1 - g, d.i0 - g, d.u1 - g, d.i1 + g, 0, HEAD, [-1, 0, 0]);
  }
  // The ports: sill, head and cheeks, to a hand from the face.
  for (const e of EMBRASURES) {
    flat(e.u0, e.u1, 0.03, S.front + g, SILL + g, true);
    flat(e.u0, e.u1, 0.03, S.front + g, PORT - g, false, 'lime');
    up(e.u0 + g, 0.03, e.u0 + g, S.front + g, SILL, PORT, [1, 0, 0]);
    up(e.u1 - g, 0.03, e.u1 - g, S.front + g, SILL, PORT, [-1, 0, 0]);
  }
  // The stair's foot.
  flat(STAIR.u0, STAIR.u1, STAIR.i1, STAIR.landing, g, true);
  return sh;
}

// ------------------------------------------------------------------ the light

/** The lamp over his table, and where the magazine's stands behind its glass. */
const PENDANT = { u: 5.3, i: 2.62, h: 1.92 } as const;
const RECESS = { u: -0.95, i: 5.98, h: 1.25 } as const;
/** The caged lamps along the passage, on its inland wall: by the first doorway, by the third, and one at the far end. */
const CAGED: readonly (readonly [number, number])[] = [[3.7, 1], [8.3, 0.8], [-1.0, 0.55]];
const WARM: V = [1, 0.76, 0.46];
const by = (c: V, k: number): V => [c[0] * k, c[1] * k, c[2] * k];

function lamps(): Lamp[] {
  return [
    { at: [PENDANT.u, PENDANT.h - 0.05, -PENDANT.i], colour: by(WARM, 3.3), r: 1.15, reach: 7, dir: [0, -1, 0], from: 0.12, whole: 0.5 },
    ...CAGED.map(([u, k]): Lamp => ({ at: [u, 2.02, -8.14], colour: by(WARM, 0.95 * k), r: 1.1, reach: 6 })),
    { at: [RECESS.u, RECESS.h, -(RECESS.i - 0.12)], colour: by(WARM, 1.9), r: 1.15, reach: 6 },
  ];
}

/** The day at the ports and down the stair, at noon on a clear day (one figure: its colour is the hour's, `setDay`). */
function sky(): Lamp[] {
  const out: Lamp[] = [];
  const one = (k: number): V => [k, k, k];
  for (const e of EMBRASURES)
    for (const a of [0.2, 0.5, 0.8]) for (const h of [0.75, 1.75]) out.push({ at: [e.u0 + (e.u1 - e.u0) * a, h, -0.2], colour: one(0.3), r: 1.9, reach: 8, dir: [0, 0, -1], from: 0.02, whole: 0.6 });
  for (const [u, h, i] of [[13.2, 4.3, 6.9], [14.2, 4.3, 6.9], [13.7, 4.6, 4.6]] as const) out.push({ at: [u, h, -i], colour: one(0.62), r: 3, reach: 9 });
  return out;
}

/** What stands in the light's way: the plan's own boxes (walls, vaults, furniture), and the pile on his table. */
/**
 * (oddments) `gun`: for the gun's own light. Its tube is rounder than the plan's box, so its skin lay inside what stands in
 * the light's way and was black from the trunnions to the muzzle; a core well inside the tube stands for it there.
 */
function boxesOf(gun = false): Box[] {
  const { baked, plan } = passageBoxes();
  const f = S.floor;
  const box = (b: { u0: number; u1: number; i0: number; i1: number; h0: number; h1: number }): Box => ({ x0: b.u0, x1: b.u1, y0: b.h0 - f, y1: b.h1 - f, z0: -b.i1, z1: -b.i0 });
  const out = [...baked.filter((b) => b.what !== 'step'), ...plan.filter((b) => b.h0 < S.top - 0.1 && !(gun && b.what === 'barrel'))].map(box);
  if (gun) {
    const G = GUN_64;
    out.push({ x0: G.u - 0.08, x1: G.u + 0.08, y0: G.axis - 0.08, y1: G.axis + 0.08, z0: -G.i + G.breech + 0.06, z1: -G.i + G.muzzle - 0.06 });
  }
  const p = ARCHIVE_PILE;
  out.push(box({ u0: p.u - p.w / 2, u1: p.u + p.w / 2, i0: p.i - p.d / 2, i1: p.i + p.d / 2, h0: f + 0.75, h1: p.top }));
  // His table is a top on legs: the light goes under it. (It is baked as a block.)
  return out;
}

// ------------------------------------------------------------------ the gun

const quarter = Math.PI / 2;
const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);

/**
 * The Ministry's exhibit: a 64-pounder rifled muzzle-loader on a sliding carriage and a traversing platform
 * (docs/1967/castle-passages.md), drawn about the plan's boxes, which are all that is solid of it. What traverses with
 * the platform goes to `gun`; the racers in the floor and what is on the walls, to `still`. No part reaches further than
 * the plan's boxes by more than a hand, save the trucks, the racers and what is against the walls.
 */
function gun64(still: Mesher, gun: Mesher, a: Atlas): void {
  const G = GUN_64;
  const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => M(G.u + x, y, -G.i + z, rx, ry, rz);
  // The barrel: a profile of (radius, place along the axis) turned about the axis; blacking worn to iron on its rings.
  // (oddments) Its rings have round edges, its long runs are cut so that the room's light falls along them, and its iron
  // is a picture (barrelIron): it was one flat grey, sixteen rings of fourteen sides, and read as a black pipe.
  const prof: [number, number][] = [
    [0.0, G.breech - 0.16], [0.05, G.breech - 0.143], [0.066, G.breech - 0.11], [0.05, G.breech - 0.065], [0.05, G.breech - 0.03],
    [0.2, G.breech], [0.235, G.breech + 0.03], [0.235, -0.66], [0.235, -0.37], [0.205, -0.34],
    [0.205, -0.06], [0.205, 0.21], [0.18, 0.232], [0.162, 0.55],
    [0.146, G.muzzle - 0.14], [0.168, G.muzzle - 0.1], [0.168, G.muzzle - 0.015], [0.158, G.muzzle], [0.1, G.muzzle],
  ];
  const barrel = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 16).rotateX(quarter);
  // (The lathe's seam is underneath.)
  {
    const p = barrel.getAttribute('position');
    const t = barrel.getAttribute('uv');
    for (let k = 0; k < t.count; k++) {
      // (The breech's face is laid flat on a patch of the tube's side, dark below and shining above: by its place along
      // the barrel all of it is one line of the picture, drawn out from the button in rays.)
      const face = p.getZ(k) < G.breech + 0.001;
      const along = face ? p.getX(k) - 0.07 : p.getZ(k);
      const [x, y] = a.uv('barrel', (along - G.breech) / (G.muzzle - G.breech), face ? 0.19 + p.getY(k) / 1.5 : t.getX(k));
      t.setXY(k, x, y);
    }
  }
  gun.add(barrel, 0xffffff, at(0, G.axis, 0), { uv: 'own' });
  // The vent is polished: he does it on Fridays.
  gun.add(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8), BRASS, at(0, G.axis + 0.24, -0.86));
  gun.add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12).rotateX(quarter), TIMBER, at(0, G.axis, G.muzzle + 0.005));
  gun.add(new THREE.SphereGeometry(0.025, 6, 4), BRASS, at(0, G.axis, G.muzzle + 0.03));
  gun.add(new THREE.CylinderGeometry(0.07, 0.07, 1.06, 10).rotateZ(quarter), 0x5a5e5c, at(0, G.axis, 0.1));
  // The cheeks: a plate each side of the carriage's block, stepped down towards the breech.
  const cheek = new THREE.Shape([[-0.45, 0.15], [0.5, 0.15], [0.5, 0.34], [0.4, 0.34], [0.4, 0.56], [0.18, 0.56], [0.18, 0.72], [-0.02, 0.86], [-0.3, 0.86], [-0.45, 0.6]].map(([p, q]) => new THREE.Vector2(p, q)));
  for (const sd of [-1, 1]) {
    // (The shape's first figure is the way to the breech, −z; turned so that its depth is across.)
    const on = (_x: number, y: number, z: number): [number, number] => a.uv('cheek', (0.48 - (z + G.i)) / CHEEK[0], (y - 0.15) / CHEEK[1]);
    gun.add(new THREE.ExtrudeGeometry(cheek, { depth: 0.07, bevelEnabled: false }).rotateY(quarter), 0xffffff, at(sd > 0 ? 0.41 : -0.48, 0, 0), { flat: true, uv: on });
    // (oddments) The trunnion's end in its bearing, and the ring bolt that the breeching is made fast to.
    gun.add(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 9).rotateZ(quarter), 0x8b8d88, at(sd * 0.488, G.axis - 0.03, 0.1));
    gun.add(new THREE.TorusGeometry(0.035, 0.009, 3, 7).rotateY(quarter), 0x6c6a62, at(sd * 0.497, 0.47, -0.3));
    gun.add(new THREE.BoxGeometry(0.09, 0.03, 0.2), DARK, at(sd * 0.445, G.axis + 0.1, 0.1));
    for (const z of [0.03, 0.17]) gun.add(new THREE.BoxGeometry(0.032, 0.05, 0.032), 0x7a7a72, at(sd * 0.445, G.axis + 0.125, z));
  }
  // The slide: two beams outside the cheeks, a transom at each end, the stops at the front.
  for (const sd of [-1, 1]) paintedBox(gun, a, 'boards', 0xffffff, 0.14, 0.14, 1.2, [G.u + sd * 0.62, 0.22, -G.i + 0.1]);
  for (const z of [0.65, -0.45]) gun.add(new THREE.BoxGeometry(1.5, 0.1, 0.1), DARK, at(0, 0.2, z));
  for (const sd of [-1, 1]) gun.add(new THREE.BoxGeometry(0.1, 0.16, 0.08), DARK, at(sd * 0.62, 0.37, 0.66));
  // (oddments) The breeching: a rope from one cheek's ring round the cascabel to the other's, slack; its tail is left over
  // on the south-west side, hanging to the platform. And on the other beam a tarred canvas, folded, for when it is wet.
  const line = (pts: readonly V[], r: number) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const long = curve.getLength();
    const n = Math.max(4, Math.round(long / 0.13));
    const g = new THREE.TubeGeometry(curve, n, r, 4);
    const t = g.getAttribute('uv');
    // (The picture is 0.9 m of rope: gone along to its end and back, or a triangle would straddle it.)
    for (let k = 0; k < t.count; k++) {
      const s = (Math.round(t.getX(k) * n) * long) / n / 0.9;
      const [x, y] = a.uv('rope', Math.abs(((s + 1) % 2) - 1), t.getY(k));
      t.setXY(k, x, y);
    }
    gun.add(g, 0xffffff, at(0, 0, 0), { uv: 'own' });
  };
  const neck = G.breech - 0.06;
  line([[-0.52, 0.45, -0.3], [-0.53, 0.4, -0.5], [-0.4, 0.5, -0.82], [-0.17, 0.66, neck - 0.01], [0, 0.72, neck - 0.045], [0.17, 0.66, neck - 0.01], [0.4, 0.5, -0.82], [0.53, 0.4, -0.5], [0.52, 0.45, -0.3]], 0.017);
  line([[-0.515, 0.45, -0.3], [-0.55, 0.36, -0.27], [-0.72, 0.31, -0.24], [-0.79, 0.21, -0.2], [-0.8, 0.185, -0.1], [-0.76, 0.18, 0.02], [-0.72, 0.18, -0.08]], 0.015);
  {
    // Folded in four and thrown over the beam: three thicknesses on it, one hanging down its outer side.
    const fold = (w: number, h: number, d: number, x: number, y: number, z: number, ry: number) => paintedBox(gun, a, 'canvas', 0xffffff, w, h, d, [G.u + x, y, -G.i + z], ry);
    fold(0.2, 0.022, 0.46, 0.62, 0.302, 0.2, 0.03);
    fold(0.19, 0.02, 0.43, 0.615, 0.322, 0.19, -0.05);
    fold(0.17, 0.018, 0.4, 0.62, 0.34, 0.2, 0.08);
    fold(0.014, 0.13, 0.42, 0.714, 0.25, 0.2, 0.03);
  }
  // The quoin under the breech on its bed, between the cheeks.
  gun.add(new THREE.BoxGeometry(0.82, 0.07, 0.3), 0x4a5346, at(0, 0.415, -0.36));
  const quoin = new THREE.Shape([[-0.14, 0], [0.14, 0], [0.14, 0.085], [-0.14, 0.03]].map(([p, q]) => new THREE.Vector2(p, q)));
  gun.add(new THREE.ExtrudeGeometry(quoin, { depth: 0.16, bevelEnabled: false }).rotateY(quarter), TIMBER, at(-0.08, 0.45, -0.36), { flat: true });
  for (const sd of [-1, 1])
    for (const z of [0.6, -0.4]) {
      gun.add(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10).rotateZ(quarter), 0x55534e, at(sd * 1.05, 0.11, z));
      gun.add(new THREE.BoxGeometry(0.12, 0.05, 0.08), DARK, at(sd * 1.01, 0.12, z));
    }
  // Everything baked of it has its skin: the platform's block and the carriage's.
  for (const what of ['racer', 'carriage']) {
    const b = PASSAGE_PROPS.find((p) => p.what === what)!;
    const h0 = b.h0 - S.floor;
    const h1 = b.h1 - S.floor;
paintedBox(still, a, what === 'racer' ? 'boards' : 'cheek', what === 'racer' ? 0x8f918a : 0xc8ccc0, b.u1 - b.u0 + g, h1 - h0, b.i1 - b.i0 + g, [(b.u0 + b.u1) / 2, (h0 + h1) / 2 + g / 2, -(b.i0 + b.i1) / 2]);
  }
  // The racers: two arcs of iron let into the flags, bright where the trucks run, and the pivot's plate.
  for (const [r, deg] of [[G.racers[0], 56], [G.racers[1], 36]] as const) {
    const w = (deg * Math.PI) / 180;
    still.add(new THREE.RingGeometry(r - 0.04, r + 0.04, 20, 1, quarter - w, 2 * w).rotateX(-quarter), 0x6b6256, at(0, 0.02, G.pivot));
    still.add(new THREE.RingGeometry(r - 0.012, r + 0.012, 12, 1, quarter - w * 0.3, 0.6 * w).rotateX(-quarter), 0xa8a294, at(0, 0.024, G.pivot));
  }
  still.add(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 10), DARK, at(0, 0.027, G.pivot - 0.2));
  // On the south-west wall, the side arms on two hooks: a rammer and a sponge, their heads towards the port.
  const wall = 0.8 - G.u + 0.07;
  for (const [y, head, hex, hr] of [[1.42, 0.16, TIMBER, 0.065], [1.6, 0.28, 0xd8d2c0, 0.075]] as const) {
    still.add(new THREE.CylinderGeometry(0.02, 0.02, 2.1, 6).rotateX(quarter), TIMBER, at(wall, y, 0));
    still.add(new THREE.CylinderGeometry(hr, hr, head, 10).rotateX(quarter), hex, at(wall, y, 1.05 + head / 2));
  }
  for (const z of [-0.7, 0.7]) still.add(new THREE.BoxGeometry(0.09, 0.3, 0.04), DARK, at(wall - 0.025, 1.5, z));
}

/** A shell standing on its base, point up. */
function shot(m: Mesher, u: number, i: number, y = 0.08): void {
  m.add(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 7, 1, true), 0x3a3e3d, M(u, y + 0.13, -i));
  m.add(new THREE.ConeGeometry(0.08, 0.14, 7, 1, true), 0x3a3e3d, M(u, y + 0.33, -i));
  m.add(new THREE.CylinderGeometry(0.083, 0.083, 0.03, 7, 1, true), 0x9a7434, M(u, y + 0.03, -i));
}

// ------------------------------------------------------------------ what is kept there

/**
 * The dozen things a room, at a gull's height. Each keeps off where the file's gull walks (M8's places and the doorways'
 * mouths), where its people stand (the archivist's table and his errand by u 6.45 and the doorways) and where the landing
 * assist brings a gull in (each casemate's perch, in line with its port).
 */
function dress(m: Mesher, glass: Mesher, a: Atlas): void {
  /** A box between u0..u1, i0..i1, h0..h1 (m over the floor), plain or of a picture. */
  const B = (u0: number, u1: number, i0: number, i1: number, h0: number, h1: number, hex: number, pic?: string) => {
    const at: V = [(u0 + u1) / 2, (h0 + h1) / 2, -(i0 + i1) / 2];
    if (pic) paintedBox(m, a, pic, hex, u1 - u0, h1 - h0, i1 - i0, at);
    else m.box(hex, u1 - u0, h1 - h0, i1 - i0, ...at);
  };
  /** A flat picture: on a wall that faces `n`, its middle at (u, h, i); `tilt` turns it on its nail. */
  const hang = (pic: keyof typeof SIGNS, u: number, h: number, i: number, n: 'in' | 'out' | '+u' | '-u', tilt = 0) => {
    const [w, t] = SIGNS[pic];
    const yaw = n === 'out' ? 0 : n === 'in' ? Math.PI : n === '+u' ? quarter : -quarter;
    const geo = a.mapInto(new THREE.PlaneGeometry(w, t), pic);
    m.add(geo, 0xffffff, new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(tilt)).setPosition(u, h, -i), { uv: 'own' });
  };
  /** A sheet of paper lying at (u, i), h up, turned by `r`. */
  const lay = (pic: string | undefined, w: number, d: number, u: number, i: number, h: number, r: number, hex = 0xffffff) => {
    const geo = new THREE.PlaneGeometry(w, d).rotateX(-quarter);
    m.add(pic ? a.mapInto(geo, pic) : geo, hex, M(u, h, -i, 0, r), pic ? { uv: 'own' } : {});
  };
  const FILES = [0xb7a37c, 0x838d86, 0xc4b795, 0x9a7a54];
  const mug = (u: number, i: number, h: number, hex: number, tea = true) => {
    m.add(new THREE.CylinderGeometry(0.036, 0.032, 0.09, 10, 1, true), hex, M(u, h + 0.045, -i));
    m.add(new THREE.CircleGeometry(0.034, 10).rotateX(-quarter), tea ? 0x5a2e14 : 0x8a8a80, M(u, h + 0.075, -i));
    m.add(new THREE.TorusGeometry(0.025, 0.006, 3, 6), hex, M(u + 0.045, h + 0.045, -i));
  };

  // ---- 1. the south-west casemate: the exhibit, and one man's care of it.
  gunRoom();
  function gunRoom(): void {
    // The Ministry's notice, with his own line under theirs, on the pier beside the doorway.
    hang('exhibit', 1.3, 1.5, 4.4 - 0.02, 'out', -0.02);
    // His slate: how often it has been squared. It hangs where he stands to do it.
    hang('square', 0.8 + 0.022, 1.12, 3.75, '+u', 0.03);
    B(0.8 + g, 0.83, 3.74, 3.76, 1.35, 1.42, IRON);
    // Chalk round the platform, where it ought to be, and a tick at each corner: gone over a good many times.
    const chalk = (u0: number, i0: number, u1: number, i1: number, w = 0.022) => {
      const l = Math.hypot(u1 - u0, i1 - i0);
      m.add(new THREE.PlaneGeometry(l, w).rotateX(-quarter), 0xf4f2ea, M((u0 + u1) / 2, 0.017, -(i0 + i1) / 2, 0, Math.atan2(i1 - i0, u1 - u0)));
    };
    for (const [u, sd] of [[1.22, -1], [3.58, 1]] as const) {
      chalk(u, 2.3, u, 3.7);
      chalk(u, 2.3, u - sd * 0.3, 2.3);
      chalk(u, 3.7, u - sd * 0.3, 3.7);
      chalk(u - sd * 0.02, 2.34, u - sd * 0.01, 3.6, 0.01);
      chalk(u + sd * 0.09, 2.96, u - sd * 0.09, 3.04);
    }
    // The spirit level on the platform, a rag, and his tin of blacking.
    B(1.5, 1.86, 2.46, 2.52, 0.165, 0.2, TIMBER);
    B(1.65, 1.71, 2.457, 2.523, 0.18, 0.203, 0xb8d070);
    m.post(0x2a2c2b, 0.05, 0.05, 0.165, 0.2, 3.2, -2.52, 10);
    lay(undefined, 0.17, 0.14, 3.16, 3.46, 0.168, 0.5, 0xb8a888);
    // Shells in a rail by the north-east wall, in the front corner, and dusted.
    B(3.72, 3.96, 1.25, 2.55, 0, 0.08, 0xffffff, 'boards');
    for (let k = 0; k < 5; k++) shot(m, 3.84, 1.4 + k * 0.25);
    // A broom in the corner by the port.
    m.rod(TIMBER, 0.014, [1.0, 0.1, -1.26], [0.84, 1.35, -1.23], 5);
    m.box(0xb59a5c, 0.24, 0.13, 0.05, 0.98, 0.077, -1.255);
  }

  // ---- 2. the middle casemate: the archive.
  {
    // His table: a deal top on the block that is solid, an apron, a drawer that sticks.
    const t = PASSAGE_PROPS.find((p) => p.what === 'table')!;
    B(t.u0 - 0.004, t.u1 + g, t.i0 - g, t.i1 + g, 0.7, 0.75 + g, 0xffffff, 'boards');
    B(t.u0, t.u1 + 0.006, t.i0 - 0.006, t.i1 + 0.006, 0, 0.7, 0x4b3524, 'boards');
    B(4.95, 5.4, t.i1 + 0.006, t.i1 + 0.018, 0.5, 0.66, 0xd8c0a0, 'boards');
    m.add(new THREE.SphereGeometry(0.018, 8, 5), BRASS, M(5.17, 0.58, -(t.i1 + 0.03)));
    // The in-tray: the pile the file lies on.
    const pile = ARCHIVE_PILE;
    const tt = 0.75 + g;
    for (let k = 0; k < 3; k++) {
      const du = ((k * 5) % 3) * 0.015 - 0.015;
      const h1 = k === 2 ? pile.top - S.floor - 0.002 : tt + (k + 1) * 0.105;
      B(pile.u - pile.w / 2 + du, pile.u + pile.w / 2 + du, pile.i - pile.d / 2, pile.i + pile.d / 2, tt + k * 0.105, h1 - 0.005, FILES[k]!);
      B(pile.u - 0.07 + du, pile.u + 0.07 + du, pile.i + pile.d / 2, pile.i + pile.d / 2 + 0.003, tt + k * 0.105 + 0.03, tt + k * 0.105 + 0.075, PAPER);
    }
    // The typewriter, a sheet in it that says what the last one said.
    const tw = { u: 5.66, i: 2.62 };
    B(tw.u - 0.14, tw.u + 0.14, tw.i - 0.12, tw.i + 0.12, tt, tt + 0.07, 0x3a4640);
    B(tw.u - 0.13, tw.u + 0.13, tw.i - 0.1, tw.i + 0.02, tt + 0.07, tt + 0.1, 0x222725);
    for (let r = 0; r < 3; r++) B(tw.u - 0.1, tw.u + 0.1, tw.i + 0.035 + r * 0.027, tw.i + 0.05 + r * 0.027, tt + 0.07, tt + 0.084 - r * 0.004, 0xcfc8b4);
    m.add(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 8).rotateZ(quarter), 0x1a1a1a, M(tw.u, tt + 0.12, -(tw.i - 0.1)));
    const sheet = a.mapInto(new THREE.PlaneGeometry(0.2, 0.2), 'page', 0, 0.23, 1, 1);
    m.add(sheet, 0xffffff, M(tw.u, tt + 0.22, -(tw.i - 0.125), 0.12, Math.PI), { uv: 'own' });
    m.add(a.mapInto(new THREE.PlaneGeometry(0.2, 0.2), 'page', 0, 0.23, 1, 1), 0xd8d0bc, M(tw.u, tt + 0.22, -(tw.i - 0.122), -0.12), { uv: 'own' });
    // His mug, his stamp and its pad, his pen's empty stand, a page he is pleased with, a photograph from home.
    mug(4.97, 2.52, tt, 0xe9e4d6);
    m.post(0x3a2a1e, 0.02, 0.014, tt + 0.018, tt + 0.09, 5.04, -2.97, 8);
    B(4.98, 5.1, 2.92, 3.02, tt, tt + 0.018, 0x55386a);
    B(5.02, 5.1, 2.7, 2.75, tt, tt + 0.03, BRASS);
    lay('page', 0.2, 0.26, 5.58, 2.93, tt + 0.003, 0.25);
    B(4.86, 4.875, 2.7, 2.82, tt, tt + 0.16, 0x6a4a2e);
    B(4.875, 4.878, 2.715, 2.805, tt + 0.015, tt + 0.145, 0xcfc3a4);
    m.add(new THREE.CircleGeometry(0.024, 8).rotateY(quarter), 0xa87a62, M(4.881, tt + 0.09, -2.76));
    m.add(new THREE.CircleGeometry(0.036, 8, 0, Math.PI).rotateY(quarter), 0x5a6a8a, M(4.8805, tt + 0.03, -2.76));
    // The lamp: a green enamel shade on a flex from a hook in the vault, over the file.
    const L = PENDANT;
    const crown = 2.52;
    m.rod(0x2a2622, 0.006, [L.u, L.h + 0.16, -L.i], [L.u, crown, -L.i], 4);
    m.add(new THREE.CylinderGeometry(0.03, 0.17, 0.13, 12, 1, true), 0x2f6a4a, M(L.u, L.h + 0.08, -L.i));
    m.add(new THREE.CylinderGeometry(0.028, 0.168, 0.128, 12, 1, true).scale(-1, 1, 1), 0xefe8d4, M(L.u, L.h + 0.078, -L.i));
    m.add(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8), 0x2a2622, M(L.u, L.h + 0.155, -L.i));
    lit(new THREE.SphereGeometry(0.045, 8, 5).translate(L.u, L.h + 0.02, -L.i), [4.5, 3.4, 2]);
    // The archive's rack, front and end, carried up to the vault.
    const r = PASSAGE_PROPS.find((p) => p.what === 'shelves' && p.u0 > 0)!;
    B(r.u0, r.u1, r.i0 - 0.006, r.i0, 0, 2.55, 0x9a8a78, 'boards');
    B(r.u0, r.u1, r.i1, r.i1 + 0.006, 0, 2.55, 0x9a8a78, 'boards');
    B(r.u0, r.u1, r.i0, r.i1, 2.0, 2.02, TIMBER);
    quad(m, 0xffffff, [r.u0 - 0.008, 0, -r.i0], [r.u0 - 0.008, 0, -r.i1], [r.u0 - 0.008, 2.5, -r.i1], [r.u0 - 0.008, 2.5, -r.i0], [-1, 0, 0], a, 'rack');
    // Two files that are not quite in; a ladder would be too much to ask, so there is a box to stand on.
    B(r.u0 - 0.07, r.u0 + 0.1, 2.2, 2.3, 0.54, 0.86, FILES[1]!);
    B(r.u0 - 0.04, r.u0 + 0.1, 3.42, 3.53, 1.04, 1.37, FILES[3]!);
    B(7.1, 7.4, 1.5, 1.9, 0, 0.24, 0xffffff, 'crate');
    // The calendar: March, every day of it crossed off, and nobody has turned it. Under it the visitors' book.
    hang('calendar', 6.75, 1.62, 4.4 - 0.02, 'out', 0.03);
    B(6.5, 7.0, 4.2, 4.4, 0.92, 0.95, TIMBER);
    for (const u of [6.56, 6.94]) B(u - 0.012, u + 0.012, 4.24, 4.4, 0.8, 0.92, IRON);
    B(6.55, 6.95, 4.205, 4.385, 0.95, 0.965, 0x6a2a24);
    const book = a.mapInto(new THREE.PlaneGeometry(0.4, 0.2), 'visitors').rotateX(-quarter);
    m.add(book, 0xffffff, M(6.75, 0.972, -4.295), { uv: 'own' });
    sagging(m, 0xd8ccb0, 0.003, [6.94, 0.95, -4.22], [6.8, 0.975, -4.24], 0.12, 5, 3);
    // His greatcoat and cap on the pier, and a geranium on the sill that is doing better than anyone.
    m.rod(IRON, 0.01, [4.8, 1.62, -3.8], [4.88, 1.64, -3.8], 5);
    m.add(new THREE.CylinderGeometry(0.165, 0.21, 0.92, 9, 1, true).scale(0.42, 1, 1), 0x6b6446, M(4.9, 1.1, -3.8));
    m.add(new THREE.CylinderGeometry(0.06, 0.17, 0.1, 9, 1, true).scale(0.42, 1, 1), 0x6b6446, M(4.9, 1.61, -3.8));
    for (const sd of [-1, 1]) m.rod(0x635c41, 0.036, [4.905, 1.6, -3.8 + sd * 0.1], [4.925, 0.96, -3.8 + sd * 0.185], 6, 0.05);
    for (let k = 0; k < 4; k++) B(4.978, 4.985, 3.79, 3.81, 0.98 + k * 0.13, 1.0 + k * 0.13, BRASS);
    m.add(new THREE.CylinderGeometry(0.12, 0.1, 0.05, 12), 0x5c5a40, M(4.92, 1.72, -3.8, 0, 0, -0.35));
    B(4.99, 5.0, 3.76, 3.84, 1.69, 1.73, 0xa3281f);
    m.post(0xa8a89c, 0.07, 0.065, SILL + g, SILL + 0.15, 5.36, -0.95, 12);
    for (let k = 0; k < 9; k++) {
      const w = hash(k * 3 + 1) * 6.28;
      const r1 = 0.03 + 0.07 * hash(k + 7);
      const h = SILL + 0.2 + 0.14 * hash(k * 5 + 2);
      m.add(new THREE.SphereGeometry(0.05, 5, 3).scale(1, 0.4, 1), k % 2 ? 0x4c7a3c : 0x3c6632, M(5.36 + Math.cos(w) * r1, h, -0.95 + Math.sin(w) * r1, 0.3, w));
    }
    for (const [x, h, z] of [[0.02, 0.38, 0.01], [-0.06, 0.34, 0.04], [0.06, 0.33, -0.05]] as const) m.add(new THREE.SphereGeometry(0.032, 5, 3), 0xc23a34, M(5.36 + x, SILL + h, -0.95 + z));
  }

  // ---- 3. the north-east casemate: forms not yet filled in, and a game that wants somebody.
  {
    for (const b of PASSAGE_PROPS.filter((p) => p.what === 'crates')) {
      const h = b.h1 - S.floor;
      const [u0, u1, i0, i1] = [b.u0 - 0.004, b.u1 + 0.004, b.i0 - g, b.i1 + g];
      // Two crates, one on another, the upper turned a little out of true (a finger).
      B(u0, u1 + (b.u0 < 9 ? 0.006 : 0), i0, i1, 0, h / 2 - 0.004, 0xf0e4d0, 'crate');
      B(u0 - (b.u0 < 9 ? 0 : 0.006), u1, i0 - 0.004, i1, h / 2 + 0.004, h + g, 0xffffff, 'crate');
      const face = b.u0 < 9;
      hang('forms', face ? u1 + 0.012 : u0 - 0.012, h * 0.74, (b.i0 + b.i1) / 2, face ? '+u' : '-u');
    }
    // One is open: the forms, and one that has got out.
    for (let k = 0; k < 3; k++) B(8.9 + k * 0.012, 9.12 + k * 0.012, 4.02 - k * 0.01, 4.32 - k * 0.01, 0.912 + k * 0.03, 0.94 + k * 0.03, k % 2 ? 0xe2d8bc : PAPER);
    lay('page', 0.2, 0.26, 9.95, 3.95, 0.018, 0.7);
    lay('page', 0.2, 0.26, 9.1, 2.95, 0.017, -0.5);
    // Chess on the other crate: nine men on it, white to move, and white has been to move for some time.
    B(8.95, 9.31, 3.42, 3.78, 0.912, 0.93, 0x5a3c24);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if ((x + y) % 2) lay(undefined, 0.04, 0.04, 8.97 + x * 0.045 + 0.01, 3.44 + y * 0.045 + 0.01, 0.932, 0, 0xe0cda0);
    for (const [x, y, w, t] of [[1, 1, 1, 0.06], [2, 1, 1, 0.045], [4, 2, 1, 0.045], [6, 1, 1, 0.045], [5, 4, 1, 0.055], [2, 5, 0, 0.045], [4, 6, 0, 0.045], [6, 6, 0, 0.06], [3, 4, 0, 0.055]] as const)
      m.post(w ? 0xe6d6ae : 0x3a2418, 0.013, 0.007, 0.932, 0.932 + t, 8.98 + x * 0.045, -(3.45 + y * 0.045), 5);
    // Two stools: one is worn.
    for (const [u, i, hex] of [[9.95, 3.3, 0xd8bc94], [9.2, 2.98, 0xf0e4d4]] as const) {
      if (u > 9.5) continue;
      m.post(hex, 0.15, 0.15, 0.4, 0.44, u, -i, 9);
      for (let k = 0; k < 3; k++) m.rod(TIMBER, 0.014, [u + 0.08 * Math.cos(k * 2.1), 0.4, -i + 0.08 * Math.sin(k * 2.1)], [u + 0.14 * Math.cos(k * 2.1), 0.012, -i + 0.14 * Math.sin(k * 2.1)], 4);
    }
    // The second rack, against the north-east wall.
    B(11.72, 12.0, 1.35, 1.36, 0, 2.1, 0x9a8a78, 'boards');
    B(11.72, 12.0, 3.29, 3.3, 0, 2.1, 0x9a8a78, 'boards');
    B(11.72, 12.0, 1.35, 3.3, 2.1, 2.12, TIMBER);
    quad(m, 0xe8e0d8, [11.712, 0, -1.36], [11.712, 0, -3.29], [11.712, 2.1, -3.29], [11.712, 2.1, -1.36], [-1, 0, 0], a, 'rack', [0.3, 0, 1, 0.8]);
    // Shells in a rail, one with a cup on it.
    B(8.85, 9.12, 1.4, 2.7, 0, 0.08, 0xffffff, 'boards');
    for (let k = 0; k < 4; k++) shot(m, 8.98, 1.6 + k * 0.3);
    m.add(new THREE.CylinderGeometry(0.05, 0.036, 0.07, 9, 1, true), 0xd6d2c4, M(8.98, 0.52, -1.9, Math.PI));
    m.add(new THREE.CircleGeometry(0.036, 9).rotateX(-quarter), 0xd6d2c4, M(8.98, 0.555, -1.9));
  }

  // ---- 4. the passage: caged lamps on their conduit, two boards, the way out, a fire point.
  {
    const wall = 8.3 - g;
    m.rod(0x565a56, 0.012, [-2.95, 2.32, -(wall - 0.02)], [12.55, 2.32, -(wall - 0.02)], 5);
    for (const [u] of CAGED) {
      m.rod(0x565a56, 0.01, [u, 2.32, -(wall - 0.02)], [u, 2.12, -(wall - 0.02)], 4);
      B(u - 0.09, u + 0.09, wall - 0.04, wall, 1.9, 2.14, 0x3c423d);
      lit(new THREE.SphereGeometry(0.06, 7, 5).scale(1, 1.25, 0.9).translate(u, 2.02, -(wall - 0.09)), [2.6, 2.05, 1.25]);
      for (const x of [-0.045, 0.045]) m.rod(0x2b2e2c, 0.005, [u + x, 1.92, -(wall - 0.15)], [u + x, 2.12, -(wall - 0.15)], 3);
      m.add(new THREE.TorusGeometry(0.075, 0.006, 3, 8).rotateX(quarter), 0x2b2e2c, M(u, 2.02, -(wall - 0.09)));
    }
    hang('archive', 5.6, HEAD + 0.23, 6.6 + 0.02, 'in');
    hang('magazine', -2.2, HEAD + 0.23, 6.6 + 0.02, 'in');
    // The way out, stencilled where the stair's daylight begins. (Seen from the passage, the stair is to the left.)
    hang('out', 11.6, 1.5, wall - 0.006, 'out');
    // Three fire buckets on a rail: water, sand, and one that is somebody's umbrella stand.
    m.rod(IRON, 0.012, [7.1, 0.98, -(wall - 0.09)], [8.0, 0.98, -(wall - 0.09)], 5);
    for (let k = 0; k < 3; k++) {
      const u = 7.25 + k * 0.3;
      m.add(new THREE.CylinderGeometry(0.105, 0.075, 0.2, 10, 1, true), 0xa3281f, M(u, 0.76, -(wall - 0.12)));
      m.add(new THREE.CylinderGeometry(0.1, 0.073, 0.2, 10, 1, true).scale(-1, 1, 1), 0x4a1a14, M(u, 0.762, -(wall - 0.12)));
      m.add(new THREE.CircleGeometry(0.095, 10).rotateX(-quarter), [0x2c3c40, 0xb09a68, 0x2a1210][k]!, M(u, 0.82, -(wall - 0.12)));
      m.add(new THREE.TorusGeometry(0.1, 0.004, 3, 7, Math.PI), 0x8a8a84, M(u, 0.87, -(wall - 0.12)));
    }
    m.rod(0x1c1c1e, 0.022, [7.86, 0.74, -(wall - 0.12)], [7.95, 1.28, -(wall - 0.1)], 6, 0.03);
    m.rod(0x5a3a20, 0.01, [7.95, 1.28, -(wall - 0.1)], [7.965, 1.4, -(wall - 0.1)], 5);
    // A sheet of something, dropped between his doorway and the gun: he does not stop for paper when he is upset.
    lay('page', 0.2, 0.26, 3.6, 7.0, 0.018, 1.1);
    lay('page', 0.2, 0.26, 4.4, 7.9, 0.017, -0.3);
  }

  // ---- 5. the magazine: the ledgers where the powder was, and the tea.
  {
    const md = { u0: -2.8, u1: -1.6, h: HEAD };
    for (const u of [md.u0 - 0.06, md.u1]) B(u, u + 0.06, 6.56, 6.64, 0, md.h, TIMBER);
    B(md.u0 - 0.06, md.u1 + 0.06, 6.56, 6.64, md.h, md.h + 0.08, TIMBER);
    // The door, a ledged leaf on copper straps (no sparks), standing open against its wall.
    B(md.u1 - 0.06, md.u1 - 0.005, 4.85, 5.99, 0.02, md.h - 0.06, 0xffffff, 'boards');
    for (const h of [0.3, 1.0, 1.7]) B(md.u1 - 0.072, md.u1 - 0.06, 5.0, 5.98, h, h + 0.05, 0x9a6a44);
    const r = PASSAGE_PROPS.find((p) => p.what === 'shelves' && p.u0 < 0)!;
    B(r.u0, r.u1, r.i0 - 0.006, r.i0, 0, 1.8, 0x9a8a78, 'boards');
    B(r.u0, r.u1, r.i1, r.i1 + 0.006, 0, 1.8, 0x9a8a78, 'boards');
    B(r.u0, r.u1 + 0.004, r.i0, r.i1, 1.8, 1.8 + g, 0xffffff, 'boards');
    quad(m, 0xd8d0c4, [r.u1 + 0.008, 0, -r.i1], [r.u1 + 0.008, 0, -r.i0], [r.u1 + 0.008, 1.8, -r.i0], [r.u1 + 0.008, 1.8, -r.i1], [1, 0, 0], a, 'rack', [0, 0.2, 1, 1]);
    // The lamp in its recess, behind a pane, with the notice of 1861 beside it.
    const L = RECESS;
    const face = 6.0 - g;
    B(L.u - 0.2, L.u + 0.2, face - 0.03, face, L.h - 0.24, L.h - 0.2, 0x8a7f6c);
    B(L.u - 0.2, L.u + 0.2, face - 0.03, face, L.h + 0.2, L.h + 0.24, 0x8a7f6c);
    for (const x of [-0.2, 0.18]) B(L.u + x, L.u + x + 0.02, face - 0.03, face, L.h - 0.2, L.h + 0.2, 0x8a7f6c);
    lit(new THREE.PlaneGeometry(0.36, 0.4).rotateY(0).translate(L.u, L.h, -(face - 0.012)), [1.5, 1.06, 0.56]);
    lit(new THREE.SphereGeometry(0.05, 7, 4).scale(1, 1.6, 0.3).translate(L.u, L.h - 0.04, -(face - 0.016)), [4, 3, 1.7]);
    hang('naked', -1.38, 1.56, face - 0.006, 'out');
    // The tea: a samovar on a crate; one mug that is used, one that is kept for a visitor, turned down on its saucer.
    const sv = { u: -0.85, i: 3.45 };
    B(sv.u - 0.3, sv.u + 0.3, sv.i - 0.24, sv.i + 0.24, 0, 0.45, 0xffffff, 'crate');
    const p = (h: number) => M(sv.u, h, -sv.i);
    m.add(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 12), 0x9a7a3c, p(0.475));
    m.add(new THREE.CylinderGeometry(0.13, 0.1, 0.3, 14), 0xcfa850, p(0.65));
    m.add(new THREE.CylinderGeometry(0.05, 0.11, 0.06, 12), 0xb8923f, p(0.83));
    m.add(new THREE.SphereGeometry(0.07, 9, 6).scale(1, 0.85, 1), 0xece6d8, p(0.92));
    m.rod(0xece6d8, 0.012, [sv.u + 0.06, 0.92, -sv.i], [sv.u + 0.12, 0.96, -sv.i], 5);
    m.rod(BRASS, 0.012, [sv.u, 0.58, -(sv.i + 0.12)], [sv.u, 0.58, -(sv.i + 0.2)], 6);
    for (const sd of [-1, 1]) m.box(0x1e1e1e, 0.03, 0.04, 0.05, sv.u + sd * 0.145, 0.7, -sv.i);
    mug(sv.u - 0.2, sv.i + 0.16, 0.45, 0xe9e4d6);
    m.add(new THREE.CylinderGeometry(0.06, 0.045, 0.012, 12), 0xf2efe6, M(sv.u + 0.21, 0.457, -(sv.i + 0.12)));
    m.add(new THREE.CylinderGeometry(0.03, 0.037, 0.085, 10), 0xf2efe6, M(sv.u + 0.21, 0.505, -(sv.i + 0.12)));
    B(sv.u + 0.16, sv.u + 0.27, sv.i - 0.17, sv.i - 0.09, 0.45, 0.53, 0x35607a);
    // A stool, and a rug somebody's mother made.
    m.post(0xd8bc94, 0.15, 0.15, 0.4, 0.44, -1.65, -3.5, 9);
    for (let k = 0; k < 3; k++) m.rod(TIMBER, 0.014, [-1.65 + 0.08 * Math.cos(k * 2.1), 0.4, -3.5 + 0.08 * Math.sin(k * 2.1)], [-1.65 + 0.14 * Math.cos(k * 2.1), 0.012, -3.5 + 0.14 * Math.sin(k * 2.1)], 4);
    for (let k = 0; k < 7; k++) lay(undefined, 0.8, 0.09, -1.35, 4.0 + k * 0.09, 0.016, 0, [0x8a3028, 0xb89a5a, 0x35486a, 0xc8b890, 0x5a6a42, 0xb89a5a, 0x8a3028][k]!);
  }

  function lit(geo: THREE.BufferGeometry, c: V): void {
    const n = geo.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set(c, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    glass.add(geo, null);
  }
}

// ------------------------------------------------------------------ all of it

/** The inside of the battery, near: its group (in the world's own frame, about `at`), and its light. */
export interface BatteryInside {
  near: THREE.Group;
  room: DayRoom;
  triangles: number;
}

/**
 * (oddments) A geometry without the faces nobody can see: what stands flat on the floor, what is flat against a wall of
 * its room, turned to it, and what is inside a plain box of the same geometry (a shelf's end in its upright). The gun's new parts are paid for with them (`tests/gull/passages.test.ts` caps the inside).
 */
function withoutHidden(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const NAMES = ['position', 'normal', 'color', 'uv'] as const;
  const P = g.getAttribute('position');
  const N = g.getAttribute('normal');
  const p = P.array;
  const q = N.array;
  // The plain boxes: twelve triangles in a row whose every corner is at a corner of their own bounds.
  const boxes: number[][] = [];
  for (let k = 0; k + 36 <= P.count; k += 3) {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let j = k; j < k + 36; j++) for (let c = 0; c < 3; c++) {
      b[c] = Math.min(b[c]!, p[j * 3 + c]!);
      b[c + 3] = Math.max(b[c + 3]!, p[j * 3 + c]!);
    }
    let whole = true;
    for (let j = k; j < k + 36 && whole; j++) {
      // (A box of BoxGeometry's has its faces two triangles at a time: right, left, top, bottom, front, back.)
      const f = Math.floor((j - k) / 6);
      const c = f >> 1;
      whole = q[j * 3 + c]! === (f % 2 ? -1 : 1);
      for (let d = 0; d < 3 && whole; d++) whole = p[j * 3 + d] === b[d] || p[j * 3 + d] === b[d + 3];
    }
    if (whole) {
      boxes.push(b);
      k += 33;
    }
  }
  const keep: number[] = [];
  for (let k = 0; k < P.count; k += 3) {
    // (Two millimetres out, or a finger's breadth: what stands on a shelf has nothing to show underneath.)
    const inBox = (out: number) => {
      const at = [0, 1, 2].map((c) => [0, 1, 2].map((j) => p[(k + j) * 3 + c]! + out * q[(k + j) * 3 + c]!));
      return boxes.some((b) => at.every((v, c) => v.every((x) => x > b[c]! - 1e-6 && x < b[c + 3]! + 1e-6)));
    };
    if (inBox(0.002) || inBox(0.012)) continue;
    const all = (f: (j: number) => boolean) => f(k) && f(k + 1) && f(k + 2);
    const on = (at: (j: number) => number, wall: number, facing: number) => facing > 0.95 && all((j) => Math.abs(at(j) - wall) < 0.016);
    let hidden = N.getY(k) < -0.95 && all((j) => P.getY(j) < 0.03);
    for (const r of PASSAGE_ROOMS) {
      if (hidden) break;
      if (!all((j) => P.getX(j) > r.u0 - 0.03 && P.getX(j) < r.u1 + 0.03 && -P.getZ(j) > r.i0 - 0.03 && -P.getZ(j) < r.i1 + 0.03)) continue;
      hidden = on((j) => P.getX(j), r.u0, -N.getX(k)) || on((j) => P.getX(j), r.u1, N.getX(k)) || on((j) => -P.getZ(j), r.i0, N.getZ(k)) || on((j) => -P.getZ(j), r.i1, -N.getZ(k));
    }
    if (!hidden) keep.push(k, k + 1, k + 2);
  }
  const out = new THREE.BufferGeometry();
  for (const n of NAMES) {
    const was = g.getAttribute(n);
    const size = was.itemSize;
    const to = new Float32Array(keep.length * size);
    keep.forEach((j, q) => {
      for (let c = 0; c < size; c++) to[q * size + c] = was.array[j * size + c]!;
    });
    out.setAttribute(n, new THREE.BufferAttribute(to, size));
  }
  g.dispose();
  return out;
}

export function buildBatteryInside(origin: readonly [number, number]): BatteryInside {
  const a = new Atlas(1024, 1024);
  const paint = paintJobs(a);
  const still = new Mesher();
  const gun = new Mesher();
  gun64(still, gun, a);
  const small = new Mesher();
  dress(still, small, a);
  const boxes = boxesOf();
  const no = () => false;
  const lampsIn = (b: Box[]) => new RoomLight({ lamps: lamps(), boxes: b, walls: no, ambient: () => [0.075, 0.066, 0.055] });
  const dayIn = (b: Box[]) => new RoomLight({
    lamps: sky(),
    boxes: b,
    walls: no,
    ambient: (x, _y, z) => {
      const i = -z;
      const u = x;
      const k = i < S.front ? 0.5 : i < 4.4 && u > 0 ? 0.2 - 0.03 * (i - S.front) : u > STAIR.u0 - 0.2 ? 0.42 : i > 6.5 && u > 9 ? 0.08 + (0.2 * (u - 9)) / 3.6 : 0.05;
      return [k, k, k];
    },
  });
  const lampLight = lampsIn(boxes);
  const dayLight = dayIn(boxes);
  // (The lamps' glass is coloured over 1 and is left as it is: DayRoom.)
  const things = cutFine(withoutHidden(still.build()), 2.2);
  const glass = small.build();
  const all = new Mesher();
  for (const x of [things, glass]) all.add(x, null, undefined, { uv: 'own' });
  const room = new DayRoom(laySurfaces(a), all.build(), lampLight, dayLight, a.texture(), paint, 9, 512);
  const mesh = new THREE.Mesh(room.geometry, room.material);
  mesh.name = 'passages-inside';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  const gunGeo = room.part(withoutHidden(gun.build()), { lamps: lampsIn(boxesOf(true)), sky: dayIn(boxesOf(true)) });
  const [gx, gz] = [GUN_64.u, -(GUN_64.i - GUN_64.pivot)];
  gunGeo.translate(-gx, 0, -gz);
  const gunMesh = new THREE.Mesh(gunGeo, room.material);
  gunMesh.name = GUN_MESH;
  gunMesh.castShadow = false;
  gunMesh.receiveShadow = false;
  const pivot = new THREE.Group();
  pivot.name = GUN_PIVOT;
  pivot.position.set(gx, 0, gz);
  pivot.add(gunMesh);
  // The battery's frame, stood in the world: `u` along the face, z outward.
  const near = new THREE.Group();
  near.name = 'passages-inside-near';
  const [e0, n0] = passageAt(0, 0);
  const [e1, n1] = passageAt(1, 0);
  near.position.set(e0 - origin[0], 0, -(n0 - origin[1]));
  near.rotation.y = Math.atan2(n1 - n0, e1 - e0);
  near.add(mesh, pivot);
  near.userData['battery'] = { room, men: undefined, lampLight } satisfies State;
  return { near, room, triangles: Math.round((mesh.geometry.getAttribute('position').count + gunGeo.getAttribute('position').count) / 3) };
}

interface State {
  room: DayRoom;
  men: THREE.Vector3[] | undefined;
  lampLight: RoomLight;
}

const BOX = new THREE.Matrix4();
const HALF = (STAIR.u1 - S.W) / 2;
/** The rooms' box in the battery's frame, its long way on z (rig.ts RIG_LAMP). */
const ROOMS = new THREE.Matrix4()
  .makeRotationY(quarter)
  .scale(new THREE.Vector3((S.BACK - 0.9) / 2, (TOP + 0.1) / 2, HALF))
  .setPosition((STAIR.u1 + S.W) / 2, TOP / 2, -(S.BACK + 0.9) / 2);

/** How near the eye must be for the light to be worked out in earnest (m); from further off it is done a little at a time. */
const SOON_M = 90;
const FAR_M = 600;

/**
 * Each frame: the hour's light at the ports (`day`, 0 to 1), the lamps' light for whoever is inside, and, until it is
 * done, some more of the working out (all of it at once with `now`: File 8 begins in there). `eye` is the camera's, in
 * the scene.
 */
export function lightBattery(inside: THREE.Object3D, day: number, eye: THREE.Vector3, now: boolean): void {
  const near = inside.getObjectByName('passages-inside-near');
  const s = near?.userData['battery'] as State | undefined;
  if (!near || !s) return;
  const d = Math.min(1, Math.max(0, day));
  // Blue at dusk, and next to nothing after it.
  s.room.day.value.set(0.94 * d * (0.7 + 0.3 * d), 0.98 * d * (0.8 + 0.2 * d), 1.04 * d).multiplyScalar(1.15);
  const off = Math.hypot(inside.position.x - eye.x, inside.position.y - eye.y, inside.position.z - eye.z);
  if (!s.room.ready) {
    if (now) s.room.work();
    else if (off < FAR_M) s.room.work(off < SOON_M ? 9 : 2.5);
    if (!s.room.ready) return;
  }
  if (off > SOON_M) return;
  if (!s.men) {
    const l: [number, number, number] = [0, 0, 0];
    const men: THREE.Vector3[] = [];
    for (let k = 0; k < MEN_LIGHT; k++) {
      const u = STAIR.u1 - (2 * HALF * (k + 0.5)) / MEN_LIGHT;
      const v = new THREE.Vector3();
      let c = 0;
      // By the way people stand: in the rooms (not in the walls between them), at chest and shin.
      for (const r of [...PASSAGE_ROOMS, ...PASSAGE_DOORS]) {
        if (u < r.u0 + 0.1 || u > r.u1 - 0.1) continue;
        for (const h of [0.6, 1.3]) for (const f of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as const) {
          const i = (r.i0 + r.i1) / 2;
          s.lampLight.at(u, h, -i, f[0], f[1], f[2], l, true);
          v.x += l[0];
          v.y += l[1];
          v.z += l[2];
          c++;
        }
      }
      men.push(v.multiplyScalar(1.1 / Math.max(1, c)));
    }
    s.men = men;
  }
  near.updateWorldMatrix(true, false);
  RIG_LAMP.box.value.copy(BOX.multiplyMatrices(near.matrixWorld, ROOMS).invert());
  RIG_LAMP.colour.value.set(1, 1, 1);
  s.men.forEach((v, k) => RIG_LAMP.along.value[k]!.copy(v));
}
