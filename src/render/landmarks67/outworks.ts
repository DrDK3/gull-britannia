import * as THREE from 'three';
import { KIT_FACE, type Kit } from '../landmarks';
import { WARFLEET_QUAY_LINE } from '../../sim/env/coastRocks';
import { addChurchPost } from './churchPosts';
import { Bits } from './close';
import { Front } from './front';
import { figure } from './sheds';
import { IRON, arc, flat, frameOf, sheet } from './trim';

/**
 * Gull Britannia: (bays) a petrol pump (at the foot of the file), and three listed structures that stand away from any building in the data and had nothing drawn
 * (docs/1967/buildings-record.md), each after its list entry, none of its words copied:
 *
 * - R-50, the garden wall and gateway on Mount Boone Lane (Grade II, 1209802). Recorded: rubble, battlemented, about 2 m
 *   high, a ridged granite coping; a gateway by the corner with two square red sandstone piers with chamfered corners,
 *   stepped caps and large balls. Guessed: which side of the lane, the run (30 m), the merlons' size, the piers' height.
 * - R-52, the temple summerhouse on Swannaton Road (Grade II, 1217976). Recorded: about 1820 to 1830, plastered rubble; an open
 *   portico of three bays between the side walls' ends on wooden Doric columns, a frieze with triglyphs, the roof's gable
 *   end made the pediment, slates, three round-headed niches at the back and one in each side, terraced into a steep
 *   hillside on the road's south-west side. Guessed: every size, the exact place, and the bearing it faces.
 * - R-53, Warfleet's east lime kiln and its quay (Grade II, 1208281). Recorded: a rubble quay about 30 m long below Castle
 *   Road, the kiln towards its east end against the terrace, loaded from a platform behind, two large arched openings
 *   with timber lintels under low relieving arches. The survey's own ground has the quay's level (3.8 m) and its
 *   terrace. Guessed: the quay's line to a metre or two, the kiln's size, the platform's level.
 *
 * Solid: the walls, piers and caps, the summerhouse's terrace, floor, walls and roof, the quay and the kiln. The
 * piers' balls and the summerhouse's columns are drawing only and posts. Copings, joints, niches, the frieze and the
 * arches are drawing only.
 */
type Ground = (e: number, n: number) => number;
type P = [number, number];

const RUBBLE = 0x857c6f;
const QUAY_STONE = 0x7a756b;
const QUAY_DARK = 0x67625a;
const GRANITE = 0x9b9891;
const SANDSTONE = 0x9c6a55;
const PLASTER = 0xe4dcc8;
const JOINERY = 0xf0ece0;
const SHADE = 0xb9b2a2;
const SLATE = 0x4a4743;
const PAVING = 0x7f7b73;
const HOLE = 0x1c1b19;
const OAK = 0x4b3b2b;
const LIME = 0xb9b3a3;

/** What a kit names its surface while `f` draws: rubble that is seen stone by stone (landmarks.ts KIT_FACE). Both kits. */
function surfaced(kit: Kit, face: number, f: () => void): void {
  const was = [kit.surface, kit.thin.surface] as const;
  kit.surface = kit.thin.surface = face;
  f();
  [kit.surface, kit.thin.surface] = was;
}

/**
 * Mount Boone's wall: from `from` along `to`, its face to the lane on the right. Its line is 4.6 m from the lane's
 * middle, a pace off the tar; the gateway is where the ground behind is level with the lane.
 */
export const BOONE_WALL = { from: [-630.9, 533.8] as P, to: [-602.15, 542.3] as P, height: 2, thick: 0.45, gate: [23.9, 26.9] as P, pier: 0.7, pierHeight: 2.7 } as const;

export function booneWall(kit: Kit, ground: Ground): void {
  const W = BOONE_WALL;
  const F = new Front(W.from, W.to);
  const K = kit.thin;
  const lane = (u: number) => ground(...F.en(u, 0.5));
  const foot = (u: number) => Math.min(ground(...F.en(u, 0.4)), ground(...F.en(u, -0.4))) - 0.4;
  const near = new Bits();
  const cope = (u0: number, u1: number, y: number) => {
    // A ridged coping: two slopes to a ridge, a hand over the wall each side.
    const h = W.thick / 2 + 0.05;
    const s = new Bits();
    s.quad([u0, y, h], [u1, y, h], [u1, y + 0.05, h], [u0, y + 0.05, h]).quad([u0, y + 0.05, h], [u1, y + 0.05, h], [u1, y + 0.17, 0], [u0, y + 0.17, 0]).quad([u1, y + 0.05, -h], [u0, y + 0.05, -h], [u0, y + 0.17, 0], [u1, y + 0.17, 0]).quad([u1, y, -h], [u0, y, -h], [u0, y + 0.05, -h], [u1, y + 0.05, -h]).quad([u0, y, -h], [u0, y, h], [u0, y + 0.05, h], [u0, y + 0.05, -h]).quad([u1, y, h], [u1, y, -h], [u1, y + 0.05, -h], [u1, y + 0.05, h]).quad([u0, y, h], [u0, y, -h], [u1, y, -h], [u1, y, h]);
    const tri = (u: number, d: number) => (d > 0 ? s.quad([u, y + 0.05, h], [u, y + 0.05, -h], [u, y + 0.17, 0], [u, y + 0.17, 0]) : s.quad([u, y + 0.05, -h], [u, y + 0.05, h], [u, y + 0.17, 0], [u, y + 0.17, 0]));
    tri(u0, -1);
    tri(u1, 1);
    s.add(K.close, frameOf(F), GRANITE);
  };
  // Its low wall in lengths that step down the lane, and two merlons on each. The copings are the near level's.
  for (const [a, b] of [[0, W.gate[0] - W.pier], [W.gate[1] + W.pier, F.length]] as const) {
    const n = Math.max(1, Math.round((b - a) / 4.6));
    const step = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const u0 = a + step * i;
      const u1 = u0 + step;
      const us = [0, 0.25, 0.5, 0.75, 1].map((f) => u0 + step * f);
      const low = Math.min(...us.map(foot));
      const top = us.reduce((q, u) => q + lane(u), 0) / us.length + W.height;
      const teeth = Math.max(1, Math.round(step / 2.3));
      surfaced(kit, KIT_FACE.rubble, () => {
        F.stand(kit, (u0 + u1) / 2, low, 0, step, top - 0.45 - low, W.thick, RUBBLE);
        for (let k = 0; k < teeth; k++) F.stand(kit, u0 + (step * (k + 0.5)) / teeth, top - 0.45, 0, (step / teeth) * 0.58, 0.45, W.thick, RUBBLE);
      });
      for (let k = 0; k < teeth; k++) {
        const c = u0 + (step * (k + 0.5)) / teeth;
        const half = (step / teeth) * 0.29;
        cope(c - half - 0.03, c + half + 0.03, top);
        cope(c + half + 0.03, k + 1 < teeth ? c + step / teeth - half - 0.03 : u1, top - 0.45);
        if (!k) cope(u0, c - half - 0.03, top - 0.45);
      }
    }
  }
  const [s0, s1] = [W.gate[0] - W.pier / 2, W.gate[1] + W.pier / 2];
  const pierTop = Math.max(lane(s0), lane(s1)) + W.pierHeight;
  for (const u of [s0, s1]) {
    const low = foot(u);
    F.stand(kit, u, low, 0, W.pier, pierTop - low, W.pier, SANDSTONE);
    F.box(kit, u, pierTop, 0, W.pier + 0.2, 0.14, W.pier + 0.2, SANDSTONE);
    F.stand(kit, u, pierTop + 0.14, 0, W.pier - 0.12, 0.24, W.pier - 0.12, SANDSTONE);
    const y = pierTop + 0.38;
    (K.close ?? K).add(new THREE.CylinderGeometry(0.12, 0.17, 0.12, 10, 1).translate(0, 0.06, 0), F.m(u, y, 0), SANDSTONE);
    K.add(new THREE.SphereGeometry(0.25, 6, 4).translate(0, 0.34, 0), F.m(u, y, 0), SANDSTONE, true);
    K.close?.add(new THREE.SphereGeometry(0.255, 14, 10).translate(0, 0.34, 0), F.m(u, y, 0), SANDSTONE, true);
    const [e, n] = F.en(u, 0);
    addChurchPost({ what: "Mount Boone's gate pier", e, n, ground: y, height: 0.59, radius: 0.25 });
    // The ashlar's joints and the plinth, on the lane's face.
    const base = lane(u);
    near.box(u - W.pier / 2 - 0.05, u + W.pier / 2 + 0.05, base - 0.2, base + 0.3, W.pier / 2, W.pier / 2 + 0.05);
    for (let h = base + 0.6; h < pierTop - 0.1; h += 0.32) near.box(u - W.pier / 2 + 0.05, u + W.pier / 2 - 0.05, h, h + 0.285, W.pier / 2, W.pier / 2 + 0.018);
  }
  near.add(K.close, frameOf(F), SANDSTONE);
}

/** The summerhouse: the middle of its plan, the bearing its portico faces, its width, its depth and the terrace before it. */
export const SUMMERHOUSE = { at: [-164, -420] as P, faces: 65, width: 5.2, depth: 2.5, terrace: 0.65, columns: 4, order: 2.45, rise: 1.05 } as const;

/** Its portico's front as a frame: u from its left end as you look out, v out from the columns' face. */
export function summerhouseFront(): Front {
  const S = SUMMERHOUSE;
  const b = (S.faces * Math.PI) / 180;
  const [oe, on] = [Math.sin(b), Math.cos(b)];
  const at = (u: number): P => [S.at[0] + (oe * S.depth) / 2 - on * u, S.at[1] + (on * S.depth) / 2 + oe * u];
  return new Front(at(-S.width / 2), at(S.width / 2));
}

/** Its floor: a hand over the highest ground under it, so that no ground is cut. */
export function summerhouseFloor(ground: Ground): number {
  const F = summerhouseFront();
  let hi = -Infinity;
  for (let u = -0.2; u <= F.length + 0.21; u += 0.4) for (let v = -SUMMERHOUSE.depth - 0.1; v <= 0.01; v += 0.2) hi = Math.max(hi, ground(...F.en(u, v)));
  return hi + 0.08;
}

export function summerhouse(kit: Kit, ground: Ground): void {
  const S = SUMMERHOUSE;
  const F = summerhouseFront();
  const K = kit.thin;
  const L = F.length;
  const D = S.depth;
  const floor = summerhouseFloor(ground);
  let low = Infinity;
  for (let u = -0.3; u <= L + 0.31; u += 0.4) for (const v of [0, S.terrace, S.terrace + 0.3]) low = Math.min(low, ground(...F.en(u, v)));
  low -= 0.4;
  // The terrace it stands on: filled ground behind a rubble wall, paved.
  surfaced(kit, KIT_FACE.rubble, () => F.stand(kit, L / 2, low, (S.terrace - D - 0.1) / 2, L + 0.6, floor - 0.12 - low, D + 0.1 + S.terrace, RUBBLE));
  surfaced(kit, KIT_FACE.paving, () => F.box(kit, L / 2, floor - 0.12, (S.terrace - D - 0.06) / 2, L + 0.7, 0.12, D + 0.1 + S.terrace + 0.1, PAVING));
  // The back and the two side walls, plastered; the side walls' ends are the portico's outer pilasters.
  const T = 0.35;
  const top = floor + S.order;
  F.stand(kit, L / 2, floor, -D + T / 2, L, S.order, T, PLASTER);
  for (const u of [T / 2, L - T / 2]) F.stand(kit, u, floor, (T - D) / 2, T, S.order, D - T, PLASTER);
  // The entablature and the roof, its gable end the pediment.
  F.box(kit, L / 2, top, -D / 2, L + 0.1, 0.42, D + 0.1, JOINERY);
  const eaves = top + 0.42;
  const half = L / 2 + 0.28;
  const slope = (y: number, h: number, r: number, v0: number, v1: number, hex: number, k: Kit) => {
    const s = new THREE.Shape([new THREE.Vector2(-h, 0), new THREE.Vector2(h, 0), new THREE.Vector2(0, r)]);
    k.add(new THREE.ExtrudeGeometry(s, { depth: v1 - v0, bevelEnabled: false }).translate(0, 0, v0), F.m(L / 2, y, 0), hex);
  };
  slope(eaves, half, S.rise, -D - 0.12, 0.12, SLATE, kit);
  // Drawing only from here. The pediment: its field, and a raking cornice over it.
  sheet(K, frameOf(F), [[L / 2 - half + 0.25, eaves + 0.03], [L / 2 + half - 0.25, eaves + 0.03], [L / 2, eaves + S.rise - 0.08]], 0.13, PLASTER);
  const rake: P[] = [[L / 2 - half, eaves + 0.02], [L / 2, eaves + S.rise + 0.03], [L / 2 + half, eaves + 0.02]];
  new Bits().run(rake, 0.12, 0.1, 0.26).box(-0.28, L + 0.28, eaves - 0.06, eaves + 0.04, 0.02, 0.26, true).add(K, frameOf(F), JOINERY);
  // The columns: Roman Doric, a little drawn in to the neck; posts to the gull.
  const bay = (L - T) / S.columns;
  for (let i = 0; i < S.columns; i++) {
    const u = T / 2 + bay * (i + 0.5);
    const m = F.m(u, floor, -0.2);
    K.add(new THREE.CylinderGeometry(0.125, 0.15, S.order - 0.2, 8, 1, true).translate(0, S.order / 2, 0), m, JOINERY, true);
    const c = K.close;
    if (c) {
      F.box(c, u, floor, -0.2, 0.4, 0.09, 0.4, JOINERY);
      c.add(new THREE.CylinderGeometry(0.17, 0.19, 0.08, 14, 1).translate(0, 0.13, 0), m, JOINERY);
      c.add(new THREE.CylinderGeometry(0.19, 0.13, 0.08, 14, 1).translate(0, S.order - 0.12, 0), m, JOINERY);
    }
    F.box(K, u, top - 0.08, -0.2, 0.4, 0.08, 0.4, JOINERY);
    const [e, n] = F.en(u, -0.2);
    addChurchPost({ what: "the summerhouse's column", e, n, ground: floor, height: S.order, radius: 0.16 });
  }
  // The niches: three in the back wall and one in each side, round-headed, their hollow a shade under the plaster.
  const niche = (N: Front, u: number, v: number) => {
    const M = frameOf(N);
    const [w, sill, spring] = [0.62, floor + 0.7, floor + 1.55];
    const head = arc(u, spring, w, w / 2 - 1e-3, 6);
    sheet(K, M, [[u - w / 2, sill], [u + w / 2, sill], ...head.slice().reverse()], v + 0.012, SHADE);
    if (K.close) sheet(K.close, M, [[u - w / 2, sill], [u - w / 2 + 0.17, sill], [u - w / 2 + 0.17, spring + 0.1], [u - w / 2, spring]], v + 0.016, 0x8f897c);
    new Bits().box(u - w / 2 - 0.07, u + w / 2 + 0.07, sill - 0.08, sill, v, v + 0.07, true).add(K.close, M, PLASTER);
    new Bits().box(u - w / 2 - 0.05, u - w / 2, sill, spring, v, v + 0.03).box(u + w / 2, u + w / 2 + 0.05, sill, spring, v, v + 0.03).run(arc(u, spring, w + 0.05, w / 2 + 0.024, 10), 0.05, v, v + 0.03).add(K.close, M, PLASTER);
  };
  for (const f of [0.22, 0.5, 0.78]) niche(F, T + (L - 2 * T) * f, -D + T);
  // (A side wall's inner face, seen from within: a front whose outside is the room.)
  const south = new Front(F.en(T, 0), F.en(T, -D));
  const north = new Front(F.en(L - T, -D), F.en(L - T, 0));
  for (const N of [south, north]) niche(N, N.uv(...F.en(T, -D / 2 + 0.1))[0], 0);
  // The frieze's triglyphs, two to a bay, each over its row of drops; and the blocks under the cornice.
  const c = K.close;
  if (!c) return;
  const b = new Bits();
  const count = S.columns * 2 + 1;
  for (let i = 0; i < count; i++) {
    const u = 0.14 + ((L - 0.28) * i) / (count - 1);
    for (const d of [-0.085, 0, 0.085]) b.box(u + d - 0.03, u + d + 0.03, top + 0.12, top + 0.34, 0.05, 0.085);
    b.box(u - 0.13, u + 0.13, top + 0.07, top + 0.1, 0.05, 0.09, true).box(u - 0.12, u + 0.12, eaves - 0.1, eaves - 0.06, 0.05, 0.22, true);
  }
  b.box(-0.05, L + 0.05, top + 0.1, top + 0.12, 0.05, 0.1, true);
  b.add(c, frameOf(F), JOINERY);
}

/** Warfleet's east quay and kiln: the quay's level (the survey's), and where the kiln stands on its frame. */
export const WARFLEET_QUAY = { line: WARFLEET_QUAY_LINE, deck: 3.82, kiln: { u: 9.3, width: 5.4, front: -6.1, back: -9.1, platform: 7.3 } } as const;

/** The quay's edge as a frame: u from its east end, v out over the creek. */
export function warfleetQuayFront(): Front {
  return new Front(WARFLEET_QUAY.line[0] as P, WARFLEET_QUAY.line[1] as P);
}

export function warfleetQuay(kit: Kit, ground: Ground): void {
  const Q = WARFLEET_QUAY;
  const F = warfleetQuayFront();
  const K = kit.thin;
  const n = Math.round(F.length / 3.7);
  const step = F.length / n;
  const near = new Bits();
  for (let i = 0; i < n; i++) {
    const [u0, u1] = [step * i, step * (i + 1)];
    let foot = Infinity;
    for (const f of [0, 0.25, 0.5, 0.75, 1]) for (const v of [0, 0.4]) foot = Math.min(foot, ground(...F.en(u0 + step * f, v)));
    foot = Math.min(foot, Q.deck - 1) - 0.4;
    // Back to where the ground is the deck's own level: no further, so that nothing of it is over the bank.
    let back = 1.2;
    while (back < 8 && Math.min(...[u0, (u0 + u1) / 2, u1].map((u) => ground(...F.en(u, -back)))) < Q.deck - 0.05) back += 0.3;
    const mid = (u0 + u1) / 2;
    surfaced(kit, KIT_FACE.rubble, () => F.stand(kit, mid, foot, -back / 2, step, Q.deck - 0.02 - foot, back, i % 2 ? QUAY_STONE : 0x767168));
    // The level behind its coping.
    surfaced(kit, KIT_FACE.paving, () => kit.add(new THREE.PlaneGeometry(step, back - 0.55).rotateX(-Math.PI / 2), F.m(mid, Q.deck - 0.005, -(0.55 + back) / 2), PAVING));
    for (let u = u0; u < u1 - 0.1; u += step / 3) near.box(u + 0.015, u + step / 3 - 0.015, Q.deck - 0.13, Q.deck - 0.02, 0.04, 0.06);
  }
  // Its coping of long stones.
  F.box(kit, F.length / 2, Q.deck - 0.16, -0.255, F.length, 0.16, 0.59, GRANITE);
  near.add(K.close, frameOf(F), GRANITE);
  // The kiln: a rubble mass against the terrace, battered at its foot, its platform behind at the upper path's level.
  const { u, width, front, back, platform } = Q.kiln;
  let foot = Infinity;
  for (let k = 0; k <= 6; k++) for (const v of [front, back]) foot = Math.min(foot, ground(...F.en(u - width / 2 + (width * k) / 6, v)));
  foot -= 0.4;
  const v = (front + back) / 2;
  const deep = front - back;
  surfaced(kit, KIT_FACE.rubble, () => {
    F.stand(kit, u, foot, v, width + 0.24, 1.3, deep + 0.24, QUAY_DARK);
    F.stand(kit, u, foot, v, width, platform - foot, deep, QUAY_STONE);
    // Its parapet on the three sides away from the path it was loaded from.
    F.stand(kit, u, platform, front - 0.2, width, 0.7, 0.4, QUAY_DARK);
    for (const s of [-1, 1]) F.stand(kit, u + s * (width / 2 - 0.2), platform, v - 0.2, 0.4, 0.7, deep - 0.4, QUAY_DARK);
  });
  // Drawing only: the two draw-arches, the lintels under them, the lime's stain, and the pot's mouth.
  const M = frameOf(F);
  const w = 1.55;
  const sill = Math.max(...[-1, 1].map((s) => ground(...F.en(u + s * width * 0.24, front + 0.2)))) - 0.05;
  const spring = sill + 1.75;
  for (const s of [-1, 1]) {
    const m = u + s * width * 0.24;
    const z = front + 0.125;
    sheet(K, M, [[m - w / 2, sill], [m + w / 2, sill], ...arc(m, spring, w, 0.42, 6).reverse()], z + 0.01, HOLE);
    F.box(K, m, spring - 0.2, z + 0.03, w + 0.5, 0.2, 0.1, OAK);
    const ring = arc(m, spring + 0.02, w + 0.26, 0.55, 10);
    new Bits().line(arc(m, spring + 0.02, w + 0.26, 0.55, 5).reverse(), 0.26, z + 0.03).add(K, M, QUAY_DARK);
    if (K.close) {
      const b = new Bits();
      for (let k = 0; k < 10; k++) {
        const p = ring[k]!;
        const q = ring[k + 1] ?? p;
        const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const;
        b.box(c[0] - 0.055, c[0] + 0.055, c[1] - 0.12, c[1] + 0.12, z + 0.05, z + 0.075);
      }
      b.add(K.close, M, QUAY_STONE);
    }
  }
  sheet(K, M, [[u - 0.45, sill], [u + 0.45, sill], [u + 0.3, sill + 1.5], [u - 0.3, sill + 1.5]], front + 0.13, LIME);
  const at = F.m(u, platform, v - 0.2);
  K.add(new THREE.CircleGeometry(0.8, 9).rotateX(-Math.PI / 2).translate(0, 0.02, 0), at, HOLE);
  (K.close ?? K).add(new THREE.RingGeometry(0.8, 1.05, 14).rotateX(-Math.PI / 2).translate(0, 0.015, 0), at, LIME);
}

/**
 * The motor engineers' petrol pump (R-57, D354) at the kerb before No. 53 Victoria Road (building 2483, whose front to the
 * street this is): between the front's two bays, so before neither the door nor a window. Its place at the kerb, its
 * size, its green and its price are guesses; it carries no name, brand or emblem.
 *
 * It is a post, as a bin or a lamp is, and all its drawing is `thin`: in half-metre cells it would be a block larger than
 * itself. The bake takes it through the posts' list.
 */
export const PUMP = { a: [-599.2, 336.8] as P, b: [-604.8, 334.8] as P, u: 2.97, v: 2.9, w: 0.5, d: 0.4, h: 1.6, globe: 0.17, price: [5, 3] as P } as const;
export const pumpFront = (): Front => new Front(PUMP.a, PUMP.b);
/** The pavement under it: the highest of its corners, as drawn. */
export const pumpFoot = (paving: Ground): number => Math.max(...[-1, 1].flatMap((i) => [-1, 1].map((j) => paving(...pumpFront().en(PUMP.u + (i * PUMP.w) / 2, PUMP.v + (j * PUMP.d) / 2)))));

const PUMP_GREEN = 0x3d6657;
const OPAL = 0xe9dfb4;
const DIAL = 0xeeebe0;

export function petrolPump(kit: Kit, paving: Ground): void {
  const { u, v, w, d, h, globe } = PUMP;
  const F = pumpFront();
  const K = kit.thin;
  const y = pumpFoot(paving);
  F.stand(K, u, y - 0.12, v, w, h + 0.12, d, PUMP_GREEN);
  const at = F.m(u, y + h + globe + 0.05, v);
  K.add(new THREE.SphereGeometry(globe, 6, 4), at, OPAL, true);
  // A dial on each side, to the street and to the shop: the same piece turned about.
  const back = new Front(F.en(F.length, v), F.en(0, v));
  const street = new Front(F.en(0, v), F.en(F.length, v));
  for (const [G, m] of [[street, u], [back, F.length - u]] as const) {
    const z = d / 2;
    flat(K, G, m, y + 1.02, z + 0.006, 0.38, 0.42, DIAL);
    const c = K.close;
    if (!c) continue;
    const M = frameOf(G);
    const dark = new Bits().frame(m - 0.19, m + 0.19, y + 1.02, y + 1.44, 0.018, z, z + 0.03, true);
    // The clock face: a ring of marks, a hand, and the gallons under it.
    for (let k = 0; k < 12; k++) {
      const [x, q] = [m + Math.sin((k * Math.PI) / 6) * 0.13, y + 1.26 + Math.cos((k * Math.PI) / 6) * 0.13];
      dark.quad([x - 0.006, q - 0.012, z + 0.009], [x + 0.006, q - 0.012, z + 0.009], [x + 0.006, q + 0.012, z + 0.009], [x - 0.006, q + 0.012, z + 0.009]);
    }
    dark.line([[m, y + 1.26], [m + 0.07, y + 1.34]], 0.01, z + 0.012).box(m - 0.07, m + 0.07, y + 1.045, y + 1.085, z, z + 0.012);
    // The price of a gallon on its plate, in shillings and pence.
    flat(c, G, m, y + 0.72, z + 0.008, 0.3, 0.17, DIAL);
    figure(dark, m - 0.1, y + 0.75, PUMP.price[0], z + 0.012, 0.14);
    dark.line([[m - 0.018, y + 0.745], [m + 0.018, y + 0.865]], 0.012, z + 0.012);
    figure(dark, m + 0.045, y + 0.75, PUMP.price[1], z + 0.012, 0.14);
    // The door of its works, and a kick plate.
    dark.frame(m - 0.2, m + 0.2, y + 0.16, y + 0.66, 0.006, z, z + 0.004, true).box(m - w / 2, m + w / 2, y, y + 0.09, z, z + 0.012);
    dark.add(c, M, IRON);
  }
  const c = K.close;
  if (!c) return;
  c.add(new THREE.SphereGeometry(globe + 0.004, 16, 12), at, OPAL, true);
  c.add(new THREE.CylinderGeometry(0.08, 0.11, 0.09, 12, 1, true), F.m(u, y + h + 0.03, v), IRON);
  F.box(c, u, y + h - 0.02, v, w + 0.04, 0.04, d + 0.04, PUMP_GREEN);
  // The hose looped down its side from the top to the nozzle in its holster.
  const x = u + w / 2 + 0.05;
  const loop = new THREE.CatmullRomCurve3([[x - 0.06, 1.42, 0], [x + 0.03, 1.38, 0.02], [x + 0.05, 0.8, 0.07], [x + 0.04, 0.3, 0.03], [x + 0.05, 0.5, -0.07], [x + 0.02, 0.92, -0.09]].map(([a, b, q]) => new THREE.Vector3(a, b, q)));
  c.add(new THREE.TubeGeometry(loop, 18, 0.016, 6), F.m(0, y, v), IRON, true);
  F.box(c, u + w / 2 + 0.03, y + 0.92, v - 0.09, 0.07, 0.2, 0.05, 0x9aa09c);
  F.box(c, u + w / 2 + 0.03, y + 1.1, v - 0.03, 0.04, 0.035, 0.16, 0x9aa09c);
}

/** All of them. `ground` is the town's as drawn; `street` the level of what is drawn over it, if anything is. */
export function buildOutworks(kit: Kit, ground: Ground, street?: (e: number, n: number) => number | undefined): string[] {
  const paving: Ground = (e, n) => street?.(e, n) ?? ground(e, n);
  petrolPump(kit, paving);
  const [e, n] = pumpFront().en(PUMP.u, PUMP.v);
  addChurchPost({ what: 'a petrol pump', e, n, ground: pumpFoot(paving), height: PUMP.h + 0.05 + PUMP.globe * 2, radius: 0.25 });
  booneWall(kit, ground);
  summerhouse(kit, ground);
  warfleetQuay(kit, ground);
  return ['mount-boone-wall', 'summerhouse', 'warfleet-east-kiln', 'petrol-pump'];
}
