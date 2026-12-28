/**
 * Round "trains": what the game's trains (src/gull/game/trains.ts) are given, from the map's railway (after
 * src/gull/view/era1967.ts), the ground as the picture draws it, and the street's roads (for the crossing). The rail
 * top is read from the track as src/render/railway.ts draws it (the same TrackProfile on the same lines), so that a
 * wheel stands on the drawn rail. Used by the controller (src/gull/app/game.ts) and the tests' real town alike.
 */
import { kingswearTrackPlan, BRITANNIA_CROSSING, SIGNALS } from '../../render/layout67/kingswearTrack';
import { SETTS_TOP, TrackProfile, easeToSetts, trackGround } from '../../render/railway';
import { Railway, type RailPath, type RailwayFeatures } from '../../sim/env/railway';
import type { TrainsInput } from '../game/trains';
import type { ShapeData } from '../game/scenery';

type Ground = (e: number, n: number) => number;

function pathOf(pts: readonly (readonly [number, number])[]): RailPath {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return { pts: pts.map((p) => [p[0], p[1]] as [number, number]), cum, length: cum[cum.length - 1]!, tunnels: [] };
}

/** (loadtime) A line's points in runs of 16 with each run's box, and the point nearest the last question. */
const runs = new WeakMap<RailPath, { boxes: Float64Array; last: number }>();
const RUN = 16;

function runsOf(p: RailPath): { boxes: Float64Array; last: number } {
  let r = runs.get(p);
  if (!r) {
    const boxes = new Float64Array(Math.ceil(p.pts.length / RUN) * 4);
    for (let k = 0; k * 4 < boxes.length; k++) {
      const pts = p.pts.slice(k * RUN, (k + 1) * RUN + 1); // the run's segments: its last ends at the next run's first point
      boxes.set([Math.min(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[1]))], k * 4);
    }
    runs.set(p, (r = { boxes, last: 0 }));
  }
  return r;
}

function nearest(p: RailPath, e: number, n: number): { s: number; d: number } {
  let best = { s: 0, d: Infinity };
  if (!p.pts.length) return best;
  const r = runsOf(p);
  // No answer is further than this point of the line: a run whose box is, holds none.
  const [he, hn] = p.pts[r.last]!;
  const within = ((e - he) ** 2 + (n - hn) ** 2) * (1 + 1e-9) + 1e-9;
  for (let i = 1; i < p.pts.length; i++) {
    if ((i - 1) % RUN === 0) {
      const k = ((i - 1) / RUN) * 4;
      const x = Math.max(r.boxes[k]! - e, 0, e - r.boxes[k + 1]!);
      const y = Math.max(r.boxes[k + 2]! - n, 0, n - r.boxes[k + 3]!);
      if (x * x + y * y > within) {
        i += RUN - 1;
        continue;
      }
    }
    const [ae, an] = p.pts[i - 1]!;
    const [be, bn] = p.pts[i]!;
    const de = be - ae;
    const dn = bn - an;
    const L2 = de * de + dn * dn;
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / L2)) : 0;
    const x = e - ae - de * t;
    const y = n - an - dn * t;
    // (loadtime) Plainly further than the best so far: no square root (the line is asked for every metre of itself).
    if (x * x + y * y > best.d * best.d * (1 + 1e-9)) continue;
    const d = Math.hypot(x, y);
    if (d < best.d) {
      best = { s: p.cum[i - 1]! + t * Math.sqrt(L2), d };
      r.last = i;
    }
  }
  return best;
}

/** The top of the rails set flush in the wharf's setts, s m along: the ground's, smoothed over a wagon's length. */
function settsTop(line: readonly (readonly [number, number])[], ground: Ground, s: number): number {
  const p = pathOf(line);
  let sum = 0;
  for (const d of [-3, -1.5, 0, 1.5, 3]) {
    const x = Math.max(0, Math.min(p.length, s + d));
    let i = 1;
    while (i < p.cum.length - 1 && p.cum[i]! < x) i++;
    const f = (x - p.cum[i - 1]!) / (p.cum[i]! - p.cum[i - 1]!);
    const a = p.pts[i - 1]!;
    const b = p.pts[i]!;
    sum += ground(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
  }
  return sum / 5 + SETTS_TOP;
}

/** The trains' input; undefined when the map has no Kingswear or its roads are not found. */
export function trainsInput(railway: RailwayFeatures, groundAt: Ground, shapes: Readonly<Record<string, ShapeData>>, roads?: readonly { c: string; pts: readonly (readonly [number, number])[] }[], widths?: Readonly<Record<string, number>>): TrainsInput | undefined {
  const r = new Railway(railway);
  const main = r.main;
  const st = r.station;
  if (!main || !st) return undefined;
  const plan = kingswearTrackPlan(railway.lines, st.platforms[0]);
  const road = (id: string) => plan.roads.find((x) => x.id === id)?.line;
  const crossover = road('crossover');
  const release = road('release');
  const overBridge = road('over-bridge');
  const hoodown = road('hoodown');
  if (!crossover || !release || !overBridge || !hoodown) return undefined;
  // As src/render/railway.ts RailwayView: the main line's profile, and each other line's own.
  const ground = trackGround(groundAt);
  const profiles: { path: RailPath; prof: { at(s: number): number } }[] = [{ path: main, prof: new TrackProfile(main, ground) }];
  const inMain = (l: { line: [number, number][] }) => l.line.every(([e, n]) => main.pts.some(([pe, pn]) => Math.hypot(pe - e, pn - n) < 0.5));
  for (const l of railway.lines) {
    if (l.tunnel || inMain(l)) continue;
    const p = pathOf(l.line);
    if (p.length < 4) continue;
    profiles.push({ path: p, prof: easeToSetts(new TrackProfile(p, ground), ground) });
  }
  // handoff: (goods) The rails flush in the wharf's setts are no line of the map's: their top is the ground's.
  const setts = road('wharf-road');
  if (setts) profiles.push({ path: pathOf(setts), prof: { at: (s: number) => settsTop(setts, ground, s) } });
  const railTop = (e: number, n: number): number => {
    let best: { d: number; h: number } = { d: Infinity, h: ground(e, n) + 0.32 };
    for (const { path, prof } of profiles) {
      const q = nearest(path, e, n);
      if (q.d < best.d - 0.05) best = { d: q.d, h: prof.at(q.s) };
    }
    return best.h;
  };
  // The crossing's road: the street's road through it, if there is one; else square to the line.
  const cx = BRITANNIA_CROSSING;
  let roadBearing: number | undefined;
  let width = 6;
  for (const s of roads ?? []) {
    for (let i = 1; i < s.pts.length; i++) {
      const [ae, an] = s.pts[i - 1]!;
      const [be, bn] = s.pts[i]!;
      const p = pathOf([[ae, an], [be, bn]]);
      if (nearest(p, cx.e, cx.n).d < 1.5) {
        roadBearing = Math.atan2(be - ae, bn - an);
        width = widths?.[s.c] ?? width;
      }
    }
  }
  if (roadBearing === undefined) {
    const q = nearest(main, cx.e, cx.n);
    const a = main.pts[Math.max(0, main.cum.findIndex((c) => c >= q.s) - 1)]!;
    const b = main.pts[Math.min(main.pts.length - 1, main.cum.findIndex((c) => c >= q.s))]!;
    roadBearing = Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2;
  }
  return {
    main: { pts: main.pts, tunnels: main.tunnels },
    roads: { crossover, release, overBridge, hoodown },
    railTop,
    ground: groundAt,
    signals: SIGNALS.map((s) => ({ id: s.id, e: s.e, n: s.n, facing: s.facing })),
    crossing: { e: cx.e, n: cx.n, roadBearing, width },
    shapes,
    ...(setts && road('wharf') && road('wharf-side') ? { yard: { wharfRoad: setts, wharf: road('wharf')!, wharfSide: road('wharf-side')! } } : {}),
  };
}
