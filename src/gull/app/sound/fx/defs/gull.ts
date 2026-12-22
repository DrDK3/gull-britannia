/**
 * The gull: its calls (the long call, the mew, the alarm, a young one's begging, a flock answering), its wings, its
 * feet on each surface, landing and taking off, the knock and the tumble, the beak and the gulp.
 *
 * The calls are a voiced source rich in harmonics through two or three formants that move with the beak (voice.ts).
 * A herring gull's long call: a few low notes with the head down, then the head comes up through a run of loud
 * "kyow"s, each a fifth to a third of a second, the first rising and the last breaking at the top; energy between
 * about 1 and 4 kHz (docs/sound/effects.md has the sources and the measured figures).
 */
import type { FxDef } from '../bake';
import { brown, buf, filter, mixInto, shape, soften, white, type Buf } from '../dsp';
import { MATERIAL, bubble, grains, knock, whoosh, type Material } from '../physical';
import { between, near, type Rng } from '../rng';
import { arc, ease, voice, type Formant } from '../voice';

// ------------------------------------------------------------------ calls

/** One "kyow": `rise` lifts the top of the note, `brk` the roughness at its top. */
export function kyow(sr: number, r: Rng, dur: number, pitch: number, brk: number, open = 1): Buf {
  const lo = 720 * pitch;
  const top = between(r, 1080, 1220) * pitch;
  const end = between(r, 560, 680) * pitch;
  return voice(
    sr,
    {
      dur,
      f0: (k) => (k < 0.3 ? lo + (top - lo) * ease(k, 0, 0.3) : k < 0.55 ? top * (1 - 0.06 * ease(k, 0.3, 0.55)) : top * 0.94 + (end - top * 0.94) * ease(k, 0.55, 1)),
      amp: arc(0.14, 0.42, 1.2),
      tilt: (k) => 7 - 2 * Math.sin(Math.PI * k) * open,
      formants: (k): Formant[] => {
        const o = Math.sin(Math.PI * Math.min(1, k * 1.3)) * open;
        return [
          [1250 + 650 * o, 420, 1],
          [2600 + 700 * o, 650, 0.7],
          [4200 + 300 * o, 900, 0.28],
        ];
      },
      breath: (k) => 0.05 + 0.08 * (1 - k),
      jitter: 0.007,
      shimmer: 0.06,
      sub: (k) => brk * ease(k, 0.18, 0.3) * (1 - ease(k, 0.5, 0.62)),
    },
    r,
  );
}

/** A head-down note at the start of the long call: lower, nasal, a "huoh". */
function headDown(sr: number, r: Rng, dur: number, pitch: number): Buf {
  const a = between(r, 480, 540) * pitch;
  return voice(
    sr,
    {
      dur,
      f0: (k) => a * (1 + 0.12 * Math.sin(Math.PI * k * 0.9)),
      amp: arc(0.2, 0.45),
      tilt: () => 9,
      formants: (k): Formant[] => [
        [900 + 250 * Math.sin(Math.PI * k), 350, 1],
        [2200, 500, 0.5],
        [3600, 800, 0.15],
      ],
      breath: () => 0.1,
      jitter: 0.008,
      shimmer: 0.05,
    },
    r,
  );
}

/** A run of kyows into `out` from `at` s; returns where it ended. */
function kyowRun(out: Buf, sr: number, r: Rng, at: number, count: number, pitch: number, lvl = 1): number {
  let t = at;
  for (let i = 0; i < count; i++) {
    const k = count > 1 ? i / (count - 1) : 1;
    const dur = between(r, 0.2, 0.27) * (1 - 0.15 * k);
    const brk = i === count - 1 || r() < 0.3 ? between(r, 0.4, 0.8) : between(r, 0, 0.15);
    const note = kyow(sr, r, dur, pitch * near(r, 1 + 0.03 * Math.sin(i * 1.7), 0.02), brk);
    mixInto(out, note, t * sr, lvl * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, 0.3 + k))));
    t += dur + between(r, 0.05, 0.1) * (1 - 0.3 * k);
  }
  return t;
}

/**
 * The player's call. (habitat) Eight that differ in what is said, not only in pitch: a head-down note and three or
 * four kyows; a run with no low note; one long kyow and two short; a call that climbs; two, a breath, and two more.
 */
function squawk(sr: number, r: Rng, take: number): Buf {
  const out = buf(sr, 1.6);
  const pitch = near(r, 1, 0.05);
  const low = (at: number, g = 0.55) => {
    const d = between(r, 0.16, 0.22);
    mixInto(out, headDown(sr, r, d, pitch), at * sr, g);
    return at + d + 0.05;
  };
  switch (take % 5) {
    case 0:
      kyowRun(out, sr, r, low(0), 3 + (r() < 0.45 ? 1 : 0), pitch);
      break;
    case 1:
      kyowRun(out, sr, r, 0, 4, pitch * 1.04);
      break;
    case 2: {
      const d = between(r, 0.34, 0.42);
      mixInto(out, kyow(sr, r, d, pitch, between(r, 0.3, 0.6), 1.1), 0, 1);
      kyowRun(out, sr, r, d + 0.09, 2 + (r() < 0.4 ? 1 : 0), pitch * 0.97, 0.85);
      break;
    }
    case 3: {
      let t = low(0, 0.5);
      for (let i = 0; i < 3; i++) t = kyowRun(out, sr, r, t, 1, pitch * (0.92 + 0.07 * i), 0.7 + 0.15 * i);
      break;
    }
    default: {
      const t = kyowRun(out, sr, r, 0, 2, pitch);
      kyowRun(out, sr, r, t + between(r, 0.12, 0.2), 2, pitch * between(r, 0.94, 1.05), 0.9);
    }
  }
  return out;
}

/** The whole long call: two or three head-down notes, then a run of five to eight, quickening. */
export function longCall(sr: number, r: Rng, pitch = near(r, 1, 0.05)): Buf {
  const out = buf(sr, 3.2);
  let t = 0;
  const lows = 2 + (r() < 0.4 ? 1 : 0);
  for (let i = 0; i < lows; i++) {
    const d = between(r, 0.22, 0.32);
    mixInto(out, headDown(sr, r, d, pitch * (1 - 0.03 * i)), t * sr, 0.5 + 0.1 * i);
    t += d + between(r, 0.08, 0.14);
  }
  kyowRun(out, sr, r, t, 5 + Math.floor(r() * 4), pitch);
  return out;
}

/** The mew: one drawn-out, plaintive "keeeow", falling slowly, with a waver. */
export function mew(sr: number, r: Rng, pitch = near(r, 1, 0.05)): Buf {
  const dur = between(r, 0.5, 0.75);
  const a = between(r, 880, 960) * pitch;
  const vib = between(r, 5, 7);
  return voice(
    sr,
    {
      dur,
      f0: (k) => a * (1 + 0.08 * ease(k, 0, 0.15) - 0.28 * ease(k, 0.2, 1)) * (1 + 0.015 * Math.sin(2 * Math.PI * vib * k * dur)),
      amp: arc(0.12, 0.5),
      tilt: () => 9,
      formants: (k): Formant[] => [
        [1400 + 300 * Math.sin(Math.PI * k), 400, 1],
        [2600, 600, 0.55],
        [4000, 900, 0.15],
      ],
      breath: () => 0.07,
      jitter: 0.005,
      shimmer: 0.04,
    },
    r,
  );
}

/** The alarm: a harsh, quick "ga-ga-ga-ga", five to seven notes. */
export function alarm(sr: number, r: Rng, pitch = near(r, 1, 0.05)): Buf {
  const out = buf(sr, 1.2);
  const count = 5 + Math.floor(r() * 3);
  let t = 0;
  for (let i = 0; i < count; i++) {
    const dur = between(r, 0.07, 0.1);
    const f = between(r, 540, 600) * pitch * (1 - 0.02 * i);
    const note = voice(
      sr,
      {
        dur,
        f0: (k) => f * (1 + 0.05 * Math.sin(Math.PI * k)),
        amp: arc(0.15, 0.5),
        tilt: () => 5,
        formants: (): Formant[] => [
          [1100, 500, 1],
          [2300, 700, 0.8],
          [3800, 900, 0.3],
        ],
        breath: () => 0.22,
        jitter: 0.02,
        shimmer: 0.12,
        sub: () => 0.5,
      },
      r,
    );
    mixInto(out, note, t * sr, 0.8 + 0.2 * r());
    t += between(r, 0.13, 0.16);
  }
  return out;
}

/** A young gull begging: thin, high, piping whistles, falling a little each time. */
export function beg(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.3);
  const count = 4 + Math.floor(r() * 3);
  let t = 0;
  for (let i = 0; i < count; i++) {
    const dur = between(r, 0.1, 0.15);
    const f = between(r, 2700, 3000) * (1 - 0.04 * i);
    const note = voice(
      sr,
      {
        dur,
        f0: (k) => f * (1 + 0.15 * Math.sin(Math.PI * Math.min(1, k * 1.4))),
        amp: arc(0.25, 0.4),
        tilt: () => 20,
        formants: (): Formant[] => [[3200, 1500, 1]],
        breath: () => 0.12,
        jitter: 0.004,
        shimmer: 0.03,
      },
      r,
    );
    mixInto(out, note, t * sr, 0.9);
    t += between(r, 0.18, 0.23);
  }
  return out;
}

/** Gulls answering one another, spread across the field and at different distances. */
function flock(sr: number, r: Rng, n: number, len: number): [Buf, Buf] {
  const L = buf(sr, len);
  const R = buf(sr, len);
  for (let i = 0; i < n; i++) {
    const kind = r();
    const pitch = between(r, 0.88, 1.14);
    const call = kind < 0.45 ? kyowRunAlone(sr, r, 2 + Math.floor(r() * 3), pitch) : kind < 0.75 ? mew(sr, r, pitch) : kind < 0.9 ? alarm(sr, r, pitch) : beg(sr, r);
    const far = r();
    // Further off: duller and quieter.
    soften(call, sr, 9000 - 6500 * far);
    const g = 0.9 - 0.55 * far;
    const pan = between(r, -0.85, 0.85);
    const at = (i === 0 ? 0 : between(r, 0.05, len * 0.55)) * sr;
    mixInto(L, call, at, g * Math.sqrt(0.5 * (1 - pan)));
    mixInto(R, call, at, g * Math.sqrt(0.5 * (1 + pan)));
  }
  return [L, R];
}

function kyowRunAlone(sr: number, r: Rng, count: number, pitch: number): Buf {
  const out = buf(sr, 1.6);
  kyowRun(out, sr, r, 0, count, pitch);
  return out;
}

/**
 * A call heard across the harbour. (habitat) It was the same three kyows cut off at 3.2 kHz here and again by the air
 * for its distance (mix.ts airAt), so every gull was dull and alike. Now the air does the dulling, and there is a bird
 * for each thing a gull says: the long call, a run, one kyow or two, a mew, a mew twice over, a young one's whistle,
 * the alarm.
 */
function farCall(sr: number, r: Rng, take: number): Buf {
  const pitch = near(r, 1, 0.09);
  let c: Buf;
  switch (take % 7) {
    case 0:
      c = longCall(sr, r, pitch);
      break;
    case 1:
      c = kyowRunAlone(sr, r, 3 + Math.floor(r() * 3), pitch);
      break;
    case 2:
      c = kyow(sr, r, between(r, 0.26, 0.4), pitch, between(r, 0, 0.4));
      break;
    case 3:
      c = mew(sr, r, pitch);
      break;
    case 4:
      c = beg(sr, r);
      break;
    case 5: {
      c = buf(sr, 2.2);
      mixInto(c, mew(sr, r, pitch), 0, 1);
      mixInto(c, mew(sr, r, pitch * between(r, 0.92, 1)), between(r, 0.85, 1.2) * sr, 0.8);
      break;
    }
    default:
      c = alarm(sr, r, pitch);
  }
  soften(c, sr, 9000);
  return filter(c, sr, 'hp', 450, 0.6);
}

// ------------------------------------------------------------------ wings and body

/** One wingbeat: the downstroke's push of air, a softer, higher upstroke, the feathers settling. `hard` for a take-off. */
export function wingbeat(sr: number, r: Rng, hard = 0): Buf {
  const out = buf(sr, 0.4);
  const down = between(r, 0.115, 0.185) * (1 - 0.15 * hard);
  mixInto(out, whoosh(sr, down, between(r, 230, 350), between(r, 460, 780), between(r, 0.55, 0.85), down * between(r, 0.27, 0.45), 0.35 + 0.2 * hard, r), 0, 1 + 0.5 * hard);
  // The low push under it: the air the wing moves.
  const low = brown(Math.ceil(down * sr), r);
  soften(low, sr, 240);
  filter(low, sr, 'hp', 90, 0.7);
  shape(low, sr, down * 0.3, down * 0.25);
  mixInto(out, low, 0, between(r, 0.35, 0.65) + 0.4 * hard);
  const upAt = down + between(r, 0.02, 0.05);
  const up = between(r, 0.08, 0.11);
  mixInto(out, whoosh(sr, up, between(r, 900, 1100), between(r, 1300, 1700), 1.1, up * 0.4, 0.55, r), upAt * sr, between(r, 0.14, 0.36) + 0.15 * hard);
  // The primaries at the bottom of the stroke: flicking in a hard beat, only brushing in an easy one. (habitat) Three
  // flicks in every beat were clicks, and on the wing there are three beats a second and more.
  if (hard > 0) grains(out, sr, r, down * 0.7, down + 0.03, Math.round(3 + 8 * hard), 2500, 6500, 0.05 + 0.05 * hard, 0.004);
  else mixInto(out, whoosh(sr, 0.09, between(r, 3200, 4200), between(r, 2200, 3000), 0.6, 0.03, 0.5, r), down * between(r, 0.5, 0.75) * sr, between(r, 0.03, 0.09));
  return out;
}

/**
 * Take-off: a scrabble of feet, then hard beats. (habitat) It is heard eight times a minute (counted: 39 in five minutes
 * of free flight) and there were four alike: now the feet push off together or run one, two, three, and the beats are
 * three or four, evenly spaced or hurried at first.
 */
function takeoff(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.2);
  const feet = 1 + Math.floor(r() * 3);
  const run = between(r, 0.035, 0.09);
  for (let i = 0; i < feet; i++) mixInto(out, padStep(sr, r, MATERIAL['stone']!, between(r, 0.45, 0.8)), (between(r, 0, 0.02) + i * run) * sr, between(r, 0.35, 0.65));
  let t = between(r, 0.03, 0.1);
  const beats = r() < 0.4 ? 4 : 3;
  const quick = between(r, 0.19, 0.27);
  const strong = Math.floor(r() * 2);
  for (let i = 0; i < beats && t < 0.95; i++) {
    mixInto(out, wingbeat(sr, r, Math.max(0.2, 1 - Math.abs(i - strong) * 0.3)), t * sr, 1 - Math.abs(i - strong) * 0.18);
    t += quick + 0.02 * i + between(r, -0.015, 0.02);
  }
  return out;
}

/** Landing: the wings flared (a broad push that falls), the feet down, the wings folded. */
function land(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.55);
  mixInto(out, whoosh(sr, 0.22, between(r, 900, 1100), between(r, 260, 340), 0.6, 0.06, 0.5, r), 0, 1);
  const thump = brown(Math.ceil(0.08 * sr), r);
  soften(thump, sr, 220);
  shape(thump, sr, 0.004, 0.025);
  mixInto(out, thump, 0.17 * sr, 2.2);
  grains(out, sr, r, 0.25, 0.42, 9, 2500, 6000, 0.05, 0.006);
  return out;
}

/** A webbed foot set down: a soft pad through the surface, and on a hard one a claw's tick. */
function padStep(sr: number, r: Rng, m: Material, force: number): Buf {
  const soft: Material = { ...m, hard: Math.min(0.5, m.hard * between(r, 0.35, 0.55)), body: m.body ? m.body * between(r, 0.8, 1.25) : 0 };
  const out = knock(sr, 0.4, soft, force, r, 0.06);
  if (m.hard > 0.5) {
    const claw = knock(sr, 0.05, { ...m, hard: 1, grit: 0 }, force * 0.5, r, 0.08);
    filter(claw, sr, 'hp', 2500, 0.7);
    mixInto(out, claw, between(r, 0.004, 0.012) * sr, m.hard >= 0.85 ? 1.4 : 0.8);
  }
  return out;
}

/** A foot pulled out of the mud: a squelch and the suck as it lets go. */
function mudStep(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.25);
  const w = white(Math.ceil(0.12 * sr), r);
  const f0 = between(r, 220, 420);
  const sweep = between(r, 1500, 3500);
  filter(w, sr, 'bp', (t) => f0 + sweep * t, 2.5);
  shape(w, sr, between(r, 0.01, 0.03), between(r, 0.02, 0.04));
  mixInto(out, w, 0, 1);
  bubble(out, sr, between(r, 0.05, 0.11), between(r, 280, 750), between(r, 0.3, 0.6), between(r, 0.3, 1));
  if (r() < 0.6) bubble(out, sr, between(r, 0.1, 0.16), between(r, 900, 1400), 0.2, 0.4);
  return out;
}

/** Hitting something: the body's thump, a puff of feathers, a small indignant "kek". */
function bonk(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.5);
  const body = knock(sr, 0.2, { modes: [{ f: between(r, 95, 160), tau: between(r, 0.015, 0.04), amp: 1.5 }, { f: between(r, 500, 1000), tau: 0.008, amp: between(r, 0.3, 1) }, { f: between(r, 1600, 2600), tau: 0.004, amp: between(r, 0.1, 0.5) }], grit: 0.1, hard: between(r, 0.3, 0.6) }, 1, r);
  mixInto(out, body, 0, 1);
  grains(out, sr, r, 0.01, 0.2, 14, 2500, 7000, 0.07, 0.006);
  if (r() < 0.8) {
    const kek = voice(sr, { dur: 0.08, f0: (k) => 900 * (1 + 0.2 * Math.sin(Math.PI * k)), amp: arc(0.2, 0.5), formants: () => [[1500, 500, 1], [2900, 700, 0.6]], tilt: () => 7, breath: () => 0.15, jitter: 0.02, sub: () => 0.4 }, r);
    mixInto(out, kek, between(r, 0.12, 0.2) * sr, 0.4);
  }
  return out;
}

/** Tumbling: wings beating anyhow, feathers, and an alarm. */
function tumble(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.5);
  let t = 0;
  for (let i = 0; i < 5; i++) {
    mixInto(out, wingbeat(sr, r, 0.6 * r()), t * sr, between(r, 0.4, 0.9));
    t += between(r, 0.1, 0.22);
  }
  grains(out, sr, r, 0, 1.0, 30, 2500, 7000, 0.05, 0.006);
  mixInto(out, alarm(sr, r), between(r, 0.1, 0.3) * sr, 0.45);
  return out;
}

/** Feathers flying: a puff and rustle, and an indignant call after. */
function feathers(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.95);
  for (let i = 0; i < 3; i++) mixInto(out, whoosh(sr, 0.1, 1500, 3500, 0.8, 0.02, 0.8, r), between(r, 0, 0.25) * sr, 0.25);
  grains(out, sr, r, 0, 0.45, 40, 2500, 8000, 0.06, 0.005);
  const call = mew(sr, r, 1.1);
  mixInto(out, call.subarray(0, Math.floor(0.45 * sr)), 0.35 * sr, 0.35);
  return out;
}

/** The beak closing on something: two hard clicks of horn and a rustle of what it took. */
function grab(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.2);
  const horn: Material = { modes: [{ f: between(r, 3200, 3800), tau: 0.004, amp: 1 }, { f: between(r, 5200, 6000), tau: 0.003, amp: 0.6 }], grit: 0, hard: 1 };
  mixInto(out, knock(sr, 0.03, horn, 1, r), 0, 1);
  mixInto(out, knock(sr, 0.03, horn, 1, r), between(r, 0.035, 0.05) * sr, 0.6);
  grains(out, sr, r, 0.02, 0.14, 12, 1500, 6000, 0.08, 0.008);
  return out;
}

/** Swallowing: a wet gulp down the throat, twice, and the beak clacked shut. */
function gulp(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.5);
  let t = 0;
  for (let i = 0; i < 2; i++) {
    const d = between(r, 0.12, 0.16);
    const g = voice(sr, { dur: d, f0: (k) => between(r, 140, 160) * (1 - 0.35 * k), amp: arc(0.2, 0.5), tilt: () => 14, formants: (k) => [[420 - 180 * k, 120, 1], [1100 - 300 * k, 200, 0.3]], breath: () => 0.3, jitter: 0.02 }, r);
    mixInto(out, g, t * sr, 1);
    bubble(out, sr, t + d * 0.6, between(r, 300, 450), 0.05, 0.8);
    t += d + between(r, 0.04, 0.08);
  }
  const horn: Material = { modes: [{ f: 3400, tau: 0.003, amp: 1 }], grit: 0, hard: 1 };
  mixInto(out, knock(sr, 0.02, horn, 0.4, r), (t + 0.02) * sr, 0.6);
  return out;
}

/** Bombs away: a small wet "pfft" of air. */
function poop(sr: number, r: Rng): Buf {
  const w = white(Math.ceil(0.12 * sr), r);
  filter(w, sr, 'bp', (t) => 900 + 1500 * t * 8, 1.3);
  shape(w, sr, 0.008, 0.025);
  const out = buf(sr, 0.13);
  mixInto(out, w, 0, 1);
  bubble(out, sr, 0.01, between(r, 500, 700), 0.12, 0.3);
  return out;
}

/** A hit: a wet slap, its body, and the spatter (many tiny drops). */
function splat(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.35);
  const slap = white(Math.ceil(0.02 * sr), r);
  shape(slap, sr, 0.0008, 0.004);
  filter(slap, sr, 'lp', 5000, 0.7);
  mixInto(out, slap, 0, 1);
  const body = brown(Math.ceil(0.1 * sr), r);
  soften(body, sr, 400);
  shape(body, sr, 0.002, 0.02);
  mixInto(out, body, 0, 2.5);
  grains(out, sr, r, 0.002, 0.06, 26, 1800, 7000, 0.25, 0.002, 2);
  for (let i = 0; i < 3; i++) bubble(out, sr, between(r, 0.01, 0.08), between(r, 900, 2200), 0.05, 0.3);
  return out;
}

// ------------------------------------------------------------------ the table

const step = (m: string, len: number, force: number, loud: number): FxDef => ({
  len,
  takes: 10,
  loud,
  spread: { rate: 0.06, gain: 2, bright: 0.3 },
  make: (sr, r) => padStep(sr, r, MATERIAL[m]!, force),
});

export const GULL_FX: Record<string, FxDef> = {
  squawk: { sr: 32000, len: 1.6, takes: 10, loud: -16, spread: { rate: 0.03, gain: 1 }, make: (sr, r, k) => squawk(sr, r, k) },
  long_call: { sr: 32000, len: 3.2, takes: 5, loud: -16, spread: { rate: 0.04, gain: 1 }, make: (sr, r) => longCall(sr, r) },
  gull_mew: { sr: 32000, len: 0.8, takes: 8, loud: -18, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => mew(sr, r) },
  gull_alarm: { sr: 32000, len: 1.2, takes: 4, loud: -17, spread: { rate: 0.04, gain: 1.5 }, make: (sr, r) => alarm(sr, r) },
  gull_beg: { sr: 32000, len: 1.3, takes: 3, loud: -22, spread: { rate: 0.04, gain: 1.5 }, make: (sr, r) => beg(sr, r) },
  flock: { len: 2.0, takes: 4, stereo: true, loud: -16, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => flock(sr, r, 4 + Math.floor(r() * 3), 2.0) },
  gull_far: { sr: 32000, len: 3.2, takes: 14, loud: -24, spread: { rate: 0.06, gain: 2, bright: 0.3 }, make: (sr, r, k) => farCall(sr, r, k) },
  flap: { sr: 32000, len: 0.4, takes: 16, loud: -24, spread: { rate: 0.08, gain: 1.5, bright: 0.3 }, make: (sr, r) => wingbeat(sr, r, 0) },
  takeoff: { sr: 32000, len: 1.2, takes: 10, loud: -20, spread: { rate: 0.05, gain: 1 }, make: (sr, r) => takeoff(sr, r) },
  land: { len: 0.55, takes: 8, loud: -22, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => land(sr, r) },
  bonk: { sr: 32000, len: 0.5, takes: 4, loud: -18, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => bonk(sr, r) },
  tumble: { sr: 32000, len: 1.5, takes: 3, loud: -18, spread: { rate: 0.04, gain: 1 }, make: (sr, r) => tumble(sr, r) },
  feathers: { sr: 32000, len: 0.95, takes: 3, loud: -20, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => feathers(sr, r) },
  grab: { sr: 32000, len: 0.2, takes: 4, loud: -22, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => grab(sr, r) },
  gulp: { len: 0.5, takes: 3, loud: -20, spread: { rate: 0.05, gain: 1 }, make: (sr, r) => gulp(sr, r) },
  poop: { sr: 32000, len: 0.13, takes: 4, loud: -26, spread: { rate: 0.08, gain: 1.5 }, make: (sr, r) => poop(sr, r) },
  splat: { sr: 32000, len: 0.35, takes: 5, loud: -18, spread: { rate: 0.08, gain: 1.5, bright: 0.2 }, make: (sr, r) => splat(sr, r) },
  step_roof: step('slate', 0.12, 0.8, -30),
  step_quay: step('stone', 0.1, 0.8, -31),
  step_wood: step('wood', 0.16, 0.8, -30),
  step_steel: step('steel', 0.4, 0.7, -30),
  step_mud: { len: 0.25, takes: 6, loud: -30, spread: { rate: 0.08, gain: 2 }, make: (sr, r) => mudStep(sr, r) },
};

