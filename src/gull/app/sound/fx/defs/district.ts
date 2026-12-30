/**
 * (earshot, O-130) What each place says of itself (game/tellers.ts; docs/design/sound-geography.md): the draughts on the
 * dinghy, the lieutenant's paper, the river in the fort's gunports, washing on a line, the ferry's ramp, a van on the
 * hill, the old town's crates and oars and rubber stamps, St Saviour's clock; and coarser, the rest of the town. All are
 * models; the crease alone has a sheet of the desk's own paper under it (fx/recorded.ts).
 *
 * What has a pitch has the score's: the clock strikes D and A, and the hour on D; the bugle is in G; the bosun's pipe goes
 * from A to D; the shop's bell is a D (reports/agents/overture.md: D is safe everywhere, G and A good).
 */
import type { FxDef } from '../bake';
import { brown, buf, filter, mixInto, pink, scale, shape, soften, TAU, wander, white, type Buf } from '../dsp';
import { bubble, bubbles, grains, knock, whoosh, type Material } from '../physical';
import { cut } from '../recorded';
import { between, near, pick, type Rng } from '../rng';
import { ease, throat, voice, VOWEL, breathe } from '../voice';
import { bell, engine, stickSlip } from './machines';

const D4 = 293.66;
const G4 = 392;
const A4 = 440;
const D5 = 587.33;
const D6 = 1174.66;
const A6 = 1760;
const D7 = 2349.3;

const secs = (sr: number, s: number) => Math.ceil(s * sr);
/** A material with its notes moved by `k`, and its ringing by `long`. */
const moved = (m: Material, k: number, long = 1): Material => ({ ...m, body: m.body && m.body * k, modes: m.modes.map((x) => ({ ...x, f: x.f * k, tau: x.tau * long })) });

// ------------------------------------------------------------------ the cove and the fort

/** A boxwood disc on a boxwood board, on a boat's planks. */
const MAN: Material = { modes: [{ f: 980, tau: 0.011, amp: 1 }, { f: 1720, tau: 0.007, amp: 0.42 }, { f: 2850, tau: 0.005, amp: 0.3 }, { f: 430, tau: 0.016, amp: 0.55 }], grit: 0, hard: 0.8, body: 235 };

/** A draughtsman set down: the click, and as a rule a second and smaller one as it settles flat. */
function man(out: Buf, sr: number, r: Rng, at: number, g: number): void {
  const m = moved(MAN, between(r, 0.88, 1.14));
  mixInto(out, knock(sr, 0.14, m, 1, r), at * sr, g);
  if (r() < 0.7) mixInto(out, knock(sr, 0.1, moved(m, 1.12), 1, r), (at + between(r, 0.022, 0.05)) * sr, g * between(r, 0.15, 0.35));
}
function draughtsman(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.3);
  man(out, sr, r, 0.002, 1);
  return out;
}
/** A man taken: slid off his square, and set down beside the board after the one that took him. */
function taken(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.75);
  man(out, sr, r, 0.002, 1);
  const t = between(r, 0.24, 0.4);
  const rub = pink(secs(sr, 0.13), r);
  filter(rub, sr, 'bp', between(r, 900, 1400), 0.6);
  mixInto(out, shape(rub, sr, 0.04, 0.03), (t - 0.13) * sr, 0.05);
  man(out, sr, r, t, between(r, 0.6, 0.85));
  return out;
}

/** A stiff card on a string in a breeze: its edge slaps back and forth and lies still again. */
function ticket(sr: number, r: Rng): Buf {
  const dur = between(r, 0.6, 1.25);
  const out = buf(sr, dur + 0.1);
  const rate = between(r, 13, 21);
  let t = 0.01;
  let side = 1;
  while (t < dur) {
    const k = t / dur;
    const g = Math.pow(Math.sin(Math.PI * Math.min(1, k * 0.9 + 0.08)), 0.7) * between(r, 0.5, 1);
    const n = secs(sr, 0.03);
    const s = white(n, r);
    const f = between(r, 900, 1500) * (side > 0 ? 1 : 1.45);
    filter(s, sr, 'bp', f, 1.1);
    mixInto(out, shape(s, sr, 0.001, between(r, 0.004, 0.009)), t * sr, g);
    mixInto(out, knock(sr, 0.05, { modes: [{ f: f * 0.42, tau: 0.007, amp: 1 }], grit: 0, hard: 0.5 }, 1, r), t * sr, 0.5 * g);
    side = -side;
    t += (1 / rate) * between(r, 0.7, 1.35);
  }
  return out;
}

/** A thumbnail run down a fold: the paper's fibres going one after another, faster as it goes, and lifted off at the end. */
function crease(sr: number, r: Rng): Buf {
  const dur = between(r, 0.28, 0.46);
  const out = buf(sr, dur + 0.3);
  const n = secs(sr, dur);
  const run = white(n, r);
  const c = between(r, 1900, 2600);
  filter(run, sr, 'bp', (t) => c * (1 + 0.75 * ease(t / dur, 0.1, 1)), 0.9);
  const w = wander(n, sr, 60, r);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    run[i] = run[i]! * ease(k, 0, 0.15) * (1 - ease(k, 0.82, 1)) * (0.55 + 0.45 * w[i]!) * (0.6 + 0.6 * k);
  }
  mixInto(out, run, 0.02 * sr, 0.9);
  grains(out, sr, r, 0.03, dur, Math.round(70 * dur * 4), 1500, 5200, 0.35, 0.0025);
  // The table under it, or his knee: a dull press as the nail begins.
  mixInto(out, knock(sr, 0.1, { modes: [{ f: 210, tau: 0.015, amp: 1 }, { f: 520, tau: 0.008, amp: 0.4 }], grit: 0, hard: 0.2 }, 1, r), 0.012 * sr, 0.12);
  const sheet = cut('paper', Math.floor(r() * 8), r, 0.1);
  if (sheet) filter(sheet, sr, 'hp', 420, 0.7);
  if (sheet) mixInto(out, scale(sheet.slice(0, Math.min(sheet.length, out.length)), 1), between(r, 0, 0.05) * sr, 0.35);
  filter(out, sr, 'hp', 160, 0.7);
  return out;
}

/** Wet cloth in a breeze: it fills, cracks at the end of its line, and flaps once or twice as the wind lets it go. */
function snap(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.3);
  const fill = between(r, 0.12, 0.28);
  mixInto(out, whoosh(sr, fill + 0.12, 180, 620, 0.8, fill, 0.6, r), 0, 0.5);
  const crack = (t: number, g: number, f: number) => {
    const s = pink(secs(sr, 0.2), r);
    filter(s, sr, 'lp', (x) => f * (0.35 + 0.65 * Math.exp(-x / 0.02)), 0.6);
    mixInto(out, shape(s, sr, 0.003, between(r, 0.018, 0.034)), t * sr, g);
    const low = brown(secs(sr, 0.2), r);
    soften(low, sr, 240);
    mixInto(out, shape(low, sr, 0.004, 0.035), t * sr, 1.6 * g);
  };
  crack(fill, 1, between(r, 3200, 4600));
  let t = fill;
  const more = Math.floor(r() * 3);
  for (let i = 0; i < more; i++) {
    t += between(r, 0.12, 0.27);
    crack(t, between(r, 0.25, 0.55) / (1 + 0.4 * i), between(r, 1500, 2400));
  }
  return out;
}

/** The river in a gunport: it comes in under the sill with a cluck, shuts the air in, and lets it go in a breath. */
function port(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.9);
  const n = 1 + Math.floor(r() * 3);
  let t = 0.03;
  for (let i = 0; i < n; i++) {
    const f = between(r, 170, 330);
    bubble(out, sr, t, f, between(r, 0.7, 1), 0.28);
    bubble(out, sr, t + between(r, 0.02, 0.05), f * between(r, 1.5, 2.1), 0.4, 0.25);
    t += between(r, 0.12, 0.3);
  }
  bubbles(out, sr, r, 0.02, t + 0.25, Math.round(between(r, 8, 18)), 420, 1500, 0.14, 1.4);
  const len = between(r, 0.7, 1.1);
  const air = pink(secs(sr, len), r);
  const hollow = between(r, 260, 420);
  filter(air, sr, 'bp', (x) => hollow * (1.35 - 0.45 * (x / len)), 1.7);
  for (let i = 0; i < air.length; i++) {
    const k = i / air.length;
    air[i] = air[i]! * ease(k, 0, 0.3) * Math.pow(1 - k, 1.4);
  }
  mixInto(out, air, (t + 0.02) * sr, 0.55);
  return out;
}

// ------------------------------------------------------------------ the Lower Ferry and the hill

/** The slip with the tide out: the slap is on weed, and draws small stones down after it. */
function weed(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.7);
  const slap = brown(secs(sr, 0.5), r);
  soften(slap, sr, 420);
  mixInto(out, shape(slap, sr, 0.02, between(r, 0.06, 0.1)), 0, 1.3);
  const wet = pink(secs(sr, 1.4), r);
  filter(wet, sr, 'lp', (t) => 3600 - 2300 * ease(t, 0, 1), 0.5);
  filter(wet, sr, 'hp', 350, 0.5);
  for (let i = 0; i < wet.length; i++) {
    const t = i / sr;
    wet[i] = wet[i]! * ease(t, 0, 0.12) * Math.exp(-t / 0.4);
  }
  mixInto(out, wet, 0.05 * sr, 0.4);
  bubbles(out, sr, r, 0.1, 1.2, Math.round(between(r, 14, 30)), 500, 2200, 0.09, 1.3);
  const from = between(r, 0.3, 0.55);
  for (let i = 0; i < 9 + Math.floor(r() * 9); i++) mixInto(out, knock(sr, 0.05, { modes: [{ f: between(r, 800, 3600), tau: 0.003, amp: 1 }, { f: between(r, 380, 700), tau: 0.006, amp: 0.6 }], grit: 0.3, hard: 0.8 }, 1, r), (from + between(r, 0, 0.75)) * sr, between(r, 0.03, 0.1));
  return out;
}

const RAMP: Material = { modes: [{ f: 118, tau: 0.09, amp: 1 }, { f: 243, tau: 0.075, amp: 0.8 }, { f: 415, tau: 0.06, amp: 0.55 }, { f: 760, tau: 0.045, amp: 0.4 }, { f: 1390, tau: 0.03, amp: 0.28 }, { f: 2240, tau: 0.02, amp: 0.15 }], grit: 0.1, hard: 0.7, body: 68 };

/** A car off the ferry: one axle over the ramp's steel lip and on to the stones, then the other. */
function lip(sr: number, r: Rng): Buf {
  const gap = between(r, 0.62, 1.05);
  const out = buf(sr, gap + 0.8);
  const m = moved(RAMP, between(r, 0.92, 1.1));
  for (const [t, g] of [[0.01, 1], [gap, between(r, 0.7, 0.95)]] as const) {
    mixInto(out, knock(sr, 0.6, m, 1, r), t * sr, g);
    // The plate drops back on the stone when the wheel has left it.
    mixInto(out, knock(sr, 0.5, moved(m, 1.25), 1, r), (t + between(r, 0.07, 0.12)) * sr, 0.45 * g);
    const tyre = brown(secs(sr, 0.25), r);
    soften(tyre, sr, 260);
    mixInto(out, shape(tyre, sr, 0.006, 0.05), t * sr, 1.1 * g);
  }
  return out;
}

/** A van at the foot of the hill: labouring, the clutch out, a blip, and up it goes a gear lower. */
function changeDown(sr: number, r: Rng): Buf {
  const dur = 3.4;
  const [a, b] = [between(r, 0.28, 0.36), between(r, 0.42, 0.5)];
  const f0 = between(r, 46, 56);
  const fire = (k: number) => (k < a ? f0 * (1 - 0.22 * (k / a)) : k < b ? f0 * (0.78 + 0.85 * ease(k, a, b)) : f0 * (1.63 - 0.2 * ease(k, b, 1)));
  const out = engine(sr, r, dur, fire, between(r, 190, 250), 4, 0.25);
  const n = out.length;
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const load = k < a ? 0.8 : k < b ? 0.32 + 0.2 * ease(k, a, b) : 1;
    ph += (TAU * fire(k) * 9.3) / sr;
    // The gears' own note, there only while they are driving.
    const gear = (Math.sin(ph) + 0.35 * Math.sin(2 * ph)) * (k > a && k < b ? 0.1 : 0.5) * 0.07;
    out[i] = (out[i]! * load + gear) * ease(k, 0, 0.16) * (1 - ease(k, 0.62, 1));
  }
  mixInto(out, knock(sr, 0.2, { modes: [{ f: 240, tau: 0.03, amp: 1 }, { f: 910, tau: 0.02, amp: 0.4 }], grit: 0.5, hard: 0.7 }, 1, r), (b - 0.03) * dur * sr, 0.5);
  // What a small loudspeaker has of it: the tappets and the panels, beat for beat, over the exhaust's own low note.
  const rattle = pink(n, r);
  filter(rattle, sr, 'bp', 1050, 0.45);
  let beat = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    beat += fire(k) / sr;
    rattle[i] = rattle[i]! * Math.pow(1 - (beat % 1), 3) * (k > a && k < b ? 0.5 : 1) * ease(k, 0, 0.16) * (1 - ease(k, 0.62, 1));
  }
  let p = 0;
  for (const x of out) p = Math.max(p, Math.abs(x));
  filter(out, sr, 'hp', 85, 0.7);
  mixInto(out, rattle, 0, 3 * p);
  soften(out, sr, 4200);
  return out;
}

// ------------------------------------------------------------------ the old town

const GLASS = (r: Rng): Material => {
  const f = between(r, 1700, 2700);
  return { modes: [{ f, tau: 0.028, amp: 0.8 }, { f: f * 1.62, tau: 0.02, amp: 0.6 }, { f: f * 2.4, tau: 0.012, amp: 0.3 }, { f: f * 0.44, tau: 0.012, amp: 0.5 }], grit: 0, hard: 1 };
};
const BOX: Material = { modes: [{ f: 165, tau: 0.04, amp: 1 }, { f: 350, tau: 0.032, amp: 0.8 }, { f: 690, tau: 0.02, amp: 0.4 }], grit: 0.2, hard: 0.5, body: 130 };

/** A crate of bottles set down on a step, and once in a while shoved along it. */
function crate(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.3);
  const set = (t0: number, g: number, clinks: number) => {
    mixInto(out, knock(sr, 0.3, moved(BOX, between(r, 0.9, 1.15)), 1, r), t0 * sr, 0.75 * g);
    for (let i = 0; i < clinks; i++) mixInto(out, knock(sr, 0.16, GLASS(r), 1, r), (t0 + 0.004 + 0.3 * Math.pow(r(), 2)) * sr, g * between(r, 0.2, 0.55));
  };
  set(0.01, 1, 7 + Math.floor(r() * 7));
  if (r() < 0.6) {
    const t = between(r, 0.4, 0.7);
    const rub = pink(secs(sr, 0.22), r);
    filter(rub, sr, 'bp', between(r, 480, 800), 1);
    mixInto(out, shape(rub, sr, 0.05, 0.06), (t - 0.12) * sr, 0.35);
    set(t, between(r, 0.4, 0.65), 4 + Math.floor(r() * 5));
  }
  return out;
}

/** An oar shifting in its rowlock as the dinghy lifts: the loom rolls, the crutch turns in its socket, the blade knocks. */
function rowlock(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.2);
  const loom: Material = { modes: [{ f: 310, tau: 0.03, amp: 1 }, { f: 585, tau: 0.022, amp: 0.7 }, { f: 1120, tau: 0.012, amp: 0.35 }], grit: 0.1, hard: 0.55, body: 130 };
  const iron: Material = { modes: [{ f: 1320, tau: 0.03, amp: 0.8 }, { f: 2180, tau: 0.02, amp: 0.5 }, { f: 760, tau: 0.02, amp: 0.6 }], grit: 0.2, hard: 0.9 };
  const creak = stickSlip(sr, r, between(r, 0.25, 0.45), between(r, 38, 60), between(r, 60, 90), [{ f: between(r, 420, 620), tau: 0.012, amp: 1 }, { f: between(r, 950, 1300), tau: 0.006, amp: 0.4 }]);
  let p = 0;
  for (const x of creak) p = Math.max(p, Math.abs(x));
  mixInto(out, creak, 0, 0.35 / (p || 1));
  const t = between(r, 0.24, 0.42);
  mixInto(out, knock(sr, 0.25, moved(loom, between(r, 0.85, 1.2)), 1, r), t * sr, 1.2);
  mixInto(out, knock(sr, 0.15, moved(iron, between(r, 0.9, 1.15)), 1, r), (t + between(r, 0.01, 0.04)) * sr, 0.4);
  if (r() < 0.5) mixInto(out, knock(sr, 0.25, moved(loom, between(r, 0.8, 1)), 1, r), (t + between(r, 0.2, 0.45)) * sr, 0.55);
  return out;
}

/** A clerk's rubber stamp: the pad, the form, and as a rule the counterfoil. */
function stamp(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.0);
  const pad: Material = { modes: [{ f: 300, tau: 0.01, amp: 1 }, { f: 820, tau: 0.006, amp: 0.4 }], grit: 0, hard: 0.15, body: 140 };
  const desk: Material = { modes: [{ f: 285, tau: 0.024, amp: 0.7 }, { f: 520, tau: 0.018, amp: 1 }, { f: 1150, tau: 0.009, amp: 0.7 }], grit: 0.1, hard: 0.45, body: 150 };
  mixInto(out, knock(sr, 0.12, moved(pad, between(r, 0.9, 1.1)), 1, r), 0.005 * sr, 0.55);
  const t = between(r, 0.2, 0.3);
  mixInto(out, knock(sr, 0.25, moved(desk, between(r, 0.92, 1.1)), 1, r), t * sr, 1.4);
  if (r() < 0.6) mixInto(out, knock(sr, 0.25, moved(desk, between(r, 0.92, 1.1)), 1, r), (t + between(r, 0.26, 0.4)) * sr, between(r, 0.8, 1.2));
  return out;
}

// ------------------------------------------------------------------ St Saviour's clock

/** A bell of the tower heard from outside: louvres and slates between, so that no stroke is a hard one. */
function towerBell(out: Buf, sr: number, r: Rng, at: number, f: number, d: number, g: number): void {
  const one = buf(sr, d * 6.2);
  bell(one, sr, r, 0, f * near(r, 1, 0.0008), d, 1);
  soften(one, sr, 2600);
  mixInto(out, one, at * sr, g);
  mixInto(out, knock(sr, 0.12, { modes: [{ f: f * 0.8, tau: 0.02, amp: 1 }, { f: f * 1.7, tau: 0.012, amp: 0.5 }], grit: 0, hard: 0.4 }, 1, r), at * sr, 0.12 * g);
}
/** One ting-tang: D and the A below it. */
function quarter(sr: number, r: Rng): Buf {
  const out = buf(sr, 4.2);
  towerBell(out, sr, r, 0, D5, 0.55, between(r, 0.8, 1));
  towerBell(out, sr, r, between(r, 1.0, 1.16), A4, 0.7, between(r, 0.9, 1.1));
  return fadeOut(out, sr, 4.2);
}
/** One stroke of the hour: a D, an octave under the first of the quarters. */
function hour(sr: number, r: Rng): Buf {
  const out = buf(sr, 5.5);
  towerBell(out, sr, r, between(r, 0, 0.02), D4, between(r, 0.95, 1.1), 1);
  return fadeOut(out, sr, 5.5);
}
function fadeOut(b: Buf, sr: number, len: number): Buf {
  for (let i = 0; i < b.length; i++) b[i] = b[i]! * (1 - ease(i / sr, len - 1.2, len));
  return b;
}

// ------------------------------------------------------------------ the rest of the town

/** The College's bugle over the trees: a short call on the open notes of a bugle in G. The takes differ in their last bar. */
function bugle(sr: number, r: Rng, take: number): Buf {
  const beat = near(r, 0.42, 0.05);
  const calls: [number, number][][] = [
    [[D4, 0.5], [G4, 0.5], [D5, 1], [G4, 0.5], [D5, 0.5], [G4, 2.4]],
    [[D4, 0.5], [G4, 0.5], [D5, 1], [D5, 0.5], [G4, 0.5], [D4, 0.5], [G4, 2.2]],
    [[G4, 0.5], [G4, 0.5], [D5, 1], [G4, 0.5], [D4, 0.5], [G4, 2.4]],
    [[D4, 0.5], [G4, 1], [G4, 0.5], [D5, 1.5], [G4, 2.2]],
  ];
  const out = buf(sr, 4.4);
  let t = 0.01;
  for (const [f, beats] of calls[take % calls.length]!) {
    const dur = beats * beat * 0.92;
    const long = beats > 1.5;
    const b = voice(sr, {
      dur,
      // A lip finds its note from just under it.
      f0: (k) => f * (1 - 0.018 * Math.exp((-k * dur) / 0.02) + (long ? 0.004 * ease(k, 0.3, 0.7) * Math.sin(TAU * 5.4 * k * dur) : 0)),
      amp: (k) => ease(k * dur, 0, 0.025) * (1 - ease(k, long ? 0.6 : 0.8, 1)) * (1 - 0.15 * k),
      tilt: (k) => 6.5 + 2 * Math.exp((-k * dur) / 0.03),
      formants: () => [[f, 260, 0.9], [1150, 500, 1], [1900, 800, 0.4]],
      breath: () => 0.02,
      jitter: 0.002,
    }, r);
    mixInto(out, b, t * sr, near(r, 1, 0.08));
    t += beats * beat;
  }
  soften(out, sr, 3200);
  return out;
}

/** One wordless syllable of a man's. */
function syllable(sr: number, r: Rng, dur: number, f: number, fall: number, loud: number): Buf {
  const a = pick(r, ['a', 'o', 'e', 'uh', 'I', 'ae'])!;
  const b = pick(r, ['a', 'o', 'e', 'uh', 'u', 'I'])!;
  const v = VOWEL[a]!;
  const w = VOWEL[b]!;
  return voice(sr, {
    dur,
    f0: (k) => f * (1 + fall * (0.5 - k)),
    amp: (k) => ease(k, 0, 0.18) * (1 - ease(k, 0.6, 1)),
    tilt: () => 9 - 2 * loud,
    formants: (k) => throat(v.map((x, i) => [x[0] + (w[i]![0] - x[0]) * k, x[1], x[2]]), 1.02, 0.3 * loud),
    breath: () => 0.06,
    jitter: 0.008,
  }, r);
}

/** The bar's door: the latch, a hinge, the room let out for a second or two, and shut in again. */
function innDoor(sr: number, r: Rng): Buf {
  const out = buf(sr, 3.2);
  const wood: Material = { modes: [{ f: 96, tau: 0.06, amp: 1 }, { f: 205, tau: 0.045, amp: 0.8 }, { f: 430, tau: 0.03, amp: 0.4 }], grit: 0.1, hard: 0.4, body: 75 };
  const latch: Material = { modes: [{ f: 1450, tau: 0.012, amp: 1 }, { f: 2350, tau: 0.008, amp: 0.5 }, { f: 620, tau: 0.012, amp: 0.6 }], grit: 0.1, hard: 0.9 };
  mixInto(out, knock(sr, 0.1, latch, 1, r), 0.01 * sr, 0.3);
  const shut = between(r, 1.7, 2.4);
  const room = buf(sr, 3.2);
  for (let i = 0; i < 26; i++) {
    const dur = between(r, 0.12, 0.3);
    mixInto(room, syllable(sr, r, dur, between(r, 95, 190), between(r, -0.1, 0.35), r()), between(r, 0.05, shut) * sr, between(r, 0.3, 1));
  }
  // The room comes out through the doorway, and its top goes as the door swings to.
  filter(room, sr, 'lp', (t) => 500 + 3000 * ease(t, 0.1, 0.5) * (1 - ease(t, shut - 0.4, shut)), 0.6);
  for (let i = 0; i < room.length; i++) {
    const t = i / sr;
    room[i] = room[i]! * ease(t, 0.06, 0.4) * (1 - ease(t, shut - 0.3, shut + 0.02));
  }
  filter(room, sr, 'hp', 300, 0.6);
  mixInto(out, room, 0, 5);
  mixInto(out, knock(sr, 0.45, moved(wood, between(r, 0.9, 1.15)), 1, r), shut * sr, 0.55);
  mixInto(out, knock(sr, 0.1, latch, 1, r), (shut + between(r, 0.02, 0.05)) * sr, 0.3);
  return out;
}

/** A trader's patter with no words in it: quick, level, up at the turn, and a long price at the end. */
function patter(sr: number, r: Rng): Buf {
  const out = buf(sr, 3.0);
  const f = between(r, 165, 205);
  const n = 8 + Math.floor(r() * 5);
  let t = 0.01;
  for (let i = 0; i < n; i++) {
    const last = i === n - 1;
    const beat = i % 3 === 0;
    const dur = last ? between(r, 0.4, 0.55) : between(r, 0.1, 0.16) * (beat ? 1.25 : 1);
    const pitch = f * (last ? 0.84 : i === n - 2 ? 1.32 : beat ? 1.14 : near(r, 1, 0.05));
    if (r() < 0.5) mixInto(out, breathe(sr, 0.03, (k) => Math.sin(Math.PI * k), () => [[between(r, 1800, 3600), 900, 1]], r), Math.max(0, t - 0.02) * sr, 0.35);
    mixInto(out, syllable(sr, r, dur, pitch, last ? 0.3 : 0.08, beat || last ? 1 : 0.4), t * sr, beat || last ? 1 : 0.65);
    t += dur + between(r, 0.015, 0.05);
  }
  return out;
}

/** A shop's door and the bell on its spring: small, damped, and soon over. */
function shopBell(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.3);
  mixInto(out, knock(sr, 0.1, { modes: [{ f: 540, tau: 0.012, amp: 1 }, { f: 1300, tau: 0.008, amp: 0.4 }], grit: 0.1, hard: 0.7, body: 150 }, 1, r), 0.005 * sr, 0.6);
  let t = between(r, 0.05, 0.1);
  let g = 0.7;
  for (let i = 0; i < 4 + Math.floor(r() * 3); i++) {
    bell(out, sr, r, t, D6 * near(r, 1, 0.003), 0.11, g * between(r, 0.7, 1), true);
    t += between(r, 0.07, 0.15);
    g *= 0.72;
  }
  soften(out, sr, 5200);
  return out;
}

/** A hand mower on a small lawn: the cylinder up to its speed on the push, and its ratchet on the way back. */
function mower(sr: number, r: Rng): Buf {
  const push = between(r, 1.0, 1.4);
  const back = between(r, 0.45, 0.7);
  const out = buf(sr, push + back + 0.2);
  const n = secs(sr, push);
  const cutg = pink(n, r);
  filter(cutg, sr, 'lp', (t) => 2600 + 2600 * Math.sin((Math.PI * t) / push), 0.5);
  filter(cutg, sr, 'hp', 480, 0.5);
  let ph = 0;
  const top = between(r, 34, 46);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    ph += (top * Math.pow(Math.sin(Math.PI * Math.min(1, k * 0.94 + 0.04)), 0.7)) / sr;
    cutg[i] = cutg[i]! * Math.pow(Math.sin(Math.PI * k), 0.6) * (0.2 + 0.8 * Math.pow(1 - (ph % 1), 2));
  }
  mixInto(out, cutg, 0, 1.5);
  const wheels = brown(n, r);
  soften(wheels, sr, 300);
  for (let i = 0; i < n; i++) wheels[i] = wheels[i]! * Math.sin((Math.PI * i) / n);
  mixInto(out, wheels, 0, 0.45);
  const pawl: Material = { modes: [{ f: 1750, tau: 0.004, amp: 1 }, { f: 820, tau: 0.006, amp: 0.7 }], grit: 0, hard: 0.9 };
  for (let t = 0; t < back; t += between(r, 0.034, 0.05)) mixInto(out, knock(sr, 0.03, moved(pawl, between(r, 0.6, 1.9)), 1, r), (push + 0.08 + t) * sr, 0.2 * Math.sin(Math.PI * Math.min(1, (t + 0.05) / back)));
  return out;
}

/** A bosun's pipe over the water: low A, up to D and held with a trill in it, and down again. */
function pipe(sr: number, r: Rng): Buf {
  const dur = between(r, 2.0, 2.7);
  const out = buf(sr, dur + 0.05);
  const n = secs(sr, dur);
  const [a, b, c] = [between(r, 0.14, 0.24), between(r, 0.3, 0.38), between(r, 0.72, 0.84)];
  const trill = r() < 0.6 ? between(r, 9, 13) : 0;
  const air = white(n, r);
  filter(air, sr, 'bp', D7, 3);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const t = i / sr;
    const up = ease(k, a, b) * (1 - ease(k, c, 0.97));
    const shake = trill * up > 0 ? 0.35 * ease(k, b, b + 0.1) * (0.5 + 0.5 * Math.sin(TAU * trill * t)) : 0;
    const f = A6 * Math.pow(D7 / A6, Math.max(0, up - shake)) * (1 + 0.002 * Math.sin(TAU * 5.1 * t));
    ph += (TAU * f) / sr;
    const g = ease(k, 0, 0.06) * (1 - ease(k, 0.9, 1)) * (0.6 + 0.4 * up);
    out[i] = (Math.sin(ph) + 0.12 * Math.sin(2 * ph) + 0.5 * air[i]!) * g;
  }
  return out;
}

export const DISTRICT_FX: Record<string, FxDef> = {
  draughtsman: { sr: 32000, len: 0.3, takes: 10, loud: -24, hold: 9, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => draughtsman(sr, r) },
  draughtsman_take: { sr: 32000, len: 0.75, takes: 6, loud: -24, hold: 9, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => taken(sr, r) },
  ticket_flutter: { sr: 32000, len: 1.35, takes: 6, loud: -28, spread: { rate: 0.08, gain: 2 }, make: (sr, r) => ticket(sr, r) },
  paper_crease: { sr: 32000, len: 0.8, takes: 9, loud: -26, spread: { rate: 0.07, gain: 2 }, make: (sr, r) => crease(sr, r) },
  cloth_snap: { len: 1.3, takes: 8, loud: -25, hold: 6, spread: { rate: 0.1, gain: 3 }, make: (sr, r) => snap(sr, r) },
  port_cluck: { len: 1.9, takes: 10, loud: -26, spread: { rate: 0.08, gain: 3 }, make: (sr, r) => port(sr, r) },
  slip_weed: { len: 1.7, takes: 7, loud: -27, spread: { rate: 0.08, gain: 3 }, make: (sr, r) => weed(sr, r) },
  ferry_lip: { len: 1.8, takes: 6, loud: -21, hold: 6, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => lip(sr, r) },
  change_down: { sr: 16000, len: 3.4, takes: 4, loud: -21, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => changeDown(sr, r) },
  bottle_crate: { sr: 32000, len: 1.3, takes: 6, loud: -24, hold: 6, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => crate(sr, r) },
  rowlock: { len: 1.2, takes: 7, loud: -25, hold: 6, spread: { rate: 0.06, gain: 2 }, make: (sr, r) => rowlock(sr, r) },
  counter_stamp: { len: 1.0, takes: 6, loud: -25, hold: 6, spread: { rate: 0.04, gain: 2 }, make: (sr, r) => stamp(sr, r) },
  clock_quarter: { sr: 16000, len: 4.2, takes: 4, loud: -22, make: (sr, r) => quarter(sr, r) },
  clock_hour: { sr: 16000, len: 5.5, takes: 4, loud: -22, make: (sr, r) => hour(sr, r) },
  bugle_far: { sr: 16000, len: 4.4, takes: 4, loud: -21, make: (sr, r, take) => bugle(sr, r, take) },
  inn_door: { sr: 16000, len: 3.2, takes: 5, loud: -24, spread: { rate: 0.03, gain: 2 }, make: (sr, r) => innDoor(sr, r) },
  market_patter: { sr: 16000, len: 3.0, takes: 8, loud: -24, spread: { rate: 0.03, gain: 2 }, make: (sr, r) => patter(sr, r) },
  shop_bell: { sr: 32000, len: 1.3, takes: 5, loud: -28, spread: { gain: 2 }, make: (sr, r) => shopBell(sr, r) },
  hand_mower: { len: 2.3, takes: 6, loud: -26, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => mower(sr, r) },
  bosun_pipe: { len: 2.8, takes: 5, loud: -22, spread: { gain: 2 }, make: (sr, r) => pipe(sr, r) },
};
