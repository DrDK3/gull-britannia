/**
 * What the wildlife says when the gull is by (agent fauna2; what asks for each: src/gull/game/wildlifeCalls.ts). Each is
 * a model of the thing that makes it: breath through a narrow place for a hiss, a snort or a blow, a voice through a
 * throat for a quack or a bark, a note for a pigeon or a kingfisher. The figures are from memory of the animals, not
 * read off recordings. All are heard from a few metres to a hundred, and are set below the gull's own calls.
 */
import type { FxDef } from '../bake';
import { buf, filter, mixInto, soften, white, type Buf } from '../dsp';
import { between, type Rng } from '../rng';
import { note } from '../song';
import { arc, ease, voice, type Formant } from '../voice';

/** Breath through a mouth or a nose: noise in one or two bands, with a level that runs along it (k, 0 to 1). */
function puff(sr: number, r: Rng, dur: number, bands: readonly (readonly [number, number, number])[], level: (k: number) => number): Buf {
  const out = buf(sr, dur);
  for (const [f, q, g] of bands) mixInto(out, filter(white(out.length, r), sr, 'bp', f, q), 0, g);
  for (let i = 0; i < out.length; i++) out[i] = out[i]! * level(i / out.length);
  return out;
}

/** A lip or a nostril that flaps in the breath: the level broken up at `hz`, unevenly. */
function flutter(b: Buf, sr: number, r: Rng, hz: (k: number) => number, depth: number): Buf {
  let ph = r();
  let g = 1;
  for (let i = 0; i < b.length; i++) {
    const was = ph;
    ph += hz(i / b.length) / sr;
    if (Math.floor(ph) !== Math.floor(was)) g = between(r, 0.6, 1);
    const x = ph % 1;
    b[i] = b[i]! * (1 - depth + depth * g * Math.exp(-x * 3.5) * Math.min(1, x * 14));
  }
  return b;
}

/** A cat: a spit, and the long hiss after it. */
function catHiss(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.9);
  const f = between(r, 2700, 3500);
  if (r() < 0.6) mixInto(out, puff(sr, r, 0.05, [[f * 0.7, 1, 1]], (k) => ease(k, 0, 0.1) * (1 - k)), 0, 0.8);
  const dur = between(r, 0.5, 0.75);
  mixInto(out, puff(sr, r, dur, [[f, 1.2, 1], [f * 1.9, 1.5, 0.5]], (k) => ease(k, 0, 0.12) * (1 - ease(k, 0.45, 1)) * (0.85 + 0.15 * Math.sin(k * 40))), 0.07 * sr, 1);
  return out;
}

/** A swan: one long breath, lower and softer than a cat's, with a catch in the throat at the end. */
function swanHiss(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.5);
  const f = between(r, 1500, 2100);
  const dur = between(r, 0.8, 1.25);
  mixInto(out, puff(sr, r, dur, [[f, 0.9, 1], [f * 2.1, 1.2, 0.35]], (k) => ease(k, 0, 0.3) * (1 - ease(k, 0.6, 1))), 0, 1);
  if (r() < 0.5) mixInto(out, voice(sr, { dur: 0.16, f0: (k) => 190 - 40 * k, amp: arc(0.15, 0.5), tilt: () => 8, formants: () => [[650, 220, 1], [1300, 400, 0.5]], breath: () => 0.8, jitter: 0.04, sub: () => 0.5 }, r), (dur - 0.05) * sr, 0.35);
  return out;
}

/** A mallard duck: "quaack, quack, quack", the first the longest, each a little lower and softer. */
function quack(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.7);
  const f = between(r, 225, 275);
  const n = 1 + Math.floor(r() * 4);
  let t = 0;
  for (let i = 0; i < n && t < 1.35; i++) {
    const dur = (i ? 0.15 : 0.22) * between(r, 0.9, 1.15);
    const throat = (k: number): Formant[] => [[850 + 450 * Math.sin(Math.PI * k), 220, 1], [1750, 350, 0.7], [2900, 600, 0.35]];
    mixInto(out, voice(sr, { dur, f0: (k) => f * (1.04 - 0.14 * k) * (1 - 0.02 * i), amp: arc(0.12, 0.45), tilt: () => 4, formants: throat, breath: () => 0.18, jitter: 0.025, shimmer: 0.12, sub: () => 0.25 }, r), t * sr, 1 - 0.14 * i);
    t += dur + between(r, 0.09, 0.15);
  }
  return out;
}

/** A town pigeon on a ledge: "oo-roo-coo-t'coo", low and rolled, all in the crop. */
function pigeonCoo(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.4);
  const f = between(r, 285, 345);
  let t = 0;
  const roll = { hz: between(r, 23, 29), depth: 0.02, am: 0.5 };
  for (const [dur, gap, p, g, rolled] of [[0.24, 0.04, 0.9, 0.5, 0], [0.55, 0.07, 1.15, 1, 1], [0.12, 0.03, 1, 0.5, 0], [0.42, 0, 0.98, 0.75, 1]] as const) {
    const d = dur * between(r, 0.88, 1.12);
    note(out, sr, r, t, g, { dur: d, f: [[0, f * p * 0.9], [0.35, f * p * 1.08], [1, f * p * 0.86]], h2: 0.2, h3: 0.07, breath: 0.12, a: 0.25, d: 0.4, trill: rolled ? roll : undefined });
    t += d + gap;
    if (t > 1.7) break;
  }
  return out;
}

/** A pigeon up off a ledge: three or four hard claps of the wings over its back, then the beat of it going. */
function wingClap(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.1);
  let t = 0;
  const claps = 3 + Math.floor(r() * 2);
  const n = claps + 3 + Math.floor(r() * 3);
  for (let i = 0; i < n && t < 1; i++) {
    const hard = i < claps;
    const d = hard ? 0.04 : 0.06;
    const tau = hard ? 0.09 : 0.3;
    mixInto(out, puff(sr, r, d, hard ? [[between(r, 1300, 1900), 1, 1], [520, 1.2, 0.8]] : [[between(r, 600, 900), 0.8, 1]], (k) => Math.min(1, k * 30) * Math.exp(-k / tau)), t * sr, hard ? between(r, 0.8, 1) : 0.4 * (1 - i / (n + 2)));
    t += between(r, 0.085, 0.105);
  }
  return soften(out, sr, 6500);
}

/** A kingfisher going by: "chee", thin and very high, once or twice, or a run of them. */
function kingfisher(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.2);
  const f = between(r, 5700, 6500);
  const n = 1 + Math.floor(r() * 4);
  let t = 0;
  for (let i = 0; i < n && t < 1; i++) {
    const dur = between(r, 0.1, 0.17);
    note(out, sr, r, t, 1 - 0.12 * i, { dur, f: [[0, f * 0.93], [0.25, f * 1.04], [1, f * 0.9]], h2: 0.04, breath: 0.08, a: 0.15, d: 0.4 });
    t += dur + between(r, 0.07, 0.16);
  }
  return out;
}

/** A peregrine at its ledge: "kek-kek-kek", harsh and quick, six to ten of them, swelling and tailing off. */
function peregrine(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.1);
  const f = between(r, 920, 1120);
  const n = 6 + Math.floor(r() * 5);
  const step = between(r, 0.165, 0.195);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    mixInto(out, voice(sr, { dur: 0.1, f0: (k) => f * (1 + 0.16 * Math.sin(Math.PI * k)) * (1 - 0.05 * u), amp: arc(0.12, 0.5), tilt: () => 4, formants: () => [[2100, 600, 1], [3500, 900, 0.8]], breath: () => 0.22, jitter: 0.02, shimmer: 0.12, sub: () => 0.4 }, r), i * step * between(r, 0.97, 1.03) * sr, 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.9)));
  }
  return out;
}

/** A seal come up: the water blown out of its nose, wet, and a breath taken in. */
function sealSnort(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.4);
  const dur = between(r, 0.3, 0.45);
  mixInto(out, flutter(puff(sr, r, dur, [[between(r, 520, 720), 0.8, 1], [1700, 0.9, 0.45]], (k) => ease(k, 0, 0.08) * (1 - ease(k, 0.3, 1))), sr, r, (k) => 38 - 14 * k, 0.6), 0, 1);
  mixInto(out, puff(sr, r, between(r, 0.4, 0.55), [[1050, 0.8, 1]], (k) => ease(k, 0, 0.5) * (1 - ease(k, 0.75, 1))), (dur + between(r, 0.1, 0.25)) * sr, 0.22);
  return out;
}

/** A porpoise's breath as its back goes over: a short quick puff, like a sneeze a long way off. */
function porpoisePuff(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.8);
  mixInto(out, puff(sr, r, between(r, 0.2, 0.3), [[between(r, 850, 1150), 0.7, 1], [2600, 0.9, 0.3]], (k) => ease(k, 0, 0.06) * Math.exp(-3.2 * k) * (1 - ease(k, 0.8, 1))), 0, 1);
  mixInto(out, puff(sr, r, 0.18, [[1500, 1, 1]], (k) => ease(k, 0, 0.6) * (1 - ease(k, 0.8, 1))), between(r, 0.3, 0.36) * sr, 0.18);
  return out;
}

/** A hedgehog about its supper: a dozen small wet sniffs, and a grunt. */
function hedgehog(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.8);
  let t = 0;
  while (t < 1.5) {
    const d = between(r, 0.05, 0.1);
    mixInto(out, puff(sr, r, d, [[between(r, 1300, 2300), 1.4, 1]], (k) => ease(k, 0, 0.35) * (1 - ease(k, 0.5, 1))), t * sr, between(r, 0.35, 1));
    t += d + between(r, 0.04, 0.13);
    if (r() < 0.12) {
      mixInto(out, voice(sr, { dur: 0.09, f0: () => 150, amp: arc(0.2, 0.5), tilt: () => 9, formants: () => [[600, 250, 1], [1200, 400, 0.4]], breath: () => 0.9, jitter: 0.05, sub: () => 0.4 }, r), t * sr, 0.4);
      t += 0.12;
    }
  }
  return out;
}

/** A horse blowing through its nose: a long breath that ends in the lips' flutter. */
function horseSnort(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.5);
  const dur = between(r, 0.8, 1.2);
  mixInto(out, flutter(puff(sr, r, dur, [[between(r, 420, 560), 0.7, 1], [1300, 0.8, 0.5], [2900, 0.9, 0.2]], (k) => ease(k, 0, 0.1) * (1 - ease(k, 0.45, 1))), sr, r, (k) => 27 - 9 * k, 0.75), 0, 1);
  return out;
}

/** A barn owl after dark: one long dry shriek, more breath than voice, up and then cut off. */
function owlScreech(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.9);
  const dur = between(r, 1.1, 1.7);
  const f = between(r, 1250, 1500);
  const up = (k: number) => 1 + 0.22 * ease(k, 0, 0.55) - 0.1 * ease(k, 0.8, 1);
  mixInto(out, voice(sr, { dur, f0: (k) => f * up(k), amp: (k) => ease(k, 0, 0.35) * (1 - ease(k, 0.88, 1)), tilt: () => 4, formants: () => [[2500, 900, 1], [4200, 1200, 0.6]], breath: () => 0.7, jitter: 0.05, shimmer: 0.3, sub: () => 0.3 }, r), 0, 1);
  return out;
}

/** The dog in the street, close to: one bark. */
function dogBark(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.45);
  const f = between(r, 300, 430);
  const v = voice(sr, { dur: between(r, 0.13, 0.19), f0: (k) => f * (0.9 + 0.35 * Math.sin(Math.PI * Math.min(1, k * 1.2))), amp: arc(0.06, 0.55), tilt: () => 5, formants: (k) => [[650 + 350 * Math.sin(Math.PI * k), 220, 1], [1500, 380, 0.7], [2700, 600, 0.3]], breath: () => 0.3, jitter: 0.03, shimmer: 0.1, sub: () => 0.35 }, r);
  return mixInto(out, v, 0, 1);
}

const call = (len: number, takes: number, loud: number, make: FxDef['make'], sr = 24000, rate = 0.04): FxDef => ({ sr, len, takes, loud, spread: { rate, gain: 2 }, make });

export const WILDLIFE_FX: Record<string, FxDef> = {
  cat_hiss: call(0.9, 4, -27, catHiss, 32000),
  swan_hiss: call(1.5, 4, -28, swanHiss),
  quack: call(1.7, 6, -27, quack),
  pigeon_coo: call(2.4, 6, -29, pigeonCoo, 16000, 0.02),
  wing_clap: call(1.1, 5, -28, wingClap),
  kingfisher_whistle: call(1.2, 5, -28, kingfisher, 32000, 0.03),
  peregrine_scold: call(2.1, 5, -27, peregrine, 24000, 0.03),
  seal_snort: call(1.4, 4, -28, sealSnort, 16000),
  porpoise_puff: call(0.8, 5, -28, porpoisePuff, 16000),
  hedgehog_snuffle: call(1.8, 5, -31, hedgehog, 16000),
  horse_snort: call(1.5, 4, -27, horseSnort, 16000),
  owl_screech: call(1.9, 4, -28, owlScreech),
  dog_bark: call(0.45, 5, -26, dogBark),
};
