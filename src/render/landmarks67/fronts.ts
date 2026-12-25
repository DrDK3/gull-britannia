import * as THREE from 'three';
import type { Kit } from '../landmarks';
import { Bits } from './close';
import { facingDir } from '../landmarks';
import { Front } from './front';
import { frameOf, quoins } from './trim';

/**
 * Gull Britannia: (fronts) what the smaller landmarks' fronts want over the builder's plain wall: drawing only, a hand
 * proud at most. The builder (../landmarks.ts) calls these from its own extras.
 */

/** A canted bay's face near to, `l` by `h` about its middle: two sashes with their bars, a panelled apron, a sill, a dentilled cornice. */
export function closeBayFace(K: Kit | undefined, m: THREE.Matrix4, l: number, h: number, walls: number, frame: number): void {
  if (!K) return;
  const z = 0.12;
  const w = l * 0.66;
  const y0 = h * 0.05 - h * 0.26;
  const y1 = y0 + h * 0.52;
  const n = Math.max(1, Math.round(w / 0.85));
  const tall = h > 4;
  const b = new Bits();
  // A bay of two storeys has a window at each: a spandrel between them.
  const rows: [number, number][] = tall ? [[y0, (y0 + y1) / 2 - 0.35], [(y0 + y1) / 2 + 0.35, y1]] : [[y0, y1]];
  for (const [a, c] of rows) {
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + (w * i) / n;
      const x1 = x0 + w / n;
      if (i) b.box(x0 - 0.06, x0 + 0.06, a, c, z - 0.02, z + 0.06);
      const mid = (a + c) / 2;
      b.box(x0, x1, mid - 0.025, mid + 0.025, z, z + 0.035).bars(x0, x1, mid, c, 2, 1, 0.03, z, z + 0.025).bars(x0, x1, a, mid, 2, 1, 0.03, z, z + 0.015);
    }
    b.frame(-w / 2, w / 2, a, c, 0.06, z - 0.04, z + 0.05).box(-l * 0.41, l * 0.41, a - 0.12, a - 0.04, z - 0.06, z + 0.12, true);
  }
  if (tall) b.box(-w / 2, w / 2, (y0 + y1) / 2 - 0.35, (y0 + y1) / 2 + 0.35, z - 0.03, z + 0.015);
  // The cornice under the cap, and its dentils.
  b.box(-l / 2, l / 2, h / 2 - 0.1, h / 2 - 0.02, 0.05, 0.16, true);
  const teeth = Math.max(3, Math.round(l / 0.17));
  for (let i = 0; i < teeth; i++) {
    const x = -l / 2 + (l * (i + 0.5)) / teeth;
    b.box(x - 0.04, x + 0.04, h / 2 - 0.18, h / 2 - 0.1, 0.05, 0.13, true);
  }
  b.add(K, m, frame);
  // The panelled apron.
  const a = new Bits();
  const p1 = y0 - 0.2;
  const p0 = -h / 2 + 0.12;
  if (p1 - p0 > 0.2) for (let i = 0; i < n; i++) {
    const x0 = -l * 0.4 + (l * 0.8 * i) / n + 0.08;
    a.frame(x0, x0 + (l * 0.8) / n - 0.16, p0 + 0.04, p1 - 0.04, 0.04, 0.05, 0.1, true);
  }
  a.add(K, m, walls);
}

/** The cottage hospital's stone: bands at the floors and the heads, quoins, and coped gables with a ball at each apex. */
const HOSPITAL = { stone: 0xd8cfba, eaves: 8.1, ridge: 11.4 } as const;
export function cottageHospitalFront(kit: Kit, ring: readonly (readonly [number, number])[], i: number): void {
  const F = new Front(...facingDir(ring as [number, number][], 90));
  const K = kit.thin;
  const L = F.length;
  const { stone, eaves } = HOSPITAL;
  const M = frameOf(F);
  const b = new Bits();
  for (const [y, h, v] of [[2.5, 0.55, 0.06], [5.05, 0.2, 0.06], [eaves - 0.55, 0.16, 0.05]] as const) b.box(0, L, y, y + h, 0, v, true);
  b.add(K, M, stone);
  quoins(K, F, 0, 1, 3.05, eaves, stone);
  quoins(K, F, L, -1, 3.05, eaves, stone);
  if (!i) return; // the north range is lower and hipped back: no gable of its own to the river
  // The gable to the river: a coping on its verge over kneelers, and a ball.
  const apex: [number, number] = [L / 2, HOSPITAL.ridge];
  const c = new Bits().run([[0, eaves], apex], 0.24, -0.02, 0.12).run([apex, [L, eaves]], 0.24, -0.02, 0.12);
  c.box(-0.12, 0.36, eaves - 0.3, eaves + 0.12, 0, 0.14, true).box(L - 0.36, L + 0.12, eaves - 0.3, eaves + 0.12, 0, 0.14, true).box(L / 2 - 0.12, L / 2 + 0.12, HOSPITAL.ridge, HOSPITAL.ridge + 0.3, -0.12, 0.12);
  c.ball(L / 2, HOSPITAL.ridge + 0.46, 0, 0.2);
  c.add(K, M, stone);
}
