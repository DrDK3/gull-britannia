/**
 * (review 11, C-1) The rules of the glass (src/gull/app/touch.ts): the stick turns the view at the pad's rate, rests in
 * its middle and remembers nothing; the one button that changes is what the prompt names; nothing said to a thumb names
 * an action it has not got; and the literal stranger, with those buttons and those words, finishes File 1.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { InputMap, PAD_LOOK_RATE, TOUCH_LABELS, touchCode } from '../../src/gull/app/input';
import { ACT_REST_S, GLASS, GLASS_FILES, STICK_R, contextButton, followStick, glassButtons, glassWords, touchStick, type GlassMoment } from '../../src/gull/app/touch';
import { type ActionId } from '../../src/gull/game/actions';
import { Coach, NO_SENSE, tokenise } from '../../src/gull/game/coach';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { JetsPlay } from '../../src/gull/game/jetsPlay';
import { REVIEW_SEEDS, layFile } from './stranger';
import { flyByThumb, lacks } from './thumb';

const ROOT = join(__dirname, '../..');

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
    expect(contextButton('{poop} now.')).toEqual({ id: 'poop', does: '', live: true });
    expect(contextButton('{signal} calls the Wing.')).toMatchObject({ id: 'signal', live: true });
    expect(contextButton('{call}. The light has her: stop her.')).toMatchObject({ id: 'call', live: true });
    // The scout's button is its own, and lights by itself.
    expect(contextButton('Hold {scout} on him.')).toMatchObject({ live: false });
    // Of two, the first said.
    expect(contextButton('Hold {land} at the table, then {interact} for the dispatch.')).toEqual({ id: 'interact', does: 'Take', live: true });
  });
});

describe('which button is where', () => {
  const at = (o: Partial<GlassMoment>, named: ActionId[] = []) => glassButtons({ stance: 'air', prompt: undefined, schooled: true, since: 60, ...o, named: new Set(named) });

  it('is Land in the air and Scout on its feet, in the one place, so that a thumb still on Land walks nobody off a perch', () => {
    expect(at({}).low).toBe('land');
    expect(at({ stance: 'feet' }).low).toBe('scout');
    expect(at({ stance: 'afloat' }).low).toBe('scout');
    // Unless its feet are asked to land.
    expect(at({ stance: 'feet', prompt: '{land} on her: a light is coming. Or {call}, and she stops.' })).toMatchObject({ low: 'land', act: { id: 'call' } });
    for (const stance of ['air', 'feet', 'afloat'] as const) expect(at({ stance }).high?.id).toBe('forward');
  });

  it('Go says what it would do, and gives way to Scout on the wing when the prompt asks for a look', () => {
    expect(at({}).high).toEqual({ id: 'forward', does: 'faster' });
    expect(at({ stance: 'feet' }).high).toEqual({ id: 'forward', does: 'walk' });
    expect(at({ stance: 'afloat' }).high).toEqual({ id: 'forward', does: 'paddle' });
    expect(at({ prompt: 'Keep {scout} on Lt Voronova until she is tagged.' }).high?.id).toBe('scout');
    expect(at({ stance: 'feet', prompt: 'Hold {scout} for a closer look.' })).toMatchObject({ low: 'scout', high: { id: 'forward' } });
  });

  it('nothing comes before it has been taught', () => {
    const first = { schooled: false } as const;
    expect(at(first)).toEqual({ low: 'land', high: undefined, act: { id: 'interact', does: '', live: false } });
    expect(at(first, ['forward']).high?.id).toBe('forward');
    expect(at(first, ['poop']).act).toMatchObject({ id: 'poop', rest: true });
    expect(at({ stance: 'feet' }).act.live).toBe(false);
    expect(at({ stance: 'feet' }, ['call', 'signal']).act).toMatchObject({ id: 'signal', rest: true });
  });

  it('Beak is not Drop the moment the thing to take has gone from the screen', () => {
    expect(at({ since: ACT_REST_S / 2 }).act).toMatchObject({ id: 'interact', live: false });
    expect(at({ since: ACT_REST_S + 0.1 }).act).toMatchObject({ id: 'poop', rest: true });
    expect(at({ since: 0, prompt: '{interact} Snatch the chip' }).act).toEqual({ id: 'interact', does: 'Snatch', live: true });
  });

  it('is four buttons at most and Pause, whatever the moment', () => {
    for (const stance of ['air', 'feet', 'afloat'] as const)
      for (const prompt of [undefined, '{poop} now.', 'Hold {forward} to walk to the wheel, then {interact}.', 'Keep {scout} on him.', '{land} on her. Or {call}.']) {
        const b = at({ stance, prompt }, ['signal', 'call', 'poop']);
        const ids = ['flap', b.low, b.high?.id, b.act.id, 'pause'].filter(Boolean);
        expect(new Set(ids).size, JSON.stringify(ids)).toBe(ids.length);
        expect(ids.length).toBeLessThanOrEqual(5);
      }
  });
});

describe('what a thumb is told', () => {
  it('leaves an ordinary line as it is', () => {
    for (const t of ['Hold {flap} to take off.', 'The gull flies itself. Steer with {look} to face the yellow marker.', 'Noted. Carry on.']) expect(glassWords(t)).toBe(t);
  });

  it('has a way of its own to say the lines that name a missing action, and each is still said by the game', () => {
    expect(glassWords('{eat} Eat chip   {interact} Set down   (or stash it at the nest)')).toBe('{eat} Eat chip (or stash it at the nest)');
    const src = ['mission.ts', 'free.ts', 'story/common.ts'].map((f) => readFileSync(join(ROOT, 'src/gull/game', f), 'utf8')).join('\n');
    // The lines as they stand in the game: change one there and this says so.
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
    expect(glassWords('Food is ammunition. Read it with {log}.')).toBe('Food is ammunition.');
    expect(glassWords('Hold {back} to hang in the wind.')).toBe('');
  });

  it('gives no lesson and no hint that asks for what is not there', () => {
    for (const id of GLASS_FILES) {
      const { m } = layFile(id);
      const coach = new Coach(m);
      coach.can = (a) => GLASS.has(a);
      const given = coach.lessons.filter((l) => !l.needs || l.needs.every((a) => GLASS.has(a)));
      if (id === 'm1') expect(given.length).toBeGreaterThan(0);
      for (const l of given) {
        const words = [typeof l.text === 'function' ? l.text(m, NO_SENSE) : l.text, typeof l.nudge === 'function' ? l.nudge(m, NO_SENSE) : l.nudge];
        for (const w of words) if (w) expect(lacks(glassWords(tokenise(w))), `${id} ${l.id}: ${w}`).toEqual([]);
      }
    }
  });
});

describe('a warning can be taken by thumb', () => {
  it('"go low" by the stick alone, inside the jets’ twelve seconds, with no dive on the glass', () => {
    const { m } = layFile('free', { weather: 'breeze', seed: 3 });
    m.start();
    const g = m.gull;
    const wl = m.world.waterLevel;
    Object.assign(g.pos, { e: -60, n: 700, h: wl + 80 });
    Object.assign(g.vel, { e: 0, n: -12, u: 0 });
    Object.assign(g, { mode: Mode.Air, yaw: Math.PI, launched: true });
    let t = 0;
    while (!JetsPlay.safeLow(g.pos, wl) && t < 12) {
      g.look(0, Math.max((-PAD_LOOK_RATE * 0.7) / 60, Math.min(0, -0.9 - g.pitch)));
      m.step(1 / 60, NO_CONTROLS);
      t += 1 / 60;
    }
    expect(t).toBeLessThan(8);
  });
});

describe('the stranger on the glass', () => {
  // Four of the review's twenty here; all twenty with THUMBS_ALL=<file for the runs> (20 of 20: reports/agents/thumbs.md).
  it('finishes File 1 with the look and the buttons that are there, and is never asked for another', () => {
    const runs = REVIEW_SEEDS.slice(0, process.env.THUMBS_ALL ? 20 : 4).map((seed) => flyByThumb('m1', seed, 620));
    if (process.env.THUMBS_ALL) writeFileSync(process.env.THUMBS_ALL, JSON.stringify(runs));
    for (const r of runs) {
      expect(r.outcome, JSON.stringify(r)).toBe('complete');
      expect([r.asked, r.missing], JSON.stringify(r)).toEqual([[], []]);
      expect(r.t).toBeLessThan(560);
    }
  }, 1_800_000);
});
