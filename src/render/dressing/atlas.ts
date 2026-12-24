import type { Art, Face, FaceLine } from './texts';
import { hammerSickle, harbourEnsign } from '../occupationEnsigns';
import { fitLines, type BoardRow } from '../lettering';

/**
 * Gull Britannia: the dressing's one texture. Every face (texts.ts) is painted once, at load, into its own slot of a
 * 2048 px wide canvas, at the face's own pixel density. Packing and line layout are pure (tested); painting needs a
 * DOM canvas. Plain period letterforms from the system's fonts (the same stacks as the landmarks' lettering): nothing
 * is downloaded.
 */

export const ATLAS_W = 2048;
/**
 * The tallest atlas allowed (one texture, 2048 × 2560 at most: 20 MB on the GPU, 27 with its mipmaps).
 * Gull Britannia (the lead, 15 December 2026): 2048 until the gulls' curfew, the Cultural Section's bills and next
 * year's festival were asked for; the sheet was full, and a power of two would have doubled it.
 */
export const ATLAS_MAX_H = 2560;
/** The canvas is a whole number of rows this high (WebGL 2 takes any size, with mipmaps). */
export const ATLAS_ROW = 64;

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

/** The gap kept between slots (px), so that mipmaps of one face do not bleed into the next. */
const GAP = 4;

/**
 * Each face's slot and the canvas height (a whole number of ATLAS_ROW). Gull Britannia (agent agitprop): the first packer's shelves
 * left a fifth of the sheet empty beside short faces in tall rows, and the Premier, the kiosks and the Cinema's week
 * needed it. Now a skyline and a maximal-rectangles packer (each face where its top comes lowest, then leftmost) are
 * each tried on four orders, and the lowest packing is kept: pure and deterministic, a few milliseconds at load.
 */
export function packAtlas(faces: readonly Face[]): { slots: Map<string, Slot>; height: number } {
  // Four orders tried (tallest, widest, largest, longest side first): the one that packs lowest is kept.
  const key: ((s: { w: number; h: number }) => number)[] = [(s) => s.h, (s) => s.w, (s) => s.w * s.h, (s) => Math.max(s.w, s.h)];
  let best: { slots: Map<string, Slot>; top: number } | undefined;
  for (const k of key) {
    const order = [...faces].sort((a, b) => k(slotSize(b)) - k(slotSize(a)) || slotSize(b).h - slotSize(a).h || a.id.localeCompare(b.id));
    for (const pack of [skyline, maxRects]) {
      const r = pack(order);
      if (!best || r.top < best.top) best = r;
    }
  }
  const height = Math.max(ATLAS_ROW, Math.ceil(best!.top / ATLAS_ROW) * ATLAS_ROW);
  return { slots: best!.slots, height };
}

/** Maximal-rectangles packing, bottom-left: each face where its top comes lowest, then leftmost, in any free space. */
function maxRects(order: readonly Face[]): { slots: Map<string, Slot>; top: number } {
  const slots = new Map<string, Slot>();
  let free: Slot[] = [{ x: 0, y: 0, w: ATLAS_W + GAP, h: 1 << 16 }];
  let top = 0;
  for (const f of order) {
    const s = slotSize(f);
    const w = s.w + GAP;
    const h = s.h + GAP;
    let best: Slot | undefined;
    for (const r of free) {
      if (r.w < w || r.h < h) continue;
      if (!best || r.y + h < best.y + best.h || (r.y + h === best.y + best.h && r.x < best.x)) best = { x: r.x, y: r.y, w, h };
    }
    const p = best!;
    slots.set(f.id, { x: p.x, y: p.y, w: s.w, h: s.h });
    top = Math.max(top, p.y + s.h);
    // Split every free rectangle the new one overlaps, then drop those inside another.
    const next: Slot[] = [];
    for (const r of free) {
      if (p.x >= r.x + r.w || p.x + p.w <= r.x || p.y >= r.y + r.h || p.y + p.h <= r.y) {
        next.push(r);
        continue;
      }
      if (p.x > r.x) next.push({ x: r.x, y: r.y, w: p.x - r.x, h: r.h });
      if (p.x + p.w < r.x + r.w) next.push({ x: p.x + p.w, y: r.y, w: r.x + r.w - p.x - p.w, h: r.h });
      if (p.y > r.y) next.push({ x: r.x, y: r.y, w: r.w, h: p.y - r.y });
      if (p.y + p.h < r.y + r.h) next.push({ x: r.x, y: p.y + p.h, w: r.w, h: r.y + r.h - p.y - p.h });
    }
    free = next.filter((a, i) => !next.some((b, j) => j !== i && b.x <= a.x && b.y <= a.y && b.x + b.w >= a.x + a.w && b.y + b.h >= a.y + a.h && (j < i || b.w * b.h > a.w * a.h)));
  }
  return { slots, top };
}

function skyline(order: readonly Face[]): { slots: Map<string, Slot>; top: number } {
  const slots = new Map<string, Slot>();
  // The skyline: runs of x from `x` (to the next run's x, or the sheet's width) whose top is at `y`.
  let sky: { x: number; y: number }[] = [{ x: 0, y: 0 }];
  let top = 0;
  for (const f of order) {
    const s = slotSize(f);
    const w = s.w + GAP;
    const h = s.h + GAP;
    let best: { x: number; y: number; i: number } | undefined;
    for (let i = 0; i < sky.length; i++) {
      const x = sky[i]!.x;
      if (x + s.w > ATLAS_W) break;
      // The highest run under [x, x + w).
      let y = 0;
      for (let j = i; j < sky.length && sky[j]!.x < x + w; j++) y = Math.max(y, sky[j]!.y);
      if (!best || y < best.y || (y === best.y && x < best.x)) best = { x, y, i };
    }
    const { x, y } = best!;
    slots.set(f.id, { x, y, w: s.w, h: s.h });
    top = Math.max(top, y + s.h);
    // Raise the skyline over [x, x + w) to y + h.
    const end = Math.min(ATLAS_W, x + w);
    const after = sky.filter((r, j) => r.x < end && (sky[j + 1]?.x ?? ATLAS_W) > end).map((r) => r.y)[0];
    const next = sky.filter((r) => r.x < x);
    next.push({ x, y: y + h });
    if (end < ATLAS_W && after !== undefined) next.push({ x: end, y: after });
    for (const r of sky) if (r.x > end) next.push(r);
    // Merge neighbouring runs at one height.
    sky = next.filter((r, j) => j === 0 || next[j - 1]!.y !== r.y);
  }
  return { slots, top };
}

/** The share of the face's height kept clear by its style (a heading band, a frame, an emblem's place). */
export function insets(f: Face): { top: number; bottom: number; left: number; right: number } {
  if (f.pad) return f.pad;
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

/**
 * Gull Britannia: (signs) a face's lines as rows of letters to paint: smaller letters before narrow ones, two rows
 * where one is too long (src/render/lettering.ts).
 */
export function faceRows(g: Pick<CanvasRenderingContext2D, 'font' | 'measureText'>, f: Face, lines: ReturnType<typeof layoutLines>): BoardRow[] {
  return fitLines(g, lines.map((l) => {
    const italic = l.line.font === 'hand' && f.style !== 'chalk' ? 'italic ' : '';
    return { text: l.line.text, font: `${italic}${l.line.bold === false ? 400 : 700} ${l.px}px ${FONTS[l.line.font ?? 'sans']}`, maxW: l.x1 - l.x0, lh: l.lh };
  }));
}

/** (signs) How far in from its edge a face's painted border reaches (px in its slot): letters keep inside it. */
export function borderOf(f: Face, w: number, h: number): number {
  const k = Math.max(2, Math.round(Math.min(w, h) * 0.03));
  switch (f.style) {
    case 'checkpoint':
      return Math.max(4, Math.round(h * 0.09));
    case 'banner':
      return Math.min(w, h) * 0.07 + Math.max(2, Math.min(w, h) * 0.025) / 2;
    case 'card':
      return k * 1.75;
    case 'borough':
      return k + Math.max(1.5, h * 0.02) / 2;
    case 'notice':
      return k + Math.max(1.5, h * 0.015) / 2;
    case 'parish':
      return k + Math.max(1.5, h * 0.012) / 2;
    case 'enamel':
      return k * 2 + Math.max(1.5, h * 0.03) / 2;
    case 'film':
      return k * 1.5 + Math.max(2, w * 0.012) / 2;
    case 'chalk':
      return w * 0.05;
    default:
      return 0;
  }
}

/** Where each line sits on the face (px in its slot): the lines share the usable height in proportion to their sizes. */
export function layoutLines(f: Face, slot: { w: number; h: number }): { line: FaceLine; y: number; lh: number; px: number; x0: number; x1: number }[] {
  const ins = insets(f);
  const total = f.lines.reduce((a, l) => a + l.size, 0) || 1;
  const usable = slot.h * (1 - ins.top - ins.bottom);
  let cy = slot.h * ins.top;
  // (signs) Never on the border: КПП's third line ran on to the red and white at both ends.
  const border = borderOf(f, slot.w, slot.h);
  const clear = border ? border + Math.min(slot.w, slot.h) * 0.025 : 0;
  return f.lines.map((line) => {
    const lh = (usable * line.size) / total;
    const out = { line, y: cy + lh / 2, lh, px: Math.max(6, Math.floor(lh * 0.8)), x0: Math.max(slot.w * ins.left, clear), x1: Math.min(slot.w * (1 - ins.right), slot.w - clear) };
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

/** (signs) The gull in a poster's blank line: whole on the paper, and clear of the words over and under it. */
export function gullPlace(lines: ReturnType<typeof layoutLines>, w: number): { x: number; y: number; s: number } | undefined {
  const blank = lines.find((l) => !l.line.text);
  if (!blank) return undefined;
  const s = Math.min((w * 0.9) / (GULL_BOX.x1 - GULL_BOX.x0), (blank.lh * 0.94) / (GULL_BOX.y1 - GULL_BOX.y0));
  return { x: w / 2 - (s * (GULL_BOX.x0 + GULL_BOX.x1)) / 2, y: blank.y - (s * (GULL_BOX.y0 + GULL_BOX.y1)) / 2, s };
}

/** What gull() fills at a size of 1. */
export const GULL_BOX = { x0: -0.72, x1: 0.62, y0: -0.48, y1: 0.5 };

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

/**
 * The Premier (invented: texts.ts PREMIER), in the manner of a lithographed poster of the sixties: flat inks, a bold
 * outline. A mild, round, clean-shaven man in a hat and round spectacles, a glass of tea in its metal holder, looking
 * past the reader's left shoulder to a bright future (`v` 0), straight up (1), or raising his glass (2). Drawn in a
 * unit square fitted to the box's foot, so that he reads as a face at forty metres: hat, face, two rings.
 */
function premierArt(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, a: Art): void {
  const u = Math.min(w, h);
  g.save();
  g.translate(x + (w - u) / 2, y + h - u);
  g.scale(u, u);
  const ink = a.ink ?? INK.black;
  const ink2 = a.ink2 ?? INK.red;
  const skin = a.skin ?? '#efd2a8';
  const shirt = '#f6f1e4';
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const outline = (lw = 0.016) => {
    g.lineWidth = lw;
    g.strokeStyle = ink;
    g.stroke();
  };
  // The coat: broad, sloping shoulders.
  g.beginPath();
  g.moveTo(0.02, 1);
  g.bezierCurveTo(0.03, 0.82, 0.14, 0.74, 0.34, 0.7);
  g.lineTo(0.62, 0.7);
  g.bezierCurveTo(0.84, 0.74, 0.95, 0.82, 0.97, 1);
  g.closePath();
  g.fillStyle = ink;
  g.fill();
  // The collar and tie.
  g.beginPath();
  g.moveTo(0.39, 0.69);
  g.lineTo(0.48, 0.84);
  g.lineTo(0.57, 0.69);
  g.closePath();
  g.fillStyle = shirt;
  g.fill();
  g.beginPath();
  g.moveTo(0.46, 0.72);
  g.lineTo(0.5, 0.72);
  g.lineTo(0.51, 0.83);
  g.lineTo(0.48, 0.87);
  g.lineTo(0.45, 0.83);
  g.closePath();
  g.fillStyle = ink2;
  g.fill();
  // The neck, the round head and the chin beneath it, and an ear (he is turned a little to the reader's left).
  g.fillStyle = skin;
  g.fillRect(0.41, 0.58, 0.15, 0.12);
  g.beginPath();
  g.ellipse(0.65, 0.47, 0.04, 0.06, 0, 0, Math.PI * 2);
  g.fill();
  outline(0.012);
  g.beginPath();
  g.ellipse(0.47, 0.53, 0.19, 0.13, 0, 0, Math.PI * 2);
  g.fill();
  outline();
  g.beginPath();
  g.ellipse(0.47, 0.44, 0.2, 0.2, 0, 0, Math.PI * 2);
  g.fill();
  outline();
  // Over the outline where the chin joins: one round face.
  g.beginPath();
  g.ellipse(0.47, 0.52, 0.175, 0.125, 0, 0, Math.PI * 2);
  g.fill();
  // The chin's crease.
  g.beginPath();
  g.arc(0.46, 0.55, 0.09, 0.25 * Math.PI, 0.75 * Math.PI);
  outline(0.008);
  // The hat: a soft felt hat with a band.
  g.beginPath();
  g.moveTo(0.29, 0.28);
  g.bezierCurveTo(0.29, 0.14, 0.36, 0.09, 0.47, 0.09);
  g.bezierCurveTo(0.58, 0.09, 0.66, 0.14, 0.66, 0.28);
  g.closePath();
  g.fillStyle = ink;
  g.fill();
  g.fillStyle = ink2;
  g.fillRect(0.295, 0.22, 0.36, 0.05);
  g.beginPath();
  g.ellipse(0.47, 0.285, 0.31, 0.055, -0.04, 0, Math.PI * 2);
  g.fillStyle = ink;
  g.fill();
  // The spectacles: two round rings, the bridge, an arm to the ear; the eyes looking where `v` says.
  const look = a.v === 1 ? [0, -0.032] : a.v === 2 ? [-0.012, -0.004] : [-0.024, -0.014];
  for (const cx of [0.39, 0.54]) {
    g.beginPath();
    g.arc(cx, 0.42, 0.06, 0, Math.PI * 2);
    g.fillStyle = shirt;
    g.fill();
    outline(0.018);
    g.beginPath();
    g.arc(cx + look[0]!, 0.425 + look[1]!, 0.017, 0, Math.PI * 2);
    g.fillStyle = ink;
    g.fill();
    // Mild brows, well above the rims.
    g.beginPath();
    g.arc(cx, 0.4, 0.07, 1.2 * Math.PI, 1.75 * Math.PI);
    outline(0.012);
  }
  g.beginPath();
  g.moveTo(0.45, 0.415);
  g.quadraticCurveTo(0.465, 0.4, 0.48, 0.415);
  g.moveTo(0.6, 0.42);
  g.lineTo(0.65, 0.44);
  outline(0.014);
  // The nose, and a small, confident smile.
  g.beginPath();
  g.moveTo(0.455, 0.45);
  g.quadraticCurveTo(0.43, 0.5, 0.45, 0.51);
  g.lineTo(0.475, 0.51);
  outline(0.012);
  g.beginPath();
  g.arc(0.46, 0.53, 0.055, 0.2 * Math.PI, 0.8 * Math.PI);
  outline(0.013);
  // The glass of tea in its metal holder, in his right hand (the reader's left), raised or held at the chest.
  const gy = a.v === 2 ? 0.6 : 0.8;
  const gx = a.v === 2 ? 0.14 : 0.2;
  g.fillStyle = skin;
  g.beginPath();
  g.ellipse(gx + 0.05, gy + 0.13, 0.07, 0.05, 0, 0, Math.PI * 2);
  g.fill();
  outline(0.01);
  // The tea (the second ink), the glass's rim, the holder's filigree and its handle.
  g.fillStyle = ink2;
  g.beginPath();
  g.moveTo(gx, gy);
  g.lineTo(gx + 0.1, gy);
  g.lineTo(gx + 0.095, gy + 0.14);
  g.lineTo(gx + 0.005, gy + 0.14);
  g.closePath();
  g.fill();
  g.fillStyle = shirt;
  g.fillRect(gx, gy - 0.012, 0.1, 0.016);
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(gx - 0.005, gy + 0.06);
  g.lineTo(gx + 0.105, gy + 0.06);
  g.lineTo(gx + 0.1, gy + 0.15);
  g.lineTo(gx + 0.12, gy + 0.17);
  g.lineTo(gx - 0.02, gy + 0.17);
  g.lineTo(gx, gy + 0.15);
  g.closePath();
  g.fill();
  g.fillStyle = shirt;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(gx + 0.02 + i * 0.03, gy + 0.1, 0.008, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath();
  g.arc(gx + 0.12, gy + 0.09, 0.035, -0.5 * Math.PI, 0.5 * Math.PI);
  outline(0.014);
  g.restore();
}

/** The film's hero in silhouette: hat, belted raincoat, the rubber stamp held up like something more dangerous. */
function inspectorArt(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ink: string): void {
  // Drawn in a box 0.6 wide and 1 high, fitted to the box's foot.
  const u = Math.min(w / 0.6, h);
  g.save();
  g.translate(x + (w - 0.6 * u) / 2, y + h - u);
  g.scale(u, u);
  g.fillStyle = ink;
  g.strokeStyle = ink;
  g.lineCap = 'round';
  // Hat.
  g.beginPath();
  g.ellipse(0.34, 0.1, 0.1, 0.022, -0.1, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(0.27, 0.1);
  g.quadraticCurveTo(0.28, 0.03, 0.34, 0.03);
  g.quadraticCurveTo(0.4, 0.03, 0.41, 0.1);
  g.fill();
  // Head, turned to the reader's left.
  g.beginPath();
  g.ellipse(0.335, 0.15, 0.048, 0.06, 0, 0, Math.PI * 2);
  g.fill();
  // The raincoat: collar up, belted, to below the knee.
  g.beginPath();
  g.moveTo(0.29, 0.2);
  g.lineTo(0.39, 0.2);
  g.lineTo(0.45, 0.3);
  g.lineTo(0.47, 0.76);
  g.lineTo(0.22, 0.76);
  g.lineTo(0.24, 0.3);
  g.closePath();
  g.fill();
  // Legs and shoes.
  g.lineWidth = 0.05;
  g.beginPath();
  g.moveTo(0.3, 0.76);
  g.lineTo(0.27, 0.96);
  g.moveTo(0.4, 0.76);
  g.lineTo(0.43, 0.96);
  g.stroke();
  g.fillRect(0.2, 0.95, 0.1, 0.03);
  g.fillRect(0.41, 0.95, 0.1, 0.03);
  // The arm out to the reader's left, the stamp gripped and aimed: a knob, a handle, the block.
  g.lineWidth = 0.055;
  g.beginPath();
  g.moveTo(0.27, 0.27);
  g.lineTo(0.12, 0.33);
  g.lineTo(0.05, 0.32);
  g.stroke();
  g.beginPath();
  g.arc(0.03, 0.27, 0.025, 0, Math.PI * 2);
  g.fill();
  g.fillRect(0.02, 0.27, 0.022, 0.06);
  g.fillRect(-0.01, 0.33, 0.085, 0.035);
  // The thermos at his side.
  g.fillRect(0.47, 0.44, 0.05, 0.16);
  g.fillRect(0.465, 0.43, 0.06, 0.02);
  g.restore();
}

/** A samovar: urn, chimney, crown, tap, a teapot warming on top. */
function samovarArt(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ink: string): void {
  const u = Math.min(w / 0.8, h);
  g.save();
  g.translate(x + (w - 0.8 * u) / 2, y + h - u);
  g.scale(u, u);
  g.fillStyle = ink;
  g.beginPath();
  g.ellipse(0.4, 0.6, 0.26, 0.2, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(0.3, 0.76, 0.2, 0.1);
  g.fillRect(0.2, 0.86, 0.4, 0.06);
  g.fillRect(0.12, 0.92, 0.12, 0.06);
  g.fillRect(0.56, 0.92, 0.12, 0.06);
  g.fillRect(0.26, 0.36, 0.28, 0.08);
  g.fillRect(0.36, 0.3, 0.08, 0.06);
  // The teapot on the crown.
  g.beginPath();
  g.ellipse(0.4, 0.22, 0.12, 0.08, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(0.5, 0.22);
  g.lineTo(0.64, 0.14);
  g.lineTo(0.62, 0.2);
  g.closePath();
  g.fill();
  g.fillRect(0.38, 0.1, 0.04, 0.05);
  // Handles and the tap.
  g.lineWidth = 0.04;
  g.strokeStyle = ink;
  g.beginPath();
  g.arc(0.12, 0.55, 0.06, 0.5 * Math.PI, 1.5 * Math.PI);
  g.moveTo(0.68, 0.49);
  g.arc(0.68, 0.55, 0.06, -0.5 * Math.PI, 0.5 * Math.PI);
  g.stroke();
  g.fillRect(0.38, 0.66, 0.2, 0.04);
  g.fillRect(0.54, 0.66, 0.04, 0.08);
  g.restore();
}

/** Rays from the foot of the box (a rising sun, as on every poster of the period). */
function sunArt(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ink: string): void {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = ink;
  const cx = x + w / 2;
  const cy = y + h;
  const r = Math.hypot(w, h) * 1.1;
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI + (i / n) * Math.PI;
    const a1 = Math.PI + ((i + 0.5) / n) * Math.PI;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
    g.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    g.closePath();
    g.fill();
  }
  g.beginPath();
  g.arc(cx, cy, Math.min(w, h) * 0.22, Math.PI, 0);
  g.fill();
  g.restore();
}

/** Columns of grey lines: a paper's small print. */
function printArt(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ink: string): void {
  const cols = 3;
  const gap = w * 0.04;
  const cw = (w - gap * (cols - 1)) / cols;
  const lh = Math.max(3, h / 14);
  g.fillStyle = ink;
  for (let c = 0; c < cols; c++)
    for (let ly = y; ly + lh * 0.5 <= y + h; ly += lh) {
      const short = ((c * 7 + Math.round((ly - y) / lh) * 3) % 5 === 0 ? 0.6 : 1) * cw;
      g.fillRect(x + c * (cw + gap), ly, short, Math.max(1, lh * 0.45));
    }
}

/** Paint a face's pictures (behind its lines). */
function paintArt(g: CanvasRenderingContext2D, f: Face, W: number, H: number): void {
  for (const a of f.art ?? []) {
    const x = a.x * W;
    const y = a.y * H;
    const w = a.w * W;
    const h = a.h * H;
    const ink = a.ink ?? INK.black;
    switch (a.kind) {
      case 'premier':
        premierArt(g, x, y, w, h, a);
        break;
      case 'inspector':
        inspectorArt(g, x, y, w, h, ink);
        break;
      case 'samovar':
        samovarArt(g, x, y, w, h, ink);
        break;
      case 'sun':
        sunArt(g, x, y, w, h, ink);
        break;
      case 'oval':
        g.fillStyle = ink;
        g.beginPath();
        g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        g.fill();
        break;
      case 'band':
        g.fillStyle = ink;
        g.beginPath();
        g.moveTo(x, y + h);
        g.lineTo(x, y + h * 0.62);
        g.lineTo(x + w, y);
        g.lineTo(x + w, y + h * 0.38);
        g.closePath();
        g.fill();
        break;
      case 'gull':
        gull(g, x + w / 2 + Math.min(w / 1.4, h) * 0.05, y + h / 2, Math.min(w / 1.4, h), ink);
        break;
      case 'block':
        g.fillStyle = ink;
        g.fillRect(x, y, w, h);
        break;
      case 'print':
        printArt(g, x, y, w, h, ink);
        break;
    }
  }
}

/** Text fitted to a width: as large as `px` allows, never wider than `maxW`. */
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, maxW: number, font: string, weight = 700): void {
  g.font = `${weight} ${px}px ${font}`;
  const m = g.measureText(text).width;
  if (m > maxW) g.font = `${weight} ${Math.max(4, Math.floor((px * maxW) / m))}px ${font}`;
  g.fillText(text, x, y);
}

/**
 * A kiosk's window: the papers pegged in a row on a line, each an invented front page (the title in a plain period
 * face, the date line, one headline, columns of grey print and a picture's grey box), or a magazine's cover.
 */
function paintWindow(g: CanvasRenderingContext2D, f: Face, W: number, H: number): void {
  g.fillStyle = '#2b3138';
  g.fillRect(0, 0, W, H);
  const papers = f.papers ?? [];
  const gap = W * 0.012;
  const pw = (W - gap * (papers.length + 1)) / papers.length;
  const top = H * 0.07;
  const ph = H - top - H * 0.03;
  // The line they hang from.
  g.fillStyle = '#c8c2b2';
  g.fillRect(0, top * 0.55, W, Math.max(1, H * 0.008));
  papers.forEach((p, i) => {
    const x = gap + i * (pw + gap);
    const tilt = ((i * 37) % 5) - 2;
    g.save();
    g.translate(x + pw / 2, top);
    g.rotate(tilt * 0.006);
    g.translate(-pw / 2, 0);
    g.fillStyle = p.cover ?? '#ece6d6';
    g.fillRect(0, 0, pw, ph);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (p.cover) {
      // A magazine: the title in a cream band, the date, a picture.
      g.fillStyle = '#f1e7cc';
      g.fillRect(0, ph * 0.03, pw, ph * 0.2);
      g.fillStyle = p.cover;
      fitText(g, p.title, pw / 2, ph * 0.13, Math.floor(ph * 0.17), pw * 0.9, FONTS.condensed);
      g.fillStyle = '#f1e7cc';
      fitText(g, p.date, pw / 2, ph * 0.29, Math.floor(ph * 0.07), pw * 0.9, FONTS.sans, 400);
      const bx = pw * 0.15;
      const by = ph * 0.36;
      if (p.pic === 'samovar') samovarArt(g, bx, by, pw * 0.7, ph * 0.58, '#f1e7cc');
      else if (p.pic === 'gull') gull(g, pw / 2, by + ph * 0.3, Math.min(pw * 0.55, ph * 0.5), '#f1e7cc');
      else sunArt(g, bx * 0.3, by, pw - bx * 0.6, ph * 0.58, '#f1e7cc');
    } else {
      // A front page: title, rule, date line, headline, a picture's box and the print.
      g.fillStyle = p.ink ?? '#151515';
      fitText(g, p.title, pw / 2, ph * 0.1, Math.floor(ph * 0.13), pw * 0.92, FONTS.serif);
      g.fillStyle = '#151515';
      g.fillRect(pw * 0.04, ph * 0.19, pw * 0.92, Math.max(1, ph * 0.008));
      fitText(g, p.date, pw / 2, ph * 0.235, Math.floor(ph * 0.055), pw * 0.9, FONTS.serif, 400);
      g.fillRect(pw * 0.04, ph * 0.27, pw * 0.92, Math.max(1, ph * 0.004));
      if (p.headline) fitText(g, p.headline, pw / 2, ph * 0.34, Math.floor(ph * 0.09), pw * 0.92, FONTS.condensed);
      g.fillStyle = '#a9a396';
      g.fillRect(pw * 0.06, ph * 0.41, pw * 0.4, ph * 0.24);
      printArt(g, pw * 0.5, ph * 0.41, pw * 0.44, ph * 0.24, '#8f897d');
      printArt(g, pw * 0.06, ph * 0.69, pw * 0.88, ph * 0.27, '#8f897d');
    }
    // The pegs.
    g.fillStyle = '#9a7a52';
    g.fillRect(pw * 0.2, -top * 0.5, pw * 0.06, top * 0.9);
    g.fillRect(pw * 0.74, -top * 0.5, pw * 0.06, top * 0.9);
    g.restore();
  });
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
      } else {
        // Gull Britannia: (the lead) the flag every staff in the town flies (occupationEnsigns.ts; the owner, 10
        // December 2026: "Any Flag should be Russian with a Union Jack in the top left quadrant"). The hoist is the
        // slot's left edge, which the cloth puts at the staff (build.ts Flags).
        harbourEnsign(g, 0, 0, w, h);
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
    case 'window':
      paintWindow(g, f, w, h);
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

  paintArt(g, f, w, h);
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
  const rows = faceRows(g, f, lines);
  rows.forEach((r) => {
    if (!r.text) return;
    const l = lines[r.line]!;
    g.font = r.font;
    g.fillStyle = f.style === 'order' && r.line === 0 ? INK.gold : (l.line.fg ?? fg);
    const left = l.line.align === 'left';
    g.textAlign = left ? 'left' : 'center';
    const x = left ? l.x0 : (l.x0 + l.x1) / 2;
    const y = l.y + r.dy + r.px * 0.04;
    g.fillText(r.text, x, y, l.x1 - l.x0);
    if (f.style === 'chalk') {
      // Chalk: a second, fainter pass a hair off, for the grain.
      g.globalAlpha = 0.35;
      g.fillText(r.text, x + r.px * 0.03, y + r.px * 0.03, l.x1 - l.x0);
      g.globalAlpha = 1;
    }
  });

  // Emblems.
  if (f.emblem === 'sickle') {
    // The hammer and sickle, gold on the cloth: at each end of a long banner, at the head of a tall one.
    g.fillStyle = INK.gold;
    if (f.w > f.h) {
      const r = h * 0.3;
      hammerSickle(g, w * (insets(f).left / 2), h / 2, r);
      hammerSickle(g, w * (1 - insets(f).right / 2), h / 2, r);
    } else hammerSickle(g, w / 2, h * 0.115, w * 0.27);
  }
  if (f.emblem === 'lozenge') {
    if (f.w > f.h) {
      const r = h * 0.34;
      lozenge(g, w * (insets(f).left / 2), h / 2, r);
      lozenge(g, w * (1 - insets(f).right / 2), h / 2, r);
    } else lozenge(g, w / 2, h * 0.11, w * 0.3);
  }
  if (f.emblem === 'gull') {
    // In the blank line of the poster.
    const at = gullPlace(lines, w);
    if (at) gull(g, at.x, at.y, at.s, f.style === 'poster' && (f.bg ?? '').startsWith('#2') ? '#f3ead2' : '#2a2a2a');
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
