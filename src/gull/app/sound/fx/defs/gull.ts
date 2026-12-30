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
import { Biquad, brown, buf, filter, mixInto, normalise, peakOf, shape, soften, white, type Buf } from '../dsp';
import { MATERIAL, bubble, grains, knock, whoosh, type Material } from '../physical';
import { between, near, type Rng } from '../rng';
import { arc, ease, voice, type Formant } from '../voice';
import { rounded } from './desk';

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
          [2450 + 550 * o, 650, 0.46],
          [4200 + 300 * o, 900, 0.17],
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
 * (mixdown) A call as it leaves the bird: the edge between 2.5 and 4 kHz eased, where an ear tires, and the throat's own
 * resonance under it, so that it carries by its body and not by its bite.
 */
function throat(b: Buf, sr: number): Buf {
  Biquad.make('peak', 3150, 1.1, sr, -4.5).run(b);
  return Biquad.make('peak', 1050, 0.8, sr, 2.5).run(b);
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

/**
 * The whole long call, the game's signature, given a shape. (mixdown) The head goes down for two or three low notes, each
 * a little longer and lower; it comes up through one drawn-out rising cry; then the run, thrown at the sky, quick and
 * loudest in its middle; and as the head comes down the last two or three are slower, lower and further apart.
 */
export function longCall(sr: number, r: Rng, pitch = near(r, 1, 0.05)): Buf {
  const out = buf(sr, 3.4);
  let t = 0;
  const lows = 2 + (r() < 0.4 ? 1 : 0);
  for (let i = 0; i < lows; i++) {
    const d = between(r, 0.2, 0.27) + 0.03 * i;
    mixInto(out, headDown(sr, r, d, pitch * (1 - 0.04 * i)), t * sr, 0.4 + 0.12 * i);
    t += d + between(r, 0.07, 0.11);
  }
  const cry = between(r, 0.36, 0.46);
  mixInto(out, kyow(sr, r, cry, pitch * 1.03, between(r, 0.2, 0.5), 1.15), t * sr, 0.9);
  t += cry + between(r, 0.05, 0.08);
  t = kyowRun(out, sr, r, t, 4 + Math.floor(r() * 3), pitch);
  const falls = 2 + (r() < 0.4 ? 1 : 0);
  for (let i = 0; i < falls && t < 3.02; i++) {
    const d = between(r, 0.24, 0.29) + 0.02 * i;
    mixInto(out, kyow(sr, r, d, pitch * (0.95 - 0.05 * i), between(r, 0, 0.2), 0.9 - 0.1 * i), t * sr, 0.72 - 0.17 * i);
    t += d + between(r, 0.08, 0.12) + 0.04 * i;
  }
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

/**
 * Landing. (mixdown) The feet are down first, for that is when it is asked for: the slap of two webs and the bird's
 * weight in the first hundredth of a second, then the wings spill their air and are folded, and a last small step.
 */
function land(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.6);
  const second = between(r, 0.025, 0.06);
  for (const [at, g] of [[0, 1], [second, 0.7]] as const) {
    const web = white(Math.ceil(0.03 * sr), r);
    filter(web, sr, 'bp', between(r, 950, 1300), 0.7);
    mixInto(out, normalise(shape(web, sr, 0.0015, 0.007), 0.5), at * sr, 0.7 * g);
    mixInto(out, normalise(knock(sr, 0.14, { modes: [{ f: between(r, 118, 150), tau: 0.03, amp: 1 }, { f: between(r, 260, 330), tau: 0.018, amp: 0.6 }], grit: 0, hard: 0.35 }, 1, r), 0.5), at * sr, g);
  }
  mixInto(out, whoosh(sr, 0.24, between(r, 850, 1050), between(r, 260, 340), 0.6, 0.03, 0.5, r), 0.012 * sr, 0.75);
  const fold = between(r, 0.24, 0.3);
  for (let i = 0; i < 2; i++) mixInto(out, whoosh(sr, 0.09, between(r, 1500, 2100), between(r, 900, 1200), 0.8, 0.02, 0.8, r), (fold + i * between(r, 0.07, 0.1)) * sr, 0.2 - 0.06 * i);
  return out;
}

/** A webbed foot set down: a soft pad through the surface, and on a hard one a claw's tick. */
function padStep(sr: number, r: Rng, m: Material, force: number): Buf {
  const soft: Material = { ...m, modes: m.modes.map((x) => ({ ...x, amp: x.amp * between(r, 0.35, 1.3) })), hard: Math.min(0.5, m.hard * between(r, 0.35, 0.55)), body: m.body ? m.body * between(r, 0.8, 1.25) : 0 };
  const out = knock(sr, 0.4, soft, force, r, 0.2);
  // The web's own flap on the ground.
  const web = white(Math.ceil(0.02 * sr), r);
  filter(web, sr, 'bp', between(r, 700, 1150), 0.8);
  mixInto(out, normalise(shape(web, sr, 0.002, between(r, 0.004, 0.008)), 0.5), 0, between(r, 0.12, 0.3) * peakOf(out) * 2);
  if (m.hard > 0.5) {
    const claw = knock(sr, 0.05, { ...m, hard: 1, grit: 0 }, force * 0.5, r, 0.08);
    filter(claw, sr, 'hp', 2500, 0.7);
    // (mixdown) A tick, not the step: the claw had been the whole of it, all of it at 3 kHz.
    mixInto(out, claw, between(r, 0.004, 0.018) * sr, between(r, 0.15, 0.4));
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

/** Hitting something: the body's thump (what is hit answers over it), a puff of feathers, a small indignant "kek". */
function bonk(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.5);
  const f = between(r, 105, 165);
  mixInto(out, normalise(knock(sr, 0.3, { modes: [{ f, tau: between(r, 0.03, 0.05), amp: 1.3 }, { f: f * between(r, 2, 2.8), tau: 0.02, amp: 0.8 }, { f: between(r, 620, 980), tau: between(r, 0.008, 0.014), amp: between(r, 0.5, 0.9) }, { f: between(r, 1500, 2100), tau: 0.005, amp: between(r, 0.2, 0.5) }], grit: 0, hard: between(r, 0.5, 0.75) }, 1, r), 0.6), 0, 1);
  const slap = white(Math.ceil(0.03 * sr), r);
  filter(slap, sr, 'bp', between(r, 800, 1300), 0.6);
  mixInto(out, normalise(shape(slap, sr, 0.001, 0.008), 0.6), 0, 0.6);
  mixInto(out, whoosh(sr, 0.2, 1900, 1100, 0.7, 0.02, 0.8, r), 0.015 * sr, 0.3);
  if (r() < 0.8) {
    const kek = voice(sr, { dur: 0.09, f0: (k) => 820 * (1 + 0.2 * Math.sin(Math.PI * k)), amp: arc(0.2, 0.5), formants: () => [[1400, 500, 1], [2700, 700, 0.4]], tilt: () => 8, breath: () => 0.15, jitter: 0.02, sub: () => 0.4 }, r);
    mixInto(out, normalise(kek, 0.5), between(r, 0.13, 0.2) * sr, between(r, 0.3, 0.5));
  }
  return rounded(out, 1.8);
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

/** The beak closing on something. (mixdown) Horn on horn is a dry tock with a hollow head behind it, not a click; then what it took, dragged off. */
function grab(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.24);
  const f = between(r, 1250, 1600);
  const horn: Material = { modes: [{ f, tau: 0.007, amp: 1 }, { f: f * 1.83, tau: 0.004, amp: 0.45 }, { f: between(r, 480, 600), tau: 0.012, amp: 0.8 }], grit: 0, hard: 0.85 };
  mixInto(out, normalise(knock(sr, 0.06, horn, 1, r), 0.6), 0, 1);
  mixInto(out, normalise(knock(sr, 0.06, horn, 1, r), 0.6), between(r, 0.04, 0.06) * sr, between(r, 0.4, 0.6));
  for (let i = 0; i < 2; i++) mixInto(out, whoosh(sr, between(r, 0.06, 0.09), between(r, 1500, 2300), between(r, 1000, 1500), 0.8, 0.012, 0.85, r), (0.03 + i * between(r, 0.05, 0.08)) * sr, 0.45 - 0.15 * i);
  return rounded(out, 1.6);
}

/** (landfall, O-128 1b) The beak closing on nothing: one dry tock, higher and shorter than a catch, and nothing dragged after it. */
function snap(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.1);
  const f = between(r, 1700, 2050);
  const horn: Material = { modes: [{ f, tau: 0.005, amp: 1 }, { f: f * 1.83, tau: 0.003, amp: 0.35 }, { f: between(r, 640, 760), tau: 0.009, amp: 0.8 }], grit: 0, hard: 0.8 };
  mixInto(out, normalise(knock(sr, 0.06, horn, 1, r), 0.6), 0, 1);
  return out;
}

/** Swallowing: down the throat, once or twice, each a wet gulp that rises as the throat shuts, and the beak put straight. */
function gulp(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.55);
  let t = 0;
  const n = r() < 0.35 ? 1 : 2;
  for (let i = 0; i < n; i++) {
    const d = between(r, 0.11, 0.15);
    const f = between(r, 170, 205);
    const g = voice(sr, { dur: d, f0: (k) => f * (1 - 0.3 * Math.sin(Math.PI * k)), amp: arc(0.12, 0.4), tilt: () => 9, formants: (k) => [[380 + 260 * k, 130, 1], [900 + 500 * k, 220, 0.5]], breath: () => 0.25, jitter: 0.02 }, r);
    mixInto(out, normalise(g, 0.5), t * sr, 1 - 0.2 * i);
    const wet = buf(sr, 0.12);
    bubble(wet, sr, 0, between(r, 420, 560), 0.5, 1.2);
    bubble(wet, sr, 0.02, between(r, 700, 950), 0.3, 1);
    mixInto(out, normalise(wet, 0.5), (t + d * 0.55) * sr, 0.6);
    t += d + between(r, 0.05, 0.09);
  }
  mixInto(out, normalise(knock(sr, 0.03, { modes: [{ f: between(r, 1250, 1500), tau: 0.005, amp: 1 }], grit: 0, hard: 0.8 }, 1, r), 0.5), (t + 0.02) * sr, 0.25);
  return out;
}

/** Bombs away: a small wet "pfft" of air, and it is gone. */
function poop(sr: number, r: Rng): Buf {
  const w = white(Math.ceil(0.12 * sr), r);
  filter(w, sr, 'bp', (t) => 900 + 1500 * t * 8, 1.3);
  shape(w, sr, 0.008, 0.025);
  const out = buf(sr, 0.2);
  mixInto(out, w, 0, 1);
  bubble(out, sr, 0.01, between(r, 480, 700), 0.2, 0.9);
  if (r() < 0.6) bubble(out, sr, between(r, 0.05, 0.08), between(r, 800, 1100), 0.1, 0.6);
  mixInto(out, whoosh(sr, 0.11, 1300, 600, 1, 0.02, 0.4, r), 0.05 * sr, 0.12);
  return out;
}

/** A hit. (mixdown) The slap, wet through; the weight of it landing; and it goes on landing: drops, then a slide and a drip. */
function splat(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.5);
  const slap = white(Math.ceil(0.05 * sr), r);
  const f0 = between(r, 1500, 2100);
  filter(slap, sr, 'bp', (t) => f0 * Math.exp(-t * 28) + 420, 0.6);
  mixInto(out, normalise(shape(slap, sr, 0.0012, 0.014), 0.6), 0, 1);
  mixInto(out, normalise(knock(sr, 0.16, { modes: [{ f: between(r, 125, 165), tau: 0.028, amp: 1 }, { f: between(r, 290, 360), tau: 0.018, amp: 0.8 }], grit: 0, hard: 0.4 }, 1, r), 0.6), 0, 0.8);
  const wet = buf(sr, 0.4);
  for (let i = 0; i < 5; i++) bubble(wet, sr, between(r, 0.004, 0.05), between(r, 380, 900), between(r, 0.3, 0.7), between(r, 0.4, 1.4));
  for (let i = 0; i < 9; i++) bubble(wet, sr, 0.03 + 0.22 * r() * r(), between(r, 900, 2100), between(r, 0.08, 0.3), 0.5);
  if (r() < 0.6) bubble(wet, sr, between(r, 0.26, 0.34), between(r, 620, 900), 0.3, 1);
  mixInto(out, normalise(wet, 0.5), 0, 0.75);
  const slide = white(Math.ceil(0.18 * sr), r);
  filter(slide, sr, 'bp', (t) => 900 - 2200 * t, 1.2);
  mixInto(out, normalise(shape(slide, sr, 0.05, 0.05), 0.5), 0.05 * sr, 0.16);
  return rounded(out, 1.8);
}

// ------------------------------------------------------------------ the table

const step = (m: string, len: number, force: number, loud: number): FxDef => ({
  len,
  takes: 12,
  loud,
  hold: 4,
  spread: { rate: 0.06, gain: 2, bright: 0.3 },
  make: (sr, r) => padStep(sr, r, MATERIAL[m]!, force),
});

export const GULL_FX: Record<string, FxDef> = {
  squawk: { sr: 32000, len: 1.6, takes: 10, loud: -16, spread: { rate: 0.03, gain: 1 }, make: (sr, r, k) => throat(squawk(sr, r, k), sr) },
  long_call: { sr: 32000, len: 3.4, takes: 7, loud: -16, spread: { rate: 0.04, gain: 1 }, make: (sr, r) => throat(longCall(sr, r), sr) },
  gull_mew: { sr: 32000, len: 0.8, takes: 8, loud: -18, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => mew(sr, r) },
  gull_alarm: { sr: 32000, len: 1.2, takes: 4, loud: -17, spread: { rate: 0.04, gain: 1.5 }, make: (sr, r) => alarm(sr, r) },
  gull_beg: { sr: 32000, len: 1.3, takes: 3, loud: -22, spread: { rate: 0.04, gain: 1.5 }, make: (sr, r) => beg(sr, r) },
  flock: { len: 2.0, takes: 4, stereo: true, loud: -16, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => flock(sr, r, 4 + Math.floor(r() * 3), 2.0) },
  gull_far: { sr: 32000, len: 3.2, takes: 14, loud: -24, spread: { rate: 0.06, gain: 2, bright: 0.3 }, make: (sr, r, k) => throat(farCall(sr, r, k), sr) },
  flap: { sr: 32000, len: 0.4, takes: 16, loud: -24, spread: { rate: 0.08, gain: 1.5, bright: 0.3 }, make: (sr, r) => wingbeat(sr, r, 0) },
  takeoff: { sr: 32000, len: 1.2, takes: 10, loud: -21, hold: 6, spread: { rate: 0.05, gain: 1 }, make: (sr, r) => takeoff(sr, r) },
  land: { sr: 32000, len: 0.6, takes: 8, loud: -21, hold: 5, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => land(sr, r) },
  bonk: { sr: 32000, len: 0.5, takes: 6, loud: -18, hold: 5, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => bonk(sr, r) },
  tumble: { sr: 32000, len: 1.5, takes: 5, loud: -18, spread: { rate: 0.04, gain: 1 }, make: (sr, r) => tumble(sr, r) },
  feathers: { sr: 32000, len: 0.95, takes: 3, loud: -20, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => feathers(sr, r) },
  grab: { sr: 32000, len: 0.24, takes: 6, loud: -23, hold: 6, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => grab(sr, r) },
  // handoff: (landfall) the beak closing on nothing (game/miss.ts).
  snap: { sr: 32000, len: 0.1, takes: 4, loud: -27, hold: 4, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => snap(sr, r) },
  gulp: { len: 0.55, takes: 5, loud: -21, hold: 4, spread: { rate: 0.05, gain: 1 }, make: (sr, r) => gulp(sr, r) },
  poop: { sr: 32000, len: 0.2, takes: 6, loud: -26, spread: { rate: 0.08, gain: 1.5 }, make: (sr, r) => poop(sr, r) },
  splat: { sr: 32000, len: 0.5, takes: 8, loud: -19, hold: 5, spread: { rate: 0.08, gain: 1.5, bright: 0.2 }, make: (sr, r) => splat(sr, r) },
  step_roof: step('slate', 0.12, 0.8, -30),
  step_quay: step('stone', 0.1, 0.8, -31),
  step_wood: step('wood', 0.16, 0.8, -30),
  step_steel: step('steel', 0.4, 0.7, -30),
  step_mud: { len: 0.25, takes: 6, loud: -30, spread: { rate: 0.08, gain: 2 }, make: (sr, r) => mudStep(sr, r) },
};

