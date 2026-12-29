/**
 * File 4's rules, one at a time, on the real, baked town at Sandquay with S-197 alongside: where everything stands,
 * the stores' clock and Borovsky's window, steel that carries sound, the captain who will not see, the pipes nobody
 * looks at, the heavy wheel, the log, the samovar and the lever, the Marshal, and the hatch shutting. These tests may
 * put the gull where they want it (the routes in m4pilot.test.ts may not).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRIEFINGS, OPERATIONS } from '../../src/gull/app/briefings';
import { RULES, fileRecord } from '../../src/gull/game/awards';
import { Chronicle } from '../../src/gull/game/chronicle';
import { Coach } from '../../src/gull/game/coach';
import { GuardState, type Guard } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS, RADIUS, type GullControls } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { GOLUBEV_EARS, HEARD, M4_CONDITIONS, M4_WATER, Mission4 } from '../../src/gull/game/m4';
import { BRIDGE, DECK, FITTINGS, FLOOR, FRAME, SPOT } from '../../src/gull/game/m4boat';
import { CRATES, CYCLE, ON_DECK, TEA_TIME } from '../../src/gull/game/m4watch';
import { OPERATION_IDS, conditionsFor, createMission } from '../../src/gull/game/operations';
import { M4_STORY } from '../../src/gull/game/story';
import { manualTide } from '../../src/sim/env/tide';
import { v3, type V3 } from '../../src/gull/game/world';
import { realTown } from './realtown';

const DT = 1 / 60;
const ROOT = join(__dirname, '../..');

function mission(seed = 7): Mission4 {
  const m = new Mission4(realTown(M4_WATER), seed).init();
  m.start();
  return m;
}

function run(m: Mission4, seconds: number, c: Partial<GullControls> = {}, until?: () => boolean): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c });
    m.takeEvents();
    if (until?.()) return true;
  }
  return until ? until() : true;
}

/** A point in the boat's frame at a height. */
const at = (a: number, c: number, h: number): V3 => {
  const p = FRAME.at(a, c);
  return v3(p.e, p.n, h);
};

/** Stand the gull with its feet at a point, facing a heading. */
function standAt(m: Mission4, p: V3, yaw = 0): void {
  m.gull.spawn(v3(p.e, p.n, p.h + RADIUS + 0.02), yaw);
}

/** Up on the pipe run in the galley, where nobody looks. */
function hide(m: Mission4): void {
  const pipes = FITTINGS[0]!;
  standAt(m, at(-18.5, (pipes.c0 + pipes.c1) / 2, pipes.top), FRAME.heading(1, 0));
}

const guard = (m: Mission4, id: string) => m.guards.find((g) => g.id === id)!;
/** Keep a man where he is, facing a way, for a test: his routine a single long step. */
function pin(g: Guard, yaw: number, wait = 600): void {
  g.setRoutine([{ e: g.pos.e, n: g.pos.n, yaw, wait, anim: 'idle', label: 'test' }]);
  g.jumpToStep(0);
}

describe('File 4: registered', () => {
  it('is an operation of its own, on its own evening: dusk, high water, a fresh westerly', () => {
    expect(OPERATION_IDS).toContain('m4');
    expect(conditionsFor('m4')).toBe(M4_CONDITIONS);
    expect(M4_CONDITIONS.windKn).toBeGreaterThanOrEqual(16);
    expect(M4_CONDITIONS.windKn).toBeLessThanOrEqual(18);
    expect(M4_CONDITIONS.windFromDeg).toBe(270);
    // Sunday 11 June 1967, the sky set a little before the fiction's 21.10 BST; the water at its start is what the boat is built round.
    expect(M4_CONDITIONS.startTime).toBe('1967-06-11T19:45:00Z');
    const tide = manualTide(Date.parse(M4_CONDITIONS.hwTime), M4_CONDITIONS.hwHeightM, M4_CONDITIONS.lwHeightM);
    const odn = (t: number) => tide.at(t).height - 2.62;
    expect(Math.abs(odn(Date.parse(M4_CONDITIONS.startTime)) - M4_WATER)).toBeLessThan(0.05);
    // It falls a hand's breadth in a quarter of an hour: the boat stays dry inside and level with the jetty.
    expect(M4_WATER - odn(Date.parse(M4_CONDITIONS.startTime) + 15 * 60e3)).toBeLessThan(0.2);
    const m = createMission('m4', realTown(M4_WATER));
    expect(m).toBeInstanceOf(Mission4);
    expect(m.title).toBe('Watch Your Steppe');
  });

  it('comes fourth on the title screen, after File 3, with its briefing from the story', () => {
    expect(OPERATIONS.map((o) => o.id).slice(0, 4)).toEqual(['m1', 'm2', 'm3', 'm4']);
    expect(OPERATIONS[3]!.playable).toBe(true);
    expect(BRIEFINGS['m4']!.short).toBe(M4_STORY.briefing.brief);
    expect(BRIEFINGS['m4']!.orders.length).toBe(4);
  });

  it('asks the story for every one of its beats, and its objectives are the story’s', () => {
    // handoff: (squad) No. 4 Section's beats are played by beats.ts.
    const src = ['m4.ts', 'm4watch.ts', 'beats.ts'].map((f) => readFileSync(join(ROOT, 'src/gull/game', f), 'utf8')).join('\n');
    for (const b of M4_STORY.radio) expect(src.includes(`'${b.id}'`), b.id).toBe(true);
    const m = mission();
    expect(m.objectives.map((o) => o.id)).toEqual(M4_STORY.objectives.map((o) => o.id));
    for (const o of m.objectives) expect(o.text).toBe(M4_STORY.objectives.find((x) => x.id === o.id)!.text);
  });

  it('files its end: a rule for every personnel entry, the intercept, and Form 7G', () => {
    expect(RULES.m4).toBeDefined();
    for (const p of M4_STORY.personnel) expect(RULES.m4!.awards[p.id], p.id).toBeTypeOf('function');
    const m = mission();
    const r = m.computeResults();
    const rec = fileRecord(m, new Chronicle(m).facts, { ...r, outcome: 'complete' })!;
    expect(rec.intercept.heading).toBe(M4_STORY.intercept.heading);
    // Without the lever, the log records the inspection instead.
    expect(rec.intercept.body.some((l) => /Marshal aboard/.test(l))).toBe(true);
    expect(rec.undecided).toEqual([]);
  });
});

describe('File 4: the place', () => {
  it('everyone stands on something: the chain and Borovsky on the jetty and casing, the crew on the plates', () => {
    const m = mission();
    const W = m.world;
    for (const g of m.watch.chain) expect(W.supportUnder(v3(g.pos.e, g.pos.n, g.pos.h + 0.5), 0.2).h, g.id).toBeCloseTo(DECK, 1);
    expect(m.watch.borovsky.pos.h).toBeCloseTo(DECK, 2);
    for (const g of m.watch.crew) {
      expect(g.pos.h, g.id).toBeCloseTo(FLOOR, 2);
      expect(m.aboard(v3(g.pos.e, g.pos.n, g.pos.h + 1)), g.id).toBe(true);
    }
    // Mrs Wimbush's roof is the hotel's, and the gull starts beside her on it.
    expect(m.roof.pos.h).toBeGreaterThan(9);
    expect(m.gull.mode).toBe(Mode.Ground);
    run(m, 1);
    expect(m.gull.pos.h).toBeGreaterThan(9);
  });

  it('below decks the plates are dry and the air still, though they lie under the river', () => {
    const m = mission();
    expect(FLOOR).toBeLessThan(m.world.waterLevel);
    standAt(m, at(6, 0.6, FLOOR), 0);
    run(m, 1);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.onPlates()).toBe(true);
    expect(m.compartment()).toBe('crew');
    const w = m.world.wind(m.gull.pos.e, m.gull.pos.n, m.gull.pos.h);
    expect(Math.hypot(w.e, w.n, w.h)).toBe(0);
    // Outside, over the jetty, it blows: a westerly of about seventeen knots at ten metres.
    const o = at(0, 8, DECK + 10);
    const wo = m.world.wind(o.e, o.n, o.h);
    expect(Math.hypot(wo.e, wo.n)).toBeGreaterThan(5);
  });

  it('has six named perches or more, each on something solid', () => {
    const m = mission();
    const ids = m.perches.map((p) => p.id);
    for (const id of ['roof', 'bridge', 'crates', 'pipes', 'hammock', 'lamp', 'bow']) expect(ids).toContain(id);
    for (const p of m.perches) {
      const s = m.world.supportUnder(v3(p.pos.e, p.pos.n, p.pos.h + RADIUS + 0.05), RADIUS);
      expect(s.water, p.id).toBe(false);
      expect(Math.abs(s.h - p.pos.h), p.id).toBeLessThan(0.15);
    }
    // The bridge looks down the tower's shaft; the lamp over the berth sees the hatch.
    const lamp = m.perches.find((p) => p.id === 'lamp')!;
    expect(m.lineOfSight(v3(lamp.pos.e, lamp.pos.n, lamp.pos.h + 0.4), at(SPOT.hatch.a, SPOT.hatch.c, DECK + 0.3))).toBe(true);
    expect(m.perches.find((p) => p.id === 'bridge')!.pos.h).toBeCloseTo(BRIDGE, 2);
  });
});

describe('File 4: the stores are the clock', () => {
  it('a crate goes down about every twenty seconds: all twenty-four in eight minutes, then the hatch shuts', () => {
    const m = mission();
    const W = m.watch;
    expect(W.crates).toBe(CRATES);
    expect(m.deadline?.clock).toBe('21.26');
    run(m, 60);
    expect(W.crates).toBe(CRATES - 3);
    run(m, 600, {}, () => W.hatchShut);
    expect(m.elapsed).toBeGreaterThan(CRATES * CYCLE - 30);
    expect(m.elapsed).toBeLessThan(CRATES * CYCLE + 30);
    expect(m.hatchOpen).toBe(false);
  });

  it('the hatch shut with the wheel aboard is Compromised: the gull goes out on the quay in a potato bucket', () => {
    const m = mission();
    let finished = false;
    for (let i = 0; i < 600 * 60 && !finished; i++) {
      m.step(DT, NO_CONTROLS);
      for (const e of m.takeEvents()) if (e.type === 'finished') finished = true;
    }
    expect(m.outcome).toBe('compromised');
    expect(m.inBucket).toBe(true);
    expect(m.bucket.visible).toBe(true);
    expect(m.wheel.state).toBe(ItemState.Placed);
    expect(m.computeResults().debrief).toMatch(/potato bucket/);
    // The deck log says what happened: the wheel is present, the bird put ashore (it used to say the wheel was gone).
    const rec = fileRecord(m, new Chronicle(m).facts, m.computeResults())!;
    expect(rec.intercept.body.join(' ')).toMatch(/potato bucket.*Cipher wheel present/);
    expect(rec.intercept.footnote).not.toMatch(/It walked/);
  });

  it('Borovsky has his back to the hatch for five seconds of each twenty, and then the men below have theirs to the ramp', () => {
    const m = mission();
    const b = m.watch.borovsky;
    const hatch = at(SPOT.hatch.a, SPOT.hatch.c, DECK - 0.3);
    run(m, 25);
    let away = 0;
    let awayBelowToo = 0;
    for (let i = 0; i < 40 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.takeEvents();
      if (!b.watches(hatch)) {
        away += DT;
        if (m.watch.ratings.every((r) => !r.watches(at(SPOT.hatch.a, -0.2, FLOOR + 1.6)))) awayBelowToo += DT;
      }
    }
    expect(away / 2).toBeGreaterThan(4);
    expect(away / 2).toBeLessThan(8);
    expect(awayBelowToo / 2).toBeGreaterThan(3);
  });

  it('a rung up the alert ladder hurries the stores: two crates at the next hand-down', () => {
    const m = mission();
    // (wayin) Between two hand-downs: since Borovsky waits 4.4 s at the plank, the first is over at about ten seconds.
    run(m, 12);
    const before = m.watch.crates;
    m.bump();
    run(m, CYCLE + 1);
    expect(before - m.watch.crates).toBe(2);
  });
});

describe('File 4: steel carries sound', () => {
  it('feet on the plates are heard at six metres; on tiptoe, only close by; the pipes are silent', () => {
    const m = mission();
    const r = guard(m, 'mess');
    pin(r, FRAME.heading(0, -1));
    // Four metres from him, walking: heard.
    standAt(m, at(r.pos ? FRAME.local(r.pos).a + 4 : 12, 0.9, FLOOR), FRAME.heading(1, 0));
    run(m, 1, { forward: true });
    expect(m.platesHeard).toBeGreaterThan(0);
    expect(r.state).not.toBe(GuardState.Routine);
    const m2 = mission();
    const r2 = guard(m2, 'mess');
    pin(r2, FRAME.heading(0, -1));
    standAt(m2, at(FRAME.local(r2.pos).a + 3.5, 1.0, FLOOR), FRAME.heading(1, 0));
    run(m2, 1.5, { forward: true, land: true });
    expect(m2.platesHeard).toBe(0);
    expect(m2.tiptoed).toBeGreaterThan(1);
    expect(HEARD.tiptoe).toBeLessThan(HEARD.step);
  });

  it('Golubev, listening at his set, hears the plates twice as far, and does not see with his eyes shut', () => {
    const m = mission();
    run(m, 2);
    expect(m.watch.golubevListening()).toBe(true);
    const g = m.watch.golubev;
    m.steel(at(FRAME.local(g.pos).a + HEARD.step * GOLUBEV_EARS - 1, 0, FLOOR), HEARD.step);
    expect(m.heardByGolubev).toBe(true);
    const m2 = mission();
    run(m2, 2);
    const g2 = m2.watch.golubev;
    standAt(m2, at(FRAME.local(g2.pos).a - 2.4, -1.25, FITTINGS.find((f) => f.id === 'cipherTable')!.top), FRAME.heading(-1, 0));
    run(m2, 3);
    expect(g2.suspicion).toBe(0);
  });

  it('overhead, on the pipe run, nobody looks up', () => {
    const m = mission();
    const r = guard(m, 'mess');
    pin(r, FRAME.heading(1, 0));
    const pipes = FITTINGS[0]!;
    standAt(m, at(FRAME.local(r.pos).a + 3, (pipes.c0 + pipes.c1) / 2, pipes.top), FRAME.heading(-1, 0));
    run(m, 4);
    expect(m.overhead()).toBe(true);
    expect(r.suspicion).toBe(0);
    // On the plates in front of him, he would be sure of it at once.
    standAt(m, at(FRAME.local(r.pos).a + 3, 0.3, FLOOR), FRAME.heading(-1, 0));
    run(m, 3);
    expect(r.state).toBe(GuardState.Alert);
    expect(m.admitted).toBe(true);
  });

  it('a dropped wheel rings through the boat', () => {
    const m = mission();
    run(m, 1);
    standAt(m, at(SPOT.wheel.a + 0.25, -1.27, FITTINGS.find((f) => f.id === 'cipherTable')!.top), FRAME.heading(-1, 0));
    run(m, 0.2);
    m.interact();
    expect(m.beak).toBe(m.wheel);
    run(m, 0.9); // (landfall) longer than a second tap: miss.ts SET_DOWN_AFTER_S
    const heard = m.noises.length;
    m.interact();
    run(m, 0.5);
    expect(m.noises.some((n) => n.radius === HEARD.wheel)).toBe(true);
    expect(m.noises.length).toBeGreaterThan(heard);
  });
});

describe('File 4: the captain who will not see', () => {
  it('when he sees the gull below decks he declines to, and the men near him take his lead: a question, never an alarm', () => {
    const m = mission();
    const ch = m.watch.chaikin;
    pin(ch, FRAME.heading(1, 0));
    const helm = guard(m, 'helm');
    pin(helm, FRAME.heading(1, 0));
    standAt(m, at(FRAME.local(ch.pos).a + 3, 0.2, FLOOR), FRAME.heading(-1, 0));
    run(m, 6);
    expect(m.denials).toBeGreaterThan(0);
    expect(m.hasPlayed('m4.chaikin')).toBe(true);
    expect(ch.state).not.toBe(GuardState.Alert);
    expect(helm.state).not.toBe(GuardState.Alert);
    expect(m.admitted).toBe(false);
  });

  it('not when the gull is carrying something: then he sees it, and says so', () => {
    const m = mission();
    const ch = m.watch.chaikin;
    pin(ch, FRAME.heading(1, 0));
    standAt(m, at(FRAME.local(ch.pos).a + 3, 0.2, FLOOR), FRAME.heading(-1, 0));
    m.beak = m.crust;
    m.crust.hold();
    run(m, 4);
    expect(ch.spottedEvents).toBeGreaterThan(0);
    expect(m.aboard()).toBe(true);
    expect(m.admitted).toBe(true);
    expect(m.objectiveState('unseen')).toBe('failed');
  });
});

describe('File 4: the wheel, the log and the supper', () => {
  it('the wheel is heavy: a slower walk, low hops, slow and loud on the wing', () => {
    const m = mission();
    standAt(m, at(SPOT.wheel.a + 0.25, -1.27, FITTINGS.find((f) => f.id === 'cipherTable')!.top), FRAME.heading(-1, 0));
    run(m, 0.2);
    m.interact();
    run(m, 0.1);
    expect(m.beak).toBe(m.wheel);
    expect(m.objectiveState('deliver')).toBe('active');
    expect(m.gull.hopReach).toBeLessThan(1);
    expect(m.gull.profile.walkSpeed).toBeLessThan(2.4);
    expect(m.gull.profile.flapLift).toBeLessThan(3);
    expect(m.wheelAboard()).toBe(true);
  });

  it('a drop on the bearing log makes it illegible', () => {
    const m = mission();
    const log = at(SPOT.log.a, SPOT.log.c, SPOT.log.h);
    m.spawnPoop(v3(log.e, log.n, log.h + 1), v3(0, 0, -1));
    run(m, 1);
    expect(m.logSpoiled).toBe(true);
    expect(m.earned()).toContain('m4.illegible');
  });

  it('supper: a potato from tube three', () => {
    const m = mission();
    const p = m.potato.pos;
    standAt(m, v3(p.e, p.n + 0.4, p.h - 0.02), Math.PI);
    run(m, 0.2);
    m.interact();
    expect(m.beak).toBe(m.potato);
    m.eat();
    run(m, 1.5);
    expect(m.supperDone).toBe(true);
  });
});

describe('File 4: the samovar, the lever and the Marshal', () => {
  it('the samovar knocked over takes everybody below aft for twenty seconds, Golubev included', () => {
    const m = mission();
    run(m, 1);
    standAt(m, at(SPOT.samovar.a + 0.6, -1.27, SPOT.samovar.h), FRAME.heading(-1, 0));
    run(m, 0.2);
    expect(m.prompt()).toMatch(/samovar/);
    m.interact();
    expect(m.samovarKnocked).toBe(true);
    hide(m);
    run(m, 14);
    const g = m.watch.golubev;
    expect(g.state).toBe(GuardState.Distracted);
    expect(FRAME.local(g.pos).a).toBeLessThan(-14);
    run(m, TEA_TIME + 15);
    expect(FRAME.local(m.watch.golubev.pos).a).toBeGreaterThan(-6);
  });

  it('the lever marked ALARM puts the crew on deck in their vests for half a minute', () => {
    const m = mission();
    run(m, 1);
    standAt(m, at(SPOT.lever.a + 0.6, 1.1, FLOOR), FRAME.heading(-1, 0));
    run(m, 0.2);
    expect(m.prompt()).toMatch(/ALARM/);
    m.interact();
    expect(m.alarmPulled).toBe(true);
    // Up on the pipes in the galley, out of everybody's way.
    hide(m);
    run(m, 20);
    expect(m.watch.onDeck.size).toBe(m.watch.crew.length);
    for (const c of m.watch.onDeck) expect(c.pos.h).toBeCloseTo(DECK, 1);
    run(m, ON_DECK + 20);
    expect(m.watch.onDeck.size).toBe(0);
    expect(m.alert.peak).toBeGreaterThanOrEqual(1);
  });

  it('the wheel home early: the Marshal comes, asks Borovsky his question, and the file ends', () => {
    const m = mission();
    run(m, 1);
    m.beak = m.wheel;
    m.wheel.hold();
    standAt(m, m.roof.pos);
    run(m, 0.2);
    m.interact();
    expect(m.delivered).toBe(true);
    expect(m.deliveredEarly).toBe(true);
    expect(m.watch.marshalSet).toBe(true);
    let done = false;
    for (let i = 0; i < 90 * 60 && !done; i++) {
      m.step(DT, NO_CONTROLS);
      for (const e of m.takeEvents()) if (e.type === 'finished') done = true;
    }
    expect(done).toBe(true);
    expect(m.watch.marshalArrived).toBe(true);
    expect(m.outcome).toBe('complete');
    expect(m.elapsed).toBeLessThan(70);
    const r = m.computeResults();
    expect(r.lines.find((l) => l[0].startsWith('The wheel brought'))?.[1]).toBe(500);
    expect(r.lines.find((l) => l[0].startsWith('Before the Marshal'))?.[1]).toBe(100);
  });

  it('the lever pulled as the Marshal reaches the casing: thirty men in vests, and he salutes them', () => {
    const m = mission();
    m.watch.crates = 5;
    run(m, 25, {}, () => m.watch.marshalSet);
    expect(m.watch.marshalSet).toBe(true);
    run(m, 20);
    standAt(m, at(SPOT.lever.a + 0.6, 1.1, FLOOR), FRAME.heading(-1, 0));
    run(m, 0.2);
    m.interact();
    hide(m);
    run(m, 60, {}, () => m.watch.vestsPlayed);
    expect(m.watch.vestsPlayed).toBe(true);
    expect(m.earned()).toContain('m4.vests');
  });

  it('down the ramp with an empty beak, the hop lesson says the wheel is a walk aft; in reach, the snatch is the prompt', () => {
    // (lastfiles) The literal stranger landed on the ramp in seven of twenty starts and read only "{flap} is a hop".
    const m = mission();
    const coach = new Coach(m);
    standAt(m, at(17.3, 0, FLOOR + 0.36), FRAME.heading(-1, 0));
    run(m, 0.5);
    coach.step(0);
    expect(m.aboard()).toBe(true);
    expect(coach.prompt()?.text).toMatch(/^The wheel is aft, in the wireless office: walk there with \{forward\}/);
    const w = m.wheel.pos;
    standAt(m, v3(w.e, w.n, w.h), 0);
    run(m, 0.2);
    for (let i = 0; i < 30 && m.findGrabbable() !== m.wheel; i++) run(m, 0.1);
    coach.step(0);
    expect(m.findGrabbable()).toBe(m.wheel);
    expect(coach.prompt()?.text).not.toMatch(/deckhead/);
  });
});

