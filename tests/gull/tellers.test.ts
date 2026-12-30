/**
 * (earshot, O-130) What each place says of itself (src/gull/game/tellers.ts): every placed sound is where the list says,
 * heard within its reach and silent beyond it; callers take turns, one at a time, the nearest ahead, the same for the
 * same seed; the cove keeps its hush; and St Saviour's clock strikes by the file's own day and does not tire.
 */
import { describe, expect, it } from 'vitest';
import { FX } from '../../src/gull/app/sound/fx/index';
import { fallOff } from '../../src/gull/app/sound/fx/mix';
import { RECIPES } from '../../src/gull/app/sound/recipes';
import { COVE } from '../../src/gull/game/cove';
import { createMission } from '../../src/gull/game/operations';
import type { FreeFlight } from '../../src/gull/game/free';
import { bedsFor, SoundWatch, type Behind, type SoundSubject } from '../../src/gull/game/soundscape';
import { AHEAD, APART_S, BUGLE, CLOCK, HERE_M, HUSH_M, SLIP, TELLERS, TELLER_CUES, TURN_S, Tellers, type Said } from '../../src/gull/game/tellers';
import { Rng } from '../../src/gull/game/rng';
import { v3, wrapAngle, type V3, type World } from '../../src/gull/game/world';
import { detour, lossOf } from '../../src/gull/app/sound/stage/between';
import { addTownsfolk } from './moverPlans';
import { realTown } from './realtown';
import { listenAt } from './soundPlaces';

const EPOCH = Date.parse('1967-06-03T12:20:00Z');
const DT = 0.1;
/** A quarter of a minute after a quarter, so that no bell is due for most of fourteen minutes. */
const CLEAR_OF_BELLS = Date.parse('1967-06-03T12:15:20Z');

/** A listener that stands or goes as it is told, with the cove's play if it is wanted. */
function ear(at: V3, o: { level?: number; windKn?: number; cove?: boolean } = {}) {
  const m = listenAt(o.level ?? 2, 'free', o.windKn ?? 9);
  m.gull.pos = { ...at };
  m.elapsed = 0;
  if (o.cove) {
    const w = realTown();
    w.solids.splice(0, w.solids.length);
    m.cove = (createMission('free', w, 1) as FreeFlight).cove;
  }
  return m;
}
/** Let `secs` go by; each step may move the gull. */
function live(m: SoundSubject, t: Tellers, secs: number, each?: (s: number) => void, windKn = 9): (Said & { t: number; cloth: boolean })[] {
  const out: (Said & { t: number; cloth: boolean })[] = [];
  for (let s = 0; s < secs; s += DT) {
    each?.(s);
    m.cove?.step(DT);
    m.elapsed = m.elapsed! + DT;
    out.push(...t.step(m, windKn).map((x) => ({ ...x, t: m.elapsed!, cloth: !!m.cove?.warned })));
  }
  return out;
}
const flat = (a: { e: number; n: number }, b: { e: number; n: number }) => Math.hypot(a.e - b.e, a.n - b.n);

describe('the places’ own sounds', () => {
  it('each has a model of its own or one the game had, and something to be seen beside it', () => {
    for (const n of TELLER_CUES) {
      expect(FX[n], n).toBeDefined();
      expect(RECIPES[n]!.group, n).not.toBe('mission');
    }
    for (const x of TELLERS) expect(x.seen.length, x.id).toBeGreaterThan(5);
    expect(new Set(TELLERS.map((x) => x.id)).size).toBe(TELLERS.length);
  });

  it('each is where the list says, heard within its reach and silent beyond it', () => {
    for (const x of TELLERS) {
      if (typeof x.at === 'function') continue;
      const lowId = /low$/.test(x.id);
      const [e, n, h] = x.at;
      const m = ear(v3(0, 0, 0), { level: lowId ? -1 : 2, cove: x.cove });
      const own = (l: Said[]) => l.filter((s) => s.id === x.id);
      const g = Math.max(m.world.waterLevel, m.world.groundAt(e, n)) + h;
      const t = () => new Tellers(3, CLEAR_OF_BELLS);
      m.gull.pos = v3(e, n + 4, g);
      const near = own(live(m, t(), 200));
      expect(near.length, `${x.id} beside it`).toBeGreaterThan(0);
      for (const s of near) expect(flat(s.at, { e, n }), x.id).toBeLessThan(0.01);
      m.gull.pos = v3(e, n + x.reach * 1.02, g);
      m.elapsed = 0;
      expect(own(live(m, t(), 200)), `${x.id} beyond its reach`).toEqual([]);
      // Whole within a few metres, and at the edge of its reach next to nothing.
      m.gull.pos = v3(e, n + x.reach * 0.93, g);
      m.gull.yaw = Math.PI;
      m.elapsed = 0;
      for (const s of own(live(m, t(), 200))) expect(s.gain + 20 * Math.log10(fallOff(x.reach * 0.93, RECIPES[x.sound]!.ref!)), `${x.id} at the edge`).toBeLessThan(-22);
    }
  });

  it('nothing sounds below decks or when a file is over', () => {
    const m = ear(v3(-446, 454, 5));
    m.completed = true;
    expect(live(m, new Tellers(1, EPOCH), 700)).toEqual([]);
  });
});

/** A gull about the lower town: from one of its places to another as a seed has it, past each a few metres off, and a rest at some. */
function wander(m: SoundSubject, seed: number): (s: number) => void {
  const r = new Rng(seed * 977 + 5);
  const places = TELLERS.filter((x) => typeof x.at !== 'function' && x.at[0] < -250 && x.at[1] < 500).map((x) => x.at as readonly [number, number, number]).concat([[-300, 27, 1], [-291, -14, 1], [-287, 104, 1]]);
  let to = v3(-300, 60, 8);
  let rest = 0;
  return () => {
    if (flat(m.gull.pos, to) < 1 && rest <= 0) {
      const p = r.pick(places);
      to = v3(p[0] + r.range(-15, 15), p[1] + r.range(-15, 15), r.range(5, 14));
      rest = r.next() < 0.4 ? r.range(5, 40) : 0;
    }
    if (rest > 0) {
      rest -= DT;
      m.gull.vel = v3(0, 0, 0);
      return;
    }
    const yaw = Math.atan2(to.e - m.gull.pos.e, to.n - m.gull.pos.n);
    m.gull.yaw = yaw;
    m.gull.vel = v3(9 * Math.sin(yaw), 9 * Math.cos(yaw), 0);
    m.gull.pos = v3(m.gull.pos.e + m.gull.vel.e * DT, m.gull.pos.n + m.gull.vel.n * DT, m.gull.pos.h + 0.02 * (to.h - m.gull.pos.h));
  };
}

describe('one caller at a time', () => {
  it('no two callers within three seconds, in ten minutes on ten seeds, and never one from behind', () => {
    let calls = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const m = ear(v3(-300, 60, 12), { cove: true });
      const t = new Tellers(seed, EPOCH);
      const go = wander(m, seed);
      let seen = 0;
      live(m, t, 600, (s) => {
        for (const c of t.log.slice(seen)) {
          const x = TELLERS.find((y) => y.id === c.id);
          if (c.d <= HERE_M || !x || typeof x.at === 'function') continue;
          const off = wrapAngle(Math.atan2(x.at[0] - m.gull.pos.e, x.at[1] - m.gull.pos.n) - m.gull.yaw!);
          expect(Math.abs(off), `${c.id} at ${c.t.toFixed(1)}`).toBeLessThan(AHEAD + 0.02);
        }
        seen = t.log.length;
        go(s);
      });
      calls += t.log.length;
      for (let i = 1; i < t.log.length; i++) {
        const [a, b] = [t.log[i - 1]!, t.log[i]!];
        if (a.id !== b.id) expect(b.t - a.t, `seed ${seed}: ${a.id} at ${a.t.toFixed(1)}, ${b.id}`).toBeGreaterThanOrEqual(APART_S - 1e-6);
        // From afar they take turns; the ferry's ramp comes down when it comes down.
        if (a.d > HERE_M && b.d > HERE_M && b.id !== 'ramp' && b.id !== 'boots') expect(b.t - a.t, `seed ${seed}: ${a.id}, ${b.id}`).toBeGreaterThanOrEqual(TURN_S[0] - 0.11);
      }
    }
    expect(calls).toBeGreaterThan(60);
  });

  it('the nearest ahead has the word, and a gull that turns its back is not called', () => {
    // Between the Boat Float (north) and the Cherub (south-west), facing each in turn.
    const spoken = (yaw: number) => {
      const m = ear(v3(-345, 330, 18), {});
      m.gull.yaw = yaw;
      const t = new Tellers(5, CLEAR_OF_BELLS);
      const x = TELLERS.find((y) => y.id === 'rowlock')!;
      m.gull.pos = v3(x.at instanceof Array ? x.at[0] : 0, 396 - 25, 4);
      live(m, t, 100);
      return t.log.map((l) => l.id);
    };
    expect(spoken(0)).toContain('rowlock');
    expect(spoken(Math.PI)).not.toContain('rowlock');
  });

  it('the same seed has the same callers, and another seed others', () => {
    const run = (seed: number) => {
      const m = ear(v3(-300, 60, 12), { cove: true });
      const t = new Tellers(seed, EPOCH);
      live(m, t, 500, wander(m, 2));
      return JSON.stringify(t.log);
    };
    expect(run(7)).toBe(run(7));
    expect(run(7)).not.toBe(run(8));
  });
});

describe('Bayard’s Cove', () => {
  it('a click for every man set down, at the board, six to fourteen seconds apart; and none while the red cloth is up', () => {
    const m = ear(v3(COVE.board[0], COVE.board[1] + 5, 4.5), { cove: true });
    const t = new Tellers(1, EPOCH);
    let up = 0;
    const heard = live(m, t, 400, () => void (up += +m.cove!.warned));
    const clicks = heard.filter((s) => s.id === 'click');
    expect(clicks.length).toBeGreaterThan(15);
    expect(clicks.some((s) => s.name === 'draughtsman_take')).toBe(true);
    expect(clicks.filter((s) => s.name === 'draughtsman_take').length).toBeLessThan(clicks.length / 3);
    const gaps = clicks.slice(1).map((c, i) => c.t - clicks[i]!.t).filter((g) => g < 15);
    expect(Math.min(...gaps)).toBeGreaterThan(5.8);
    expect(new Set(gaps.map((g) => g.toFixed(0))).size).toBeGreaterThan(4);
    // The cloth: nothing of any kind, but his boots as he goes away.
    expect(up).toBeGreaterThan(100);
    expect(heard.filter((s) => s.cloth && s.id !== 'boots' && s.id !== 'clock').map((s) => s.id)).toEqual([]);
    expect(heard.some((s) => s.id === 'boots')).toBe(true);
    expect(HUSH_M).toBeGreaterThan(40);
  });

  it('the crease comes in fives and sixes from the lieutenant’s hands, and stops when he is not folding', () => {
    const m = ear(v3(COVE.yard[0] - 3, COVE.yard[1] + 1, 4.5), { cove: true });
    m.gull.mode = 1; // A gull on its feet here is a visitor, and he puts his paper down.
    const heard = live(m, new Tellers(1, EPOCH), 130).filter((s) => s.id === 'crease');
    expect(heard.length).toBeGreaterThan(12);
    const runs: number[] = [1];
    for (let i = 1; i < heard.length; i++) if (heard[i]!.t - heard[i - 1]!.t > 2.5) runs.push(1);
      else runs[runs.length - 1]!++;
    expect(Math.max(...runs)).toBeLessThanOrEqual(6);
    expect(runs.filter((n) => n === 5 || n === 6).length).toBeGreaterThanOrEqual(2);
  });

  it('washing cracks more in a breeze, and not at all in a calm', () => {
    const cracks = (kn: number) => {
      const m = ear(v3(-309, 33, 5), { cove: true, windKn: kn });
      return live(m, new Tellers(1, EPOCH), 60, undefined, kn).filter((s) => s.id === 'washing').length;
    };
    expect(cracks(3)).toBe(0);
    expect(cracks(18)).toBeGreaterThan(1.7 * cracks(8));
  });
});

describe('the lee', () => {
  it('Bayard’s Cove and the fort’s yard are 4 dB and more off the town by the houses between; the Embankment, the Boat Float and the streets are as they were', () => {
    const w = realTown();
    addTownsfolk(w);
    for (let i = 0; i < 50; i++) w.movers.step(0.1, { waterLevel: w.waterLevel });
    const behind: Behind = (from, me) => lossOf(detour((e, n) => w.drawnTop(e, n), me, from)).db;
    const murmur = (e: number, n: number, b?: Behind) => {
      const m = listenAt(2);
      const base = Object.create(m.world) as World;
      Object.defineProperty(base, 'movers', { value: w.movers });
      (m as unknown as { world: World }).world = base;
      m.gull.pos = v3(e, n, Math.max(2, w.footAt(e, n)) + 0.4);
      const s = new SoundWatch();
      let scene = s.step(m, DT, undefined, b).scene;
      for (let i = 0; i < 40; i++) scene = s.step(m, 0.25, undefined, b).scene;
      return 20 * Math.log10(bedsFor(scene).find((x) => x.name === 'bed_town')?.gain ?? 1e-3);
    };
    const lee = (e: number, n: number) => murmur(e, n, behind) - murmur(e, n);
    expect(lee(-300.5, 31), 'beside the board').toBeLessThan(-4);
    expect(lee(-300.5, 31), 'beside the board').toBeGreaterThan(-8);
    expect(lee(-290, -13), 'the fort’s yard').toBeLessThan(-6);
    for (const [name, e, n] of [['the Embankment', -262, 420], ['the Boat Float', -317, 394], ['Foss Street', -446, 460], ['Newcomen Road', -352, 180]] as const) expect(lee(e, n), name).toBeGreaterThan(-1);
  });
});

describe('St Saviour’s clock', () => {
  const strokes = (from: string, secs: number) => {
    const m = ear(v3(-300, 330, 20));
    return live(m, new Tellers(1, Date.parse(from)), secs).filter((s) => s.id === 'clock');
  };

  it('strikes the quarters and the hour by the file’s own day', () => {
    // Free flight and File 1 begin at twenty past one by the town's clocks.
    const list = strokes('1967-06-03T12:20:00Z', 42 * 60);
    expect(list.filter((s) => s.t < 1000).map((s) => s.name)).toEqual(['clock_quarter', 'clock_quarter']);
    expect(list[0]!.t).toBeCloseTo(600, 0);
    // Quarter to: three. Two o'clock: two strokes of the great bell and no quarters before them.
    expect(list.filter((s) => s.t > 1400 && s.t < 1600)).toHaveLength(3);
    expect(list.filter((s) => s.t > 2300).map((s) => s.name)).toEqual(['clock_hour', 'clock_hour']);
    expect(strokes('1967-06-25T20:55:00Z', 400).map((s) => s.name)).toEqual(Array(10).fill('clock_hour'));
  });

  it('does not tire: at most three strokes in any ten minutes of play that begins at twenty past one', () => {
    const list = strokes('1967-06-03T12:20:00Z', 1200).map((s) => s.t);
    for (let from = 0; from < 1200; from += 30) expect(list.filter((t) => t >= from && t < from + 600).length).toBeLessThanOrEqual(3);
    expect(list.filter((t) => t < 599)).toHaveLength(0);
  });

  it('is on the tower and is gone at four hundred metres; no caller speaks while it strikes', () => {
    const m = ear(v3(CLOCK.at[0] + 410, CLOCK.at[1], 30));
    expect(live(m, new Tellers(1, EPOCH), 620).filter((s) => s.id === 'clock')).toEqual([]);
    const near = ear(v3(-374, 280, 17));
    near.gull.yaw = Math.PI;
    const t = new Tellers(2, EPOCH);
    const heard = live(near, t, 660);
    const bells = heard.filter((s) => s.id === 'clock').map((s) => s.t);
    for (const c of t.log) for (const b of bells) expect(c.t > b - APART_S && c.t < b, `${c.id} at ${c.t}`).toBe(false);
  });

  it('says nothing for a day that is jumped over', () => {
    const m = ear(v3(-300, 330, 20));
    const t = new Tellers(1, EPOCH);
    live(m, t, 5);
    m.elapsed = 3000;
    expect(t.step(m, 9)).toEqual([]);
    expect(live(m, t, 60).filter((s) => s.id === 'clock')).toEqual([]);
  });
});

describe('the rest', () => {
  it('the bugle sounds after the hour at the College, once', () => {
    const m = ear(v3(BUGLE.at[0], BUGLE.at[1] - 60, 60));
    const heard = live(m, new Tellers(1, Date.parse('1967-06-03T12:55:00Z')), 600).filter((s) => s.id === 'bugle');
    expect(heard).toHaveLength(1);
    expect(heard[0]!.t).toBeGreaterThan(300);
    expect(heard[0]!.t).toBeLessThan(360);
  });

  it('is made ready before it is wanted', () => {
    const m = ear(v3(SLIP.at[0], SLIP.at[1], 5));
    const names = new Tellers(1, EPOCH).soon(m);
    for (const n of ['ramp', 'ferry_lip', 'clock_hour', 'clock_quarter', 'change_down', 'slip_weed']) expect(names).toContain(n);
  });

  it('is stepped by the sound’s watch, and is marked as what gives way', () => {
    const m = ear(v3(-374, 262, 17));
    const w = new SoundWatch();
    w.begin(1, EPOCH);
    const cues = [];
    for (let s = 0; s < 120; s += DT) {
      m.elapsed = m.elapsed! + DT;
      cues.push(...w.step(m, DT).cues);
    }
    expect(cues.some((c) => c.name === 'bottle_crate' && c.teller)).toBe(true);
  });
});
