/**
 * The score (agent maestro): the instruments' models, the written cues' craft, and their levels.
 * docs/sound/music.md says what each rule is for.
 */
import { describe, expect, it } from 'vitest';
import { barSoundings, cueSeconds, type Cue } from '../../src/gull/app/sound/music/arrange';
import { CUES, GRADES, STING_NAMES, TAKES, cadence, promotion, retake, sting, tension } from '../../src/gull/app/sound/music/cues';
import { hz } from '../../src/gull/app/sound/music/dsp';
import { INSTRUMENTS, INST_NAMES } from '../../src/gull/app/sound/music/instruments';
import { fundamental, lufs, spectrum } from '../../src/gull/app/sound/music/meter';
import { NoteCache, renderBar, renderCue } from '../../src/gull/app/sound/music/mix';
import { chordAt, inChord, nameOf } from '../../src/gull/app/sound/music/notation';
import { MUSIC_BUS_SHARE, SCORE_TRIM_DB } from '../../src/gull/app/sound/music/player';

const SR = 48000;
const FILES = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm9out', 'free'];
/** Every cue the game can play: the written ones, each file's trouble and cadence, and every sting in every key. */
/** (score67) A cue that comes round changed, as the cue it then is. */
const rounds = (c: Cue): Cue[] => (c.again ?? []).map((parts, k) => ({ ...c, name: `${c.name} round ${k + 2}`, parts }));
const FIRST: Cue[] = [...Object.values(CUES), ...Object.values(CUES).flatMap(rounds), ...FILES.flatMap((f) => [tension(f), cadence(f), ...STING_NAMES.map((s) => sting(s, f))]), ...STING_NAMES.map((s) => sting(s, 'title')), ...['title', ...FILES].flatMap((f) => Array.from({ length: GRADES }, (_, k) => promotion(k + 1, f)))];
/** (score67) And every other take of each. */
const ALL: Cue[] = [...FIRST, ...FIRST.filter((c) => !c.loop).flatMap((c) => Array.from({ length: TAKES - 1 }, (_, k) => retake(c, k + 1)))];
const DRUMS = new Set(INST_NAMES.filter((n) => INSTRUMENTS[n].unpitched));
/** A typical effect's level, through the engine at 0 dB (the objective's and the delivery's, measure-sound). */
const TYPICAL_EFFECT_DB = -25;

const rms = (x: Float32Array) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);

describe('the instruments', () => {
  it('play the pitch asked for (by autocorrelation), low, middle and high in their range', () => {
    for (const name of INST_NAMES) {
      const ins = INSTRUMENTS[name];
      if (ins.unpitched) continue;
      const [lo, hi] = ins.range;
      for (const midi of [lo + 2, Math.round((lo + hi) / 2), hi - 2]) {
        const x = ins.render({ midi, dur: 1.2, vel: 0.7, seed: 1 }, SR);
        const want = hz(midi);
        const got = fundamental(x, SR, want / 1.6, want * 1.6, 0.15);
        const cents = 1200 * Math.log2(got / want);
        // A bell's strike note is heard from its partials, and its hum an octave down leads the autocorrelation.
        expect(Math.abs(cents), `${name} ${nameOf(midi)}: ${got.toFixed(1)} Hz for ${want.toFixed(1)}`).toBeLessThan(name === 'bell' ? 60 : 12);
      }
    }
  });

  it('start and end at zero, with no click, and are the same every time', () => {
    for (const name of INST_NAMES) {
      const ins = INSTRUMENTS[name];
      const midi = ins.unpitched ? 60 : Math.round((ins.range[0] + ins.range[1]) / 2);
      const a = ins.render({ midi, dur: 0.8, vel: 0.8, seed: 5 }, SR);
      const b = ins.render({ midi, dur: 0.8, vel: 0.8, seed: 5 }, SR);
      expect(a[0], name).toBe(0);
      expect(a[a.length - 1], name).toBe(0);
      // No step at the start: the first millisecond rises from nothing.
      let first = 0;
      for (let i = 0; i < SR / 2000; i++) first = Math.max(first, Math.abs(a[i]!));
      let peak = 0;
      for (const v of a) peak = Math.max(peak, Math.abs(v));
      expect(first, name).toBeLessThan(0.5 * peak + 1e-9);
      expect(peak, name).toBeLessThan(1);
      expect(peak, name).toBeGreaterThan(0.01);
      expect(b, name).toEqual(a);
    }
  });

  it('play louder with a firmer touch', () => {
    for (const name of INST_NAMES) {
      const ins = INSTRUMENTS[name];
      const midi = ins.unpitched ? 60 : Math.round((ins.range[0] + ins.range[1]) / 2);
      const soft = rms(ins.render({ midi, dur: 0.8, vel: 0.3, seed: 2 }, SR));
      const hard = rms(ins.render({ midi, dur: 0.8, vel: 0.9, seed: 2 }, SR));
      expect(hard, name).toBeGreaterThan(soft * 1.5);
    }
  });
});

describe('the written score', () => {
  it('keeps the lead between C4 and C6 and the bass between E1 and G3, and nothing sustained above 2 kHz', () => {
    for (const c of ALL) {
      for (const p of c.parts) {
        for (const e of p.evs) {
          if (p.role === 'lead') expect(e.midi, `${c.name} lead ${p.inst} ${nameOf(e.midi)}`).toBeGreaterThanOrEqual(c.name.startsWith('sting:') ? 58 : 60);
          if (p.role === 'lead') expect(e.midi, `${c.name} lead ${p.inst} ${nameOf(e.midi)}`).toBeLessThanOrEqual(84);
          if (p.role === 'bass') expect(e.midi, `${c.name} bass ${nameOf(e.midi)}`).toBeGreaterThanOrEqual(28);
          if (p.role === 'bass') expect(e.midi, `${c.name} bass ${nameOf(e.midi)}`).toBeLessThanOrEqual(55);
          if (INSTRUMENTS[p.inst as keyof typeof INSTRUMENTS]?.sustained) expect(hz(e.midi), `${c.name} ${p.inst} ${nameOf(e.midi)}`).toBeLessThan(2000);
        }
      }
    }
  });

  it('puts a chord tone on every strong beat of the tune, or a note that steps to one', () => {
    const bad: string[] = [];
    for (const c of ALL) {
      const lead = c.parts
        .filter((p) => p.role === 'lead')
        .flatMap((p) => p.evs)
        .sort((a, b) => a.beat - b.beat);
      lead.forEach((e, i) => {
        const inBar = e.beat % c.beatsPerBar;
        const strong = Math.abs(inBar) < 1e-6 || (c.beatsPerBar === 4 && Math.abs(inBar - 2) < 1e-6);
        if (!strong) return;
        const ch = chordAt(c.chords, e.beat);
        if (!ch || inChord(ch, e.midi)) return;
        const n = lead[i + 1];
        const next = n && chordAt(c.chords, n.beat);
        if (n && next && Math.abs(n.midi - e.midi) <= 2 && inChord(next, n.midi)) return;
        bad.push(`${c.name} bar ${Math.floor(e.beat / c.beatsPerBar) + 1}: ${nameOf(e.midi)} over ${ch.name}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it('never holds a tune note a semitone from a note held under it', () => {
    const bad: string[] = [];
    for (const c of ALL) {
      const lead = c.parts.filter((p) => p.role === 'lead').flatMap((p) => p.evs);
      const under = c.parts.filter((p) => p.role !== 'lead' && !DRUMS.has(p.inst)).flatMap((p) => p.evs.map((e) => ({ ...e, inst: p.inst })));
      for (const e of lead) {
        if (e.dur < 1.2) continue;
        for (const o of under) {
          const both = Math.min(e.beat + e.dur, o.beat + o.dur) - Math.max(e.beat, o.beat);
          const d = Math.abs(e.midi - o.midi);
          if (both >= 1.2 && (d === 1 || d === 13)) bad.push(`${c.name} bar ${Math.floor(e.beat / c.beatsPerBar) + 1}: ${nameOf(e.midi)} on ${o.inst} ${nameOf(o.midi)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('is calm where it should be: under 2.5 tune notes a second, and no bar of the tune twice running', () => {
    for (const c of Object.values(CUES)) {
      if (c.loop) continue; // a band in the scene plays as bands do
      const lead = c.parts.filter((p) => p.role === 'lead').flatMap((p) => p.evs);
      expect(lead.length / cueSeconds(c), c.name).toBeLessThan(2.5);
      const barOf = (b: number) =>
        lead
          .filter((e) => e.beat >= b * c.beatsPerBar && e.beat < (b + 1) * c.beatsPerBar)
          .map((e) => `${(e.beat % c.beatsPerBar).toFixed(2)}:${e.midi}`)
          .join(' ');
      for (let b = 1; b < c.bars; b++) {
        const here = barOf(b);
        if (here) expect(here, `${c.name} bars ${b} and ${b + 1}`).not.toBe(barOf(b - 1));
      }
    }
  });

  it('humanises the same way every time', () => {
    const c = CUES.m1!;
    expect(barSoundings(c, 3, 0)).toEqual(barSoundings(c, 3, 0));
    const a = renderBar(c, 3, new NoteCache(SR));
    const b = renderBar(c, 3, new NoteCache(SR));
    expect(b.left).toEqual(a.left);
  });

  it('brings trouble in by the rung: each rung adds, and none takes away', () => {
    for (const f of FILES) {
      const t = tension(f);
      const count = (rung: number) => Array.from({ length: t.bars }, (_, b) => barSoundings(t, b, rung).length).reduce((a, n) => a + n, 0);
      expect(count(1), f).toBeGreaterThan(0);
      expect(count(2), f).toBeGreaterThan(count(1));
      expect(count(3), f).toBeGreaterThan(count(2));
    }
  });
});

describe('the score’s sound', () => {
  // Eight bars of a calm cue, the first trouble rung and a sting, rendered by the game's own mix.
  const heard = (c: Cue, rung = 0) => renderCue(c, new NoteCache(SR, 64 << 20), { count: Math.min(8, c.bars), rung });
  const bus = SCORE_TRIM_DB + 20 * Math.log10(MUSIC_BUS_SHARE);

  it('sits at least 10 LU under a typical effect, calm, with the trouble rising by rung', () => {
    for (const name of ['title', 'm1', 'm3', 'm4', 'm6', 'free', 'epilogue']) {
      const l = lufs(heard(CUES[name]!), SR) + bus;
      expect(l, name).toBeLessThan(TYPICAL_EFFECT_DB - 10);
      expect(l, name).toBeGreaterThan(TYPICAL_EFFECT_DB - 20);
    }
    const t = tension('m4');
    const r = [1, 2, 3].map((rung) => lufs(heard(t, rung), SR));
    expect(r[1]!).toBeGreaterThanOrEqual(r[0]! - 0.5);
    expect(r[2]!).toBeGreaterThan(r[0]!);
  }, 120_000);

  it('falls away above 500 Hz and keeps the 2 to 5 kHz band under a fifth of the energy', () => {
    for (const name of ['title', 'm1', 'm4', 'm7']) {
      const s = spectrum(heard(CUES[name]!), SR);
      expect(s.harsh, name).toBeLessThan(0.2);
      expect(s.slope, name).toBeLessThan(-3);
    }
  }, 120_000);
});
