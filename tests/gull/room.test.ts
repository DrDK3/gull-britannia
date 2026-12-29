/** (mixdown, O-127) What the music makes room for, and that nothing is asked twice. */
import { describe, expect, it } from 'vitest';
import { RECIPES } from '../../src/gull/app/sound/recipes';
import { MUST_HEAR } from '../../src/gull/app/sound/stage/scenes';
import { STEPS_BACK, backFor } from '../../src/gull/app/sound/stage/room';

describe('the music makes room', () => {
  it('steps back for everything that must be heard, and says so of sounds there are', () => {
    for (const n of Object.keys(STEPS_BACK)) expect(RECIPES[n], n).toBeDefined();
    for (const { name } of MUST_HEAR) expect(backFor(name, RECIPES[name]!.group === 'mission')?.all ?? 0, name).toBeLessThanOrEqual(-4);
  });
  it('steps back for nothing that tells the player nothing', () => {
    for (const n of ['step_quay', 'flap', 'gull_far', 'boot']) expect(backFor(n, false)).toBeUndefined();
  });
  it('is never gone for long: ten seconds at the most, and the tune goes on under it', () => {
    for (const b of Object.values(STEPS_BACK)) {
      expect(b.s).toBeLessThanOrEqual(10);
      expect(b.all + b.band).toBeGreaterThanOrEqual(-15);
    }
  });
});
