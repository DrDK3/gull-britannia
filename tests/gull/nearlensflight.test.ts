/**
 * (nearlens) The flight that the gull is measured on against pale things: made in the calm (a hazy day) and in the breeze (a
 * fair one) and, with NEARLENS_TAPE=<dir>, its inputs kept for the browser (tools/nearlens/against.cjs); the breeze's
 * twice, the second time to be shown under the gale's overcast (in the gale itself nobody flies this way). The lens is held to the walks'
 * rule on it too: in the open air it has nothing to do and does nothing sudden.
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WEATHERS, weatherWind } from '../../src/gull/game/weather';
import { faults } from './nearWalk';
import { flight } from './nearWalks';

const tape = process.env.NEARLENS_TAPE;

describe('a flight over the lower town', () => {
  for (const id of ['calm', 'breeze'] as const)
    it(id, () => {
      let steps: unknown[] = [];
      const w = flight(id, tape ? (c) => (steps = c.record()) : undefined);
      if (tape) {
        writeFileSync(`${tape}/flight.${id}.json`, JSON.stringify({ file: 'free', weather: id, steps, frames: [] }));
        if (id === 'breeze') writeFileSync(`${tape}/flight.overcast.json`, JSON.stringify({ file: 'free', weather: 'gale', wind: weatherWind(WEATHERS.breeze, 1), steps, frames: [] }));
      }
      expect(w.ok, w.why).toBe(true);
      expect(w.cam.frames.length).toBeGreaterThan(1500);
      expect(faults(w.cam, false)).toEqual([]);
    }, 240_000);
});
