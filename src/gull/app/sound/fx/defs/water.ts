/**
 * Water: a splash is a slap and a low thump, the cavity's "bloop", spray, then many small bubbles, each a short sine
 * chirping upward, scattered and thinning (physical.ts bubble); droplets fall back after. Lapping is the same in slow
 * little groups against stone: a swell, the slap into the wall and the hollow under it, a few bubbles, a trickle.
 */
import type { FxDef } from '../bake';
import { Reson, brown, buf, filter, mixInto, shape, soften, white, type Buf } from '../dsp';
import { bubble, bubbles, grains } from '../physical';
import { between, type Rng } from '../rng';

/** A short burst of broadband noise: the moment of contact with the surface. */
function slap(sr: number, r: Rng, ms: number, lp: number): Buf {
  const b = white(Math.ceil((ms / 1000) * 6 * sr), r);
  shape(b, sr, ms / 4000, ms / 1000);
  return filter(b, sr, 'lp', lp, 0.7);
}

/** The low thump of a body meeting water. */
function thump(sr: number, r: Rng, f: number, tau: number, len = 0.3): Buf {
  const b = brown(Math.ceil(len * sr), r);
  soften(b, sr, f);
  soften(b, sr, f);
  return shape(b, sr, 0.003, tau);
}

/** The gull going in: everything a body of about a kilogram makes of the water. */
function splash(sr: number, r: Rng, big = 1): Buf {
  const out = buf(sr, 1.3);
  mixInto(out, slap(sr, r, 3, 2500), 0, 0.45 * big);
  mixInto(out, thump(sr, r, 220, 0.045), 0, 4 * big);
  // The cavity closing behind it: one big bubble, low, rising.
  bubble(out, sr, between(r, 0.05, 0.09), between(r, 240, 360), 0.45 * big, 0.5);
  // Spray thrown up.
  const spray = white(Math.ceil(0.5 * sr), r);
  filter(spray, sr, 'hp', 2500, 0.7);
  shape(spray, sr, 0.008, 0.11);
  mixInto(out, spray, between(r, 0.02, 0.035) * sr, 0.3 * big);
  // The water's own slosh.
  const slosh = brown(Math.ceil(0.7 * sr), r);
  soften(slosh, sr, 500);
  shape(slosh, sr, 0.05, 0.22, 0, 0.02);
  filter(slosh, sr, 'hp', 120, 0.7);
  mixInto(out, slosh, 0, 0.8 * big);
  bubbles(out, sr, r, 0.02, 0.65, Math.round(70 * big), 500, 3500, 0.22, 2.5);
  // Droplets falling back: small, bright, spread out.
  bubbles(out, sr, r, 0.15, 1.0, Math.round(22 * big), 1100, 4200, 0.07, 1.3, 0.2);
  grains(out, sr, r, 0.12, 0.9, 25, 3000, 8000, 0.03, 0.002);
  return out;
}

/** A seaplane's touch: each float's slap and thump, a skip, and spray hissing off the chines as the water takes her. */
function alight(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.6);
  for (const [at, big] of [[0, 1], [between(r, 0.07, 0.13), 0.8], [between(r, 0.34, 0.46), 0.55]] as const) {
    mixInto(out, slap(sr, r, 4, 1900), at * sr, 0.4 * big);
    mixInto(out, thump(sr, r, 150, 0.06), at * sr, 3 * big);
    bubbles(out, sr, r, at + 0.02, at + 0.5, 30, 400, 2400, 0.12, 2);
  }
  const hiss = white(Math.ceil(2.5 * sr), r);
  filter(hiss, sr, 'bp', (t) => 2600 - 520 * t, 0.7);
  shape(hiss, sr, 0.12, 0.75);
  mixInto(out, hiss, 0.03 * sr, 0.42);
  grains(out, sr, r, 0.15, 1.9, 90, 2500, 8000, 0.05, 0.002);
  return out;
}

/** A small thing into the water: a tiny slap, one ringing bubble, a few more, a drop or two. */
function plop(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.45);
  mixInto(out, slap(sr, r, 2, 4000), 0, 0.25);
  bubble(out, sr, between(r, 0.004, 0.014), between(r, 650, 1250), 0.5, between(r, 0.4, 0.8));
  bubbles(out, sr, r, 0.03, 0.22, 2 + Math.floor(r() * 4), 900, 2800, 0.12, 2);
  bubbles(out, sr, r, 0.12, 0.35, 2, 1800, 3800, 0.04, 1);
  return out;
}

/** A webbed foot's stroke on the surface. */
function paddle(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.3);
  const w = white(Math.ceil(0.22 * sr), r);
  const f0 = between(r, 450, 550);
  filter(w, sr, 'bp', (t) => f0 + 2000 * t, 1.2);
  shape(w, sr, 0.04, 0.05);
  mixInto(out, w, 0, 0.6);
  const low = brown(Math.ceil(0.2 * sr), r);
  soften(low, sr, 350);
  shape(low, sr, 0.03, 0.05);
  filter(low, sr, 'hp', 120, 0.7);
  mixInto(out, low, 0, 0.7);
  bubbles(out, sr, r, 0.03, 0.2, 3 + Math.floor(r() * 6), 600, 2600, 0.1, 1.5);
  return out;
}

/** Feet skimming the water at speed: a hiss of spray full of tiny bubbles. */
function skim(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.55);
  const w = white(Math.ceil(0.5 * sr), r);
  filter(w, sr, 'hp', 1800, 0.7);
  shape(w, sr, 0.03, 0.12, 0.12);
  mixInto(out, w, 0, 0.15);
  const swish = white(Math.ceil(0.4 * sr), r);
  filter(swish, sr, 'bp', 800, 1);
  shape(swish, sr, 0.03, 0.1, 0.08);
  mixInto(out, swish, 0, 0.7);
  bubbles(out, sr, r, 0.01, 0.4, 45, 1400, 5000, 0.06, 1);
  return out;
}

/**
 * One wavelet meeting a quay wall: the swell, the slap and the hollow under the stones (`hollow`, Hz), a few bubbles,
 * then the trickle off the wall.
 */
export function lap(sr: number, r: Rng, hollow = between(r, 170, 340), clop = 1): Buf {
  const out = buf(sr, 1.3);
  const rise = between(r, 0.1, 0.25);
  const swell = brown(Math.ceil(0.9 * sr), r);
  soften(swell, sr, (t) => 300 + 400 * Math.min(1, t / rise));
  shape(swell, sr, rise, between(r, 0.15, 0.3));
  filter(swell, sr, 'hp', 110, 0.7);
  mixInto(out, swell, 0, 0.9);
  // The slap at the top of the swell, and the cavity under it answering.
  const s = slap(sr, r, between(r, 4, 9), between(r, 1200, 2200));
  const res = new Reson(sr, hollow, between(r, 0.03, 0.06));
  const c = new Float32Array(s.length + Math.ceil(0.25 * sr));
  for (let i = 0; i < c.length; i++) c[i] = res.tick(i < s.length ? s[i]! : 0) * 18;
  mixInto(out, s, rise * sr, 0.25 * clop);
  mixInto(out, c, rise * sr, 0.5 * clop);
  bubbles(out, sr, r, rise, rise + 0.3, 5 + Math.floor(r() * 10), 450, 2200, 0.06, 2);
  bubbles(out, sr, r, rise + 0.25, 1.15, 3 + Math.floor(r() * 6), 1500, 3500, 0.025, 1);
  // (habitat) The wet of it, which was missing: nothing of a lap lay above 3 kHz, so it was a knock and not water. The
  // broken lip hisses as it runs along the stones, and drops fall back. One lap in four has a second behind it.
  const wet = white(Math.ceil(0.7 * sr), r);
  filter(wet, sr, 'bp', (t) => 5200 - 2600 * Math.min(1, t / 0.5), 0.6);
  shape(wet, sr, between(r, 0.02, 0.09), between(r, 0.08, 0.2));
  mixInto(out, wet, rise * sr, between(r, 0.02, 0.07) * clop);
  grains(out, sr, r, rise + 0.05, 1.1, 6 + Math.floor(r() * 16), 2500, 9000, 0.03, 0.003);
  if (r() < 0.25) {
    const at = rise + between(r, 0.3, 0.5);
    mixInto(out, slap(sr, r, between(r, 4, 8), between(r, 1400, 2600)), at * sr, 0.15 * clop);
    bubbles(out, sr, r, at, at + 0.25, 4 + Math.floor(r() * 6), 500, 2400, 0.05, 2);
  }
  return out;
}

/** Water under a hull: the slap into the curve of the planks and the hollow inside her, deeper and rounder. */
function lapHull(sr: number, r: Rng): Buf {
  return lap(sr, r, between(r, 110, 200), 1.4);
}

/** A drip into the bilge, under the hull's steel. */
function drip(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.3);
  bubble(out, sr, 0.003, between(r, 1100, 2300), 0.6, between(r, 0.2, 0.5));
  mixInto(out, slap(sr, r, 1, 6000), 0, 0.08);
  return out;
}

/** Mud at low water: a bubble of gas breaking through the skin. */
function mudPop(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.15);
  bubble(out, sr, between(r, 0.002, 0.02), between(r, 180, 750), 0.5, between(r, 0.5, 2));
  if (r() < 0.5) bubble(out, sr, between(r, 0.02, 0.06), between(r, 500, 1200), 0.2, 1);
  grains(out, sr, r, 0.003, 0.03, 2 + Math.floor(r() * 3), 3000, 7000, 0.15, 0.0015);
  return out;
}

export const WATER_FX: Record<string, FxDef> = {
  splash: { sr: 32000, len: 1.3, takes: 4, loud: -16, spread: { rate: 0.06, gain: 1.5, bright: 0.2 }, make: (sr, r) => splash(sr, r) },
  // handoff: (floats) two floats meeting the water a moment apart, and the long hiss as she runs on.
  float_touch: { sr: 32000, len: 2.6, takes: 3, loud: -17, spread: { rate: 0.05, gain: 1 }, make: (sr, r) => alight(sr, r) },
  plop: { sr: 32000, len: 0.45, takes: 5, loud: -22, spread: { rate: 0.1, gain: 2, bright: 0.2 }, make: (sr, r) => plop(sr, r) },
  paddle: { len: 0.3, takes: 6, loud: -28, spread: { rate: 0.08, gain: 2, bright: 0.2 }, make: (sr, r) => paddle(sr, r) },
  skim: { sr: 32000, len: 0.55, takes: 4, loud: -22, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => skim(sr, r) },
  lap: { len: 1.3, takes: 14, sr: 32000, loud: -26, spread: { rate: 0.1, gain: 3, bright: 0.3 }, make: (sr, r) => lap(sr, r) },
  lap_hull: { len: 1.3, takes: 10, sr: 32000, loud: -26, spread: { rate: 0.1, gain: 3, bright: 0.3 }, make: (sr, r) => lapHull(sr, r) },
  drip: { sr: 32000, len: 0.3, takes: 8, loud: -26, spread: { rate: 0.12, gain: 2 }, make: (sr, r) => drip(sr, r) },
  mud_pop: { len: 0.15, takes: 10, loud: -28, spread: { rate: 0.2, gain: 3 }, make: (sr, r) => mudPop(sr, r) },
};
