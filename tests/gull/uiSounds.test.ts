/**
 * (mixdown, O-127) The interface's sounds: which sheet is opened and which gone back to, a run thinned, a slider's tick
 * that follows it, and Section G's desk itself: short, quiet, and there without its recordings.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { bakeAll } from '../../src/gull/app/sound/fx/bake';
import { DESK_FX } from '../../src/gull/app/sound/fx/defs/desk';
import { momentaryMax } from '../../src/gull/app/sound/fx/loudness';
import { LAYERED, REC_CUTS, dropRecorded, takeRecorded } from '../../src/gull/app/sound/fx/recorded';
import { RECIPES } from '../../src/gull/app/sound/recipes';
import { Run, Trail, platesSaid, tickRate } from '../../src/gull/ui/sounds';
import { bringRecorded } from '../../tools/foley/rec';

afterAll(dropRecorded);

describe('what the hand did', () => {
  it('opens a sheet not seen yet, and goes back to one that was', () => {
    const t = new Trail();
    expect(['title', 'title', 'settings', 'title', 'briefing', 'ready'].map((x) => t.to(x))).toEqual(['open', undefined, 'open', 'back', 'open', 'open']);
    expect(t.to('title')).toBe('back');
    // In flight there is no card: what comes next is new.
    expect(t.to(undefined)).toBeUndefined();
    expect(t.to('ready')).toBe('open');
  });

  it('thins a run, and each of it steps back from the one before', () => {
    const run = new Run();
    const heard = Array.from({ length: 40 }, (_, k) => run.at(k * 20, 70)).filter((x) => x !== undefined);
    expect(heard.length).toBe(10);
    expect(heard[0]).toBe(0);
    expect(heard[1]).toBeLessThan(0);
    expect(Math.min(...heard)).toBe(-6);
    expect(run.at(2000, 70)).toBe(0);
  });

  it('ticks a little higher as a slider goes up', () => {
    expect(tickRate({ min: '0', max: '1', value: '0' })).toBeLessThan(tickRate({ min: '0', max: '1', value: '0.5' }));
    expect(tickRate({ min: '0', max: '1', value: '1' })).toBeLessThan(1.2);
  });
});

describe('what comes up on the glass', () => {
  it('opens the radio for a line and closes it after the last, and not between two', () => {
    expect(platesSaid({}, { radio: 1 })).toEqual(['radio_open']);
    expect(platesSaid({ radio: 1 }, { radio: 2 })).toEqual([]);
    expect(platesSaid({ radio: 2 }, {})).toEqual(['radio_close']);
  });
  it('gives a new slip, headline and photograph one sound each, and a slip none beside a greater', () => {
    expect(platesSaid({ slip: 3 }, { slip: 4 })).toEqual(['slip']);
    expect(platesSaid({ slip: 4 }, { slip: 4 })).toEqual([]);
    expect(platesSaid({ slip: 4 }, { slip: 5, headline: 6 })).toEqual(['typed']);
    expect(platesSaid({ headline: 6 }, { headline: 6, photo: 'x' })).toEqual(['photo']);
  });
});

describe('Section G’s desk', () => {
  it('has a name on the board for every sound, and no caption', () => {
    const named = Object.keys(RECIPES).filter((n) => RECIPES[n]!.group === 'interface');
    expect(named.sort()).toEqual(Object.keys(DESK_FX).sort());
    for (const n of named) expect(RECIPES[n]!.caption, n).toBeUndefined();
    for (const n of LAYERED) expect(RECIPES[n], n).toBeDefined();
  });

  for (const how of ['on its models', 'with its recordings'] as const)
    it(`is over in 120 ms and quiet, ${how}`, () => {
      if (how === 'on its models') dropRecorded();
      else bringRecorded();
      for (const [name, def] of Object.entries(DESK_FX)) {
        expect(def.takes, name).toBeGreaterThanOrEqual(4);
        for (const t of bakeAll(name, def)) {
          const len = t.chans[0]!.length / t.sr;
          expect(len, name).toBeLessThanOrEqual(name === 'ui_begin' ? 0.5 : name === 'ui_move' ? 0.08 : 0.121);
          expect(momentaryMax(t.chans, t.sr), name).toBeLessThan(name === 'ui_begin' ? -28 : -33);
        }
      }
    });

  it('takes a file only if it is the one the cuts were made in', () => {
    dropRecorded();
    expect(takeRecorded('keys', new Uint8Array(100))).toBe(false);
    expect(Object.values(REC_CUTS).every((c) => c.at.length > 1)).toBe(true);
  });
});
