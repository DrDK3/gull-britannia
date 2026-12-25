/**
 * The garrison's missile batteries (the owner, 15 December 2026: "Install historically accurate Russian surface to air
 * missile batteries in strategic locations"; O-54; docs/1967/sam.md). Each site is a plan (src/gull/game/battery.ts)
 * from which both its solids (the bake's `battery` list) and its drawing (src/render/battery/) are made.
 *
 * Held here: the plan's figures against the record's (docs/1967/sam.md); nothing of it hangs in the air or stands in a
 * building, a tree or another solid of the town; the bake's list is the plan's; nobody of the town stands or walks
 * inside the wire on either preset, and the crews stand inside it on the ground, clear of every piece; every site keeps
 * 10 m from the files' ground, the survey's stations, the tank's reach, the garrison's posts, the checkpoints, the
 * lookouts, the bandstand, the helicopters' stations and the jets' line; the drawing's cost; and a gull flies to a
 * launcher and stands on its missile.
 */
import { describe, expect, it } from 'vitest';
import {
  BATTERY_CREW,
  BATTERY_CREW_GROUP,
  BATTERY_SITES,
  P71,
  S125_SITE,
  S75_SITE,
  SM63,
  V600,
  V750,
  allPieces,
  batteryList,
  batterySolids,
  crewAt,
  gateBoard,
  insideBatteryWire,
  launcherMissiles,
  pieceBase,
  type Piece,
} from '../../src/gull/game/battery';
import { listSolids } from '../../src/gull/game/scenery';
import { SamPractice } from '../../src/gull/game/samPractice';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { STATIONS } from '../../src/gull/game/survey';
import { HELI_STATIONS } from '../../src/gull/game/helicopters';
import { PASS_H, RIVER_PATH } from '../../src/gull/game/jets';
import { CHECKPOINTS } from '../../src/gull/game/checkpoints';
import { FILE_GROUND } from '../../src/render/period/crowd';
import { LOOKOUTS } from '../../src/render/period/lookouts';
import { GARRISON_POSTS, planDressing } from '../../src/render/dressing/plan';
import { RUSSIAN, faceById } from '../../src/render/dressing/texts';
import { batteryMeshes } from '../../src/render/battery';
import { insideRing } from '../../src/render/landmarks';
import { v3, type World } from '../../src/gull/game/world';
import { dressingInput, realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';
import { street } from './moverPlans';
import { Pilot } from './pilot';

const t = realTownData();
const ground = t.groundAt;
const solids = batterySolids(ground);
const launchers = allPieces().filter((p): p is Extract<Piece, { kind: 'launcher' }> => p.kind === 'launcher');

/** The real town with the batteries' solids in it (the bake lists them; before a bake, from the plan). */
function withBatteries(w: World): World {
  if (!realScenery().some((l) => l.kind === 'battery')) w.addScenery(listSolids(batteryList(ground)));
  return w;
}

describe('the missile batteries', () => {
  it('has the figures of the record: six single-rail launchers on the hill, four of two in the park', () => {
    expect(S75_SITE.at.length).toBe(6);
    expect(S125_SITE.at.length).toBe(4);
    expect(SM63.rails).toBe(1);
    expect(P71.rails).toBe(2);
    // The hill's ring is drawn tighter than the record's 60 to 100 m between launchers (a hexagon's side is its
    // radius), and by no more than a fifth.
    expect(S75_SITE.ring).toBeLessThan(60);
    expect(S75_SITE.ring).toBeGreaterThan(60 * 0.8);
    // Each site's launchers stand evenly round it, all trained the one way (the radar's narrow field).
    for (const s of BATTERY_SITES) {
      const step = 360 / s.at.length;
      s.at.forEach((b, i) => expect(b - s.at[0]!).toBeCloseTo(i * step, 6));
    }
    expect(new Set(launchers.filter((l) => l.id.startsWith('s75')).map((l) => l.bearing))).toEqual(new Set([S75_SITE.aim]));
    // The missiles: the S-75's about 10.6 m, a booster wider than the sustainer; the S-125's under 6 m.
    expect(V750.length).toBeGreaterThan(10);
    expect(V750.length).toBeLessThan(11);
    expect(V750.boosterD).toBeGreaterThan(V750.bodyD);
    expect(V600.length).toBeLessThan(6.2);
    expect(V600.boosterD).toBeGreaterThan(V600.bodyD);
    // Every missile is as long as its figure and rises to the sea at its elevation, its tail clear of the ground.
    for (const l of launchers) {
      const base = pieceBase(l, ground);
      const ms = launcherMissiles(l, base);
      expect(ms.length).toBe(l.spec.rails);
      for (const m of ms) {
        const len = Math.hypot(m.nose.e - m.tail.e, m.nose.n - m.tail.n, m.nose.h - m.tail.h);
        expect(len).toBeCloseTo(l.spec.missile.length, 3);
        expect(m.nose.h).toBeGreaterThan(m.tail.h);
        expect(m.tail.h - l.spec.missile.boosterD / 2 - ground(m.tail.e, m.tail.n), l.id).toBeGreaterThan(0.25);
      }
    }
  });

  it('stands every piece on the ground and nothing in the air, in no building, no tree and no other solid', () => {
    const w = realTown();
    const kept = t.features.buildings;
    for (const s of solids) {
      for (const b of s.boxes) {
        const where = `${s.piece.id} ${b.what} at (${b.e.toFixed(1)}, ${b.n.toFixed(1)})`;
        // A box off the ground is a missile on its rail or a turntable on its base; anything else stands on the ground
        // under all four of its corners (let in, never above it).
        const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, c]) => {
          const e = b.e + Math.sin(b.heading) * b.hz * a! + Math.cos(b.heading) * b.hx * c!;
          const n = b.n + Math.cos(b.heading) * b.hz * a! - Math.sin(b.heading) * b.hx * c!;
          return [e, n] as const;
        });
        if (b.what === 'missile' || b.what === 'turntable' || b.what === 'antenna turntable' || (s.piece.kind === 'revetment' && b.h0 > s.base + 0.3)) continue;
        for (const [e, n] of corners) {
          expect(b.h0 - ground(e, n), `${where}: a corner in the air`).toBeLessThan(0.02);
          expect(ground(e, n) - b.h0, `${where}: a corner buried`).toBeLessThan(0.8);
          for (const k of kept) if (Math.abs(k.r[0]![0] - e) < 120 && Math.abs(k.r[0]![1] - n) < 120) expect(insideRing(k.r as [number, number][], e, n), `${where}: in building ${k.k}`).toBe(false);
          // Before the battery, nothing of the town stood here: no tree, no wall, no bank in the grids.
          expect(w.cellTop(e, n) - ground(e, n), `${where}: something of the town is here`).toBeLessThan(0.8);
        }
      }
      for (const p of s.posts) expect(Math.abs(p.h0 - ground(p.e, p.n) - 3.2), `${s.piece.id}: the mast on its van`).toBeLessThan(0.5);
    }
    // (launchers) No missile on a launcher is in the bake's list: each is the practice driver's mover, a mover a rail,
    // where its launcher is laid (held along its rail in samWake.test.ts and samPractice.test.ts).
    for (const s of solids) if (s.piece.kind === 'launcher') expect(s.boxes.filter((b) => b.what === 'missile'), s.piece.id).toHaveLength(0);
    // Pieces do not stand in each other: no two pieces' footprints (their ground-standing boxes) meet, revetments apart.
    const feet = solids.filter((s) => s.piece.kind !== 'revetment' && s.piece.kind !== 'launcher').map((s) => ({ id: s.piece.id, b: s.boxes[0]! }));
    for (const s of solids.filter((x) => x.piece.kind === 'revetment')) for (const f of feet) for (const b of s.boxes) expect(Math.hypot(b.e - f.b.e, b.n - f.b.n), `${f.id} in ${s.piece.id}`).toBeGreaterThan(f.b.hz + 1);
  });

  it('lists every box and post of every piece for the bake, each by its piece', () => {
    const l = batteryList(ground);
    expect(l.kind).toBe('battery');
    expect(l.tag).toBe('roof');
    let parts = 0;
    for (const s of solids) {
      parts += s.boxes.length + s.posts.length;
      expect(l.things.filter((x) => x.group === s.piece.id).length, s.piece.id).toBe(s.boxes.length + s.posts.length);
    }
    expect(listSolids(l).length).toBe(parts);
    const baked = realScenery().find((x) => x.kind === 'battery');
    if (baked) expect(baked.things.length).toBe(l.things.length);
  });

  it('keeps 10 m from the files, the survey, the tank, the posts, the checkpoints, the lookouts, the band, the aircraft', () => {
    const near = (e: number, n: number, r: number) => BATTERY_SITES.find((s) => Math.hypot(e - s.centre[0], n - s.centre[1]) < s.wire + r);
    for (const [id, areas] of Object.entries(FILE_GROUND)) for (const a of areas) expect(near(a.e, a.n, a.r + 10)?.id, `File ${id}'s ground (${a.e}, ${a.n})`).toBeUndefined();
    for (const st of STATIONS) expect(near(st.e, st.n, 10)?.id, `the survey's ${st.id}`).toBeUndefined();
    for (const [id, h] of Object.entries(HELI_STATIONS)) expect(near(h.e, h.n, 60)?.id, `the helicopters' ${id}`).toBeUndefined();
    for (const [, e, n] of GARRISON_POSTS) expect(near(e, n, 10)?.id, `the garrison's post (${e}, ${n})`).toBeUndefined();
    for (const c of CHECKPOINTS) expect(near(c.e, c.n, 10)?.id, c.id).toBeUndefined();
    for (const x of LOOKOUTS) expect(near(x.e, x.n, 10)?.id, x.id).toBeUndefined();
    expect(near(-306, 451.5, 10)).toBeUndefined();
    // The jets' line: every site 150 m off it in plan, and its highest solid far under the aircraft.
    for (const s of BATTERY_SITES) for (let i = 1; i < RIVER_PATH.length; i++) {
      const [ax, ay] = RIVER_PATH[i - 1]!;
      const [bx, by] = RIVER_PATH[i]!;
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      const k = Math.max(0, Math.min(1, ((s.centre[0] - ax) * dx + (s.centre[1] - ay) * dy) / L));
      expect(Math.hypot(s.centre[0] - ax - k * dx, s.centre[1] - ay - k * dy), s.id).toBeGreaterThan(150);
    }
    const top = Math.max(...solids.filter((s) => s.piece.id.startsWith('s125')).flatMap((s) => [...s.boxes.map((b) => b.h1), ...s.posts.map((p) => p.h1)]));
    expect(top).toBeLessThan(PASS_H - 30);
    // The tank's reach and every street's carriageway and footway: the wire 10 m off them, on both presets.
    for (const detail of ['high', 'low'] as const) {
      const s = street(detail) as unknown as { tankSweep: (e: number, n: number, r: number) => boolean; routeLength(k: number): number; routeAt(k: number, x: number): { e: number; n: number } };
      for (const site of BATTERY_SITES) for (let b = 0; b < 360; b += 3) {
        const e = site.centre[0] + Math.sin((b * Math.PI) / 180) * site.wire;
        const n = site.centre[1] + Math.cos((b * Math.PI) / 180) * site.wire;
        expect(s.tankSweep(e, n, 10), `${detail}: the tank by ${site.id}'s wire at ${b}`).toBe(false);
      }
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        if (!(len > 0)) continue;
        for (let x = 0; x <= len; x += 1) {
          const p = s.routeAt(k, x);
          expect(near(p.e, p.n, 10)?.id, `${detail}: route ${k} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`).toBeUndefined();
        }
      }
    }
  }, 300_000);

  it('stands nobody of the town inside the wire, on both presets, and the crews inside it on the ground', () => {
    const pieces = solids.flatMap((s) => s.boxes.filter((b) => b.h0 < s.base + 0.5));
    for (const detail of ['high', 'low'] as const) {
      const s = street(detail) as unknown as { still: { e: number; n: number; y: number; group: number }[]; furnitureStanding(): { id: string; e: number; n: number }[] };
      const crew = s.still.filter((x) => x.group >= BATTERY_CREW_GROUP && x.group < BATTERY_CREW_GROUP + 1000);
      expect(crew.length).toBe(BATTERY_CREW.length);
      for (const x of s.still) {
        if (x.group >= BATTERY_CREW_GROUP && x.group < BATTERY_CREW_GROUP + 1000) continue;
        expect(insideBatteryWire(x.e, x.n, 1), `${detail}: someone of the town at (${x.e.toFixed(1)}, ${x.n.toFixed(1)})`).toBe(false);
      }
      for (const f of s.furnitureStanding()) expect(insideBatteryWire(f.e, f.n), `${detail}: ${f.id} inside the wire`).toBe(false);
      for (const c of crew) {
        expect(insideBatteryWire(c.e, c.n), 'a crewman outside his wire').toBe(true);
        expect(Math.abs(c.y - ground(c.e, c.n))).toBeLessThan(0.3);
        for (const b of pieces) {
          const de = c.e - b.e;
          const dn = c.n - b.n;
          const a = de * Math.sin(b.heading) + dn * Math.cos(b.heading);
          const cc = de * Math.cos(b.heading) - dn * Math.sin(b.heading);
          expect(Math.abs(a) < b.hz + 0.4 && Math.abs(cc) < b.hx + 0.4, `a crewman at (${c.e.toFixed(1)}, ${c.n.toFixed(1)}) in ${b.what}`).toBe(false);
        }
      }
    }
    for (const c of BATTERY_CREW) expect(insideBatteryWire(...crewAt(c))).toBe(true);
    // The dressing: nothing of it inside the wire, and the board at each gate, outside it.
    const plan = planDressing(dressingInput(t));
    for (const p of plan.pieces) if (insideBatteryWire(p.e, p.n)) throw new Error(`${p.kind} inside the wire at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`);
    for (const s of BATTERY_SITES) {
      const b = gateBoard(s);
      expect(plan.pieces.some((p) => p.face === 'order-battery' && Math.hypot(p.e - b.e, p.n - b.n) < 1.5), s.id).toBe(true);
    }
    expect(faceById('order-battery')).toBeDefined();
    expect(RUSSIAN['ЗАПРЕТНАЯ ЗОНА']).toBeDefined();
  }, 300_000);

  it('draws each site near, in the middle and far within its budget', () => {
    // (sams; O-102) What is built (25 Dec 2026) and a tenth over it, by level: near on the higher presets, near on the
    // low one, the middle, the far. The brief's own limits are 140,000 and 90,000 near, a third of that on the low
    // preset, and a middle of at most a fifth of the near.
    const caps = { s75: { high: 151_000, low: 51_500, mid: 17_000, far: 1_000 }, s125: { high: 98_500, low: 32_500, mid: 10_700, far: 500 } } as const;
    for (const low of [false, true]) {
      for (const m of batteryMeshes({ ground, low })) {
        const cap = caps[m.site.id];
        const near = m.stats.near + m.stats.fine;
        const where = `${m.site.id} ${low ? 'low' : 'high'}`;
        expect(near, where).toBeLessThan(low ? cap.low : cap.high);
        expect(near, where).toBeLessThanOrEqual((m.site.id === 's75' ? 140_000 : 90_000) / (low ? 3 : 1));
        expect(m.stats.mid, where).toBeLessThan(cap.mid);
        expect(m.stats.far, where).toBeLessThan(cap.far);
        for (const mesh of [m.near, m.fine, m.mid, m.far]) for (const v of mesh.geometry.getAttribute('position').array as Float32Array) expect(Number.isFinite(v)).toBe(true);
      }
    }
  });

  /** Fly the gull from `from` to over a spot, then down on it with the landing held, looking at it. */
  function landOn(m: FreeFlight, from: [number, number, number], spot: { e: number; n: number; h: number }): void {
    const g = m.gull;
    g.spawn(v3(from[0], from[1], from[2]), Math.atan2(spot.e - from[0], spot.n - from[1]), -0.05);
    g.setMode(Mode.Air);
    g.launched = true;
    g.flight = 'steady';
    g.flyDir = g.lookDir();
    g.airSpeed = 12;
    const p = new Pilot(m);
    expect(p.flyTo({ e: spot.e, n: spot.n, h: spot.h + 8 }, 14, 60), `at ${g.pos.e.toFixed(0)}, ${g.pos.n.toFixed(0)}, ${g.pos.h.toFixed(0)}`).toBe(true);
    for (let i = 0; i < 20 * 60 && g.mode !== Mode.Ground; i++) {
      p.lookAt({ e: spot.e, n: spot.n, h: spot.h }, false);
      p.step(g.mode === Mode.Air ? { land: true } : {});
    }
  }

  it('is flown to: a gull stands on a missile on its launcher, on the hill and in the park', () => {
    for (const id of ['s75-launcher-4', 's125-launcher-2']) {
      const w = withBatteries(realTown());
      // (launchers) The missiles are the practice driver's movers, where the launchers are laid (at rest here).
      const d = new SamPractice(ground);
      w.movers.add(d);
      d.reset('free', 1);
      const lay = d.runs.flatMap((r) => r.lays).find((l) => l.piece.id === id)!;
      const boxes = lay.rails[0]!.solids();
      const [m0] = launcherMissiles(lay.piece, lay.base);
      const f = 0.32;
      const spot = { e: m0!.tail.e + (m0!.nose.e - m0!.tail.e) * f, n: m0!.tail.n + (m0!.nose.n - m0!.tail.n) * f, h: 0 };
      spot.h = Math.max(...boxes.filter((b) => Math.hypot(b.e - spot.e, b.n - spot.n) < 0.45).map((b) => b.h1));
      expect(Number.isFinite(spot.h), id).toBe(true);
      const m = new FreeFlight(w).init();
      // (A battery that wakes follows the gull in: here it sleeps, so the launcher stays where it is.)
      m.sam.following = () => false;
      m.start();
      landOn(m, [spot.e + 50, spot.n + 40, spot.h + 25], spot);
      const g = m.gull;
      expect(g.mode, `${id}: at ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)}`).toBe(Mode.Ground);
      expect(Math.hypot(g.pos.e - spot.e, g.pos.n - spot.n), id).toBeLessThan(2.5);
      expect(g.pos.h, id).toBeGreaterThan(spot.h - 1.2);
    }
  }, 240_000);
});
