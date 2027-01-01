/**
 * (interiors, O-131) The Commandant's two offices at the College, inside (File 6): their paint, their light and what
 * lies about in them. The walls, the desks, the windows and the door are m6.ts's (PAV_PLAN), and the wing round them is
 * m6props.ts's. Light worked out once (roomlight.ts), paint from roomPaint.ts.
 *
 *  - **Light.** One even glow filled both rooms. Now the Colonel's has a brass lamp on the corner of his desk, turned on
 *    the in-tray (the warrant is the best-lit thing in the wing) and reaching his dinner and his face; a small lamp over
 *    his own portrait; the last of the evening at the French windows. The Adjutant's is lit to work by: a white globe
 *    and a desk lamp, whose light comes through the door between, so that the way she would come is seen.
 *  - **Things.** His: a gramophone and an opera's bill, medals with room for more, a bag of crusts on the sill (he feeds
 *    the gulls), a pale square on the paper where the College's own picture hung. Hers: everything squared to the edge.
 *
 * Drawing only: nothing here is solid or on anybody's way, and nothing stands between a man and what he can see.
 */
import * as THREE from 'three';
import { PAV_BASE, PAV_CEIL, PAV_FLOOR, PAV_PLAN as L } from '../game/m6';
import { hash, letter, sagging, type Atlas } from './art4';
import type { Mesher } from './props';
import { RoomLight, Shell, type Box, type Lamp, type V } from './roomlight';
import { boards, carpet, herringbone, leather, mixRgb, noise, panelled, pixels, plaster, rgb } from './roomPaint';

type P3 = readonly [number, number, number];
const F = PAV_FLOOR - PAV_BASE;
const TOP = PAV_CEIL - PAV_BASE;
const A = (a: number, c: number, h: number): P3 => [c, h, -a];
const w = L.wall;
/** The rooms' faces: back wall, front wall, and across. */
const BACK = L.body.a0 + w;
const FRONT = L.body.a1 - w;
const HEAD = F + 2.4;
const DESK = L.desk.top - PAV_BASE;
const DESK2 = L.desk2.top - PAV_BASE;
const WOOD = 0x5a3820;
const DARK = 0x3a2414;
const BRASS = 0xc39a44;
const PAPER = 0xf0ead8;

// ------------------------------------------------------------------ paint

export function paintOffices(a: Atlas): void {
  a.region('paperO', 1024, 0, 256, 820, panelled({ long: 1, high: TOP - F, dadoAt: 0.94, oak: rgb(0x6b4527), paper: rgb(0x6f7d5e), stripe: rgb(0x5f6f52), panels: 1, grain: 0.45 }));
  a.region('paperA', 1284, 0, 256, 820, panelled({ long: 1, high: TOP - F, dadoAt: 0.94, oak: rgb(0x74806e), paper: rgb(0xe2d8bb), panels: 1, grain: 0.06 }));
  a.region('parquet', 1544, 0, 500, 500, herringbone(rgb(0x9a6a3e), 5, 32));
  a.region('floorA', 1544, 504, 500, 256, boards(rgb(0x8c6844), 5, 31));
  a.region('ceiling', 1544, 764, 256, 256, plaster(rgb(0xe9e1cb), 81));
  a.region('hide', 1804, 764, 240, 256, leather(rgb(0x6a3222)));
  // His carpet, thin under his chair and along the way from the window to the tray.
  a.region('carpet', 1024, 1024, 420, 330, carpet(rgb(0x8a2c26), rgb(0x22304e), rgb(0xd0b478), (u, v) => {
    const chair = Math.hypot((u - 0.5) * 2.4, (v - 0.86) * 4);
    const way = Math.abs(u - 0.42 - 0.25 * v) * 5 + Math.max(0, v - 0.45) * 5;
    return Math.max(1 - chair, 0.9 - way);
  }));
  a.region('grainO', 1448, 1024, 256, 128, boards(rgb(0x6e4526), 3, 47));
  a.region('blotter', 1448, 1156, 256, 128, (c, W, H) => {
    pixels(c, W, H, (u, v) => {
      const e = Math.min(u * W, (1 - u) * W, v * H, (1 - v) * H);
      const t = 0.85 + 0.2 * noise(u * 40, v * 20, 40, 20, 91);
      const q = e < 9 ? ([92 * t, 40 * t, 28 * t] as const) : ([58 * t, 84 * t, 62 * t] as const);
      return e > 9 && e < 11 ? [196, 160, 80] : mixRgb(q, [150, 150, 130], 0.3 * Math.max(0, noise(u * 5, v * 3, 5, 3, 92) - 0.5));
    });
  });
  // Books and box files, a shelf of them end to end.
  a.region('spines', 1448, 1288, 512, 128, (c, W, H) => {
    c.fillStyle = '#1a120c';
    c.fillRect(0, 0, W, H);
    let x = 0;
    for (let i = 0; x < W; i++) {
      const wide = 9 + Math.floor(hash(i + 3) * 16);
      const tall = H * (0.72 + 0.26 * hash(i + 41));
      const col = ['#5a2620', '#2f4438', '#26304a', '#7a5a2c', '#3b3532', '#8a7a58', '#44241c'][Math.floor(hash(i + 9) * 7)]!;
      c.fillStyle = col;
      c.fillRect(x, H - tall, wide - 1, tall);
      c.fillStyle = 'rgba(230,200,130,0.65)';
      c.fillRect(x + 2, H - tall * 0.82, wide - 5, 2);
      c.fillRect(x + 2, H - tall * 0.74, wide - 5, 1);
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.fillRect(x + wide - 3, H - tall, 2, tall);
      x += wide;
    }
  });
  // Hers are all one file, and all one width.
  a.region('files', 1448, 1420, 512, 128, (c, W, H) => {
    c.fillStyle = '#1a120c';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 20; i++) {
      const x = (i * W) / 20;
      const t = 0.94 + 0.1 * hash(i);
      c.fillStyle = `rgb(${Math.round(98 * t)},${Math.round(106 * t)},${Math.round(92 * t)})`;
      c.fillRect(x + 1, H * 0.08, W / 20 - 2, H * 0.92);
      c.fillStyle = '#e8e0c8';
      c.fillRect(x + 5, H * 0.2, W / 20 - 10, H * 0.26);
      c.fillStyle = '#3a3833';
      for (let q = 0; q < 3; q++) c.fillRect(x + 7, H * (0.24 + q * 0.07), W / 20 - 16, 2);
      c.beginPath();
      c.arc(x + W / 40, H * 0.72, 4, 0, 7);
      c.fill();
    }
  });
  // The Colonel by a painter who wanted to be asked again: all moustache and medals, before an opera house.
  a.region('colonel', 1024, 1360, 200, 260, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#5a4a34');
    g.addColorStop(1, '#2a2018');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // The opera house, in the distance and in a good light.
    c.fillStyle = '#b8a06a';
    c.fillRect(W * 0.62, H * 0.42, W * 0.36, H * 0.16);
    c.fillStyle = '#6a5638';
    for (let i = 0; i < 6; i++) c.fillRect(W * (0.645 + i * 0.055), H * 0.45, 5, H * 0.13);
    c.fillStyle = '#c8b078';
    c.beginPath();
    c.moveTo(W * 0.6, H * 0.42);
    c.lineTo(W * 0.8, H * 0.35);
    c.lineTo(W, H * 0.42);
    c.fill();
    // Him.
    c.fillStyle = '#5f6440';
    c.beginPath();
    c.moveTo(W * 0.04, H);
    c.quadraticCurveTo(W * 0.08, H * 0.58, W * 0.34, H * 0.54);
    c.lineTo(W * 0.58, H * 0.54);
    c.quadraticCurveTo(W * 0.86, H * 0.58, W * 0.92, H);
    c.fill();
    c.fillStyle = '#c98a68';
    c.beginPath();
    c.ellipse(W * 0.46, H * 0.36, W * 0.16, H * 0.16, 0, 0, 7);
    c.fill();
    c.fillStyle = '#e0a480';
    c.beginPath();
    c.ellipse(W * 0.42, H * 0.33, W * 0.08, H * 0.09, 0, 0, 7);
    c.fill();
    c.fillStyle = '#2a1c14';
    c.beginPath();
    c.ellipse(W * 0.46, H * 0.415, W * 0.17, H * 0.028, 0, 0, 7);
    c.fill();
    c.fillRect(W * 0.36, H * 0.315, 12, 4);
    c.fillRect(W * 0.49, H * 0.315, 12, 4);
    c.fillStyle = '#5a6038';
    c.beginPath();
    c.ellipse(W * 0.46, H * 0.2, W * 0.24, H * 0.06, 0, 0, 7);
    c.fill();
    c.fillStyle = '#a3261b';
    c.fillRect(W * 0.3, H * 0.225, W * 0.33, H * 0.035);
    c.fillStyle = '#15110d';
    c.fillRect(W * 0.3, H * 0.255, W * 0.33, H * 0.022);
    for (let i = 0; i < 24; i++) {
      c.fillStyle = ['#d8b23c', '#a3261b', '#e8e0cc', '#2c4a8a'][i % 4]!;
      c.fillRect(W * (0.52 + (i % 6) * 0.052), H * (0.66 + Math.floor(i / 6) * 0.035), 9, 7);
    }
    c.strokeStyle = 'rgba(255,240,200,0.12)';
    for (let i = 0; i < 60; i++) {
      c.beginPath();
      c.moveTo(W * hash(i), H * hash(i + 70));
      c.lineTo(W * hash(i) + 12, H * hash(i + 70) + 5);
      c.stroke();
    }
  });
  // An opera's bill: a singer, open-mouthed, in front of a red curtain.
  a.region('opera', 1228, 1360, 140, 210, (c, W, H) => {
    c.fillStyle = '#e8dcba';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#9c2a20';
    c.fillRect(8, 40, W - 16, H - 80);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 9; i++) c.fillRect(10 + i * 14, 40, 5, H - 80);
    c.fillStyle = '#1d1a24';
    c.beginPath();
    c.moveTo(W * 0.2, H - 40);
    c.quadraticCurveTo(W * 0.5, H * 0.3, W * 0.8, H - 40);
    c.fill();
    c.fillStyle = '#e6bd98';
    c.beginPath();
    c.arc(W * 0.5, H * 0.36, 17, 0, 7);
    c.fill();
    c.fillStyle = '#5a1a14';
    c.beginPath();
    c.ellipse(W * 0.5, H * 0.39, 6, 8, 0, 0, 7);
    c.fill();
    c.fillStyle = '#d8b23c';
    c.fillRect(W * 0.36, H * 0.26, W * 0.28, 7);
    letter(c, W, 38, 'ОПЕРА', null, '#5a1a14', 'bold 30px Georgia, serif', { aspect: (0.5 * W) / (0.75 * 38) });
    c.fillStyle = '#5a5040';
    for (let i = 0; i < 3; i++) c.fillRect(24 + i * 8, H - 32 + i * 9, W - 48 - i * 16, 4);
  });
  // The river, with pins in it: a great many red, and one place ringed in blue where a gull was seen.
  a.region('chartO', 1024, 1624, 300, 220, (c, W, H) => {
    c.fillStyle = '#e4d8b4';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(120,96,60,0.4)';
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(0, i * 26);
      c.bezierCurveTo(W * 0.2, i * 26 + 20, W * 0.3, i * 20, W * 0.38, i * 26);
      c.moveTo(W, i * 26 + 8);
      c.bezierCurveTo(W * 0.8, i * 26 - 14, W * 0.7, i * 26 + 20, W * 0.6, i * 26);
      c.stroke();
    }
    c.fillStyle = '#9fc0c4';
    c.beginPath();
    c.moveTo(W * 0.42, 0);
    c.bezierCurveTo(W * 0.3, H * 0.3, W * 0.56, H * 0.45, W * 0.44, H * 0.7);
    c.bezierCurveTo(W * 0.4, H * 0.85, W * 0.5, H * 0.9, W * 0.3, H);
    c.lineTo(W * 0.92, H);
    c.bezierCurveTo(W * 0.6, H * 0.9, W * 0.62, H * 0.8, W * 0.58, H * 0.66);
    c.bezierCurveTo(W * 0.72, H * 0.4, W * 0.44, H * 0.3, W * 0.54, 0);
    c.fill();
    for (let i = 0; i < 34; i++) {
      c.fillStyle = 'rgba(0,0,0,0.3)';
      const [x, y] = [W * (0.3 + 0.36 * hash(i + 2)), H * (0.1 + 0.75 * hash(i + 51))];
      c.fillRect(x + 1, y + 2, 5, 4);
      c.fillStyle = '#c02a1c';
      c.beginPath();
      c.arc(x, y, 3, 0, 7);
      c.fill();
    }
    c.strokeStyle = '#2a3a8a';
    c.lineWidth = 3;
    for (const r of [15, 19, 24]) {
      c.beginPath();
      c.arc(W * 0.36, H * 0.52, r, 0.2, 6.6);
      c.stroke();
    }
    c.strokeStyle = '#8a7a58';
    c.lineWidth = 4;
    c.strokeRect(2, 2, W - 4, H - 4);
  });
  // A photograph for the newspaper: a colonel, one fisherman, and a net.
  a.region('catch', 1328, 1624, 130, 100, (c, W, H) => {
    c.fillStyle = '#e8e2d2';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#a09a8c';
    c.fillRect(6, 6, W - 12, H - 12);
    c.fillStyle = '#6c675c';
    c.fillRect(6, H * 0.66, W - 12, H * 0.34 - 6);
    c.fillStyle = '#2e2b26';
    c.fillRect(W * 0.22, H * 0.34, 30, H * 0.44);
    c.fillStyle = '#4a463e';
    c.fillRect(W * 0.6, H * 0.46, 18, H * 0.36);
    c.fillStyle = '#d8d0c0';
    for (const [x, y] of [[W * 0.335, H * 0.27], [W * 0.67, H * 0.4]] as const) {
      c.beginPath();
      c.arc(x, y, 8, 0, 7);
      c.fill();
    }
    c.fillStyle = '#1c1a17';
    c.fillRect(W * 0.27, H * 0.29, 18, 4);
    c.strokeStyle = 'rgba(30,28,24,0.8)';
    c.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(W * 0.52 + i * 6, H * 0.36);
      c.lineTo(W * 0.52 + i * 5, H * 0.86);
      c.moveTo(W * 0.52, H * (0.38 + i * 0.05));
      c.lineTo(W * 0.88, H * (0.38 + i * 0.05));
      c.stroke();
    }
  });
  // Six rows of ribbons on velvet, and a seventh begun.
  a.region('medals', 1462, 1624, 200, 130, (c, W, H) => {
    c.fillStyle = '#23172a';
    c.fillRect(0, 0, W, H);
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 7; i++) {
        if (r === 3 && i > 2) {
          c.strokeStyle = 'rgba(230,210,160,0.45)';
          c.setLineDash([3, 3]);
          c.strokeRect(12 + i * 26, 8 + r * 30, 14, 22);
          c.setLineDash([]);
          continue;
        }
        const x = 12 + i * 26;
        const y = 8 + r * 30;
        c.fillStyle = ['#a3261b', '#c8a83c', '#2c4a8a', '#3b6a44', '#d8d0bc'][(i * 3 + r) % 5]!;
        c.fillRect(x, y, 14, 11);
        c.fillStyle = ['#e8e0cc', '#a3261b', '#c8a83c'][(i + r) % 3]!;
        c.fillRect(x + 5, y, 4, 11);
        c.fillStyle = (i + r) % 3 ? '#c9a23c' : '#b8bcc0';
        c.beginPath();
        c.arc(x + 7, y + 17, 6, 0, 7);
        c.fill();
      }
  });
  a.region('clock', 1666, 1552, 128, 128, (c, W) => {
    c.fillStyle = '#e2d8bb';
    c.fillRect(0, 0, W, W);
    c.fillStyle = '#f4efe0';
    c.beginPath();
    c.arc(W / 2, W / 2, 60, 0, 7);
    c.fill();
    c.fillStyle = '#1c1a17';
    for (let i = 0; i < 12; i++) {
      c.save();
      c.translate(W / 2, W / 2);
      c.rotate((i * Math.PI) / 6);
      c.fillRect(-2, -56, i % 3 ? 3 : 5, i % 3 ? 8 : 13);
      c.restore();
    }
    // Twenty to eleven, near enough: the last train is at ten to.
    for (const [t, l, k] of [[(10.66 / 12) * Math.PI * 2, 32, 6], [(40 / 60) * Math.PI * 2, 48, 4]] as const) {
      c.save();
      c.translate(W / 2, W / 2);
      c.rotate(t);
      c.fillRect(-k / 2, -l, k, l + 8);
      c.restore();
    }
  });
  // A typed sheet, and a list with every line ruled off.
  a.region('typed', 1798, 1552, 96, 128, (c, W, H) => {
    c.fillStyle = '#f1ebd9';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#4a4740';
    for (let i = 0; i < 13; i++) for (let x = 12, k = 0; x < W - 14; k++) {
      const n = 4 + Math.floor(hash(i * 31 + k) * 14);
      if (i % 5 !== 4) c.fillRect(x, 14 + i * 8, Math.min(n, W - 12 - x), 2);
      x += n + 4;
    }
  });
  a.region('rota', 1898, 1552, 128, 128, (c, W, H) => {
    c.fillStyle = '#efe8d2';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#3a3833';
    c.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      c.beginPath();
      c.moveTo(6, 18 + i * 12.5);
      c.lineTo(W - 6, 18 + i * 12.5);
      c.moveTo(6 + i * 14.5, 18);
      c.lineTo(6 + i * 14.5, 118);
      c.stroke();
    }
    c.fillStyle = '#a3261b';
    c.fillRect(6, 6, W - 12, 7);
    for (let i = 0; i < 64; i++) {
      c.fillStyle = ['#4c6a8a', '#7a8a5a', '#efe8d2', '#b8a06a'][Math.floor(hash(i + 5) * 4)]!;
      c.fillRect(8 + (i % 8) * 14.5, 20 + Math.floor(i / 8) * 12.5, 11.5, 9.5);
    }
  });
}

// ------------------------------------------------------------------ light

const WARM: V = [1.0, 0.76, 0.44];
const WHITE: V = [1.0, 0.88, 0.68];
const by = (c: V, k: number): V => [c[0] * k, c[1] * k, c[2] * k];

/** His lamp's foot and the middle of its shade (a, c, h); hers; her ceiling's globe; the little lamp over his portrait. */
const LAMP = { foot: [1.1, 3.14], head: [1.34, 3.36, DESK + 0.47] } as const;
const LAMP2 = { foot: [-3.68, -4.42], head: [-3.5, -4.6, DESK2 + 0.42] } as const;
const GLOBE = [-0.6, -4, TOP - 0.55] as const;
const OVER = [BACK + 0.26, 4, F + 2.58] as const;

function lampsIn(): Lamp[] {
  const at = (a: number, c: number, h: number): V => [c, h, -a];
  const dusk: V = [0.2, 0.25, 0.4];
  return [
    { at: at(LAMP.head[0], LAMP.head[1], LAMP.head[2] - 0.03), colour: by(WARM, 4.2), r: 0.62, reach: 4.6, dir: [0.24, -0.93, -0.28], from: 0.02, whole: 0.72 },
    // Off the blotter and the papers, up at him and at the ceiling.
    { at: at(1.4, 3.75, DESK + 0.3), colour: by(WARM, 0.5), r: 1.25, reach: 5.5, soft: true },
    { at: at(OVER[0], OVER[1], OVER[2]), colour: by(WARM, 1.5), r: 0.6, reach: 2.4, dir: [0, -0.94, 0.34], from: 0.1, whole: 0.7 },
    { at: at(LAMP2.head[0], LAMP2.head[1], LAMP2.head[2] - 0.03), colour: by(WHITE, 2.7), r: 0.62, reach: 4, dir: [-0.3, -0.95, 0], from: 0.02, whole: 0.72 },
    { at: at(GLOBE[0], GLOBE[1], GLOBE[2]), colour: by(WHITE, 0.72), r: 2.2, reach: 9 },
    // The evening at the French windows, along the floor and up the side of the desk.
    ...([L.window, L.window2] as const).flatMap((v) => [0.25, 0.75].map((k): Lamp => ({ at: at(FRONT + 0.75, v.c0 + (v.c1 - v.c0) * k, F + 1.7), colour: dusk, r: 1.7, reach: 6 }))),
  ];
}

function walls(ax: number, ay: number, az: number, bx: number, by_: number, bz: number): boolean {
  if (by_ < F || by_ > TOP || Math.abs(bx) > L.body.c1 - w || bz > -BACK) return true;
  if (bz < -FRONT !== az < -FRONT) {
    const t = (-FRONT - az) / (bz - az);
    const [x, y] = [ax + (bx - ax) * t, ay + (by_ - ay) * t];
    if (y > HEAD || !((x > L.window.c0 && x < L.window.c1) || (x > L.window2.c0 && x < L.window2.c1))) return true;
  }
  if (ax * bx < 0) {
    const t = ax / (ax - bx);
    const a = -(az + (bz - az) * t);
    return a < L.door.a0 || a > L.door.a1 || ay + (by_ - ay) * t > F + 2.1;
  }
  return false;
}

// ------------------------------------------------------------------ the shell

/** Walls, floors, ceilings, the carpet and the desks' tops, on their places in the light. */
export function layOffices(at: Atlas): Shell {
  const S = new Shell();
  const high = TOP - 0.04 - F;
  /** A face with a tile of paint along it and holes cut in it, each (s0, s1, up to). */
  const face = (o: P3, u: V, n: V, len: number, region: string, holes: readonly (readonly [number, number, number])[] = []) => {
    const i = S.patch({ o: [o[0] + n[0] * 0.006, o[1], o[2] + n[2] * 0.006], u, v: [0, 1, 0], lu: len, lv: high, n, wear: (s, t) => 0.92 + 0.16 * noise(s * 0.7 + len, t * 0.9, 999, 999, 7) });
    const cuts = [...new Set([...Array.from({ length: Math.ceil(len) }, (_, k) => k), len, ...holes.flatMap((h) => [h[0], h[1]])])].sort((x, y) => x - y);
    for (let k = 0; k + 1 < cuts.length; k++) {
      const [s0, s1] = [cuts[k]!, cuts[k + 1]!];
      if (s1 - s0 < 1e-4) continue;
      const hole = holes.find((h) => (s0 + s1) / 2 > h[0] && (s0 + s1) / 2 < h[1]);
      const from = Math.floor(s0 + 1e-6);
      S.rect(i, s0, s1, hole ? hole[2] : 0, high, (s, t) => at.uv(region, s - from, t / (TOP - F)));
    }
  };
  const door = [L.door.a0 - BACK, L.door.a1 - BACK, 2.1] as const;
  const deep = FRONT - BACK;
  for (const [r, paper, floor, win] of [
    [L.office, 'paperO', 'parquet', L.window],
    [L.adjutant, 'paperA', 'floorA', L.window2],
  ] as const) {
    const wide = r.c1 - r.c0;
    face(A(BACK, r.c0, F), [1, 0, 0], [0, 0, -1], wide, paper);
    face(A(FRONT, r.c0, F), [1, 0, 0], [0, 0, 1], wide, paper, [[win.c0 - r.c0, win.c1 - r.c0, 2.4]]);
    face(A(BACK, r.c0, F), [0, 0, -1], [1, 0, 0], deep, paper, r.c0 > 0 ? [door] : []);
    face(A(BACK, r.c1, F), [0, 0, -1], [-1, 0, 0], deep, paper, r.c0 > 0 ? [] : [door]);
    // The way that is walked, from the door and from the window, is pale.
    const way = (s: number, t: number) => {
      const [a, c] = [BACK + s, r.c0 + t];
      const dw = Math.hypot(Math.max(0, 1.2 - a) * 0.8, c - (win.c0 + win.c1) / 2 - 0.4) - 0.4;
      const dd = Math.hypot(a - (L.door.a0 + L.door.a1) / 2, Math.max(0, Math.abs(c) - 2.2)) - 0.35;
      return 0.86 + 0.3 * Math.max(0, 1 - Math.max(0, Math.min(dw, dd)) * 1.6) + 0.1 * (noise(s, t, 999, 999, 9) - 0.5);
    };
    const flo = S.patch({ o: A(BACK, r.c0, F + 0.012), u: [0, 0, -1], v: [1, 0, 0], lu: deep, lv: wide, n: [0, 1, 0], wear: way });
    const cei = S.patch({ o: A(BACK, r.c0, TOP - 0.045), u: [0, 0, -1], v: [1, 0, 0], lu: deep, lv: wide, n: [0, -1, 0] });
    for (let s = 0; s < deep; s += 2)
      for (let t = 0; t < wide; t += 2) {
        const [s1, t1] = [Math.min(deep, s + 2), Math.min(wide, t + 2)];
        for (let h = 0; h < (floor === 'floorA' ? 2 : 1); h++) {
          const [u0, u1] = floor === 'floorA' ? [t + h, Math.min(wide, t + h + 1)] : [t, t1];
          if (u1 > u0) S.rect(flo, s, s1, u0, u1, (p, q) => at.uv(floor, (p - s) / 2, (q - u0) / (floor === 'floorA' ? 1 : 2)));
        }
        S.rect(cei, s, s1, t, t1, (p, q) => at.uv('ceiling', (p - s) / 2, (q - t) / 2));
      }
  }
  // (The carpet's u is across the room, its v from the window in.)
  const rug = S.patch({ o: A(2.35, 2.35, F + 0.022), u: [1, 0, 0], v: [0, 0, 1], lu: 3.4, lv: 2.67, n: [0, 1, 0] });
  S.rect(rug, 0, 3.4, 0, 2.67, (s, t) => at.uv('carpet', s / 3.4, 1 - t / 2.67));
  for (const [d, top] of [[L.desk, DESK], [L.desk2, DESK2]] as const) {
    const i = S.patch({ o: A(d.a0, d.c0, top + 0.004), u: [1, 0, 0], v: [0, 0, -1], lu: d.c1 - d.c0, lv: d.a1 - d.a0, n: [0, 1, 0] });
    S.rect(i, 0, d.c1 - d.c0, 0, d.a1 - d.a0, (s, t) => at.uv('blotter', s / (d.c1 - d.c0), t / (d.a1 - d.a0)));
  }
  return S;
}

// ------------------------------------------------------------------ what is in them

export function furnishOffices(m: Mesher, at: Atlas, small: Box[]): void {
  /** A box between a0..a1, c0..c1, h0..h1; `region`: its faces in that paint. */
  const span = (colour: number, a0: number, a1: number, c0: number, c1: number, h0: number, h1: number, region?: string, casts = true) => {
    const g = new THREE.BoxGeometry(c1 - c0, h1 - h0, a1 - a0);
    if (region) at.mapInto(g, region);
    g.translate((c0 + c1) / 2, (h0 + h1) / 2, -(a0 + a1) / 2);
    m.add(g, region ? 0xffffff : colour, undefined, region ? { uv: 'own', flat: true } : { flat: true });
    if (casts) small.push({ x0: c0, x1: c1, y0: h0, y1: h1, z0: -a1, z1: -a0 });
  };
  /** A picture on a wall: which way it faces ('b' the back wall, 's' the south end, 'n' the north, 'p' and 'q' the partition's two sides). */
  const hung = (region: string, on: 'b' | 's' | 'n' | 'p' | 'q', along: number, h: number, wide: number, tall: number, frame?: number, tilt = 0) => {
    const turn = { b: Math.PI, s: -Math.PI / 2, n: Math.PI / 2, p: Math.PI / 2, q: -Math.PI / 2 }[on];
    const off = frame === undefined ? 0.012 : 0.035;
    const [x, z] = on === 'b' ? [along, -(BACK + off)] : [{ s: L.office.c1 - off, n: L.adjutant.c0 + off, p: L.office.c0 + off, q: L.adjutant.c1 - off }[on], -along];
    m.add(at.mapInto(new THREE.PlaneGeometry(wide, tall), region).rotateZ(tilt).rotateY(turn).translate(x, h, z), 0xffffff, undefined, { uv: 'own' });
    if (frame !== undefined)
      for (const [fw, fh, dx, dy] of [[wide + 0.09, 0.05, 0, tall / 2 + 0.02], [wide + 0.09, 0.05, 0, -tall / 2 - 0.02], [0.05, tall, wide / 2 + 0.02, 0], [0.05, tall, -wide / 2 - 0.02, 0]] as const)
        m.add(new THREE.BoxGeometry(fw, fh, 0.05).translate(dx, dy, -0.015).rotateZ(tilt).rotateY(turn).translate(x, h, z), frame, undefined, { flat: true });
  };
  const post = (c0: number, r0: number, r1: number, h0: number, h1: number, a: number, c: number, seg = 12) => m.post(c0, r0, r1, h0, h1, c, -a, seg);

  // ---- both rooms: picture rail and cornice, the door's lining, curtains drawn back and a pelmet over them.
  for (const r of [L.office, L.adjutant]) {
    for (const [h0, h1, d, k] of [[F + 2.62, F + 2.665, 0.03, 0x6b4527], [TOP - 0.17, TOP - 0.045, 0.09, 0xe4dcc6]] as const) {
      const colour = r === L.adjutant && k === 0x6b4527 ? 0x74806e : k;
      span(colour, BACK, BACK + d, r.c0, r.c1, h0, h1, undefined, false);
      span(colour, FRONT - d, FRONT, r.c0, r.c1, h0, h1, undefined, false);
      span(colour, BACK, FRONT, r.c0, r.c0 + d, h0, h1, undefined, false);
      span(colour, BACK, FRONT, r.c1 - d, r.c1, h0, h1, undefined, false);
    }
  }
  for (const s of [-1, 1]) {
    const c = s * (w + 0.012);
    for (const a of [L.door.a0 - 0.05, L.door.a1 + 0.05]) span(WOOD, a - 0.05, a + 0.05, c - 0.02, c + 0.02, F, F + 2.2, undefined, false);
    span(WOOD, L.door.a0 - 0.1, L.door.a1 + 0.1, c - 0.02, c + 0.02, F + 2.1, F + 2.22, undefined, false);
  }
  for (const [v, col] of [[L.window, 0x6a1f22], [L.window2, 0x5d6650]] as const) {
    for (const s of [-1, 1]) {
      const c = s < 0 ? v.c0 - 0.17 : v.c1 + 0.17;
      for (let q = 0; q < 5; q++) {
        const x = c + (q - 2) * 0.062;
        // Pleats, drawn in at the tie.
        const pull = c + (q - 2) * 0.035 + s * 0.05;
        for (const [h0, h1, x0, x1] of [[F + 0.03, F + 1.05, x, pull], [F + 1.05, F + 2.5, pull, x]] as const) m.rod(q % 2 ? col : mixHex(col), 0.036, A(FRONT - 0.06, x0, h0), A(FRONT - 0.06, x1, h1), 6);
      }
      m.box(BRASS, 0.24, 0.035, 0.1, c + s * 0.05, F + 1.05, -(FRONT - 0.06));
    }
    span(col, FRONT - 0.13, FRONT, v.c0 - 0.38, v.c1 + 0.38, F + 2.44, F + 2.62, undefined, false);
  }

  // ---- the desks: two pedestals of drawers and a kneehole; what they stand on is what the gull meets (m6.ts).
  for (const [d, top] of [[L.desk, DESK], [L.desk2, DESK2]] as const) {
    span(WOOD, d.a0, d.a1, d.c0, d.c1, top - 0.05, top, 'grainO');
    for (const [c0, c1] of [[d.c0 + 0.06, d.c0 + 0.56], [d.c1 - 0.56, d.c1 - 0.06]] as const) {
      span(WOOD, d.a0 + 0.06, d.a1 - 0.06, c0, c1, F + 0.05, top - 0.05, 'grainO');
      span(DARK, d.a0 + 0.08, d.a1 - 0.08, c0 + 0.02, c1 - 0.02, F, F + 0.05, undefined, false);
      const inner = d === L.desk ? d.a0 + 0.055 : d.a1 - 0.055;
      for (let q = 0; q < 3; q++) {
        span(0x6a4428, inner - 0.008, inner + 0.008, c0 + 0.04, c1 - 0.04, F + 0.1 + q * 0.2, F + 0.27 + q * 0.2, undefined, false);
        m.box(BRASS, 0.09, 0.014, 0.03, (c0 + c1) / 2, F + 0.2 + q * 0.2, -inner);
      }
    }
    // The panel at the visitor's side.
    const front = d === L.desk ? d.a1 - 0.1 : d.a0 + 0.1;
    span(WOOD, front - 0.015, front + 0.015, d.c0 + 0.5, d.c1 - 0.5, F + 0.14, top - 0.05, 'grainO');
  }
  // The lamps on them: brass, a green glass shade.
  for (const [l, top] of [[LAMP, DESK], [LAMP2, DESK2]] as const) {
    const [fa, fc] = l.foot;
    const [ha, hc, hh] = l.head;
    post(BRASS, 0.075, 0.06, top, top + 0.02, fa, fc, 16);
    m.rod(BRASS, 0.01, A(fa, fc, top + 0.02), A(fa, fc, hh + 0.05), 7);
    m.rod(BRASS, 0.009, A(fa, fc, hh + 0.05), A(ha, hc, hh + 0.07), 6);
    m.add(new THREE.CylinderGeometry(0.05, 0.13, 0.11, 18, 1, true).translate(hc, hh + 0.02, -ha), 0x2f7a52);
    m.add(new THREE.CylinderGeometry(0.048, 0.127, 0.108, 18, 1, true).scale(-1, 1, 1).translate(hc, hh + 0.017, -ha), 0xf2ead2);
    small.push({ x0: fc - 0.05, x1: fc + 0.05, y0: top, y1: top + 0.02, z0: -fa - 0.05, z1: -fa + 0.05 });
  }

  // ---- the Colonel's.
  const ch = L.chair;
  // A leather chair, winged and buttoned, its seat gone in the middle.
  span(0, ch.a - 0.3, ch.a + 0.3, ch.c - 0.3, ch.c + 0.3, F + 0.14, F + 0.46, 'hide');
  span(0, ch.a - 0.34, ch.a - 0.22, ch.c - 0.32, ch.c + 0.32, F + 0.46, F + 1.18, 'hide');
  for (const s of [-1, 1]) {
    span(0, ch.a - 0.3, ch.a + 0.25, ch.c + s * 0.32 - 0.05, ch.c + s * 0.32 + 0.05, F + 0.46, F + 0.7, 'hide');
    span(0, ch.a - 0.3, ch.a - 0.1, ch.c + s * 0.34 - 0.03, ch.c + s * 0.34 + 0.03, F + 0.7, F + 1.14, 'hide', false);
    for (const a of [ch.a - 0.27, ch.a + 0.26]) m.rod(DARK, 0.025, A(a, ch.c + s * 0.27, F + 0.02), A(a, ch.c + s * 0.27, F + 0.15), 6, 0.03);
  }
  // His dinner: a plate with a pie begun at the lid, a fork standing in it, a napkin, mustard; mineral water and a glass.
  const [da, dc] = [1.14, 4.15];
  post(0xf4f1ea, 0.145, 0.115, DESK + 0.005, DESK + 0.028, da, dc, 22);
  post(0x2c4a7a, 0.147, 0.144, DESK + 0.024, DESK + 0.03, da, dc, 22);
  m.add(new THREE.CylinderGeometry(0.075, 0.066, 0.045, 14, 1, false, 0, 4.9).translate(dc - 0.02, DESK + 0.05, -da), 0xc88a3e);
  m.add(new THREE.CylinderGeometry(0.066, 0.06, 0.03, 14).translate(dc - 0.02, DESK + 0.043, -da), 0x6a3a20);
  for (let q = 0; q < 9; q++) m.add(new THREE.SphereGeometry(0.011, 6, 4).translate(dc + 0.07 + 0.03 * Math.cos(q * 2.4) * (q % 3) * 0.5, DESK + 0.038, -da + 0.05 + 0.028 * Math.sin(q * 2.4) * (q % 3) * 0.5), 0x6f9a3c);
  m.rod(0xc6cacb, 0.004, A(da + 0.02, dc - 0.01, DESK + 0.07), A(da - 0.05, dc + 0.05, DESK + 0.2), 5);
  m.box(0xc6cacb, 0.018, 0.004, 0.19, dc + 0.2, DESK + 0.008, -da);
  post(0xa9c2c4, 0.034, 0.03, DESK + 0.004, DESK + 0.12, 1.32, 4.44, 14);
  post(0x6f9a86, 0.036, 0.036, DESK + 0.004, DESK + 0.17, 1.2, 4.6, 14);
  post(0x6f9a86, 0.034, 0.014, DESK + 0.17, DESK + 0.22, 1.2, 4.6, 14);
  post(0x6f9a86, 0.014, 0.014, DESK + 0.22, DESK + 0.27, 1.2, 4.6, 10);
  m.box(0xe6ddc2, 0.075, 0.07, 0.001, 4.6, DESK + 0.1, -1.2 - 0.0375);
  for (const [a, c, r, h] of [[da, dc, 0.13, 0.09], [1.32, 4.44, 0.034, 0.12], [1.2, 4.6, 0.036, 0.24]] as const) small.push({ x0: c - r, x1: c + r, y0: DESK, y1: DESK + h, z0: -a - r, z1: -a + r });
  // A looking-glass on a stand and a moustache comb, to hand.
  post(BRASS, 0.05, 0.04, DESK + 0.004, DESK + 0.014, 1.72, 4.72, 14);
  m.rod(BRASS, 0.006, A(1.72, 4.72, DESK + 0.01), A(1.72, 4.72, DESK + 0.12), 5);
  m.add(new THREE.TorusGeometry(0.075, 0.009, 6, 20).rotateX(0.2).translate(4.72, DESK + 0.2, -1.72), BRASS);
  m.add(new THREE.CircleGeometry(0.072, 20).rotateX(0.2).translate(4.72, DESK + 0.2, -1.715), 0xb4c4c8);
  m.add(new THREE.CircleGeometry(0.072, 20).rotateY(Math.PI).rotateX(0.2).translate(4.72, DESK + 0.2, -1.725), 0x6a4428);
  m.box(0x3a2414, 0.11, 0.008, 0.025, 4.55, DESK + 0.01, -1.62, 0, 0.5);
  // The in-tray: wire and oak, three deep in other people's leave; the out-tray beyond it, empty but for a stamp.
  const t = L.tray;
  span(WOOD, t.a - 0.2, t.a + 0.2, t.c - 0.17, t.c + 0.17, DESK + 0.004, DESK + 0.018);
  for (const s of [-1, 1]) span(0x7a5230, t.a - 0.2, t.a + 0.2, t.c + s * 0.165 - 0.008, t.c + s * 0.165 + 0.008, DESK + 0.018, DESK + 0.05, undefined, false);
  span(0x7a5230, t.a - 0.2, t.a - 0.184, t.c - 0.17, t.c + 0.17, DESK + 0.018, DESK + 0.05, undefined, false);
  for (let q = 0; q < 6; q++) m.box(q % 3 === 1 ? 0xd8cfae : PAPER, 0.21, 0.004, 0.3, t.c + (hash(q + 2) - 0.5) * 0.03, DESK + 0.022 + q * 0.0035, -t.a + (hash(q + 8) - 0.5) * 0.03, 0, (hash(q) - 0.5) * 0.14);
  span(WOOD, 1.42, 1.78, 3.04, 3.3, DESK + 0.004, DESK + 0.018);
  m.add(new THREE.CylinderGeometry(0.018, 0.026, 0.07, 10).translate(3.17, DESK + 0.053, -1.6), DARK);
  // The telephone, off its cradle for the length of his dinner.
  m.box(0x17181a, 0.15, 0.06, 0.17, 3.9, DESK + 0.035, -1.72);
  m.add(new THREE.CylinderGeometry(0.05, 0.06, 0.02, 16).rotateX(0.5).translate(3.9, DESK + 0.075, -1.69), 0xe8e2d0);
  m.add(new THREE.CapsuleGeometry(0.018, 0.15, 3, 8).rotateZ(Math.PI / 2).rotateY(0.5).translate(4.14, DESK + 0.03, -1.66), 0x17181a);
  for (const s of [-1, 1]) m.add(new THREE.SphereGeometry(0.03, 9, 6).translate(4.14 + s * 0.08, DESK + 0.032, -1.66 - s * 0.044), 0x17181a);
  sagging(m, 0x17181a, 0.004, [4.05, DESK + 0.03, -1.62], [3.96, DESK + 0.02, -1.66], 0.008, 4, 4);
  small.push({ x0: 3.82, x1: 3.98, y0: DESK, y1: DESK + 0.09, z0: -1.81, z1: -1.63 });
  // The back wall: himself, over the picture rail's lamp; beside him the paper is a shade greener, where the College's hung.
  hung('colonel', 'b', 4, F + 1.86, 0.92, 1.18, 0xa8853c);
  m.rod(BRASS, 0.008, A(BACK, 4, F + 2.62), A(OVER[0], 4, F + 2.62), 5);
  m.add(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).translate(4, F + 2.6, -OVER[0]), BRASS);
  m.add(at.mapInto(new THREE.PlaneGeometry(0.62, 0.8), 'paperO', 0, 0.72, 0.62, 0.97).rotateY(Math.PI).translate(2.55, F + 1.84, -(BACK + 0.011)), 0xffffff, undefined, { uv: 'own' });
  m.box(0xd8d8d0, 0.012, 0.03, 0.02, 2.55, F + 2.32, -(BACK + 0.02));
  // The gramophone on its table in the corner, the bill of an opera over it, and his cap on the horn.
  const [ga, gc] = [-3.4, 6.1];
  span(WOOD, ga - 0.27, ga + 0.27, gc - 0.4, gc + 0.4, F + 0.66, F + 0.7, 'grainO');
  for (const da2 of [-0.22, 0.22]) for (const d of [-0.35, 0.35]) m.rod(DARK, 0.02, A(ga + da2, gc + d, F), A(ga + da2, gc + d, F + 0.66), 6);
  span(WOOD, ga - 0.2, ga + 0.2, gc - 0.05, gc + 0.35, F + 0.7, F + 0.84, 'grainO');
  post(0x15161a, 0.15, 0.15, F + 0.855, F + 0.863, ga, gc + 0.15, 24);
  post(0xa3261b, 0.045, 0.045, F + 0.862, F + 0.867, ga, gc + 0.15, 14);
  m.rod(BRASS, 0.012, A(ga - 0.16, gc + 0.3, F + 0.84), A(ga - 0.18, gc + 0.2, F + 1.0), 6);
  m.add(new THREE.CylinderGeometry(0.21, 0.02, 0.42, 16, 1, true).rotateX(-0.85).rotateY(0.35).translate(gc + 0.08, F + 1.2, -(ga - 0.04)), BRASS);
  m.add(new THREE.CylinderGeometry(0.207, 0.018, 0.42, 16, 1, true).scale(-1, 1, 1).rotateX(-0.85).rotateY(0.35).translate(gc + 0.08, F + 1.2, -(ga - 0.04)), 0x7a2a22);
  // Records, in their sleeves, against the table's leg: he has brought more of these than socks.
  for (let q = 0; q < 7; q++) m.box([0xb89a5c, 0x7a2a22, 0x2c3a58, 0xd8ccaa][q % 4]!, 0.013, 0.31, 0.31, gc - 0.28 + q * 0.028, F + 0.16, -ga - 0.02, 0, 0, 0.12 + q * 0.008);
  hung('opera', 'b', gc + 0.15, F + 1.98, 0.5, 0.75, 0x3a2414);
  // The south wall: the river with pins in it, his medals under glass, a photograph from the newspaper.
  hung('chartO', 's', -0.9, F + 1.72, 1.5, 1.1, 0x5a3820);
  hung('medals', 's', 0.75, F + 1.78, 0.62, 0.4, 0x8a6a34);
  hung('catch', 's', 0.75, F + 1.28, 0.32, 0.25, 0x2a2018, 0.05);
  // The flag in its corner.
  m.rod(WOOD, 0.02, A(BACK + 0.45, 7.4, F), A(BACK + 0.45, 7.4, F + 2.2), 7);
  post(BRASS, 0.13, 0.1, F, F + 0.05, BACK + 0.45, 7.4, 16);
  m.add(new THREE.SphereGeometry(0.035, 9, 6).translate(7.4, F + 2.23, -(BACK + 0.45)), BRASS);
  // Books on the partition, two shelves of them, and what he reads on the top one: opera glasses, a bust in his other cap.
  for (const h of [0.95, 1.45]) {
    span(WOOD, -1.5, 1.5, w, w + 0.24, F + h, F + h + 0.03, 'grainO');
    for (let q = 0; q < 2; q++) {
      const g = at.mapInto(new THREE.BoxGeometry(0.17, 0.27, 1.2), 'spines', q ? 0.5 : 0, 0, q ? 1 : 0.5, 1);
      m.add(g.translate(w + 0.1, F + h + 0.165, -(-0.85 + q * 1.25)), 0xffffff, undefined, { uv: 'own', flat: true });
    }
  }
  small.push({ x0: w, x1: w + 0.22, y0: F + 0.95, y1: F + 1.75, z0: -1.5, z1: 1.5 });
  post(0xe9e3d2, 0.07, 0.05, F + 1.745, F + 1.79, 0.9, w + 0.12, 12);
  m.add(new THREE.SphereGeometry(0.075, 12, 9).scale(0.9, 1.2, 1).translate(w + 0.12, F + 1.88, -0.9), 0xe9e3d2);
  m.add(new THREE.CapsuleGeometry(0.018, 0.1, 3, 7).rotateX(Math.PI / 2).translate(w + 0.19, F + 1.86, -0.9), 0xe9e3d2);
  post(0xa3261b, 0.085, 0.09, F + 1.93, F + 1.97, 0.9, w + 0.12, 14);
  post(0x5f6440, 0.12, 0.11, F + 1.97, F + 2.01, 0.9, w + 0.12, 14);
  // On the sill by the window, inside, a paper bag of crusts, turned down at the top. He does it every evening and denies it.
  m.add(new THREE.CylinderGeometry(0.085, 0.07, 0.17, 7, 1, true).scale(1, 1, 0.7).translate(5.32, F + 0.085, -(FRONT - 0.24)), 0xb8945c);
  m.add(new THREE.CylinderGeometry(0.092, 0.09, 0.03, 7, 1, true).scale(1, 1, 0.7).translate(5.32, F + 0.165, -(FRONT - 0.24)), 0xcaa76e);
  for (let q = 0; q < 5; q++) m.box(q % 2 ? 0xd0a060 : 0xa8743a, 0.05, 0.035, 0.04, 5.32 + (hash(q) - 0.5) * 0.09, F + 0.155 + q * 0.006, -(FRONT - 0.24) + (hash(q + 4) - 0.5) * 0.06, hash(q + 1), q, 0);
  for (let q = 0; q < 6; q++) m.box(0xc89a5a, 0.018, 0.01, 0.015, 5.1 + hash(q + 20) * 0.35, F + 0.026, -(FRONT - 0.42 - hash(q + 30) * 0.2), 0, q);
  small.push({ x0: 5.24, x1: 5.4, y0: F, y1: F + 0.18, z0: -(FRONT - 0.18), z1: -(FRONT - 0.3) });
  // The waste-paper basket: drafts of the report.
  m.add(new THREE.CylinderGeometry(0.15, 0.11, 0.3, 14, 1, true).translate(5.3, F + 0.17, -1.0), 0x7a5a34);
  m.add(new THREE.CylinderGeometry(0.147, 0.107, 0.3, 14, 1, true).scale(-1, 1, 1).translate(5.3, F + 0.17, -1.0), 0x4a3520);
  for (let q = 0; q < 8; q++) m.add(new THREE.IcosahedronGeometry(0.05, 0).rotateX(q).rotateY(q * 2).translate(5.3 + Math.cos(q * 2.2) * (q > 5 ? 0.2 : 0.07), F + (q > 5 ? 0.05 : 0.27 + (q % 3) * 0.025), -1.0 + Math.sin(q * 2.2) * (q > 5 ? 0.22 : 0.07)), PAPER, undefined, { flat: true });
  small.push({ x0: 5.17, x1: 5.43, y0: F, y1: F + 0.3, z0: -1.13, z1: -0.87 });

  // ---- the Adjutant's: there is a place for everything, and she has ruled a line round it.
  // The typewriter, its sheet half done; two trays, one always empty; three pencils in order of length; one flower.
  const [ta, tc] = [-3.42, -5.45];
  m.box(0x2a3430, 0.36, 0.09, 0.3, tc, DESK2 + 0.05, -ta);
  m.box(0x2a3430, 0.32, 0.08, 0.13, tc, DESK2 + 0.13, -(ta - 0.06));
  for (let q = 0; q < 3; q++) for (let k = 0; k < 9; k++) m.box(0xe8e2d0, 0.022, 0.012, 0.022, tc - 0.12 + k * 0.03 + q * 0.008, DESK2 + 0.1 - q * 0.006, -(ta + 0.03 + q * 0.035));
  m.rod(0x15161a, 0.022, A(ta - 0.09, tc - 0.2, DESK2 + 0.2), A(ta - 0.09, tc + 0.2, DESK2 + 0.2), 9);
  m.add(at.mapInto(new THREE.PlaneGeometry(0.21, 0.24), 'typed').rotateX(-0.25).rotateY(Math.PI).translate(tc, DESK2 + 0.31, -(ta - 0.09) + 0.03), 0xffffff, undefined, { uv: 'own' });
  small.push({ x0: tc - 0.18, x1: tc + 0.18, y0: DESK2, y1: DESK2 + 0.17, z0: -ta - 0.15, z1: -ta + 0.15 });
  for (const [c, n] of [[-5.98, 9], [-4.86, 0]] as const) {
    span(0x6a7068, -3.6, -3.25, c - 0.13, c + 0.13, DESK2 + 0.004, DESK2 + 0.016);
    if (n) span(PAPER, -3.58, -3.27, c - 0.105, c + 0.105, DESK2 + 0.016, DESK2 + 0.016 + n * 0.004);
  }
  for (let q = 0; q < 3; q++) m.rod([0x8a2a20, 0x2c4a6a, 0xc09a3a][q]!, 0.004, A(-3.12, -5.05 + q * 0.03, DESK2 + 0.009), A(-3.12 - 0.17 + q * 0.03, -5.05 + q * 0.03, DESK2 + 0.009), 5);
  post(0xa9c2c4, 0.022, 0.026, DESK2 + 0.004, DESK2 + 0.12, -3.7, -4.75, 10);
  m.rod(0x55702f, 0.004, A(-3.7, -4.75, DESK2 + 0.02), A(-3.68, -4.77, DESK2 + 0.27), 4);
  for (let q = 0; q < 6; q++) m.add(new THREE.SphereGeometry(0.02, 7, 4).scale(1, 0.5, 1).translate(-4.77 + Math.cos(q * 1.05) * 0.026, DESK2 + 0.275, 3.68 + Math.sin(q * 1.05) * 0.026), 0xf0ead8);
  m.add(new THREE.SphereGeometry(0.016, 7, 5).translate(-4.77, DESK2 + 0.282, 3.68), 0xd8a82c);
  hung('rota', 'b', -5.2, F + 1.75, 0.7, 0.7, 0x74806e);
  hung('clock', 'n', -0.75, F + 2.1, 0.42, 0.42, 0x2a2018);
  // Shelves of one file, on the end wall, and the steps she keeps to reach them.
  span(0x74806e, BACK + 0.15, BACK + 2.45, L.adjutant.c0, L.adjutant.c0 + 0.3, F, F + 0.08);
  for (let q = 0; q < 4; q++) {
    const h = F + 0.08 + q * 0.48;
    m.add(at.mapInto(new THREE.BoxGeometry(0.24, 0.38, 2.2), 'files').translate(L.adjutant.c0 + 0.13, h + 0.21, -(BACK + 1.3)), 0xffffff, undefined, { uv: 'own', flat: true });
    span(0x74806e, BACK + 0.15, BACK + 2.45, L.adjutant.c0, L.adjutant.c0 + 0.3, h + 0.42, h + 0.48);
  }
  for (const a of [BACK + 0.15, BACK + 2.42]) span(0x74806e, a, a + 0.03, L.adjutant.c0, L.adjutant.c0 + 0.3, F, F + 2.0);
  // Her coat on its hook by the door, her cap over it, her umbrella; under them, one pair of galoshes, together.
  {
    const [a, c] = [-1.35, L.adjutant.c1 - 0.1];
    span(WOOD, a - 0.35, a + 0.35, c + 0.07, c + 0.1, F + 1.72, F + 1.8, undefined, false);
    m.add(new THREE.CylinderGeometry(0.1, 0.24, 1.05, 12, 3).scale(0.42, 1, 1).translate(c + 0.01, F + 1.18, -a), 0x59603f);
    for (const s of [-1, 1]) m.add(new THREE.CapsuleGeometry(0.05, 0.5, 3, 8).rotateX(s * 0.14).translate(c - 0.02, F + 1.3, -a + s * 0.19), 0x515839);
    m.add(new THREE.SphereGeometry(0.12, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1).rotateZ(1.3).translate(c + 0.02, F + 1.82, -a), 0x2c3a58);
    for (const s of [-1, 1]) m.add(new THREE.SphereGeometry(0.05, 9, 6).scale(1.9, 0.9, 0.8).translate(c - 0.02, F + 0.045, -a + s * 0.055), 0x17181a);
    m.rod(0x1c1c22, 0.02, A(a + 0.42, c + 0.02, F + 0.1), A(a + 0.42, c + 0.06, F + 0.85), 7, 0.012);
    small.push({ x0: c - 0.1, x1: c + 0.1, y0: F + 0.65, y1: F + 1.7, z0: -a - 0.24, z1: -a + 0.24 });
  }
  // The filing cabinet, with a cactus on it (it asks for nothing), and the Commandant's kettle, locked to it.
  span(0x6a7068, FRONT - 1.05, FRONT - 0.45, -0.8, -0.3, F, F + 1.3);
  for (let q = 0; q < 4; q++) {
    span(0x7d847a, FRONT - 1.02, FRONT - 0.48, -0.815, -0.79, F + 0.05 + q * 0.31, F + 0.33 + q * 0.31, undefined, false);
    m.box(BRASS, 0.02, 0.02, 0.12, -0.825, F + 0.25 + q * 0.31, -(FRONT - 0.75));
  }
  post(0xa8583a, 0.05, 0.065, F + 1.3, F + 1.4, FRONT - 0.9, -0.55, 12);
  m.add(new THREE.CapsuleGeometry(0.04, 0.09, 4, 9).translate(-0.55, F + 1.47, -(FRONT - 0.9)), 0x4f7a42);
  m.add(new THREE.CapsuleGeometry(0.018, 0.04, 3, 7).rotateZ(0.7).translate(-0.6, F + 1.5, -(FRONT - 0.9)), 0x5a8a4a);
  // Her lamp's flex, clipped to the wall; the globe on its rod.
  m.rod(0x2a2018, 0.006, A(GLOBE[0], GLOBE[1], TOP - 0.05), A(GLOBE[0], GLOBE[1], GLOBE[2] + 0.14), 5);
  post(BRASS, 0.06, 0.05, TOP - 0.09, TOP - 0.045, GLOBE[0], GLOBE[1], 14);
}

const mixHex = (c: number) => new THREE.Color(c).multiplyScalar(0.72).getHex();

/** The lamps' lit glass. */
export function glowOffices(m: Mesher): void {
  const lit = (g: THREE.BufferGeometry, c: V) => {
    const n = g.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    m.add(g, null);
  };
  for (const l of [LAMP, LAMP2]) lit(new THREE.SphereGeometry(0.036, 10, 7).translate(l.head[1], l.head[2] - 0.01, -l.head[0]), [4, 3.1, 1.8]);
  lit(new THREE.SphereGeometry(0.13, 16, 11).translate(GLOBE[1], GLOBE[2], -GLOBE[0]), [1.7, 1.5, 1.15]);
  lit(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6).rotateZ(Math.PI / 2).translate(4, OVER[2] - 0.005, -OVER[0]), [3, 2.2, 1.2]);
}

/** The offices' light, with what stands in them in its way. */
export function officeLight(small: readonly Box[]): RoomLight {
  return new RoomLight({ lamps: lampsIn(), boxes: small, walls, ambient: (x) => (x > 0 ? [0.18, 0.14, 0.11] : [0.19, 0.17, 0.145]) });
}

/** The box the two offices are, for the light of whoever is in them (rig.ts RIG_LAMP: its z runs from the south end to the north). */
export const OFFICE_BOX = new THREE.Matrix4().makeRotationY(Math.PI / 2).scale(new THREE.Vector3((FRONT - BACK) / 2 + 0.05, (TOP - F) / 2 + 0.1, L.body.c1)).setPosition(0, (F + TOP) / 2, -(FRONT + BACK) / 2);
/** Where that light is asked for: at a man's chest and shin, back in the room and by the desk. */
export const officeMen = (k: number): V[] => [-1.6, 0.2].flatMap((a) => [0.6, 1.25].map((h): V => [L.body.c1 * (1 - 2 * k), F + h, -a]));
