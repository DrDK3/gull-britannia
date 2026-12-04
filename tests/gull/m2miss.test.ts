/**
 * Mission 2: what a miss costs, flown by a pilot with the player's inputs only (tests/gull/pilot.ts).
 *
 * The pilot scouts, signals the Wing from the hotel roof and makes its first pass deliberately wide of the column while
 * the column is in front of the stand, so that the Wing bombs the road. Then it recovers as a competent player would:
 * if the Wing is on its wing again it turns and goes again; if the Wing has gone home it flies to the roof, waits for
 * them and signals. It reports how long from the wasted release to the Wing being back on its slots with drops (the
 * next possible strike), and to the formation broken.
 */
import { describe, expect, it } from 'vitest';
import { Mode } from '../../src/gull/game/gull';
import { M2, Mission2 } from '../../src/gull/game/m2';
import { AllyState } from '../../src/gull/game/parade';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';
import { Pilot } from './pilot';

const ROAD_H = 3.5;
const RUN_H = ROAD_H + 14;

/** The middle of the column (mean of the men), north (m). */
export function columnN(m: Mission2): number {
  let s = 0;
  for (const mm of m.marchers) s += mm.pos.n;
  return s / m.marchers.length;
}

/** Whether the Wing is on the leader's wing, close to its slots, and has something to drop. */
export function wingReady(m: Mission2): boolean {
  return m.allies.every((a) => a.state === AllyState.Follow && a.loaded() && Math.hypot(a.pos.e - a.slotPosition(m.gull).e, a.pos.n - a.slotPosition(m.gull).n) < 1.5);
}

export interface MissOutcome {
  /**
   * Seconds from the wasted release to the Wing ready again; to the first moment a strike could count (the Wing ready
   * and the column in front of the stand); and to the formation broken.
   */
  toReady: number;
  toPossible: number;
  toBroken: number;
  log: string[];
}

export function missThenStrike(seed = 11, limit = 240): MissOutcome {
  const m = new Mission2(m1World(), seed).init();
  m.start();
  const p = new Pilot(m);
  const g = m.gull;
  const log: string[] = [];
  const note = (s: string) => log.push(`${p.t.toFixed(1)}s ${s}`);

  // Scout from the church eaves, then to the roost.
  for (let i = 0; i < 20 * 60 && g.pos.e < -386.4; i++) {
    p.look(Math.PI / 2, -0.1);
    p.step({ forward: true });
  }
  for (let i = 0; i < 8 * 60 && !m.voronova.tagged; i++) {
    p.lookAt(m.voronova.headPosition());
    p.step({ scout: true });
  }
  expect(m.voronova.tagged).toBe(true);
  expect(p.takeOff()).toBe(true);
  expect(p.landOn(m.roostPerch)).toBe(true);

  // Signal so as to meet the column head-on as it comes in front of the stand.
  const mid = (M2.zoneSouth + M2.zoneNorth) / 2;
  const ready = () => {
    const ahead = (mid - m.anchorN) * m.dir;
    return ahead > 22 && ahead < 26 && m.marchVelocity().n !== 0;
  };
  for (let i = 0; i < 200 * 60 && !ready(); i++) p.step();
  m.signal();
  expect(m.allies.every((a) => a.state === AllyState.Follow)).toBe(true);
  note(`signalled; column at ${columnN(m).toFixed(0)} marching ${m.dir > 0 ? 'north' : 'south'}`);

  /** Steer along the line at `lineE` in direction `dir` (+1 north), level at the run height, for one step. */
  const along = (lineE: number, dir: number, poop: boolean) => {
    const mark = m.dropPrediction();
    const off = mark && !mark.onTarget ? lineE - mark.point.e : lineE - g.pos.e;
    p.look(Math.atan2(off, dir * 25), Math.max(-0.35, Math.min(0.35, (RUN_H - g.pos.h) * 0.08)));
    p.step({ forward: g.airSpeed < 12, flap: !poop && RUN_H - g.pos.h > 1.5 }, poop);
  };

  // The wasted pass: head-on, 8 m to the west of the column, released level with its middle in front of the stand.
  const lineE = M2.paradeE;
  const wide = lineE - 8;
  let dir = -m.dir;
  expect(p.takeOff()).toBe(true);
  const meet = columnN(m) + m.dir * 70;
  expect(p.flyTo(v3(wide, meet - dir * 40, RUN_H + 3), 10, 60)).toBe(true);
  expect(p.flyTo(v3(wide, meet, RUN_H + 3), 10, 60)).toBe(true);
  let missAt = NaN;
  for (let i = 0; i < 30 * 60 && Number.isNaN(missAt); i++) {
    const mark = m.dropPrediction();
    const fire = !!mark && m.inZone() && Math.abs(mark.point.n - columnN(m)) < 1.5;
    const before = m.stats.drops;
    along(wide, dir, fire);
    if (m.stats.drops > before) missAt = p.t;
  }
  expect(Number.isNaN(missAt), log.join('\n')).toBe(false);
  note(`wasted release at column ${columnN(m).toFixed(0)}`);
  for (let i = 0; i < 4 * 60; i++) along(wide, dir, false);
  expect(m.brokenCount).toBe(0);

  // Recover and strike: until the formation breaks.
  let readyAt = NaN;
  let possibleAt = NaN;
  const watch = () => {
    if (Number.isNaN(readyAt) && wingReady(m)) {
      readyAt = p.t;
      note(`Wing ready; column at ${columnN(m).toFixed(0)}`);
    }
    if (Number.isNaN(possibleAt) && wingReady(m) && m.inZone()) {
      possibleAt = p.t;
      note(`a strike possible; column at ${columnN(m).toFixed(0)}`);
    }
  };
  while (m.brokenCount === 0 && p.t - missAt < limit) {
    // Loiter by the column until the Wing is back on the wing, or the orders say to signal again.
    for (let i = 0; i < 20 * 60 && !wingReady(m) && m.objectiveState('signal') !== 'active'; i++) {
      p.flyTo(v3(lineE - 20, columnN(m), RUN_H + 3), 4, 1 / 60);
      watch();
    }
    if (!wingReady(m)) {
      // The Wing has gone home, or is going. Try the call where we are (when it is ready); else back to the roof.
      note('signal again');
      for (let i = 0; i < 30 * 60 && !m.allies.every((a) => a.isReady()) && m.allies.some((a) => a.state === AllyState.Roost); i++) p.step();
      m.signal();
      if (!m.allies.every((a) => a.state === AllyState.Follow)) {
        note('to the roost');
        p.landOn(m.roostPerch);
        for (let i = 0; i < 30 * 60 && !m.allies.every((a) => a.isReady()); i++) p.step();
        m.signal();
        note('signalled from the roost');
      }
      if (g.mode !== Mode.Air) p.takeOff();
      for (let i = 0; i < 20 * 60 && !wingReady(m); i++) {
        p.flyTo(v3(lineE - 20, columnN(m), RUN_H + 3), 4, 1 / 60);
        watch();
      }
    }
    watch();
    // Wait for the column to come to the stand (as the HUD says when): in front of it, or within a few seconds of it.
    const soon = () => {
      if (m.inZone()) return true;
      const c = columnN(m);
      const edge = m.dir > 0 ? M2.zoneSouth : M2.zoneNorth;
      const ahead = (edge - c) * m.dir;
      return m.marchVelocity().n !== 0 && ahead > 0 && ahead < 8;
    };
    for (let i = 0; i < 90 * 60 && !soon(); i++) {
      p.flyTo(v3(lineE - 20, columnN(m), RUN_H + 3), 4, 1 / 60);
      watch();
    }
    // A run along the column: head-on if it is coming towards the stand's middle, else overhaul it.
    const c = columnN(m);
    dir = (mid - c) * m.dir > 0 ? -m.dir : m.dir;
    const startN = c - dir * 55;
    p.flyTo(v3(lineE, startN - dir * 30, RUN_H + 3), 10, 30, watch);
    p.flyTo(v3(lineE, startN, RUN_H + 3), 10, 30, watch);
    note(`run ${dir > 0 ? 'north' : 'south'}; column at ${columnN(m).toFixed(0)}`);
    let released = 0;
    for (let i = 0; i < 25 * 60 && m.brokenCount === 0 && (g.pos.n - columnN(m)) * dir < 30; i++) {
      const mark = m.dropPrediction();
      const fire = !!mark?.onTarget && m.inZone() && g.payload > 0 && released < 2;
      const before = m.stats.drops;
      along(lineE, dir, fire);
      if (m.stats.drops > before) released++;
      watch();
    }
    for (let i = 0; i < 3 * 60 && m.brokenCount === 0; i++) along(lineE, dir, false);
    note(`run over: released ${released}, broken ${m.brokenCount}`);
  }
  return { toReady: readyAt - missAt, toPossible: possibleAt - missAt, toBroken: m.brokenCount > 0 ? p.t - missAt : Infinity, log };
}

describe('Mission 2: a miss is cheap', () => {
  it('after a wasted pass in front of the stand, the Wing is back on the wing and the formation broken soon after', () => {
    const r = missThenStrike();
    console.log(`miss to Wing ready ${r.toReady.toFixed(1)} s, to a strike possible ${r.toPossible.toFixed(1)} s, to formation broken ${r.toBroken.toFixed(1)} s\n${r.log.join('\n')}`);
    expect(r.toBroken).toBeLessThan(Infinity);
  }, 60_000);
});
