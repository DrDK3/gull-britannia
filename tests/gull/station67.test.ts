/**
 * Kingswear station as built in June 1967 (agent station67; the owner, 14 December 2026: "The train station and
 * platform area are not drawn correctly"; docs/1967/kingswear-station.md).
 *
 * Held here: the booking office's openings as its list entry has them (eight tall casements and two doors to the road,
 * the booking hall's door opposite one to the platform, opening on the platform's level); the platform's edges read as
 * faces to the two roads, walls of the buildings that close it and its ends, with a ramp at the north end that keeps
 * the trains' room; the footbridge of 1895 as a plan with the air under it, clear of every road by the trains' envelope
 * (reports/agents/trains.md: nothing within 2.5 m of a road's centre line to 4.2 m over the rail), listed by the bake,
 * flown under and landed on; the platform's people with their feet on the platform as drawn; and the triangles capped.
 */
import { describe, expect, it } from 'vitest';
import { Kit, insideRing } from '../../src/render/landmarks';
import { BOOKING_OFFICE } from '../../src/render/landmarks67/bookingOffice';
import { buildBookingOffice, buildKingswearRailway, kingswearPlatform } from '../../src/render/landmarks67/kingswear';
import { PLATFORM_FORM, buildPlatformDetail, platformEdges } from '../../src/render/landmarks67/kingswearPlatform';
import { FOOTBRIDGE, FOOTBRIDGE_FORM, POSTS, SIGNALS, footbridgePlan, type BridgeBox } from '../../src/render/landmarks67/kingswearYard';
import { kingswearTrackPlan } from '../../src/render/layout67/kingswearTrack';
import { kingswearPlatformFolk } from '../../src/render/period/platformFolk';
import { SHED, SHED_FORM, platformLevel, shedFrame, trainShedSolids } from '../../src/render/railway';
import { AUTO_BOXES, GROUND_AREAS } from '../../src/render/ground67/areas';
import { areaSdf, buildGroundMask, surfaceAt } from '../../src/render/ground67/mask';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { insideSolid2d, v3 } from '../../src/gull/game/world';
import { realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';
import { Pilot } from './pilot';

const t = realTownData();
const rw = t.features.railway!;
const kp = kingswearPlatform(rw, t.groundAt)!;
const top = platformLevel(kp.main, kp.prof, kp.platform!);
const office = t.features.buildings.find((b) => b.r.length >= 3 && insideRing(b.r, 36.9, 70.6))!;
const plan = footbridgePlan(t.groundAt);

/** The distance from (e, n) to a line. */
const off = (e: number, n: number, line: readonly (readonly [number, number])[]) => {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ae, an] = line[i - 1]!;
    const [be, bn] = line[i]!;
    const de = be - ae;
    const dn = bn - an;
    const u = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
    best = Math.min(best, Math.hypot(e - ae - de * u, n - an - dn * u));
  }
  return best;
};
/** Whether a level box holds (e, n). */
const holds = (b: BridgeBox, e: number, n: number, grow = 0) => {
  const de = e - b.e;
  const dn = n - b.n;
  return Math.abs(de * Math.cos(b.heading) - dn * Math.sin(b.heading)) <= b.hx + grow && Math.abs(de * Math.sin(b.heading) + dn * Math.cos(b.heading)) <= b.hz + grow;
};
const roads = rw.lines.filter((l) => !l.tunnel && l.line.some(([e, n]) => e > -20 && e < 320 && n > 40 && n < 420));

describe('the booking office', () => {
  it('has the list entry’s openings: eight casements and two doors to the road, and a door through to the platform', () => {
    expect(BOOKING_OFFICE.front.filter((x) => x === 'w').length).toBe(8);
    expect(BOOKING_OFFICE.front.filter((x) => x === 'd').length).toBe(2);
    const kit = new Kit();
    kit.fine = new Kit();
    const out = buildBookingOffice(kit, office.r, Math.max(office.b, t.groundAt(36.9, 70.6)), office.t, [], top);
    expect(out.front).toBeDefined();
    expect(out.platform).toBeDefined();
    // The road front is the long wall to the forecourt, the platform side the long wall to the platform.
    expect(out.front!.length).toBeGreaterThan(15);
    expect(out.platform!.length).toBeGreaterThan(15);
    const road = out.doors.filter((d) => d.side === 'road');
    const plat = out.doors.filter((d) => d.side === 'platform');
    expect(road.length).toBe(2);
    expect(plat.length).toBe(2);
    // The platform's doors open on the platform: their sills at its level, and their fronts over its paving.
    for (const d of plat) {
      expect(Math.abs(d.y - top)).toBeLessThan(0.05);
      expect(insideRing(kp.platform!, d.e, d.n)).toBe(true);
    }
    // The booking hall's way through: its door to the road faces a door to the platform across the building.
    const hall = road[0]!;
    const opposite = Math.min(...plat.map((d) => Math.hypot(d.e - hall.e, d.n - hall.n)));
    expect(opposite).toBeLessThan(10);
    // One storey: the eaves 4 m over the forecourt, under 3.2 m over the platform... and over a man's head there.
    expect(BOOKING_OFFICE.eaves).toBeGreaterThan(3.5);
    expect(Math.max(office.b, t.groundAt(36.9, 70.6)) + BOOKING_OFFICE.eaves - top).toBeGreaterThan(2.6);
  });
});

describe('the platform as built', () => {
  const two = rw.lines.find((l) => (l as { id?: string }).id === 'platform-2')!;
  const edges = platformEdges(kp.platform!, [kp.main, { pts: two.line.map(([e, n]) => [e, n] as [number, number]), cum: [], length: 0, tunnels: [] }], t.features.buildings.map((b) => b.r));

  it('has faces to both roads, walls where the station’s buildings close it, and an end', () => {
    const len = (k: string) => edges.filter((x) => x.kind === k).reduce((a, x) => a + Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]), 0);
    // The island is 259 m long: its two faces together are most of its edge.
    expect(len('face')).toBeGreaterThan(400);
    // The booking office's platform side, and the building at the buffers.
    expect(len('wall')).toBeGreaterThan(18);
    expect(edges.some((x) => x.kind === 'end')).toBe(true);
  });

  it('has a ramp at the north end that keeps the trains’ room and stands clear of the starters', () => {
    const kit = new Kit();
    kit.fine = new Kit();
    const out = buildPlatformDetail(kit, rw, kp, top, t.groundAt, t.features.buildings.map((b) => b.r), []);
    expect(out.ramp).toBeDefined();
    const ramp = out.ramp!;
    // Its foot on the ground, its head at the platform's level, and a gentle enough fall for a barrow (1 in 3 and less).
    expect(top - ramp.foot).toBeGreaterThan(0.6);
    expect((top - ramp.foot) / PLATFORM_FORM.ramp).toBeLessThan(0.34);
    // No nearer either road than the platform's own end is (its corner at the north end is 1.31 m from platform 1's
    // centre line: a carriage's side is 1.4 m out at its floor, over the platform's coping).
    const end = Math.min(...ramp.pts.slice(0, 2).flatMap(([e, n]) => [off(e, n, kp.main.pts), off(e, n, two.line)]));
    for (const [e, n] of ramp.pts.slice(2)) for (const l of [kp.main.pts, two.line]) expect(off(e, n, l), `(${e.toFixed(1)}, ${n.toFixed(1)})`).toBeGreaterThan(end - 0.01);
    // Clear of every signal's post by half a metre.
    for (const s of SIGNALS) {
      for (let f = 0; f <= 1; f += 0.1) {
        const [a, b] = [ramp.pts[0]!, ramp.pts[3]!];
        const [c, d] = [ramp.pts[1]!, ramp.pts[2]!];
        for (const [p, q] of [[a, d], [c, b]] as const) expect(Math.hypot(p[0] + (q[0] - p[0]) * f - s.e, p[1] + (q[1] - p[1]) * f - s.n), s.id).toBeGreaterThan(0.5);
      }
      expect(insideRing(ramp.pts, s.e, s.n), s.id).toBe(false);
    }
  });

  it('has its people standing on the platform as drawn (the paving 0.01 m over the platform’s top)', () => {
    const folk = kingswearPlatformFolk(rw, t.groundAt);
    expect(folk.length).toBeGreaterThan(8);
    for (const f of folk) {
      expect(insideRing(kp.platform!, f.e, f.n)).toBe(true);
      expect(Math.abs(f.y - top), f.role).toBeLessThan(0.15);
    }
  });

  it('is drawn within its triangles: the platform, the building and the footbridge', () => {
    const kit = new Kit();
    kit.fine = new Kit();
    buildKingswearRailway(kit, rw, t.groundAt, [], false, undefined, t.features.buildings.map((b) => b.r));
    const office67 = new Kit();
    office67.fine = new Kit();
    buildBookingOffice(office67, office.r, Math.max(office.b, t.groundAt(36.9, 70.6)), office.t, [], top);
    const tris = (k: Kit) => k.pos.length / 9 + (k.fine ? k.fine.pos.length / 9 : 0);
    // 15 December 2026: the railway's landmarks about 61,000 (with the retaining wall's stones and the goods shed),
    // the booking office about 5,500.
    expect(tris(kit)).toBeLessThan(75_000);
    expect(tris(office67)).toBeLessThan(8_000);
  });
});

describe('the footbridge of 1895, with the air under it', () => {
  it('leaves every road its room: nothing within 2.5 m of a centre line under 4.2 m over the rail', () => {
    let least = Infinity;
    for (const l of roads) {
      for (let i = 1; i < l.line.length; i++) {
        const [ae, an] = l.line[i - 1]!;
        const [be, bn] = l.line[i]!;
        const len = Math.hypot(be - ae, bn - an);
        for (let d = 0; d <= len; d += 0.5) {
          const e = ae + ((be - ae) * d) / len;
          const n = an + ((bn - an) * d) / len;
          // Not the last 2 m of a road, at its buffer stop (1.2 m in: no vehicle stands beyond it). The back siding ends
          // on the bank below Fore Street, its rail 5.2 m up, 3.8 m under the deck's side.
          const ends = [l.line[0]!, l.line[l.line.length - 1]!];
          if (ends.some(([xe, xn]) => Math.hypot(xe - e, xn - n) < 2)) continue;
          const rail = t.groundAt(e, n) + 0.32;
          for (const b of plan.boxes) if (holds(b, e, n, 2.5)) least = Math.min(least, b.h0 - rail);
          for (const p of plan.posts) expect(Math.hypot(p.e - e, p.n - n) - p.radius, `${p.what} by road ${(l as { id?: string }).id}`).toBeGreaterThan(2.5);
        }
      }
    }
    expect(least).toBeGreaterThanOrEqual(4.2);
  });

  it('is a deck over five roads at its recorded level, its trestles listed as posts', () => {
    const deck = plan.boxes.filter((b) => b.h1 === FOOTBRIDGE.deck && b.h0 === FOOTBRIDGE.deck - FOOTBRIDGE_FORM.girder);
    expect(deck.length).toBeGreaterThan(10);
    let under = 0;
    for (const l of roads) if (l.line.some(([e, n]) => deck.some((b) => holds(b, e, n, 0.6)))) under++;
    expect(under).toBeGreaterThanOrEqual(4);
    const posts = plan.posts.filter((p) => p.what.startsWith('footbridge'));
    expect(posts.length).toBe(FOOTBRIDGE.trestles.length * 2);
    for (const p of posts) expect(POSTS.some((q) => q.e === p.e && q.n === p.n) || POSTS.length === 0).toBe(true);
  });

  it('is in the bake’s station list with the shed: run bake:collision if not', () => {
    const list = realScenery().find((l) => l.kind === 'station')!;
    expect(list.things.length).toBe(trainShedSolids(kp.main, kp.prof, kp.platform!, top).boxes.length + plan.boxes.length);
  });

  it('is flown under at a train’s height and landed on', () => {
    const w = realTown();
    const m = new FreeFlight(w).init();
    m.start();
    const g = m.gull;
    const p = new Pilot(m);
    let tumbles = 0;
    let was = g.mode;
    const each = () => {
      if (g.mode === Mode.Tumble && was !== Mode.Tumble) tumbles++;
      was = g.mode;
    };
    const { a, b, deck } = FOOTBRIDGE;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ue = (b[0] - a[0]) / L;
    const un = (b[1] - a[1]) / L;
    // The span's middle, and points 14 m either side of it across the yard (the bridge's normal).
    const mid = { e: a[0] + ue * L * 0.5, n: a[1] + un * L * 0.5 };
    const side = (d: number, h: number) => v3(mid.e + un * d, mid.n - ue * d, h);
    const here = () => `(${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(2)}), mode ${g.mode}`;
    // The yard under it is the grids' ground and rails, not a block: the bake no longer holds the bridge.
    for (const f of [0.35, 0.45, 0.55, 0.65]) expect(w.cellTop(a[0] + ue * L * f, a[1] + un * L * f), `${f}: run bake:collision`).toBeLessThan(6);
    expect(p.flyTo(side(-40, 12), 5, 90, each), here()).toBe(true);
    // Under it, by the view alone (the pilot's flyTo keeps clear of the grids only).
    const low = (to: { e: number; n: number; h: number }, radius: number, seconds: number, every: () => void) => {
      for (let i = 0; i < seconds * 60; i++) {
        const de = to.e - g.pos.e;
        const dn = to.n - g.pos.n;
        const flat = Math.hypot(de, dn);
        if (flat < radius) return true;
        p.fly(Math.atan2(de, dn), Math.max(-0.4, Math.min(0.3, Math.atan2(to.h - g.pos.h, Math.max(flat, 8)))));
        p.step(g.mode === Mode.Air ? {} : { flap: true });
        every();
      }
      return false;
    };
    let passed = 0;
    let highest = -Infinity;
    const underIt = () => {
      each();
      if (w.sceneryNear(g.pos.e, g.pos.n, 0).some((q) => q.tag === 'roof' && insideSolid2d(q, g.pos.e, g.pos.n) && q.h0 > g.pos.h)) {
        passed++;
        highest = Math.max(highest, g.pos.h);
      }
    };
    expect(low(side(-14, 7), 2, 30, each), here()).toBe(true);
    expect(low(side(14, 7), 2, 30, underIt), here()).toBe(true);
    expect(passed, 'frames under the deck').toBeGreaterThan(3);
    expect(highest + 0.3).toBeLessThan(deck - FOOTBRIDGE_FORM.girder);
    expect(tumbles).toBe(0);
    // Round and down onto the deck, the landing held with the view on it.
    // Along the span, so that the look down meets the deck and not across its 1.9 m.
    expect(p.flyTo(side(20, deck + 6), 3, 40, each), here()).toBe(true);
    expect(p.flyTo(v3(mid.e - ue * 18, mid.n - un * 18, deck + 5), 2, 40, each), here()).toBe(true);
    expect(p.flyTo(v3(mid.e, mid.n, deck + 3), 1.0, 40, each), here()).toBe(true);
    for (let i = 0; i < 12 * 60 && (g.mode === Mode.Air || g.mode === Mode.Snap); i++) {
      p.look(Math.atan2(ue, un), -1.2, false);
      p.step({ land: true, back: true });
      each();
    }
    expect(g.mode, here()).toBe(Mode.Ground);
    expect(Math.abs(g.pos.h - 0.3 - deck), here()).toBeLessThan(0.15);
    expect(tumbles).toBe(0);
  }, 240_000);
});

describe("the platform roads' beds", () => {
  it('are the yard\'s ash from the buffers on, where the rule for a yard beside a house laid paving', () => {
    const grid = { e0: -10, n0: 40, cell: 2, nx: 130, ny: 115 };
    const mask = (areas: typeof GROUND_AREAS) =>
      buildGroundMask({
        grid,
        buildings: t.features.buildings.filter((b) => b.r.length >= 3 && b.r.some(([e, n]) => e > -20 && e < 260 && n > 30 && n < 280)).map((b) => b.r),
        quays: [],
        roads: [],
        lawns: [],
        ground: t.groundAt,
        green: () => 0,
        towns: AUTO_BOXES,
        areas,
      });
    const one = GROUND_AREAS.find((a) => a.id === 'kingswear-platform-1-road')!;
    const two = GROUND_AREAS.find((a) => a.id === 'kingswear-platform-2-road')!;
    const withThem = mask(GROUND_AREAS);
    const without = mask(GROUND_AREAS.filter((a) => a !== one && a !== two));
    // Under the shed, platform 1's band is from the outer wall to the platform's face (the coping overhangs the rest),
    // and not far under the platform or beyond the wall.
    for (let s = SHED.from + 2; s <= SHED.to - 1; s += 1) {
      const f = shedFrame(kp.main, kp.platform!, s);
      const at = (w: number) => [f.p.e + f.re * w, f.p.n + f.rn * w] as const;
      for (const w of [SHED_FORM.wallW + 0.05, -1.2, 0, 1.3]) expect(areaSdf(one, ...at(w)), `s ${s}, w ${w}`).toBeLessThan(0);
      for (const w of [SHED_FORM.wallW - 0.5, 1.9]) expect(areaSdf(one, ...at(w)), `s ${s}, w ${w}`).toBeGreaterThan(0);
    }
    // A point `s` m along a road and `w` m to its right (going north from the buffers).
    const along = (line: readonly (readonly [number, number])[], s: number, w: number) => {
      let left = s;
      for (let i = 1; i < line.length; i++) {
        const [ae, an] = line[i - 1]!;
        const [be, bn] = line[i]!;
        const L = Math.hypot(be - ae, bn - an);
        if (left <= L || i === line.length - 1) return [ae + ((be - ae) * left) / L + ((bn - an) / L) * w, an + ((bn - an) * left) / L - ((be - ae) / L) * w] as const;
        left -= L;
      }
      return [NaN, NaN] as const;
    };
    const roads = kingswearTrackPlan(rw.lines).roads;
    // Each band's middle (the mask is on 2 m cells and `surfaceAt` reads the nearest): the platform is on platform 1
    // road's right and on platform 2 road's left.
    for (const [id, area, s1, w] of [['platform-1', one, 144, -0.65], ['platform-2', two, 121, 0.9]] as const) {
      const line = roads.find((r) => r.id === id)!.line;
      let paved = 0;
      let seen = 0;
      for (let s = 4; s <= s1; s += 2) {
        const [e, n] = along(line, s, w);
        expect(areaSdf(area, e, n), `${id}, s ${s}`).toBeLessThan(-1.5);
        seen++;
        expect(surfaceAt(withThem, grid, e, n), `${id}, s ${s}`).toBe('loose');
        if (surfaceAt(without, grid, e, n) !== 'loose') paved++;
      }
      // What it mends: a good part of each bed was not ash before.
      expect(paved, id).toBeGreaterThan(seen / 4);
    }
  });
});
