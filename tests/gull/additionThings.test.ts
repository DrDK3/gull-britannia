/**
 * (enrich3, D278) What a gull can take from the additions of 1967 (additionsPlay.ts, additions67.ts ADDITION_THINGS), on
 * the real town with its people about: each lies where the scenery draws it, is taken by the ordinary rule, is gone from
 * the drawn thing while it is, and is minded by whoever's it was, one at a time; it is no incident and no rung, Mother
 * says one line a thing, nothing is there to take in a file's lessons, and the next file finds everything back.
 */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { ADDITION_PLACES, ADDITION_THINGS, additionGroup, additionsList, placeAt, type ThingId } from '../../src/gull/game/additions67';
import { THINGS_NEAR_M } from '../../src/gull/game/additionsPlay';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { Mission1 } from '../../src/gull/game/m1';
import type { Mission, MissionEvent } from '../../src/gull/game/mission';
import { listSolids } from '../../src/gull/game/scenery';
import { COMMON_RADIO } from '../../src/gull/game/story/common';
import type { Townsfolk } from '../../src/gull/game/townsfolk';
import { insideSolid2d, type World } from '../../src/gull/game/world';
import { ADDITION_MODELS } from '../../src/render/additions67';
import { Pieces } from '../../src/render/additions67/alive';
import { made as madeAddition, piecesOf } from '../../src/render/additions67/kit67';
import { m1World } from './m1world';
import { addTownsfolk } from './moverPlans';
import { notBaked, realTown } from './realtown';
import { realTownData } from '../fabric/realData';

const DT = 1 / 60;
let world: World;
let folk: Townsfolk;

beforeAll(() => {
  world = realTown();
  // (What the last bake has not got yet of the plan: a town after the next one has it all.)
  world.addScenery(listSolids(notBaked(additionsList((e, n) => realTownData().groundAt(e, n)))));
  folk = addTownsfolk(world);
}, 240_000);

/** Free flight with the town's people, still air, the gull held still beside `id` on something, or in the air by it. */
function beside(id: ThingId, m: Mission = new FreeFlight(world).init()) {
  const t = ADDITION_THINGS.find((x) => x.id === id)!;
  m.start();
  m.world.setWind(undefined);
  const at = m.additions.thingAt(t)!;
  expect(at, `${id}: what it lies on is there`).toBeDefined();
  const g = m.gull;
  const put = () => {
    g.mode = Mode.Air;
    g.pos.e = at.e + 0.7;
    g.pos.n = at.n + 0.3;
    g.pos.h = at.h + 0.6;
    g.vel.e = g.vel.n = g.vel.h = 0;
  };
  put();
  for (let i = 0; i < 30; i++) {
        put();
        m.step(DT, NO_CONTROLS);
      }
  m.takeEvents();
  return { m, t, at, put };
}

describe('what a gull can take from the additions', () => {
  it('lies where the drawing has it: each on what it lies on, and the drawn copy a piece at the very place', () => {
    const m = new FreeFlight(world).init();
    m.start();
    for (const t of ADDITION_THINGS) {
      const at = m.additions.thingAt(t)!;
      expect(at, t.id).toBeDefined();
      const [oe, on] = placeAt(ADDITION_PLACES[t.of], t.on[0], t.on[1]);
      expect(m.world.sceneryNear(oe, on, 0).some((s) => s.group === t.of && insideSolid2d(s, oe, on)), t.id).toBe(true);
      // What the scenery draws there: the piece by the same name.
      const a = madeAddition(ADDITION_MODELS[t.of].draw, true);
      const p = piecesOf(a).find((q) => q.name === t.id)!;
      expect(p, `${t.id} is a piece`).toBeDefined();
      const box = new THREE.Box3();
      for (let i = p.from; i < p.to; i++) box.expandByPoint(new THREE.Vector3(...(a.pos.slice(i * 3, i * 3 + 3) as [number, number, number])));
      const c = box.getCenter(new THREE.Vector3());
      expect(Math.hypot(c.x - t.x, c.z - t.z), `${t.id} on the plan`).toBeLessThan(0.16);
      expect(t.y, `${t.id} up`).toBeGreaterThan(box.min.y - 0.12);
      expect(t.y).toBeLessThan(box.max.y + 0.03);
    }
  });

  for (const t of ADDITION_THINGS) {
    it(`${t.id}: is taken by the ordinary rule, is gone from its place, is minded by ${t.minds.length > 1 ? 'two' : 'one'}, and is no incident`, () => {
      folk.reset([], undefined, world.waterLevel);
      const { m, put } = beside(t.id);
      const it0 = m.additions.item(t.id)!;
      expect(it0?.state, 'laid').toBe(ItemState.Placed);
      expect(it0.inScenery).toBe(true);
      expect(m.additions.away(t.id)).toBe(false);
      m.interact();
      m.step(DT, NO_CONTROLS);
      expect(m.beak, 'in the beak').toBe(it0);
      expect(m.additions.away(t.id)).toBe(true);
      const line = COMMON_RADIO.find((b) => b.id === t.beat)!.lines[0]!.text;
      const ev: MissionEvent[] = [];
      const owners = t.minds.map((w) => {
        const [e, n] = placeAt(ADDITION_PLACES[t.of], ...w.at);
        return folk.folk.find((f) => f.group === additionGroup(t.of) && f.home && Math.hypot(f.home.e - e, f.home.n - n) < 0.3)!;
      });
      expect(owners.every(Boolean), 'whoever minds is there').toBe(true);
      const did = owners.map(() => new Set<string>());
      const suspicion = m.guards.map((g) => g.suspicion);
      for (let i = 0; i < 60 * 20; i++) {
        put();
        m.step(DT, NO_CONTROLS);
        owners.forEach((f, k) => f.phase === 'act' && f.answer && did[k]!.add(f.answer));
        ev.push(...m.takeEvents());
        // One at a time: only somebody `far` answers beside another.
        expect(folk.folk.filter((f) => f.phase === 'act' && !f.far).length).toBeLessThanOrEqual(1);
      }
      t.minds.forEach((w, k) => expect([...did[k]!], `${t.id}: ${k}`).toContain(w.how));
      expect(ev.filter((x) => x.type === 'radio' && x.text === line), 'Mother, once').toHaveLength(1);
      expect(m.alert.peak, 'no rung').toBe(0);
      expect(m.alert.heat, 'no incident').toBe(0);
      expect(m.guards.map((g) => g.suspicion)).toEqual(suspicion);
      // Dropped, it is a thing on the ground like any other, and its place is still empty.
      m.interact();
      for (let i = 0; i < 180; i++) {
        put();
        m.step(DT, NO_CONTROLS);
      }
      expect(it0.state).toBe(ItemState.Loose);
      expect(m.additions.away(t.id)).toBe(true);
      expect(m.additions.taken).toBe(1);
    });
  }

  it('is back in its place when the next file opens, and is laid only when the gull is near', () => {
    const m = new FreeFlight(world).init();
    m.start();
    m.world.setWind(undefined);
    m.gull.pos.e = ADDITION_PLACES.kitchen.e;
    m.gull.pos.n = ADDITION_PLACES.kitchen.n - THINGS_NEAR_M - 30;
    m.gull.pos.h = 60;
    for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
    expect(m.additions.item('loaf')).toBeUndefined();
    expect(ADDITION_THINGS.every((t) => !m.additions.away(t.id))).toBe(true);
    expect(beside('loaf').m.additions.item('loaf')!.state).toBe(ItemState.Placed);
  });

  it('is not there in File 1’s lessons, and a stand-in town has none', () => {
    const m = new Mission1(world, 3).init();
    m.start();
    expect(m.inLessons()).toBe(true);
    const p = ADDITION_PLACES.kvass;
    for (let i = 0; i < 40; i++) {
      Object.assign(m.gull.pos, { e: p.e, n: p.n, h: 12 });
      m.step(DT, NO_CONTROLS);
    }
    expect(m.items.some((x) => x.id.startsWith('additions:'))).toBe(false);
    m.skipTutorial();
    for (let i = 0; i < 40; i++) {
      Object.assign(m.gull.pos, { e: p.e, n: p.n, h: 12 });
      m.step(DT, NO_CONTROLS);
    }
    expect(m.additions.item('glass')?.state).toBe(ItemState.Placed);

    const stand = new Mission1(m1World(), 3).init();
    stand.start();
    stand.skipTutorial();
    for (const t of ADDITION_THINGS) expect(stand.additions.thingAt(t), t.id).toBeUndefined();
  });
});

describe('the drawn copies', () => {
  it('are put away and come back exactly as they were made', () => {
    for (const t of ADDITION_THINGS) {
      const a = madeAddition(ADDITION_MODELS[t.of].draw, true);
      const geo = a.geometry();
      const was = Float32Array.from(geo.getAttribute('position').array);
      const p = piecesOf(a).find((q) => q.name === t.id)!;
      const s = new Pieces(geo, piecesOf(a));
      s.hide(t.id);
      s.write();
      const pos = geo.getAttribute('position');
      for (let i = p.from + 1; i < p.to; i++) expect(pos.getX(i)).toBe(pos.getX(p.from));
      for (const i of [0, p.from - 1, p.to].filter((k) => k >= 0 && k < pos.count && (k < p.from || k >= p.to))) expect(pos.getX(i)).toBe(was[i * 3]);
      s.rest();
      s.write();
      let worst = 0;
      for (let i = 0; i < was.length; i++) worst = Math.max(worst, Math.abs(pos.array[i]! - was[i]!));
      expect(worst, t.id).toBeLessThan(1e-4);
    }
  });
});
