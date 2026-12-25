/**
 * Gull Britannia (agent sams, O-102): the batteries' four radars, each drawn about the place it turns on, looking along
 * −z (docs/1967/sam.md has what the record says of each and how sure each figure is):
 *
 *   snr75    the hill's guidance radar: seen from the front, the small command dish at the far left, the lying trough
 *            over the cabin with the two narrow-beam dishes above and before it, the standing trough at the far right
 *   p12      its early-warning radar: a lattice mast and an array of Yagis in three rows of six
 *   snr125   the park's guidance radar: a deep dish, two troughs set at an angle to one another, the command aerial
 *            over them, the camera's box
 *   p15      its search radar: two open-frame elliptical reflectors one over the other, a horn on a boom to each, drawn
 *            as the bars they are made of: the sky shows through
 *
 * All of it is drawing only but the plan's turntables and mast (src/gull/game/battery.ts).
 */
import { CABINS, P12_MAST } from '../../gull/game/battery';
import type { RGB } from '../../gull/view/jetModels';
import { GARRISON_GREEN } from '../period/vehicles';
import { Body, SHINE, V, circle, ink, type Fine, type P2, type V3 } from './kit';

const GREEN = ink(GARRISON_GREEN);
const DEEP = ink(0x3a4630);
const LIT = ink(0x56664a);
const PALE = ink(0x7c8a70);
const DARK = ink(0x2c3328);
const BLACK = ink(0x232323);
const STEEL = ink(0x9a9d98);
const WHITE = ink(0xe2ded2);
const BLUE = ink(0x24303a);

/** A tapering horn, its mouth at `at` facing `f`, on a guide back to `from`. */
function horn(k: Body, at: V3, f: V3, w: number, h: number, long: number, rgb: RGB): void {
  const u = V(0, 0, 0).crossVectors(f, V(0, 1, 0)).normalize();
  const v = V(0, 0, 0).crossVectors(u, f).normalize();
  const ring = (d: number, a: number, b: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => at.clone().addScaledVector(f, d).addScaledVector(u, (i! * a) / 2).addScaledVector(v, (j! * b) / 2));
  const [m, t] = [ring(0, w, h), ring(-long, w * 0.35, h * 0.35)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const mid = V(0, 0, 0).add(m[i]!).add(m[j]!).add(t[i]!).add(t[j]!).multiplyScalar(0.25);
    const n = mid.sub(at).addScaledVector(f, long / 2).normalize();
    k.flat([m[i]!, m[j]!, t[j]!, t[i]!], n, rgb);
  }
  k.flat(m, f, BLACK);
  k.flat(t, f.clone().negate(), rgb);
}

/** A reflector of `r` m with ribs on its back, its horn before it on three stays, about `at`, facing `f`. */
function dish(k: Body, at: V3, f: V3, r: number, deep: number, fine: Fine, ribs: number): void {
  const seg = fine === 2 ? 20 : fine === 1 ? 12 : 10;
  k.dish(at, f, r, deep, seg, PALE, GREEN, fine === 2 ? 5 : 3);
  if (!fine) return;
  const u = V(0, 0, 0).crossVectors(f, V(0, 1, 0)).normalize();
  const v = V(0, 0, 0).crossVectors(u, f).normalize();
  const round = (a: number, q: number, d: number) => at.clone().addScaledVector(f, d).addScaledVector(u, Math.cos(a) * q).addScaledVector(v, Math.sin(a) * q);
  for (let i = 0; i < (fine === 2 ? ribs : 0); i++) {
    const a = (i / ribs) * Math.PI * 2;
    k.wire([round(a, r * 0.98, -0.02), round(a, r * 0.66, -deep * 0.56 - 0.07), round(a, r * 0.16, -deep - 0.08)], 0.022, DEEP);
  }
  k.turn(at, f, [[-deep - 0.16, 0.001], [-deep - 0.16, r * 0.2], [-deep - 0.03, r * 0.2]], 10, DEEP, true);
  const focus = r * 0.95;
  for (let i = 0; i < 3; i++) k.wire([round(i * 2.094 + 0.52, r * 0.97, 0), round(i * 2.094 + 0.52, 0.03, focus - deep + 0.02)], 0.014, DEEP);
  horn(k, round(0, 0, focus - deep - 0.05), f.clone().negate(), r * 0.17, r * 0.17, r * 0.22, DEEP);
}

/**
 * A trough aerial: a long parabolic gutter `w` along `u` and `h` across, about `at` facing `f`: its bright inside, its
 * back under ribs, two end plates, the lip's frame, and the scanner's box along its line of focus on stays.
 */
function trough(k: Body, at: V3, f: V3, u: V3, w: number, h: number, fine: Fine): void {
  const v = V(0, 0, 0).crossVectors(u, f).normalize();
  const deep = h * 0.42;
  const pt = (x: number, y: number, d: number) => at.clone().addScaledVector(u, x).addScaledVector(v, y).addScaledVector(f, d);
  const n = fine === 2 ? 8 : fine === 1 ? 5 : 4;
  const curve = (o: number): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => {
    const y = -1 + (2 * i) / n;
    return [y * (h / 2 + o), -deep * (1 - y * y) - o];
  });
  const bay = Math.max(2, Math.round(w / 1.2));
  const row = (o: number, x: number) => curve(o).map(([y, d]) => pt(x, y, d));
  k.sheet([row(0, -w / 2), row(0, w / 2)], false, PALE, () => pt(0, 0, -deep * 3));
  k.sheet([row(0.035, -w / 2), row(0.035, w / 2)], false, GREEN, () => pt(0, 0, 0));
  // The end plates, a little proud all round; the lip.
  for (const s of [-1, 1]) {
    const out = curve(0.05);
    k.plate([...out, [h / 2 + 0.05, 0.06], [-h / 2 - 0.05, 0.06]], (s * w) / 2, (s * (w + 0.06)) / 2, (y, d, x) => pt(x, y, d), GREEN);
    const lip = [pt(-w / 2, (s * h) / 2, 0), pt(w / 2, (s * h) / 2, 0)];
    if (fine) k.tube(lip, 0.032, 6, LIT);
  }
  if (!fine) return;
  // Ribs over the back, two stringers along them.
  const ribs = fine === 2 ? bay * 2 + 1 : bay;
  for (let i = 0; i <= ribs; i++) {
    const x = -w / 2 + 0.05 + ((w - 0.1) * i) / ribs;
    const c = curve(0.03);
    const d = curve(0.1);
    k.plate([...c, ...d.slice().reverse()], x - 0.013, x + 0.013, (y, q, a) => pt(a, y, q), DEEP);
  }
  for (const y of [-0.52, 0.52]) {
    const d = -deep * (1 - y * y) - 0.11;
    k.tube([pt(-w / 2, (y * h) / 2, d), pt(w / 2, (y * h) / 2, d)], 0.03, 6, DEEP);
  }
  // The scanner's box before it, held off by stays.
  const ahead = h * 0.42;
  const b = 0.075;
  const box = [[-b, -b * 0.7], [b, -b * 0.7], [b, b * 0.7], [-b, b * 0.7]] as const;
  k.plate(box as unknown as P2[], -w * 0.47, w * 0.47, (y, d, x) => pt(x, y, ahead + d), LIT);
  k.plate([[-b * 0.6, -b * 0.7 - 0.012], [b * 0.6, -b * 0.7 - 0.012], [b * 0.6, -b * 0.7], [-b * 0.6, -b * 0.7]], -w * 0.45, w * 0.45, (y, d, x) => pt(x, y, ahead + d), WHITE);
  for (let i = 0; i <= bay; i++) for (const s of [-1, 1]) {
    const x = -w * 0.46 + (w * 0.92 * i) / bay;
    k.wire([pt(x, (s * h) / 2, 0), pt(x, s * b, ahead)], 0.014, DEEP);
  }
}

// ------------------------------------------------------------------ the hill's guidance radar

/** Where the guidance aerials nod: this far over the turntable's foot (the cabin's roof), in the radar's middle. */
export const NOD_AT = 1.6;

/** (snr75, snr125) What turns and does not nod: the pedestal's head on the turntable and the fork that holds the aerials. */
export function yoke(kind: 'snr75' | 'snr125', fine: Fine): Body {
  const k = new Body();
  const big = kind === 'snr75';
  const y0 = big ? 0.6 : 0.7;
  const seg = fine === 2 ? 24 : fine === 1 ? 14 : 8;
  k.turn(V(0, 0, 0), V(0, 1, 0), [[y0 + 0.02, big ? 0.98 : 0.8], [y0 + 0.1, big ? 0.98 : 0.8], [y0 + 0.14, big ? 0.9 : 0.72], [y0 + 0.14, 0.001]], seg, LIT, true);
  const x = big ? 0.62 : 0.52;
  for (const s of [-1, 1]) {
    k.plateX([[-0.42, y0 + 0.12], [0.42, y0 + 0.12], [0.17, NOD_AT + 0.05], [0.1, NOD_AT + 0.17], [-0.1, NOD_AT + 0.17], [-0.17, NOD_AT + 0.05]], s * x - 0.045, s * x + 0.045, GREEN, fine ? [circle(0, (y0 + NOD_AT) / 2, 0.12, 8)] : []);
    if (fine) k.turn(V(s * (x + 0.045), NOD_AT, 0), V(s, 0, 0), [[0, 0.15], [0.07, 0.15], [0.09, 0.09], [0.09, 0.001]], fine === 2 ? 14 : 8, DEEP, true);
  }
  if (fine === 2) {
    // The nodding gear's quadrant and its motor, between the fork's arms.
    k.bevel(0.2, 0.5, y0 + 0.13, y0 + 0.42, -0.3, 0.05, 0.02, DEEP);
    k.turn(V(0.34, y0 + 0.3, 0.02), V(0, 0, 1), [[0, 0.001], [0, 0.09], [0.3, 0.09], [0.34, 0.05], [0.34, 0.001]], 10, LIT);
    k.tube([V(-0.3, y0 + 0.14, 0.3), V(-0.34, y0 + 0.42, 0.42), V(-0.2, NOD_AT - 0.12, 0.3)], 0.025, 6, BLACK);
  }
  return k;
}

/** (snr75, snr125) What turns and nods, about the turntable's foot, looking along −z. */
export function aerials(kind: 'snr75' | 'snr125', fine: Fine): Body {
  const k = new Body();
  const y = NOD_AT;
  const ahead = V(0, 0, -1);
  const right = V(1, 0, 0);
  const up = V(0, 1, 0);
  if (kind === 'snr75') {
    // The gear house on the trunnion, and the beam across behind it that carries everything.
    k.bevel(-0.52, 0.52, y - 0.34, y + 0.62, -0.5, 0.62, 0.05, GREEN);
    if (fine) for (const s of [-1, 1]) k.box(s * 0.52 - 0.012, s * 0.52 + 0.012, y - 0.2, y + 0.46, -0.34, 0.46, LIT);
    const zb = 0.2;
    // Seen from the front: the dish at the far left (+x), the lying trough over the cabin, the standing one far right.
    const lie = V(0.85, y + 0.92, -0.62);
    const stand = V(-2.15, y + 1.42, -0.62);
    const cmd = V(4.05, y + 0.72, -0.7);
    trough(k, lie, ahead, right, 4.8, 1.0, fine);
    trough(k, stand, ahead, up.clone(), 4.4, 1.0, fine);
    dish(k, cmd, ahead, 0.62, 0.24, fine, 8);
    // The two narrow-beam dishes, above the lying trough and before it.
    for (const x of [-0.42, 1.55]) {
      dish(k, V(x, y + 2.12, -1.02), ahead, 0.6, 0.22, fine, 8);
      const r = fine ? 0.045 : 0.07;
      k.rod(V(x, y + 2.1, -0.76), V(x, y + 1.42, -0.42 + 0.3), r, DEEP, 6);
      if (fine) k.rod(V(x, y + 1.5, -0.62), V(x, y + 2.06, -0.78), 0.03, DEEP, 5);
    }
    // The carrying beam: a lattice of two booms with diagonals between, out to the dish on one side and the trough on
    // the other, and brackets from it to each.
    const [xa, xb] = [-1.7, 4.0];
    const booms = [V(0, y + 0.42, zb), V(0, y + 0.95, zb)];
    for (const b of booms) k.rod(b.clone().setX(xa), b.clone().setX(xb), 0.05, GREEN, fine ? 8 : 4);
    if (fine) {
      const bays = fine === 2 ? 9 : 5;
      for (let i = 0; i < bays; i++) {
        const [x0, x1] = [xa + ((xb - xa) * i) / bays, xa + ((xb - xa) * (i + 1)) / bays];
        k.wire([booms[i % 2]!.clone().setX(x0), booms[1 - (i % 2)]!.clone().setX(x1)], 0.026, DEEP);
        k.wire([booms[0]!.clone().setX(x1), booms[1]!.clone().setX(x1)], 0.022, DEEP);
      }
    }
    for (const x of [-0.9, 0.85, 2.6]) k.rod(V(x, y + 0.8, zb), V(x, y + 0.92, -1.0), 0.045, DEEP, 6);
    for (const h of [0.45, 0.95]) k.rod(V(xa + 0.1, y + h, zb), V(-2.15, y + h + 0.1, -1.0), 0.045, DEEP, 6);
    k.rod(V(xa + 0.1, y + 0.95, zb), V(-2.1, y + 2.9, -1.02), 0.04, DEEP, 6);
    k.rod(V(3.9, y + 0.62, zb), V(4.05, y + 0.72, -0.98), 0.06, DEEP, 6);
    if (fine === 2) {
      // Wave guides along the beam to each aerial, and the electronics' boxes behind the troughs.
      k.tube([V(0.4, y + 0.5, 0.45), V(1.6, y + 0.52, 0.42), V(3.6, y + 0.52, 0.32), V(4.0, y + 0.7, -0.4), V(4.05, y + 0.72, -0.9)], 0.024, 6, STEEL);
      k.tube([V(-0.4, y + 0.55, 0.45), V(-1.4, y + 0.6, 0.4), V(-1.95, y + 0.9, -0.2), V(-2.05, y + 1.4, -1.0)], 0.024, 6, STEEL);
      k.bevel(1.5, 2.1, y + 0.2, y + 0.6, 0.0, 0.5, 0.02, LIT);
      k.bevel(-1.45, -0.95, y + 0.16, y + 0.56, 0.02, 0.48, 0.02, LIT);
    }
    return k;
  }
  // The park's: the head on its trunnion; the deep dish before it.
  k.bevel(-0.44, 0.44, y - 0.36, y + 0.5, -0.36, 0.6, 0.05, GREEN);
  dish(k, V(0, y + 0.12, -0.72), ahead, 0.98, 0.34, fine, 12);
  k.rod(V(0, y + 0.12, -1.02), V(0, y + 0.1, -0.3), 0.16, DEEP, fine ? 10 : 6);
  // The two troughs, leaning out from one another as the strokes of a V.
  for (const s of [-1, 1]) {
    const lean = 0.62;
    const along = V(s * Math.sin(lean), Math.cos(lean), 0);
    const at = V(s * 1.62, y + 0.42, -0.5);
    trough(k, at, ahead, along, 2.4, 0.52, fine);
    for (const h of [-0.55, 0.45]) k.rod(V(s * 0.4, y + 0.16, 0.18), at.clone().addScaledVector(along, h).setZ(-0.72), 0.045, DEEP, 6);
  }
  // The command aerial over the dish: a flat panel in its frame on two posts; the camera in its box beside it.
  k.bevel(-0.72, 0.72, y + 1.3, y + 1.78, -0.62, -0.34, 0.03, GREEN);
  k.box(-0.64, 0.64, y + 1.36, y + 1.72, -0.632, -0.61, PALE);
  for (const s of [-1, 1]) k.rod(V(s * 0.34, y + 0.4, 0.1), V(s * 0.42, y + 1.34, -0.42), 0.04, DEEP, 6);
  if (!fine) return k;
  for (let i = 0; i < 5; i++) k.box(-0.52 + i * 0.26 - 0.055, -0.52 + i * 0.26 + 0.055, y + 1.42, y + 1.66, -0.66, -0.63, LIT);
  const c = V(1.02, y + 1.46, -0.42);
  k.bevel(c.x - 0.15, c.x + 0.15, c.y - 0.13, c.y + 0.13, c.z - 0.32, c.z + 0.3, 0.02, DEEP);
  k.turn(V(c.x, c.y, c.z - 0.32), V(0, 0, -1), [[0, 0.1], [0.12, 0.11], [0.12, 0.09], [0.02, 0.085]], 12, DARK, true);
  k.shiny(SHINE.glass, () => k.flat(circle(0, 0, 0.085, 10).map(([a, b]) => V(c.x + a, c.y + b, c.z - 0.36)), ahead, BLUE));
  k.rod(V(0.7, y + 1.42, -0.42), V(c.x - 0.14, c.y - 0.04, c.z), 0.03, DEEP, 6);
  if (fine === 2) {
    k.tube([V(0.3, y + 0.46, 0.5), V(0.62, y + 0.9, 0.35), V(0.6, y + 1.3, -0.3)], 0.022, 6, BLACK);
    k.tube([V(-0.3, y + 0.3, 0.58), V(-0.8, y + 0.42, 0.3), V(-1.3, y + 0.42, -0.62)], 0.022, 6, STEEL);
    k.tube([V(0.3, y + 0.2, 0.58), V(0.8, y + 0.32, 0.3), V(1.3, y + 0.42, -0.62)], 0.022, 6, STEEL);
    k.bevel(-0.3, 0.3, y - 0.2, y + 0.3, 0.58, 0.8, 0.02, LIT);
  }
  return k;
}

// ------------------------------------------------------------------ the early-warning radar

/** The mast on the van's roof (the plan's post): three legs and their lacing, about its foot. */
export function mast(fine: Fine): Body {
  const k = new Body();
  const H = P12_MAST.top - CABINS.p12.h;
  const R = P12_MAST.r;
  if (!fine) {
    k.rod(V(0, 0, 0), V(0, H, 0), R * 0.7, GREEN, 5);
    return k;
  }
  const leg = (i: number, y: number) => V(Math.cos(i * 2.094 + 0.5) * R * 0.92, y, Math.sin(i * 2.094 + 0.5) * R * 0.92);
  for (let i = 0; i < 3; i++) k.rod(leg(i, 0), leg(i, H - 0.12), 0.032, GREEN, 6);
  const bays = fine === 2 ? 15 : 8;
  for (let b = 0; b < bays; b++) for (let i = 0; i < 3; i++) {
    const [y0, y1] = [((H - 0.2) * b) / bays, ((H - 0.2) * (b + 1)) / bays];
    k.wire([leg(i + (b % 2), y0), leg(i + 1 - (b % 2), y1)], 0.012, GREEN);
    if (fine === 2) k.wire([leg(i, y1), leg(i + 1, y1)], 0.01, GREEN);
  }
  k.turn(V(0, 0, 0), V(0, 1, 0), [[0, R * 1.7], [0.05, R * 1.7], [0.05, 0.001]], 12, DEEP, true);
  k.turn(V(0, H - 0.2, 0), V(0, 1, 0), [[0, 0.1], [0, R * 1.02], [0.16, R * 1.02], [0.2, R * 0.7], [0.2, 0.001]], 12, DEEP, true);
  // The turning motor at its head and the cable down it.
  if (fine === 2) k.wire([V(0, 0.05, R * 0.7), V(0, H - 0.2, R * 0.7)], 0.018, BLACK);
  return k;
}

/** The array that turns on the mast's head: about the head, looking along −z. */
export function yagis(fine: Fine): Body {
  const k = new Body();
  const [fw, fh] = [8.4, 3.0];
  const z = -0.3;
  const r = fine ? 0.045 : 0.05;
  k.turn(V(0, 0, 0), V(0, 1, 0), [[0.01, 0.16], [0.2, 0.16], [0.24, 0.1], [0.24, 0.001]], fine ? 12 : 6, DEEP, true);
  k.rod(V(0, -0.02, 0), V(0, fh / 2 + 0.35, 0), 0.075, GREEN, fine ? 10 : 5);
  // The frame: two booms, their uprights, and stays from the king post's head and foot.
  for (const y of [-fh / 6 * 1.0, fh / 6 * 1.0]) k.rod(V(-fw / 2, y, z), V(fw / 2, y, z), r, GREEN, fine ? 8 : 4);
  k.rod(V(0, 0.0, 0), V(0, 0.0, z), 0.09, GREEN, 6);
  const cols = 6;
  for (let i = 0; i < cols; i++) {
    const x = -fw / 2 + ((i + 0.5) * fw) / cols;
    k.rod(V(x, -fh / 2 + fh / 6 - 0.2, z), V(x, fh / 2 - fh / 6 + 0.2, z), 0.03, GREEN, 6);
  }
  if (fine) for (const s of [-1, 1]) {
    k.wire([V(0, fh / 2 + 0.32, 0), V(s * fw * 0.42, fh / 6, z)], 0.012, STEEL);
    k.wire([V(0, fh / 2 + 0.32, 0), V(s * fw * 0.17, fh / 6, z)], 0.012, STEEL);
    k.wire([V(s * 0.1, 0.05, 0.05), V(s * fw * 0.25, -fh / 6, z)], 0.02, GREEN);
    if (fine === 2) for (let i = 0; i < 6; i++) {
      const [a, b] = [(s * fw * i) / 12, (s * fw * (i + 1)) / 12];
      k.wire([V(a, i % 2 ? -fh / 6 : fh / 6, z), V(b, i % 2 ? fh / 6 : -fh / 6, z)], 0.016, GREEN);
    }
  }
  // The Yagis: a boom each, a long rod behind (the reflector), the folded one that is fed, and directors that shorten.
  for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) {
    const x = -fw / 2 + ((i + 0.5) * fw) / cols;
    const y = -fh / 2 + ((j + 0.5) * fh) / 3;
    const tip = z - 2.4;
    if (!fine) {
      k.wire([V(x, y, z + 0.1), V(x, y, tip)], 0.022, GREEN);
      if (j !== 1) for (const d of [0.1, 0.9, 1.7]) k.wire([V(x - 0.4, y, z - d), V(x + 0.4, y, z - d)], 0.014, STEEL);
      continue;
    }
    k.wire([V(x, y, z + 0.35), V(x, y, tip)], 0.02, GREEN);
    const el = fine === 2 ? 8 : 4;
    for (let q = 0; q < el; q++) {
      const zq = q === 0 ? z + 0.32 : z - 0.02 - ((q - 1) * 2.34) / (el - 2);
      const half = q === 0 ? 0.52 : 0.46 - 0.02 * q;
      k.wire([V(x - half, y, zq), V(x + half, y, zq)], 0.0095, STEEL);
      if (q === 1 && fine === 2) {
        k.wire([V(x - half, y, zq), V(x - half, y + 0.07, zq), V(x + half, y + 0.07, zq), V(x + half, y, zq)], 0.0095, STEEL);
        k.box(x - 0.04, x + 0.04, y - 0.05, y + 0.1, zq - 0.03, zq + 0.03, BLACK);
      }
    }
    if (fine === 2) k.wire([V(x, y + 0.04, z), V(x, y - 0.12, z - 0.9), V(x, y - 0.01, z - 1.7)], 0.008, DEEP);
  }
  return k;
}

// ------------------------------------------------------------------ the low search radar

/** The two reflectors and their horns on the post over the van's roof: about the post's foot, looking along −z. */
export function flatFace(fine: Fine): Body {
  const k = new Body();
  k.turn(V(0, 0, 0), V(0, 1, 0), [[0.02, 0.36], [0.12, 0.36], [0.2, 0.24], [0.34, 0.2], [0.34, 0.001]], fine ? 16 : 8, DEEP, true);
  k.rod(V(0, 0.1, 0), V(0, 2.75, 0.05), 0.09, GREEN, fine ? 10 : 6);
  const [a, b] = [2.6, 0.62];
  for (const [y, tilt] of [[1.3, 0.12], [2.6, 0.32]] as const) {
    const f = V(0, Math.sin(tilt), -Math.cos(tilt));
    const v = V(0, Math.cos(tilt), Math.sin(tilt));
    // The rim's plane stands ahead of the post; the dish is let back from it by its hollow (0.55 m at its middle).
    const mid = V(0, y, -0.62);
    const deep = 0.52;
    const pt = (x: number, h: number, o = 0) => mid.clone().setX(x).addScaledVector(v, h).addScaledVector(f, -deep * Math.max(0, 1 - (x / a) ** 2 - (h / b) ** 2) - o);
    const N = fine === 2 ? 28 : fine === 1 ? 20 : 14;
    const rim = Array.from({ length: N + 1 }, (_, i) => pt(Math.cos((i / N) * Math.PI * 2) * a, Math.sin((i / N) * Math.PI * 2) * b));
    k.tube(rim, fine ? 0.028 : 0.035, fine === 2 ? 5 : 4, LIT);
    // The face: bars across and up, bent to the hollow, with the sky between them.
    const [across, ribs] = fine === 2 ? [11, 19] : fine === 1 ? [6, 9] : [4, 5];
    const run = (n: number, at: (s: number) => V3) => Array.from({ length: n + 1 }, (_, i) => at(-1 + (2 * i) / n));
    for (let i = 1; i < across; i++) {
      const h = -b + (2 * b * i) / across;
      const x = a * Math.sqrt(1 - (h / b) ** 2);
      k.wire(run(fine === 2 ? 8 : fine ? 6 : 4, (s) => pt(s * x, h)), fine ? 0.0085 : 0.016, PALE);
    }
    for (let i = 1; i < ribs; i++) {
      const x = -a + (2 * a * i) / ribs;
      const h = b * Math.sqrt(1 - (x / a) ** 2);
      k.wire(run(fine === 2 ? 4 : fine ? 4 : 2, (s) => pt(x, s * h, 0.012)), fine ? (i % 4 === 1 ? 0.018 : 0.0095) : 0.018, i % 4 === 1 ? GREEN : PALE);
    }
    // Its back: a girder across on brackets, and arms to the post.
    const back = 0.14;
    k.rod(pt(-a * 0.62, 0, back), pt(0, 0, back), 0.03, GREEN, 6);
    k.rod(pt(a * 0.62, 0, back), pt(0, 0, back), 0.03, GREEN, 6);
    for (const s of [-1, 1]) {
      k.rod(V(0, y - 0.16, 0), pt(s * 0.9, -0.1, back * 0.6), 0.032, GREEN, 6);
      if (fine) for (const h of [-0.4, 0.4]) k.wire([pt(s * a * 0.5, 0, back), pt(s * a * 0.5, h, 0.03)], 0.016, GREEN);
    }
    // The horn on its boom, out before the middle, under the beam.
    const fp = mid.clone().addScaledVector(f, 1.35).addScaledVector(v, -0.34);
    k.rod(V(0, y - 0.3, 0), fp.clone().addScaledVector(v, -0.05), 0.035, GREEN, 6);
    if (fine) {
      horn(k, fp.clone().addScaledVector(f, -0.05), f.clone().negate().addScaledVector(v, 0.24).normalize(), 0.34, 0.16, 0.26, DEEP);
      for (const s of [-1, 1]) k.wire([fp, pt(s * a * 0.55, -b * 0.8)], 0.01, STEEL);
      k.tube([V(0.08, y - 0.5, 0.02), V(0.06, y - 0.42, -0.6), fp.clone().addScaledVector(v, -0.1).setX(0.05)], 0.018, 5, BLACK);
    } else k.cube(fp.x, fp.y, fp.z, 0.3, 0.18, 0.24, DEEP);
  }
  if (fine === 2) k.bevel(-0.24, 0.24, 0.45, 0.95, 0.06, 0.4, 0.02, LIT);
  return k;
}
