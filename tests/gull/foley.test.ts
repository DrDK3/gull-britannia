// The effects as code (src/gull/app/sound/fx/): the kit measures what it should, every take is clean, takes differ,
// and each family sounds where the real thing does (docs/sound/effects.md has the targets).
import { describe, expect, it } from 'vitest';
import { bakeAll, bakeTake, DEFAULT_TAKES, TAKE_PEAK_DB } from '../../src/gull/app/sound/fx/bake';
import { Svf, buf, filter, white } from '../../src/gull/app/sound/fx/dsp';
import { FX } from '../../src/gull/app/sound/fx/index';
import { bandShare, centroid, integrated, likeness, momentaryMax, samplePeak, truePeak } from '../../src/gull/app/sound/fx/loudness';
import { bubble } from '../../src/gull/app/sound/fx/physical';
import { rng } from '../../src/gull/app/sound/fx/rng';
import { kyow } from '../../src/gull/app/sound/fx/defs/gull';

const sine = (sr: number, f: number, secs: number, amp: number, ph = 0) => {
  const b = new Float32Array(Math.round(sr * secs));
  for (let i = 0; i < b.length; i++) b[i] = amp * Math.sin((2 * Math.PI * f * i) / sr + ph);
  return b;
};

describe('the kit', () => {
  it('meters loudness by BS.1770: a 1 kHz sine at −20 dBFS in one channel is −23 LUFS, at 44.1 and 48 kHz', () => {
    for (const sr of [44100, 48000]) {
      const s = sine(sr, 1000, 5, Math.pow(10, -20 / 20));
      expect(integrated([s], sr)).toBeCloseTo(-23.0, 0);
      // Both channels: 3 dB louder.
      expect(integrated([s, s], sr)).toBeCloseTo(-20.0, 0);
    }
  });

  it('finds a true peak between the samples', () => {
    // A sine at a quarter of the rate, 45 degrees out: every sample is at 0.707 of the true peak.
    const s = sine(48000, 12000, 0.1, 0.9, Math.PI / 4);
    expect(samplePeak([s])).toBeLessThan(20 * Math.log10(0.9) - 2.5);
    expect(truePeak([s])).toBeGreaterThan(20 * Math.log10(0.9) - 0.6);
  });

  it('filters: a band-pass passes its centre at unit gain', () => {
    const sr = 32000;
    const f = new Svf(sr, 1000, 4);
    const s = sine(sr, 1000, 0.5, 1);
    let p = 0;
    for (let i = 0; i < s.length; i++) {
      f.tick(s[i]!);
      if (i > sr * 0.2) p = Math.max(p, Math.abs(f.bp));
    }
    expect(p).toBeGreaterThan(0.95);
    expect(p).toBeLessThan(1.05);
    const n = filter(white(sr, rng(1)), sr, 'lp', 500);
    expect(centroid(n, sr)).toBeLessThan(1200);
  });

  it('makes a bubble ring at its Minnaert frequency and rise', () => {
    const sr = 32000;
    const b = buf(sr, 0.2);
    bubble(b, sr, 0, 1000, 0.5, 0.1);
    const c = centroid(b, sr);
    expect(c).toBeGreaterThan(1000);
    expect(c).toBeLessThan(1300);
  });
});

describe('every effect', () => {
  const names = Object.keys(FX);

  it('has three takes or more, each inside its length, ramped at both ends, under its peak and not silent', () => {
    for (const name of names) {
      const def = FX[name]!;
      expect(def.takes ?? DEFAULT_TAKES, name).toBeGreaterThanOrEqual(3);
      for (const t of bakeAll(name, def)) {
        for (const c of t.chans) {
          expect(c.length / t.sr, name).toBeLessThanOrEqual(def.len + 1e-6);
          expect(c.every(Number.isFinite), `${name} finite`).toBe(true);
          expect(Math.abs(c[0]!), `${name} starts at rest`).toBeLessThan(1e-3);
          expect(Math.abs(c[c.length - 1]!), `${name} ends at rest`).toBeLessThan(1e-3);
        }
        expect(samplePeak(t.chans), name).toBeLessThanOrEqual(TAKE_PEAK_DB + 0.01);
        expect(momentaryMax(t.chans, t.sr), name).toBeGreaterThan(-45);
      }
    }
  });

  it('is never the same twice: no two takes correlate above 0.9', () => {
    for (const name of names) {
      const takes = bakeAll(name, FX[name]!).map((t) => t.chans[0]!.subarray(0, Math.min(t.chans[0]!.length, t.sr)));
      const sr = FX[name]!.sr ?? 32000;
      for (let i = 0; i < takes.length; i++) for (let j = i + 1; j < takes.length; j++) expect(likeness(takes[i]!, takes[j]!, sr, 0.002), `${name} ${i}/${j}`).toBeLessThan(0.9);
    }
  });

  it('is the same take every time it is baked (seeded)', () => {
    const a = bakeTake('squawk', FX['squawk']!, 1).chans[0]!;
    const b = bakeTake('squawk', FX['squawk']!, 1).chans[0]!;
    expect(a).toEqual(b);
  });
});

describe('the gull', () => {
  it('calls where a herring gull does: energy between 1 and 4 kHz, in notes a fifth to a third of a second', () => {
    for (const name of ['squawk', 'long_call']) {
      for (const t of bakeAll(name, FX[name]!)) expect(bandShare(t.chans[0]!, t.sr, 1000, 4000), name).toBeGreaterThan(0.6);
    }
    const sr = 32000;
    const k = kyow(sr, rng(3), 0.24, 1, 0.5);
    expect(k.length / sr).toBeGreaterThanOrEqual(0.2);
    expect(k.length / sr).toBeLessThanOrEqual(0.34);
  });

  it('walks on slate that rings above 1 kHz, and not in the harsh band, and planks that sound well under it', () => {
    const roof = bakeAll('step_roof', FX['step_roof']!);
    const wood = bakeAll('step_wood', FX['step_wood']!);
    // (mixdown) It had to be over 2 kHz: the audit found that harsh, 10 dB proud at 2.5 kHz.
    const roofs = roof.map((t) => centroid(t.chans[0]!, t.sr));
    const woods = wood.map((t) => centroid(t.chans[0]!, t.sr));
    expect(Math.min(...roofs)).toBeGreaterThan(900);
    expect(Math.max(...roofs)).toBeLessThan(2500);
    expect(Math.max(...woods)).toBeLessThan(0.75 * Math.min(...roofs));
  });

  it('splashes broadband, with a low thump first', () => {
    for (const t of bakeAll('splash', FX['splash']!)) {
      const c = t.chans[0]!;
      // Something in every octave from 125 Hz to 4 kHz.
      expect(bandShare(c, t.sr, 88, 177)).toBeGreaterThan(0.005);
      expect(bandShare(c, t.sr, 2800, 5600)).toBeGreaterThan(0.005);
      // The first 30 ms are low.
      expect(centroid(c.subarray(0, Math.round(0.03 * t.sr)), t.sr)).toBeLessThan(centroid(c.subarray(Math.round(0.1 * t.sr), Math.round(0.5 * t.sr)), t.sr));
    }
  });
});

/** The strongest period in a stretch, by autocorrelation, as a frequency between `lo` and `hi`. */
function pitchOf(x: Float32Array, sr: number, lo: number, hi: number): number {
  let best = 0;
  let at = 0;
  for (let lag = Math.floor(sr / hi); lag <= Math.ceil(sr / lo); lag++) {
    let s = 0;
    for (let i = 0; i + lag < x.length; i++) s += x[i]! * x[i + lag]!;
    if (s > best) [best, at] = [s, lag];
  }
  return sr / at;
}

describe('people and cues', () => {
  it("shouts like a man: a fundamental of 150 to 250 Hz and most of the energy in the first two formants' region", () => {
    for (const t of bakeAll('oi', FX['oi']!)) {
      const c = t.chans[0]!;
      // The loudest 60 ms.
      const w = Math.round(0.06 * t.sr);
      let top = 0;
      let start = 0;
      for (let i = 0; i + w < c.length; i += w >> 2) {
        let s = 0;
        for (let j = 0; j < w; j++) s += c[i + j]! ** 2;
        if (s > top) [top, start] = [s, i];
      }
      const f0 = pitchOf(c.subarray(start, start + w), t.sr, 120, 300);
      expect(f0).toBeGreaterThan(140);
      expect(f0).toBeLessThan(260);
      expect(bandShare(c, t.sr, 400, 3000)).toBeGreaterThan(0.6);
    }
  });

  it('(the lead, O-80) rings no bell in a cue that play repeats: an order done, the ladder’s first rungs and a halyard die away like wood', () => {
    // The owner: "bells constantly dominating the soundtrack". A struck bell rings on after the strike; wood is gone
    // in a tenth of a second. The ring: from the last 20 ms within 12 dB of the loudest to the last within 40 dB of it.
    const ring = (name: string): number => {
      let worst = 0;
      for (const t of bakeAll(name, FX[name]!)) {
        const c = t.chans[0]!;
        const w = Math.round(0.02 * t.sr);
        const rms: number[] = [];
        for (let i = 0; i + w <= c.length; i += w) {
          let e = 0;
          for (let j = 0; j < w; j++) e += c[i + j]! ** 2;
          rms.push(Math.sqrt(e / w));
        }
        const top = Math.max(...rms);
        const lastOver = (db: number) => rms.findLastIndex((x) => x > top * Math.pow(10, -db / 20));
        worst = Math.max(worst, (lastOver(40) - lastOver(12)) * 0.02);
      }
      return worst;
    };
    // Measured: wood and rope 0.10 to 0.28 s (the snare's rattle after the blocks is the longest), a klaxon 0.02 s,
    // the bells that are left 0.6 to 0.9 s.
    for (const name of ['objective', 'rung_up_1', 'rung_up_2', 'rung_up_3', 'rung_top', 'halyard']) expect(ring(name), name).toBeLessThan(0.35);
    // The measure does hear a bell: the medal keeps its handbell (a few a file) and the boom its own (seldom).
    for (const name of ['medal', 'bell_buoy']) expect(ring(name), name).toBeGreaterThan(0.5);
  });
});

describe('(habitat) the birds, the beasts and the sea', () => {
  /** Where each one's voice lies (Hz, the spectrum's centre of gravity), from memory of the birds (docs/sound/effects.md). */
  const VOICE: Record<string, [number, number]> = {
    sparrow: [3000, 5500], blackbird: [1600, 3200], wood_pigeon: [420, 700], swifts: [4500, 7000], jackdaw: [1200, 2800], rook: [800, 1900],
    chiffchaff: [3800, 5800], great_tit: [3000, 5200], wren: [4200, 6300], buzzard: [1800, 3400], owl: [650, 1700], skylark: [3000, 5000],
    curlew: [1100, 2500], oystercatcher: [2300, 3800], redshank: [2300, 3400], heron: [700, 2200], kittiwake: [1000, 2800], sheep: [450, 1900], cow: [150, 900],
    // (fauna2) What the wildlife says when the gull is by.
    cat_hiss: [2500, 7000], swan_hiss: [1400, 4500], quack: [600, 2400], pigeon_coo: [240, 650], wing_clap: [500, 3000], kingfisher_whistle: [5000, 7500],
    peregrine_scold: [1500, 4000], seal_snort: [500, 2200], porpoise_puff: [700, 3000], hedgehog_snuffle: [1100, 3200], horse_snort: [400, 2200], owl_screech: [1800, 5000], dog_bark: [500, 2200],
  };
  it('each speaks in its own part of the spectrum', () => {
    for (const [name, [lo, hi]] of Object.entries(VOICE)) {
      for (const [k, t] of bakeAll(name, FX[name]!).entries()) {
        const c = centroid(t.chans[0]!, t.sr);
        expect(c, `${name}, take ${k + 1}`).toBeGreaterThan(lo);
        expect(c, `${name}, take ${k + 1}`).toBeLessThan(hi);
      }
    }
  });

  it('a wave gathers, breaks and drains: loudest a quarter to a half of the way in, and brighter as it drains than as it gathers', () => {
    for (const t of bakeAll('wave', FX['wave']!)) {
      const c = t.chans[0]!;
      const w = Math.round(0.4 * t.sr);
      let at = 0;
      let most = 0;
      for (let i = 0; i + w < c.length; i += w / 4) {
        let s = 0;
        for (let j = Math.floor(i); j < i + w; j++) s += c[j]! * c[j]!;
        if (s > most) [most, at] = [s, i];
      }
      const peak = at / t.sr;
      expect(peak).toBeGreaterThan(1.1);
      expect(peak).toBeLessThan(3.4);
      expect(centroid(c.subarray(Math.round((peak + 2) * t.sr)), t.sr)).toBeGreaterThan(centroid(c.subarray(0, Math.round(1.1 * t.sr)), t.sr));
    }
  });
});
