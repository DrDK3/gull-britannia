import * as THREE from 'three';
import { canvasTex } from './rdyc';

/**
 * Bayard's Cove Fort, Dartmouth, as it stood in 1967 (owner, 12 December 2026: "more accurate"; it had been drawn as a
 * round drum 13 m across, from photographs alone).
 *
 * What the sources say (read for what the building is; no text, plan or picture copied: SOURCES.md). An artillery
 * blockhouse of the early sixteenth century at the south end of the town quay: a platform cut out of the cliff, enclosed
 * by a thick curving wall of limestone rubble that stands out into the estuary, never roofed. Outside it is about 17.7 by
 * 21.3 m and inside about 16 by 15.5 m; the river wall is 1.8 m thick and 4.6 m high. Eleven gunports close to the water,
 * splayed inside and rebated outside for shutters; one was made into an entrance and one blocked. A plain doorway on the
 * north side from the quay, under an uneven two-centred arch with a hood mould. A wall-walk whose parapet has mostly
 * fallen, its lowest courses on small corbels; putlog holes in the walling; the remains of stone steps to the wall-walk;
 * sockets in the cliff for the timbers of lean-to buildings that have gone (the list entry, Grade I; Wikipedia).
 *
 * What the map says: the quay's lane ends at (-291.3, -9.4) and a footpath goes on to (-290.7, -25.9), where Castle
 * Steps climb to Southtown. Those are the two ways through the wall, 16.5 m apart, which is the fort's size from north
 * to south, so the plan is laid on them. The cliff behind is the town grid's slope, cut level for the yard (`layFortYard`).
 *
 * Estimated (E): the curve's exact line, which nine ports are where, the parapet's height stretch by stretch, the place of
 * the steps and of the sockets, and that the way out to Castle Steps is the port that was made an entrance.
 */
export const BAYARDS_FORT = {
  /** A point in the yard (the landmark's `at`, src/render/landmarks.ts). */
  centre: [-290, -13] as [number, number],
  /** The yard's floor: the quay's level (m ODN). */
  floorM: 3.45,
  /** The wall's foot on the foreshore, its wall-walk, and the best of what is left of the parapet (m ODN). */
  footM: -1.2,
  walkM: 6.85,
  topM: 8.05,
  thickness: 1.8,
  parapet: 0.55,
  /** Gunports: sill and head (m ODN), their width at the throat and inside. */
  portSillM: 4.0,
  portHeadM: 4.9,
  portW: 0.8,
  portInnerW: 1.5,
  /** Eleven in all: nine open, one blocked, one made the way out to Castle Steps. */
  ports: 11,
  /** The cliff's face at the back of the yard (m east). */
  cliffE: -298.3,
};

/**
 * The wall's outer face from the cliff along the north side, round the river side and back along the south side to the
 * cliff (local e, n), with what is left of the parapet above the wall-walk at each corner (m). Between corners 4 and 5
 * it has gone: the wall's head is flat there, which is where a gull lands (src/gull/game/m1.ts, `fortParapet`).
 */
export const FORT_WALL: readonly { at: [number, number]; up: number }[] = [
  { at: [-299.6, -10.41], up: 0.9 },
  { at: [-288.6, -7.75], up: 1.2 },
  { at: [-285.6, -8.3], up: 0.9 },
  { at: [-283.2, -10.2], up: 0.4 },
  { at: [-281.8, -13.0], up: 0 },
  { at: [-281.3, -16.2], up: 0 },
  { at: [-281.4, -19.5], up: 0.7 },
  { at: [-282.2, -22.6], up: 1.15 },
  { at: [-284.0, -25.2], up: 0.5 },
  { at: [-286.2, -26.6], up: 0 },
  { at: [-288.9, -27.0], up: 0.6 },
  { at: [-299.6, -26.2], up: 0.6 },
];

export type FortOpening = {
  /** Which stretch of FORT_WALL (from corner `seg` to the next) and how far along it (0…1). */
  seg: number;
  s: number;
  /** The quay's doorway (arched), the way out to Castle Steps (a port made an entrance), a gunport, the blocked port. */
  kind: 'door' | 'way' | 'port' | 'blocked';
};

/** The openings: the doorway from the quay, nine gunports round the river side, the way out, the blocked port. */
export const FORT_OPENINGS: readonly FortOpening[] = [
  { seg: 0, s: 0.791, kind: 'door' },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((seg) => ({ seg, s: 0.5, kind: 'port' as const })),
  { seg: 10, s: 0.168, kind: 'way' },
  { seg: 10, s: 0.617, kind: 'blocked' },
];

type Pt = [number, number];

export interface FortStretch {
  a: Pt;
  b: Pt;
  /** Unit vector along the outer face, and into the wall (towards the yard). */
  d: Pt;
  inn: Pt;
  len: number;
  /** Where the inner face starts and ends, measured along the outer face (the corners are mitred). */
  in0: number;
  in1: number;
  upA: number;
  upB: number;
}

/** The wall's stretches with their mitred inner faces: pure geometry, for the builder and the tests. */
export function fortStretches(): FortStretch[] {
  const T = BAYARDS_FORT.thickness;
  const n = FORT_WALL.length;
  const dirs: Pt[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = FORT_WALL[i]!.at;
    const b = FORT_WALL[i + 1]!.at;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    dirs.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l]);
  }
  // The line runs clockwise seen from above, so the yard is on its right: (dn, -de).
  const inward = (d: Pt): Pt => [d[1], -d[0]];
  const inner: Pt[] = FORT_WALL.map((v, i) => {
    const n1 = inward(dirs[Math.max(0, i - 1)]!);
    const n2 = inward(dirs[Math.min(n - 2, i)]!);
    const k = T / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [v.at[0] + (n1[0] + n2[0]) * k, v.at[1] + (n1[1] + n2[1]) * k];
  });
  return dirs.map((d, i) => {
    const a = FORT_WALL[i]!.at;
    const b = FORT_WALL[i + 1]!.at;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const along = (p: Pt) => (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1];
    return { a, b, d, inn: inward(d), len, in0: along(inner[i]!), in1: along(inner[i + 1]!), upA: FORT_WALL[i]!.up, upB: FORT_WALL[i + 1]!.up };
  });
}

/** An opening's centre on the outer face, the way through it (unit, into the yard) and its width at the throat. */
export function fortOpeningAt(o: FortOpening): { e: number; n: number; inn: Pt; width: number } {
  const st = fortStretches()[o.seg]!;
  const x = o.s * st.len;
  return { e: st.a[0] + st.d[0] * x, n: st.a[1] + st.d[1] * x, inn: st.inn, width: o.kind === 'door' ? DOOR.w : o.kind === 'way' ? WAY.w : BAYARDS_FORT.portW };
}

/** Where the harbour's light stands: on the wall-walk at the north-east corner, clear of what is left of the parapet. */
export function fortLightAt(): { e: number; n: number; h: number } {
  const st = fortStretches()[3]!;
  const T = BAYARDS_FORT.thickness;
  const k = 0.62;
  return { e: st.a[0] + (st.d[0] * st.in0 + st.inn[0] * T) * k, n: st.a[1] + (st.d[1] * st.in0 + st.inn[1] * T) * k, h: BAYARDS_FORT.walkM };
}

const DOOR = { w: 1.9, innerW: 2.2, spring: 1.5, rise: 1.1 };
const WAY = { w: 1.6, innerW: 1.8, head: 2.0 };
/** The rebate round a port's outer face for its shutter: its width all round and its depth (m). */
const REBATE = { round: 0.14, deep: 0.14 };

type V3 = [number, number, number];
type RGB = [number, number, number];

/** Triangles gathered for one material: flat-shaded quads, each turned to face the way it is told. */
class Acc {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];

  /** A quad round a, b, c, d, facing `out`; `uv` and `col` a corner each (one colour for all four will do). */
  quad(a: V3, b: V3, c: V3, d: V3, out: V3, uv: readonly Pt[], col: RGB | readonly RGB[]): void {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    // The far corner is the better second edge when a and d are one point (a spandrel's sliver).
    const far = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) > 1e-6 ? d : c;
    const vx = far[0] - a[0];
    const vy = far[1] - a[1];
    const vz = far[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const flip = nx * out[0] + ny * out[1] + nz * out[2] < 0;
    const cols = (typeof col[0] === 'number' ? [col, col, col, col] : col) as readonly RGB[];
    const order = flip ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3];
    const P = [a, b, c, d];
    for (const k of order) {
      this.pos.push(...P[k]!);
      this.nor.push(flip ? -nx : nx, flip ? -ny : ny, flip ? -nz : nz);
      this.uv.push(...uv[k]!);
      this.col.push(...cols[k]!);
    }
  }

  /** A triangle facing `out`, in one colour, with no picture on it. */
  tri(a: V3, b: V3, c: V3, out: V3, col: RGB): void {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    const flip = nx * out[0] + ny * out[1] + nz * out[2] < 0;
    const sgn = (flip ? -1 : 1) / l;
    nx *= sgn;
    ny *= sgn;
    nz *= sgn;
    for (const v of flip ? [a, c, b] : [a, b, c]) {
      this.pos.push(...v);
      this.nor.push(nx, ny, nz);
      this.uv.push(0, 0);
      this.col.push(...col);
    }
  }

  get triangles(): number {
    return this.pos.length / 9;
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}

/** Scene coordinates: x east, y up (m ODN in the fixed scenery), z south. */
const P = (e: number, n: number, h: number): V3 => [e, h, -n];
const UP: V3 = [0, 1, 0];
/** The rubble's tile: 3 m along by 1.5 m up. */
const TILE = { u: 3, v: 1.5 };
const WHITE: RGB = [1, 1, 1];
/** The yard side of the wall, out of the weather; the weed the tide leaves; moss on the wall's head; a hood mould. */
const SHADE: RGB = [0.84, 0.84, 0.83];
const WEED: RGB = [0.42, 0.45, 0.36];
const MOSS: RGB = [0.74, 0.77, 0.66];
const DRESSED: RGB = [1.28, 1.25, 1.16];
const TIDE = { dark: 1.2, clear: 2.2 };

const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** One section through an opening: how deep in the wall, its half width, its foot, its springing and its arch's rise. */
type Section = { depth: number; hw: number; y0: number; ys: number; rise: number };

/** The sections of an opening from the outer face inwards, and whether it comes through to the yard. */
function sectionsOf(kind: FortOpening['kind']): { sections: Section[]; through: boolean } {
  const F = BAYARDS_FORT;
  const T = F.thickness;
  const fl = F.floorM + 0.02;
  if (kind === 'door') {
    return { through: true, sections: [{ depth: 0, hw: DOOR.w / 2, y0: fl, ys: fl + DOOR.spring, rise: DOOR.rise }, { depth: T, hw: DOOR.innerW / 2, y0: fl, ys: fl + DOOR.spring, rise: DOOR.rise + 0.1 }] };
  }
  if (kind === 'way') {
    return { through: true, sections: [{ depth: 0, hw: WAY.w / 2, y0: fl, ys: fl + WAY.head, rise: 0 }, { depth: T, hw: WAY.innerW / 2, y0: fl, ys: fl + WAY.head, rise: 0 }] };
  }
  const outer: Section = { depth: 0, hw: F.portW / 2 + REBATE.round, y0: F.portSillM - 0.1, ys: F.portHeadM + REBATE.round, rise: 0 };
  const throat: Section = { depth: REBATE.deep, hw: F.portW / 2, y0: F.portSillM, ys: F.portHeadM, rise: 0 };
  if (kind === 'blocked') return { through: false, sections: [outer, { ...outer, depth: REBATE.deep }, throat, { ...throat, depth: 0.42 }] };
  return { through: true, sections: [outer, { ...outer, depth: REBATE.deep }, throat, { depth: T, hw: F.portInnerW / 2, y0: F.portSillM, ys: F.portHeadM + 0.35, rise: 0 }] };
}

/** How many pieces each side of a pointed arch is drawn in. */
const ARCH_STEPS = 5;

/** A section's outline from its foot on the left, up and over to its foot on the right: [along from the centre, height]. */
function outline(s: Section): Pt[] {
  const pts: Pt[] = [[-s.hw, s.y0], [-s.hw, s.ys]];
  if (s.rise > 0) {
    // Two centres: each side an arc about a point on the springing line beyond the middle.
    const w = s.hw * 2;
    const r = (w * w * 0.25 + s.rise * s.rise) / w;
    const a0 = Math.atan2(s.rise, r - s.hw);
    for (let side = -1; side <= 1; side += 2) {
      const steps: Pt[] = [];
      for (let k = 1; k <= ARCH_STEPS; k++) {
        const a = (a0 * k) / ARCH_STEPS;
        steps.push([side * (s.hw - r + r * Math.cos(a)), s.ys + r * Math.sin(a)]);
      }
      // The left side climbs to the apex; the right side comes down from it (the apex is in the left's).
      if (side < 0) pts.push(...steps);
      else pts.push(...steps.slice(0, -1).reverse());
    }
  }
  pts.push([s.hw, s.ys], [s.hw, s.y0]);
  return pts;
}

/**
 * The fort: its wall with the doorway, the gunports and the way out cut through it, the wall-walk and what is left of the
 * parapet, the yard, the cliff at its back with a shelf of turf on top, the remains of the steps. Everything is solid by
 * being drawn (the collision's bake), so a change here is a bake.
 */
export function buildBayardsCoveFort(): THREE.Group {
  const F = BAYARDS_FORT;
  const T = F.thickness;
  const g = new THREE.Group();
  g.name = 'bayards-cove-fort';
  const stone = new Acc();
  const rock = new Acc();
  const plain = new Acc();
  const dark = new Acc();
  const stretches = fortStretches();

  let run = 0;
  stretches.forEach((st, i) => {
    const L = st.len;
    const at = (x: number, depth: number, y: number): V3 => P(st.a[0] + st.d[0] * x + st.inn[0] * depth, st.a[1] + st.d[1] * x + st.inn[1] * depth, y);
    const out: V3 = [-st.inn[0], 0, st.inn[1]];
    const inw: V3 = [st.inn[0], 0, -st.inn[1]];
    const top = (x: number) => F.walkM + st.upA + ((st.upB - st.upA) * x) / L;
    const uvAt = (x: number, y: number): Pt => [(run + x) / TILE.u, y / TILE.v];
    const span = (depth: number): Pt => [(st.in0 * depth) / T, L + ((st.in1 - L) * depth) / T];
    const openings = FORT_OPENINGS.filter((o) => o.seg === i)
      .map((o) => ({ o, x: o.s * L, ...sectionsOf(o.kind) }))
      .sort((p, q) => p.x - q.x);

    // A face of the wall (the outer one, or the yard's) between x0 and x1, from `foot` to `head(x)`, round its openings.
    const face = (depth: number, x0: number, x1: number, foot: number, head: (x: number) => number, facing: V3, col: RGB, holes: { x: number; s: Section }[]) => {
      const rect = (xa: number, xb: number, ya: number, yb0: number, yb1: number) => {
        if (xb - xa < 1e-4) return;
        stone.quad(at(xa, depth, ya), at(xb, depth, ya), at(xb, depth, yb1), at(xa, depth, yb0), facing, [uvAt(xa, ya), uvAt(xb, ya), uvAt(xb, yb1), uvAt(xa, yb0)], col);
      };
      let x = x0;
      for (const h of holes) {
        const l = h.x - h.s.hw;
        const r = h.x + h.s.hw;
        rect(x, l, foot, head(x), head(l));
        if (h.s.y0 > foot + 1e-3) rect(l, r, foot, h.s.y0, h.s.y0);
        const crown = h.s.ys + h.s.rise;
        if (h.s.rise > 0) {
          // The spandrels: from the arch up to the level of its apex.
          const pts = outline(h.s).slice(1, -1);
          for (let k = 0; k + 1 < pts.length; k++) {
            const [xa, ya] = pts[k]!;
            const [xb, yb] = pts[k + 1]!;
            stone.quad(at(h.x + xa, depth, ya), at(h.x + xb, depth, yb), at(h.x + xb, depth, crown), at(h.x + xa, depth, crown), facing, [uvAt(h.x + xa, ya), uvAt(h.x + xb, yb), uvAt(h.x + xb, crown), uvAt(h.x + xa, crown)], col);
          }
        }
        rect(l, r, crown, head(l), head(r));
        x = r;
      }
      rect(x, x1, foot, head(x), head(x1));
    };

    // The outer face: the foot the tide darkens, then the wall round its openings up to what is left of the parapet.
    stone.quad(at(0, 0, F.footM), at(L, 0, F.footM), at(L, 0, TIDE.dark), at(0, 0, TIDE.dark), out, [uvAt(0, F.footM), uvAt(L, F.footM), uvAt(L, TIDE.dark), uvAt(0, TIDE.dark)], WEED);
    stone.quad(at(0, 0, TIDE.dark), at(L, 0, TIDE.dark), at(L, 0, TIDE.clear), at(0, 0, TIDE.clear), out, [uvAt(0, TIDE.dark), uvAt(L, TIDE.dark), uvAt(L, TIDE.clear), uvAt(0, TIDE.clear)], [WEED, WEED, WHITE, WHITE]);
    face(0, 0, L, TIDE.clear, top, out, WHITE, openings.map((p) => ({ x: p.x, s: p.sections[0]! })));
    // The yard's face, up to the wall-walk.
    const [i0, i1] = span(T);
    face(T, i0, i1, F.floorM - 0.3, () => F.walkM, inw, SHADE, openings.filter((p) => p.through).map((p) => ({ x: p.x, s: p.sections[p.sections.length - 1]! })));

    // Through the wall at each opening: jambs, sill and head from section to section.
    for (const p of openings) {
      const mid = at(p.x, T / 2, (p.sections[0]!.y0 + p.sections[0]!.ys) / 2);
      for (let k = 0; k + 1 < p.sections.length; k++) {
        const A = p.sections[k]!;
        const B = p.sections[k + 1]!;
        const oa = outline(A);
        const ob = outline(B);
        for (let j = 0; j < oa.length; j++) {
          const j2 = (j + 1) % oa.length;
          const a = at(p.x + oa[j]![0], A.depth, oa[j]![1]);
          const b = at(p.x + oa[j2]![0], A.depth, oa[j2]![1]);
          const c = at(p.x + ob[j2]![0], B.depth, ob[j2]![1]);
          const d = at(p.x + ob[j]![0], B.depth, ob[j]![1]);
          const cx = (a[0] + b[0] + c[0] + d[0]) / 4;
          const cy = (a[1] + b[1] + c[1] + d[1]) / 4;
          const cz = (a[2] + b[2] + c[2] + d[2]) / 4;
          // Each faces the middle of the opening; a rebate's back faces the river.
          const facing: V3 = [mid[0] - cx + out[0] * 0.4, mid[1] - cy, mid[2] - cz + out[2] * 0.4];
          const ua = (run + p.x + A.depth) / TILE.u;
          const ub = (run + p.x + B.depth + 0.3) / TILE.u;
          stone.quad(a, b, c, d, facing, [[ua, oa[j]![1] / TILE.v], [ua, oa[j2]![1] / TILE.v], [ub, ob[j2]![1] / TILE.v], [ub, ob[j]![1] / TILE.v]], SHADE);
        }
      }
      if (!p.through) {
        // The blocked port: walling across its throat.
        const B = p.sections[p.sections.length - 1]!;
        stone.quad(at(p.x - B.hw, B.depth, B.y0), at(p.x + B.hw, B.depth, B.y0), at(p.x + B.hw, B.depth, B.ys), at(p.x - B.hw, B.depth, B.ys), out, [uvAt(p.x - B.hw + 1.3, B.y0), uvAt(p.x + B.hw + 1.3, B.y0), uvAt(p.x + B.hw + 1.3, B.ys), uvAt(p.x - B.hw + 1.3, B.ys)], SHADE);
      }
      if (p.o.kind === 'door') {
        // The hood mould: a band of dressed stone following the arch, a little proud of the wall.
        const s = p.sections[0]!;
        const pts = outline(s).slice(1, -1);
        const band = pts.map(([x, y]): [Pt, Pt] => {
          // Outwards from the arch's own middle will do for a band this narrow.
          const dx = x;
          const dy = y - s.ys + 0.6;
          const l = Math.hypot(dx, dy) || 1;
          return [[x + (dx / l) * 0.04, y + (dy / l) * 0.04], [x + (dx / l) * 0.2, y + (dy / l) * 0.2]];
        });
        for (let k = 0; k + 1 < band.length; k++) {
          const [a0, a1] = band[k]!;
          const [b0, b1] = band[k + 1]!;
          stone.quad(at(p.x + a0[0], -0.06, a0[1]), at(p.x + b0[0], -0.06, b0[1]), at(p.x + b1[0], -0.06, b1[1]), at(p.x + a1[0], -0.06, a1[1]), out, [uvAt(a0[0], a0[1]), uvAt(b0[0], b0[1]), uvAt(b1[0], b1[1]), uvAt(a1[0], a1[1])], DRESSED);
        }
      }
    }

    // The wall's head: what is left of the parapet on the river's edge, and the wall-walk behind it, mossed.
    const pd = F.parapet;
    const [p0, p1] = span(pd);
    const planUv = (v: V3): Pt => [v[0] / TILE.u, v[2] / TILE.u];
    const q = (a: V3, b: V3, c: V3, d: V3, facing: V3, col: RGB) => stone.quad(a, b, c, d, facing, [planUv(a), planUv(b), planUv(c), planUv(d)], col);
    q(at(0, 0, top(0)), at(L, 0, top(L)), at(p1, pd, top(L)), at(p0, pd, top(0)), UP, MOSS);
    if (st.upA > 0.02 || st.upB > 0.02) {
      stone.quad(at(p0, pd, F.walkM), at(p1, pd, F.walkM), at(p1, pd, top(L)), at(p0, pd, top(0)), inw, [uvAt(p0, F.walkM), uvAt(p1, F.walkM), uvAt(p1, top(L)), uvAt(p0, top(0))], SHADE);
    }
    q(at(p0, pd, F.walkM), at(p1, pd, F.walkM), at(i1, T, F.walkM), at(i0, T, F.walkM), UP, MOSS);

    // The corbels under the parapet's lowest courses, on the side the river sees.
    const visibleFrom = i === 0 ? L * 0.66 : 0;
    for (let x = visibleFrom + 0.4; x < L - 0.2; x += 0.8) {
      const y0 = F.walkM - 0.32;
      const y1 = F.walkM - 0.1;
      const w = 0.11;
      const o = -0.13;
      const uvs: Pt[] = [uvAt(x, y0), uvAt(x + 0.2, y0), uvAt(x + 0.2, y1), uvAt(x, y1)];
      stone.quad(at(x - w, o, y0), at(x + w, o, y0), at(x + w, o, y1), at(x - w, o, y1), out, uvs, WHITE);
      stone.quad(at(x - w, 0, y0), at(x + w, 0, y0), at(x + w, o, y0), at(x - w, o, y0), [0, -1, 0], uvs, SHADE);
      stone.quad(at(x - w, 0, y1), at(x + w, 0, y1), at(x + w, o, y1), at(x - w, o, y1), UP, uvs, WHITE);
      stone.quad(at(x - w, 0, y0), at(x - w, o, y0), at(x - w, o, y1), at(x - w, 0, y1), [-st.d[0], 0, st.d[1]], uvs, SHADE);
      stone.quad(at(x + w, 0, y0), at(x + w, o, y0), at(x + w, o, y1), at(x + w, 0, y1), [st.d[0], 0, -st.d[1]], uvs, SHADE);
    }

    // Putlog holes: two uneven rows of small dark squares, clear of the openings.
    for (const row of [F.floorM - 0.55, F.walkM - 1.25]) {
      for (let x = visibleFrom + 0.9 + hash(i * 7 + row) * 0.8; x < L - 0.5; x += 2.1 + hash(x + row) * 0.7) {
        if (openings.some((p) => Math.abs(x - p.x) < p.sections[0]!.hw + 0.35 && row < p.sections[0]!.ys + p.sections[0]!.rise + 0.3 && row > p.sections[0]!.y0 - 0.3)) continue;
        const y = row + (hash(x * 3.1) - 0.5) * 0.2;
        dark.quad(at(x - 0.08, -0.015, y), at(x + 0.08, -0.015, y), at(x + 0.08, -0.015, y + 0.15), at(x - 0.08, -0.015, y + 0.15), out, [[0, 0], [1, 0], [1, 1], [0, 1]], WHITE);
      }
    }
    run += L;
  });

  // The yard: the quay's level, from wall to wall and under the cliff's foot.
  const first = stretches[0]!;
  const last = stretches[stretches.length - 1]!;
  const yard: Pt[] = [];
  stretches.forEach((st) => yard.push([st.a[0] + st.d[0] * st.in0 + st.inn[0] * T, st.a[1] + st.d[1] * st.in0 + st.inn[1] * T]));
  yard.push([last.a[0] + last.d[0] * last.in1 + last.inn[0] * T, last.a[1] + last.d[1] * last.in1 + last.inn[1] * T]);
  const tris = THREE.ShapeUtils.triangulateShape(yard.map((p) => new THREE.Vector2(p[0], p[1])), []);
  for (const t of tris) {
    const [a, b, c] = t.map((k) => P(yard[k]![0], yard[k]![1], F.floorM + 0.02)) as [V3, V3, V3];
    plain.tri(a, b, c, UP, YARD);
  }

  // The cliff at the back, cut for the platform: bare rock in facets, leaning back a little, ragged along its top and
  // weeded, with a shelf of turf behind it as far as the hillside.
  const nN = first.a[1] + ((F.cliffE - first.a[0]) / first.d[0]) * first.d[1] - 0.3;
  const nS = last.b[1] + ((F.cliffE - last.b[0]) / last.d[0]) * last.d[1] + 0.3;
  const CL = 11;
  const ROWS = [F.floorM - 0.3, F.floorM + 1.3, F.floorM + 2.8];
  const LEAN = [0.6, 0.36, 0.16, 0];
  const line = Array.from({ length: CL }, (_, k) => {
    const f = k / (CL - 1);
    const edge = k === 0 || k === CL - 1;
    const top = edge ? 7.95 : 7.5 + hash(k * 2.9 + 4) * 0.7;
    // Each row's place east of the cliff's line, and its height: the rock's own unevenness, none at the two ends.
    const e = LEAN.map((lean, r) => F.cliffE + lean + (edge ? 0 : (hash(k * 5.3 + r * 17.1) - 0.5) * 0.5));
    return { n: nN + (nS - nN) * f, top, e, y: [...ROWS, top] };
  });
  const rockTone = (k: number, r: number): RGB => {
    const v = 0.2 + hash(k * 1.7 + r * 3.3) * 0.09;
    // Ivy and weed where water runs: more of it towards the top.
    return hash(k * 7.9 + r * 5.1) < 0.06 + r * 0.1 ? [v * 0.6, v * 0.85, v * 0.42] : [v, v * 0.97, v * 0.9];
  };
  // The rock's picture lies once across the whole face (./fortRockTex).
  const cliffFoot = ROWS[0]!;
  const rockUv = (k: number, y: number): Pt => [k / (CL - 1), (y - cliffFoot) / (8.2 - cliffFoot)];
  const SKIRT: RGB = [0.16, 0.155, 0.14];
  const NONE: Pt[] = [[0, 0], [0, 0], [0, 0], [0, 0]];
  for (let k = 0; k + 1 < CL; k++) {
    const a = line[k]!;
    const b = line[k + 1]!;
    for (let r = 0; r < 3; r++) {
      rock.quad(P(a.e[r]!, a.n, a.y[r]!), P(b.e[r]!, b.n, b.y[r]!), P(b.e[r + 1]!, b.n, b.y[r + 1]!), P(a.e[r + 1]!, a.n, a.y[r + 1]!), [1, 0.2, 0], [rockUv(k, a.y[r]!), rockUv(k + 1, b.y[r]!), rockUv(k + 1, b.y[r + 1]!), rockUv(k, a.y[r + 1]!)], [rockTone(k, r), rockTone(k + 1, r), rockTone(k + 1, r + 1), rockTone(k, r + 1)]);
    }
    // The shelf, and its edge where the hillside does not reach it.
    const wa = shelfWest(a.n);
    const wb = shelfWest(b.n);
    const A = P(wa.e, a.n, wa.h);
    const B = P(wb.e, b.n, wb.h);
    plain.quad(P(a.e[3]!, a.n, a.top), P(b.e[3]!, b.n, b.top), B, A, UP, NONE, [TURF, TURF, TURF_DARK, TURF_DARK]);
    rock.quad(A, B, P(wb.e, b.n, wb.h - 3), P(wa.e, a.n, wa.h - 3), [-1, 0, wb.e > wa.e ? 1 : 0], NONE, SKIRT);
  }
  for (const end of [line[0]!, line[CL - 1]!]) {
    // The shelf's two ends, over the walls.
    const w = shelfWest(end.n);
    rock.quad(P(end.e[3]!, end.n, end.top), P(w.e, end.n, w.h), P(w.e, end.n, w.h - 3), P(end.e[3]!, end.n, end.top - 3), [0, 0, end === line[0] ? -1 : 1], NONE, SKIRT);
  }
  // Sockets for the timbers of the lean-to buildings that stood against the cliff: a row of small dark squares.
  for (let k = 0; k < 5; k++) {
    const f = (0.2 + k * 0.14) * (CL - 1);
    const c = Math.floor(f);
    const a = line[c]!;
    const b = line[c + 1]!;
    const n = a.n + (b.n - a.n) * (f - c);
    const y = F.floorM + 2.3;
    // On the face between the second and third rows (a little proud, since the facets are not flat).
    const g2 = (y - ROWS[1]!) / (ROWS[2]! - ROWS[1]!);
    const at2 = (q: { e: number[] }) => q.e[1]! + (q.e[2]! - q.e[1]!) * g2;
    const e = at2(a) + (at2(b) - at2(a)) * (f - c) + 0.07;
    dark.quad(P(e, n - 0.11, y), P(e, n + 0.11, y), P(e, n + 0.11, y + 0.24), P(e, n - 0.11, y + 0.24), [1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], WHITE);
  }

  // What is left of the steps to the wall-walk, against the north wall west of the doorway.
  {
    const st = first;
    const at = (x: number, depth: number, y: number): V3 => P(st.a[0] + st.d[0] * x + st.inn[0] * depth, st.a[1] + st.d[1] * x + st.inn[1] * depth, y);
    const inw: V3 = [st.inn[0], 0, -st.inn[1]];
    const STEPS = 7;
    for (let k = 0; k < STEPS; k++) {
      // The lowest tread is nearest the doorway; they climb towards the cliff.
      const x1 = 6.4 - k * 0.6;
      const x0 = x1 - 0.6;
      const y0 = F.floorM;
      const y1 = F.floorM + 0.3 * (k + 1);
      const d0 = T;
      const d1 = T + 1.0;
      const uv = (x: number, y: number): Pt => [x / TILE.u, y / TILE.v];
      stone.quad(at(x0, d1, y0), at(x1, d1, y0), at(x1, d1, y1), at(x0, d1, y1), inw, [uv(x0, y0), uv(x1, y0), uv(x1, y1), uv(x0, y1)], SHADE);
      stone.quad(at(x1, d0, y1 - 0.3), at(x1, d1, y1 - 0.3), at(x1, d1, y1), at(x1, d0, y1), [st.d[0], 0, -st.d[1]], [uv(0, y1 - 0.3), uv(1, y1 - 0.3), uv(1, y1), uv(0, y1)], WHITE);
      stone.quad(at(x0, d0, y1), at(x1, d0, y1), at(x1, d1, y1), at(x0, d1, y1), UP, [uv(x0, 0), uv(x1, 0), uv(x1, 1), uv(x0, 1)], WHITE);
      if (k === STEPS - 1) stone.quad(at(x0, d0, y0), at(x0, d1, y0), at(x0, d1, y1), at(x0, d0, y1), [-st.d[0], 0, st.d[1]], [uv(0, y0), uv(1, y0), uv(1, y1), uv(0, y1)], SHADE);
    }
  }

  // Grey local limestone and slate in rough, uneven courses with dark joints (agent landmarks2's rubble); the cliff is
  // the rock itself: facets with its beds and joints drawn across them (as plain facets it read as cast concrete).
  const tex = fortRubbleTex();
  const mesh = (acc: Acc, material: THREE.Material, name: string) => {
    const m = new THREE.Mesh(acc.geometry(), material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  mesh(stone, new THREE.MeshStandardMaterial({ map: tex ?? null, color: tex ? 0xd8d6d0 : 0x8a8a84, roughness: 0.95, vertexColors: true }), 'bayards-wall');
  mesh(rock, new THREE.MeshStandardMaterial({ map: fortRockTex() ?? null, color: 0xffffff, roughness: 1, vertexColors: true }), 'bayards-cliff');
  mesh(plain, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, vertexColors: true }), 'bayards-yard');
  mesh(dark, new THREE.MeshStandardMaterial({ color: 0x1c1a17, roughness: 1 }), 'bayards-holes').castShadow = false;
  return g;
}

/** The yard's trodden earth and gravel; the shelf's turf (linear RGB, as vertex colours). */
const YARD: RGB = [0.095, 0.088, 0.072];
const TURF: RGB = [0.05, 0.068, 0.026];
const TURF_DARK: RGB = [0.04, 0.055, 0.022];

/** Where the shelf behind the cliff meets the hillside, and how high (it keeps off Castle Steps at its south-west). */
function shelfWest(n: number): { e: number; h: number } {
  if (n > -20) return { e: -303.6, h: 8.3 };
  if (n > -23.2) return { e: -303.6 + ((-20 - n) / 3.2) * 1.2, h: 8.3 - ((-20 - n) / 3.2) * 0.6 };
  const f = Math.min(1, (-23.2 - n) / 2.6);
  return { e: -302.4 + f * 2.2, h: 7.7 - f * 0.2 };
}

/** Rubble walling of grey limestone and slate, about 256 px to 3 m: courses of flat stones of uneven length and depth. */
function fortRubbleTex(): THREE.Texture | undefined {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return canvasTex('bayards-rubble', 256, 128, (g) => {
    g.fillStyle = '#5b5852';
    g.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; ) {
      const h = 7 + rnd() * 9;
      for (let x = -rnd() * 20; x < 256; ) {
        const w = 12 + rnd() * 30;
        const v = 126 + rnd() * 46;
        const warm = rnd() < 0.35 ? 10 : 0;
        const blue = rnd() < 0.2 ? 8 : 0;
        g.fillStyle = `rgb(${Math.round(v + warm)}, ${Math.round(v + warm * 0.4)}, ${Math.round(v - warm * 0.6 + blue)})`;
        const inset = 0.8 + rnd() * 0.8;
        g.fillRect(x + inset, y + inset, w - 2 * inset, h - 2 * inset * (0.6 + rnd() * 0.6));
        x += w;
      }
      y += h;
    }
  });
}

/** Whether (e, n) is inside the fort's outer face (the map's footpath there is drawn as the yard's own trodden floor). */
export function inBayardsFort(e: number, n: number): boolean {
  let inside = false;
  for (let i = 0, j = FORT_WALL.length - 1; i < FORT_WALL.length; j = i++) {
    const [ae, an] = FORT_WALL[i]!.at;
    const [be, bn] = FORT_WALL[j]!.at;
    if (an > n !== bn > n && e < ae + ((n - an) / (bn - an)) * (be - ae)) inside = !inside;
  }
  return inside;
}

/**
 * Bare rock for the cliff, once across its whole face (512 px to about 17 m): the Dart's slates in thin beds dipping to
 * the south, joints across them, weathered patches and dark seeps from the turf above (E: the look of a cut face in
 * this stone; nobody has drawn this one).
 */
function fortRockTex(): THREE.Texture | undefined {
  let seed = 23;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return canvasTex(
    'bayards-rock',
    512,
    128,
    (g) => {
      g.fillStyle = '#a7a39b';
      g.fillRect(0, 0, 512, 128);
      // The beds, in a frame turned to their dip.
      g.save();
      g.translate(256, 64);
      g.rotate(0.21);
      for (let y = -140; y < 140; ) {
        const h = 2 + rnd() * 7;
        for (let x = -300; x < 300; ) {
          const w = 30 + rnd() * 110;
          const v = 132 + rnd() * 70;
          const warm = rnd() < 0.3 ? 9 : 0;
          g.fillStyle = `rgb(${Math.round(v + warm)}, ${Math.round(v + warm * 0.3)}, ${Math.round(v - 4 - warm * 0.5)})`;
          g.fillRect(x, y, w + 1, h + 1);
          // A joint across the bed where one block ends, now and then running on through the next beds.
          g.fillStyle = 'rgba(38, 36, 33, 0.75)';
          g.fillRect(x + w - 0.6, y - (rnd() < 0.25 ? h * (1 + rnd() * 2) : 0), 1.2, h * (rnd() < 0.25 ? 3 : 1));
          x += w;
        }
        // The bedding plane under it: a dark line, thicker where a bed has weathered back.
        g.fillStyle = `rgba(30, 29, 27, ${0.45 + rnd() * 0.4})`;
        g.fillRect(-300, y + h - 0.5, 600, rnd() < 0.2 ? 2 : 1);
        y += h;
      }
      g.restore();
      // Weathered patches, lighter and darker.
      for (let k = 0; k < 70; k++) {
        const v = rnd() < 0.5 ? 40 : 215;
        g.fillStyle = `rgba(${v}, ${v}, ${v - 6}, ${0.05 + rnd() * 0.09})`;
        g.beginPath();
        g.ellipse(rnd() * 512, rnd() * 128, 8 + rnd() * 34, 4 + rnd() * 12, rnd() * 0.6, 0, Math.PI * 2);
        g.fill();
      }
      // Seeps down the face from the turf (the top of the picture is the top of the cliff).
      for (let k = 0; k < 16; k++) {
        const x = rnd() * 512;
        const len = 30 + rnd() * 80;
        const grad = g.createLinearGradient(0, 0, 0, len);
        const rust = rnd() < 0.35;
        grad.addColorStop(0, rust ? 'rgba(88, 62, 38, 0.5)' : 'rgba(28, 32, 24, 0.55)');
        grad.addColorStop(1, 'rgba(40, 38, 32, 0)');
        g.fillStyle = grad;
        g.fillRect(x, 0, 3 + rnd() * 9, len);
      }
    },
    false,
  );
}

/**
 * The yard is a platform cut out of the cliff: the town grid's cells under its landward end are brought down to the
 * quay's level (in place; returns how many). Called once the quays are filled and before the roads read the ground, by
 * the renderer (the picture, and so the collision's bake) and the tests' real town, so that the footpath through the
 * fort and Castle Steps are laid on the ground as cut.
 */
export function layFortYard(grid: { e0: number; n0: number; cell: number; nx: number; ny: number }, values: Float32Array): number {
  const F = BAYARDS_FORT;
  const first = FORT_WALL[0]!.at;
  const last = FORT_WALL[FORT_WALL.length - 1]!.at;
  let lowered = 0;
  const i0 = Math.floor((F.cliffE - 2 - grid.e0) / grid.cell);
  const i1 = Math.floor((F.cliffE + 6 - grid.e0) / grid.cell);
  const j0 = Math.floor((last[1] - 2 - grid.n0) / grid.cell);
  const j1 = Math.floor((first[1] + 2 - grid.n0) / grid.cell);
  for (let j = Math.max(0, j0); j <= Math.min(grid.ny - 1, j1); j++) {
    for (let i = Math.max(0, i0); i <= Math.min(grid.nx - 1, i1); i++) {
      const e = grid.e0 + (i + 0.5) * grid.cell;
      const n = grid.n0 + (j + 0.5) * grid.cell;
      // Cells whose centres are in the yard or under its two side walls, east of the cliff's face.
      if (e < F.cliffE || n < last[1] - 0.5 || n > first[1] + 0.5) continue;
      const k = j * grid.nx + i;
      if (values[k]! > F.floorM) {
        values[k] = F.floorM;
        lowered++;
      }
    }
  }
  return lowered;
}

/** The fort's outline (local e, n) as a footprint: the wall's outer face, closed along the cliff. */
export function bayardsFortFootprint(): [number, number][] {
  return FORT_WALL.map((v) => [v.at[0], v.at[1]] as [number, number]);
}

/** The features with the fort's footprint added (it is not in the building data): solid where it stands in the water. */
export function withBayardsFort<T extends { buildings: readonly unknown[] }>(f: T): T {
  const fort = { r: bayardsFortFootprint(), b: BAYARDS_FORT.footM, t: BAYARDS_FORT.topM, n: "Bayard's Cove Fort", c: 'fort', s: 'f' };
  return { ...f, buildings: [...f.buildings, fort] };
}
