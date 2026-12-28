/**
 * The courier seaplane (src/gull/game/seaplanes.ts, docs/1967/seaplanes.md; the owner, 28 December 2026: "Please have
 * sea planes taking off, landing and mooring up wihin the game - develop a natural cadene for flights."): the water she
 * uses, measured against everything the real river has in it.
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALERT_TOP } from '../../src/gull/game/alert';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { HELI_STATIONS, Helicopters } from '../../src/gull/game/helicopters';
import { Jets } from '../../src/gull/game/jets';
import { M6, S197_TRACK } from '../../src/gull/game/m6route';
import { DECIDE_A, FLOAT_BUOY, FLOAT_POLICY, FP, LAUNCH_BUOY, RUN_BED, RUN_WATER, SWING_R, Seaplanes, TOUCH_A, nextGap, runToWorld, worldToRun } from '../../src/gull/game/seaplanes';
import { Rng } from '../../src/gull/game/rng';
import { steamerRound, steamerWay } from '../../src/gull/game/steamer';
import { v3 } from '../../src/gull/game/world';
import { data1967, ferryTracks } from '../../src/gull/view/era1967';
import { DT, afloatThings, corners, flyVisit, streamOf, toPiece } from './seaplaneKit';
import { realTown } from './realtown';
import { riverData } from './riverData';

/** Low water springs and the highest any file plays at (m ODN). */
const LOW = -2.42;
const HIGH = 2.45;

describe('the courier seaplane: her water', () => {
  it('every flight of a hundred seeded days is clear of everything, at low water and at high', () => {
    const R = riverData();
    const w = realTown();
    // (Whatever lies within reach of her line, her circuit and her buoy.)
    const things = afloatThings().filter((o) => { const [a, x] = worldToRun(...o.a); return a > -350 && x > -260 && x < 640; });
    const ferries = ferryTracks(data1967(R.data).features!).filter((f) => { const [a, x] = worldToRun(f.e, f.n); return a > -120 && Math.abs(x) < 300; });
    const duke = [...steamerRound(), ...steamerWay()].filter((_, i) => i % 10 === 0);
    const land = (e: number, n: number) => Math.max(w.cellTop(e, n), R.geo.bedElevation(n, e));
    /** The nearest she came to each kind of thing (m), in plan while she is under it or on the water, and over it. */
    const near: Record<string, { d: number; at: string }> = {};
    const note = (k: string, d: number, at: string) => {
      if (!(near[k]?.d <= d)) near[k] = { d, at };
    };
    let steps = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const wl = seed % 2 ? LOW : HIGH;
      const ebb = [0.4, -0.4, 0.15, -0.2][seed % 4]!;
      const wind = [{ e: 0, n: 0 }, { e: 4, n: 2.8 }, { e: -1, n: 3 }][seed % 3]!;
      flyVisit({ seed, ebb, waterLevel: wl, wind, set: (f) => { if (seed % 5 === 0) f.fussy = true; if (seed % 7 === 0) { f.touch -= 100; f.long = true; } } }, (s) => {
        if (steps++ % 20) return;
        const p = s.plane.pose;
        const h = p.h - wl;
        const ph = s.flight!.phase;
        const where = `${ph} (${p.e.toFixed(0)}, ${p.n.toFixed(0)}) h ${h.toFixed(1)} seed ${seed}`;
        const pts = corners(p);
        const air = s.airborne;
        for (const [e, n] of pts) {
          if (Math.abs(e) > 1500 || n < -1560) continue;
          const g = land(e, n);
          if (air) note('ground under her, below (m up)', p.h - 0.7 - Math.max(g, wl), where);
          else {
            note(`water under her wings and floats (m, bed)`, wl - g, where);
          }
        }
        // The nearest dry land to her, at her own height or over it.
        if (steps % 100 === 1) for (let k = 0; k < 16; k++) for (let r = 10; r <= 120; r += 6) {
          const [e, n] = [p.e + Math.sin(k * 0.3927) * r, p.n + Math.cos(k * 0.3927) * r];
          if (n < -1560 || e > 1500) continue;
          if (land(e, n) > (air ? p.h - 3 : wl)) { note(air ? 'land as high as she is, in the air' : 'the bank, on the water', r - 9.1, where); break; }
        }
        for (const o of things) {
          const mid = toPiece([p.e, p.n], o.a, o.b);
          if (mid > 200 + o.r) continue;
          const d = Math.min(...pts.map((q) => toPiece(q, o.a, o.b))) - o.r;
          if (h - 0.7 > o.top + 10) {
            if (d < 12) note('over a thing afloat (m up)', h - 0.7 - o.top, `${where} ${o.what}`);
          } else note('a thing afloat (moored, lying, additions)', d, `${where} ${o.what}`);
        }
        for (const f of ferries) {
          if (Math.hypot(f.e - p.e, f.n - p.n) > 150) continue;
          const [fs, fc] = [(Math.sin(f.heading) * f.length) / 2, (Math.cos(f.heading) * f.length) / 2];
          note('a ferry on her track', Math.min(...pts.map((q) => toPiece(q, [f.e - fs, f.n - fc], [f.e + fs, f.n + fc]))) - f.beam / 2, where + f.id);
        }
        for (const q of duke) note('the Duke of Devonshire’s round', Math.hypot(q.e - p.e, q.n - p.n) - 26, where);
        for (const [id, q] of Object.entries(HELI_STATIONS)) if (!air) note(`helicopter station ${id}, on the water`, Math.hypot(q.e - p.e, q.n - p.n) - 9.1, where);
        if (!air) note('the Dorothy May’s buoy of File 6, on the water', Math.hypot(M6.dorothy.e - p.e, M6.dorothy.n - p.n) - 9.1, where);
      });
    }
    // The buoys themselves, which are there in every file.
    for (const b of [FLOAT_BUOY, LAUNCH_BUOY]) {
      for (let t = 0; t < S197_TRACK.length; t += 2) {
        const q = S197_TRACK.at(t);
        note('S-197’s way, from the buoys', Math.hypot(q.e - b.e, q.n - b.n), `${q.e.toFixed(0)},${q.n.toFixed(0)}`);
      }
      note('bed under the buoys at low water', LOW - R.geo.bedElevation(b.n, b.e), '');
      expect(w.inPlay(b.e, b.n)).toBe(true);
    }
    let bed = -99;
    for (let a = RUN_WATER.a0 - 130; a <= RUN_WATER.a1; a += 5) for (let x = -12; x <= 12; x += 4) bed = Math.max(bed, land(...runToWorld(a, x)));
    if (process.env.FLOATS_OUT) writeFileSync(process.env.FLOATS_OUT, JSON.stringify({ near, bed, swing: SWING_R, FLOAT_BUOY, LAUNCH_BUOY }, null, 1));
    expect(bed).toBeLessThanOrEqual(RUN_BED);
    const least: Record<string, number> = {
      'land as high as she is, in the air': 50, 'the bank, on the water': 35, 'a thing afloat (moored, lying, additions)': 15,
      'a ferry on her track': 60, 'the Duke of Devonshire’s round': 200, 'water under her wings and floats (m, bed)': 5,
      'helicopter station castle, on the water': 100, 'helicopter station embankment, on the water': 100, 'helicopter station kingswear, on the water': 100, 'helicopter station sandquay, on the water': 100,
      'the Dorothy May’s buoy of File 6, on the water': 80, 'S-197’s way, from the buoys': 25, 'bed under the buoys at low water': 5, 'ground under her, below (m up)': -0.75,
    };
    for (const [k, d] of Object.entries(least)) expect(near[k]!.d, `${k}: ${near[k]!.at}`).toBeGreaterThan(d);
    // Whatever lies under her path in the air she passes over by the height of a house.
    if (near['over a thing afloat (m up)']) expect(near['over a thing afloat (m up)'].d).toBeGreaterThan(12);
  }, 300_000);
});

describe('the courier seaplane: a visit', () => {
  it('goes through its phases in order, at a floatplane’s speeds, without a jump in place, height or heading', () => {
    for (const [seed, ebb] of [[3, 0.35], [4, -0.35], [5, 0.02]] as const) {
      const phases: string[] = [];
      let last: { e: number; n: number; h: number; heading: number } | undefined;
      let [worst, turn, sink] = [0, 0, 0];
      const { events, seconds } = flyVisit({ seed, ebb, set: (f) => (f.fussy = false) }, (s) => {
        const f = s.flight!;
        if (phases[phases.length - 1] !== f.phase) phases.push(f.phase);
        const p = s.plane.pose;
        if (last) {
          worst = Math.max(worst, Math.abs(Math.hypot(p.e - last.e, p.n - last.n) - f.v * DT));
          const d = p.heading - last.heading;
          turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / DT);
          if (f.phase === 'in' && f.s - f.aim < 40) sink = Math.max(sink, (last.h - p.h) / DT);
        }
        last = { e: p.e, n: p.n, h: p.h, heading: p.heading };
        expect(s.hull.active, f.phase).toBe(!s.airborne);
      });
      expect(phases, `seed ${seed}`).toEqual(['in', 'runoff', 'taxi', 'moored', 'slip', 'taxiout', 'runup', 'run', 'climb']);
      expect(events.map((e) => e.what)).toEqual(['warn', 'touch', 'moored', 'slip', 'runup', 'run', 'unstick', 'gone']);
      expect(worst, 'a jump (m in a step, over her way)').toBeLessThan(0.35);
      expect(turn, 'rad/s').toBeLessThan(0.45);
      expect(sink, 'over the last 40 m to the touch (m/s)').toBeLessThan(0.6);
      expect(seconds).toBeGreaterThan(400);
      expect(seconds).toBeLessThan(760);
    }
  }, 120_000);

  it('the launch comes to her side and goes home, and never goes through her', () => {
    for (const [seed, ebb] of [[3, 0.35], [4, -0.35], [8, 0.35], [9, -0.35]] as const) {
      const seen = new Set<string>();
      let least = Infinity;
      let where = '';
      let was = 0;
      let spin = 0;
      flyVisit({ seed, ebb }, (s, t) => {
        seen.add(s.launchPhase);
        if (Math.round(t * 60) % 6 || s.airborne) return;
        const [p, q] = [s.plane.pose, s.launch.pose];
        if (was) spin = Math.max(spin, Math.abs(Math.atan2(Math.sin(q.heading - was), Math.cos(q.heading - was))) / 0.1);
        was = q.heading;
        // The launch's corners in her frame, against her floats, her propeller and her tail's reach.
        for (const x of [-1.1, 0, 1.1]) for (const z of [-3.5, -1.7, 0, 1.7, 3.5]) {
          const [sq, cq, sp, cp] = [Math.sin(q.heading), Math.cos(q.heading), Math.sin(p.heading), Math.cos(p.heading)];
          const [e, n] = [q.e + x * cq - z * sq - p.e, q.n - x * sq - z * cq - p.n];
          const [px, pz] = [e * cp - n * sp, -(e * sp + n * cp)];
          const fx = Math.abs(Math.abs(px) - FP.float.x) - FP.float.half;
          const d = Math.max(fx, FP.float.z0 - pz, pz - FP.float.z1);
          const inside = Math.abs(px) < FP.float.x && pz > FP.float.z0 && pz < FP.float.z1 ? -1 : d;
          if (inside < least) [least, where] = [inside, `${s.launchPhase} (${px.toFixed(1)}, ${pz.toFixed(1)}) seed ${seed}`];
        }
      });
      expect([...seen], `seed ${seed}`).toEqual(['lying', 'out', 'alongside', 'back']);
      expect(least, where).toBeGreaterThan(0.05);
      expect(spin, 'the launch turning (rad/s)').toBeLessThan(0.9);
    }
  }, 120_000);

  it('goes round once for a gull sitting in the run, and the second time lands past it', () => {
    const [e, n] = runToWorld(TOUCH_A - 60, 0);
    const { events, s } = flyVisit({ seed: 11, set: (f) => (f.fussy = false), gull: (x) => (x.flight!.phase === 'in' || x.flight!.phase === 'round' ? { pos: { e, n, h: 1.2 }, onFoot: false, afloat: true } : undefined) });
    expect(events.filter((x) => x.what === 'round')).toHaveLength(1);
    expect(events.find((x) => x.what === 'round')).toMatchObject({ why: 'gull' });
    expect(events.filter((x) => x.what === 'long')).toHaveLength(1);
    expect(events.filter((x) => x.what === 'touch')).toHaveLength(1);
    expect(events.filter((x) => x.what === 'strike')).toHaveLength(0);
    expect(s.log[0]).toMatchObject({ rounds: 1, long: true });
    expect(DECIDE_A - TOUCH_A).toBeGreaterThan(600);
  });
});

describe('the courier seaplane: the cadence', () => {
  it('no two gaps running are alike, over a hundred days; morning and evening are busier than dinner', () => {
    const all: number[] = [];
    const by: Record<string, number[]> = { morning: [], dinner: [], evening: [] };
    let flights = 0;
    for (let day = 1; day <= 100; day++) {
      const rng = new Rng(day * 7919);
      let t = 6 * 3600 + rng.range(60, 900);
      let last: number | undefined;
      while (t < 21 * 3600) {
        flights++;
        t += 560;
        const gap = nextGap(rng, t / 3600, last);
        if (last !== undefined) expect(Math.abs(gap / last - 1)).toBeGreaterThanOrEqual(0.2 - 1e-9);
        const h = t / 3600;
        if (h > 7.5 && h < 10) by.morning!.push(gap);
        if (h > 12 && h < 13.2) by.dinner!.push(gap);
        if (h > 17 && h < 19.5) by.evening!.push(gap);
        all.push(gap);
        last = gap;
        t += gap;
      }
    }
    const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
    expect(Math.min(...all)).toBeGreaterThanOrEqual(50);
    expect(Math.max(...all)).toBeLessThanOrEqual(1600);
    expect(mid(all)).toBeGreaterThan(150);
    expect(mid(all)).toBeLessThan(330);
    expect(mid(by.dinner!)).toBeGreaterThan(1.5 * mid(by.morning!));
    expect(mid(by.dinner!)).toBeGreaterThan(1.4 * mid(by.evening!));
    figures('day', { flights: flights / 100, least: Math.min(...all), tenth: [...all].sort((x, y) => x - y)[Math.floor(all.length / 10)], middle: mid(all), ninety: [...all].sort((x, y) => x - y)[Math.floor(all.length * 0.9)], most: Math.max(...all), morning: mid(by.morning!), dinner: mid(by.dinner!), evening: mid(by.evening!) });
  });

  it('twenty minutes of free flight sees one whole visit and, four times in five at least, the start of another; a file sees one at most', () => {
    let [whole, second, rounds, m1] = [0, 0, 0, 0];
    const firsts: number[] = [];
    const days = 100;
    for (let seed = 1; seed <= days; seed++) {
      const s = new Seaplanes();
      s.stream = streamOf(seed % 2 ? 0.3 : -0.3);
      s.reset('free', seed * 977, 13.33, 1);
      s.allowed = true;
      const log: string[] = [];
      for (let i = 0, t = 0; i < 20 * 60 * 60; i++) {
        t += DT;
        s.step(DT, { t, waterLevel: 1, emit: (ev) => void (ev.type === 'float' && log.push(ev.what)) });
      }
      firsts.push(s.log[0]!.came);
      if (s.log[0]!.went) whole++;
      if (s.log.length > 1) second++;
      rounds += s.log.filter((f) => f.rounds).length;
      const f = new Seaplanes();
      f.reset('m1', seed * 977, 13.33, 1);
      if (f.nextAt < Infinity) m1++;
    }
    figures('sitting', { days, whole, second, rounds, firsts: [Math.min(...firsts), Math.max(...firsts)], m1 });
    expect(whole).toBe(days);
    expect(second).toBeGreaterThanOrEqual(days * 0.8);
    expect(m1).toBeGreaterThan(days * 0.4);
    expect(m1).toBeLessThan(days * 0.9);
  }, 120_000);

  it('flies in free flight and Files 1 and 3 and nowhere else, once at most in a file, and not in a gale or on too little water', () => {
    expect(Object.keys(FLOAT_POLICY).sort()).toEqual(['free', 'm1', 'm3']);
    expect(FLOAT_POLICY['m1']!.most).toBe(1);
    expect(FLOAT_POLICY['m3']!.most).toBe(1);
    const s = new Seaplanes();
    for (const id of ['m2', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9']) {
      s.reset(id, 5);
      expect(s.nextAt, id).toBe(Infinity);
      expect(s.launch.active, id).toBe(false);
    }
    s.reset('free', 5);
    s.wind = { e: 12, n: 12 };
    expect(s.hold(1)).toBe('wind');
    s.wind = { e: 6, n: 4 };
    expect(s.hold(LOW)).toBeUndefined();
    expect(s.hold(-6)).toBe('water');
    // A boat in the run holds her; one lying off it does not.
    const [e, n] = runToWorld(500, 0);
    const [e2, n2] = runToWorld(500, 60);
    s.others = () => [{ active: true, hidden: false, radius: 12, pose: { e: e2, n: n2 } }];
    expect(s.hold(1)).toBeUndefined();
    s.others = () => [{ active: true, hidden: false, radius: 12, pose: { e, n } }];
    expect(s.hold(1)).toBe('boat');
  });

  it('is the same from the same seed, and another from another', () => {
    const track = (seed: number) => {
      const out: number[] = [];
      flyVisit({ seed }, (s, t) => { if (Math.round(t * 60) % 60 === 0) out.push(s.plane.pose.e, s.plane.pose.n, s.plane.pose.h, s.launch.pose.e); });
      return out;
    };
    expect(track(21)).toEqual(track(21));
    expect(track(21)).not.toEqual(track(22));
  });
});

/** The figures a run is asked for (FLOATS_FIG: a file to append them to). */
function figures(what: string, o: object): void {
  if (process.env.FLOATS_FIG) appendFileSync(process.env.FLOATS_FIG, `${what} ${JSON.stringify(o)}\n`);
}

describe('the courier seaplane and the gull', () => {
  function set(o: { jets?: boolean; helis?: boolean; seed?: number } = {}) {
    const w = realTown();
    const s = new Seaplanes();
    w.movers.add(s);
    const jets = o.jets ? new Jets() : undefined;
    if (jets) {
      w.movers.add(jets);
      jets.reset('free', o.seed ?? 5);
    }
    const helis = o.helis ? new Helicopters() : undefined;
    if (helis) {
      w.movers.add(helis);
      helis.reset('free', o.seed ?? 5);
    }
    s.reset('free', o.seed ?? 5, 13.3, w.waterLevel);
    const m = new FreeFlight(w, undefined, o.seed ?? 5).init();
    m.start();
    const step = () => {
      w.tick?.(DT);
      m.step(DT, NO_CONTROLS);
    };
    /** Step until `until`, keeping the gull wherever `keep` puts it. */
    const run = (until: () => boolean, keep?: () => void, most = 900) => {
      for (let i = 0; i < most * 60 && !until(); i++) {
        keep?.();
        step();
      }
      expect(until(), `reached (${s.flight?.phase} ${s.flight?.t.toFixed(0)})`).toBe(true);
    };
    const sit = (a: number, x: number) => {
      const [e, n] = runToWorld(a, x);
      m.gull.pos = v3(e, n, w.waterLevel + 0.1);
      m.gull.vel = v3(0, 0, 0);
      if (m.gull.mode !== Mode.Water) m.gull.setMode(Mode.Water);
    };
    return { w, s, m, jets, helis, step, run, sit };
  }

  it('a gull sitting on the water in the run sends her round, and nobody raises an incident over it', () => {
    const x = set();
    x.s.nextAt = 1;
    x.run(() => x.s.flight?.phase === 'round', () => x.sit(600, 0));
    expect(x.m.floats.stats.sentRound).toBe(1);
    expect(x.m.alert.heat).toBe(0);
    x.run(() => x.s.flight?.phase === 'runoff', () => x.sit(600, 0));
    expect(x.m.floats.stats).toMatchObject({ sentRound: 1, long: 1, strikes: 0 });
    expect(x.m.floats.remarks()[0]).toMatch(/sent round/);
  }, 120_000);

  it('a gull standing on her wing rides while she taxies, and is put off behind when the engine opens: never carried away', () => {
    const x = set();
    x.s.nextAt = 1;
    x.run(() => x.s.flight?.phase === 'moored', () => x.sit(200, -90));
    // Set down on the top wing, half way out.
    const p = x.s.plane.pose;
    const at = () => ({ e: p.e + 4 * Math.cos(p.heading) + 1.8 * Math.sin(p.heading), n: p.n - 4 * Math.sin(p.heading) + 1.8 * Math.cos(p.heading) });
    const q = at();
    x.m.gull.pos = v3(q.e, q.n, p.h + 5.2);
    x.m.gull.vel = v3(0, 0, 0);
    x.m.gull.setMode(Mode.Ground);
    for (let i = 0; i < 60; i++) x.step();
    expect(x.m.floats.aboard(), `at ${x.m.gull.pos.h - p.h}`).toBe(true);
    let far = 0;
    x.run(() => x.s.flight?.phase === 'runup' && x.s.flight.t > 4, () => {
      const r = at();
      far = Math.max(far, Math.hypot(x.m.gull.pos.e - r.e, x.m.gull.pos.n - r.n));
    });
    expect(x.m.floats.aboard()).toBe(true);
    expect(far, 'how far she slid on the wing').toBeLessThan(0.6);
    const heat = x.m.alert.heat;
    x.run(() => x.s.flight?.phase === 'climb');
    expect(x.m.floats.stats.putOff).toBe(1);
    expect(x.m.floats.stats.strikes).toBe(0);
    expect(x.m.alert.heat).toBeLessThanOrEqual(heat);
    expect(x.m.gull.riding).toBeUndefined();
    expect(Math.hypot(x.m.gull.pos.e - x.s.plane.pose.e, x.m.gull.pos.n - x.s.plane.pose.n)).toBeGreaterThan(100);
  }, 120_000);

  it('a gull in the propeller or met at speed is one rung, its breath gone, and never the end of a file', () => {
    for (const phase of ['in', 'run'] as const) {
      const x = set();
      x.s.nextAt = 1;
      x.run(() => x.s.flight?.phase === phase && (phase === 'run' ? x.s.flight.v > 14 : x.s.flight.s < 1300), () => x.sit(200, -90));
      const heat = x.m.alert.heat;
      const p = x.s.plane.pose;
      // Straight ahead of her, at the propeller's height, flying.
      const ahead = phase === 'run' ? 12 : 14;
      x.m.gull.setMode(Mode.Air);
      x.m.gull.pos = v3(p.e + Math.sin(p.heading) * ahead, p.n + Math.cos(p.heading) * ahead, p.h + FP.prop.y - (phase === 'in' ? 0.8 : 0));
      x.m.gull.vel = v3(0, 0, 0);
      for (let i = 0; i < 90 && !x.m.floats.stats.strikes; i++) x.step();
      expect(x.m.floats.stats.strikes, phase).toBe(1);
      expect(x.m.alert.heat - heat, phase).toBeGreaterThan(0);
      expect(x.m.alert.heat, phase).toBeLessThan(ALERT_TOP);
      expect(x.m.finished, phase).toBe(false);
      expect(x.m.gull.mode, phase).toBe(Mode.Tumble);
      for (let i = 0; i < 300; i++) x.step();
      expect(x.m.floats.stats.strikes, phase).toBe(1);
    }
  }, 120_000);

  it('never moves while the jets or a helicopter are about, nor they while she does, through an hour of free flight', () => {
    const x = set({ jets: true, helis: true, seed: 8 });
    let [both, jets, helis, floats, wasJet, wasHeli] = [0, 0, 0, 0, false, false];
    x.sit(200, -200);
    for (let i = 0; i < 60 * 60 * 60; i++) {
      if (i % 30 === 0) x.sit(200, -200);
      x.step();
      const [j, h, f] = [!!x.jets!.flight, !!x.helis!.flight, x.s.busy];
      if (Number(j) + Number(h) + Number(f) > 1) both++;
      if (j && !wasJet) jets++;
      if (h && !wasHeli) helis++;
      [wasJet, wasHeli] = [j, h];
      floats = x.s.log.length;
    }
    figures('hour', { both, jets, helis, floats, log: x.s.log });
    expect(both).toBe(0);
    expect(jets).toBeGreaterThan(3);
    expect(helis).toBeGreaterThan(1);
    expect(floats).toBeGreaterThan(2);
  }, 300_000);
});
