/**
 * (walkout, D109) File 4's walk out. The pipe run passes over the mess table, where Matros Ilyin writes home: with the
 * wheel on the pipe over him he looks up at the gull while he writes or reads it back, and not while he seals it (a
 * question, one rung, never the end of the file). The plan's prompt says walk to the wardroom's end of the pipe, wait,
 * and go while he has the time to seal left (`Mission4.letterKey`); "go" is never shown while he would look up.
 */
import { describe, expect, it } from 'vitest';
import { Coach } from '../../src/gull/game/coach';
import { GuardState } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS, RADIUS, type GullControls } from '../../src/gull/game/gull';
import type { Item } from '../../src/gull/game/items';
import { LETTER_GO, LETTER_SEES, LETTER_WAIT_A, M4_WATER, Mission4 } from '../../src/gull/game/m4';
import { FITTINGS, FRAME } from '../../src/gull/game/m4boat';
import { ASK, LETTER, LETTER_AT } from '../../src/gull/game/m4watch';
import { v3 } from '../../src/gull/game/world';
import { realTown } from './realtown';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

const DT = 1 / 60;
const PIPES = FITTINGS[0]!;
const MID_C = (PIPES.c0 + PIPES.c1) / 2;

function run(m: Mission4, seconds: number, c: Partial<GullControls> = {}): string[] {
  const said: string[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c });
    for (const e of m.takeEvents()) if (e.type === 'radio') said.push(e.text);
  }
  return said;
}

function file4(): Mission4 {
  const m = new Mission4(realTown(M4_WATER), 7).init();
  m.start();
  m.skipTutorial();
  m.lessonsSkipped = true;
  return m;
}

function give(m: Mission4, it: Item): void {
  it.locked = false;
  it.hold();
  m.beak = it;
  (m as unknown as { onItemGrabbed(i: Item): void }).onItemGrabbed(it);
}

/** The wheel in the beak, and whatever its lifting set off (Golubev hears it) settled; the incidents so far. */
function withWheel(m: Mission4): number {
  give(m, m.wheel);
  run(m, 8);
  return m.alert.incidents;
}

/** On the pipe run at `a` along the boat, facing forward. */
function onPipe(m: Mission4, a: number): void {
  const p = FRAME.at(a, MID_C);
  m.gull.spawn(v3(p.e, p.n, PIPES.top + RADIUS + 0.02), FRAME.heading(1, 0));
}

/** Run until Ilyin is at `step` of his round with at least `left` seconds of it to go. */
function untilStep(m: Mission4, step: number, left: number): void {
  const il = m.watch.ilyin;
  for (let i = 0; i < 60 * 60 && !(il.routineStep === step && il.atStep && il.stepTimeLeft > left); i++) run(m, 1 / 60);
  expect(il.routineStep).toBe(step);
}

describe("File 4's walk out (D109)", () => {
  it('Ilyin writes, reads it back and seals it, at his table under the pipe run', () => {
    const m = file4();
    const il = m.watch.ilyin;
    expect(il.routine.map((s) => s.wait)).toEqual([LETTER.writes, LETTER.reads, LETTER.seals]);
    const p = FRAME.local(il.routine[0]!);
    expect(p.a).toBeCloseTo(LETTER_AT.a, 1);
    // The pipe is over the table, and the waiting place is short of his reach along it.
    expect(LETTER_AT.c).toBeGreaterThan(PIPES.c1 - 0.6);
    expect(LETTER_WAIT_A).toBeLessThan(LETTER_AT.a - 3.2 - 1);
    untilStep(m, 2, 1);
    expect(m.watch.sealLeft()).toBeGreaterThan(0);
  });

  it('with the wheel over him while he writes, he looks up: a question, one rung, and Mother says so once', () => {
    const m = file4();
    const before = withWheel(m);
    untilStep(m, 0, 6);
    onPipe(m, LETTER_AT.a + 0.5);
    run(m, 2);
    expect(m.overhead()).toBe(true);
    expect(m.letterLooks).toBe(1);
    expect(m.watch.ilyin.state).not.toBe(GuardState.Routine);
    expect(m.alert.incidents).toBe(before + 1);
    expect(m.hasPlayed('m4.letter_seen')).toBe(true);
    expect(m.running).toBe(true);
  });

  it('while he seals it, he does not; and with an empty beak nobody looks up at all', () => {
    const m = file4();
    const before = withWheel(m);
    untilStep(m, 2, LETTER.seals - 1);
    onPipe(m, LETTER_AT.a);
    run(m, 3);
    expect(m.letterLooks).toBe(0);
    expect(m.alert.incidents).toBe(before);
    const m2 = file4();
    untilStep(m2, 0, 6);
    onPipe(m2, LETTER_AT.a);
    run(m2, 3);
    expect(m2.letterLooks).toBe(0);
    expect(m2.watch.ilyin.suspicion).toBe(0);
  });

  it('on the pipe short of him the plan says wait while he writes, and go while he seals it with time to spare', () => {
    const m = file4();
    withWheel(m);
    untilStep(m, 0, 10);
    onPipe(m, LETTER_WAIT_A);
    run(m, 0.5);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.letterKey()).toBe('letterChoice');
    expect(new Coach(m).prompt()?.text).toMatch(/^Ilyin is writing home/);
    untilStep(m, 2, LETTER_GO + 0.5);
    expect(m.letterKey()).toBe('letterGo');
    expect(new Coach(m).prompt()?.text).toMatch(/\{forward\}/);
    // Further back along the pipe, the line is the walk to the waiting place.
    onPipe(m, -4);
    run(m, 0.3);
    expect(m.letterKey()).toBe('letterAlong');
  });

  // (pushback, Y-7) The decision on the walk out: wait for the seal, or call and send him to ask the captain.
  it('called on the pipe short of him, he goes aft to ask the captain, looks at nobody, and comes back: one question', () => {
    const m = file4();
    const before = withWheel(m);
    untilStep(m, 0, 20);
    onPipe(m, LETTER_WAIT_A);
    run(m, 0.5);
    const quiet = m.stats.questions;
    const level = m.alert.level;
    m.press('call');
    run(m, 0.2);
    const il = m.watch.ilyin;
    expect(il.distractionKind()).toBe('ask');
    expect(m.stats.questions).toBe(quiet + 1);
    expect(m.alert.incidents).toBe(before + 1);
    expect(m.alert.level).toBeGreaterThan(level);
    expect(m.letterKey()).toBe('letterAsked');
    expect(new Coach(m).prompt()?.text).toMatch(/^He has gone to ask the captain/);
    // Back over his table with the wheel all the while: nobody looks up, and "go" stops while there is still time.
    const said: string[] = [];
    let away = 0;
    let goLeft = Infinity;
    for (let i = 0; i < 60 * 60 && il.distractionKind() === 'ask'; i++) {
      run(m, 1 / 60);
      away += DT;
      if (m.letterKey() === 'letterAsked') goLeft = m.watch.askLeft();
      const t = il.speech?.text;
      if (t && said[said.length - 1] !== t) said.push(t);
      const c = m.watch.chaikin.speech?.text;
      if (c && !said.includes(c)) said.push(c);
    }
    expect(away).toBeGreaterThan(18);
    expect(away).toBeLessThan(32);
    expect(goLeft).toBeGreaterThanOrEqual(LETTER_GO - 0.1);
    expect(said.join(' | ')).toMatch(/I will ask.*Is there a bird.*There is no bird. There cannot be.*I have asked/);
    expect(m.letterLooks).toBe(0);
    expect(m.alert.incidents).toBe(before + 1);
    run(m, 1);
    expect(m.watch.ilyinAtTable()).toBe(true);
    // He asks once: called again, the plan is the seal.
    expect(m.letterKey() === 'letterWait' || m.letterKey() === 'letterGo').toBe(true);
    m.press('call');
    run(m, 0.5);
    expect(il.distractionKind()).toBe('');
    expect(ASK.at.a).toBeLessThan(LETTER_WAIT_A);
    expect(LETTER_WAIT_A).toBeLessThan(LETTER_AT.a - LETTER_SEES);
  });

  it('a call without the wheel, or from off the pipes, sends nobody anywhere', () => {
    const m = file4();
    untilStep(m, 0, 10);
    onPipe(m, LETTER_WAIT_A);
    run(m, 0.5);
    m.press('call');
    run(m, 0.5);
    expect(m.watch.ilyin.distractionKind()).toBe('');
    expect(m.watch.willAsk()).toBe(true);
  });

  it('the literal stranger gets out past him on all twenty starts, never looked at: ten wait for the seal, ten call him away', () => {
    const rows: string[] = [];
    for (const [i, seed] of REVIEW_SEEDS.entries()) {
      const { m } = layFile('m4', { seed });
      const m4 = m as Mission4;
      const s = new Stranger(m);
      s.patient = i % 2 === 0;
      let got = -1;
      let home = -1;
      let waited = 0;
      let stretch = 0;
      let blank = 0;
      s.each = () => {
        if (got < 0 && m.beak === m4.wheel) got = m.elapsed;
        if (home < 0 && m.objectiveState('deliver') === 'done') home = m.elapsed;
        const k = m4.letterKey();
        if (k === 'letterWait' || k === 'letterChoice') waited += DT;
        if (k === 'letterAsked') expect(m4.watch.ilyin.distractionKind(), `seed ${seed}: "go" with him at his table`).toBe('ask');
        if (k === 'letterGo') expect(m4.letterClear(0.01), `seed ${seed} at ${m.elapsed.toFixed(1)} s: "go" while he would look up`).toBe(true);
        const none = !(s.coach.prompt()?.text ?? '');
        stretch = none && got >= 0 && home < 0 ? stretch + DT : 0;
        blank = Math.max(blank, stretch);
      };
      m.start();
      while (m.running && m.elapsed < 400) s.play(Math.min(400, m.elapsed + 5));
      const r = s.radio();
      rows.push(`${seed}: ${m.outcome} wheel ${got.toFixed(1)} home ${home.toFixed(1)} ${s.patient ? 'waits' : 'calls'} waited ${waited.toFixed(1)} inc ${m.alert.incidents}`);
      expect(m.outcome, rows.join('\n')).toBe('complete');
      expect(home, `seed ${seed}`).toBeGreaterThan(got);
      expect(m4.letterLooks, `seed ${seed}: Ilyin looked up`).toBe(0);
      expect(m.alert.incidents, `seed ${seed}`).toBe(s.patient ? 0 : 1);
      expect(m4.watch.askBackAt >= 0, `seed ${seed}: he went to ask`).toBe(!s.patient);
      expect(r.worstWait, `seed ${seed}: the radio's reading waiting`).toBeLessThanOrEqual(12);
      expect(blank, `seed ${seed}: no prompt with the wheel in the beak`).toBeLessThan(30);
    }
  }, 1_800_000);
});
