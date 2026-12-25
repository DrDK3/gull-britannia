/**
 * (review 11, C-1) The rules of the glass (src/gull/app/touch.ts): the stick turns the view at the pad's rate, rests in
 * its middle and remembers nothing; the one button that changes is what the prompt names; nothing said to a thumb names
 * an action it has not got; and the literal stranger, with those buttons and those words, finishes File 1.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { InputMap, PAD_LOOK_RATE, TOUCH_LABELS, touchCode } from '../../src/gull/app/input';
import { GLASS, STICK_R, contextButton, followStick, glassWords, touchStick } from '../../src/gull/app/touch';
import { ACTION_IDS, actionsIn, type ActionId } from '../../src/gull/game/actions';
import { Coach, NO_SENSE, tokenise } from '../../src/gull/game/coach';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

const ROOT = join(__dirname, '../..');
const lacks = (text: string) => actionsIn(text).filter((id) => !GLASS.has(id));

describe('the stick under the left thumb', () => {
  it('turns nothing in its middle, and all the way at its edge', () => {
    for (const d of [0, 2, 5, 8]) expect(touchStick(d, -d)).toEqual({ x: 0, y: 0 });
    expect(touchStick(STICK_R, 0).x).toBeCloseTo(1, 6);
    expect(touchStick(-STICK_R, 0).x).toBeCloseTo(-1, 6);
    // Up the glass is up.
    expect(touchStick(0, -STICK_R).y).toBeCloseTo(1, 6);
  });

  it('is never more than whole, however far the thumb goes', () => {
    for (const [x, y] of [[400, 0], [300, -300], [-90, 200]] as const) {
      const s = touchStick(x, y);
      expect(Math.hypot(s.x, s.y)).toBeLessThanOrEqual(1.0001);
    }
  });

  it('is gentle near the middle: half the way over turns at well under half the rate', () => {
    const half = touchStick(STICK_R / 2, 0).x * PAD_LOOK_RATE;
    expect(half).toBeGreaterThan(0.2);
    expect(half).toBeLessThan(PAD_LOOK_RATE / 2);
  });

  it('comes along behind a thumb that goes past its edge, so the way back is felt at once', () => {
    const o = followStick({ x: 100, y: 200 }, { x: 260, y: 200 });
    expect(o).toEqual({ x: 260 - STICK_R, y: 200 });
    expect(touchStick(260 - 40 - o.x, 0).x).toBeLessThan(0.3);
    expect(followStick({ x: 100, y: 200 }, { x: 130, y: 210 })).toEqual({ x: 100, y: 200 });
  });
});

describe('the buttons are the actions', () => {
  it('a press is that action, held until the thumb lifts, and the labels are the buttons’ own', () => {
    const im = new InputMap();
    expect(im.press(touchCode('flap'))).toEqual(['flap']);
    expect(im.isHeld('flap')).toBe(true);
    expect(im.device).toBe('touch');
    expect(im.label('flap')).toBe('Flap');
    expect(im.label('interact')).toBe('Beak');
    im.release(touchCode('flap'));
    expect(im.isHeld('flap')).toBe(false);
    // A key after it: the keyboard's names again.
    im.press('KeyE');
    expect(im.label('flap')).toBe('Space');
  });

  it('every action a thumb is told of has its own name on the glass', () => {
    for (const id of GLASS) if (id !== 'accept' && id !== 'cancel') expect(TOUCH_LABELS[id], id).toBeTruthy();
  });
});

describe('the one button that changes', () => {
  it('is what the prompt names, with the prompt’s own verb, and idle when it names nothing', () => {
    expect(contextButton(undefined)).toEqual({ id: 'interact', does: '', live: false });
    expect(contextButton('Hold {flap} to take off.')).toMatchObject({ live: false });
    expect(contextButton('{interact} Snatch the chip')).toEqual({ id: 'interact', does: 'Snatch', live: true });
    expect(contextButton('{interact} Set down')).toEqual({ id: 'interact', does: 'Set down', live: true });
    expect(contextButton('{interact} Deliver: the dispatch')).toEqual({ id: 'interact', does: 'Deliver', live: true });
    expect(contextButton('{eat} Eat chip')).toEqual({ id: 'eat', does: '', live: true });
    // The scout's button is its own, and lights by itself.
    expect(contextButton('Hold {scout} on him.')).toMatchObject({ live: false });
    // Of two, the first said.
    expect(contextButton('Hold {land} at the table, then {interact} for the dispatch.')).toEqual({ id: 'interact', does: 'Take', live: true });
  });
});

describe('what a thumb is told', () => {
  it('leaves an ordinary line as it is', () => {
    for (const t of ['Hold {flap} to take off.', 'The gull flies itself. Steer with {look} to face the yellow marker.', 'Noted. Carry on.']) expect(glassWords(t)).toBe(t);
  });

  it('has a way of its own to say the lines that name a missing action, and each is still said by the game', () => {
    const walk = 'Hold {forward} to walk to the nest, then {interact}.';
    expect(glassWords(walk)).toBe('Hold {flap} to take off, then {land} at the nest.');
    expect(glassWords('{eat} Eat chip   {interact} Set down   (or stash it at the nest)')).toBe('{eat} Eat chip (or stash it at the nest)');
    const src = ['mission.ts', 'free.ts', 'story/common.ts'].map((f) => readFileSync(join(ROOT, 'src/gull/game', f), 'utf8')).join('\n');
    // The lines as they stand in the game: change one there and this says so.
    expect(src).toMatch(/Hold \{forward\} to walk to \$\{/);
    expect(src).toContain('(or stash it at the nest)');
    const tumble = 'Steady. Brake with {back} before you touch down, or hold {land} and let the wings do the work.';
    const found = 'File 8 found: {signal} to open it now. Or fly on: it keeps in the cabinet.';
    for (const line of [tumble, found]) {
      expect(src).toContain(line);
      expect(glassWords(line)).not.toBe('');
      expect(lacks(glassWords(line))).toEqual([]);
    }
  });

  it('drops the sentence that names what is not there, and keeps the rest', () => {
    expect(glassWords('Food is ammunition. Drop with {poop}.')).toBe('Food is ammunition.');
    expect(glassWords('Hold {forward} to go faster.')).toBe('');
  });

  it('gives no lesson and no hint that asks for what is not there', () => {
    for (const id of ['m1']) {
      const { m } = layFile(id);
      const coach = new Coach(m);
      coach.can = (a) => GLASS.has(a);
      const given = coach.lessons.filter((l) => !l.needs || l.needs.every((a) => GLASS.has(a)));
      expect(given.length).toBeGreaterThan(0);
      for (const l of given) {
        const words = [typeof l.text === 'function' ? l.text(m, NO_SENSE) : l.text, typeof l.nudge === 'function' ? l.nudge(m, NO_SENSE) : l.nudge];
        for (const w of words) if (w) expect(lacks(glassWords(tokenise(w))), `${id} ${l.id}: ${w}`).toEqual([]);
      }
    }
  });
});

describe('the stranger on the glass', () => {
  /** File 1 with only the glass's actions wired and only its words read, at the thumb's rate of turn. */
  function fly(seed: number) {
    const { m } = layFile('m1', { seed });
    const asked = new Set<ActionId>();
    const has = (k: string) => GLASS.has(k as ActionId);
    const { press, interact, eat, signal, step } = m;
    m.interact = () => interact.call(m);
    m.eat = () => eat.call(m);
    m.signal = () => void (has('signal') && signal.call(m));
    m.press = (k) => void (has(k) && press.call(m, k));
    m.step = (dt, c, poop) => {
      const d = { ...c } as Record<string, unknown>;
      for (const k of ACTION_IDS) if (d[k] === true && !has(k)) d[k] = false;
      return step.call(m, dt, d as unknown as typeof c, poop && has('poop'));
    };
    const s = new Stranger(m);
    s.turn = { yaw: PAD_LOOK_RATE, pitch: PAD_LOOK_RATE * 0.7 };
    s.coach.can = has;
    const prompt = s.coach.prompt.bind(s.coach);
    s.coach.prompt = () => {
      const p = prompt();
      if (!p) return undefined;
      const text = glassWords(p.text);
      for (const id of lacks(text)) asked.add(id);
      return text ? { ...p, text, actions: actionsIn(text) } : undefined;
    };
    m.start();
    while (m.running && !m.finished && m.elapsed < 620) s.play(Math.min(620, m.elapsed + 5));
    return { seed, outcome: m.outcome, t: Math.round(m.elapsed), asked: [...asked] };
  }

  // Four of the review's twenty here; all twenty with THUMBS_ALL=<file for the runs> (20 of 20: reports/agents/thumbs.md).
  it('finishes File 1 with the look and the buttons that are there, and is never asked for another', () => {
    const runs = REVIEW_SEEDS.slice(0, process.env.THUMBS_ALL ? 20 : 4).map(fly);
    if (process.env.THUMBS_ALL) writeFileSync(process.env.THUMBS_ALL, JSON.stringify(runs));
    for (const r of runs) {
      expect(r.outcome, JSON.stringify(r)).toBe('complete');
      expect(r.asked, JSON.stringify(r)).toEqual([]);
      expect(r.t).toBeLessThan(560);
    }
  }, 1_800_000);
});
