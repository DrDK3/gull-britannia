/**
 * The camera's picture, worked out without a renderer: where a point falls on a 16:9 screen with the game's field of
 * view, and whether the camera can see it. For tests/gull/camera.test.ts and tools/camera/gate.ts.
 */
import { insideSolid2d, type V3, type World } from '../../src/gull/game/world';

/** The default vertical field of view (deg) and a 16:9 screen. */
export const FOV = 70;
export const ASPECT = 16 / 9;

/** Where `p` falls on the screen of a camera at `eye` looking along `dir` (unit): x and y in −1…1 (y up), and ahead. */
export function onScreen(eye: V3, dir: V3, p: V3, fov = FOV, aspect = ASPECT): { x: number; y: number; ahead: number } {
  const d = { e: p.e - eye.e, n: p.n - eye.n, h: p.h - eye.h };
  const fl = Math.hypot(dir.e, dir.n) || 1e-9;
  const r = { e: dir.n / fl, n: -dir.e / fl, h: 0 };
  // up = right × forward
  const u = { e: r.n * dir.h - r.h * dir.n, n: r.h * dir.e - r.e * dir.h, h: r.e * dir.n - r.n * dir.e };
  const z = d.e * dir.e + d.n * dir.n + d.h * dir.h;
  const t = Math.tan(((fov / 2) * Math.PI) / 180);
  return { x: (d.e * r.e + d.n * r.n + d.h * r.h) / z / (t * aspect), y: (d.e * u.e + d.n * u.n + d.h * u.h) / z / t, ahead: z };
}

/** In the picture, with a margin (a fraction of the half-screen) clear of the edges. */
export function inFrame(s: { x: number; y: number; ahead: number }, margin = 0.1): boolean {
  return s.ahead > 0.3 && Math.abs(s.x) <= 1 - margin && Math.abs(s.y) <= 1 - margin;
}

/** Is the point inside the scenery or a solid? */
export function buried(w: World, p: V3, margin = 0): boolean {
  if (p.h < w.drawnTop(p.e, p.n) + margin) return true;
  return w.solids.some((s) => p.h >= s.h0 - margin && p.h <= s.h1 + margin && insideSolid2d(s, p.e, p.n));
}

/** Nothing of the scenery or the solids (any solid: a lamp hides a gull as well as a wall does) between a and b. */
export function seen(w: World, a: V3, b: V3, skipEnd = 0.5): boolean {
  const d = Math.hypot(b.e - a.e, b.n - a.n, b.h - a.h);
  const steps = Math.max(2, Math.ceil(d / 0.2));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if ((1 - t) * d < skipEnd || t * d < 0.2) continue;
    const p = { e: a.e + (b.e - a.e) * t, n: a.n + (b.n - a.n) * t, h: a.h + (b.h - a.h) * t };
    if (buried(w, p)) return false;
  }
  return true;
}

/**
 * The Ready slip (App.tsx ReadyGate) at the top of a 16:9 screen covers the middle of it down to this height (in −1…1,
 * y up; measured at 960×540 and 1920×1080): what a gate is about must not be under it.
 */
export const SLIP = { x: 0.56, y: 0.3 };
export const underSlip = (p: { x: number; y: number }) => Math.abs(p.x) < SLIP.x && p.y > SLIP.y;
/**
 * Where the gull stands in a gate that is held into the first second (GateView.hold): above the prompt and the radio
 * at the foot of the screen, below the slip (review 1210: "the plates clear of the bird").
 */
export const GULL_BAND: [number, number] = [-0.5, 0.2];
