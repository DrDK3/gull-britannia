/**
 * Noss as it was in June 1967 (the owner, O-120: "improve the historical accuracy of Noss buildings and their
 * surroundings"; docs/1967/noss.md, agent noss2). Held here: the shore on the lines of the sheet of about 1960 (the quay's
 * wall, the mud before it, Noss Creek open), the ground as drawn level behind the wall, the berth's cut under its ways, the
 * bridge over the railway clear of the trains and the way in over it, the vessel at the jetty afloat and clear of every
 * boat, and that taking the marina's ways out moves nobody.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildSandquay67 } from '../../src/render/sandquay67/index';
import { TrackProfile, trackGround } from '../../src/render/railway';
import { Railway, pathPoint } from '../../src/sim/env/railway';
import { LATER_AT, laterAt, roads1967 } from '../../src/gull/view/era1967';
import { FIXED_AFLOAT_1967 } from '../../src/gull/view/river1967';
import { NOSS_BRIDGE, NOSS_NORTH_WALL, NOSS_PATCH, NOSS_QUAY, NOSS_TRACK, berthAt, berthOf, berthTop, nossGroundAt, nossShoreBox, withoutNossPads } from '../../src/render/layout67/nossShore';
import { YARD_HANDS, YARD_HANDS_GROUP } from '../../src/render/period/yardHands';
import { GOODS_HANDS } from '../../src/render/layout67/goodsPlan'; // (goods) Kingswear's goods yard's men, after these
import { machineSolids } from '../../src/gull/game/plant';
import { WALK_GHOSTS } from '../../src/render/population';
import { NOSS_BERTH, NOSS_BRIDGE_LENGTH, NOSS_JETTY, NOSS_PENS, NOSS_PLANT, NOSS_SHEDS, bridgeAt, nossShedAt, nossSpanBoxes } from '../../src/render/sandquay67/plan';
import { realTownData } from '../fabric/realData';
import { street } from './moverPlans';
import { planScenery } from './sceneryPlans';
import { readFileSync } from 'node:fs';
import { realTideDistance } from './realtown';

const t = realTownData();
/** What a running line keeps clear over its rails (m), as reports/agents/trains.md has it. */
const TRACK_CLEAR_H = 4.2;
/** The running line under the bridge: its rails' level, how square it crosses (1 at a right angle) and how far along the bridge. */
function underTheBridge(): { rail: number; square: number; off: number } {
  const main = new Railway(t.features.railway!).main!;
  const prof = new TrackProfile(main, trackGround(t.groundAt));
  const [a, b] = [NOSS_BRIDGE.east, NOSS_BRIDGE.west];
  const [ue, un] = [(b[0] - a[0]) / NOSS_BRIDGE_LENGTH, (b[1] - a[1]) / NOSS_BRIDGE_LENGTH];
  const beside = (s: number) => {
    const p = pathPoint(main, s);
    return { along: (p.e - a[0]) * ue + (p.n - a[1]) * un, across: (p.e - a[0]) * -un + (p.n - a[1]) * ue };
  };
  let best = { s: 0, off: 0, d: Infinity };
  for (let s = 0; s < main.length; s += 0.25) {
    const { along: off, across } = beside(s);
    if (off > 0 && off < NOSS_BRIDGE_LENGTH && Math.abs(across) < best.d) best = { s, off, d: Math.abs(across) };
  }
  const [p, q] = [pathPoint(main, best.s - 2), pathPoint(main, best.s + 2)];
  return { rail: prof.at(best.s), off: best.off, square: 1 - Math.abs(((q.e - p.e) * ue + (q.n - p.n) * un) / Math.hypot(q.e - p.e, q.n - p.n)) };
}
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
      // (Within 14 m of the berth the ground before a wall's end is the bank of the berth's hard.)
      for (const [e, n] of along(w.line, -5)) if (Math.abs(berthOf(e, n)[1]) > 20) expect(t.noss.drawnAt(e, n)!, `before (${e.toFixed(0)}, ${n.toFixed(0)})`).toBeLessThan(0.3);
    }
    // 25 m in from today's: the marina's quay stood where the river is.
    for (const [e, n] of [[-262, 2060], [-240, 2045], [-205, 2005], [-185, 1985]] as const) expect(t.groundAt(e, n), `(${e}, ${n})`).toBeLessThan(0);
  });

  it('has Noss Creek open to its south bank, and the tide in it', () => {
    for (const [e, n] of [[-95, 2095], [-70, 2100], [-60, 2130], [-90, 2140]] as const) {
      expect(t.groundAt(e, n), `(${e}, ${n})`).toBeLessThan(1);
      expect(realTideDistance()(e, n), `tide (${e}, ${n})`).toBeGreaterThan(0);
    }
  });

  it('has the berth on a hard from the walls’ ends to its toe: ground under the groundway, banked into the mud', () => {
    // The ground's rule only cut, and past the walls the mud was two to six metres under the concrete.
    for (let s = 40; s <= NOSS_BERTH.toe; s += 4) for (const c of [-3, 0, 3]) {
      const h = t.noss.drawnAt(...berthAt(s, c))!;
      expect(h, `under the groundway ${s} m down, ${c} m across`).toBeLessThan(berthTop(s) - 0.1);
      expect(h, `under the groundway ${s} m down, ${c} m across`).toBeGreaterThan(berthTop(s) - 1.3);
    }
    // The bank is down in the mud 14 m out, and gone 14 m beyond the toe.
    for (const s of [64, 76, 88]) for (const c of [-22, 22]) if (s > 70 || c > 0) expect(t.noss.drawnAt(...berthAt(s, c))!, `mud ${s} m down, ${c} m across`).toBeLessThan(-0.5);
    expect(t.noss.drawnAt(...berthAt(NOSS_BERTH.toe + 14, 0))!).toBeLessThan(-4);
  });

  it('has no hardstanding of today’s marina in its ground: the game lays its pads without Noss’s buildings', () => {
    // The data's buildings at Noss are today's. The game laid their pads into the 8 m ground after 1967's shore (the
    // tests' town, on 1967's buildings, never had them): the water read a pad beside the berth as dry land.
    const today = JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url), 'utf8')) as { buildings: { r: [number, number][] }[] };
    const mid = (b: { r: [number, number][] }) => [b.r.reduce((s, p) => s + p[0], 0) / b.r.length, b.r.reduce((s, p) => s + p[1], 0) / b.r.length] as const;
    expect(today.buildings.filter((b) => nossShoreBox(...mid(b))).length).toBeGreaterThan(0);
    const kept = withoutNossPads(today).buildings;
    expect(kept.filter((b) => nossShoreBox(...mid(b)))).toHaveLength(0);
    expect(today.buildings.length - kept.length).toBe(today.buildings.filter((b) => nossShoreBox(...mid(b))).length);
    for (const f of ['../../src/app/geoLoader.ts', '../fabric/realData.ts']) expect(readFileSync(new URL(f, import.meta.url), 'utf8'), f).toContain('layPads(padBuildings('); // padsOf1967.ts: withoutNossPads and two more
    // And so the bed the river reads beside the berth is the mud, in the game as here.
    for (const s of [60, 64, 68]) for (const c of [8, 12]) expect(t.geo.bedElevation(berthAt(s, c)[1], berthAt(s, c)[0]), `bed ${s} m down, ${c} m across`).toBeLessThan(0.6);
  });

  it('has the river over the ways’ foot: the tide’s mask goes on from the berth’s own shore, with no step at the rings beside it', () => {
    // Today's mask has the marina's made ground here. Left as it was between the two rings, the water stood in a wall's
    // shade over the ways' foot (under 4 m into the water by the mask) and jumped to twenty metres at either side.
    const tide = realTideDistance();
    for (const c of [-6, -3, 0, 3, 6]) {
      let last = -Infinity;
      for (let s = 64; s <= NOSS_BERTH.toe; s += 4) {
        const d = tide(...berthAt(s, c));
        expect(d, `tide ${s} m down the berth, ${c} m across`).toBeGreaterThan(2);
        expect(d, `tide ${s} m down the berth, ${c} m across: no step back`).toBeGreaterThan(last - 4.5);
        last = d;
      }
      expect(tide(...berthAt(76, c)), `open water 76 m down, ${c} m across`).toBeGreaterThan(12);
    }
    // The dry ways are no wetter than today's mask had them.
    for (const s of [30, 40, 50]) expect(tide(...berthAt(s, 0)), `dry ${s} m down`).toBeLessThan(0);
  });

  it('leaves everything outside its box alone, and its patch meets the ground about it', () => {
    for (let e = -340; e <= 40; e += 11) for (let n = 1820; n <= 2240; n += 11) for (const h of [-6, 0, 3, 8, 15]) {
      if (!nossShoreBox(e, n)) expect(nossGroundAt(e, n, h)).toBe(h);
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
    expect(laterAt([[-224, 2084], [-198, 2084], [-198, 2102], [-224, 2102]])).toBe(false);
    const k = t.features.buildings.map((b) => b.k!);
    expect(new Set(k).size).toBe(k.length);
    expect(k.includes(3189) && k.includes(3601)).toBe(true);
  });
});

describe('the way in to Noss', () => {
  it('goes over the railway on a span the trains pass under', () => {
    // Its rails' level where it crosses, from the line's own profile.
    const { rail, square, off } = underTheBridge();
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

describe('the hands in the yard', () => {
  it('are ten men, the last in the list and the same on both presets, each on open ground', () => {
    const men = (d: 'high' | 'low') => street(d).peoplePlan().standing.slice(-YARD_HANDS.length - GOODS_HANDS.length, -GOODS_HANDS.length);
    expect(men('low')).toEqual(men('high'));
    men('high').forEach((m, i) => {
      const x = YARD_HANDS[i]!;
      expect([m.e, m.n, m.group]).toEqual([x.e, x.n, YARD_HANDS_GROUP + x.group]);
      expect(nossShedAt(m.e, m.n, 0.6), x.role).toBe(false);
      for (const p of NOSS_PLANT.flatMap((q) => machineSolids(q).boxes)) if (p.h0 < m.h + 2) expect(Math.hypot(p.e - m.e, p.n - m.n), `${x.role} by the plant`).toBeGreaterThan(Math.max(p.hx, p.hz) + 0.4);
      if (x.y === undefined) expect(Math.abs(m.h - t.noss.drawnAt(m.e, m.n)!), x.role).toBeLessThan(0.05);
      else expect(x.y).toBe(NOSS_JETTY.deck);
    });
  });
});

describe('the vessel at the jetty', () => {
  it('lies along its river face, with water under her but at the lowest tides, clear of every moored boat', () => {
    const v = FIXED_AFLOAT_1967.find((b) => b.id === 'coaster-noss')!;
    const [a, b] = [NOSS_JETTY.line[0]!, NOSS_JETTY.line[1]!];
    const face = (a[0] + b[0]) / 2 - NOSS_JETTY.width / 2;
    expect(face - (v.e + v.beam / 2)).toBeGreaterThan(0.2);
    expect(face - (v.e + v.beam / 2)).toBeLessThan(2);
    for (let s = -0.45; s <= 0.45; s += 0.1) expect(t.groundAt(v.e, v.n + s * v.length), `${s}`).toBeLessThan(-3);
    for (const m of planScenery('high').find((l) => l.kind === 'moorings')!.things) expect(Math.hypot(m.at[0]! - v.e, m.at[1]! - v.n)).toBeGreaterThan(v.length / 2 + 15);
  });
});

describe('the sheds and the rails', () => {
  it('roofs every shed with its ridge up the middle and its eaves down each side', () => {
    const g = buildSandquay67({ ground: t.groundAt, detail: 'high' }).group;
    g.updateMatrixWorld(true);
    const solid = g.children.filter((o) => o.name === 'noss67');
    expect(solid.length).toBe(1);
    const ray = new THREE.Raycaster();
    const top = (e: number, n: number) => {
      ray.set(new THREE.Vector3(e, 90, -n), new THREE.Vector3(0, -1, 0));
      return ray.intersectObjects(solid, true)[0]?.point.y ?? -Infinity;
    };
    for (const s of NOSS_SHEDS) {
      const b = (s.bearing * Math.PI) / 180;
      const at = (a: number, c: number) => top(s.at[0] + Math.sin(b) * a + Math.cos(b) * c, s.at[1] + Math.cos(b) * a - Math.sin(b) * c);
      expect(Math.abs(at(1, 0.1) - s.ridge), `${s.id}: its ridge`).toBeLessThan(0.4);
      // (A neighbour's higher roof may lie over one side of a bay; never over both.)
      const eaves = Math.min(at(1, s.wid / 2 - 0.4), at(1, 0.4 - s.wid / 2));
      expect(Math.abs(eaves - s.eaves), `${s.id}: its eaves`).toBeLessThan(0.7);
    }
  });

  it('draws the hill down beside the running line, and moves no rail', () => {
    for (let k = 1; k < NOSS_TRACK.length; k++) {
      const [a, b] = [NOSS_TRACK[k - 1]!, NOSS_TRACK[k]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const c of [-1, 0, 1]) {
        const [e, n] = [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / l) * c, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / l) * c];
        const drawn = t.noss.drawnAt(e, n);
        if (drawn === undefined || e > -8) continue;
        expect(drawn - t.groundAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), `at (${e.toFixed(0)}, ${n.toFixed(0)})`).toBeLessThan(0.15);
      }
    }
  });
});
