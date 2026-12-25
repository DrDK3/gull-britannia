import * as THREE from 'three';
import { Bits } from './close'; // Gull Britannia: (fronts)
import { flat, frameOf } from './trim'; // Gull Britannia: (fronts)
import { facingDir, insideRing, type Kit } from '../landmarks';
import { Front, ccw, prismOf } from './front';
import { innBoard, type StoreyLines } from './kingswearYard';
import type { Placed } from './signs';

/**
 * Gull Britannia (oldtown): the old town's buildings drawn as themselves (docs/1967/oldtown.md): the Seven Stars in
 * Smith Street and the Cherub in Higher Street, the two old inns a Dartmothian looks for first. Each stands on the
 * data's footprint, which is taken as its upper storeys' outline (so its roof and the baked top over it stay where they
 * were); the jettied storeys below step back from it. One merged mesh with the other 1967 landmarks; the lettering
 * goes into the landmarks' one lettering mesh. Boards are flat on the walls (drawing only, nothing for the gull to
 * snag on). Thin finish (glazing bars, joist ends) is drawing-only detail on `kit.thin`.
 */

const C = {
  oak: 0x352519,
  oakLight: 0x5a4330,
  black: 0x24221f,
  render: 0xe9e1cc,
  renderShade: 0xd9cfb6,
  infill: 0xe8dfc6,
  rubble: 0x857c6f,
  slate: 0x4a4743,
  slateDark: 0x3c3a37,
  glass: 0x1f2a33,
  sash: 0xf1eee6,
  door: 0x3a2a1e,
  stone: 0x9a948a,
  brick: 0x8e4a38,
  pot: 0xa45a3c,
  plinth: 0x2b2b2b,
  soffit: 0xd9d2c0,
};

type V3 = [number, number, number];

/** One end of a roof: a hip `hip` m long in plan, over a gable wall that stops at `f` of the rise (0 hip, 1 gable). */
export interface RoofEnd {
  hip: number;
  f: number;
}

/**
 * A roof over the rectangle u0..u1 × v0..v1 of a front's frame (eaves at y, ridge `rise` above, along u), each end
 * hipped, gabled, or half-hipped. The slopes are drawn on both sides (the overhang's underside shows); a gable's wall
 * is filled in `wall`. Returns nothing: the geometry goes into the kit.
 */
export function roofOver(kit: Kit, F: Front, u0: number, u1: number, v0: number, v1: number, y: number, rise: number, end0: RoofEnd, end1: RoofEnd, hex: number, wall?: number): void {
  const vm = (v0 + v1) / 2;
  const ry = y + rise;
  const end = (u: number, dir: 1 | -1, e: RoofEnd) => {
    const f = Math.max(0, Math.min(1, e.f));
    const hip = f >= 1 ? 0 : e.hip * (1 - f);
    const gy = y + f * rise;
    return { P0: [u, gy, v0 + f * (vm - v0)] as V3, P1: [u, gy, v1 - f * (v1 - vm)] as V3, R: [u + dir * hip, ry, vm] as V3, A0: [u, y, v0] as V3, A1: [u, y, v1] as V3, f };
  };
  const E0 = end(u0, 1, end0);
  const E1 = end(u1, -1, end1);
  const slopes: V3[][] = [
    [E0.A0, E1.A0, E1.P0, E1.R, E0.R, E0.P0],
    [E0.A1, E0.P1, E0.R, E1.R, E1.P1, E1.A1],
    [E0.P0, E0.R, E0.P1],
    [E1.P1, E1.R, E1.P0],
  ];
  const pos: number[] = [];
  const centre: V3 = [(u0 + u1) / 2, y - 2, vm];
  const push = (poly: V3[], both: boolean) => {
    for (let i = 1; i + 1 < poly.length; i++) {
      const a = poly[0]!;
      let b = poly[i]!;
      let c = poly[i + 1]!;
      const ab = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const ac = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      const n = ab.cross(ac);
      if (n.lengthSq() < 1e-8) continue;
      const mid = new THREE.Vector3((a[0] + b[0] + c[0]) / 3 - centre[0], (a[1] + b[1] + c[1]) / 3 - centre[1], (a[2] + b[2] + c[2]) / 3 - centre[2]);
      if (n.dot(mid) < 0) [b, c] = [c, b];
      pos.push(...a, ...b, ...c);
      if (both) pos.push(...a, ...c, ...b);
    }
  };
  for (const s of slopes) push(s, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  kit.add(g, F.m(0, 0, 0), hex);
  // The gable walls under a gabled or half-hipped end.
  if (wall !== undefined) {
    const gp: number[] = [];
    const wallOf = (E: typeof E0, inset: number) => {
      if (E.f <= 0) return;
      const q = (p: V3): V3 => [p[0] + inset, p[1], p[2]];
      const poly = [q(E.A0), q(E.A1), q(E.P1), q(E.P0)];
      for (let i = 1; i + 1 < poly.length; i++) gp.push(...poly[0]!, ...poly[i]!, ...poly[i + 1]!, ...poly[0]!, ...poly[i + 1]!, ...poly[i]!);
    };
    wallOf(E0, 0.02);
    wallOf(E1, -0.02);
    if (gp.length) {
      const gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
      kit.add(gg, F.m(0, 0, 0), wall);
    }
  }
}

/**
 * A roof over a four-cornered plan (e, n) [front-left, front-right, back-right, back-left], its ridge running from the
 * front to the back, `rise` above the eaves at y; the eaves stand `over` beyond the walls. Each end is hipped, gabled
 * or half-hipped (`RoofEnd`, the hip measured along the ridge). The slopes are drawn on both sides; a gable's wall is
 * filled in `wall`, and the eaves' underside in `soffit`.
 */
export function quadRoof(kit: Kit, plan: readonly (readonly [number, number])[], y: number, rise: number, over: number, front: RoofEnd, back: RoofEnd, hex: number, wall?: number, soffit?: number): void {
  // The eaves line: each wall moved out by `over`, the corners where the moved walls meet.
  const P = plan.map((p) => new THREE.Vector2(p[0], p[1]));
  const n = P.length;
  const lines = P.map((p, i) => {
    const q = P[(i + 1) % n]!;
    const d = q.clone().sub(p).normalize();
    // Outward: the plan runs front-left, front-right, back-right, back-left, which is clockwise seen from above
    // when the front is south; take the side away from the centre.
    const c = P.reduce((s, v) => s.add(v), new THREE.Vector2()).multiplyScalar(1 / n);
    let o = new THREE.Vector2(d.y, -d.x);
    if (o.dot(p.clone().sub(c)) < 0) o = o.negate();
    return { p: p.clone().add(o.multiplyScalar(over)), d };
  });
  const Q = lines.map((l, i) => {
    const m = lines[(i + n - 1) % n]!;
    const den = m.d.x * l.d.y - m.d.y * l.d.x;
    if (Math.abs(den) < 1e-6) return l.p.clone();
    const t = ((l.p.x - m.p.x) * l.d.y - (l.p.y - m.p.y) * l.d.x) / den;
    return m.p.clone().add(m.d.clone().multiplyScalar(t));
  });
  const ye = y - over * (rise / Math.max(1, P[0]!.distanceTo(P[1]!) / 2));
  const ry = y + rise;
  const at = (v: THREE.Vector2, h: number): V3 => [v.x, h, -v.y];
  const [FL, FR, BR, BL] = Q as [THREE.Vector2, THREE.Vector2, THREE.Vector2, THREE.Vector2];
  const fm = FL.clone().add(FR).multiplyScalar(0.5);
  const bm = BL.clone().add(BR).multiplyScalar(0.5);
  const axis = bm.clone().sub(fm);
  const len = axis.length();
  axis.normalize();
  const end = (A: THREE.Vector2, B: THREE.Vector2, mid: THREE.Vector2, dir: number, e: RoofEnd) => {
    const f = Math.max(0, Math.min(1, e.f));
    const hip = f >= 1 ? 0 : Math.min(len / 2, e.hip + over) * (1 - f);
    const gy = ye + f * (ry - ye);
    const pa = A.clone().lerp(mid, f);
    const pb = B.clone().lerp(mid, f);
    return { A: at(A, ye), B: at(B, ye), PA: at(pa, gy), PB: at(pb, gy), R: at(mid.clone().add(axis.clone().multiplyScalar(dir * hip)), ry), f };
  };
  const E0 = end(FL, FR, fm, 1, front);
  const E1 = end(BL, BR, bm, -1, back);
  const polys: V3[][] = [
    [E0.A, E1.A, E1.PA, E1.R, E0.R, E0.PA],
    [E0.B, E0.PB, E0.R, E1.R, E1.PB, E1.B],
    [E0.PA, E0.R, E0.PB],
    [E1.PA, E1.R, E1.PB],
  ];
  const tris = (list: V3[][], both: boolean) => {
    const pos: number[] = [];
    for (const poly of list)
      for (let i = 1; i + 1 < poly.length; i++) {
        const a = poly[0]!;
        const b = poly[i]!;
        const c = poly[i + 1]!;
        if (new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).lengthSq() < 1e-8) continue;
        pos.push(...a, ...b, ...c);
        if (both) pos.push(...a, ...c, ...b);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  };
  kit.add(tris(polys, true), new THREE.Matrix4(), hex);
  // Gable walls (in from the eaves by `over`, on the wall's own line) under a gabled or half-hipped end.
  if (wall !== undefined) {
    const walls: V3[][] = [];
    const gable = (E: typeof E0, a: readonly [number, number], b: readonly [number, number]) => {
      if (E.f <= 0) return;
      const A = new THREE.Vector2(a[0], a[1]);
      const B = new THREE.Vector2(b[0], b[1]);
      const m = A.clone().add(B).multiplyScalar(0.5);
      const gy = E.PA[1];
      walls.push([at(A, y), at(B, y), at(B.clone().lerp(m, E.f), gy), at(A.clone().lerp(m, E.f), gy)]);
    };
    gable(E0, plan[0]!, plan[1]!);
    gable(E1, plan[3]!, plan[2]!);
    if (walls.length) kit.add(tris(walls, true), new THREE.Matrix4(), wall);
  }
  // The soffit: the eaves' underside between the walls and the eaves line, flat at the eaves.
  if (soffit !== undefined) {
    const s: V3[][] = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      s.push([at(P[i]!, y - 0.02), at(P[j]!, y - 0.02), at(Q[j]!, ye - 0.02), at(Q[i]!, ye - 0.02)]);
    }
    kit.add(tris(s, true), new THREE.Matrix4(), soffit);
  }
}

/** The footprint's corners in a front's frame, and its depth behind the front (from the back corners' mean). */
function frame(ring: [number, number][], F: Front): { uv: [number, number][]; depth: number } {
  const uv = ring.map(([e, n]) => F.uv(e, n));
  const back = uv.filter(([, v]) => v < -1.5).map(([, v]) => v);
  const depth = back.length ? -back.reduce((a, v) => a + v, 0) / back.length : 6;
  return { uv, depth };
}

/** The ring with every point brought back to at least `d` m behind the front (and `ds` behind the side at u = 0). */
function stepBack(ring: [number, number][], F: Front, d: number, ds = 0, L = Infinity): [number, number][] {
  return ring.map(([e, n]) => {
    const [u, v] = F.uv(e, n);
    return F.en(Math.min(Math.max(u, ds), L), Math.min(v, -d));
  });
}

/** A window: frame, glass, glazing bars (`cols` × `rows` panes), a sill. Centre u, foot y, on the face at v. */
function windowOn(kit: Kit, F: Front, u: number, y: number, v: number, w: number, h: number, cols: number, rows: number, frameHex = C.sash, sill = true): void {
  F.box(kit, u, y - 0.06, v + 0.02, w + 0.16, h + 0.12, 0.06, frameHex);
  F.box(kit, u, y, v + 0.05, w, h, 0.04, C.glass);
  const t = kit.thin;
  // Gull Britannia: (fronts) its bars flat from afar, and stood out about the camera with the frame round them.
  for (let i = 1; i < cols; i++) flat(t, F, u - w / 2 + (w * i) / cols, y, v + 0.09, 0.04, h, frameHex);
  for (let j = 1; j < rows; j++) flat(t, F, u, y + (h * j) / rows, v + 0.092, w, 0.04, frameHex);
  new Bits().bars(u - w / 2, u + w / 2, y, y + h, cols, rows, 0.036, v + 0.07, v + 0.105).frame(u - w / 2, u + w / 2, y, y + h, 0.07, v + 0.04, v + 0.13, true).add(t.close, frameOf(F), frameHex);
  if (sill) F.box(kit, u, y - 0.1, v + 0.06, w + 0.24, 0.07, 0.14, frameHex);
}

/** A board flat on a wall: its lettering goes in `signs`, a thin backing in the kit. */
function boardOn(kit: Kit, signs: Placed[], F: Front, u: number, y: number, v: number, text: string, w: number, h: number, fg: string, bg: string): void {
  F.box(kit.thin, u, y - h / 2 - 0.03, v, w + 0.06, h + 0.06, 0.04, C.black); // Gull Britannia: (the lead) drawing only
  signs.push({ spec: { lines: [{ text, size: 1, font: 'serif' }], fg, bg, edge: true, w, h }, m: F.m(u, y, v + 0.045) });
}

/** Gull Britannia: (the lead, O-104) the Cherub's door plate (m): what it says and its field. */
export const CHERUB_PLATE = { text: 'MEMBERS ONLY', w: 0.62, h: 0.17 } as const;

/**
 * Gull Britannia: (the lead, O-104) a brass plate screwed to a door or a wall whose face is at `v`: `y` its middle.
 * Drawing only: a flat piece 12 mm off the face, the letters 8 mm off that.
 */
function plateOn(kit: Kit, signs: Placed[], F: Front, u: number, y: number, v: number, p: { text: string; w: number; h: number }): void {
  kit.thin.add(new THREE.PlaneGeometry(p.w + 0.04, p.h + 0.04), F.m(u, y, v + 0.012), 0x8f7430);
  signs.push({ spec: { lines: [{ text: p.text, size: 1, font: 'serif' }], fg: '#2b2412', bg: '#bd9a42', edge: true, w: p.w, h: p.h }, m: F.m(u, y, v + 0.014) });
}

/** A stack: a stone base from y0 and a shaft to `top`, with two pots. */
function stack(kit: Kit, F: Front, u: number, v: number, y0: number, top: number, shaft: number, w = 0.9, d = 0.6): void {
  F.box(kit, u, y0, v, w, top - y0 - 0.9, d, C.stone);
  F.box(kit, u, top - 0.9, v, w * 0.85, 0.9, d * 0.85, shaft);
  F.box(kit, u, top, v, w * 0.95, 0.08, d * 0.95, shaft);
  for (const du of [-w * 0.22, w * 0.22]) F.box(kit, u + du, top + 0.08, v, 0.2, 0.4, 0.2, C.pot);
}

/** Gull Britannia: (landmarks3) the Seven Stars' render, blocked as ashlar in a pale stone colour (A). */
const SEVEN_STARS_RENDER = 0xddd0b2;

/** Joints scored in a render to look like ashlar: courses 0.55 m high, blocks 1.1 m long, broken joint (drawing only). */
function ashlarLines(kit: Kit, F: Front, u0: number, u1: number, y0: number, y1: number): void {
  const t = kit.thin.close ?? kit.thin; // Gull Britannia: (fronts) a joint of 25 mm: about the camera only
  const ink = 0xb3a78c;
  let k = 0;
  for (let y = y0 + 0.55; y < y1 - 0.1; y += 0.55, k++) {
    F.box(t, (u0 + u1) / 2, y, 0.005, u1 - u0, 0.025, 0.012, ink);
    for (let u = u0 + (k % 2 ? 0.55 : 1.1); u < u1 - 0.2; u += 1.1) F.box(t, u, y - 0.55, 0.005, 0.025, 0.55, 0.012, ink);
  }
  void F;
}

/** An inn's hanging sign: a wrought-iron bracket out of the wall, a board of seven gilt stars on blue (drawing only). */
function hangingSign(kit: Kit, F: Front, u: number, y: number): void {
  const t = kit.thin;
  const iron = 0x1c1c1c;
  F.box(t, u, y + 1.35, 0.55, 0.06, 0.06, 1.1, iron);
  F.box(t, u, y + 0.75, 0.05, 0.08, 0.7, 0.1, iron);
  F.box(t, u, y + 1.02, 0.32, 0.04, 0.04, 0.75, iron, new THREE.Euler(0.62, 0, 0));
  F.box(t, u, y + 1.12, 0.62, 0.05, 0.25, 0.04, iron);
  F.box(t, u, y + 0.15, 0.62, 0.06, 0.95, 0.86, 0x1f2a4a);
  F.box(t, u, y + 0.12, 0.62, 0.075, 1.01, 0.92, 0xb08c3e);
  F.box(t, u, y + 0.15, 0.62, 0.08, 0.95, 0.86, 0x1f2a4a);
  // Seven stars: a ring of six and one in the middle, each a small gilt cross of two bars turned 45° to each other.
  for (let k = 0; k < 7; k++) {
    const a = (k * Math.PI) / 3;
    const dv = k === 6 ? 0 : Math.cos(a) * 0.27;
    const dy = k === 6 ? 0 : Math.sin(a) * 0.27;
    for (const r of [0, Math.PI / 4]) F.box(t, u, y + 0.62 + dy - 0.07, 0.62 + dv, 0.1, 0.14, 0.05, 0xd8b45a, new THREE.Euler(r, 0, 0));
  }
}

export interface OldTownSite {
  r: readonly (readonly [number, number])[];
  b: number;
  t: number;
}

/**
 * The Seven Stars, 8 Smith Street (Grade II, Historic England 1293160, read on British Listed Buildings): two small
 * houses of the late C16 or early C17 built back to back, both ending on a street, an inn since the mid-C18. Stone
 * rubble side walls (the western much rebuilt), the rest plastered timber framing; three storeys and attics; the narrow
 * Smith Street front (south) with a deep first-floor jetty on corbels and an oak doorway under a low Tudor arch; the
 * Church Close front (north) one window wide, a canted bay through the first and second floors (twelve-pane sashes,
 * four-pane at the sides), a casement under a pyramid head above; a hipped slate roof on deep eaves with a plastered
 * soffit, half-hipped at the Church Close end; stacks in the eastern party wall. Storey heights, the jetty's depth and
 * the paint (cream render, black joinery at the jetty and plinth) are estimates (E).
 */
export function buildSevenStars(kit: Kit, site: OldTownSite, ground: (e: number, n: number) => number, signs: Placed[]): { eaves: number; ridge: number } {
  const ring = ccw(site.r);
  const [a, b] = facingDir(ring, 180, 50);
  const F = new Front(a, b);
  const L = F.length;
  // The footprint is out of square (its side walls lean 20° off the front's square, and the east side is 2.5 m longer
  // than the west): the walls follow it, and the roof is fitted to its four corners.
  const { depth: D } = frame(ring, F);
  const gFront = ground(...F.en(L / 2, 1.5));
  const gBack = ground(...F.en(L / 2, -D - 1.5));
  const floor = Math.max(site.b, gFront);
  const low = Math.min(site.b, gFront, gBack) - 0.4;
  const J = 0.75; // the jetty's depth (E: "deep")
  const y1 = floor + 2.9;
  const y2 = y1 + 2.6;
  const eaves = y2 + 2.5;
  const rise = 3.0;
  const ridge = eaves + rise;

  // The body: the ground floor stepped back under the jetty; the upper storeys on the footprint.
  // Gull Britannia: (landmarks3, T-10) its plastered timber frame "lightly blocked to look like ashlar" (the listing), in
  // a stone colour rather than the white of its neighbours (A: the colour), the blocking drawn on its two fronts.
  kit.add(prismOf(stepBack(ring, F, J), low, y1), new THREE.Matrix4(), SEVEN_STARS_RENDER);
  kit.add(prismOf(ring, y1, eaves), new THREE.Matrix4(), SEVEN_STARS_RENDER);

  // ---- Smith Street (south): the jetty on stone corbels at the side walls and a moulded bressummer, an oak door
  // under a low Tudor arch, a casement; above, the jettied storeys' windows (C20) and the name.
  for (const u of [0.25, L - 0.25]) {
    for (let k = 0; k < 3; k++) F.box(kit, u, y1 - 0.75 + k * 0.25, -J + 0.01, 0.5, 0.25, 0.25 + (k * (J - 0.25)) / 2, C.stone);
  }
  F.box(kit, L / 2, y1 - 0.32, -0.16, L + 0.04, 0.32, 0.34, C.black);
  F.box(kit, L / 2, y1 - 0.06, 0.0, L + 0.06, 0.1, 0.06, C.black);
  // Joists' ends under the jetty (drawing only).
  for (let u = 0.6; u < L - 0.5; u += 0.45) F.box(kit.thin, u, y1 - 0.5, -J / 2, 0.14, 0.16, J, C.black);
  // The doorway: a dark oak door in a stone surround with a four-centred head (stepped, E), to the west.
  const du = L * 0.68;
  F.box(kit, du, floor, -J + 0.01, 1.3, 2.35, 0.08, C.stone);
  F.box(kit, du, floor, -J + 0.05, 0.95, 2.0, 0.06, C.door);
  F.box(kit, du, floor + 2.0, -J + 0.05, 0.75, 0.12, 0.06, C.door);
  F.box(kit, du, floor + 2.12, -J + 0.05, 0.45, 0.08, 0.06, C.door);
  windowOn(kit, F, L * 0.27, floor + 1.0, -J, 1.5, 1.2, 3, 2);
  // First floor and second floor: a casement each side of a narrow one (the front's 20th-century windows, E).
  windowOn(kit, F, L * 0.3, y1 + 0.85, 0, 1.3, 1.25, 3, 2);
  windowOn(kit, F, L * 0.72, y1 + 0.85, 0, 1.3, 1.25, 3, 2);
  windowOn(kit, F, L * 0.3, y2 + 0.75, 0, 1.2, 1.15, 3, 2);
  windowOn(kit, F, L * 0.72, y2 + 0.75, 0, 1.2, 1.15, 3, 2);
  boardOn(kit, signs, F, L / 2, y1 + 0.38, 0.02, 'SEVEN STARS', Math.min(4.2, L - 1.2), 0.5, '#f0e2b0', '#1e1f1d');
  ashlarLines(kit, F, 0.3, L - 0.3, y1 + 0.95, eaves - 0.2);
  // Gull Britannia: (landmarks3, T-10) the inn's hanging sign on a wrought-iron bracket over Smith Street: seven gilt
  // stars on a dark blue board, both faces (drawing only; the town's oldest inn is known by it from up the street).
  hangingSign(kit, F, L * 0.12, y1 + 1.0);

  // ---- The roof: hipped at Smith Street, half-hipped at Church Close, on deep eaves with a plastered soffit.
  const over = 0.55;
  const [ea, eb] = facingDir(ring, 90, 60); // the east wall, south to north
  const [na, nb] = facingDir(ring, 0, 60); // Church Close's wall, east to west
  // Front left/right as seen from Smith Street: the south-west (a) and south-east (b) corners; back: north-east (na),
  // north-west (nb).
  quadRoof(kit, [a, b, na, nb], eaves, rise, over, { hip: L / 2, f: 0 }, { hip: 1.2, f: 0.55 }, C.slate, C.render, C.soffit);
  // Stacks in the eastern party wall.
  const E = new Front(ea, eb);
  for (const f of [0.3, 0.62]) stack(kit, E, E.length * f, -0.35, eaves - 1, ridge + 0.9, C.render, 1.0, 0.7);

  // ---- Church Close (north): a canted bay through the first and second floors with twelve-pane sashes, a casement
  // under a pyramid head in the half-hipped gable above; the ground floor plain with a door.
  const K = new Front(na, nb); // the north wall, facing north (outward to the right of a→b)
  const ku = K.length / 2;
  const bw = 2.0;
  const bd = 0.6;
  K.box(kit, ku, y1 - 0.25, bd / 2, bw, eaves - y1 + 0.1, bd, C.render);
  K.box(kit, ku, y1 - 0.35, bd / 2, bw + 0.2, 0.12, bd + 0.15, C.black);
  K.box(kit, ku, eaves - 0.15, bd / 2, bw + 0.25, 0.14, bd + 0.2, C.black);
  windowOn(kit, K, ku, y1 + 0.7, bd, 1.1, 1.45, 3, 4);
  windowOn(kit, K, ku, y2 + 0.6, bd, 1.1, 1.35, 3, 4);
  for (const s of [-1, 1]) {
    const side = new Front(K.en(ku + (s * bw) / 2, s > 0 ? bd : 0), K.en(ku + (s * bw) / 2, s > 0 ? 0 : bd));
    windowOn(kit, side, side.length / 2, y1 + 0.7, 0, 0.42, 1.45, 2, 2, C.sash, false);
    windowOn(kit, side, side.length / 2, y2 + 0.6, 0, 0.42, 1.35, 2, 2, C.sash, false);
  }
  // The attic casement under its pyramid head, in the half-hip's gable.
  windowOn(kit, K, ku, eaves + 0.3, 0.02, 0.8, 0.8, 2, 2);
  roofOver(kit, K, ku - 0.6, ku + 0.6, -0.3, 0.35, eaves + 1.12, 0.55, { hip: 0.6, f: 0 }, { hip: 0.6, f: 0 }, C.slate);
  // The ground floor on Church Close: a door and a small casement (E).
  const gBackFloor = Math.max(gBack, low + 0.4);
  K.box(kit, K.length * 0.25, gBackFloor, 0.03, 0.9, 2.0, 0.06, C.door);
  windowOn(kit, K, K.length * 0.77, gBackFloor + 1.0, 0, 0.9, 1.0, 2, 2);
  boardOn(kit, signs, K, K.length / 2, y1 - 0.62, 0.02, 'SEVEN STARS', Math.min(3.0, L - 1.0), 0.36, '#f0e2b0', '#1e1f1d');
  ashlarLines(kit, K, 0.2, K.length / 2 - 1.1, y1, eaves - 0.2);
  ashlarLines(kit, K, K.length / 2 + 1.1, K.length - 0.2, y1, eaves - 0.2);

  // ---- The west side, on the lane: small 20th-century windows on each floor (E).
  const [wa, wb] = facingDir(ring, 270, 60);
  const Ww = new Front(wa, wb);
  for (const f of [0.25, 0.55, 0.82]) {
    windowOn(kit, Ww, Ww.length * f, y1 + 0.9, 0, 0.75, 1.0, 2, 2);
    windowOn(kit, Ww, Ww.length * f, y2 + 0.8, 0, 0.75, 1.0, 2, 2);
  }
  return { eaves, ridge };
}

/**
 * The Cherub, 13 Higher Street (Grade II*, Historic England 1209644, read on British Listed Buildings): a merchant's
 * house, probably of the second half of the C15, restored about 1958 for Cresswell Mullett by Blamey and Co. Stone
 * rubble at the back and in the southern party wall, timber-framed on its two street fronts (Higher Street to the
 * west, Hornhill Steps to the north); three storeys and a cellar; one room deep; much original timber, large framing
 * with curved tension braces; the jetties on projecting joist ends with curved brackets at the corner post and the
 * king studs; windows of the restoration with diamond leaded panes (two-light trefoil-headed lights to Hornhill);
 * two Tudor-style doors with a four-light mullioned window between; a steps-down door to the cellar on Hornhill; a
 * low-pitched slate roof hipped to the north; a stone stack with a red brick shaft. Storey heights, jetty depths, the
 * panels' spacing and the colours (dark oak, limewashed panels) are estimates (E).
 */
export function buildCherub(kit: Kit, site: OldTownSite, ground: (e: number, n: number) => number, signs: Placed[]): { eaves: number; ridge: number } {
  const ring = ccw(site.r);
  // Higher Street front: the west edge (outward west), a = its north end, b = its south end.
  const [a, b] = facingDir(ring, 270, 50);
  const F = new Front(a, b);
  const L = F.length;
  const { depth: D } = frame(ring, F);
  const gFront = ground(...F.en(L / 2, 1.2));
  const gSteps = ground(...F.en(-1.0, -D + 0.8));
  const floor = Math.max(site.b, gFront);
  const low = Math.min(site.b, gFront, gSteps) - 0.5;
  const J1 = 0.45;
  const J2 = 0.4; // each jetty's depth (E)
  const y1 = floor + 2.6;
  const y2 = y1 + 2.4;
  const eaves = y2 + 2.3;
  const rise = 1.7; // low-pitched (E)
  const ridge = eaves + rise;

  // The body, storey by storey, each jettied out over the one below on both street fronts (u = 0 is Hornhill's side).
  const s0 = stepBack(ring, F, J1 + J2, J1 + J2, L);
  const s1 = stepBack(ring, F, J2, J2, L);
  kit.add(prismOf(s0, low, y1), new THREE.Matrix4(), C.infill);
  kit.add(prismOf(s1, y1, y2), new THREE.Matrix4(), C.infill);
  kit.add(prismOf(ring, y2, eaves), new THREE.Matrix4(), C.infill);
  // The rubble back wall and southern party wall show where the neighbours do not cover them: a skin on the back.
  F.box(kit, L / 2 + (J1 + J2) / 2, low, -D + 0.12, L - J1 - J2, eaves - low - 0.1, 0.3, C.rubble);

  // The framing of one storey's face on a front: sill and head rails, posts, studs, curved braces (as straight braces
  // from the corner posts, E), a mid rail; `v` the face, `u0..u1` its span.
  const framed = (G: Front, u0: number, u1: number, y0: number, h: number, v: number, studs: number) => {
    const w = u1 - u0;
    G.box(kit, (u0 + u1) / 2, y0, v + 0.04, w, 0.2, 0.1, C.oak);
    G.box(kit, (u0 + u1) / 2, y0 + h - 0.22, v + 0.04, w, 0.22, 0.1, C.oak);
    for (const u of [u0 + 0.12, u1 - 0.12]) G.box(kit, u, y0, v + 0.05, 0.26, h, 0.12, C.oak);
    for (let k = 1; k < studs; k++) G.box(kit, u0 + (w * k) / studs, y0 + 0.2, v + 0.04, 0.15, h - 0.42, 0.09, C.oak);
    const bl = Math.hypot(1.0, h * 0.55);
    const ang = Math.atan2(h * 0.55, 1.0);
    G.box(kit, u0 + 0.6, y0 + 0.2 + h * 0.27 - 0.08, v + 0.06, bl, 0.14, 0.08, C.oak, new THREE.Euler(0, 0, ang));
    G.box(kit, u1 - 0.6, y0 + 0.2 + h * 0.27 - 0.08, v + 0.06, bl, 0.14, 0.08, C.oak, new THREE.Euler(0, 0, -ang));
  };
  // A jetty's bressummer and the joists' ends under it, with curved brackets at the corner and king studs.
  const jetty = (G: Front, u0: number, u1: number, y: number, vFace: number, depth: number) => {
    G.box(kit, (u0 + u1) / 2, y - 0.3, vFace - 0.15, u1 - u0, 0.3, 0.3, C.oak);
    for (let u = u0 + 0.25; u < u1 - 0.1; u += 0.4) G.box(kit.thin, u, y - 0.45, vFace - depth / 2 - 0.05, 0.13, 0.15, depth, C.oak);
    for (const u of [u0 + 0.15, (u0 + u1) / 2, u1 - 0.15]) G.box(kit, u, y - 0.85, vFace - depth + 0.02, 0.18, 0.6, 0.22, C.oak, new THREE.Euler(-0.6, 0, 0)); // Gull Britannia: (the lead) the frame's own oak: in a lighter brown they read as loose blocks
  };

  // ---- Higher Street (west) front, u from the Hornhill corner (north) to the party wall (south).
  const g0 = J1 + J2;
  const v0 = -(J1 + J2);
  // Ground floor: two Tudor-style doors with a four-light mullioned window between, another to the left (north).
  F.box(kit, L / 2 + g0 / 2, floor, v0 + 0.03, L - g0, 0.35, 0.08, C.oak);
  for (const u of [g0 + 0.15, L - 0.15]) F.box(kit, u, floor, v0 + 0.04, 0.26, y1 - floor, 0.12, C.oak);
  const doorU = [g0 + (L - g0) * 0.42, L - 0.75];
  for (const u of doorU) {
    F.box(kit, u, floor, v0 + 0.03, 1.1, 2.25, 0.1, C.oak);
    F.box(kit, u, floor, v0 + 0.07, 0.85, 2.0, 0.06, C.door);
    for (const dv of [0.55, 1.3]) F.box(kit.thin, u, floor + dv, v0 + 0.11, 0.7, 0.05, 0.02, C.oakLight);
  }
  windowOn(kit, F, (doorU[0]! + doorU[1]!) / 2, floor + 0.95, v0, 1.5, 1.05, 4, 2, C.oak);
  windowOn(kit, F, g0 + 0.95, floor + 0.95, v0, 1.0, 1.05, 3, 2, C.oak);
  // First floor (jettied out by J1): framing, two windows copying the C15 originals (E: four lights each).
  jetty(F, J2, L, y1, -J2, J1);
  framed(F, J2, L, y1, y2 - y1, -J2, 6);
  for (const f of [0.32, 0.74]) windowOn(kit, F, J2 + (L - J2) * f, y1 + 0.75, -J2 + 0.02, 1.35, 1.05, 4, 2, C.oak);
  // Second floor (jettied out again by J2).
  jetty(F, 0, L, y2, 0, J2);
  framed(F, 0, L, y2, eaves - y2, 0, 7);
  for (const f of [0.32, 0.74]) windowOn(kit, F, L * f, y2 + 0.7, 0.02, 1.25, 0.95, 4, 2, C.oak);
  boardOn(kit, signs, F, L / 2 + g0 / 2, y1 - 0.62, v0 + 0.32, 'THE CHERUB', Math.min(2.6, L - 2.2), 0.4, '#f0e6c8', '#2a1d14');
  // Gull Britannia: (the lead, O-104; docs/1967/buildings-record.md R-60) a private members' club in June 1967 and not
  // yet a public house: a brass plate on the southern door, and no hanging sign (./inns.ts hangs none here).
  plateOn(kit, signs, F, doorU[1]!, floor + 1.62, v0 + 0.1, CHERUB_PLATE);

  // ---- Hornhill Steps (north) front: the north edge, its own frame (u from the back, east, to the corner, west).
  const [ha, hb] = facingDir(ring, 0, 50);
  const H = new Front(ha, hb);
  const HL = H.length;
  // Ground floor on the steps: the wall runs down to the steps; the cellar's Tudor-style door near the east end.
  H.box(kit, HL / 2 - g0 / 2, low + 0.2, -g0 + 0.03, HL - g0, floor - low + 0.15, 0.06, C.rubble);
  const cellarG = Math.max(low + 0.5, ground(...H.en(1.3, 1.0)));
  H.box(kit, 1.3, cellarG, -g0 + 0.04, 1.0, 2.0, 0.1, C.oak);
  H.box(kit, 1.3, cellarG, -g0 + 0.08, 0.78, 1.8, 0.06, C.door);
  windowOn(kit, H, HL * 0.62, floor + 0.95, -g0, 1.0, 0.9, 3, 2, C.oak);
  // First floor: original two-light windows with trefoil heads under an ogee hood (the hood painted dark, E).
  jetty(H, 0, HL - J2, y1, -J2, J1);
  framed(H, 0, HL - J2, y1, y2 - y1, -J2, 6);
  for (const f of [0.3, 0.68]) {
    windowOn(kit, H, (HL - J2) * f, y1 + 0.75, -J2 + 0.02, 0.85, 1.05, 2, 1, C.oak);
    H.box(kit, (HL - J2) * f, y1 + 1.86, -J2 + 0.08, 0.5, 0.14, 0.05, C.oak, new THREE.Euler(0, 0, 0));
  }
  jetty(H, 0, HL, y2, 0, J2);
  framed(H, 0, HL, y2, eaves - y2, 0, 7);
  for (const f of [0.3, 0.68]) windowOn(kit, H, HL * f, y2 + 0.7, 0.02, 1.15, 0.95, 4, 2, C.oak);

  // ---- The roof: low-pitched, its ridge along Higher Street, hipped to the north and abutting the neighbour south.
  // The plan from the Hornhill end: north-east, north-west, south-west, south-east.
  const [sa, sb] = facingDir(ring, 180, 50);
  quadRoof(kit, [ha, hb, sa, sb], eaves, rise, 0.35, { hip: D / 2, f: 0 }, { hip: 0, f: 1 }, C.slate, C.rubble, C.oak);
  // The stone stack with its red brick shaft, on the southern party wall towards the back (E).
  stack(kit, F, L - 0.4, -D + 1.3, eaves - 1.2, ridge + 1.0, C.brick, 0.8, 1.1);
  return { eaves, ridge };
}

/** An inn's name of June 1967 on a plain board flat on its street wall: a point inside its footprint, the bearing its
 * street wall faces, the name (docs/1967/oldtown.md). */
export interface InnBoard {
  at: [number, number];
  face: number;
  text: string;
}

/**
 * The boards: each found by its footprint and hung by the rule Kingswear's inns use (`innBoard`, ./kingswearYard.ts):
 * on the longest wall facing `face` (within 60°) that is not a party wall, in the blank band between two rows of the
 * house's windows as the town draws them (`at.storeys`), clear of the pavement. Drawing only: nothing for the gull to
 * snag on, nothing in the bake. Returns a point 1.5 m in front of each board and its foot.
 */
// Gull Britannia: (the lead) these went up 3.1 m above the footprint's base on the longest wall facing the right way,
// in the solid mesh: across the windows of a house whose storeys are counted from its street, and on a party wall
// where the longest wall was one.
export function buildInnBoards(
  kit: Kit,
  buildings: readonly OldTownSite[],
  boards: readonly InnBoard[],
  signs: Placed[],
  at: { storeys?: (b: OldTownSite) => StoreyLines | undefined; ground?: (e: number, n: number) => number } = {},
): { text: string; e: number; n: number; h: number }[] {
  const out: { text: string; e: number; n: number; h: number }[] = [];
  for (const ib of boards) {
    const site = buildings.find((b) => insideRing(b.r, ib.at[0], ib.at[1]));
    if (!site) continue;
    const hidden = (e: number, n: number) => buildings.some((x) => x !== site && insideRing(x.r, e, n));
    const p = innBoard(kit, signs, ccw(site.r), site.b, ib.face, ib.text, {
      lines: at.storeys?.(site),
      ground: at.ground,
      hidden,
      look: { w: 0.6 + ib.text.length * 0.27, fg: '#f0e2b0', bg: '#1e1f1d' },
    });
    if (p) out.push({ text: ib.text, e: Math.round(p.e * 10) / 10, n: Math.round(p.n * 10) / 10, h: Math.round(p.y * 10) / 10 });
  }
  return out;
}
