/**
 * (archive) File 8 played by the review's literal stranger (stranger.ts: the coach's prompt and the HUD's marker,
 * nothing else) on the real town, on the review's twenty starts: every one finishes, the file in the pot before the
 * van, and the screen is never more than 30 s without a prompt before it is.
 */
import { describe, expect, it } from 'vitest';
import type { Mission8 } from '../../src/gull/game/m8';
import { REVIEW_SEEDS, Stranger, TAIL_S, layFile } from './stranger';

function play(seed: number): string | undefined {
  const { m } = layFile('m8', { seed });
  const m8 = m as Mission8;
  const s = new Stranger(m);
  let bare = 0;
  let worst = 0;
  s.each = () => {
    if (m8.delivered) return;
    bare = m.prompt() ? 0 : bare + 1 / 60;
    worst = Math.max(worst, bare);
  };
  m.start();
  while (m.running && !m.finished && m.elapsed < 500) s.play(Math.min(500, m.elapsed + 5));
  if (!m8.delivered || m.outcome !== 'complete' || !(m.completed || m.finished)) return `seed ${seed}: delivered ${m8.delivered}, ${m.outcome}, at ${m.elapsed.toFixed(0)} s: ${m.prompt()}`;
  if (worst > 30) return `seed ${seed}: ${worst.toFixed(1)} s without a prompt`;
  if (!(s.tail > 0 && s.tail <= TAIL_S)) return `seed ${seed}: a tail of ${s.tail.toFixed(1)} s`;
  return undefined;
}

describe('the literal stranger finishes File 8', () => {
  it('on the first ten of the review’s starts', () => {
    expect(REVIEW_SEEDS.slice(0, 10).map(play).filter((x) => x)).toEqual([]);
  }, 600_000);
  it('on the last ten of the review’s starts', () => {
    expect(REVIEW_SEEDS.slice(10).map(play).filter((x) => x)).toEqual([]);
  }, 600_000);
});
