/**
 * (W-12, W-13; the sixth review) The story's colour is heard, and a file does not end on a silence.
 *
 * Colour thrown at a busy radio was dropped after 15 s, and a file's opening is always busy: the stranger heard 1 of
 * File 5's 8 colour lines and then crossed the river for two minutes with nothing said, Comrade Coco's history among
 * what was lost; under File 5's "Wait on her until mid-river", a lesson's prompt, the radio would not have said colour
 * in any case. File 4 ended 54 s after the wheel was home, 37 of them silent, with the Marshal's scene played in
 * bubbles a hundred metres from the gull.
 *
 * Now scene-setting written with `aside` (story/types.ts) waits in the mission for a quiet radio (`Mission.sayKept`,
 * KEPT), a lesson that is only a wait lets colour over it (`Lesson.idle`), Mother relays what the gull is too far off
 * to read over a man's head (`m4.relay`, `m5.krull_told`), and File 4's Marshal comes on from the jetty when the wheel
 * is home before him. Played by the stranger with the narrator beside it, as the game has them.
 */
import { describe, expect, it } from 'vitest';
import { COLOUR_QUIET_S, MessageBus } from '../../src/gull/app/messages';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { LAST_WORDS_S } from '../../src/gull/game/m4';
import { MARSHAL_HOME } from '../../src/gull/game/m4watch';
import { KEPT } from '../../src/gull/game/mission';
import { Narrator } from '../../src/gull/game/narrator';
import { allRadio, beat } from '../../src/gull/game/story';
import { realTown } from './realtown';
import { REVIEW_SEEDS, Stranger, layFile, readingTime } from './stranger';

const DT = 1 / 60;

function play(id: string, seed: number, cap: number) {
  const { m } = layFile(id, { seed });
  new Narrator(m).attach();
  const s = new Stranger(m);
  const done: Record<string, number> = {};
  s.each = () => {
    for (const o of m.objectives) if (done[o.id] === undefined && o.state === 'done') done[o.id] = m.elapsed;
  };
  m.start();
  while (m.running && m.elapsed < cap) s.play(Math.min(cap, m.elapsed + 5));
  return { m, s, done };
}

const text = (id: string, n: number) => beat(id).lines[n]!.text;
const airedAt = (s: Stranger, line: string) => s.aired.find((a) => a.text === line)?.t ?? -1;

/** The longest stretch with nothing being read on the radio between `from` and `to` (s). */
function longestSilence(s: Stranger, from: number, to: number): number {
  let free = from;
  let worst = 0;
  for (const a of s.aired) {
    if (a.t > to) break;
    if (a.t < from) {
      free = Math.max(free, Math.min(to, a.t + readingTime(a.text)));
      continue;
    }
    worst = Math.max(worst, a.t - free);
    free = Math.max(free, a.t + readingTime(a.text));
  }
  return Math.max(worst, to - Math.min(free, to));
}

describe('colour that keeps waits in the mission for a quiet radio (W-12)', () => {
  const fresh = () => {
    const m = new Mission3(realTown(M3_WATER), 7).init();
    m.start();
    m.takeEvents();
    return m;
  };
  const stepFor = (m: Mission3, s: number, said: { t: number; text: string; priority?: string }[]) => {
    for (let t = 0; t < s; t += DT) {
      m.step(DT, NO_CONTROLS, false);
      for (const e of m.takeEvents()) if (e.type === 'radio') said.push({ t: m.elapsed, text: e.text, priority: e.priority });
    }
  };

  it('is not offered to a busy radio, goes on the air when it is quiet, and the next waits its gap', () => {
    const m = fresh();
    const said: { t: number; text: string; priority?: string }[] = [];
    m.sayKept('Mother', 'The first aside.');
    m.sayKept('Mother', 'The second aside.');
    expect(m.keptWaiting).toBe(2);
    // The opening is being read: nothing of it yet.
    stepFor(m, 5, said);
    expect(said.map((x) => x.text)).not.toContain('The first aside.');
    stepFor(m, 70, said);
    const a = said.find((x) => x.text === 'The first aside.');
    const b = said.find((x) => x.text === 'The second aside.');
    expect(a?.priority).toBe('flavour');
    expect(b?.priority).toBe('flavour');
    // Nothing that teaches was said in the second and a half before it (a quiet radio), and the second kept its gap.
    expect(said.some((x) => x.priority !== 'flavour' && x.t < a!.t && x.t + readingTime(x.text) > a!.t - 1)).toBe(false);
    expect(b!.t - (a!.t + readingTime(a!.text))).toBeGreaterThanOrEqual(KEPT.gap - 0.1);
    expect(m.keptWaiting).toBe(0);
  });

  it('a line that belongs with the one just said goes first; one that no longer fits is let go', () => {
    const m = fresh();
    const said: { t: number; text: string; priority?: string }[] = [];
    let fits = true;
    m.sayKept('Mother', 'Scene-setting.');
    m.sayKept('Mother', 'No longer true.', 5, () => fits);
    m.sayKept('Mother', 'It follows the last line.', 5, undefined, true);
    fits = false;
    stepFor(m, 90, said);
    const order = said.filter((x) => x.priority === 'flavour' && ['Scene-setting.', 'No longer true.', 'It follows the last line.'].includes(x.text)).map((x) => x.text);
    expect(order).toEqual(['It follows the last line.', 'Scene-setting.']);
  });

  it('waits while a lesson is on the screen, and is not said once the thing is home', () => {
    const m = fresh();
    const said: { t: number; text: string; priority?: string }[] = [];
    m.sayKept('Mother', 'Under a lesson.');
    m.lessonShowing = true;
    stepFor(m, 60, said);
    expect(said.map((x) => x.text)).not.toContain('Under a lesson.');
    expect(m.keptWaiting).toBe(1);
    m.lessonShowing = false;
    stepFor(m, 5, said);
    expect(said.map((x) => x.text)).toContain('Under a lesson.');
    m.sayKept('Mother', 'After the tin.');
    m.delivered = true;
    stepFor(m, 1, said);
    expect(m.keptWaiting).toBe(0);
    expect(said.map((x) => x.text)).not.toContain('After the tin.');
  });

  it('every aside is colour, on the radio, and Mother’s or the Wing’s', () => {
    const asides = allRadio().filter((r) => r.line.keeps);
    expect(asides.length).toBeGreaterThanOrEqual(15);
    for (const r of asides) {
      expect(r.line.priority, r.beat).toBe('flavour');
      expect(r.line.aloud, r.beat).toBeFalsy();
    }
  });
});

describe('the radio says colour over a lesson that is only a wait (W-12)', () => {
  const run = (bus: MessageBus, seconds: number, each?: () => void) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      bus.step(DT);
      each?.();
    }
  };
  it('not over a lesson; over one marked idle', () => {
    const a = new MessageBus();
    a.setPrompt({ id: 'circle', text: 'Mid-river: {land} in the chalk circle.', kind: 'lesson', nudged: false });
    run(a, COLOUR_QUIET_S + 0.5);
    a.radio('Mother', 'The permit is in the dog’s name.', 'flavour');
    run(a, 4);
    expect(a.view.radio).toBeUndefined();
    const b = new MessageBus();
    b.setPrompt({ id: 'circle', text: 'Wait on her until mid-river; the protocol says so.', kind: 'lesson', nudged: false, idle: true });
    run(b, COLOUR_QUIET_S + 0.5);
    b.radio('Mother', 'The permit is in the dog’s name.', 'flavour');
    let heard = false;
    run(b, 2, () => (heard ||= b.view.radio?.text === 'The permit is in the dog’s name.'));
    expect(heard).toBe(true);
    // The same lesson, no longer a wait: the prompt is a new one, and colour is kept back again.
    b.setPrompt({ id: 'circle', text: 'Wait on her until mid-river; the protocol says so.', kind: 'lesson', nudged: false });
    run(b, 8);
    b.radio('Mother', 'The Marshal is in the staff car.', 'flavour');
    run(b, 4);
    expect(b.view.radio).toBeUndefined();
  });
});

describe('File 5: the crossing is not silent (W-12)', () => {
  it('Comrade Coco’s history follows her name, the staff car is heard before mid-river and the Marshal before the end, and Mother has Krull’s remark', () => {
    const { m, s, done } = play('m5', REVIEW_SEEDS[0]!, 700);
    expect(m.outcome).toBe('complete');
    const circle = done.circle!;
    expect(circle).toBeGreaterThan(60);
    // Her name, then at once what she was (the owner's line: it was never heard).
    const named = airedAt(s, text('m5.dog', 0));
    const coco = airedAt(s, text('m5.dog', 1));
    expect(named).toBeGreaterThanOrEqual(0);
    expect(coco).toBeGreaterThan(named);
    expect(coco - (named + readingTime(text('m5.dog', 0)))).toBeLessThan(4);
    expect(s.aired.find((a) => a.priority === 'flavour')?.text).toBe(text('m5.dog', 1));
    // Every aside of the file, once each, all but the last before the exchange; the Padre's service is still the next thing said.
    const asides = [text('m5.wheel', 0), text('m5.staff_car', 0), text('m5.staff_car', 1), text('m5.marshal', 1)];
    for (const line of asides) {
      const hits = s.aired.filter((a) => a.text === line);
      expect(hits, line).toHaveLength(1);
      // (secondlook) The wait is half a minute shorter: the last of them is heard after the exchange, before the film is home.
      expect(hits[0]!.t, line).toBeLessThan(line === asides[3] ? done.deliver! : circle);
      expect(hits[0]!.t, line).toBeGreaterThan(coco);
    }
    // Two minutes of nothing before; now no silence on the crossing longer than three quarters of a minute.
    expect(longestSilence(s, 0, circle)).toBeLessThan(45);
    // Krull finds the canister empty a hundred metres behind the gull: Mother says so, before the film is home.
    const film = done.film!;
    const told = airedAt(s, text('m5.krull_told', 0));
    expect(told).toBeGreaterThan(film + 20);
    expect(told).toBeLessThan(done.deliver!);
    // And no colour that was waiting is said over the minutes.
    for (const a of s.aired) if (a.t > done.deliver!) expect(a.priority, a.text).not.toBe('flavour');
    // A whole file flown: 45 to 51 s on CI, and 64 s on a slow machine against the usual 60.
  }, 300_000);
});

describe('File 4 ends on the Marshal’s scene, told (W-13)', () => {
  it('the sheet is up within 25 s of the wheel, with the scene relayed and the leave remarked on, read to the end', () => {
    for (const seed of [REVIEW_SEEDS[0]!, REVIEW_SEEDS[7]!]) {
      const { m, s, done } = play('m4', seed, 900);
      expect(m.outcome, `seed ${seed}`).toBe('complete');
      const home = done.deliver!;
      const received = airedAt(s, text('m4.delivered', 1));
      const relay = airedAt(s, text('m4.relay', 0));
      const leave = airedAt(s, text('m4.leave', 0));
      expect(received, `seed ${seed}`).toBeGreaterThanOrEqual(home);
      expect(relay, `seed ${seed}`).toBeGreaterThan(received);
      expect(leave, `seed ${seed}`).toBeGreaterThan(relay);
      // It was 54 s, 37 of them with nothing said; then 33 (ninth, the owner's 25).
      expect(m.elapsed - home, `seed ${seed}`).toBeLessThan(25);
      expect(longestSilence(s, home, m.elapsed), `seed ${seed}`).toBeLessThan(10);
      expect(leave + readingTime(text('m4.leave', 0)), `seed ${seed}`).toBeLessThan(m.elapsed + 0.6);
      // He came on from the jetty: on the casing well inside the walk he had from the marina's finger (37 s).
      const w = (m as unknown as { watch: { pieceT: number; marshalArrived: boolean } }).watch;
      expect(w.marshalArrived).toBe(true);
      expect(m.elapsed - home - w.pieceT, `seed ${seed}`).toBeLessThan(9);
      expect(w.pieceT).toBeGreaterThanOrEqual(MARSHAL_HOME.leaveAt);
      expect(LAST_WORDS_S + 1.5).toBeLessThanOrEqual(25);
    }
    // Two whole files flown: 43 to 50 s on CI, too near the usual 60 on a slow machine.
  }, 300_000);

  it('the scene’s new lines are Mother’s, short, and not colour', () => {
    for (const id of ['m4.relay', 'm4.leave', 'm5.krull_told']) {
      const l = beat(id).lines[0]!;
      expect(beat(id).lines).toHaveLength(1);
      expect(l.speaker).toBe('mother');
      expect(l.priority).toBe('normal');
      expect(l.text.length).toBeLessThanOrEqual(100);
      expect(l.text).not.toContain('!');
    }
  });
});
