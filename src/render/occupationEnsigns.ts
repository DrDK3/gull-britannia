/**
 * Gull Britannia: the ensigns of the occupation (the owner, 9 December 2026: "all ensigns, including royal ensigns,
 * should be replaced by an invented russian version").
 *
 * Under the Kommandatura no vessel on the Dart wears a British ensign. The Red Ensign of the ferries, the river boats,
 * the coaster and the yachts, the White Ensign of the naval craft and the Yacht Club's crowned ensign are all replaced
 * by two flags of the game's own, drawn in the garrison's colours with its badge (palette.ts: a brass lozenge with a
 * teal pip). They are cut in the manner of the ensigns of the 1960s, so they read at once as the occupier's, but
 * neither is a real state's flag and neither carries a real emblem.
 *
 *   The naval ensign (the garrison's own craft): white, a teal band along the foot, a red star and the lozenge.
 *   The harbour ensign (every other vessel, by order): red, with the naval ensign in the upper hoist.
 *
 * Both are 2 : 1 with the hoist on the left. A club that had a warrant for a defaced ensign keeps its device in the
 * fly, less the crown, which is replaced by a star of the same size (clubEnsign.ts).
 */

/** The cloth and the badge (sRGB): the garrison's red, white, teal pip and brass (dressing/atlas.ts, palette.ts). */
export const ENSIGN_INK = {
  red: '#b3261e',
  white: '#f2efe6',
  teal: '#1f8f8a',
  star: '#c0201a',
  brass: '#d8b44a',
  brassEdge: '#8a6a1e',
  gold: '#f2c14e',
} as const;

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

/** The garrison's badge: a brass lozenge with a teal pip, `r` from its centre to its upper point. */
export function lozengeBadge(g: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  g.beginPath();
  g.moveTo(cx, cy - r);
  g.lineTo(cx + r * 0.72, cy);
  g.lineTo(cx, cy + r);
  g.lineTo(cx - r * 0.72, cy);
  g.closePath();
  g.fillStyle = ENSIGN_INK.brass;
  g.fill();
  g.lineWidth = Math.max(1, r * 0.1);
  g.strokeStyle = ENSIGN_INK.brassEdge;
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, r * 0.26, 0, Math.PI * 2);
  g.fillStyle = ENSIGN_INK.teal;
  g.fill();
}

/** How much of the hoist the naval ensign's teal band takes, along its foot. */
export const NAVAL_BAND = 0.2;

/** The naval ensign in the box (x, y, w, h): white, a teal band along the foot, a red star and the brass lozenge. */
export function navalEnsign(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  g.fillStyle = ENSIGN_INK.white;
  g.fillRect(x, y, w, h);
  g.fillStyle = ENSIGN_INK.teal;
  g.fillRect(x, y + h * (1 - NAVAL_BAND), w, h * NAVAL_BAND);
  g.fillStyle = ENSIGN_INK.star;
  star5(g, x + w * 0.3, y + h * 0.41, h * 0.31);
  lozengeBadge(g, x + w * 0.69, y + h * 0.4, h * 0.3);
}

/** The harbour ensign in the box (x, y, w, h): red, the naval ensign in the upper hoist quarter. */
export function harbourEnsign(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  g.fillStyle = ENSIGN_INK.red;
  g.fillRect(x, y, w, h);
  navalEnsign(g, x, y, w / 2, h / 2);
}
