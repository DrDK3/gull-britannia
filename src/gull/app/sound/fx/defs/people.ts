/**
 * People: a voice is a pulse train with jitter through a throat's formants, with breath (voice.ts), so that "Oi",
 * "Shoo" and a gasp are people and not instruments. Wordless (D152). Men, women and children by the throat's size;
 * a shout lifts the first formant and the voice. Boots, kicks and the tea are things struck and things poured.
 */
import type { FxDef } from '../bake';
import { Reson, brown, buf, filter, mixInto, normalise, shape, soften, white, type Buf } from '../dsp';
import { MATERIAL, bubbles, grains, knock, whoosh, type Material } from '../physical';
import { between, near, pick, type Rng } from '../rng';
import { VOWEL, arc, between as join, breathe, ease, throat, voice } from '../voice';

/** Who is speaking: a man, a woman or a child, as a throat size and a pitch. */
interface Speaker {
  k: number;
  f0: number;
}
const man = (r: Rng): Speaker => ({ k: near(r, 1, 0.05), f0: between(r, 105, 140) });
const woman = (r: Rng): Speaker => ({ k: near(r, 1.17, 0.04), f0: between(r, 190, 240) });
const child = (r: Rng): Speaker => ({ k: near(r, 1.32, 0.04), f0: between(r, 270, 330) });
const anyone = (r: Rng): Speaker => (r() < 0.55 ? man(r) : r() < 0.8 ? woman(r) : child(r));

/** A sibilant: noise high in the mouth ("sh", "s"). */
function hush(sr: number, r: Rng, dur: number, f: number, amp = 1): Buf {
  return breathe(sr, dur, arc(0.2, 0.3), () => [[f, f * 0.5, 1], [f * 1.6, f * 0.6, 0.6]], r).map((x) => x * amp) as Buf;
}

/** "Oi": a shout from below, the voice strained up and falling. */
function oi(sr: number, r: Rng): Buf {
  const s = r() < 0.8 ? man(r) : woman(r);
  const dur = between(r, 0.32, 0.42);
  const top = s.f0 * between(r, 1.8, 2.1);
  return voice(
    sr,
    {
      dur,
      f0: (k) => s.f0 * 1.4 + (top - s.f0 * 1.4) * ease(k, 0, 0.25) - (top - s.f0 * 1.5) * ease(k, 0.45, 1) * 0.6,
      amp: arc(0.06, 0.35),
      tilt: (k) => 6 - 2 * Math.sin(Math.PI * k),
      formants: (k) => join(throat(VOWEL['o']!, s.k, 1), throat(VOWEL['I']!, s.k, 0.8), ease(k, 0.35, 0.8)),
      breath: () => 0.08,
      jitter: 0.012,
      shimmer: 0.08,
      sub: (k) => 0.15 * ease(k, 0.15, 0.3) * (1 - ease(k, 0.4, 0.6)),
    },
    r,
  );
}

/** "Shoo": the "sh" and a falling "oo", flapped at the gull. */
function shoo(sr: number, r: Rng): Buf {
  const s = anyone(r);
  const out = buf(sr, 0.6);
  const sh = between(r, 0.12, 0.18);
  mixInto(out, hush(sr, r, sh + 0.03, between(r, 2600, 3200)), 0, 0.5);
  const vd = between(r, 0.25, 0.38);
  const v = voice(
    sr,
    {
      dur: vd,
      f0: (k) => s.f0 * 1.5 * (1 - 0.3 * ease(k, 0.1, 1)),
      amp: arc(0.12, 0.5),
      tilt: () => 9,
      formants: () => throat(VOWEL['u']!, s.k, 0.6),
      breath: () => 0.15,
      jitter: 0.01,
      shimmer: 0.06,
    },
    r,
  );
  mixInto(out, v, sh * sr, 1);
  return out;
}

/** "Huh?": a breath of "h" into an "uh" that goes up at the end. */
function huh(sr: number, r: Rng): Buf {
  const s = r() < 0.85 ? man(r) : woman(r);
  const out = buf(sr, 0.45);
  const h = between(r, 0.05, 0.08);
  mixInto(out, breathe(sr, h + 0.02, arc(0.3, 0.3), () => throat(VOWEL['uh']!, s.k), r), 0, 0.6);
  const d = between(r, 0.2, 0.3);
  const v = voice(sr, { dur: d, f0: (k) => s.f0 * (1 + 0.5 * ease(k, 0.3, 1)), amp: arc(0.15, 0.4), tilt: () => 10, formants: () => throat(VOWEL['uh']!, s.k), breath: () => 0.2, jitter: 0.01 }, r);
  mixInto(out, v, h * sr, 1);
  return out;
}

/** A gasp: a sharp breath in through an open mouth, a little voice caught at the end. */
function gasp(sr: number, r: Rng): Buf {
  const s = anyone(r);
  const out = buf(sr, 0.35);
  const d = between(r, 0.16, 0.24);
  mixInto(out, breathe(sr, d, (k) => ease(k, 0, 0.3) * (1 - ease(k, 0.7, 1)), (k) => throat(join(VOWEL['a']!, VOWEL['er']!, k), s.k), r), 0, 1);
  if (r() < 0.6) mixInto(out, voice(sr, { dur: 0.08, f0: () => s.f0 * 2, amp: arc(0.3, 0.5), tilt: () => 12, formants: () => throat(VOWEL['er']!, s.k), breath: () => 0.4 }, r), (d - 0.05) * sr, 0.25);
  return out;
}

/** A child running at a gull, delighted: "whoo-ooh". */
function whoop(sr: number, r: Rng): Buf {
  const s = child(r);
  const d = between(r, 0.4, 0.52);
  return voice(
    sr,
    {
      dur: d,
      f0: (k) => s.f0 * (1.2 + 0.9 * ease(k, 0.05, 0.45) - 0.5 * ease(k, 0.55, 1)),
      amp: arc(0.1, 0.3),
      tilt: () => 8,
      formants: (k) => throat(join(VOWEL['u']!, VOWEL['o']!, ease(k, 0.3, 0.6)), s.k, 0.7),
      breath: () => 0.1,
      jitter: 0.008,
      shimmer: 0.05,
    },
    r,
  );
}

/** A man's tell before he turns: clearing his throat, a creak and a rasp. */
function tell(sr: number, r: Rng): Buf {
  const s = man(r);
  const out = buf(sr, 0.45);
  const v = voice(sr, { dur: between(r, 0.18, 0.26), f0: (k) => s.f0 * 0.6 * (1 - 0.1 * k), amp: arc(0.2, 0.4), tilt: () => 8, formants: () => throat(VOWEL['er']!, s.k), breath: () => 0.35, jitter: 0.08, shimmer: 0.25, sub: () => 0.6 }, r);
  mixInto(out, breathe(sr, 0.1, arc(0.2, 0.5), () => [[1500, 900, 1], [3000, 1200, 0.5]], r), 0, 0.5);
  mixInto(out, v, 0.07 * sr, 1);
  return out;
}

/** Far-off talk: a few wordless syllables, rising and falling as speech does. */
export function talk(sr: number, r: Rng, len = 1.6, s: Speaker = anyone(r)): Buf {
  const out = buf(sr, len);
  const vowels = ['a', 'o', 'e', 'I', 'uh', 'er', 'ae', 'u', 'i'];
  let t = between(r, 0, 0.1);
  const words = 2 + Math.floor(r() * 5);
  let pitch = s.f0 * between(r, 1, 1.15);
  for (let w = 0; w < words && t < len - 0.3; w++) {
    const syl = 1 + Math.floor(r() * 3);
    for (let y = 0; y < syl && t < len - 0.2; y++) {
      const d = between(r, 0.09, 0.2);
      const a = pick(r, vowels);
      const b = pick(r, vowels);
      const p0 = pitch;
      const p1 = pitch * between(r, 0.85, 1.12);
      const v = voice(sr, { dur: d, f0: (k) => p0 + (p1 - p0) * k, amp: arc(0.2, 0.35), tilt: () => 11, formants: (k) => throat(join(VOWEL[a]!, VOWEL[b]!, k), s.k), breath: () => 0.08, jitter: 0.01 }, r);
      mixInto(out, v, t * sr, between(r, 0.6, 1));
      // A consonant's burst between syllables, now and then.
      if (r() < 0.5) mixInto(out, breathe(sr, 0.03, arc(0.2, 0.6), () => [[between(r, 2000, 4500), 1500, 1]], r), (t + d) * sr, 0.25);
      t += d + between(r, 0.01, 0.05);
      pitch = p1;
    }
    t += between(r, 0.06, 0.2);
    pitch *= between(r, 0.92, 1.03);
  }
  return out;
}

/** Talk heard across a street or a harbour: duller and thinner. */
function farTalk(sr: number, r: Rng): Buf {
  // (habitat) The air dulls it for its distance (mix.ts airAt): it was cut at 2.2 kHz here as well, twice over.
  const t = talk(sr, r, between(r, 0.7, 2.0));
  soften(t, sr, 6500);
  return filter(t, sr, 'hp', 250, 0.7);
}

/** A soldier's call across the yard: two syllables, loud and flat. */
function shoutFar(sr: number, r: Rng): Buf {
  const s = man(r);
  const out = buf(sr, 1.0);
  let t = 0;
  for (let i = 0; i < 2; i++) {
    const d = between(r, 0.18, 0.3) * (i ? 1.3 : 1);
    const v = voice(sr, { dur: d, f0: (k) => s.f0 * 1.7 * (1 - (i ? 0.2 : 0) * k), amp: arc(0.08, 0.3), tilt: () => 6, formants: () => throat(VOWEL[i ? 'a' : 'o']!, s.k, 1), breath: () => 0.06, jitter: 0.012 }, r);
    mixInto(out, v, t * sr, 1);
    t += d + between(r, 0.03, 0.06);
  }
  soften(out, sr, 2500);
  return out;
}

/** A wireless set muttering in a guard post: speech through a small loudspeaker, with the band's crackle. */
function wireless(sr: number, r: Rng): Buf {
  const out = talk(sr, r, 3.0, man(r));
  filter(out, sr, 'hp', 450, 0.8);
  filter(out, sr, 'lp', 2600, 1.2);
  const hiss = white(out.length, r);
  filter(hiss, sr, 'bp', 1500, 0.6);
  mixInto(out, hiss, 0, 0.012);
  grains(out, sr, r, 0, 3, 20, 2000, 6000, 0.05, 0.0012);
  return out;
}

/** A pea whistle: the jet of breath over the edge, warbled by the pea rattling in the chamber. */
export function peaWhistle(sr: number, r: Rng, dur: number, f: number, warble = 1): Buf {
  const n = Math.ceil(dur * sr);
  const out = new Float32Array(n);
  let ph = 0;
  let peaPh = 0;
  let peaRate = between(r, 22, 30);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    if ((i & 255) === 0) peaRate += (between(r, 20, 34) - peaRate) * 0.3;
    peaPh += (2 * Math.PI * peaRate) / sr;
    const pea = Math.sin(peaPh) + 0.3 * Math.sin(2.3 * peaPh);
    const ff = f * (1 + 0.035 * warble * pea);
    ph += (2 * Math.PI * ff) / sr;
    const env = Math.min(1, t / 0.015) * Math.min(1, (dur - t) / 0.04);
    const am = 1 - 0.35 * warble * (0.5 + 0.5 * pea);
    out[i] = (Math.sin(ph) + 0.12 * Math.sin(2 * ph)) * env * am;
  }
  const breath = white(n, r);
  filter(breath, sr, 'bp', f, 2);
  shape(breath, sr, 0.01, dur * 0.6);
  mixInto(out, breath, 0, 0.15);
  return out;
}

/** A sentry's whistle: one blast, sometimes two. */
function whistle(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.9);
  const f = between(r, 2550, 2900);
  if (r() < 0.65) mixInto(out, peaWhistle(sr, r, between(r, 0.5, 0.75), f), 0, 1);
  else {
    mixInto(out, peaWhistle(sr, r, 0.2, f), 0, 1);
    mixInto(out, peaWhistle(sr, r, between(r, 0.35, 0.45), f), 0.3 * sr, 1);
  }
  return out;
}

/** A searcher's whistle, across the mud: two short blasts, the top taken off by the distance. */
function whistleFar(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.6);
  const f = between(r, 2350, 2600);
  mixInto(out, peaWhistle(sr, r, 0.2, f), 0, 1);
  mixInto(out, peaWhistle(sr, r, 0.18, f), between(r, 0.26, 0.32) * sr, 1);
  return soften(out, sr, 3000);
}

/** The guard's whistle on the platform: one long trilled blast. */
function guardWhistle(sr: number, r: Rng): Buf {
  return peaWhistle(sr, r, between(r, 0.9, 1.1), between(r, 2900, 3150), 1.4);
}

// ------------------------------------------------------------------ boots and bodies

/** A boot on stone: the heel, the nails in it scraping, the sole. */
function boot(sr: number, r: Rng, m: Material = MATERIAL['stone']!, nails = 1): Buf {
  // (mixdown) A man's weight on a heel, rolled on to the sole: it had been a click at 3 kHz with nobody in it.
  const out = buf(sr, 0.4);
  const f = between(r, 95, 135);
  const heel: Material = { modes: [{ f, tau: 0.02, amp: 1 }, { f: f * between(r, 2.3, 2.9), tau: 0.014, amp: 0.9 }, { f: between(r, 620, 820), tau: 0.008, amp: 0.6 }], grit: 0, hard: 0.5 };
  mixInto(out, normalise(knock(sr, 0.2, heel, 1, r), 0.5), 0, 1);
  mixInto(out, normalise(knock(sr, 0.35, { ...m, hard: 0.6, grit: 0, body: 0 }, 1, r, 0.12), 0.5), 0, m === MATERIAL['stone'] ? 0.5 : 0.8);
  if (nails) mixInto(out, whoosh(sr, 0.05, between(r, 2000, 2800), 1700, 0.8, 0.006, 0.9, r), 0.004 * sr, 0.35 * nails);
  const sole = between(r, 0.075, 0.115);
  mixInto(out, normalise(knock(sr, 0.12, { ...heel, hard: 0.3 }, 1, r), 0.5), sole * sr, between(r, 0.3, 0.5));
  mixInto(out, whoosh(sr, 0.07, between(r, 1300, 1800), 1000, 0.7, 0.02, 0.8, r), (sole - 0.01) * sr, 0.12);
  return out;
}

/** A boot stamped: harder, and the slap of the leather. */
function stomp(sr: number, r: Rng): Buf {
  const out = boot(sr, r, MATERIAL['stone']!, 0.5);
  const slap = white(Math.ceil(0.02 * sr), r);
  filter(slap, sr, 'bp', 1200, 0.8);
  shape(slap, sr, 0.001, 0.005);
  mixInto(out, slap, 0, 0.6);
  return out;
}

/** A shoe swung through the air at a gull (and missing), with the scuff of the other on the ground. */
function kick(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.35);
  const scuff = white(Math.ceil(0.06 * sr), r);
  filter(scuff, sr, 'bp', 2500, 0.8);
  shape(scuff, sr, 0.01, 0.02);
  mixInto(out, scuff, 0, 0.3);
  mixInto(out, whoosh(sr, between(r, 0.16, 0.22), between(r, 300, 400), between(r, 900, 1400), 0.9, 0.08, 0.2, r), 0.03 * sr, 1);
  return out;
}

/** Something thrown: the arm's effort and the thing whirling away. */
function thrown(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.5);
  const s = man(r);
  mixInto(out, voice(sr, { dur: 0.12, f0: () => s.f0 * 1.1, amp: arc(0.2, 0.5), tilt: () => 10, formants: () => throat(VOWEL['uh']!, s.k), breath: () => 0.5, jitter: 0.03 }, r), 0, 0.35);
  // A thing tumbling end over end: the swish comes and goes.
  const w = whoosh(sr, between(r, 0.3, 0.4), 500, 1800, 1, 0.1, 0.2, r);
  const spin = between(r, 9, 14);
  for (let i = 0; i < w.length; i++) w[i] = w[i]! * (0.55 + 0.45 * Math.sin((2 * Math.PI * spin * i) / sr));
  mixInto(out, w, 0.05 * sr, 1);
  return out;
}

/** A sea boot on a steel deck: rubber, so a dull thud, and the plate rings under it. */
function bootSteel(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.45);
  const low = brown(Math.ceil(0.08 * sr), r);
  soften(low, sr, 220);
  shape(low, sr, 0.003, 0.015);
  mixInto(out, low, 0, 1.6);
  mixInto(out, knock(sr, 0.42, { ...MATERIAL['steel']!, hard: 0.3 }, 0.8, r), 0, 1);
  return out;
}

/** Comrade Coco the dachshund: two (or three) short yaps. */
function bark(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.45);
  const n = r() < 0.7 ? 2 : 3;
  let t = 0;
  for (let i = 0; i < n; i++) {
    const d = between(r, 0.07, 0.1);
    const f = between(r, 560, 680);
    const v = voice(sr, { dur: d, f0: (k) => f * (1 + 0.25 * Math.sin(Math.PI * Math.min(1, k * 1.5))), amp: arc(0.08, 0.5), tilt: () => 5, formants: () => [[1100, 300, 1], [2400, 500, 0.7], [3800, 800, 0.3]], breath: () => 0.25, jitter: 0.03, shimmer: 0.15, sub: () => 0.3 }, r);
    mixInto(out, v, t * sr, 1);
    t += d + between(r, 0.08, 0.12);
  }
  return out;
}

/** A dog across the town. */
function dogFar(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.4);
  const n = 1 + Math.floor(r() * 3);
  const f = between(r, 280, 420);
  for (let i = 0; i < n; i++) {
    const v = voice(sr, { dur: between(r, 0.12, 0.18), f0: (k) => f * (1 + 0.3 * Math.sin(Math.PI * k)), amp: arc(0.1, 0.5), tilt: () => 6, formants: () => [[700, 250, 1], [1600, 400, 0.6]], breath: () => 0.2, jitter: 0.03, sub: () => 0.3 }, r);
    mixInto(out, v, (i * between(r, 0.3, 0.45)) * sr, 1);
  }
  return soften(out, sr, 1800);
}

// ------------------------------------------------------------------ tea

/** China: a cup's rim and a saucer's, struck. */
const CUP: Material = { modes: [{ f: 2180, tau: 0.12, amp: 1 }, { f: 3150, tau: 0.09, amp: 0.7 }, { f: 4900, tau: 0.06, amp: 0.4 }, { f: 1420, tau: 0.1, amp: 0.5 }, { f: 6100, tau: 0.04, amp: 0.25 }], grit: 0, hard: 0.95 };

/** A cup set down on its saucer, a spoon against it, and tea poured. */
function tea(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.0);
  const cup = { ...CUP, modes: CUP.modes.map((m) => ({ ...m, f: m.f * between(r, 0.92, 1.08) })) };
  mixInto(out, knock(sr, 0.5, cup, 1, r), 0, 1);
  mixInto(out, knock(sr, 0.3, cup, 0.5, r), between(r, 0.03, 0.05) * sr, 0.5);
  // Pouring: a thin stream into the cup, the bubbles rising in pitch as it fills (the air column shortens).
  const p0 = between(r, 0.25, 0.32);
  const pour = white(Math.ceil(0.6 * sr), r);
  const res = new Reson(sr, 600, 0.02);
  for (let i = 0; i < pour.length; i++) {
    if ((i & 63) === 0) res.set(600 + 900 * (i / pour.length), 0.02);
    pour[i] = res.tick(pour[i]!) * 12;
  }
  shape(pour, sr, 0.05, 0.15, 0.35);
  mixInto(out, pour, p0 * sr, 0.25);
  bubbles(out, sr, r, p0, p0 + 0.6, 25, 700, 2400, 0.05, 1);
  return out;
}

/** The urn at a garrison post on the boil, and a glass filled from its tap. */
function samovar(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.2);
  const rumble = brown(out.length, r);
  soften(rumble, sr, 300);
  shape(rumble, sr, 0.3, 1.0, 0.6);
  mixInto(out, rumble, 0, 0.5);
  bubbles(out, sr, r, 0, 2.0, 70, 300, 1500, 0.08, 1, 0.3);
  const glass: Material = { modes: [{ f: between(r, 2600, 3000), tau: 0.15, amp: 1 }, { f: 4300, tau: 0.08, amp: 0.5 }], grit: 0, hard: 1 };
  mixInto(out, knock(sr, 0.4, glass, 0.6, r), between(r, 0.3, 0.6) * sr, 0.5);
  return out;
}

/** A kettle coming to the whistle in the guard post. */
function kettle(sr: number, r: Rng): Buf {
  const dur = 2.6;
  const out = buf(sr, dur);
  const f = between(r, 1500, 1900);
  const n = out.length;
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const ff = f * (0.8 + 0.25 * ease(k, 0, 0.5)) * (1 + 0.01 * Math.sin(i * 0.0021));
    ph += (2 * Math.PI * ff) / sr;
    out[i] = Math.sin(ph) * ease(k, 0.15, 0.55) * (1 - ease(k, 0.9, 1)) * 0.5;
  }
  const steam = white(n, r);
  filter(steam, sr, 'bp', f, 1.5);
  shape(steam, sr, 0.8, 1.2, 0.8);
  mixInto(out, steam, 0, 0.2);
  return out;
}

export const PEOPLE_FX: Record<string, FxDef> = {
  oi: { len: 0.45, takes: 5, loud: -16, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => oi(sr, r) },
  shoo: { sr: 32000, len: 0.6, takes: 5, loud: -17, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => shoo(sr, r) },
  huh: { len: 0.45, takes: 5, loud: -20, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => huh(sr, r) },
  gasp: { len: 0.35, takes: 5, loud: -21, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => gasp(sr, r) },
  whoop: { len: 0.55, takes: 4, loud: -18, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => whoop(sr, r) },
  tell: { len: 0.45, takes: 4, loud: -22, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => tell(sr, r) },
  voice_far: { len: 2.0, takes: 14, sr: 32000, loud: -26, spread: { rate: 0.04, gain: 3 }, make: (sr, r) => farTalk(sr, r) },
  shout_far: { len: 1.0, takes: 5, sr: 22050, loud: -22, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => shoutFar(sr, r) },
  wireless: { len: 3.0, takes: 4, sr: 16000, loud: -28, spread: { rate: 0.02, gain: 2 }, make: (sr, r) => wireless(sr, r) },
  whistle: { sr: 32000, len: 0.9, takes: 5, loud: -18, spread: { rate: 0.03, gain: 1 }, make: (sr, r) => whistle(sr, r) },
  whistle_far: { sr: 32000, len: 0.6, takes: 4, loud: -24, spread: { rate: 0.03, gain: 2 }, make: (sr, r) => whistleFar(sr, r) },
  guard_whistle: { sr: 32000, len: 1.15, takes: 3, loud: -18, spread: { rate: 0.02, gain: 1 }, make: (sr, r) => guardWhistle(sr, r) },
  boot: { sr: 32000, len: 0.3, takes: 12, loud: -24, hold: 6, spread: { rate: 0.06, gain: 2, bright: 0.2 }, make: (sr, r) => boot(sr, r) },
  boot_steel: { len: 0.45, takes: 6, loud: -24, spread: { rate: 0.06, gain: 2 }, make: (sr, r) => bootSteel(sr, r) },
  stomp: { sr: 32000, len: 0.3, takes: 4, loud: -21, hold: 9, spread: { rate: 0.05, gain: 1.5 }, make: (sr, r) => stomp(sr, r) },
  kick: { sr: 32000, len: 0.35, takes: 4, loud: -22, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => kick(sr, r) },
  throw: { sr: 32000, len: 0.5, takes: 4, loud: -21, spread: { rate: 0.06, gain: 1.5 }, make: (sr, r) => thrown(sr, r) },
  bark: { len: 0.45, takes: 4, loud: -17, spread: { rate: 0.04, gain: 1.5 }, make: (sr, r) => bark(sr, r) },
  dog_far: { len: 1.4, takes: 8, sr: 22050, loud: -26, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => dogFar(sr, r) },
  tea: { len: 1.0, takes: 4, loud: -22, spread: { rate: 0.03, gain: 1.5 }, make: (sr, r) => tea(sr, r) },
  samovar: { len: 2.2, takes: 3, sr: 22050, loud: -28, spread: { rate: 0.03, gain: 2 }, make: (sr, r) => samovar(sr, r) },
  kettle: { len: 2.6, takes: 3, sr: 22050, loud: -30, spread: { rate: 0.03, gain: 2 }, make: (sr, r) => kettle(sr, r) },
};
