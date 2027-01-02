/**
 * (U-5, after planprompt.test.ts) Files 3 and 4 have the plan on screen after the tag, as File 1 has: one line while
 * the eye on the thing is on it, one when it is elsewhere. File 3: Sorokin's glass on the Boat Float, and the Dorothy
 * May's wheelhouse. File 4: Golubev at his set (agent middles: all night, until his log takes him aft), and the wheel
 * on the cipher machine. "Go" must be true: nothing could
 * see the gull at the thing then. (middles) File 3 has a third line: the glass has moved on but Osipov, standing by
 * number nine, has his eyes on her pot; "go" comes only while he is counting the gulls. (wayin) File 4's hatch has
 * the same rule, in and out: "go" only while Borovsky has his back to it, and never with an eye on the hatch or the gull.
 */
import { describe, expect, it } from 'vitest';
import { Coach } from '../../src/gull/game/coach';
import { Mode, NO_CONTROLS, RADIUS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { HEARD, IN_GO, M4_WATER, Mission4, OUT_GO, OUT_WAIT_A } from '../../src/gull/game/m4';
import { DECK, FLOOR, SPOT } from '../../src/gull/game/m4boat';
import { M3_STORY, M4_STORY } from '../../src/gull/game/story';
import { v3 } from '../../src/gull/game/world';
import { realTown } from './realtown';
import { Stranger } from './stranger';

const DT = 1 / 60;

describe('File 3: the plan after Voronova is tagged', () => {
  const WAIT = M3_STORY.toasts!.planWait!;
  const GO = M3_STORY.toasts!.planGo!;
  const CALL = M3_STORY.toasts!.planCall!;

  it('says wait while the glass is on the Boat Float, and call when it has moved on but Osipov has the pot', () => {
    const m = new Mission3(realTown(M3_WATER), 7).init();
    m.start();
    m.skipTutorial();
    m.gull.spawn(m.nestPerch.pos, 0);
    m.gull.perch = m.nestPerch;
    for (let i = 0; i < 60; i++) m.step(DT, NO_CONTROLS);
    expect(m.gull.isPerched()).toBe(true);
    // Untagged: the perch's own words.
    expect([WAIT, GO, CALL]).not.toContain(m.prompt());
    m.watch.voronova.tagged = true;
    m.completeObjective('scout');
    const top = v3(m.wheelhouseTop.e, m.wheelhouseTop.n, m.wheelhouseTop.h + 0.3);
    const said = new Set<string>();
    let goSteps = 0;
    // Two sweeps of the glass (about 55 s each).
    for (let i = 0; i < 120 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      const p = m.prompt();
      said.add(p);
      expect(p).toBe(!m.glassAway() ? WAIT : m.potWatched() ? CALL : GO);
      if (p !== WAIT) {
        goSteps++;
        expect(m.spotter.sees(top)).toBe(false);
      }
    }
    // Nobody has counted the gulls: Osipov never takes his eyes off the pot.
    expect(said).toEqual(new Set([WAIT, CALL]));
    // The window is real, and not the whole sweep.
    expect(goSteps / (120 * 60)).toBeGreaterThan(0.15);
    expect(goSteps / (120 * 60)).toBeLessThan(0.85);
  });

  it('a gull that calls on "call" gets "go", and stands on the wheelhouse unread with the lid up', () => {
    const m = new Mission3(realTown(M3_WATER), 11).init();
    m.start();
    m.skipTutorial();
    m.gull.spawn(m.nestPerch.pos, 0);
    m.gull.perch = m.nestPerch;
    m.watch.voronova.tagged = true;
    m.completeObjective('scout');
    // Wait for the glass to come on to the Float and leave it again: the start of a window.
    let wasWait = false;
    for (let i = 0; i < 120 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      const go = m.prompt() === CALL;
      if (!go) wasWait = true;
      else if (wasWait) break;
    }
    expect(m.prompt()).toBe(CALL);
    m.gull.spawn(m.wheelhousePerch.pos, 0);
    m.gull.perch = m.wheelhousePerch;
    const reads = m.spotter.reads;
    m.press('call');
    for (let i = 0; i < 4 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
    }
    // He is counting: the glass is away and so are his eyes, which is the plan's "go".
    expect(m.watch.counts).toBe(1);
    expect(m.potClear()).toBe(true);
    expect(m.lidOpen).toBe(true);
    expect(m.gull.isPerched()).toBe(true);
    expect(m.spotter.reads).toBe(reads);
  });

  it('gives way to food in the beak, and stops once the tin is taken', () => {
    const m = new Mission3(realTown(M3_WATER), 7).init();
    m.start();
    m.skipTutorial();
    m.gull.spawn(m.nestPerch.pos, 0);
    m.gull.perch = m.nestPerch;
    m.watch.voronova.tagged = true;
    m.completeObjective('scout');
    for (let i = 0; i < 60; i++) m.step(DT, NO_CONTROLS);
    expect([WAIT, GO, CALL]).toContain(m.prompt());
    m.tin.state = ItemState.Delivered;
    expect([WAIT, GO, CALL]).not.toContain(m.prompt());
  });
});

describe('File 4: the plan after Golubev is tagged (middles: he does not leave his set; his log takes him aft)', () => {
  const WAIT = M4_STORY.toasts!.planWait!;
  const GO = M4_STORY.toasts!.planGo!;
  const EYES = M4_STORY.toasts!.planEyes!;
  const SPOILT = M4_STORY.toasts!.planSpoilt!;
  const PLAN = [WAIT, GO, EYES, SPOILT];

  /** On the pipe over his desk, facing `yaw`, on its feet. */
  function onTheDesk(m: Mission4, yaw = 0): void {
    const p = m.perches.find((x) => x.id === 'pipes:office')!;
    m.gull.spawn(p.pos, yaw, 0);
    m.gull.perch = p;
  }

  it('says wait all night while he is at his set; after the log, go while he is away, and go is true; then the samovar', () => {
    const m = new Mission4(realTown(M4_WATER), 7).init();
    m.start();
    m.gull.spawn(m.roofPerch.pos, 0);
    m.gull.perch = m.roofPerch;
    for (let i = 0; i < 60; i++) m.step(DT, NO_CONTROLS);
    expect(m.gull.isPerched()).toBe(true);
    expect(PLAN).not.toContain(m.prompt());
    const gol = m.watch.golubev;
    gol.tagged = true;
    m.completeObjective('scout');
    // A hundred seconds on the roof: he never leaves his set, so it is never "go".
    for (let i = 0; i < 100 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      expect(m.prompt()).toBe(WAIT);
      expect(m.golubevAway()).toBe(false);
    }
    // The log, from the pipe over his desk.
    onTheDesk(m);
    for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
    expect(m.prompt()).toBe(WAIT);
    m.step(DT, NO_CONTROLS, true);
    const said = new Set<string>();
    let goSteps = 0;
    for (let i = 0; i < 40 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      const p = m.prompt();
      said.add(p);
      expect(p).toBe(M4_STORY.toasts![m.planKey()]);
      if (p === GO) {
        goSteps++;
        expect(m.golubevAway()).toBe(true);
        for (const c of m.watch.crew) if (!m.watch.onDeck.has(c) && !(c === m.watch.chaikin && m.watch.atPeriscope())) expect(c.watches(m.wheel.pos)).toBe(false);
      }
    }
    expect(m.logSpoiled).toBe(true);
    expect(said.has(GO)).toBe(true);
    // He is away about seventeen seconds; most of it is the gull's.
    expect(goSteps).toBeGreaterThan(10 * 60);
    expect(goSteps).toBeLessThan(20 * 60);
    // Back at his set, the log spoiled: the samovar.
    expect(m.watch.golubevListening()).toBe(true);
    expect(m.prompt()).toBe(SPOILT);
  });

  it('(coordinator, note 3) a drop from the perch on the pipe over his desk lands on the log, whichever way the gull faces', () => {
    const world = realTown(M4_WATER);
    for (let k = 0; k < 8; k++) {
      const m = new Mission4(world, 7).init();
      m.start();
      m.skipTutorial();
      for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
      onTheDesk(m, (k * Math.PI) / 4);
      for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
      // {poop}, no steering.
      m.step(DT, NO_CONTROLS, true);
      for (let i = 0; i < 60 && !m.logSpoiled; i++) m.step(DT, NO_CONTROLS);
      expect(m.logSpoiled, `facing ${k * 45}°`).toBe(true);
      expect(m.stats.guardHits).toBe(0);
      expect(m.stats.questions).toBe(0);
      expect(m.watch.golubev.distractionKind()).toBe('log');
    }
  });

  it('(the lead, B-41) a drop that lands while he is looking for a noise is not wasted: he takes his log aft when he is back at his set', () => {
    const m = new Mission4(realTown(M4_WATER), 7).init();
    m.start();
    for (let i = 0; i < 12 * 60; i++) m.step(DT, NO_CONTROLS);
    const gol = m.watch.golubev;
    onTheDesk(m);
    for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
    // A noise in steel beside him: he opens his eyes and looks for it. The drop lands in that.
    m.steel(v3(gol.pos.e + 1, gol.pos.n, gol.pos.h), 3, false);
    m.step(DT, NO_CONTROLS);
    expect(m.watch.golubevListening()).toBe(false);
    m.step(DT, NO_CONTROLS, true);
    const said = new Set<string>();
    let unseen = 0;
    let away = 0;
    for (let i = 0; i < 60 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      if (!m.logSpoiled) continue;
      const k = m.planKey();
      said.add(k);
      expect(m.prompt()).toBe(M4_STORY.toasts![k]);
      // Not seen yet: the screen says so, and never that he is back at his set with only the tea left to try.
      if (m.logUnseen) {
        unseen++;
        expect(k).toBe('planLog');
      } else expect(k).not.toBe('planLog');
      if (m.watch.logAway()) away++;
    }
    expect(m.logSpoiled).toBe(true);
    expect(unseen).toBeGreaterThan(60);
    expect(m.logUnseen).toBe(false);
    // He is away with it as long as he is from a drop that finds him at his set, and "go" is said.
    expect(away).toBeGreaterThan(10 * 60);
    expect(said.has('planGo')).toBe(true);
    // Once: back at his set after it, it is the tea.
    expect(m.planKey()).toBe('planSpoilt');
    expect(m.prompt()).toBe(SPOILT);
  });

  it('(the lead, B-41) the way most come: a wingbeat in the hatch’s mouth, the pipe walked, the drop where the screen says; he is looking for the wingbeat, and takes his log aft when he is back', () => {
    for (const seed of [1967, 7]) {
      const m = new Mission4(realTown(M4_WATER), seed).init();
      m.start();
      for (let i = 0; i < 8 * 60; i++) m.step(DT, NO_CONTROLS);
      const pipe = m.perches.find((x) => x.id === 'pipes:office')!;
      // On the pipe at the hatch's end 8 s in, where the build machine's player by thumb stood when the file was lost to
      // this. Its last wingbeat inside the hull is the noise the mission makes for one (tick): the crew are out of its
      // reach, and he, listening twice as far, is not.
      m.gull.spawn(v3(-221.4, 1150.7, pipe.pos.h), 0, 0);
      m.gull.perch = undefined;
      m.steel(v3(-222.4, 1150.7, 4.5), HEARD.wings);
      m.step(DT, NO_CONTROLS);
      expect(m.heardByGolubev, `seed ${seed}`).toBe(true);
      expect(m.watch.golubevListening()).toBe(false);
      // Along the pipe to his desk on foot: he is still looking for it when the gull is there.
      for (let i = 0; i < 30 * 60 && m.gull.pos.n < 1171.75; i++) m.step(DT, { ...NO_CONTROLS, forward: true });
      expect(m.gull.pos.n).toBeGreaterThan(1171.7);
      expect(m.elapsed).toBeLessThan(22);
      expect(m.watch.golubevListening()).toBe(false);
      m.step(DT, NO_CONTROLS, true);
      for (let i = 0; i < 90; i++) m.step(DT, NO_CONTROLS);
      expect(m.logSpoiled, `seed ${seed}`).toBe(true);
      expect(m.logUnseen).toBe(true);
      expect(m.prompt()).toBe(M4_STORY.toasts!.planLog);
      let away = 0;
      let go = false;
      for (let i = 0; i < 45 * 60; i++) {
        m.step(DT, NO_CONTROLS);
        m.takeEvents();
        if (m.watch.logAway()) away++;
        if (m.planKey() === 'planGo') go = true;
      }
      expect(m.logUnseen, `seed ${seed}`).toBe(false);
      expect(away).toBeGreaterThan(10 * 60);
      expect(go).toBe(true);
      // One wingbeat is a question to him and no rung.
      expect(m.alert.level).toBe(0);
    }
  });

  // (hatchway, B-43) The build machine's player by thumb, which came down in the hatch without watching it first.
  it('(B-43) in by the hatch under Borovsky’s eye, a second’s pause, then as the screen says: one incident, and the wheel is got out', () => {
    for (const at of [6, 12, 14]) {
      const m = new Mission4(realTown(M4_WATER), 1967).init();
      const s = new Stranger(m);
      m.start();
      while (m.elapsed < at) s.step();
      // Gliding in from the west, looking at the hatch's mouth with {land} held, and a second on the ramp to read.
      const mouth = m.inside(SPOT.hatch, DECK + 0.2);
      const g = m.gull;
      g.spawn(v3(mouth.e - 14, mouth.n, mouth.h + 3), Math.PI / 2);
      g.perch = undefined;
      g.launched = true;
      g.mode = Mode.Air;
      g.airSpeed = 11;
      g.flyDir = v3(1, 0, -0.1);
      for (let i = 0; i < 300 && m.gull.mode !== Mode.Ground; i++) {
        const eye = g.eye();
        g.look(Math.atan2(mouth.e - eye.e, mouth.n - eye.n) - g.yaw, Math.atan2(mouth.h - eye.h, Math.hypot(mouth.e - eye.e, mouth.n - eye.n)) - g.pitch);
        s.step({ land: true });
      }
      expect(m.aboard(), `at ${at} s`).toBe(true);
      for (let i = 0; i < 60; i++) s.step();
      expect(m.stats.spotted, `at ${at} s: he saw it`).toBeGreaterThan(0);
      // On the pipes, where it was sent, no man below sees it for his whistle; out with the wheel, as told.
      while (m.running && m.elapsed < 200 && m.objectiveState('deliver') !== 'done') s.think();
      expect(m.objectiveState('deliver'), `at ${at} s: ${m.outcome}, ${JSON.stringify(m.alert.log)}`).toBe('done');
      expect(m.alert.incidents, `at ${at} s: ${JSON.stringify(m.alert.log)}`).toBe(1);
    }
  }, 120_000);

  it('(B-43) a whistle does not make the men below look up at the pipes; on the plates, or with the boat searched, they see the gull as before', () => {
    const noticed = (place: 'pipes' | 'plates', searched: boolean) => {
      const m = new Mission4(realTown(M4_WATER), 7).init();
      m.start();
      m.skipTutorial();
      for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
      if (searched) m.alert.raise('script', 60, m.elapsed);
      if (searched) m.alert.raise('script', 60, m.elapsed + 10);
      const a = 7;
      const on = place === 'pipes' ? m.inside({ a, c: -0.9 }, FLOOR + 1.9 + RADIUS + 0.02) : m.inside({ a, c: 0 }, FLOOR + RADIUS + 0.02);
      m.gull.spawn(on, 0, 0);
      for (const c of m.watch.crew) c.hearNoise(v3(on.e, on.n, on.h), 'whistle');
      let seen = 0;
      for (let i = 0; i < 4 * 60; i++) {
        m.step(DT, NO_CONTROLS);
        if (m.watch.crew.some((c) => c.noticing)) seen++;
      }
      return seen;
    };
    expect(noticed('pipes', false)).toBe(0);
    expect(noticed('pipes', true)).toBeGreaterThan(30);
    expect(noticed('plates', false)).toBeGreaterThan(30);
  });

  it('the wheel comes off its spindle with a click he hears at his set: a question; with him aft, nothing', () => {
    const lift = (logFirst: boolean) => {
      const m = new Mission4(realTown(M4_WATER), 7).init();
      m.start();
      m.skipTutorial();
      for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
      if (logFirst) {
        onTheDesk(m);
        for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
        m.step(DT, NO_CONTROLS, true);
        for (let i = 0; i < 9 * 60; i++) m.step(DT, NO_CONTROLS);
        expect(m.golubevAway()).toBe(true);
      }
      // Over the machine on the pipe, reaching down for the wheel (as the pilot does).
      const over = v3(m.wheel.pos.e, m.wheel.pos.n, 0);
      const pipe = m.perches.find((x) => x.id === 'pipes:office')!;
      m.gull.spawn(v3(over.e, over.n, pipe.pos.h), 0, 0);
      m.gull.perch = undefined;
      for (let i = 0; i < 20; i++) m.step(DT, NO_CONTROLS);
      const q = m.stats.questions;
      m.interact();
      expect(m.beak).toBe(m.wheel);
      for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
      return { m, q: m.stats.questions - q };
    };
    const atSet = lift(false);
    expect(atSet.m.heardByGolubev).toBe(true);
    expect(atSet.q).toBe(1);
    const aft = lift(true);
    expect(aft.m.heardByGolubev).toBe(false);
    expect(aft.q).toBe(0);
  });

  it('(after D51) on the pipe over his desk, untagged, no lesson of the file stands over "{poop} on his log"', () => {
    const m = new Mission4(realTown(M4_WATER), 7).init();
    const coach = new Coach(m, m.lessons);
    m.start();
    m.skipTutorial();
    for (let i = 0; i < 30; i++) {
      m.step(DT, NO_CONTROLS);
      coach.step(DT);
    }
    onTheDesk(m);
    for (let i = 0; i < 20 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      coach.step(DT);
      m.takeEvents();
      if (i < 30) continue;
      const p = coach.prompt();
      expect(p?.kind).toBe('action');
      expect(p?.text).toContain('on his log');
    }
    expect(m.watch.golubev.tagged).toBe(false);
  });

  it('(B-29) beside the wheel on the boards, untagged, with Golubev at his set: the plan, never "nearby, get closer"', () => {
    const m = new Mission4(realTown(M4_WATER), 7).init();
    m.start();
    m.skipTutorial();
    for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
    m.takeEvents();
    // On the office's boards, a walk from the table with the machine on it: in the prompt's range, out of the beak's.
    const at = m.inside({ a: SPOT.wheel.a + 2.4, c: SPOT.wheel.c + 1.6 }, FLOOR);
    m.gull.spawn(v3(at.e, at.n, at.h + RADIUS + 0.02), 0, 0);
    let plans = 0;
    for (let i = 0; i < 6 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      if (i < 20) continue;
      const p = m.prompt();
      expect(p, `at ${m.elapsed.toFixed(1)}`).not.toContain('nearby');
      if (PLAN.includes(p)) plans++;
    }
    expect(m.watch.golubev.tagged).toBe(false);
    expect(m.compartment()).toBe('wireless');
    expect(m.wheel.state).toBe(ItemState.Placed);
    expect(plans, 'the plan was on the screen').toBeGreaterThan(200);
  });

  it('(V-12) Golubev’s plate: no window at his set; with his log, "Looking away" and seconds that are true', () => {
    const m = new Mission4(realTown(M4_WATER), 7).init();
    m.start();
    m.skipTutorial();
    const gol = m.watch.golubev;
    gol.tagged = true;
    m.completeObjective('scout');
    for (let i = 0; i < 60 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      expect(m.watchWindow(gol)).toBeUndefined();
    }
    onTheDesk(m);
    for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
    m.step(DT, NO_CONTROLS, true);
    let shown = 0;
    let promised = Infinity;
    let ended = false;
    for (let i = 0; i < 30 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      const w = m.watchWindow(gol);
      if (!w) {
        if (shown && !ended) {
          ended = true;
          // It ended when the plate said it would, to within a step or two.
          expect(promised).toBeLessThan(0.1);
        }
        continue;
      }
      shown++;
      expect(w.watching).toBe(false);
      expect(m.golubevAway()).toBe(true);
      promised = w.left - DT;
    }
    expect(ended).toBe(true);
    expect(shown).toBeGreaterThan(12 * 60);
  });

  it('gives way to the wheel in the beak', () => {
    const m = new Mission4(realTown(M4_WATER), 7).init();
    m.start();
    m.gull.spawn(m.roofPerch.pos, 0);
    m.gull.perch = m.roofPerch;
    m.watch.golubev.tagged = true;
    m.completeObjective('scout');
    for (let i = 0; i < 60; i++) m.step(DT, NO_CONTROLS);
    expect(PLAN).toContain(m.prompt());
    m.wheel.state = ItemState.Delivered;
    expect(PLAN).not.toContain(m.prompt());
  });
});

describe('File 4: wait or go at the hatch, in and out (wayin)', () => {
  const T = M4_STORY.toasts!;
  const SEEDS = [7, 11, 23];

  /** Every step of two rounds of Borovsky's (20 s each, and a little): the line is the way's, "go" is true. */
  function round(m: Mission4, go: string, rest: string[], need: number) {
    const b = m.watch.borovsky;
    const mouth = m.inside(SPOT.hatch, DECK + 0.3);
    const said = new Set<string>();
    let goSteps = 0;
    for (let i = 0; i < 45 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      const p = m.prompt();
      said.add(p);
      expect([go, ...rest]).toContain(p);
      const plate = m.watchWindow(b);
      if (p === go) {
        goSteps++;
        // Nobody on deck has the hatch's mouth or the gull in his eye, and Borovsky's plate says so, with the time.
        expect(m.hatchWatched()).toBe(false);
        expect(m.gullWatched()).toBe(false);
        expect(b.watches(mouth)).toBe(false);
        expect(b.watches(m.gull.pos)).toBe(false);
        expect(plate?.watching).toBe(false);
        expect(plate!.left).toBeGreaterThan(need - 0.05);
      }
      // While he faces the hatch it is never "go", and his plate says he is watching.
      if (b.watches(mouth)) expect(p).not.toBe(go);
      if (plate?.watching) expect(p).not.toBe(go);
    }
    expect(said.has(go)).toBe(true);
    expect(said.has(rest[0]!)).toBe(true);
    return goSteps / (45 * 60);
  }

  for (const seed of SEEDS) {
    it(`seed ${seed}: in, from the bow perch: wait while he faces the hatch, go while his back is turned`, () => {
      const m = new Mission4(realTown(M4_WATER), seed).init();
      m.start();
      m.skipTutorial();
      const bow = m.perches.find((p) => p.id === 'bow')!;
      m.gull.spawn(bow.pos, 0);
      m.gull.perch = bow;
      m.watchedHatch = true;
      const share = round(m, T.inGo!, [T.inWait!, T.inSeen!], IN_GO);
      // About a quarter of his round: a back a first-timer can use, and not the whole of it.
      expect(share).toBeGreaterThan(0.15);
      expect(share).toBeLessThan(0.5);
    });

    it(`seed ${seed}: out, with the wheel at the foot of the hatch: the same`, () => {
      const m = new Mission4(realTown(M4_WATER), seed).init();
      m.start();
      m.skipTutorial();
      for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
      const pipe = m.perches.find((x) => x.id === 'pipes:office')!;
      m.gull.spawn(v3(m.wheel.pos.e, m.wheel.pos.n, pipe.pos.h), 0, 0);
      m.gull.perch = undefined;
      for (let i = 0; i < 20; i++) m.step(DT, NO_CONTROLS);
      m.interact();
      expect(m.beak).toBe(m.wheel);
      const wait = m.inside({ a: OUT_WAIT_A, c: -0.9 }, 0);
      m.gull.spawn(v3(wait.e, wait.n, pipe.pos.h), 0, 0);
      for (let i = 0; i < 20; i++) m.step(DT, NO_CONTROLS);
      expect(m.onPipes()).toBe(true);
      const share = round(m, T.outGo!, [T.outWait!, T.outSeen!], OUT_GO);
      expect(share).toBeGreaterThan(0.1);
      expect(share).toBeLessThan(0.5);
    });
  }
});
