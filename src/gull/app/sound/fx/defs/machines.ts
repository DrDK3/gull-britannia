/**
 * Machines and the world's struck things: engines as separate firings through an exhaust, jets as shaped noise that
 * tears and flanges over the water as it passes (the ground's reflection), bells by their partials, steel and timber
 * by their modes, whistles and horns as air through a pipe. Each made from a seed, so every take differs.
 */
import type { FxDef } from '../bake';
import { Delay, Reson, brown, buf, comb, filter, mixInto, normalise, peakOf, pink, resonate, saturate, shape, soften, white, wander, type Buf, type Mode } from '../dsp';
import { MATERIAL, grains, knock, type Material } from '../physical';
import { between, near, type Rng } from '../rng';
import { arc, ease, voice, type Formant } from '../voice';

// ------------------------------------------------------------------ parts

/** A bell's partials (ratios and decays of a cast bell: hum, prime, tierce, quint, nominal and above). */
const BELL = [
  [0.5, 1.6, 0.6],
  [1, 1.0, 1],
  [1.19, 0.8, 0.6],
  [1.5, 0.55, 0.35],
  [2, 0.45, 0.7],
  [2.52, 0.3, 0.3],
  [2.66, 0.28, 0.25],
  [3.01, 0.22, 0.2],
  [4.1, 0.14, 0.12],
] as const;

/** A bell struck once, into `out` at `at` s: `f` the prime, `d` its time scale (s). */
export function bell(out: Buf, sr: number, r: Rng, at: number, f: number, d: number, g = 1, handbell = false): void {
  const parts = handbell ? [[1, 1, 1], [2.32, 0.5, 0.5], [3.87, 0.3, 0.3], [5.4, 0.2, 0.15], [7.1, 0.12, 0.08]] : BELL;
  const modes: Mode[] = parts.map(([k, t, a]) => ({ f: f * k! * near(r, 1, 0.004), tau: d * t!, amp: a! }));
  // The clapper's strike: a short knock through the bell.
  const exc = new Float32Array(Math.ceil(d * 6 * sr));
  for (let i = 0; i < 24; i++) exc[i] = (r() * 2 - 1) * Math.sin((Math.PI * i) / 24);
  const rung = new Float32Array(exc.length);
  for (const m of modes) {
    if (m.f > sr * 0.45) continue;
    const res = new Reson(sr, m.f, m.tau, true);
    for (let i = 0; i < exc.length; i++) rung[i] = rung[i]! + res.tick(exc[i]!) * m.amp;
  }
  mixInto(out, rung, at * sr, g * 0.3);
}

/** Sheet steel and plate, chain links, a tin. */
const PLATE: Material = { modes: [{ f: 180, tau: 0.4, amp: 0.6 }, { f: 520, tau: 0.5, amp: 0.8 }, { f: 980, tau: 0.35, amp: 0.6 }, { f: 1560, tau: 0.3, amp: 0.4 }, { f: 2370, tau: 0.2, amp: 0.3 }, { f: 3410, tau: 0.12, amp: 0.2 }], grit: 0.05, hard: 0.9 };
const LINK: Material = { modes: [{ f: 1900, tau: 0.04, amp: 1 }, { f: 3300, tau: 0.03, amp: 0.7 }, { f: 4700, tau: 0.02, amp: 0.4 }, { f: 1150, tau: 0.05, amp: 0.4 }], grit: 0.2, hard: 1 };
const TIN: Material = { modes: [{ f: 1480, tau: 0.2, amp: 1 }, { f: 2260, tau: 0.15, amp: 0.6 }, { f: 3550, tau: 0.1, amp: 0.4 }, { f: 860, tau: 0.12, amp: 0.4 }], grit: 0, hard: 1 };
const TIMBER: Material = { modes: [{ f: 140, tau: 0.05, amp: 1 }, { f: 330, tau: 0.04, amp: 0.8 }, { f: 610, tau: 0.03, amp: 0.5 }, { f: 1050, tau: 0.02, amp: 0.3 }], grit: 0.1, hard: 0.6 };
const MAST: Material = { modes: [{ f: 410, tau: 0.06, amp: 0.8 }, { f: 1130, tau: 0.05, amp: 1 }, { f: 2050, tau: 0.03, amp: 0.5 }], grit: 0, hard: 0.8 };

/** A low thump (a body's weight, a gun's blast). */
function thump(sr: number, r: Rng, f: number, tau: number, len = 0.5): Buf {
  const b = brown(Math.ceil(len * sr), r);
  soften(b, sr, f);
  soften(b, sr, f);
  return shape(b, sr, 0.002, tau);
}

/** Stick and slip: friction's pulses, their spacing drifting, through a body's modes (a creak). */
export function stickSlip(sr: number, r: Rng, dur: number, rate0: number, rate1: number, modes: Mode[]): Buf {
  const n = Math.ceil(dur * sr);
  const exc = new Float32Array(n);
  let t = 0;
  while (t < dur) {
    const k = t / dur;
    const rate = rate0 + (rate1 - rate0) * k;
    const i = Math.floor(t * sr);
    if (i < n) exc[i] = (0.6 + 0.4 * r()) * Math.sin(Math.PI * Math.min(1, k * 1.2));
    t += (1 / rate) * between(r, 0.7, 1.3);
  }
  return mixInto(buf(sr, dur), (() => {
    const out = new Float32Array(n);
    for (const m of modes) {
      const res = new Reson(sr, m.f * near(r, 1, 0.05), m.tau, true);
      for (let i = 0; i < n; i++) out[i] = out[i]! + res.tick(exc[i]!) * m.amp;
    }
    return out;
  })(), 0, 1);
}

/**
 * An engine as separate firings: each a short burst through the exhaust's resonance (`pipe` Hz), at `fire` firings a
 * second (which may change through the sound), every cylinder a little different.
 */
export function engine(sr: number, r: Rng, dur: number, fire: (k: number) => number, pipe: number, cyl: number, rough = 0.15): Buf {
  const n = Math.ceil(dur * sr);
  const exc = new Float32Array(n);
  const cylAmp = Array.from({ length: cyl }, () => between(r, 0.75, 1));
  let t = 0;
  let c = 0;
  while (t < dur) {
    const i = Math.floor(t * sr);
    const a = cylAmp[c % cyl]! * (1 - rough + rough * r());
    const len = Math.max(4, Math.floor(sr * 0.0015));
    for (let j = 0; j < len && i + j < n; j++) exc[i + j] = exc[i + j]! + (r() * 2 - 1) * a * Math.exp(-j / (len * 0.35)) + a * 0.6 * Math.exp(-j / (len * 0.2));
    t += (1 / Math.max(1, fire(t / dur))) * (1 + (r() * 2 - 1) * rough * 0.15);
    c++;
  }
  const out = new Float32Array(n);
  const res1 = new Reson(sr, pipe, 0.012);
  const res2 = new Reson(sr, pipe * 2.7, 0.006);
  for (let i = 0; i < n; i++) out[i] = res1.tick(exc[i]!) * 30 + res2.tick(exc[i]!) * 8 + exc[i]! * 0.15;
  soften(out, sr, 4000);
  return out;
}

/**
 * The ground's reflection under a thing passing overhead: the direct sound and its echo off the water, the echo's lag
 * sweeping as it comes and goes, which is what makes a passing aircraft sound like one (a comb that flanges).
 */
function flange(b: Buf, sr: number, lagMs: (k: number) => number, depth = 0.7): Buf {
  const d = new Delay(sr * 0.02);
  for (let i = 0; i < b.length; i++) {
    const x = b[i]!;
    d.write(x);
    b[i] = x + depth * d.read((lagMs(i / b.length) / 1000) * sr);
  }
  return b;
}

/** A jet engine heard from outside: the roar, its crackle, and the turbine's whine, the whine shifted by `doppler(k)`. */
function jetNoise(sr: number, r: Rng, dur: number, roar: (k: number) => number, whine: (k: number) => number, doppler: (k: number) => number, bright: (k: number) => number): Buf {
  const n = Math.ceil(dur * sr);
  const out = pink(n, r);
  filter(out, sr, 'lp', (t) => bright(t / dur), 0.6);
  // Crackle: sparse, one-sided impulses (the tearing).
  for (let i = 0; i < n; i++) {
    if (r() < 0.0025) {
      const a = (0.5 + r()) * 1.5;
      for (let j = 0; j < 12 && i + j < n; j++) out[i + j] = out[i + j]! + a * Math.exp(-j / 3);
    }
  }
  for (let i = 0; i < n; i++) out[i] = out[i]! * roar(i / n);
  // The whine: the compressor's blades, a fundamental and a partial, Doppler-shifted.
  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const f = 2200 * doppler(k);
    p1 += (2 * Math.PI * f) / sr;
    p2 += (2 * Math.PI * f * 1.53) / sr;
    out[i] = out[i]! + (Math.sin(p1) * 0.05 + Math.sin(p2) * 0.025) * whine(k);
  }
  return out;
}

// ------------------------------------------------------------------ the air: a jet's wash, rounds, missiles, helicopters (the jets themselves: ../jets.ts)

/** Caught in the wash: a hard buffet of air, battering. */
function buffet(sr: number, r: Rng, beat: number, low: number): Buf {
  const out = buf(sr, 1.2);
  const w = brown(out.length, r);
  filter(w, sr, 'bp', (t) => low * (1.5 - t), 0.7);
  const wan = wander(out.length, sr, 14, r);
  for (let i = 0; i < w.length; i++) {
    const t = i / sr;
    const chop = beat > 0 ? 0.55 + 0.45 * Math.sin(2 * Math.PI * beat * t) : 1;
    w[i] = w[i]! * (0.6 + 0.4 * wan[i]!) * chop * Math.min(1, t / 0.04) * Math.exp(-t / 0.45);
  }
  mixInto(out, w, 0, 1);
  const hiss = white(out.length, r);
  filter(hiss, sr, 'hp', 1800, 0.7);
  shape(hiss, sr, 0.02, 0.2);
  mixInto(out, hiss, 0, 0.08);
  return out;
}

/** A bird strike: a thump on the airframe, the engine coughing twice, feathers. */
function jetStrike(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.2);
  mixInto(out, thump(sr, r, 150, 0.08), 0, 4);
  mixInto(out, knock(sr, 0.4, PLATE, 0.6, r), 0, 0.5);
  for (const at of [between(r, 0.4, 0.5), between(r, 0.85, 1.0)]) {
    const cough = brown(Math.ceil(0.3 * sr), r);
    soften(cough, sr, 500);
    shape(cough, sr, 0.01, 0.07);
    mixInto(out, saturate(cough, 3), at * sr, 0.8);
  }
  grains(out, sr, r, 1.05, 1.9, 40, 2500, 7500, 0.06, 0.006);
  return out;
}

/** A tank's turret coming round: a clank, the traverse motor's whine rising and settling, the ring's rumble. */
function tankTurret(sr: number, r: Rng): Buf {
  const dur = 1.5;
  const out = buf(sr, dur);
  mixInto(out, knock(sr, 0.4, PLATE, 1, r), 0, 0.7);
  const f = between(r, 300, 340);
  const motor = voice(sr, { dur: 1.35, f0: (k) => f * (0.6 + 0.4 * ease(k, 0, 0.25)), amp: (k) => ease(k, 0, 0.1) * (1 - ease(k, 0.85, 1)), tilt: () => 8, formants: () => [[f * 3, 400, 1], [1800, 600, 0.4]], breath: () => 0.02, jitter: 0.002 }, r);
  mixInto(out, motor, 0.05 * sr, 0.35);
  const ring = brown(out.length, r);
  soften(ring, sr, 200);
  shape(ring, sr, 0.1, 0.4, 0.8, 0.05);
  mixInto(out, ring, 0, 1.2);
  grains(out, sr, r, 0.1, 1.3, 18, 600, 2500, 0.08, 0.004);
  return out;
}

/** A gun's report from close and far: the crack, the blast, and the echo off the hills across the river. */
function report(sr: number, r: Rng, dur: number, crack: number, echoes: number[]): Buf {
  const out = buf(sr, dur);
  const c = white(Math.ceil(0.03 * sr), r);
  shape(c, sr, 0.0003, 0.004);
  filter(c, sr, 'hp', 900, 0.7);
  mixInto(out, c, 0, crack);
  mixInto(out, thump(sr, r, 110, 0.12, 0.8), 0, 9);
  const blast = brown(Math.ceil(0.8 * sr), r);
  soften(blast, sr, 600);
  shape(blast, sr, 0.004, 0.18);
  mixInto(out, blast, 0, 2.5);
  for (const [i, e] of echoes.entries()) {
    const echo = brown(Math.ceil(1.4 * sr), r);
    soften(echo, sr, 380 - i * 80);
    shape(echo, sr, 0.08, 0.35);
    mixInto(out, echo, e * near(r, 1, 0.08) * sr, 1.2 / (i + 1));
  }
  return out;
}

/**
 * (mixdown) The tank's own: the report, and in the middle of it the bark, 300 Hz to 1.5 kHz, that a small loudspeaker can
 * say. It was nine parts in ten under 250 Hz and its crack held it down: sixty metres off it was no louder than the quay.
 */
function tankGun(sr: number, r: Rng): Buf {
  const out = report(sr, r, 2.8, 1, [0.7, 1.5]);
  const top = peakOf(out);
  const bark = white(Math.ceil(0.5 * sr), r);
  filter(bark, sr, 'bp', near(r, 620, 0.08), 0.5);
  shape(bark, sr, 0.0015, 0.075);
  mixInto(out, normalise(bark, top), 0, 0.9);
  // And it comes back off the hills with some of its middle left.
  for (const [at, g] of [[0.7, 0.16], [1.5, 0.08]] as const) {
    const far = white(Math.ceil(0.8 * sr), r);
    filter(far, sr, 'bp', near(r, 430, 0.1), 0.6);
    shape(far, sr, 0.05, 0.2);
    mixInto(out, normalise(far, top), near(r, at, 0.08) * sr, g);
  }
  return saturate(normalise(out, 1), 1.6);
}

/** (File 9) A torpedo away: the tube's air let go under water, the boil of it coming up, and the motor going off. */
function torpedoAway(sr: number, r: Rng): Buf {
  const out = buf(sr, 3.2);
  mixInto(out, thump(sr, r, 70, 0.16, 0.9), 0, 6);
  const boil = brown(Math.ceil(1.9 * sr), r);
  filter(boil, sr, 'bp', (t) => 520 - 170 * t, 0.8);
  shape(boil, sr, 0.12, 0.5);
  mixInto(out, boil, 0.1 * sr, 1.6);
  grains(out, sr, r, 0.2, 1.6, 70, 260, 1100, 0.3, 0.02);
  // Contra-rotating screws: a hum with a flutter in it, falling away.
  for (let i = Math.floor(0.5 * sr); i < out.length; i++) {
    const t = i / sr - 0.5;
    const a = ease(t, 0, 0.5) * Math.exp(-t * 1.1) * (0.8 + 0.2 * Math.sin(t * 150));
    out[i] = out[i]! + a * 0.16 * (Math.sin(6.283 * (188 * t - 5 * t * t)) + 0.5 * Math.sin(6.283 * (376 * t - 10 * t * t)));
  }
  return out;
}

/** (File 9) The lighter: the crack, a boom that takes its time, the hills handing it round, the water coming down, planks. */
function lighterBurst(sr: number, r: Rng): Buf {
  const out = buf(sr, 6.5);
  mixInto(out, report(sr, r, 6.5, 0.8, [0.9, 1.9, 3.1]), 0, 1);
  mixInto(out, thump(sr, r, 48, 0.42, 1.8), 0, 11);
  const roll = brown(Math.ceil(3.4 * sr), r);
  soften(roll, sr, 260);
  shape(roll, sr, 0.03, 0.8);
  mixInto(out, roll, 0.02 * sr, 3.2);
  const rain = pink(Math.ceil(3.2 * sr), r);
  filter(rain, sr, 'bp', (t) => 1900 - 350 * t, 0.6);
  for (let i = 0; i < rain.length; i++) rain[i] = rain[i]! * arc(0.35, 0.6)(i / rain.length);
  mixInto(out, rain, 1.7 * sr, 0.55);
  for (let i = 0; i < 7; i++) mixInto(out, knock(sr, 0.3, TIMBER, 0.6 + r() * 0.4, r), between(r, 1.9, 4.8) * sr, between(r, 0.25, 0.7));
  return out;
}

/** A practice round bursting: a dull slap, a hiss of chalk settling. */
function chalkPuff(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.8);
  mixInto(out, thump(sr, r, 220, 0.05), 0, 4);
  const hiss = white(out.length, r);
  filter(hiss, sr, 'bp', (t) => 2600 - 1500 * t, 0.7);
  shape(hiss, sr, 0.01, 0.25);
  mixInto(out, hiss, 0, 0.35);
  grains(out, sr, r, 0.05, 0.7, 30, 2000, 7000, 0.05, 0.003);
  return out;
}

/**
 * (the lead, O-79; remade for the owner, 24 Dec 2026: "make the SAM alarm more realistic") The battery standing to:
 * two blasts of a motor klaxon. A small motor spins a toothed wheel against a stud on a steel diaphragm, so each tooth
 * is a knock and the note is the motor's speed: it leaps up as the button goes down and sags away as it is let go
 * (the "a-OO-gah"). What is heard is the diaphragm and its short horn ringing to those knocks, which is all rasp: the
 * horn is too small to give out the note itself. No two teeth strike alike. It was a square wave at 220 Hz before,
 * with nine tenths of its energy under 500 Hz: a hum.
 */
export const KLAXON_S = 1.7;
function standTo(sr: number, r: Rng): Buf {
  const n = Math.ceil(KLAXON_S * sr);
  const top = between(r, 318, 348);
  const gap = between(r, 0.74, 0.82);
  const held = between(r, 0.4, 0.46);
  const exc = new Float32Array(n);
  const scrape = white(n, r);
  const full = 1 - 0.6 * Math.exp(-held / 0.045);
  let ph = 0;
  let tooth = 0;
  let amp = 1;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    // Each blast in its own time: up to speed in a tenth of a second, then running down when the button is let go.
    const k = t < gap ? t : t - gap;
    const s = k < held ? 1 - 0.6 * Math.exp(-k / 0.045) : full * Math.exp(-(k - held) / 0.2);
    const was = Math.floor(ph);
    ph += (top * s * (t < gap ? 1 : 0.985)) / sr;
    if (Math.floor(ph) > was) {
      tooth++;
      amp = (1 + 0.12 * (r() * 2 - 1)) * (tooth % 2 ? 1 : 0.88);
    }
    // The knock: the stud rides up a tooth and drops off it, a tenth of the way round to the next.
    const x = ph - Math.floor(ph);
    const hit = x < 0.1 ? Math.sin((Math.PI * x) / 0.1) ** 2 : 0;
    // Below about a third of its speed the wheel no longer has the diaphragm ringing.
    const strike = Math.pow(Math.max(0, (s - 0.35) / 0.65), 0.8) * ease(k, 0, 0.015);
    exc[i] = strike * amp * hit * (1 + 0.35 * scrape[i]!);
  }
  // The diaphragm and the horn: what they ring at, and for how long.
  const out = resonate(exc, sr, [
    { f: near(r, 900, 0.03), tau: 0.003, amp: 0.6 },
    { f: near(r, 1780, 0.03), tau: 0.0018, amp: 1 },
    { f: near(r, 2650, 0.03), tau: 0.0013, amp: 1.5 },
    { f: near(r, 3600, 0.03), tau: 0.001, amp: 1.2 },
  ], 0.3);
  normalise(out, 1);
  saturate(out, 2.2);
  filter(out, sr, 'hp', 260, 0.7);
  filter(out, sr, 'lp', 5600, 0.7);
  // The emplacement's wall gives it back.
  const back = out.slice();
  filter(back, sr, 'lp', 1500, 0.7);
  mixInto(out, back, between(r, 0.26, 0.34) * sr, 0.16);
  return out;
}

/** (the lead, O-79) A launcher coming round: a pump's whine under load and oil through a valve, with no clank. */
function traverse(sr: number, r: Rng): Buf {
  const dur = 1.5;
  const n = Math.ceil(dur * sr);
  const f0 = between(r, 380, 440);
  const flutter = between(r, 7, 11);
  const out = new Float32Array(n);
  const oil = white(n, r);
  filter(oil, sr, 'hp', 2400, 0.7);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const on = ease(t, 0, 0.12) * (1 - ease(t, 1.2, 1.5));
    const f = f0 * (0.8 + 0.2 * ease(t, 0, 0.3)) * (1 + 0.006 * Math.sin(2 * Math.PI * flutter * t));
    ph += (2 * Math.PI * f) / sr;
    out[i] = (0.5 * Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.1 * Math.sin(3 * ph) + oil[i]! * 0.14) * on;
  }
  filter(out, sr, 'lp', 4200, 0.7);
  return out;
}

/** The battery's siren, from the switch to the last of its run-down (s). */
export const SIREN_S = 8.8;
/**
 * (the lead, for the owner, 24 Dec 2026: "make the SAM alarm more realistic") The battery's electric siren as the
 * machine is. A motor spins a drum whose ports chop the air, so its note is the motor's speed: it growls up from
 * nothing, quickly at first and then ever more slowly, holds its note, and when the switch is let go it runs down on
 * its bearings for seconds, sinking as it goes. It is far louder fast than slow; its tone is a puff of air with every
 * harmonic in it, coloured by the horn as each harmonic climbs through the horn's own notes (the "wah" of a siren
 * winding up); air rushes through the ports; and the hills give it back late, at the note it had then, which is the
 * howl a siren has out of doors. Before, it was a square wave that reached its note in a second at one level and
 * was gone in 3.4 s, cranked twice: a toy.
 */
function siren(sr: number, r: Rng): Buf {
  const n = Math.ceil(SIREN_S * sr);
  const top = between(r, 425, 455);
  const upTau = between(r, 0.8, 1.0);
  const off = between(r, 4.6, 5.0);
  const downTau = between(r, 2.0, 2.3);
  const atOff = 1 - Math.exp(-off / upTau);
  const wow = wander(n, sr, 1.3, r);
  const air = white(n, r);
  filter(air, sr, 'bp', 1700, 0.6);
  const horn = (f: number) => 0.7 + Math.exp(-(((f - 1250) / 520) ** 2)) + 0.5 * Math.exp(-(((f - 2700) / 800) ** 2));
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    // The rotor's speed as a share of its full speed, and the note with it (the mains and the load are never steady).
    const s = t < off ? 1 - Math.exp(-t / upTau) : atOff * Math.exp(-(t - off) / downTau);
    const f = top * s * (1 + 0.004 * wow[i]! + 0.0025 * Math.sin(2 * Math.PI * 0.9 * t));
    ph += (2 * Math.PI * f) / sr;
    let tone = 0;
    for (let h = 1; h <= 10; h++) {
      const fh = f * h;
      if (fh > 0.45 * sr) break;
      tone += (horn(fh) / Math.pow(h, 1.8)) * Math.sin(h * ph + 0.7 * h);
    }
    const open = 0.5 + 0.5 * Math.cos(ph);
    out[i] = Math.pow(s, 2.2) * (0.55 * tone + 0.6 * air[i]! * Math.sqrt(s) * (0.3 + 0.7 * open)) * (1 - ease(t, SIREN_S - 0.4, SIREN_S));
  }
  // The valley: twice, later and duller each time.
  const far = out.slice();
  filter(far, sr, 'lp', 1800, 0.7);
  mixInto(out, far, between(r, 0.38, 0.5) * sr, 0.3);
  filter(far, sr, 'lp', 1100, 0.7);
  mixInto(out, far, between(r, 0.85, 1.1) * sr, 0.17);
  filter(out, sr, 'hp', 70, 0.7);
  filter(out, sr, 'lp', 5200, 0.7);
  return out;
}

/** A practice missile leaving its rail: the bang, the motor's tearing roar climbing away, the echo. */
function samLaunch(sr: number, r: Rng): Buf {
  const dur = 3.4;
  const out = report(sr, r, dur, 0.4, [1.6]);
  const n = out.length;
  const roar = jetNoise(sr, r, dur, (k) => ease(k, 0.02, 0.08) * Math.pow(1 - k, 1.4), () => 0, () => 1, (k) => 3500 - 2800 * k);
  mixInto(out, roar, 0, 0.7);
  return out.subarray(0, n) as Buf;
}

/** A missile going by close: a rip of air whose pitch falls as it passes. */
function samPass(sr: number, r: Rng): Buf {
  const dur = 0.9;
  const out = buf(sr, dur);
  const w = white(out.length, r);
  const mid = between(r, 0.3, 0.4);
  filter(w, sr, 'bp', (t) => 1800 * (t < mid * dur ? 1.4 : 0.6), 1.5);
  for (let i = 0; i < w.length; i++) {
    const k = i / w.length;
    w[i] = w[i]! * Math.exp(-Math.abs(k - mid) * 9);
  }
  mixInto(out, w, 0, 1);
  return flange(out, sr, (k) => 0.4 + 6 * Math.abs(k - mid), 0.6);
}

// ------------------------------------------------------------------ whistles and horns

/** A steam whistle: steam through a bell-mouthed pipe, with the wheeze as it opens and the slurp as it shuts. */
function steamWhistle(sr: number, r: Rng, blasts: [number, number][], dur: number): Buf {
  const out = buf(sr, dur);
  const f = between(r, 300, 340);
  for (const [at, len] of blasts) {
    const v = voice(
      sr,
      {
        dur: len,
        f0: (k) => f * (0.94 + 0.06 * ease(k, 0, 0.12)) * (1 - 0.05 * ease(k, 0.9, 1)),
        amp: (k) => ease(k, 0, 0.08) * (1 - ease(k, 0.88, 1)),
        tilt: () => 7,
        formants: (): Formant[] => [[f * 2, 200, 1], [f * 3, 250, 0.8], [f * 5, 400, 0.4], [1900, 800, 0.3]],
        breath: (k) => 0.35 + 0.4 * (1 - ease(k, 0, 0.2)),
        jitter: 0.003,
        shimmer: 0.02,
      },
      r,
    );
    mixInto(out, v, at * sr, 1);
  }
  return out;
}

/** A car's electric horn: a vibrating diaphragm, buzzy, through its trumpet; two parps. */
function carHorn(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.7);
  const f = between(r, 380, 440);
  for (const at of [0, between(r, 0.28, 0.34)]) {
    const v = voice(sr, { dur: between(r, 0.16, 0.22), f0: (k) => f * (1 - 0.03 * ease(k, 0.8, 1)), amp: (k) => ease(k, 0, 0.1) * (1 - ease(k, 0.85, 1)), tilt: () => 3, formants: (): Formant[] => [[1250, 300, 1], [2500, 500, 0.6], [3600, 700, 0.3]], breath: () => 0.02, jitter: 0.004, shimmer: 0.03 }, r);
    mixInto(out, saturate(v, 2), at * sr, 1);
  }
  return out;
}

/** A diesel unit's two-tone horn: two reed horns, one after the other. */
function trainHorn(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.5);
  const hi = between(r, 480, 520);
  const lo = hi * 0.8;
  for (const [at, f] of [[0, hi], [between(r, 0.55, 0.65), lo]] as const) {
    const v = voice(sr, { dur: between(r, 0.5, 0.65), f0: () => f, amp: (k) => ease(k, 0, 0.08) * (1 - ease(k, 0.85, 1)), tilt: () => 4, formants: (): Formant[] => [[f * 2, 300, 1], [f * 4, 400, 0.6], [2600, 700, 0.3]], breath: () => 0.03, jitter: 0.002 }, r);
    mixInto(out, saturate(v, 1.5), at * sr, 1);
  }
  return out;
}

/** A fog signal a long way off: a low diaphone's moan, its grunt at the end. */
function fogSignal(sr: number, r: Rng): Buf {
  const out = buf(sr, 3.0);
  const f = between(r, 92, 102);
  const v = voice(sr, { dur: 2.4, f0: (k) => f * (1 - 0.15 * ease(k, 0.85, 1)), amp: (k) => ease(k, 0, 0.2) * (1 - ease(k, 0.88, 1)), tilt: () => 5, formants: (): Formant[] => [[f * 3, 80, 1], [f * 5, 120, 0.5], [600, 200, 0.3]], breath: () => 0.05, jitter: 0.002 }, r);
  mixInto(out, v, 0, 1);
  return soften(out, sr, 900);
}

/** The last ferry: her bell twice, then one long blast. */
function ferrySignal(sr: number, r: Rng): Buf {
  const out = buf(sr, 3.4);
  const fb = between(r, 1000, 1100);
  bell(out, sr, r, 0, fb, 0.5, 0.6, true);
  bell(out, sr, r, 0.35, fb, 0.5, 0.6, true);
  const f = between(r, 210, 230);
  const v = voice(sr, { dur: 2.3, f0: () => f, amp: (k) => ease(k, 0, 0.06) * (1 - ease(k, 0.85, 1)), tilt: () => 5, formants: (): Formant[] => [[f * 2, 200, 1], [f * 4, 300, 0.6], [1500, 500, 0.3]], breath: () => 0.04, jitter: 0.002 }, r);
  mixInto(out, saturate(v, 1.4), 0.9 * sr, 0.7);
  return out;
}

// ------------------------------------------------------------------ railway

/** Carriage doors slammed along the train, one after another: the door's weight, the latch, the glass rattling. */
function doorsSlam(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.3);
  let t = 0;
  for (let i = 0; i < 3; i++) {
    mixInto(out, thump(sr, r, between(r, 120, 170), 0.04), t * sr, 5 * (1 - 0.2 * i));
    mixInto(out, knock(sr, 0.3, TIMBER, 1, r), t * sr, 0.8);
    mixInto(out, knock(sr, 0.1, LINK, 0.4, r), (t + 0.005) * sr, 0.3);
    grains(out, sr, r, t + 0.01, t + 0.08, 6, 2500, 6000, 0.04, 0.003);
    t += between(r, 0.25, 0.45);
  }
  return out;
}

/** Wheels over a rail joint: two bogies, a wheel and its pair each, diddly-dum. */
function railJoints(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.8);
  const RAIL: Material = { modes: [{ f: 320, tau: 0.03, amp: 1 }, { f: 780, tau: 0.02, amp: 0.6 }, { f: 1650, tau: 0.012, amp: 0.4 }], grit: 0.1, hard: 0.85 };
  const gap = between(r, 0.07, 0.09);
  const second = between(r, 0.48, 0.56);
  for (const t of [0, gap, second, second + gap]) {
    mixInto(out, thump(sr, r, 140, 0.03, 0.2), t * sr, 2.5);
    mixInto(out, knock(sr, 0.2, RAIL, 1, r), t * sr, 0.8);
  }
  return out;
}

/** (goods) Buffers running up down a rake of loose wagons: a heavy clank, then the next and the next, each less. */
function buffersClank(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.7);
  const BUFFER: Material = { modes: [{ f: 205, tau: 0.12, amp: 1 }, { f: 470, tau: 0.1, amp: 0.8 }, { f: 1130, tau: 0.06, amp: 0.5 }, { f: 2350, tau: 0.03, amp: 0.3 }], grit: 0.15, hard: 0.9 };
  let t = 0;
  for (let i = 0; i < 5; i++) {
    const g = 1 - 0.16 * i;
    mixInto(out, thump(sr, r, between(r, 75, 95), 0.07), t * sr, 4 * g);
    mixInto(out, knock(sr, 0.45, BUFFER, 1, r), t * sr, g);
    // The coupling's links falling back.
    mixInto(out, knock(sr, 0.1, LINK, 0.4, r), (t + between(r, 0.05, 0.09)) * sr, 0.25 * g);
    t += between(r, 0.17, 0.27);
  }
  return out;
}

/** (goods) A wagon's side brake dropped and pinned: the lever's weight in its guide, then two teeth of the rack. */
function wagonBrake(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.9);
  const LEVER: Material = { modes: [{ f: 620, tau: 0.09, amp: 1 }, { f: 1480, tau: 0.06, amp: 0.7 }, { f: 2900, tau: 0.03, amp: 0.4 }], grit: 0.15, hard: 0.95 };
  mixInto(out, thump(sr, r, 130, 0.04), 0, 2);
  mixInto(out, knock(sr, 0.4, LEVER, 1, r), 0, 0.9);
  const a = between(r, 0.26, 0.32);
  for (const t of [a, a + between(r, 0.14, 0.18)]) mixInto(out, knock(sr, 0.14, LINK, 0.8, r), t * sr, 0.55);
  return out;
}

/** Brakes coming on: the blocks' squeal, then the hiss of air let out. */
function trainBrakes(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.0);
  const f = between(r, 2600, 3000);
  const sq = voice(sr, { dur: 1.3, f0: (k) => f * (1 - 0.08 * k) * (1 + 0.01 * Math.sin(k * 40)), amp: (k) => ease(k, 0, 0.3) * (1 - ease(k, 0.7, 1)), tilt: () => 14, formants: (): Formant[] => [[f, 600, 1]], breath: () => 0.1, jitter: 0.01, shimmer: 0.2 }, r);
  mixInto(out, sq, 0, 0.4);
  const air = white(Math.ceil(1.0 * sr), r);
  filter(air, sr, 'hp', 2500, 0.7);
  shape(air, sr, 0.02, 0.35, 0.15);
  mixInto(out, air, 0.75 * sr, 0.35);
  return out;
}

/** A station's handbell, rung three times. */
function stationBell(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.0);
  const f = between(r, 860, 940);
  for (const at of [0, between(r, 0.4, 0.5), between(r, 0.85, 0.95)]) bell(out, sr, r, at, f * near(r, 1, 0.005), 0.6, 1, true);
  return out;
}

/** A platform barrow trundled on iron wheels over the slabs. */
function trolley(sr: number, r: Rng): Buf {
  const dur = 2.5;
  const out = buf(sr, dur);
  const rumble = brown(out.length, r);
  filter(rumble, sr, 'bp', 300, 0.8);
  const wan = wander(out.length, sr, 6, r);
  for (let i = 0; i < out.length; i++) rumble[i] = rumble[i]! * (0.7 + 0.3 * wan[i]!) * ease(i / out.length, 0, 0.15) * (1 - ease(i / out.length, 0.8, 1));
  mixInto(out, rumble, 0, 1);
  for (let t = between(r, 0.1, 0.3); t < dur - 0.3; t += between(r, 0.25, 0.45)) mixInto(out, knock(sr, 0.1, MATERIAL['stone']!, 0.5, r), t * sr, 0.4);
  grains(out, sr, r, 0.2, dur - 0.3, 25, 1500, 5000, 0.04, 0.004);
  return out;
}

// ------------------------------------------------------------------ the harbour's things

/**
 * A halyard slapping a mast: rope on a hollow wooden spar, and now and then a shackle's dull tick with it.
 * (the lead, O-80) Two takes in three had the shackle ringing at twice its length: among moorings that was a bell
 * every two seconds, and the owner heard "bells constantly dominating". Boats of 1967 have wooden masts and rope.
 */
function halyard(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.35);
  const kind = r();
  mixInto(out, knock(sr, 0.3, { ...MAST, modes: MAST.modes.map((m) => ({ ...m, f: m.f * between(r, 0.8, 1.25) })) }, 1, r), 0, 1);
  if (kind > 0.85) mixInto(out, knock(sr, 0.12, { ...LINK, modes: LINK.modes.map((m) => ({ ...m, f: m.f * between(r, 0.85, 1.2), tau: m.tau * 0.5 })) }, 0.5, r), between(r, 0, 0.02) * sr, 0.25);
  // The wire's own short buzz against the mast.
  grains(out, sr, r, 0.005, 0.05, 4, 1500, 4000, 0.06, 0.004);
  return out;
}

/** Timber or a hull creaking: stick and slip through the wood's modes, slow then quick. */
function creak(sr: number, r: Rng): Buf {
  const out = stickSlip(sr, r, between(r, 0.45, 0.7), between(r, 25, 45), between(r, 60, 110), TIMBER.modes.map((m) => ({ ...m, tau: m.tau * 0.6 })));
  return mixInto(buf(sr, 0.8), filter(out, sr, 'hp', 100, 0.7), 0, 1);
}

/** A rope under load on a bollard: a tighter, higher creak. */
function ropeCreak(sr: number, r: Rng): Buf {
  const out = stickSlip(sr, r, between(r, 0.3, 0.5), between(r, 60, 90), between(r, 120, 180), [{ f: between(r, 700, 900), tau: 0.01, amp: 1 }, { f: 1700, tau: 0.008, amp: 0.6 }, { f: 2900, tau: 0.005, amp: 0.3 }]);
  return mixInto(buf(sr, 0.6), out, 0, 1);
}

/** A hammer on a boat on the hard, some way off: a mallet on timber. */
function tap(sr: number, r: Rng): Buf {
  const out = knock(sr, 0.2, { ...TIMBER, hard: 0.8, modes: TIMBER.modes.map((m) => ({ ...m, f: m.f * between(r, 1.5, 2.5) })) }, 1, r);
  return soften(out, sr, 3500);
}

/** A caulking mallet at work in the yard: a few blows, a pause. */
function yardHammer(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.0);
  const n = 3 + Math.floor(r() * 4);
  let t = 0;
  for (let i = 0; i < n; i++) {
    mixInto(out, knock(sr, 0.25, { ...TIMBER, hard: 0.85, modes: TIMBER.modes.map((m) => ({ ...m, f: m.f * 2.2 })) }, 1, r), t * sr, 1);
    t += between(r, 0.3, 0.4);
  }
  return soften(out, sr, 4000);
}

/** A hand saw: strokes of noise through the blade's ring, back and forth. */
function yardSaw(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.4);
  let t = 0;
  while (t < 2.0) {
    const d = between(r, 0.3, 0.42);
    const s = white(Math.ceil(d * sr), r);
    filter(s, sr, 'bp', between(r, 1800, 2600), 2);
    for (let i = 0; i < s.length; i++) s[i] = s[i]! * Math.sin((Math.PI * i) / s.length) * (0.6 + 0.4 * Math.sin(i * 0.05));
    mixInto(out, s, t * sr, between(r, 0.6, 1));
    t += d + between(r, 0.02, 0.06);
  }
  return out;
}

/** A plate dropped on the yard's stack: a clang that rings. */
function clank(sr: number, r: Rng): Buf {
  const out = knock(sr, 1.2, { ...PLATE, modes: PLATE.modes.map((m) => ({ ...m, f: m.f * between(r, 0.8, 1.2) })) }, 1, r);
  mixInto(out, thump(sr, r, 150, 0.05), 0, 2);
  return out;
}

/** A door shut across the street. */
function doorFar(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.6);
  mixInto(out, thump(sr, r, 140, 0.04), 0, 3);
  mixInto(out, knock(sr, 0.3, TIMBER, 1, r), 0, 0.6);
  mixInto(out, knock(sr, 0.05, LINK, 0.3, r), 0.01 * sr, 0.2);
  return soften(out, sr, 2500);
}

/** A cart on iron tyres over setts, a few streets off. */
function cartFar(sr: number, r: Rng): Buf {
  const out = trolley(sr, r);
  return soften(out, sr, 1500);
}

/** A car of the time passing in the next street: its engine and tyres, up and away. */
function carFar(sr: number, r: Rng): Buf {
  const dur = 3.0;
  const rpm = between(r, 30, 45);
  const e = engine(sr, r, dur, (k) => rpm * (1 + 0.15 * k), between(r, 90, 130), 4);
  const tyres = pink(e.length, r);
  filter(tyres, sr, 'bp', 700, 0.7);
  filter(e, sr, 'hp', 110, 0.7);
  mixInto(e, tyres, 0, 1.2);
  for (let i = 0; i < e.length; i++) {
    const k = i / e.length;
    e[i] = e[i]! * Math.exp(-((k - 0.5) ** 2) / 0.05);
  }
  return soften(e, sr, 1800);
}

// ------------------------------------------------------------------ File 4: S-197

/** A crate set down on steel: its weight, the deck ringing. */
function crateLand(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.6);
  mixInto(out, thump(sr, r, 130, 0.06), 0, 5);
  mixInto(out, knock(sr, 0.5, TIMBER, 1, r), 0, 0.7);
  mixInto(out, knock(sr, 0.55, { ...MATERIAL['steel']!, hard: 0.5 }, 0.6, r), 0, 0.6);
  return out;
}

/** A hand winch: its pawl clicking over the ratchet. */
function winch(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.9);
  let t = 0;
  const gap = between(r, 0.09, 0.12);
  while (t < 0.75) {
    mixInto(out, knock(sr, 0.06, LINK, 1, r), t * sr, between(r, 0.7, 1));
    t += gap * near(r, 1, 0.08);
  }
  return out;
}

/** A steel hatch swung shut: a deep clang, the hull answering. */
function hatch(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.5);
  mixInto(out, thump(sr, r, 110, 0.07), 0, 6);
  mixInto(out, knock(sr, 1.4, { ...PLATE, modes: PLATE.modes.map((m) => ({ ...m, f: m.f * between(r, 0.6, 0.75), tau: m.tau * 1.6 })) }, 1, r), 0, 1);
  return comb(out, sr, between(r, 55, 70), 0.5, 0.35);
}

/** A bilge pump some way aft: a few strokes of its piston and the water through it. */
function pump(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.8);
  for (const at of [0, between(r, 0.32, 0.4)]) {
    mixInto(out, thump(sr, r, 90, 0.08, 0.4), at * sr, 3);
    const gush = brown(Math.ceil(0.25 * sr), r);
    filter(gush, sr, 'bp', 400, 1);
    shape(gush, sr, 0.04, 0.06);
    mixInto(out, gush, (at + 0.05) * sr, 0.6);
  }
  return out;
}

// ------------------------------------------------------------------ File 5 and 6

/** Chains through the floating bridge's guides: links over the sheaves. */
function chain(sr: number, r: Rng, dur = 0.8, gap = 0.14): Buf {
  const out = buf(sr, dur);
  let t = 0;
  while (t < dur - 0.15) {
    mixInto(out, knock(sr, 0.12, { ...LINK, modes: LINK.modes.map((m) => ({ ...m, f: m.f * between(r, 0.7, 1.1) })) }, 1, r), t * sr, between(r, 0.5, 1));
    t += gap * between(r, 0.6, 1.3);
  }
  return out;
}

/** The ferry's ramp coming down on the slip: a heavy grind, the thump, the ring. */
function ramp(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.9);
  mixInto(out, thump(sr, r, 90, 0.1, 0.6), 0, 6);
  mixInto(out, knock(sr, 0.8, PLATE, 0.8, r), 0, 0.6);
  grains(out, sr, r, 0, 0.3, 20, 800, 3000, 0.08, 0.006);
  return out;
}

/** The searchlight's arc striking: a relay's snap and the carbons' fizz. */
function arcStrike(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.4);
  mixInto(out, knock(sr, 0.08, LINK, 1, r), 0, 1);
  const fizz = white(out.length, r);
  filter(fizz, sr, 'hp', 2500, 0.7);
  // The arc's own hum: the supply's ripple, rough.
  for (let i = 0; i < fizz.length; i++) fizz[i] = fizz[i]! * (0.5 + 0.5 * Math.sign(Math.sin((2 * Math.PI * 100 * i) / sr)));
  shape(fizz, sr, 0.005, 0.12);
  mixInto(out, fizz, 0, 0.3);
  return out;
}

/** (mixdown) Caught in the light: the big contactor thrown over, the arc's fizz and the supply's growl swelling as the beam finds her. */
function caught(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.7);
  const box: Material = { modes: [{ f: near(r, 165, 0.05), tau: 0.05, amp: 1 }, { f: near(r, 395, 0.05), tau: 0.035, amp: 0.9 }, { f: 960, tau: 0.02, amp: 0.6 }, { f: 1650, tau: 0.01, amp: 0.3 }], grit: 0.1, hard: 0.7 };
  mixInto(out, knock(sr, 0.3, box, 1, r), 0, 1);
  mixInto(out, knock(sr, 0.2, box, 0.5, r), between(r, 0.045, 0.06) * sr, 0.6);
  const growl = voice(sr, { dur: 0.62, f0: (k) => 100 * (1 + 0.04 * k), amp: arc(0.12, 0.75), tilt: () => 4, formants: () => [[700, 300, 1], [1500, 500, 0.7]], breath: () => 0.15, jitter: 0.01 }, r);
  mixInto(out, growl, 0.02 * sr, 0.55);
  const fizz = white(Math.ceil(0.55 * sr), r);
  filter(fizz, sr, 'bp', 1900, 0.5);
  for (let i = 0; i < fizz.length; i++) fizz[i]! *= 0.55 + 0.45 * Math.sin((2 * Math.PI * 100 * i) / sr);
  shape(fizz, sr, 0.03, 0.2);
  mixInto(out, fizz, 0.02 * sr, 0.35);
  return out;
}

/** The searchlight lets go: the relay drops out and the hum dies. */
function lightLost(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.3);
  mixInto(out, knock(sr, 0.08, LINK, 0.8, r), 0, 1);
  const hum = brown(out.length, r);
  soften(hum, sr, 300);
  shape(hum, sr, 0.002, 0.08);
  mixInto(out, hum, 0, 1.5);
  return out;
}

/** The boom's bell, rung by the swell: a bell on a buoy, the clapper swinging once or twice. */
function bellBuoy(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.6);
  const f = between(r, 590, 650);
  bell(out, sr, r, 0, f, 1.1, 1);
  if (r() < 0.4) bell(out, sr, r, between(r, 0.4, 0.7), f, 1.1, 0.5);
  return out;
}

/** The boom coming up: chain over the drum, link after link. */
function boomChain(sr: number, r: Rng): Buf {
  return chain(sr, r, 1.4, 0.1);
}

/** A gust on its way: a rush that swells over a second and a half, rising. */
function gust(sr: number, r: Rng): Buf {
  const dur = 2.0;
  const out = brown(Math.ceil(dur * sr), r);
  filter(out, sr, 'bp', (t) => 250 + 600 * ease(t, 0, 1.3), 0.7);
  const wan = wander(out.length, sr, 3, r);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    out[i] = out[i]! * ease(t, 0, 1.2) * (1 - ease(t, 1.4, 2)) * (0.8 + 0.2 * wan[i]!);
  }
  const hi = white(out.length, r);
  filter(hi, sr, 'bp', (t) => 1500 + 1000 * ease(t, 0, 1.3), 1.5);
  shape(hi, sr, 1.1, 0.3, 0.1);
  mixInto(out, hi, 0, 0.06);
  return out;
}

/** The wind gets up another notch: a long rising howl round the corners. */
function galeRise(sr: number, r: Rng): Buf {
  const dur = 3.2;
  const b = brown(Math.ceil(dur * sr), r);
  filter(b, sr, 'bp', (t) => 280 + 700 * ease(t, 0, 2.6), 2.5);
  for (let i = 0; i < b.length; i++) {
    const t = i / sr;
    b[i] = b[i]! * ease(t, 0, 1.5) * (1 - ease(t, 2.6, 3.2));
  }
  return b;
}

/** The tank's track: a squeal of steel on steel as it turns. */
function trackSqueal(sr: number, r: Rng): Buf {
  const f = between(r, 1100, 1600);
  return voice(sr, { dur: between(r, 0.35, 0.55), f0: (k) => f * (1 + 0.1 * Math.sin(k * 12)), amp: arc(0.15, 0.4), tilt: () => 10, formants: (): Formant[] => [[f * 2, 500, 1], [f * 3, 700, 0.4]], breath: () => 0.2, jitter: 0.03, shimmer: 0.3 }, r);
}

/** A spoon on a paint tin, in Morse: long, short, long, short (a long one is left to ring; a short one is damped). */
function morseTin(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.3);
  const t0 = near(r, 1, 0.05);
  for (const [at, long] of [[0, true], [0.36, false], [0.54, true], [0.9, false]] as const) {
    const m: Material = { ...TIN, modes: TIN.modes.map((x) => ({ ...x, tau: x.tau * (long ? 1 : 0.25) })) };
    mixInto(out, knock(sr, 0.35, m, 1, r), at * t0 * sr, 1);
  }
  return out;
}

export const MACHINE_FX: Record<string, FxDef> = {
  car_horn: { len: 0.7, takes: 4, loud: -16, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => carHorn(sr, r) },
  jet_wash: { len: 1.2, takes: 3, sr: 22050, loud: -14, spread: { rate: 0.05, gain: 1 }, make: (sr, r) => buffet(sr, r, 0, 450) },
  prop_wash: { len: 1.2, takes: 3, sr: 22050, loud: -15, spread: { rate: 0.05, gain: 1 }, make: (sr, r) => buffet(sr, r, 26, 380) }, // handoff: (floats)
  heli_wash: { len: 1.2, takes: 3, sr: 22050, loud: -15, spread: { rate: 0.05, gain: 1 }, make: (sr, r) => buffet(sr, r, 12, 300) },
  jet_strike: { len: 2.2, takes: 4, loud: -15, hold: 6, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => jetStrike(sr, r) },
  tank_turret: { len: 1.5, takes: 3, loud: -20, spread: { rate: 0.04, gain: 1 }, make: (sr, r) => tankTurret(sr, r) },
  tank_gun: { len: 2.8, takes: 4, sr: 22050, loud: -13, hold: 10, spread: { rate: 0.04, gain: 1 }, make: tankGun },
  torpedo_away: { len: 3.2, takes: 3, sr: 22050, loud: -17, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => torpedoAway(sr, r) },
  lighter_burst: { len: 6.5, takes: 3, sr: 22050, loud: -10, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => lighterBurst(sr, r) },
  chalk_puff: { len: 0.8, takes: 4, loud: -16, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => chalkPuff(sr, r) },
  sam_siren: { len: SIREN_S, takes: 3, sr: 22050, loud: -16, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => siren(sr, r) },
  sam_klaxon: { len: KLAXON_S, takes: 3, sr: 22050, loud: -16, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => standTo(sr, r) },
  sam_traverse: { len: 1.5, takes: 3, sr: 22050, loud: -22, spread: { rate: 0.04, gain: 1 }, make: (sr, r) => traverse(sr, r) },
  sam_launch: { len: 3.4, takes: 4, sr: 22050, loud: -14, hold: 9, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => samLaunch(sr, r) },
  sam_pass: { sr: 32000, len: 0.9, takes: 4, loud: -15, hold: 6, spread: { rate: 0.05, gain: 1 }, make: (sr, r) => samPass(sr, r) },
  steamer_astern: { len: 2.4, takes: 3, sr: 22050, loud: -16, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => steamWhistle(sr, r, [[0, 0.5], [0.75, 0.5], [1.5, 0.5]], 2.4) },
  steamer_whistle: { len: 2.8, takes: 3, sr: 22050, loud: -16, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => steamWhistle(sr, r, [[0, 2.5]], 2.8) },
  train_horn: { len: 1.5, takes: 3, loud: -15, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => trainHorn(sr, r) },
  fog_signal: { len: 3.0, takes: 3, sr: 16000, loud: -22, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => fogSignal(sr, r) },
  ferry_signal: { len: 3.4, takes: 3, sr: 22050, loud: -16, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => ferrySignal(sr, r) },
  doors_slam: { len: 1.3, takes: 4, loud: -16, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => doorsSlam(sr, r) },
  rail_joints: { len: 0.8, takes: 5, loud: -18, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => railJoints(sr, r) },
  buffers_clank: { len: 1.7, takes: 5, loud: -17, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => buffersClank(sr, r) },
  wagon_brake: { len: 0.9, takes: 4, loud: -21, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => wagonBrake(sr, r) },
  train_brakes: { sr: 22050, len: 2.0, takes: 3, loud: -20, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => trainBrakes(sr, r) },
  station_bell: { sr: 22050, len: 2.0, takes: 3, loud: -18, spread: { rate: 0.01, gain: 1 }, make: (sr, r) => stationBell(sr, r) },
  trolley: { len: 2.5, takes: 3, sr: 22050, loud: -26, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => trolley(sr, r) },
  halyard: { sr: 32000, len: 0.35, takes: 10, loud: -24, spread: { rate: 0.12, gain: 3, bright: 0.3 }, make: (sr, r) => halyard(sr, r) },
  creak: { len: 0.8, takes: 6, sr: 22050, loud: -24, spread: { rate: 0.1, gain: 2 }, make: (sr, r) => creak(sr, r) },
  rope_creak: { len: 0.6, takes: 8, sr: 22050, loud: -26, spread: { rate: 0.1, gain: 2 }, make: (sr, r) => ropeCreak(sr, r) },
  tap: { sr: 32000, len: 0.2, takes: 8, loud: -24, spread: { rate: 0.06, gain: 2 }, make: (sr, r) => tap(sr, r) },
  yard_hammer: { len: 2.0, takes: 4, sr: 22050, loud: -24, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => yardHammer(sr, r) },
  yard_saw: { len: 2.4, takes: 3, sr: 22050, loud: -28, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => yardSaw(sr, r) },
  clank: { len: 1.2, takes: 4, sr: 22050, loud: -22, spread: { rate: 0.08, gain: 2 }, make: (sr, r) => clank(sr, r) },
  door_far: { len: 0.6, takes: 5, sr: 22050, loud: -28, spread: { rate: 0.08, gain: 2 }, make: (sr, r) => doorFar(sr, r) },
  cart_far: { len: 2.5, takes: 6, sr: 16000, loud: -30, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => cartFar(sr, r) },
  car_far: { len: 3.0, takes: 6, sr: 16000, loud: -28, spread: { rate: 0.06, gain: 2 }, make: (sr, r) => carFar(sr, r) },
  crate_land: { len: 0.6, takes: 4, loud: -16, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => crateLand(sr, r) },
  winch: { sr: 32000, len: 0.9, takes: 4, loud: -20, spread: { rate: 0.04, gain: 1.5 }, make: (sr, r) => winch(sr, r) },
  hatch: { len: 1.5, takes: 3, loud: -14, spread: { rate: 0.04, gain: 1 }, make: (sr, r) => hatch(sr, r) },
  pump: { len: 0.8, takes: 4, sr: 22050, loud: -24, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => pump(sr, r) },
  chain: { sr: 32000, len: 0.8, takes: 4, loud: -20, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => chain(sr, r) },
  ramp: { len: 0.9, takes: 3, loud: -16, spread: { rate: 0.05, gain: 1 }, make: (sr, r) => ramp(sr, r) },
  light_on: { sr: 32000, len: 0.4, takes: 3, loud: -20, spread: { rate: 0.04, gain: 1 }, make: (sr, r) => arcStrike(sr, r) },
  spotted: { sr: 32000, len: 0.7, takes: 4, loud: -16, hold: 10, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => caught(sr, r) },
  light_lost: { len: 0.3, takes: 3, loud: -20, spread: { rate: 0.04, gain: 1 }, make: (sr, r) => lightLost(sr, r) },
  bell_buoy: { sr: 16000, len: 1.6, takes: 4, loud: -20, spread: { rate: 0.02, gain: 2 }, make: (sr, r) => bellBuoy(sr, r) },
  boom_chain: { sr: 22050, len: 1.4, takes: 4, loud: -18, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => boomChain(sr, r) },
  gust: { len: 2.0, takes: 4, sr: 16000, loud: -24, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => gust(sr, r) },
  gale_rise: { len: 3.2, takes: 3, sr: 16000, loud: -20, spread: { rate: 0.04, gain: 1 }, make: (sr, r) => galeRise(sr, r) },
  track_squeal: { len: 0.55, takes: 4, loud: -24, spread: { rate: 0.08, gain: 2 }, make: (sr, r) => trackSqueal(sr, r) },
  morse_tin: { sr: 32000, len: 1.3, takes: 3, loud: -18, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => morseTin(sr, r) },
};
