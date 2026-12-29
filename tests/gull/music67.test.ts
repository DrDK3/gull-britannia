/**
 * (score67; overture) The bands in the scene: no bar heard twice within three minutes in anything that plays on, no number
 * the same twice running, their recorded notes; and what the music is told of a file's turn, a place and a wireless.
 * docs/sound/music.md has the why.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { barSeconds, barSoundings, type Cue } from '../../src/gull/app/sound/music/arrange';
import { cueByName } from '../../src/gull/app/sound/music/catalogue';
import { CUES, RADIO, TAKES } from '../../src/gull/app/sound/music/cues';
import { hz } from '../../src/gull/app/sound/music/dsp';
import { INSTRUMENTS, type InstName } from '../../src/gull/app/sound/music/instruments';
import { fundamental, lufs } from '../../src/gull/app/sound/music/meter';
import { NoteCache, renderCue } from '../../src/gull/app/sound/music/mix';
import { MusicPlayer, RADIO_CAPTIONS } from '../../src/gull/app/sound/music/player';
import { PACKS, PACK_BYTES, PACK_NAMES, dropPacks, hasVoice, packsHere, takePacks } from '../../src/gull/app/sound/music/recorded';
import { END_TRACKS, PLACE_WISH, TRACKS, isFileTrack, radioPlace, titleFor } from '../../src/gull/app/sound/score';
import { PLACES_APART_S, PLACES_WITH_MUSIC, PLACE_AGAIN_S, ScoreWatch, TURNS, TURN_NEWS_S, WIRELESSES, WIRELESS_EARSHOT, wirelessAt, type ScoreFacts } from '../../src/gull/app/sound/scoreWatch';
import { PLACES, SHORE_NAME } from '../../src/gull/game/places';
import { OPERATION_IDS } from '../../src/gull/game/operations';

const SR = 48000;

/** A bar as it is heard: who plays what, at which eighth of which beat. */
const heardAs = (c: Cue, bar: number, rung = 0): string => {
  const spb = barSeconds(c, c.loop ? bar % c.bars : bar) / c.beatsPerBar;
  return barSoundings(c, bar, rung)
    .map((s) => `${s.inst}${s.midi}@${Math.round((s.t / spb) * 8)}`)
    .sort()
    .join(' ');
};

describe('no bar twice', () => {
  /** The shortest time between two like bars of `bars` of a cue played on end (s). */
  const soonest = (c: Cue, bars: number, rung = 0) => {
    const last = new Map<string, number>();
    let at = 0;
    let least = Infinity;
    for (let b = 0; b < bars; b++) {
      const k = heardAs(c, b, rung);
      if (k && last.has(k)) least = Math.min(least, at - last.get(k)!);
      last.set(k, at);
      at += barSeconds(c, c.loop ? b % c.bars : b);
    }
    return least;
  };

  it('within three minutes of a band that plays on in the scene', () => {
    for (const name of ['m2', 'folk']) {
      const c = CUES[name]!;
      expect(soonest(c, c.bars * ((c.again?.length ?? 0) + 2)), name).toBeGreaterThanOrEqual(180);
    }
  });

  it('nor at all in the wireless’s numbers, which are played once', () => {
    for (const name of RADIO) expect(soonest(CUES[name]!, CUES[name]!.bars), name).toBe(Infinity);
  });

  it('and a number heard again is another take of it, three before the first comes back', () => {
    for (const name of RADIO) {
      const takes = Array.from({ length: TAKES }, (_, k) => cueByName(k ? `${name}#${k}` : name)!);
      const as = takes.map((c) => barSoundings(c, 0, 0).map((s) => `${s.inst}${s.midi} ${s.t.toFixed(4)} ${s.vel.toFixed(3)}`).join());
      expect(new Set(as).size, name).toBe(TAKES);
    }
  });
});

describe('the recorded notes', () => {
  const file = (p: string) => new Uint8Array(readFileSync(join(__dirname, `../../public/music/${p}.wav`)));
  beforeAll(() => {
    expect(takePacks(Object.fromEntries(PACK_NAMES.map((p) => [p, file(p)])))).toBe(PACK_NAMES.length);
  });
  afterAll(dropPacks);
  const voices = [...new Set(Object.values(PACKS).flatMap((p) => p.notes.map((n) => n[0])))] as InstName[];

  it('weigh under 2 MB', () => {
    expect(PACK_BYTES).toBeLessThan(2_000_000);
    expect(packsHere()).toBe(PACK_NAMES.length);
  });

  it('are in tune, begin and end at nothing, do not click, and are the same every time', () => {
    for (const name of [...voices, 'twang'] as InstName[]) {
      const ins = INSTRUMENTS[name];
      const [lo, hi] = ins.range;
      for (const midi of ins.unpitched ? [60] : [lo + 2, Math.round((lo + hi) / 2), hi - 2]) {
        const x = ins.render({ midi, dur: 1.2, vel: 0.7, seed: 1 }, SR);
        expect(x[0], name).toBe(0);
        expect(x[x.length - 1], name).toBe(0);
        const peak = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
        expect(peak, name).toBeGreaterThan(0.01);
        expect(peak, name).toBeLessThan(1);
        expect(x.subarray(0, SR / 2000).reduce((a, v) => Math.max(a, Math.abs(v)), 0), name).toBeLessThan(0.5 * peak);
        expect(ins.render({ midi, dur: 1.2, vel: 0.7, seed: 1 }, SR), name).toEqual(x);
        if (ins.unpitched) continue;
        const got = fundamental(x, SR, hz(midi) / 1.6, hz(midi) * 1.6, 0.15);
        expect(Math.abs(1200 * Math.log2(got / hz(midi))), `${name} ${midi}: ${got.toFixed(1)}`).toBeLessThan(12);
      }
    }
  });

  it('are not taken if they are not what they should be, and then the models play as loud, within 3 LU', () => {
    expect(hasVoice('ebass')).toBe(true);
    const on = (n: string) => lufs(renderCue(CUES[n]!, new NoteCache(SR, 64 << 20), { count: 8 }), SR);
    const names = ['radio_beat', 'radio_polka', 'radio_late'];
    const real = names.map(on);
    dropPacks();
    expect(takePacks({ bass: file('bass').subarray(100), nothing: new Uint8Array(9) })).toBe(0);
    expect(hasVoice('ebass')).toBe(false);
    names.map(on).forEach((l, i) => expect(Math.abs(l - real[i]!), names[i]).toBeLessThan(3));
  }, 120_000);
});

describe('what is heard when', () => {
  it('a file’s two tracks are the file’s, the ends and the title are not, and the title is the one theme', () => {
    expect(['m9', 'm9out', 'free', 'm1'].every(isFileTrack)).toBe(true);
    for (const n of Object.keys(TRACKS)) if (/^(title|results|credits|epilogue|parade|folk)/.test(n)) expect(isFileTrack(n), n).toBe(false);
    expect(END_TRACKS).toContain('results_m9');
    expect(titleFor([])).toBe('title');
    expect(titleFor(['m1', 'm2', 'm3', 'm4'])).toBe('title');
  });

  it('every file but the parade has a turn, by an order it has', () => {
    for (const id of OPERATION_IDS) if (/^m\d$/.test(id) && id !== 'm2') {
      expect(TURNS[id]?.length, id).toBeGreaterThan(0);
      const src = readFileSync(join(__dirname, `../../src/gull/game/${id}.ts`), 'utf8');
      for (const o of TURNS[id]!) expect(src, `${id} ${o}`).toContain(`addObjective('${o}'`);
    }
  });

  it('every place with music is in the gazetteer, in one country only, and has a section it would like, by day and after dark', () => {
    const known = new Set([...PLACES.map((p) => p.id), ...Object.keys(SHORE_NAME)]);
    const seen = new Set<string>();
    expect(Object.keys(PLACE_WISH).sort()).toEqual(Object.keys(PLACES_WITH_MUSIC).flatMap((c) => [c, `${c}:late`]).sort());
    for (const ids of Object.values(PLACES_WITH_MUSIC)) {
      for (const id of ids) {
        expect(known, id).toContain(id);
        expect(seen, id).not.toContain(id);
        seen.add(id);
      }
    }
  });

  const facts = (o: Partial<ScoreFacts>): ScoreFacts => ({ file: 'free', done: () => false, dark: false, quiet: true, ...o });
  const run = (w: ScoreWatch, secs: number, f: ScoreFacts, can = true) => {
    const played: string[] = [];
    let gave = 0;
    for (let t = 0; t < secs; t += 0.25) w.step(0.25, f, (c) => can && !!played.push(c), () => gave++);
    return { played, gave };
  };

  it('a turn is heard once, while it is news, and never over anything', () => {
    const lunch = facts({ file: 'm1', done: (o) => o === 'lunch' });
    expect(run(new ScoreWatch(), 200, lunch).played).toEqual(['turn_m1']);
    expect(run(new ScoreWatch(), 200, facts({ file: 'm1' })).played).toEqual([]);
    const w = new ScoreWatch();
    const busy = run(w, TURN_NEWS_S + 1, { ...lunch, quiet: false });
    expect(busy.played).toEqual([]);
    expect(busy.gave).toBeGreaterThan(0);
    expect(run(w, 60, lunch).played).toEqual([]);
  });

  it('a place is heard as the gull comes to it, and not again for ten minutes', () => {
    const w = new ScoreWatch();
    const castle = facts({ place: 'dartmouth-castle' });
    expect(run(w, 3, castle).played).toEqual([]);
    expect(run(w, PLACE_AGAIN_S - 5, castle).played).toEqual(['place_castle']);
    // Two places' music are never close together.
    const v = new ScoreWatch();
    expect(run(v, 10, facts({ place: 'butterwalk' })).played).toEqual(['place_town']);
    expect(run(v, PLACES_APART_S - 20, facts({ place: 'college', dark: true })).played).toEqual(['hour:late']); // The hour is told as it changes: the suite is the night's.
    expect(run(v, 30, facts({ place: 'college', dark: true })).played).toEqual(['place_college:late']);
    expect(run(new ScoreWatch(), 60, facts({ file: 'm3', place: 'butterwalk' })).played).toEqual([]);
  });

  it('a wireless is heard near it, on the side it is on, and not where the band plays', () => {
    const w = WIRELESSES.find((x) => x.id === 'dolphin')!;
    const at = (de: number, dn: number, yaw = 0) => wirelessAt({ e: w.e + de, n: w.n + dn, h: w.h }, yaw, false);
    expect(at(1, 0)).toMatchObject({ near: 1, id: 'dolphin' });
    expect(at(WIRELESS_EARSHOT + 1, 0).near).toBe(0);
    // The set is to the west of an ear that looks north: on the left; looking south, on the right.
    expect(at(10, 0).pan).toBeLessThan(-0.9);
    expect(at(10, 0, Math.PI).pan).toBeGreaterThan(0.9);
    const g = WIRELESSES.find((x) => x.notWithBand)!;
    expect(wirelessAt(g, 0, true).near).toBe(0);
    expect(wirelessAt(g, 0, false).near).toBe(1);
  });

  it('the wireless has a programme, each number in its turn and in another take the next time', () => {
    const heard: string[] = [];
    for (let t = 0; t < 500; t += 0.5) {
      const x = radioPlace(t);
      expect(x.wait).toBeGreaterThanOrEqual(0);
      expect(x.wait).toBeLessThan(13);
      const k = `${x.name}#${x.round}`;
      if (heard.at(-1) !== k) heard.push(k);
    }
    expect(heard.slice(0, 5)).toEqual([`${RADIO[0]}#0`, `${RADIO[1]}#0`, `${RADIO[2]}#0`, `${RADIO[0]}#1`, `${RADIO[1]}#1`]);
    for (const n of RADIO) expect(RADIO_CAPTIONS[n], n).toMatch(/^A wireless: [^!]+$/);
  });

  it('the ladder going up and down on File 9’s way out does not take it back to the opening', () => {
    const p = new MusicPlayer();
    p.setFile('m9');
    p.music('m9');
    p.music('m9out');
    p.music('chase');
    expect(p.trackNow).toBe('m9out');
    p.music('mission');
    expect(p.trackNow).toBe('m9out');
    p.music('m9');
    expect(p.trackNow).toBe('m9');
    p.setFile('m3');
    expect(p.trackNow).toBe('m3');
    // The end sheets.
    p.finish('complete', 'm9');
    expect(p.trackNow).toBe('results_m9');
    p.finish('compromised', 'm3', true);
    expect(p.trackNow).toBe('results_carried');
  });
});
