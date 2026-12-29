/** What the courier seaplane's tests share: a visit flown by the driver alone, and what she must keep clear of. */
import type { MoverContext, MoverEvent } from '../../src/gull/game/movers';
import { shapeFromData } from '../../src/gull/game/scenery';
import { RUN, Seaplanes, type FloatEvent, type FloatFlight } from '../../src/gull/game/seaplanes';
import { STEAMER_LYING } from '../../src/gull/game/steamer';
import { realScenery } from './realtown';

export const DT = 1 / 60;
type P2 = [number, number];

/** The stream at the buoy: `ebb` m/s out to sea along the reach (the flood negative). */
export const streamOf = (ebb: number) => () => ({ e: Math.sin(RUN.out) * ebb, n: Math.cos(RUN.out) * ebb });

/** Something she must keep clear of: a middle line, half a beam, and how high it stands over the water. */
export interface Thing {
  a: P2;
  b: P2;
  r: number;
  top: number;
  what: string;
}

/** Everything afloat in the bake's lists, where it lies to the ebb and the flood, and the whole circle of a swinger. */
export function afloatThings(): Thing[] {
  const out: Thing[] = [];
  for (const list of realScenery()) {
    if (!list.afloat || list.kind === 'seaplane-buoys') continue;
    const shapes = list.shapes.map(shapeFromData);
    for (const th of list.things) {
      if (th.group === STEAMER_LYING) continue;
      const sh = shapes[th.shape]!;
      const k = th.at[6] ?? 1;
      let [half, z0, z1, top] = [0, Infinity, -Infinity, 0];
      for (const b of sh.boxes) [half, z0, z1, top] = [Math.max(half, -b.x0, b.x1), Math.min(z0, b.z0), Math.max(z1, b.z1), Math.max(top, b.y1)];
      for (const p of sh.posts) [half, top] = [Math.max(half, Math.abs(p.x) + p.r), Math.max(top, p.y1)];
      const what = `${th.group ?? list.kind} at (${Math.round(th.at[0])}, ${Math.round(th.at[1])})`;
      const poses: [number, number, number][] = [[th.at[0], th.at[1], th.at[2]]];
      if (th.flood) poses.push(th.flood);
      let far = 0;
      for (const [e, n, yaw] of poses) {
        const a: P2 = [e - Math.sin(yaw) * z0 * k, n - Math.cos(yaw) * z0 * k];
        const b: P2 = [e - Math.sin(yaw) * z1 * k, n - Math.cos(yaw) * z1 * k];
        out.push({ a, b, r: half * k, top: top * k, what });
        if (th.buoy) for (const p of [a, b]) far = Math.max(far, Math.hypot(p[0] - th.buoy[0], p[1] - th.buoy[1]));
      }
      if (th.buoy && th.flood) out.push({ a: th.buoy, b: th.buoy, r: far + half * k, top: top * k, what: `${what}, her whole swing` });
    }
  }
  return out;
}

export function toPiece(p: P2, a: P2, b: P2): number {
  const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l2)) : 0;
  return Math.hypot(a[0] + u * (b[0] - a[0]) - p[0], a[1] + u * (b[1] - a[1]) - p[1]);
}

/** Her outline at a pose: nose, tail, wing tips, tailplane tips, floats' ends, and points between. */
export function corners(p: { e: number; n: number; heading: number }, pad = 0): P2[] {
  const [s, c] = [Math.sin(p.heading), Math.cos(p.heading)];
  const at = (x: number, z: number): P2 => [p.e + x * c - z * s, p.n - x * s - z * c];
  const w = 9.1 + pad;
  return [[0, -6.6 - pad], [0, 6.1 + pad], [w, -3], [w, -0.6], [-w, -3], [-w, -0.6], [w / 2, -3 - pad], [-w / 2, -3 - pad], [w / 2, -0.6 + pad], [-w / 2, -0.6 + pad], [3.6, 5.9 + pad], [-3.6, 5.9 + pad], [2.3, -6.2], [-2.3, -6.2]].map(([x, z]) => at(x!, z!));
}

/** A visit flown by the driver alone, from its beginning to its end. `each` after every step. */
export function flyVisit(
  o: { seed: number; ebb?: number; waterLevel?: number; wind?: { e: number; n: number }; set?: (f: FloatFlight) => void; gull?: (s: Seaplanes) => MoverContext['gull'] | undefined; file?: string; allowed?: (s: Seaplanes) => boolean },
  each: (s: Seaplanes, t: number) => void = () => undefined,
): { s: Seaplanes; events: (FloatEvent & { t: number })[]; seconds: number } {
  const s = new Seaplanes();
  const wl = o.waterLevel ?? 1;
  s.stream = streamOf(o.ebb ?? 0.3);
  s.wind = o.wind ?? { e: 0, n: 0 };
  s.reset(o.file ?? 'free', o.seed, 13, wl);
  s.allowed = true;
  const events: (FloatEvent & { t: number })[] = [];
  let t = 0;
  const f = s.begin(wl);
  o.set?.(f);
  while (s.flight && t < 3000) {
    t += DT;
    for (const m of s.movers) Object.assign(m.prev, m.pose);
    if (o.allowed) s.allowed = o.allowed(s);
    s.step(DT, { t, waterLevel: wl, gull: o.gull?.(s), emit: (ev: MoverEvent) => void (ev.type === 'float' && events.push({ ...ev, t })) });
    if (s.flight) each(s, t);
  }
  return { s, events, seconds: t };
}
