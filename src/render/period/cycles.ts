import * as THREE from 'three';
import { Kit, polyShape, type Role } from './geom';

/**
 * Gull Britannia (agent closeup): the street's wheeled things seen from a gull's height (fresh-eyes review R-13: "a
 * bicycle with bare ten-sided wheels"). A 1960s roadster (the gents' frame, North Road bars, rod brakes, a full chain
 * case, a sprung leather saddle, a lamp on the fork crown, the rear mudguard's white tip and reflector), the
 * tradesman's bicycle (a small front wheel under a carrier and a wicker basket, a plate in the frame), a coachbuilt
 * pram (a deep boat body with a coachline, a folding hood on its irons, wire wheels on C-springs, a chrome handle) and
 * a costermonger's hand cart (wooden wheels with iron tyres, a slatted bed with raised sides, shafts and a prop leg).
 * Every wheel is round, rimmed and tyred; the near forms have spokes, drawn as thin three-sided rods, laced
 * tangentially as a wire wheel is. No maker's mark: the transfer on the down tube is a plain gold band (CLAUDE.md
 * rule 3).
 *
 * The near form is meant for inside about 16 m (Fleet.nearOf, period/fleet.ts); `far` gives the plain one for beyond
 * (round wheels without spokes, the frame, the bars, the saddle).
 *
 * Frame (geom.ts): x across (+x to the right of travel), y up from the ground, z along with the nose at -z; profiles
 * are [z from the nose, y].
 */

type P3 = readonly [x: number, y: number, zNose: number];

const UP = new THREE.Vector3(0, 1, 0);
const GOLD = 0xb8923a;
const RUBBER = 0x1a1a1a;
const LEATHER = 0x5b3721;
const WICKER = 0xb08a55;
const TIMBER = 0x9b6f43;
const IRON = 0x2a2b2c;

/** A round rod from a to b (open ends: they meet other parts). */
export function rod(k: Kit, role: Role, a: P3, b: P3, r: number, seg = 6, colour?: number): void {
  const A = new THREE.Vector3(a[0], a[1], k.z(a[2]));
  const B = new THREE.Vector3(b[0], b[1], k.z(b[2]));
  const d = B.clone().sub(A);
  const len = d.length();
  if (len < 1e-4) return;
  const g = new THREE.CylinderGeometry(r, r, len, k.far ? Math.min(seg, 4) : seg, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  k.add(role, g, colour);
}

/** A run of rods through points. */
function bend(k: Kit, role: Role, pts: readonly P3[], r: number, seg = 6, colour?: number): void {
  for (let i = 1; i < pts.length; i++) rod(k, role, pts[i - 1]!, pts[i]!, r, seg, colour);
}

/** A point on a wheel's circle in the side view: angle 0 at the top, positive towards the nose. */
const onWheel = (zc: number, yc: number, rr: number, th: number): [number, number] => [zc - rr * Math.sin(th), yc + rr * Math.cos(th)];

/**
 * A thin curved strip round a wheel (a mudguard, a hand cart's iron tyre seen as a band): radius R, `w` across, from
 * angle a0 to a1 (0 at the top, positive towards the nose), crowned by `crown` at its middle. Both faces.
 */
/** Gull Britannia: (craft) exported for the lorries' and buses' mudguards (period/vehicles.ts). */
export function arcStrip(k: Kit, role: Role, zc: number, yc: number, x: number, R: number, w: number, a0: number, a1: number, crown: number, colour?: number): void {
  const n = Math.max(4, Math.round((Math.abs(a1 - a0) / Math.PI) * (k.far ? 8 : 18)));
  const us = k.far ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1];
  const pos: number[] = [];
  const idx: number[] = [];
  for (const side of [0, 1]) {
    const base = pos.length / 3;
    const rr = R - side * 0.003;
    for (let i = 0; i <= n; i++) {
      const th = a0 + ((a1 - a0) * i) / n;
      for (const u of us) {
        const rad = rr + crown * (1 - u * u);
        const [zz, yy] = onWheel(zc, yc, rad, th);
        pos.push(x + (u * w) / 2, yy, k.z(zz));
      }
    }
    const m = us.length;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m - 1; j++) {
        const a = base + i * m + j;
        const b = a + m;
        if ((side === 0) === a1 < a0) idx.push(a, b, a + 1, a + 1, b, b + 1);
        else idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  k.add(role, g, colour);
}

export interface WheelSpec {
  /** Overall radius (to the tread) and the tyre's section radius. */
  r: number;
  tyre: number;
  spokes: number;
  /** Hub flanges' half spread (m). */
  flange: number;
  /** Tyre and rim colours; spokes chrome unless `wood`. */
  tyreColour?: number;
  rimColour?: number;
  rimRole?: Role;
  /** Wooden spokes, felloes and an iron tyre (a cart's wheel). */
  wood?: boolean;
}

/**
 * A spoked wheel at (x, zNose) standing on the ground: tyre, rim, hub and (near) the spokes, laced tangentially
 * from the two flanges (wire), or straight and thick (wood).
 */
export function spokedWheel(k: Kit, zNose: number, x: number, s: WheelSpec): void {
  const yc = s.r;
  const zc = k.z(zNose);
  const ringSeg = k.far ? 12 : 28;
  const torus = (R: number, t: number, radial: number, role: Role, colour?: number) =>
    k.add(role, new THREE.TorusGeometry(R, t, radial, ringSeg).rotateY(Math.PI / 2).translate(x, yc, zc), colour);
  if (s.wood) {
    // An iron tyre on wooden felloes.
    torus(s.r - s.tyre, s.tyre, k.far ? 3 : 4, 'black', IRON);
    torus(s.r - 2 * s.tyre - 0.02, 0.025, k.far ? 3 : 4, 'wood', TIMBER);
  } else {
    torus(s.r - s.tyre, s.tyre, k.far ? 3 : 6, 'tyre', s.tyreColour);
    if (!k.far) torus(s.r - 2 * s.tyre - 0.004, s.tyre * 0.42, 4, s.rimRole ?? 'chrome', s.rimColour);
  }
  const hubR = s.wood ? 0.06 : 0.018;
  k.add('chrome', new THREE.CylinderGeometry(hubR, hubR, s.flange * 2 + 0.02, k.far ? 5 : 8).rotateZ(Math.PI / 2).translate(x, yc, zc), s.wood ? IRON : undefined);
  if (k.far) return;
  const rimIn = s.wood ? s.r - 2 * s.tyre - 0.04 : s.r - 2 * s.tyre - 0.008;
  for (let i = 0; i < s.spokes; i++) {
    const th = (i / s.spokes) * Math.PI * 2;
    if (s.wood) {
      const [z1, y1] = onWheel(zNose, yc, rimIn, th);
      const [z0, y0] = onWheel(zNose, yc, hubR, th);
      rod(k, 'wood', [x, y0, z0], [x, y1, z1], 0.016, 4, TIMBER);
      continue;
    }
    // Alternate flanges; leading and trailing spokes cross (a tangent lacing).
    const side = i % 2 ? 1 : -1;
    const lead = (i >> 1) % 2 ? 1 : -1;
    const [z0, y0] = onWheel(zNose, yc, s.flange * 1.1 + 0.012, th + lead * 0.9);
    const [z1, y1] = onWheel(zNose, yc, rimIn, th);
    rod(k, 'chrome', [x + side * s.flange, y0, z0], [x, y1, z1], 0.0021, 3);
  }
}

/** A convex outline round sampled circles ([zNose, y, r]), for a chain case. */
function hullOf(circles: readonly (readonly [number, number, number])[]): [number, number][] {
  const pts: [number, number][] = [];
  for (const [z, y, r] of circles) for (let i = 0; i < 20; i++) pts.push([z + r * Math.cos((i / 20) * Math.PI * 2), y + r * Math.sin((i / 20) * Math.PI * 2)]);
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: [number, number][] = [];
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export type CycleKind = 'roadster' | 'trade';

/**
 * A bicycle: the gents' roadster (28 in wheels) or the tradesman's (a 20 in front wheel under a frame-mounted carrier
 * and basket). The frame takes the instance's paint ('body'); `frameColour` fixes it instead (the dressing's).
 */
export function bicycle(k: Kit, kind: CycleKind = 'roadster', frameColour?: number): void {
  const trade = kind === 'trade';
  const fr: Role = 'body';
  const fc = frameColour;
  const rR = 0.355;
  const rF = trade ? 0.255 : rR;
  const zF = trade ? 0.3 : 0.36;
  const zR = 1.44;
  const BB: P3 = [0, 0.3, 1.02];
  const ST: P3 = [0, 0.88, 1.19];
  const HT: P3 = [0, trade ? 0.86 : 0.9, 0.6];
  const HB: P3 = [0, trade ? 0.66 : 0.74, 0.535];
  const t = 0.0145;
  const wheel: WheelSpec = { r: rR, tyre: 0.019, spokes: 32, flange: 0.026, tyreColour: RUBBER };
  spokedWheel(k, zR, 0, wheel);
  spokedWheel(k, zF, 0, { ...wheel, r: rF, spokes: trade ? 28 : 32 });
  // The frame: top, down and seat tubes, the head tube, stays both sides.
  rod(k, fr, [0, HT[1] - 0.03, HT[2] - 0.01], [0, ST[1], ST[2] - 0.01], t, 8, fc);
  rod(k, fr, HB, BB, t * 1.1, 8, fc);
  rod(k, fr, BB, [0, ST[1] + 0.02, ST[2] + 0.005], t, 8, fc);
  rod(k, fr, HB, HT, t * 1.25, 8, fc);
  for (const s of [-1, 1]) {
    rod(k, fr, [s * 0.012, BB[1], BB[2]], [s * 0.055, rR, zR], t * 0.65, 6, fc);
    rod(k, fr, [s * 0.012, ST[1] - 0.02, ST[2]], [s * 0.055, rR, zR], t * 0.6, 6, fc);
    // The fork: blades down from the crown, curving forward to the axle.
    bend(k, fr, [[s * 0.035, HB[1] - 0.02, HB[2] - 0.01], [s * 0.05, (HB[1] + rF) / 2 + 0.02, (HB[2] + zF) / 2 + 0.01], [s * 0.052, rF, zF]], t * 0.7, 6, fc);
  }
  rod(k, fr, [-0.04, HB[1] - 0.02, HB[2] - 0.01], [0.04, HB[1] - 0.02, HB[2] - 0.01], 0.016, 6, fc);
  if (!k.far) {
    // The transfer: a plain gold band round the down tube, and a pinstripe at the head.
    const d = [BB[1] - HB[1], BB[2] - HB[2]] as const;
    rod(k, 'body', [0, HB[1] + d[0] * 0.35, HB[2] + d[1] * 0.35], [0, HB[1] + d[0] * 0.55, HB[2] + d[1] * 0.55], t * 1.18, 8, GOLD);
    rod(k, 'body', [0, HB[1] + 0.04, HB[2] + 0.016], [0, HB[1] + 0.06, HB[2] + 0.024], t * 1.35, 8, GOLD);
  }
  // Mudguards over both wheels, the rear's tip white with a red reflector.
  arcStrip(k, fr, zR, rR, 0, rR + 0.03, 0.05, 0.35, -2.05, 0.008, fc);
  if (!trade) arcStrip(k, fr, zF, rF, 0, rF + 0.03, 0.05, 0.9, -1.75, 0.008, fc);
  else arcStrip(k, fr, zF, rF, 0, rF + 0.03, 0.05, 0.6, -1.6, 0.008, fc);
  if (!k.far) {
    arcStrip(k, 'white', zR, rR, 0, rR + 0.031, 0.051, -1.75, -2.05, 0.008);
    const [rz, ry] = onWheel(zR, rR, rR + 0.045, -1.62);
    k.add('tail', new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10).rotateX(Math.PI / 2).rotateX(-0.05).translate(0, ry, k.z(rz)));
  }
  // The full chain case on the right, and the cranks and rubber pedals.
  const caseShape = polyShape(hullOf([[BB[2], BB[1], 0.115], [zR, rR, 0.075]]));
  k.profile(fr, caseShape, 0.04, k.far ? 0 : 0.012, 0.07, fc);
  const crank = 0.6;
  for (const s of [-1, 1]) {
    const a = crank + (s > 0 ? 0 : Math.PI);
    const pz = BB[2] + 0.165 * Math.sin(a);
    const py = BB[1] - 0.165 * Math.cos(a);
    rod(k, 'chrome', [s * 0.1, BB[1], BB[2]], [s * 0.11, py, pz], 0.008, 4);
    k.box('black', 0.085, 0.024, 0.05, s * 0.165, py, pz, RUBBER);
  }
  rod(k, 'chrome', [-0.1, BB[1], BB[2]], [0.1, BB[1], BB[2]], 0.02, 8);
  // The seat post, the sprung leather saddle (the coil springs behind), the stem and the North Road bars.
  rod(k, 'chrome', ST, [0, ST[1] + 0.09, ST[2] + 0.03], 0.012, 6);
  const sy = ST[1] + 0.12;
  k.add('seat', new THREE.SphereGeometry(0.1, k.far ? 6 : 12, k.far ? 3 : 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1.05).translate(0, sy, k.z(ST[2] + 0.07)), LEATHER);
  k.add('seat', new THREE.CylinderGeometry(0.028, 0.06, 0.15, k.far ? 4 : 8, 1).rotateX(-Math.PI / 2).scale(1, 0.45, 1).translate(0, sy + 0.012, k.z(ST[2] - 0.06)), LEATHER);
  if (!k.far) {
    for (const s of [-1, 1]) k.add('chrome', new THREE.TorusGeometry(0.016, 0.004, 3, 8).rotateX(Math.PI / 2).scale(1, 3.2, 1).translate(s * 0.05, sy - 0.045, k.z(ST[2] + 0.12)));
    rod(k, 'chrome', [-0.05, sy - 0.08, ST[2] + 0.12], [0.05, sy - 0.08, ST[2] + 0.12], 0.006, 4);
  }
  const stemTop: P3 = [0, HT[1] + 0.1, HT[2] + 0.035];
  rod(k, 'chrome', HT, stemTop, 0.012, 6);
  for (const s of [-1, 1]) {
    bend(k, 'chrome', [stemTop, [s * 0.12, stemTop[1], stemTop[2] - 0.035], [s * 0.23, stemTop[1] - 0.005, stemTop[2] + 0.02], [s * 0.27, stemTop[1] - 0.02, stemTop[2] + 0.13]], 0.011, 6);
    rod(k, 'black', [s * 0.27, stemTop[1] - 0.02, stemTop[2] + 0.12], [s * 0.272, stemTop[1] - 0.025, stemTop[2] + 0.23], 0.017, 6, RUBBER);
    if (!k.far) {
      // Rod brakes: a lever under each grip, the rods down to the stirrups that pull the blocks up on the rims.
      rod(k, 'chrome', [s * 0.25, stemTop[1] - 0.03, stemTop[2] + 0.1], [s * 0.2, stemTop[1] - 0.06, stemTop[2] + 0.18], 0.005, 4);
    }
  }
  if (!k.far) {
    // Front: down the head to the stirrup; the stirrup's arms each side of the tyre to the blocks.
    bend(k, 'chrome', [[0.05, stemTop[1] - 0.04, stemTop[2] + 0.04], [0.05, HB[1] + 0.02, HB[2] - 0.03], [0.05, HB[1] - 0.04, HB[2] - 0.04]], 0.0045, 4);
    const [fz, fy] = onWheel(zF, rF, rF - 0.03, 0.42);
    for (const s of [-1, 1]) {
      rod(k, 'chrome', [s * 0.04, HB[1] - 0.04, HB[2] - 0.05], [s * 0.032, fy, fz], 0.004, 4);
      k.box('black', 0.012, 0.022, 0.06, s * 0.028, fy, fz, RUBBER);
    }
    // Rear: along the down tube and under the bracket to the stirrup on the chainstays.
    bend(k, 'chrome', [[-0.05, stemTop[1] - 0.04, stemTop[2] + 0.04], [-0.03, HB[1] - 0.02, HB[2] + 0.02], [-0.03, BB[1] + 0.03, BB[2] - 0.06], [-0.03, BB[1] - 0.03, BB[2] + 0.05], [-0.03, 0.27, zR - 0.27]], 0.0045, 4);
    const [rz, ry] = onWheel(zR, rR, rR - 0.03, 2.1);
    for (const s of [-1, 1]) {
      rod(k, 'chrome', [s * 0.04, 0.31, zR - 0.27], [s * 0.032, ry, rz], 0.004, 4);
      k.box('black', 0.012, 0.022, 0.06, s * 0.028, ry, rz, RUBBER);
    }
    // A bell on the left of the bars.
    k.add('chrome', new THREE.SphereGeometry(0.024, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(-0.17, stemTop[1] + 0.008, k.z(stemTop[2] + 0.02)));
  }
  // The lamp on its bracket at the fork crown (a black drum, the glass forward).
  const lampZ = HB[2] - 0.11;
  const lampY = trade ? HB[1] + 0.05 : HB[1] + 0.02;
  rod(k, 'black', [0, lampY, lampZ + 0.04], [0, HB[1] - 0.01, HB[2] - 0.02], 0.006, 4);
  k.cyl('black', 0.045, 0.04, 0.08, 'z', 0, lampY, lampZ, 10);
  if (!k.far) k.cyl('light', 0.038, 0.038, 0.012, 'z', 0, lampY, lampZ - 0.042, 10);
  if (trade) {
    // The carrier on the head, a wicker basket on it; a stand under it.
    const cy = 0.66;
    k.box('black', 0.42, 0.018, 0.4, 0, cy, zF - 0.02, IRON);
    for (const s of [-1, 1]) rod(k, 'black', [s * 0.18, cy, zF + 0.16], [s * 0.04, HB[1] + 0.02, HB[2] - 0.01], 0.008, 4, IRON);
    k.box('wood', 0.46, 0.3, 0.42, 0, cy + 0.16, zF - 0.02, WICKER);
    if (!k.far) {
      // The weave: darker bands round the basket, and its rim.
      for (const yy of [0.06, 0.15, 0.24]) k.box('wood', 0.47, 0.018, 0.43, 0, cy + 0.01 + yy, zF - 0.02, 0x8a6a3e);
      k.box('wood', 0.48, 0.025, 0.44, 0, cy + 0.31, zF - 0.02, 0x7e5e35);
      // A plate in the frame (the dressing's sign goes on it).
      k.add(fr, new THREE.BoxGeometry(0.008, 0.16, 0.42).translate(0, 0.6, k.z(0.82)), 0xf3f0e6);
    }
  }
}

/** A coachbuilt pram on four wire wheels on C-springs, its hood up. */
export function pram(k: Kit): void {
  const r = 0.2;
  for (const zz of [0.2, 0.9])
    for (const sx of [-1, 1]) spokedWheel(k, zz, sx * 0.27, { r, tyre: 0.014, spokes: 16, flange: 0.012, tyreColour: 0xe3ded2 });
  for (const sx of [-1, 1]) rod(k, 'chrome', [sx * 0.27, r, 0.2], [sx * 0.27, r, 0.9], 0.008, 5);
  rod(k, 'chrome', [-0.27, r, 0.2], [0.27, r, 0.2], 0.006, 4);
  rod(k, 'chrome', [-0.27, r, 0.9], [0.27, r, 0.9], 0.006, 4);
  // The C-springs: a leaf each corner from the axle up to the body.
  if (!k.far)
    for (const zz of [0.24, 0.86])
      for (const sx of [-1, 1]) {
        const dir = zz < 0.5 ? 1 : -1;
        bend(k, 'chrome', [[sx * 0.24, r + 0.01, zz], [sx * 0.24, r + 0.12, zz - dir * 0.08], [sx * 0.24, r + 0.25, zz - dir * 0.02], [sx * 0.22, 0.5, zz + dir * 0.06]], 0.009, 4);
      }
  // The body: deep and boat-shaped, the ends rounded.
  const body = polyShape([[0.14, 0.5], [0.08, 0.58], [0.06, 0.72], [0.09, 0.83], [0.2, 0.84], [0.95, 0.84], [1.0, 0.76], [0.99, 0.6], [0.93, 0.51], [0.55, 0.47]]);
  k.profile('body', body, 0.46, 0.05);
  if (!k.far) {
    // A cream coachline round the sides, the apron's edge and a chrome beading on top.
    for (const sx of [-1, 1]) k.box('cream', 0.006, 0.014, 0.8, sx * 0.231, 0.76, 0.54);
    rod(k, 'chrome', [-0.2, 0.845, 0.12], [0.2, 0.845, 0.12], 0.008, 4);
    k.box('canvas', 0.4, 0.01, 0.44, 0, 0.845, 0.36, 0x2b2e33);
  }
  // The hood up over the head end, on its folding irons.
  k.add('body', new THREE.SphereGeometry(0.29, k.far ? 6 : 14, k.far ? 3 : 6, 0, Math.PI, 0, Math.PI / 2).rotateY(Math.PI / 2).scale(0.8, 0.9, 1.0).translate(0, 0.84, k.z(0.72)));
  if (!k.far)
    for (const a of [0.35, 0.8, 1.25]) {
      const [hz, hy] = [0.72 + 0.29 * Math.cos(a) * 0.95, 0.84 + 0.29 * 0.9 * Math.sin(a)];
      for (const sx of [-1, 1]) rod(k, 'chrome', [sx * 0.235, hy, hz], [sx * 0.2, 0.84, 0.72], 0.0045, 4);
    }
  // The handle on its chrome stays, a white grip.
  for (const sx of [-1, 1]) rod(k, 'chrome', [sx * 0.2, 0.8, 0.96], [sx * 0.2, 1.04, 1.09], 0.011, 6);
  rod(k, 'white', [-0.23, 1.05, 1.1], [0.23, 1.05, 1.1], 0.016, 8, 0xf2efe6);
}

/** A costermonger's two-wheeled hand cart: wooden wheels, a slatted bed with raised sides, shafts and a prop. */
export function handcart(k: Kit): void {
  const r = 0.42;
  for (const sx of [-1, 1]) spokedWheel(k, 1.3, sx * 0.5, { r, tyre: 0.018, spokes: 10, flange: 0.05, wood: true });
  rod(k, 'black', [-0.52, r, 1.3], [0.52, r, 1.3], 0.022, 6, IRON);
  // The bed: slats across on two bearers, raised boards each side and at the back.
  for (const sx of [-1, 1]) k.box('wood', 0.07, 0.07, 1.75, sx * 0.36, 0.6, 1.4, 0x7d5733);
  if (k.far) k.box('wood', 0.86, 0.05, 1.6, 0, 0.66, 1.45, TIMBER);
  else for (let i = 0; i < 11; i++) k.box('wood', 0.86, 0.035, 0.13, 0, 0.66, 0.65 + i * 0.145, i % 2 ? TIMBER : 0xa47a4a);
  for (const sx of [-1, 1]) {
    k.box('wood', 0.035, 0.2, 1.6, sx * 0.43, 0.78, 1.45, 0x8c6239);
    if (!k.far) for (const zz of [0.68, 1.45, 2.22]) k.box('black', 0.04, 0.22, 0.03, sx * 0.44, 0.78, zz, IRON);
  }
  k.box('wood', 0.86, 0.2, 0.035, 0, 0.78, 2.26, 0x8c6239);
  // The shafts forward, joined by a handle bar; the prop leg under them.
  for (const sx of [-1, 1]) rod(k, 'wood', [sx * 0.32, 0.6, 0.62], [sx * 0.3, 0.45, 0.02], 0.025, 6, 0x7d5733);
  rod(k, 'wood', [-0.32, 0.46, 0.06], [0.32, 0.46, 0.06], 0.02, 6, 0x7d5733);
  rod(k, 'wood', [0, 0.6, 0.55], [0, 0.02, 0.5], 0.025, 5, 0x7d5733);
  // The load: a box of greengrocery under a tarpaulin, one corner turned back.
  k.box('canvas', 0.7, 0.28, 0.6, 0, 0.82, 1.45, 0x4f5a3c);
  if (!k.far) k.box('wood', 0.3, 0.16, 0.28, 0.18, 0.76, 1.9, 0xb08454);
}
