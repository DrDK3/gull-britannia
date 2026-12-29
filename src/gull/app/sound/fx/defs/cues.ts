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
import { Biquad, brown, buf, fadeEdges, filter, mixInto, normalise, saturate, shape, soften, white, type Buf } from '../dsp';
import { bubble, grains, knock, whoosh, type Material } from '../physical';
import { cut } from '../recorded';
import { between, near, type Rng } from '../rng';
import { ease, voice } from '../voice';
import { key, rounded, stamp, struck } from './desk';
import { bell } from './machines';

/** A desk under paper: a dull wooden knock. */
const DESK: Material = { modes: [{ f: 180, tau: 0.03, amp: 1 }, { f: 420, tau: 0.025, amp: 0.8 }, { f: 950, tau: 0.015, amp: 0.4 }], grit: 0, hard: 0.5 };
/** A wood block: a hollow cavity's ring and the block's own modes. */
const block = (f: number): Material => ({ modes: [{ f, tau: 0.05, amp: 1 }, { f: f * 2.73, tau: 0.012, amp: 0.22 }, { f: f * 4.1, tau: 0.007, amp: 0.12 }, { f: f * 0.5, tau: 0.03, amp: 0.5 }], grit: 0, hard: 0.95 });
/** A pencil's end on a desk through a sheet of paper: small, dry and wooden. */
const pencilEnd = (f: number): Material => ({ modes: [{ f, tau: 0.03, amp: 1 }, { f: f * 2.45, tau: 0.018, amp: 0.5 }, { f: f * 4.8, tau: 0.01, amp: 0.25 }], grit: 0, hard: 0.75 });
/** A shutter's parts. */
const SHUTTER: Material = { modes: [{ f: 2900, tau: 0.01, amp: 1 }, { f: 5200, tau: 0.008, amp: 0.6 }, { f: 1600, tau: 0.012, amp: 0.4 }], grit: 0, hard: 1 };

/** Paper handled: a crisp rustle. */
function paper(out: Buf, sr: number, r: Rng, t0: number, t1: number, amp: number): void {
  grains(out, sr, r, t0, t1, Math.round((t1 - t0) * 120), 1500, 7000, amp, 0.008, 0.8);
}

/** Delivered: Section G's stamp, the one on its desk (desk.ts), brought down on the form with an arm behind it. */
function delivered(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.62);
  mixInto(out, stamp(sr, r, 1, k), 0, 1);
  mixInto(out, leaf(sr, r, k, 0.14, 0.5), between(r, 0.24, 0.28) * sr, 0.12);
  return out;
}

/** Paper handled for `len` s: a recorded sheet, dulled above 4 kHz, or grains for want of one. */
function leaf(sr: number, r: Rng, k: number, len: number, peak: number): Buf {
  const rec = cut('paper', k, r, 0.08)?.slice(0, Math.ceil(len * sr));
  const b = rec ?? buf(sr, len);
  if (!rec) paper(b, sr, r, 0, len, 0.2);
  Biquad.make('highshelf', 4000, 0.7, sr, -8).run(b);
  return normalise(fadeEdges(b, sr, 3, len * 350), peak);
}

/**
 * An order done: a pencil's tick on the list (down short, up long, on paper that gives a little), and its end tapped twice
 * on the desk, the second a third higher and with the desk under it. (mixdown) It is the reward heard most: seven a file.
 */
function tick(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.62);
  mixInto(out, leaf(sr, r, k, 0.12, 0.5), 0, 0.13);
  const s1 = white(Math.ceil(0.03 * sr), r);
  filter(s1, sr, 'bp', near(r, 2300, 0.05), 1.2);
  mixInto(out, normalise(shape(s1, sr, 0.003, 0.009), 0.5), 0, 0.4);
  const s2 = white(Math.ceil(0.09 * sr), r);
  filter(s2, sr, 'bp', (t) => 2000 + 14000 * t, 1.2);
  mixInto(out, normalise(shape(s2, sr, 0.012, 0.028), 0.5), 0.045 * sr, 0.5);
  const at = between(r, 0.16, 0.18);
  const f = near(r, 392, 0.02);
  const second = at + between(r, 0.105, 0.12);
  mixInto(out, normalise(knock(sr, 0.22, pencilEnd(f), 0.8, r, 0.01), 0.5), at * sr, 0.7);
  mixInto(out, normalise(knock(sr, 0.25, pencilEnd(f * 1.26), 1, r, 0.01), 0.5), second * sr, 1);
  mixInto(out, normalise(knock(sr, 0.2, { ...DESK, hard: 0.3 }, 1, r), 0.5), second * sr, 0.35);
  return out;
}

/**
 * (orders, O-117) An order of the day stamped: a heavy dater, not Delivered's small one. It is pressed on its pad, lifted,
 * brought down on a stack of forms with the weight of an arm, and its sprung frame clacks back up. (mixdown) The same
 * stamp as the desk's and Delivered's, bigger again.
 */
function orderstamp(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.8);
  mixInto(out, normalise(knock(sr, 0.12, DESK, 0.35, r), 0.5), 0, 0.16);
  mixInto(out, leaf(sr, r, k + 2, 0.12, 0.5), 0.06 * sr, 0.12);
  const at = between(r, 0.23, 0.26);
  mixInto(out, stamp(sr, r, 1.5, k), at * sr, 1);
  const frame: Material = { modes: [{ f: near(r, 1150, 0.05), tau: 0.018, amp: 1 }, { f: 2150, tau: 0.01, amp: 0.35 }, { f: 560, tau: 0.022, amp: 0.8 }], grit: 0, hard: 0.8 };
  mixInto(out, normalise(knock(sr, 0.1, frame, 1, r), 0.5), (at + between(r, 0.15, 0.18)) * sr, 0.3);
  mixInto(out, leaf(sr, r, k + 5, 0.2, 0.5), (at + 0.22) * sr, 0.12);
  return out;
}

/**
 * Someone tagged: a camera's shutter. (mixdown) A recorded one, with the body of the camera in the hand behind it (without
 * the recording, springs and a mirror by themselves), and the film wound on.
 */
function shutter(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.4);
  const rec = cut('shutter', k, r, 0.06);
  const body: Material = { modes: [{ f: near(r, 310, 0.06), tau: 0.016, amp: 1 }, { f: 820, tau: 0.01, amp: 0.6 }, { f: 1600, tau: 0.006, amp: 0.3 }], grit: 0, hard: 0.6 };
  const closes = between(r, 0.05, 0.07);
  if (rec) {
    Biquad.make('highshelf', 3500, 0.7, sr, -8).run(rec);
    mixInto(out, normalise(struck(rec, sr), 0.6), 0, 0.8);
  } else {
    mixInto(out, normalise(knock(sr, 0.08, SHUTTER, 1, r), 0.6), 0, 0.7);
    mixInto(out, normalise(knock(sr, 0.08, SHUTTER, 0.7, r), 0.6), closes * sr, 0.5);
  }
  mixInto(out, normalise(knock(sr, 0.12, body, 1, r), 0.6), 0, 0.75);
  mixInto(out, normalise(knock(sr, 0.1, body, 1, r), 0.6), closes * sr, 0.35);
  // The film is wound on: four teeth of a ratchet, small.
  const from = between(r, 0.2, 0.23);
  for (let i = 0; i < 4; i++) mixInto(out, normalise(knock(sr, 0.03, { modes: [{ f: near(r, 1500, 0.04), tau: 0.004, amp: 1 }, { f: 700, tau: 0.006, amp: 0.5 }], grit: 0, hard: 0.8 }, 1, r), 0.5), (from + i * 0.028) * sr, 0.09);
  return rounded(out, 1.6);
}

/**
 * (mixdown) The radio opens round one of Mother's lines: the set's relay, and the breath of the carrier; and it closes:
 * the breath cut off. Small, dry and under everything: thirty-odd are heard in ten minutes.
 */
function radio(sr: number, r: Rng, opens: boolean): Buf {
  const out = buf(sr, 0.16);
  const relay: Material = { modes: [{ f: near(r, opens ? 760 : 640, 0.04), tau: 0.008, amp: 1 }, { f: near(r, 1650, 0.05), tau: 0.005, amp: 0.5 }], grit: 0, hard: 0.75 };
  const air = white(Math.ceil(0.14 * sr), r);
  filter(air, sr, 'bp', 1500, 0.5);
  const n = air.length;
  for (let i = 0; i < n; i++) air[i]! *= opens ? Math.min(1, i / (0.012 * sr)) * Math.pow(1 - i / n, 1.4) : i < 0.075 * sr ? 0.35 + (0.65 * i) / (0.075 * sr) : Math.exp(-(i - 0.075 * sr) / (0.002 * sr));
  if (opens) {
    mixInto(out, normalise(knock(sr, 0.05, relay, 1, r), 0.5), 0, 1);
    mixInto(out, normalise(air, 0.5), 0.006 * sr, 0.38);
  } else {
    mixInto(out, normalise(air, 0.5), 0, 0.42);
    mixInto(out, normalise(knock(sr, 0.05, relay, 1, r), 0.5), 0.078 * sr, 0.8);
  }
  return out;
}

/** (mixdown) A slip of paper into the tray: a toast in the feed. */
function slip(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.18);
  mixInto(out, leaf(sr, r, k, 0.13, 0.5), 0, 0.8);
  mixInto(out, normalise(knock(sr, 0.06, { ...DESK, hard: 0.35 }, 1, r), 0.5), between(r, 0.085, 0.1) * sr, 0.5);
  return out;
}

/** (mixdown) A headline typed: four or five keys in a run, the last struck harder. A banner that is no alarm. */
function typed(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.62);
  const n = 4 + (r() < 0.5 ? 1 : 0);
  let t = 0;
  for (let i = 0; i < n; i++) {
    mixInto(out, key(sr, r, k * 3 + i), t * sr, i === n - 1 ? 1 : between(r, 0.5, 0.7));
    t += between(r, 0.085, 0.125);
  }
  return out;
}

/** (mixdown) A photograph developed: the print drawn wet out of the dish and pegged on the line. */
function photo(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.6);
  mixInto(out, leaf(sr, r, k + 5, 0.2, 0.5), 0, 0.55);
  for (let i = 0; i < 5; i++) bubble(out, sr, between(r, 0.12, 0.32), between(r, 900, 1700), 0.035, 0.6);
  const peg: Material = { modes: [{ f: near(r, 880, 0.05), tau: 0.014, amp: 1 }, { f: 1500, tau: 0.008, amp: 0.4 }], grit: 0, hard: 0.7 };
  mixInto(out, normalise(knock(sr, 0.08, peg, 1, r), 0.5), between(r, 0.36, 0.4) * sr, 0.5);
  return out;
}

/** An award: two medals clinking as one is pinned to a thick coat, and a small handbell twice, a fourth lower than it was and rounder (mixdown: it was all in 2 to 5 kHz). */
function medal(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.8);
  const coin: Material = { modes: [{ f: between(r, 3800, 4200), tau: 0.15, amp: 1 }, { f: 6100, tau: 0.08, amp: 0.5 }, { f: 9300, tau: 0.05, amp: 0.3 }], grit: 0, hard: 1 };
  const coat: Material = { modes: [{ f: near(r, 190, 0.05), tau: 0.03, amp: 1 }, { f: 420, tau: 0.02, amp: 0.7 }, { f: 910, tau: 0.01, amp: 0.4 }], grit: 0.2, hard: 0.35 };
  mixInto(out, normalise(knock(sr, 0.2, coat, 1, r), 0.5), 0, 0.9);
  mixInto(out, knock(sr, 0.4, coin, 1, r), 0.004 * sr, 0.3);
  mixInto(out, knock(sr, 0.4, coin, 0.6, r), 0.06 * sr, 0.2);
  const f = near(r, 1180, 0.01);
  bell(out, sr, r, 0.18, f, 0.3, 1.5, true);
  bell(out, sr, r, 0.42, f * 1.19, 0.32, 1.3, true);
  Biquad.make('highshelf', 2300, 0.7, sr, -9).run(out);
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
    filter(rattle, sr, 'bp', 1900, 0.5);
    shape(rattle, sr, 0.002, 0.06);
    mixInto(out, normalise(rattle, 0.5), 0.42 * sr, 0.4);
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
  deliver: { sr: 32000, len: 0.62, takes: 5, loud: -16, hold: 6, spread: { rate: 0.03, gain: 1 }, make: delivered },
  objective: { sr: 32000, len: 0.62, takes: 7, loud: -19, hold: 4, spread: { rate: 0.02, gain: 1 }, make: tick },
  tag: { sr: 32000, len: 0.4, takes: 6, loud: -18, hold: 6, spread: { rate: 0.03, gain: 1 }, make: shutter },
  radio_open: { sr: 32000, len: 0.16, takes: 6, loud: -35, spread: { rate: 0.04, gain: 1.5 }, make: (sr, r) => radio(sr, r, true) },
  radio_close: { sr: 32000, len: 0.16, takes: 6, loud: -37, spread: { rate: 0.04, gain: 1.5 }, make: (sr, r) => radio(sr, r, false) },
  slip: { sr: 32000, len: 0.18, takes: 6, loud: -35, spread: { rate: 0.05, gain: 1.5 }, make: slip },
  typed: { sr: 32000, len: 0.62, takes: 5, loud: -29, spread: { rate: 0.02, gain: 1 }, make: typed },
  photo: { sr: 32000, len: 0.6, takes: 4, loud: -28, spread: { rate: 0.03, gain: 1 }, make: photo },
  orderstamp: { sr: 32000, len: 0.8, takes: 4, loud: -16, hold: 6, spread: { rate: 0.03, gain: 1 }, make: orderstamp },
  medal: { len: 1.8, takes: 4, sr: 32000, loud: -17, hold: 6, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => medal(sr, r) },
  alert: { len: 0.55, takes: 4, loud: -14, hold: 6, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => klaxon(sr, r) },
  lost: { sr: 32000, len: 0.55, takes: 4, loud: -18, hold: 6, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => lost(sr, r) },
  rung_up_1: { sr: 32000, len: 0.75, takes: 4, loud: -16, hold: 9, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => rungUp(sr, r, 1) },
  rung_up_2: { sr: 32000, len: 0.95, takes: 4, loud: -15, hold: 6, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => rungUp(sr, r, 2) },
  rung_up_3: { len: 1.15, takes: 4, loud: -14, hold: 6, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => rungUp(sr, r, 3) },
  rung_top: { len: 1.6, takes: 4, loud: -13, hold: 6, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => rungUp(sr, r, 4) },
  rung_down_2: { sr: 32000, len: 0.8, takes: 4, loud: -19, hold: 6, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => blocks(sr, r, [620, 520], 0.22, 0.8) },
  rung_down_1: { sr: 32000, len: 0.8, takes: 4, loud: -19, hold: 6, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => blocks(sr, r, [520, 430], 0.24, 0.8) },
  rung_down_0: { sr: 32000, len: 1.0, takes: 4, loud: -19, hold: 6, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => blocks(sr, r, [520, 430, 360], 0.2, 1.0, true) },
  band_resume: { sr: 32000, len: 0.5, takes: 3, loud: -20, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => baton(sr, r) },
};
