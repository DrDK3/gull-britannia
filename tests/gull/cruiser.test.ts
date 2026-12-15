/**
 * The cruiser off the river's mouth and the flight area out to her (the owner, 14 December 2026: "an historically
 * accurate russian battleship stationed at the mouth of the river dart towards the bay, please also extend the flight
 * area to allow access to and fly over of the ship"; docs/1967/cruiser.md, decision D61).
 *
 * Her plan (src/gull/game/cruiser.ts) is held to the type's published figures and to itself: nothing of her hangs in
 * the air or over her side. On the real town she lies afloat at every tide, clear of the land, of S-197's way out and
 * of the aircraft; the Range is part of the play area and under a grid; and a gull flies out from the castle and
 * stands on her.
 */
import { describe, expect, it } from 'vitest';
import {
  BRIDGE, CRUISER, FOCSLE_Y, FUNNELS, GALLEY_VENT, HALF_LENGTH, MAINMAST, MOUNTS_100, MOUNTS_37, QUARTER_Y, ROUND_AS_BOXES_M, SHELTER_Y, TURRETS, cruiserAt, cruiserParts, cruiserShape, deckAt,
  deckHalfAt, inCruiser, type CruiserPart,
} from '../../src/gull/game/cruiser';
import { PLAY_BOUNDS, RANGE_BOX } from '../../src/gull/game/playArea';
import { placeShape, shapeFromData } from '../../src/gull/game/scenery';
import { FIXED_AFLOAT_1967 } from '../../src/gull/view/river1967';
import { BOOM, S197_TRACK } from '../../src/gull/game/m6route';
import { PASS_H, RIVER_PATH } from '../../src/gull/game/jets';
import { HELI_STATIONS } from '../../src/gull/game/helicopters';
import { MAST_CEILING_ODN } from '../../src/gull/game/fleet67';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { v3 } from '../../src/gull/game/world';
import { realScenery, realTown } from './realtown';
import { Pilot } from './pilot';
import { WATER } from './m1world';

/** The lowest water any file plays at, and a spring tide's low water at Dartmouth (m ODN, about). */
const LOW_WATER = -2.4;

const footprint = (q: CruiserPart) => (q.kind === 'box' ? { x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1 } : { x0: q.x - q.r, x1: q.x + q.r, z0: q.z - q.r, z1: q.z + q.r });
const middle = (q: CruiserPart) => (q.kind === 'box' ? { x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2 } : { x: q.x, z: q.z });
const holds = (q: CruiserPart, x: number, z: number, slack = 0.05) =>
  q.kind === 'box' ? x >= q.x0 - slack && x <= q.x1 + slack && z >= q.z0 - slack && z <= q.z1 + slack : Math.hypot(x - q.x, z - q.z) <= q.r + slack;

describe('the cruiser: her plan', () => {
  const parts = cruiserParts();
  const named = (what: string) => parts.filter((q) => q.what === what);

  it('is a light cruiser of Project 68bis by her figures, with a name and a number that are nobody’s', () => {
    expect(CRUISER.length).toBe(210);
    expect(CRUISER.waterline).toBe(205);
    expect(CRUISER.beam).toBe(22);
    expect(CRUISER.draught).toBeCloseTo(6.9, 1);
    // Four triple turrets, two forward and two aft, the inner of each pair over the outer.
    expect(TURRETS.map((t) => t.id)).toEqual(['I', 'II', 'III', 'IV']);
    expect(TURRETS.filter((t) => t.z < 0).map((t) => t.dir)).toEqual([-1, -1]);
    expect(TURRETS.filter((t) => t.z > 0).map((t) => t.dir)).toEqual([1, 1]);
    for (const t of TURRETS) expect(named(`turret ${t.id} barrel`), t.id).toHaveLength(3);
    expect(TURRETS[1]!.floor).toBeGreaterThan(TURRETS[0]!.floor + 2.5);
    expect(TURRETS[2]!.floor).toBeGreaterThan(TURRETS[3]!.floor + 2.5);
    // Six twin 100 mm mounts and sixteen twin 37 mm, the same on each side; two funnels; no torpedo tubes.
    expect(MOUNTS_100).toHaveLength(6);
    expect(MOUNTS_100.filter((m) => m.x > 0)).toHaveLength(3);
    expect(MOUNTS_37).toHaveLength(16);
    expect(MOUNTS_37.filter((m) => m.x > 0)).toHaveLength(8);
    expect(FUNNELS).toHaveLength(2);
    expect(parts.some((q) => /torpedo/i.test(q.what))).toBe(false);
    // The widest of her is her beam, the longest her length.
    const half = Math.max(...parts.map((q) => Math.max(Math.abs(footprint(q).x0), Math.abs(footprint(q).x1))));
    expect(half).toBeCloseTo(CRUISER.beam / 2, 1);
    expect(Math.min(...parts.map((q) => footprint(q).z0))).toBeCloseTo(-HALF_LENGTH, 1);
    expect(Math.max(...parts.map((q) => footprint(q).z1))).toBeCloseTo(HALF_LENGTH, 1);
    expect(CRUISER.cyrillic).toBe('ПРОТОКОЛ');
    expect(CRUISER.pennant).toMatch(/^\d{3}$/);
  });

  it('keeps every part inside her deck’s edge, and standing on something', () => {
    for (const q of parts) {
      if (q.what === 'hull') continue;
      const f = footprint(q);
      for (const z of [f.z0, (f.z0 + f.z1) / 2, f.z1]) {
        const half = deckHalfAt(z);
        expect(Math.max(Math.abs(f.x0), Math.abs(f.x1)), `${q.what} at z ${z.toFixed(1)}: over the side`).toBeLessThanOrEqual(half + 0.05);
      }
      // A barrel is held by its turret's face and a gun platform by the deckhouse's side: everything else has
      // something of her under its middle, within a step.
      if (/barrel$/.test(q.what) || q.what === '37 mm platform') continue;
      const c = middle(q);
      const under = parts.some((o) => o !== q && holds(o, c.x, c.z) && o.y0 <= q.y0 + 0.05 && o.y1 >= q.y0 - 0.3);
      expect(under, `${q.what} at (${c.x.toFixed(1)}, ${c.z.toFixed(1)}), foot ${q.y0.toFixed(2)}: nothing under it`).toBe(true);
    }
    // A barrel's root is at its turret's face; a gun platform's inner edge is at the deckhouse's side.
    for (const t of TURRETS) {
      const house = named(`turret ${t.id}`)[0]!;
      for (const b of named(`turret ${t.id} barrel`)) {
        if (b.kind !== 'box' || house.kind !== 'box') throw new Error('a turret and its barrels are boxes');
        expect(t.dir < 0 ? b.z1 : b.z0, `turret ${t.id}`).toBeCloseTo(t.dir < 0 ? house.z0 : house.z1, 2);
        expect(b.y0).toBeGreaterThan(house.y0);
        expect(b.y1).toBeLessThan(house.y1);
      }
    }
    const house = named('deckhouse')[0]!;
    for (const p of named('37 mm platform')) {
      if (p.kind !== 'box' || house.kind !== 'box') throw new Error('boxes');
      expect(Math.min(Math.abs(p.x0), Math.abs(p.x1))).toBeCloseTo(house.x1, 2);
      expect(p.y1).toBeCloseTo(SHELTER_Y, 2);
    }
  });

  it('has a hull that follows her deck: the forecastle with its sheer, the break, the quarterdeck', () => {
    expect(deckAt(-HALF_LENGTH)).toBeGreaterThan(FOCSLE_Y + 2);
    expect(deckAt(0)).toBe(FOCSLE_Y);
    expect(deckAt(80)).toBe(QUARTER_Y);
    for (const q of parts) {
      if (q.what !== 'hull' || q.kind !== 'box') continue;
      const zm = (q.z0 + q.z1) / 2;
      expect(q.y1, `hull at z ${zm}`).toBeCloseTo(deckAt(zm), 5);
      expect(q.y0).toBeLessThan(-2);
      // A slice is never wider than the deck's edge at its wider end, nor more than 0.45 m narrower than it at its middle.
      expect(q.x1).toBeLessThanOrEqual(Math.max(deckHalfAt(q.z0), deckHalfAt(q.z1), deckHalfAt(zm)) + 1e-6);
      expect(deckHalfAt(zm) - q.x1, `hull at z ${zm}`).toBeLessThan(0.45);
    }
  });

  it('lists thick rounds as boxes and thin ones as posts, to the centimetre', () => {
    const shape = cruiserShape();
    const boxes = parts.filter((q) => q.kind === 'box').length;
    const thick = parts.filter((q) => q.kind === 'cyl' && q.r >= ROUND_AS_BOXES_M).length;
    const thin = parts.filter((q) => q.kind === 'cyl' && q.r < ROUND_AS_BOXES_M).length;
    expect(shape.b).toHaveLength(boxes + 3 * thick);
    expect(shape.p).toHaveLength(thin);
    for (const b of shape.b) {
      expect(b).toHaveLength(6);
      expect(b.every((v) => Number.isFinite(v))).toBe(true);
      expect(b[1]!).toBeGreaterThan(b[0]!);
      expect(b[3]!).toBeGreaterThan(b[2]!);
      expect(b[5]!).toBeGreaterThan(b[4]!);
    }
    for (const p of shape.p) expect(p[4]!).toBeLessThan(ROUND_AS_BOXES_M);
    // The masts are posts; a barbette is not.
    expect(shape.p.some((p) => p[0] === 0 && p[1] === MAINMAST.z && p[3] === MAINMAST.top)).toBe(true);
    expect(shape.p.some((p) => p[4]! > 4)).toBe(false);
  });

  it('turns as the scenery turns a shape: her bow towards the harbour, her galley’s ventilator to port', () => {
    const bow = cruiserAt(0, -HALF_LENGTH);
    const stern = cruiserAt(0, HALF_LENGTH);
    expect(bow.n).toBeGreaterThan(stern.n + 150);
    expect(bow.e).toBeLessThan(stern.e - 100);
    const back = inCruiser(cruiserAt(3, 20).e, cruiserAt(3, 20).n);
    expect(back.x).toBeCloseTo(3, 6);
    expect(back.z).toBeCloseTo(20, 6);
    const [post] = placeShape(shapeFromData({ b: [], p: [[GALLEY_VENT.x, GALLEY_VENT.z, 0, 1, 0.5]] }), { e: CRUISER.e, n: CRUISER.n, heading: CRUISER.heading, h: 0 }, { tag: 'vessel', sight: true });
    const at = cruiserAt(GALLEY_VENT.x, GALLEY_VENT.z);
    expect(post!.e).toBeCloseTo(at.e, 6);
    expect(post!.n).toBeCloseTo(at.n, 6);
    expect(GALLEY_VENT.x).toBeLessThan(0);
  });

  it('is one of the vessels lying still, by her plan’s own place', () => {
    const lying = FIXED_AFLOAT_1967.filter((v) => v.kind === 'cruiser');
    expect(lying).toHaveLength(1);
    expect(lying[0]!.e).toBe(CRUISER.e);
    expect(lying[0]!.n).toBe(CRUISER.n);
    expect(lying[0]!.heading).toBe(CRUISER.heading);
    expect(lying[0]!.name).toBe(CRUISER.name);
  });

  it('stands under the aircraft: 10 m and more under every helicopter’s wheels, 40 m under the jets’ line over her', () => {
    const top = BRIDGE.mast.top;
    // Her masthead is the highest thing afloat in the game, and the only one over the ceiling the moored boats keep.
    expect(top).toBeGreaterThan(MAST_CEILING_ODN);
    // The jets' line where it passes nearest her middle.
    let near = Infinity;
    let height = 0;
    for (let i = 1; i < RIVER_PATH.length; i++) {
      const a = RIVER_PATH[i - 1]!;
      const b = RIVER_PATH[i]!;
      for (let t = 0; t <= 1; t += 0.02) {
        const e = a[0] + (b[0] - a[0]) * t;
        const n = a[1] + (b[1] - a[1]) * t;
        const d = Math.hypot(e - CRUISER.e, n - CRUISER.n);
        if (d < near) {
          near = d;
          height = a[2] + (b[2] - a[2]) * t;
        }
      }
    }
    expect(near).toBeLessThan(40);
    expect(height).toBeGreaterThan(PASS_H);
    // (Heights of the path are over the datum; she floats on the tide, 2.6 m over it at the highest.)
    expect(height - (top + 2.6)).toBeGreaterThan(40);
    // No helicopter stands over her: every station is 300 m and more from her.
    for (const [id, s] of Object.entries(HELI_STATIONS)) expect(Math.hypot(s.e - CRUISER.e, s.n - CRUISER.n), id).toBeGreaterThan(300);
  });
});

describe('the flight area out to the cruiser', () => {
  it('is the harbour’s box and the Range’s, joined across the river’s mouth', () => {
    expect(PLAY_BOUNDS.also).toContain(RANGE_BOX);
    // The two overlap between the castles: a doorway 200 m wide and more.
    const e0 = Math.max(PLAY_BOUNDS.eMin, RANGE_BOX.eMin);
    const e1 = Math.min(PLAY_BOUNDS.eMax, RANGE_BOX.eMax);
    const n0 = Math.max(PLAY_BOUNDS.nMin, RANGE_BOX.nMin);
    const n1 = Math.min(PLAY_BOUNDS.nMax, RANGE_BOX.nMax);
    expect(e1 - e0).toBeGreaterThanOrEqual(200);
    expect(n1 - n0).toBeGreaterThanOrEqual(200);
    // The whole of her, and 250 m of air round her, is inside the Range.
    for (const z of [-HALF_LENGTH, 0, HALF_LENGTH]) {
      const p = cruiserAt(0, z);
      expect(Math.min(p.e - RANGE_BOX.eMin, RANGE_BOX.eMax - p.e, p.n - RANGE_BOX.nMin, RANGE_BOX.nMax - p.n), `z ${z}`).toBeGreaterThan(250);
    }
  });

  it('asks the world, which knows both boxes', () => {
    const w = realTown();
    expect(w.inPlay(-300, 350)).toBe(true);
    expect(w.inPlay(CRUISER.e, CRUISER.n)).toBe(true);
    expect(w.inPlay(560, -700)).toBe(true);
    // West of the Range and south of the harbour's box: the land behind Dartmouth Castle is out.
    expect(w.inPlay(300, -1000)).toBe(false);
    expect(w.inPlay(1500, -1000)).toBe(false);
    expect(w.inPlay(900, -1600)).toBe(false);
    // Room to the edge: the most any box gives.
    expect(w.edgeRoom(CRUISER.e, CRUISER.n)).toBeGreaterThan(400);
    expect(w.edgeRoom(300, -1000)).toBeLessThan(0);
    // In the doorway there is room south into the Range, though the harbour's box ends 100 m on.
    expect(w.roomTowards(560, -720, 0, -1)).toBeCloseTo(-720 - RANGE_BOX.nMin, 6);
    expect(w.roomTowards(560, -720, 1, 0)).toBeCloseTo(RANGE_BOX.eMax - 560, 6);
    expect(w.roomTowards(300, -720, 0, -1)).toBeCloseTo(-720 - PLAY_BOUNDS.nMin, 6);
    // A gull over the Range is brought back into the Range; one over the town, or east of Kingswear's hill, into the
    // harbour's box (west of the town it is over the hill's own box: tests/gull/flightArea.test.ts).
    expect(w.homeBox(1500, -1000)).toBe(RANGE_BOX);
    expect(w.homeBox(-300, 350).eMin).toBe(PLAY_BOUNDS.eMin);
    expect(w.homeBox(900, 400).eMin).toBe(PLAY_BOUNDS.eMin);
  });
});

describe('the cruiser on the real town', () => {
  const w = realTown();

  it('is in the bake’s list of vessels, with her plan’s own shape', () => {
    const vessels = realScenery().find((l) => l.kind === 'vessels');
    expect(vessels).toBeDefined();
    const thing = vessels!.things.find((t) => t.group === CRUISER.name);
    expect(thing, 'the bake lists her: run bake:collision').toBeDefined();
    expect(thing!.at[0]).toBeCloseTo(CRUISER.e, 2);
    expect(thing!.at[1]).toBeCloseTo(CRUISER.n, 2);
    expect(vessels!.shapes[thing!.shape]).toEqual(cruiserShape());
  });

  it('floats at every tide: 2.5 m and more of water under her keel at low water, and as much as she draws for 40 m round her', () => {
    let shallowest = -Infinity;
    for (let z = -HALF_LENGTH - 30; z <= HALF_LENGTH + 30; z += 5) {
      for (let x = -40; x <= 40; x += 5) {
        const p = cruiserAt(x, z);
        const bed = w.cellTop(p.e, p.n);
        const under = Math.abs(x) <= CRUISER.beam / 2 && Math.abs(z) <= HALF_LENGTH;
        if (under) shallowest = Math.max(shallowest, bed);
        expect(bed, `the bed at (${p.e.toFixed(0)}, ${p.n.toFixed(0)})`).toBeLessThan(LOW_WATER - CRUISER.draught - (under ? 2.5 : 0));
      }
    }
    // (The Range, not the open sea: the bed is the chart's, 12 to 16 m under the datum.)
    expect(shallowest).toBeGreaterThan(-20);
  });

  it('lies clear of S-197’s way out, of the boom and of every helicopter’s station, 250 m outside the line between the castles', () => {
    let near = Infinity;
    for (let s = 0; s <= S197_TRACK.length; s += 2) {
      const p = S197_TRACK.at(s);
      const q = inCruiser(p.e, p.n);
      const dx = Math.max(0, Math.abs(q.x) - CRUISER.beam / 2);
      const dz = Math.max(0, Math.abs(q.z) - HALF_LENGTH);
      near = Math.min(near, Math.hypot(dx, dz));
    }
    expect(near, 'S-197’s track').toBeGreaterThan(60);
    for (const p of [BOOM.a, BOOM.b]) expect(Math.hypot(p.e - CRUISER.e, p.n - CRUISER.n), 'the boom').toBeGreaterThan(250);
    const bow = cruiserAt(0, -HALF_LENGTH);
    expect(Math.hypot(bow.e - 546, bow.n + 690), 'Dartmouth Castle').toBeGreaterThan(250);
  });

  it('is solid where she is drawn: her decks, her turrets, her funnels, and nothing over the water beside her', () => {
    const wl = w.waterLevel;
    const top = (x: number, z: number) => {
      const p = cruiserAt(x, z);
      return w.surfaceAt(p.e, p.n).h - wl;
    };
    expect(top(0, 95)).toBeCloseTo(QUARTER_Y, 1);
    expect(top(8, 0)).toBeCloseTo(FOCSLE_Y, 1);
    expect(top(0, -98)).toBeGreaterThan(FOCSLE_Y + 2);
    // (Off her middle line: the second turret's middle barrel reaches over the first's roof.)
    expect(top(3, TURRETS[0]!.z)).toBeCloseTo(TURRETS[0]!.floor + 2.7, 1);
    expect(top(0, TURRETS[0]!.z)).toBeGreaterThan(TURRETS[1]!.floor + 1);
    expect(top(0, FUNNELS[0]!.z + 0.5)).toBeCloseTo(FUNNELS[0]!.top, 1);
    expect(top(GALLEY_VENT.x, GALLEY_VENT.z)).toBeCloseTo(GALLEY_VENT.top, 1);
    for (const [x, z] of [[15, 0], [-15, 40], [0, -112], [0, 112]] as const) {
      const p = cruiserAt(x, z);
      expect(w.surfaceAt(p.e, p.n).water, `(${x}, ${z})`).toBe(true);
    }
    // A gull flying into her side is stopped by it, and one let down over her forecastle stands on it.
    const side = cruiserAt(-CRUISER.beam / 2 - 2, 10);
    const hit = w.raycast(v3(side.e, side.n, wl + 3), v3(CRUISER.e, CRUISER.n, wl + 3));
    expect(hit).toBeDefined();
    expect(Math.hypot(hit!.point.e - side.e, hit!.point.n - side.n)).toBeLessThan(3);
  });

  it('has the whole Range under a grid: the cliffs either side are solid, not the terrain’s guess', () => {
    for (let e = RANGE_BOX.eMin + 1; e < RANGE_BOX.eMax; e += 37) {
      for (let n = RANGE_BOX.nMin + 1; n < RANGE_BOX.nMax; n += 37) {
        expect(w.cellSizeAt(e, n), `(${e}, ${n})`).toBeLessThanOrEqual(2);
      }
    }
    // Kingswear Castle's headland stands out of the water inside it.
    let land = 0;
    for (let e = 940; e <= 1100; e += 10) for (let n = -700; n <= -640; n += 10) if (!w.isWater(e, n)) land++;
    expect(land).toBeGreaterThan(20);
  });

  it('is reached on the wing: from Dartmouth Castle out to her, never turned back, and down on her forecastle', () => {
    const m = new FreeFlight(realTown()).init();
    m.start();
    const g = m.gull;
    g.spawn(v3(600, -735, WATER + 30), Math.atan2(CRUISER.e - 600, CRUISER.n + 735), -0.05);
    g.setMode(Mode.Air);
    g.launched = true;
    g.flyDir = g.lookDir();
    g.airSpeed = 12;
    const p = new Pilot(m);
    let out = 0;
    const each = () => {
      if (!m.world.inPlay(g.pos.e, g.pos.n)) out++;
    };
    const deck = cruiserAt(0, -88);
    const h = WATER + deckAt(-88);
    expect(p.flyTo({ e: deck.e, n: deck.n, h: h + 9 }, 14, 90, each), `at ${g.pos.e.toFixed(0)}, ${g.pos.n.toFixed(0)}, ${g.pos.h.toFixed(0)}`).toBe(true);
    expect(out).toBe(0);
    // Down with the landing held, the view on the deck ahead of the breakwater.
    for (let i = 0; i < 30 * 60 && g.mode !== Mode.Ground; i++) {
      p.lookAt({ e: deck.e, n: deck.n, h }, false);
      p.step(g.mode === Mode.Air ? { land: true } : {});
    }
    expect(g.mode, `at ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)}`).toBe(Mode.Ground);
    const q = inCruiser(g.pos.e, g.pos.n);
    expect(Math.abs(q.x)).toBeLessThan(CRUISER.beam / 2);
    expect(Math.abs(q.z)).toBeLessThan(HALF_LENGTH);
    expect(g.pos.h - m.world.waterLevel).toBeGreaterThan(QUARTER_Y - 0.2);
  }, 120_000);
});
