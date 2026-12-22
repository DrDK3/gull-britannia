/**
 * The batteries wake as a gull goes by (agent launchers; the owner, 22 December 2026: "I want SAM modules to come to
 * life as the gull passes - with random test firing"). The driver (src/gull/game/samPractice.ts) keeps each site
 * asleep, waking, awake or resting and lays every launcher; the mission (samPlay.ts) says where the radar holds the
 * gull, which launchers wait, and where each launcher may be laid without its rails meeting anything drawn.
 *
 * Held here: a site wakes for a gull held WAKE_NOTICE_S and not for a glimpse, nor for one on its feet, behind the
 * hill, under its three degrees or beyond WAKE_M; every launcher lays on the gull a beat behind it, inside its stops,
 * each from its own start; the guidance radar's aerial follows; a launcher waits for a gull in its revetment and keeps
 * to its free lays; back at rest one by one, every solid where the bake had it; every launcher's solids lie along its
 * rail at rest and laid; no launcher's sweep meets anything drawn on the real town through a whole turn of a gull
 * round either site; the draw for a practice by seed and file, never within WAKE_GAP_S nor before the reload; the
 * files that wake; a waking that only follows cries no wolf; a practice by waking runs as a scheduled one; and a
 * missile's nose at full lift stays under the aircraft.
 */
import { describe, expect, it } from 'vitest';
import { BATTERY_SITES, batteryList, launcherMissiles, railAxis, siteLaunchers } from '../../src/gull/game/battery';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { HELI_STATIONS, HOVER_CLEAR } from '../../src/gull/game/helicopters';
import { PASS_H, RIVER_PATH } from '../../src/gull/game/jets';
import type { MoverContext, MoverEvent } from '../../src/gull/game/movers';
import { FREE_BINS, SamPlay } from '../../src/gull/game/samPlay';
import {
  ALIGN_RAD,
  KLAXON_GAP_S,
  NOTICE_S,
  RELOAD_S,
  SAM_POLICY,
  SAM_QUIET_S,
  SLEEP_AFTER_S,
  SamPractice,
  TRACK_S,
  WAKE_DELAY_S,
  WAKE_FILES,
  WAKE_FIRE,
  WAKE_GAP_S,
  WAKE_LAG_S,
  WAKE_M,
  WAKE_NOTICE_S,
  WAKE_WINDOW_S,
  type FreeTable,
  type SamEvent,
  type SamLay,
  type SamRun,
  type SamSiteId,
} from '../../src/gull/game/samPractice';
import { listSolids } from '../../src/gull/game/scenery';
import { line } from '../../src/gull/game/story';
import { v3, type V3, type World } from '../../src/gull/game/world';
import { realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';

const DT = 1 / 60;
const ground = realTownData().groundAt;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** A point `far` m from a site's radar on a bearing (deg), `el` degrees over its horizon. */
function beam(r: SamRun, bearing: number, far: number, el: number): V3 {
  return v3(r.eye.e + Math.sin(rad(bearing)) * far, r.eye.n + Math.cos(rad(bearing)) * far, r.eye.h + far * Math.tan(rad(el)));
}

/** A driver by itself, following, a clock, and what it says. */
function alone(file = 'free', seed = 7) {
  const d = new SamPractice(ground);
  d.reset(file, seed);
  d.following = true;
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
  const said = (what: SamEvent['what']) => events.filter((e) => e.what === what);
  return { d, events, ctx, step, said, t: () => t };
}

const atRest = (l: SamLay) => l.traverse === l.rest.traverse && l.elevation === l.rest.elevation;

describe('a battery wakes and sleeps: the driver', () => {
  for (const id of ['s125', 's75'] as SamSiteId[]) {
    it(`${id}: wakes for a gull held, not for a glimpse; every launcher lays on it in its own time; back to rest one by one`, () => {
      const x = alone('free', 3);
      const r = x.d.run(id);
      const at = beam(r, id === 's125' ? 100 : 140, WAKE_M[id] * 0.6, 14);
      // A glimpse: under WAKE_NOTICE_S, then gone.
      x.step(Math.round((WAKE_NOTICE_S - 0.2) / DT), () => (r.seen = { ...at }));
      expect(r.wake).toBe('waking');
      x.step(2, () => (r.seen = undefined));
      expect(r.wake).toBe('asleep');
      expect(x.said('wake')).toHaveLength(0);
      expect(r.lays.every(atRest)).toBe(true);
      // Held: awake after WAKE_NOTICE_S, with the klaxon (it has slept since the file began).
      const started = new Map<number, number>();
      let woke = -1;
      let highest = 0;
      for (let i = 0; i < 12 / DT; i++) {
        x.step(1, () => (r.seen = { ...at }));
        if (woke < 0 && r.wake === 'awake') woke = x.t();
        for (const l of r.lays) {
          if (!started.has(l.index) && !atRest(l)) started.set(l.index, x.t());
          highest = Math.max(highest, l.elevation - l.stops[1]);
          expect(l.elevation).toBeGreaterThanOrEqual(l.stops[0] - 1e-9);
        }
      }
      expect(woke).toBeGreaterThanOrEqual(WAKE_NOTICE_S - 0.25);
      const wake = x.said('wake');
      expect(wake).toHaveLength(1);
      expect(wake[0]!.klaxon).toBe(true);
      expect(highest).toBeLessThanOrEqual(1e-9);
      // Each launcher from its own start (none before the waking, all within WAKE_DELAY_S of it, not all at once).
      expect(started.size).toBe(r.lays.length);
      const starts = [...started.values()].map((s) => s - woke);
      for (const s of starts) {
        expect(s).toBeGreaterThanOrEqual(WAKE_DELAY_S[0] - DT - 1e-9);
        expect(s).toBeLessThanOrEqual(WAKE_DELAY_S[1] + 2 * DT);
      }
      expect(Math.max(...starts) - Math.min(...starts)).toBeGreaterThan(0.2);
      // Every launcher laid on the gull, inside its stops.
      for (const l of r.lays) {
        const to = x.d.layFor(r, at, l);
        expect(turn(l.traverse, to.traverse), l.piece.id).toBeLessThanOrEqual(ALIGN_RAD + 1e-6);
        expect(Math.abs(l.elevation - to.elevation), l.piece.id).toBeLessThanOrEqual(ALIGN_RAD + 1e-6);
      }
      // The aerial on the gull.
      expect(turn(r.aerial.bearing, Math.atan2(at.e - r.eye.e, at.n - r.eye.n))).toBeLessThan(1e-6);
      expect(r.aerial.nod).toBeCloseTo(rad(14), 3);
      // Gone: it holds, then goes back to rest after SLEEP_AFTER_S, one launcher after another.
      const home = new Map<number, number>();
      let stood = -1;
      for (let i = 0; i < 40 / DT && r.wake !== 'asleep'; i++) {
        x.step(1, () => (r.seen = undefined));
        if (stood < 0 && r.wake === 'resting') stood = x.t();
        for (const l of r.lays) if (!home.has(l.index) && atRest(l)) home.set(l.index, x.t());
      }
      expect(stood - woke).toBeGreaterThanOrEqual(12 - WAKE_NOTICE_S + SLEEP_AFTER_S - 1);
      expect(r.wake).toBe('asleep');
      expect(x.said('stand')).toHaveLength(1);
      expect(x.said('sleep')).toHaveLength(1);
      expect(r.aerial.bearing).toBe(r.aerial.rest);
      const times = [...home.values()].sort((a, b) => a - b);
      for (let i = 1; i < times.length; i++) expect(times[i]! - times[i - 1]!, 'one by one').toBeGreaterThan(0.1);
      // Every solid where the bake had it: as a fresh driver's, at rest.
      const fresh = new SamPractice(ground).run(id);
      r.lays.forEach((l, i) => {
        l.rails.forEach((m, k) => {
          const a = m.solids();
          const b = fresh.lays[i]!.rails[k]!.solids();
          expect(a.length).toBe(b.length);
          a.forEach((s, j) => {
            expect(Math.abs(s.e - b[j]!.e) + Math.abs(s.n - b[j]!.n) + Math.abs(s.h0 - b[j]!.h0) + Math.abs(s.h1 - b[j]!.h1), m.id).toBeLessThan(1e-9);
          });
        });
      });
      // No practice: the driver by itself is not allowed one.
      expect(x.said('window')).toHaveLength(0);
    });
  }

  it('lays each launcher where the gull was its own lag ago, a beat behind a gull that keeps moving', () => {
    const x = alone('free', 5);
    const r = x.d.run('s125');
    const c = { e: r.eye.e, n: r.eye.n };
    const w = 0.12;
    const pos = (t: number) => v3(c.e + Math.sin(1.2 + w * t) * 220, c.n + Math.cos(1.2 + w * t) * 220, r.eye.h + 220 * Math.tan(rad(16)));
    let worst = 0;
    const lags = new Set<number>();
    x.step(Math.round(14 / DT), () => (r.seen = pos(x.t())));
    for (let i = 0; i < 6 / DT; i++) {
      x.step(1, () => (r.seen = pos(x.t())));
      for (const l of r.lays) {
        lags.add(Math.round(l.lag * 1000));
        const want = x.d.layFor(r, pos(x.t() - DT - l.lag), l);
        worst = Math.max(worst, turn(l.traverse, want.traverse));
        expect(l.lag).toBeGreaterThanOrEqual(WAKE_LAG_S[0]);
        expect(l.lag).toBeLessThanOrEqual(WAKE_LAG_S[1]);
      }
    }
    // Within a step's way of where it was told (the trail is kept a step at a time) and its alignment.
    expect(worst).toBeLessThan(w * 2 * DT + ALIGN_RAD + 0.01);
    expect(lags.size).toBe(r.lays.length);
  });

  it('a launcher waits for a gull standing in its revetment, and keeps to its free lays: the other way round, or stays', () => {
    const x = alone('free', 6);
    const r = x.d.run('s125');
    const l = r.lays[1]!;
    l.waits = true;
    const at = beam(r, 100, 200, 14);
    x.step(Math.round(10 / DT), () => (r.seen = { ...at }));
    expect(r.wake).toBe('awake');
    expect(atRest(l)).toBe(true);
    expect(r.lays.filter((q) => !atRest(q)).length).toBe(r.lays.length - 1);
    // A table with the short way round fouled: it goes the long way.
    const y = alone('free', 6);
    const q = y.d.run('s125');
    const lay = q.lays[2]!;
    const to = y.d.layFor(q, at, lay);
    const short = Math.atan2(Math.sin(to.traverse - lay.traverse), Math.cos(to.traverse - lay.traverse));
    const table = (foul: (bearing: number) => boolean): FreeTable => {
      const lifts = SamPlay.freeLifts(lay);
      const ok = new Uint8Array(FREE_BINS * lifts.length);
      for (let t = 0; t < FREE_BINS; t++) for (let e = 0; e < lifts.length; e++) ok[t * lifts.length + e] = foul((t * 2 * Math.PI) / FREE_BINS) ? 0 : 1;
      return { bins: FREE_BINS, lifts, ok };
    };
    const mid = lay.traverse + short / 2;
    lay.free = table((b) => turn(b, mid) < rad(15));
    const start = lay.traverse;
    y.step(30, () => (q.seen = { ...at }));
    y.step(Math.round(2 / DT), () => (q.seen = { ...at }));
    const went = Math.atan2(Math.sin(lay.traverse - start), Math.cos(lay.traverse - start));
    expect(Math.sign(went)).toBe(-Math.sign(short));
    // Both ways fouled: it does not go round at all.
    const z = alone('free', 6);
    const p = z.d.run('s125');
    const lz = p.lays[2]!;
    lz.free = table((b) => turn(b, lz.traverse + short / 2) < rad(15) || turn(b, lz.traverse - Math.PI + short / 2) < rad(15));
    const t0 = lz.traverse;
    z.step(Math.round(12 / DT), () => (p.seen = { ...at }));
    expect(turn(lz.traverse, t0)).toBeLessThan(rad(20));
  });

  it('draws whether a waking is a practice by the seed: about one in two in free flight, one in four in Files 1, 3 and 4, never elsewhere', () => {
    const rate = (file: string) => {
      let wakes = 0;
      let practices = 0;
      for (let seed = 1; seed <= 160; seed++) {
        const x = alone(file, seed);
        x.d.allowed = true;
        const r = x.d.run('s125');
        const at = beam(r, 100, 200, 14);
        x.step(Math.round(1 / DT), () => (r.seen = { ...at }));
        const w = x.said('wake');
        if (w[0]?.klaxon) wakes++;
        if (w[0]?.byWake) {
          practices++;
          // It is begun at once, and runs as a scheduled practice does (it will track the held gull).
          expect(x.said('window')[0]!.byWake).toBe(true);
          expect(r.state).toBe('watch');
        }
      }
      return practices / wakes;
    };
    expect(rate('free')).toBeGreaterThan(0.4);
    expect(rate('free')).toBeLessThan(0.6);
    for (const f of ['m1', 'm3', 'm4']) {
      expect(rate(f)).toBeGreaterThan(0.15);
      expect(rate(f)).toBeLessThan(0.35);
    }
    for (const f of ['m2', 'm7', 'm8']) expect(rate(f), f).toBe(0);
    // The same seed, the same draw.
    const a = alone('free', 9);
    const b = alone('free', 9);
    for (const x of [a, b]) {
      x.d.allowed = true;
      const r = x.d.run('s125');
      x.step(Math.round(1 / DT), () => (r.seen = beam(r, 100, 200, 14)));
    }
    expect(a.events.map((e) => `${e.what}:${e.byWake}`)).toEqual(b.events.map((e) => `${e.what}:${e.byWake}`));
  });

  it('never a practice by waking within WAKE_GAP_S of the last, nor while the rail is empty, nor past a file’s count', () => {
    const x = alone('free', 2);
    x.d.allowed = true;
    x.d.wakeFire = 1;
    const r = x.d.run('s125');
    const at = beam(r, 100, 200, 14);
    const pass = () => {
      // Seen for two seconds, then gone until it sleeps, then a sleep long enough for the klaxon.
      x.step(Math.round(2 / DT), () => {
        r.seen = { ...at };
        r.target = undefined;
      });
      x.step(Math.round((WAKE_WINDOW_S + SLEEP_AFTER_S + 12) / DT), () => {
        r.seen = undefined;
        r.target = undefined;
      });
      expect(r.wake).toBe('asleep');
      x.step(Math.round((KLAXON_GAP_S + 1) / DT), () => (r.seen = undefined));
    };
    pass();
    expect(x.d.stats.byWake).toBe(1);
    // Its practice saw no target, lapsed, and never fired at an echo.
    expect(x.said('lapse')).toHaveLength(1);
    expect(x.d.stats.echoes).toBe(0);
    expect(x.t() - r.openedAt).toBeLessThan(WAKE_GAP_S);
    pass();
    expect(x.said('wake').filter((e) => e.klaxon)).toHaveLength(2);
    expect(x.d.stats.byWake).toBe(1);
    expect(x.t() - r.openedAt).toBeGreaterThanOrEqual(WAKE_GAP_S);
    pass();
    expect(x.d.stats.byWake).toBe(2);
    // The rail empty: no practice.
    r.state = 'empty';
    r.onRail = false;
    r.t = 0;
    r.openedAt = -Infinity;
    pass();
    expect(x.d.stats.byWake).toBe(2);
    expect(RELOAD_S).toBeGreaterThan(WAKE_GAP_S);
    // A file's count: File 1's two, whatever opened them.
    const y = alone('m1', 4);
    y.d.allowed = true;
    y.d.wakeFire = 1;
    y.d.stats.windows = SAM_POLICY.m1!.most;
    const q = y.d.run('s125');
    y.step(Math.round(1 / DT), () => (q.seen = beam(q, 100, 200, 14)));
    expect(y.said('wake')[0]!.klaxon).toBe(true);
    expect(y.d.stats.byWake).toBe(0);
  });

  it('wakes in every file but File 5 (before breakfast) and File 6 (after dark); fires as it wakes only in the practices’ files', () => {
    for (const f of ['free', 'm1', 'm2', 'm3', 'm4', 'm7', 'm8']) expect(WAKE_FILES.has(f), f).toBe(true);
    for (const f of ['m5', 'm6']) expect(WAKE_FILES.has(f), f).toBe(false);
    for (const f of Object.keys(WAKE_FIRE)) {
      expect(SAM_POLICY[f], f).toBeDefined();
      expect(WAKE_FILES.has(f)).toBe(true);
    }
  });
});

/** The real town with the batteries' fixed solids in it (the bake lists them; before a bake, from the plan). */
function withBatteries(w: World): World {
  if (!realScenery().some((l) => l.kind === 'battery')) w.addScenery(listSolids(batteryList(ground)));
  return w;
}

/** Free flight on the real town with the batteries, nobody else about; a step holds the gull flying at a point. */
function play(seed = 3) {
  const w = withBatteries(realTown());
  const d = new SamPractice(ground);
  w.movers.add(d);
  d.reset('free', seed);
  const m = new FreeFlight(w, undefined, seed).init();
  m.start();
  const events: SamEvent[] = [];
  const on = m.sam.onEvent.bind(m.sam);
  m.sam.onEvent = (ev) => {
    events.push(ev);
    on(ev);
  };
  const said: string[] = [];
  const sounds: { name: string; gain?: number; rate?: number }[] = [];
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
      if (ev.type === 'sfx') sounds.push({ name: ev.name, gain: ev.gain, rate: ev.rate });
    }
  };
  const run = (s: number, hold?: V3 | (() => V3)) => {
    for (let i = 0; i < s / DT; i++) step(typeof hold === 'function' ? hold() : hold);
  };
  return { w, m, d, events, said, sounds, step, run };
}

describe('a battery wakes and sleeps: on the real town', () => {
  it('wakes for a flying gull its radar holds, and not for one on its feet, behind the hill, under its three degrees or beyond its range', () => {
    const x = play(3);
    const r = x.d.run('s125');
    const held = (p: V3) => {
      x.run(2, p);
      return r.wake;
    };
    // Beyond WAKE_M, within the radar's reach: not woken.
    expect(held(beam(r, 105, WAKE_M.s125 + 15, 12))).toBe('asleep');
    // Under its three degrees.
    expect(held(beam(r, 105, 180, 1.5))).toBe('asleep');
    // On its feet, in the open on the park's lawn outside the wire.
    const g = x.m.gull;
    const lawn = { e: r.eye.e - 45, n: r.eye.n + 10 };
    for (let i = 0; i < 2 / DT; i++) {
      g.pos = v3(lawn.e, lawn.n, x.w.footAt(lawn.e, lawn.n) + 0.02);
      g.vel = v3();
      if (g.mode !== Mode.Ground) g.setMode(Mode.Ground);
      x.step();
    }
    expect(r.wake).toBe('asleep');
    // Behind the hill (well over its clutter, but no line to it).
    let hid: V3 | undefined;
    for (const far of [200, 240, 280, 160, 320]) for (let b = 195; b <= 330 && !hid; b += 5) for (const el of [4, 5, 6]) {
      const p = beam(r, b, far, el);
      if (!hid && p.h > x.w.cellTop(p.e, p.n) + 4 && !x.w.lineOfSight(r.eye, p)) hid = p;
    }
    expect(hid).toBeDefined();
    expect(held(hid!)).toBe('asleep');
    // In its beam: awake.
    expect(held(beam(r, 105, 180, 12))).toBe('awake');
    expect(x.events.filter((e) => e.what === 'wake')).toHaveLength(1);
  }, 120_000);

  it('works out every launcher’s free lays on the real town: its pose at rest free, and no launcher’s sweep meets anything drawn through a whole turn of a gull round its site', () => {
    const x = play(4);
    for (const r of x.d.runs) {
      const k = r.site.id;
      for (const l of r.lays) {
        l.free = x.m.sam.freeTable(l);
        expect(x.m.sam.layClear(l, deg(l.rest.traverse), l.rest.elevation), `${l.piece.id} at rest`).toBe(true);
        const free = l.free.ok.reduce((a, b) => a + b, 0) / l.free.ok.length;
        // Most of the sky is open to every launcher (the hill's revetments close it low and the turf behind high).
        expect(free, l.piece.id).toBeGreaterThan(0.7);
      }
      // A gull round the site, twice: at 30 degrees and at 10 over its radar.
      const R = k === 's125' ? 170 : 260;
      for (const el of [30, 10]) {
        let checked = 0;
        let moved = 0;
        const t0 = x.m.elapsed;
        const at = () => {
          const a = 0.16 * (x.m.elapsed - t0);
          return v3(r.eye.e + Math.sin(a) * R, r.eye.n + Math.cos(a) * R, r.eye.h + R * Math.tan(rad(el)));
        };
        for (let i = 0; i < (2 * Math.PI) / 0.16 / DT; i++) {
          x.step(at());
          if (i % 6) continue;
          for (const l of r.lays) {
            if (!atRest(l)) moved++;
            checked++;
            expect(x.m.sam.layClear(l, deg(l.traverse), l.elevation), `${l.piece.id} laid ${deg(l.traverse).toFixed(0)}°, ${deg(l.elevation).toFixed(0)}°`).toBe(true);
          }
        }
        expect(r.wake, `${k} at ${el}°`).toBe('awake');
        expect(moved / checked, `${k} at ${el}°`).toBeGreaterThan(0.8);
      }
    }
  }, 300_000);

  it('every launcher’s solids lie along its rail, at rest and laid on a gull: the gull meets what is drawn', () => {
    const x = play(5);
    const along = (l: SamLay) => {
      l.rails.forEach((m, i) => {
        const a = railAxis(l.piece.at, l.base, l.piece.spec, deg(l.traverse), l.elevation, i);
        const M = l.piece.spec.missile;
        const len = Math.hypot(a.nose.e - a.tail.e, a.nose.n - a.tail.n, a.nose.h - a.tail.h);
        const u = { e: (a.nose.e - a.tail.e) / len, n: (a.nose.n - a.tail.n) / len, h: (a.nose.h - a.tail.h) / len };
        let first = Infinity;
        let last = -Infinity;
        for (const s of m.solids()) {
          const mid = (s.h0 + s.h1) / 2;
          const k = (s.e - a.tail.e) * u.e + (s.n - a.tail.n) * u.n + (mid - a.tail.h) * u.h;
          const off = Math.hypot(s.e - (a.tail.e + u.e * k), s.n - (a.tail.n + u.n * k), mid - (a.tail.h + u.h * k));
          expect(off, `${m.id} at ${k.toFixed(2)} m`).toBeLessThan(0.02);
          first = Math.min(first, k);
          last = Math.max(last, k);
        }
        expect(first).toBeLessThan(0.25);
        expect(last).toBeGreaterThan(M.length - 0.25);
      });
    };
    for (const r of x.d.runs) for (const l of r.lays) along(l);
    // At rest, where the plan draws the missiles.
    for (const r of x.d.runs) for (const l of r.lays) {
      const ms = launcherMissiles(l.piece, l.base);
      const a = railAxis(l.piece.at, l.base, l.piece.spec, l.piece.bearing, rad(l.piece.spec.elevation), 0);
      expect(Math.hypot(a.tail.e - ms[0]!.tail.e, a.tail.n - ms[0]!.tail.n, a.tail.h - ms[0]!.tail.h)).toBeLessThan(1e-9);
    }
    const r = x.d.run('s125');
    x.run(14, beam(r, 60, 220, 35));
    expect(r.wake).toBe('awake');
    expect(r.lays.every((l) => turn(l.traverse, l.rest.traverse) > 0.5 && l.elevation > l.rest.elevation + 0.2)).toBe(true);
    for (const l of r.lays) along(l);
  }, 120_000);

  it('cries no wolf: a site that only follows barks its klaxon once and Mother says it once, with no plate, no siren and no rung', () => {
    const x = play(6);
    // Asleep through the quiet spell, the gull far off.
    x.run(SAM_QUIET_S.free! + 6, v3(900, 1500, 60));
    x.d.wakeFire = 0;
    const r = x.d.run('s125');
    const at = beam(r, 105, 200, 12);
    let cue = false;
    for (let i = 0; i < 12 / DT; i++) {
      x.step(at);
      cue ||= !!x.m.sam.cue();
    }
    expect(r.wake).toBe('awake');
    expect(cue).toBe(false);
    const klaxon = x.sounds.filter((s) => s.name === 'sam_siren');
    expect(klaxon).toHaveLength(2);
    const barks = () => x.sounds.filter((s) => s.name === 'sam_siren' && (s.gain ?? 0) < -5).length;
    for (const s of klaxon) {
      expect(s.gain!).toBeLessThan(-5);
      expect(s.rate!).toBeGreaterThan(1.5);
    }
    expect(x.sounds.some((s) => s.name === 'tank_turret')).toBe(true);
    expect(x.m.alert.log).toHaveLength(0);
    expect(x.d.stats.windows).toBe(0);
    // Mother's notice, as colour, into the quiet radio: once a file.
    for (let i = 0; i < 20 / DT && !x.said.includes(line('sam.follow')); i++) x.step(at);
    expect(x.said).toContain(line('sam.follow'));
    expect(line('sam.follow').length).toBeLessThan(140);
    // Away, asleep, and back: the klaxon again, the notice not.
    x.run(SLEEP_AFTER_S + 20, v3(900, 1500, 60));
    expect(r.wake).toBe('asleep');
    x.run(KLAXON_GAP_S + 2, v3(900, 1500, 60));
    x.run(4, at);
    expect(barks()).toBe(4);
    expect(x.said.filter((s) => s === line('sam.follow'))).toHaveLength(1);
  }, 180_000);

  it('a practice by waking runs as a scheduled one: the siren, the plate, never sooner than TRACK_S, and the round', () => {
    const x = play(7);
    x.run(SAM_QUIET_S.free! + 6, v3(900, 1500, 60));
    x.d.wakeFire = 1;
    const r = x.d.run('s125');
    const at = beam(r, 105, 180, 12);
    let warnedAt = -1;
    let firedAt = -1;
    for (let i = 0; i < 30 / DT && firedAt < 0; i++) {
      x.step(at);
      if (warnedAt < 0 && r.state === 'tracking') warnedAt = x.m.elapsed;
      if (firedAt < 0 && r.state === 'away') firedAt = x.m.elapsed;
    }
    expect(x.events.find((e) => e.what === 'wake')!.byWake).toBe(true);
    expect(x.events.find((e) => e.what === 'window')!.byWake).toBe(true);
    expect(warnedAt).toBeGreaterThan(0);
    expect(firedAt - warnedAt).toBeGreaterThanOrEqual(TRACK_S - 0.05);
    expect(warnedAt).toBeGreaterThan(0);
    expect(x.said).toContain(line('sam.warn'));
    expect(x.said).not.toContain(line('sam.follow'));
    expect(x.sounds.some((s) => s.name === 'sam_siren' && (s.gain ?? 0) > 0)).toBe(true);
    expect(x.m.sam.stats).toMatchObject({ byWake: 1, tracked: 1, fired: 1 });
    expect(NOTICE_S).toBeLessThan(TRACK_S);
  }, 120_000);

  it('every missile’s nose at full lift stays far under the jets’ line and the helicopters’ stations', () => {
    const d = new SamPractice(ground);
    for (const r of d.runs) {
      let top = -Infinity;
      for (const l of r.lays) {
        for (let b = 0; b < 360; b += 10) for (let rail = 0; rail < l.piece.spec.rails; rail++) top = Math.max(top, railAxis(l.piece.at, l.base, l.piece.spec, b, l.stops[1], rail).nose.h);
      }
      // The jets pass at PASS_H over the harbour; their line is a kilometre from the hill and 290 m from the park.
      let nearJets = Infinity;
      for (const p of RIVER_PATH) nearJets = Math.min(nearJets, Math.hypot(p[0] - r.eye.e, p[1] - r.eye.n));
      let nearHeli = Infinity;
      for (const s of Object.values(HELI_STATIONS)) nearHeli = Math.min(nearHeli, Math.hypot(s.e - r.eye.e, s.n - r.eye.n));
      if (r.site.id === 's125') expect(top).toBeLessThan(PASS_H - 25);
      expect(nearJets, r.site.id).toBeGreaterThan(250);
      expect(nearHeli, r.site.id).toBeGreaterThan(250);
      expect(HOVER_CLEAR).toBeGreaterThan(0);
      // (The figures for the report: the highest nose at each site.)
      expect(top).toBeLessThan(r.site.id === 's125' ? 15 : 175);
    }
    expect(BATTERY_SITES.every((s) => siteLaunchers(s).length === s.at.length)).toBe(true);
  });
});
