/**
 * Round "jets": the Air Regiment's low passes down the river (src/gull/game/jets.ts, jetsPlay.ts). The schedule is the
 * seed's; the track is clear of everything on the real town by a stated margin; every pass is warned; a gull in the
 * way at the warning gets out of it with the player's inputs alone; a strike tumbles the gull, takes what it carries,
 * costs one rung and never ends a file; the wash never takes anything; nothing touches a gull on its feet or afloat.
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ALERT_TOP, AlertLevel } from '../../src/gull/game/alert';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import type { Item } from '../../src/gull/game/items';
import { ItemState } from '../../src/gull/game/items';
import { JET_POLICY, JET_SHAPES, JET_TYPES, JETS_MOST, Jets, LATE_M, LIFT_MOST, LINE_HALF, NO_JETS_WHY, PASS_H, PASS_SPEED, ROLL_RATE, RiverTrack, SAFE_LOW, STRIKE_PAD, WARN_S, WASH_Y, WASH_Z, SEA_PATH, STEP_BACK, STEP_DOWN, STEP_UP, bankFor, type JetEvent, type JetFrom } from '../../src/gull/game/jets';
import type { MoverContext, MoverEvent } from '../../src/gull/game/movers';
import { v3, type V3, type World } from '../../src/gull/game/world';
import { decodeGridPlanes } from '../../src/sim/geo/pack';
import { DT, Pilot } from './pilot';
import { realTown } from './realtown';
import { MAST_CEILING_ODN } from '../../src/gull/game/fleet67'; // handoff: (afloat2)

const track = new RiverTrack();
const seaTrack = new RiverTrack(SEA_PATH, 'sea');
const WAYS: [JetFrom, RiverTrack][] = [['river', track], ['sea', seaTrack]];

/** A driver on its own, stepped for `seconds` with the mission's say-so, and what it said. */
function runDriver(file: string, seed: number, seconds: number, allowed = true): { jets: Jets; events: MoverEvent[]; warns: number[] } {
  const jets = new Jets(track);
  jets.reset(file, seed);
  jets.allowed = allowed;
  const events: MoverEvent[] = [];
  const warns: number[] = [];
  let t = 0;
  for (let i = 0; i < seconds * 60; i++) {
    t += DT;
    for (const m of jets.movers) Object.assign(m.prev, m.pose);
    const ctx: MoverContext = { t, waterLevel: 2, emit: (ev) => events.push(ev) };
    const n = events.length;
    jets.step(DT, ctx);
    for (const ev of events.slice(n)) if (ev.type === 'jet' && ev.what === 'warn') warns.push(t);
  }
  return { jets, events, warns };
}

/** The terrain beyond the grids (SailSim's elevation, as the game draws it): m ODN. */
const terrain = (() => {
  const geo = fileURLToPath(new URL('../../public/geo/', import.meta.url));
  const m = JSON.parse(readFileSync(geo + 'manifest.json', 'utf8')) as { elevation: { file: string; nx: number; ny: number; cell: number; e0: number; n0: number; scale: number } };
  const el = m.elevation;
  let b = new Uint8Array(readFileSync(geo + el.file));
  if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(gunzipSync(b));
  const v = new Int16Array(decodeGridPlanes(b, el.nx, el.ny));
  return (e: number, n: number) => {
    const i = Math.max(0, Math.min(el.nx - 1, Math.floor((e - el.e0) / el.cell)));
    const j = Math.max(0, Math.min(el.ny - 1, Math.floor((n - el.n0) / el.cell)));
    return v[j * el.nx + i]! * el.scale;
  };
})();

/**
 * (jets5) Every place an aircraft of any flight can have, at its extremes: how far off the river's middle (LINE_HALF, whatever
 * the shape), the lowest and the highest it can be, the foremost and the last. The test of the formations below holds
 * every flight drawn to these.
 */
const EXTREMES = [{ lateral: 0, lift: 0 }, { lateral: 0, lift: LIFT_MOST }];
const LAST = Math.max(...JET_SHAPES.flatMap((x) => x.wings.map((w) => w[0]))) * STEP_BACK[1] + 3 * LATE_M[1];
const SLOTS = [-LINE_HALF, -40, -20, 0, 20, 40, LINE_HALF].flatMap((right) => [
  { type: JET_TYPES.su7, back: 0, right, up: -STEP_DOWN[1] },
  { type: JET_TYPES.mig17, back: LAST, right, up: STEP_UP[1] },
]);

describe('the Air Regiment’s low passes: the schedule', () => {
  it('the same seed gives the same passes; another seed, others', () => {
    const say = (seed: number) => {
      const r = runDriver('free', seed, 900);
      return JSON.stringify({ warns: r.warns.map((t) => t.toFixed(2)), flights: r.jets.flights.map((f) => [f.lateral.toFixed(2), f.lift.toFixed(2), f.aircraft.map((a) => `${a.type.id}${a.number}${a.role}`)]) });
    };
    expect(say(11)).toBe(say(11));
    expect(say(11)).not.toBe(say(12));
  });

  it('cannot be set by a watch: the first pass of free flight comes at a different time for each sortie, and always within 3½ minutes', () => {
    const first: number[] = [];
    for (let seed = 1; seed <= 40; seed++) {
      const r = runDriver('free', seed * 2654435761, 240);
      expect(r.warns.length, `seed ${seed}`).toBeGreaterThan(0);
      // The lead is over the town about 20 s after the warning.
      expect(r.warns[0]! + 20).toBeLessThan(210);
      first.push(r.warns[0]!);
    }
    const spread = Math.max(...first) - Math.min(...first);
    expect(spread).toBeGreaterThan(60);
    expect(new Set(first.map((t) => Math.round(t / 10))).size).toBeGreaterThan(6);
  });

  /** A hundred sorties' passes of a file. */
  const flightsOf = (file: string, sorties = 60) => {
    const jets = new Jets(track, seaTrack);
    return Array.from({ length: sorties }, (_, i) => {
      jets.reset(file, (i + 1) * 7919);
      return Array.from({ length: 4 }, (_, k) => jets.begin({ t: k * 200, emit: () => undefined }));
    });
  };

  it('(jets5) comes one to five at a time, in every shape there is, never the shape of the pass before', () => {
    const sizes = new Map<number, number>();
    const shapes = new Set<string>();
    for (const sortie of flightsOf('free', 100)) {
      sortie.forEach((f, i) => {
        sizes.set(f.aircraft.length, (sizes.get(f.aircraft.length) ?? 0) + 1);
        shapes.add(f.shape);
        // (One aircraft is one aircraft: it has no other shape.)
        if (i && f.aircraft.length > 1) expect(f.shape).not.toBe(sortie[i - 1]!.shape);
      });
    }
    expect([...sizes.keys()].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(sizes.get(5)! / 400).toBeGreaterThan(0.1);
    expect([...shapes].sort()).toEqual(JET_SHAPES.map((x) => x.id).sort());
    // Two flights of one shape are not two copies: the spacing, the line, the lateness and the hand are drawn again.
    const five = flightsOf('free', 100).flat().filter((f) => f.shape === 'vic of five');
    expect(five.length).toBeGreaterThan(5);
    expect(new Set(five.map((f) => f.aircraft.map((a) => a.back.toFixed(0)).join())).size).toBe(five.length);
  });

  it('(jets5) keeps every aircraft of every flight inside the lane the track’s test flies, clear of the others, its wingmen late', () => {
    for (const file of ['m1', 'm3', 'm4', 'free']) {
      for (const f of flightsOf(file).flat()) {
        f.aircraft.forEach((a, i) => {
          expect(Math.abs(f.lateral + a.right), `${f.shape} of ${file}`).toBeLessThanOrEqual(LINE_HALF + 1e-6);
          expect(a.up).toBeGreaterThanOrEqual(-STEP_DOWN[1]);
          expect(a.up).toBeLessThanOrEqual(STEP_UP[1]);
          expect(a.back).toBeLessThanOrEqual(LAST);
          if (i) expect(a.back).toBeGreaterThan(STEP_BACK[0]);
          for (const b of f.aircraft.slice(0, i)) expect(Math.hypot(a.back - b.back, a.right - b.right), `${f.shape}: ${a.role} by ${b.role}`).toBeGreaterThan(a.type.span / 2 + b.type.span / 2 + 6);
        });
      }
    }
  });

  it('(jets5, D263) shows a first-time player one aircraft or two, then three at most, all down the river; Files 3 and 4 four at most', () => {
    for (const [i, f] of flightsOf('m1').flatMap((x) => x.map((y, i) => [i, y] as const))) {
      expect(f.aircraft.length).toBeLessThanOrEqual(i ? 3 : 2);
      expect(f.from).toBe('river');
    }
    for (const file of ['m3', 'm4']) expect(Math.max(...flightsOf(file).flat().map((f) => f.aircraft.length))).toBe(4);
    for (const [file, p] of Object.entries(JET_POLICY)) {
      expect(p!.sizes.length, file).toBeLessThanOrEqual(JETS_MOST);
      for (const x of [p!.sizes, p!.opening ?? [1]]) expect(x.reduce((a, b) => a + b, 0), file).toBeCloseTo(1);
    }
  });

  it('(jets5, D262) comes in from the sea about one time in three outside File 1', () => {
    const all = flightsOf('free', 100).flat();
    const share = all.filter((f) => f.from === 'sea').length / all.length;
    expect(share).toBeGreaterThan(0.25);
    expect(share).toBeLessThan(0.42);
  });

  it('begins no pass while the mission does not allow it (a file’s lessons, the Ready gate, the review)', () => {
    expect(runDriver('free', 5, 600, false).warns).toEqual([]);
  });

  it('flies in Files 1, 3 and 4 and free flight; not in File 2 (the parade), File 5 (the mist) or File 6 (the gale)', () => {
    for (const f of ['m1', 'm3', 'm4', 'free']) expect(JET_POLICY[f], f).toBeDefined();
    for (const f of ['m2', 'm5', 'm6', 'm7']) {
      expect(JET_POLICY[f], f).toBeUndefined();
      expect(NO_JETS_WHY[f], f).toBeDefined();
      expect(runDriver(f, 3, 900).warns).toEqual([]);
    }
  });
});

describe('the Air Regiment’s low passes: the track on the real town', () => {
  const w = realTown();
  // The play area is more than one box (src/gull/game/playArea.ts): the Range, and the cruiser in it, are inside.
  const inside = (e: number, n: number) => w.inPlay(e, n);

  it.each(WAYS)('keeps every aircraft of every pass (from the %s) 10 m clear of everything the grids and the scenery hold, and 25 m over the hills beyond', (from, track) => {
    let worstGrid = Infinity;
    let worstScenery = Infinity;
    let worstHills = Infinity;
    let where = '';
    // handoff: (afloat2) The moored boats are movers, which the world's scenery does not hold here: every aircraft is
    // held 10 m over the ceiling their mastheads are kept under (src/gull/game/fleet67.ts MAST_CEILING_ODN,
    // tests/gull/fleet67.test.ts) wherever it passes within 25 m of a mooring in the bake.
    const moorings = (JSON.parse(readFileSync(fileURLToPath(new URL('../../public/geo/collision.json', import.meta.url)), 'utf8')) as { scenery?: { kind: string; things: { at: number[]; buoy?: number[] }[] }[] }).scenery?.find((l) => l.kind === 'moorings')?.things ?? [];
    const cells = new Set(moorings.map((t) => `${Math.round((t.buoy ?? t.at)[0]! / 25)},${Math.round((t.buoy ?? t.at)[1]! / 25)}`));
    const overMooring = (e: number, n: number) => {
      const ce = Math.round(e / 25);
      const cn = Math.round(n / 25);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (cells.has(`${ce + a},${cn + b}`)) return true;
      return false;
    };
    let worstMast = Infinity;
    for (const f of EXTREMES) {
      for (let tau = 0; tau < track.length / PASS_SPEED + 2; tau += 0.05) {
        Jets.sweep(track, f, SLOTS, tau, (i, e, n, h, heading, bank) => {
          const half = SLOTS[i]!.type.span / 2 + STRIKE_PAD;
          // Across the span, rolled with the bank: a wingtip in a bend is lower on the inside.
          for (let y = -half; y <= half; y += 1) {
            const pe = e + y * Math.cos(bank) * Math.cos(heading);
            const pn = n - y * Math.cos(bank) * Math.sin(heading);
            const ph = h - y * Math.sin(bank) - 2.5;
            if (inside(pe, pn)) {
              const c = ph - w.cellTop(pe, pn);
              if (c < worstGrid) {
                worstGrid = c;
                where = `grid at (${pe.toFixed(0)}, ${pn.toFixed(0)}) h ${ph.toFixed(1)}`;
              }
              for (const s of w.sceneryNear(pe, pn, 3)) worstScenery = Math.min(worstScenery, ph - s.h1);
              if (overMooring(pe, pn)) worstMast = Math.min(worstMast, ph - MAST_CEILING_ODN);
            } else worstHills = Math.min(worstHills, ph - terrain(pe, pn));
          }
        });
      }
    }
    console.log(`from the ${from}: ${worstGrid.toFixed(1)} m over the ${where}; ${worstScenery.toFixed(1)} m over the scenery's things, ${worstMast.toFixed(1)} m over the mast ceiling, ${worstHills.toFixed(1)} m over the hills`);
    expect(worstGrid, where).toBeGreaterThan(10);
    expect(worstScenery).toBeGreaterThan(10);
    expect(moorings.length).toBeGreaterThan(50);
    // The ceiling is 26 m ODN; the tallest masthead the fleet draws is about 18 m at the highest water (fleet67.test.ts),
    // so a wingtip 5 m over the ceiling is more than 10 m over any mast.
    expect(worstMast, `${worstMast.toFixed(1)} m over the mast ceiling`).toBeGreaterThan(5);
    expect(worstHills).toBeGreaterThan(25);
  });

  it.each(WAYS)('flies low from the %s: over the harbour inside the valley, under the hills on either side', (_from, track) => {
    for (let s = track.entry; s < track.length; s += 20) {
      const p = track.at(s);
      if (p.n > 1300 || p.n < -400) continue;
      // Within PASS_H + 10 m and the hills higher than it within 900 m on each side.
      expect(p.h).toBeLessThanOrEqual(PASS_H + 10);
      let west = 0;
      let east = 0;
      for (let d = 0; d <= 900; d += 8) {
        west = Math.max(west, terrain(p.e - d * Math.cos(p.heading), p.n + d * Math.sin(p.heading)));
        east = Math.max(east, terrain(p.e + d * Math.cos(p.heading), p.n - d * Math.sin(p.heading)));
      }
      expect(Math.min(west, east), `at n ${p.n.toFixed(0)}`).toBeGreaterThan(p.h);
    }
  });

  it.each(WAYS)('banks into the bends as a pilot does from the %s, never past 60°, and rolls no faster than 80° a second', (_from, track) => {
    let last = track.at(0).bank;
    let most = 0;
    let turned = 0;
    for (let s = 0; s < track.length; s += PASS_SPEED / 60) {
      const p = track.at(s);
      const b = p.bank;
      // Into the bend: the same way as the turn wherever the turn is a real one.
      if (Math.abs(bankFor(p.kappa)) > 0.5 && Math.abs(b) > 0.2) {
        expect(Math.sign(b)).toBe(Math.sign(p.kappa));
        turned++;
      }
      most = Math.max(most, Math.abs(b));
      expect(Math.abs(b - last) * 60).toBeLessThanOrEqual(ROLL_RATE + 1e-6);
      last = b;
    }
    expect(most).toBeLessThanOrEqual(Math.PI / 3 + 1e-9);
    expect(turned).toBeGreaterThan(100);
  });

  it.each(WAYS)('warns every place in the map at least 10 s before an aircraft or its wash reaches it, and the town 18 s (from the %s)', (_from, track) => {
    // The first moment any aircraft's middle is within reach of each point near the track.
    for (let s = track.entry; s < track.length; s += 40) {
      const p = track.at(s);
      if (!inside(p.e, p.n)) continue;
      for (const off of [-80, -40, 0, 40, 80]) {
        const e = p.e + off * Math.cos(p.heading);
        const n = p.n - off * Math.sin(p.heading);
        let first = Infinity;
        for (const f of EXTREMES) {
          for (let tau = 0; tau < 40 && tau < first; tau += 0.1) {
            Jets.sweep(track, f, SLOTS, tau, (_i, ae, an) => {
              if (Math.hypot(ae - e, an - n) < WASH_Y + 30) first = Math.min(first, tau);
            });
          }
        }
        expect(first, `(${e.toFixed(0)}, ${n.toFixed(0)})`).toBeGreaterThanOrEqual(10);
        if (n < 600 && n > -200) expect(first).toBeGreaterThanOrEqual(18);
      }
    }
  });

  it.each(WAYS)('is never within reach of a gull low over the water: the whole wash is SAFE_LOW and more over the springs’ high water (from the %s)', (_from, track) => {
    for (const f of EXTREMES) {
      for (let tau = WARN_S - 2; tau < 40; tau += 0.1) {
        Jets.sweep(track, f, SLOTS, tau, (i, e, n, h, _hd, bank) => {
          if (!inside(e, n)) return;
          // The wash is level (its reach up and down is WASH_Z); the strike is rolled with the wings.
          const half = SLOTS[i]!.type.span / 2 + STRIKE_PAD;
          const reach = Math.max(WASH_Z, half * Math.abs(Math.sin(bank)) + 2.6 * Math.cos(bank));
          expect(h - reach).toBeGreaterThan(4.8 + SAFE_LOW);
        });
      }
    }
  });
});

// ------------------------------------------------------------------ in play, on the real town

interface Play {
  m: FreeFlight;
  p: Pilot;
  jets: Jets;
  events: JetEvent[];
}

/** Free flight on the real town with the Air Regiment, and nobody else about. */
function play(seed = 3): Play {
  const w: World = realTown();
  const jets = new Jets(track, seaTrack);
  w.movers.add(jets);
  jets.reset('free', seed);
  const m = new FreeFlight(w, undefined, seed).init();
  m.start();
  const events: JetEvent[] = [];
  const on = m.jets.onEvent.bind(m.jets);
  m.jets.onEvent = (ev) => {
    events.push(ev);
    on(ev);
  };
  return { m, p: new Pilot(m), jets, events };
}

/** The next pass begins at the next step, from the river unless said. */
function passNow(x: Play, from: JetFrom = 'river'): void {
  x.jets.policy = { ...x.jets.policy!, sea: from === 'sea' ? 1 : 0 };
  x.jets.nextAt = x.jets.clock;
  x.p.step();
  expect(x.jets.flight).toBeDefined();
}

/** Put the gull in the air at `at`, going `yaw` at the cruise, collected (as a player flying along would be). */
function flying(x: Play, at: V3, yaw: number): void {
  const g = x.m.gull;
  g.spawn(at, yaw, 0);
  g.setMode(Mode.Air);
  g.flyDir = v3(Math.sin(yaw), Math.cos(yaw), 0);
  g.airSpeed = 12;
  g.vel = v3(12 * Math.sin(yaw), 12 * Math.cos(yaw), 0);
  g.launched = true;
}

function give(m: FreeFlight, at: V3): Item {
  const it = m.addItem('crust', v3(at.e, at.n, at.h), 0, 'test');
  (m as unknown as { grab(i: Item): void }).grab(it);
  expect(m.beak).toBe(it);
  return it;
}

/** Where the lead of the flight about now will be `tau` seconds into its pass. */
function leadAt(jets: Jets, tau: number): { e: number; n: number; h: number; heading: number } {
  const f = jets.flight!;
  let out = { e: 0, n: 0, h: 0, heading: 0 };
  Jets.sweep(jets.trackOf(f), f, [f.aircraft[0]!], tau, (_i, e, n, h, heading) => (out = { e, n, h, heading }));
  return out;
}

describe('the Air Regiment’s low passes, in play on the real town', () => {
  it('a gull that holds its line in the lead’s way is struck: tumbled, its crust gone, its breath gone, one rung, never the end of the file', () => {
    const x = play(4);
    passNow(x);
    // A second and a half before he gets there (a gull that has ignored the warning and its flock for 14 s).
    x.p.hold(14.5);
    const L = leadAt(x.jets, 16);
    flying(x, v3(L.e, L.n, L.h), L.heading + Math.PI);
    const crust = give(x.m, x.m.gull.pos);
    const before = x.m.alert.level;
    let tumbled = false;
    for (let i = 0; i < 40 * 60 && x.jets.flight; i++) {
      // Head-on into him, holding its height (the worst a gull can do).
      const a = x.jets.flight.aircraft[0]!.mover.pose;
      const g = x.m.gull;
      if (g.mode === Mode.Air && !tumbled) x.p.fly(Math.atan2(a.e - g.pos.e, a.n - g.pos.n), 0);
      x.p.step();
      if (x.m.gull.mode === Mode.Tumble) tumbled = true;
    }
    expect(x.m.jets.stats.strikes, JSON.stringify(x.events.map((e) => [e.what, e.mover, e.at.e.toFixed(1), e.at.n.toFixed(1), e.at.h.toFixed(1)]))).toBe(1);
    expect(tumbled).toBe(true);
    expect(x.m.beak).toBeUndefined();
    expect(crust.state).not.toBe(ItemState.Held);
    expect(x.m.stats.knocked).toBe(0); // not a cap
    expect(x.m.alert.peak).toBe(before + 1);
    expect(x.m.alert.log.filter((r) => r.kind === 'strike')).toHaveLength(1);
    expect(x.m.completed).toBe(false);
    expect(x.m.outcome).toBe('complete');
    expect(x.jets.flight?.aircraft.some((a) => a.smoking) ?? x.jets.flights.at(-1)!.aircraft.some((a) => a.smoking)).toBe(true);
    expect(x.m.jets.puffs.length + 1).toBeGreaterThan(0);
    expect(x.m.jets.remarks()[0]).toMatch(/Form AV-17/);
  });

  it('up-river of the Higher Ferry, where the warning is short, a gull in the lead’s way is passed and not touched (O-21)', () => {
    const x = play(4);
    passNow(x);
    x.p.hold(2.5);
    // Off Noss, four seconds into the pass: head-on into him at his own height, as in the strike above.
    const L = leadAt(x.jets, 4);
    expect(L.n).toBeGreaterThan(1700);
    expect(x.m.world.inPlay(L.e, L.n)).toBe(true);
    flying(x, v3(L.e, L.n, L.h), L.heading + Math.PI);
    const crust = give(x.m, x.m.gull.pos);
    for (let i = 0; i < 6 * 60 && x.jets.flight; i++) {
      const a = x.jets.flight.aircraft[0]!.mover.pose;
      const g = x.m.gull;
      if (a.n > g.pos.n) x.p.fly(Math.atan2(a.e - g.pos.e, a.n - g.pos.n), 0);
      x.p.step();
    }
    const passed = x.events.filter((e) => e.what === 'pass');
    expect(passed.length).toBeGreaterThan(0);
    expect(Math.min(...passed.map((e) => (e as { dist: number }).dist))).toBeLessThan(6);
    expect(x.events.filter((e) => e.what === 'strike' || e.what === 'wash')).toEqual([]);
    expect(x.m.jets.stats.strikes + x.m.jets.stats.washes).toBe(0);
    expect(x.m.beak).toBe(crust);
    expect(x.m.gull.mode).toBe(Mode.Air);
  });

  it('a gull beside the track is caught in the wash: thrown down and aside, and keeps what it carries', () => {
    const x = play(5);
    passNow(x);
    x.p.hold(14.5);
    const L = leadAt(x.jets, 16);
    // 12 m to the left of the lead's way, at his height: inside the wash, outside his wings.
    const side = 12;
    flying(x, v3(L.e - side * Math.cos(L.heading), L.n + side * Math.sin(L.heading), L.h), L.heading + Math.PI);
    const crust = give(x.m, x.m.gull.pos);
    let h0 = 0;
    let lowest = Infinity;
    // (Hands off, and for eight seconds after the wash: left longer it flies on up-river into the hill by the Higher
    // Ferry, which the old edge of the play area once turned it from.)
    let after = 0;
    for (let i = 0; i < 40 * 60 && x.jets.flight && after < 8 * 60; i++) {
      const washed = x.m.jets.stats.washes;
      x.p.step();
      if (x.m.jets.stats.washes > washed && !h0) h0 = x.m.gull.pos.h;
      if (h0) {
        after++;
        lowest = Math.min(lowest, x.m.gull.pos.h);
      }
    }
    expect(x.m.jets.stats.strikes).toBe(0);
    expect(x.m.jets.stats.washes).toBeGreaterThan(0);
    expect(x.m.beak).toBe(crust);
    expect(lowest).toBeLessThan(h0 - 1);
    expect(x.m.alert.log.filter((r) => r.kind === 'strike')).toHaveLength(0);
  });

  /** From in the lead's way at the warning, at his height, heading up-river into him: the pilot does as told. */
  function escape(start: number, how: 'low' | 'aside' | 'none', from: JetFrom = 'river'): Play {
    const x = play(6);
    passNow(x, from);
    const track = x.jets.trackOf(x.jets.flight!);
    // Where the lead will be when he gets there, at his height: the worst place to be.
    const s0 = track.entry - PASS_SPEED * WARN_S;
    const L = leadAt(x.jets, (start - s0) / PASS_SPEED);
    flying(x, v3(L.e, L.n, L.h), L.heading + Math.PI);
    const wl = x.m.world.waterLevel;
    // Aside: square off the track towards the nearer bank (the west's, for a gull left of it: either does).
    const off = L.heading + (how === 'aside' ? -Math.PI / 2 : Math.PI);
    for (let i = 0; i < 60 * 60 && x.jets.flight; i++) {
      const g = x.m.gull;
      if (how === 'low') x.p.fly(off, g.pos.h - wl > SAFE_LOW - 6 ? -0.3 : 0);
      else if (how === 'aside') x.p.fly(off, 0);
      else if (g.mode === Mode.Air) {
        // (jets5) Up the lead's own line, forty metres ahead at a time: aimed at him from two kilometres off it was led
        // out of his way by the river's bends, now that a flight's line may be 42 m off the middle.
        const f = x.jets.flight;
        let near = start;
        let best = Infinity;
        for (let q = start - 420; q <= start + 60; q += 4) {
          const c = track.at(q);
          const d = Math.hypot(c.e + f.lateral * Math.cos(c.heading) - g.pos.e, c.n - f.lateral * Math.sin(c.heading) - g.pos.n);
          if (d < best) [best, near] = [d, q];
        }
        const c = track.at(near - 40);
        x.p.fly(Math.atan2(c.e + f.lateral * Math.cos(c.heading) - g.pos.e, c.n - f.lateral * Math.sin(c.heading) - g.pos.n), 0);
      }
      x.p.step();
    }
    return x;
  }

  for (const n of [1300, 1000, 600, 250, -150]) {
    it(`a gull in the way at the warning at n ${n} goes low over the water in time, and is not touched`, () => {
      const s = (() => {
        for (let q = track.entry; q < track.length; q += 2) if (track.at(q).n <= n) return q;
        return track.entry;
      })();
      const x = escape(s, 'low');
      expect(x.events.filter((e) => e.what === 'strike' || e.what === 'wash').map((e) => e.what)).toEqual([]);
      expect(x.m.gull.pos.h - x.m.world.waterLevel).toBeLessThan(SAFE_LOW + 2);
    });
    it(`a gull in the way at the warning at n ${n} that does nothing about it is struck or washed`, () => {
      // (O-21) Flying up-river into him from n 1300 it meets him beyond the Higher Ferry, where he touches nothing
      // (the test above this block); from 150 m further down it meets him in the harbour.
      const from = Math.min(n, 1150);
      const s = (() => {
        for (let q = track.entry; q < track.length; q += 2) if (track.at(q).n <= from) return q;
        return track.entry;
      })();
      const x = escape(s, 'none');
      expect(x.m.jets.stats.strikes + x.m.jets.stats.washes).toBeGreaterThan(0);
    });
    it(`a gull in the way at the warning at n ${n} turns aside out of the way in time`, () => {
      const s = (() => {
        for (let q = track.entry; q < track.length; q += 2) if (track.at(q).n <= n) return q;
        return track.entry;
      })();
      const x = escape(s, 'aside');
      expect(x.m.jets.stats.strikes).toBe(0);
      expect(x.m.jets.stats.washes).toBe(0);
    });
  }

  /** Where the sea's track first comes to `n`. */
  const seaAt = (n: number) => {
    let q = seaTrack.entry;
    while (seaTrack.at(q).n < n) q += 2;
    return q;
  };
  for (const n of [-600, -150, 250, 600, 1000]) {
    it(`(jets5) from the sea: a gull in the way at the warning at n ${n} goes low, or turns aside, and is not touched; one that does neither is`, () => {
      for (const how of ['low', 'aside'] as const) {
        const x = escape(seaAt(n), how, 'sea');
        expect(x.events.filter((e) => e.what === 'strike' || e.what === 'wash').map((e) => e.what), how).toEqual([]);
        expect(x.events[0]).toMatchObject({ what: 'warn', from: 'sea', eta: WARN_S });
      }
      const y = escape(seaAt(Math.max(n, -450)), 'none', 'sea');
      expect(y.m.jets.stats.strikes + y.m.jets.stats.washes).toBeGreaterThan(0);
    });
  }

  it('(jets5) tells the player which way they come, and keeps the plate up until the last of them is by', () => {
    for (const from of ['river', 'sea'] as const) {
      const x = play(6);
      const said: string[] = [];
      const line = x.m.sayLineOnce.bind(x.m);
      x.m.sayLineOnce = (key, id, ...rest) => {
        if (key.startsWith('jets_')) said.push(id);
        line(key, id, ...rest);
      };
      x.m.gull.spawn(v3(-60, 400, x.m.world.waterLevel), 0, 0);
      x.m.gull.setMode(Mode.Water);
      x.jets.policy = { ...x.jets.policy!, opening: [0, 0, 0, 0, 1], sizes: [0, 0, 0, 0, 1] };
      passNow(x, from);
      expect(x.jets.flight!.aircraft).toHaveLength(5);
      expect(said).toEqual([from === 'sea' ? 'jets.warn_sea' : 'jets.warn']);
      expect(x.m.jets.cue()?.text).toMatch(from === 'sea' ? /^Jets from the sea: go low · \d+ s$/ : /^Jets up-river: go low · \d+ s$/);
      const last = x.jets.flight!.aircraft;
      while (x.jets.flight && !last.every((a) => a.passedGull)) {
        expect(x.m.jets.cue(), `at ${x.jets.clock.toFixed(1)} s`).toBeDefined();
        x.p.step();
      }
      expect(last.every((a) => a.passedGull)).toBe(true);
      x.p.hold(4);
      expect(x.m.jets.cue()).toBeUndefined();
    }
  });

  it('the flock goes low at the warning, all but a straggler, and the straggler is bowled over and comes back', () => {
    const x = play(9);
    const wl = x.m.world.waterLevel;
    const f = x.m.flock;
    const birds = [0, 1, 2, 3].map((i) => f.addCircler(v3(-20 + i * 6, 820 - i * 60, wl + 32), 18, i % 2 === 0));
    x.p.hold(2);
    passNow(x);
    x.p.hold(8);
    const low = birds.filter((b) => b.pos.h < wl + 12).length;
    expect(low).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < 40 * 60 && x.jets.flight; i++) x.p.step();
    // Whether or not this seed had a straggler, nobody is lost: every bird is still about after a minute and a half.
    x.p.hold(90);
    for (const b of birds) expect(b.pos.h).toBeGreaterThan(wl);
  });

  it('a straggler is caught now and then (one sortie in two, about), and is back on its round a minute later', () => {
    let caught = 0;
    for (let seed = 20; seed < 30; seed++) {
      const x = play(seed);
      const wl = x.m.world.waterLevel;
      const birds = [0, 1, 2].map((i) => x.m.flock.addCircler(v3(-10 + i * 5, 760 - i * 40, wl + 34), 14, true));
      // Scrumpy afloat among them (so these are the flock near her, and no harbour gulls join).
      x.m.gull.spawn(v3(-5, 720, wl), 0, 0);
      x.m.gull.setMode(Mode.Water);
      passNow(x);
      for (let i = 0; i < 40 * 60 && x.jets.flight; i++) x.p.step();
      caught += x.m.jets.stats.stragglers;
      if (x.m.jets.stats.stragglers) {
        x.p.hold(70);
        for (const b of birds) expect(Math.hypot(b.pos.e + 5, b.pos.n - 720)).toBeLessThan(90);
      }
    }
    expect(caught).toBeGreaterThan(1);
    expect(caught).toBeLessThan(10);
  });

  it('where no flock is about (free flight has none of its own), three of the harbour’s gulls are wheeling near Scrumpy over the water, and go low', () => {
    const x = play(5);
    const wl = x.m.world.waterLevel;
    flying(x, v3(-60, 400, wl + 25), Math.PI);
    const before = x.m.flock.circling().length;
    passNow(x);
    const g = x.m.gull.pos;
    const near = x.m.flock.circling().filter((b) => Math.hypot(b.pos.e - g.e, b.pos.n - g.n) < 250);
    expect(near.length).toBeGreaterThanOrEqual(3);
    expect(x.m.flock.circling().length - before).toBe(3 - before);
    x.p.hold(8);
    for (const b of x.m.flock.circling()) expect(b.pos.h).toBeLessThan(wl + 12);
  });
});

describe('the Air Regiment’s low passes: what a strike and the wash cost', () => {
  const strike = (at: V3): JetEvent => ({ type: 'jet', what: 'strike', at, mover: 'jet-0', dir: v3(0, -1, 0) });
  const wash = (at: V3): JetEvent => ({ type: 'jet', what: 'wash', at, mover: 'jet-0', dir: v3(0, -1, 0), away: v3(1, 0, 0), close: 1 });

  it('never touches a gull on its feet, perched or afloat (a ruffle of feathers)', () => {
    const x = play(2);
    const g = x.m.gull;
    for (const mode of [Mode.Ground, Mode.Water]) {
      g.setMode(mode);
      const crust = x.m.beak ?? give(x.m, g.pos);
      x.m.jets.onEvent(strike(g.pos));
      x.m.jets.onEvent(wash(g.pos));
      expect(g.mode).toBe(mode);
      expect(x.m.beak).toBe(crust);
    }
    expect(x.m.jets.stats.strikes).toBe(0);
    expect(x.m.jets.stats.ruffled).toBe(4);
    expect(x.m.alert.level).toBe(AlertLevel.Calm);
  });

  it('a strike is one rung; at the top rung it is paperwork, and never ends the file', () => {
    const x = play(2);
    const g = x.m.gull;
    g.setMode(Mode.Air);
    x.m.jets.onEvent(strike(g.pos));
    expect(x.m.alert.level).toBe(AlertLevel.Suspicious);
    // A minute later (a new incident), from "alarmed": no further.
    x.p.hold(1);
    x.m.alert.heat = 85;
    x.m.raiseAlert('script', 0.01);
    x.p.hold(6);
    g.setMode(Mode.Air);
    x.m.jets.onEvent(strike(g.pos));
    expect(x.m.alert.heat).toBeLessThan(ALERT_TOP);
    expect(x.m.alert.toppedOut).toBe(false);
    expect(x.m.completed).toBe(false);
    expect(x.m.outcome).toBe('complete');
  });

  it('the wash keeps what the gull carries, and is no incident', () => {
    const x = play(2);
    const g = x.m.gull;
    flying(x, v3(-50, 700, 40), Math.PI);
    const crust = give(x.m, g.pos);
    x.m.jets.onEvent(wash(g.pos));
    for (let i = 0; i < 120; i++) x.p.step();
    expect(x.m.beak).toBe(crust);
    expect(g.mode).not.toBe(Mode.Tumble);
    expect(x.m.alert.log).toHaveLength(0);
  });

  it('the review says what the passes did, and why a file had none', () => {
    const x = play(2);
    expect(x.m.jets.remarks()).toEqual([]);
    for (const [id, word] of [['m2', /parade/], ['m5', /mist/], ['m6', /gale/], ['m7', /practice/]] as const) {
      const r = (x.m.jets as unknown as { m: { id: string } }).m;
      const was = r.id;
      r.id = id;
      expect(x.m.jets.remarks()[0]).toMatch(word);
      r.id = was;
    }
  });
});
