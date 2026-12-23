import * as THREE from 'three';
import { KIT_FACE, Kit } from '../landmarks';
import { WARFLEET_BRIDGE as F, beside, buttress, springing, stationAt, type BridgePlan, type BridgeRoad, type Ground, type Station } from '../layout67/warfleetBridge';

/**
 * Gull Britannia: (warfleet; O-25, D99) the bridge of 1863 over Warfleet Creek Road and the walls that carry Castle Road
 * to it, drawn from the plan in src/render/layout67/warfleetBridge.ts (its sources and estimates are in that file's
 * header and docs/1967/warfleet-bridge.md): the walls down to the ground on both sides, the round arch with its ring of
 * voussoirs and its barrel, the drip course at the road's level, the parapets and their weathered coping, the
 * buttresses and the plaque on the river side, and the rubble between the wall and the flight of steps.
 *
 * All of it is drawing only (`warfleet-bridge` is in the bake's SKIP, and so is the road's strip over it): what is
 * solid is `warfleetBridgePlan`, with the air under the arch. The plaque's face is plain: the words on it are real
 * people's names.
 */

type V = [number, number, number];

/** Local limestone, weathered (sRGB; E). */
const STONE = 0x837d72;
const DRESSED = 0x969085;
const SOFFIT = 0x6d685f;
const PLAQUE = 0xaaa599;

/** A quad through four corners in order round it, wound to face `want` (scene: x east, y up, z south). */
function quad(kit: Kit, c: readonly [V, V, V, V], want: V, hex: number): void {
  const [a, b, d] = [new THREE.Vector3(...c[0]), new THREE.Vector3(...c[1]), new THREE.Vector3(...c[2])];
  const n = b.clone().sub(a).cross(d.clone().sub(a));
  const p = n.dot(new THREE.Vector3(...want)) >= 0 ? [c[0], c[1], c[2], c[0], c[2], c[3]] : [c[0], c[2], c[1], c[0], c[3], c[2]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
  kit.add(g, new THREE.Matrix4(), hex);
}

export function buildWarfleetBridge(b: BridgeRoad, plan: BridgePlan, ground: Ground): THREE.Mesh {
  const kit = new Kit();
  const at = (q: Station, off: number, h: number): V => {
    const [e, n] = beside(q, off);
    return [e, h, -n];
  };
  /** The way `side` (+1 left) looks from the road at q, and along it. */
  const outward = (q: Station, side: number): V => [-q.dn * side, 0, -q.de * side];
  const alongV = (q: Station): V => [q.de, 0, -q.dn];
  const neg = (v: V): V => [-v[0], -v[1], -v[2]];
  const OUT = F.half + F.parapet;
  const R = F.radius;
  const spring = springing(b);
  const under = (s: number) => {
    const x = s - b.s;
    return Math.abs(x) <= R + 1e-6 ? spring + Math.sqrt(Math.max(0, R * R - x * x)) : undefined;
  };
  // A wall's foot goes a little into the ground as drawn, read at its own face.
  const foot = (q: Station, off: number) => Math.min(ground(...beside(q, off)), ground(...beside(q, off * 1.2))) - 0.4;
  const open = (s: number) => !!plan.gap && s > plan.gap[0] + 1e-6 && s < plan.gap[1] - 1e-6;
  // The bends of the road's own strip are cuts too, so the walls lie along its edges.
  const cuts = [...plan.cuts, ...Array.from({ length: b.k1 - b.k0 + 1 }, (_, i) => b.p.s[b.k0 + i]!)].sort((x, y) => x - y).filter((v, i, a) => i === 0 || v - a[i - 1]! > 1e-3);

  for (let i = 0; i + 1 < cuts.length; i++) {
    const q0 = stationAt(b.p, cuts[i]!);
    const q1 = stationAt(b.p, cuts[i + 1]!);
    const mid = (q0.s + q1.s) / 2;
    const arch = Math.abs(mid - b.s) < R;
    for (const side of [-1, 1]) {
      const o = side * OUT;
      const inn = side * F.half;
      const want = outward(q0, side);
      kit.surface = KIT_FACE.rubble;
      // The wall's face: from the ground, or from the arch, to the parapet's top (to the road's level at the steps' head).
      const cut = side > 0 && open(mid);
      const top = (q: Station) => q.h + (cut ? 0 : F.parapetH - F.coping);
      const low = (q: Station) => (arch ? under(q.s)! : foot(q, o));
      quad(kit, [at(q0, o, low(q0)), at(q1, o, low(q1)), at(q1, o, top(q1)), at(q0, o, top(q0))], want, STONE);
      if (cut) {
        // The step off the road on to the flight: the wall's top, paved.
        kit.surface = KIT_FACE.plain;
        quad(kit, [at(q0, inn, q0.h + 0.01), at(q1, inn, q1.h + 0.01), at(q1, o, q1.h + 0.01), at(q0, o, q0.h + 0.01)], [0, 1, 0], DRESSED);
      } else {
        // The parapet's inner face, from under the tar.
        quad(kit, [at(q0, inn, q0.h - 0.15), at(q1, inn, q1.h - 0.15), at(q1, inn, top(q1)), at(q0, inn, top(q0))], neg(want), STONE);
        // The coping: 4 cm over each face, weathered both ways from the middle.
        kit.surface = KIT_FACE.plain;
        const a = side * (F.half - 0.04);
        const z = side * (OUT + 0.04);
        const m = (a + z) / 2;
        const y0 = F.parapetH - F.coping;
        const y1 = F.parapetH - 0.06;
        quad(kit, [at(q0, z, q0.h + y0), at(q1, z, q1.h + y0), at(q1, z, q1.h + y1), at(q0, z, q0.h + y1)], want, DRESSED);
        quad(kit, [at(q0, a, q0.h + y0), at(q1, a, q1.h + y0), at(q1, a, q1.h + y1), at(q0, a, q0.h + y1)], neg(want), DRESSED);
        quad(kit, [at(q0, z, q0.h + y1), at(q1, z, q1.h + y1), at(q1, m, q1.h + F.parapetH), at(q0, m, q0.h + F.parapetH)], [0, 1, 0], DRESSED);
        quad(kit, [at(q0, a, q0.h + y1), at(q1, a, q1.h + y1), at(q1, m, q1.h + F.parapetH), at(q0, m, q0.h + F.parapetH)], [0, 1, 0], DRESSED);
        quad(kit, [at(q0, z, q0.h + y0), at(q1, z, q1.h + y0), at(q1, o, q1.h + y0), at(q0, o, q0.h + y0)], [0, -1, 0], DRESSED);
      }
      // The drip course at the road's level: 12 cm proud, sloped off on top.
      kit.surface = KIT_FACE.plain;
      const d = side * (OUT + 0.12);
      quad(kit, [at(q0, d, q0.h - 0.14), at(q1, d, q1.h - 0.14), at(q1, d, q1.h), at(q0, d, q0.h)], want, DRESSED);
      quad(kit, [at(q0, d, q0.h), at(q1, d, q1.h), at(q1, o, q1.h + 0.05), at(q0, o, q0.h + 0.05)], [0, 1, 0], DRESSED);
      quad(kit, [at(q0, d, q0.h - 0.14), at(q1, d, q1.h - 0.14), at(q1, o, q1.h - 0.14), at(q0, o, q0.h - 0.14)], [0, -1, 0], DRESSED);
    }
    // The barrel.
    if (arch) {
      kit.surface = KIT_FACE.rubble;
      const x = mid - b.s;
      const al = alongV(q0);
      const want: V = [-al[0] * x, -Math.max(0.3, Math.sqrt(R * R - x * x)), -al[2] * x];
      quad(kit, [at(q0, -OUT, under(q0.s)!), at(q0, OUT, under(q0.s)!), at(q1, OUT, under(q1.s)!), at(q1, -OUT, under(q1.s)!)], want, SOFFIT);
    }
  }
  // The abutments' faces under the springing, across the lower road.
  for (const dir of [-1, 1]) {
    const q = stationAt(b.p, b.s + dir * R);
    const low = Math.min(...[-OUT, 0, OUT].map((o) => ground(...beside(q, o)))) - 0.4;
    kit.surface = KIT_FACE.rubble;
    const al = alongV(q);
    quad(kit, [at(q, -OUT, low), at(q, OUT, low), at(q, OUT, spring), at(q, -OUT, spring)], [-al[0] * dir, 0, -al[2] * dir], STONE);
    // An impost a hand high at the springing.
    kit.surface = KIT_FACE.plain;
    const p = stationAt(b.p, b.s + dir * (R - 0.08));
    quad(kit, [at(p, -OUT, spring - 0.2), at(p, OUT, spring - 0.2), at(p, OUT, spring), at(p, -OUT, spring)], [-al[0] * dir, 0, -al[2] * dir], DRESSED);
    quad(kit, [at(p, -OUT, spring - 0.2), at(p, OUT, spring - 0.2), at(q, OUT, spring - 0.2), at(q, -OUT, spring - 0.2)], [0, -1, 0], DRESSED);
    // (Its top laps 3 cm behind the barrel's foot, so no light shows between them, and its two ends are closed.)
    quad(kit, [at(p, -OUT, spring), at(p, OUT, spring), at(q, OUT, spring + 0.03), at(q, -OUT, spring + 0.03)], [0, 1, 0], DRESSED);
    for (const side of [-1, 1]) quad(kit, [at(p, side * OUT, spring - 0.2), at(q, side * OUT, spring - 0.2), at(q, side * OUT, spring), at(p, side * OUT, spring)], outward(q, side), DRESSED);
  }
  // The ring of voussoirs on each face, 5 cm proud, each stone a shade off the next.
  const RING = 0.45;
  const N = 17;
  kit.surface = KIT_FACE.plain;
  for (const side of [-1, 1]) {
    const o = side * (OUT + 0.05);
    for (let i = 0; i < N; i++) {
      const p = (r: number, a: number): V => at(stationAt(b.p, b.s + r * Math.cos(a)), o, spring + r * Math.sin(a));
      const back = (r: number, a: number): V => at(stationAt(b.p, b.s + r * Math.cos(a)), side * OUT, spring + r * Math.sin(a));
      const a0 = (Math.PI * (i + 0.04)) / N;
      const a1 = (Math.PI * (i + 0.96)) / N;
      const hex = [0x8f897e, 0x99938a, 0x89837a][i % 3]!;
      quad(kit, [p(R, a0), p(R, a1), p(R + RING, a1), p(R + RING, a0)], outward(stationAt(b.p, b.s), side), hex);
      const am = (a0 + a1) / 2;
      const q = alongV(stationAt(b.p, b.s));
      const rad: V = [q[0] * Math.cos(am), Math.sin(am), q[2] * Math.cos(am)];
      quad(kit, [p(R + RING, a0), p(R + RING, a1), back(R + RING, a1), back(R + RING, a0)], rad, hex);
      quad(kit, [p(R, a0), p(R, a1), back(R, a1), back(R, a0)], neg(rad), hex);
    }
  }
  // The buttresses on the river side, each with a sloped head under the drip course.
  for (const x of F.buttress.at) {
    const c = buttress(b, x, ground);
    if (!c) continue;
    const deg = (c.heading * 180) / Math.PI;
    kit.surface = KIT_FACE.rubble;
    kit.box(c.e, c.h0, c.n, c.hx * 2, c.h1 - c.h0 - 0.25, c.hz * 2, deg, STONE);
    const q0 = stationAt(b.p, b.s + x - c.hz);
    const q1 = stationAt(b.p, b.s + x + c.hz);
    const y = c.h1 - 0.25;
    kit.surface = KIT_FACE.plain;
    const oo = -(OUT + F.buttress.out);
    quad(kit, [at(q0, oo, y), at(q1, oo, y), at(q1, -OUT, c.h1), at(q0, -OUT, c.h1)], [0, 1, 0], DRESSED);
    for (const [q, dir] of [[q0, -1], [q1, 1]] as const) {
      const al = alongV(q);
      quad(kit, [at(q, oo, y), at(q, -OUT, y), at(q, -OUT, c.h1), at(q, -OUT, c.h1)], [al[0] * dir, 0, al[2] * dir], DRESSED);
    }
  }
  // The plaque over the arch, on the parapet's river face.
  {
    const q = stationAt(b.p, b.s);
    const [e, n] = beside(q, -(OUT + 0.03));
    kit.box(e, q.h + 0.18, n, 0.08, 0.6, 1.1, (Math.atan2(q.de, q.dn) * 180) / Math.PI, PLAQUE);
  }
  // The ends of the walls: a parapet's end face at each end, and at the steps' head.
  const ends: [number, number, number][] = [];
  for (const side of [-1, 1]) ends.push([cuts[0]!, -1, side], [cuts[cuts.length - 1]!, 1, side]);
  if (plan.gap) ends.push([plan.gap[0], 1, 1], [plan.gap[1], -1, 1]);
  for (const [s, dir, side] of ends) {
    const q = stationAt(b.p, s);
    const al = alongV(q);
    kit.surface = KIT_FACE.rubble;
    const y = q.h + F.parapetH - 0.06;
    quad(kit, [at(q, side * F.half, q.h - 1.4), at(q, side * OUT, q.h - 1.4), at(q, side * OUT, y), at(q, side * F.half, y)], [al[0] * dir, 0, al[2] * dir], STONE);
  }
  // Between the wall and the steps, rubble up to the treads.
  kit.surface = KIT_FACE.rubble;
  for (const f of plan.boxes.filter((x) => plan.fill.some((g) => g.top === x.h1 && Math.abs(x.hx * 2 - (3.75 - OUT)) < 1e-6))) {
    kit.box(f.e, f.h0, f.n, f.hx * 2, f.h1 - f.h0 - 0.01, f.hz * 2, (f.heading * 180) / Math.PI, STONE);
  }
  const mesh = kit.mesh('warfleet-bridge');
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
