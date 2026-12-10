/**
 * Round "movers": the river's timetabled boats as the game's movers (src/gull/game/riverTraffic.ts), on the real
 * town. Each one solid where the view draws her; the gull carried across on the Lower Ferry and off her with her
 * speed; a gull in the water ahead of a ferry, or under her ramp on the slip, is never pinned; a file that draws a
 * vessel itself leaves hers out.
 */
import { describe, expect, it } from 'vitest';
import { ferryStates } from '../../src/app/ferrySchedule';
import { Mode, NO_CONTROLS, RADIUS } from '../../src/gull/game/gull';
import { FreeFlight } from '../../src/gull/game/free';
import type { RiverMovers } from '../../src/gull/game/riverTraffic';
import { v3, type World } from '../../src/gull/game/world';
import { realTownData } from '../fabric/realData';
import { addRiverTraffic, FILE_START, vesselsSeen } from './moverPlans';
import { realTown } from './realtown';

const DT = 1 / 60;
const LOWER = 'Dartmouth Lower Ferry#0';

function flight(epoch: number): { m: FreeFlight; river: RiverMovers; w: World } {
  const w = realTown();
  const river = addRiverTraffic(w, epoch);
  const m = new FreeFlight(w).init();
  m.start();
  return { m, river, w };
}

/** The first time (ms) from `from` at which the Lower Ferry leaves her slip, from the timetable. */
function lowerLeaves(from: number): number {
  const f = realTownData().features;
  let was = '';
  for (let s = 0; s < 3600; s++) {
    const v = ferryStates(f.ferries, from + s * 1000, f.piers).find((x) => x.id === LOWER);
    if (v && was === 'berthed' && v.phase !== 'berthed') return from + (s - 1) * 1000;
    was = v?.phase ?? '';
  }
  throw new Error('the Lower Ferry did not sail');
}

describe('river traffic', () => {
  it('has a mover for every vessel the timetables put about in the files’ hours, and her tug', () => {
    const { river } = flight(Date.parse(FILE_START.m1!));
    for (const v of vesselsSeen()) {
      const h = river.hull(v.id);
      expect(h, v.id).toBeDefined();
      if (v.tug) expect(h!.tug, v.id).toBeDefined();
    }
  });

  it('is solid where the view draws her, at the file’s clock, as the clock runs', () => {
    const t0 = Date.parse(FILE_START.m1!);
    const { m, river, w } = flight(t0);
    const f = realTownData().features;
    for (let i = 0; i < 30 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      if (i % 300 !== 299) continue;
      const want = ferryStates(f.ferries, t0 + w.movers.t * 1000, f.piers);
      for (const v of want) {
        const h = river.hull(v.id)!;
        expect(h.body.active).toBe(true);
        expect(h.body.pose.e).toBeCloseTo(v.e, 6);
        expect(h.body.pose.n).toBeCloseTo(v.n, 6);
        expect(h.body.pose.h).toBeCloseTo(w.waterLevel, 6);
        if (v.kind !== 'floating-bridge') expect(h.body.pose.heading).toBeCloseTo(v.heading, 6);
        if (v.tug) expect(h.tug!.pose.e).toBeCloseTo(v.tug.e, 6);
        // Her deck is underfoot over her middle, a little above the water.
        const under = w.supportUnder(v3(v.e, v.n, w.waterLevel + 12), 0.3, 30);
        expect(under.water, v.id).toBe(false);
        expect(under.h, v.id).toBeGreaterThan(w.waterLevel + 0.2);
      }
      // Those not about are neither drawn nor solid.
      for (const mv of river.movers) if (!mv.active) expect(w.sceneryNear(mv.pose.e, mv.pose.n, 1).some((s) => s.mover === mv)).toBe(false);
    }
  });

  it('carries a gull standing on the Lower Ferry across the river, and she flies off with her speed', () => {
    const leaves = lowerLeaves(Date.parse(FILE_START.m1!));
    const { m, river, w } = flight(leaves - 5000);
    const body = river.hull(LOWER)!.body;
    const top = body.topAt(body.pose.e, body.pose.n);
    m.gull.spawn(v3(body.pose.e, body.pose.n, top + RADIUS + 0.05), 0);
    const start = { e: m.gull.pos.e, n: m.gull.pos.n };
    const from = { e: body.pose.e, n: body.pose.n };
    // Until she is a good way out (60 m), under way.
    for (let i = 0; i < 300 * 60 && Math.hypot(body.pose.e - from.e, body.pose.n - from.n) < 60; i++) m.step(DT, NO_CONTROLS);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.gull.riding).toBe(body.platform);
    // Still on her, over her deck, well out from the slip.
    expect(Math.hypot(m.gull.pos.e - body.pose.e, m.gull.pos.n - body.pose.n)).toBeLessThan(10);
    expect(Math.hypot(m.gull.pos.e - start.e, m.gull.pos.n - start.n)).toBeGreaterThan(40);
    expect(m.gull.pos.h).toBeGreaterThan(w.waterLevel);
    // Up and off: the gull goes with the speed she had on the float.
    const v = { e: body.vel.e, n: body.vel.n };
    m.step(DT, { ...NO_CONTROLS, flap: true });
    for (let i = 0; i < 30 && m.gull.mode !== Mode.Air; i++) m.step(DT, { ...NO_CONTROLS, flap: true });
    expect(m.gull.mode).toBe(Mode.Air);
    const along = (m.gull.vel.e * v.e + m.gull.vel.n * v.n) / Math.hypot(v.e, v.n);
    expect(along).toBeGreaterThan(0.6 * Math.hypot(v.e, v.n));
  });

  it('never pins a gull on the water ahead of a ferry: she comes up out of the way, on to the deck or into the air', () => {
    const leaves = lowerLeaves(Date.parse(FILE_START.m1!));
    const { m, river, w } = flight(leaves + 30000);
    const body = river.hull(LOWER)!.body;
    // (She holds her place while the tug swings her, then makes way.)
    for (let i = 0; i < 180 * 60 && Math.hypot(body.vel.e, body.vel.n) < 1; i++) m.step(DT, NO_CONTROLS);
    const go = Math.hypot(body.vel.e, body.vel.n);
    expect(go).toBeGreaterThan(0.5);
    const spot = { e: body.pose.e + (body.vel.e / go) * 30, n: body.pose.n + (body.vel.n / go) * 30 };
    m.gull.spawn(v3(spot.e, spot.n, w.waterLevel + RADIUS), 0);
    m.gull.setMode(Mode.Water);
    let inside = 0;
    let worst = 0;
    for (let i = 0; i < 40 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      const c = w.movers.caught(m.gull.pos, RADIUS);
      if (c) inside++;
      // How deep inside her outline (in plan) the gull's middle is, below her top.
      const top = body.topAt(m.gull.pos.e, m.gull.pos.n);
      if (top > m.gull.pos.h) worst = Math.max(worst, top - m.gull.pos.h);
    }
    // Never more than a step or two inside her, and never deep.
    expect(inside).toBeLessThan(3);
    expect(worst).toBeLessThan(1.2);
  });

  it('leaves out a vessel a file draws itself, by her service’s name', () => {
    const { m, river, w } = flight(Date.parse(FILE_START.m5!));
    m.hiddenVessels = ['Dartmouth Higher Ferry'];
    m.step(DT, NO_CONTROLS);
    const h = river.hull('Dartmouth Higher Ferry#0')!.body;
    expect(h.active).toBe(true);
    expect(h.solid).toBe(false);
    expect(w.sceneryNear(h.pose.e, h.pose.n, 2).some((s) => s.mover === h)).toBe(false);
    expect(river.hull(LOWER)!.body.solid).toBe(true);
  });

  it('draws between the last two steps', () => {
    const { m, river } = flight(Date.parse(FILE_START.m1!) + 20 * 60000);
    m.step(DT, NO_CONTROLS);
    const a = river.drawnStates(0);
    const b = river.drawnStates(1);
    const mid = river.drawnStates(0.5);
    for (let i = 0; i < b.length; i++) {
      expect(mid[i]!.e).toBeCloseTo((a[i]!.e + b[i]!.e) / 2, 6);
      expect(b[i]).toBe(river.states[i]);
    }
  });
});
