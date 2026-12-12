/**
 * (U-5, after planprompt.test.ts) Files 3 and 4 have the plan on screen after the tag, as File 1 has: one line while
 * the eye on the thing is on it, one when it is elsewhere. File 3: Sorokin's glass on the Boat Float, and the Dorothy
 * May's wheelhouse. File 4: Golubev at his set, and the wheel on the cipher machine. "Go" must be true: nothing could
 * see the gull at the thing then. (middles) File 3 has a third line: the glass has moved on but Osipov, standing by
 * number nine, has his eyes on her pot; "go" comes only while he is counting the gulls.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { M4_WATER, Mission4 } from '../../src/gull/game/m4';
import { M3_STORY, M4_STORY } from '../../src/gull/game/story';
import { v3 } from '../../src/gull/game/world';
import { realTown } from './realtown';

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

describe('File 4: the plan after Golubev is tagged', () => {
  const WAIT = M4_STORY.toasts!.planWait!;
  const GO = M4_STORY.toasts!.planGo!;

  it('says wait while Golubev has the office and go when he is aft with his bearing, and go is true', () => {
    const m = new Mission4(realTown(M4_WATER), 7).init();
    m.start();
    m.gull.spawn(m.roofPerch.pos, 0);
    m.gull.perch = m.roofPerch;
    for (let i = 0; i < 60; i++) m.step(DT, NO_CONTROLS);
    expect(m.gull.isPerched()).toBe(true);
    expect([WAIT, GO]).not.toContain(m.prompt());
    const gol = m.watch.golubev;
    gol.tagged = true;
    m.completeObjective('scout');
    const said = new Set<string>();
    let goSteps = 0;
    let othersOnWheel = 0;
    for (let i = 0; i < 100 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      const p = m.prompt();
      said.add(p);
      expect(p).toBe(m.officeClear() ? GO : WAIT);
      const below = m.watch.crew.filter((c) => !m.watch.onDeck.has(c) && c !== gol && !(c === m.watch.chaikin && m.watch.atPeriscope()));
      if (gol.routineStep === 2 && below.some((c) => c.watches(m.wheel.pos))) othersOnWheel++;
      if (p === GO) {
        goSteps++;
        expect(gol.routineStep).toBe(2);
        expect(gol.watches(m.wheel.pos)).toBe(false);
        for (const c of below) expect(c.watches(m.wheel.pos)).toBe(false);
      }
    }
    expect(said).toEqual(new Set([WAIT, GO]));
    expect(goSteps).toBeGreaterThan(5 * 60);
    // "Golubev has the office" is the reason while he is aft: nobody else below has the wheel in his eye then, but for
    // a moment as he goes (measured: 8 steps of 6,000, seed 7).
    expect(othersOnWheel).toBeLessThan(30);
  });

  it('(V-12) Golubev’s plate says what the plan says of him: watching until he is aft, and the seconds are true', () => {
    const m = new Mission4(realTown(M4_WATER), 7).init();
    m.start();
    m.gull.spawn(m.roofPerch.pos, 0);
    m.gull.perch = m.roofPerch;
    const gol = m.watch.golubev;
    gol.tagged = true;
    m.completeObjective('scout');
    let shown = 0;
    let flips = 0;
    let was: boolean | undefined;
    let promised = Infinity;
    for (let i = 0; i < 100 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      const w = m.watchWindow(gol);
      if (!w) continue;
      shown++;
      // The plate's "Watching" is never beside a "go"; its "Looking away" is Golubev's part of the plan's test.
      if (w.watching) expect(m.prompt()).toBe(WAIT);
      expect(w.watching).toBe(!m.golubevAway());
      if (was !== undefined && w.watching !== was) {
        flips++;
        // It changed when the plate said it would, to within a step or two.
        expect(promised).toBeLessThan(0.1);
      }
      was = w.watching;
      promised = w.left - DT;
    }
    expect(shown).toBeGreaterThan(90 * 60);
    expect(flips).toBeGreaterThanOrEqual(2);
  });

  it('gives way to the wheel in the beak', () => {
    const m = new Mission4(realTown(M4_WATER), 7).init();
    m.start();
    m.gull.spawn(m.roofPerch.pos, 0);
    m.gull.perch = m.roofPerch;
    m.watch.golubev.tagged = true;
    m.completeObjective('scout');
    for (let i = 0; i < 60; i++) m.step(DT, NO_CONTROLS);
    expect([WAIT, GO]).toContain(m.prompt());
    m.wheel.state = ItemState.Delivered;
    expect([WAIT, GO]).not.toContain(m.prompt());
  });
});
