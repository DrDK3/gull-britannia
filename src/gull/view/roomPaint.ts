/**
 * (interiors, O-131) The paint of the rooms, a picture at a time: steel that has been painted five times and is chipped
 * at every edge, a chequered plate worn bright where feet go, cork lagging, scrubbed oak, leather, linen, whitewash and
 * flagstones. Each is worked a pixel at a time into a region of a room's sheet (art4.ts Atlas) from one hash, so that it
 * is the same on every machine; without a page (the tests) nothing is painted.
 */
import { hash } from './art4';

export type RGB = readonly [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixRgb = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const rgb = (hex: number): RGB => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];

/**
 * (lead, B-35) A noise's corners, worked once each. A picture asks for the same few thousand corners millions of times,
 * and four sines a sample were three quarters of the 2.8 s S-197's rooms took to paint, in the click on their file. A corner
 * is kept by where it is asked for (before it is wrapped), so the sum is the very one worked before and the numbers are
 * the same to the last bit (`tests/gull/startPaint.test.ts`); a corner beyond the table is worked as before. `pixels`
 * lets the tables go when its picture is done.
 */
interface Corners {
  px: number;
  py: number;
  seed: number;
  rows: (Float64Array | undefined)[];
}
const CORNERS: Corners[] = [];
const CORNERS_ALONG = 512;
const CORNERS_DOWN = 4096;
function cornersOf(px: number, py: number, seed: number): Corners {
  for (let k = 0; k < CORNERS.length; k++) {
    const c = CORNERS[k]!;
    if (c.px === px && c.py === py && c.seed === seed) return c;
  }
  if (CORNERS.length >= 24) CORNERS.length = 0;
  const c: Corners = { px, py, seed, rows: [] };
  CORNERS.push(c);
  return c;
}
const cornerSum = (c: Corners, a: number, b: number) => hash((((a % c.px) + c.px) % c.px) * 57.3 + (((b % c.py) + c.py) % c.py) * 131.7 + c.seed * 17.9);
function corner(c: Corners, a: number, b: number): number {
  if (!(a >= 0 && a < CORNERS_ALONG && b >= 0 && b < CORNERS_DOWN)) return cornerSum(c, a, b);
  let row = c.rows[b];
  if (!row) row = c.rows[b] = new Float64Array(CORNERS_ALONG).fill(NaN);
  let q = row[a]!;
  if (q !== q) q = row[a] = cornerSum(c, a, b);
  return q;
}
/** How many noises' corners are kept at the moment (a test reads it: none between pictures). */
export function cornersKept(): number {
  return CORNERS.length;
}

/** Noise between 0 and 1 that meets itself after `px` by `py` cells. */
export function noise(x: number, y: number, px: number, py: number, seed = 0): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = x - i;
  const v = y - j;
  const c = cornersOf(px, py, seed);
  const su = u * u * (3 - 2 * u);
  const sv = v * v * (3 - 2 * v);
  return mix(mix(corner(c, i, j), corner(c, i + 1, j), su), mix(corner(c, i, j + 1), corner(c, i + 1, j + 1), su), sv);
}

/** Work a region a pixel at a time: `f` is given how far across and down it is (0 to 1). */
export function pixels(c: CanvasRenderingContext2D, w: number, h: number, f: (u: number, v: number, x: number, y: number) => RGB): void {
  const y0 = Math.floor(h * STRIP[0]);
  const y1 = Math.floor(h * STRIP[1]);
  if (y1 <= y0) return;
  const im = c.createImageData(w, y1 - y0);
  try {
    for (let y = y0, k = 0; y < y1; y++)
      for (let x = 0; x < w; x++, k += 4) {
        const q = f((x + 0.5) / w, (y + 0.5) / h, x, y);
        im.data[k] = q[0];
        im.data[k + 1] = q[1];
        im.data[k + 2] = q[2];
        im.data[k + 3] = 255;
      }
  } finally {
    CORNERS.length = 0; // (lead, B-35) the picture's noises are done with
  }
  // (putImageData takes no transform: the region's own corner is read from it.)
  const m = c.getTransform() as DOMMatrix | undefined;
  if (m) c.putImageData(im, m.e, m.f + y0);
}

/** The share of a picture that `pixels` is working, top to bottom: all of it, unless a picture is done a strip at a time. */
const STRIP: [number, number] = [0, 1];
/** Work only the strip of `draw`'s pictures from `from` to `to` (0 the top, 1 the foot). What it draws on them goes over them each time. */
export function inStrip(from: number, to: number, draw: () => void): void {
  STRIP[0] = from;
  STRIP[1] = to;
  try {
    draw();
  } finally {
    STRIP[0] = 0;
    STRIP[1] = 1;
  }
}

const LEAD: RGB = [122, 56, 38];
const BARE: RGB = [92, 92, 90];
const RUST: RGB = [116, 66, 34];

export interface SteelLook {
  paint: RGB;
  dado: RGB;
  /** The metres the picture is long and high, the dado's height, and the seams (m along, m up). */
  long: number;
  high: number;
  dadoAt: number;
  seams: readonly number[];
  ups: readonly number[];
}

/** Painted steel plate standing on a deck: seams and rivets, a dado, brush marks, chips to the red lead, rust that has run. */
export function steelWall(L: SteelLook): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) => {
    pixels(c, w, h, (u, v) => {
      const s = u * L.long;
      const up = (1 - v) * L.high;
      const broad = noise(u * 5, v * 5, 5, 99, 1) * 0.6 + noise(u * 13, v * 13, 13, 99, 2) * 0.4;
      const fine = noise(u * 90, v * 60, 90, 999, 3);
      const brush = noise(u * 170, v * 9, 170, 99, 4);
      const inDado = up < L.dadoAt;
      let q: RGB = inDado ? L.dado : L.paint;
      const tone = 0.86 + 0.16 * broad + 0.05 * (fine - 0.5) + 0.05 * (brush - 0.5);
      q = [q[0] * tone, q[1] * tone, q[2] * (tone - 0.015 * (1 - broad))];
      // Yellowed by the lamps and the cook towards the deckhead; boots and mops towards the plates.
      q = mixRgb(q, [150, 120, 74], 0.22 * smooth(1.7, 2.6, up) * (0.6 + 0.8 * broad));
      q = mixRgb(q, [52, 46, 38], 0.55 * smooth(0.34, 0, up) * (0.5 + fine * 0.7));
      // The line between the two paints, brushed by hand.
      const line = Math.abs(up - L.dadoAt - (noise(u * 24, 0.5, 24, 9, 5) - 0.5) * 0.012);
      if (line < 0.014) q = mixRgb(q, [34, 33, 30], 0.75);
      // Seams: a lip that catches the light above, its shadow below.
      const across = Math.min(...L.seams.map((x) => Math.min(Math.abs(s - x), Math.abs(s - x + L.long), Math.abs(s - x - L.long))));
      const upTo = Math.min(...L.ups.map((y) => Math.abs(up - y)));
      const near = Math.min(across, upTo);
      if (near < 0.011) q = mixRgb(q, [40, 34, 28], 0.6);
      else if (near < 0.02) q = mixRgb(q, [255, 250, 232], 0.22);
      // Chips: where a boot, a crate or a tool has caught an edge.
      const edge = Math.max(0.75 * smooth(0.12, 0.0, near), 0.95 * smooth(0.22, 0.02, up), 0.8 * smooth(0.07, 0, Math.abs(up - L.dadoAt)), 0.35 * smooth(0.95, 0.4, up));
      const chip = noise(u * 46, v * 50, 46, 999, 6) * 0.65 + noise(u * 120, v * 130, 120, 999, 7) * 0.35;
      const at = 0.93 - 0.24 * edge;
      if (chip > at + 0.03) q = mixRgb(BARE, RUST, noise(u * 60, v * 60, 60, 999, 8));
      else if (chip > at + 0.012) q = LEAD;
      else if (chip > at) q = mixRgb(q, [255, 252, 240], 0.3);
      // Rust that has run down from a seam.
      const run = noise(u * 30, 0.5, 30, 9, 9);
      for (const y of L.ups) {
        const down = y - up;
        if (down > 0 && run > 0.74) q = mixRgb(q, RUST, 0.6 * smooth(0.74, 0.95, run) * smooth(0.75 * run, 0, down));
      }
      return q;
    });
    // Rivets along the seams: a head lit from over it, and its shadow.
    const px = w / L.long;
    const py = h / L.high;
    const rivet = (x: number, y: number) => {
      const r = 0.0105 * px;
      c.fillStyle = 'rgba(30,24,18,0.5)';
      c.beginPath();
      c.arc(x, y + r * 0.7, r * 1.15, 0, 7);
      c.fill();
      c.fillStyle = 'rgba(255,250,232,0.4)';
      c.beginPath();
      c.arc(x, y - r * 0.15, r * 0.85, 0, 7);
      c.fill();
    };
    for (const s of L.seams) for (let y = 0.08; y < L.high; y += 0.085) for (const d of [-0.045, 0.045]) rivet((((s + d + L.long) % L.long) + 0) * px, h - y * py);
    for (const y of L.ups) for (let x = 0.04; x < L.long; x += 0.085) rivet(x * px, h - (y + 0.05) * py);
  };
}

/**
 * Chequered steel plates, `long` along (across the picture) by `wide`: painted grey at the sides, worn bright down the
 * middle (or, with `even`, by so much all over). `bar` is the pattern's square (m; the picture holds an even number):
 * (oddments) rolled plate has its bars some 30 mm apart, and S-197's were at 50.
 */
export function chequerPlate(long: number, wide: number, even?: number, bar = 0.05): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) => {
    pixels(c, w, h, (u, v) => {
      const s = u * long;
      const t = (v - 0.5) * wide;
      const broad = noise(u * 6, v * 8, 6, 8, 11);
      const fine = noise(u * 150, v * 200, 150, 200, 12);
      const worn = even === undefined ? smooth(0.78, 0.18, Math.abs(t) + (broad - 0.5) * 0.5) : even + (broad - 0.5) * 0.4;
      let q: RGB = mixRgb([74, 72, 68], [118, 114, 106], worn);
      const tone = 0.82 + 0.22 * broad + 0.12 * (fine - 0.5);
      q = [q[0] * tone, q[1] * tone, q[2] * tone];
      // The raised bars, in a basket pattern: brighter on top where they are walked, dark in the lee.
      const i = Math.floor(s / bar);
      const j = Math.floor((t + 9) / bar);
      const x = s / bar - i - 0.5;
      const y = (t + 9) / bar - j - 0.5;
      const turned = (i + j) % 2 ? 1 : -1;
      const along = (x + y * turned) * 0.7071;
      const acr = (y * turned - x) * 0.7071;
      const lip = smooth(0.5, 0.38, Math.abs(along)) * smooth(0.17, 0.1, Math.abs(acr));
      const lee = smooth(0.5, 0.38, Math.abs(along - 0.02)) * smooth(0.27, 0.16, Math.abs(acr + 0.09 * turned)) * (1 - lip);
      q = mixRgb(q, [26, 24, 22], 0.5 * lee);
      q = mixRgb(q, mixRgb([98, 95, 89], [190, 186, 174], worn), 0.8 * lip);
      // Oil and rust where nobody walks.
      const oil = noise(u * 9 + 3, v * 12, 9, 12, 13) * 0.7 + noise(u * 31, v * 41, 31, 41, 15) * 0.3;
      q = mixRgb(q, [34, 30, 26], 0.4 * smooth(0.58, 0.85, oil));
      const rust = noise(u * 22, v * 30, 22, 30, 14) * 0.6 + noise(u * 70, v * 95, 70, 95, 16) * 0.4;
      q = mixRgb(q, RUST, 0.42 * smooth(0.6, 0.82, rust) * (1 - 0.8 * worn));
      // The plates' joints: every 1.2 m along, and one each side of the way.
      const joint = Math.min(Math.abs(((s + 0.6) % 1.2) - 0.6), Math.abs(Math.abs(t) - 0.62));
      if (joint < 0.008) q = [22, 20, 18];
      else if (joint < 0.016) q = mixRgb(q, [205, 200, 188], 0.35);
      return q;
    });
  };
}

/**
 * Gull Britannia: (oddments, item 16) a steel locker's door, 0.58 by 0.95 m, number `n`: a pressed panel, three slots to
 * let the boots breathe, two hinges, its number in stencil, a card with a name that has been crossed out; paint gone at the
 * edges, where it is kicked and about the handle (towards the right, 0.7 of the way up).
 */
export function lockerDoor(n: number): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  const [W, H] = [0.58, 0.95];
  return (c, w, h) => {
    const [dx, dy, dent] = [0.14 + 0.2 * hash(n * 3.1), 0.2 + 0.35 * hash(n * 7.7), 0.05 + 0.04 * hash(n * 1.9)];
    pixels(c, w, h, (u, v) => {
      const x = u * W;
      const y = (1 - v) * H;
      const broad = noise(u * 4, v * 6, 4, 6, 200 + n);
      const fine = noise(u * 80, v * 130, 80, 130, 201);
      const t = 0.84 + 0.2 * broad + 0.1 * (fine - 0.5) + 0.06 * (hash(n * 5.3) - 0.5);
      let q: RGB = [112 * t, 125 * t, 108 * t];
      const e = Math.min(x, W - x, y, H - y);
      // The door in its frame, and the panel pressed in it: lit under, dark over.
      if (Math.abs(e - 0.02) < 0.0035) q = [22, 24, 22];
      const p = Math.min(x - 0.075, W - 0.075 - x, y - 0.09, H - 0.19 - y);
      if (Math.abs(p) < 0.009) {
        const low = y < H * 0.45 ? y - 0.09 < 0.02 : x > W / 2 && W - 0.075 - x < 0.02;
        q = mixRgb(q, low ? [214, 220, 200] : [30, 34, 30], low ? 0.3 : 0.42);
      }
      // A dent, where something was persuaded to fit.
      const d = Math.hypot(x - dx - 0.1, (y - dy) * 1.3) / dent;
      if (d < 1) q = mixRgb(q, y - dy > (x - dx - 0.1) * 0.5 ? [40, 46, 40] : [206, 214, 196], 0.26 * (1 - d) * d * 4);
      // Slots.
      for (const k of [0, 1, 2]) {
        const s = H - 0.075 - k * 0.032 - y;
        if (Math.abs(x - W / 2) < 0.12 && Math.abs(s) < 0.0075) q = s < -0.003 ? mixRgb(q, [216, 222, 204], 0.35) : [14, 16, 14];
      }
      // Hinges down the left side.
      for (const hy of [0.2, 0.74]) if (x > 0.004 && x < 0.034 && Math.abs(y - hy) < 0.035) q = mixRgb([74 * t, 80 * t, 72 * t], [20, 20, 18], Math.abs(y - hy) % 0.018 < 0.003 ? 0.7 : 0);
      // Grease about the handle, boots at the foot.
      q = mixRgb(q, [46, 42, 34], 0.5 * smooth(0.11, 0.02, Math.hypot(x - 0.48, (y - 0.69) * 0.7)) * (0.5 + fine * 0.6));
      q = mixRgb(q, [44, 40, 34], 0.55 * smooth(0.2, 0, y) * (0.35 + 0.9 * noise(u * 9, v * 30, 9, 30, 203 + n)));
      const scuff = noise(u * 7, v * 70, 7, 70, 204 + n);
      if (y < 0.3 && scuff > 0.8) q = mixRgb(q, [26, 26, 24], 0.5);
      const chip = noise(u * 24, v * 40, 24, 40, 205 + n) * 0.6 + noise(u * 75, v * 125, 75, 125, 206) * 0.4;
      const at = 0.9 - 0.22 * Math.max(smooth(0.035, 0.012, e), 0.8 * smooth(0.16, 0.02, y), 0.6 * smooth(0.014, 0, Math.abs(p)));
      if (chip > at + 0.02) q = mixRgb(BARE, RUST, noise(u * 40, v * 60, 40, 60, 207));
      else if (chip > at) q = LEAD;
      const run = noise(u * 22, 0.5, 22, 9, 208 + n);
      for (const ry of [0.165, H - 0.15]) if (y < ry) q = mixRgb(q, RUST, 0.4 * smooth(0.72, 0.95, run) * smooth(0.22, 0, ry - y));
      return q;
    });
    const px = w / W;
    c.textAlign = 'center';
    c.fillStyle = 'rgba(228,222,198,0.88)';
    c.font = `bold ${Math.round(0.07 * px)}px "Arial Narrow", Arial, sans-serif`;
    c.fillText(String(n), 0.16 * px, h - 0.69 * px);
    // The card: the name of whoever had it, ruled out, and whoever has it.
    c.fillStyle = '#d9d0b0';
    c.fillRect(0.235 * px, h - 0.735 * px, 0.15 * px, 0.055 * px);
    c.strokeStyle = '#2c3a6a';
    c.lineWidth = 1;
    for (const [row, o] of [[0.718, 0], [0.698, 3]] as const) {
      c.beginPath();
      for (let k = 0; k < 9; k++) c.lineTo((0.245 + k * 0.0145) * px, h - (row + 0.006 * (hash(k + n * 9 + o) - 0.5) * 2) * px);
      c.stroke();
    }
    c.strokeStyle = '#8a2a20';
    c.beginPath();
    c.moveTo(0.243 * px, h - 0.717 * px);
    c.lineTo(0.376 * px, h - 0.721 * px);
    c.stroke();
  };
}

/** Cork lagging under a deck, painted white a long time ago and smoked since: `long` along, `wide` across. */
export function lagging(long: number, wide: number): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) => {
    pixels(c, w, h, (u, v) => {
      const broad = noise(u * 5, v * 7, 5, 7, 21);
      const crumb = noise(u * 110, v * 150, 110, 150, 22);
      const tone = 0.74 + 0.2 * broad + 0.22 * (crumb - 0.5);
      let q: RGB = [214 * tone, 203 * tone, 172 * tone];
      if (crumb < 0.16) q = mixRgb(q, [80, 60, 40], 0.5);
      q = mixRgb(q, [118, 88, 50], 0.35 * smooth(0.5, 0.9, noise(u * 8, v * 9, 8, 9, 23)));
      // Slabs, 0.6 m by 0.4.
      const s = (u * long) % 0.6;
      const t = (v * wide) % 0.4;
      const j = Math.min(s, 0.6 - s, t, 0.4 - t);
      if (j < 0.006) q = mixRgb(q, [44, 34, 24], 0.6);
      return q;
    });
  };
}

/** Boards along the picture: `n` of them, worn and oiled. */
export function boards(base: RGB, n: number, seed: number, scrubbed = 0): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) =>
    pixels(c, w, h, (u, v) => {
      const k = Math.floor(v * n);
      const f = v * n - k;
      const own = hash(k * 3.1 + seed);
      const bend = 0.12 * Math.sin(u * 6.2832 + own * 9);
      const grain = noise(u * 5 + own * 40, (f + bend) * 14, 50, 99, seed + k) * 0.6 + noise(u * 26 + own * 9, f * 60, 260, 999, seed + 40 + k) * 0.4;
      let tone = 0.72 + 0.34 * grain + 0.16 * (own - 0.5);
      if (scrubbed) tone = mix(tone, 1.12 + 0.1 * grain, scrubbed * noise(u * 4, v * 4, 4, 4, seed + 5));
      let q: RGB = [base[0] * tone, base[1] * tone, base[2] * tone];
      const d = Math.min(f, 1 - f) / n;
      if (d < 0.006) q = [24, 17, 11];
      else if (d < 0.012) q = mixRgb(q, [240, 220, 190], 0.12);
      q = mixRgb(q, [36, 24, 14], 0.45 * smooth(0.74, 0.95, noise(u * 11, v * 11, 11, 11, seed + 7)));
      return q;
    });
}

/** Buttoned leather, rubbed pale where it is sat on. */
export function leather(base: RGB): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) =>
    pixels(c, w, h, (u, v) => {
      const crease = Math.abs(noise(u * 14, v * 14, 14, 14, 31) - 0.5) * 2;
      const worn = smooth(0.45, 0.8, noise(u * 3, v * 3, 3, 3, 32));
      let q: RGB = mixRgb(base, [base[0] * 1.45 + 14, base[1] * 1.6 + 12, base[2] * 1.6 + 10], worn * 0.7);
      if (crease < 0.12) q = mixRgb(q, [28, 12, 8], 0.45 * (1 - crease / 0.12));
      const t = 0.88 + 0.2 * noise(u * 70, v * 70, 70, 70, 33);
      return [q[0] * t, q[1] * t, q[2] * t];
    });
}

/** Checked oilcloth on a mess table, its colour gone where the elbows go, and the rings of a great many mugs. */
export function oilcloth(a: RGB, b: RGB): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) => {
    pixels(c, w, h, (u, v) => {
      const n = (Math.floor(u * 12) % 2) + (Math.floor(v * 6) % 2);
      let q = mixRgb(a, b, n / 2);
      q = mixRgb(q, [206, 196, 172], 0.5 * smooth(0.5, 0.8, noise(u * 6, v * 4, 6, 4, 41)));
      const t = 0.9 + 0.14 * noise(u * 90, v * 60, 90, 60, 42);
      return [q[0] * t, q[1] * t, q[2] * t];
    });
    c.lineWidth = w * 0.008;
    for (let k = 0; k < 7; k++) {
      c.strokeStyle = `rgba(80,48,20,${0.2 + 0.25 * hash(k + 3)})`;
      c.beginPath();
      c.ellipse(w * (0.12 + 0.76 * hash(k + 11)), h * (0.2 + 0.6 * hash(k + 23)), w * 0.026, h * 0.052, 0, hash(k) * 6, hash(k) * 6 + 4.6);
      c.stroke();
    }
  };
}

/**
 * Oak blocks laid herringbone: waxed, and each block its own. `N` blocks' widths to the picture (a multiple of eight):
 * (oddments) on a tile 2 m square sixteen made each block 0.5 m by 125 mm, and a parquet's are about half that.
 */
export function herringbone(base: RGB, seed: number, N = 16): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  // Blocks four long by one wide: a column steps one across for each one up.
  return (c, w, h) =>
    pixels(c, w, h, (u, v) => {
      const x = u * N;
      const y = v * N;
      const i = Math.floor(x);
      const j = Math.floor(y);
      const k = (((i - j) % 8) + 8) % 8;
      // Lying (k 0 to 3) or standing.
      const lying = k < 4;
      const run = lying ? k + (x - i) : 7 - k + (y - j);
      const acr = lying ? y - j : x - i;
      const id = lying ? ((i - k + N) % N) * 31 + j * 7 : ((j - (7 - k) + N) % N) * 17 + i * 53 + 900;
      const own = hash(id + seed);
      const grain = noise(run * 1.1 + own * 30, acr * 4 + own * 9, 999, 999, seed) * 0.6 + noise(run * 7, acr * 16 + own * 40, 999, 999, seed + 1) * 0.4;
      const t = 0.7 + 0.3 * grain + 0.3 * (own - 0.5);
      let q: RGB = [base[0] * t, base[1] * t, base[2] * t];
      const e = Math.min(acr, 1 - acr, run, 4 - run);
      if (e < 0.05) q = mixRgb(q, [26, 16, 9], 0.75);
      return q;
    });
}

/**
 * A panelled wall `long` m of it from the skirting up: a painted or oak dado to `dadoAt` with panels in it, and over that
 * a striped paper gone brown at the top, or plain distemper.
 */
export function panelled(o: { long: number; high: number; dadoAt: number; oak: RGB; paper: RGB; stripe?: RGB; panels: number; grain: number }): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) =>
    pixels(c, w, h, (u, v) => {
      const up = (1 - v) * o.high;
      const broad = noise(u * 4, v * 9, 4, 99, 61);
      const fine = noise(u * 120, v * 260, 120, 999, 62);
      if (up > o.dadoAt) {
        let q = o.paper;
        if (o.stripe) {
          const s = (u * 10) % 1;
          if (s < 0.5) q = o.stripe;
          // A sprig in every other stripe.
          const sy = ((up * 6 + (Math.floor(u * 10) % 2) * 0.5) % 1) - 0.5;
          const sx = (s - 0.25) * 2;
          if (s < 0.5 && Math.abs(sx) * 1.6 + Math.abs(sy) < 0.3 && Math.abs(sx) + Math.abs(sy) * 0.4 > 0.05) q = mixRgb(q, o.paper, 0.75);
          if (s < 0.03 || Math.abs(s - 0.5) < 0.03) q = mixRgb(q, [220, 200, 150], 0.25);
        }
        const t = 0.88 + 0.14 * broad + 0.06 * (fine - 0.5);
        q = [q[0] * t, q[1] * t, q[2] * t];
        q = mixRgb(q, [122, 96, 60], 0.3 * smooth(o.high - 0.7, o.high, up) * (0.5 + broad));
        return mixRgb(q, [96, 78, 56], 0.2 * smooth(o.dadoAt + 0.25, o.dadoAt, up));
      }
      const g = noise(u * 40, up * 3, 40, 99, 63) * 0.6 + noise(u * 150, up * 9, 150, 99, 64) * 0.4;
      const t = 1 - o.grain * 0.5 + o.grain * g + 0.08 * (broad - 0.5);
      let q: RGB = [o.oak[0] * t, o.oak[1] * t, o.oak[2] * t];
      // A panel: a moulding lit from over it, and what is inside it set back.
      const px = Math.abs((((u * o.panels) % 1) + 1) % 1 - 0.5) * (o.long / o.panels);
      const wide = 0.5 * (o.long / o.panels) - 0.075;
      const mid = (o.dadoAt - 0.06 + 0.16) / 2;
      const dy = up - mid;
      const tall = (o.dadoAt - 0.06 - 0.16) / 2 - 0.05;
      const out = Math.max(px - wide, Math.abs(dy) - tall);
      if (Math.abs(out) < 0.016) q = mixRgb(q, dy > 0 === out < 0 ? [18, 11, 6] : [236, 206, 160], dy > 0 === out < 0 ? 0.55 : 0.22);
      if (up < 0.14) q = mixRgb(q, [20, 14, 10], 0.35 + 0.25 * smooth(0.14, 0, up));
      if (Math.abs(up - 0.14) < 0.008) q = mixRgb(q, [230, 200, 150], 0.25);
      if (up > o.dadoAt - 0.045) q = mixRgb(q, [240, 210, 160], up > o.dadoAt - 0.02 ? 0.3 : 0.05);
      return mixRgb(q, [30, 22, 16], 0.35 * smooth(0.5, 0, up) * fine);
    });
}

/** Plaster overhead, distempered. */
export function plaster(base: RGB, seed: number): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) =>
    pixels(c, w, h, (u, v) => {
      const broad = noise(u * 4, v * 4, 4, 4, seed);
      const t = 0.9 + 0.12 * broad + 0.05 * (noise(u * 90, v * 90, 90, 90, seed + 3) - 0.5);
      return [base[0] * t, base[1] * t, base[2] * t * (0.95 + 0.05 * broad)];
    });
}

/** A carpet: a border, a field of lozenges, worn to the string where chairs and boots go (`thin`: across and down, 0 to 1). */
export function carpet(field: RGB, border: RGB, light: RGB, thin: (u: number, v: number) => number): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) =>
    pixels(c, w, h, (u, v) => {
      const a = h / w;
      const e = Math.min(u, 1 - u, (v * a), a - v * a);
      const knot = noise(u * 160, v * 160 * a, 999, 999, 71);
      let q = field;
      if (e < 0.012) q = [200, 184, 146];
      else if (e < 0.03) q = border;
      else if (e < 0.04) q = light;
      else if (e < 0.12) {
        const s = ((u + v * a) * 22) % 1;
        q = s < 0.5 ? border : mixRgb(border, field, 0.7);
        if (Math.abs(e - 0.08) < 0.012 && s < 0.25) q = light;
      } else if (e < 0.13) q = light;
      else {
        const p = Math.abs(((u * 6) % 1) - 0.5) + Math.abs(((v * a * 6) % 1) - 0.5);
        if (p < 0.1) q = light;
        else if (p < 0.22) q = border;
        else if (Math.abs(p - 0.42) < 0.03) q = mixRgb(light, field, 0.4);
      }
      const t = 0.72 + 0.42 * knot;
      q = [q[0] * t, q[1] * t, q[2] * t];
      return mixRgb(q, [150, 134, 104], 0.62 * Math.min(1, thin(u, v)) * (0.6 + 0.6 * noise(u * 40, v * 40 * a, 999, 999, 72)));
    });
}

/**
 * A casemate's wall: limewash laid on with a wide brush over stone, blown off here and there, over a dado of green paint
 * with a black line; damp up from the floor, and where the lime has run. The picture is `long` by `high` metres and
 * meets itself along.
 */
export function limewash(o: { long: number; high: number; dadoAt: number; lime: RGB; dado: RGB; stone: RGB }): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) =>
    pixels(c, w, h, (u, v) => {
      const x = u * o.long;
      const y = (1 - v) * o.high;
      const L = o.long;
      // The stone under it: courses 0.3 m high, felt through the lime rather than seen.
      const row = Math.floor(y / 0.3);
      const n = Math.max(2, Math.round(L / 0.6));
      const sx = ((x / L) * n) + (row % 2) * 0.5;
      const ex = Math.min(sx - Math.floor(sx), 1 - sx + Math.floor(sx)) * (L / n);
      const ey = Math.min(y - row * 0.3, (row + 1) * 0.3 - y);
      const joint = 1 - smooth(0.006, 0.022, Math.min(ex, ey) + 0.01 * noise(u * 60, y * 30, 60, 9999, 3));
      const own = hash((Math.floor(sx) % n) * 5.1 + row * 9.7);
      const brush = noise(u * 5 * L, y * 46, 5 * L, 9999, 11) * 0.5 + noise(u * 25 * L, y * 9, 25 * L, 9999, 12) * 0.5;
      const broad = noise(u * 1.5 * L, y * 1.4, 1.5 * L, 9999, 13);
      let tone = 0.86 + 0.12 * brush + 0.1 * (broad - 0.5) + 0.05 * (own - 0.5) - 0.12 * joint;
      let q: RGB = [o.lime[0] * tone, o.lime[1] * tone, o.lime[2] * tone];
      const inDado = y < o.dadoAt + 0.006 * Math.sin(u * 6.2832 * 3) + 0.004 * noise(u * 40, 0, 40, 9, 5);
      if (inDado) {
        tone = 0.84 + 0.2 * brush - 0.16 * joint;
        q = [o.dado[0] * tone, o.dado[1] * tone, o.dado[2] * tone];
        if (y > o.dadoAt - 0.028) q = [34, 34, 32];
      }
      // Blown patches: the stone shows, with a lit edge under them.
      const blown = noise(u * 1.75 * L, y * 1.7, 1.75 * L, 9999, 21) * 0.6 + noise(u * 6 * L, y * 5.6, 6 * L, 9999, 22) * 0.27 + noise(u * 23 * L, y * 21, 23 * L, 9999, 24) * 0.13;
      const bare = smooth(0.735, 0.75, blown + 0.06 * smooth(0.5, 0.05, y));
      const st = 0.7 + 0.35 * noise(u * 35 * L, y * 36, 35 * L, 9999, 23) - 0.3 * joint + 0.12 * (own - 0.5);
      q = mixRgb(q, [o.stone[0] * st, o.stone[1] * st, o.stone[2] * st], bare);
      if (blown > 0.722 && bare < 0.5) q = mixRgb(q, [92, 84, 66], 0.25);
      // Damp: a tide mark a hand or two up, green at the very foot; runs from the top.
      const tide = 0.2 + 0.22 * noise(u * 2 * L, 1, 2 * L, 9, 31);
      if (y < tide) q = mixRgb(q, [84, 82, 58], 0.4 * smooth(tide, tide * 0.3, y));
      if (y < 0.09) q = mixRgb(q, [58, 72, 40], 0.45 * noise(u * 30, y * 40, 30, 99, 32));
      const run = noise(u * 13 * L, y * 0.35, 13 * L, 9999, 33);
      if (y > o.dadoAt) q = mixRgb(q, [128, 104, 66], 0.42 * smooth(0.74, 0.92, run) * smooth(0.5, 0.95, y / o.high));
      return q;
    });
}

/** Brickwork that was limewashed once: courses along the picture (`rows` of them, `n` bricks long), sooty joints. */
export function washedBrick(n: number, rows: number, seed: number): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  return (c, w, h) =>
    pixels(c, w, h, (u, v) => {
      const r = Math.floor(v * rows);
      const sx = u * n + (r % 2) * 0.5;
      const k = ((Math.floor(sx) % n) + n) % n;
      const own = hash(k * 3.7 + r * 11.3 + seed);
      const ex = Math.min(sx - Math.floor(sx), 1 - sx + Math.floor(sx)) / n * (w / h) * rows;
      const ey = Math.min(v * rows - r, r + 1 - v * rows);
      const grain = noise(u * 60, v * 60, 60, 60, seed + 1);
      let q: RGB = mixRgb([150, 84, 62], [104, 56, 46], own);
      q = [q[0] * (0.82 + 0.3 * grain), q[1] * (0.82 + 0.3 * grain), q[2] * (0.82 + 0.3 * grain)];
      if (Math.min(ex, ey) < 0.09) q = [128 + 30 * grain, 118 + 28 * grain, 102 + 24 * grain];
      // What is left of the lime.
      const lime = smooth(0.42, 0.62, noise(u * 4, v * 4, 4, 4, seed + 3) * 0.6 + noise(u * 17, v * 17, 17, 17, seed + 4) * 0.4);
      q = mixRgb(q, [206 + 20 * grain, 199 + 18 * grain, 182 + 16 * grain], 0.72 * lime);
      return mixRgb(q, [40, 34, 28], 0.35 * smooth(0.6, 0.9, noise(u * 3, v * 3, 3, 3, seed + 6)));
    });
}

/** Flagstones: three rows of slabs of unequal length, dished and polished where feet go, grit in the joints. */
export function flagstones(base: RGB, seed: number): (c: CanvasRenderingContext2D, w: number, h: number) => void {
  const cuts = [[0, 0.36, 0.7], [0.14, 0.44, 0.83], [0, 0.29, 0.62]];
  return (c, w, h) =>
    pixels(c, w, h, (u, v) => {
      const r = Math.min(2, Math.floor(v * 3));
      const row = cuts[r]!;
      let k = row.length - 1;
      for (let i = 0; i < row.length; i++) if (u >= row[i]!) k = i;
      if (u < row[0]!) k = row.length - 1;
      const a = row[k]!;
      const b = k + 1 < row.length ? row[k + 1]! : 1 + row[0]!;
      const uu = u < a ? u + 1 : u;
      const wob = 0.006 * (noise(u * 24, v * 24, 24, 24, seed + 9) - 0.5);
      const e = Math.min(uu - a, b - uu, v - r / 3, (r + 1) / 3 - v) + wob;
      const own = hash(k * 7.1 + r * 3.3 + seed);
      const grain = noise(u * 90, v * 90, 90, 90, seed + 1) * 0.5 + noise(u * 14, v * 14, 14, 14, seed + 2) * 0.5;
      let tone = 0.76 + 0.3 * grain + 0.24 * (own - 0.5) + 0.14 * smooth(0.02, 0.13, e);
      if (e > 0.006 && e < 0.012) tone += 0.12;
      let q: RGB = [base[0] * tone, base[1] * tone, base[2] * tone * (0.96 + 0.08 * own)];
      if (e < 0.006) q = [38, 34, 27];
      return mixRgb(q, [64, 56, 40], 0.3 * smooth(0.62, 0.9, noise(u * 6, v * 6, 6, 6, seed + 5)));
    });
}
