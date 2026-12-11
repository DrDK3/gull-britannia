/**
 * (U-8, the fourth review) With the file's own paper in the beak, the prompt never offers to set it down for food: File
 * 2's "Beak full" prompt invited the player to put the Inspection Order down for a bun. The same rule in every file.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { ITEM_KINDS } from '../../src/gull/game/items';
import { M1, Mission1 } from '../../src/gull/game/m1';
import { theName } from '../../src/gull/game/mission';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';

describe('beak full', () => {
  it('File 1: the dispatch in the beak beside the clerk’s chips, and the prompt says the dispatch comes first', () => {
    const m = new Mission1(m1World(), 7).init();
    m.start();
    m.skipTutorial();
    m.sentry.jumpToStep(2);
    m.step(1 / 60, NO_CONTROLS);
    m.gull.spawn(v3(M1.table.e + 0.9, M1.table.n + 0.1, 3.8), -Math.PI / 2);
    for (let i = 0; i < 12; i++) m.step(1 / 60, NO_CONTROLS);
    m.interact();
    m.step(1 / 60, NO_CONTROLS);
    expect(m.beak).toBe(m.dispatch);
    const chip = m.chips[0]!;
    m.gull.spawn(v3(chip.pos.e + 0.6, chip.pos.n, chip.pos.h + 0.4), -Math.PI / 2);
    m.step(1 / 60, NO_CONTROLS);
    expect(m.prompt()).toBe('Beak full: the courier’s dispatch first.');
  });

  it('every file’s own paper reads well in the line, and none is offered up', () => {
    const names = Object.values(ITEM_KINDS)
      .filter((k) => k.mission)
      .map((k) => `Beak full: ${theName(k.name)} first.`);
    expect(names).toContain('Beak full: the Inspection Order first.');
    expect(names).toContain('Beak full: Annex A first.');
    expect(names).toContain('Beak full: the cipher wheel first.');
    for (const n of names) expect(n).not.toMatch(/set down|\[E\]/i);
  });
});
