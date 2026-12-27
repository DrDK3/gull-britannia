/**
 * Gull Britannia: (faces) what a body is made of, for the street's people (./people.ts) and the named cast
 * (src/gull/view/figures.ts) alike: one surface for a trunk from the neck to its hem, one for an arm from the
 * shoulder's cap to the cuff, a skull with a face in it, and hair and hats that are that skull's own surface a little
 * further out. Before, a head was a ball with a ball for a jaw, hair a hemisphere through the ears, a shoulder a ball
 * beside a tube, and a shirt front a card hung on the chest.
 *
 * Frame: forward -z, up +y, right +x, metres. An angle round a body is 0 at the front and grows towards +x (the
 * right), π at the back. Nothing here knows about colours or joints.
 */
import * as THREE from 'three';

/** One cross-section: its height, half its width, how far it reaches forward and back of its own line, and that line's z. */
export type Section = readonly [y: number, half: number, front: number, back: number, z?: number];
export type P3 = [number, number, number];
/** A surface by the angle round it and the height up it. */
export type Surface = (a: number, y: number) => P3;

const { sin, cos, abs, sign, pow, exp, min, max, PI } = Math;
const clamp = (x: number, a: number, b: number) => min(b, max(a, x));
/** GLSL's smoothstep. */
export const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Round a cross-section: a superellipse, so that a chest is squarer than a barrel (`sq` 2 is an ellipse), as (x, z)
 * for a half width of 1 and depths of 1.
 */
function round(a: number, sq: number): [number, number] {
  const s = sin(a);
  const c = cos(a);
  return [sign(s) * pow(abs(s), 2 / sq), -sign(c) * pow(abs(c), 2 / sq)];
}

/** The sections of a body at a height, by a curve through them that never overshoots (a waist stays a waist). */
export function sectionAt(sections: readonly Section[], y: number): [half: number, front: number, back: number, z: number] {
  const n = sections.length;
  const up = sections[n - 1]![0] > sections[0]![0] ? 1 : -1;
  let i = 0;
  while (i < n - 2 && (y - sections[i + 1]![0]) * up > 0) i++;
  const p = sections[i]!;
  const q = sections[i + 1]!;
  const h = q[0] - p[0];
  const t = h === 0 ? 0 : clamp((y - p[0]) / h, 0, 1);
  const out: [number, number, number, number] = [0, 0, 0, 0];
  for (let k = 1; k <= 4; k++) {
    const v = (j: number) => sections[clamp(j, 0, n - 1)]![k] ?? 0;
    const slope = (j: number) => (j < 0 || j >= n - 1 ? 0 : (v(j + 1) - v(j)) / (sections[j + 1]![0] - sections[j]![0] || 1));
    // A tangent is nothing where the curve turns, and the lesser of its two sides elsewhere.
    const tangent = (j: number) => {
      const [a, b] = [slope(j - 1), slope(j)];
      if (j === 0) return b;
      if (j === n - 1) return a;
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    };
    const [t2, t3] = [t * t, t * t * t];
    out[k - 1] = (2 * t3 - 3 * t2 + 1) * v(i) + (t3 - 2 * t2 + t) * h * tangent(i) + (3 * t2 - 2 * t3) * v(i + 1) + (t3 - t2) * h * tangent(i + 1);
  }
  return out;
}

/** A body's surface through its sections, squarer than an ellipse by `sq`, about x = `x0`. */
export function through(sections: readonly Section[], sq = 2, x0 = 0): Surface {
  return (a, y) => {
    const [half, front, back, z] = sectionAt(sections, y);
    const [x, d] = round(a, sq);
    return [x0 + x * max(0, half), y, z + d * max(0, d < 0 ? front : back)];
  };
}

/** Which way a surface faces at a place (out of the body), and the place. */
function facing(s: Surface, a: number, y: number): { p: P3; n: P3 } {
  const d = 0.02;
  const h = 0.002;
  const p = s(a, y);
  const [a0, a1, y0, y1] = [s(a - d, y), s(a + d, y), s(a, y - h), s(a, y + h)];
  const u = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]] as const;
  const v = [y1[0] - y0[0], y1[1] - y0[1], y1[2] - y0[2]] as const;
  const n: P3 = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]];
  const l = Math.hypot(...n);
  if (l < 1e-9) return { p, n: [0, y > 1 ? 1 : -1, 0] };
  // (u runs to the right seen from the front, which is anticlockwise seen from below: turned to face out.)
  const out = n[0] * (p[0] || 0) + n[2] * p[2] + n[1] * 1e-6 >= 0 ? 1 : -1;
  return { p, n: [(n[0] / l) * out, (n[1] / l) * out, (n[2] / l) * out] };
}

/** The same surface further out along the way it faces, by a distance that may change over it: hair, cloth, a hat. */
export function outside(s: Surface, by: number | ((a: number, y: number) => number)): Surface {
  return (a, y) => {
    const { p, n } = facing(s, a, y);
    const d = typeof by === 'number' ? by : by(a, y);
    return [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d];
  };
}

/** The angles round a body: `n` of them evenly, one at the front, for a closed ring. */
export const evenly = (n: number): number[] => Array.from({ length: n }, (_, i) => (i / n) * 2 * PI - PI + (n % 2 ? PI / n : 0));
/** The angles of a ring closer together where more happens: those given for the right side (0 to π), and their like on the left. */
export const bothSides = (right: readonly number[]): number[] => {
  const left = right.filter((a) => a > 1e-6 && a < PI - 1e-6).map((a) => -a).reverse();
  return [...left, ...right];
};

/**
 * Triangles over rows of points, bottom to top: each row the same number of points from one side round to the other.
 * `closed` joins the last to the first; a row that is all one point (a crown, a fingertip) makes no empty triangles.
 * Facing outwards for a body whose rows go up and run from the left by the front to the right; `inward` turns it over.
 */
export function skinOver(rows: readonly (readonly P3[])[], closed = true, inward = false): THREE.BufferGeometry {
  const w = rows[0]!.length;
  const pos: number[] = [];
  for (const r of rows) for (const p of r) pos.push(p[0], p[1], p[2]);
  const idx: number[] = [];
  const same = (i: number, j: number) => abs(pos[i * 3]! - pos[j * 3]!) + abs(pos[i * 3 + 1]! - pos[j * 3 + 1]!) + abs(pos[i * 3 + 2]! - pos[j * 3 + 2]!) < 1e-6;
  for (let r = 0; r < rows.length - 1; r++) {
    for (let k = 0; k < (closed ? w : w - 1); k++) {
      const a = r * w + k;
      const b = r * w + ((k + 1) % w);
      const c = a + w;
      const d = b + w;
      const put = (x: number, y: number, z: number) => {
        if (!same(x, y) && !same(y, z) && !same(x, z)) idx.push(...(inward ? [x, z, y] : [x, y, z]));
      };
      put(a, c, b);
      put(b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  smoothNormals(g);
  return g;
}

/** Smooth normals, shared by vertices at one place (a crown's, a seam's), so that no line shows where a ring closes. */
function smoothNormals(g: THREE.BufferGeometry): void {
  g.computeVertexNormals();
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const at = new Map<string, number[]>();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`;
    const list = at.get(key);
    if (list) list.push(i);
    else at.set(key, [i]);
  }
  for (const list of at.values()) {
    if (list.length < 2) continue;
    const s = [0, 0, 0];
    for (const i of list) for (let k = 0; k < 3; k++) s[k]! += n.getComponent(i, k);
    const l = Math.hypot(s[0]!, s[1]!, s[2]!) || 1;
    for (const i of list) n.setXYZ(i, s[0]! / l, s[1]! / l, s[2]! / l);
  }
}

/** A surface as triangles: its heights bottom to top, and the angles round it. */
export const wrap = (s: Surface, ys: readonly number[], angles: readonly number[], inward = false): THREE.BufferGeometry =>
  skinOver(ys.map((y) => angles.map((a) => s(a, y))), true, inward);

// ------------------------------------------------------------------ a limb

/**
 * A limb hung from a joint at (x, y0, z0): its top is half of an egg that is as round about the joint's axis (left to
 * right) as a wheel, so that however far the limb swings forward or back its top is where it was, and never leaves the
 * body or stands off it. `rings`: height, half width, half depth, and the line's shift in x and z, going down.
 */
export type LimbRing = readonly [y: number, rx: number, rz: number, dx?: number, dz?: number];
export function limb(x: number, joint: number, rings: readonly LimbRing[], seg: number, o: { cap?: number; foot?: number; z?: number; turnedIn?: boolean; sq?: number; slope?: number } = {}): THREE.BufferGeometry {
  const top = rings[0]!;
  const low = rings[rings.length - 1]!;
  const rows: P3[][] = [];
  const sq = o.sq ?? 2;
  const angles = evenly(seg);
  const ring = (y: number, rx: number, rz: number, dx = 0, dz = 0) => angles.map((a): P3 => {
    const [px, pz] = round(a, sq);
    // `slope`: deeper on the side of the body than outboard, most at the joint and gone SHOULDER_M below it.
    const egg = 1 - (o.slope ?? 0) * sign(x) * px * (1 - ease(0, SHOULDER_M, joint - y));
    return [x + dx + px * rx, y, (o.z ?? 0) + dz + pz * rz * egg];
  });
  // Going up: the end first (closed by half an egg, or turned in as a cuff or a trouser's hem is), then the rings.
  if (o.foot) for (let i = 0; i < o.foot; i++) {
    const t = (i / o.foot) * (PI / 2);
    rows.push(ring(low[0] - cos(t) * low[2], low[1] * sin(t), low[2] * sin(t), low[3], low[4]));
  } else if (o.turnedIn) rows.push(ring(low[0] + 0.012, low[1] * 0.8, low[2] * 0.8, low[3], low[4]), ring(low[0], low[1] * 0.93, low[2] * 0.93, low[3], low[4]));
  for (let i = rings.length - 1; i >= 0; i--) rows.push(ring(...rings[i]!));
  const cap = o.cap ?? 0;
  if (o.slope) {
    // A shoulder: turned about the joint's axis whole, highest where it leaves the trunk and falling away outwards.
    const first = rows[rows.length - 1]!;
    for (let i = 1; i <= cap; i++) {
      const t = (i / cap) * (PI / 2);
      rows.push(first.map((p): P3 => [p[0], joint + sin(t) * abs(p[2] - (o.z ?? 0)), (o.z ?? 0) + cos(t) * (p[2] - (o.z ?? 0))]));
    }
  } else for (let i = 1; i <= cap; i++) {
    const t = (i / cap) * (PI / 2);
    rows.push(ring(joint + sin(t) * top[2], top[1] * cos(t), top[2] * cos(t), top[3], top[4]));
  }
  return skinOver(rows);
}

/** How far below the joint a shoulder's own shape goes (m). */
const SHOULDER_M = 0.17;

/** A band laid on a surface along a path of (angle, height) on it: a sling, a strap. Closed underneath by its own edges. */
export function strap(s: Surface, path: readonly (readonly [a: number, y: number])[], width: number, thick = 0.004): THREE.BufferGeometry {
  return ribbon(path.map(([a, y]) => facing(s, a, y)), width, thick);
}

/** A flat band through places, each with the way it faces: `thick` proud of them, its edges running down to them. */
export function ribbon(at: readonly { p: P3; n: P3 }[], width: number, thick = 0.004): THREE.BufferGeometry {
  const rows = at.map(({ p, n }, i) => {
    const q = at[min(at.length - 1, i + 1)]!.p;
    const r = at[max(0, i - 1)]!.p;
    const t = [q[0] - r[0], q[1] - r[1], q[2] - r[2]] as const;
    const side = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
    const l = Math.hypot(side[0]!, side[1]!, side[2]!) || 1;
    const put = (w: number, up: number): P3 => [p[0] + (side[0]! / l) * w + n[0] * up, p[1] + (side[1]! / l) * w + n[1] * up, p[2] + (side[2]! / l) * w + n[2] * up];
    const h = width / 2;
    return [put(h, -0.006), put(h * 0.94, thick), put(-h * 0.94, thick), put(-h, -0.006)];
  });
  const g = skinOver(rows, false);
  return g;
}

// ------------------------------------------------------------------ a head

/** What makes one head another, as multiples of the reference (1). */
export interface Head {
  /** Where the chin's underside and the crown are (m). */
  chin: number;
  crown: number;
  /** The whole head's line in z. */
  z?: number;
  width?: number;
  nose?: number;
  jaw?: number;
  /** A second chin. */
  jowl?: boolean;
  /** Fuller cheeks. */
  cheeks?: boolean;
}

/** The reference head, 0 at the chin's underside and 1 at the crown: half width, front and back in heads. */
const SKULL: readonly Section[] = [
  [0, 0, 0, 0, -0.215],
  [0.03, 0.105, 0.115, 0.13, -0.215],
  [0.085, 0.18, 0.225, 0.27, -0.16],
  [0.165, 0.245, 0.31, 0.33, -0.1],
  [0.27, 0.297, 0.365, 0.35, -0.05],
  [0.36, 0.326, 0.395, 0.375, -0.02],
  [0.47, 0.35, 0.41, 0.405, 0],
  [0.58, 0.36, 0.415, 0.44, 0],
  [0.68, 0.363, 0.422, 0.452, 0],
  [0.78, 0.36, 0.413, 0.444, 0],
  [0.87, 0.327, 0.37, 0.402, 0.004],
  [0.935, 0.258, 0.285, 0.317, 0.01],
  [0.975, 0.168, 0.182, 0.208, 0.014],
  [0.994, 0.08, 0.085, 0.1, 0.016],
  [1, 0, 0, 0, 0.016],
];
/** Where things are on that face, in heads up from the chin's underside. */
export const FACE = { mouth: 0.292, lip: 0.327, noseBase: 0.362, noseTip: 0.408, eye: 0.565, brow: 0.668, eyeX: 0.155, ear: 0.52 } as const;

const bump = (d: number, w: number) => exp(-(d / w) * (d / w));
/** How far the nose stands out along its ridge, from the bridge down (heads). */
const NOSE: readonly (readonly [number, number])[] = [[0.34, 0], [0.362, 0.035], [0.385, 0.088], [0.41, 0.1], [0.45, 0.076], [0.5, 0.05], [0.56, 0.028], [0.61, 0.013], [0.66, 0]];
const along = (t: readonly (readonly [number, number])[], v: number): number => {
  if (v <= t[0]![0] || v >= t[t.length - 1]![0]) return 0;
  let i = 0;
  while (t[i + 1]![0] < v) i++;
  const [p, q] = [t[i]!, t[i + 1]!];
  return p[1] + ((q[1] - p[1]) * (v - p[0])) / (q[0] - p[0]);
};

/** A head's surface: the skull and jaw with the brow, sockets, nose, cheeks, lips and chin in it. */
export function headSurface(h: Head, features = true): Surface {
  const H = h.crown - h.chin;
  const W = h.width ?? 1;
  const J = h.jaw ?? 1;
  const N = h.nose ?? 1;
  return (a, y) => {
    const v = clamp((y - h.chin) / H, 0, 1);
    const [half, front, back, z] = sectionAt(SKULL, v);
    const jaw = 1 + (J - 1) * (1 - ease(0.3, 0.55, v)) * 1.1;
    const [ux, uz] = round(a, 2.25);
    const x = ux * half * W * jaw;
    let d = z + uz * (uz < 0 ? front : back);
    if (uz < 0 && features) {
      const m = abs(x / W);
      // The nose: a narrow bridge that widens to the tip and its wings.
      const wide = 0.036 + 0.036 * (1 - ease(0.38, 0.52, v));
      d -= along(NOSE, v) * N * pow(max(0, 1 - m / (wide * (0.75 + 0.25 * N) * 1.7)), 1.15);
      // The sockets under the brow, the cheekbones, the lips with the hollow over the chin, the chin.
      d += 0.03 * bump(m - 0.155, 0.075) * bump(v - 0.575, 0.05);
      d -= 0.016 * bump(m - 0.13, 0.12) * bump(v - 0.672, 0.032);
      d -= (h.cheeks ? 0.034 : 0.012) * bump(m - 0.215, 0.085) * bump(v - 0.44, 0.075);
      d -= 0.02 * bump(m, 0.085) * bump(v - 0.297, 0.04);
      d += 0.012 * bump(m, 0.08) * bump(v - 0.205, 0.025);
      d -= 0.02 * bump(m, 0.09) * bump(v - 0.125, 0.05);
    }
    if (h.jowl) d -= 0.0 + 0.05 * (uz < 0 ? 1 : 0) * bump(v - 0.03, 0.06) * bump(ux, 0.8);
    return [x * H, y, (h.z ?? 0) + d * H];
  };
}

/** The angle at which a head's surface has a given x (in heads from its middle), on its front. */
export const angleOf = (x: number, half = 0.36): number => Math.asin(pow(clamp(x / half, 0, 1), 2.25 / 2));

/** The columns of a face: the ridge of the nose, its wings, the eyes' middles, the cheekbone, the temple, the ear, the back. */
export const FACE_COLUMNS = bothSides([0, angleOf(0.042), angleOf(0.09), angleOf(0.15), angleOf(0.215), angleOf(0.285), 1.25, 1.62, 2.1, 2.62, PI]);
/** The heights of a face, in heads: closest about the nose's tip, the lips and the eyes. It stops under the hair. */
export const FACE_ROWS = [0, 0.032, 0.085, 0.145, 0.205, 0.255, 0.297, 0.335, 0.362, 0.386, 0.41, 0.46, 0.515, 0.565, 0.615, 0.67, 0.75, 0.88] as const;

export const headAt = (h: Head, v: number): number => h.chin + (h.crown - h.chin) * v;

/**
 * Hair: the head's own surface lifted off it, from the hairline up over the crown. `line` is the hairline (heads up
 * from the chin) round the head by angle, from the front (0) to the back (π); `thick` how far it stands off (heads).
 */
export interface Hair {
  line: readonly (readonly [a: number, v: number])[];
  thick: (a: number, v: number) => number;
  /** Where it stops (heads): the crown, unless a hat hides what is over it. */
  top?: number;
}
const lineAt = (line: Hair['line'], a: number): number => {
  const m = abs(a);
  let i = 0;
  while (i < line.length - 2 && line[i + 1]![0] < m) i++;
  const [p, q] = [line[i]!, line[i + 1]!];
  const t = clamp((m - p[0]) / (q[0] - p[0]), 0, 1);
  return p[1] + (q[1] - p[1]) * t;
};
export function hairOver(h: Head, hair: Hair, angles: readonly number[], rows: readonly number[], through?: readonly number[]): THREE.BufferGeometry {
  const plain = headSurface(h, false);
  const H = h.crown - h.chin;
  const top = hair.top ?? 1;
  return skinOver(rows.map((t, row) => angles.map((a): P3 => {
    const low = lineAt(hair.line, a);
    // Up the head by the angle from the crown, not by height, or the top of the head has no rows on it.
    const v = through ? max(low, through[row]!) : top >= 1 ? low + (1 - low) * sin((t * PI) / 2) : low + (top - low) * t;
    const lift = hair.thick(a, v) * H * ease(-0.08, 0.3, t);
    if (v > 0.985) {
      const p = plain(a, headAt(h, 0.9995));
      return [p[0], p[1] + hair.thick(PI / 2, 1) * H, p[2]];
    }
    const { p, n } = facing(plain, a, headAt(h, v));
    return [p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift];
  })));
}

/** A band or a crown on a head: rings of (height in heads, how far outside the head at `v0`, a drop in z), for a hat. */
export function hatRing(h: Head, v0: number): (grow: number, dz?: number, growZ?: number) => Section {
  const H = h.crown - h.chin;
  const [half, front, back, z] = sectionAt(SKULL, v0);
  return (grow, dz = 0, growZ = grow) => [0, half * (h.width ?? 1) * H + grow, front * H + growZ, back * H + growZ, (h.z ?? 0) + z * H + dz];
}

/** An ear: a thin shell with a rim and a hollow, standing back from the cheek. */
export function ear(h: Head, side: number, size = 1, fine = true): THREE.BufferGeometry {
  const H = h.crown - h.chin;
  const s = headSurface(h, false);
  const at = s(side * 1.66, headAt(h, FACE.ear));
  const [tall, deep] = [0.142 * H * (0.6 + 0.4 * size), 0.082 * H * (0.6 + 0.4 * size)];
  const out = 0.07 * H * size;
  const angles = evenly(fine ? 9 : 5);
  const oval = (k: number, x: number, dz = 0): P3[] => angles.map((a) => [x, sin(a) * tall * k * (sin(a) > 0 ? 1.05 : 0.95) + 0, cos(a) * deep * k * (sin(a) > 0 ? 1.1 : 0.8) + dz]);
  const rows = fine ? [oval(0.7, -0.012 * H), oval(1, out * 0.75), oval(0.86, out), oval(0.55, out * 0.55), oval(0, out * 0.5)] : [oval(0.75, -0.012 * H), oval(0.95, out), oval(0, out * 0.8)];
  const g = skinOver(rows, true, false);
  // Built for the right ear facing +x; leant back, turned out behind, and put on the head.
  g.rotateX(-0.16).rotateY(0.28);
  if (side < 0) mirror(g);
  return g.translate(at[0], at[1], at[2] + 0.02 * H);
}

/** Left for right, still facing outwards. */
export function mirror(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.scale(-1, 1, 1);
  const ix = g.index!;
  for (let i = 0; i < ix.count; i += 3) {
    const b = ix.getX(i + 1);
    ix.setX(i + 1, ix.getX(i + 2));
    ix.setX(i + 2, b);
  }
  return g;
}

/**
 * Something painted on a face or a chest: a convex outline in (x, y) seen from the front, laid on the surface's front
 * `over` metres proud of it, cut into `n` slices across so that it follows the curve.
 */
export function laid(front: (x: number, y: number) => number, outline: (t: number) => readonly [x: number, low: number, high: number], n: number, over: number): THREE.BufferGeometry {
  const rows: P3[][] = [[], []];
  for (let i = 0; i <= n; i++) {
    const [x, low, high] = outline(i / n);
    rows[0]!.push([x, low, front(x, low) - over]);
    rows[1]!.push([x, high, front(x, high) - over]);
  }
  const g = skinOver(rows, false);
  return g;
}

/** Where a surface's front is at (x, y): the z of it, found by its angle. */
export function frontOf(s: Surface): (x: number, y: number) => number {
  return (x, y) => {
    let [lo, hi] = [-PI / 2, PI / 2];
    for (let i = 0; i < 26; i++) {
      const m = (lo + hi) / 2;
      if (s(m, y)[0] < x) lo = m;
      else hi = m;
    }
    return s((lo + hi) / 2, y)[2];
  };
}

/** A shoe or a boot's foot: from the heel to the toe, flat below with a heel to it, high at the instep. `at` is the ankle's x. */
export interface Shoe {
  x: number;
  heel: number;
  toe: number;
  half: number;
  /** How high it stands at the ankle, and how thick its heel is. */
  high: number;
  block: number;
  /** A narrow toe (a woman's shoe). */
  narrow?: boolean;
}
export function shoe(s: Shoe, seg: number): THREE.BufferGeometry {
  const L = s.heel + s.toe;
  // Along the foot from the heel: half width, the underside, the top.
  const cuts: [t: number, half: number, low: number, high: number][] = [
    [0, 0.45, 0.25, 0.7],
    [0.03, 0.66, 0, 0.92],
    [0.22, 0.74, 0, 1],
    [0.3, 0.7, 1, 0.98],
    [0.45, 0.76, 1, 0.78],
    [0.66, 1, 0.12, 0.56],
    [0.84, s.narrow ? 0.68 : 0.9, 0.1, 0.44],
    [0.96, s.narrow ? 0.3 : 0.56, 0.2, 0.33],
    [1, 0.1, 0.24, 0.29],
  ];
  const angles = evenly(seg);
  const rows = (seg < 7 ? cuts.filter((_, i) => i !== 7 && i !== 3 && i !== 1) : cuts).map(([t, half, low, high]) => {
    const y0 = low > 0.9 ? s.block : low * s.high * 0.3;
    const y1 = high * s.high;
    return angles.map((a): P3 => {
      // Flat below, round above.
      const [ux, uy] = [sin(a), cos(a)];
      const x = sign(ux) * pow(abs(ux), uy < 0 ? 0.45 : 0.85) * half * s.half;
      return [s.x + x, uy < 0 ? y0 : y0 + (y1 - y0) * pow(uy, 0.8), s.heel - t * L];
    });
  });
  const ends = (r: P3[]): P3[] => {
    const c = r.reduce<P3>((q, p) => [q[0] + p[0] / r.length, q[1] + p[1] / r.length, q[2] + p[2] / r.length], [0, 0, 0]);
    return r.map(() => [...c] as P3);
  };
  return outward(skinOver([ends(rows[0]!), ...rows, ends(rows[rows.length - 1]!)]));
}

/** Turn a closed mesh's faces out, by the sign of its volume. */
export function outward(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const ix = g.index!;
  let vol = 0;
  for (let i = 0; i < ix.count; i += 3) {
    const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
    vol += p.getX(a) * (p.getY(b) * p.getZ(c) - p.getZ(b) * p.getY(c)) - p.getY(a) * (p.getX(b) * p.getZ(c) - p.getZ(b) * p.getX(c)) + p.getZ(a) * (p.getX(b) * p.getY(c) - p.getY(b) * p.getX(c));
  }
  if (vol >= 0) return g;
  for (let i = 0; i < ix.count; i += 3) {
    const b = ix.getX(i + 1);
    ix.setX(i + 1, ix.getX(i + 2));
    ix.setX(i + 2, b);
  }
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

/**
 * A hand hanging at (x, y, z) from its wrist, the palm to the thigh, the fingers a little curled forward, and its thumb
 * on the side that is forward: which is what tells a hand from a paddle. `side` is -1 for the left.
 */
export function hand(x: number, wrist: number, z: number, side: number, k = 1, fingers = true): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const at = (dx: number, dy: number, dz: number): P3 => [x + side * dx * k, wrist - dy * k, z + dz * k];
  const tube = (pts: readonly (readonly [dx: number, dy: number, dz: number, rx: number, rz: number])[], seg: number) => {
    const angles = evenly(seg);
    const rows = [...pts].reverse().map(([dx, dy, dz, rx, rz]) => angles.map((a): P3 => {
      const c = at(dx, dy, dz);
      return [c[0] + sin(a) * rx * k, c[1], c[2] - cos(a) * rz * k];
    }));
    out.push(skinOver(rows));
  };
  // The palm; the four fingers (or one mitten of them, further off); the thumb.
  tube([[0, -0.012, 0.004, 0.0205, 0.0245], [0, 0.012, 0.002, 0.018, 0.027], [0.002, 0.04, -0.002, 0.0175, 0.04], [0.002, 0.07, -0.002, 0.015, 0.041], ...(fingers ? [[0.002, 0.082, -0.002, 0.009, 0.034] as const] : [[-0.002, 0.1, -0.004, 0.0125, 0.036] as const, [-0.008, 0.126, -0.006, 0.009, 0.024] as const, [-0.01, 0.132, -0.006, 0, 0] as const])], fingers ? 7 : 5);
  if (fingers) for (const [dz, len] of [[-0.031, 0.052], [-0.0105, 0.06], [0.01, 0.055], [0.029, 0.042]] as const) {
    tube([[0.002, 0.07, dz, 0.0096, 0.0102], [-0.001, 0.07 + len * 0.5, dz - 0.001, 0.009, 0.0095], [-0.009, 0.07 + len, dz - 0.003, 0.0065, 0.007], [-0.011, 0.074 + len, dz - 0.003, 0, 0]], 4);
  }
  tube([[-0.001, 0.014, -0.02, 0.0115, 0.013], [-0.007, 0.042, -0.046, 0.0105, 0.0125], [-0.011, 0.072, -0.058, 0.0085, 0.0095], [-0.012, 0.082, -0.06, 0, 0]], fingers ? 5 : 4);
  return out;
}

/**
 * (portrait) The same hand closed on something: the fingers turned towards the palm at the knuckles and again at the middle joint,
 * as the street's shader closes them (people.ts, `grip`); the thumb is left along the other side of what is held.
 */
export function closed(parts: THREE.BufferGeometry[], x: number, wrist: number, z: number, side: number, k = 1): THREE.BufferGeometry[] {
  const bend = (g: THREE.BufferGeometry, y0: number, by: number) => {
    const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
    const [c, s] = [cos(-side * by), sin(-side * by)];
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) >= y0 || p.getZ(i) < z - 0.047 * k) continue;
      const [dx, dy] = [p.getX(i) - x, p.getY(i) - y0];
      p.setXY(i, x + dx * c - dy * s, y0 + dx * s + dy * c);
      if (n) n.setXY(i, n.getX(i) * c - n.getY(i) * s, n.getX(i) * s + n.getY(i) * c);
    }
  };
  for (const g of parts) {
    bend(g, wrist - 0.103 * k, 1.1);
    bend(g, wrist - 0.07 * k, 1.1);
  }
  return parts;
}

/** Hairlines (heads up from the chin) round the head from the front to the back. */
export const SHORT: Hair['line'] = [[0, 0.845], [0.45, 0.86], [0.75, 0.83], [0.98, 0.72], [1.2, 0.6], [1.32, 0.5], [1.45, 0.52], [1.55, 0.685], [1.85, 0.66], [2.1, 0.45], [2.5, 0.3], [PI, 0.25]];
export const SET: Hair['line'] = [[0, 0.835], [0.4, 0.83], [0.75, 0.74], [1.0, 0.52], [1.2, 0.36], [1.6, 0.31], [2.2, 0.24], [PI, 0.22]];
export const SCARF: Hair['line'] = [[0, 0.8], [0.5, 0.78], [0.8, 0.66], [1.0, 0.42], [1.15, 0.2], [1.4, 0.1], [1.9, 0.05], [2.5, 0.02], [PI, 0.02]];
export const HAIR_COLUMNS = bothSides([0, 0.32, 0.6, 0.85, 1.08, 1.32, 1.48, 1.6, 1.9, 2.25, 2.7, PI]);
export const shortThick = (_a: number, v: number) => 0.026 + 0.008 * ease(0.6, 0.95, v);
/** A set of 1967: fullest over the crown and the back, turned under at the ends. */
export const setThick = (a: number, v: number) => 0.06 + 0.075 * ease(0.45, 0.95, v) + 0.035 * ease(1.2, 2.6, abs(a)) * ease(0.2, 0.6, v);

// ------------------------------------------------------------------ hats

/** The street's head: 1.68 m to the crown. The cast's is the same head, a little larger (src/gull/view/figures.ts). */
export const STREET_HEAD: Head = { chin: 1.466, crown: 1.682, z: 0.002 };

/** Something cut for the street's head, for another: every head is the same shape, larger or wider. */
export function fitted(g: THREE.BufferGeometry, h: Head): THREE.BufferGeometry {
  const k = (h.crown - h.chin) / (STREET_HEAD.crown - STREET_HEAD.chin);
  return g.translate(0, -STREET_HEAD.crown, -STREET_HEAD.z!).scale(k * (h.width ?? 1), k, k).translate(0, h.crown, h.z ?? 0);
}

/**
 * What hats are made of, cut for the street's head (`fitted` for another's): sizes are how far outside the head they
 * stand at the line a hat sits on. `round`: how many sides.
 */
export function hatter(fine: boolean, round = fine ? 16 : 8) {
  const seg = evenly(round);
  /** The head's own section at that line, `grow` outside it: [_, half, front, back, z]. */
  const ring = hatRing(STREET_HEAD, 0.86);
  /** A turned hat: rings of height, growth beyond the head's own line there, a shift in z, and growth fore and aft. */
  const turned = (rows: readonly (readonly [y: number, grow: number, dz?: number, growZ?: number])[], o: { tilt?: number; closed?: boolean } = {}) => {
    const rs = rows.map(([y, grow, dz, growZ]) => {
      const [, half, front, back, z] = ring(grow, dz, growZ);
      const s = through([[y, half, front, back, z], [y + 1, half, front, back, z]]);
      return seg.map((a) => s(a, y));
    });
    if (o.closed !== false) {
      const last = rows[rows.length - 1]!;
      rs.push(seg.map((): P3 => [0, last[0] + 0.004, (last[2] ?? 0) + 0.002]));
    }
    const g = skinOver(rs);
    return o.tilt ? tip(g, o.tilt) : g;
  };
  /** Turned about the middle of the head, so that a cap pushed back still sits on it. */
  const tip = (g: THREE.BufferGeometry, by: number) => g.translate(0, -1.59, -0.004).rotateX(by).translate(0, 1.59, 0.004);
  /** A peak: a crescent out from the band's front, dipping as it goes, with an upper side and an under one. */
  const peak = (y: number, reach: number, drop: number, grow: number, spread = 1.05) => {
    const [, half, front, , z] = ring(grow);
    const n = fine ? 9 : 4;
    const rows: P3[][] = [[], [], [], []];
    for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * 2 * spread;
      const e = Math.cos((a / spread) * (PI / 2));
      const from: P3 = [sin(a) * half, y, z! - cos(a) * front];
      const to = (dy: number): P3 => [sin(a) * (half + 0.012 * e), y - drop * e + dy, z! - cos(a) * front - reach * e];
      rows[0]!.push([from[0], from[1] - 0.004, from[2]]);
      rows[1]!.push(to(-0.004));
      rows[2]!.push(to(0.001));
      rows[3]!.push([from[0], from[1] + 0.004, from[2] - 0.001]);
    }
    return skinOver(rows, false);
  };
  /** A brim: a flat ring round a hat, down a little fore and aft and up at the sides. */
  const brim = (y: number, out: number, grow: number, curl = 0.012) => {
    const [, half, front, back, z] = ring(grow);
    const at = (d: number, dy: number) => seg.map((a): P3 => {
      const [x, zz] = [sin(a) * (half + d), z! - cos(a) * ((cos(a) > 0 ? front : back) + d * 1.06)];
      return [x, y + dy + curl * (d / out) * (abs(sin(a)) ** 2 * 1.6 - 0.6), zz];
    });
    return skinOver(fine ? [at(-0.004, -0.004), at(out, -0.003), at(out + 0.001, 0.002), at(-0.004, 0.004)] : [at(-0.004, -0.004), at(out, 0), at(-0.004, 0.004)]);
  };
  /** The ranks' side cap: a folded boat of cloth open along its crown, the flap turned up round it, and a lozenge on its front. */
  const sideCap = (): [crown: THREE.BufferGeometry, flap: THREE.BufferGeometry, badge: THREE.BufferGeometry] => {
    const boat = (y: number, half: number, long: number, rise: number) => seg.map((a): P3 => {
      const l = cos(a);
      return [sin(a) * half, y + rise * l * l, 0.004 - l * long];
    });
    const [, half, front, back] = ring(0);
    const long = (front + back) / 2;
    const crown = skinOver([boat(1.66, half + 0.012, long + 0.013, 0.0), boat(1.7, half + 0.003, long + 0.02, 0.006), boat(1.727, half * 0.5, long + 0.012, 0.012), boat(1.738, 0.009, long - 0.004, 0.01), ...(fine ? [boat(1.73, 0.002, long - 0.02, 0.01)] : [])]);
    const flap = skinOver([boat(1.642, half + 0.01, long + 0.01, 0), boat(1.644, half + 0.0145, long + 0.016, 0), boat(1.682, half + 0.013, long + 0.023, 0.014), boat(1.683, half + 0.006, long + 0.017, 0.014)]);
    // On the curve of the flap's front.
    const on = (x: number, y: number) => 0.004 - (long + 0.0162 + (y - 1.644) * 0.16) * Math.sqrt(max(0, 1 - (x / (half + 0.014)) ** 2));
    const star = laid(on, (t) => [(t - 0.5) * 0.026, 1.6705 - 0.013 * (1 - abs(t - 0.5) * 2), 1.6705 + 0.013 * (1 - abs(t - 0.5) * 2)], 2, 0.0025);
    return [crown, flap, star];
  };
  return { turned, tip, peak, brim, ring, sideCap };
}

/** A trilby's crown: pinched either side of the front, and creased from front to back. */
export function pinch(g: THREE.BufferGeometry): void {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const up = ease(1.69, 1.745, y);
    const side = Math.exp(-(((abs(x) - 0.045) / 0.028) ** 2)) * Math.exp(-(((z + 0.065) / 0.04) ** 2));
    p.setX(i, x * (1 - 0.32 * side * up));
    p.setY(i, y - 0.018 * ease(1.742, 1.752, y) * Math.exp(-((x / 0.02) ** 2)) - 0.008 * up * ease(0, 0.1, z));
  }
  g.computeVertexNormals();
}


/**
 * A plain slung rifle of no named pattern, built about the shoulder it hangs behind, muzzle up along +y: each piece,
 * and whether it is wood. `fine` is the one seen from a few metres.
 */
export function rifle(fine: boolean): { geo: THREE.BufferGeometry; wood: boolean }[] {
  const out: { geo: THREE.BufferGeometry; wood: boolean }[] = [];
  const put = (geo: THREE.BufferGeometry, wood = false) => out.push({ geo, wood });
  if (!fine) {
    put(new THREE.BoxGeometry(0.045, 0.4, 0.06).translate(0, -0.48, 0.02), true);
    put(new THREE.BoxGeometry(0.03, 0.33, 0.035).translate(0, -0.115, 0), true);
    put(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 5, 1).translate(0, 0.21, 0));
    return out;
  }
  // Butt, wrist, fore-end: one stock, deeper at the butt. Then the action, the magazine, the guard, the bolt, the barrel, the sight.
  put(limb(0, 0, [[0.05, 0.015, 0.017], [-0.18, 0.018, 0.02], [-0.3, 0.017, 0.021, 0, 0.004], [-0.37, 0.019, 0.03, 0, 0.012], [-0.68, 0.021, 0.056, 0, 0.034], [-0.685, 0.017, 0.05, 0, 0.034]], 8, { sq: 2.8 }), true);
  put(new THREE.BoxGeometry(0.026, 0.15, 0.03).translate(0, -0.255, -0.018));
  put(new THREE.BoxGeometry(0.02, 0.05, 0.05).translate(0, -0.27, 0.036));
  put(new THREE.TorusGeometry(0.019, 0.003, 4, 8).rotateY(PI / 2).translate(0, -0.335, 0.04));
  put(limb(0.034, -0.245, [[-0.245, 0.005, 0.005], [-0.246, 0.005, 0.005]], 5, { cap: 1, foot: 1 }));
  put(new THREE.CylinderGeometry(0.0085, 0.0105, 0.34, 7, 1).translate(0, 0.21, -0.002));
  put(new THREE.BoxGeometry(0.006, 0.024, 0.02).translate(0, 0.36, -0.012));
  return out;
}

/** Where a built surface's front is at (x, y), by its own triangles (what is laid on it then lies on what is drawn): its z, or `none`. */
export function drape(g: THREE.BufferGeometry, none = 0): (x: number, y: number) => number {
  const p = g.getAttribute('position');
  const ix = g.index;
  const n = ix ? ix.count : p.count;
  const tri: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = ix ? ix.getX(i) : i;
    tri.push(p.getX(k), p.getY(k), p.getZ(k));
  }
  return (x, y) => {
    let best = Infinity;
    for (let t = 0; t < tri.length; t += 9) {
      const [ax, ay, bx, by, cx, cy] = [tri[t]!, tri[t + 1]!, tri[t + 3]!, tri[t + 4]!, tri[t + 6]!, tri[t + 7]!];
      if ((ax < x && bx < x && cx < x) || (ax > x && bx > x && cx > x) || (ay < y && by < y && cy < y) || (ay > y && by > y && cy > y)) continue;
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (abs(d) < 1e-12) continue;
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d;
      const v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
      if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
      best = min(best, u * tri[t + 2]! + v * tri[t + 5]! + (1 - u - v) * tri[t + 8]!);
    }
    return best === Infinity ? none : best;
  };
}

/** Like `laid`, but with body to it: a brow, a moustache, a collar tab. Its edges go down into the surface all round. */
export function pad(front: (x: number, y: number) => number, outline: (t: number) => readonly [x: number, low: number, high: number], n: number, over: number, mid = 0): THREE.BufferGeometry {
  const rows: P3[][] = [[], [], [], []];
  if (mid) rows.push([]);
  for (let i = 0; i <= n; i++) {
    const [x, low, high] = outline(i / n);
    const end = i === 0 || i === n ? 0 : 1;
    const e = (high - low) * 0.18;
    const ys = mid ? [low, low + e, (low + high) / 2, high - e, high] : [low, low + e, high - e, high];
    ys.forEach((y, r) => {
      const edge = r === 0 || r === ys.length - 1;
      const out = !end || edge ? -0.0015 : mid && r === 2 ? over + mid : over;
      rows[r]!.push([x, y, front(x, y) - out]);
    });
  }
  return skinOver(rows, false);
}
