/**
 * Gull Britannia (ends; O-1's leftover): the people on Kingswear's island platform on a June Saturday of 1967, where a
 * provincial terminus has a ticket collector at the barrier by the booking office, a porter with his barrow, and
 * passengers waiting with their cases, some on the platform's seats (src/render/landmarks67/kingswear.ts lays the
 * seats, the barrows and the lamps by the same frame).
 *
 * Where each stands is a fixed plan (no draw of any stream: the street's crowd and its benches are untouched), and
 * every spot keeps the trains' clearances (reports/agents/trains.md): 2.6 m from the centre line of every road of the
 * station's plan and 0.8 m inside the platform's outline; a spot that cannot is left out. They stand still (nobody
 * walks across a line), and are solid to the gull and answer it as anyone in the street does (src/gull/game/townsfolk.ts).
 * Who they look like comes from src/render/population.ts, on a stream of their own.
 */
import { kingswearPlatform } from '../landmarks67/kingswear';
import { kingswearTrackPlan } from '../layout67/kingswearTrack';
import type { RailwayFeatures } from '../../sim/env/railway';
import { DO, LOOK, type PropId } from './crowd';

/** One of the platform's people: where, their feet (m ODN), which way they face (compass, rad), what they do and hold. */
export interface PlatformPerson {
  e: number;
  n: number;
  y: number;
  facing: number;
  act: number;
  look: number;
  child: boolean;
  prop?: PropId;
  /** Who they are, for the record (the test and the report). */
  role: string;
}

/** Clearances (m): from a road's centre line (the trains' 2.5 and an elbow), and inside the platform's edge (0.6 and a foot). */
export const PLATFORM_CLEAR = { road: 2.6, edge: 0.8 } as const;

/**
 * The plan: at `s` m along the platform road from the buffers, `w` m across from its centre line towards the platform
 * (a number, or 'mid' for the middle of the platform, 'seat' for a seat's place against its back: kingswear.ts puts the
 * seats at far − 1.1), `along` m further on, and facing: 'down' the line (towards the buffers), 'up' it, 'track'
 * (towards platform 1's road), or 'turn' (towards the next person, for a pair).
 */
const PLAN: { role: string; s: number; w: number | 'mid' | 'seat'; along?: number; face: 'down' | 'up' | 'track' | 'turn'; act: number; look: number; child?: boolean; prop?: PropId }[] = [
  // The ticket collector, at the barrier by the booking office at the platform's buffer end.
  { role: 'ticket collector', s: 9, w: 'mid', face: 'up', act: DO.idle, look: LOOK.uniform },
  // The porter, beside his barrow (kingswear.ts puts one at s 22, in the platform's middle).
  { role: 'porter', s: 22, w: 'mid', along: 1.7, face: 'down', act: DO.idle, look: LOOK.uniform },
  // Two on the first seat, waiting.
  { role: 'passenger on a seat', s: 44, w: 'seat', along: -0.45, face: 'track', act: DO.sit, look: LOOK.woman },
  { role: 'passenger on a seat', s: 44, w: 'seat', along: 0.45, face: 'track', act: DO.sit, look: LOOK.man },
  // A couple with a case, talking.
  { role: 'passenger with a case', s: 60, w: 'mid', along: -0.45, face: 'turn', act: DO.hold, look: LOOK.man, prop: 'case' },
  { role: 'passenger', s: 60, w: 'mid', along: 0.45, face: 'turn', act: DO.chat, look: LOOK.woman },
  // One on the second seat, with her basket.
  { role: 'passenger on a seat', s: 78, w: 'seat', face: 'track', act: DO.sit, look: LOOK.woman },
  // A mother and child with a bucket, home from the sands.
  { role: 'passenger', s: 104, w: 'mid', along: -0.4, face: 'turn', act: DO.idle, look: LOOK.woman },
  { role: 'child with a bucket', s: 104, w: 'mid', along: 0.4, face: 'turn', act: DO.hold, look: LOOK.casual, child: true, prop: 'bucket' },
  // A soldier of the garrison going on leave, with his case.
  { role: 'soldier with a case', s: 118, w: 'mid', face: 'up', act: DO.hold, look: LOOK.garrison, prop: 'case' },
  // A man at the end of the canopy, looking up the line for the train.
  { role: 'passenger', s: 136, w: 'mid', face: 'up', act: DO.idle, look: LOOK.man },
];

function distToLine(e: number, n: number, line: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ae, an] = line[i - 1]!;
    const [be, bn] = line[i]!;
    const de = be - ae;
    const dn = bn - an;
    const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
    best = Math.min(best, Math.hypot(e - ae - de * t, n - an - dn * t));
  }
  return best;
}

function inRing(e: number, n: number, ring: readonly (readonly [number, number])[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > n !== yj > n && e < ((xj - xi) * (n - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** The platform's people, from the map's railway (after src/gull/view/era1967.ts) and the ground; none without a platform. */
export function kingswearPlatformFolk(features: RailwayFeatures, ground: (e: number, n: number) => number): PlatformPerson[] {
  const frame = kingswearPlatform(features, ground);
  if (!frame?.platform) return [];
  const ring = frame.platform;
  const roads = kingswearTrackPlan(features.lines, ring).roads.map((r) => r.line);
  const clear = (e: number, n: number) => {
    if (roads.some((l) => distToLine(e, n, l) < PLATFORM_CLEAR.road)) return false;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      if (!inRing(e + Math.sin(a) * PLATFORM_CLEAR.edge, n + Math.cos(a) * PLATFORM_CLEAR.edge, ring)) return false;
    }
    return true;
  };
  const out: PlatformPerson[] = [];
  for (let i = 0; i < PLAN.length; i++) {
    const x = PLAN[i]!;
    const s = x.s + (x.along ?? 0);
    const q = frame.at(s);
    if (q.far < 3) continue;
    const w = x.w === 'mid' ? q.far / 2 : x.w === 'seat' ? q.far - 1.1 : x.w;
    const e = q.p.e + q.re * w;
    const n = q.p.n + q.rn * w;
    if (!clear(e, n)) continue;
    // Compass bearings: along the road is q.h (up the line, away from the buffers); the track is −(re, rn).
    let facing = x.face === 'up' ? q.h : x.face === 'down' ? q.h + Math.PI : x.face === 'track' ? Math.atan2(-q.re, -q.rn) : q.h + ((x.along ?? 0) < 0 ? 0 : Math.PI);
    facing = Math.atan2(Math.sin(facing), Math.cos(facing));
    out.push({ e, n, y: frame.platformTop(s), facing, act: x.act, look: x.look, child: !!x.child, prop: x.prop, role: x.role });
  }
  return out;
}
