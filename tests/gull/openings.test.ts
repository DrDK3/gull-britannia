/**
 * (U-3, the fourth review) The openings paced. Each file's first three minutes, played by the review's literal stranger
 * (`stranger.ts`: the coach's prompt and the HUD's marker, nothing else) on the real town with the game's movers, the
 * radio read through the game's own message bus: never more than RADIO_BACKLOG_S of reading waiting behind the line
 * on the air, and no line that teaches heard behind colour said after it. Before: File 2 had 30 s waiting at 45 s,
 * File 3 24 s, File 5 26 s; File 5's colour went ahead of the line that teaches.
 */
import { describe, expect, it } from 'vitest';
import { RADIO_BACKLOG_S } from '../../src/gull/app/messages';
import { AlertLevel } from '../../src/gull/game/alert';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { line } from '../../src/gull/game/story';
import { layFile, Stranger } from './stranger';

const FILES = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'free'];

describe('the first three minutes of each file, on the radio', () => {
  for (const id of FILES)
    it(`${id}: never more than ${RADIO_BACKLOG_S} s of reading waiting, and teaching before colour`, () => {
      const { m } = layFile(id, { weather: id === 'free' ? 'breeze' : undefined });
      const s = new Stranger(m);
      s.play(180);
      const r = s.radio();
      expect(r.worstWait, `${id}: ${r.worstWait.toFixed(1)} s waiting at ${r.worstAt.toFixed(1)} s`).toBeLessThanOrEqual(RADIO_BACKLOG_S);
      expect(r.teachBehind).toEqual([]);
      // Something was said: the file's opening is on the radio, not lost.
      expect(s.said.filter((x) => x.type === 'radio').length).toBeGreaterThanOrEqual(3);
    }, 300_000);

  it('File 6 opens searching and says why: on the alert plate from the first second, and on the radio after the welcome (U-11)', () => {
    const { m } = layFile('m6');
    m.start();
    const said: string[] = [];
    for (let i = 0; i < 30 * 60; i++) {
      m.step(1 / 60, NO_CONTROLS, false);
      for (const e of m.takeEvents()) if (e.type === 'radio') said.push(e.text);
      if (i === 0) {
        expect(m.alert.level).toBe(AlertLevel.Searching);
        expect(m.alert.standing).toBe('gulls regarded after dark');
      }
    }
    expect(said.slice(0, 3)).toEqual([line('m6.start'), line('m6.start', 1), line('m6.dark')]);
  }, 300_000);
});
