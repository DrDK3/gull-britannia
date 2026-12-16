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
import type { Mission2 } from '../../src/gull/game/m2';
import { createMission } from '../../src/gull/game/operations';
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

  it('brings the Totnes boat round and alongside the Embankment’s wall with her hull over water all the way', () => {
    // (the lead, D85) With Town Jetty's head gone she lies at the South Embankment's wall. As first routed she turned
    // on a corner 4 m off it, and her bow went 9 m into the quay. Her hull as it is solid, every second she is within
    // 90 m of her berth on a June day: no part of it over the quay, and no turn of more than 13 degrees in a second,
    // the second she sails included: the timetable had her leave by the way she came, turned end for end where she
    // lay. Now she comes astern off the wall, stops and goes ahead round to starboard (river1967.ts totnesWayOut).
    const day = Date.parse('1967-06-03T00:00:00Z');
    const { river, w } = flight(day + 9 * 3600e3);
    const body = river.hull('Totnes to Dartmouth Ferry#0')!.body;
    const f = realTownData().features;
    const end = f.ferries.find((x) => x.name === 'Totnes to Dartmouth Ferry')!.route.at(-1)!;
    let near = 0;
    let berthed = 0;
    let worst = 0;
    let where = '';
    let turn = 0;
    let sailed = -1e9;
    let astern = -Infinity;
    let ahead = Infinity;
    let was: { heading: number; e: number; n: number } | undefined;
    let far: { heading: number } | undefined;
    let turnFar = 0;
    for (let s = 9 * 3600; s < 17.6 * 3600; s++) {
      river.reset(day + s * 1000, 1, w.waterLevel);
      const p = body.pose;
      const off = Math.hypot(p.e - end[0], p.n - end[1]);
      if (body.active && off > 90 && off < 400) {
        // Farther out she comes round her track's corners over twenty metres: no more than 7 degrees in a second (164 m
        // out she came round 22 in one step, the track's own corner).
        if (far) turnFar = Math.max(turnFar, Math.abs(Math.atan2(Math.sin(p.heading - far.heading), Math.cos(p.heading - far.heading))));
        far = { heading: p.heading };
      } else far = undefined;
      if (!body.active || off > 90) {
        was = undefined;
        continue;
      }
      near++;
      const still = !!was && Math.hypot(p.e - was.e, p.n - was.n) < 1e-6;
      if (still) berthed++;
      if (was && !still) {
        const d = Math.abs(Math.atan2(Math.sin(p.heading - was.heading), Math.cos(p.heading - was.heading)));
        turn = Math.max(turn, d);
        // Sailing: stern-first for the first three quarters of a minute, and ahead by a minute and a half.
        if (Math.hypot(was.e - end[0], was.n - end[1]) < 0.01) sailed = s;
        const way = (p.e - was.e) * Math.sin(p.heading) + (p.n - was.n) * Math.cos(p.heading);
        if (s - sailed >= 3 && s - sailed <= 45) astern = Math.max(astern, way);
        if (s - sailed >= 90 && s - sailed <= 110) ahead = Math.min(ahead, way);
      }
      was = { heading: p.heading, e: p.e, n: p.n };
      if (still) continue;
      const sh = Math.sin(p.heading);
      const ch = Math.cos(p.heading);
      for (let a = -17; a <= 17; a += 0.5) {
        for (let b = -4; b <= 4; b += 0.5) {
          const e = p.e + sh * a + ch * b;
          const n = p.n + ch * a - sh * b;
          if (body.topAt(e, n) === -Infinity) continue;
          const over = w.footAt(e, n) - w.waterLevel;
          if (over > worst) {
            worst = over;
            where = `${e.toFixed(1)}, ${n.toFixed(1)} with her at ${p.e.toFixed(1)}, ${p.n.toFixed(1)}`;
          }
        }
      }
    }
    // She came and went: three arrivals and two sailings in the day's hours.
    expect(near).toBeGreaterThan(300);
    expect(berthed).toBeGreaterThan(600);
    expect(worst, where).toBeLessThan(0.3);
    expect((turn * 180) / Math.PI).toBeLessThan(13);
    expect((turnFar * 180) / Math.PI).toBeLessThan(7);
    expect(turnFar).toBeGreaterThan(0);
    expect(astern).toBeLessThan(-0.5);
    expect(ahead).toBeGreaterThan(1);
    // Where she lies: parallel to the wall within 3 degrees, bow up-river, and 0.5 m or more of water between.
    river.reset(day + 13 * 3600e3, 1, w.waterLevel);
    expect(Math.hypot(body.pose.e - end[0], body.pose.n - end[1])).toBeLessThan(0.01);
    expect(Math.abs(Math.atan2(Math.sin(body.pose.heading), Math.cos(body.pose.heading)))).toBeLessThan((3 * Math.PI) / 180);
    let gap = Infinity;
    for (let n = body.pose.n - 14; n <= body.pose.n + 14; n += 1) {
      let side = NaN;
      for (let e = body.pose.e; e > body.pose.e - 8; e -= 0.05) if (body.topAt(e, n) !== -Infinity) side = e;
      let wall = NaN;
      for (let e = body.pose.e; e > body.pose.e - 12 && Number.isNaN(wall); e -= 0.05) if (w.footAt(e, n) > w.waterLevel + 0.4) wall = e;
      if (!Number.isNaN(side) && !Number.isNaN(wall)) gap = Math.min(gap, side - wall);
    }
    expect(gap).toBeGreaterThan(0.5);
    expect(gap).toBeLessThan(2.5);
  }, 120_000);

  it('keeps every file’s perches clear of the timetabled boats, and File 2’s pile in sight of its lectern', () => {
    // (the lead, D85) The Totnes boat's berth at the Embankment's wall is where File 2 stands its mooring pile, and she
    // lies there at the review's hour: Mother sent the player to a perch inside her hull, with her saloon between it
    // and the lectern. The files' own tests fly without the river's boats, so only the browser's suite saw it. Here
    // each file is made with them, at its own clock: over its first quarter of an hour no perch is in a boat that is
    // solid, or within a metre of one.
    for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']) {
      const w = realTown();
      const t0 = Date.parse(FILE_START[id]!);
      const river = addRiverTraffic(w, t0);
      const m = createMission(id, w, 1967);
      m.start();
      const hulls = vesselsSeen().map((v) => ({ id: v.id, body: river.hull(v.id)!.body }));
      for (let s = 0; s <= 900; s += 20) {
        river.reset(t0 + s * 1000, 1, w.waterLevel, w.movers.t);
        m.step(DT, NO_CONTROLS);
        for (const h of hulls) {
          if (!h.body.active || !h.body.solid) continue;
          for (const p of m.perches) {
            if (Math.hypot(p.pos.e - h.body.pose.e, p.pos.n - h.body.pose.n) > 40) continue;
            for (let a = 0; a < 8; a++) {
              const r = a === 0 ? 0 : 1;
              const top = h.body.topAt(p.pos.e + Math.sin((a * Math.PI) / 4) * r, p.pos.n + Math.cos((a * Math.PI) / 4) * r);
              expect(top, `${id}: the perch "${p.id}" at ${s} s, in or against ${h.id}`).toBe(-Infinity);
            }
          }
        }
      }
    }
    // And File 2 as the browser's suite plays it: from the pile the Adjutant is tagged in three seconds.
    const w = realTown();
    addRiverTraffic(w, Date.parse(FILE_START.m2!));
    const m = createMission('m2', w, 1967) as Mission2;
    m.start();
    const pile = m.perches.find((p) => p.id === 'pile')!.pos;
    m.gull.spawn({ e: pile.e, n: pile.n, h: pile.h + 0.35 }, -Math.PI / 2);
    for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
    const head = m.voronova.headPosition();
    m.gull.yaw = Math.atan2(head.e - m.gull.pos.e, head.n - m.gull.pos.n);
    m.gull.pitch = Math.atan2(head.h - m.gull.eye().h, Math.hypot(head.e - m.gull.pos.e, head.n - m.gull.pos.n));
    for (let i = 0; i < 3 * 60 && !m.voronova.tagged; i++) m.step(DT, { ...NO_CONTROLS, scout: true });
    expect(m.voronova.tagged).toBe(true);
  }, 240_000);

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
