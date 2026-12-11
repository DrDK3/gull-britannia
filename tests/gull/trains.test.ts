/**
 * Round "trains": Kingswear's timetable on the real town's railway (src/gull/game/trains.ts). It runs on its own
 * clock and the file's seed alone; a train is at the platform, coming or going, at least every 15 minutes; the unit
 * and the through train both run, and the engine runs round; every vehicle stands on drawn rail at the rail's height,
 * never past the buffers or a signal at danger, never in another; the gates are across the road whenever a train is on
 * the crossing; a gull on the rails is hooted at and, in the end, shoved; road traffic stops at the shut gates.
 */
import { describe, expect, it } from 'vitest';
import type { MoverContext, MoverEvent } from '../../src/gull/game/movers';
import { STOCK, TIMES, Trains, type Leg } from '../../src/gull/game/trains';
import type { V3 } from '../../src/gull/game/world';
import { stockGeometry } from '../../src/gull/view/trainModels';
import { addTrains, realTrainsInput } from './trainPlans';

const DT = 1 / 30;

/** The sound a train's event names (its horn, joints, doors, whistle), if any. */
const snd = (e: MoverEvent): string | undefined => (e.type === 'horn' ? e.sound : undefined);

/** Run the trains on their own for `minutes`, calling `each` after every step. */
function run(tr: Trains, minutes: number, each?: (t: number, ev: MoverEvent[]) => void, gull?: MoverContext['gull']): MoverEvent[] {
  const all: MoverEvent[] = [];
  let t = 0;
  for (let i = 0; i < minutes * 60 / DT; i++) {
    t += DT;
    const ev: MoverEvent[] = [];
    tr.step(DT, { t, waterLevel: 0, gull, emit: (e) => ev.push(e) });
    all.push(...ev);
    each?.(t, ev);
  }
  return all;
}

const poses = (tr: Trains) => tr.movers.filter((m) => m.active).map((m) => `${m.id}:${m.pose.e.toFixed(3)},${m.pose.n.toFixed(3)},${m.pose.h.toFixed(3)}`);

describe('trains', () => {
  it('run on the file’s seed and their own clock alone', () => {
    const a = addTrains(undefined, 7);
    const b = addTrains(undefined, 7);
    const ea = run(a, 12);
    const eb = run(b, 12);
    expect(poses(a)).toEqual(poses(b));
    expect(ea.map((e) => `${snd(e)}@${e.at.e.toFixed(2)}`)).toEqual(eb.map((e) => `${snd(e)}@${e.at.e.toFixed(2)}`));
    // Another seed is another morning.
    const c = addTrains(undefined, 8);
    run(c, 12);
    expect(poses(c)).not.toEqual(poses(a));
  });

  it('keep Kingswear busy: a train arrives or leaves at least every 15 minutes; both trains run, and the engine runs round', () => {
    for (const seed of [1, 2, 3, 0x9e37]) {
      const tr = addTrains(undefined, seed);
      const legs = new Set<Leg>();
      const kingswear: number[] = [0];
      let leg = tr.leg;
      let through = false;
      let dmu = false;
      const ev = run(tr, 75, (t) => {
        if (tr.leg !== leg) {
          leg = tr.leg;
          legs.add(leg);
          if (leg === 'stand' || leg === 'out') kingswear.push(t);
          if (leg === 'stand' && tr.through) through = true;
          if (leg === 'stand' && !tr.through) dmu = true;
        }
      });
      kingswear.push(75 * 60);
      const gaps = kingswear.slice(1).map((t, i) => t - kingswear[i]!);
      expect(Math.max(...gaps) / 60, `seed ${seed}: longest wait (min)`).toBeLessThan(15);
      expect(dmu && through, `seed ${seed}: both trains`).toBe(true);
      for (const l of ['release', 'rr-out', 'rr-back', 'couple', 'stand2'] as Leg[]) expect(legs.has(l), `seed ${seed}: ${l}`).toBe(true);
      expect(tr.spads, `seed ${seed}: signals passed at danger`).toEqual([]);
      const sounds = new Set(ev.map(snd));
      for (const s of ['train_horn', 'train_brakes', 'doors_slam', 'guard_whistle']) expect(sounds.has(s), `seed ${seed}: ${s}`).toBe(true);
    }
  });

  it('stand on drawn rail at its height, never past the buffers, never in one another; the gates shut over the road for every train', () => {
    const tr = addTrains(undefined, 2);
    const paths = [tr.main, tr.rrOut, tr.rrBack];
    let worstOff = 0;
    let worstH = 0;
    let leastGap = Infinity;
    let gateOpenOnTrain = 0;
    let checked = 0;
    const c = tr.crossingAt;
    run(tr, 60, () => {
      for (const m of tr.cars) {
        // Where its middle is: the middle of a chord between its bogies, on one of the train's paths.
        let best = { d: Infinity, h: 0 };
        for (const p of paths) {
          const q = p.project(m.pose.e, m.pose.n);
          if (q.d < best.d) best = { d: q.d, h: p.top(q.s) };
        }
        // In play (the map's line has a sharp kink near (-6, 1980), far beyond the file's bounds, where a chord is 1 m off).
        if (m.pose.n < 1400) {
          worstOff = Math.max(worstOff, best.d);
          worstH = Math.max(worstH, Math.abs(m.pose.h - best.h));
        }
        if (Math.hypot(m.pose.e - c.e, m.pose.n - c.n) < 12 && tr.gate < 1) gateOpenOnTrain++;
        checked++;
      }
      // Never past the buffers.
      for (const r of [tr.rake, tr.engine]) {
        if (!r || r.path !== tr.main) continue;
        const L = r.cars.reduce((a, x) => a + STOCK[x.kind].len, 0);
        const lo = r.facing === 1 ? r.head - L : r.head;
        expect(lo).toBeGreaterThan(-0.01);
      }
      // The engine, running round, never in its coaches.
      if (tr.engine && tr.rake) {
        const eng = tr.engine.cars[0]!.mover;
        // Measured along the running line, where both are on it (beside its coaches on the release road it is 4 m away).
        const qe = tr.main.project(eng.pose.e, eng.pose.n);
        if (eng.active && qe.d < 1)
          for (const x of tr.rake.cars) {
            if (!x.mover.active) continue;
            const qc = tr.main.project(x.mover.pose.e, x.mover.pose.n);
            if (qc.d > 1) continue;
            const gap = Math.abs(qe.s - qc.s) - STOCK.loco.len / 2 - STOCK[x.kind].len / 2;
            leastGap = Math.min(leastGap, gap);
          }
      }
    });
    expect(checked).toBeGreaterThan(10000);
    expect(worstOff, 'off the rails (m): a 20 m coach on the station curve').toBeLessThan(0.45);
    expect(worstH, 'off the rail’s height (m)').toBeLessThan(0.25);
    expect(leastGap, 'engine to coach (m)').toBeGreaterThan(-0.6);
    expect(gateOpenOnTrain, 'steps with a train on the crossing and the gates not across the road').toBe(0);
    expect(tr.spads).toEqual([]);
  });

  it('clear platform 1: no part of the stock lower than the platform reaches its face', () => {
    // Platform 1's face is 1.23 m from the rail at its narrowest (the map's line); its top 0.92 m above the rail.
    for (const kind of Object.keys(STOCK) as (keyof typeof STOCK)[]) {
      const pos = stockGeometry(kind).getAttribute('position');
      let low = Infinity;
      for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i)) > 1.2) low = Math.min(low, pos.getY(i));
      expect(low, kind).toBeGreaterThanOrEqual(0.92);
    }
  });

  it('hoots at a gull on the rails, stops short, and in the end comes on at a walk and shoves her', () => {
    const tr = new Trains(realTrainsInput());
    // A seed whose train is on its way in along the river.
    let seed = 1;
    for (; seed < 50; seed++) {
      tr.reset(seed);
      if (tr.leg === 'in' && tr.rake!.head > 600) break;
    }
    expect(tr.leg).toBe('in');
    const s = 300;
    const q = tr.main.at(s);
    const gull = { pos: { e: q.e, n: q.n, h: tr.main.top(s) + 0.3 } as V3, onFoot: true, afloat: false };
    let horns = 0;
    let stoppedShort = Infinity;
    let crept = false;
    run(
      tr,
      4,
      (_t, ev) => {
        horns += ev.filter((e) => snd(e) === 'train_horn').length;
        // Coming in, the rake's head is its front, at its least s.
        const gap = tr.rake!.head - s;
        if (tr.rake!.v === 0 && gap > 0) stoppedShort = Math.min(stoppedShort, gap);
        if (tr.gullWait >= 9 && tr.rake!.v > 0) crept = true;
      },
      gull,
    );
    expect(horns, 'hooted').toBeGreaterThanOrEqual(2);
    expect(stoppedShort, 'stopped short of her (m)').toBeLessThan(8);
    expect(stoppedShort).toBeGreaterThan(2);
    expect(crept, 'came on at a walk').toBe(true);
    expect(tr.spads).toEqual([]);
  });

  it('marks every vehicle for a gull to be put off (data.alight) well before it goes into the tunnel', () => {
    const tr = addTrains(undefined, 2);
    const was = new Map<string, { active: boolean; alight: boolean }>();
    let gone = 0;
    let unmarked = 0;
    run(tr, 40, () => {
      for (const m of tr.movers) {
        if (m.tag !== 'train') continue;
        const w0 = was.get(m.id);
        if (w0?.active && !m.active && tr.leg === 'out') {
          gone++;
          if (!w0.alight) unmarked++;
        }
        was.set(m.id, { active: m.active, alight: !!m.data['alight'] });
      }
    });
    expect(gone, 'vehicles gone into the tunnel').toBeGreaterThan(5);
    expect(unmarked).toBe(0);
  });

  it('doors open after the train stops and slam before the whistle', () => {
    const tr = addTrains(undefined, 4);
    const at: string[] = [];
    let open = false;
    run(tr, 30, (_t, ev) => {
      const o = tr.call?.doorsOpen ?? false;
      if (o !== open) at.push(o ? 'open' : 'shut');
      open = o;
      for (const e of ev) {
        const k = snd(e);
        if (k === 'guard_whistle' || k === 'doors_slam') at.push(k);
      }
    });
    const i = at.indexOf('guard_whistle');
    expect(i).toBeGreaterThan(0);
    expect(at.slice(0, i)).toContain('doors_slam');
    expect(TIMES.doorsBefore).toBeGreaterThan(TIMES.whistleBefore);
  });
});
