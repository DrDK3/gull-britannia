/**
 * The flight area to the top of Dartmouth's hill and to Old Mill Creek (the owner, 14 December 2026: "extend the flight
 * area to the top of the hill in Dartmouth and over toward old mill creek (I want flight enable across this area, as a
 * future update will include new levels incorporating Dittisham)"; backlog O-21).
 *
 * Two boxes of the play area (src/gull/game/playArea.ts: HILL_BOX, CREEK_BOX), each overlapping its neighbours by more
 * than the edge's fading wind reaches, with a collision grid under every metre of them (CAPTURE_AREAS: 'hill',
 * 'creek'), and a gull that flies there and back in free flight by the player's inputs only, never turned round.
 */
import { describe, expect, it } from 'vitest';
import { CREEK_BOX, HILL_BOX, PLAY_BOUNDS, RANGE_BOX } from '../../src/gull/game/playArea';
import { FreeFlight, PLACE_LINES, WIND_EDGE } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { v3, type PlayBox } from '../../src/gull/game/world';
import { realTown } from './realtown';
import { Pilot } from './pilot';
import { WATER } from './m1world';

/** Places of the new ground (local metres), from the game's own data: the church on the hill, the creek, Noss. */
const PLACES = {
  townstal: { e: -1430, n: 610 },
  creekHead: { e: -1880, n: 975 },
  creekArm: { e: -1400, n: 1330 },
  creekMouth: { e: -700, n: 1560 },
  noss: { e: -330, n: 2050 },
  ferry: { e: -330, n: 1250 },
};

const overlap = (a: PlayBox, b: PlayBox) => ({ e: Math.min(a.eMax, b.eMax) - Math.max(a.eMin, b.eMin), n: Math.min(a.nMax, b.nMax) - Math.max(a.nMin, b.nMin) });

describe('the flight area to the hilltop and Old Mill Creek (O-21)', () => {
  it('is the harbour’s box, the Range, the hill and the creek, each joined to the next by more than the wind’s edge', () => {
    expect(PLAY_BOUNDS.also).toEqual([RANGE_BOX, HILL_BOX, CREEK_BOX]);
    // The first box is as it was: the street's plans read it (the traffic's roads), and nothing of the town is re-dealt.
    expect([PLAY_BOUNDS.eMin, PLAY_BOUNDS.eMax, PLAY_BOUNDS.nMin, PLAY_BOUNDS.nMax]).toEqual([-1150, 640, -820, 1350]);
    for (const [name, a, b] of [['hill and harbour', HILL_BOX, PLAY_BOUNDS], ['creek and harbour', CREEK_BOX, PLAY_BOUNDS], ['creek and hill', CREEK_BOX, HILL_BOX]] as const) {
      const o = overlap(a, b);
      expect(Math.min(o.e, o.n), name).toBeGreaterThan(WIND_EDGE);
    }
    // The hill's top, the creek from head to mouth and Noss are all inside, with room to turn.
    const w = realTown();
    for (const [name, p] of Object.entries(PLACES)) {
      expect(w.inPlay(p.e, p.n), name).toBe(true);
      for (let k = 0; k < 8; k++) expect(w.inPlay(p.e + 200 * Math.cos((k * Math.PI) / 4), p.n + 200 * Math.sin((k * Math.PI) / 4)), `${name}: 200 m round it`).toBe(true);
    }
    // Beyond: the fields west of Townstal, the river towards Dittisham, the far bank's hill.
    expect(w.inPlay(-2300, 300)).toBe(false);
    expect(w.inPlay(-400, 2600)).toBe(false);
    expect(w.inPlay(800, 2000)).toBe(false);
  });

  it('meets no edge between its boxes: the wind is whole across each seam, and a gull is sent home to the box it is in', () => {
    const w = realTown();
    // On the harbour's old west and north edges there is room on: the hill's box and the creek's carry it.
    for (const n of [-700, 0, 600, 1200]) expect(w.roomTowards(PLAY_BOUNDS.eMin + 5, n, -1, 0), `west at n ${n}`).toBeGreaterThan(1000);
    for (const e of [-1000, -400, 0, 500]) expect(w.roomTowards(e, PLAY_BOUNDS.nMax - 5, 0, 1), `north at e ${e}`).toBeGreaterThan(1000);
    // Everywhere in the play area, the Range's doorway included: where there really is a wind's edge of room on, the
    // world says so (the wind fades by `roomTowards`, which knows only the boxes a point is in: so the overlaps).
    let asked = 0;
    for (let e = -2190; e < 1420; e += 37) {
      for (let n = -1490; n < 2500; n += 37) {
        if (!w.inPlay(e, n)) continue;
        for (const [de, dn] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          let clear = true;
          for (let d = 20; d <= WIND_EDGE && clear; d += 20) clear = w.inPlay(e + de * d, n + dn * d);
          if (!clear) continue;
          asked++;
          expect(w.roomTowards(e, n, de, dn), `(${e}, ${n}) towards (${de}, ${dn})`).toBeGreaterThanOrEqual(WIND_EDGE - 1);
        }
      }
    }
    expect(asked).toBeGreaterThan(10000);
    expect(w.homeBox(-1700, 300)).toBe(HILL_BOX);
    expect(w.homeBox(-300, 2000)).toBe(CREEK_BOX);
    expect(w.homeBox(-2300, 300)).toBe(HILL_BOX);
    expect(w.homeBox(-300, 2700)).toBe(CREEK_BOX);
  });

  it('has a grid under every part of the new boxes: houses, woods and banks are solid, not the terrain’s guess', () => {
    const w = realTown();
    // (Where they lie over the first box, its own grid is under them, with the 40 m at its east edge that never had one.)
    const first = (e: number, n: number) => e >= PLAY_BOUNDS.eMin && e <= PLAY_BOUNDS.eMax && n >= PLAY_BOUNDS.nMin && n <= PLAY_BOUNDS.nMax;
    let cells = 0;
    for (const b of [HILL_BOX, CREEK_BOX]) {
      for (let e = b.eMin + 1; e < b.eMax; e += 41) {
        for (let n = b.nMin + 1; n < b.nMax; n += 41) {
          if (first(e, n)) continue;
          cells++;
          expect(w.cellSizeAt(e, n), `(${e}, ${n})`).toBeLessThanOrEqual(2);
        }
      }
    }
    expect(cells).toBeGreaterThan(2500);
    // The hill is a hill: Townstal stands more than 90 m over the river, and the creek's head is at the tide's level.
    expect(w.groundAt(PLACES.townstal.e, PLACES.townstal.n)).toBeGreaterThan(90);
    expect(w.groundAt(PLACES.creekHead.e, PLACES.creekHead.n)).toBeLessThan(12);
    // The river off Noss is water at free flight's level.
    expect(w.isWater(-420, 2050)).toBe(true);
  });

  it('is flown in free flight by the player’s inputs: up to Townstal, down to the creek’s head, out by its mouth to Noss and home', () => {
    const m = new FreeFlight(realTown()).init();
    m.start();
    const g = m.gull;
    const start = v3(-520, 420, WATER + 45);
    g.spawn(start, Math.atan2(PLACES.townstal.e - start.e, PLACES.townstal.n - start.n), 0.1);
    g.setMode(Mode.Air);
    g.launched = true;
    g.flyDir = g.lookDir();
    g.airSpeed = 12;
    const p = new Pilot(m);
    const heard: string[] = [];
    const say = m.say.bind(m);
    m.say = (speaker, text, dur, priority) => {
      heard.push(text);
      say(speaker, text, dur, priority);
    };
    let out = 0;
    let turned = 0;
    let lastYaw = g.yaw;
    const each = () => {
      if (!m.world.inPlay(g.pos.e, g.pos.n)) out++;
      // (The edge turns a gull by its yaw, against the player's view: the pilot's own turns are gentle.)
      if (Math.abs(Math.atan2(Math.sin(g.yaw - lastYaw), Math.cos(g.yaw - lastYaw))) > 0.5) turned++;
      lastYaw = g.yaw;
    };
    const over = (q: { e: number; n: number }, up: number) => ({ e: q.e, n: q.n, h: Math.max(m.world.cellTop(q.e, q.n), m.world.waterLevel) + up });
    const leg = (name: string, q: { e: number; n: number }, up: number, seconds: number) => {
      expect(p.flyTo(over(q, up), 25, seconds, each), `${name}: at ${g.pos.e.toFixed(0)}, ${g.pos.n.toFixed(0)}, ${g.pos.h.toFixed(0)} after ${m.elapsed.toFixed(0)} s`).toBe(true);
    };
    leg('up to Townstal', PLACES.townstal, 25, 200);
    expect(g.pos.h).toBeGreaterThan(110);
    leg('down to the creek’s head', PLACES.creekHead, 25, 160);
    leg('along the creek', PLACES.creekArm, 30, 120);
    leg('out by its mouth', PLACES.creekMouth, 30, 140);
    leg('up the river to Noss', PLACES.noss, 30, 140);
    leg('home past the Higher Ferry', PLACES.ferry, 30, 160);
    // (A real flight: four and a half kilometres at a gull's cruise.)
    expect(m.elapsed).toBeGreaterThan(300);
    expect(out, 'out of the play area').toBe(0);
    // Mother says where it is, once each, and never that it is out of bounds.
    for (const pl of PLACE_LINES) {
      expect(pl.line.length, pl.id).toBeLessThan(140);
      expect(heard.filter((t) => t === pl.line), pl.id).toHaveLength(1);
    }
    expect(heard.filter((t) => t.startsWith('That’s outside the operational area'))).toEqual([]);
    expect(turned, 'turned round by an edge').toBe(0);
    expect(m.running).toBe(true);
  }, 240_000);
});
