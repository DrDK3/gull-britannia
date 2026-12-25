/**
 * Head on with the garrison's tank, with no road behind (the lead, 25 December 2026; backlog O-106). On one deal of
 * the town's traffic a bus came up The Quay as the tank came down it to turn in at the foot of Duke Street. The bus
 * stopped for the tank's way a bus's length too late, 0.7 m past the junction; turned round it would have been under
 * the tank, and a vehicle backing away from the tank backed only along its own road, of which it had none. The tank
 * backed off, came on and stood, time after time; a Mini waited behind the bus; nobody moved again.
 *
 * The same meeting, set by hand with nobody else about, at several places along the bus's road so that one of them is
 * that stop: every time the tank goes on its way within two and a half minutes, nobody is under its hull, nobody is
 * let through its corner as the last resort, and where the bus had no road behind it, it backed over the junction
 * (RoadTraffic.backOver).
 */
import { describe, expect, it } from 'vitest';
import type { Mover } from '../../src/gull/game/movers';
import type { RoadTraffic } from '../../src/gull/game/roadTraffic';
import { HALF_WID, type TankPatrol } from '../../src/gull/game/tankPatrol';
import { addRoadTraffic, addTankPatrol } from './moverPlans';
import { realTown } from './realtown';

const DT = 1 / 60;
/** Where the bus was on its road as the tank came on, and on the next as it stood (m). */
const ON_THE_QUAY = { e: -357.2, n: 409.3 };
const PAST_THE_JUNCTION = { e: -356.6, n: 421.7 };
/** The tank's round, where it stood at the corner before (m along it), and where it is clear of the meeting. */
const TANK_FROM = 983.6;
const TANK_CLEAR = 1040;
/**
 * How far back along The Quay the bus begins as the tank sets off from its corner (m), at its cruising speed: over
 * this range it is just past the junction when the tank's way reaches it. (Begun 34 to 38 m back it is 3 m past, and
 * the tank's bow corner stops a hand inside the bus's own: an older fault, in the backlog under O-106, not held here.)
 */
const BACK = [40, 42, 44, 46, 48, 50, 52];

interface Seg {
  a: string;
  b: string;
  len: number;
}
interface Inside {
  segs: Seg[];
  byNode: Map<string, number[]>;
  claims: Map<string, string>;
  lanePoint(seg: Seg, dir: 1 | -1, s: number): { e: number; n: number; de: number; dn: number };
  setAt(d: unknown): void;
}

/** The road and the way along it whose lane passes nearest a place, going north. */
function laneAt(R: Inside, at: { e: number; n: number }, among?: number[]): { seg: number; dir: 1 | -1; s: number; far: number } {
  let best = { seg: -1, dir: 1 as 1 | -1, s: 0, far: Infinity };
  const list = among ?? R.segs.map((_, i) => i);
  for (const i of list) {
    const seg = R.segs[i]!;
    for (const dir of [1, -1] as const) {
      for (let s = 0; s <= seg.len; s += 0.5) {
        const p = R.lanePoint(seg, dir, s);
        if (p.dn <= 0.3) continue;
        const far = Math.hypot(p.e - at.e, p.n - at.n);
        if (far < best.far) best = { seg: i, dir, s, far };
      }
    }
  }
  return best;
}

function meeting(back: number): { tank: TankPatrol; road: RoadTraffic; bus: Mover; step: () => void } {
  const w = realTown();
  const road = addRoadTraffic(w);
  const tank = addTankPatrol(w);
  const R = road as unknown as Inside;
  const bus = road.movers.find((m) => (m.data as { bus?: boolean }).bus)!;
  for (const m of road.movers) {
    if (m === bus) continue;
    m.active = false;
    (m.data as { claim?: string }).claim = undefined;
  }
  R.claims.clear();
  const a = laneAt(R, ON_THE_QUAY);
  expect(a.far).toBeLessThan(1);
  const segA = R.segs[a.seg]!;
  const node = a.dir > 0 ? segA.b : segA.a;
  const b = laneAt(R, PAST_THE_JUNCTION, (R.byNode.get(node) ?? []).filter((j) => j !== a.seg));
  expect(b.far).toBeLessThan(1);
  const d = bus.data as Record<string, unknown>;
  Object.assign(d, {
    seg: a.seg,
    dir: a.dir,
    s: a.s - a.dir * back,
    v: 6.67,
    cruise: 6.67,
    next: b.seg,
    prev: -1,
    prevDir: 1,
    claim: undefined,
    past: 0,
    held: undefined,
    by: undefined,
    stood: 0,
    personWait: 0,
    waited: 0,
    horns: 0,
    tankWait: 0,
    forTank: false,
    byTank: false,
    byTankFor: 0,
    through: false,
    backing: false,
    backedOver: false,
    sm: undefined,
    offE: 0,
    offN: 0,
    yaw: undefined,
    swing: false,
  });
  R.setAt(d);
  const p = R.lanePoint(segA, a.dir, d.s as number);
  bus.teleport(p.e, p.n, bus.pose.h, Math.atan2(p.de, p.dn), 0);
  const T = tank as unknown as { startAt: number };
  T.startAt = TANK_FROM;
  tank.setOut();
  return { tank, road, bus, step: () => w.movers.step(DT, { waterLevel: w.waterLevel }) };
}

/** Whether any of the tank's hull (a little inside its drawn edges) is on the bus's body. */
function under(tank: TankPatrol, bus: Mover): boolean {
  const p = tank.tank.pose;
  const d = bus.data as { halfLen: number; halfWid: number };
  const fe = Math.sin(p.heading);
  const fn = Math.cos(p.heading);
  const be = Math.sin(bus.pose.heading);
  const bn = Math.cos(bus.pose.heading);
  for (let x = -3.1; x <= 3.1 + 1e-9; x += 0.62) {
    for (let c = -(HALF_WID - 0.05); c <= HALF_WID - 0.05 + 1e-9; c += (HALF_WID - 0.05) / 2) {
      const e = p.e + fe * x + fn * c - bus.pose.e;
      const n = p.n + fn * x - fe * c - bus.pose.n;
      if (Math.abs(e * be + n * bn) < d.halfLen - 0.2 && Math.abs(e * bn - n * be) < d.halfWid - 0.2) return true;
    }
  }
  return false;
}

describe('head on with the tank at a junction', () => {
  it('the bus backs over the junction it has just crossed, and the tank goes on', () => {
    const lines: string[] = [];
    let backed = 0;
    for (const back of BACK) {
      const { tank, road, bus, step } = meeting(back);
      const T = tank as unknown as { s: number };
      let hits = 0;
      let clearAt = -1;
      let longest = 0;
      let held = 0;
      for (let i = 0; i < 150 * 60 && clearAt < 0; i++) {
        step();
        held = tank.v < 0.05 && tank.held !== 'stop' ? held + DT : 0;
        longest = Math.max(longest, held);
        if (i % 6 === 0 && under(tank, bus)) hits++;
        if (T.s >= TANK_CLEAR || !tank.tank.active) clearAt = i / 60;
      }
      lines.push(`back ${back} m: the tank clear at ${clearAt.toFixed(0)} s, held at most ${longest.toFixed(1)} s, backed over ${road.backedOver}, through ${road.throughTank}, under ${hits}`);
      backed += road.backedOver;
      expect(clearAt, `the bus ${back} m back: the tank never got by`).toBeGreaterThan(0);
      expect(hits, `the bus ${back} m back: under the hull`).toBe(0);
      expect(road.throughTank).toBe(0);
      expect(longest).toBeLessThan(30);
    }
    console.log(lines.join('\n'));
    // Most of these meetings, at least, are the one with no road behind.
    expect(backed).toBeGreaterThanOrEqual(4);
  }, 600_000);
});
