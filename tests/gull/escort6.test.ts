/**
 * (latefiles) File 6 down the river beside Mrs Wimbush. The review's stranger pressed {signal} once at the start and then
 * had nothing to do for three minutes while the gale's line and an empty plate changed places and the marker went from
 * her to the castle and back. Now she stops at each gap in the trees (GAPS, m6route.ts) for the gull's word: sent while
 * the light is off the gap she is over quickly and it counts; sent into it she is back on the rock; not sent, she goes
 * by herself, later. The boat, the boom and all that follows are as they were.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { RUN_ON, type Mission6 } from '../../src/gull/game/m6';
import { GAPS, T_BROADCAST, WIMBUSH_STOPS } from '../../src/gull/game/m6route';
import { v3 } from '../../src/gull/game/world';
import { fresh } from './m6pilot';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

type How = 'well' | 'silent' | 'badly';

/** A gull kept beside her from the broadcast to the chain, sending her over as `how` says. */
function escort(how: How) {
  const { m } = fresh(1967);
  m.elapsed = T_BROADCAST - 3;
  // As after the hand-over: the key is the order in hand.
  m.objective('warrant')!.state = 'done';
  m.objective('key')!.state = 'active';
  const n = { go: 0, wait: 0, goInLight: 0, lit: 0, bad: 0, stops: new Set<number>() };
  for (let i = 0; i < 230 * 60 && m.chainAt < 0; i++) {
    const w = m.wimbush.pos;
    m.gull.pos = v3(w.e + 6, w.n + 6, w.h + 4);
    m.gull.vel = v3();
    m.step(1 / 60, { ...NO_CONTROLS });
    m.takeEvents();
    if (m.wimbushState === 'going' && !m.moonSide) m.signal();
    const p = m.objectiveState('key') === 'active' ? m.prompt() : '';
    if (/send Mrs Wimbush over\. The light has gone by/.test(p)) {
      n.go++;
      n.stops.add(m.wimbushAt);
      if (m.light.on && m.light.lights(v3(w.e, w.n, m.world.waterLevel + 14))) n.goInLight++;
      if (how === 'well') m.signal();
    } else if (/^Wait for the light to go by/.test(p)) {
      n.wait++;
      if (m.gapWash()?.a === 1) n.lit++;
      if (how === 'badly' && n.bad < 1 && !m.gapClear()) {
        m.signal();
        n.bad++;
      }
    }
  }
  return { m, n };
}

describe('File 6: down the river with Mrs Wimbush (latefiles)', () => {
  it('sent over each gap in the dark she is there sooner; unsent she still gets there; the boom comes up', () => {
    const well = escort('well');
    const silent = escort('silent');
    const gaps = WIMBUSH_STOPS.length - 1 - GAPS.from;
    expect(well.m.sentOver).toBe(gaps);
    expect(well.m.heldCount).toBe(0);
    expect(silent.m.sentOver).toBe(0);
    for (const x of [well, silent]) {
      expect(x.m.boomUp).toBe(true);
      expect(x.m.chainAt).toBeGreaterThan(0);
      expect(x.n.goInLight, 'told to send her with the light on her').toBe(0);
    }
    expect(well.m.keyAt).toBeLessThan(silent.m.keyAt - 10);
    expect(silent.n.wait, 'there was a light to wait for').toBeGreaterThan(60);
    expect(silent.n.lit, 'and it was drawn at the gap').toBeGreaterThan(10);
  }, 300_000);

  it('sent into the light she is back on the rock, it is counted, and the key is still in time', () => {
    const { m } = escort('badly');
    expect(m.heldCount).toBe(1);
    expect(m.hasPlayed('m6.too_soon')).toBe(true);
    expect(m.boomUp).toBe(true);
  }, 300_000);

  it('the literal stranger is never long without something new, before the broadcast or after it', () => {
    for (const seed of [REVIEW_SEEDS[0]!, REVIEW_SEEDS[1]!]) {
      const { m } = layFile('m6', { seed });
      const m6 = m as Mission6;
      const s = new Stranger(m);
      let real = 0;
      let wait = 0;
      let longestWait = 0;
      let blank = 0;
      let flips = 0;
      let last = '';
      s.each = () => {
        real += 1 / 60;
        const p = s.coach.prompt()?.text ?? '';
        if (m6.givenAt >= 0 && m.elapsed < T_BROADCAST && /^Wait here/.test(p)) wait += 1 / 60;
        else wait = 0;
        longestWait = Math.max(longestWait, wait);
        if (m6.escorting()) {
          if (!p) blank += 1 / 60;
          if (p !== last) flips++;
        }
        last = p;
      };
      m.start();
      while (m.running && !m.finished && m6.keyAt < 0 && m.elapsed < 600) s.play(m.elapsed + 5);
      const tag = `seed ${seed}, ${real.toFixed(0)} s`;
      expect(m6.keyAt, tag).toBeGreaterThan(0);
      expect(longestWait, `${tag}: beside her before the broadcast`).toBeLessThan(30);
      expect(blank, `${tag}: with nothing on the plate`).toBeLessThan(15);
      expect(flips, `${tag}: the plate changing`).toBeLessThan(40);
      expect(m6.sentOver + m6.heldCount, `${tag}: gaps she had the gull's word at`).toBeGreaterThanOrEqual(2);
    }
    expect(RUN_ON.stop).toBeGreaterThan(0);
  }, 900_000);
});
