/**
 * Round "movers": the boats on swinging moorings swing with the stream (src/gull/game/moorings.ts), on the real
 * town's baked list. At the ebb and at the flood each lies, and is solid, where the bake put her for that stream; in
 * the slack she keeps the way she lay; as the stream turns she comes round about her buoy, each at her own pace; a
 * gull on her deck goes round with her.
 */
import { describe, expect, it } from 'vitest';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS, RADIUS } from '../../src/gull/game/gull';
import { MooringMovers, SHEER, SURGE_M, swings, SWING_S } from '../../src/gull/game/moorings';
import { listSolids } from '../../src/gull/game/scenery';
import { insideSolid2d, v3 } from '../../src/gull/game/world';
import { addMoorings, mooringList, testStream } from './moverPlans';
import { realTown } from './realtown';

const DT = 1 / 60;
const EBB = 0.4;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

describe('swinging moorings', () => {
  for (const [name, ebb] of [['ebb', EBB], ['flood', -EBB]] as const) {
    it(`at the ${name}, every boat lies, and is solid, where the bake put her for it`, () => {
      const m = realTown(undefined, 'ebb');
      const d = addMoorings(m, testStream(() => ebb));
      const l = mooringList();
      const things = l.things.filter(swings);
      expect(d.swinging.length).toBe(things.length);
      expect(things.length).toBeGreaterThan(40);
      for (const t of things) {
        const b = d.boatAt(t.buoy![0], t.buoy![1])!;
        const [e, n, h] = name === 'ebb' ? t.at : t.flood!;
        expect(b.pose.e).toBeCloseTo(e, 1);
        expect(b.pose.n).toBeCloseTo(n, 1);
        expect(Math.abs(wrap(b.pose.heading - h))).toBeLessThan(1e-3);
        // Her solids, one for one, as the bake's for this stream (to its rounding: a centimetre), afloat.
        const want = listSolids({ ...l, things: [t] }, name);
        const got = b.solids();
        expect(got.length).toBe(want.length);
        want.forEach((w, k) => {
          const g = got[k]!;
          expect(Math.hypot(g.e - w.e, g.n - w.n)).toBeLessThan(0.02);
          if (g.kind === 'box' && w.kind === 'box') expect(Math.abs(wrap(g.yaw - w.yaw))).toBeLessThan(1e-3);
          expect(g.h0).toBeCloseTo(m.waterLevel + w.float!.d0, 3);
          expect(g.h1).toBeCloseTo(m.waterLevel + w.float!.d1, 3);
        });
      }
    });
  }

  it('in the slack keeps the way she lay, and comes round about her buoy when the stream turns, each at her own pace', () => {
    // Ebb until 60 s, slack for two minutes, then the flood.
    const stream = testStream((t) => (t < 60 ? EBB : t < 180 ? 0 : -EBB));
    const w = realTown();
    const d = addMoorings(w, stream);
    const things = mooringList().things.filter(swings);
    const f = new FreeFlight(w).init();
    f.start();
    const off = () => things.map((t) => Math.abs(wrap(d.boatAt(t.buoy![0], t.buoy![1])!.pose.heading - t.flood![2])));
    const chain = () => things.map((t) => Math.hypot(d.boatAt(t.buoy![0], t.buoy![1])!.pose.e - t.buoy![0], d.boatAt(t.buoy![0], t.buoy![1])!.pose.n - t.buoy![1]));
    const reach = chain();
    for (let i = 0; i < 170 * 60; i++) f.step(DT, NO_CONTROLS);
    // Still to the ebb, through the slack.
    for (const x of off()) expect(x).toBeGreaterThan(Math.PI - 1e-3);
    // Four minutes into the flood: on her way round, some further than others.
    for (let i = 0; i < 240 * 60; i++) f.step(DT, NO_CONTROLS);
    const mid = off();
    expect(Math.max(...mid) - Math.min(...mid)).toBeGreaterThan(0.3);
    expect(Math.max(...mid)).toBeLessThan(Math.PI - 0.2);
    // About her buoy all the while: her middle as far from it as ever.
    chain().forEach((r, i) => expect(r).toBeCloseTo(reach[i]!, 6));
    // Well round, twenty minutes on (five times the slowest's time constant is less).
    for (let i = 0; i < SWING_S[1] * 5 * 60; i++) f.step(DT, NO_CONTROLS);
    for (const x of off()) expect(x).toBeLessThan(0.05);
  });

  it('turns a gull standing on her deck with her, and is the same each time', () => {
    // The swinging moorings are all above the Higher Ferry, beyond where the gull may fly (the harbour's boats lie on
    // trots): one of them is brought down into open water in the harbour for this.
    const l = mooringList();
    const t0 = l.things.filter(swings)[0]!;
    const run = () => {
      const w = realTown();
      let at: { e: number; n: number } | undefined;
      for (let e = -250; e < 0 && !at; e += 10) {
        for (let n = 150; n < 700 && !at; n += 10) {
          const deep = w.footAt(e, n) < w.waterLevel - 2;
          if (deep && !w.sceneryNear(e, n, 25).length) at = { e, n };
        }
      }
      expect(at, 'open water in the harbour').toBeDefined();
      const de = at!.e - t0.buoy![0];
      const dn = at!.n - t0.buoy![1];
      const moved = { ...t0, at: [t0.at[0] + de, t0.at[1] + dn, ...t0.at.slice(2)] as typeof t0.at, flood: [t0.flood![0] + de, t0.flood![1] + dn, t0.flood![2]] as [number, number, number], buoy: [at!.e, at!.n] as [number, number] };
      // The ebb for ten seconds, then the flood, along her line.
      const ebbDir = { e: -Math.sin(t0.at[2]), n: -Math.cos(t0.at[2]) };
      const d = new MooringMovers({ ...l, things: [moved] }, (t) => {
        const k = t < 10 ? EBB : -EBB;
        return { e: ebbDir.e * k, n: ebbDir.n * k };
      });
      d.reset(0, w.waterLevel);
      w.movers.add(d);
      const b = d.swinging[0]!.m;
      const f = new FreeFlight(w).init();
      f.start();
      // On her deck, a metre aft of her middle (her mast is amidships).
      const pe = b.pose.e - Math.sin(b.pose.heading) * 1;
      const pn = b.pose.n - Math.cos(b.pose.heading) * 1;
      const top = Math.max(...b.solids().filter((x) => x.kind === 'box' && Math.hypot(x.e - pe, x.n - pn) < 3).map((x) => (x.kind === 'box' && insideSolid2d(x, pe, pn) ? x.h1 : -Infinity)));
      f.gull.spawn(v3(pe, pn, top + RADIUS + 0.03), 0);
      for (let i = 0; i < 30; i++) f.step(DT, NO_CONTROLS);
      const h0 = b.pose.heading;
      const rel0 = { e: f.gull.pos.e - b.pose.e, n: f.gull.pos.n - b.pose.n };
      for (let i = 0; i < 120 * 60; i++) f.step(DT, NO_CONTROLS);
      return { f, b, h0, rel0, at: { ...f.gull.pos } };
    };
    const a = run();
    const turned = wrap(a.b.pose.heading - a.h0);
    expect(Math.abs(turned)).toBeGreaterThan(0.5);
    expect(a.f.gull.mode).toBe(Mode.Ground);
    expect(a.f.gull.riding).toBe(a.b.platform);
    // Where she had it on her deck, turned as far as she has turned: she carried the gull round her buoy.
    const c = Math.cos(turned);
    const sn = Math.sin(turned);
    const want = { e: a.b.pose.e + a.rel0.e * c + a.rel0.n * sn, n: a.b.pose.n - a.rel0.e * sn + a.rel0.n * c };
    expect(Math.hypot(a.at.e - want.e, a.at.n - want.n)).toBeLessThan(0.3);
    const b = run();
    expect(b.at).toEqual(a.at);
  });

  it('on a trot, surges along her row and sheers a little with the stream, and lies where the bake put her at slack water', () => {
    const w = realTown();
    let ebb = 0;
    const d = addMoorings(w, testStream(() => ebb));
    const l = mooringList();
    const trots = l.things.filter((t) => t.buoy && !t.flood);
    expect(d.trots.length).toBe(trots.length);
    // Gull Britannia (afloat2): about half the harbour's boats now swing, so the trots hold some 64.
    expect(trots.length).toBeGreaterThan(50);
    const f = new FreeFlight(w).init();
    f.start();
    const where = () => trots.map((t) => d.boatAt(t.buoy![0], t.buoy![1])!.pose);
    // Slack: as baked.
    for (const [i, p] of where().entries()) {
      expect(Math.hypot(p.e - trots[i]!.at[0], p.n - trots[i]!.at[1])).toBeLessThan(0.02);
      expect(Math.abs(wrap(p.heading - trots[i]!.at[2]))).toBeLessThan(1e-3);
    }
    // Five minutes of the ebb: astern along her row (the ebb runs from her bow), half a metre, and cocked a little.
    ebb = EBB;
    for (let i = 0; i < 300 * 60; i++) f.step(DT, NO_CONTROLS);
    for (const [i, p] of where().entries()) {
      const t = trots[i]!;
      const along = (p.e - t.at[0]) * Math.sin(t.at[2]) + (p.n - t.at[1]) * Math.cos(t.at[2]);
      expect(along).toBeLessThan(-SURGE_M * 0.7);
      expect(along).toBeGreaterThan(-SURGE_M - 1e-6);
      const yaw = Math.abs(wrap(p.heading - t.at[2]));
      expect(yaw).toBeGreaterThan(SHEER * 0.5);
      expect(yaw).toBeLessThan(SHEER + 1e-6);
    }
    // The flood: ahead.
    ebb = -EBB;
    for (let i = 0; i < 300 * 60; i++) f.step(DT, NO_CONTROLS);
    for (const [i, p] of where().entries()) {
      const t = trots[i]!;
      expect((p.e - t.at[0]) * Math.sin(t.at[2]) + (p.n - t.at[1]) * Math.cos(t.at[2])).toBeGreaterThan(SURGE_M * 0.7);
    }
  });
});
