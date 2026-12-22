/**
 * Things as they sound: bubbles (Minnaert's resonance, chirping up as the bubble rises: after van den Doel), a struck
 * surface (a short knock through the material's own modes), grains of rustle and grit, and air pushed by a wing.
 * Everything takes an Rng and writes into Float32Arrays (dsp.ts).
 */
import { Svf, TAU, filter, resonate, white, type Buf, type Mode } from './dsp';
import { between, type Rng } from './rng';

// ------------------------------------------------------------------ water

/**
 * One bubble, added into `out` at `at` s: a sine at Minnaert's frequency for its radius (f ≈ 3.26 / r, r in metres),
 * damped by its size and rising in pitch as it nears the surface (σ). Bigger bubbles are louder and lower.
 */
export function bubble(out: Buf, sr: number, at: number, f0: number, amp: number, rise = 0.1): void {
  if (f0 >= sr * 0.45) return;
  // van den Doel's damping (1/s), a little stronger so a cloud does not ring.
  const d = 0.043 * f0 + 0.0014 * Math.pow(f0, 1.5);
  const sigma = rise * d;
  const i0 = Math.floor(at * sr);
  const n = Math.min(out.length - i0, Math.ceil((6 / d) * sr));
  let ph = 0;
  // A soft attack of a fraction of a cycle, so a bubble never clicks.
  const atk = Math.max(2, Math.floor((sr / f0) * 0.5));
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    ph += (TAU * f0 * (1 + sigma * t)) / sr;
    const env = Math.exp(-d * t) * (i < atk ? i / atk : 1);
    out[i0 + i] = out[i0 + i]! + Math.sin(ph) * env * amp;
  }
}

/**
 * A cloud of bubbles between t0 and t1 s: `count` of them, their sizes between fLo and fHi (Hz), denser and louder at
 * the start (`fall`: how fast the rate falls), small ones quieter.
 */
export function bubbles(out: Buf, sr: number, r: Rng, t0: number, t1: number, count: number, fLo: number, fHi: number, amp: number, fall = 3, rise = 0.12): void {
  for (let i = 0; i < count; i++) {
    // Times weighted towards the start.
    const u = r();
    const t = t0 + (t1 - t0) * (1 - Math.pow(1 - u, fall)) * 0.98;
    // Sizes: many small, few large (log-uniform frequency, skewed high).
    const f = fLo * Math.pow(fHi / fLo, Math.pow(r(), 0.7));
    const a = amp * Math.pow(fLo / f, 0.5) * between(r, 0.4, 1) * (1 - 0.6 * ((t - t0) / Math.max(1e-3, t1 - t0)));
    bubble(out, sr, t, f, a, rise * between(r, 0.6, 1.6));
  }
}

// ------------------------------------------------------------------ grains

/** Short grains of filtered noise (rustle, grit, spray, crackle): each a burst a few ms long. */
export function grains(out: Buf, sr: number, r: Rng, t0: number, t1: number, count: number, fLo: number, fHi: number, amp: number, len = 0.006, q = 1.5): void {
  const s = new Svf(sr, 1000, q);
  for (let g = 0; g < count; g++) {
    const t = between(r, t0, t1);
    const f = fLo * Math.pow(fHi / fLo, r());
    const l = len * between(r, 0.5, 1.6);
    const n = Math.ceil(l * sr);
    const i0 = Math.floor(t * sr);
    s.set(f, q);
    const a = amp * between(r, 0.3, 1);
    for (let i = 0; i < n && i0 + i < out.length; i++) {
      const k = i / n;
      s.tick(r() * 2 - 1);
      out[i0 + i] = out[i0 + i]! + s.bp * a * Math.sin(Math.PI * k) ** 2;
    }
  }
}

// ------------------------------------------------------------------ materials

/** A surface as it rings when struck: its modes (Hz, s, amplitude), how much grit, and how hard it is. */
export interface Material {
  modes: Mode[];
  /** Grit on it (a share of noise grains). */
  grit: number;
  /** How hard the contact is: 0 soft (a contact of ~8 ms), 1 hard (under 1 ms). */
  hard: number;
  /** A low body under it (a hollow under planks, a hull), Hz, or 0. */
  body?: number;
}

export const MATERIAL: Record<string, Material> = {
  // A slate roof: thin, stiff, light, in small pieces; a dry tick that rings high and briefly.
  slate: { modes: [{ f: 2250, tau: 0.012, amp: 1 }, { f: 3380, tau: 0.009, amp: 0.8 }, { f: 4870, tau: 0.007, amp: 0.6 }, { f: 6400, tau: 0.005, amp: 0.4 }, { f: 1460, tau: 0.008, amp: 0.4 }], grit: 0.2, hard: 0.9 },
  // Granite and limestone setts: dead, with a little grit; the energy is the contact itself.
  stone: { modes: [{ f: 1700, tau: 0.004, amp: 0.6 }, { f: 2900, tau: 0.003, amp: 0.4 }, { f: 900, tau: 0.004, amp: 0.4 }], grit: 0.6, hard: 0.8 },
  // Planks over a void: low, hollow, a little longer.
  wood: { modes: [{ f: 190, tau: 0.035, amp: 0.8 }, { f: 420, tau: 0.03, amp: 1 }, { f: 760, tau: 0.02, amp: 0.6 }, { f: 1180, tau: 0.012, amp: 0.35 }], grit: 0.1, hard: 0.45, body: 120 },
  // Steel plate on a frame: it rings, inharmonically, for a third of a second.
  steel: { modes: [{ f: 412, tau: 0.25, amp: 0.5 }, { f: 1107, tau: 0.3, amp: 0.7 }, { f: 1743, tau: 0.22, amp: 0.6 }, { f: 2611, tau: 0.18, amp: 0.45 }, { f: 3905, tau: 0.12, amp: 0.3 }, { f: 5230, tau: 0.08, amp: 0.2 }], grit: 0.05, hard: 1 },
  // Mud: nothing rings.
  mud: { modes: [], grit: 0, hard: 0.1 },
  // Tiles and a car's roof and a bonnet: thin sheet steel, damped by paint and a frame.
  tin: { modes: [{ f: 680, tau: 0.06, amp: 0.7 }, { f: 1520, tau: 0.05, amp: 0.6 }, { f: 2730, tau: 0.04, amp: 0.4 }, { f: 4100, tau: 0.03, amp: 0.25 }], grit: 0.05, hard: 0.9 },
  // Cloth over a man (a cap, a shoulder): soft, short, no ring.
  cloth: { modes: [{ f: 260, tau: 0.01, amp: 0.4 }], grit: 0, hard: 0.15 },
};

/**
 * A knock on a material, `len` s long: an excitation (a burst as long as the contact, softer contacts duller) driven
 * through the material's modes, each mode's pitch moved a little by the take, with the contact's own sound on top.
 */
export function knock(sr: number, len: number, m: Material, force: number, r: Rng, detune = 0.04): Buf {
  const n = Math.ceil(len * sr);
  const contact = 0.0008 + (1 - m.hard) * 0.008;
  const nc = Math.max(2, Math.ceil(contact * sr));
  const exc = new Float32Array(n);
  for (let i = 0; i < nc; i++) exc[i] = (r() * 2 - 1) * Math.sin((Math.PI * i) / nc) * force;
  // A soft contact is a dull one.
  filter(exc, sr, 'lp', 600 + m.hard * 9000, 0.6);
  const modes = m.modes.map((md) => ({ f: md.f * (1 + detune * (r() * 2 - 1)), tau: md.tau * between(r, 0.8, 1.2), amp: md.amp }));
  const out = resonate(exc, sr, modes, 0.6 + 0.4 * (1 - m.hard), true);
  if (m.body) {
    const low = resonate(exc, sr, [{ f: m.body * between(r, 0.85, 1.15), tau: between(r, 0.015, 0.035), amp: between(r, 0.4, 0.9) }], 0, true);
    for (let i = 0; i < n; i++) out[i] = out[i]! + low[i]!;
  }
  if (m.grit > 0) grains(out, sr, r, 0, Math.min(len, 0.02), Math.round(4 + 10 * m.grit), 2500, 7000, 0.15 * m.grit * force, 0.002);
  return out;
}

// ------------------------------------------------------------------ air

/**
 * A push of air (a wing's stroke, a swish, a gust): noise through a band that sweeps from `f0` to `f1`, under an
 * envelope that rises over `a` s and falls over the rest, with the flutter of feathers (fast, irregular tremor) on it.
 */
export function whoosh(sr: number, dur: number, f0: number, f1: number, q: number, a: number, flutter: number, r: Rng): Buf {
  const n = Math.ceil(dur * sr);
  const b = white(n, r);
  filter(b, sr, 'bp', (t) => f0 * Math.pow(f1 / f0, Math.min(1, t / dur)), q);
  let fl = 0;
  let flT = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const env = t < a ? Math.sin((0.5 * Math.PI * t) / a) ** 2 : Math.pow(1 - (t - a) / (dur - a), 2.2);
    if (i % Math.max(1, Math.floor(sr / 220)) === 0) flT = r();
    fl += (flT - fl) * 0.08;
    b[i] = b[i]! * env * (1 - flutter + flutter * 2 * fl);
  }
  return b;
}
