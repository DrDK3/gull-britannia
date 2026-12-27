/**
 * Noss as it was in June 1967 (the owner, O-120: "improve the historical accuracy of Noss buildings and their
 * surroundings"; docs/1967/noss.md, agent noss2). Held here: the shore on the lines of the sheet of about 1960 (the quay's
 * wall, the mud before it, Noss Creek open), the ground as drawn level behind the wall, the berth's cut under its ways, the
 * bridge over the railway clear of the trains and the way in over it, the vessel at the jetty afloat and clear of every
 * boat, and that taking the marina's ways out moves nobody.
 */
import { describe, expect, it } from 'vitest';
import { TRACK_CLEAR_H, spanOverRail } from './noss2Rail';
import { LATER_AT, laterAt, roads1967 } from '../../src/gull/view/era1967';
import { FIXED_AFLOAT_1967 } from '../../src/gull/view/river1967';
import { NOSS_BRIDGE, NOSS_NORTH_WALL, NOSS_PATCH, NOSS_QUAY, berthAt, berthTop, nossGroundAt, nossShoreBox } from '../../src/render/layout67/nossShore';
import { WALK_GHOSTS } from '../../src/render/population';
import { NOSS_BERTH, NOSS_BRIDGE_LENGTH, NOSS_JETTY, NOSS_PENS, NOSS_SHEDS, bridgeAt, nossSpanBoxes } from '../../src/render/sandquay67/plan';
import { realTownData } from '../fabric/realData';
import { street } from './moverPlans';
import { planScenery } from './sceneryPlans';
import { realTideDistance } from './realtown';

const t = realTownData();
/** Every 3 m along a wall: the point `off` m from its face, on the land's side (the left of its line) or, less than nought, the river's. */
function along(line: readonly (readonly [number, number])[], off: number): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1]!, line[k]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 1.5; s < l - 1; s += 3) out.push([a[0] + ((b[0] - a[0]) * s - (b[1] - a[1]) * off) / l, a[1] + ((b[1] - a[1]) * s + (b[0] - a[0]) * off) / l]);
  }
  return out;
}

describe('the shore at Noss', () => {
  it('has the quay on the sheet’s line: level ground behind the wall, mud under high water before it', () => {
    for (const w of [NOSS_QUAY, NOSS_NORTH_WALL]) {
      expect(t.quays.some((q) => q.line.length === w.line.length && q.line[0]![0] === w.line[0]![0])).toBe(true);
      for (const [e, n] of along(w.line, 5)) if (Math.hypot(e + 249, n - 2130) > 8 && Math.hypot(e + 266, n - 2121) > 12) expect(Math.abs(t.noss.drawnAt(e, n)! - w.top), `behind (${e.toFixed(0)}, ${n.toFixed(0)})`).toBeLessThan(0.5);
      for (const [e, n] of along(w.line, -5)) expect(t.noss.drawnAt(e, n)!, `before (${e.toFixed(0)}, ${n.toFixed(0)})`).toBeLessThan(0.3);
    }
    // 25 m in from today's: the marina's quay stood where the river is.
    for (const [e, n] of [[-262, 2060], [-240, 2045], [-205, 2005], [-185, 1985]] as const) expect(t.groundAt(e, n), `(${e}, ${n})`).toBeLessThan(0);
  });

  it('has Noss Creek open to its south bank, and the tide in it', () => {
    for (const [e, n] of [[-95, 2095], [-70, 2100], [-60, 2130], [-90, 2140]] as const) {
      expect(t.groundAt(e, n), `(${e}, ${n})`).toBeLessThan(1);
      expect(realTideDistance()(e, n), `tide (${e}, ${n})`).toBeLessThan(0);
    }
  });

  it('says the same laid twice, and nothing outside its box', () => {
    for (let e = -300; e <= -15; e += 11) for (let n = 1850; n <= 2200; n += 11) for (const h of [-6, 0, 3, 8, 15]) {
      const once = nossGroundAt(e, n, h);
      expect(nossGroundAt(e, n, once), `(${e}, ${n}) ${h}`).toBeCloseTo(once, 6);
      if (!nossShoreBox(e, n)) expect(once).toBe(h);
    }
    // The patch of 4 m ground meets the 8 m ground at its edge.
    const P = NOSS_PATCH;
    for (let e = P.e0 + 6; e < P.e0 + P.nx * 4 - 6; e += 8) for (const n of [P.n0 + 4, P.n0 + P.ny * 4 - 4]) expect(Math.abs(t.noss.at(e, n)! - t.geo.bedElevation(n, e)), `(${e}, ${n})`).toBeLessThan(0.6);
  });

  it('keeps the ground under the berth’s ways as far as the water', () => {
    for (let s = 0; s <= NOSS_BERTH.toe; s += 2) for (const c of [-5, 0, 5]) expect(t.noss.drawnAt(...berthAt(s, c))! - berthTop(s), `${s} m down, ${c}`).toBeLessThan(0.1);
  });
});

describe('the works at Noss', () => {
  it('is 22 sheds, no two through each other but where the sheet joins them, and four open pens', () => {
    expect(NOSS_SHEDS.length).toBe(22);
    expect(new Set(NOSS_SHEDS.map((s) => s.id)).size).toBe(22);
    const joined = (id: string) => (id.startsWith('works') ? 'works' : id.startsWith('south-shed') ? 'south' : id);
    const inShed = (s: (typeof NOSS_SHEDS)[number], e: number, n: number) => {
      const a = (s.bearing * Math.PI) / 180;
      const [de, dn] = [e - s.at[0], n - s.at[1]];
      return Math.abs(de * Math.sin(a) + dn * Math.cos(a)) < s.len / 2 && Math.abs(de * Math.cos(a) - dn * Math.sin(a)) < s.wid / 2;
    };
    for (const s of NOSS_SHEDS) for (const o of NOSS_SHEDS) {
      if (joined(s.id) === joined(o.id)) continue;
      const a = (s.bearing * Math.PI) / 180;
      for (let x = -0.5; x <= 0.5; x += 0.1) for (let y = -0.5; y <= 0.5; y += 0.25) {
        expect(inShed(o, s.at[0] + Math.sin(a) * x * s.len + Math.cos(a) * y * s.wid, s.at[1] + Math.cos(a) * x * s.len - Math.sin(a) * y * s.wid), `${s.id} in ${o.id}`).toBe(false);
      }
    }
    expect(NOSS_PENS.bays).toBe(4);
  });

  it('leaves out eight of today’s outlines at Noss and renumbers nothing', () => {
    expect(LATER_AT.filter((m) => nossShoreBox(m.e, m.n)).length).toBe(8);
    expect(laterAt([[-224, 2084], [-198, 2084], [-198, 2102], [-224, 2102]])).toBeUndefined();
    const k = t.features.buildings.map((b) => b.k!);
    expect(new Set(k).size).toBe(k.length);
    expect(k.includes(3189) && k.includes(3601)).toBe(true);
  });
});

describe('the way in to Noss', () => {
  it('goes over the railway on a span the trains pass under', () => {
    // Its rails' level where it crosses, from the line's own profile.
    const { rail, square, off } = spanOverRail(t);
    expect(NOSS_BRIDGE.deck - NOSS_BRIDGE.thick - rail).toBeGreaterThanOrEqual(TRACK_CLEAR_H);
    expect(square).toBeGreaterThan(0.95);
    // The line runs in the middle of the span, 2.5 m and more from either abutment.
    expect(Math.abs(off - (NOSS_BRIDGE.from + NOSS_BRIDGE.to) / 2)).toBeLessThan(1);
    for (const b of nossSpanBoxes()) expect(b.h0).toBeGreaterThan(rail + TRACK_CLEAR_H - 0.01);
    expect(planScenery('high').find((l) => l.kind === 'bridges')!.things.length).toBeGreaterThanOrEqual(3);
  });

  it('meets the track at each end, and the track begins west of the bridge', () => {
    expect(Math.abs(t.groundAt(...bridgeAt(0)) - NOSS_BRIDGE.eastTop)).toBeLessThan(0.7);
    expect(Math.abs(t.noss.drawnAt(...bridgeAt(NOSS_BRIDGE_LENGTH + 0.5))! - NOSS_BRIDGE.westTop)).toBeLessThan(0.6);
    const way = roads1967(t.roads).roads.filter((r) => r.l.some((p) => Math.hypot(p[0] + 66.7, p[1] - 1976.6) < 0.5));
    expect(way.length).toBe(1);
    expect(Math.hypot(way[0]!.l[0]![0] - NOSS_BRIDGE.west[0], way[0]!.l[0]![1] - NOSS_BRIDGE.west[1])).toBeLessThan(0.1);
  });

  it('deals nobody to a way that is gone, on either preset', () => {
    for (const d of ['high', 'low'] as const) {
      const s = street(d);
      for (const w of s.peoplePlan().walkers) {
        const p = s.routeAt(w.seg, 0);
        for (const g of WALK_GHOSTS) expect(Math.hypot(p.e - g.l[0]![0], p.n - g.l[0]![1])).toBeGreaterThan(0.5);
      }
    }
  });
});

describe('the vessel at the jetty', () => {
  it('lies along its river face, afloat at low water, clear of every moored boat', () => {
    const v = FIXED_AFLOAT_1967.find((b) => b.id === 'coaster-noss')!;
    const [a, b] = [NOSS_JETTY.line[0]!, NOSS_JETTY.line[1]!];
    const face = (a[0] + b[0]) / 2 - NOSS_JETTY.width / 2;
    expect(face - (v.e + v.beam / 2)).toBeGreaterThan(0.2);
    expect(face - (v.e + v.beam / 2)).toBeLessThan(2);
    for (let s = -0.45; s <= 0.45; s += 0.1) expect(t.groundAt(v.e, v.n + s * v.length), `${s}`).toBeLessThan(-4);
    for (const m of planScenery('high').find((l) => l.kind === 'moorings')!.things) expect(Math.hypot(m.at[0]! - v.e, m.at[1]! - v.n)).toBeGreaterThan(v.length / 2 + 15);
  });
});
