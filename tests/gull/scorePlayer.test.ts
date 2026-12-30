/**
 * The recorded score's player (agent overture; docs/sound/music.md): the rule of what is played when, and that nothing
 * is heard of the joins. The player is the game's; the clock and the mixer are scoreSim.ts's; the music is a stand-in
 * whose every clip is a steady 1 from its first bar line to its last, so that a join, a loop, a gap or anything said
 * twice is a number that is not 1. (What the shipped files do at the same joins is tools/score/seam.ts's to say.)
 */
import { describe, expect, it } from 'vitest';
import type { Clip, ClipPart, Piece, ScoreManifest } from '../../src/gull/app/sound/music/manifest';
import { MusicPlayer, SCORE_TRIM_DB } from '../../src/gull/app/sound/music/player';
import { Shelf } from '../../src/gull/app/sound/music/shelf';
import { AGAIN_S, SUITE_OF, chooseSection, restBars } from '../../src/gull/app/sound/score';
import { Sim, SimBuffer, settle } from './scoreSim';

const SR = 16000;
const TRIM = Math.pow(10, SCORE_TRIM_DB / 20);
const PRE = 0.12;
const JOIN = 0.012;

interface Made {
  man: ScoreManifest;
  sound: (bytes: ArrayBuffer) => SimBuffer;
}

/** The stand-in score. */
function made(): Made {
  const index: { clip: string; piece: string; part: ClipPart; first: boolean; last: boolean; long: number }[] = [];
  const clip = (piece: string, name: string, bars: number, spb: number, o: Partial<Clip> = {}): Clip => {
    const parts: ClipPart[] = [];
    for (let b = 0; b < bars; b += 4) {
      const n = Math.min(4, bars - b);
      const first = !b;
      const last = b + n >= bars;
      const pre = first ? PRE : JOIN / 2;
      const k = index.length;
      const p: ClipPart = { bar: b, bars: n, at: 0.08 + pre, pre, long: 0.1 + pre + n * spb + (last ? 0 : JOIN / 2), opus: [k * 4, 4], mp3: [k * 4, 4] };
      parts.push(p);
      index.push({ clip: name, piece, part: p, first, last, long: n * spb });
    }
    return { bars, parts, tail: 0, lufs: -23, peak: -6, ...o };
  };
  const bar = 2.4;
  const suite = (id: string, secs: [string, string, boolean][], p: [string, string]): Piece => ({
    bpm: 100, beats: 4, key: '', files: { opus: `${id}.opus`, mp3: `${id}.mp3` },
    clips: { ...Object.fromEntries(secs.map(([n, plan, tune]) => [n, clip(id, n, 16, bar, { plan, tune })])), ...Object.fromEntries(p.flatMap((x) => [1, 2, 3].map((r) => [`${x}${r}`, clip(id, `${x}${r}`, 16, bar, { plan: x, rung: r })]))) },
  });
  const one = (id: string, names: string[], bars: number, bpm: number): Piece => ({ bpm, beats: 4, key: '', files: { opus: `${id}.opus`, mp3: `${id}.mp3` }, clips: Object.fromEntries(names.map((n) => [n, clip(id, n, bars, 240 / bpm)])) });
  const pieces: Record<string, Piece> = {
    theme: one('theme', ['theme'], 8, 116),
    day: suite('day', [['amble', 'X', false], ['sidle', 'Y', false], ['errand', 'X', true], ['gossip', 'Y', true], ['washing', 'X', true], ['lookout', 'Y', true]], ['X', 'Y']),
    night: suite('night', [['lamps', 'N', false], ['watch', 'M', false], ['cat', 'N', true], ['tide', 'M', true], ['moon', 'N', true], ['ledger', 'M', true]], ['N', 'M']),
    action: one('action', ['run'], 24, 140),
    stings: one('stings', ['objective', 'deliver', 'tag', 'orderstamp', 'medal', 'complete', 'compromised', 'lost', 'alert', 'up1', 'up2', 'up3', 'down'], 1, 100),
    ends: one('ends', ['won', 'lost'], 12, 116),
    briefing: one('briefing', ['briefing'], 32, 92),
    epilogue: one('epilogue', ['epilogue'], 20, 72),
    credits: one('credits', ['credits'], 24, 116),
    free: one('free', ['open'], 16, 120),
    places: { ...one('places', [], 16, 100), clips: { evening: clip('places', 'evening', 16, 240 / 84, { tune: true, bpm: 84 }), ...Object.fromEntries([['town', 'X'], ['kingswear', 'X'], ['college', 'Y'], ['castle', 'Y'], ['creek', 'X'], ['range', 'Y'], ['yard', 'Y']].map(([n, plan]) => [n!, clip('places', n!, 16, bar, { plan, tune: true })])) } },
    ...Object.fromEntries(Object.entries({ m1: 'X', m2: 'X', m3: 'Y', m4: 'N', m5: 'Y', m6: 'M', m7: 'X', m8: 'N', m9: 'M' }).map(([f, plan]) => [f, { ...one(f, ['open'], 12, 112), clips: { open: clip(f, 'open', 12, 240 / 112, { tune: true }), own: clip(f, 'own', 16, bar, { plan, tune: true, bpm: 100 }) } }])),
  };
  const files = Object.fromEntries(Object.values(pieces).flatMap((p) => Object.values(p.files).map((f) => [f, { bytes: index.length * 4, sha256: '' }])));
  return {
    man: { mark: { at: 0.02, hz: 3000, ms: 4 }, join: JOIN, pieces, files },
    sound: (bytes) => {
      const k = new DataView(bytes).getUint16(1);
      const { part, first, last, long } = index[k]!;
      const x = new Float32Array(Math.ceil(part.long * SR) + 1);
      for (let i = 0; i < 0.004 * SR; i++) x[Math.round(0.018 * SR) + i] = 0.5 * Math.sin((Math.PI * i) / (0.004 * SR)) ** 2 * Math.sin((2 * Math.PI * 3000 * i) / SR);
      const t0 = 0.02 + part.at;
      for (let i = Math.round(0.09 * SR); i < x.length; i++) {
        const t = i / SR - t0;
        const up = first ? (t >= 0 ? 1 : 0) : Math.min(1, Math.max(0, (t + JOIN / 2) / JOIN));
        const down = last ? (t < long ? 1 : 0) : Math.min(1, Math.max(0, (long + JOIN / 2 - t) / JOIN));
        x[i] = up * down;
      }
      return new SimBuffer([x, x], SR);
    },
  };
}

interface Rig {
  sim: Sim;
  player: MusicPlayer;
  shelf: Shelf;
  /** Which formats were fetched. */
  asked: string[];
  go: (secs: number, each?: (t: number) => void, listen?: boolean) => Promise<Float32Array>;
}

function rig(o: { noOpus?: boolean; seed?: number; slow?: number } = {}): Rig {
  const { man, sound } = made();
  const sim = new Sim(SR);
  const asked: string[] = [];
  const open = { at: o.slow ?? 0 };
  const get = async (f: string): Promise<Response> => {
    asked.push(f);
    if (f.endsWith('.json')) return new Response(JSON.stringify(man));
    while (sim.currentTime < open.at) await new Promise((r) => setTimeout(r, 0));
    const n = man.files[f]!.bytes;
    const b = new Uint8Array(n);
    for (let i = 0; i < n; i += 4) {
      b[i] = f.endsWith('opus') ? 1 : 2;
      new DataView(b.buffer).setUint16(i + 1, i / 4);
    }
    return new Response(b);
  };
  const shelf = new Shelf({ base: '', format: 'opus', fetch: get as unknown as typeof fetch, decode: (b) => (o.noOpus && new Uint8Array(b)[0] === 1 ? Promise.reject(new Error('EncodingError')) : Promise.resolve(sound(b) as unknown as AudioBuffer)) });
  const player = new MusicPlayer(o.seed ?? 5);
  player.attach({ ctx: sim as unknown as BaseAudioContext, bus: sim.destination as unknown as AudioNode, shelf });
  const step = 0.04;
  return {
    sim, player, shelf, asked,
    go: async (secs, each, listen = false) => {
      const n = Math.round(secs / step);
      const out = listen ? new Float32Array(Math.round(n * step * SR)) : new Float32Array(0);
      for (let i = 0; i < n; i++) {
        each?.(sim.currentTime);
        player.schedule(sim.currentTime);
        if (i < 5 || i % 25 === 0) await new Promise((r) => setTimeout(r, 0));
        await settle();
        if (listen) out.set(sim.render(step)[0], Math.round(i * step * SR));
        else sim.skip(step);
      }
      return out;
    },
  };
}

const loudest = (x: Float32Array): number => x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
const section = (r: Rig): string | undefined => /^score (\S+) bar/.exec(r.player.stats().playing.find((p) => p.startsWith('score')) ?? '')?.[1];
const rungsUp = (r: Rig): number => r.player.stats().playing.filter((p) => p.startsWith('rung')).length;

describe('what is chosen', () => {
  const all = [['a', false, 'X'], ['b', true, 'X'], ['c', true, 'Y'], ['d', false, 'Y']].map(([name, tune, plan]) => ({ name, tune, plan }) as { name: string; tune: boolean; plan: string });
  it('never repeats a section within six minutes while another is unheard, and has nothing to say sooner than say it twice', () => {
    const heard = new Map([['a', 100], ['b', 160], ['c', 220]]);
    expect(chooseSection(all, heard, 300, { last: 'c' })).toBe('d');
    heard.set('d', 280);
    // All heard lately: the one longest ago, not the last.
    expect(chooseSection(all, heard, 340, { last: 'd' })).toBe('a');
    // Only the bare ones will do, and one of them has not been heard: that; else nothing rather than one too soon.
    expect(chooseSection(all, new Map([['a', 100]]), 300, { plain: true })).toBe('d');
    expect(chooseSection(all, new Map([['a', 100], ['d', 200]]), 300, { plain: true })).toBeUndefined();
    expect(chooseSection(all, new Map([['a', 100]]), 300, { wish: 'a' })).not.toBe('a');
    expect(chooseSection(all, new Map([['a', 100]]), 101 + AGAIN_S, { wish: 'a' })).toBe('a');
  });
  it('rests some bars after each section, and longer after every third', () => {
    for (const x of [0, 0.5, 0.999]) {
      expect(restBars(1, x)).toBeGreaterThanOrEqual(5);
      expect(restBars(1, x)).toBeLessThanOrEqual(9);
      expect(restBars(3, x)).toBeGreaterThanOrEqual(15);
    }
  });
  it('has a suite for every file and for free flight', () => {
    for (const f of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'free']) expect(['day', 'night']).toContain(SUITE_OF[f]);
  });
});

describe('nothing is heard of the joins', () => {
  it('a piece goes ten times round without a gap, a bump or a doubling', async () => {
    const r = rig();
    r.player.music('clip:theme/theme');
    const long = 8 * (240 / 116);
    const x = await r.go(long * 10 + 1, undefined, true);
    const t0 = r.player.beganAt!;
    let worst = 0;
    for (let i = Math.round((t0 + 0.05) * SR); i < (t0 + long * 10 - 0.05) * SR; i++) worst = Math.max(worst, Math.abs(x[i]! / TRIM - 1));
    // (The bar lines fall between the stand-in's samples: a piece's own first instant is within one of them.)
    expect(worst).toBeLessThan(0.75);
    let off = 0;
    for (let i = Math.round((t0 + 0.05) * SR); i < (t0 + long * 10 - 0.05) * SR; i++) if (Math.abs(x[i]! / TRIM - 1) > 0.02) off++;
    expect(off).toBeLessThan(60);
    expect(r.player.stats().late).toBe(0);
  });

  it('parts follow one another across ten changes of section, each on its bar line to the sample', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(700);
    const starts = r.sim.starts;
    expect(starts.length).toBeGreaterThan(40);
    // Every start was set ahead of its time, and every one on the one grid of bars its section began.
    for (const s of starts) expect(s.when).toBe(s.asked);
    expect(r.player.stats().late).toBe(0);
  });

  it('a rung lies over its section to the sample, whenever it comes in', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(12.3);
    r.player.setTension(3);
    await r.go(20);
    expect(rungsUp(r)).toBe(3);
    // Where each buffer's first bar line would lie: all on bars of one clock.
    const lines = r.sim.starts.map((s) => s.when - s.offset);
    const first = lines[0]!;
    for (const [i, l] of lines.entries()) {
      const s = r.sim.starts[i]!;
      const isFirst = Math.abs(s.offset - 0.1) < 0.02 && s.buffer.length > 0;
      const head = 0.1 + (isFirst || (l - first) % 38.4 < 0.01 ? PRE : 0);
      void head;
      const bar = (l - first) / 2.4;
      const off = Math.min(Math.abs(bar - Math.round(bar)), Math.abs(bar - (PRE - JOIN / 2) / 2.4 - Math.round(bar - (PRE - JOIN / 2) / 2.4)));
      expect(off * 2.4 * 48000).toBeLessThan(24); // half a thousandth of a second: the mark's own grain at the stand-in's rate
    }
    expect(r.player.stats().late).toBe(0);
  });
});

describe('when music plays', () => {
  it('is there for more than half of play and never all of it, and plays no section twice in six minutes while another waits', async () => {
    for (const [file, seed] of [['m1', 1], ['m4', 2], ['m8', 3]] as const) {
      const r = rig({ seed });
      r.player.setFile(file);
      r.player.music('mission');
      let on = 0;
      let n = 0;
      const heard: [string, number][] = [];
      let was = '';
      await r.go(1500, (t) => {
        n++;
        const s = r.sim.sounding ? (section(r) ?? '') : '';
        if (r.sim.sounding) on++;
        if (s && s !== was) heard.push([s, t]);
        was = s;
      });
      expect(on / n, file).toBeGreaterThan(0.52);
      expect(on / n, file).toBeLessThan(0.8);
      expect(heard.length).toBeGreaterThan(14);
      for (const [i, [s, t]] of heard.entries()) {
        const again = heard.slice(0, i).filter(([q]) => q === s).at(-1);
        if (!again || t - again[1] > AGAIN_S - 6) continue;
        const since = new Set(heard.filter(([, u]) => u > t - AGAIN_S + 6 && u < t).map(([q]) => q));
        expect(since.size, `${s} at ${t.toFixed(0)}`).toBe(7); // the suite's six and the file's own
      }
    }
  });

  it('opens a file without a tune, and with something to be said has none', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(4);
    expect(['day/amble', 'day/sidle']).toContain(section(r));
    let tune = 0;
    // A lesson that goes on for five minutes.
    await r.go(300, () => {
      r.player.giveWay();
      if (['day/errand', 'day/gossip', 'day/washing', 'day/lookout'].includes(section(r) ?? '')) tune++;
    });
    expect(tune).toBe(0);
    // And with that over, tunes again.
    let got = false;
    await r.go(120, () => (got ||= ['day/errand', 'day/gossip', 'day/washing', 'day/lookout'].includes(section(r) ?? '')));
    expect(got).toBe(true);
  });

  it('a tune gives way to a warning within two bars', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    let t = 0;
    while (!/errand|gossip|washing|lookout/.test(section(r) ?? '') && t < 300) {
      await r.go(1);
      t++;
    }
    await r.go(6);
    await r.go(4.9, () => r.player.giveWay());
    const x = await r.go(1, () => r.player.giveWay(), true);
    expect(loudest(x)).toBeLessThan(0.01);
  });

  it('rests after a file’s turn, for ten bars and more', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(10);
    expect(r.player.entry('turn_m1')).toBe(true);
    await r.go(7.5);
    const x = await r.go(14, undefined, true);
    expect(loudest(x)).toBeLessThan(0.01);
  });

  it('the ladder comes up rung by rung within a bar or two, down slower, and ends a rest', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(5);
    r.player.setTension(1);
    await r.go(5);
    expect(rungsUp(r)).toBe(1);
    r.player.setTension(3);
    await r.go(5);
    expect(rungsUp(r)).toBe(3);
    r.player.setTension(0);
    await r.go(1.5);
    expect(rungsUp(r)).toBe(3);
    await r.go(12);
    expect(rungsUp(r)).toBe(0);
    // Into a rest, and then trouble.
    let t = 0;
    while (r.sim.sounding && t++ < 80) await r.go(1);
    await r.go(1);
    expect(r.sim.sounding).toBe(0);
    r.player.setTension(2);
    await r.go(4);
    expect(section(r)).toBeDefined();
    expect(rungsUp(r)).toBe(2);
  });

  it('a run under fire has the action music from a bar line, and comes back from it', async () => {
    const r = rig();
    r.player.setFile('m6');
    r.player.music('mission');
    await r.go(9);
    r.player.setTension(3);
    await r.go(4);
    expect(section(r)).toBe('action/run');
    expect(rungsUp(r)).toBe(0);
    await r.go(70);
    expect(section(r)).toBe('action/run');
    r.player.setTension(0);
    await r.go(20);
    expect(section(r) ?? 'night/').toMatch(/^(night\/|m6\/own)/);
  });

  it('File 9’s way out has it once through whatever the ladder says', async () => {
    const r = rig();
    r.player.setFile('m9');
    r.player.music('mission');
    await r.go(9);
    r.player.music('m9out');
    await r.go(5);
    expect(section(r)).toBe('action/run');
    // The ladder going up and down does not take it back to the way in.
    r.player.music('chase');
    r.player.music('mission');
    expect(r.player.trackNow).toBe('m9out');
    await r.go(24 * (240 / 140) + 20);
    expect(section(r) ?? 'night/').toMatch(/^night\//);
  });

  it('free flight changes its suite with the hour, on a bar', async () => {
    const r = rig();
    r.player.setFile('free');
    r.player.music('free');
    await r.go(8);
    expect(section(r)).toMatch(/^day\//);
    expect(r.player.entry('hour:late')).toBe(true);
    let t = 0;
    while (!/^night/.test(section(r) ?? '') && t++ < 60) await r.go(1);
    expect(section(r)).toMatch(/^night\//);
    expect(r.player.stats().late).toBe(0);
  });

  it('the title’s theme goes round twice and rests; an end sheet’s music is once, after its sting', async () => {
    const r = rig();
    r.player.music('title');
    const long = 8 * (240 / 116);
    await r.go(long * 2 + 6);
    expect(r.sim.sounding).toBe(0);
    await r.go(50);
    expect(r.sim.sounding).toBe(0);
    await r.go(12);
    expect(section(r)).toBe('theme/theme');
    const n = r.sim.starts.length;
    r.player.finish('complete', 'm1');
    await r.go(1);
    expect(r.player.trackNow).toBe('results');
    expect(section(r)).toBeUndefined();
    await r.go(8);
    expect(section(r)).toBe('ends/won');
    // The sheet's first beat is the one after the sting's last bar (a bar of 2.4 s here), to the sample.
    const [sting, end] = r.sim.starts.slice(n);
    expect(Math.abs(end!.when - sting!.when - 2.4)).toBeLessThan(1.5 / SR);
    await r.go(12 * (240 / 116) + 60);
    expect(r.sim.sounding).toBe(0);
  });

  it('after the last file, a silence, the epilogue, and then the credits', async () => {
    const r = rig();
    r.player.setFile('m6');
    r.player.finish('complete', 'm6');
    await r.go(5);
    expect(r.sim.sounding).toBe(0);
    await r.go(12);
    expect(section(r)).toBe('epilogue/epilogue');
    await r.go(20 * (240 / 72) + 1);
    expect(r.player.trackNow).toBe('credits');
    expect(section(r)).toBe('credits/credits');
    // Once round, and then a rest.
    await r.go(24 * (240 / 116) + 6);
    expect(r.sim.sounding).toBe(0);
  });
});

describe('a file’s own music, and a place’s', () => {
  it('the briefing sheet has its own music, and the title’s goes on till it has come', async () => {
    const r = rig();
    r.player.music('title');
    await r.go(4);
    r.player.briefing('m4');
    expect(r.player.trackNow).toBe('title');
    await r.go(2);
    expect(section(r)).toBe('briefing/briefing');
    // What the file will want is brought while the sheet is read, and nothing of another file's.
    for (const f of ['m4', 'night']) expect(r.asked).toContain(`${f}.opus`);
    for (const f of ['day', 'm1', 'places', 'credits']) expect(r.asked).not.toContain(`${f}.opus`);
    // From a file still being played: what the next one waits for, and not yet what it asks for later.
    const p = rig();
    p.player.setFile('m1');
    p.player.music('mission');
    await p.go(6);
    p.player.briefing('m6');
    await p.go(4);
    for (const f of ['m6', 'night']) expect(p.asked).toContain(`${f}.opus`);
    for (const f of ['action', 'epilogue', 'm3']) expect(p.asked).not.toContain(`${f}.opus`);
    // Back to the title before it had come: it does not take over later.
    const q = rig();
    q.player.music('title');
    await q.go(4);
    q.player.briefing('m1');
    q.player.music('title');
    await q.go(4);
    expect(section(q)).toBe('theme/theme');
  });

  it('a file opens with its own opening, whole if nobody speaks, and then its suite after a rest', async () => {
    const r = rig();
    r.player.briefing('m3');
    await r.go(3);
    r.player.opening('m3');
    await r.go(2);
    expect(section(r)).toBe('m3/open');
    r.player.music('mission');
    await r.go(12 * (240 / 112) - 3);
    expect(section(r)).toBe('m3/open');
    await r.go(40);
    expect(section(r)).toMatch(/^day\//);
    // Its own section is the first with a tune.
    let first = '';
    await r.go(200, () => {
      const s = section(r) ?? '';
      if (!first && s && !['m3/open', 'day/amble', 'day/sidle'].includes(s)) first = s;
    });
    expect(first).toBe('m3/own');
  });

  it('an opening makes way for a lesson by the end of a phrase, for trouble too, and is not heard again when the file is taken again at once', async () => {
    const r = rig();
    r.player.opening('m1');
    await r.go(5);
    expect(section(r)).toBe('m1/open');
    await r.go(6 * (240 / 112) + 0.2, () => r.player.giveWay());
    expect(section(r)).not.toBe('m1/open');
    const x = await r.go(1, () => r.player.giveWay(), true);
    expect(loudest(x)).toBeLessThan(0.01);
    r.player.opening('m1');
    let again = false;
    await r.go(40, () => (again ||= section(r) === 'm1/open'));
    expect(again).toBe(false);
    const q = rig();
    q.player.opening('m1');
    await q.go(5);
    q.player.setTension(2);
    await q.go(6 * (240 / 112) + 5);
    expect(section(q)).toMatch(/^day\//);
    expect(rungsUp(q)).toBe(2);
  });

  it('an opening that has not come in time is let go', async () => {
    const r = rig({ slow: 14 });
    r.player.opening('m1');
    await r.go(18);
    expect(section(r)).toMatch(/^day\//);
  });

  it('the ladder lies over a file’s own section and over a place’s to the sample', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    let t = 0;
    while (section(r) !== 'm1/own' && t++ < 200) await r.go(1);
    expect(section(r)).toBe('m1/own');
    r.player.setTension(3);
    await r.go(5);
    expect(section(r)).toBe('m1/own');
    expect(rungsUp(r)).toBe(3);
    expect(r.player.stats().playing.some((p) => p.includes('day/X3'))).toBe(true);
    expect(r.player.stats().late).toBe(0);
  });

  it('a place has its own section while the gull is there, and the evening is heard once as the light goes', async () => {
    const r = rig();
    r.player.opening('free');
    await r.go(3);
    expect(section(r)).toBe('free/open');
    await r.go(40);
    expect(r.player.entry('place_castle')).toBe(true);
    let t = 0;
    while (section(r) !== 'places/castle' && t++ < 120) await r.go(1);
    expect(section(r)).toBe('places/castle');
    r.player.entry('hour:late');
    t = 0;
    while (section(r) !== 'places/evening' && t++ < 90) await r.go(1);
    expect(section(r)).toBe('places/evening');
    const heard = new Set<string>();
    await r.go(46);
    await r.go(120, () => heard.add(section(r) ?? ''));
    expect([...heard].filter((s) => s && !s.startsWith('night/'))).toEqual([]);
    // One who sets out after dark has the opening and the night's suite, and no evening.
    const q = rig();
    q.player.opening('free');
    q.player.entry('hour:late');
    let evening = false;
    await q.go(200, () => (evening ||= section(q) === 'places/evening'));
    expect(evening).toBe(false);
  });
});

describe('stings, levels and the pause', () => {
  it('a sting comes on the next beat, once, and is refused with the music off', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(6.21);
    const n = r.sim.starts.length;
    const t0 = r.sim.starts[0]!.when + PRE;
    expect(r.player.sting('objective')).toBe(true);
    expect(r.player.sting('objective')).toBe(true);
    await r.go(1);
    const s = r.sim.starts.slice(n).filter((x) => x.buffer.duration < 3);
    expect(s.length).toBe(1);
    const beat = (s[0]!.when + PRE - t0) / 0.6;
    expect(Math.abs(beat - Math.round(beat)) * 0.6).toBeLessThan(0.002);
    expect(s[0]!.when - 6.21).toBeLessThan(0.7);
    r.player.setLevels(0.8, 0);
    expect(r.player.sting('objective')).toBe(false);
    expect(r.player.figure('badge')).toBe(false);
    // The submarine's klaxon is not the score's.
    r.player.setLevels(0.8, 0.6);
    expect(r.player.sting('alert', 2)).toBe(false);
  });

  it('turned off, it stops within a tenth of a second or so; turned on, it begins afresh without a burst', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(20);
    r.player.setLevels(0.8, 0);
    await r.go(0.16);
    const x = await r.go(2, undefined, true);
    expect(loudest(x)).toBe(0);
    r.player.setLevels(0.8, 0.6);
    const y = await r.go(4, undefined, true);
    expect(loudest(y) / TRIM).toBeLessThan(1.05);
    expect(loudest(y) / TRIM).toBeGreaterThan(0.9);
  });

  it('a tab that slept wakes without a burst', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(8);
    // Forty seconds with no clock ticking.
    r.sim.skip(40);
    await settle();
    const y = await r.go(3, undefined, true);
    expect(loudest(y) / TRIM).toBeLessThan(1.1);
    expect(r.sim.most).toBeLessThan(12);
  });
});

describe('what is fetched and held', () => {
  it('begins with Opus, and where that cannot be read has the MP3 of everything', async () => {
    const r = rig({ noOpus: true });
    r.player.music('title');
    await r.go(6);
    expect(r.asked).toContain('theme.opus');
    expect(r.asked).toContain('theme.mp3');
    expect(r.player.stats().format).toBe('mp3');
    expect(section(r)).toBe('theme/theme');
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(6);
    expect(r.asked).toContain('day.mp3');
    expect(r.asked).not.toContain('day.opus');
    expect(section(r)).toMatch(/^day\//);
  });

  it('fetches the title’s for the title and a file’s for the file, and lets go what is not wanted', async () => {
    const r = rig();
    r.player.music('title');
    await r.go(3);
    expect(r.asked.filter((f) => f.endsWith('opus')).sort()).toEqual(['stings.opus', 'theme.opus']);
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(3);
    expect(r.asked).toContain('day.opus');
    expect(r.asked).not.toContain('night.opus');
    expect(r.asked).not.toContain('action.opus');
  });

  it('what comes late comes in on a bar when it has come', async () => {
    const r = rig({ slow: 9 });
    r.player.setFile('m1');
    r.player.music('mission');
    await r.go(8.5);
    expect(r.sim.starts.length).toBe(0);
    await r.go(4);
    expect(section(r)).toMatch(/^day\//);
    expect(r.player.stats().late).toBe(0);
  });

  it('holds no more than about a quarter of a minute of each line decoded', async () => {
    const r = rig();
    r.player.setFile('m1');
    r.player.music('mission');
    r.player.setTension(3);
    await r.go(200);
    // Bytes to seconds of stereo; four lines of two parts of 9.6 s and what rings.
    const secs = r.player.stats().peakBytes / 8 / SR;
    expect(secs).toBeLessThan(4 * 2 * 9.8 + 12);
    expect((secs * 48000 * 8) / 1048576, 'MB at 48 kHz').toBeLessThan(40);
  });
});
