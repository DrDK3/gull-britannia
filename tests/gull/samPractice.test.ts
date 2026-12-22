/**
 * The batteries' practice rounds (the owner, 16 December 2026: "Please enable random testing of SAM missiles against
 * gulls"; O-74). The driver (src/gull/game/samPractice.ts) keeps the schedule, turns the launcher and flies the round;
 * the mission (samPlay.ts) says where the radar holds the gull, what the round met and what its passing did.
 *
 * Held here: the schedule is the seed's and only the files of the policy have one; a practice with no gull in its beam
 * fires at an echo over open water or open ground and its round never meets anything; the warning comes first and the
 * round never sooner than TRACK_S after it; the launcher points where it was laid; every reason to stand down stands it
 * down with the round still on its rail; the rail's missile is solid where the launcher is laid and gone while the rail
 * is empty; a gull that stays in the beam is marked (a tumble, one rung, never the end of a file); one that goes low,
 * lands, hides behind the hill or carries a thing of the file is not; and nothing else begins while a battery is at it.
 */
import { describe, expect, it } from 'vitest';
import { ALERT_TOP } from '../../src/gull/game/alert';
import { BATTERY_SITES, batteryList, launcherMissiles, pieceSolids, railAxis, siteLaunchers } from '../../src/gull/game/battery';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { JET_POLICY, Jets } from '../../src/gull/game/jets';
import { M1 } from '../../src/gull/game/m1';
import { M3 } from '../../src/gull/game/m3';
import { M4 } from '../../src/gull/game/m4';
import type { MoverContext, MoverEvent } from '../../src/gull/game/movers';
import { ARM_M, FORM_SAM, MARKED_M } from '../../src/gull/game/samPlay';
import {
  ALIGN_RAD,
  BLOCK_S,
  ECHO_AFTER_S,
  ECHO_BURST_M,
  ECHO_TRACK_S,
  ELEVATION,
  FOULED_S,
  GIVE_UP_S,
  LOFT,
  LOST_S,
  NEAR_S,
  NOTICE_S,
  OUT_S,
  RELOAD_S,
  SAM_FIGURES,
  SAM_POLICY,
  SAM_QUIET_S,
  SamPractice,
  TRACK_S,
  WINDOW_S,
  type SamEvent,
  type SamRun,
  type SamSiteId,
} from '../../src/gull/game/samPractice';
import { listSolids } from '../../src/gull/game/scenery';
import { line } from '../../src/gull/game/story';
import { v3, type V3, type World } from '../../src/gull/game/world';
import { realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';
import { Pilot } from './pilot';

const DT = 1 / 60;
const town = realTownData();
const ground = town.groundAt;
const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** A driver by itself, a clock, and what it says. */
function alone(file = 'free', seed = 7) {
  const d = new SamPractice(ground);
  d.reset(file, seed);
  d.allowed = true;
  const events: SamEvent[] = [];
  let t = 0;
  const ctx: MoverContext = { t: 0, waterLevel: 0, emit: (ev: MoverEvent) => void (ev.type === 'sam' && events.push(ev)) };
  const step = (n = 1, each?: () => void) => {
    for (let i = 0; i < n; i++) {
      each?.();
      t += DT;
      ctx.t = t;
      d.step(DT, ctx);
    }
  };
  /** Step until `done`, `most` seconds at the longest: the seconds it took. */
  const until = (done: () => boolean, most: number, each?: () => void): number => {
    const t0 = t;
    while (!done() && t - t0 < most) step(1, each);
    expect(done(), `not within ${most} s`).toBe(true);
    return t - t0;
  };
  const said = (what: SamEvent['what']) => events.filter((e) => e.what === what);
  return { d, events, ctx, step, until, said, t: () => t };
}

/** A point `far` m from a site's radar on a bearing (deg), `el` degrees over its horizon. */
function beam(r: SamRun, bearing: number, far: number, el: number): V3 {
  return v3(r.eye.e + Math.sin(rad(bearing)) * far, r.eye.n + Math.cos(rad(bearing)) * far, r.eye.h + far * Math.tan(rad(el)));
}

describe('the batteries’ practice rounds: the schedule', () => {
  it('is the seed’s, and only the policy’s files have one', () => {
    const a = alone('free', 11);
    const b = alone('free', 11);
    const c = alone('free', 12);
    expect(a.d.nextAt).toBe(b.d.nextAt);
    expect(a.d.nextAt).not.toBe(c.d.nextAt);
    const pol = SAM_POLICY.free!;
    expect(a.d.nextAt).toBeGreaterThanOrEqual(pol.first[0]);
    expect(a.d.nextAt).toBeLessThanOrEqual(pol.first[1]);
    // The same practices, to the step.
    a.step(Math.round(400 / DT));
    b.step(Math.round(400 / DT));
    expect(a.events.length).toBeGreaterThan(3);
    expect(a.events.map((e) => `${e.what}:${e.site}:${e.at.e.toFixed(3)}`)).toEqual(b.events.map((e) => `${e.what}:${e.site}:${e.at.e.toFixed(3)}`));
    // A policy only in files the aircraft fly in, and a quiet spell for each.
    for (const id of Object.keys(SAM_POLICY)) {
      expect(JET_POLICY[id], id).toBeDefined();
      expect(SAM_QUIET_S[id], id).toBeGreaterThan(0);
    }
    for (const id of ['m2', 'm5', 'm6', 'm7', 'm8']) {
      const x = alone(id, 5);
      x.step(Math.round(900 / DT));
      expect(x.events, id).toHaveLength(0);
    }
  });

  it('stands still while the mission does not allow it, and keeps to a file’s count', () => {
    const x = alone('m1', 3);
    x.d.allowed = false;
    x.step(Math.round(600 / DT));
    expect(x.d.clock).toBe(0);
    expect(x.events).toHaveLength(0);
    x.d.allowed = true;
    x.step(Math.round(1800 / DT));
    expect(x.d.stats.windows).toBe(SAM_POLICY.m1!.most);
    expect(x.said('window').every((e) => e.site === 's125')).toBe(true);
  });
});

describe('the batteries’ practice rounds: a practice by the driver', () => {
  for (const id of ['s125', 's75'] as SamSiteId[]) {
    it(`${id}: with nothing in its beam it finds an echo, lays on it, fires, and draws a new round from stores`, () => {
      const x = alone('free', id === 's125' ? 21 : 22);
      const r = x.d.begin(id, x.ctx)!;
      expect(r.state).toBe('watch');
      const watched = x.until(() => r.state === 'tracking', ECHO_AFTER_S[1] + 1);
      expect(watched).toBeGreaterThanOrEqual(ECHO_AFTER_S[0] - 0.05);
      expect(r.engaging).toBe('echo');
      const echo = { ...r.echo! };
      // Its echo: in its arc, in its reach, well up.
      const far = Math.hypot(echo.e - r.eye.e, echo.n - r.eye.n);
      const bearing = (deg(Math.atan2(echo.e - r.eye.e, echo.n - r.eye.n)) + 360) % 360;
      expect(far).toBeLessThan(r.fig.reach);
      expect(far).toBeGreaterThan(r.fig.near * 2);
      expect(bearing).toBeGreaterThanOrEqual(r.fig.arc[0] - 0.01);
      expect(bearing).toBeLessThanOrEqual(r.fig.arc[1] + 0.01);
      const tracked = x.until(() => r.state === 'away', GIVE_UP_S);
      expect(tracked).toBeGreaterThanOrEqual(ECHO_TRACK_S - 0.05);
      // Laid on it when it fired: the rail points at the echo, a little over.
      const lay = x.d.layFor(r, echo);
      expect(turn(r.traverse, lay.traverse)).toBeLessThanOrEqual(ALIGN_RAD + 1e-6);
      expect(Math.abs(r.elevation - lay.elevation)).toBeLessThanOrEqual(ALIGN_RAD + 1e-6);
      const fire = x.said('fire')[0]!;
      expect(fire.echo).toBe(true);
      const rail = x.d.rail(r, 0);
      expect(Math.hypot(fire.at.e - rail.nose.e, fire.at.n - rail.nose.n, fire.at.h - rail.nose.h)).toBeLessThan(0.01);
      // The practice round's solid is gone from its rail; any other rail keeps its own.
      expect(r.onRail).toBe(false);
      expect(r.rails[0]!.active).toBe(false);
      for (const other of r.rails.slice(1)) expect(other.active).toBe(true);
      const flew = x.until(() => r.state === 'smoke', r.fig.burnS + 0.5);
      const burst = x.said('burst')[0]!;
      expect(burst.on).toBe('sky');
      expect(Math.hypot(burst.at.e - echo.e, burst.at.n - echo.n, burst.at.h - echo.h)).toBeLessThanOrEqual(ECHO_BURST_M + 1e-6);
      expect(flew).toBeLessThan(r.fig.burnS);
      // The launcher is stowed where it stood, empty, and reloaded after RELOAD_S.
      x.until(() => r.state === 'empty', 30);
      expect(r.traverse).toBe(r.rest.traverse);
      expect(r.elevation).toBe(r.rest.elevation);
      expect(r.rails[0]!.active).toBe(false);
      const empty = x.until(() => r.state === 'rest', RELOAD_S + 1);
      expect(empty).toBeGreaterThanOrEqual(RELOAD_S - 0.05);
      expect(r.onRail).toBe(true);
      expect(r.rails[0]!.active).toBe(true);
      expect(x.said('reload')).toHaveLength(1);
      expect(x.d.stats).toMatchObject({ windows: 1, echoes: 1, tracked: 0, fired: 1, stoodDown: 0, reloads: 1 });
    });

    it(`${id}: a gull held in its beam is warned first, fired on no sooner than ${TRACK_S} s after, and the round comes to it`, () => {
      const x = alone('free', 31);
      const r = x.d.begin(id, x.ctx)!;
      const at = beam(r, id === 's125' ? 100 : 140, r.fig.reach * 0.55, 12);
      const hold = () => (r.target = { ...at });
      const noticed = x.until(() => r.state === 'tracking', NOTICE_S + 0.5, hold);
      expect(noticed).toBeGreaterThanOrEqual(NOTICE_S - 0.05);
      expect(r.engaging).toBe('gull');
      expect(x.said('track')[0]!.echo).toBe(false);
      expect(x.d.lockIn(r)).toBeGreaterThan(TRACK_S - 0.1);
      const warned = x.until(() => r.state === 'away', GIVE_UP_S, hold);
      expect(warned).toBeGreaterThanOrEqual(TRACK_S - 0.05);
      const lay = x.d.layFor(r, at);
      expect(turn(r.traverse, lay.traverse)).toBeLessThanOrEqual(ALIGN_RAD + 1e-6);
      expect(r.elevation).toBeGreaterThanOrEqual(ELEVATION[0]);
      expect(r.elevation).toBeLessThanOrEqual(ELEVATION[1]);
      expect(lay.elevation - LOFT).toBeGreaterThan(0);
      // Its flight: straight off the rail through its boost, then steered; the nearest it comes to a gull that keeps still.
      const R0 = r.round!;
      const off = { ...R0.dir };
      let nearest = Infinity;
      let boostTurn = 0;
      let fastest = 0;
      x.until(
        () => r.state !== 'away',
        r.fig.burnS + 0.5,
        () => {
          hold();
          const R = r.round;
          if (!R) return;
          if (R.tau < r.fig.boostS) boostTurn = Math.max(boostTurn, Math.acos(Math.min(1, R.dir.e * off.e + R.dir.n * off.n + R.dir.h * off.h)));
          fastest = Math.max(fastest, Math.hypot(R.pos.e - R.prev.e, R.pos.n - R.prev.n, R.pos.h - R.prev.h) / DT);
          nearest = Math.min(nearest, Math.hypot(R.pos.e - at.e, R.pos.n - at.n, R.pos.h - at.h));
        },
      );
      expect(boostTurn).toBeLessThan(1e-6);
      expect(fastest).toBeLessThanOrEqual(r.fig.speed + 1e-6);
      expect(nearest).toBeLessThan(MARKED_M);
      // Nobody burst it (this driver has no mission): it went by, and destroyed itself when its motor was spent.
      expect(x.said('burst')[0]!.on).toBe('sky');
      expect(x.d.stats).toMatchObject({ tracked: 1, fired: 1, stoodDown: 0 });
    });
  }

  it('stands down, with its round still on the rail, for each of its reasons', () => {
    const tracked = (seed: number) => {
      const x = alone('free', seed);
      const r = x.d.begin('s125', x.ctx)!;
      const at = beam(r, 100, 200, 12);
      x.until(() => r.state === 'tracking', NOTICE_S + 0.5, () => (r.target = { ...at }));
      return { x, r, at };
    };
    const stoodDown = (x: ReturnType<typeof alone>, r: SamRun, why: string) => {
      const ev = x.said('standDown');
      expect(ev.map((e) => e.why)).toEqual([why]);
      expect(x.said('fire')).toHaveLength(0);
      expect(r.onRail).toBe(true);
      expect(r.rails[0]!.active).toBe(true);
      // Stowed where it stood, and at rest again with no reload to wait for.
      x.until(() => r.state === 'rest', 30, () => (r.target = undefined));
      expect(r.traverse).toBe(r.rest.traverse);
      expect(r.elevation).toBe(r.rest.elevation);
    };
    {
      // Out of the radar's sight.
      const { x, r } = tracked(41);
      const took = x.until(() => r.state === 'stow', LOST_S + 0.5, () => (r.target = undefined));
      expect(took).toBeGreaterThanOrEqual(LOST_S - 0.05);
      stoodDown(x, r, 'lost');
    }
    {
      // In sight again within LOST_S: it is still tracked.
      const { x, r, at } = tracked(42);
      x.step(Math.round((LOST_S - 0.5) / DT), () => (r.target = undefined));
      x.step(30, () => (r.target = { ...at }));
      expect(r.state).toBe('tracking');
      expect(r.lostT).toBe(0);
    }
    {
      // Inside the minimum range.
      const { x, r } = tracked(43);
      const close = beam(r, 100, r.fig.near - 15, 25);
      const took = x.until(() => r.state === 'stow', NEAR_S + 0.5, () => (r.target = { ...close }));
      expect(took).toBeGreaterThanOrEqual(NEAR_S - 0.05);
      stoodDown(x, r, 'near');
    }
    {
      // Over what the launcher lifts to.
      const { x, r } = tracked(44);
      const T = x.d.trunnion(r);
      const over = v3(T.e + 70, T.n, T.h + 70 * Math.tan(rad(72)));
      expect(x.d.layFor(r, over).out).toBe('high');
      const took = x.until(() => r.state === 'stow', OUT_S + 0.5, () => (r.target = { ...over }));
      expect(took).toBeGreaterThanOrEqual(OUT_S - 0.05);
      stoodDown(x, r, 'high');
    }
    {
      // Something drawn in the rail's line when it would fire.
      const { x, r, at } = tracked(45);
      const took = x.until(
        () => r.state === 'stow',
        TRACK_S + BLOCK_S + 3,
        () => {
          r.target = { ...at };
          r.clear = false;
        },
      );
      expect(took).toBeGreaterThanOrEqual(TRACK_S + BLOCK_S - 2);
      stoodDown(x, r, 'blocked');
    }
    {
      // A gull at the launcher itself.
      const { x, r, at } = tracked(46);
      x.step(1, () => {
        r.target = { ...at };
        r.fouled = true;
      });
      r.fouled = false;
      stoodDown(x, r, 'fouled');
    }
    {
      // A gull that is never where the launcher last looked for it: no lock.
      const { x, r } = tracked(47);
      let k = 0;
      const took = x.until(
        () => r.state === 'stow',
        GIVE_UP_S + 1,
        () => {
          const side = Math.floor(k++ / 150) % 2 ? 40 : 190;
          r.target = beam(r, side, 200, 12);
        },
      );
      expect(took).toBeGreaterThanOrEqual(GIVE_UP_S - NOTICE_S - 0.05);
      stoodDown(x, r, 'restless');
    }
  });

  it('a practice with nothing to fire at and no echo yet lapses when the mission stops allowing it', () => {
    const x = alone('free', 51);
    const r = x.d.begin('s125', x.ctx)!;
    x.step(60);
    x.d.allowed = false;
    x.step(2);
    expect(r.state).toBe('rest');
    expect(x.said('lapse')).toHaveLength(1);
    expect(r.onRail).toBe(true);
    expect(WINDOW_S).toBeGreaterThan(ECHO_AFTER_S[1]);
  });
});

describe('the batteries’ practice rounds: what is solid', () => {
  it('the bake’s list has no launcher’s missiles: every one is the driver’s mover, a mover a rail', () => {
    for (const site of BATTERY_SITES) {
      for (const p of siteLaunchers(site)) {
        const base = 10;
        expect(pieceSolids(p, base).boxes.filter((b) => b.what === 'missile'), p.id).toHaveLength(0);
        expect(launcherMissiles(p, base)).toHaveLength(p.spec.rails);
      }
    }
    expect(batteryList(ground).things.length).toBeLessThan(365);
    const d = new SamPractice(ground);
    expect(d.movers).toHaveLength(BATTERY_SITES.reduce((n, s) => n + siteLaunchers(s).reduce((k, p) => k + p.spec.rails, 0), 0));
    expect(new Set(d.movers.map((m) => m.id)).size).toBe(d.movers.length);
    for (const m of d.movers) {
      expect(m.active).toBe(true);
      expect(m.tag).toBe('roof');
      expect(m.group).toBe('battery');
    }
    // The practice launcher's rails keep their names.
    for (const r of d.runs) expect(r.rails[0]!.id).toBe(`sam:${r.site.id}:rail-1`);
  });

  it('a rail’s solid lies along the missile where the launcher is laid, at rest and brought round', () => {
    const x = alone('free', 61);
    const along = (r: SamRun) => {
      r.rails.forEach((m, i) => {
        const a = railAxis(r.launcher.at, r.base, r.launcher.spec, deg(r.traverse), r.elevation, i);
        const M = r.launcher.spec.missile;
        const len = Math.hypot(a.nose.e - a.tail.e, a.nose.n - a.tail.n, a.nose.h - a.tail.h);
        expect(len).toBeCloseTo(M.length, 3);
        const u = { e: (a.nose.e - a.tail.e) / len, n: (a.nose.n - a.tail.n) / len, h: (a.nose.h - a.tail.h) / len };
        let lo = Infinity;
        let hi = -Infinity;
        let first = Infinity;
        let last = -Infinity;
        const boxes = m.solids();
        expect(boxes.length).toBeGreaterThan(10);
        for (const s of boxes) {
          if (s.kind !== 'box') throw new Error('a missile is boxes');
          const mid = (s.h0 + s.h1) / 2;
          const k = (s.e - a.tail.e) * u.e + (s.n - a.tail.n) * u.n + (mid - a.tail.h) * u.h;
          const off = Math.hypot(s.e - (a.tail.e + u.e * k), s.n - (a.tail.n + u.n * k), mid - (a.tail.h + u.h * k));
          // Each piece's middle is on the missile's own line.
          expect(off, `${m.id} at ${k.toFixed(2)} m`).toBeLessThan(0.02);
          expect(s.h1 - s.h0).toBeLessThan(M.boosterD + 0.45);
          first = Math.min(first, k);
          last = Math.max(last, k);
          lo = Math.min(lo, s.h0);
          hi = Math.max(hi, s.h1);
        }
        // From its tail to its nose, and no higher or lower than the missile is.
        expect(first).toBeLessThan(0.25);
        expect(last).toBeGreaterThan(M.length - 0.25);
        expect(lo).toBeGreaterThan(Math.min(a.tail.h, a.nose.h) - M.boosterD);
        expect(hi).toBeLessThan(Math.max(a.tail.h, a.nose.h) + M.boosterD);
      });
    };
    for (const r of x.d.runs) along(r);
    const r = x.d.begin('s125', x.ctx)!;
    const at = beam(r, 60, 220, 35);
    x.until(() => r.state === 'tracking', 3, () => (r.target = { ...at }));
    x.step(Math.round(4 / DT), () => (r.target = { ...at }));
    expect(turn(r.traverse, r.rest.traverse)).toBeGreaterThan(1);
    expect(r.elevation).toBeGreaterThan(r.rest.elevation + 0.2);
    along(r);
  });
});

/** The real town with the batteries' fixed solids in it (the bake lists them; before a bake, from the plan). */
function withBatteries(w: World): World {
  if (!realScenery().some((l) => l.kind === 'battery')) w.addScenery(listSolids(batteryList(ground)));
  return w;
}

interface Play {
  m: FreeFlight;
  d: SamPractice;
  events: SamEvent[];
  said: string[];
  toasts: string[];
  /** Step once, the gull held flying at `hold` (unless it tumbles). */
  step(hold?: V3): void;
  until(done: () => boolean, most: number, hold?: V3 | (() => V3 | undefined)): number;
}

/** Free flight on the real town with the batteries at practice, and nobody else about (unless `jets`). */
function play(seed = 3, jets?: Jets): Play {
  const w = withBatteries(realTown());
  const d = new SamPractice(ground);
  w.movers.add(d);
  d.reset('free', seed);
  if (jets) {
    w.movers.add(jets);
    jets.reset('free', seed);
  }
  const m = new FreeFlight(w, undefined, seed).init();
  m.start();
  const events: SamEvent[] = [];
  const on = m.sam.onEvent.bind(m.sam);
  m.sam.onEvent = (ev) => {
    events.push(ev);
    on(ev);
  };
  const said: string[] = [];
  const toasts: string[] = [];
  const step = (hold?: V3) => {
    const g = m.gull;
    if (hold && g.mode !== Mode.Tumble) {
      g.pos = { ...hold };
      g.vel = v3();
      if (g.mode !== Mode.Air) g.setMode(Mode.Air);
      g.launched = true;
    }
    m.step(DT, NO_CONTROLS);
    for (const ev of m.takeEvents()) {
      if (ev.type === 'radio') said.push(ev.text);
      if (ev.type === 'toast') toasts.push(ev.text);
    }
  };
  const until = (done: () => boolean, most: number, hold?: V3 | (() => V3 | undefined)): number => {
    const t0 = m.elapsed;
    while (!done() && m.elapsed - t0 < most) step(typeof hold === 'function' ? hold() : hold);
    expect(done(), `not within ${most} s`).toBe(true);
    return m.elapsed - t0;
  };
  return { m, d, events, said, toasts, step, until };
}

/** Past the quiet spell with the gull held at `hold`, then a practice at `site` opened now. */
function practiceAt(x: Play, site: SamSiteId, hold: V3): SamRun {
  x.until(() => x.m.sam.allowed(), SAM_QUIET_S.free! + 2, hold);
  const r = x.d.begin(site, { emit: (ev) => x.m.sam.onEvent(ev as SamEvent) })!;
  expect(r, 'a practice opened').toBeDefined();
  return r;
}

/** A place in a site's reach, over its clutter, 4 m and more over everything there, that its radar cannot see. */
function hidden(w: World, r: SamRun): V3 {
  for (const far of [200, 240, 280, 160, 320]) {
    for (let b = 195; b <= 330; b += 5) {
      for (const el of [4, 5, 6]) {
        const p = beam(r, b, far, el);
        if (p.h > w.cellTop(p.e, p.n) + 4 && !w.lineOfSight(r.eye, p)) return p;
      }
    }
  }
  throw new Error('no hidden place');
}

describe('the batteries’ practice rounds: in play on the real town', () => {
  it('a gull that stays in the park battery’s beam is warned, then marked: a tumble and one rung, and the file goes on', () => {
    const x = play(3);
    const r0 = x.d.run('s125');
    const at = beam(r0, 105, 180, 12);
    const r = practiceAt(x, 's125', at);
    expect(x.m.sam.radarSees(r)).toBe(true);
    x.until(() => r.state === 'tracking', NOTICE_S + 1, at);
    // The warning: the plate with its seconds, Mother's line, the siren.
    const cue = x.m.sam.cue()!;
    expect(cue.text).toMatch(/^Battery tracking you · get behind a roof · \d+ s$/);
    expect(Number(/(\d+) s$/.exec(cue.text)![1])).toBeGreaterThanOrEqual(TRACK_S);
    expect(x.m.sam.busy()).toBe(true);
    const heat = x.m.alert.heat;
    const level = x.m.alert.level;
    const warned = x.until(() => r.state === 'away', GIVE_UP_S, at);
    expect(warned).toBeGreaterThanOrEqual(TRACK_S - 0.05);
    expect(x.said).toContain(line('sam.warn'));
    expect(x.m.sam.cue()!.text).toBe('Practice missile away · get behind a roof');
    const flew = x.until(() => r.state !== 'away', r.fig.burnS + 0.5, at);
    expect(flew).toBeLessThan(r.fig.burnS);
    // (What the mission found is said in the movers' next step.)
    x.step();
    const burst = x.events.find((e) => e.what === 'burst')!;
    expect(burst.on).toBe('gull');
    expect(x.m.gull.mode).toBe(Mode.Tumble);
    expect(x.m.gull.breath).toBe(0);
    expect(x.m.sam.stats).toMatchObject({ tracked: 1, fired: 1, atGull: 1, marked: 1, near: 0, wide: 0 });
    expect(x.m.alert.heat).toBeGreaterThan(heat);
    expect(x.m.alert.peak).toBe(level + 1);
    expect(x.m.alert.log.filter((l) => l.kind === 'strike')).toHaveLength(1);
    expect(x.toasts.some((t) => t.startsWith('MARKED') && t.includes(FORM_SAM))).toBe(true);
    expect(x.m.sam.bursts).toHaveLength(1);
    expect(x.m.sam.cue()).toBeUndefined();
    // It is no end: the file runs on, the gull gets up, and the review has one remark of it.
    for (let i = 0; i < 6 / DT; i++) x.step();
    expect(x.m.running).toBe(true);
    expect(x.m.finished).toBe(false);
    expect(x.m.gull.mode).not.toBe(Mode.Tumble);
    expect(x.m.sam.remarks()).toHaveLength(1);
    expect(x.said).toContain(line('sam.marked'));
  }, 120_000);

  it('at the ladder’s top a marked gull adds no rung that would end a file', () => {
    const x = play(4);
    const r0 = x.d.run('s125');
    const at = beam(r0, 105, 180, 12);
    const r = practiceAt(x, 's125', at);
    x.until(() => r.state === 'away', NOTICE_S + GIVE_UP_S, at);
    x.m.alert.heat = ALERT_TOP - 4;
    x.until(() => r.state !== 'away', r.fig.burnS + 0.5, at);
    expect(x.m.sam.stats.marked).toBe(1);
    expect(x.m.alert.heat).toBeLessThan(ALERT_TOP);
    expect(x.m.alert.toppedOut).toBe(false);
    expect(x.m.finished).toBe(false);
  }, 120_000);

  it('a gull that goes low at the siren is lost: the battery stands down and says so, and nothing is fired', () => {
    const x = play(5);
    const r0 = x.d.run('s125');
    const at = beam(r0, 105, 180, 12);
    const r = practiceAt(x, 's125', at);
    x.until(() => r.state === 'tracking', NOTICE_S + 1, at);
    // Down to the height of a mast, where it is: under the radar's three degrees.
    const low = v3(at.e, at.n, r.eye.h + 180 * Math.tan(rad(1.5)));
    expect(low.h - x.m.world.waterLevel).toBeGreaterThan(5);
    const took = x.until(() => r.state === 'stow', LOST_S + 1, low);
    expect(took).toBeGreaterThanOrEqual(LOST_S - 0.2);
    expect(x.events.filter((e) => e.what === 'standDown').map((e) => e.why)).toEqual(['lost']);
    expect(x.events.some((e) => e.what === 'fire')).toBe(false);
    expect(x.m.sam.stats).toMatchObject({ tracked: 1, fired: 0, hid: 1, marked: 0 });
    expect(x.toasts.some((t) => t.includes('stands down: target lost'))).toBe(true);
    expect(r.onRail).toBe(true);
    expect(x.m.sam.cue()).toBeUndefined();
    expect(x.m.alert.log).toHaveLength(0);
    // Mother says what it was into the quiet that follows, and the review has it.
    for (let i = 0; i < 20 / DT; i++) x.step(low);
    expect(x.said).toContain(line('sam.hid'));
    expect(x.m.sam.remarks()).toHaveLength(1);
  }, 120_000);

  it('a gull behind the hill, on its feet, or with a thing of the file in its beak is not in the beam at all', () => {
    const x = play(6);
    const r = x.d.run('s125');
    const at = beam(r, 105, 180, 12);
    x.until(() => x.m.sam.allowed(), SAM_QUIET_S.free! + 2, at);
    expect(x.m.sam.radarSees(r)).toBe(true);
    // Beyond its reach, and under its clutter.
    x.step(beam(r, 105, r.fig.reach + 10, 12));
    expect(x.m.sam.radarSees(r)).toBe(false);
    x.step(beam(r, 105, 180, deg(r.fig.clutter) - 0.5));
    expect(x.m.sam.radarSees(r)).toBe(false);
    // Behind the hill, though well over its clutter.
    const hid = hidden(x.m.world, r);
    x.step(hid);
    expect(Math.atan2(hid.h - r.eye.h, Math.hypot(hid.e - r.eye.e, hid.n - r.eye.n))).toBeGreaterThan(r.fig.clutter);
    expect(x.m.sam.radarSees(r)).toBe(false);
    // A thing of the file in the beak.
    x.step(at);
    expect(x.m.sam.radarSees(r)).toBe(true);
    const it = x.m.addItem('tin', { ...at }, 0, 'test');
    (x.m as unknown as { grab(i: typeof it): void }).grab(it);
    expect(x.m.beak).toBe(it);
    expect(x.m.sam.radarSees(r)).toBe(false);
    // Nor is one such taken up by a practice: it watches, finds its echo and fires at that.
    x.d.begin('s125', { emit: (ev) => x.m.sam.onEvent(ev as SamEvent) });
    x.until(() => r.state === 'away', ECHO_AFTER_S[1] + GIVE_UP_S, at);
    expect(r.round!.at).toBe('echo');
    expect(x.m.sam.cue()).toBeUndefined();
    x.until(() => r.state !== 'away', r.fig.burnS + 0.5, at);
    expect(x.m.gull.mode).toBe(Mode.Air);
    expect(x.m.beak).toBe(it);
    expect(x.m.sam.stats).toMatchObject({ tracked: 0, echoes: 1, fired: 1, atGull: 0, marked: 0 });
    expect(x.toasts.some((t) => t.includes('a gull that is not there'))).toBe(true);
  }, 120_000);

  it('a gull that gets behind the hill with the round in the air is lost to it: the round flies on and bursts on what it meets', () => {
    const x = play(7);
    const r0 = x.d.run('s125');
    const at = beam(r0, 250, 230, 14);
    const r = practiceAt(x, 's125', at);
    expect(x.m.sam.radarSees(r)).toBe(true);
    x.until(() => r.state === 'away', NOTICE_S + GIVE_UP_S, at);
    const hid = hidden(x.m.world, r);
    let lastClear = true;
    x.until(
      () => r.state !== 'away',
      r.fig.burnS + 0.5,
      () => {
        // (Every step of its way was clear until the one it burst in.)
        const R = r.round;
        if (R) lastClear = !x.m.world.raycast(R.prev, R.pos);
        return hid;
      },
    );
    expect(lastClear).toBe(true);
    x.step(hid);
    expect(x.m.sam.stats).toMatchObject({ fired: 1, atGull: 1, marked: 0, unguided: 1 });
    expect(x.m.sam.stats.near + x.m.sam.stats.wide).toBe(1);
    const burst = x.events.find((e) => e.what === 'burst')!;
    expect(['solid', 'sky']).toContain(burst.on);
    expect(x.m.gull.mode).toBe(Mode.Air);
    expect(x.m.alert.log).toHaveLength(0);
    expect(x.toasts.some((t) => t.includes('lost you'))).toBe(true);
  }, 120_000);

  it('no round is armed at the launcher, and a gull on its feet is never touched', () => {
    expect(ARM_M).toBeGreaterThan(20);
    const x = play(8);
    const r0 = x.d.run('s125');
    const at = beam(r0, 105, 180, 12);
    const r = practiceAt(x, 's125', at);
    x.until(() => r.state === 'away', NOTICE_S + GIVE_UP_S, at);
    // On its feet from the moment the round leaves: put down where it was, and held there.
    const g = x.m.gull;
    const feet = () => {
      g.pos = { ...at };
      g.vel = v3();
      if (g.mode !== Mode.Ground) g.setMode(Mode.Ground);
    };
    let nearest = Infinity;
    while (r.state === 'away') {
      feet();
      const R = r.round;
      x.m.step(DT, NO_CONTROLS);
      feet();
      if (R) nearest = Math.min(nearest, Math.hypot(R.pos.e - at.e, R.pos.n - at.n, R.pos.h - at.h));
    }
    expect(x.m.sam.stats.marked).toBe(0);
    expect(g.mode).toBe(Mode.Ground);
    expect(x.m.alert.log).toHaveLength(0);
    expect(nearest).toBeGreaterThan(0);
  }, 120_000);

  it('one thing at a time: no aircraft’s pass begins while a battery is at it, and no practice under an aircraft’s warning', () => {
    const jets = new Jets();
    const x = play(9, jets);
    const r0 = x.d.run('s125');
    const at = beam(r0, 105, 180, 12);
    const r = practiceAt(x, 's125', at);
    x.until(() => r.state === 'tracking', NOTICE_S + 1, at);
    expect(x.m.sam.busy()).toBe(true);
    expect(x.m.jets.allowed()).toBe(false);
    expect(x.m.helis.allowed()).toBe(false);
    jets.nextAt = jets.clock;
    for (let i = 0; i < 30; i++) x.step(at);
    expect(jets.flight).toBeUndefined();
    // The battery stood down (the gull gone low), the pass comes; and under its warning no practice finds a target.
    const low = v3(at.e, at.n, r.eye.h + 180 * Math.tan(rad(1.5)));
    x.until(() => r.state === 'rest', 30, low);
    expect(x.m.sam.busy()).toBe(false);
    jets.nextAt = jets.clock;
    x.until(() => !!jets.flight, 5, low);
    x.until(() => !!x.m.jets.cue(), 20, low);
    // (The mission tells the driver at the head of each step: the next step's.)
    x.step(low);
    expect(x.m.sam.allowed()).toBe(false);
    expect(x.d.allowed).toBe(false);
  }, 120_000);
});

describe('the batteries’ practice rounds: the files’ own ground', () => {
  it('Files 1 and 3 play beyond the park battery’s reach, and File 4’s roof is under its clutter', () => {
    const w = withBatteries(realTown());
    const r = new SamPractice(ground).run('s125');
    const fig = SAM_FIGURES.s125;
    const far = (p: { e: number; n: number }) => Math.hypot(p.e - r.eye.e, p.n - r.eye.n);
    expect(far(M1.nest)).toBeGreaterThan(fig.reach + 100);
    expect(far({ e: (M3.float.eMin + M3.float.eMax) / 2, n: (M3.float.nMin + M3.float.nMax) / 2 })).toBeGreaterThan(fig.reach + 20);
    expect(far(M3.nest)).toBeGreaterThan(fig.reach + 20);
    // File 4's hotel roof is inside its reach: a gull on it, or within 5 m over it, is under the radar's three degrees,
    // and so is one at S-197's berth. One that flies high over Sandquay may be tracked, as anywhere on the river.
    const roof = far(M4.roof);
    expect(roof).toBeLessThan(fig.reach);
    const line = r.eye.h + roof * Math.tan(fig.clutter);
    expect(line - w.cellTop(M4.roof.e, M4.roof.n)).toBeGreaterThan(5);
    // The hill's site holds nothing below its own radar, which stands 160 m over the harbour.
    const hill = new SamPractice(ground).run('s75');
    expect(hill.eye.h).toBeGreaterThan(150);
    expect(Math.hypot(hill.eye.e - M1.nest.e, hill.eye.n - M1.nest.n)).toBeGreaterThan(SAM_FIGURES.s75.reach + 100);
  });
});

describe('the batteries’ practice rounds: the practice round on its rail', () => {
  it('is flown to and stood on, and a gull sitting on the launcher puts the practice off', () => {
    const x = play(12);
    const r = x.d.run('s125');
    const a = x.d.rail(r, 0);
    const f = 0.32;
    const spot = { e: a.tail.e + (a.nose.e - a.tail.e) * f, n: a.tail.n + (a.nose.n - a.tail.n) * f, h: a.tail.h + (a.nose.h - a.tail.h) * f };
    const g = x.m.gull;
    const from = v3(spot.e + 50, spot.n + 40, spot.h + 25);
    g.spawn(from, Math.atan2(spot.e - from.e, spot.n - from.n), -0.05);
    g.setMode(Mode.Air);
    g.launched = true;
    g.flight = 'steady';
    g.flyDir = g.lookDir();
    g.airSpeed = 12;
    const p = new Pilot(x.m);
    expect(p.flyTo({ e: spot.e, n: spot.n, h: spot.h + 8 }, 14, 60), `at ${g.pos.e.toFixed(0)}, ${g.pos.n.toFixed(0)}, ${g.pos.h.toFixed(0)}`).toBe(true);
    for (let i = 0; i < 20 * 60 && g.mode !== Mode.Ground; i++) {
      p.lookAt({ e: spot.e, n: spot.n, h: spot.h }, false);
      p.step(g.mode === Mode.Air ? { land: true } : {});
    }
    expect(g.mode, `at ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)}`).toBe(Mode.Ground);
    expect(Math.hypot(g.pos.e - spot.e, g.pos.n - spot.n)).toBeLessThan(2.5);
    expect(g.pos.h).toBeGreaterThan(spot.h - 1.2);
    // Sitting there: the launcher is fouled, and a practice opened now takes up nothing and fires at nothing.
    for (let i = 0; i < 60; i++) x.step();
    expect(r.fouled).toBe(true);
    x.until(() => x.m.sam.allowed(), SAM_QUIET_S.free! + 2);
    x.d.begin('s125', { emit: (ev) => x.m.sam.onEvent(ev as SamEvent) });
    const took = x.until(() => r.state === 'stow', FOULED_S + 1);
    expect(took).toBeGreaterThanOrEqual(FOULED_S - 0.05);
    expect(x.events.filter((e) => e.what === 'standDown').map((e) => e.why)).toEqual(['fouled']);
    expect(x.events.some((e) => e.what === 'fire')).toBe(false);
    expect(x.toasts.some((t) => t.includes('a gull is sitting on the launcher'))).toBe(true);
    expect(g.mode).toBe(Mode.Ground);
  }, 120_000);
});

describe('the batteries’ practice rounds: the echoes are over open air', () => {
  it('on a dozen seeds a site no gull is near fires at its echo and the round meets nothing on its way', () => {
    for (const id of ['s125', 's75'] as SamSiteId[]) {
      for (let seed = 1; seed <= 6; seed++) {
        const x = play(100 + seed);
        const far = v3(900, 1500, 60);
        x.until(() => x.m.sam.allowed(), SAM_QUIET_S.free! + 2, far);
        const r = x.d.begin(id, { emit: (ev) => x.m.sam.onEvent(ev as SamEvent) })!;
        x.until(() => r.state === 'away', ECHO_AFTER_S[1] + GIVE_UP_S, far);
        const echo = { ...r.echo! };
        x.until(() => r.state !== 'away', r.fig.burnS + 0.5, far);
        const burst = x.events.find((e) => e.what === 'burst')!;
        expect(burst.on, `${id} seed ${seed}: at ${burst.at.e.toFixed(0)}, ${burst.at.n.toFixed(0)}, ${burst.at.h.toFixed(0)}`).toBe('sky');
        expect(Math.hypot(burst.at.e - echo.e, burst.at.n - echo.n, burst.at.h - echo.h)).toBeLessThanOrEqual(ECHO_BURST_M + 1e-6);
        expect(x.events.filter((e) => e.what === 'standDown')).toHaveLength(0);
        // Well over everything under it, and in the play area.
        expect(echo.h - Math.max(x.m.world.cellTop(echo.e, echo.n), x.m.world.waterLevel)).toBeGreaterThan(20);
        expect(x.m.world.inPlay(echo.e, echo.n)).toBe(true);
      }
    }
  }, 240_000);
});
