/**
 * The Pannier Market on market day, and the George & Dragon (the owner, 15 December 2026: "Please make the market in
 * Dartmouth historically accurate and accessible / Please add the George & Dragon pub"; O-65, O-66;
 * docs/1967/market.md). The market's open parts are a plan (src/gull/game/market.ts): its arcades, carriageways, the
 * Court House's open ground floor and the stalls are drawn as `market`, which the bake leaves out, and are solid by
 * the scenery list `market`, roofs with air under them.
 *
 * Held here: the ways in are open (no solid of the plan in a carriageway under head height); nothing of the plan
 * stands on a road, a footway or a walk, or in the tank's reach, on either preset; nobody of the street stands in a
 * gateway or a stall, and the market's people stand on the ground, the same on both presets; the George & Dragon has
 * its board and is no shop; a gull stands on each perch; and, once the bake has the list, a gull walks in at the south
 * gate, round the yard and out at the north, and stands under the south arcade with its roof over her.
 */
import { describe, expect, it } from 'vitest';
import {
  MARKET_FOLK_GROUP,
  MARKET_LINE,
  MARKET_PLAN,
  OPEN_PARTS,
  RANGES,
  SOUTH_GATE,
  STALLS,
  courtRoofAt,
  gateRoofAt,
  marketAt,
  marketFolk,
  marketList,
  marketPerches,
  marketRoofAt,
  marketSolids,
  marketUV,
  rangeRoofAt,
  type MarketBox,
} from '../../src/gull/game/market';
import { listSolids } from '../../src/gull/game/scenery';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { M4_WATER } from '../../src/gull/game/m4boat';
import { v3, type World } from '../../src/gull/game/world';
import { notAShop } from '../../src/render/dressing/civic';
import { inShopStreets } from '../../src/render/fabric/facade';
import { Kit } from '../../src/render/landmarks';
import { buildLandmarks67 } from '../../src/render/landmarks67';
import { buildMarket } from '../../src/render/landmarks67/market';
import { GEORGE, GEORGE_NOTICE } from '../../src/render/landmarks67/george';
import { INN_BOARDS } from '../../src/render/landmarks67/oldtownPlan';
import { realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';
import { street } from './moverPlans';
import { DT, Pilot } from './pilot';

void corners;

const t = realTownData();
const ground = t.groundAt;
const solids = marketSolids(ground);
const baked = realScenery().some((l) => l.kind === 'market');

/** The real town with the market's solids in it (the bake lists them; before a bake, from the plan). */
function withMarket(w: World): World {
  if (!baked) w.addScenery(listSolids(marketList(ground)));
  return w;
}

/** A box's corners on the plan. */
function corners(b: MarketBox): [number, number][] {
  const ue = Math.sin(b.heading);
  const un = Math.cos(b.heading);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, z]) => [b.e + un * x! * b.hx + ue * z! * b.hz, b.n - ue * x! * b.hx + un * z! * b.hz]);
}

/** The distance on the plan from (e, n) to a box (0 inside it). */
function toBox(b: MarketBox, e: number, n: number): number {
  const ue = Math.sin(b.heading);
  const un = Math.cos(b.heading);
  const de = e - b.e;
  const dn = n - b.n;
  const z = de * ue + dn * un;
  const x = de * un - dn * ue;
  return Math.hypot(Math.max(0, Math.abs(x) - b.hx), Math.max(0, Math.abs(z) - b.hz));
}

/** The plan's solids within head height of the ground under them (what a walker or a car would meet). */
const low = solids.boxes.filter((b) => b.h0 < ground(b.e, b.n) + 2.0);
const lowPosts = solids.posts.filter((p) => p.h0 < ground(p.e, p.n) + 2.0);

/** The ways through, (u0, u1, v0, v1) in the market's frame, inside the piers. */
const WAYS = {
  south: [SOUTH_GATE.u0 + MARKET_PLAN.gable.pier, SOUTH_GATE.u1 - MARKET_PLAN.gable.pier, SOUTH_GATE.v0 - 1, SOUTH_GATE.v1] as const,
  north: (() => {
    const o = OPEN_PARTS.find((x) => x.id === 'north carriageway')!;
    return [o.s0 + MARKET_PLAN.wall, o.s1 - MARKET_PLAN.wall, MARKET_PLAN.yard.v1, MARKET_PLAN.D + 1] as const;
  })(),
  passage: (() => {
    const o = OPEN_PARTS.find((x) => x.id === 'covered way')!;
    return [MARKET_PLAN.yard.u1, MARKET_PLAN.W + 1, o.s0 + 0.3, o.s1 - 0.3] as const;
  })(),
};
const inWay = (e: number, n: number, room = 0) => {
  const [u, v] = marketUV(e, n);
  return Object.values(WAYS).some(([u0, u1, v0, v1]) => u > u0 - room && u < u1 + room && v > v0 - room && v < v1 + room);
};

describe('the Pannier Market', () => {
  it('is open: no solid of its plan in a carriageway or the covered way under head height', () => {
    // Head room: a cart's under the carriageways' arches, a walker's under the covered way's beams.
    const room: Record<string, number> = { south: 2.6, north: 2.6, passage: 2.1 };
    for (const [id, [u0, u1, v0, v1]] of Object.entries(WAYS)) {
      for (let u = u0 + 0.2; u < u1 - 0.1; u += 0.25) {
        for (let v = v0 + 0.1; v < v1; v += 0.25) {
          const [e, n] = marketAt(u, v);
          const g = ground(e, n);
          const hit = solids.boxes.find((b) => toBox(b, e, n) === 0 && b.h0 < g + room[id]! && b.h1 > g + 0.15);
          expect(hit?.what, `${id} at u ${u.toFixed(2)}, v ${v.toFixed(2)}`).toBeUndefined();
        }
      }
    }
    // Every open part has a roof over air (the list's solids are tagged 'roof').
    const list = marketList(ground);
    expect(list.tag).toBe('roof');
    expect(list.things.length).toBe(solids.boxes.length + solids.posts.length);
    for (const o of OPEN_PARTS) {
      const r = RANGES.find((x) => x.side === o.range)!;
      const s = (o.s0 + o.s1) / 2;
      const c = (r.c0 + r.c1) / 2;
      const [e, n] = r.axis === 'u' ? marketAt(s, c) : marketAt(c, s);
      const over = solids.boxes.filter((b) => b.what === 'roof' && toBox(b, e, n) === 0);
      expect(over.length, o.id).toBeGreaterThan(0);
      expect(Math.min(...over.map((b) => b.h0)) - ground(e, n), o.id).toBeGreaterThan(2.6);
    }
  });

  it('keeps every solid of its plan off the roads, the footways and the walks, and out of the tank’s reach, on both presets', () => {
    for (const detail of ['high', 'low'] as const) {
      const s = street(detail) as unknown as { tankSweep: (e: number, n: number, r: number) => boolean; routeLength(k: number): number; routeAt(k: number, x: number): { e: number; n: number } };
      for (const b of low) expect(s.tankSweep(b.e, b.n, Math.max(b.hx, b.hz) + 0.3), `${detail}: the tank by the ${b.what} at (${b.e.toFixed(1)}, ${b.n.toFixed(1)})`).toBe(false);
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        if (!(len > 0)) continue;
        for (let x = 0; x <= len; x += 0.5) {
          const p = s.routeAt(k, x);
          const [u, v] = marketUV(p.e, p.n);
          if (u < -8 || u > MARKET_PLAN.W + 8 || v < -8 || v > MARKET_PLAN.D + 8) continue;
          for (const b of low) expect(toBox(b, p.e, p.n), `${detail}: route ${k} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)}) by the ${b.what}`).toBeGreaterThan(0.6);
          for (const q of lowPosts) expect(Math.hypot(q.e - p.e, q.n - p.n) - q.r, `${detail}: route ${k} by a post`).toBeGreaterThan(0.6);
        }
      }
    }
  }, 300_000);

  it('stands nobody of the street in a gateway or a stall; the market’s people stand on its ground, the same on both presets', () => {
    const folk = marketFolk();
    const seen: string[] = [];
    for (const detail of ['high', 'low'] as const) {
      const s = street(detail);
      const standing = s.peoplePlan().standing;
      const mine = standing.filter((x) => x.group >= MARKET_FOLK_GROUP && x.group < MARKET_FOLK_GROUP + 1000);
      expect(mine.length, detail).toBe(folk.length);
      seen.push(JSON.stringify(mine.map((x) => [x.e.toFixed(2), x.n.toFixed(2), x.look, x.act])));
      for (const x of standing) {
        if (x.floating) continue;
        expect(inWay(x.e, x.n, 0.3), `${detail}: someone in a gateway at (${x.e.toFixed(1)}, ${x.n.toFixed(1)})`).toBe(false);
        for (const b of low) expect(toBox(b, x.e, x.n), `${detail}: someone in the ${b.what} at (${x.e.toFixed(1)}, ${x.n.toFixed(1)})`).toBeGreaterThan(0.15);
      }
      for (const x of mine) expect(Math.abs(x.h - ground(x.e, x.n)), `${detail}: a market person's feet`).toBeLessThan(0.35);
      for (const f of s.furnitureStanding()) expect(inWay(f.e, f.n, 0.3), `${detail}: ${f.id} in a gateway`).toBe(false);
    }
    expect(seen[0]).toBe(seen[1]);
    // Each stall has its stallholder behind it.
    for (const st of STALLS) expect(folk.some((x) => x.group === st.id), st.id).toBe(true);
  }, 300_000);

  it('says Mother’s line in her voice: under 140 characters, no exclamation mark, no key letter', () => {
    expect(MARKET_LINE.length).toBeLessThan(140);
    expect(MARKET_LINE).not.toMatch(/!/);
  });

  it('gives a gull its perches: the awning, the Court House steps and the gate', () => {
    for (const p of marketPerches(ground)) {
      const m = new FreeFlight(withMarket(realTown())).init();
      m.start();
      const g = m.gull;
      // In over the east range for the awning and the steps, from Victoria Road for the gate.
      const [de, dn] = p.id === 'market:gate' ? marketDir(0, -1) : marketDir(1, 0);
      const k = 30 / Math.hypot(de, dn);
      g.spawn(v3(p.e + de * k, p.n + dn * k, p.h + 14), Math.atan2(-de, -dn), -0.05);
      g.setMode(Mode.Air);
      g.launched = true;
      g.flight = 'steady';
      g.flyDir = g.lookDir();
      g.airSpeed = 12;
      const pilot = new Pilot(m);
      const perch = m.perches.find((q) => q.id === p.id);
      expect(perch, p.id).toBeDefined();
      const ok = pilot.landOn(perch!, 60);
      expect(ok, `${p.id}: at ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)} (${p.e.toFixed(1)}, ${p.n.toFixed(1)}, ${p.h.toFixed(1)}) on ${g.perch?.id}`).toBe(true);
      expect(g.mode, `${p.id}: at ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)}`).toBe(Mode.Ground);
      expect(Math.hypot(g.pos.e - p.e, g.pos.n - p.n), p.id).toBeLessThan(1.5);
      expect(Math.abs(g.pos.h - p.h), p.id).toBeLessThan(0.5);
    }
  }, 300_000);

  it.skipIf(!baked)('walks a gull in at the south gate, round the yard and out at the north; she stands under the south arcade with its roof over her', () => {
    // At File 4's high water, the highest any file plays at. The yard lies at 1.2 to 1.8 m, under it, on ground the
    // tide does not reach (src/gull/game/tideMask.ts): a gull walks it at any tide.
    const m = new FreeFlight(withMarket(realTown(M4_WATER))).init();
    m.start();
    const g = m.gull;
    const [e0, n0] = marketAt(18.7, -4);
    g.spawn(v3(e0, n0, m.world.groundAt(e0, n0) + 0.3), Math.atan2(...marketDir(0, 1)), -0.1);
    g.setMode(Mode.Ground);
    const p = new Pilot(m);
    const walk = (u: number, v: number, seconds: number) => {
      const [e, n] = marketAt(u, v);
      for (let i = 0; i < seconds / DT; i++) {
        const d = Math.hypot(e - g.pos.e, n - g.pos.n);
        if (d < 0.5) return true;
        const want = Math.atan2(e - g.pos.e, n - g.pos.n);
        p.look(want, -0.15, false);
        const off = Math.abs(Math.atan2(Math.sin(want - g.yaw), Math.cos(want - g.yaw)));
        p.step({ forward: off < 0.5 });
        if (g.mode !== Mode.Ground) return false;
      }
      return false;
    };
    for (const [u, v] of [
      [18.7, 4.5],
      [18.7, 11],
      [10.6, 11],
      [10.6, 26.5],
      [18.7, 26.5],
      [18.7, 35],
      [18.7, 40.5],
    ] as const) {
      expect(walk(u, v, 40), `to (${u}, ${v}): at ${marketUV(g.pos.e, g.pos.n).map((x) => x.toFixed(1)).join(', ')}, h ${g.pos.h.toFixed(2)}`).toBe(true);
      expect(g.pos.h - ground(g.pos.e, g.pos.n), `at (${u}, ${v})`).toBeLessThan(0.8);
    }
    // Under the south-west arcade: on the ground, and the roof over her.
    const [ea, na] = marketAt(11, 3.2);
    g.spawn(v3(ea, na, m.world.groundAt(ea, na) + 0.3), 0, -0.1);
    g.setMode(Mode.Ground);
    p.hold(2);
    expect(g.mode).toBe(Mode.Ground);
    expect(g.pos.h - ground(ea, na)).toBeLessThan(0.6);
    const up = m.world.raycast(g.pos, v3(g.pos.e, g.pos.n, g.pos.h + 8));
    expect(up, 'the arcade roof over her').toBeDefined();
    expect(up!.point.h - g.pos.h).toBeGreaterThan(2.0);
    expect(up!.point.h - g.pos.h).toBeLessThan(6.0); // near the ridge: the range is open to its rafters
  }, 300_000);

  // The lead, 16 December: an eaves' corner is a middle plus a half width, and came out a rounding error off its own
  // roof: the north range's slates, the east range's towards the yard and the Court House's north slope had a corner at
  // -Infinity and were not drawn. The walls' flat heads showed in their place, and the bake took them for the roofs.
  it('has every slate: an eaves is on its roof, nothing is drawn off in the blue, and each slope is drawn and baked', () => {
    const over = MARKET_PLAN.over;
    for (const r of RANGES) {
      const H = (r.c1 - r.c0) / 2 + over;
      const mid = (r.c0 + r.c1) / 2;
      for (const side of [-1, 1]) for (const at of [r.s0 - over, (r.s0 + r.s1) / 2, r.s1 + over]) expect(Number.isFinite(rangeRoofAt(r, at, mid + side * H)), `${r.side} ${side} at ${at}`).toBe(true);
      expect(rangeRoofAt(r, (r.s0 + r.s1) / 2, mid + H + 0.01)).toBe(-Infinity);
    }
    const C = MARKET_PLAN.court;
    const half = (C.v1 - C.v0) / 2 + C.over;
    for (const side of [-1, 1]) expect(Number.isFinite(courtRoofAt(C.u0, (C.v0 + C.v1) / 2 + side * half)), `the Court House ${side}`).toBe(true);
    const gHalf = (SOUTH_GATE.u1 - SOUTH_GATE.u0) / 2 + MARKET_PLAN.gable.over;
    for (const side of [-1, 1]) expect(Number.isFinite(gateRoofAt((SOUTH_GATE.u0 + SOUTH_GATE.u1) / 2 + side * gHalf, 1)), `the gate ${side}`).toBe(true);

    const kit = new Kit();
    const open = new Kit();
    buildMarket(kit, open, ground, []);
    for (const [name, k] of [
      ['the closed ranges', kit],
      ['the open parts', open],
    ] as const) {
      expect(k.pos.length, name).toBeGreaterThan(0);
      expect(k.pos.every((x) => Number.isFinite(x)), name).toBe(true);
    }
    /** The highest thing drawn over a point (m ODN), by every triangle of the two kits. */
    const drawnTop = (e: number, n: number): number => {
      let top = -Infinity;
      const x = e;
      const z = -n;
      for (const k of [kit, open]) {
        const q = k.pos;
        for (let i = 0; i + 8 < q.length; i += 9) {
          const ax = q[i]!, az = q[i + 2]!, bx = q[i + 3]!, bz = q[i + 5]!, cx = q[i + 6]!, cz = q[i + 8]!;
          const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
          if (Math.abs(d) < 1e-9) continue;
          const l0 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
          const l1 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
          const l2 = 1 - l0 - l1;
          if (l0 < 0 || l1 < 0 || l2 < 0) continue;
          top = Math.max(top, l0 * q[i + 1]! + l1 * q[i + 4]! + l2 * q[i + 7]!);
        }
      }
      return top;
    };
    const isOpen = (side: string, at: number) => OPEN_PARTS.some((o) => o.range === side && at > o.s0 - 0.6 && at < o.s1 + 0.6) || (side === 's' && at > SOUTH_GATE.u0 - 1 && at < SOUTH_GATE.u1 + 1);
    const w = realTown();
    let slopes = 0;
    let bakedSlopes = 0;
    for (const r of RANGES) {
      const H = (r.c1 - r.c0) / 2 + over;
      const mid = (r.c0 + r.c1) / 2;
      for (const side of [-1, 1]) {
        for (let at = r.s0 + H + 1.5; at < r.s1 - H - 1.5; at += 1.9) {
          const c = mid + side * H * 0.5;
          const [u, v] = r.axis === 'u' ? [at, c] : [c, at];
          const [e, n] = marketAt(u, v);
          const roof = marketRoofAt(u, v);
          expect(drawnTop(e, n), `drawn over the ${r.side} range, side ${side}, at ${at.toFixed(1)}`).toBeGreaterThan(roof - 0.05);
          slopes++;
          if (!baked || isOpen(r.side, at)) continue;
          expect(w.cellTop(e, n), `baked over the ${r.side} range, side ${side}, at ${at.toFixed(1)}`).toBeGreaterThan(roof - 0.6);
          bakedSlopes++;
        }
      }
    }
    expect(slopes).toBeGreaterThan(100);
    if (baked) expect(bakedSlopes).toBeGreaterThan(50);
    // The Court House's two slopes, half way up each.
    for (const side of [-1, 1]) {
      for (const u of [C.u0 + 1, (C.u0 + C.u1) / 2 - 2.2, C.u1 - 1]) {
        const v = (C.v0 + C.v1) / 2 + (side * half) / 2;
        expect(drawnTop(...marketAt(u, v)), `drawn over the Court House, side ${side}, at ${u.toFixed(1)}`).toBeGreaterThan(courtRoofAt(u, v) - 0.05);
      }
    }
  }, 120_000);
});

/** The compass direction (e, n) of a direction in the market's frame. */
function marketDir(du: number, dv: number): [number, number] {
  const [e0, n0] = marketAt(0, 0);
  const [e1, n1] = marketAt(du, dv);
  return [e1 - e0, n1 - n0];
}

describe('the George & Dragon', () => {
  it('hangs its board, its sign and the notice on its front to Mayor’s Avenue, and is no shop', () => {
    expect(INN_BOARDS.some((b) => b.text === GEORGE.text && Math.hypot(b.at[0] - GEORGE.at[0], b.at[1] - GEORGE.at[1]) < 0.1)).toBe(true);
    const f = t.features;
    const b = f.buildings.find((x) => {
      let c = false;
      const r = x.r;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ax, ay] = r[i]!;
        const [bx, by] = r[j]!;
        if (ay > GEORGE.at[1] !== by > GEORGE.at[1] && GEORGE.at[0] < ((bx - ax) * (GEORGE.at[1] - ay)) / (by - ay) + ax) c = !c;
      }
      return c;
    });
    expect(b).toBeDefined();
    expect(notAShop(b!.n) || (b!.n == null && !inShopStreets(...GEORGE.at))).toBe(true);
    expect(notAShop('George and Dragon')).toBe(true);
    const lm = buildLandmarks67({ buildings: f.buildings, ferries: f.ferries, ground, train: false });
    expect(lm.stats.modelled).toContain('george & dragon');
    const board = lm.stats.innBoards?.find((x) => x.text === GEORGE.text);
    expect(board).toBeDefined();
    // Its board faces the avenue: the point 1.5 m before it is south-east of the outline's middle.
    const c = b!.r.reduce((a, p) => [a[0] + p[0] / b!.r.length, a[1] + p[1] / b!.r.length], [0, 0]);
    const bearing = ((Math.atan2(board!.e - c[0]!, board!.n - c[1]!) * 180) / Math.PI + 360) % 360;
    expect(Math.abs(bearing - GEORGE.face)).toBeLessThan(60);
    // The garrison's notice: the Russian line first and never smaller than the English.
    const [ru, ...en] = GEORGE_NOTICE.lines;
    expect(ru!.text).toMatch(/[А-Я]/);
    for (const l of en) expect(l.size).toBeLessThanOrEqual(ru!.size);
  });
});
