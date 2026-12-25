import * as THREE from 'three';
import { TRADE_LIST } from './shops';

/**
 * What is in the shop windows of 1967 (owner, 9 Dec 2026: "they are currently all blank slabs of grey"): one painted
 * display per trade, as seen through a bay of a shopfront from the pavement (about 3 m by 1.35 m: the glass between
 * the stall riser and the transom), the trade told at a glance, matching the fascia. Drawn on a canvas at load, no
 * outside asset (rule 1); fixed seeds, so every load paints the same.
 *
 * The atlas: GOODS_COLS × GOODS_ROWS tiles, tile k for trade k + 1 (TRADE_LIST order, the 25 that chance deals), then the
 * extra tiles of GOODS_EXTRA, then (trades) those of the record's own trades and of a front with its blind down (goodsTile). Each tile's lower edge is the display bed behind the riser, its upper part the shop's dim inside.
 * The shader (src/render/fabric/facade.ts) reads one tile per bay, mirrored or shifted bay by bay, and lays the glass
 * over it (darker inside than out, a faint sky in it).
 *
 * The occupation shows lightly, never on the glass: a thin display, a card standing in the window with old-money
 * prices, and here and there the card for a break, ПЕРЕРЫВ (src/render/dressing/texts.ts RUSSIAN: "Closed for a
 * break"). No brand, maker's name, logo or person (rule 3).
 */

export const GOODS_COLS = 4;
/** Gull Britannia: (trades) eight rows were full; two more hold the record's own trades (./trades67.ts), and full again. */
export const GOODS_ROWS = 10;
/** Gull Britannia: (trades) the trades with a tile of their own number, and the first tile of those after them. */
export const GOODS_DEALT = 25;
export const GOODS_NAMED = 32;
/** The tile of a trade (0-based, as TRADE_LIST; one past its end is a front with its blind down). */
export const goodsTile = (i: number): number => (i < GOODS_DEALT ? i : GOODS_NAMED + i - GOODS_DEALT);
/** Gull Britannia: (houses2) the share of a tile, from its foot, that is the display's bed: the shader lays it down as the window's floor. */
export const GOODS_BED = 0.1;
/** Tiles after the trades': a second display for the commonest trades, then the veiled glass of a bar. */
export const GOODS_EXTRA = { grocerThin: 25, bakerAlt: 26, greengrocerAlt: 27, newsAlt: 28, butcherAlt: 29, chemistAlt: 30, veiled: 31 } as const;
/** For each trade (index = trade − 1), the tile of its second display (or its own). */
export const GOODS_ALT: readonly number[] = TRADE_LIST.map((t, i) =>
  t.word === 'GROCER' ? GOODS_EXTRA.grocerThin : t.word === 'BAKER' ? GOODS_EXTRA.bakerAlt : t.word === 'GREENGROCER' ? GOODS_EXTRA.greengrocerAlt : t.word === 'NEWSAGENT' ? GOODS_EXTRA.newsAlt : t.word === 'BUTCHER' ? GOODS_EXTRA.butcherAlt : t.word === 'CHEMIST' ? GOODS_EXTRA.chemistAlt : goodsTile(i),
);

const TW = 512;
const TH = 256;

type G = CanvasRenderingContext2D;

/** A fixed stream of numbers (mulberry32): the same display on every load. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hsl = (h: number, s: number, l: number) => `hsl(${h.toFixed(0)},${(s * 100).toFixed(0)}%,${(l * 100).toFixed(0)}%)`;

function rect(g: G, x: number, y: number, w: number, h: number, c: string) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function ell(g: G, x: number, y: number, rx: number, ry: number, c: string, rot = 0) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2);
  g.fill();
}
function poly(g: G, pts: number[], c: string) {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(pts[0]!, pts[1]!);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!);
  g.closePath();
  g.fill();
}
function line(g: G, x0: number, y0: number, x1: number, y1: number, c: string, w = 2) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
}

/** The shop's inside: a dim back wall, darker at the top, and the display bed (covered in paper or cloth) along the foot. */
function inside(g: G, r: () => number, o: { back?: string; bed?: string; bedTop?: number } = {}) {
  const grad = g.createLinearGradient(0, 0, 0, TH);
  grad.addColorStop(0, '#0d0d0f');
  grad.addColorStop(0.55, o.back ?? '#2a2724');
  grad.addColorStop(1, o.back ?? '#2f2b27');
  g.fillStyle = grad;
  g.fillRect(0, 0, TW, TH);
  // A shelf or two of the shop behind, in the gloom.
  for (let i = 0; i < 3; i++) rect(g, 0, 30 + i * 34 + r() * 6, TW, 3, 'rgba(70,60,50,0.5)');
  const top = o.bedTop ?? 214;
  rect(g, 0, top, TW, TH - top, o.bed ?? '#d8d0bc');
  rect(g, 0, top, TW, 3, 'rgba(0,0,0,0.25)');
}

/** A price card standing in the window, old money. */
function card(g: G, x: number, y: number, text: string, o: { w?: number; h?: number; ink?: string; ground?: string } = {}) {
  const w = o.w ?? 46;
  const h = o.h ?? 30;
  rect(g, x - w / 2 + 2, y - h + 2, w, h, 'rgba(0,0,0,0.35)');
  rect(g, x - w / 2, y - h, w, h, o.ground ?? '#f2efe4');
  g.fillStyle = o.ink ?? '#1d1b18';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let s = Math.floor(h * 0.62);
  g.font = `bold ${s}px Georgia, 'Times New Roman', serif`;
  while (g.measureText(text).width > w - 6 && s > 7) g.font = `bold ${--s}px Georgia, 'Times New Roman', serif`;
  g.fillText(text, x, y - h / 2 + 1);
}

const PRICES = ['1/11', '2/6', '4d', '6½d', '1/3', '9d', '3/11', '£1 2s', '7/6', '1/-', '2d', '10/6'];

// ------------------------------------------------------------------------------------------------ the displays

function baker(g: G, r: () => number, alt: boolean) {
  inside(g, r, { bed: '#e8e0cc' });
  // Shelves of loaves and cakes, a cake on a stand in the middle.
  for (let s = 0; s < 2; s++) {
    const y = 120 + s * 52;
    rect(g, 10, y + 18, TW - 20, 6, '#c9b99a');
    for (let x = 24; x < TW - 20; x += 30 + r() * 14) {
      if (alt && s === 0) {
        ell(g, x, y + 8, 12, 10, hsl(30 + r() * 15, 0.5, 0.55)); // buns
        ell(g, x - 3, y + 4, 4, 3, 'rgba(255,240,220,0.5)');
      } else {
        ell(g, x, y + 6, 16, 11, hsl(28 + r() * 10, 0.55, 0.38 + r() * 0.12)); // loaves
        ell(g, x - 4, y + 1, 8, 4, 'rgba(255,220,170,0.35)');
      }
    }
  }
  for (let x = 30; x < TW - 30; x += 44 + r() * 20) {
    const c = r() < 0.5 ? '#f3e6d6' : hsl(340 + r() * 30, 0.5, 0.8);
    rect(g, x - 18, 196, 36, 18, c);
    rect(g, x - 18, 193, 36, 4, '#fbf6ee');
    if (r() < 0.5) ell(g, x, 192, 4, 3, '#b02a2a');
  }
  // The stand.
  rect(g, 252, 150, 8, 40, '#d9d4c8');
  ell(g, 256, 150, 40, 6, '#e8e4da');
  rect(g, 230, 128, 52, 22, alt ? '#f0d7a8' : '#f4ede3');
  rect(g, 230, 124, 52, 5, '#fff');
  card(g, 400, 212, PRICES[Math.floor(r() * PRICES.length)]!);
}

function butcher(g: G, r: () => number, alt: boolean) {
  inside(g, r, { back: '#c8cdc6', bed: '#eef0ec', bedTop: 200 });
  // White tiles behind, a rail with hooks: joints, and strings of sausages.
  for (let y = 0; y < 200; y += 16) for (let x = 0; x < TW; x += 16) rect(g, x, y, 15, 15, 'rgba(240,244,240,0.35)');
  rect(g, 0, 22, TW, 5, '#8c8f92');
  for (let x = 30; x < TW - 20; x += 48 + r() * 20) {
    line(g, x, 26, x, 40, '#777', 2);
    if (r() < 0.6 || alt) {
      ell(g, x, 70, 16, 30, hsl(355, 0.55, 0.33 + r() * 0.08));
      ell(g, x - 4, 56, 9, 14, '#e7d6c4');
    } else {
      for (let k = 0; k < 6; k++) ell(g, x + Math.sin(k) * 3, 46 + k * 11, 5, 6, hsl(15, 0.45, 0.45));
    }
  }
  // Trays on the slab: chops, mince, a bird or two; parsley between.
  for (let x = 16; x < TW - 40; x += 78) {
    rect(g, x, 178, 66, 24, '#f6f6f4');
    for (let k = 0; k < 5; k++) ell(g, x + 9 + k * 12, 189, 7, 8, hsl(355 + r() * 8, 0.55, 0.38 + r() * 0.1));
    ell(g, x + 6, 200, 6, 3, '#3d7a2a');
  }
  if (alt) for (let x = 60; x < TW; x += 140) ell(g, x, 165, 22, 14, '#e8d5b8');
  card(g, 470, 214, PRICES[Math.floor(r() * PRICES.length)]!, { w: 40, h: 24 });
}

function grocer(g: G, r: () => number, thin: boolean) {
  inside(g, r, { bed: '#ddd2b4' });
  // Tins in pyramids, packets, jars; on a thin day, a few tins and the card.
  const n = thin ? 2 : 4;
  for (let p = 0; p < n; p++) {
    const cx = 60 + p * (TW - 120) / Math.max(1, n - 1);
    const hue = r() * 360;
    for (let row = 0; row < (thin ? 2 : 4); row++)
      for (let k = 0; k < 4 - row; k++) {
        const x = cx + (k - (3 - row) / 2) * 22;
        const y = 196 - row * 24;
        rect(g, x - 10, y, 20, 22, hsl(hue, 0.55, 0.45));
        rect(g, x - 10, y + 6, 20, 9, '#efe8d2');
        rect(g, x - 10, y, 20, 2, '#bbb');
      }
  }
  if (!thin) {
    for (let x = 20; x < TW - 20; x += 26) {
      const h = 30 + r() * 12;
      rect(g, x, 120 - h, 20, h, hsl(r() * 360, 0.45, 0.5));
      rect(g, x + 3, 120 - h + 6, 14, 8, '#f0ead8');
    }
    card(g, 470, 212, PRICES[Math.floor(r() * PRICES.length)]!);
  } else {
    card(g, 256, 150, 'ПЕРЕРЫВ', { w: 120, h: 34, ink: '#8b1a14' });
    card(g, 400, 212, 'NO SUGAR', { w: 90, h: 28 });
  }
}

function chemist(g: G, r: () => number, alt: boolean) {
  inside(g, r, { back: '#1f2326', bed: '#d6d2c8' });
  // The carboys: great glass bottles of coloured water, and bottles on glass shelves.
  const cols = alt ? ['#2f7d4a', '#a8323a', '#2b56a0'] : ['#a8323a', '#2b56a0', '#2f7d4a'];
  for (let k = 0; k < 3; k++) {
    const x = 90 + k * 165;
    ell(g, x, 150, 42, 52, cols[k]!);
    ell(g, x - 14, 132, 10, 22, 'rgba(255,255,255,0.35)');
    rect(g, x - 9, 82, 18, 18, cols[k]!);
    ell(g, x, 80, 14, 6, '#c9a64a');
    rect(g, x - 30, 200, 60, 12, '#b89c5a');
  }
  for (let s = 0; s < 2; s++) {
    const y = 40 + s * 30;
    rect(g, 0, y + 18, TW, 2, 'rgba(220,230,235,0.5)');
    for (let x = 12; x < TW; x += 16 + r() * 8) rect(g, x, y + 2 + r() * 4, 8, 16 - r() * 4, hsl(r() * 360, 0.25, 0.45 + r() * 0.3));
  }
  card(g, 256, 212, PRICES[Math.floor(r() * PRICES.length)]!, { w: 40, h: 24 });
}

function ironmonger(g: G, r: () => number) {
  inside(g, r, { bed: '#b9b2a4' });
  // Buckets, brooms, a paraffin can, tools hung on a board.
  rect(g, 20, 20, TW - 40, 80, '#4a3c2c');
  for (let x = 40; x < TW - 40; x += 34) {
    line(g, x, 30, x, 70 + r() * 20, '#9a9a9e', 4);
    rect(g, x - 6, 70 + r() * 10, 12, 10, '#6b6e72');
  }
  for (let k = 0; k < 4; k++) {
    const x = 50 + k * 70;
    poly(g, [x - 22, 160, x + 22, 160, x + 17, 210, x - 17, 210], hsl(200, 0.08, 0.55 + 0.1 * (k % 2)));
    ell(g, x, 160, 22, 5, '#9aa0a4');
  }
  for (let k = 0; k < 4; k++) {
    const x = 340 + k * 26;
    line(g, x, 90, x - 6, 190, '#a77a44', 5);
    poly(g, [x - 18, 190, x + 6, 190, x + 2, 214, x - 22, 214], '#c9a45c');
  }
  rect(g, 450, 150, 40, 60, '#b5281f');
  rect(g, 462, 140, 12, 12, '#7d1a14');
  card(g, 300, 214, PRICES[Math.floor(r() * PRICES.length)]!, { w: 40, h: 24 });
}

function draper(g: G, r: () => number) {
  inside(g, r, { bed: '#cfc6b2' });
  // Bolts of cloth stood on end and laid down, a length draped over a rail.
  for (let x = 16; x < TW - 10; x += 34) {
    const c = hsl(r() * 360, 0.35, 0.35 + r() * 0.3);
    rect(g, x, 90 + r() * 30, 28, 130, c);
    rect(g, x + 4, 90, 3, 130, 'rgba(255,255,255,0.15)');
  }
  line(g, 0, 60, TW, 60, '#b08a4a', 4);
  for (let k = 0; k < 3; k++) {
    const x = 60 + k * 170;
    poly(g, [x, 60, x + 90, 60, x + 110, 170, x + 70, 150, x + 30, 175, x - 10, 150], hsl(r() * 360, 0.45, 0.45));
  }
  card(g, 450, 212, PRICES[Math.floor(r() * PRICES.length)]!);
}

function newsagent(g: G, r: () => number, alt: boolean) {
  inside(g, r, { bed: '#c9c1ad' });
  // Racks of magazines and comics, papers folded on the bed, a few toys.
  for (let s = 0; s < 3; s++) {
    const y = 30 + s * 52;
    rect(g, 0, y + 46, TW, 3, '#6b5a44');
    for (let x = 6; x < TW; x += 34) {
      rect(g, x, y + 4, 30, 42, hsl(r() * 360, 0.5, 0.45 + r() * 0.2));
      rect(g, x + 3, y + 8, 24, 8, r() < 0.5 ? '#f4efe0' : '#1a1a1a');
    }
  }
  for (let x = 10; x < TW; x += 60) {
    rect(g, x, 196, 54, 20, '#e8e4d6');
    for (let k = 0; k < 4; k++) rect(g, x + 4, 200 + k * 4, 44, 1, '#555');
  }
  if (alt) card(g, 256, 214, 'ОЧЕРЕДЬ', { w: 100, h: 28, ink: '#8b1a14' });
  else card(g, 256, 214, PRICES[Math.floor(r() * PRICES.length)]!);
}

function fishAndChips(g: G, r: () => number) {
  inside(g, r, { back: '#cfd3cc', bed: '#bfc4c2', bedTop: 168 });
  // The range: a steel fryer with its hood, a menu board behind, a counter.
  for (let y = 0; y < 168; y += 16) for (let x = 0; x < TW; x += 16) rect(g, x, y, 15, 15, 'rgba(240,244,240,0.3)');
  rect(g, 40, 90, 300, 78, '#a8acae');
  rect(g, 40, 90, 300, 8, '#d7dbdc');
  for (let k = 0; k < 3; k++) rect(g, 60 + k * 95, 104, 80, 30, '#5d6264');
  poly(g, [30, 40, 350, 40, 330, 80, 50, 80], '#8b9092');
  rect(g, 370, 24, 120, 110, '#1e2a22');
  g.fillStyle = '#f1ead2';
  g.font = "bold 13px Georgia, 'Times New Roman', serif";
  g.textAlign = 'left';
  ['COD 1/3', 'PLAICE 1/6', 'CHIPS 4d', 'PEAS 3d', 'TEA 3d'].forEach((t, i) => g.fillText(t, 380, 44 + i * 19));
  rect(g, 0, 168, TW, 6, '#e6e8e4');
}

function teaRooms(g: G, r: () => number, cafe: boolean) {
  inside(g, r, { back: '#3a2f28', bed: '#e5dccb' });
  // Tables with cloths behind, then the net curtain on its brass rail across the lower half, a menu card before it.
  for (let x = 50; x < TW; x += 120) {
    rect(g, x - 30, 100, 60, 30, cafe ? '#c8462f' : '#f3efe6');
    ell(g, x, 96, 10, 5, '#efe9dd');
  }
  const top = cafe ? 92 : 110;
  rect(g, 0, top - 4, TW, 4, '#b8913c');
  g.fillStyle = 'rgba(236,232,222,0.88)';
  g.fillRect(0, top, TW, TH - top);
  g.strokeStyle = 'rgba(200,192,176,0.7)';
  g.lineWidth = 1;
  for (let x = 0; x < TW; x += 7) {
    g.beginPath();
    g.moveTo(x, top);
    g.lineTo(x + 2 * Math.sin(x), TH);
    g.stroke();
  }
  for (let x = 0; x < TW; x += 28) ell(g, x + 14, top + 22, 9, 6, 'rgba(200,190,170,0.6)');
  // Cakes on a stand in the window.
  rect(g, 120, 188, 6, 26, '#ddd');
  ell(g, 123, 188, 26, 4, '#f4f0e6');
  ell(g, 123, 180, 18, 9, '#d9a66a');
  card(g, 380, 212, cafe ? 'TEA 4d' : 'LUNCHEONS', { w: cafe ? 52 : 92, h: 28 });
}

function antiques(g: G, r: () => number) {
  inside(g, r, { back: '#221c17', bed: '#5a2f2a' });
  // A long-case clock, brass, china plates on stands, a chair.
  rect(g, 40, 30, 50, 184, '#5b3a22');
  rect(g, 46, 36, 38, 38, '#6e4a2c');
  ell(g, 65, 55, 15, 15, '#e9e0c6');
  line(g, 65, 55, 65, 44, '#222', 2);
  line(g, 65, 55, 73, 58, '#222', 2);
  rect(g, 56, 100, 18, 60, '#3f2816');
  ell(g, 65, 140, 6, 6, '#c9a449');
  for (let k = 0; k < 4; k++) {
    const x = 150 + k * 52;
    ell(g, x, 160, 20, 20, hsl(210 + r() * 20, 0.35, 0.82));
    ell(g, x, 160, 12, 12, hsl(215, 0.5, 0.5));
    line(g, x, 180, x, 200, '#7a5a3a', 3);
  }
  for (let k = 0; k < 3; k++) {
    const x = 380 + k * 40;
    rect(g, x - 3, 150, 6, 50, '#c9a449');
    ell(g, x, 204, 12, 5, '#b8923c');
    ell(g, x, 148, 6, 4, '#e6c56b');
  }
  rect(g, 330, 90, 160, 40, '#3c2a1c');
  ell(g, 410, 82, 40, 10, '#c9a449');
  card(g, 250, 214, '£3 10s', { w: 52, h: 26 });
}

function chandler(g: G, r: () => number) {
  inside(g, r, { bed: '#9b8e74' });
  // Coils of rope, a ship's lantern, buoys, oilskins hung, a brass lamp.
  for (let k = 0; k < 4; k++) {
    const x = 50 + k * 60;
    for (let i = 0; i < 4; i++) ell(g, x, 196 - i * 6, 26 - i * 2, 10, i % 2 ? '#c8b07a' : '#b09a66');
  }
  rect(g, 300, 30, 46, 110, '#e3b51e');
  rect(g, 360, 30, 46, 110, '#e3b51e');
  poly(g, [300, 30, 346, 30, 352, 60, 294, 60], '#c99c14');
  ell(g, 450, 170, 28, 34, '#d33a2a');
  rect(g, 446, 120, 8, 20, '#555');
  rect(g, 420, 60, 40, 50, '#8a8a7a');
  ell(g, 440, 85, 12, 16, '#f3d27a');
  card(g, 300, 214, PRICES[Math.floor(r() * PRICES.length)]!);
}

function outfitter(g: G, r: () => number) {
  inside(g, r, { bed: '#4a4744' });
  // Dummies in jackets, shirts folded in stacks, ties on a stand, a hat.
  for (let k = 0; k < 3; k++) {
    const x = 70 + k * 170;
    const c = hsl(r() * 40 + 200, 0.15, 0.22 + r() * 0.15);
    ell(g, x, 40, 12, 14, '#d8cbb8');
    poly(g, [x - 40, 64, x + 40, 64, x + 34, 170, x - 34, 170], c);
    poly(g, [x - 10, 64, x + 10, 64, x, 110], '#f2f0ea');
    poly(g, [x - 3, 66, x + 3, 66, x + 4, 104, x - 4, 104], hsl(r() * 360, 0.5, 0.35));
    rect(g, x - 4, 170, 8, 34, '#333');
    rect(g, x - 18, 204, 36, 6, '#222');
  }
  for (let k = 0; k < 4; k++) {
    const x = 140 + k * 60 + (k > 1 ? 60 : 0);
    for (let i = 0; i < 4; i++) rect(g, x - 20, 204 - i * 9, 40, 8, hsl(r() * 60 + 180, 0.2, 0.75 + r() * 0.15));
  }
  ell(g, 470, 196, 22, 7, '#3b3027');
  ell(g, 470, 188, 13, 10, '#3b3027');
  card(g, 256, 214, '39/11', { w: 50, h: 26 });
}

function hairdresser(g: G, r: () => number) {
  inside(g, r, { back: '#3c3a36', bed: '#d8d4ca' });
  // A half curtain on a brass rail; above it a mirror and the drier's hood; a plant and a card.
  rect(g, 60, 30, 120, 70, '#8a9aa2');
  rect(g, 66, 36, 108, 58, '#b9c6cc');
  ell(g, 360, 64, 40, 30, '#d0cfc8');
  rect(g, 352, 90, 16, 40, '#888');
  // Gull Britannia: (look4, V-19) a cream net, gathered in soft folds, over the lower part only: a pale blue curtain
  // with even stripes across the whole window read from the street as boarding.
  rect(g, 0, 140, TW, 4, '#b8913c');
  g.fillStyle = 'rgba(232,226,210,0.9)';
  g.fillRect(0, 144, TW, TH - 144);
  g.lineWidth = 2;
  for (let x = 0; x < TW; x += 11) {
    g.strokeStyle = `rgba(175,165,145,${(0.25 + 0.35 * r()).toFixed(2)})`;
    g.beginPath();
    g.moveTo(x, 144);
    g.quadraticCurveTo(x + 3 * Math.sin(x * 0.7), 190, x + 2 * Math.sin(x), TH);
    g.stroke();
  }
  for (let x = 0; x < TW; x += 32) ell(g, x + 16, 168, 10, 7, 'rgba(190,180,160,0.55)');
  ell(g, 70, 190, 22, 20, '#2f6b33');
  rect(g, 58, 200, 24, 18, '#a0522d');
  card(g, 360, 212, 'SHAMPOO & SET 7/6', { w: 120, h: 24 });
}

function tobacconist(g: G, r: () => number, sweets: boolean) {
  inside(g, r, { bed: '#c7b896' });
  // Jars on stepped shelves, boxes and tins; the tobacconist's pipes in a rack.
  for (let s = 0; s < 3; s++) {
    const y = 50 + s * 52;
    rect(g, 0, y + 44, TW, 4, '#7d6448');
    for (let x = 18; x < TW - 10; x += 36) {
      rect(g, x - 13, y + 6, 26, 38, 'rgba(225,235,235,0.55)');
      rect(g, x - 11, y + 18, 22, 25, hsl(sweets ? r() * 360 : 25 + r() * 20, sweets ? 0.7 : 0.45, sweets ? 0.55 : 0.35));
      rect(g, x - 9, y, 18, 6, sweets ? '#cc3333' : '#3a3a3a');
    }
  }
  if (!sweets) {
    rect(g, 380, 200, 110, 14, '#6b4a2b');
    for (let k = 0; k < 6; k++) {
      const x = 390 + k * 17;
      rect(g, x, 180, 5, 22, '#4a2e17');
      ell(g, x + 2, 178, 6, 5, '#3a2210');
    }
    for (let x = 20; x < 360; x += 40) rect(g, x, 200, 34, 14, hsl(r() * 360, 0.35, 0.4));
  } else {
    for (let x = 20; x < TW; x += 30) rect(g, x, 202, 24, 12, hsl(r() * 360, 0.6, 0.55));
  }
  card(g, 256, 214, sweets ? '4d ¼lb' : PRICES[Math.floor(r() * PRICES.length)]!, { w: 48, h: 24 });
}

function woolShop(g: G, r: () => number) {
  inside(g, r, { bed: '#ddd3be' });
  // Pigeon-holes of skeins, a knitted jumper on a board, and the pattern card.
  for (let y = 20; y < 150; y += 32)
    for (let x = 10; x < 300; x += 32) {
      rect(g, x, y, 30, 30, '#5b4a37');
      const c = hsl(r() * 360, 0.5, 0.5 + r() * 0.15);
      ell(g, x + 15, y + 15, 12, 10, c);
      for (let k = -1; k <= 1; k++) line(g, x + 6, y + 15 + k * 4, x + 24, y + 13 + k * 4, 'rgba(0,0,0,0.25)', 1);
    }
  poly(g, [330, 40, 460, 40, 490, 70, 470, 80, 460, 70, 460, 170, 330, 170, 330, 70, 320, 80, 300, 70], hsl(r() * 360, 0.45, 0.5));
  for (let y = 50; y < 170; y += 8) line(g, 332, y, 458, y, 'rgba(0,0,0,0.12)', 1);
  rect(g, 340, 180, 70, 34, '#f4efe2');
  rect(g, 346, 186, 58, 22, hsl(r() * 360, 0.3, 0.6));
  for (let k = 0; k < 6; k++) ell(g, 40 + k * 42, 200, 16, 12, hsl(r() * 360, 0.5, 0.55));
  card(g, 460, 214, '1/3 oz', { w: 50, h: 24 });
}

function greengrocer(g: G, r: () => number, alt: boolean) {
  inside(g, r, { bed: '#3f6b2f', bedTop: 120 });
  // Crates tipped toward the glass on green baize: apples, oranges, cabbages, carrots; prices on sticks.
  const fruit = alt ? [['#c4351e', 9], ['#e8902a', 10], ['#5c8f2a', 14], ['#e2c93a', 9]] : [['#e8902a', 10], ['#6e9f30', 14], ['#c4351e', 9], ['#d96b2a', 6]];
  for (let row = 0; row < 2; row++)
    for (let k = 0; k < 4; k++) {
      const x = 10 + k * 126;
      const y = 120 + row * 52;
      rect(g, x, y, 118, 48, '#8c6a3e');
      rect(g, x, y, 118, 4, '#a98552');
      const [c, s] = fruit[(k + row * 2) % 4]! as [string, number];
      for (let i = 0; i < 24; i++) ell(g, x + 8 + r() * 102, y + 10 + r() * 30, s, s * 0.9, c);
      for (let i = 0; i < 6; i++) ell(g, x + 8 + r() * 102, y + 10 + r() * 30, s * 0.4, s * 0.3, 'rgba(255,255,255,0.25)');
    }
  for (let k = 0; k < 3; k++) card(g, 80 + k * 170, 118, PRICES[Math.floor(r() * PRICES.length)]!, { w: 40, h: 22 });
  // Bananas hung from the rail.
  for (let x = 40; x < TW; x += 110) for (let i = 0; i < 5; i++) ell(g, x + i * 6, 70, 4, 18, '#e3c73a', 0.3);
}

function fishmonger(g: G, r: () => number) {
  inside(g, r, { back: '#c8cdc6', bed: '#e9ece8', bedTop: 132 });
  for (let y = 0; y < 132; y += 16) for (let x = 0; x < TW; x += 16) rect(g, x, y, 15, 15, 'rgba(240,244,240,0.35)');
  // The open slab, tilted: fish in rows on ice, lemons, a crab, parsley.
  poly(g, [0, 132, TW, 132, TW, TH, 0, TH], '#dfe6e8');
  for (let row = 0; row < 4; row++)
    for (let x = 20 + (row % 2) * 20; x < TW - 30; x += 46) {
      const y = 146 + row * 28;
      ell(g, x, y, 20, 7, hsl(200, 0.1, 0.62 + r() * 0.15), -0.15);
      poly(g, [x + 18, y, x + 28, y - 6, x + 28, y + 6], hsl(200, 0.1, 0.5));
      ell(g, x - 14, y - 1, 2, 2, '#222');
    }
  ell(g, 430, 150, 26, 16, '#c8502a');
  for (let k = 0; k < 4; k++) ell(g, 60 + k * 120, 238, 8, 6, '#e8d23a');
  for (let k = 0; k < 6; k++) ell(g, 30 + k * 90, 132, 10, 5, '#2f7a2a');
  card(g, 256, 128, 'COD 2/2 lb', { w: 70, h: 22 });
}

function bookseller(g: G, r: () => number) {
  inside(g, r, { bed: '#3d2b20' });
  // Shelves of spines behind, books stood open on easels at the glass.
  for (let s = 0; s < 3; s++) {
    const y = 24 + s * 44;
    rect(g, 0, y + 40, TW, 4, '#5d4330');
    for (let x = 4; x < TW; ) {
      const w = 6 + r() * 8;
      rect(g, x, y + 8 + r() * 8, w, 32, hsl(r() * 360, 0.35, 0.2 + r() * 0.25));
      x += w + 1;
    }
  }
  for (let k = 0; k < 5; k++) {
    const x = 50 + k * 100;
    poly(g, [x - 34, 160, x, 166, x + 34, 160, x + 34, 208, x, 214, x - 34, 208], '#efe8d6');
    line(g, x, 166, x, 214, '#999', 1);
    rect(g, x - 28, 170, 22, 3, '#888');
    rect(g, x + 6, 170, 22, 3, '#888');
    if (k % 2) rect(g, x - 28, 180, 56, 26, hsl(r() * 360, 0.45, 0.4));
  }
  card(g, 470, 214, '3/6', { w: 40, h: 22 });
}

function postOffice(g: G, r: () => number) {
  inside(g, r, { back: '#2a2a2c', bed: '#c8bfa8' });
  // The counter's grille behind; parcels, postal orders and stationery in the window; a red pillar of a box.
  rect(g, 0, 70, TW, 50, '#4b3b2c');
  for (let x = 0; x < TW; x += 12) line(g, x, 20, x, 70, '#7c7f80', 2);
  for (let k = 0; k < 5; k++) {
    const x = 30 + k * 64;
    const h = 24 + r() * 30;
    rect(g, x, 214 - h, 50, h, '#b9966a');
    line(g, x + 25, 214 - h, x + 25, 214, '#5a3e22', 2);
    line(g, x, 214 - h / 2, x + 50, 214 - h / 2, '#5a3e22', 2);
  }
  for (let k = 0; k < 6; k++) rect(g, 30 + k * 40, 128 + (k % 2) * 4, 32, 22, '#f1ede0');
  rect(g, 400, 120, 60, 94, '#b3201a');
  rect(g, 400, 116, 60, 8, '#8c1712');
  rect(g, 414, 150, 32, 4, '#111');
  card(g, 300, 212, '4d', { w: 34, h: 24 });
}

function bootmaker(g: G, r: () => number) {
  inside(g, r, { bed: '#4f3b2c' });
  // Shoes on stepped stands, a boot or two, a tin of polish.
  for (let s = 0; s < 3; s++) {
    const y = 96 + s * 42;
    rect(g, 0, y + 30, TW, 10, '#6b5240');
    for (let x = 30 + s * 12; x < TW - 20; x += 58) {
      const c = r() < 0.6 ? '#2a1a12' : hsl(25, 0.5, 0.3 + r() * 0.15);
      poly(g, [x - 22, y + 30, x + 22, y + 30, x + 24, y + 22, x + 4, y + 18, x - 10, y + 8, x - 22, y + 10], c);
      ell(g, x - 6, y + 14, 4, 2, 'rgba(255,255,255,0.3)');
    }
  }
  for (let k = 0; k < 2; k++) rect(g, 440 + k * 30, 120, 18, 86, '#1e1410');
  card(g, 256, 214, '49/11', { w: 50, h: 24 });
}

function jeweller(g: G, r: () => number) {
  inside(g, r, { back: '#17171b', bed: '#1f2d52' });
  // Trays of rings and watches on dark velvet, a clock, a silver tea set.
  for (let k = 0; k < 4; k++) {
    const x = 20 + k * 124;
    rect(g, x, 160, 110, 50, '#22356a');
    for (let i = 0; i < 12; i++) ell(g, x + 12 + (i % 6) * 18, 172 + Math.floor(i / 6) * 20, 5, 5, i % 3 ? '#e4c35a' : '#d8dde2');
  }
  rect(g, 220, 70, 70, 80, '#3b2a1e');
  ell(g, 255, 100, 24, 24, '#efe6cc');
  for (let k = 0; k < 3; k++) ell(g, 380 + k * 34, 130, 14, 18, '#c9ccd0');
  card(g, 460, 214, '£4 4s', { w: 48, h: 22 });
}

function radio(g: G, r: () => number) {
  inside(g, r, { bed: '#b0a48a' });
  // Wireless sets and televisions in their cabinets, one with the test card's grey.
  for (let k = 0; k < 3; k++) {
    const x = 20 + k * 160;
    rect(g, x, 90, 140, 110, '#5a3c24');
    rect(g, x + 10, 100, 100, 80, k === 1 ? '#8e9397' : '#30353a');
    ell(g, x + 60, 140, 40, 30, 'rgba(255,255,255,0.08)');
    for (let i = 0; i < 3; i++) ell(g, x + 125, 115 + i * 22, 6, 6, '#c9a449');
  }
  for (let k = 0; k < 4; k++) {
    const x = 30 + k * 120;
    rect(g, x, 30, 90, 46, '#7a5634');
    rect(g, x + 6, 36, 50, 34, '#c9b48a');
    for (let i = 0; i < 6; i++) line(g, x + 8, 40 + i * 5, x + 54, 40 + i * 5, '#8a7348', 1);
  }
  card(g, 256, 214, '62 gns', { w: 52, h: 24 });
}

// Gull Britannia: (trades) the record's own trades. What each window held is not known: the ordinary display of its trade.

function launderette(g: G, r: () => number) {
  inside(g, r, { back: '#8f9a9c', bed: '#b8b2a4', bedTop: 226 });
  // White machines in a row with their round doors, a shelf of packets over them, a bench before them and a basket.
  rect(g, 0, 40, TW, 5, '#d8dad6');
  for (let x = 14; x < TW - 20; x += 24 + r() * 10) rect(g, x, 40 - 20 - r() * 6, 16, 22, hsl(r() * 360, 0.5, 0.55));
  for (let k = 0; k < 6; k++) {
    const x = 8 + k * 84;
    rect(g, x, 70, 78, 140, '#eceeeb');
    rect(g, x, 70, 78, 22, '#c3c9ca');
    rect(g, x + 74, 70, 4, 140, '#a9afaf');
    ell(g, x + 14, 81, 5, 5, '#3b4246');
    rect(g, x + 28, 77, 40, 8, '#59636a');
    ell(g, x + 38, 146, 28, 28, '#9aa1a4');
    ell(g, x + 38, 146, 22, 22, '#27323a');
    ell(g, x + 38, 154, 17, 12, hsl(r() * 360, 0.25, 0.6));
    ell(g, x + 30, 136, 7, 5, 'rgba(255,255,255,0.35)');
  }
  rect(g, 40, 206, 300, 9, '#7a5a38');
  for (const x of [56, 184, 316]) rect(g, x, 214, 8, 26, '#5b4128');
  poly(g, [380, 200, 460, 200, 448, 240, 392, 240], '#b98f52');
  ell(g, 420, 198, 38, 9, '#e9e6df');
  card(g, 484, 222, '2/6', { w: 44, h: 28 });
}

function newspaperOffice(g: G, r: () => number) {
  inside(g, r, { back: '#2b2824', bed: '#b7a888' });
  // The week's paper pinned open sheet by sheet on a board, a desk with a typewriter behind, and copies in a pile.
  rect(g, 14, 24, TW - 28, 130, '#6e5a40');
  for (let k = 0; k < 6; k++) {
    const x = 24 + k * 79;
    rect(g, x, 32, 70, 112, '#e9e4d4');
    rect(g, x + 5, 38, 60, 9, '#2a2826');
    for (let c = 0; c < 3; c++) for (let y = 54; y < 138; y += 5) if (!(c === k % 3 && y < 92)) rect(g, x + 5 + c * 21, y, 17, 2, '#8d887b');
    rect(g, x + 5 + (k % 3) * 21, 54, 17, 32, '#6d6a63');
  }
  for (let k = 0; k < 4; k++) {
    const x = 30 + k * 62;
    for (let i = 0; i < 7; i++) rect(g, x + (i % 2), 214 - i * 5, 50, 4, i % 2 ? '#d9d3c1' : '#efeadc');
  }
  poly(g, [330, 176, 430, 176, 444, 214, 316, 214], '#23262a');
  rect(g, 340, 160, 80, 18, '#30343a');
  rect(g, 352, 142, 56, 22, '#f1ede0');
  for (let row = 0; row < 3; row++) for (let x = 334 - row * 3; x < 428 + row * 3; x += 10) ell(g, x, 186 + row * 9, 3, 2.5, '#d9d5c8');
  card(g, 480, 214, '4d', { w: 36, h: 26 });
}

function chinaShop(g: G, r: () => number) {
  inside(g, r, { back: '#33302c', bed: '#d9cfb8' });
  // Plates stood along two shelves, cups on hooks under them, and teapots, jugs and bowls on the bed.
  for (let s = 0; s < 2; s++) {
    const y = 74 + s * 62;
    rect(g, 0, y, TW, 5, '#cbbd9f');
    for (let x = 24; x < TW; x += 46) {
      const c = s ? hsl(212, 0.55, 0.42) : hsl(r() * 360, 0.4, 0.5);
      ell(g, x, y - 21, 20, 20, '#f2f0ea');
      ell(g, x, y - 21, 16, 16, c);
      ell(g, x, y - 21, 12, 12, '#f2f0ea');
      ell(g, x, y - 21, 5, 5, c);
      rect(g, x + 13, y + 9, 13, 11, '#e9e6dd');
    }
  }
  for (let k = 0; k < 6; k++) {
    const x = 44 + k * 78;
    const c = ['#7a3a22', '#e8e4d8', '#3d5f8f', '#e8d9a8', '#4a7058', '#f0ece2'][k]!;
    if (k % 2 === 0) {
      ell(g, x, 196, 25, 19, c);
      poly(g, [x + 20, 200, x + 40, 180, x + 43, 185, x + 24, 208], c);
      ell(g, x, 178, 10, 4, c);
      ell(g, x, 172, 4, 4, c);
    } else {
      poly(g, [x - 17, 166, x + 17, 166, x + 20, 214, x - 20, 214], c);
      rect(g, x - 18, 176, 37, 5, 'rgba(40,60,120,0.45)');
    }
    ell(g, x - 8, 190, 5, 8, 'rgba(255,255,255,0.3)');
  }
  card(g, 484, 214, '12/6', { w: 44, h: 24 });
}

function varietyStore(g: G, r: () => number) {
  inside(g, r, { back: '#4a423a', bed: '#e4d9bf', bedTop: 200 });
  // Every sort of thing in ranks: pans hung up, beach balls, buckets and spades, tumblers, toys, tea towels and tins.
  rect(g, 0, 26, TW, 4, '#9b9b98');
  for (let x = 24; x < TW; x += 42) {
    line(g, x, 28, x, 44, '#777', 2);
    if (r() < 0.5) {
      ell(g, x, 58, 15, 15, '#c2c6c8');
      ell(g, x, 58, 11, 11, '#8f9699');
    } else rect(g, x - 13, 44, 26, 34, hsl(r() * 360, 0.5, 0.62));
  }
  for (let s = 0; s < 2; s++) {
    const y = 128 + s * 46;
    rect(g, 0, y, TW, 5, '#b3a183');
    for (let x = 18; x < TW - 8; x += 26) {
      const c = hsl(r() * 360, 0.62, 0.52);
      const q = (Math.floor(x / 78) + s) % 3;
      if (q === 0) {
        poly(g, [x - 11, y - 24, x + 11, y - 24, x + 8, y, x - 8, y], c);
        ell(g, x, y - 24, 11, 3, 'rgba(0,0,0,0.35)');
      } else if (q === 1) {
        ell(g, x, y - 12, 12, 12, c);
        ell(g, x, y - 12, 4, 12, '#f3efe2');
      } else {
        rect(g, x - 9, y - 26, 18, 26, c);
        rect(g, x - 9, y - 18, 18, 8, '#f3efe2');
      }
    }
  }
  for (let x = 10; x < TW - 40; x += 62) {
    rect(g, x, 204, 54, 26, hsl(r() * 360, 0.45, 0.5));
    for (let k = 0; k < 6; k++) ell(g, x + 6 + k * 9, 204, 5, 5, hsl(r() * 360, 0.6, 0.6));
  }
  for (let k = 0; k < 4; k++) card(g, 72 + k * 124, 202, ['6d', '1/-', '2/6', '11d'][k]!, { w: 38, h: 22, ink: '#a3261b' });
}

function motorEngineers(g: G, r: () => number) {
  inside(g, r, { back: '#74787a', bed: '#8f8d86' });
  // Tyres in a stack and hung in a row, oil cans in a pyramid, a battery, a lamp and plugs on a board. No maker's name.
  for (let k = 0; k < 4; k++) {
    const x = 50 + k * 66;
    ell(g, x, 66, 32, 36, '#15161a');
    ell(g, x, 66, 18, 21, '#74787a');
    ell(g, x, 66, 27, 31, 'rgba(120,120,125,0.18)');
  }
  for (let i = 0; i < 5; i++) {
    ell(g, 66, 210 - i * 17, 44, 12, '#1a1b1f');
    ell(g, 66, 206 - i * 17, 40, 8, '#2c2e33');
  }
  ell(g, 66, 138, 20, 5, '#08090a');
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {
    const x = 176 + row * 17 + i * 34;
    const y = 214 - (row + 1) * 32;
    rect(g, x - 14, y, 28, 30, row % 2 ? '#9c2a1e' : '#2f5a3c');
    rect(g, x - 14, y + 9, 28, 9, '#e5dcc0');
    rect(g, x - 14, y, 28, 3, '#b9bcbd');
  }
  rect(g, 330, 24, 160, 92, '#7d6a4c');
  for (let i = 0; i < 24; i++) {
    const x = 344 + (i % 8) * 19;
    const y = 34 + Math.floor(i / 8) * 28;
    rect(g, x, y, 6, 12, '#eceae2');
    rect(g, x + 1, y + 12, 4, 8, '#83878a');
  }
  rect(g, 330, 172, 70, 42, '#1b1c1f');
  rect(g, 330, 166, 70, 8, '#8a3a2a');
  for (const x of [342, 384]) rect(g, x, 158, 8, 9, '#a9acad');
  ell(g, 446, 184, 28, 28, '#c6cacb');
  ell(g, 446, 184, 23, 23, '#eef0ea');
  for (let k = -2; k <= 2; k++) line(g, 446 + k * 8, 164, 446 + k * 8, 204, 'rgba(120,130,135,0.5)', 1);
  card(g, 300, 214, '£3 15s', { w: 48, h: 24 });
}

function privateHotel(g: G, r: () => number) {
  inside(g, r, { back: '#4b3f34', bed: '#e8e0d0' });
  // A dining room behind its nets: lamps, the curtains drawn back at each side, and a plant on the sill.
  for (const x of [130, 256, 382]) {
    poly(g, [x - 14, 46, x + 14, 46, x + 20, 70, x - 20, 70], '#f0d9a0');
    rect(g, x - 2, 26, 4, 20, '#7a6a4c');
  }
  g.fillStyle = 'rgba(236,231,219,0.86)';
  g.fillRect(0, 84, TW, TH - 84);
  g.lineWidth = 2;
  for (let x = 0; x < TW; x += 10) {
    g.strokeStyle = `rgba(176,167,148,${(0.2 + 0.3 * r()).toFixed(2)})`;
    g.beginPath();
    g.moveTo(x, 84);
    g.quadraticCurveTo(x + 3 * Math.sin(x * 0.6), 170, x + 2 * Math.sin(x), TH);
    g.stroke();
  }
  rect(g, 0, 80, TW, 4, '#b8913c');
  for (const s of [0, 1]) {
    const x = (d: number) => (s ? TW - d : d);
    poly(g, [x(0), 0, x(84), 0, x(60), 110, x(26), 170, x(34), TH, x(0), TH], '#7c3b35');
    for (let d = 10; d < 60; d += 14) line(g, x(d), 0, x(d * 0.55), 170, 'rgba(0,0,0,0.22)', 3);
    rect(g, s ? TW - 40 : 8, 164, 32, 7, '#c9a449');
  }
  ell(g, 256, 196, 26, 20, '#3d6b36');
  rect(g, 240, 206, 32, 22, '#a0522d');
}

function travelAgent(g: G, r: () => number) {
  inside(g, r, { back: '#33424c', bed: '#d3c8ae' });
  // Bills of places on the back wall (a sea, a mountain, a train, a ship: no names), a model steamer and a rack of leaflets.
  for (let k = 0; k < 5; k++) {
    const x = 16 + k * 98;
    rect(g, x, 20, 84, 116, '#f0eadb');
    rect(g, x + 5, 25, 74, 88, ['#6fa9c9', '#9cc3d6', '#e6b45a', '#5f93b5', '#d98a5a'][k]!);
    rect(g, x + 14, 119, 56, 9, ['#a3261b', '#1f4f8f', '#21502f', '#7a1e1e', '#1d2b45'][k]!);
    if (k === 0) {
      rect(g, x + 5, 78, 74, 35, '#2f6f95');
      poly(g, [x + 36, 78, x + 36, 42, x + 60, 74], '#f7f4ea');
    } else if (k === 1) {
      poly(g, [x + 5, 113, x + 36, 48, x + 62, 90, x + 79, 74, x + 79, 113], '#5b6f63');
      poly(g, [x + 28, 64, x + 36, 48, x + 45, 62], '#ffffff');
    } else if (k === 2) {
      rect(g, x + 14, 66, 65, 30, '#2f5a3c');
      for (let i = 0; i < 3; i++) rect(g, x + 22 + i * 18, 72, 12, 10, '#f2ead0');
      rect(g, x + 5, 98, 74, 5, '#5a4a3a');
    } else if (k === 3) {
      rect(g, x + 5, 92, 74, 21, '#27567a');
      poly(g, [x + 12, 80, x + 74, 80, x + 66, 94, x + 20, 94], '#22262c');
      rect(g, x + 26, 70, 32, 10, '#f7f4ea');
      rect(g, x + 38, 54, 9, 16, '#c23a22');
    } else {
      ell(g, x + 56, 46, 13, 13, '#f7e7a0');
      rect(g, x + 5, 92, 74, 21, '#e4cf9a');
      line(g, x + 26, 100, x + 32, 56, '#5a3e22', 4);
      for (let i = 0; i < 5; i++) ell(g, x + 32 + Math.cos(i * 1.25) * 10, 56 + Math.sin(i * 1.25) * 6, 11, 4, '#2f6b33', i * 1.25);
    }
  }
  poly(g, [110, 190, 300, 190, 284, 214, 124, 214], '#23262c');
  rect(g, 110, 188, 190, 4, '#e9e4d6');
  rect(g, 146, 172, 118, 16, '#f0ece0');
  for (let i = 0; i < 2; i++) rect(g, 180 + i * 34, 150, 13, 22, '#c9a03a');
  for (let k = 0; k < 6; k++) for (let i = 0; i < 2; i++) rect(g, 330 + k * 28, 158 + i * 28, 22, 24, hsl(r() * 360, 0.5, 0.58));
  card(g, 60, 214, '39 gns', { w: 56, h: 26 });
}

/** A shop shut: its holland blind down behind the glass to a hand above the sill, with a cord and a dark bed. */
function shut(g: G, r: () => number) {
  inside(g, r, { bed: '#4a4238' });
  rect(g, 0, 0, TW, 204, '#c9bb96');
  for (let i = 0; i < 90; i++) rect(g, r() * TW, r() * 200, 1 + r() * 3, 20 + r() * 60, r() < 0.5 ? 'rgba(255,250,225,0.12)' : 'rgba(90,75,45,0.08)');
  for (const x of [150, 330]) line(g, x, 0, x + 3, 200, 'rgba(90,75,45,0.18)', 5);
  rect(g, 0, 196, TW, 9, '#a08f68');
  line(g, 256, 204, 256, 226, '#efe6cc', 2);
  ell(g, 256, 230, 5, 6, '#8a6a3a');
}

/** Obscured glass: a bank's etched panes, a bar's. */
function veiled(g: G, r: () => number, etched: boolean) {
  const grad = g.createLinearGradient(0, 0, 0, TH);
  grad.addColorStop(0, '#b9bdb8');
  grad.addColorStop(1, '#d2d4cf');
  g.fillStyle = grad;
  g.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 1400; i++) rect(g, r() * TW, r() * TH, 2, 2, r() < 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(120,125,120,0.2)');
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.lineWidth = 3;
  g.strokeRect(20, 20, TW - 40, TH - 40);
  if (etched) {
    g.strokeRect(36, 36, TW - 72, TH - 72);
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.arc(k % 2 ? TW - 36 : 36, k < 2 ? 36 : TH - 36, 24, 0, Math.PI * 2);
      g.stroke();
    }
  } else {
    for (let x = 60; x < TW; x += 80) {
      g.beginPath();
      g.arc(x, TH / 2, 26, 0, Math.PI * 2);
      g.stroke();
    }
  }
}

const PAINT: Record<string, (g: G, r: () => number) => void> = {
  BAKER: (g, r) => baker(g, r, false),
  BUTCHER: (g, r) => butcher(g, r, false),
  GROCER: (g, r) => grocer(g, r, false),
  CHEMIST: (g, r) => chemist(g, r, false),
  IRONMONGER: ironmonger,
  DRAPER: draper,
  NEWSAGENT: (g, r) => newsagent(g, r, false),
  'FISH AND CHIPS': fishAndChips,
  'TEA ROOMS': (g, r) => teaRooms(g, r, false),
  ANTIQUES: antiques,
  CHANDLER: chandler,
  OUTFITTER: outfitter,
  HAIRDRESSER: hairdresser,
  TOBACCONIST: (g, r) => tobacconist(g, r, false),
  'WOOL SHOP': woolShop,
  CAFE: (g, r) => teaRooms(g, r, true),
  GREENGROCER: (g, r) => greengrocer(g, r, false),
  FISHMONGER: fishmonger,
  BOOKSELLER: bookseller,
  CONFECTIONER: (g, r) => tobacconist(g, r, true),
  'POST OFFICE': postOffice,
  BOOTMAKER: bootmaker,
  JEWELLER: jeweller,
  'RADIO AND TELEVISION': radio,
  BANK: (g, r) => veiled(g, r, true),
  LAUNDERETTE: launderette,
  'NEWSPAPER OFFICE': newspaperOffice,
  'CHINA SHOP': chinaShop,
  'VARIETY STORE': varietyStore,
  'MOTOR ENGINEERS': motorEngineers,
  'PRIVATE HOTEL': privateHotel,
  'TRAVEL AGENT': travelAgent,
};
const EXTRA_PAINT: Record<number, (g: G, r: () => number) => void> = {
  [GOODS_EXTRA.grocerThin]: (g, r) => grocer(g, r, true),
  [GOODS_EXTRA.bakerAlt]: (g, r) => baker(g, r, true),
  [GOODS_EXTRA.greengrocerAlt]: (g, r) => greengrocer(g, r, true),
  [GOODS_EXTRA.newsAlt]: (g, r) => newsagent(g, r, true),
  [GOODS_EXTRA.butcherAlt]: (g, r) => butcher(g, r, true),
  [GOODS_EXTRA.chemistAlt]: (g, r) => chemist(g, r, true),
  [GOODS_EXTRA.veiled]: (g, r) => veiled(g, r, false),
};

/** Paint tile `k` at the canvas's origin (TW × TH). */
export function paintTile(g: G, k: number): void {
  const r = rng(1967 + k * 7919);
  g.save();
  g.beginPath();
  g.rect(0, 0, TW, TH);
  g.clip();
  // Gull Britannia: (trades) the tiles after the first two kinds are the record's trades', then the blind.
  const i = k < GOODS_DEALT ? k : k >= GOODS_NAMED ? k - GOODS_NAMED + GOODS_DEALT : -1;
  const word = TRADE_LIST[i]?.word;
  const p = word ? PAINT[word] : i === TRADE_LIST.length ? shut : EXTRA_PAINT[k];
  if (p) p(g, r);
  else veiled(g, r, false);
  g.restore();
}

/** The goods atlas (null without a document: the tests). `scale` 0.5 on the low preset: half the pixels, the same goods. */
export function goodsAtlas(scale = 1): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = GOODS_COLS * TW * scale;
  c.height = GOODS_ROWS * TH * scale;
  const g = c.getContext('2d');
  if (!g) return null;
  g.scale(scale, scale);
  for (let k = 0; k < GOODS_COLS * GOODS_ROWS; k++) {
    g.save();
    g.translate((k % GOODS_COLS) * TW, Math.floor(k / GOODS_COLS) * TH);
    paintTile(g, k);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  return tex;
}
