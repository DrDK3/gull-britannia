import * as THREE from 'three';
import type { Kit } from '../landmarks';
import { KIT_FACE, ROOF_ENDS, ROOF_PLAN, UNDER_ROOF, insideRing } from '../landmarks';
import { pathPoint, type RailPath, type RailwayFeatures } from '../../sim/env/railway';
import { CANOPY, CANOPY_FORM, SHED, SHED_FORM } from '../railway';
import { Front, ccw } from './front';
import type { Placed } from './signs';
import { STYLE } from './signs';

/**
 * Gull Britannia (station67): Kingswear's island platform as a built thing (docs/1967/kingswear-station.md §3). The
 * platform's body is the railway's (src/render/railway.ts buildStation: the surveyed outline raised to 0.92 m over the
 * rail, solid by being drawn); here is what is built on it and round it:
 *
 * - Its faces to the two roads: coursed rubble of the local grey stone, a dark foot at the ballast (A: the station's
 *   other walls are of it).
 * - The coping: dressed stone slabs, 0.6 m deep and 0.08 m proud of the face, jointed about every 0.9 m, with the
 *   white line painted along their edge that British Railways gave every platform edge (A: the practice of the period).
 * - The surface: stone paving under the train shed and the canopy, its slabs in courses across; tarmac beyond, where
 *   the 1929 extension is (A).
 * - The ramp at the north end, down to the ground between the two roads (A: the usual end of an extension).
 * - The platform numbers, hung from the canopy past its first pier but one: 1 to the shed side, 2 to the other (V that there
 *   were two numbered faces in 1961: the box's diagram, via kingswear.md).
 *
 * Faces, paving and the numbers are drawing only (`kit.thin`); the coping (0.15 m over the face, where the old white
 * kerb reached 0.18) and the ramp are solid.
 */

export const PLATFORM_FORM = {
  /** The coping's depth from the edge, its overhang beyond the face, its thickness. */
  coping: 0.6,
  overhang: 0.15,
  copingThick: 0.12,
  /** The painted edge line's width. */
  line: 0.12,
  /** The slab courses across the paving, and the joints along. */
  course: 0.9,
  /** The ramp's length beyond the platform's end, and its far end's width as a share of the end's. */
  ramp: 5,
  rampNarrow: 0.75,
} as const;

const C = {
  face: 0x7d766b,
  faceFoot: 0x5f5953,
  course: 0x69625a,
  coping: 0xb2ac9f,
  joint: 0x77726a,
  white: 0xf2efe6,
  // Gull Britannia: (limewash) the courses' shades, in no order (two turn about read as a pattern), and joints with soot and moss in them.
  paving: [0x938d81, 0x857f74, 0x8d8576, 0x817d75, 0x979084],
  pavingJoint: 0x74705f,
};

/** A flat quad (scene space from e, y, n), wound to face up. */
/** A face of a wall, `v` m out from it, facing out (two triangles). */
function plate(kit: Kit, F: Front, u: number, y: number, v: number, w: number, h: number, hex: number): void {
  if (w > 0 && h > 0) kit.add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), F.m(u, y, v), hex);
}

function flat(kit: Kit, pts: readonly (readonly [number, number])[], y: number, hex: number): void {
  const v = pts.map(([e, n]) => new THREE.Vector3(e, y, -n));
  const nrm = new THREE.Vector3().subVectors(v[1]!, v[0]!).cross(new THREE.Vector3().subVectors(v[2]!, v[0]!));
  const o = nrm.y >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.flatMap((k) => v[k]!.toArray()), 3));
  kit.add(g, new THREE.Matrix4(), hex);
}

/** The distance from (e, n) to a path's line (the nearest of its segments). */
function offPath(p: RailPath, e: number, n: number): number {
  let best = Infinity;
  for (let i = 1; i < p.pts.length; i++) {
    const [ae, an] = p.pts[i - 1]!;
    const [be, bn] = p.pts[i]!;
    const de = be - ae;
    const dn = bn - an;
    const l2 = de * de + dn * dn || 1;
    const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / l2));
    best = Math.min(best, Math.hypot(e - ae - de * t, n - an - dn * t));
  }
  return best;
}

/** A map line as a path (for offPath). */
function asPath(line: readonly (readonly [number, number])[]): RailPath {
  const pts = line.map(([e, n]) => [e, n] as [number, number]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return { pts, cum, length: cum[cum.length - 1]!, tunnels: [] };
}

export type EdgeKind = 'face' | 'wall' | 'end';

/** Each edge of the platform's outline (counter-clockwise), and what it is: a face to a road, a building's wall, or an end. */
export function platformEdges(ring: readonly (readonly [number, number])[], roads: readonly RailPath[], buildings: readonly (readonly (readonly [number, number])[])[]): { a: [number, number]; b: [number, number]; kind: EdgeKind }[] {
  const r = ccw(ring);
  const out: { a: [number, number]; b: [number, number]; kind: EdgeKind }[] = [];
  for (let i = 0; i < r.length; i++) {
    const a = r[i]!;
    const b = r[(i + 1) % r.length]!;
    const F = new Front(a, b);
    if (F.length < 0.2) continue;
    const [te, tn] = F.en(F.length / 2, 1.6);
    const track = roads.some((p) => offPath(p, te, tn) < 1.0);
    const [we, wn] = F.en(F.length / 2, 0.5);
    const kind: EdgeKind = track ? 'face' : buildings.some((x) => x.length >= 3 && insideRing(x, we, wn)) ? 'wall' : 'end';
    out.push({ a, b, kind });
  }
  return out;
}

/** The ramp at the platform's north end: its four corners (the end's two, then the far two) and its foot's level. */
export function platformRamp(ends: readonly { a: [number, number]; b: [number, number] }[], main: RailPath, ground: (e: number, n: number) => number): { pts: [number, number][]; foot: number } | undefined {
  // The north end: the 'end' edge nearest the platform road 255 m from its buffers (the path starts at the buffers).
  const p = pathPoint(main, Math.min(main.length, 255));
  const d = (x: { a: [number, number]; b: [number, number] }) => Math.hypot((x.a[0] + x.b[0]) / 2 - p.e, (x.a[1] + x.b[1]) / 2 - p.n);
  const end = [...ends].sort((x, y) => d(x) - d(y))[0]!;
  if (d(end) > 30) return undefined;
  const F = new Front(end.a, end.b);
  if (F.length < 2) return undefined;
  const P = PLATFORM_FORM;
  const mid = F.length / 2;
  const half = (F.length / 2) * P.rampNarrow;
  const pts: [number, number][] = [end.b, end.a, F.en(mid - half, P.ramp), F.en(mid + half, P.ramp)];
  const foot = Math.min(ground(pts[2]![0], pts[2]![1]), ground(pts[3]![0], pts[3]![1]));
  return { pts, foot };
}

/** Gull Britannia: (oddments, item 18) tells the kit's shader where the shed's and the canopy's roof is: the line is straight to 0.2 m over its 100 m. */
export function setRoofPlan(frame: { at: (s: number) => { p: { e: number; n: number }; re: number; rn: number; far: number } }, top: number): void {
  const a = frame.at(SHED.from);
  const b = frame.at(CANOPY.to);
  const l = Math.hypot(b.p.e - a.p.e, b.p.n - a.p.n);
  const [de, dn] = [(b.p.e - a.p.e) / l, (b.p.n - a.p.n) / l];
  ROOF_PLAN.line.value.set(a.p.e, a.p.n, de, dn);
  ROOF_PLAN.edge.value.set(frame.at(ROOF_ENDS.shed + 1).far + SHED_FORM.sideOut, b.far + SHED_FORM.sideOut, top + CANOPY_FORM.nearUp - CANOPY_FORM.valance, a.re * dn - a.rn * de > 0 ? 1 : -1);
}

/**
 * The platform's faces, coping, paving, ramp and numbers. `frame` is ./kingswear.ts kingswearPlatform's; `top` the
 * platform's level (m ODN); `roads` the two roads beside it; `buildings` the outlines that close its other sides.
 */
export function buildPlatformDetail(
  kit: Kit,
  features: RailwayFeatures,
  frame: { main: RailPath; platform?: readonly (readonly [number, number])[]; at: (s: number) => { p: { e: number; n: number }; h: number; re: number; rn: number; far: number } },
  top: number,
  ground: (e: number, n: number) => number,
  buildings: readonly (readonly (readonly [number, number])[])[],
  signs: Placed[],
): { edges: ReturnType<typeof platformEdges>; ramp?: ReturnType<typeof platformRamp> } {
  const ring = frame.platform;
  if (!ring) return { edges: [] };
  const P = PLATFORM_FORM;
  const thin = kit.thin;
  const two = features.lines.find((l) => (l as { id?: string }).id === 'platform-2');
  const roads = [frame.main, ...(two ? [asPath(two.line)] : [])];
  const edges = platformEdges(ring, roads, buildings);
  setRoofPlan(frame, top);
  const was = [kit.surface, thin.surface] as const;
  kit.surface = thin.surface = KIT_FACE.plain + UNDER_ROOF; // (oddments, item 18) what lies under the roofs, or is looked up as if it did
  for (const x of edges) {
    const F = new Front(x.a, x.b);
    const L = F.length;
    if (x.kind === 'wall') continue;
    // The ballast's level under the face.
    const [ge, gn] = F.en(L / 2, 0.6);
    const foot = Math.min(top - 0.6, ground(ge, gn) - 0.05);
    if (x.kind === 'face') {
      // Flat faces (two triangles where a box is twelve): the wall, its dark foot, its courses.
      plate(thin, F, L / 2, foot, 0.022, L, top - P.copingThick - foot, C.face);
      plate(thin, F, L / 2, foot, 0.04, L, 0.3, C.faceFoot);
      for (let y = foot + 0.32; y < top - P.copingThick - 0.1; y += 0.3) plate(thin, F, L / 2, y, 0.03, L, 0.025, C.course);
    }
    // The coping: proud of the face, its painted edge, its joints.
    // The coping is solid (landmark-details): the platform's edge in the grids is the coping's, as the white kerb's was.
    F.box(kit, L / 2, top - P.copingThick + 0.02, (P.overhang - P.coping) / 2, L, P.copingThick, P.coping + P.overhang, C.coping);
    if (x.kind === 'face') {
      flat(thin, [F.en(0, P.overhang), F.en(L, P.overhang), F.en(L, P.overhang - P.line), F.en(0, P.overhang - P.line)], top + 0.026, C.white);
      plate(thin, F, L / 2, top - P.copingThick + 0.02, P.overhang + 0.004, L, P.copingThick, C.white);
    }
    for (let u = P.course; u < L - 0.2; u += P.course) {
      const q = [F.en(u - 0.012, P.overhang), F.en(u + 0.012, P.overhang), F.en(u + 0.012, P.overhang - P.coping), F.en(u - 0.012, P.overhang - P.coping)];
      flat(thin, q, top + 0.024, C.joint);
    }
  }
  // The paving under the shed and the canopy: slabs in courses across the platform, two shades turn about, with the
  // joints along it; the platform's width at each course read from its outline (between the copings).
  const span = (s: number): [number, number] | undefined => {
    const q = frame.at(s);
    let lo = Infinity;
    let hi = -Infinity;
    for (let w = 0.5; w < 14; w += 0.1) {
      if (insideRing(ring, q.p.e + q.re * w, q.p.n + q.rn * w)) {
        lo = Math.min(lo, w);
        hi = Math.max(hi, w);
      }
    }
    return hi - lo > 1.4 ? [lo + P.coping - 0.02, hi - 0.05] : undefined;
  };
  const point = (s: number, w: number): [number, number] => {
    const q = frame.at(s);
    return [q.p.e + q.re * w, q.p.n + q.rn * w];
  };
  // The joints along the platform run unbroken over eight courses at a time (a strip each, not one a slab: the slab's
  // own joints were some 7,000 triangles), set across by half a slab from one run to the next.
  const RUN = 8;
  let k = 0;
  let run: { s: number; w0: number; w1: number } | undefined;
  let reached = 0;
  const endRun = (s: number) => {
    if (!run) return;
    const o = (Math.round(run.s / (P.course * RUN)) % 2) * 0.3;
    for (let w = run.w0 + 0.6 + o; w < run.w1 - 0.2; w += 0.6) {
      flat(thin, [point(run.s, w - 0.007), point(run.s, w + 0.007), point(s, w + 0.007), point(s, w - 0.007)], top + 0.013, C.pavingJoint);
    }
    run = undefined;
  };
  for (let s = SHED.from + 0.3; s < CANOPY.to; s += P.course, k++) {
    const a = span(s);
    const b = span(s + P.course);
    if (!a || !b || Math.min(a[1], b[1]) - Math.max(a[0], b[0]) < 1) {
      endRun(s);
      continue;
    }
    const w0 = Math.max(a[0], b[0]);
    const w1 = Math.min(a[1], b[1]);
    thin.surface = KIT_FACE.paving + UNDER_ROOF; // Gull Britannia: (groundeye) its grit and stains (landmarks.ts kitFaces)
    flat(thin, [point(s, w0), point(s, w1), point(s + P.course, w1), point(s + P.course, w0)], top + 0.01, C.paving[(k * 7 + (k >> 2) * 3) % 5]!);
    thin.surface = KIT_FACE.plain + UNDER_ROOF;
    flat(thin, [point(s, w0), point(s, w1), point(s + 0.014, w1), point(s + 0.014, w0)], top + 0.013, C.pavingJoint);
    reached = s + P.course;
    if (!run) run = { s, w0, w1 };
    else {
      run.w0 = Math.max(run.w0, w0);
      run.w1 = Math.min(run.w1, w1);
    }
    if (k % RUN === RUN - 1) endRun(s + P.course);
  }
  endRun(reached);
  [kit.surface, thin.surface] = was;
  // The ramp at the north end (solid): a wedge from the platform's level to the ground, its sides faced and coped.
  const ramp = platformRamp(
    edges.filter((x) => x.kind === 'end'),
    frame.main,
    ground,
  );
  if (ramp) {
    const [a, b, c, d] = ramp.pts;
    const low = ramp.foot - 0.3;
    const V = (p: readonly [number, number], y: number) => new THREE.Vector3(p[0], y, -p[1]);
    const tops = [V(a!, top), V(b!, top), V(c!, ramp.foot + 0.02), V(d!, ramp.foot + 0.02)];
    const bots = [a, b, c, d].map((p) => V(p!, low));
    const quads: THREE.Vector3[][] = [
      [tops[0]!, tops[1]!, tops[2]!, tops[3]!],
      [bots[1]!, bots[0]!, tops[0]!, tops[1]!].reverse(),
      [bots[1]!, bots[2]!, tops[2]!, tops[1]!],
      [bots[2]!, bots[3]!, tops[3]!, tops[2]!],
      [bots[3]!, bots[0]!, tops[0]!, tops[3]!],
    ];
    const pos: number[] = [];
    const cen = tops.reduce((m, v) => m.add(v), new THREE.Vector3()).multiplyScalar(0.25);
    cen.y = (top + low) / 2;
    for (const q of quads) {
      // Wound to face away from the wedge's middle.
      const nrm = new THREE.Vector3().subVectors(q[1]!, q[0]!).cross(new THREE.Vector3().subVectors(q[2]!, q[0]!));
      const out = new THREE.Vector3().subVectors(q[0]!, cen);
      const o = nrm.dot(out) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const i of o) pos.push(...q[i]!.toArray());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    kit.add(g, new THREE.Matrix4(), C.face);
    // Its tarmac top, a shade darker, and the coping's white edges down each side.
    for (const [p, q] of [[b!, c!], [d!, a!]] as const) {
      const F = new Front(p, q);
      const rise = top - ramp.foot;
      const ang = Math.atan2(rise, F.length);
      F.box(thin, F.length / 2, (top + ramp.foot) / 2 - 0.04, -0.15, Math.hypot(F.length, rise), 0.06, 0.3, C.coping, new THREE.Euler(0, 0, p === b ? -ang : ang));
    }
  }
  // The platform numbers, back to back on a board hung from the canopy past its second pier: 1 towards platform 1's road
  // and 2 towards platform 2's.
  {
    const s = CANOPY.from + 12; // (signs) half way between two piers: at the second, the pier stood before the 1
    const q = frame.at(s);
    const w = (1.6 + q.far) / 2;
    const e = q.p.e + q.re * w;
    const n = q.p.n + q.rn * w;
    const y = top + 2.75;
    // The board's face looks along the platform road (towards the buffers and away), its numbers to each side.
    const across = new Front([e - q.re * 0.5, n - q.rn * 0.5], [e + q.re * 0.5, n + q.rn * 0.5]);
    across.box(thin, 0.5, y - 0.02, 0, 1.0, 0.5, 0.04, 0x4a2a1c);
    thin.add(new THREE.BoxGeometry(0.03, 0.55, 0.03).translate(0, 0.27, 0), across.m(0.2, y + 0.45, 0), 0x2a2a2a);
    thin.add(new THREE.BoxGeometry(0.03, 0.55, 0.03).translate(0, 0.27, 0), across.m(0.8, y + 0.45, 0), 0x2a2a2a);
    for (const [u, text] of [[0.25, '1'], [0.75, '2']] as const) {
      signs.push({ spec: { ...STYLE.br, lines: [{ text, size: 1 }], w: 0.4, h: 0.4 }, m: across.m(u, y + 0.23, 0), twoSided: true, half: 0.022 }); // (signs) its back was inside the board
    }
  }
  return { edges, ramp };
}
