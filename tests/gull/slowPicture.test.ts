/** (review 11, C-4) When a slow machine is offered the smooth picture (src/gull/app/slowPicture.ts), and which picture a device starts on. */
import { describe, expect, it } from 'vitest';
import { OFFER_S, SLOW_FPS, SLOW_S, SlowPicture, type PictureNow } from '../../src/gull/app/slowPicture';
import { defaultPreset, loadGraphics } from '../../src/render/graphics';

const NOW: PictureNow = { flying: true, preset: 'balanced', software: false, scripted: false, busy: false };
/** `s` seconds at `fps`; returns when the plate was first up (s), if it was. */
function run(p: SlowPicture, fps: number, s: number, now: Partial<PictureNow> = {}): number | undefined {
  let up: number | undefined;
  for (let i = 1; i <= Math.round(s * fps); i++) if (p.frame(1 / fps, { ...NOW, ...now }) && up === undefined) up = i / fps;
  return up;
}

describe('the plate that offers the smooth picture', () => {
  it('comes after ten slow seconds together, and not for a picture that is only modest', () => {
    const up = run(new SlowPicture(), 12, 30);
    expect(up).toBeGreaterThanOrEqual(SLOW_S);
    expect(up).toBeLessThan(SLOW_S + 1.5);
    expect(run(new SlowPicture(), SLOW_FPS + 4, 120)).toBeUndefined();
    expect(run(new SlowPicture(), 60, 60)).toBeUndefined();
  });

  it('one good second starts the count again', () => {
    const p = new SlowPicture();
    for (let k = 0; k < 6; k++) {
      expect(run(p, 10, 8)).toBeUndefined();
      expect(run(p, 40, 2.2)).toBeUndefined();
    }
  });

  it('is offered once a visit, for a while', () => {
    const p = new SlowPicture();
    expect(run(p, 10, SLOW_S + OFFER_S + 3)).toBeDefined();
    expect(p.showing).toBe(false);
    expect(run(p, 10, 60)).toBeUndefined();
    expect(run(new SlowPicture(true), 10, 60)).toBeUndefined();
  });

  it('is not offered on Smooth or Custom, on a software renderer, or while a script steps the game or nobody flies', () => {
    for (const now of [{ preset: 'performance' }, { preset: 'custom' }, { software: true }, { scripted: true }, { flying: false }]) expect(run(new SlowPicture(), 5, 60, now), JSON.stringify(now)).toBeUndefined();
    expect(run(new SlowPicture(), 5, 60, { preset: 'ultra' })).toBeDefined();
  });

  it('waits for a lesson, a warning and the moment that matters, and stands aside if one comes', () => {
    const p = new SlowPicture();
    expect(run(p, 10, 40, { busy: true })).toBeUndefined();
    expect(run(p, 10, 1)).toBeLessThan(0.2);
    expect(run(p, 10, 5, { busy: true })).toBeUndefined();
    expect(p.showing).toBe(false);
    expect(run(p, 10, 1)).toBeDefined();
  });
});

describe('the picture a device starts on', () => {
  it('is Smooth where the main pointer is a finger or there is no graphics card, and Balanced elsewhere', () => {
    expect(defaultPreset('Apple GPU', true)).toBe('performance');
    expect(defaultPreset('ANGLE (Intel UHD)', false)).toBe('balanced');
    expect(defaultPreset('ANGLE (SwiftShader)')).toBe('performance');
  });

  it('and a saved choice is never overridden', () => {
    const kept = globalThis.localStorage;
    const saved = JSON.stringify({ ...loadGraphics('Apple GPU', false) });
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => saved, setItem: () => {} } });
    try {
      expect(loadGraphics('Apple GPU', true).preset).toBe('balanced');
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: kept });
    }
  });
});
