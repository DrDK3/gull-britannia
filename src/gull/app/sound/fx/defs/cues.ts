/**
 * The mission's own cues, which must be the clearest things in the mix and pleasant the fortieth time. None is in a
 * key (the music is agent maestro's, in keys of its own): a rubber stamp on a form, a pencil's tick and its end
 * tapped on the desk, a camera's shutter, wood blocks, a drum, a klaxon.
 *
 * (the lead, O-80) No bell in any cue that play repeats. The owner, after playing: "bells constantly dominating the
 * soundtrack". An order done rang a desk bell at 2.1 kHz seven times in a first-time player's first hundred seconds
 * of File 1 (every lesson is an order) and thirteen times in five minutes of free flight; the ladder's first two
 * rungs were handbells and its top two an electric alarm bell. Only the medal keeps its handbell: a few a file.
 */
import type { FxDef } from '../bake';
import { brown, buf, filter, mixInto, saturate, shape, soften, white, type Buf } from '../dsp';
import { grains, knock, whoosh, type Material } from '../physical';
import { between, near, type Rng } from '../rng';
import { ease, voice } from '../voice';
import { bell } from './machines';

/** A desk under paper: a dull wooden knock. */
const DESK: Material = { modes: [{ f: 180, tau: 0.03, amp: 1 }, { f: 420, tau: 0.025, amp: 0.8 }, { f: 950, tau: 0.015, amp: 0.4 }], grit: 0, hard: 0.5 };
/** A wood block: a hollow cavity's ring and the block's own modes. */
const block = (f: number): Material => ({ modes: [{ f, tau: 0.05, amp: 1 }, { f: f * 2.73, tau: 0.02, amp: 0.4 }, { f: f * 4.1, tau: 0.01, amp: 0.2 }], grit: 0, hard: 0.95 });
/** A pencil's end on a desk through a sheet of paper: small, dry and wooden. */
const pencilEnd = (f: number): Material => ({ modes: [{ f, tau: 0.03, amp: 1 }, { f: f * 2.45, tau: 0.018, amp: 0.5 }, { f: f * 4.8, tau: 0.01, amp: 0.25 }], grit: 0, hard: 0.75 });
/** A shutter's parts. */
const SHUTTER: Material = { modes: [{ f: 2900, tau: 0.01, amp: 1 }, { f: 5200, tau: 0.008, amp: 0.6 }, { f: 1600, tau: 0.012, amp: 0.4 }], grit: 0, hard: 1 };

/** Paper handled: a crisp rustle. */
function paper(out: Buf, sr: number, r: Rng, t0: number, t1: number, amp: number): void {
  grains(out, sr, r, t0, t1, Math.round((t1 - t0) * 120), 1500, 7000, amp, 0.008, 0.8);
}

/** Delivered: a rubber stamp brought down on the form. */
function stamp(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.45);
  paper(out, sr, r, 0, 0.06, 0.05);
  const at = between(r, 0.05, 0.07);
  mixInto(out, knock(sr, 0.3, DESK, 1, r), at * sr, 1.4);
  const thud = brown(Math.ceil(0.1 * sr), r);
  soften(thud, sr, 250);
  shape(thud, sr, 0.002, 0.02);
  mixInto(out, thud, at * sr, 2);
  const lift = white(Math.ceil(0.05 * sr), r);
  filter(lift, sr, 'bp', 1800, 1.5);
  shape(lift, sr, 0.005, 0.012);
  mixInto(out, lift, (at + 0.09) * sr, 0.15);
  return out;
}

/** An order done: a pencil's tick on the list, and its end tapped twice on the desk, the second tap a little higher. */
function tick(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.6);
  const s1 = white(Math.ceil(0.03 * sr), r);
  filter(s1, sr, 'bp', 3500, 1.2);
  shape(s1, sr, 0.003, 0.01);
  mixInto(out, s1, 0, 0.25);
  const s2 = white(Math.ceil(0.08 * sr), r);
  filter(s2, sr, 'bp', (t) => 3000 + 8000 * t, 1.2);
  shape(s2, sr, 0.01, 0.03);
  mixInto(out, s2, 0.04 * sr, 0.3);
  const at = between(r, 0.16, 0.19);
  const f = near(r, 330, 0.04);
  mixInto(out, knock(sr, 0.2, pencilEnd(f), 0.8, r), at * sr, 0.6);
  mixInto(out, knock(sr, 0.2, pencilEnd(f * 1.26), 1, r), (at + between(r, 0.1, 0.12)) * sr, 0.75);
  return out;
}

/**
 * (orders, O-117) An order of the day stamped: a heavy dater, not Delivered's small one. It is pressed on its pad, lifted,
 * brought down on a stack of forms with the weight of an arm, and its sprung frame clacks back up.
 */
function orderstamp(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.7);
  mixInto(out, knock(sr, 0.12, DESK, 0.35, r), 0, 0.3);
  grains(out, sr, r, 0.03, 0.09, 9, 700, 2400, 0.04, 0.01, 0.8);
  const at = between(r, 0.23, 0.26);
  mixInto(out, knock(sr, 0.4, DESK, 1, r), at * sr, 1.7);
  const thud = brown(Math.ceil(0.16 * sr), r);
  soften(thud, sr, 190);
  shape(thud, sr, 0.002, 0.035);
  mixInto(out, thud, at * sr, 1.8);
  const frame: Material = { modes: [{ f: near(r, 1450, 0.05), tau: 0.018, amp: 1 }, { f: 2750, tau: 0.012, amp: 0.5 }, { f: 620, tau: 0.02, amp: 0.6 }], grit: 0, hard: 0.9 };
  mixInto(out, knock(sr, 0.1, frame, 1, r), (at + 0.004) * sr, 0.35);
  mixInto(out, knock(sr, 0.1, frame, 0.7, r), (at + between(r, 0.13, 0.16)) * sr, 0.28);
  paper(out, sr, r, at + 0.16, at + 0.32, 0.035);
  // The first crack rounded off: whole, it met the peak's limit and left the weight behind it 4 dB under Delivered's.
  let top = 0;
  for (const x of out) top = Math.max(top, Math.abs(x));
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh((out[i]! / (top || 1)) * 2.4);
  return out;
}

/** Someone tagged: a camera's shutter, the mirror up and down, the spring's tiny ring. */
function shutter(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.25);
  mixInto(out, knock(sr, 0.08, SHUTTER, 1, r), 0, 1);
  mixInto(out, knock(sr, 0.08, SHUTTER, 0.7, r), between(r, 0.05, 0.07) * sr, 0.8);
  mixInto(out, knock(sr, 0.05, { ...SHUTTER, hard: 0.6 }, 0.4, r), between(r, 0.1, 0.12) * sr, 0.3);
  return out;
}

/** An award: two medals clinking as one is pinned, and a small handbell twice. */
function medal(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.4);
  const coin: Material = { modes: [{ f: between(r, 3800, 4200), tau: 0.15, amp: 1 }, { f: 6100, tau: 0.08, amp: 0.5 }, { f: 9300, tau: 0.05, amp: 0.3 }], grit: 0, hard: 1 };
  mixInto(out, knock(sr, 0.4, coin, 1, r), 0, 0.6);
  mixInto(out, knock(sr, 0.4, coin, 0.6, r), 0.06 * sr, 0.4);
  const f = near(r, 1660, 0.01);
  bell(out, sr, r, 0.18, f, 0.7, 0.6, true);
  bell(out, sr, r, 0.42, f * 1.19, 0.8, 0.5, true);
  return out;
}

/** A klaxon: a motor's toothed wheel against a diaphragm, rising from a growl to a blare ("aoo-ga"). */
function klaxon(sr: number, r: Rng, dur = 0.55): Buf {
  const lo = between(r, 140, 170);
  const hi = between(r, 420, 480);
  const v = voice(sr, { dur, f0: (k) => lo + (hi - lo) * ease(k, 0, 0.35), amp: (k) => ease(k, 0, 0.05) * (1 - ease(k, 0.82, 1)), tilt: () => 3, formants: () => [[900, 300, 1], [1800, 500, 0.7], [3000, 700, 0.3]], breath: () => 0.05, jitter: 0.01, shimmer: 0.05 }, r);
  return saturate(v, 3);
}

/** Line of sight broken: a soft falling breath of air and a wooden tock. */
function lost(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.55);
  mixInto(out, whoosh(sr, 0.4, near(r, 1600, 0.1), 400, 0.8, 0.05, 0.1, r), 0, 0.7);
  mixInto(out, knock(sr, 0.2, block(near(r, 460, 0.06)), 1, r), between(r, 0.1, 0.14) * sr, 0.6);
  return out;
}

/** Wood blocks, struck in turn, each lower: the ladder coming down. */
function blocks(sr: number, r: Rng, fs: number[], gap: number, len: number, shuffle = false): Buf {
  const out = buf(sr, len);
  fs.forEach((f, i) => mixInto(out, knock(sr, 0.3, block(near(r, f, 0.015)), 1, r), (i * gap + between(r, 0, 0.01)) * sr, 1 - 0.1 * i));
  if (shuffle) paper(out, sr, r, fs.length * gap, fs.length * gap + 0.25, 0.03);
  return out;
}

/**
 * The ladder going up: wood blocks rising (the mirror of the ladder coming down, harder and higher), then with a
 * snare's rattle, then a drum under the klaxon's growl, then the klaxon twice. No bell on any rung.
 */
function rungUp(sr: number, r: Rng, rung: number): Buf {
  const out = buf(sr, [0.75, 0.95, 1.15, 1.6][rung - 1]!);
  const drum = (g: number) => {
    const d = brown(Math.ceil(0.4 * sr), r);
    soften(d, sr, 120);
    soften(d, sr, 120);
    shape(d, sr, 0.003, 0.1);
    mixInto(out, d, 0, g);
  };
  if (rung === 1) {
    mixInto(out, knock(sr, 0.3, block(near(r, 700, 0.015)), 1, r), 0, 0.85);
    mixInto(out, knock(sr, 0.3, block(near(r, 880, 0.015)), 1, r), between(r, 0.15, 0.17) * sr, 1);
  } else if (rung === 2) {
    [700, 880, 1050].forEach((f, i) => mixInto(out, knock(sr, 0.3, block(near(r, f, 0.015)), 1, r), (i * 0.13 + between(r, 0, 0.01)) * sr, 0.85 + 0.08 * i));
    const rattle = white(Math.ceil(0.25 * sr), r);
    filter(rattle, sr, 'bp', 2400, 0.9);
    shape(rattle, sr, 0.002, 0.06);
    mixInto(out, rattle, 0.42 * sr, 0.35);
  } else if (rung === 3) {
    drum(4);
    mixInto(out, klaxon(sr, r, 0.45), 0.12 * sr, 0.5);
  } else {
    drum(3);
    mixInto(out, klaxon(sr, r, 0.6), 0.1 * sr, 0.7);
    mixInto(out, klaxon(sr, r, 0.6), 0.85 * sr, 0.6);
  }
  return out;
}

/** The bandmaster's baton on his stand, twice: wood on a steel stand. */
function baton(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.5);
  const stand: Material = { modes: [{ f: 1900, tau: 0.03, amp: 1 }, { f: 3100, tau: 0.02, amp: 0.5 }, { f: 820, tau: 0.03, amp: 0.4 }], grit: 0, hard: 0.9 };
  for (const at of [0, between(r, 0.25, 0.29)]) mixInto(out, knock(sr, 0.15, stand, 1, r), at * sr, 1);
  return out;
}

export const CUE_FX: Record<string, FxDef> = {
  deliver: { sr: 32000, len: 0.45, takes: 4, loud: -16, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => stamp(sr, r) },
  objective: { sr: 32000, len: 0.6, takes: 5, loud: -20, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => tick(sr, r) },
  tag: { sr: 32000, len: 0.25, takes: 4, loud: -18, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => shutter(sr, r) },
  orderstamp: { sr: 32000, len: 0.7, takes: 3, loud: -16, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => orderstamp(sr, r) },
  medal: { len: 1.4, takes: 3, sr: 32000, loud: -17, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => medal(sr, r) },
  alert: { len: 0.55, takes: 3, loud: -14, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => klaxon(sr, r) },
  lost: { sr: 32000, len: 0.55, takes: 3, loud: -18, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => lost(sr, r) },
  rung_up_1: { sr: 32000, len: 0.75, takes: 3, loud: -16, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => rungUp(sr, r, 1) },
  rung_up_2: { sr: 32000, len: 0.95, takes: 3, loud: -15, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => rungUp(sr, r, 2) },
  rung_up_3: { len: 1.15, takes: 3, loud: -14, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => rungUp(sr, r, 3) },
  rung_top: { len: 1.6, takes: 3, loud: -13, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => rungUp(sr, r, 4) },
  rung_down_2: { sr: 32000, len: 0.8, takes: 3, loud: -19, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => blocks(sr, r, [620, 520], 0.22, 0.8) },
  rung_down_1: { sr: 32000, len: 0.8, takes: 3, loud: -19, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => blocks(sr, r, [520, 430], 0.24, 0.8) },
  rung_down_0: { sr: 32000, len: 1.0, takes: 3, loud: -19, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => blocks(sr, r, [520, 430, 360], 0.2, 1.0, true) },
  band_resume: { sr: 32000, len: 0.5, takes: 3, loud: -20, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => baton(sr, r) },
};
