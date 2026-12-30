/**
 * (W-1, the sixth review; the lead) File 6 for a first-time player. The way up to the College is marked low and goes
 * round the College's end; the plan at the Colonel's window is on the screen, and says "go" only when no eye will be on
 * the tray until the gull is out; {land} at the marker comes down at the marker's own place (not on the Adjutant's rail,
 * which is on the way); the warrant in the beak is never offered to be set down, and what to do with it is said by
 * where the gull is; the two waits after the hand-over are said; and the gale rises after the first leg and is never a
 * wall low down. The literal stranger plays it all in strangerFinishes6.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { AlertLadder, AlertLevel } from '../../src/gull/game/alert';
import { Coach } from '../../src/gull/game/coach';
import { GuardState } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS, RADIUS, flapLimit, type GullControls } from '../../src/gull/game/gull';
import { HAND, M6_WATER, Mission6, PAV, PAV_FLOOR, PAV_PLAN, PLAN_6, RAIL_HOP_M, UPWIND, WIND_STEPS } from '../../src/gull/game/m6';
import { M6_WAY, WAY } from '../../src/gull/game/m6route';
import { createMission } from '../../src/gull/game/operations';
import { toast } from '../../src/gull/game/story';
import { dist, dist2d, v3, type V3 } from '../../src/gull/game/world';
import { fresh, inAtTheWindow } from './m6pilot';
import { realTown } from './realtown';
import { Stranger } from './stranger';

const DT = 1 / 60;
const say = (key: string) => toast('m6', key);

function mission(seed = 7): Mission6 {
  const m = new Mission6(realTown(M6_WATER), seed).init();
  m.start();
  return m;
}

function run(m: Mission6, seconds: number, c: Partial<GullControls> = {}, until?: () => boolean): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c });
    m.takeEvents();
    if (until?.()) return true;
    if (m.finished) break;
  }
  return until ? until() : true;
}

function standAt(m: Mission6, p: V3, yaw = 0): void {
  m.gull.spawn(v3(p.e, p.n, p.h + RADIUS + 0.02), yaw);
}

/** In the air at a point, flying: as a test puts a gull there. */
function flyAt(m: Mission6, p: V3, yaw = 0): void {
  const g = m.gull;
  g.spawn(p, yaw);
  g.setMode(Mode.Air);
  g.launched = true;
  g.flyDir = g.lookDir();
  g.airSpeed = 12;
}

const pav = (a: number, c: number, h = PAV_FLOOR) => {
  const q = PAV.at(a, c);
  return v3(q.e, q.n, h);
};
const balustrade = () => pav(PLAN_6.rail.a, PLAN_6.rail.c, PAV_PLAN.rail.top);
const unit = (from: V3, to: V3): V3 => {
  const d = Math.max(dist(from, to), 1e-6);
  return v3((to.e - from.e) / d, (to.n - from.n) / d, (to.h - from.h) / d);
};

/** The warrant in the beak, as the file's own two pulls put it there, on a doze. */
function withTheWarrant(seed = 7): Mission6 {
  const m = mission(seed);
  expect(run(m, 80, {}, () => m.asleep && m.grushkov.stepTimeLeft > 6)).toBe(true);
  standAt(m, pav(2.35, 3.9), Math.PI);
  m.interact();
  run(m, 0.3);
  m.interact();
  run(m, 0.3);
  expect(m.beak).toBe(m.warrant);
  return m;
}

describe('File 6: the way up to the College (W-1)', () => {
  it('is marked low: each mark a metre over what is drawn, and the last pieces round the College’s end, under the wing’s floor', () => {
    const m = mission();
    const W = m.world;
    run(m, 0.05);
    const t0 = m.currentTarget()!;
    expect(dist2d(t0, M6_WAY[0]!)).toBeLessThan(0.1);
    for (const p of M6_WAY) {
      expect(W.inPlay(p.e, p.n), `${p.e}, ${p.n}`).toBe(true);
      // On the ground or a lawn, not on a roof or in a tree.
      expect(W.cellTop(p.e, p.n) - W.groundAt(p.e, p.n), `${p.e}, ${p.n}`).toBeLessThan(2);
    }
    // From the fourth mark on, to the terrace before his window: nothing a gull is lifted over into the gale.
    const sill = pav(PLAN_6.sill.a, PLAN_6.sill.c);
    const pts = [...M6_WAY.slice(3), sill];
    let top = -Infinity;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      const n = Math.ceil(Math.hypot(b.e - a.e, b.n - a.n) / 2);
      for (let k = 0; k <= n; k++) top = Math.max(top, W.cellTop(a.e + ((b.e - a.e) * k) / n, a.n + ((b.n - a.n) * k) / n));
    }
    expect(top).toBeLessThan(PAV_FLOOR + 2);
  });

  it('the marker goes on mark by mark, and at the wing it is his window and the line is to come down', () => {
    const m = mission();
    const W = m.world;
    for (let i = 0; i < M6_WAY.length; i++) {
      const p = M6_WAY[i]!;
      flyAt(m, v3(p.e, p.n, W.cellTop(p.e, p.n) + 4), -0.4);
      run(m, 0.05);
      const t = m.currentTarget()!;
      // The next mark, or the one after where two are within the way's reach of each other; after the last, his window.
      const ahead = [...M6_WAY.slice(i + 1, i + 3), pav(PLAN_6.sill.a, PLAN_6.sill.c)].slice(0, 2);
      expect(Math.min(...ahead.map((q) => dist2d(t, q))), `past mark ${i}`).toBeLessThan(0.1);
      expect(m.onTheWay(), `mark ${i}`).toBe(dist2d(m.gull.pos, PAV.at(1, 0)) >= WAY.there);
    }
    // 20 m short of the wing, low: the way is over. (O-100) Up the gale the line is still how to fly, until {land}
    // will reach (UPWIND.near); with no gale on it, and in any wind inside that reach, the line is to come down.
    const near = pav(22, 4, PAV_FLOOR + 5);
    flyAt(m, near, 0);
    run(m, 0.05);
    expect(m.onTheWay()).toBe(false);
    expect(m.planKey()).toBe(m.upwindShown() ? undefined : 'planAir');
    expect(m.prompt()).toBe(m.upwindShown() ? say('upwind') : say('planAir'));
    const nearer = pav(15, 4, PAV_FLOOR + 5);
    expect(dist2d(nearer, pav(PLAN_6.sill.a, PLAN_6.sill.c))).toBeLessThan(UPWIND.near);
    flyAt(m, nearer, 0);
    run(m, 0.05);
    expect(m.onTheWay()).toBe(false);
    expect(m.upwindShown()).toBe(false);
    expect(m.planKey()).toBe('planAir');
    expect(m.prompt()).toBe(say('planAir'));
  });

  it('the first lesson says how, kiting is not taught tonight, and the gale comes after the first leg', () => {
    const m = mission();
    const ids = new Coach(m).lessons.map((l) => l.id);
    expect(ids[0]).toBe('upwind');
    expect(ids).not.toContain('kite');
    expect(m.lessons[0]!.text).toBe(say('upwind'));
    expect(say('upwind')).toMatch(/^Fly low\b.*hold \{forward\}/);
    expect(WIND_STEPS[0].at).toBeGreaterThanOrEqual(120);
    expect(WIND_STEPS[0].kn).toBe(28);
  });

  it('flapping hard in File 6, a gull makes way into a gale up to eighteen metres a second, and none into twenty-three', () => {
    // Unchanged below the gale, with the rule or without: the breeze's help, to its most at 11 m/s.
    for (const way of [false, true]) {
      expect(flapLimit(17.5, 0, way)).toBeCloseTo(17.5, 6);
      expect(flapLimit(17.5, 11, way)).toBeCloseTo(21.1, 6);
      expect(flapLimit(17.5, 13.2, way)).toBeCloseTo(18.4, 6);
    }
    for (const hw of [15, 16, 17, 18]) expect(flapLimit(17.5, hw, true) - hw, `${hw} m/s`).toBeGreaterThanOrEqual(3.5 - 1e-9);
    expect(flapLimit(17.5, 20.5, true) - 20.5).toBeGreaterThan(0);
    expect(flapLimit(17.5, 20.5, true) - 20.5).toBeLessThan(3.5);
    for (const hw of [23, 26, 30]) expect(flapLimit(17.5, hw, true) - hw, `${hw} m/s`).toBeCloseTo(-1, 6);
    // It is File 6's rule and no other file's: free flight's gale is the bird's own (tests/gull/weather.test.ts).
    for (const hw of [19.5, 21, 23, 30]) expect(flapLimit(17.5, hw) - hw, `${hw} m/s, the bird's own`).toBeCloseTo(-1, 6);
    expect(flapLimit(17.5, 17) - 17).toBeCloseTo(1.4, 6);
    expect(createMission('m6', realTown(), 5).gull.galeWay).toBe(true);
    for (const id of ['m1', 'm4', 'free'] as const) expect(createMission(id, realTown(), 5).gull.galeWay, id).toBe(false);
  });
});

describe('File 6: the plan at the Colonel’s window (W-1)', () => {
  it('"go" is on the screen only while no eye will be on the tray until the gull is out', () => {
    for (const seed of [7, 1000, 24757]) {
      const m = mission(seed);
      standAt(m, balustrade(), 0);
      const seen = new Set<string>();
      let goes = 0;
      for (let i = 0; i < 200 * 60; i++) {
        m.step(DT, { ...NO_CONTROLS });
        m.takeEvents();
        const k = m.planKey();
        if (!k) continue;
        seen.add(k);
        const o = m.orderly;
        if (k === 'planGo') {
          goes++;
          expect(m.asleep, `seed ${seed} at ${m.elapsed.toFixed(1)}`).toBe(true);
          expect(m.grushkov.stepTimeLeft, `seed ${seed} at ${m.elapsed.toFixed(1)}`).toBeGreaterThanOrEqual(PLAN_6.doze - 1e-6);
          const atDoor = o.state === GuardState.Routine && o.routineStep === 0 && o.atStep && o.stepTimeLeft >= PLAN_6.orderly - 1e-6;
          expect(atDoor || o.distractionKind() === 'tea', `seed ${seed} at ${m.elapsed.toFixed(1)}: the orderly`).toBe(true);
          expect(m.prompt()).toBe(say('planGo'));
        } else if (k === 'planWait') {
          expect(m.asleep).toBe(false);
          expect(m.prompt()).toBe(say('planWait'));
        } else if (k === 'planLate') expect(m.asleep).toBe(true);
      }
      expect(goes, `seed ${seed}: never "go" in 200 s`).toBeGreaterThan(60);
      expect([...seen].sort(), `seed ${seed}`).toEqual(expect.arrayContaining(['planGo', 'planWait']));
      // On the balustrade a gull is weather to him.
      expect(m.stats.spotted, `seed ${seed}`).toBe(0);
    }
  });

  it('a gull that goes in at "go" has the warrant and is out unseen', () => {
    for (const seed of [7, 1000]) {
      const f = fresh(seed);
      const { m, p } = f;
      standAt(m, balustrade(), 0);
      expect(p.wait(200, () => m.planKey() === 'planGo'), `seed ${seed}: no "go"`).toBe(true);
      const t = m.elapsed;
      expect(inAtTheWindow(f), `seed ${seed}: ${p.log.join(' | ')}`).toBe(true);
      expect(m.beak).toBe(m.warrant);
      expect(m.warrantHow).toBe('doze');
      expect(m.stats.spotted, `seed ${seed}`).toBe(0);
      expect(m.elapsed - t, `seed ${seed}: in and out`).toBeLessThan(PLAN_6.doze + 3);
    }
  });

  it('(B-28) on the wing’s roof over his window the plan is off and down, awake or asleep, and never "in with {forward}"', () => {
    const m = mission();
    standAt(m, pav(2, 4, PAV_FLOOR + 3.8), 0);
    run(m, 0.5);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.gull.pos.h, 'on the roof').toBeGreaterThan(PAV_PLAN.rail.top + PLAN_6.over + 1);
    let dozes = 0;
    let wakes = 0;
    for (let i = 0; i < 120 * 60; i++) {
      m.step(DT, { ...NO_CONTROLS });
      m.takeEvents();
      if (m.officeClear()) dozes++;
      else if (!m.asleep) wakes++;
      expect(m.planKey(), `at ${m.elapsed.toFixed(1)}`).toBe('planOver');
      expect(m.prompt()).toBe(say('planOver'));
    }
    expect(dozes, 'the window was open for some of it').toBeGreaterThan(60);
    expect(wakes).toBeGreaterThan(60);
    // A step lower, on the balustrade, the plan is the window's as before.
    standAt(m, balustrade(), 0);
    run(m, 0.2);
    expect(['planGo', 'planWait', 'planLate']).toContain(m.planKey());
  });

  it('(B-28) the literal stranger on that roof is down on the balustrade by his window inside half a minute', () => {
    for (const seed of [7, 1000]) {
      const m = mission(seed);
      m.skipTutorial();
      run(m, 0.5);
      standAt(m, pav(2, 4, PAV_FLOOR + 3.8), 0);
      const s = new Stranger(m);
      const seen: string[] = [];
      s.each = () => {
        const p = s.coach.prompt()?.text ?? '';
        if (seen.at(-1)?.split(' | ')[1] !== p) seen.push(`${m.elapsed.toFixed(0)} ${m.gull.pos.h.toFixed(1)} | ${p}`);
      };
      const rail = balustrade();
      const down = () => m.gull.mode === Mode.Ground && m.gull.pos.h < PAV_PLAN.rail.top + PLAN_6.over && dist2d(m.gull.pos, rail) < 3;
      const t0 = m.elapsed;
      while (!down() && m.elapsed < t0 + 30) s.play(m.elapsed + 0.25);
      expect(down(), `seed ${seed}:\n${seen.slice(0, 30).join('\n')}`).toBe(true);
      expect(seen.some((x) => x.endsWith(say('planOver'))), `seed ${seed}`).toBe(true);
    }
  });

  it('in his office the marker is the warrant while he sleeps and the way out when he wakes, and with the warrant the way out', () => {
    const m = mission();
    expect(run(m, 80, {}, () => !m.asleep && m.grushkov.stepTimeLeft > 8 && m.elapsed > 5)).toBe(true);
    standAt(m, pav(2.35, 3.9), Math.PI);
    run(m, 0.05);
    expect(m.inOffice()).toBe(true);
    expect(m.planKey()).toBe('planAwake');
    expect(dist2d(m.currentTarget()!, pav(PLAN_6.out.a, PLAN_6.out.c))).toBeLessThan(0.1);
    const w = withTheWarrant();
    expect(w.planKey()).toBe('planOut');
    expect(w.prompt()).toBe(say('planOut'));
    expect(dist2d(w.currentTarget()!, pav(PLAN_6.out.a, PLAN_6.out.c))).toBeLessThan(0.1);
  });
});

describe('File 6: {land} at the marker (W-1)', () => {
  it('coming up to the Colonel’s window a gull is put on his balustrade, never on the Adjutant’s rail beside the line', () => {
    const m = mission();
    const rail = balustrade();
    // Where the review's stranger was taken to her rail from: 20 m out, 7 m up, her rail nearer than his window.
    for (const from of [v3(-742.4, 993.3, 80.2), v3(-740.5, 985.0, 83.0), v3(-747.0, 992.0, 78.0), v3(-752.0, 990.0, 77.0)]) {
      flyAt(m, from, 0);
      run(m, 0.02);
      const here = m.gull.pos;
      const look = unit(here, m.currentTarget()!);
      const p = m.findPerch(here, look, 18, 42);
      expect(p?.id, `from ${from.e}, ${from.n}`).not.toBe('voronova');
      if (dist(here, rail) < 17) expect(p?.id, `from ${from.e}, ${from.n}`).toBe('drop:rail');
    }
    // Looking at her rail, it is her rail.
    const v = m.perches.find((x) => x.id === 'voronova')!;
    const from = v3(v.pos.e + 1, v.pos.n - 10, v.pos.h + 5);
    flyAt(m, from, 0);
    run(m, 0.02);
    expect(m.findPerch(m.gull.pos, unit(m.gull.pos, v.pos), 18, 42)?.id).toBe('voronova');
  });

  it('with the warrant, it is the rail in front of Borovsky', () => {
    const m = withTheWarrant();
    const b = m.borovsky.pos;
    flyAt(m, v3(b.e + 5, b.n - 11, b.h + 6), 0);
    run(m, 0.02);
    const here = m.gull.pos;
    expect(m.findPerch(here, unit(here, m.currentTarget()!), 18, 42)?.id).toBe('pontoon');
  });
});

describe('File 6: the warrant in the beak (W-1)', () => {
  it('is never offered to be set down: the line says where it goes, by where the gull is', () => {
    const m = withTheWarrant();
    const b = m.borovsky.pos;
    // In the air over the town, the pontoon down the wind.
    flyAt(m, v3(-500, 700, 60), 2.6);
    run(m, 0.05);
    expect(m.prompt()).toBe(say('toBorovsky'));
    expect(m.prompt()).not.toMatch(/Set down/);
    expect(dist2d(m.currentTarget()!, b)).toBeLessThan(0.1);
    // Past it, down the wind of him: back up low.
    flyAt(m, v3(b.e + 60, b.n - 130, 12), -0.4);
    run(m, 0.3);
    expect(m.prompt()).toBe(say('upwind'));
    // On the pontoon's boards beside him: the hop up to the rail.
    standAt(m, v3(b.e - 4, b.n - 0.4, b.h));
    run(m, 0.05);
    expect(dist2d(m.gull.pos, b)).toBeLessThan(RAIL_HOP_M);
    expect(m.prompt()).toBe(say('hopRail'));
    // On the rail in front of him: wait, then into his hand.
    const rail = m.perches.find((x) => x.id === 'pontoon')!;
    standAt(m, rail.pos, Math.PI);
    run(m, 0.05);
    expect(m.onQueueRail()).toBe(true);
    expect(dist2d(m.gull.pos, b)).toBeLessThan(HAND.reach + 1);
    expect(m.prompt()).toMatch(/^Wait on the rail|^\{interact\} Into Borovsky/);
    expect(run(m, 40, {}, () => /^\{interact\} Into Borovsky/.test(m.prompt()))).toBe(true);
    m.interact();
    run(m, 0.1);
    expect(m.givenAt).toBeGreaterThan(0);
  });

  it('set down on the way, it has the marker back', () => {
    const m = withTheWarrant();
    // Out on the terrace, and down it goes.
    standAt(m, pav(4.6, 0.5), 0);
    run(m, 0.9); // (landfall) longer than a second tap: miss.ts SET_DOWN_AFTER_S
    m.interact();
    run(m, 0.5);
    expect(m.beak).toBeUndefined();
    expect(dist(m.currentTarget()!, m.warrant.pos)).toBeLessThan(0.5);
  });
});

describe('File 6: the two waits after the hand-over (W-1)', () => {
  it('beside Mrs Wimbush until the broadcast: the marker is her roof and does not give way, and the line says wait', () => {
    const m = withTheWarrant();
    (m as unknown as { give(): void }).give();
    run(m, 0.1);
    const roof = m.perches.find((x) => x.id === 'office')!;
    expect(m.objectiveState('key')).toBe('active');
    flyAt(m, v3(roof.pos.e + 30, roof.pos.n + 60, roof.pos.h + 10), 3.4);
    run(m, 0.05);
    expect(dist(m.currentTarget()!, roof.pos)).toBeLessThan(0.1);
    expect(m.prompt()).toBe(say('toOffice'));
    standAt(m, roof.pos, 0);
    run(m, 0.05);
    expect(dist(m.currentTarget()!, roof.pos)).toBeLessThan(0.1);
    expect(m.prompt()).toBe(say('waitKey'));
  });
});

describe('File 6: its night is not the moment that matters (W-1)', () => {
  // The quiet HUD puts lessons' prompts, the wind mark and the toasts away while the garrison is roused (game.ts,
  // HudState.climax). File 6 stands on "searching" from its first second: read by the level alone, nothing the file
  // teaches was ever on a player's screen.
  it('a ladder is roused at "searching", unless that is where the file stands', () => {
    const calm = new AlertLadder();
    expect(calm.standingLevel).toBe(AlertLevel.Calm);
    expect(calm.roused).toBe(false);
    calm.raise('script', 40, 0);
    expect(calm.name).toBe('suspicious');
    expect(calm.roused).toBe(false);
    calm.raise('script', 40, 100);
    expect(calm.name).toBe('searching');
    expect(calm.roused).toBe(true);

    const m = mission();
    expect(m.alert.name).toBe('searching');
    expect(m.alert.standingLevel).toBe(AlertLevel.Searching);
    expect(m.alert.roused).toBe(false);
    run(m, 20, { flap: true, forward: true });
    expect(m.alert.roused).toBe(false);
    m.alert.raise('script', 40, m.elapsed);
    expect(m.alert.name).toBe('alarmed');
    expect(m.alert.roused).toBe(true);
  });
});
