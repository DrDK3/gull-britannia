/**
 * (the lead; found by agent sitting) File 3 always ends. The tin snatched as the search party comes to boat nine,
 * dropped, and put back in her pot by a soldier with the party already at the boat, left the file with no ending:
 * the party takes the tin only as it arrives, the skipper has gone up with them, and nobody is left to lift the lid.
 * Whenever the tin is in the pot with the party at the boat, they have it: in the first sitting as in the second.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import type { Mission3 } from '../../src/gull/game/m3';
import { DT } from './pilot';
import { layFile } from './stranger';

function lay(sitting: 1 | 2) {
  const m = layFile('m3', { seed: 7, sitting }).m as Mission3;
  m.start();
  const step = (seconds: number, until?: () => boolean) => {
    for (let i = 0; i < seconds * 60 && !m.finished && !until?.(); i++) m.step(DT, NO_CONTROLS, false);
  };
  return { m, step };
}

describe('File 3, the tin put back in the pot with the party at boat nine', () => {
  for (const sitting of [1, 2] as const) {
    it(`sitting ${sitting}: the party has it, and the file ends`, () => {
      const { m, step } = lay(sitting);
      m.tin.state = ItemState.Held; // out of the pot as they come
      const home = { ...m.tin.pos };
      // (Straight to boat nine: the boats before it are not what is tried here.)
      (m.watch as unknown as { moveTo(k: number): void }).moveTo(9);
      step(40, () => m.watch.pieceStarted);
      expect(m.watch.pieceStarted).toBe(true);
      // They came to an empty pot: nothing is lost yet.
      expect(m.outcome).not.toBe('compromised');
      m.tin.state = ItemState.Placed;
      m.tin.pos = home;
      step(12);
      expect([m.outcome, m.finished]).toEqual(['compromised', true]);
    });
  }

  it('sitting 1: with the tin kept out of the pot the file is not lost by it', () => {
    const { m, step } = lay(1);
    m.tin.state = ItemState.Held;
    (m.watch as unknown as { moveTo(k: number): void }).moveTo(9);
    step(40, () => m.watch.pieceStarted);
    step(12);
    expect(m.outcome).not.toBe('compromised');
  });
});
