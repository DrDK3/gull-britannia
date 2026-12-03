import type { Face, FaceLine } from './texts';

/**
 * Gull Britannia: the dressing's one texture. Every face (texts.ts) is painted once, at load, into its own slot of a
 * 2048 px wide canvas, at the face's own pixel density. Packing and line layout are pure (tested); painting needs a
 * DOM canvas. Plain period letterforms from the system's fonts (the same stacks as the landmarks' lettering): nothing
 * is downloaded.
 */

export const ATLAS_W = 2048;
/** The tallest atlas allowed (one texture, 2048 × 2048 at most: 16 MB on the GPU, 21 with its mipmaps). */
export const ATLAS_MAX_H = 2048;

export interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
}

const DEFAULT_PPM = 200;

/** A face's size on the atlas (px). */
export function slotSize(f: Face): { w: number; h: number } {
  const ppm = f.ppm ?? DEFAULT_PPM;
  return { w: Math.min(ATLAS_W, Math.max(8, Math.ceil(f.w * ppm))), h: Math.max(8, Math.ceil(f.h * ppm)) };
}

/** Shelf packing, tallest first: each face's slot and the canvas height (a power of two). */
export function packAtlas(faces: readonly Face[]): { slots: Map<string, Slot>; height: number } {
  const order = [...faces].sort((a, b) => slotSize(b).h - slotSize(a).h || a.id.localeCompare(b.id));
  const slots = new Map<string, Slot>();
  let x = 0;
  let y = 0;
  let row = 0;
  for (const f of order) {
    const s = slotSize(f);
    if (x + s.w > ATLAS_W) {
      x = 0;
      y += row + 4;
      row = 0;
    }
    slots.set(f.id, { x, y, w: s.w, h: s.h });
    x += s.w + 4;
    row = Math.max(row, s.h);
  }
  let height = 64;
  while (height < y + row) height *= 2;
  return { slots, height };
}

/** The share of the face's height kept clear by its style (a heading band, a frame, an emblem's place). */
export function insets(f: Face): { top: number; bottom: number; left: number; right: number } {
  switch (f.style) {
    case 'banner':
      return f.w > f.h ? { top: 0.12, bottom: 0.12, left: Math.min(0.2, (f.h * 1.1) / f.w), right: Math.min(0.2, (f.h * 1.1) / f.w) } : { top: 0.22, bottom: 0.05, left: 0.08, right: 0.08 };
    case 'flag':
      return { top: 0, bottom: 0, left: 0, right: 0 };
    case 'chalk':
      return { top: 0.09, bottom: 0.09, left: 0.1, right: 0.1 };
    case 'enamel':
      return { top: 0.14, bottom: 0.14, left: 0.06, right: 0.06 };
    case 'paint':
      return { top: 0.02, bottom: 0.02, left: 0.02, right: 0.02 };
    case 'order':
      return { top: 0.04, bottom: 0.05, left: 0.06, right: 0.05 };
    default:
      return { top: 0.08, bottom: 0.08, left: 0.06, right: 0.06 };
  }
}

/** Where each line sits on the face (px in its slot): the lines share the usable height in proportion to their sizes. */
export function layoutLines(f: Face, slot: { w: number; h: number }): { line: FaceLine; y: number; lh: number; px: number; x0: number; x1: number }[] {
  const ins = insets(f);
  const total = f.lines.reduce((a, l) => a + l.size, 0) || 1;
  const usable = slot.h * (1 - ins.top - ins.bottom);
  let cy = slot.h * ins.top;
  return f.lines.map((line) => {
    const lh = (usable * line.size) / total;
    const out = { line, y: cy + lh / 2, lh, px: Math.max(6, Math.floor(lh * 0.8)), x0: slot.w * ins.left, x1: slot.w * (1 - ins.right) };
    cy += lh;
    return out;
  });
}

const FONTS: Record<NonNullable<FaceLine['font']>, string> = {
  sans: '"Gill Sans", "Gill Sans MT", Calibri, "Trebuchet MS", "DejaVu Sans", sans-serif',
  serif: 'Georgia, "Times New Roman", "DejaVu Serif", serif',
  slab: 'Rockwell, "Roboto Slab", "Courier New", "DejaVu Serif", Georgia, serif',
  hand: '"Segoe Print", "Bradley Hand", "Comic Neue", "URW Chancery L", Georgia, serif',
  condensed: '"Arial Narrow", "Liberation Sans Narrow", "Roboto Condensed", "DejaVu Sans Condensed", Impact, sans-serif',
};

/** Colours of the styles (sRGB). The garrison's red and brass are palette.ts's facing and brass. */
export const INK = {
  red: '#a3261b',
  redDark: '#7d1a12',
  gold: '#e8c25a',
  brass: '#d8b44a',
  pip: '#1f8f8a',
  cream: '#f1ead8',
  paper: '#f1eee4',
  black: '#1b1b1b',
  board: '#1d1f22',
  boardText: '#f2f0e8',
  parish: '#2c4a35',
  parishText: '#efe6c8',
  slate: '#25292a',
  chalk: '#efefe6',
  frame: '#6e5236',
};

/** The garrison's lozenge: a brass diamond with a teal pip (palette.ts: "Kommandatura Dartmouth"). */
function lozenge(g: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  g.save();
  g.beginPath();
  g.moveTo(cx, cy - r);
  g.lineTo(cx + r * 0.72, cy);
  g.lineTo(cx, cy + r);
  g.lineTo(cx - r * 0.72, cy);
  g.closePath();
  g.fillStyle = INK.brass;
  g.fill();
  g.lineWidth = Math.max(1, r * 0.1);
  g.strokeStyle = '#8a6a1e';
  g.stroke();
  g.beginPath();
  g.moveTo(cx, cy - r * 0.62);
  g.lineTo(cx + r * 0.45, cy);
  g.lineTo(cx, cy + r * 0.62);
  g.lineTo(cx - r * 0.45, cy);
  g.closePath();
  g.lineWidth = Math.max(1, r * 0.05);
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, r * 0.2, 0, Math.PI * 2);
  g.fillStyle = INK.pip;
  g.fill();
  g.restore();
}

/** A herring gull in profile, standing, a ring on its leg (the Kommandatura's description: "the ringed one"). */
function gull(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, ink: string): void {
  g.save();
  g.translate(cx, cy);
  g.scale(s, s);
  g.fillStyle = ink;
  g.strokeStyle = ink;
  // Body, tail and folded wing.
  g.beginPath();
  g.ellipse(0, 0, 0.42, 0.2, -0.15, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(0.3, -0.05);
  g.lineTo(0.62, 0.04);
  g.lineTo(0.3, 0.1);
  g.fill();
  // Neck and head.
  g.beginPath();
  g.ellipse(-0.34, -0.22, 0.1, 0.16, 0.4, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(-0.42, -0.36, 0.12, 0, Math.PI * 2);
  g.fill();
  // The bill.
  g.beginPath();
  g.moveTo(-0.5, -0.38);
  g.lineTo(-0.72, -0.33);
  g.lineTo(-0.52, -0.3);
  g.fill();
  // Legs, and the ring.
  g.lineWidth = 0.035;
  g.beginPath();
  g.moveTo(-0.05, 0.15);
  g.lineTo(-0.08, 0.48);
  g.moveTo(0.08, 0.15);
  g.lineTo(0.1, 0.48);
  g.moveTo(-0.16, 0.48);
  g.lineTo(0.0, 0.48);
  g.moveTo(0.02, 0.48);
  g.lineTo(0.18, 0.48);
  g.stroke();
  g.fillRect(0.045, 0.3, 0.1, 0.07);
  // The eye, picked out.
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(-0.45, -0.39, 0.025, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Paint one face into its slot. */
export function paintFace(g: CanvasRenderingContext2D, f: Face, slot: Slot): void {
  const { w, h } = slot;
  g.save();
  g.beginPath();
  g.rect(slot.x, slot.y, w, h);
  g.clip();
  g.translate(slot.x, slot.y);
  let fg = f.fg ?? INK.black;
  const k = Math.max(2, Math.round(Math.min(w, h) * 0.03));
  switch (f.style) {
    case 'order':
      g.fillStyle = INK.cream;
      g.fillRect(0, 0, w, h);
      fg = INK.black;
      break;
    case 'banner':
    case 'flag':
      g.fillStyle = INK.red;
      g.fillRect(0, 0, w, h);
      if (f.style === 'banner') {
        // A gold border, a darker hem.
        g.fillStyle = INK.redDark;
        g.fillRect(0, 0, w, h * 0.04);
        g.fillRect(0, h * 0.96, w, h * 0.04);
        g.strokeStyle = INK.gold;
        g.lineWidth = Math.max(2, Math.min(w, h) * 0.025);
        const m = Math.min(w, h) * 0.07;
        g.strokeRect(m, m, w - 2 * m, h - 2 * m);
      }
      fg = INK.gold;
      break;
    case 'card':
      g.fillStyle = '#f6f3ea';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = INK.red;
      g.lineWidth = k * 1.5;
      g.strokeRect(k, k, w - 2 * k, h - 2 * k);
      fg = INK.red;
      break;
    case 'checkpoint': {
      g.fillStyle = '#f5f2ea';
      g.fillRect(0, 0, w, h);
      // Red and white diagonal stripes round the edge.
      const b = Math.max(4, Math.round(h * 0.09));
      g.save();
      g.beginPath();
      g.rect(0, 0, w, h);
      g.rect(b, b, w - 2 * b, h - 2 * b);
      g.clip('evenodd');
      g.fillStyle = INK.red;
      for (let x = -h; x < w + h; x += b * 2) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + b, 0);
        g.lineTo(x + b + h, h);
        g.lineTo(x + h, h);
        g.fill();
      }
      g.restore();
      fg = INK.redDark;
      break;
    }
    case 'borough':
      g.fillStyle = INK.board;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = INK.boardText;
      g.lineWidth = Math.max(1.5, h * 0.02);
      g.strokeRect(k, k, w - 2 * k, h - 2 * k);
      fg = INK.boardText;
      break;
    case 'notice':
      g.fillStyle = INK.paper;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = INK.black;
      g.lineWidth = Math.max(1.5, h * 0.015);
      g.strokeRect(k, k, w - 2 * k, h - 2 * k);
      fg = INK.black;
      break;
    case 'parish':
      g.fillStyle = INK.parish;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = INK.parishText;
      g.lineWidth = Math.max(1.5, h * 0.012);
      g.strokeRect(k, k, w - 2 * k, h - 2 * k);
      fg = INK.parishText;
      break;
    case 'chalk':
      g.fillStyle = INK.frame;
      g.fillRect(0, 0, w, h);
      g.fillStyle = INK.slate;
      g.fillRect(w * 0.05, h * 0.04, w * 0.9, h * 0.92);
      fg = INK.chalk;
      break;
    case 'enamel':
      g.fillStyle = '#e9e6dc';
      g.fillRect(0, 0, w, h);
      g.fillStyle = f.bg ?? '#1f4f8f';
      roundRect(g, k * 0.6, k * 0.6, w - 1.2 * k, h - 1.2 * k, h * 0.12);
      g.fill();
      g.strokeStyle = f.fg ?? '#ffffff';
      g.lineWidth = Math.max(1.5, h * 0.03);
      roundRect(g, k * 2, k * 2, w - 4 * k, h - 4 * k, h * 0.08);
      g.stroke();
      fg = f.fg ?? '#ffffff';
      break;
    case 'paint':
      g.clearRect(0, 0, w, h);
      fg = '#f2efe6';
      break;
    case 'poster':
    case 'film':
      g.fillStyle = f.bg ?? INK.paper;
      g.fillRect(0, 0, w, h);
      if (f.style === 'film') {
        g.strokeStyle = f.fg ?? INK.black;
        g.lineWidth = Math.max(2, w * 0.012);
        g.strokeRect(k * 1.5, k * 1.5, w - 3 * k, h - 3 * k);
      }
      fg = f.fg ?? INK.black;
      break;
  }

  const lines = layoutLines(f, slot);
  // The order's red heading band behind its first line.
  if (f.style === 'order' && lines[0]) {
    const l0 = lines[0];
    g.fillStyle = INK.red;
    g.fillRect(0, l0.y - l0.lh / 2 - h * 0.04, w, l0.lh + h * 0.04);
    g.fillStyle = INK.black;
    g.fillRect(0, l0.y + l0.lh / 2, w, Math.max(1, h * 0.006));
  }
  g.textBaseline = 'middle';
  lines.forEach((l, i) => {
    if (!l.line.text) return;
    const weight = l.line.bold === false ? 400 : 700;
    const italic = l.line.font === 'hand' && f.style !== 'chalk' ? 'italic ' : '';
    g.font = `${italic}${weight} ${l.px}px ${FONTS[l.line.font ?? 'sans']}`;
    g.fillStyle = f.style === 'order' && i === 0 ? INK.gold : (l.line.fg ?? fg);
    const left = l.line.align === 'left';
    g.textAlign = left ? 'left' : 'center';
    const x = left ? l.x0 : (l.x0 + l.x1) / 2;
    g.fillText(l.line.text, x, l.y + l.px * 0.04, l.x1 - l.x0);
    if (f.style === 'chalk') {
      // Chalk: a second, fainter pass a hair off, for the grain.
      g.globalAlpha = 0.35;
      g.fillText(l.line.text, x + l.px * 0.03, l.y + l.px * 0.07, l.x1 - l.x0);
      g.globalAlpha = 1;
    }
  });

  // Emblems.
  if (f.emblem === 'lozenge') {
    if (f.style === 'flag') lozenge(g, w * 0.5, h * 0.5, h * 0.3);
    else if (f.w > f.h) {
      const r = h * 0.34;
      lozenge(g, w * (insets(f).left / 2), h / 2, r);
      lozenge(g, w * (1 - insets(f).right / 2), h / 2, r);
    } else lozenge(g, w / 2, h * 0.11, w * 0.3);
  }
  if (f.emblem === 'gull') {
    // In the blank line of the poster.
    const blank = lines.find((l) => !l.line.text);
    if (blank) gull(g, w / 2, blank.y, Math.min(w * 0.8, blank.lh * 1.25), f.style === 'poster' && (f.bg ?? '').startsWith('#2') ? '#f3ead2' : '#2a2a2a');
  }
  g.restore();
}

/** Paint the whole atlas (needs a DOM canvas: undefined in a test). */
export function paintAtlas(faces: readonly Face[]): { canvas: HTMLCanvasElement; slots: Map<string, Slot>; height: number } | undefined {
  if (typeof document === 'undefined') return undefined;
  const { slots, height } = packAtlas(faces);
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) return undefined;
  for (const f of faces) paintFace(g, f, slots.get(f.id)!);
  return { canvas, slots, height };
}
