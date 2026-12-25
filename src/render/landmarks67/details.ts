import * as THREE from 'three';
import { facing, facingDir, type Kit } from '../landmarks';
import { Front } from './front';
import { closeDoor, closeSash } from './trim'; // Gull Britannia: (fronts)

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
 * Gull Britannia (look3, review 4 U-18): a sash window drawn as geometry on a front, for a building whose own walls
 * carry no painted windows (WIN.none): the glass just proud of the wall, the sash frames and meeting rail and the
 * glazing bars (`across` by `down` panes), an architrave round it standing 0.08 m proud (so the glass reads as set
 * back in a reveal), a stone sill standing out 0.14 m, and over it a flat arch of gauged brick or a segmental one.
 * Drawing only (`kit` is the town's fine kit): nothing stands out more than a hand.
 */
function sash(kit: Kit, F: Front, u: number, sill: number, w: number, h: number, across: number, down: number, o: { head?: 'flat' | 'segmental' | 'none'; surround?: number; arch?: number; sillHex?: number } = {}): void {
  const surround = o.surround ?? 0xf0ece0;
  // The glass, the reveal's dark sides, the architrave.
  F.box(kit, u, sill, 0.01, w, h, 0.02, GLASS);
  for (const s of [-1, 1]) F.box(kit, u + s * (w / 2 + 0.03), sill, 0.04, 0.06, h, 0.08, 0x8f897c);
  F.box(kit, u, sill + h, 0.04, w + 0.12, 0.05, 0.08, 0x8f897c);
  for (const s of [-1, 1]) F.box(kit, u + s * (w / 2 + 0.12), sill - 0.02, 0.045, 0.12, h + 0.1, 0.09, surround);
  // The sashes: the frame, the meeting rail half way, the bars.
  for (const s of [-1, 1]) F.box(kit, u + s * (w / 2 - 0.035), sill, 0.035, 0.07, h, 0.05, WHITE);
  F.box(kit, u, sill, 0.035, w, 0.08, 0.05, WHITE);
  F.box(kit, u, sill + h - 0.07, 0.035, w, 0.07, 0.05, WHITE);
  F.box(kit, u, sill + h / 2 - 0.03, 0.04, w, 0.06, 0.06, WHITE);
  for (let i = 1; i < across; i++) F.box(kit, u - w / 2 + (w * i) / across, sill, 0.03, 0.03, h, 0.04, WHITE);
  for (let j = 1; j < down; j++) if (j * 2 !== down) F.box(kit, u, sill + (h * j) / down - 0.015, 0.03, w, 0.03, 0.04, WHITE);
  // The sill, and the head.
  F.box(kit, u, sill - 0.12, 0.07, w + 0.36, 0.12, 0.14, o.sillHex ?? 0xd9d3c3);
  const arch = o.arch ?? surround;
  // Gull Britannia: (fronts) near: the reveal, the two sashes one behind the other and their bars, and the sill's drip.
  closeSash(kit.close, F, u, sill, w, h, across, down, { v: 0.02, surround, t: 0.16, frame: WHITE, sillHex: o.sillHex });
  if (o.head === 'flat') {
    F.box(kit, u, sill + h + 0.02, 0.04, w + 0.36, 0.3, 0.08, arch);
    // The gauged voussoirs: a keystone a little proud and taller.
    F.box(kit, u, sill + h + 0.0, 0.06, 0.2, 0.36, 0.1, arch);
  } else if (o.head === 'segmental') {
    const span = w + 0.36;
    const rise = 0.16;
    const R = (span * span) / (8 * rise) + rise / 2;
    const half = Math.asin(span / 2 / R);
    const ring = new THREE.Shape();
    ring.absarc(0, 0, R + 0.26, Math.PI / 2 + half, Math.PI / 2 - half, true);
    ring.absarc(0, 0, R, Math.PI / 2 - half, Math.PI / 2 + half, false);
    const geo = new THREE.ExtrudeGeometry(ring, { depth: 0.08, bevelEnabled: false, curveSegments: 8 }).translate(0, -(R - rise) - rise, 0);
    kit.add(geo, F.m(u, sill + h + rise + 0.02, 0), arch);
  }
}

/**
 * Gull Britannia: (houses2; C-5) the Royal Castle's ground floor as its list entry has it, over the shop floor its walls are
 * painted with: stucco; the doorway a little to the right of the middle, a five-panelled door in an eared surround under a
 * leafy frieze, between two fluted Doric columns that stand under the jetty; two sashes to the left of it and a
 * triple one to the right, once of twelve panes, their bars taken out. Drawing only, and nothing more than a hand proud of
 * the wall but the step. Every size is an estimate, and so are the colours (the front is white, its joinery navy).
 */
function castleGroundFloor(thin: Kit, F: Front, base: number): void {
  const L = F.length;
  const STUCCO_LIGHT = 0xf4f3ee;
  const du = L * 0.575;
  const DRESSED = 0xc9c3b2; // the doorcase and its columns, a stone colour against the white (E)
  const tu = L * 0.815;
  // The wall itself, in one coat about its openings, from the plinth's head to the string course.
  const holes: [number, number, number][] = [[L * 0.14, 1.15, base + 0.98], [L * 0.355, 1.15, base + 0.98], [du, 1.12, base + 0.45], [tu - 1.02, 0.5, base + 0.98], [tu, 1.15, base + 0.98], [tu + 1.02, 0.5, base + 0.98]];
  let from = 0.01;
  for (const [u, w, sill] of [...holes, [L - 0.01, 0, 0] as [number, number, number]]) {
    F.box(thin, (from + u - w / 2) / 2, base + 0.45, 0.022, u - w / 2 - from, 2.32, 0.04, STUCCO_LIGHT);
    if (w) {
      const top = u === du ? base + 2.52 : sill + 1.45;
      if (sill > base + 0.5) F.box(thin, u, base + 0.45, 0.022, w, sill - base - 0.45, 0.04, STUCCO_LIGHT);
      F.box(thin, u, top, 0.022, w, base + 2.77 - top, 0.04, STUCCO_LIGHT);
    }
    from = u + w / 2;
  }
  // Its sashes, one pane to a leaf.
  for (const u of [L * 0.14, L * 0.355]) sash(thin, F, u, base + 0.98, 1.15, 1.45, 1, 2, { head: 'none', surround: NAVY, sillHex: STUCCO });
  sash(thin, F, tu, base + 0.98, 1.15, 1.45, 1, 2, { head: 'none', surround: NAVY, sillHex: STUCCO });
  for (const s of [-1, 1]) sash(thin, F, tu + s * 1.02, base + 0.98, 0.5, 1.45, 1, 2, { head: 'none', surround: NAVY, sillHex: STUCCO });
  // The doorway: the step, the dark of the frame, the door's leaf with its five panels (two, two and one), its furniture.
  const y = base + 0.5;
  F.box(thin, du, y - 0.45, 0.17, 1.9, 0.45, 0.34, 0xaaa59a);
  F.box(thin, du, y, 0.045, 1.12, 2.02, 0.03, 0x15181c);
  F.box(thin, du, y + 0.01, 0.06, 0.98, 1.95, 0.03, 0x1b2a45);
  const panel = (u: number, y0: number, w: number, h: number) => {
    F.box(thin, du + u, y + y0, 0.078, w, h, 0.012, 0x2c3f62);
    F.box(thin, du + u, y + y0 + 0.035, 0.088, w - 0.07, h - 0.07, 0.012, 0x1b2a45);
  };
  for (const s of [-1, 1]) {
    panel(s * 0.22, 0.14, 0.34, 0.5);
    panel(s * 0.22, 0.86, 0.34, 0.6);
  }
  panel(0, 1.56, 0.78, 0.28);
  F.box(thin, du, y + 0.71, 0.085, 0.26, 0.07, 0.02, 0xb08d3f);
  F.box(thin, du + 0.4, y + 0.98, 0.1, 0.06, 0.06, 0.05, 0xb08d3f);
  // The eared surround: jambs, a head that runs out past them, and its ears.
  for (const s of [-1, 1]) {
    F.box(thin, du + s * 0.63, y, 0.075, 0.16, 2.02, 0.07, DRESSED);
    F.box(thin, du + s * 0.76, y + 1.74, 0.075, 0.12, 0.44, 0.07, DRESSED);
  }
  F.box(thin, du, y + 2.02, 0.075, 1.4, 0.16, 0.075, DRESSED);
  // The leafy frieze over it, a swag of leaves to each side of a boss, under its shelf.
  F.box(thin, du, y + 2.18, 0.06, 1.7, 0.2, 0.05, 0xb9b3a2);
  for (let k = -6; k <= 6; k++) {
    const leaf = new THREE.ConeGeometry(0.05, k ? 0.15 : 0.13, 4, 1).rotateZ(k ? (k < 0 ? 1 : -1) * (1.25 + 0.3 * (k % 2)) : Math.PI);
    thin.add(leaf, F.m(du + k * 0.12, y + 2.28 + (k % 2 ? 0.02 : -0.02), 0.09), 0xe6e1d2);
  }
  // The columns: base, a fluted shaft narrowing a little, the Doric cap and its square abacus, under the string course.
  const foot = y - 0.02;
  const head = base + 2.75;
  for (const s of [-1, 1]) {
    const u = du + s * 1.02;
    F.box(thin, u, y - 0.45, 0.07, 0.36, 0.45, 0.16, 0xaaa59a);
    F.box(thin, u, foot, 0.06, 0.34, 0.08, 0.17, DRESSED);
    const flutes = 14;
    const shaft = new THREE.CylinderGeometry(0.115, 0.135, head - foot - 0.28, flutes * 2, 1, true);
    const p = shaft.getAttribute('position');
    // Every other edge drawn in: the flutes.
    for (let j = 0; j < p.count; j++) if (Math.round((Math.atan2(p.getX(j), p.getZ(j)) / Math.PI) * flutes) % 2) p.setXYZ(j, p.getX(j) * 0.87, p.getY(j), p.getZ(j) * 0.87);
    thin.add(shaft.translate(0, (head - foot - 0.28) / 2 + 0.08, 0), F.m(u, foot, 0.02), DRESSED);
    thin.add(new THREE.CylinderGeometry(0.17, 0.12, 0.09, 14, 1), F.m(u, head - 0.155, 0.02), DRESSED);
    F.box(thin, u, head - 0.11, 0.05, 0.38, 0.11, 0.2, DRESSED);
  }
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
  castleGroundFloor(kit.thin, F, base);
  // Flagstaffs on the turrets (white poles, a gilt truck), as the 1840 turrets were built "for flagpoles".
  for (const u of [0.6, F.length - 0.6]) {
    const [e, n] = F.en(u, -0.4);
    kit.add(new THREE.CylinderGeometry(0.05, 0.08, 5.5, 6).translate(0, 2.75, 0), new THREE.Matrix4().makeTranslation(e, parapet + 1.2, -n), WHITE);
    kit.add(new THREE.SphereGeometry(0.12, 6, 4), new THREE.Matrix4().makeTranslation(e, parapet + 6.75, -n), 0xc9a646);
  }
  // No stacks on the roof: File 3 drapes its net over the whole of it (src/gull/game/m3.ts hotelNet), and gulls roost there.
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
  for (const s of [-1, 1]) closeDoor(kit.thin.close, F, L / 2 + s * 0.375, dy, 0.73, 2.5, 0x1d1f22, { v: 0.13, cols: 1, rows: [[0.05, 0.3], [0.35, 0.62], [0.67, 0.95]], hinge: s === -1 ? 1 : -1, ...(s === 1 ? { step: 0.1 } : {}) }); // Gull Britannia: (fronts)
  F.box(kit, L / 2, dy + 2.55, 0.1, 2.3, 0.18, 0.1, 0xf2eee4);
  const hood = new THREE.CylinderGeometry(1, 1, 0.75, 12, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1.25, 0.42, 1).translate(0, 0, 0.375);
  kit.add(hood, F.m(L / 2, dy + 2.95, 0.02), 0xf2eee4);
  for (const s of [-1, 1]) F.box(kit, L / 2 + s * 1.15, dy + 2.35, 0.25, 0.16, 0.6, 0.5, 0xf2eee4);
  // Brick stacks at the front end of each gable (E), set back from the front.
  for (const u of [0.6, L - 0.6]) {
    F.box(kit, u, top - 1.6, -2.2, 0.7, 2.9, 1.2, 0x9a4d3c);
    for (const dv of [-0.3, 0.3]) F.box(kit, u, top + 1.3, -2.2 + dv, 0.22, 0.4, 0.22, 0xa45a3c);
  }
  // (look3, review 4 U-18) The front as the listing gives it, drawn in geometry (its walls carry no painted windows):
  // 1:3:1, the ground floor's 16-pane sashes under flat arches either side of the door, the first floor's taller
  // 12-pane sashes under low segmental arches, the shallow band at the second floor (c. 1930) and three 12-pane sashes
  // over the centre. The door case and hood are above. Drawing only (the town's fine kit).
  const thin = kit.thin;
  const bays = [L / 10, (3 * L) / 10, L / 2, (7 * L) / 10, (9 * L) / 10];
  for (const u of bays) if (u !== L / 2) sash(thin, F, u, base + 0.95, 1.0, 1.75, 4, 4, { head: 'flat', arch: 0xe2d6b8 });
  for (const u of bays) sash(thin, F, u, base + 3.7, 1.1, 2.05, 3, 4, { head: 'segmental', arch: 0xe2d6b8 });
  F.box(thin, L / 2, base + 6.1, 0.04, L, 0.2, 0.08, 0xf2eee4);
  for (const u of bays.slice(1, 4)) sash(thin, F, u, base + 6.65, 1.0, 1.6, 3, 4, { head: 'none' });
  // A plinth of tarred brick along the foot, and the left downpipe (its straps with the cherubs too small to draw).
  F.box(thin, L / 2, base - 0.2, 0.03, L, 0.55, 0.06, 0x3e3b36);
  F.box(thin, 0.3, base, 0.09, 0.1, eaves - base - 0.3, 0.1, 0x3a3a3a);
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
  // Gull Britannia: (fronts) near: its panels and furniture, and the frame round leaves and overlight.
  for (const s of [-1, 1]) closeDoor(kit.thin.close, F, L * 0.24 + s * 0.3625, base + 0.1, 0.71, 2.3, 0x23303d, { v: 0.115, cols: 1, rows: [[0.05, 0.3], [0.35, 0.62], [0.67, 0.95]], hinge: s === -1 ? 1 : -1 });
  closeDoor(kit.thin.close, F, L * 0.24, base + 0.1, 1.45, 2.3, 0x23303d, { v: 0.06, rows: [], surround: 0xf2eee4, overlight: 0.5, t: 0.15, step: 0.1 });
  // (look3, review 4 U-18) The rest of the front as the listing gives it, in geometry (its walls carry no painted
  // windows): the plastered ground floor with a plinth and a cornice over it, the 16-pane sash to the right, the narrow
  // windows to the left of the bay (the lower under a low segmental arch), and the bay's glass parted into its two
  // floors: the first floor's 12-pane sash flanked by 8-pane ones, the second's plain casements. Drawing only.
  const thin = kit.thin;
  const bu = L * 0.55;
  F.box(thin, L / 2, base, 0.015, L, 2.75, 0.03, 0xe6e1d4);
  F.box(thin, L / 2, base - 0.2, 0.035, L, 0.5, 0.07, 0x55524b);
  F.box(thin, L / 2, base + 2.75, 0.05, L + 0.1, 0.16, 0.1, 0xf2eee4);
  sash(thin, F, L * 0.85, base + 0.95, 0.9, 1.6, 4, 4, { head: 'none', surround: 0xf2eee4 });
  sash(thin, F, L * 0.16, base + 3.35, 0.55, 1.7, 2, 4, { head: 'segmental', arch: 0xc9bfa8 });
  sash(thin, F, L * 0.16, base + 6.25, 0.55, 1.3, 2, 2, { head: 'flat', arch: 0xc9bfa8 });
  // The bay (src/render/landmarks.ts, an extra of kind 'bay': 2.4 m wide, 0.7 m out, from base + 2.9 to base + 8.2):
  // a white floor band across all three faces and the bars over its glass.
  const bw = 2.4;
  const bd = 0.7;
  const fw = bw / 2 - bd * 0.6;
  const faces: [[number, number], [number, number], number][] = [[[-bw / 2, 0], [-fw, bd], 2], [[-fw, bd], [fw, bd], 3], [[fw, bd], [bw / 2, 0], 2]];
  for (const [p0, p1, panes] of faces) {
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    const yaw = -ang;
    // On the face's own outward normal, just in front of the bay's glass (0.12 out from the face's middle).
    const mu = bu + (p0[0] + p1[0]) / 2 - Math.sin(ang) * 0.13;
    const mv = (p0[1] + p1[1]) / 2 + Math.cos(ang) * 0.13;
    const rot = new THREE.Euler(0, yaw, 0);
    const y0 = base + 2.9;
    const y1 = base + 8.2;
    F.box(thin, mu, (y0 + y1) / 2 - 0.12, mv, len * 0.8, 0.24, 0.04, WHITE, rot);
    for (const [a, b, dn] of [[y0 + 5.3 * 0.29, (y0 + y1) / 2 - 0.12, 4], [(y0 + y1) / 2 + 0.12, y0 + 5.3 * 0.81, 1]] as const) {
      for (let i = 1; i < panes; i++) {
        const du = (len * 0.66 * i) / panes - len * 0.33;
        F.box(thin, mu + Math.cos(ang) * du, a, mv + Math.sin(ang) * du, 0.035, b - a, 0.04, WHITE, rot);
      }
      for (let j = 1; j < dn; j++) F.box(thin, mu, a + ((b - a) * j) / dn - 0.015, mv, len * 0.66, 0.03, 0.04, WHITE, rot);
    }
  }
  // The plastered brick chimneyshaft with pots at the right end, on the north party wall: File 1's chimney perch
  // (src/gull/game/m1.ts customChimney, (−325, 60)) stands on it, at the height the town's own stacks have
  // (up to 0.9 m over the ridge, pots 0.42 m; its foot below the slope there).
  const [cu, cv] = F.uv(CUSTOM_CHIMNEY[0], CUSTOM_CHIMNEY[1]);
  F.box(kit, cu, top - 1.5, cv, 1.0, 2.4, 0.6, 0xe1dccf);
  F.box(kit, cu, top + 0.9, cv, 1.1, 0.1, 0.7, 0x3a3633);
  for (const du of [-0.25, 0.25]) F.box(kit, cu + du, top + 0.9, cv, 0.22, 0.42, 0.22, 0xa45a3c);
}

/**
 * The Newcomen Memorial Engine's house (shade; Z-20, D201): a small electricity substation that was given the engine in
 * 1963. The sources say that and no more (docs/1967/landmarks.md §12), so every opening here is an estimate: from the
 * substation, a pair of ledged doors and a louvre over them in the end to Mayor's Avenue and three small metal windows
 * high on the back; for the engine, a tall glazed opening in the long wall to the gardens, with its cylinder, its timber
 * beam and the beam's arch head behind the bars, and a tall window in the far end. Drawing only: nothing stands out more
 * than a hand, and the walls and the roof are the block's own.
 */
export function newcomenDetails(kit: Kit, base: number, eaves: number, ring: [number, number][]): void {
  const thin = kit.thin;
  const STONE = 0xb9b1a0;
  const IRON = 0x2b2d2e;
  const STEEL = 0xdfe0da;
  const DOOR = 0x2f4a3a;
  const front = new Front(...facingDir(ring, 147, 20));
  const back = new Front(...facingDir(ring, 327, 20));
  const door = new Front(...facingDir(ring, 229, 20));
  const end = new Front(...facingDir(ring, 46, 20));
  // A rendered plinth round the foot.
  for (const F of [front, back, door, end]) F.box(thin, F.length / 2, base - 0.3, 0.02, F.length + 0.08, 0.65, 0.05, 0x6d675d);
  /** A metal-framed window: a stone surround, dark glass, `across` by `down` panes. */
  const metal = (F: Front, u: number, sill: number, w: number, h: number, across: number, down: number) => {
    F.box(thin, u, sill, 0.01, w, h, 0.02, GLASS);
    for (const s of [-1, 1]) F.box(thin, u + s * (w / 2 + 0.07), sill, 0.04, 0.14, h, 0.08, STONE);
    F.box(thin, u, sill + h, 0.045, w + 0.4, 0.24, 0.09, STONE);
    F.box(thin, u, sill - 0.14, 0.07, w + 0.4, 0.14, 0.14, STONE);
    for (let i = 0; i <= across; i++) F.box(thin, u - w / 2 + 0.02 + ((w - 0.04) * i) / across, sill, 0.05, 0.04, h, 0.03, STEEL);
    for (let j = 0; j <= down; j++) F.box(thin, u, sill + ((h - 0.04) * j) / down, 0.05, w, 0.04, 0.03, STEEL);
  };
  // To the gardens: the engine, behind glass. The plaque is over it (index.ts).
  const mid = front.length / 2;
  const sill = base + 0.6;
  metal(front, mid, sill, 3.0, 2.7, 5, 4);
  front.box(thin, mid - 0.75, sill, 0.025, 0.72, 1.35, 0.02, 0x4a4d4d);
  for (const y of [0, 1.27]) front.box(thin, mid - 0.75, sill + y, 0.028, 0.86, 0.08, 0.02, 0x5b5e5d);
  front.box(thin, mid - 0.75, sill + 1.35, 0.025, 0.06, 0.62, 0.02, IRON);
  front.box(thin, mid, sill + 2.0, 0.025, 2.5, 0.3, 0.02, 0x7a5c3a, new THREE.Euler(0, 0, 0.07));
  for (const s of [-1, 1]) front.box(thin, mid + s * 1.2, sill + 1.78 + s * 0.09, 0.028, 0.2, 0.74, 0.02, 0x6b4f31);
  front.box(thin, mid + 1.2, sill, 0.025, 0.05, 1.85, 0.02, IRON);
  front.box(thin, mid + 0.1, sill, 0.022, 0.24, 2.0, 0.02, 0x54402b);
  // To Mayor's Avenue: the substation's doors, a step, and a louvre in the gable.
  const du = door.length / 2;
  door.box(thin, du, base, 0.02, 1.9, 2.35, 0.05, STONE);
  for (const s of [-1, 1]) {
    door.box(thin, du + s * 0.4, base + 0.04, 0.05, 0.77, 2.12, 0.04, DOOR);
    for (const y of [0.3, 1.1, 1.85]) door.box(thin, du + s * 0.4, base + y, 0.075, 0.7, 0.12, 0.03, 0x28402f);
  }
  door.box(thin, du + 0.09, base + 1.05, 0.09, 0.03, 0.2, 0.05, 0x9a8a55);
  door.box(thin, du, eaves - 0.55, 0.02, 0.8, 0.75, 0.05, STONE);
  for (let j = 0; j < 5; j++) door.box(thin, du, eaves - 0.48 + j * 0.12, 0.06, 0.64, 0.05, 0.05, 0x5c605c);
  // The back's three small high windows, and the far end's tall one.
  for (const f of [0.2, 0.5, 0.8]) metal(back, back.length * f, base + 2.55, 0.9, 0.75, 3, 2);
  metal(end, end.length / 2, base + 1.0, 1.1, 2.3, 2, 4);
  // An iron downpipe at the corner by the doors.
  back.box(thin, 0.2, base, 0.08, 0.09, eaves - base - 0.1, 0.09, IRON);
}
