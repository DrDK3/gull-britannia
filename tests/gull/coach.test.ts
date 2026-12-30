import { describe, expect, it } from 'vitest';
import { ACTIONS, actionsIn, isAction } from '../../src/gull/game/actions';
import { goWords, PAD_NOTE, TRACKPAD_LESSON, TRACKPAD_NOTE, TRACKPAD_NUDGE, steerWords } from '../../src/gull/app/steerWords';
import { COME_ROUND, Coach, LAND_CLIMB, LESSONS, NO_SENSE, REMINDERS, tokenise } from '../../src/gull/game/coach';
import { Mode, type FlightStyle, type GullControls } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import { Mission2 } from '../../src/gull/game/m2';
import type { Mission } from '../../src/gull/game/mission';
import { v3, type V3 } from '../../src/gull/game/world';
import { m1World, WATER } from './m1world';
import { DT, Pilot } from './pilot';

/** A pilot whose every step also steps the coach, and notes each change of prompt. */
class Pupil extends Pilot {
  readonly coach: Coach;
  /** Prompt ids in the order they came up (a change of id is a new entry). */
  readonly seen: string[] = [];
  /** Every prompt text shown. */
  readonly texts = new Set<string>();

  constructor(m: Mission) {
    super(m);
    this.coach = new Coach(m);
  }

  override step(c: Partial<GullControls> = {}, poop = false): void {
    super.step(c, poop);
    this.coach.step(DT);
    const p = this.coach.prompt();
    const id = p?.id ?? '';
    if (p) this.texts.add(p.text);
    if (this.seen[this.seen.length - 1] !== id) this.seen.push(id);
  }
}

/** Mission 1, flown as nature intended unless asked (the lessons below were written for it; steady flight has its own). */
function m1(seed = 7, flight: FlightStyle = 'natural'): Mission1 {
  const m = new Mission1(m1World(), seed).init();
  m.gull.flight = flight;
  m.start();
  return m;
}

/** Fly the opening of Mission 1 as a new player would, doing each thing the coach asks for. */
function flyTheLesson(p: Pupil): void {
  const m = p.m as Mission1;
  p.hold(1.5); // reads the prompt
  p.hold(3, { flap: true }, () => p.coach.lessonId() !== 'takeoff');
  const st = m.stationPerch.pos;
  // Steer: look about, then turn the view onto the marker, still climbing.
  const yaw0 = p.g.yaw;
  for (let i = 0; i < 40; i++) {
    p.look(yaw0 + 0.8, 0);
    p.step({ flap: true });
  }
  expect(p.coach.lessonId()).toBe('steer');
  for (let i = 0; i < 6 * 60 && p.coach.lessonId() === 'steer'; i++) {
    p.lookAt(v3(st.e, st.n, st.h + 3));
    p.step({ flap: p.g.pos.h < st.h + 8 });
  }
  // Flap towards it.
  for (let i = 0; i < 6 * 60 && p.coach.lessonId() === 'flap'; i++) {
    p.lookAt(v3(st.e, st.n, st.h + 6));
    p.step({ forward: true });
  }
  p.landOn(m.stationPerch);
}

/** Put the gull in the air at a point, flying east at cruise. */
function airAt(p: Pupil, at: V3): void {
  p.g.spawn(at, Math.PI / 2, 0);
  p.g.setMode(Mode.Air);
  p.g.flyDir = p.g.lookDir();
  p.g.airSpeed = 11.5;
  p.g.launched = true;
}

describe('the coach', () => {
  it('opens Mission 1 with one instruction, and keeps it up until the player has done it', () => {
    const p = new Pupil(m1());
    p.hold(11);
    let prompt = p.coach.prompt()!;
    expect(prompt.id).toBe('takeoff');
    expect(prompt.kind).toBe('lesson');
    expect(prompt.actions).toEqual(['flap']);
    expect(prompt.nudged).toBe(false);
    expect(p.seen).toEqual(['takeoff']);
    // Still there half a minute on, now as a nudge.
    p.hold(20);
    prompt = p.coach.prompt()!;
    expect(prompt.id).toBe('takeoff');
    expect(prompt.nudged).toBe(true);
    expect(prompt.text).toContain('{flap}');
    // Done: it goes, and does not come back.
    expect(p.takeOff()).toBe(true);
    p.hold(0.5, { flap: true });
    expect(p.coach.learned()).toContain('takeoff');
    expect(p.coach.prompt()?.id).not.toBe('takeoff');
  });

  it('teaches take off, steer, land, then look: one at a time, in that order', () => {
    const p = new Pupil(m1());
    flyTheLesson(p);
    expect(p.m.objectiveState('perch')).toBe('done');
    p.hold(1);
    const lessons = p.seen.filter((id) => id && id !== 'action');
    // (landfall, O-128 1a) The stand-in's roof is 40 m off, so it is within reach while the steering is still up: the
    // landing comes before the flapping it waited behind. From further out the flapping is taught (the next test).
    expect(lessons).toEqual(['takeoff', 'steer', 'land', 'look']);
    expect(p.coach.learned()).toEqual(expect.arrayContaining(['takeoff', 'steer', 'land']));
    // On the roof: a closer look. Holding scout for a moment finishes it.
    expect(p.coach.prompt()?.id).toBe('look');
    p.hold(1, { scout: true });
    expect(p.coach.learned()).toContain('look');
    expect(p.coach.prompt()?.id).not.toBe('look');
  });

  it('teaches flapping, as nature intended, to a gull with the roof still a way off', () => {
    const p = new Pupil(m1());
    const st = (p.m as Mission1).stationPerch.pos;
    p.takeOff();
    p.hold(0.5, { flap: true });
    airAt(p, v3(st.e - 120, st.n, st.h + 20));
    for (let i = 0; i < 40; i++) {
      p.look(Math.PI / 2 + 0.8, 0);
      p.step();
    }
    for (let i = 0; i < 60; i++) {
      p.lookAt(v3(st.e, st.n, st.h + 6));
      p.step();
    }
    expect(p.coach.lessonId()).toBe('flap');
  });

  it('in steady flight, teaches take off, steer and land, and faster or climb only as they come up', () => {
    const p = new Pupil(m1(7, 'steady'));
    const m = p.m as Mission1;
    const st = m.stationPerch.pos;
    p.hold(1.5);
    p.hold(3, { flap: true }, () => p.coach.lessonId() !== 'takeoff');
    expect(p.coach.prompt()!.text).toMatch(/flies itself/);
    const yaw0 = p.g.yaw;
    for (let i = 0; i < 40; i++) {
      p.look(yaw0 + 0.8, 0);
      p.step();
    }
    expect(p.coach.lessonId()).toBe('steer');
    // Hands off but for the view, doing what each prompt asks, until the roof is close.
    for (let i = 0; i < 40 * 60 && Math.hypot(st.e - p.g.pos.e, st.n - p.g.pos.n) > 20; i++) {
      p.lookAt(v3(st.e, st.n, st.h + 4));
      const id = p.coach.lessonId();
      p.step({ forward: id === 'faster', flap: id === 'climb' });
    }
    p.landOn(m.stationPerch);
    expect(p.m.objectiveState('perch')).toBe('done');
    p.hold(1);
    const lessons = p.seen.filter((id) => id && id !== 'action');
    expect(lessons[0]).toBe('takeoff');
    expect(lessons[1]).toBe('steer');
    expect(lessons).not.toContain('flap');
    expect(lessons.slice(-2)).toEqual(['land', 'look']);
    for (const id of lessons.slice(2, -2)) expect(['faster', 'climb', 'land']).toContain(id);
    // No stall reminder: the steady gull does not stall without the brake.
    expect(p.seen).not.toContain('stall');
  });

  it('in steady flight, says {forward} a long way out, and {flap} below the roof, once each', () => {
    const far = new Pupil(m1(7, 'steady'));
    const st = (far.m as Mission1).stationPerch.pos;
    far.takeOff();
    far.hold(1, { flap: true });
    // A long way off, level with the roof: go faster.
    airAt(far, v3(st.e - 120, st.n, st.h + 2));
    for (let i = 0; i < 30; i++) {
      far.lookAt(v3(st.e, st.n, st.h + 2));
      far.step();
    }
    expect(far.coach.prompt()).toMatchObject({ id: 'faster', actions: ['forward'] });
    far.hold(2, { forward: true });
    expect(far.coach.learned()).toContain('faster');
    // Close by and well below it: climb.
    airAt(far, v3(st.e - 60, st.n, st.h - 5));
    for (let i = 0; i < 30; i++) {
      far.lookAt(v3(st.e, st.n, st.h));
      far.step();
    }
    expect(far.coach.prompt()).toMatchObject({ id: 'climb', actions: ['flap'] });
    far.hold(1.5, { flap: true });
    expect(far.coach.learned()).toContain('climb');
    expect(far.coach.prompt()?.id).not.toBe('climb');
  });

  it('says the same thing for the same flight', () => {
    const a = new Pupil(m1(11));
    const b = new Pupil(m1(11));
    flyTheLesson(a);
    flyTheLesson(b);
    expect(a.seen).toEqual(b.seen);
    expect(a.t).toBe(b.t);
  });

  it('asks for a take-off again if the gull comes down during a flying lesson', () => {
    const p = new Pupil(m1());
    // The nest is at the roof's north-east corner (review 3, T-1): face back along the roof, west, before taking off.
    p.g.spawn(p.g.pos, -Math.PI / 2);
    p.takeOff();
    p.hold(0.5, { flap: true });
    expect(p.coach.lessonId()).toBe('steer');
    // Brake over the nest roof and let it settle back onto it. (Letting go of everything glides on, and in the day's
    // breeze it may glide off the roof altogether.)
    p.hold(12, { back: true }, () => p.g.mode === Mode.Ground);
    expect(p.g.mode).toBe(Mode.Ground);
    p.hold(1.5);
    expect(p.coach.prompt()).toMatchObject({ id: 'relaunch', kind: 'lesson' });
    expect(p.coach.prompt()!.actions).toEqual(['flap']);
    p.takeOff();
    p.hold(0.3, { flap: true });
    expect(p.coach.prompt()?.id).toBe('steer');
  });

  it('the landing lesson names the key only when the roof is close', () => {
    const p = new Pupil(m1());
    const m = p.m as Mission1;
    p.takeOff();
    const yaw0 = p.g.yaw;
    for (let i = 0; i < 40; i++) {
      p.look(yaw0 - 0.8, 0);
      p.step({ flap: true });
    }
    for (let i = 0; i < 20 * 60 && p.coach.lessonId() !== 'land'; i++) {
      p.lookAt(v3(m.stationPerch.pos.e, m.stationPerch.pos.n, m.stationPerch.pos.h + 6));
      p.step({ forward: true });
    }
    expect(p.coach.lessonId()).toBe('land');
    const far = p.coach.prompt()!;
    expect(far.actions).toEqual([]);
    expect(far.text).toMatch(/yellow marker/);
    p.flyTo(v3(m.stationPerch.pos.e, m.stationPerch.pos.n, m.stationPerch.pos.h + 5), 20, 30);
    expect(p.coach.prompt()!.actions).toEqual(['land']);
  });

  it('skips the flying lessons when the tutorial is skipped, and teaches snatching at the first food', () => {
    const m = m1();
    m.skipTutorial();
    const p = new Pupil(m);
    p.hold(0.2);
    // (The flapping lesson is optional, for natural flight, and is passed over with the rest: it is not "learned".)
    expect(p.coach.learned()).toEqual(['takeoff', 'steer', 'land']);
    const chip = m.chips[0]!;
    m.gull.spawn(v3(chip.pos.e, chip.pos.n + 5, chip.pos.h + 0.3), Math.PI);
    p.hold(0.5);
    const snatch = p.coach.prompt()!;
    expect(snatch.id).toBe('snatch');
    expect(snatch.actions).toEqual(['interact']);
    // Walk up and take it: the lesson goes, and the mission's own prompt follows, written with actions, not keys.
    m.gull.spawn(v3(chip.pos.e, chip.pos.n + 0.9, chip.pos.h + 0.3), Math.PI);
    p.hold(0.4);
    m.press('interact');
    p.hold(0.2);
    expect(m.beak?.kind).toBe('chip');
    expect(p.coach.learned()).toContain('snatch');
    const own = p.coach.prompt()!;
    expect(own.kind).toBe('action');
    expect(own.actions).toEqual(['eat', 'interact']);
    expect(own.text).not.toMatch(/\[/);
  });

  it('says what a pull at weighted-down papers will do, instead of offering a plain snatch', () => {
    const m = m1();
    m.skipTutorial();
    const p = new Pupil(m);
    const d = m.dispatch;
    m.gull.spawn(v3(d.pos.e + 0.9, d.pos.n, d.pos.h - 0.4), -Math.PI / 2);
    p.hold(0.3);
    expect(p.coach.prompt()!.text).toMatch(/^\{interact\} Snatch/);
    d.covered = true;
    p.hold(0.1);
    const tug = p.coach.prompt()!;
    expect(tug.kind).toBe('action');
    expect(tug.actions).toEqual(['interact']);
    expect(tug.text).toMatch(/Tug the .*knocks the weight off/);
  });

  it('reminds a floating gull how to get off the water, twice, then trusts it', () => {
    const m = m1();
    m.skipTutorial();
    const p = new Pupil(m);
    const afloat = () => {
      m.gull.spawn(v3(-290, 200, WATER + 0.12), 0);
      m.gull.setMode(Mode.Water);
      p.hold(4);
      return p.coach.prompt()?.id;
    };
    expect(afloat()).toBe('afloat');
    p.takeOff();
    p.hold(1, { flap: true });
    expect(p.coach.prompt()?.id).not.toBe('afloat');
    expect(afloat()).toBe('afloat');
    p.takeOff();
    p.hold(1, { flap: true });
    expect(afloat()).not.toBe('afloat');
  });

  it('teaches Mission 2 its own verb on the roost', () => {
    const m = new Mission2(m1World(), 5).init();
    m.start();
    const p = new Pupil(m);
    m.setObjective('scout', 'done');
    m.setObjective('signal', 'active');
    const ro = m.roostPerch;
    m.gull.spawn(v3(ro.pos.e, ro.pos.n, ro.pos.h + 0.33), 0);
    m.gull.perch = ro;
    p.hold(0.5);
    expect(p.coach.prompt()).toMatchObject({ id: 'signal', actions: ['signal'] });
    m.press('signal');
    p.hold(0.2);
    expect(p.coach.learned()).toContain('signal');
  });

  it('writes every lesson as one short instruction that names actions, never keys', () => {
    const m = m1();
    const texts: string[] = [...REMINDERS.map((r) => r.text), LAND_CLIMB, COME_ROUND];
    const none = NO_SENSE;
    for (const list of Object.values(LESSONS)) {
      for (const l of list) {
        texts.push(typeof l.text === 'function' ? l.text(m, none) : l.text);
        const nudge = typeof l.nudge === 'function' ? l.nudge(m, none) : l.nudge;
        if (nudge) texts.push(nudge);
      }
    }
    for (const t of texts) {
      expect(t.length, t).toBeLessThanOrEqual(80);
      for (const name of t.matchAll(/\{([a-zA-Z]+)\}/g)) expect(isAction(name[1]!), t).toBe(true);
      // One or two actions at most: one thing at a time.
      expect(actionsIn(t).length, t).toBeLessThanOrEqual(1);
    }
  });

  it('turns a key named in old text into its action', () => {
    expect(tokenise('[E] Snatch chip')).toBe('{interact} Snatch chip');
    expect(tokenise('[F] Eat chip   [E] Set down')).toBe('{eat} Eat chip   {interact} Set down');
    expect(tokenise('Brake with S before you touch down, or hold R and let the wings do the work.')).toBe('Brake with {back} before you touch down, or hold {land} and let the wings do the work.');
    expect(tokenise('Take off [Space]')).toBe('Take off {flap}');
    expect(tokenise('Section G regulations. S-197 berths at Sandquay.')).toBe('Section G regulations. S-197 berths at Sandquay.');
    expect(tokenise('Hold {scout} on him.')).toBe('Hold {scout} on him.');
  });
});

/** (review 11, C-7) The trackpad's player is told what the pointer's place does: it is a tiller, and it goes on turning. */
describe('the first steering lesson on a trackpad', () => {
  const lesson = 'The gull flies itself. Steer with {look} to face the yellow marker.';
  it('says that further is faster, and that it goes on until the pointer comes back; the other ways keep their words', () => {
    const t = steerWords('steer', lesson, false, 'trackpad');
    expect(t).toMatch(/further .* faster/);
    for (const x of [TRACKPAD_LESSON, TRACKPAD_NUDGE]) expect(x.length).toBeLessThanOrEqual(80);
    expect(t).toMatch(/until you bring it back/);
    expect(steerWords('steer', lesson, true, 'trackpad')).toMatch(/middle to fly straight/);
    for (const p of ['mouse', 'keys', 'pad', 'touch'] as const) expect(steerWords('steer', lesson, false, p)).toBe(lesson);
    expect(steerWords('land', 'Hold {land}.', false, 'trackpad')).toBe('Hold {land}.');
  });

  it('(shakedown) the Ready card with a pad in hand names the pad’s own controls, and no mouse', () => {
    expect(PAD_NOTE).toMatch(/\{look\} steers/);
    expect(PAD_NOTE).toMatch(/\{pause\}/);
    expect(PAD_NOTE + goWords(true, false)).not.toMatch(/[Cc]lick|mouse|[Tt]rackpad|[Kk]ey/);
    expect(goWords(false, false)).toBe('Click to fly');
    expect(goWords(true, true)).toBe('Click again to fly');
  });
  it('and the Ready card says the same, and what a tap does: it drops', () => {
    expect(TRACKPAD_NOTE).toMatch(/further .* faster .* until you bring it back/);
    expect(TRACKPAD_NOTE).toMatch(/A tap drops; two fingers look closer/);
    expect(ACTIONS.poop.keys).toContain('Mouse0');
    expect(ACTIONS.scout.keys).toContain('Mouse2');
  });
});
