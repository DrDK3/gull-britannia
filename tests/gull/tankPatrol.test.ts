/**
 * Round "garrison": the garrison's tank on its rounds (src/gull/game/tankPatrol.ts) on the real town, with the road
 * traffic and the town's people about. It keeps to the streets it fits; it never runs into a parked car, a building,
 * a vehicle or a walker; it is back where it began after its round; the same seed gives the same patrol; everything
 * else gives way to it; and the gull may ride it, and is shooed off it, in writing.
 */
import { describe, expect, it } from 'vitest';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import type { MoverEvent } from '../../src/gull/game/movers';
import { AWAY_S, FIRST_S, HALF_WID, HULL_HALF, NOTICE_RIDE_S, TankPatrol, TURN_AT } from '../../src/gull/game/tankPatrol';
import { insideSolid2d, v3, type World } from '../../src/gull/game/world';
import shapes from '../../src/gull/game/moverShapes.json';
import { addRoadTraffic, addTankPatrol, addTownsfolk, roadPlan, street } from './moverPlans';
import { createMission } from '../../src/gull/game/operations';
import { missionGround } from '../../src/render/period/crowd';
import { realTown } from './realtown';

const DT = 1 / 60;
/** The hull's footprint from its middle (m): a little inside its drawn edges (the tracks' outer faces, the hull's ends). */
const FOOT_ALONG = 3.1;
const FOOT_ACROSS = HALF_WID - 0.05;

function patrol(seed?: number): TankPatrol {
  const s = street('high');
  return new TankPatrol({ plan: roadPlan('high'), shape: shapes.vehicles.tank, roadAt: (e, n) => s.roadAt(e, n), seed });
}

/** Points over the hull's footprint at a pose. */
function footprint(p: { e: number; n: number; heading: number }, step = 0.5): { e: number; n: number }[] {
  const fe = Math.sin(p.heading);
  const fn = Math.cos(p.heading);
  const out: { e: number; n: number }[] = [];
  for (let a = -FOOT_ALONG; a <= FOOT_ALONG + 1e-9; a += step) {
    for (let c = -FOOT_ACROSS; c <= FOOT_ACROSS + 1e-9; c += step) out.push({ e: p.e + fe * a + fn * c, n: p.n + fn * a - fe * c });
  }
  return out;
}

/** A world with the town's traffic and people, the tank on it, and a step that moves only the movers (no gull). */
function town(): { w: World; tank: TankPatrol; step: (dt: number) => void } {
  const w = realTown();
  addRoadTraffic(w);
  addTownsfolk(w);
  const tank = addTankPatrol(w);
  return { w, tank, step: (dt) => w.movers.step(dt, { waterLevel: w.waterLevel }) };
}

/** The drivable roads' lines and half widths (the carriageway as the street draws it). */
function carriageway(): { pts: readonly (readonly [number, number])[]; half: number }[] {
  const plan = roadPlan('high');
  return plan.drive.map((i) => ({ pts: plan.segs[i]!.pts, half: (plan.widths[plan.segs[i]!.c] ?? 4) / 2 }));
}

function toLine(pts: readonly (readonly [number, number])[], e: number, n: number): number {
  let best = Infinity;
  for (let k = 1; k < pts.length; k++) {
    const [ae, an] = pts[k - 1]!;
    const [be, bn] = pts[k]!;
    const le = be - ae;
    const ln = bn - an;
    const l2 = le * le + ln * ln || 1;
    const f = Math.max(0, Math.min(1, ((e - ae) * le + (n - an) * ln) / l2));
    best = Math.min(best, Math.hypot(ae + le * f - e, an + ln * f - n));
  }
  return best;
}

/**
 * What is wrong under its hull from sample i0 to i1 of its round: points off the carriageway (beyond every drivable
 * road's half width, and 0.65 m: a corner over the kerb, as a lorry's on a tight turn), anything solid built up into the hull (in the town's fine grids: 0.5 m to
 * 1.3 m anywhere, a fender's height; up to 2.5 m under its turret), posts, and parked cars. Tree crowns and canopies
 * over the road (3 m and more) it passes under.
 */
function hullProblems(t: TankPatrol, i0: number, i1: number, every = 2) {
  const w = realTown();
  const s = street('high');
  const roads = carriageway();
  const out = { offRoad: 0, offAt: '', low: 0, lowAt: '', posts: 0, postAt: '', cars: 0, carAt: '' };
  const near: ReturnType<World['sceneryNear']> = [];
  for (let i = Math.max(0, i0); i < Math.min(t.path.length, i1); i += every) {
    const p = t.poseAt(i * 0.25);
    const fe = Math.sin(p.heading);
    const fn = Math.cos(p.heading);
    for (const q of footprint(p)) {
      const at = `${q.e.toFixed(1)},${q.n.toFixed(1)} (sample ${i})`;
      const off = Math.min(...roads.map((r) => toLine(r.pts, q.e, q.n) - r.half));
      if (off > 0.65) {
        out.offRoad++;
        if (out.offAt.split(';').length < 12 && !out.offAt.includes(`sample ${i - every})`)) out.offAt += `${at} +${off.toFixed(2)}; `;
      }
      const across = Math.abs((q.e - p.e) * fn - (q.n - p.n) * fe);
      if (w.cellSizeAt(q.e, q.n) <= 0.5) {
        const road = s.roadAt(q.e, q.n);
        const low = w.lowerAt(q.e, q.n) - road;
        const full = Math.abs(w.footAt(q.e, q.n) - w.lowerAt(q.e, q.n)) < 0.01;
        if ((full && low > 0.5 && low < 1.3) || (across < 1.15 && low > 1.3 && low < 2.5)) {
          out.low++;
          out.lowAt ||= `${at} +${low.toFixed(2)}`;
        }
      }
      for (const c of w.postsNear(q.e, q.n, 0.1)) {
        if (Math.hypot(c.e - q.e, c.n - q.n) < c.r + 0.1 && c.h1 > p.h + 0.3) {
          out.posts++;
          out.postAt ||= at;
        }
      }
      w.sceneryNear(q.e, q.n, 0, near);
      for (const so of near) {
        if (!so.mover && so.tag === 'car' && insideSolid2d(so, q.e, q.n)) {
          out.cars++;
          out.carAt ||= at;
        }
      }
    }
  }
  return out;
}

describe('the garrison’s tank', () => {
  it('has a round: down from the hill, by the back streets to the foot of Duke Street, home by the Embankment', () => {
    const t = patrol();
    expect(t.length).toBeGreaterThan(1500);
    expect(t.length).toBeLessThan(3000);
    const a = t.path[0]!;
    const b = t.path[t.path.length - 1]!;
    // Back where it began (the other lane of the same road).
    expect(Math.hypot(a.e - b.e, a.n - b.n)).toBeLessThan(4);
    // It turns for home at the foot of Duke Street, and goes home up the Embankment, not the way it came.
    const turn = t.path[t.turnAt]!;
    expect(Math.hypot(turn.e - TURN_AT.e, turn.n - TURN_AT.n)).toBeLessThan(4);
    const at = (n: number, from: number, to: number) => t.path.slice(from, to).filter((p) => Math.abs(p.n - n) < 1).map((p) => p.e);
    expect(Math.min(...at(450, 0, t.turnAt))).toBeLessThan(-320);
    expect(Math.max(...at(450, t.turnAt, t.path.length))).toBeGreaterThan(-290);
    // Its stops are in order along the round, and it keeps to the walking pace to 12 mph.
    for (let i = 1; i < t.stops.length; i++) expect(t.stops[i]!).toBeGreaterThan(t.stops[i - 1]!);
    expect(Math.max(...t.path.map((p) => p.vmax))).toBeLessThanOrEqual(5.4);
  });

  it('is the same patrol from the same seed, and a different timetable from another', () => {
    const a = patrol(5);
    const b = patrol(5);
    const c = patrol(6);
    expect(a.path).toEqual(b.path);
    expect(a.nextAt).toBe(b.nextAt);
    expect(a.nextAt).not.toBe(c.nextAt);
    expect(a.nextAt).toBeGreaterThanOrEqual(FIRST_S[0]);
    expect(a.nextAt).toBeLessThanOrEqual(FIRST_S[1]);
    const run = (t: TankPatrol) => {
      const out: number[] = [];
      t.setOut();
      for (let i = 0; i < 60 * 60; i++) {
        t.step(DT, { t: 0, waterLevel: 0, emit: () => {} });
        if (i % 300 === 0) out.push(t.tank.pose.e, t.tank.pose.n, t.tank.pose.heading);
      }
      return out;
    };
    expect(run(a)).toEqual(run(b));
  });

  it('keeps to streets it fits: on the carriageway, and nothing built, no post and no parked car under its hull', () => {
    const t = patrol();
    const bad = hullProblems(t, 0, t.path.length);
    expect(bad.offRoad, bad.offAt).toBe(0);
    expect(bad.low, bad.lowAt).toBe(0);
    expect(bad.posts, bad.postAt).toBe(0);
    expect(bad.cars, bad.carAt).toBe(0);
  });

  it('goes out in every file: the full round where it keeps off the file’s ground, a short round where it would not', () => {
    const t = patrol();
    const seen = new Map<string, string>();
    for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'free']) {
      const ground = missionGround(id, createMission(id, realTown()));
      t.reset(ground);
      expect(t.enabled, id).toBe(true);
      seen.set(id, t.roundName);
      for (const p of t.path) for (const a of ground) expect(Math.hypot(p.e - a.e, p.n - a.n), `${id} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`).toBeGreaterThan(a.r + HALF_WID + 2);
      // Back where it began, round a junction at the turn (never back up the road it came by).
      expect(Math.hypot(t.path[0]!.e - t.path[t.path.length - 1]!.e, t.path[0]!.n - t.path[t.path.length - 1]!.n), id).toBeLessThan(4);
      expect(t.length, id).toBeGreaterThan(1200);
      for (let i = 1; i < t.stops.length; i++) expect(t.stops[i]!).toBeGreaterThan(t.stops[i - 1]!);
    }
    // The files on the Embankments, the station and the parade have short rounds; File 1, File 4 and free flight the full one.
    expect([seen.get('m1'), seen.get('m4'), seen.get('m7'), seen.get('free')]).toEqual(['full', 'full', 'full', 'full']);
    for (const id of ['m2', 'm3', 'm5', 'm6']) expect(seen.get(id), id).toMatch(/^short@/);
  });

  it('keeps to streets it fits on its short rounds too', () => {
    const t = patrol();
    const done = new Set<string>();
    for (const id of ['m2', 'm3', 'm5', 'm6']) {
      t.reset(missionGround(id, createMission(id, realTown())));
      if (done.has(t.roundName)) continue;
      done.add(t.roundName);
      const bad = hullProblems(t, 0, t.path.length, 4);
      expect(bad.offRoad, `${t.roundName}: ${bad.offAt}`).toBe(0);
      expect(bad.low, `${t.roundName}: ${bad.lowAt}`).toBe(0);
      expect(bad.posts, `${t.roundName}: ${bad.postAt}`).toBe(0);
      expect(bad.cars, `${t.roundName}: ${bad.carAt}`).toBe(0);
    }
    expect(done.size).toBeGreaterThanOrEqual(1);
  }, 240_000);

  it('goes its round among the traffic and the people: nobody overlaps it, nobody waits for ever, and it is back', () => {
    const { w, tank, step } = town();
    tank.setOut();
    let carHits = 0;
    let folkHits = 0;
    let longestHeld = 0;
    let held = 0;
    let steps = 0;
    const road = w.movers.driver('road')!;
    const folk = w.movers.driver('people')!;
    while (tank.tank.active && steps < 20 * 60 * 60) {
      step(DT);
      steps++;
      held = tank.v < 0.05 && tank.held !== 'stop' ? held + DT : 0;
      longestHeld = Math.max(longestHeld, held);
      if (steps % 10) continue;
      const p = tank.tank.pose;
      const foot = footprint(p, 0.7);
      for (const m of road.movers) {
        if (!m.active || Math.abs(m.pose.e - p.e) > 12 || Math.abs(m.pose.n - p.n) > 12) continue;
        const d = m.data as { halfLen: number; halfWid: number };
        const fe = Math.sin(m.pose.heading);
        const fn = Math.cos(m.pose.heading);
        for (const q of foot) {
          const a = (q.e - m.pose.e) * fe + (q.n - m.pose.n) * fn;
          const c = (q.e - m.pose.e) * fn - (q.n - m.pose.n) * fe;
          if (Math.abs(a) < d.halfLen - 0.2 && Math.abs(c) < d.halfWid - 0.2) {
            carHits++;
            break;
          }
        }
      }
      for (const m of folk.movers) {
        if (!m.active || m.hidden || Math.abs(m.pose.e - p.e) > 6 || Math.abs(m.pose.n - p.n) > 6) continue;
        if (Math.abs(m.pose.h - p.h) > 2) continue;
        if (foot.some((q) => Math.hypot(q.e - m.pose.e, q.n - m.pose.n) < 0.2)) folkHits++;
      }
    }
    const minutes = (steps * DT) / 60;
    console.log(`round ${minutes.toFixed(2)} min, waited ${tank.stats.waitedS.toFixed(1)} s, longest held ${longestHeld.toFixed(1)} s, car hits ${carHits}, folk hits ${folkHits}`);
    expect(tank.tank.active).toBe(false);
    expect(minutes).toBeGreaterThan(4);
    expect(minutes).toBeLessThan(16);
    expect(carHits).toBe(0);
    expect(folkHits).toBe(0);
    expect(longestHeld).toBeLessThan(30);
    // Away for a while, then out again.
    expect(tank.nextAt - tank.t).toBeGreaterThanOrEqual(AWAY_S[0] - 1);
  }, 240_000);

  // The lead, December: a man of a group talking on the Boat Float's quay stood 1.92 m from its line, where its hull and
  // his body reach 1.94 m. It waited for him, backed off, came on again thirty-five times, and never got home. The
  // street's plan now stands nobody of the crowd in its hull's reach (TankPatrol.sweep, StreetLife.standAt).
  it('finds nobody standing in its hull’s reach on any round it drives: the full round, and each file’s own', () => {
    const standing = street('high').peoplePlan().standing;
    const tank = patrol();
    const rounds = new Set<string>();
    for (const file of ['free', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'] as const) {
      const closed = file === 'free' ? [] : missionGround(file, createMission(file, realTown()));
      tank.reset(closed);
      if (!tank.enabled) continue;
      rounds.add(tank.roundName);
      const cells = new Map<number, number[]>();
      tank.path.forEach((q, i) => {
        const k = Math.floor(q.e / 8) * 100003 + Math.floor(q.n / 8);
        const list = cells.get(k) ?? [];
        list.push(i);
        cells.set(k, list);
      });
      for (const p of standing) {
        // The file's own ground is cleared of its people, and the round keeps off it.
        if (closed.some((a) => (p.e - a.e) ** 2 + (p.n - a.n) ** 2 < (a.r + 1) ** 2)) continue;
        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            for (const q of cells.get((Math.floor(p.e / 8) + i) * 100003 + Math.floor(p.n / 8) + j) ?? []) {
              const a = tank.path[q]!;
              const de = p.e - a.e;
              const dn = p.n - a.n;
              const along = de * Math.sin(a.heading) + dn * Math.cos(a.heading);
              const across = de * Math.cos(a.heading) - dn * Math.sin(a.heading);
              const inReach = Math.abs(along) <= HULL_HALF + 0.3 && Math.abs(across) <= HALF_WID + 0.3;
              expect(inReach, `${file} (${tank.roundName}): someone at (${p.e.toFixed(1)}, ${p.n.toFixed(1)}), ${across.toFixed(2)} m from its line`).toBe(false);
            }
          }
        }
      }
    }
    console.log(`rounds looked at: ${[...rounds].join('; ')}`);
    expect(rounds.size).toBeGreaterThanOrEqual(2);
  }, 240_000);

  // Round "garrison", second sitting: half an hour of the town, its timetable as it runs (not set out by hand). Two of the
  // traffic, each waiting short of a junction the other had claimed, once waited for ever, and the tank behind them.
  for (const file of ['free', 'm3'] as const) {
    it(`keeps its timetable for half an hour in ${file === 'free' ? 'free flight' : 'File 3 (its short round)'}: nobody, tank or traffic, waits for ever`, () => {
      const { w, tank } = town();
      if (file !== 'free') tank.reset(missionGround(file, createMission(file, realTown())));
      const road = w.movers.driver('road')!;
      const still = new Map<string, number>();
      let carWorst = 0;
      let carAt = '';
      let tankWorst = 0;
      let held = 0;
      for (let i = 0; i < 30 * 60 * 60; i++) {
        w.movers.step(DT, { t: 0, waterLevel: w.waterLevel, emit: () => {} });
        held = tank.tank.active && tank.v < 0.05 && tank.held !== 'stop' ? held + DT : 0;
        tankWorst = Math.max(tankWorst, held);
        if (i % 60) continue;
        for (const m of road.movers) {
          if (!m.active) continue;
          const d = m.data as { v: number; held?: string; by?: string };
          const k = d.v < 0.05 && d.held === 'car' ? (still.get(m.id) ?? 0) + 1 : 0;
          still.set(m.id, k);
          if (k > carWorst) {
            carWorst = k;
            carAt = `${m.id} at (${m.pose.e.toFixed(0)}, ${m.pose.n.toFixed(0)}), waiting for ${d.by}`;
          }
        }
      }
      console.log(`${file} (${tank.roundName}): rounds ${tank.rounds}, the tank held at most ${tankWorst.toFixed(1)} s, a car at most ${carWorst} s (${carAt})`);
      expect(tank.rounds).toBeGreaterThanOrEqual(2);
      expect(tankWorst).toBeLessThan(30);
      expect(carWorst, carAt).toBeLessThan(60);
      // Half an hour of the town: 156 to 187 s on CI as a rule, and 309 s on a slow machine with the same figures printed.
    }, 600_000);
  }

  it('the traffic never drives into it, and nobody is left waiting for it for ever', () => {
    const { w, tank, step } = town();
    tank.setOut();
    const road = w.movers.driver('road')!;
    let carsInside = 0;
    for (let i = 0; i < 3 * 60 * 60; i++) {
      step(DT);
      if (i % 15) continue;
      for (const m of road.movers) {
        if (m.active && tank.keepOut(m.pose.e, m.pose.n, -0.3) === 2) carsInside++;
      }
    }
    expect(carsInside).toBe(0);
  }, 120_000);

  it('a gull may ride it: the commander notices, shoos it off, and reports it in writing', () => {
    const w = realTown();
    addRoadTraffic(w);
    const tank = addTankPatrol(w);
    const m = new FreeFlight(w).init();
    m.start();
    tank.setOut();
    for (let i = 0; i < 60 * 20; i++) m.step(DT, NO_CONTROLS);
    // Put the gull on its turret.
    const p = tank.tank.pose;
    const back = { e: p.e, n: p.n };
    const top = tank.tank.topAt(back.e, back.n);
    expect(top).toBeGreaterThan(p.h + 1);
    m.gull.pos = v3(back.e, back.n, top + 0.25);
    m.gull.vel = v3(0, 0, 0);
    m.gull.mode = Mode.Ground;
    const events: MoverEvent[] = [];
    let rode = 0;
    for (let i = 0; i < 60 * 12; i++) {
      m.step(DT, NO_CONTROLS);
      for (const ev of w.movers.events) events.push(ev);
      if (m.gull.mode === Mode.Ground && tank.tank.topAt(m.gull.pos.e, m.gull.pos.n) > -Infinity) rode += DT;
    }
    const what = events.filter((e) => e.type === 'garrison').map((e) => (e as { what: string }).what);
    expect(rode).toBeGreaterThan(NOTICE_RIDE_S - 0.1);
    expect(what).toContain('shoo');
    expect(what).toContain('report');
    // (A gull left to itself may come down on the hull again and be shooed again: a report for each shoo.)
    expect(m.garrison.stats.shooed).toBeGreaterThanOrEqual(1);
    expect(m.garrison.stats.reports).toBeGreaterThanOrEqual(1);
    expect(m.garrison.stats.reports).toBeLessThanOrEqual(m.garrison.stats.shooed);
  }, 120_000);
});
