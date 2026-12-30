/**
 * The music as it is made (agent overture; the bands' tunes and instruments from agent maestro): the recorded score's
 * files as they ship, by their manifest (what they weigh, how loud they are, that they fit one another bar for bar),
 * and the live bands' instruments and written tunes. What is played when is scorePlayer.test.ts's; docs/sound/music.md
 * says what each rule is for.
 */
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { barSoundings, cueSeconds, type Cue } from '../../src/gull/app/sound/music/arrange';
import { CUES, TAKES, retake } from '../../src/gull/app/sound/music/cues';
import { hz } from '../../src/gull/app/sound/music/dsp';
import { INSTRUMENTS, INST_NAMES } from '../../src/gull/app/sound/music/instruments';
import { barOf, type ScoreManifest } from '../../src/gull/app/sound/music/manifest';
import { fundamental } from '../../src/gull/app/sound/music/meter';
import { NoteCache, renderBar } from '../../src/gull/app/sound/music/mix';
import { chordAt, inChord, nameOf } from '../../src/gull/app/sound/music/notation';
import { STING_CLIPS } from '../../src/gull/app/sound/music/player';
import { ACTION, EVENING, PLACE_WISH, SUITE_OF, TRACKS, pieceOfFile } from '../../src/gull/app/sound/score';

const SR = 48000;
/** (score67) A tune that comes round changed, as the tune it then is; and every other take of each. */
const rounds = (c: Cue): Cue[] => (c.again ?? []).map((parts, k) => ({ ...c, name: `${c.name} round ${k + 2}`, parts }));
const FIRST: Cue[] = [...Object.values(CUES), ...Object.values(CUES).flatMap(rounds)];
const ALL: Cue[] = [...FIRST, ...FIRST.filter((c) => !c.loop).flatMap((c) => Array.from({ length: TAKES - 1 }, (_, k) => retake(c, k + 1)))];
const DRUMS = new Set(INST_NAMES.filter((n) => INSTRUMENTS[n].unpitched));

const rms = (x: Float32Array) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);

describe('the recorded score, as it ships', () => {
  const dir = join(__dirname, '../../public/music/score');
  const man = JSON.parse(readFileSync(join(dir, 'score.json'), 'utf8')) as ScoreManifest;
  const { theme, day, night, action, stings, ends } = man.pieces as Record<string, ScoreManifest['pieces'][string]>;
  const mb = (piece: string, kind: 'opus' | 'mp3' = 'opus') => man.files[`${piece}.${kind}`]!.bytes / 1e6;

  it('weighs what a download may: the theme under 1.5 MB, what a file waits for (its own and its suite) under 3, all it asks for under 5.3 (free flight 5.9), the whole under 18 (29 in the fallback)', () => {
    for (const [f, x] of Object.entries(man.files)) expect(statSync(join(dir, f)).size, f).toBe(x.bytes);
    expect(mb('theme')).toBeLessThan(1.5);
    // A file waits for its own piece and its suite; the stings come with the title, and the rest while the suite plays.
    for (const id of Object.keys(SUITE_OF)) {
      const waits = mb(pieceOfFile(id)) + mb(SUITE_OF[id]!);
      expect(waits, id).toBeLessThan(3);
      const more = mb('ends') + (ACTION[id] ? mb('action') : 0) + (id === 'm6' ? mb('epilogue') : 0) + (id === 'free' ? mb('places') : 0);
      expect(waits + mb('stings') + more, id).toBeLessThan(id === 'free' ? 5.9 : 5.3);
    }
    const all = (kind: 'opus' | 'mp3') => Object.keys(man.pieces).reduce((a, p) => a + mb(p, kind), 0);
    expect(all('opus')).toBeLessThan(18);
    expect(all('mp3')).toBeLessThan(29);
  });

  it('is at its levels: the theme and the ends −16 LUFS, a section −23, each layer of trouble its own, and nothing over −1.5 dBTP', () => {
    for (const [p, x] of Object.entries(man.pieces)) for (const [n, c] of Object.entries(x.clips)) expect(c.peak, `${p}/${n}`).toBeLessThan(-1.5);
    expect(theme!.clips.theme!.lufs).toBeCloseTo(-16, 0);
    for (const c of Object.values(ends!.clips)) expect(Math.abs(c.lufs + 16)).toBeLessThan(0.3);
    expect(Math.abs(action!.clips.theme!.lufs + 17)).toBeLessThan(0.3);
    for (const s of [day!, night!]) for (const [n, c] of Object.entries(s.clips)) expect(Math.abs(c.lufs - (c.rung ? [-28.5, -23.5, -23][c.rung - 1]! : -23)), n).toBeLessThan(0.3);
  });

  it('has each file’s opening and the credits at the theme’s level, the evening and the epilogue a little under, the briefing sheet under those, and every own section at the suite’s', () => {
    const at = (p: string, c: string) => man.pieces[p]!.clips[c]!.lufs;
    for (const id of Object.keys(SUITE_OF)) expect(Math.abs(at(pieceOfFile(id), 'open') + 16), id).toBeLessThan(0.3);
    expect(Math.abs(at('credits', 'theme') + 16)).toBeLessThan(0.3);
    expect(Math.abs(at('epilogue', 'theme') + 17)).toBeLessThan(0.3);
    expect(Math.abs(at(EVENING.piece, EVENING.clip) + 18)).toBeLessThan(0.3);
    expect(Math.abs(at('briefing', 'theme') + 20)).toBeLessThan(0.3);
    // A file's own section and a place's: the suite's level, tempo, length and one of its sets of changes.
    const own = [...Object.keys(SUITE_OF).filter((f) => f !== 'free').map((f) => [f, 'own', SUITE_OF[f]!] as const), ...Object.keys(man.pieces.places!.clips).filter((c) => c !== EVENING.clip).map((c) => ['places', c, 'day'] as const)];
    expect(own.length).toBe(16);
    for (const [p, c, suite] of own) {
      const x = man.pieces[p]!.clips[c]!;
      const s = man.pieces[suite]!;
      const like = Object.values(s.clips)[0]!;
      expect(Math.abs(x.lufs + 23), `${p}/${c}`).toBeLessThan(0.3);
      expect([x.bars, barOf(man.pieces[p]!, x)], `${p}/${c}`).toEqual([like.bars, barOf(s, like)]);
      expect(Object.values(s.clips).filter((y) => y.rung && y.plan === x.plan).length, `${p}/${c}`).toBe(3);
    }
  });

  it('has suites whose sections and layers fit bar for bar, two sets of changes each, and in each something without a tune', () => {
    expect(barOf(day!, day!.clips.amble!)).toBeCloseTo(barOf(night!, night!.clips.lamps!), 9);
    for (const s of [day!, night!]) {
      const all = Object.values(s.clips);
      const sections = all.filter((c) => !c.rung);
      const plans = [...new Set(sections.map((c) => c.plan))];
      expect(sections.length).toBe(6);
      expect(plans.length).toBe(2);
      for (const c of all) expect([c.bars, barOf(s, c)]).toEqual([16, barOf(s, all[0]!)]);
      for (const plan of plans) {
        expect(sections.some((c) => c.plan === plan && !c.tune), plan).toBe(true);
        expect(all.filter((c) => c.plan === plan && c.rung).map((c) => c.rung).sort()).toEqual([1, 2, 3]);
      }
    }
  });

  it('is cut on bar lines into parts of a few bars that follow one another without a gap', () => {
    for (const [p, x] of Object.entries(man.pieces)) for (const [n, c] of Object.entries(x.clips)) {
      let bar = 0;
      for (const [i, part] of c.parts.entries()) {
        expect(part.bar, `${p}/${n}`).toBe(bar);
        bar += part.bars;
        // Long enough to reach the next one's join, whatever its place.
        if (i < c.parts.length - 1) expect(man.mark.at + part.at + part.bars * barOf(x, c) + man.join / 2 - part.long, `${p}/${n} ${i}`).toBeLessThan(0.0015);
        for (const kind of ['opus', 'mp3'] as const) expect(part[kind]![0] + part[kind]![1]).toBeLessThanOrEqual(man.files[`${p}.${kind}`]!.bytes);
      }
      expect(bar, `${p}/${n}`).toBe(c.bars);
    }
  });

  it('has everything the player and the plan ask of it by name', () => {
    for (const c of STING_CLIPS) expect(Object.keys(stings!.clips), c).toContain(c);
    for (const [t, i] of Object.entries(TRACKS)) if (i.piece) {
      expect(man.pieces[i.piece], t).toBeDefined();
      if (i.clip) expect(man.pieces[i.piece]!.clips[i.clip], t).toBeDefined();
    }
    for (const [place, w] of Object.entries(PLACE_WISH)) expect(place.endsWith(':late') ? night!.clips[w] : man.pieces[w.split('/')[0]!]!.clips[w.split('/')[1]!], place).toBeDefined();
  });
});

describe('the live bands’ instruments', () => {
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
        expect(Math.abs(cents), `${name} ${nameOf(midi)}: ${got.toFixed(1)} Hz for ${want.toFixed(1)}`).toBeLessThan(12);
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

describe('the live bands’ tunes', () => {
  it('keeps the lead between C4 and C6 and the bass between E1 and G3, and nothing sustained above 2 kHz', () => {
    for (const c of ALL) {
      for (const p of c.parts) {
        for (const e of p.evs) {
          if (p.role === 'lead') expect(e.midi, `${c.name} lead ${p.inst} ${nameOf(e.midi)}`).toBeGreaterThanOrEqual(60);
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
    const c = CUES.radio_beat!;
    expect(barSoundings(c, 3, 0)).toEqual(barSoundings(c, 3, 0));
    const a = renderBar(c, 3, new NoteCache(SR));
    const b = renderBar(c, 3, new NoteCache(SR));
    expect(b.left).toEqual(a.left);
  });
});
