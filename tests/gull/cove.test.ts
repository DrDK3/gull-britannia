/**
 * (cove, O-130) Bayard's Cove in free flight, on the real town, by a player's inputs only (pilot.ts): each of its three
 * discoveries is found, done, kept, and there on the next visit; none has a marker, an order, a medal or a book line;
 * and the four people keep to the ground they are drawn on (docs/design/cove.md).
 */
import { describe, expect, it, vi } from 'vitest';
import { loadCove, saveCove } from '../../src/gull/app/progress';
import { cleanCove, COVE, COVE_LINES, Cove, noCove, type CoveRecord } from '../../src/gull/game/cove';
import { FreeFlight } from '../../src/gull/game/free';
import { ItemState } from '../../src/gull/game/items';
import { itemToMark, missWords } from '../../src/gull/game/miss';
import type { MissionEvent } from '../../src/gull/game/mission';
import { createMission } from '../../src/gull/game/operations';
import { v3, wrapAngle, type V3 } from '../../src/gull/game/world';
import { DT, Pilot } from './pilot';
import { realTown } from './realtown';
import { addTownsfolk } from './moverPlans';

const world = realTown();
const flat = (a: { e: number; n: number }, b: { e: number; n: number }) => Math.hypot(a.e - b.e, a.n - b.n);

function visit(record: CoveRecord = noCove(), weather: 'calm' | 'breeze' = 'calm'): { m: FreeFlight; p: Pilot; cove: Cove; said: MissionEvent[] } {
  world.solids.splice(0, world.solids.length);
  const m = createMission('free', world, 1, weather) as FreeFlight;
  m.cove!.load(record);
  m.start();
  const said: MissionEvent[] = [];
  const p = new Pilot(m);
  const step = p.step.bind(p);
  p.step = (c, poop) => {
    step(c, poop);
    said.push(...m.events.splice(0));
    m.radioCleared();
  };
  return { m, p, cove: m.cove!, said };
}

/** Down beside a point of the quay or the yard, by looking at it and holding {land}; then on foot to within `r`. */
function comeDownBy(p: Pilot, at: V3, r: number): boolean {
  if (!p.flyTo(v3(at.e, at.n, at.h + 5), 14, 90)) return false;
  const g = p.g;
  for (let k = 0; k < 20 * 60 && g.isAirborne(); k++) {
    p.lookAt(at);
    p.step({ land: true });
  }
  if (g.isAirborne()) return false;
  for (let k = 0; k < 25 * 60 && flat(g.pos, at) >= r; k++) {
    p.lookAt(at);
    p.step({ forward: true });
  }
  p.hold(0.5);
  return flat(g.pos, at) < r + 0.4;
}
const radio = (said: MissionEvent[], text: string) => said.filter((e) => e.type === 'radio' && e.text === text).length;
const prop = (m: FreeFlight, id: string) => m.props.find((x) => x.id === id)!;

describe('the cove', () => {
  it('1. looking: the draughtsman from the old nest, set down by the board, makes the set whole, and it stays so', () => {
    const { m, p, cove, said } = visit();
    expect(prop(m, 'cove-board').data!['whole']).toBe(false);
    const nest = m.perches.find((x) => x.id === 'cove:nest')!;
    expect(p.landOn(nest, 90)).toBe(true);
    expect(m.prompt()).toMatch(/Snatch .*draughtsman/i);
    m.interact();
    p.step();
    expect(m.beak).toBe(cove.piece);
    expect(p.takeOff()).toBe(true);
    const board = prop(m, 'cove-board').pos;
    // Out over the river and back in at the quay; beside the seats, not on them.
    p.flyTo(v3(-262, 30, 14), 10, 30);
    expect(comeDownBy(p, v3(board.e + 0.5, board.n - 1.9, board.h - 0.5), 0.9)).toBe(true);
    m.interact();
    p.hold(3);
    expect(cove.record()).toEqual({ piece: true, ticket: false, boats: false });
    expect(cove.changed).toBe(true);
    expect(prop(m, 'cove-board').data!['whole']).toBe(true);
    p.hold(20);
    expect(radio(said, COVE_LINES.piece)).toBe(1);
    // The next visit.
    const again = visit(cleanCove(JSON.parse(JSON.stringify(cove.record()))));
    expect(prop(again.m, 'cove-board').data!['whole']).toBe(true);
    expect(again.cove.piece.state).toBe(ItemState.Consumed);
    again.p.hold(30);
    expect(radio(again.said, COVE_LINES.piece)).toBe(0);
  });

  it('2. nerve: the private covers his ticket from a gull; at his move it can be had, and out over the river it is gone', () => {
    const { m, p, cove, said } = visit();
    const t = cove.ticket;
    expect(comeDownBy(p, t.pos, 1.1)).toBe(true);
    // A hand is over it: it cannot be had, and nothing offers it.
    expect(p.hold(12, {}, () => t.locked)).toBe(true);
    m.interact();
    p.hold(0.6);
    expect(m.beak).toBeUndefined();
    expect(m.prompt()).not.toMatch(/ticket/i);
    // His move, or the red cloth: his hands are wanted elsewhere.
    expect(p.hold(30, {}, () => !t.locked)).toBe(true);
    m.interact();
    p.step();
    expect(m.beak).toBe(t);
    p.takeOff();
    p.flyTo(v3(-225, 40, 14), 10, 40);
    p.hold(1);
    expect(cove.record().ticket).toBe(true);
    // Come back: she is afloat, the chain is open, and the game is on a box.
    expect(prop(m, 'cove-afloat').visible).toBe(true);
    expect(prop(m, 'cove-hull').visible).toBe(false);
    expect(prop(m, 'cove-chain').visible).toBe(true);
    p.hold(20);
    expect(radio(said, COVE_LINES.ticket)).toBe(1);
    const again = visit(cove.record());
    expect(prop(again.m, 'cove-afloat').visible).toBe(true);
    expect(again.cove.ticket.isGrabbable()).toBe(false);
  });

  it('2. at attention under the lieutenant’s eye he may not move; put down on the quay, the ticket is tied on again', () => {
    const { m, p, cove } = visit();
    const t = cove.ticket;
    expect(p.flyTo(v3(-262, 20, 25), 12, 60)).toBe(true);
    p.hold(140, {}, () => {
      p.circle();
      return cove.warned;
    });
    expect(cove.warned).toBe(true);
    expect(comeDownBy(p, t.pos, 1.1)).toBe(true);
    expect(p.hold(20, {}, () => cove.private.npc.anim === 'attention')).toBe(true);
    p.hold(2);
    expect(cove.warned).toBe(true);
    expect(t.locked).toBe(false);
    m.interact();
    p.step();
    expect(m.beak).toBe(t);
    p.hold(1);
    m.interact();
    p.step();
    expect(m.beak).toBeUndefined();
    p.takeOff();
    p.hold(8, { flap: true, forward: true });
    expect(t.state).toBe(ItemState.Placed);
    expect(cove.record().ticket).toBe(false);
  });

  it('3. patience: a gull that stands still in the yard is given a boat; one that will not is not', () => {
    const { m, p, cove, said } = visit();
    const [e, n] = COVE.yard;
    // In at the top: the yard is open to the sky.
    expect(comeDownBy(p, v3(e - 2.2, n + 1.2, 3.5), 1.2)).toBe(true);
    // Walking about: he keeps his boats to himself.
    for (let k = 0; k < 10; k++) {
      p.look(k % 2 ? 1.5 : -1.5, -0.1);
      p.hold(1, { forward: k % 2 === 0, back: k % 2 === 1 });
    }
    p.hold(9);
    expect(cove.record().boats).toBe(false);
    expect(p.hold(COVE.patience + 25, {}, () => cove.record().boats)).toBe(true);
    const boat = m.items.find((x) => x.kind === 'paper_boat')!;
    expect(flat(boat.pos, m.gull.pos)).toBeLessThan(2.4);
    expect(cove.lieutenant.npc.capOff).toBe(true);
    // He walks out to the quay and sits down with them, and nobody is warned of him again.
    expect(p.hold(90, {}, () => prop(m, 'cove-seat-c').visible === true)).toBe(true);
    expect(flat(cove.lieutenant.npc.pos, prop(m, 'cove-board').pos)).toBeLessThan(2.4);
    expect(radio(said, COVE_LINES.boats)).toBe(1);
    for (let k = 0; k < 120 * 60; k++) {
      cove.step(DT);
      expect(cove.warned).toBe(false);
    }
    const again = visit(cove.record());
    expect(flat(again.cove.lieutenant.npc.pos, prop(again.m, 'cove-board').pos)).toBeLessThan(2.4);
    again.p.step();
    expect(prop(again.m, 'cove-boat-0').visible).toBe(false);
  });

  it('on a later visit he is in his seat, by the dinghy or by the box, whatever else was done (the lead)', () => {
    for (const r of [{ piece: false, ticket: false, boats: true }, { piece: false, ticket: true, boats: true }, { piece: true, ticket: true, boats: true }]) {
      const { m, p, cove } = visit(r);
      const seat = prop(m, 'cove-seat-c');
      expect(seat.visible, JSON.stringify(r)).toBe(true);
      expect(flat(cove.lieutenant.npc.pos, seat.pos), JSON.stringify(r)).toBeLessThan(0.05);
      p.hold(20);
      expect(flat(cove.lieutenant.npc.pos, seat.pos), JSON.stringify(r)).toBeLessThan(0.05);
      expect(prop(m, 'cove-cloth').visible).toBe(r.ticket);
      expect(prop(m, 'cove-afloat').visible).toBe(r.ticket);
    }
  });

  it('3. the fort’s own perch, on the parapet over him, will do as well', () => {
    const { m, p, cove } = visit();
    expect(p.landOn(m.perches.find((x) => x.id === 'fort')!, 90)).toBe(true);
    expect(p.hold(120, {}, () => cove.record().boats)).toBe(true);
  });

  it('has no marker, order, medal or prompt of its own, and leaves the survey and the alert alone', () => {
    const { m, p } = visit();
    const orders = m.objectives.length;
    const station = m.nextStation()?.id;
    const target = m.currentTarget();
    p.hold(2);
    expect(m.objectives.length).toBe(orders);
    expect(m.drops.some((d) => d.id.startsWith('cove'))).toBe(false);
    expect(m.nextStation()?.id).toBe(station);
    expect(m.currentTarget()).toEqual(target);
    expect(m.guards.length).toBe(0);
    expect(m.items.filter((x) => ['draughtsman', 'ticket', 'paper_boat'].includes(x.kind)).every((x) => !x.isMission && !x.isFood)).toBe(true);
  });

  it('is in no file: Files 1 to 6 open without it', () => {
    for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']) {
      world.solids.splice(0, world.solids.length);
      const m = createMission(id, world, 7);
      expect(m.npcs.some((x) => x.id.startsWith('cove_')), id).toBe(false);
      expect(m.props.some((x) => x.id.startsWith('cove-')), id).toBe(false);
    }
  });

  it('reads any record it is given, and only a plain yes counts', () => {
    for (const raw of [null, undefined, 3, 'yes', [], { piece: 1, ticket: 'true' }]) expect(cleanCove(raw)).toEqual(noCove());
    expect(cleanCove({ piece: true, other: 1 })).toEqual({ piece: true, ticket: false, boats: false });
  });

  it('is kept under a key of its own: a save from before it loads whole, and a damaged one costs nothing else', () => {
    const store = new Map([['gull-britannia.survey.v1', 'as it was'], ['gull-britannia.progress.v1', 'as it was']]);
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
    try {
      expect(loadCove()).toEqual(noCove());
      saveCove({ piece: true, ticket: false, boats: true });
      expect(loadCove()).toEqual({ piece: true, ticket: false, boats: true });
      store.set('gull-britannia.cove.v1', '{not json');
      expect(loadCove()).toEqual(noCove());
      expect(store.get('gull-britannia.survey.v1')).toBe('as it was');
      expect(store.get('gull-britannia.progress.v1')).toBe('as it was');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('the cove’s people', () => {
  it('walk at a walk, stand on what is drawn, go through no wall and nobody, in every state of the cove', () => {
    const folk = addTownsfolk(world);
    const others = folk.movers.map((x) => x.pose).filter((q) => flat(q, { e: -300, n: 10 }) < 60);
    for (const r of [noCove(), { piece: true, ticket: true, boats: false }, { piece: false, ticket: false, boats: true }]) {
      const { cove } = visit(r);
      let out = 0;
      for (let t = 0; t < 260; t += DT) {
        const was = cove.npcs.map((n) => ({ ...n.pos, yaw: n.yaw }));
        cove.step(DT);
        if (cove.warned) out += DT;
        cove.npcs.forEach((n, k) => {
          const at = `${n.id} at ${t.toFixed(1)}`;
          if (flat(n.pos, was[k]!) > 1.6 * DT) throw new Error(`${at}: jumps`);
          if (Math.abs(wrapAngle(n.yaw - was[k]!.yaw)) > 4.1 * DT) throw new Error(`${at}: spins`);
          const foot = world.footAt(n.pos.e, n.pos.n);
          // The arch of the fort's doorway is over his head, not under his feet.
          const h = foot > n.pos.h + 1 && Math.abs(n.pos.n + 9.2) < 1.6 ? n.pos.h : foot;
          if (Math.abs(n.pos.h - h) > 0.15) throw new Error(`${at}: ${(n.pos.h - h).toFixed(2)} m off the ground at ${n.pos.e.toFixed(1)}, ${n.pos.n.toFixed(1)}`);
          for (const o of cove.npcs) if (o !== n && flat(o.pos, n.pos) < 0.55) throw new Error(`${at}: into ${o.id}`);
          for (const o of others) if (flat(o, n.pos) < 0.6) throw new Error(`${at}: into one of the town at ${o.e.toFixed(1)}, ${o.n.toFixed(1)}`);
        });
      }
      if (r.boats) expect(out).toBe(0);
      else expect(out).toBeGreaterThan(20);
    }
  });

  it('has a gull over the roofs for the eye across the river, clear of every roof, and on its stack when one is near', () => {
    const { m, p, cove } = visit();
    p.flyTo(v3(-255, 70, 25), 12, 40);
    let up = 0;
    let fastest = 0;
    let was = { ...cove.bird.pos };
    for (let k = 0; k < 62 * 60; k++) {
      p.step();
      const b = cove.bird;
      if (b.airborne) {
        up++;
        expect(b.pos.h - m.world.cellTop(b.pos.e, b.pos.n), `${b.pos.e.toFixed(1)}, ${b.pos.n.toFixed(1)}`).toBeGreaterThan(0.1);
      }
      fastest = Math.max(fastest, Math.hypot(b.pos.e - was.e, b.pos.n - was.n, b.pos.h - was.h) / DT);
      was = { ...b.pos };
    }
    expect(up / 60).toBeGreaterThan(25);
    expect(fastest).toBeLessThan(15);
    m.gull.pos = v3(-303, 22, 24);
    for (let k = 0; k < 40 * 60; k++) {
      m.gull.pos = v3(-303, 22, 24);
      cove.step(DT);
    }
    expect(cove.bird.airborne).toBe(false);
  });

  it('is never pointed at: no mark, no prompt and no answer to a miss names the red man or the ticket until it is in reach', () => {
    for (const which of ['piece', 'ticket'] as const) {
      const { m, cove } = visit();
      const it = cove[which];
      it.locked = false;
      for (const off of [2.6, 4, 5.5]) {
        m.gull.pos = v3(it.pos.e + off, it.pos.n, it.pos.h);
        expect(itemToMark(m)?.item).not.toBe(it);
        expect(missWords(m)).not.toMatch(/draughtsman|ticket/i);
        expect(m.prompt()).not.toMatch(/draughtsman|ticket/i);
      }
      m.gull.pos = v3(it.pos.e + 0.6, it.pos.n, it.pos.h);
      expect(itemToMark(m)).toEqual({ item: it, reach: true });
      // Once it has been moved it is a thing like any other.
      it.state = ItemState.Loose;
      m.gull.pos = v3(it.pos.e + 4, it.pos.n, it.pos.h);
      expect(m.nearestItem(6)).toBe(it);
    }
  });
});
