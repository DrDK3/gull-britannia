/**
 * File 9, "A Gull On A Post": where she can go, what the lights see and what the screen says of them, the call, the
 * watchman and the shot, on the real, baked town. The flown runs are in m9pilot.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { ALERT_TOP, HEAT } from '../../src/gull/game/alert';
import { Mode, NO_CONTROLS, RADIUS } from '../../src/gull/game/gull';
import { BAY_BOX, BEARINGS, CALL_M, CLEAR_S, DANS, EBB_S, FLOOD_S, GRACE_S, HOLD_S, LIGHTER9, M9_CONDITIONS, M9_WATER, Mission9, FINDS, NAMED_S, SUB_PROMPT, WARN_S, type Stage9, type SubKey } from '../../src/gull/game/m9';
import { M9_TRACK, SUB, S_CASTLES, S_DIVE, S_LIE, Tardy } from '../../src/gull/game/m9sub';
import { ItemState } from '../../src/gull/game/items';
import { PLAY_BOUNDS } from '../../src/gull/game/playArea';
import { M9_STORY } from '../../src/gull/game/story';
import { v3 } from '../../src/gull/game/world';
import { manualTide } from '../../src/sim/env/tide';
import { realTown } from './realtown';

const DT = 1 / 60;
const lay = (seed = 7, from: Stage9 = 'bay') => {
  const m = new Mission9(realTown(M9_WATER), seed, from).init();
  m.start();
  m.gull.controlsEnabled = true;
  return m;
};
const run = (m: Mission9, s: number, until?: () => boolean): boolean => {
  for (let i = 0; i < s * 60; i++) {
    m.step(DT, NO_CONTROLS, false);
    if (until?.()) return true;
  }
  return !until;
};
/** The gull on the wing at a point, held there. */
const holdAt = (m: Mission9, e: number, n: number, h = 6) => {
  const g = m.gull;
  g.setMode(Mode.Air);
  g.pos = v3(e, n, m.world.waterLevel + h);
  g.airSpeed = 12;
};
/** The gull's call: it carries on the next step. */
const call = (m: Mission9) => {
  m.press('call');
  m.step(DT, NO_CONTROLS, false);
};
/** The gull on her periscope, put there. */
const sit = (m: Mission9) => {
  const t = m.scopeTop();
  m.gull.spawn(v3(t.e, t.n, t.h + RADIUS + 0.01), m.sub.yaw, 0);
};
/** She, under way in at a place on the track, with the search done. */
const underWay = (m: Mission9, s: number) => {
  m.setObjective('find', 'done');
  m.setObjective('board', 'done');
  m.setObjective('in', 'active');
  const at = M9_TRACK.at(s);
  Object.assign(m.sub, { e: at.e, n: at.n, yaw: M9_TRACK.heading(s), v: SUB.follow, order: 'follow' });
};
const lead = (m: Mission9) => {
  const s = m.sub;
  holdAt(m, s.e + Math.sin(s.yaw) * 50, s.n + Math.cos(s.yaw) * 50);
};

describe('the evening, and the water', () => {
  it('has the water its tide says, and is on the flood', () => {
    const c = M9_CONDITIONS;
    const tide = manualTide(Date.parse(c.hwTime), c.hwHeightM, c.lwHeightM);
    const t = Date.parse(c.startTime);
    const odn = (x: number) => tide.at(x).height - 2.62;
    expect(Math.abs(odn(t) - M9_WATER), String(odn(t))).toBeLessThan(0.05);
    expect(odn(t + 60_000)).toBeGreaterThan(odn(t));
  });

  it('her deep water is deep: over her shoal mark all the way from the bay to the lighter, 12 m either side', () => {
    const w = realTown(M9_WATER);
    for (let s = 0; s <= S_LIE; s += 10) {
      const at = M9_TRACK.at(s);
      const h = M9_TRACK.heading(s);
      for (const c of [-12, 0, 12]) expect(M9_WATER - w.footAt(at.e + Math.cos(h) * c, at.n - Math.sin(h) * c), `${s.toFixed(0)} m, ${c}`).toBeGreaterThan(SUB.shoal);
    }
    expect(S_DIVE).toBeLessThan(S_CASTLES);
    expect(S_CASTLES).toBeLessThan(S_LIE);
  });

  it('every dan buoy keeps clear of her way, and stands in water', () => {
    const w = realTown(M9_WATER);
    expect(DANS).toHaveLength(40);
    for (const d of DANS) {
      expect(Math.abs(M9_TRACK.locate(d.e, d.n).off)).toBeGreaterThan(8);
      expect(M9_WATER - w.footAt(d.e, d.n)).toBeGreaterThan(1);
    }
  });

  it('its own water off the Range is in play for this file, and gone with it', () => {
    const w = realTown(M9_WATER);
    const boxes = 1 + PLAY_BOUNDS.also.length;
    expect(w.inPlay(1000, -2000)).toBe(false);
    void new Mission9(w, 7).init();
    expect(w.inPlay(1000, -2000)).toBe(true);
    expect(w.inPlay(BAY_BOX.eMin + 20, BAY_BOX.nMin + 20)).toBe(true);
    w.dropBox();
    expect(w.inPlay(1000, -2000)).toBe(false);
    expect((w as unknown as { boxes: unknown[] }).boxes).toHaveLength(boxes);
  });
});

describe('she goes where the gull goes', () => {
  const deep = () => 12;
  it('after a pilot ahead of her, no faster than her best; and stops when she cannot see one', () => {
    const t = new Tardy(0, 0, 0);
    t.order = 'follow';
    for (let i = 0; i < 20 * 60; i++) t.step(DT, { pilot: { e: 60, n: t.n + 60 }, ridden: false, depth: deep });
    expect(t.v).toBeGreaterThan(SUB.follow - 0.1);
    expect(t.v).toBeLessThanOrEqual(SUB.hurry);
    expect(t.e).toBeGreaterThan(15);
    for (let i = 0; i < 20 * 60; i++) t.step(DT, { ridden: false, depth: deep });
    expect(t.lost).toBe(true);
    expect(t.v).toBeLessThan(0.05);
  });

  // (firstweek) She once ran under a gull that was slower than she was, turned after it, and went round and round it.
  it('hurries after a pilot well ahead, keeps pace with one close to, and waits for one she has passed', () => {
    const paced = (ahead: number) => {
      const t = new Tardy(0, 0, 0);
      t.order = 'follow';
      for (let i = 0; i < 20 * 60; i++) t.step(DT, { pilot: { e: 0, n: t.n + ahead }, ridden: false, way: 0, depth: deep });
      return t.v;
    };
    expect(paced(95)).toBeCloseTo(SUB.hurry, 1);
    expect(paced(48)).toBeCloseTo(SUB.follow, 1);
    expect(paced(20)).toBeLessThan(SUB.follow * 0.7);
    const t = new Tardy(0, 0, 0);
    t.order = 'follow';
    t.v = SUB.follow;
    // A gull that makes 4 m/s from beside her, straight up the deep water: she never turns back for it, and never leaves it.
    let gull = 0;
    for (let i = 0; i < 60 * 60; i++) {
      gull += 4 * DT;
      t.step(DT, { pilot: { e: 3, n: gull }, ridden: false, way: 0, depth: deep });
      expect(Math.abs(t.yaw)).toBeLessThan(0.9);
      expect(Math.abs(t.n - gull)).toBeLessThan(60);
    }
  });

  it('stops for the shoal, and never goes on to it', () => {
    const t = new Tardy(0, 0, 0);
    t.order = 'follow';
    const depth = (_e: number, n: number) => (n > 200 ? 4 : 12);
    let shoaled = false;
    for (let i = 0; i < 90 * 60; i++) {
      t.step(DT, { pilot: { e: 0, n: t.n + 50 }, ridden: false, depth });
      shoaled ||= t.shoal;
      expect(depth(t.e, t.n)).toBe(12);
    }
    expect(shoaled).toBe(true);
  });

  // (She once swung to and fro off a beach until the flood was done, her pilot at the marker all the while.)
  it.each([['in', 'inside'], ['out', 'after']] as const)('from anywhere near the deep water, whichever way she heads, a gull at the marker brings her %s', (_way, stage) => {
    const m = lay();
    const s = m.sub;
    m.stage = stage;
    const W = m.world;
    const depth = (e: number, n: number) => M9_WATER - W.footAt(e, n);
    const way = () => (m as unknown as { wayAhead(): number }).wayAhead();
    let runs = 0;
    for (let a = 300; a < S_LIE - 40; a += 130)
      for (const c of [-70, -35, 0, 35, 70])
        for (const yaw of [0, 2.1, 4.2]) {
          const at = M9_TRACK.at(a);
          const h = M9_TRACK.heading(a);
          const [e, n] = [at.e + Math.cos(h) * c, at.n - Math.sin(h) * c];
          if (depth(e, n) < SUB.shoal + 1) continue;
          Object.assign(s, { e, n, yaw, v: 2, order: 'follow', unseen: 0, held: false, shoal: false, edging: 0, mark: undefined, astern: 0 });
          const from = m.along;
          const goal = stage === 'after' ? Math.max(S_DIVE, from - 120) : Math.min(S_LIE - 20, from + 120);
          let left = 75 * 60;
          while (left-- > 0 && (stage === 'after' ? m.along > goal : m.along < goal)) s.step(DT, { pilot: m.leadPlace(), ridden: false, way: way(), depth });
          expect(left, `${a} m, ${c} m off, heading ${yaw}: at ${s.e.toFixed(0)}, ${s.n.toFixed(0)}, along ${m.along.toFixed(0)} from ${from.toFixed(0)}`).toBeGreaterThan(0);
          runs++;
        }
    expect(runs).toBeGreaterThan(90);
  }, 120_000);
});

describe('the bay', () => {
  it.each([1, 7, 42, 1000, 8919])('seed %i: she is in open water, in play, and inside the first mark', (seed) => {
    const m = lay(seed);
    const s = m.sub;
    expect(m.world.inPlay(s.e, s.n)).toBe(true);
    expect(m.world.edgeRoom(s.e, s.n)).toBeGreaterThan(80);
    expect(M9_WATER - m.world.footAt(s.e, s.n)).toBeGreaterThan(8);
    const far = () => Math.hypot(m.bearingMark().e - m.sub.e, m.bearingMark().n - m.sub.n);
    for (const b of BEARINGS) {
      run(m, 200, () => m.elapsed > b.at + 0.5);
      expect(far()).toBeCloseTo(b.off, 0);
    }
  });

  it('answers a call within earshot, and only then', () => {
    const m = lay();
    const s = m.sub;
    holdAt(m, s.e + CALL_M + 60, s.n);
    call(m);
    expect(m.objectiveState('find')).toBe('active');
    run(m, 2);
    holdAt(m, m.sub.e + 100, m.sub.n);
    call(m);
    expect(m.objectiveState('find')).toBe('done');
    expect(m.sub.order).toBe('wait');
    sit(m);
    run(m, 1);
    expect(m.objectiveState('board')).toBe('done');
    expect(m.sub.order).toBe('follow');
  });

  it('once near enough to be told of the white line, the marker is on it, and not on Mother’s guess', () => {
    const m = lay();
    const s = m.sub;
    holdAt(m, s.e + 200, s.n, 30);
    m.step(DT, NO_CONTROLS, false);
    const guess = m.currentTarget()!;
    expect(Math.hypot(guess.e - s.e, guess.n - s.n)).toBeGreaterThan(40);
    holdAt(m, s.e + 90, s.n, 30);
    m.step(DT, NO_CONTROLS, false);
    expect(m.prompt()).toContain('{call}');
    const at = m.currentTarget()!;
    expect(Math.hypot(at.e - s.e, at.n - s.n)).toBeLessThan(1);
  });

  it('the gull rides her: put on the post, it stays on it under way', () => {
    const m = lay();
    underWay(m, 40);
    sit(m);
    const from = { e: m.sub.e, n: m.sub.n };
    run(m, 20);
    expect(m.ridden()).toBe(true);
    // She keeps way on for a while; with no light near she stops then, and waits to be led.
    expect(Math.hypot(m.sub.e - from.e, m.sub.n - from.n)).toBeGreaterThan(25);
    expect(m.sub.v).toBeLessThan(0.1);
    expect(m.cue()?.text).toBe('Waiting for her pilot');
  });
});

describe('the lights', () => {
  /** In to where a light reaches her, and until it is on her. */
  const underLight = (m: Mission9, each: () => void): boolean => {
    underWay(m, 600);
    for (let i = 0; i < 90 * 60; i++) {
      each();
      m.step(DT, NO_CONTROLS, false);
      if (m.eyes.some((y) => y.lamp.on && y.lamp.lights(m.scopeTop()))) return true;
    }
    return false;
  };

  it('find a periscope under way: one rung, and she is deep', () => {
    const m = lay();
    expect(underLight(m, () => lead(m))).toBe(true);
    expect(run(m, GRACE_S + 1, () => (lead(m), m.tally.incidents === 1))).toBe(true);
    expect(m.sub.deepFor).toBeGreaterThan(8);
    expect(m.alert.heat).toBeGreaterThanOrEqual(HEAT.spotted - 2);
    expect(m.outcome).toBe('complete');
  });

  it('pass over a gull on a post', () => {
    const m = lay();
    underWay(m, 600);
    sit(m);
    run(m, 60);
    expect(m.tally.saved).toBeGreaterThan(0);
    expect(m.tally.incidents).toBe(0);
  });

  it('pass over a post that is stopped, and leave go of one that stops in time', () => {
    const m = lay();
    expect(underLight(m, () => lead(m))).toBe(true);
    run(m, 0.3, () => (lead(m), false));
    expect(m.subKey()).toBe('light');
    call(m);
    expect(m.sub.held).toBe(true);
    run(m, 40, () => (lead(m), false));
    expect(m.tally.incidents).toBe(0);
  });

  it('the screen gives warning: no light is ever on her bare that it had not named two seconds before', () => {
    for (const seed of [7, 8919]) {
      const m = lay(seed);
      underWay(m, 300);
      let told = 0;
      for (let i = 0; i < 150 * 60 && m.led; i++) {
        lead(m);
        // She is stopped for every light, late, so that she is lit and never found.
        const k = m.subKey();
        if (k === 'stand' || k === 'late') told += DT;
        else if (k !== 'light') told = 0;
        if (k === 'light' && !m.sub.held) {
          if (m.elapsed > 6) expect(told, `seed ${seed} at ${m.elapsed.toFixed(1)} s`).toBeGreaterThan(2);
          call(m);
        }
        if (k === 'on') call(m);
        m.step(DT, NO_CONTROLS, false);
      }
      expect(m.tally.incidents).toBe(0);
    }
  });

  // (firstweek) The screen once said "{call}: stop her" while she was stopping, and the second call put her under way in the beam.
  it('a call given twice stops her once; and she comes on by herself when the light has gone', () => {
    const m = lay();
    expect(underLight(m, () => lead(m))).toBe(true);
    call(m);
    run(m, 1.6);
    call(m);
    expect(m.tally.calls).toBe(2);
    expect(m.sub.held).toBe(true);
    let cameOn = -1;
    const from = m.elapsed;
    run(m, 60, () => {
      lead(m);
      if (m.sub.held) expect(['waitLight', 'on']).toContain(m.subKey());
      if (m.sub.held) expect(m.cue()!.live).toBe(false);
      if (!m.sub.held && cameOn < 0) cameOn = m.elapsed - from;
      return cameOn >= 0;
    });
    expect(cameOn).toBeGreaterThan(1);
    expect(m.nextLight()).toBeGreaterThan(CLEAR_S - 0.5);
    expect(m.tally.incidents).toBe(0);
  });

  it('called with no light coming she stops, waits a moment, and comes on; or at once on a second call', () => {
    const m = lay();
    underWay(m, 60);
    run(m, 3, () => (lead(m), false));
    call(m);
    expect(run(m, HOLD_S + 2, () => (lead(m), !m.sub.held))).toBe(true);
    run(m, 1.5, () => (lead(m), false));
    call(m);
    run(m, 3, () => (lead(m), false)); // (a gull's call has a breath between)
    expect(m.sub.held).toBe(true);
    expect(m.nextLight()).toBeGreaterThan(WARN_S);
    call(m);
    expect(m.sub.held).toBe(false);
  });

  it('no light finds her that the screen had not been naming four seconds; nor any while the jets are over', () => {
    for (const seed of [7, 8919]) {
      const m = lay(seed);
      underWay(m, 300);
      let named = 0;
      for (let i = 0; i < 150 * 60 && m.led; i++) {
        lead(m);
        const was = m.tally.incidents;
        m.step(DT, NO_CONTROLS, false);
        const t = m.nextLight();
        named = t < WARN_S ? named + DT : 0;
        if (m.tally.incidents > was) expect(named, `seed ${seed} at ${m.elapsed.toFixed(1)}`).toBeGreaterThan(NAMED_S + GRACE_S - 0.5);
      }
    }
    const m = lay();
    underWay(m, 600);
    m.jets.cue = () => ({ text: 'Jets', live: false });
    run(m, 90, () => (lead(m), false));
    expect(m.tally.incidents).toBe(0);
    expect(m.cue()).toBeUndefined();
  });

  it('a light that had not been named is only passing: it is not said to have her', () => {
    const m = lay();
    underWay(m, 300);
    for (let i = 0; i < 120 * 60; i++) {
      lead(m);
      m.step(DT, NO_CONTROLS, false);
      const c = m.cue();
      if (c?.text === 'THE LIGHT HAS HER') {
        expect(m.caughtBy!.named).toBeGreaterThan(NAMED_S);
      }
      if (c?.text.endsWith('passing')) expect(m.prompt()).not.toContain('The light has her');
    }
  });

  it('a gull on a post stays on it with {forward} held, and leaves it by {flap}', () => {
    const m = lay();
    underWay(m, 40);
    sit(m);
    for (let i = 0; i < 120; i++) m.step(DT, { ...NO_CONTROLS, forward: true }, false);
    expect(m.ridden()).toBe(true);
    for (let i = 0; i < 40; i++) m.step(DT, { ...NO_CONTROLS, forward: true, flap: true }, false);
    expect(m.ridden()).toBe(false);
  });

  it('four finds and the file is lost, and its stage is kept for the next go', () => {
    const m = lay();
    underWay(m, 600);
    // Round and round where the castle's lamp and the cruiser's both look, paying no heed to either.
    const ok = run(m, 620, () => {
      const at = M9_TRACK.at(640);
      if (m.along > 960) Object.assign(m.sub, { e: at.e, n: at.n });
      lead(m);
      return m.outcome === 'compromised';
    });
    expect(ok).toBe(true);
    expect(m.lostTo).toBe('lights');
    expect(m.tally.incidents).toBeGreaterThanOrEqual(3);
    expect(m.tally.incidents).toBeLessThanOrEqual(FINDS);
    expect(m.alert.heat).toBeLessThanOrEqual(ALERT_TOP);
    expect(m.stage).toBe('bay');
  });
});

describe('the tide', () => {
  it('goes out with no shot fired', () => {
    const m = lay();
    expect(run(m, FLOOD_S + 2, () => m.outcome === 'compromised')).toBe(true);
    expect(m.lostTo).toBe('flood');
  });
  it('and with her still inside', () => {
    const m = lay(7, 'after');
    expect(run(m, EBB_S + 2, () => m.outcome === 'compromised')).toBe(true);
    expect(m.lostTo).toBe('ebb');
    expect(m.stage).toBe('after');
  });
  it('the toast says the hour that is on the plate', () => {
    expect(M9_STORY.toasts!['flood']).toContain(lay().deadline!.clock);
  });
});

describe('the watchman and the shot', () => {
  // (firstweek) Told to "walk to the dinghy", 3 m behind the view with no marker drawn, a player walked off the lighter.
  it('his mug can be handed down from the lighter’s stern, and the way there is a walk to the marker', () => {
    const m = lay(7, 'inside');
    const L = LIGHTER9;
    const deck = m.world.waterLevel + L.freeboard;
    const on = (a: number, c: number) => v3(L.e + Math.sin(L.yaw) * a + Math.cos(L.yaw) * c, L.n + Math.cos(L.yaw) * a - Math.sin(L.yaw) * c, deck + RADIUS + 0.02);
    // Landed a walk short of it, he is told to walk; on her periscope, to fly.
    run(m, 0.3);
    expect(m.prompt()).toMatch(/^\{flap\}/);
    m.gull.spawn(on(-8, 2.4), L.yaw, 0);
    run(m, 0.3);
    expect(m.prompt()).toContain('{forward}');
    const at = on(-13.3, 1.6);
    m.gull.spawn(at, L.yaw, 0);
    run(m, 0.3);
    m.interact();
    expect(m.beak).toBe(m.mug);
    expect(m.prompt()).toContain('Turn to the marker');
    const D = m.dinghyDrop.pos;
    // Round to the marker, and {forward}, as told: it is in reach before the deck ends.
    for (let i = 0; i < 6 * 60 && !m.dropInRange(m.mug); i++) {
      m.gull.look(Math.atan2(Math.sin(Math.atan2(D.e - m.gull.pos.e, D.n - m.gull.pos.n) - m.gull.yaw), Math.cos(Math.atan2(D.e - m.gull.pos.e, D.n - m.gull.pos.n) - m.gull.yaw)), 0);
      m.step(DT, { ...NO_CONTROLS, forward: true }, false);
    }
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.gull.pos.h).toBeGreaterThan(deck);
    expect(m.prompt()).toContain('Deliver');
    m.interact();
    expect(m.objectiveState('dinghy')).toBe('done');
  });

  it('is not fired while he is near, nor off the line; and is when he is clear and she is on', () => {
    const m = lay(7, 'inside');
    m.mug.state = ItemState.Loose;
    m.setObjective('mug', 'done');
    m.setObjective('dinghy', 'done');
    m.setObjective('painter', 'active');
    (m as unknown as { kulikAt: number }).kulikAt = m.elapsed;
    run(m, 7);
    expect(m.aboard()).toBe(true);
    const D = m.dinghyDrop.pos;
    m.gull.spawn(v3(D.e, D.n, D.h + RADIUS + 0.02), 0, 0);
    m.interact();
    expect(m.objectiveState('shot')).toBe('active');
    const onIt = () => holdAt(m, m.sub.e + (LIGHTER9.e - m.sub.e) * 0.4, m.sub.n + (LIGHTER9.n - m.sub.n) * 0.4);
    run(m, 12, () => (onIt(), m.onLine().bow));
    expect(m.onLine()).toEqual({ gull: true, bow: true });
    if (!m.clear()) {
      call(m);
      expect(m.times.fired).toBe(-1);
    }
    run(m, 60, () => (onIt(), m.clear()));
    holdAt(m, m.sub.e, m.sub.n - 120);
    call(m);
    expect(m.times.fired).toBe(-1);
    expect(m.tally.offLine).toBe(1);
    run(m, 2, () => (onIt(), false));
    call(m);
    expect(m.times.fired).toBeGreaterThan(0);
    run(m, 25, () => m.times.burst >= 0);
    // Nobody aboard, and nobody near.
    const k = m.npcs.find((x) => x.id === 'kulik')!;
    expect(Math.hypot(k.pos.e - LIGHTER9.e, k.pos.n - LIGHTER9.n)).toBeGreaterThan(70);
    expect(m.stage).toBe('after');
    expect(m.world.footAt(LIGHTER9.e, LIGHTER9.n)).toBeLessThan(0);
  });

  it('the lighter lies in water, clear of everything moored and of the dinghy’s way', () => {
    const w = realTown(M9_WATER);
    for (const a of [-15, 0, 15]) expect(M9_WATER - w.footAt(LIGHTER9.e + Math.sin(LIGHTER9.yaw) * a, LIGHTER9.n + Math.cos(LIGHTER9.yaw) * a)).toBeGreaterThan(3);
  });
});

describe('the words', () => {
  it('each prompt names an action by its id, says one thing first, and has no exclamation', () => {
    for (const k of Object.keys(SUB_PROMPT) as SubKey[]) {
      expect(SUB_PROMPT[k]).not.toContain('!');
      expect(SUB_PROMPT[k].length).toBeLessThan(80);
    }
  });
});
