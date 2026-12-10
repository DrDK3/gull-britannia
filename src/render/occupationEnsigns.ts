/**
 * Gull Britannia: the flags of the occupation.
 *
 * The owner, 9 December 2026: "all ensigns, including royal ensigns, should be replaced by an invented russian
 * version"; and on 10 December: "I want banners to be clearly Russian. Any Flag should be Russian with a Union Jack in
 * the top left quadrant."
 *
 * So every flag in the game is cut one way: the red flag of 1967 with the Union Flag in its upper hoist quarter, as a
 * dominion's ensign carries it. Nobody in the Kommandatura has asked London whether that is in order.
 *
 *   The red flag (ashore, and every merchant and private vessel): red, the Union Flag in the canton, a gold hammer
 *   and sickle under a gold-edged star in the fly.
 *   The naval ensign (the garrison's own craft): white with a blue band along the foot, the Union Flag in the canton,
 *   a red star and a red hammer and sickle in the fly.
 *
 * Both are drawn 2 : 1 with the hoist on the left, and fit any box they are given. A club that had a warrant for a
 * defaced ensign keeps its device in the fly, less the crown, which is replaced by the hammer and sickle
 * (clubEnsign.ts). The hammer and sickle is kept as plain outlines (`HAMMER_SICKLE`), so that cloth built of
 * triangles can carry the same drawing as cloth painted on a canvas.
 */

/** The cloth (sRGB). The Union Flag's red and white are the flags' own. */
export const ENSIGN_INK = {
  red: '#b3261e',
  white: '#f2efe6',
  /** The Union Flag's blue. */
  blue: '#1c2f70',
  /** The band along the naval ensign's foot. */
  band: '#3f7fc4',
  star: '#c0201a',
  gold: '#f2c14e',
} as const;

type Pt = readonly [number, number];

/** A five-pointed star, point up, `r` to its points, in the current fill. */
export function star5(g: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const rr = k % 2 ? r * 0.4 : r;
    const a = (k * Math.PI) / 5;
    const x = cx + Math.sin(a) * rr;
    const y = cy - Math.cos(a) * rr;
    if (k === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
}

/** Fill a polygon in the current fill. */
function poly(g: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}

/**
 * The Union Flag in the box (x, y, w, h), hoist on the left, to its proper make: St Andrew's white saltire a fifth of
 * the hoist wide; St Patrick's red saltire a fifteenth, counterchanged, so that the broad white is uppermost next the
 * staff; St George's red cross a fifth, edged in white to a third. Nothing is drawn outside the box.
 */
export function unionFlag(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const L = Math.hypot(w, h);
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([px, py]) => [x + px, y + py] as const);
  g.fillStyle = ENSIGN_INK.blue;
  g.fillRect(x, y, w, h);
  // St Andrew's: each band is the diagonal widened by a tenth of the hoist either side, cut square to the box.
  const a = h / 10;
  const ax = (a * L) / h;
  const ay = (a * L) / w;
  g.fillStyle = ENSIGN_INK.white;
  poly(g, at([[0, 0], [ax, 0], [w, h - ay], [w, h], [w - ax, h], [0, ay]]));
  poly(g, at([[w, 0], [w, ay], [ax, h], [0, h], [0, h - ay], [w - ax, 0]]));
  // St Patrick's: each arm lies on the anticlockwise side of its diagonal (the pinwheel).
  const b = h / 15;
  const bx = (b * L) / h;
  const by = (b * L) / w;
  const nx = (h * b) / L;
  const ny = (w * b) / L;
  const cx = w / 2;
  const cy = h / 2;
  g.fillStyle = ENSIGN_INK.red;
  poly(g, at([[cx, cy], [0, 0], [0, by], [cx - nx, cy + ny]]));
  poly(g, at([[cx, cy], [w, 0], [w - bx, 0], [cx - nx, cy - ny]]));
  poly(g, at([[cx, cy], [w, h], [w, h - by], [cx + nx, cy - ny]]));
  poly(g, at([[cx, cy], [0, h], [bx, h], [cx + nx, cy + ny]]));
  // St George's, on its white.
  g.fillStyle = ENSIGN_INK.white;
  g.fillRect(x + w / 2 - h / 6, y, h / 3, h);
  g.fillRect(x, y + h / 3, w, h / 3);
  g.fillStyle = ENSIGN_INK.red;
  g.fillRect(x + w / 2 - h / 10, y, h / 5, h);
  g.fillRect(x, y + h * 0.4, w, h / 5);
}

/** A bar from `a` to `b`, `half` either side of its line: four corners in order. */
function bar(a: Pt, b: Pt, half: number): Pt[] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const px = (-(b[1] - a[1]) / l) * half;
  const py = ((b[0] - a[0]) / l) * half;
  return [
    [a[0] + px, a[1] + py],
    [b[0] + px, b[1] + py],
    [b[0] - px, b[1] - py],
    [a[0] - px, a[1] - py],
  ];
}

/**
 * The hammer and sickle as outlines in a box of ±1 about its centre (x to the fly, y down): the sickle's blade as two
 * rows of points (its outer edge and its inner, from the point round to the grip), its grip, the hammer's shaft and
 * its head. The blade is a crescent between two circles that meet at its point.
 */
export const HAMMER_SICKLE: {
  readonly blade: { readonly outer: readonly Pt[]; readonly inner: readonly Pt[] };
  readonly grip: readonly Pt[];
  readonly shaft: readonly Pt[];
  readonly head: readonly Pt[];
} = (() => {
  const O: Pt = [0.08, -0.08];
  const R = 0.76;
  // The inner circle: smaller, its centre off towards the opening, so the blade is broadest opposite it.
  const r = 0.63;
  const s = 0.18;
  const DEG = Math.PI / 180;
  // Where the two circles meet, measured from the offset's bearing: the blade's point is there.
  const meet = Math.acos((R * R + s * s - r * r) / (2 * R * s));
  const tip = 236 * DEG;
  const bearing = tip - meet;
  const end = (360 + 118) * DEG;
  const outer: Pt[] = [];
  const inner: Pt[] = [];
  const N = 30;
  for (let i = 0; i <= N; i++) {
    const th = tip + ((end - tip) * i) / N;
    const d = th - bearing;
    const rho = Math.min(R, s * Math.cos(d) + Math.sqrt(Math.max(0, r * r - s * s * Math.sin(d) ** 2)));
    outer.push([O[0] + R * Math.cos(th), O[1] + R * Math.sin(th)]);
    inner.push([O[0] + rho * Math.cos(th), O[1] + rho * Math.sin(th)]);
  }
  // The grip: from the blade's end, down and towards the hoist.
  const e0 = outer[N]!;
  const e1 = inner[N]!;
  const mid: Pt = [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2];
  const grip = bar([mid[0] + 0.05, mid[1] - 0.05], [mid[0] - 0.3, mid[1] + 0.3], 0.085);
  // The hammer: its shaft from the lower fly corner up to the head in the upper hoist, the head square across it.
  const foot: Pt = [0.7, 0.92];
  const top: Pt = [-0.36, -0.3];
  const shaft = bar(foot, top, 0.065);
  const l = Math.hypot(top[0] - foot[0], top[1] - foot[1]);
  const dx = (top[0] - foot[0]) / l;
  const dy = (top[1] - foot[1]) / l;
  const hc: Pt = [top[0] + dx * 0.06, top[1] + dy * 0.06];
  const head = bar([hc[0] - dy * 0.3, hc[1] + dx * 0.3], [hc[0] + dy * 0.22, hc[1] - dx * 0.22], 0.125);
  return { blade: { outer, inner }, grip, shaft, head };
})();

/** The hammer and sickle, `r` from its centre to the edge of its box, in the current fill. */
export function hammerSickle(g: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([px, py]) => [cx + px * r, cy + py * r] as const);
  const { blade, grip, shaft, head } = HAMMER_SICKLE;
  poly(g, at([...blade.outer, ...blade.inner.slice().reverse()]));
  poly(g, at(grip));
  poly(g, at(shaft));
  poly(g, at(head));
}

/** How much of the hoist the naval ensign's blue band takes, along its foot. */
export const NAVAL_BAND = 1 / 6;

/**
 * The naval ensign in the box (x, y, w, h): white, a blue band along the foot, the Union Flag in the upper hoist
 * quarter, and in the fly a red star and a red hammer and sickle.
 */
export function navalEnsign(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  g.fillStyle = ENSIGN_INK.white;
  g.fillRect(x, y, w, h);
  g.fillStyle = ENSIGN_INK.band;
  g.fillRect(x, y + h * (1 - NAVAL_BAND), w, h * NAVAL_BAND);
  unionFlag(g, x, y, w / 2, h / 2);
  g.fillStyle = ENSIGN_INK.star;
  star5(g, x + w * 0.62, y + h * 0.43, w * 0.085);
  hammerSickle(g, x + w * 0.84, y + h * 0.43, w * 0.125);
}

/**
 * The red flag in the box (x, y, w, h): red, the Union Flag in the upper hoist quarter, and in the fly a gold-edged
 * star over a gold hammer and sickle. A club that has its own device for the fly asks for it without (`device`
 * false): the canton only.
 */
export function harbourEnsign(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, device = true): void {
  g.fillStyle = ENSIGN_INK.red;
  g.fillRect(x, y, w, h);
  unionFlag(g, x, y, w / 2, h / 2);
  if (!device) return;
  g.fillStyle = ENSIGN_INK.gold;
  star5(g, x + w * 0.75, y + h * 0.2, h * 0.11);
  g.fillStyle = ENSIGN_INK.red;
  star5(g, x + w * 0.75, y + h * 0.2, h * 0.06);
  g.fillStyle = ENSIGN_INK.gold;
  hammerSickle(g, x + w * 0.75, y + h * 0.61, h * 0.3);
}
