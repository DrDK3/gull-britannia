import { describe, expect, it } from 'vitest';
import { CAP_BYTES, FxStore } from '../../src/gull/app/sound/fx/store';
import { FX } from '../../src/gull/app/sound/fx/index';

/** An audio context that only makes buffers. */
const ctx = {
  sampleRate: 48000,
  createBuffer: (channels: number, length: number, sampleRate: number) => ({ numberOfChannels: channels, length, sampleRate, duration: length / sampleRate, copyToChannel: () => undefined }),
} as unknown as BaseAudioContext;

describe('(habitat) the store of baked sound', () => {
  it('keeps under its cap when everything there is has been heard, and never lets go of what it holds', () => {
    const s = new FxStore(ctx, 'sync');
    s.hold('fx', ['flap', 'rung_up_1', 'objective']);
    s.get('fx', 'flap');
    s.get('fx', 'rung_up_1');
    s.get('fx', 'objective');
    s.get('fx', 'paddle');
    for (const n of Object.keys(FX)) {
      if (n !== 'paddle') s.get('fx', n);
      expect(s.bytes).toBeLessThanOrEqual(CAP_BYTES);
    }
    expect(s.bytes).toBeGreaterThan(CAP_BYTES * 0.8);
    for (const n of ['flap', 'rung_up_1', 'objective']) expect(s.has('fx', n), n).toBe(true);
    expect(s.has('fx', 'paddle')).toBe(false);
    s.dispose();
  }, 60_000);
});
