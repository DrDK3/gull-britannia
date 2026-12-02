import * as THREE from 'three';
import { facing, facingDir, type Kit } from '../landmarks';
import { Front } from './front';

/**
 * Details added to buildings that keep the town's building shader for their walls and windows (their landmark looks
 * in src/render/landmarks.ts call these through an extra of kind 'kit'): the Royal Castle Hotel's bows,
 * machicolation and flagstaffs; the Old Custom House's pediment, door hood and stacks; the Custom House's door and
 * stack. Sources and estimates: docs/1967/landmarks.md §2 and §7.
 */

/** File 1's Custom House chimney (src/gull/game/m1.ts M1.customChimney): the stack is drawn there. */
export const CUSTOM_CHIMNEY: [number, number] = [-325, 60];

const WHITE = 0xf4f3ee;
const STUCCO = 0xeceae2;
const GLASS = 0x1d2731;
const NAVY = 0x22324a;

/** A curved (bow) window bay: half an ellipse on plan, `width` across and `depth` out, from y0 to y1, glazed between. */
function bow(kit: Kit, F: Front, u: number, y0: number, y1: number, width: number, depth: number): void {
  const seg = 9;
  const h = y1 - y0;
  for (let i = 0; i < seg; i++) {
    const a0 = Math.PI * (i / seg);
    const a1 = Math.PI * ((i + 1) / seg);
    const p0: [number, number] = [-Math.cos(a0) * (width / 2), Math.sin(a0) * depth];
    const p1: [number, number] = [-Math.cos(a1) * (width / 2), Math.sin(a1) * depth];
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const yaw = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    const mu = u + (p0[0] + p1[0]) / 2;
    const mv = (p0[1] + p1[1]) / 2;
    // A white frame (sill to head) and the glass of a tall sash in each facet, glazing bars across.
    F.box(kit, mu, y0, mv, len + 0.02, h, 0.12, WHITE, new THREE.Euler(0, yaw, 0));
    F.box(kit, mu, y0 + 0.45, mv, len * 0.82, h - 0.75, 0.16, GLASS, new THREE.Euler(0, yaw, 0));
    F.box(kit, mu, y0 + 0.45 + (h - 0.75) / 2, mv, len * 0.84, 0.05, 0.18, WHITE, new THREE.Euler(0, yaw, 0));
  }
  // A lead roof on the bow (a flattened half-dome) and its cornice, and the sill course under it.
  const capR = width / 2 + 0.12;
  const cap = new THREE.SphereGeometry(1, 14, 4, Math.PI / 2, Math.PI, 0, Math.PI / 2).scale(capR, 0.45, depth + 0.12);
  kit.add(cap, F.m(u, y1 + 0.12, 0), 0x6f7d78);
  const ring = new THREE.CylinderGeometry(1, 1, 0.14, 14, 1, false, Math.PI / 2, Math.PI).scale(capR, 1, depth + 0.12);
  kit.add(ring, F.m(u, y1 + 0.05, 0), WHITE);
  kit.add(ring.clone(), F.m(u, y0 - 0.12, 0), WHITE);
}

/**
 * The Royal Castle Hotel (BLB 1218065): two large curving bays on the first floor (late 18th century), the
 * machicolation under the castellated parapet (1840), flagstaffs on the end turrets. `base` and `top` as in its look
 * (the parapet stands at top − 2.9 m).
 */
export function royalCastleDetails(kit: Kit, base: number, top: number, ring: [number, number][]): void {
  const [a, b] = facing(ring, 30, 130);
  const F = new Front(a, b);
  const parapet = top - 2.9;
  // The bows: on the first floor (2.8 m storeys from the base, E), a quarter of the way in from each end.
  for (const f of [0.27, 0.73]) bow(kit, F, F.length * f, base + 2.95, base + 5.35, Math.min(3.6, F.length * 0.26), 0.85);
  // Machicolation: corbels under the parapet round the whole building, a projecting course on them.
  for (let i = 0; i < ring.length; i++) {
    const E = new Front(ring[i]!, ring[(i + 1) % ring.length]!);
    if (E.length < 1) continue;
    const n = Math.max(1, Math.floor(E.length / 0.75));
    for (let k = 0; k < n; k++) E.box(kit, ((k + 0.5) * E.length) / n, parapet - 0.75, 0.1, 0.28, 0.55, 0.3, STUCCO);
    E.box(kit, E.length / 2, parapet - 0.2, 0.15, E.length + 0.5, 0.22, 0.42, STUCCO);
  }
  // A string course in the band where the name is, and a dark plinth band to the ground floor.
  F.box(kit, F.length / 2, base + 2.75, 0.03, F.length, 0.16, 0.1, STUCCO);
  F.box(kit, F.length / 2, base, 0.02, F.length, 0.5, 0.06, NAVY);
  // Flagstaffs on the turrets (white poles, a gilt truck), as the 1840 turrets were built "for flagpoles".
  for (const u of [0.6, F.length - 0.6]) {
    const [e, n] = F.en(u, -0.4);
    kit.add(new THREE.CylinderGeometry(0.05, 0.08, 5.5, 6).translate(0, 2.75, 0), new THREE.Matrix4().makeTranslation(e, parapet + 1.2, -n), WHITE);
    kit.add(new THREE.SphereGeometry(0.12, 6, 4), new THREE.Matrix4().makeTranslation(e, parapet + 6.75, -n), 0xc9a646);
  }
  // Two rendered stacks on the roof at the back (west), clear of the flat top where the gulls roost (E).
  const [wa, wb] = facingDir(ring, 270, 60);
  const W = new Front(wa, wb);
  for (const f of [0.25, 0.75]) {
    const u = W.length * f;
    W.box(kit, u, parapet - 0.5, -1.2, 1.6, 4.4, 0.8, STUCCO);
    W.box(kit, u, parapet + 3.9, -1.2, 1.75, 0.15, 0.95, 0x9b9892);
    for (const du of [-0.45, 0, 0.45]) W.box(kit, u + du, parapet + 4.05, -1.2, 0.24, 0.5, 0.24, 0xa45a3c);
  }
}

/** The Old Custom House, No. 4 Bayard's Cove (BLB 1197571): pediment over the centre bays, door hood, front stacks. */
export function oldCustomHouseDetails(kit: Kit, base: number, top: number, ring: [number, number][], eaves: number): void {
  const [a, b] = facingDir(ring, 90);
  const F = new Front(a, b);
  const L = F.length;
  const cream = 0xe9dfc5;
  // The centre three bays (of 1:3:1) framed by pilaster strips, the plat band at the eaves (c. 1930), the pediment.
  for (const u of [L / 5, (4 * L) / 5]) F.box(kit, u, base, 0.06, 0.4, eaves - base, 0.14, 0xf2eee4);
  F.box(kit, L / 2, eaves - 0.35, 0.06, L + 0.2, 0.25, 0.16, 0xf2eee4);
  const pw = (3 * L) / 5 + 0.4;
  F.gable(kit, L / 2, eaves, -1.2, 0.18, pw, 1.5, cream);
  F.roof(kit, L / 2, eaves, -1.6, 0.36, pw, 1.5, 0x4a4743, 0.12, 0.14);
  F.box(kit, L / 2, eaves - 0.05, 0.25, pw + 0.2, 0.14, 0.3, 0xf2eee4);
  // The doorway: double doors (black), an eared architrave, a segmental hood on shaped brackets.
  const dy = base + 0.1;
  F.box(kit, L / 2, dy, 0.07, 1.9, 2.75, 0.06, 0xf2eee4);
  F.box(kit, L / 2, dy, 0.1, 1.5, 2.5, 0.06, 0x1d1f22);
  F.box(kit, L / 2, dy + 2.55, 0.1, 2.3, 0.18, 0.1, 0xf2eee4);
  const hood = new THREE.CylinderGeometry(1, 1, 0.75, 12, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1.25, 0.42, 1).translate(0, 0, 0.375);
  kit.add(hood, F.m(L / 2, dy + 2.95, 0.02), 0xf2eee4);
  for (const s of [-1, 1]) F.box(kit, L / 2 + s * 1.15, dy + 2.35, 0.25, 0.16, 0.6, 0.5, 0xf2eee4);
  // Brick stacks at the front end of each gable (E), set back from the front.
  for (const u of [0.6, L - 0.6]) {
    F.box(kit, u, top - 1.6, -2.2, 0.7, 2.9, 1.2, 0x9a4d3c);
    for (const dv of [-0.3, 0.3]) F.box(kit, u, top + 1.3, -2.2 + dv, 0.22, 0.4, 0.22, 0xa45a3c);
  }
}

/** The Custom House, No. 3 (BLB 1208079): its wide door to the left and the stack at the right (north) end. */
export function customHouseDetails(kit: Kit, base: number, top: number, ring: [number, number][]): void {
  const [a, b] = facingDir(ring, 90);
  const F = new Front(a, b);
  const L = F.length;
  // The wide doorway to the left (south, as seen from the quay): double doors under a plain overlight.
  F.box(kit, L * 0.24, base + 0.1, 0.06, 1.7, 2.9, 0.06, 0xf2eee4);
  F.box(kit, L * 0.24, base + 0.1, 0.09, 1.45, 2.3, 0.05, 0x23303d);
  F.box(kit, L * 0.24, base + 2.45, 0.09, 1.45, 0.45, 0.05, GLASS);
  // The plastered brick chimneyshaft with pots at the right end, on the north party wall: File 1's chimney perch
  // (src/gull/game/m1.ts customChimney, (−325, 60)) stands on it, at the height the town's own stacks have
  // (up to 0.9 m over the ridge, pots 0.42 m; its foot below the slope there).
  const [cu, cv] = F.uv(CUSTOM_CHIMNEY[0], CUSTOM_CHIMNEY[1]);
  F.box(kit, cu, top - 1.5, cv, 1.0, 2.4, 0.6, 0xe1dccf);
  F.box(kit, cu, top + 0.9, cv, 1.1, 0.1, 0.7, 0x3a3633);
  for (const du of [-0.25, 0.25]) F.box(kit, cu + du, top + 0.9, cv, 0.22, 0.42, 0.22, 0xa45a3c);
}
