/**
 * (mixdown, O-127) Section G's desk: the sounds of the interface, one family of things on one desk under one lamp.
 * Paper and card, a typewriter's key, a rubber stamp and the file's drawer, a pencil, a knuckle on wood, a teacup.
 * Dry and close (no hall), small and exact, and not a beep among them: a focus sound is heard a thousand times. All but
 * the stamp and its drawer, which start a file, are over in 120 ms, and all are under the level a screen reader speaks at.
 *
 * The keys and the paper have a recording in them (recorded.ts); without it each stands on its model.
 */
import type { FxDef } from '../bake';
import { Biquad, brown, buf, fadeEdges, filter, mixInto, normalise, peakOf, shape, soften, white, type Buf } from '../dsp';
import { grains, knock, whoosh, type Material } from '../physical';
import { REC_SR, cut } from '../recorded';
import { between, near, type Rng } from '../rng';

/** The desk under the blotter: a dull wooden knock, its size by `f` (Hz). */
const wood = (f: number, hard = 0.5): Material => ({ modes: [{ f, tau: 0.022, amp: 1 }, { f: f * 2.33, tau: 0.016, amp: 0.7 }, { f: f * 5.3, tau: 0.008, amp: 0.3 }], grit: 0, hard });
/** A teacup on its saucer: two thin china rings that never agree, soon damped by the tea. */
const china = (f: number, tau: number): Material => ({ modes: [{ f, tau, amp: 1 }, { f: f * 1.47, tau: tau * 0.7, amp: 0.6 }, { f: f * 2.13, tau: tau * 0.4, amp: 0.25 }, { f: f * 3.4, tau: tau * 0.3, amp: 0.18 }], grit: 0, hard: 0.8 });

/** Rounded off: a crack's first peak held to `drive` (tanh), so that what follows it is heard at all. */
export function rounded(b: Buf, drive: number): Buf {
  const top = peakOf(b) || 1;
  for (let i = 0; i < b.length; i++) b[i] = Math.tanh((b[i]! / top) * drive);
  return b;
}

/** A recorded strike from its strike on: 1.5 ms before it is first at half its peak. */
export function struck(b: Buf, sr: number): Buf {
  const half = 0.5 * peakOf(b);
  return b.slice(Math.max(0, b.findIndex((x) => Math.abs(x) >= half) - Math.round(0.0015 * sr)));
}

/** A sheet of paper handled for `len` s: a recorded one, dulled above `hz`, or grains for want of it. */
function sheet(sr: number, r: Rng, k: number, len: number, hz: number): Buf {
  const n = Math.ceil(len * sr);
  const rec = cut('paper', k, r, 0.08)?.slice(0, n);
  const b = rec ?? buf(sr, len);
  if (!rec) {
    grains(b, sr, r, 0, len * 0.8, Math.round(len * 260), 1200, 6000, 0.12, 0.007, 0.8);
    mixInto(b, whoosh(sr, len * 0.9, 2600, 1500, 0.7, len * 0.25, 0.7, r), 0, 0.25);
  }
  Biquad.make('highshelf', hz, 0.7, sr, -9).run(b);
  Biquad.make('peak', 3300, 0.9, sr, -4).run(b);
  return normalise(fadeEdges(b, sr, 1.5, len * 300), 0.5);
}

/** A key struck home: the recorded type bar, on the desk that feels it. */
export function key(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.115);
  const rec = cut('key', k, r, 0.05);
  if (rec) {
    Biquad.make('highshelf', 3600, 0.6, sr, -13).run(rec);
    mixInto(out, normalise(fadeEdges(struck(rec, sr), sr, 0.6, 45), 0.6), 0, 1);
  } else {
    const bar: Material = { modes: [{ f: near(r, 1350, 0.08), tau: 0.01, amp: 1 }, { f: near(r, 2650, 0.05), tau: 0.007, amp: 0.5 }, { f: 760, tau: 0.012, amp: 0.7 }], grit: 0, hard: 0.8 };
    mixInto(out, normalise(knock(sr, 0.06, bar, 1, r), 0.6), 0, 1);
    mixInto(out, normalise(knock(sr, 0.05, bar, 0.5, r), 0.6), between(r, 0.045, 0.055) * sr, 0.3);
  }
  mixInto(out, normalise(knock(sr, 0.09, wood(near(r, 210, 0.05)), 1, r), 0.6), 0.002 * sr, 0.38);
  return rounded(out, 1.6);
}

/** A card's edge under a thumbnail: one flick, hardly there. */
function edge(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.06);
  mixInto(out, sheet(sr, r, [3, 4, 2, 1][k % 4]!, 0.035, 4500), 0, 0.5);
  mixInto(out, normalise(knock(sr, 0.04, { modes: [{ f: near(r, 900, 0.08), tau: 0.006, amp: 1 }, { f: near(r, 1900, 0.08), tau: 0.004, amp: 0.4 }], grit: 0, hard: 0.6 }, 1, r), 0.5), 0.003 * sr, 0.9);
  return out;
}

/** Paper laid down: a breath of air from under it, and flat. */
function laid(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.12);
  mixInto(out, sheet(sr, r, k, 0.115, 4000), 0, 0.7);
  mixInto(out, normalise(knock(sr, 0.07, wood(near(r, 165, 0.05), 0.25), 1, r), 0.5), 0.028 * sr, 1);
  return rounded(out, 1.4);
}

/** A folder opened: the card bends, and its cover comes down on the desk. */
function folder(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.12);
  const sh = sheet(sr, r, [7, 0, 6, 5][k % 4]!, 0.118, 5000);
  for (let i = 0; i < sh.length; i++) sh[i]! *= 0.5 + 0.5 * Math.min(1, i / (0.05 * sr));
  mixInto(out, sh, 0, 0.9);
  mixInto(out, normalise(knock(sr, 0.03, { modes: [{ f: near(r, 620, 0.06), tau: 0.008, amp: 1 }, { f: 1500, tau: 0.005, amp: 0.5 }], grit: 0, hard: 0.7 }, 1, r), 0.5), 0, 0.5);
  mixInto(out, normalise(knock(sr, 0.05, wood(near(r, 240, 0.05), 0.4), 1, r), 0.5), between(r, 0.062, 0.07) * sr, 0.9);
  return rounded(out, 1.4);
}

/** A pencil's tick on a form: down short, up long, and the lead leaves the paper. */
function tick(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.075);
  const down = white(Math.ceil(0.018 * sr), r);
  filter(down, sr, 'bp', near(r, 2300, 0.05), 1.3);
  mixInto(out, shape(down, sr, 0.002, 0.006), 0, 0.5);
  const up = white(Math.ceil(0.04 * sr), r);
  filter(up, sr, 'bp', (t) => 2200 + 45000 * t, 1.4);
  mixInto(out, shape(up, sr, 0.004, 0.011), 0.019 * sr, 0.55);
  mixInto(out, normalise(knock(sr, 0.05, { modes: [{ f: near(r, 560, 0.03), tau: 0.011, amp: 1 }, { f: 1380, tau: 0.006, amp: 0.4 }], grit: 0, hard: 0.7 }, 1, r), 0.5), 0, 0.8);
  return out;
}

/** A knuckle on the drawer that does not open, twice and quick: dry, low, and no answer. */
function refused(sr: number, r: Rng): Buf {
  const out = buf(sr, 0.12);
  const m = wood(near(r, 215, 0.08), between(r, 0.5, 0.65));
  mixInto(out, normalise(knock(sr, 0.055, m, 1, r), 0.6), 0, 1);
  mixInto(out, normalise(knock(sr, 0.05, m, 1, r), 0.6), between(r, 0.056, 0.068) * sr, between(r, 0.6, 0.8));
  return rounded(out, 1.8);
}

/** The teacup: down on the saucer (the foot, then the rim settling), or up off it (one light ring let go). */
function cup(sr: number, r: Rng, down: boolean): Buf {
  const out = buf(sr, 0.12);
  const f = near(r, down ? 1130 : 1310, 0.03);
  if (down) {
    mixInto(out, normalise(knock(sr, 0.09, wood(near(r, 230, 0.05), 0.4), 1, r), 0.5), 0, 0.8);
    mixInto(out, normalise(knock(sr, 0.11, china(f, 0.022), 1, r), 0.5), 0, 0.8);
    mixInto(out, normalise(knock(sr, 0.06, china(f * 1.12, 0.018), 1, r), 0.5), between(r, 0.034, 0.042) * sr, 0.35);
  } else {
    mixInto(out, normalise(knock(sr, 0.05, china(f * 0.9, 0.012), 1, r), 0.5), 0, 0.35);
    mixInto(out, normalise(knock(sr, 0.09, china(f, 0.024), 1, r), 0.5), between(r, 0.022, 0.028) * sr, 0.75);
  }
  soften(out, sr, 7000);
  return fadeEdges(out, sr, 0.5, 40);
}

/**
 * The stamp. One rubber stamp in the whole game: Section G brings it down on a file as it is chosen, and bigger (`size`
 * over 1) it is a delivery's. The strike is rubber through paper, so soft in the crack; the body is the desk; the tail
 * is the rubber coming away and the handle settling in its frame.
 */
export function stamp(sr: number, r: Rng, size: number, k: number): Buf {
  const out = buf(sr, 0.12 + 0.3 * size);
  const f = near(r, 178 / Math.sqrt(size), 0.03);
  const slap = white(Math.ceil(0.03 * sr), r);
  filter(slap, sr, 'bp', near(r, 1150, 0.08), 0.6);
  mixInto(out, normalise(shape(slap, sr, 0.0012, 0.007), 0.6), 0, 1.5);
  mixInto(out, normalise(knock(sr, 0.12 + 0.16 * size, wood(f, 0.55), 1, r, 0.02), 0.6), 0, 1);
  const thud = brown(Math.ceil(0.2 * sr), r);
  soften(thud, sr, 210);
  filter(thud, sr, 'hp', 85, 0.7);
  mixInto(out, normalise(shape(thud, sr, 0.003, 0.022 + 0.02 * size), 0.6), 0, 0.3 + 0.25 * size);
  const away = between(r, 0.075, 0.09) * (0.6 + 0.4 * size);
  mixInto(out, sheet(sr, r, k + 3, 0.05 + 0.03 * size, 4000), away * sr, 0.12 * size);
  mixInto(out, normalise(knock(sr, 0.06, wood(near(r, 520, 0.05), 0.7), 1, r), 0.6), (away + 0.02) * sr, 0.16 * size);
  return rounded(out, 2.6);
}

/** A file chosen and begun: the stamp comes down, and its drawer is pushed home behind it. */
function begun(sr: number, r: Rng, k: number): Buf {
  const out = buf(sr, 0.5);
  mixInto(out, stamp(sr, r, 0.6, k), 0, 0.9);
  const slide = brown(Math.ceil(0.2 * sr), r);
  filter(slide, sr, 'bp', (t) => 420 + 900 * t, 0.8);
  for (let i = 0; i < slide.length; i++) slide[i]! *= Math.sin((Math.PI * i) / slide.length) ** 1.5;
  mixInto(out, normalise(slide, 0.5), 0.13 * sr, 0.16);
  const at = between(r, 0.31, 0.33) * sr;
  mixInto(out, normalise(knock(sr, 0.14, wood(near(r, 120, 0.04), 0.4), 1, r), 0.5), at, 0.55);
  mixInto(out, normalise(knock(sr, 0.05, { modes: [{ f: near(r, 1240, 0.04), tau: 0.012, amp: 1 }, { f: 2050, tau: 0.008, amp: 0.5 }], grit: 0, hard: 0.8 }, 1, r), 0.5), at + 0.006 * sr, 0.12);
  return out;
}

export const DESK_FX: Record<string, FxDef> = {
  ui_move: { sr: REC_SR, len: 0.065, takes: 6, loud: -44, spread: { rate: 0.05, gain: 1 }, make: edge },
  ui_press: { sr: REC_SR, len: 0.115, takes: 8, loud: -34, spread: { rate: 0.03, gain: 0.8 }, make: key },
  ui_back: { sr: REC_SR, len: 0.12, takes: 6, loud: -35, spread: { rate: 0.04, gain: 0.8 }, make: laid },
  ui_open: { sr: REC_SR, len: 0.12, takes: 5, loud: -34, spread: { rate: 0.04, gain: 0.8 }, make: folder },
  ui_begin: { sr: REC_SR, len: 0.5, takes: 4, loud: -29, spread: { rate: 0.02, gain: 0.5 }, make: begun },
  ui_tick: { sr: REC_SR, len: 0.075, takes: 6, loud: -38, spread: { rate: 0.015, gain: 0.8 }, make: tick },
  ui_refuse: { sr: REC_SR, len: 0.12, takes: 4, loud: -34, spread: { rate: 0.03, gain: 0.8 }, make: refused },
  ui_pause: { sr: REC_SR, len: 0.12, takes: 4, loud: -34, spread: { rate: 0.02, gain: 0.8 }, make: (sr, r) => cup(sr, r, true) },
  ui_resume: { sr: REC_SR, len: 0.12, takes: 4, loud: -36, spread: { rate: 0.02, gain: 0.8 }, make: (sr, r) => cup(sr, r, false) },
};
