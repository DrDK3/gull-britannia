import { describe, expect, it } from 'vitest';
import { panAt } from '../../src/gull/app/sound/fx/mix';
import { hearJet } from '../../src/gull/app/sound/fx/jets';
import { BEHIND_SHELF_DB, EAR_MOST_M, SIZE_M, aboutEar, aboutHead, earOf, endsOf, placeFor, whereSaid, type Ear } from '../../src/gull/app/sound/stage/ear';
import { LOOPS, RECIPES } from '../../src/gull/app/sound/recipes';
import { LOUD, busOf } from '../../src/gull/app/sound/fx/mix';
import { rng } from '../../src/gull/app/sound/fx/rng';
import { CLOSES_MOST_DB, Hearing, MIX, moveTime, stateOf, type Facts, type MixState } from '../../src/gull/app/sound/stage/states';
import { Placer, hasHrtf } from '../../src/gull/app/sound/stage/placer';
import { Engine } from '../../src/gull/app/sound/fx/engine';
import { FALL, RISE, nextPiece } from '../../src/gull/app/sound/stage/strand';

const DEG = Math.PI / 180;
const ME: Ear = { at: { e: 10, n: 20, h: 5 }, yaw: 0, pitch: 0 };
const from = (bearing: number, up: number, d: number) => ({ e: 10 + Math.sin(bearing * DEG) * Math.cos(up * DEG) * d, n: 20 + Math.cos(bearing * DEG) * Math.cos(up * DEG) * d, h: 5 + Math.sin(up * DEG) * d });

describe('the ear', () => {
  it('is between the eye and the gull, and never far from the eye', () => {
    const eye = { e: 0, n: 0, h: 10 };
    expect(earOf(eye, { e: 0, n: 1, h: 0 }, { e: 0, n: 6, h: 10 }).at.n).toBeCloseTo(3);
    expect(earOf(eye, { e: 0, n: 1, h: 0 }, { e: 0, n: 200, h: 10 }).at.n).toBeCloseTo(EAR_MOST_M);
    expect(earOf(eye, { e: 0, n: 1, h: 0 }).at).toEqual(eye);
    expect(earOf(eye, { e: 0, n: 1, h: 0 }, eye).at).toEqual(eye);
  });
  it('faces as the picture does, up and down too, and keeps its bearing looking straight down', () => {
    const eye = { e: 0, n: 0, h: 10 };
    expect(earOf(eye, { e: 1, n: 0, h: 0 }).yaw).toBeCloseTo(Math.PI / 2);
    expect(earOf(eye, { e: 1, n: 0, h: -1 }).pitch).toBeCloseTo(-Math.PI / 4);
    expect(earOf(eye, { e: 0.001, n: 0, h: -1 }, undefined, 2).yaw).toBe(2);
  });
  it('knows ahead, right, over and behind, whichever way it looks', () => {
    const a = aboutEar(from(0, 0, 30), ME);
    expect([a.x, a.y, a.z].map((v) => Math.round(v * 100) / 100 + 0)).toEqual([0, 0, -1]);
    expect(aboutEar(from(90, 0, 30), ME).x).toBeCloseTo(1);
    expect(aboutEar(from(0, 90, 30), ME).y).toBeCloseTo(1);
    expect(aboutEar(from(180, 0, 30), ME).z).toBeCloseTo(1);
    // In a dive what is straight below is ahead.
    expect(aboutEar(from(0, -60, 30), { ...ME, pitch: -60 * DEG }).z).toBeCloseTo(-1);
    for (const yaw of [0, 1, 4]) for (const pitch of [-1, 0, 0.7]) expect(Math.hypot(...(({ x, y, z }) => [x, y, z] as const)(aboutHead(3, -4, 12, yaw, pitch)))).toBeCloseTo(1);
  });
});

describe('a place by how the player listens', () => {
  const side = (b: number, up: number, d: number) => (Math.atan2(placeFor('speakers', aboutEar(from(b, up, d), ME)).x, -placeFor('speakers', aboutEar(from(b, up, d), ME)).z) * 2) / Math.PI;
  it('on speakers is where the approved mix had it, on the level', () => {
    for (let b = 0; b < 360; b += 15) for (const d of [2, 6, 40]) expect(side(b, 0, d)).toBeCloseTo(panAt(b * DEG, 0, d), 5);
  });
  it('on speakers is duller behind, brighter overhead, and in neither side there', () => {
    const at = (b: number, up: number) => placeFor('speakers', aboutEar(from(b, up, 30), ME));
    expect(Math.abs(at(0, 0).db) + Math.abs(at(0, 0).shelf)).toBe(0);
    expect(at(180, 0).shelf).toBeCloseTo(BEHIND_SHELF_DB);
    expect(at(180, 0).db).toBeLessThan(-1);
    expect(at(90, 85).shelf).toBeGreaterThan(3);
    expect(Math.abs(side(90, 85, 30))).toBeLessThan(0.1);
    expect(at(90, -85).shelf).toBeLessThan(-2);
  });
  it('on headphones is all the way round, and does not jump at the ear', () => {
    for (const b of [0, 90, 180, 270]) {
      const p = placeFor('headphones', aboutEar(from(b, 0, 30), ME));
      expect(p.x).toBeCloseTo(Math.sin(b * DEG));
      expect(p.z).toBeCloseTo(-Math.cos(b * DEG));
    }
    let was = placeFor('headphones', aboutHead(-0.3, 0.3, 0, 0, 0));
    for (let e = -0.3; e <= 0.3; e += 0.02) {
      const p = placeFor('headphones', aboutHead(e, 0.3, 0, 0, 0));
      expect(Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z)).toBeLessThan(0.1);
      was = p;
    }
  });
  it('for one ear is nowhere', () => expect(placeFor('one', aboutEar(from(90, 20, 30), ME))).toEqual({ x: 0, y: 0, z: -1, db: 0, shelf: 0 }));
});

describe('a large thing', () => {
  it('fills the angle its size does, and never more than a third of the way round', () => {
    const wide = (d: number, size = 40) => {
      const [a, b] = endsOf(from(30, 0, d), size, ME).map((p) => aboutEar(p, ME));
      return Math.acos(a!.x * b!.x + a!.y * b!.y + a!.z * b!.z) / DEG;
    };
    expect(wide(200)).toBeCloseTo(11.4, 0);
    expect(wide(40)).toBeCloseTo(53, 0);
    expect(wide(3)).toBeLessThan(125);
    const [l, r] = endsOf(from(0, 90, 20), 20, ME);
    expect(aboutEar(l, ME).x).toBeLessThan(0);
    expect(aboutEar(r, ME).x).toBeGreaterThan(0);
  });
  it('is one of the beds', () => expect(Object.keys(SIZE_M).filter((k) => !LOOPS[k])).toEqual([]));
});

describe('where a caption says it is', () => {
  it('says nothing for what is ahead', () => {
    const said = (b: number, up: number) => whereSaid(aboutEar(from(b, up, 30), ME));
    expect([said(0, 0), said(180, 0), said(-90, 0), said(90, 0), said(0, 80), said(0, -80)]).toEqual(['', 'behind you', 'to your left', 'to your right', 'overhead', 'below you']);
  });
});

describe('a jet over the head', () => {
  it('goes from ahead, over, to behind', () => {
    const j = (s: number) => hearJet({ key: 'a', at: { e: 10, n: 420 - 110 * s, h: 44 }, vel: { e: 0, n: -110, h: 0 }, type: 'mig21' }, ME.at, 0);
    const at = (s: number) => {
      const f = j(s).from;
      return aboutHead(f.e, f.n, f.h, 0, 0);
    };
    expect(at(0).z).toBeLessThan(-0.9);
    expect(Math.max(...[3, 3.3, 3.6, 3.9, 4.2].map((s) => at(s).y))).toBeGreaterThan(0.9);
    expect(at(8).z).toBeGreaterThan(0.9);
  });
});

describe('the mix', () => {
  const calm: Facts = { screen: 'playing', paused: false, alert: 0, seen: false, warned: false, pass: false, inside: false, afloat: false, street: false, carrying: false };
  it('follows what is so, the gravest first', () => {
    const s = (f: Partial<Facts>) => stateOf({ ...calm, ...f });
    expect(s({})).toBe('calm');
    expect(s({ street: true })).toBe('street');
    expect(s({ street: true, carrying: true })).toBe('carrying');
    expect(s({ inside: true, carrying: true })).toBe('inside');
    expect(s({ inside: true, alert: 2 })).toBe('watched2');
    expect(s({ alert: 3, warned: true })).toBe('warning');
    expect(s({ alert: 3, warned: true, seen: true })).toBe('seen');
    expect(s({ alert: 3, warned: true, seen: true, pass: true })).toBe('pass');
    expect(s({ pass: true, paused: true })).toBe('paused');
    expect(s({ screen: 'results', pass: true })).toBe('end');
    expect(s({ screen: 'title' })).toBe('title');
    expect(s({ screen: 'briefing' })).toBe('briefing');
  });
  it('never lifts the world, the gull or the music over a cue, and never quiets one', () => {
    for (const [name, m] of Object.entries(MIX)) {
      const cue = m.bus.mission ?? 0;
      expect(cue, name).toBeGreaterThanOrEqual(0);
      expect(m.bus.world ?? 0, name).toBeLessThanOrEqual(0);
      expect(m.bus.gull ?? 0, name).toBeLessThanOrEqual(1);
      expect(m.music, name).toBeLessThanOrEqual(2);
      expect(m.bus.loud ?? 0, name).toBeLessThanOrEqual(1);
    }
    // Rung by rung the harbour falls away and the men come forward.
    const w = [MIX.calm, MIX.watched1, MIX.watched2, MIX.watched3].map((m) => (m.bus.people ?? 0) - (m.bus.world ?? 0));
    expect([...w].sort((a, b) => a - b)).toEqual(w);
  });
  it('takes its time over every move: quick into trouble, slow out of it', () => {
    const all = Object.keys(MIX) as MixState[];
    for (const a of all) for (const b of all) {
      expect(moveTime(a, b), `${a} to ${b}`).toBeGreaterThan(0.05);
      expect(moveTime(a, b), `${a} to ${b}`).toBeLessThanOrEqual(3);
    }
    expect(moveTime('watched3', 'calm')).toBeGreaterThan(3 * moveTime('calm', 'watched3'));
    expect(moveTime('pass', 'paused')).toBeLessThan(0.5);
  });
});

describe('the ear under a loud thing', () => {
  it('closes at once, not for a knock, and is open again in two or three seconds', () => {
    const h = new Hearing();
    for (let i = 0; i < 10; i++) h.step(-30, 0.05);
    expect(h.now.db).toBeGreaterThan(-0.1);
    h.step(-10, 0.05);
    expect(h.now.db).toBeGreaterThan(-3);
    for (let i = 0; i < 16; i++) h.step(-10, 0.05);
    expect(h.now.db).toBeLessThan(-8);
    expect(h.now.db).toBeGreaterThanOrEqual(-CLOSES_MOST_DB);
    expect(h.now.hz).toBeLessThan(4000);
    let back = 0;
    while (h.step(-90, 0.05).db < -1) back += 0.05;
    expect(back).toBeGreaterThan(1.8);
    expect(back).toBeLessThan(3.5);
  });
  it('has its loud things on a bus of their own, that nothing closes', () => {
    for (const n of LOUD) expect(busOf(RECIPES[n]!.group, n)).toBe('loud');
  });
});

describe('a strand of pieces', () => {
  it('begins somewhere else each time, and is laid before the last has run short', () => {
    const r = rng(3);
    for (const len of [2, 4.3, 12.7]) for (const even of [false, true]) {
      let p = nextPiece(len, r, undefined, even);
      for (let i = 0; i < 200; i++) {
        const q = nextPiece(len, r, p.from, even);
        const apart = Math.abs(q.from - p.from);
        expect(Math.min(apart, len - apart)).toBeGreaterThan(0.19 * len);
        expect(q.fade).toBeLessThan(q.lasts);
        expect(q.lasts).toBeLessThan(8);
        expect(Math.abs(q.db)).toBeLessThanOrEqual(1.5);
        p = q;
      }
    }
    for (let i = 0; i < RISE.length; i++) expect(RISE[i]! ** 2 + FALL[i]! ** 2).toBeCloseTo(1);
  });
});

describe('a browser that has less', () => {
  const param = () => ({ value: 0, setTargetAtTime(v: number) { this.value = v; }, setValueAtTime(v: number) { this.value = v; }, cancelScheduledValues() {} });
  const node = (more: object = {}) => ({ gain: param(), frequency: param(), connect: (x: unknown) => x, disconnect() {}, ...more });
  const base = { createGain: () => node(), createBiquadFilter: () => node() };
  const right = placeFor('speakers', aboutEar(from(90, 0, 30), ME));
  const on = (ctx: object, how: 'speakers' | 'headphones') => {
    const p = new Placer(ctx as BaseAudioContext, how);
    p.set(right, -6, 0, 0);
    return p;
  };
  it('has a panner that does not take the distance a second time', () => {
    const made: Record<string, unknown>[] = [];
    const ctx = { ...base, createPanner: () => made[made.push(node({ positionX: param(), positionY: param(), positionZ: param() }) as Record<string, unknown>) - 1] };
    const p = on(ctx, 'headphones');
    expect(made.at(-1)!['rolloffFactor']).toBe(0);
    expect(made.at(-1)!['panningModel']).toBe('HRTF');
    expect(p.input.gain.value).toBeCloseTo(0.5, 1);
    expect(hasHrtf(ctx as unknown as BaseAudioContext)).toBe(true);
  });
  it('is moved the old way, panned the old way, or not at all, and still sounds', () => {
    let put: number[] = [];
    on({ ...base, createPanner: () => node({ setPosition: (...a: number[]) => (put = a) }) }, 'speakers');
    expect(put[0]).toBeGreaterThan(0.8);
    const side = { pan: param() };
    on({ ...base, createStereoPanner: () => node(side) }, 'speakers');
    expect(side.pan.value).toBeCloseTo(0.75);
    const none = on(base, 'speakers');
    expect(none.out).toBeDefined();
    expect(none.input.gain.value).toBeGreaterThan(0.4);
    expect(hasHrtf(base as unknown as BaseAudioContext)).toBe(false);
  });
});

describe('music in the world', () => {
  it('reaches the hall only by a gain that follows the music’s volume', () => {
    // A context that keeps nothing but who is joined to whom.
    type N = { to: N[]; kind: string; [k: string]: unknown };
    const param = () => ({ value: 1, setTargetAtTime() {}, setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {} });
    const node = (kind: string): N => {
      const base: N = { to: [], kind, connect: (x: N) => (base.to.push(x), x), disconnect: () => (base.to = []), addEventListener() {}, start() {}, stop() {} };
      for (const k of ['gain', 'frequency', 'Q', 'pan', 'positionX', 'positionY', 'positionZ', 'threshold', 'knee', 'ratio', 'attack', 'release', 'delayTime', 'offset', 'playbackRate']) base[k] = param();
      return base;
    };
    const ctx = new Proxy({ currentTime: 0, sampleRate: 48000, state: 'running' } as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : String(k).startsWith('create') ? () => node(String(k).slice(6)) : undefined) });
    const store = { get: () => undefined, warm() {}, hold() {} };
    const e = new Engine(ctx as never, store as never, node('fx') as never, {} as never, 1);
    const bus = node('music');
    const stand = e.stand('wireless', from(0, 0, 5), bus as never) as unknown as N;
    const hall = (e as unknown as { standHall: N }).standHall;
    const rev = e.hallIn as unknown as N;
    const ways: N[][] = [];
    const walk = (n: N, way: N[]) => {
      if (n === bus || n === rev) return void ways.push([...way, n]);
      for (const x of n.to) walk(x, [...way, n]);
    };
    walk(stand, []);
    expect(ways.filter((w) => w.at(-1) === bus).length).toBe(1);
    expect(ways.filter((w) => w.at(-1) === rev).length).toBe(1);
    for (const w of ways) if (w.at(-1) === rev) expect(w).toContain(hall);
  });
});
