/**
 * What the places make of themselves besides birds: the sea on the rocks and its long breath farther out, the
 * harbour's rope and timber, a launch and a tractor a long way off, and gusts of wind that come from one side and go
 * by. Nothing here rings.
 */
import type { FxDef } from '../bake';
import { brown, buf, filter, mixInto, pink, shape, soften, wander, white, type Buf } from '../dsp';
import { bubbles, grains, knock, whoosh, type Material } from '../physical';
import { between, near, type Rng } from '../rng';
import { ease } from '../voice';
import { engine } from './machines';

/** Multiply by a function of time (s). */
function by(b: Buf, sr: number, f: (t: number) => number): Buf {
  for (let i = 0; i < b.length; i++) b[i] = b[i]! * f(i / sr);
  return b;
}

/**
 * One wave of a slow swell on rock: it gathers (a low rush for two seconds), breaks (a dull weight and a burst of
 * white water that is brightest first), and drains back off the ledges for three or four, hissing and then running
 * in the gullies. Takes differ in size, in how sudden the break is and in how it drains; one in three breaks twice.
 */
function wave(sr: number, r: Rng): Buf {
  const len = 7;
  const out = buf(sr, len);
  const n = out.length;
  const at = between(r, 1.5, 2.3);
  const hard = r();
  // Gathering: the rush of the face, its band opening as it steepens.
  const rush = brown(n, r);
  filter(rush, sr, 'bp', (t) => 170 + 480 * ease(t, 0, at + 0.3), 0.6);
  by(rush, sr, (t) => Math.pow(ease(t, 0, at), 1.6) * (1 - ease(t, at + 0.2, at + 1.8)));
  mixInto(out, rush, 0, 2.4);
  const strike = (t0: number, g: number) => {
    // The weight of it on the rock.
    const low = brown(Math.ceil(1.4 * sr), r);
    soften(low, sr, 160);
    shape(low, sr, 0.03 + 0.12 * (1 - hard), between(r, 0.2, 0.34));
    mixInto(out, low, t0 * sr, 4.5 * g);
    // White water: every pitch at once, the top going first.
    const m = Math.ceil(3.2 * sr);
    const foam = pink(m, r);
    const fall = between(r, 0.5, 0.9);
    filter(foam, sr, 'lp', (t) => 1100 + 8500 * Math.exp(-t / (0.55 * fall)), 0.5);
    filter(foam, sr, 'hp', 160, 0.6);
    const w = wander(m, sr, 6, r);
    for (let i = 0; i < m; i++) {
      const t = i / sr;
      foam[i] = foam[i]! * ease(t, 0, 0.05 + 0.3 * (1 - hard)) * Math.exp(-t / fall) * (0.8 + 0.2 * w[i]!);
    }
    mixInto(out, foam, t0 * sr, 2.1 * g);
    // Spray falling back on the ledges.
    grains(out, sr, r, t0 + 0.15, t0 + 1.6, Math.round(120 * g), 2500, 10000, 0.1 * g, 0.004);
  };
  strike(at, 1);
  if (r() < 0.35) strike(at + between(r, 0.5, 1.1), between(r, 0.4, 0.7));
  // Draining: a hiss that thins, and water finding its way down.
  const d0 = at + between(r, 0.9, 1.4);
  const hiss = white(n, r);
  filter(hiss, sr, 'bp', (t) => 4600 - 2400 * ease(t, d0, len - 0.5), 0.7);
  const wh = wander(n, sr, 3, r);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    hiss[i] = hiss[i]! * ease(t, d0 - 0.6, d0 + 0.6) * (1 - ease(t, d0 + 1, len - 0.2)) * (0.65 + 0.35 * wh[i]!);
  }
  mixInto(out, hiss, 0, between(r, 0.07, 0.13));
  bubbles(out, sr, r, d0, len - 0.4, Math.round(between(r, 45, 90)), 320, 1900, 0.1, 1.2);
  return by(out, sr, (t) => 1 - ease(t, len - 1.2, len));
}

/** The swell a long way under: one long low breath out, four to six seconds, nothing in it above a few hundred hertz. */
function breath(sr: number, r: Rng): Buf {
  const len = between(r, 4.4, 6.4);
  const b = brown(Math.ceil(len * sr), r);
  const top = between(r, 0.35, 0.5);
  filter(b, sr, 'bp', (t) => 140 + 260 * Math.sin(Math.PI * Math.min(1, t / len)), 0.5);
  return by(b, sr, (t) => Math.pow(t / len < top ? ease(t / len, 0, top) : 1 - ease(t / len, top, 1), 1.3));
}

const PLANK: Material = { modes: [{ f: 145, tau: 0.045, amp: 1 }, { f: 262, tau: 0.035, amp: 0.7 }, { f: 455, tau: 0.02, amp: 0.45 }, { f: 910, tau: 0.01, amp: 0.2 }], grit: 0.15, hard: 0.45, body: 95 };

/** A dinghy nudging a wall or her neighbour: a dull knock of planks, sometimes a second, and the oar in her shifting. */
function dinghy(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.9);
  const m = { ...PLANK, modes: PLANK.modes.map((x) => ({ ...x, f: x.f * between(r, 0.8, 1.35) })) };
  mixInto(out, knock(sr, 0.35, m, 1, r), 0, 1);
  if (r() < 0.55) mixInto(out, knock(sr, 0.3, m, 0.7, r), between(r, 0.12, 0.4) * sr, between(r, 0.3, 0.7));
  if (r() < 0.4) mixInto(out, knock(sr, 0.15, { ...PLANK, hard: 0.7, modes: [{ f: between(r, 700, 1000), tau: 0.02, amp: 1 }, { f: between(r, 1500, 2100), tau: 0.01, amp: 0.4 }] }, 0.4, r), between(r, 0.2, 0.55) * sr, 0.4);
  return out;
}

/** A rope fender rolled between a hull and a wall: a low rubbing groan that catches and lets go, once or twice. */
function fender(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.4);
  const n = 1 + Math.floor(r() * 2);
  let t = 0;
  for (let i = 0; i < n; i++) {
    const dur = between(r, 0.35, 0.6);
    const m = Math.ceil(dur * sr);
    const rub = pink(m, r);
    const c = between(r, 330, 620);
    filter(rub, sr, 'bp', (x) => c * (1 + 0.35 * Math.sin((Math.PI * x) / dur)), 3.5);
    // Stick and slip: the fibres let go some dozens of times a second, unevenly.
    let ph = 0;
    const rate = between(r, 26, 48);
    for (let j = 0; j < m; j++) {
      const x = j / m;
      ph += (rate * (0.7 + 0.6 * Math.sin(Math.PI * x)) * (1 + 0.5 * (r() - 0.5))) / sr;
      rub[j] = rub[j]! * (0.25 + 0.75 * Math.pow(1 - (ph % 1), 3)) * ease(x, 0, 0.25) * (1 - ease(x, 0.6, 1));
    }
    mixInto(out, rub, t * sr, i ? 0.7 : 1);
    t += dur + between(r, 0.1, 0.3);
  }
  return out;
}

/** Somebody's shoes along the boards of a landing stage: three to six hollow steps. */
function boards(sr: number, r: Rng): Buf {
  const out = buf(sr, 3.2);
  const step = between(r, 0.46, 0.58);
  const n = 3 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const m = { ...PLANK, modes: PLANK.modes.map((x) => ({ ...x, f: x.f * between(r, 1.05, 1.6), tau: x.tau * 0.7 })) };
    const t = i * step * near(r, 1, 0.03);
    mixInto(out, knock(sr, 0.25, m, 1, r), t * sr, between(r, 0.7, 1));
    mixInto(out, knock(sr, 0.1, { modes: [{ f: between(r, 1300, 2100), tau: 0.005, amp: 1 }], grit: 0.4, hard: 0.7 }, 0.4, r), (t + between(r, 0.03, 0.06)) * sr, 0.35);
  }
  return out;
}

/** An engine a long way off: its beats, brought and taken by the air. `fire` beats a second. */
function farEngine(sr: number, r: Rng, dur: number, fire: number, pipe: number, cyl: number, top: number): Buf {
  const lift = between(r, -0.04, 0.05);
  const e = engine(sr, r, dur, (k) => fire * (1 + lift * k), pipe, cyl, 0.25);
  filter(e, sr, 'hp', 70, 0.7);
  soften(e, sr, top);
  const w = wander(e.length, sr, 0.7, r);
  for (let i = 0; i < e.length; i++) {
    const k = i / e.length;
    e[i] = e[i]! * ease(k, 0, 0.35) * (1 - ease(k, 0.6, 1)) * (0.75 + 0.25 * w[i]!);
  }
  return e;
}

/** A gust going by: it begins at one side, opens as it reaches the listener and dies on the other. */
function windGust(sr: number, r: Rng): [Buf, Buf] {
  const len = between(r, 3.2, 4.4);
  const n = Math.ceil(len * sr);
  const way = r() < 0.5 ? 1 : -1;
  const peak = between(r, 0.35, 0.6);
  const f = between(r, 0.8, 1.25);
  const make = (): Buf => {
    const low = brown(n, r);
    filter(low, sr, 'bp', (t) => f * (190 + 420 * Math.exp(-(((t / len - peak) / 0.25) ** 2))), 0.7);
    const top = white(n, r);
    filter(top, sr, 'bp', (t) => f * (1500 + 2600 * Math.exp(-(((t / len - peak) / 0.2) ** 2))), 0.8);
    const flut = wander(n, sr, 9, r);
    for (let i = 0; i < n; i++) {
      const env = Math.exp(-(((i / n - peak) / 0.13) ** 2));
      low[i] = low[i]! * 2.4 + top[i]! * 0.075 * env * (0.75 + 0.25 * flut[i]!);
    }
    return low;
  };
  const L = make();
  const R = make();
  // Each ear hears it at its own moment, a third of a second or so apart.
  const lag = way * between(r, 0.05, 0.1);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const e = (c: number) => Math.exp(-(((k - c) / 0.17) ** 2)) * ease(k, 0, 0.08) * (1 - ease(k, 0.9, 1));
    L[i] = L[i]! * e(peak - lag);
    R[i] = R[i]! * e(peak + lag);
  }
  return [L, R];
}

/** A wooden gate, somewhere below in the lanes: its latch and the post. */
function gate(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.8);
  const m = { ...PLANK, modes: PLANK.modes.map((x) => ({ ...x, f: x.f * between(r, 1.2, 1.8) })) };
  mixInto(out, whoosh(sr, 0.2, 300, 500, 1, 0.1, 0.4, r), 0, 0.05);
  mixInto(out, knock(sr, 0.3, m, 1, r), 0.2 * sr, 1);
  mixInto(out, knock(sr, 0.05, { modes: [{ f: between(r, 1600, 2300), tau: 0.006, amp: 1 }], grit: 0.2, hard: 0.9 }, 0.5, r), between(r, 0.23, 0.28) * sr, 0.4);
  if (r() < 0.5) mixInto(out, knock(sr, 0.25, m, 0.6, r), between(r, 0.38, 0.5) * sr, 0.4);
  return out;
}

export const PLACE_FX: Record<string, FxDef> = {
  wave: { sr: 32000, len: 7, takes: 7, loud: -22, spread: { rate: 0.08, gain: 3 }, make: (sr, r) => wave(sr, r) },
  swell_breath: { sr: 8000, len: 6.4, takes: 6, loud: -26, spread: { rate: 0.1, gain: 3 }, make: (sr, r) => breath(sr, r) },
  dinghy_knock: { len: 0.9, takes: 8, loud: -26, spread: { rate: 0.08, gain: 3 }, make: (sr, r) => dinghy(sr, r) },
  fender_rub: { len: 1.4, takes: 8, loud: -27, spread: { rate: 0.1, gain: 2 }, make: (sr, r) => fender(sr, r) },
  boards: { len: 3.2, takes: 8, loud: -28, spread: { rate: 0.05, gain: 2 }, make: (sr, r) => boards(sr, r) },
  gate_far: { len: 0.8, takes: 5, loud: -28, spread: { rate: 0.06, gain: 2 }, make: (sr, r) => gate(sr, r) },
  launch_far: { sr: 11025, len: 8, takes: 5, loud: -28, spread: { rate: 0.1, gain: 2 }, make: (sr, r) => farEngine(sr, r, 8, between(r, 11, 19), between(r, 130, 190), 2, 1400) },
  tractor_far: { sr: 11025, len: 9, takes: 5, loud: -28, spread: { rate: 0.08, gain: 2 }, make: (sr, r) => farEngine(sr, r, 9, between(r, 24, 34), between(r, 85, 120), 4, 1000) },
  wind_gust: { sr: 32000, len: 4.4, takes: 6, stereo: true, loud: -24, spread: { rate: 0.1, gain: 3 }, make: (sr, r) => windGust(sr, r) },
};
