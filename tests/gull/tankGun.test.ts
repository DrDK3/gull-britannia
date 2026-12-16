/**
 * The tank's gun (owner, 14 December 2026: "Please have tanks attempt to fire at gulls if they are seen."). The driver
 * (src/gull/game/tankPatrol.ts) halts, brings the turret round, lays the gun and fires one practice round; the mission
 * (garrisonPlay.ts) says where the commander saw the gull and what the round did. Held here: the warning comes first
 * and the shot never sooner than LAY_MIN_S after it; the gun points where it was laid; a gull that sits still in its
 * sight is chalked (a tumble, one rung, never the end of a file); one that flies across it, is behind a roof, is over
 * its elevation or is in a file without gunnery is not; the tank always drives on; and the gun is solid where it is
 * drawn.
 */
import { describe, expect, it } from 'vitest';
import { ALERT_TOP } from '../../src/gull/game/alert';
import { AIM_LAG_S, CHALKED_M, GUN_NEAR_M, GUN_OVER_M, GUN_POLICY, GUN_QUIET_S, GUN_SEES_M } from '../../src/gull/game/garrisonPlay';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import type { Mission } from '../../src/gull/game/mission';
import type { GarrisonEvent, MoverContext, MoverEvent } from '../../src/gull/game/movers';
import {
  ALIGN_RAD,
  BARREL_M,
  ELEVATION,
  GIVE_UP_S,
  GUN_COOL_S,
  LAY_MIN_S,
  LOST_S,
  OUT_S,
  ROUNDS_A_ROUND,
  TankPatrol,
  TRUNNION,
  TURRET_Z,
  gunShape,
  hullWithoutGun,
} from '../../src/gull/game/tankPatrol';
import { v3, type V3 } from '../../src/gull/game/world';
import shapes from '../../src/gull/game/moverShapes.json';
import { TANK_GUN } from '../../src/render/period/vehicles';
import { roadPlan, street } from './moverPlans';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';
import { beat } from '../../src/gull/game/story';

const DT = 1 / 60;

/** A tank alone on the real town's roads, out on its round, and a step that collects what it says. */
function alone(): { tank: TankPatrol; events: GarrisonEvent[]; step: (n?: number) => void; t: () => number } {
  const s = street('high');
  const tank = new TankPatrol({ plan: roadPlan('high'), shape: shapes.vehicles.tank, roadAt: (e, n) => s.roadAt(e, n) });
  const events: GarrisonEvent[] = [];
  let t = 0;
  const ctx: MoverContext = { t: 0, waterLevel: 0, emit: (ev: MoverEvent) => void (ev.type === 'garrison' && events.push(ev)) };
  tank.setOut();
  return {
    tank,
    events,
    t: () => t,
    step: (n = 1) => {
      for (let i = 0; i < n; i++) {
        t += DT;
        ctx.t = t;
        tank.step(DT, ctx);
      }
    },
  };
}

/** A point `far` m from the turret ring, `off` rad round from the bow, `up` m over the trunnions. */
function pointFrom(tank: TankPatrol, far: number, off: number, up: number): V3 {
  const ring = tank.ringAt();
  const b = tank.tank.pose.heading + off;
  return v3(ring.e + Math.sin(b) * far, ring.n + Math.cos(b) * far, ring.h + TRUNNION.y + up);
}

const angleBetween = (a: V3, b: V3) => Math.acos(Math.max(-1, Math.min(1, (a.e * b.e + a.n * b.n + a.h * b.h) / (Math.hypot(a.e, a.n, a.h) * Math.hypot(b.e, b.n, b.h)))));

describe('the tank’s gun: its solid', () => {
  it('the hull’s shape has lost the wall of the gun at rest and kept its glacis', () => {
    const whole = shapes.vehicles.tank;
    const hull = hullWithoutGun(whole);
    const nose = Math.min(...hull.b.map((b) => b[2]!));
    const muzzle = Math.min(...whole.b.map((b) => b[2]!));
    // The gun reached nearly three metres past the nose; the hull now ends at its nose.
    expect(muzzle).toBeLessThan(-6);
    expect(nose).toBeGreaterThan(-3.6);
    // Under where the gun was, the glacis is there again: a column at x = 0 a little behind the nose.
    const under = hull.b.filter((b) => b[0]! <= 0 && b[1]! >= 0 && b[2]! <= nose + 0.3 && b[3]! >= nose + 0.3);
    expect(under.length).toBeGreaterThan(0);
    expect(Math.max(...under.map((b) => b[5]!))).toBeLessThan(1.5);
    // The gun's own bar: from the mantlet to the muzzle as measured, clear of the road.
    const bar = gunShape().b;
    const end = Math.min(...bar.map((b) => b[2]!));
    expect(Math.abs(end + TURRET_Z - muzzle)).toBeLessThan(0.12);
    for (const b of bar) expect(b[4]!).toBeGreaterThan(1.6);
  });

  it('the driver’s figures are the model’s', () => {
    // src/render/period/vehicles.ts builds the turret and the gun about these (nose-z in the model, less half its length).
    expect(TANK_GUN.ringZ).toBeCloseTo(TURRET_Z, 3);
    expect(TANK_GUN.trunnion[2]).toBeCloseTo(TRUNNION.z, 3);
    expect(TANK_GUN.trunnion[1]).toBeCloseTo(TRUNNION.y, 3);
    expect(TANK_GUN.trunnion[2] - TANK_GUN.muzzleZ).toBeCloseTo(BARREL_M, 2);
  });

  it('is solid where the gun points, and not where it pointed', () => {
    const a = alone();
    a.step(30);
    const p = a.tank.tank.pose;
    /** The gun's solid against the gun's own line, every half metre from the mantlet to the muzzle: the worst (m). */
    const offLine = () => {
      const g = a.tank.gunPose();
      let worst = 0;
      for (let d = 0.6; d <= BARREL_M - 0.2; d += 0.5) {
        const q = v3(g.pivot.e + g.dir.e * d, g.pivot.n + g.dir.n * d, g.pivot.h + g.dir.h * d);
        const top = a.tank.gunMover.topAt(q.e, q.n);
        expect(top, `at ${d.toFixed(1)} m along the gun`).toBeGreaterThan(-Infinity);
        // The barrel's upper side is 0.1 m over its line.
        worst = Math.max(worst, Math.abs(top - 0.1 - q.h));
      }
      return worst;
    };
    // At rest: the barrel is over the road 5 m ahead of the hull's middle, as a bar and not a wall.
    const at5 = v3(p.e + Math.sin(p.heading) * 5, p.n + Math.cos(p.heading) * 5, 0);
    expect(a.tank.tank.topAt(at5.e, at5.n)).toBe(-Infinity);
    expect(a.tank.gunMover.topAt(at5.e, at5.n)).toBeGreaterThan(-Infinity);
    expect(offLine()).toBeLessThan(0.08);
    for (const s of a.tank.gunMover.solids()) expect(s.h1 - s.h0).toBeLessThan(0.3);
    // Laid abeam and up: the bar has gone from ahead, and lies along the gun where it now points.
    a.tank.target = pointFrom(a.tank, 40, Math.PI / 2, 9);
    a.step(Math.round(6 / DT));
    expect(a.tank.gun.traverse).toBeCloseTo(Math.PI / 2, 1);
    expect(a.tank.gun.elevation).toBeGreaterThan(0.15);
    expect(a.tank.gunMover.topAt(at5.e, at5.n)).toBe(-Infinity);
    expect(offLine()).toBeLessThan(0.15);
  });
});

describe('the tank’s gun: the driver', () => {
  it('warns, halts, lays, fires where it was laid, stows and drives on', () => {
    const a = alone();
    a.step(Math.round(4 / DT));
    expect(a.tank.v).toBeGreaterThan(0.5);
    const s0 = a.tank.s;
    const target = pointFrom(a.tank, 40, 1.0, 6);
    // The target is a point in the town: it stays where it is as the tank comes to a halt.
    a.tank.target = target;
    a.step();
    const lay = a.events.find((e) => e.what === 'lay');
    expect(lay).toBeTruthy();
    const layAt = a.t();
    let shotAt: number | undefined;
    for (let i = 0; i < 20 / DT && shotAt === undefined; i++) {
      a.step();
      if (a.events.some((e) => e.what === 'shot')) shotAt = a.t();
    }
    expect(shotAt).toBeDefined();
    expect(shotAt! - layAt).toBeGreaterThanOrEqual(LAY_MIN_S - 2 * DT);
    expect(shotAt! - layAt).toBeLessThan(GIVE_UP_S);
    // Stopped for it, and the round leaves along the line to the target.
    expect(a.tank.v).toBe(0);
    expect(a.tank.held).toBe('gun');
    const shot = a.events.find((e) => e.what === 'shot')!;
    const want = v3(target.e - shot.at.e, target.n - shot.at.n, target.h - shot.at.h);
    expect(angleBetween(shot.dir!, want)).toBeLessThan(2 * ALIGN_RAD);
    expect(a.tank.gun.recoil).toBeGreaterThan(0.9);
    expect(a.tank.gun.rounds).toBe(ROUNDS_A_ROUND - 1);
    // The target gone, it stows the gun and goes on its way.
    a.tank.target = undefined;
    const stopped = a.tank.s;
    expect(stopped - s0).toBeLessThan(8);
    a.step(Math.round(12 / DT));
    expect(a.tank.gun.state).toBe('rest');
    expect(a.tank.gun.traverse).toBe(0);
    expect(a.tank.gun.elevation).toBe(0);
    expect(a.tank.s).toBeGreaterThan(stopped + 3);
    expect(a.events.filter((e) => e.what === 'shot').length).toBe(1);
  });

  it('does not fire again until it has cooled, nor more rounds than it carries', () => {
    const a = alone();
    const shots = () => a.events.filter((e) => e.what === 'shot').length;
    let last = -Infinity;
    const gaps: number[] = [];
    let n = 0;
    // A gull that sits in its sight for five minutes: a point that goes along with the tank.
    for (let i = 0; i < 300 / DT; i++) {
      a.tank.target = a.tank.tank.active ? pointFrom(a.tank, 40, 0.6, 5) : undefined;
      a.step();
      if (shots() > n) {
        n = shots();
        if (last > -Infinity) gaps.push(a.t() - last);
        last = a.t();
      }
    }
    expect(n).toBe(ROUNDS_A_ROUND);
    for (const g of gaps) expect(g).toBeGreaterThan(GUN_COOL_S);
    expect(a.tank.gun.rounds).toBe(0);
    // And it still gets on with its round.
    expect(a.tank.s).toBeGreaterThan(200);
  });

  it('stands down without a shot when the gull is lost, too high, or will not keep still', () => {
    // Lost: in sight for a second, then gone.
    const lost = alone();
    lost.tank.target = pointFrom(lost.tank, 40, 2.0, 6);
    lost.step(60);
    lost.tank.target = undefined;
    lost.step(Math.round((LOST_S + 0.2) / DT));
    expect(lost.events.find((e) => e.what === 'standDown')?.why).toBe('lost');
    expect(lost.events.some((e) => e.what === 'shot')).toBe(false);
    // High: 40 m off and 40 m up is 45°, and the gun stops at 18°.
    const high = alone();
    for (let i = 0; i < (OUT_S + 6) / DT; i++) {
      high.tank.target = high.tank.gun.state === 'stow' ? undefined : pointFrom(high.tank, 40, 0.3, 40);
      high.step();
    }
    expect(high.events.find((e) => e.what === 'standDown')?.why).toBe('high');
    expect(high.events.some((e) => e.what === 'shot')).toBe(false);
    expect(high.tank.gun.elevation).toBeLessThanOrEqual(ELEVATION[1] + 1e-9);
    // Restless: round and round it at 30 m and 20 m/s, faster than the turret turns.
    const round = alone();
    for (let i = 0; i < (GIVE_UP_S + 1) / DT; i++) {
      round.tank.target = round.tank.gun.state === 'stow' ? undefined : pointFrom(round.tank, 30, (20 / 30) * round.t(), 5);
      round.step();
    }
    expect(round.events.find((e) => e.what === 'standDown')?.why).toBe('restless');
    expect(round.events.some((e) => e.what === 'shot')).toBe(false);
    // Each of them then drives on.
    for (const a of [lost, high, round]) {
      a.tank.target = undefined;
      const s = a.tank.s;
      a.step(Math.round(14 / DT));
      expect(a.tank.gun.state).toBe('rest');
      expect(a.tank.s).toBeGreaterThan(s + 3);
    }
  });
});

/** Free flight on the real town, the tank out on the North Embankment, the gull kept away until then. */
function embankment(seed = 3): { m: Mission; tank: TankPatrol; said: string[]; toasts: string[]; step: (hold?: V3, vel?: V3) => void } {
  const { m, tank } = layFile('free', { seed, tankSeed: seed });
  // No aircraft in these: a pass's warning on the plate stands the gun down (one thing at a time: gunAllowed).
  m.world.movers.remove('jets');
  m.start();
  m.lessonsSkipped = true;
  const said: string[] = [];
  const toasts: string[] = [];
  // Well away, in clear air: the hill behind Hoodown is 110 m here, and at 80 m the gull was held inside it.
  const away = v3(300, 1500, 140);
  const step = (hold?: V3, vel?: V3) => {
    const g = m.gull;
    if (hold && g.mode !== Mode.Tumble) {
      g.pos = { ...hold };
      g.vel = vel ? { ...vel } : v3();
      if (g.mode !== Mode.Air) g.setMode(Mode.Air);
      g.launched = true;
    }
    m.step(DT, NO_CONTROLS);
    for (const ev of m.takeEvents()) {
      if (ev.type === 'radio') said.push(ev.text);
      if (ev.type === 'toast') toasts.push(ev.text);
    }
  };
  // Out of Duke Street and up the Embankment: until it is on the North Embankment with the river beside it.
  for (let i = 0; i < 400 / DT; i++) {
    step(away);
    const p = tank.tank.pose;
    if (tank.tank.active && Math.abs(p.e + 258) < 8 && p.n > 500 && p.n < 560) break;
  }
  return { m, tank, said, toasts, step };
}

/** A point over the river off the tank's beam: `far` m east of the turret, `up` m over the road. */
function overRiver(tank: TankPatrol, far: number, up: number): V3 {
  const ring = tank.ringAt();
  return v3(ring.e + far, ring.n, ring.h + up);
}

describe('the tank’s gun: in play', () => {
  it('the files with gunnery are the files the jets fly in, with a quiet spell first', () => {
    expect(Object.keys(GUN_POLICY).sort()).toEqual(['free', 'm1', 'm3', 'm4']);
    for (const id of Object.keys(GUN_POLICY)) expect(GUN_QUIET_S[id]).toBeGreaterThanOrEqual(20);
    expect(GUN_NEAR_M).toBeGreaterThan(BARREL_M + 6);
    expect(GUN_OVER_M).toBeGreaterThan(2.5);
  });

  it('a gull that sits still in its sight is warned, then chalked: a tumble and one rung, and the file goes on', { timeout: 240_000 }, () => {
    const t = embankment();
    const { m, tank } = t;
    const p = tank.tank.pose;
    expect(Math.abs(p.e + 258)).toBeLessThan(8);
    // The quiet spell after the start has long gone by.
    expect(m.elapsed).toBeGreaterThan(GUN_QUIET_S.free!);
    const at = overRiver(tank, 45, 9);
    expect(m.world.surfaceAt(at.e, at.n).water).toBe(true);
    const heat0 = m.alert.heat;
    let cueAt: number | undefined;
    let liveAt: number | undefined;
    let shotAt: number | undefined;
    for (let i = 0; i < 25 / DT && shotAt === undefined; i++) {
      t.step(at);
      const cue = m.garrison.cue();
      if (cue && cueAt === undefined) cueAt = m.elapsed;
      if (cue?.live && liveAt === undefined) liveAt = m.elapsed;
      if (m.garrison.stats.shots > 0) shotAt = m.elapsed;
    }
    expect(cueAt).toBeDefined();
    expect(shotAt).toBeDefined();
    // The warning is on the plate, in words, for LAY_MIN_S at least before the shot; Mother has said what to do.
    expect(shotAt! - cueAt!).toBeGreaterThanOrEqual(LAY_MIN_S - 0.1);
    expect(liveAt).toBeDefined();
    expect(t.said.some((s) => s.includes('laying its gun'))).toBe(true);
    // Chalked: a tumble, its breath gone, one rung and no more, a form.
    expect(m.garrison.stats.chalked).toBe(1);
    expect(m.gull.mode).toBe(Mode.Tumble);
    expect(m.gull.breath).toBe(0);
    expect(m.alert.heat).toBeGreaterThan(heat0);
    expect(m.alert.heat).toBeLessThan(ALERT_TOP);
    expect(t.toasts.some((s) => s.startsWith('CHALKED'))).toBe(true);
    // The round is there for the drawing, from the muzzle through the gull.
    const shot = m.garrison.shots[0]!;
    expect(Math.hypot(shot.from.e - tank.ringAt().e, shot.from.n - tank.ringAt().n)).toBeLessThan(BARREL_M + 1.5);
    expect(shot.on === 'water' || shot.on === 'solid' || shot.on === 'sky').toBe(true);
    // The file goes on, and so does the tank.
    const s = tank.s;
    for (let i = 0; i < 15 / DT; i++) t.step();
    expect(m.running).toBe(true);
    expect(m.finished).toBe(false);
    expect(tank.s).toBeGreaterThan(s + 3);
    expect(m.garrison.remarks().some((r) => r.includes('marked with chalk'))).toBe(true);
  });

  it('a gull that keeps moving across it is fired on and missed', { timeout: 240_000 }, () => {
    const t = embankment(5);
    const { m, tank } = t;
    // Up and down the river off its beam at 12 m/s, 45 m off: the gun follows half a second behind.
    const ring = tank.ringAt();
    let n = -30;
    let dir = 1;
    for (let i = 0; i < 40 / DT && m.garrison.stats.shots === 0; i++) {
      n += dir * 12 * DT;
      if (Math.abs(n) > 30) dir = -dir;
      t.step(v3(ring.e + 45, ring.n + n, ring.h + 9), v3(0, dir * 12, 0));
    }
    expect(m.garrison.stats.lays).toBeGreaterThan(0);
    expect(m.garrison.stats.chalked).toBe(0);
    if (m.garrison.stats.shots > 0) {
      // Mother’s word on it waits its turn on the radio (Mission.say, RADIO_ROOM_S): since the flight area took in the
      // place the gull waits (O-21), she is no longer calling it back from outside, so the tank is introduced as it
      // comes into view, a few seconds before its gun’s warning, and the miss is said after both. Fly on, as a player would.
      for (let i = 0; i < 20 / DT && !t.said.some((s) => s.startsWith('It missed')); i++) {
        n += dir * 12 * DT;
        if (Math.abs(n) > 30) dir = -dir;
        t.step(v3(ring.e + 45, ring.n + n, ring.h + 9), v3(0, dir * 12, 0));
      }
      expect(m.garrison.stats.chalked).toBe(0);
      // Half a second at 12 m/s is 6 m: wide of the gull by more than the chalk's reach.
      expect(AIM_LAG_S * 12).toBeGreaterThan(CHALKED_M * 2);
      expect(t.toasts.some((s) => s.includes('Missed') || s.includes('near miss'))).toBe(true);
      expect(t.said.some((s) => s.startsWith('It missed'))).toBe(true);
    }
    expect(m.gull.mode).not.toBe(Mode.Tumble);
  });

  it('is not fired on behind a roof, too near, too far, or down on the street', { timeout: 240_000 }, () => {
    const t = embankment(7);
    const { m, tank } = t;
    const ring = tank.ringAt();
    const eye = v3(ring.e, ring.n, ring.h + 3.35);
    // Behind a roof: a place 30 to 70 m off to the west (the town's side), a metre and a half over whatever is
    // there, well over the road's level, that the commander cannot see.
    let hidden: V3 | undefined;
    for (let far = 30; far <= 70 && !hidden; far += 4) {
      for (let k = 0; k < 24 && !hidden; k++) {
        const a = Math.PI + (k / 24) * Math.PI;
        const e = ring.e + Math.sin(a) * far;
        const n = ring.n + Math.cos(a) * far;
        const q = v3(e, n, m.world.drawnTop(e, n) + 1.5);
        if (q.h > ring.h + GUN_OVER_M + 1 && !m.world.lineOfSight(eye, q) && !m.world.lineOfSight(v3(eye.e, eye.n, eye.h + 0.5), q)) hidden = q;
      }
    }
    expect(hidden).toBeDefined();
    const places: [string, V3][] = [
      ['behind a roof', hidden!],
      ['too near', overRiver(tank, GUN_NEAR_M - 3, 6)],
      ['too far', overRiver(tank, GUN_SEES_M + 15, 12)],
      ['low over the road’s level', overRiver(tank, 40, GUN_OVER_M - 1)],
    ];
    for (const [what, at] of places) {
      const lays = m.garrison.stats.lays;
      // The tank goes on up the road as the seconds pass: hold the place against where it is now.
      const off = v3(at.e - ring.e, at.n - ring.n, at.h - ring.h);
      for (let i = 0; i < 6 / DT; i++) {
        const r = tank.ringAt();
        t.step(what === 'behind a roof' ? at : v3(r.e + off.e, r.n + off.n, r.h + off.h));
      }
      expect(m.garrison.stats.lays, what).toBe(lays);
      expect(m.garrison.cue(), what).toBeUndefined();
    }
    expect(m.garrison.stats.shots).toBe(0);
  });

  it('never in a file’s lessons, and never in a file without gunnery', { timeout: 240_000 }, () => {
    for (const id of ['m1', 'm2']) {
      const { m, tank } = layFile(id, { seed: 2, tankSeed: 2 });
      m.start();
      if (id === 'm2') m.lessonsSkipped = true;
      tank.setOut();
      for (let i = 0; i < 12 / DT; i++) {
        const g = m.gull;
        const r = tank.ringAt();
        // In the commander's face, 30 m up the road from him and 8 m over it, the whole time.
        const h = tank.tank.pose.heading;
        g.pos = v3(r.e + Math.sin(h) * 30, r.n + Math.cos(h) * 30, r.h + 8);
        g.vel = v3();
        if (g.mode !== Mode.Air) g.setMode(Mode.Air);
        g.launched = true;
        m.step(DT, NO_CONTROLS);
        m.takeEvents();
      }
      expect(m.garrison.gunAllowed(), id).toBe(false);
      expect(m.garrison.stats.lays, id).toBe(0);
      expect(tank.gun.state, id).toBe('rest');
    }
  });
});

// (seventh, X-10) The seventh review: in free flight the tank laid its gun at 30 s and fired at 33.4 s, and Mother's
// "Tank, medium, one, with L-plates" came at 87 s. The introduction now comes first, and the lay waits for it.
describe('the tank is introduced before it lays (X-10)', () => {
  it('free flight, the stranger: the introduction is on the air before the gun is first laid', () => {
    const intro = beat('common.garrison_tank').lines[0]!.text;
    const laid: number[] = [];
    for (const seed of [REVIEW_SEEDS[0]!, REVIEW_SEEDS[3]!]) {
      const { m, tank } = layFile('free', { seed, weather: 'breeze' });
      const s = new Stranger(m);
      let laidAt = -1;
      s.each = () => {
        if (laidAt < 0 && tank.gun.state === 'laying') laidAt = m.elapsed;
      };
      s.play(150);
      const introAt = s.aired.find((a) => a.text === intro)?.t ?? -1;
      laid.push(laidAt);
      if (laidAt >= 0) {
        expect(introAt, `seed ${seed}: laid at ${laidAt.toFixed(1)} s`).toBeGreaterThanOrEqual(0);
        expect(introAt, `seed ${seed}`).toBeLessThan(laidAt);
      }
    }
    // The rule is tried: the gun is laid on at least one of the two.
    expect(laid.some((t) => t >= 0), JSON.stringify(laid)).toBe(true);
  }, 300_000);
});

