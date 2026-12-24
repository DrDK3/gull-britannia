/**
 * The garrison's patrol vessels and the crabbers alongside them (the owner, 15 December 2026, O-57;
 * src/gull/game/flotilla.ts, docs/1967/patrol.md).
 *
 * Each type is held to the record's figures; each group to its wall, with the crabbers between the wall and the patrol
 * vessel; on the real town the patrol vessel floats at the lowest water any file plays at and each crabber takes the
 * mud where the plan says; every hull keeps clear of the helicopters' stations, S-197's way out, the station pontoons and
 * the Boat Float's mouth, and every mast stays under the jets' ceiling; the measured solid shape hangs nothing over her
 * side; the bake lists each; and a gull flown from the quay stands on every deck.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CRABBER, DARTMOUTH_OFF, EMBANKMENT_WALL, FLOTILLA, JETTY_HEAD, KINGSWEAR_OFF, FLOTILLA_BEDS, FLOTILLA_LINE, LOW_WATER_ODN, P122, P183, offWall, type FlotillaVessel } from '../../src/gull/game/flotilla';
import { FIXED_AFLOAT_1967, LANDINGS_CLEAR_1967 } from '../../src/gull/view/river1967';
import { HELI_STATIONS } from '../../src/gull/game/helicopters';
import { S197_TRACK } from '../../src/gull/game/m6route';
import { MAST_CEILING_ODN } from '../../src/gull/game/fleet67';
import { BOATFLOAT_BRIDGE } from '../../src/render/boatfloatPlan';
import { WHARF_JETTY, jettyParts } from '../../src/render/layout67/plan';
import { GANGWAY_BOARD, flotillaModel } from '../../src/render/afloat/patrol1967';
import { RUSSIAN } from '../../src/render/dressing/texts';
import { shapeOf } from '../../src/gull/view/solidShapes';
import { FLOTILLA_PLACE, FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { v3 } from '../../src/gull/game/world';
import { realScenery, realTown } from './realtown';
import { riverData } from './riverData';
import { Pilot } from './pilot';
import { kingswearTrackPlan, RAIL_TREES_M } from '../../src/render/layout67/kingswearTrack';
import { realTownData } from '../fabric/realData';

/** A point in a vessel's frame (x starboard, z aft) on the map. */
function at(v: FlotillaVessel, x: number, z: number): { e: number; n: number } {
  const s = Math.sin(v.heading);
  const c = Math.cos(v.heading);
  return { e: v.e - s * z + c * x, n: v.n - c * z - s * x };
}
/** Points over her hull's outline (a box to her length and beam). */
function hullPoints(v: FlotillaVessel, step = 0.5, inset = 0): { e: number; n: number; x: number; z: number }[] {
  const out: { e: number; n: number; x: number; z: number }[] = [];
  for (let z = -v.length / 2 + inset; z <= v.length / 2 - inset; z += step) for (let x = -v.beam / 2 + inset; x <= v.beam / 2 - inset; x += step / 2) out.push({ ...at(v, x, z), x, z });
  return out;
}
const patrols = FLOTILLA.filter((v) => v.kind !== 'crabber');
/** The highest water any file plays at (m ODN, about: a spring tide's high water), for the masts. */
const HIGH_WATER_ODN = 2.8;

describe('the flotilla: its plan', () => {
  it('draws two types of 1967 to the record’s figures, both built before June 1967', () => {
    expect([P122.length, P122.beam, P122.draught]).toEqual([52.24, 6.55, 2.2]);
    expect([P183.length, P183.beam, P183.draught]).toEqual([25.5, 6.18, 1.24]);
    for (const t of [P122, P183]) expect(t.built[1]).toBeLessThan(1967);
    for (const v of patrols) {
      const t = v.kind === 'patrol-122' ? P122 : P183;
      expect([v.length, v.beam, v.draught]).toEqual([t.length, t.beam, t.draught]);
      expect(v.pennant, v.id).toMatch(/^\d{2,3}$/);
    }
    // The crabbers are the moored fleet's, scaled to their length.
    for (const v of FLOTILLA.filter((x) => x.kind === 'crabber')) expect(v.beam).toBeCloseTo((CRABBER.beam * v.length) / CRABBER.ref, 5);
  });

  it('is in the river’s list of vessels lying still, by its own place', () => {
    for (const v of FLOTILLA) {
      const b = FIXED_AFLOAT_1967.find((x) => x.id === v.id);
      expect(b, v.id).toBeDefined();
      expect([b!.e, b!.n, b!.heading, b!.bed]).toEqual([v.e, v.n, v.heading, v.bed]);
    }
  });

  it('lays each group at its wall: the crabbers between the wall and the patrol vessel, abreast her, touching nobody', () => {
    const dart = FLOTILLA.filter((v) => v.group === 'dartmouth');
    expect(dart.filter((v) => v.kind === 'crabber').length).toBeGreaterThanOrEqual(2);
    const W = EMBANKMENT_WALL;
    const off = (v: FlotillaVessel) => {
      const L = Math.hypot(W.b[0] - W.a[0], W.b[1] - W.a[1]);
      const ue = (W.b[0] - W.a[0]) / L;
      const un = (W.b[1] - W.a[1]) / L;
      return (v.e - W.a[0]) * un - (v.n - W.a[1]) * ue;
    };
    const sorted = [...dart].sort((a, b) => off(a) - off(b));
    expect(sorted.at(-1)!.kind).toBe('patrol-183');
    // Side by side: each one's outer side inside the next one's inner side, 0.2 to 1.5 m apart (fenders).
    for (let i = 0; i + 1 < sorted.length; i++) {
      const gap = off(sorted[i + 1]!) - sorted[i + 1]!.beam / 2 - (off(sorted[i]!) + sorted[i]!.beam / 2);
      expect(gap, `${sorted[i]!.id} / ${sorted[i + 1]!.id}`).toBeGreaterThan(0.2);
      expect(gap).toBeLessThan(1.5);
    }
    expect(off(sorted[0]!) - sorted[0]!.beam / 2, 'the inner crabber off the wall').toBeGreaterThan(0.3);
    expect(off(sorted.at(-1)!)).toBeCloseTo(DARTMOUTH_OFF.patrol, 5);
    // The patrol vessel's gangway is on the crabbers' side.
    const p = sorted.at(-1)!;
    const toWall = offWall(W, 0, 0);
    const side = Math.sign((toWall.e - p.e) * Math.cos(p.heading) - (toWall.n - p.n) * Math.sin(p.heading));
    expect(p.land).toBe(side);
  });

  it('lays the Kingswear group at the railway jetty’s head: the submarine chaser to its face, the crabbers outside her', () => {
    const [, head] = jettyParts();
    expect(head.e).toBeCloseTo(JETTY_HEAD.e, 2);
    expect(head.n).toBeCloseTo(JETTY_HEAD.n, 2);
    expect(head.bearing).toBe(JETTY_HEAD.along);
    expect(head.width / 2).toBe(JETTY_HEAD.halfWidth);
    expect((WHARF_JETTY.bearing + 360) % 360).toBe(JETTY_HEAD.out);
    const out = (v: FlotillaVessel) => {
      const t = (JETTY_HEAD.out * Math.PI) / 180;
      return (v.e - JETTY_HEAD.e) * Math.sin(t) + (v.n - JETTY_HEAD.n) * Math.cos(t) - JETTY_HEAD.halfWidth;
    };
    const kw = FLOTILLA.filter((v) => v.group === 'kingswear').sort((a, b) => out(a) - out(b));
    expect(kw.map((v) => v.kind)).toEqual(['patrol-122', 'crabber', 'crabber']);
    expect(out(kw[0]!)).toBeCloseTo(KINGSWEAR_OFF.patrol, 5);
    expect(out(kw[0]!) - kw[0]!.beam / 2, 'her fenders’ room off the face').toBeGreaterThan(0.3);
    for (let i = 0; i + 1 < kw.length; i++) {
      const gap = out(kw[i + 1]!) - kw[i + 1]!.beam / 2 - (out(kw[i]!) + kw[i]!.beam / 2);
      expect(gap, `${kw[i]!.id} / ${kw[i + 1]!.id}`).toBeGreaterThan(0.2);
      expect(gap).toBeLessThan(1.5);
    }
    // Nothing of any of them in the jetty.
    const inRing = (r: readonly (readonly [number, number])[], e: number, n: number) => {
      let c = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i]![1] > n !== r[j]![1] > n && e < ((r[j]![0] - r[i]![0]) * (n - r[i]![1])) / (r[j]![1] - r[i]![1]) + r[i]![0]) c = !c;
      return c;
    };
    for (const v of kw) for (const p of hullPoints(v, 0.5)) for (const part of jettyParts()) expect(inRing(part.ring, p.e, p.n), `${v.id} in the jetty`).toBe(false);
  });

  it('lies well off every road of Kingswear’s track plan of 1967 (the trains’ 2.5 m and the trees’ 4 m are ashore)', () => {
    const roads = kingswearTrackPlan(realTownData().features.railway!.lines).roads;
    expect(roads.length).toBeGreaterThanOrEqual(15);
    const seg = (e: number, n: number, a: readonly number[], b: readonly number[]) => {
      const dx = b[0]! - a[0]!;
      const dy = b[1]! - a[1]!;
      const t = Math.max(0, Math.min(1, ((e - a[0]!) * dx + (n - a[1]!) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(e - a[0]! - t * dx, n - a[1]! - t * dy);
    };
    let least = Infinity;
    for (const v of FLOTILLA.filter((x) => x.group === 'kingswear'))
      for (const p of hullPoints(v, 1))
        for (const r of roads) for (let i = 1; i < r.line.length; i++) least = Math.min(least, seg(p.e, p.n, r.line[i - 1]!, r.line[i]!));
    expect(least).toBeGreaterThan(10 * RAIL_TREES_M);
  });

  it('keeps clear of the helicopters’ stations, S-197’s way out, the station pontoons and the Boat Float’s mouth', () => {
    for (const v of FLOTILLA) {
      const pts = hullPoints(v, 1);
      for (const [id, s] of Object.entries(HELI_STATIONS)) expect(Math.min(...pts.map((p) => Math.hypot(p.e - s.e, p.n - s.n))), `${v.id} / ${id}`).toBeGreaterThan(27 + 12);
      let s197 = Infinity;
      for (let t = 0; t <= S197_TRACK.length; t += 2) {
        const q = S197_TRACK.at(t);
        s197 = Math.min(s197, ...pts.map((p) => Math.hypot(p.e - q.e, p.n - q.n)));
      }
      expect(s197, `${v.id} / S-197`).toBeGreaterThan(12);
      for (const r of LANDINGS_CLEAR_1967) expect(Math.min(...pts.flatMap((p) => r.ring.map((q) => Math.hypot(p.e - q[0], p.n - q[1])))), `${v.id} / ${r.name}`).toBeGreaterThan(30);
      expect(Math.min(...pts.map((p) => Math.hypot(p.e - BOATFLOAT_BRIDGE.river[0], p.n - BOATFLOAT_BRIDGE.river[1]))), `${v.id} / the Boat Float’s bridge`).toBeGreaterThan(15);
    }
  });

  it('keeps every mast under the jets’ ceiling at high water', () => {
    for (const t of [P122, P183]) expect(HIGH_WATER_ODN + t.mastTop).toBeLessThan(MAST_CEILING_ODN);
  });

  it('hangs nothing of her solid over her side, and keeps her mast and her decks solid', () => {
    for (const v of FLOTILLA) {
      const m = flotillaModel(v, v.land);
      const lod = m.children.find((c) => (c as THREE.LOD).isLOD) as THREE.LOD;
      lod.levels[1]!.object.visible = false;
      const sh = shapeOf(m, { cell: 0.2, open: 0.5, slice: 1, floor: 0.1, bottom: -1, tol: 0.08, bin: 0.25 });
      for (const b of sh.boxes) {
        expect(Math.max(-b.x0, b.x1), `${v.id}: a box over her side`).toBeLessThan(v.beam / 2 + 0.5);
        expect(Math.max(-b.z0, b.z1), `${v.id}: a box past her ends`).toBeLessThan(v.length / 2 + 2.5);
      }
      // Her deck amidships is solid, and her mast stands as a post.
      expect(sh.boxes.some((b) => b.x0 < 0 && b.x1 > 0 && b.z0 < 0.5 && b.z1 > -0.5 && b.y1 > 0.6), `${v.id}: her deck`).toBe(true);
      expect(sh.posts.length, `${v.id}: her mast`).toBeGreaterThan(0);
      if (v.kind === 'patrol-183') expect(Math.max(...sh.posts.map((p) => p.y1))).toBeGreaterThan(P183.mastTop - 0.6);
      if (v.kind === 'patrol-122') expect(Math.max(...sh.posts.map((p) => p.y1))).toBeGreaterThan(P122.mastTop - 0.6);
    }
  });

  it('speaks the garrison’s Russian at the gangway, and Mother once, under 140 characters', () => {
    for (const l of GANGWAY_BOARD.lines) if ('ru' in l) expect(RUSSIAN[l.text], l.text).toBeDefined();
    expect(FLOTILLA_LINE.length).toBeLessThan(140);
    expect(FLOTILLA_LINE).not.toMatch(/!/);
    expect(FLOTILLA_PLACE.line).toBe(FLOTILLA_LINE);
  });

  it('has Mother say it once in free flight, near either group, and not again at the other', () => {
    const m = new FreeFlight(realTown()).init();
    m.start();
    const heard: string[] = [];
    const say = m.say.bind(m);
    m.say = (speaker, text, dur, priority) => {
      heard.push(text);
      say(speaker, text, dur, priority);
    };
    const g = m.gull;
    const p = new Pilot(m);
    const step = (s: number) => {
      for (let i = 0; i < s * 60; i++) p.step({});
    };
    step(2);
    expect(heard.filter((t) => t === FLOTILLA_LINE)).toHaveLength(0);
    for (const v of FLOTILLA.filter((x) => x.kind !== 'crabber')) {
      g.spawn(v3(v.e + 30, v.n, m.world.waterLevel + 25), 0, 0);
      g.setMode(Mode.Air);
      g.launched = true;
      step(2);
    }
    expect(heard.filter((t) => t === FLOTILLA_LINE)).toHaveLength(1);
  }, 60_000);

  it('stands at a wall the data has where the plan says', () => {
    const R = riverData();
    const near = (e: number, n: number) => Math.min(...R.quays.flatMap((q) => q.line.map((p) => Math.hypot(p[0] - e, p[1] - n))));
    expect(near(...EMBANKMENT_WALL.a)).toBeLessThan(0.3);
    expect(near(...EMBANKMENT_WALL.b)).toBeLessThan(0.3);
  });
});

describe('the flotilla on the real town', () => {
  const w = realTown();

  it('floats the patrol vessel at the lowest water any file plays at, and sits each crabber on the mud where the plan says', () => {
    for (const v of FLOTILLA) {
      let keel = -Infinity;
      for (const p of hullPoints(v, 0.5)) if (Math.abs(p.x) < 0.2 * v.beam && Math.abs(p.z) < 0.35 * v.length) keel = Math.max(keel, w.cellTop(p.e, p.n));
      if (v.bed !== undefined) {
        // A crabber at a wall's foot (never a patrol vessel), where the plan says she takes the mud.
        expect(v.kind).toBe('crabber');
        expect(Math.abs(keel + v.draught - v.bed!), `${v.id}: takes the mud at ${(keel + v.draught).toFixed(2)}`).toBeLessThan(0.15);
        expect(FLOTILLA_BEDS[v.id]).toBe(v.bed);
      } else {
        expect(keel, `${v.id}: the bed under her keel`).toBeLessThan(LOW_WATER_ODN - v.draught - 0.25);
      }
      // Every point of her outline is over water, not the quay.
      for (const p of hullPoints(v, 1, 0.3)) expect(w.cellTop(p.e, p.n), `${v.id} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`).toBeLessThan(0.5);
    }
  });

  it('is in the bake’s list of vessels, each by her name', () => {
    const vessels = realScenery().find((l) => l.kind === 'vessels')!;
    for (const v of FLOTILLA) {
      const t = vessels.things.find((x) => x.group === v.name);
      expect(t, `${v.name}: run bake:collision`).toBeDefined();
      expect(t!.at[0]).toBeCloseTo(v.e, 1);
      expect(t!.at[1]).toBeCloseTo(v.n, 1);
      expect(t!.bed).toBe(v.bed);
    }
  });

  for (const v of FLOTILLA) {
    it(`is stood on: a gull from the quay lands on ${v.name}`, () => {
      const m = new FreeFlight(realTown()).init();
      m.start();
      const g = m.gull;
      const wl = m.world.waterLevel;
      // From the nearest perch: Dartmouth station's roof (File 1's first landing), or the jetty's root at Kingswear.
      const from = v.group === 'dartmouth' ? { e: -277, n: 372 } : { e: 49.6, n: 149.7 };
      g.spawn(v3(from.e, from.n, m.world.footAt(from.e, from.n) + 0.05), Math.atan2(v.e - from.e, v.n - from.n), 0);
      g.setMode(Mode.Ground);
      const p = new Pilot(m);
      expect(p.takeOff()).toBe(true);
      // A crabber's wheelhouse roof (the fleet's: 0.22 of her length aft of her middle), a patrol vessel's foredeck,
      // come at along her own line from off whichever end is nearer the perch (a crabber from astern, over her mizzen
      // and onto her wheelhouse: from ahead, the next crabber's masthead is the nearer perch), where the water is open.
      const mid = at(v, 0, v.kind === 'crabber' ? 0.22 * v.length : -0.35 * v.length);
      const deckH = Math.max(m.world.surfaceAt(mid.e, mid.n).h, wl);
      const k = v.kind === 'crabber' ? 1 : Math.hypot(at(v, 0, -v.length).e - from.e, at(v, 0, -v.length).n - from.n) < Math.hypot(at(v, 0, v.length).e - from.e, at(v, 0, v.length).n - from.n) ? -1 : 1;
      const far = at(v, 0, k * (v.length / 2 + 30));
      const near = at(v, 0, k * (v.length / 2 + (v.kind === 'crabber' ? 4 : 8)));
      expect(p.flyTo({ e: far.e, n: far.n, h: deckH + 6 }, 4, 60), `at ${g.pos.e.toFixed(0)}, ${g.pos.n.toFixed(0)}, ${g.pos.h.toFixed(0)}`).toBe(true);
      expect(p.flyTo({ e: near.e, n: near.n, h: deckH + (v.kind === 'crabber' ? 1 : 2) }, 3, 30)).toBe(true);
      // As a player does it: the view on the roof first, then {land}. (Pressed in the same step, with the view still
      // coming round, the look took the quay beyond her bow; it found her only while her measured shape had the plain
      // far model's block in it, a third of a metre over her wheelhouse.)
      const mark = { e: mid.e, n: mid.n, h: deckH };
      const onMark = () => {
        const eye = g.eye();
        const yaw = Math.atan2(mark.e - eye.e, mark.n - eye.n);
        const pitch = Math.atan2(mark.h - eye.h, Math.max(Math.hypot(mark.e - eye.e, mark.n - eye.n), 0.1));
        return Math.abs(Math.atan2(Math.sin(yaw - g.yaw), Math.cos(yaw - g.yaw))) < 0.02 && Math.abs(pitch - g.pitch) < 0.02;
      };
      let looked = false;
      for (let i = 0; i < 30 * 60 && g.mode !== Mode.Ground; i++) {
        p.lookAt(mark, false);
        looked ||= onMark() || i >= 20;
        p.step(g.mode === Mode.Air && looked ? { land: true } : {});
      }
      expect(g.mode, `at ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)}`).toBe(Mode.Ground);
      // On her: inside her outline, on her deck, not in the water beside her.
      const s = Math.sin(v.heading);
      const c = Math.cos(v.heading);
      const de = g.pos.e - v.e;
      const dn = g.pos.n - v.n;
      const x = de * c - dn * s;
      const z = -(de * s + dn * c);
      expect(Math.abs(x), `across her: landed at ${g.pos.h.toFixed(2)}, deck read ${deckH.toFixed(2)}, z ${z.toFixed(1)}`).toBeLessThan(v.beam / 2 + 0.2);
      expect(Math.abs(z), 'along her').toBeLessThan(v.length / 2 + 0.2);
      expect(g.pos.h - wl, 'over the water').toBeGreaterThan(0.5);
    }, 120_000);
  }
});
