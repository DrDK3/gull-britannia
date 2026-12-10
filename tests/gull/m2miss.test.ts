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
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { M2, Mission2, paradeE } from '../../src/gull/game/m2';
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
  // (`loaded` is not in today's main: there, a gull on the wing after a signal is loaded.)
  return m.allies.every((a) => a.state === AllyState.Follow && ('loaded' in a ? a.loaded() : true) && Math.hypot(a.pos.e - a.slotPosition(m.gull).e, a.pos.n - a.slotPosition(m.gull).n) < 1.5);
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

  // Scout from the station roof (handoff: (parade2): the file starts there now, the stand in view), then to the roost.
  for (let i = 0; i < 8 * 60 && !m.voronova.tagged; i++) {
    p.lookAt(m.voronova.headPosition());
    p.step({ scout: true });
  }
  expect(m.voronova.tagged).toBe(true);
  expect(p.takeOff()).toBe(true);
  expect(p.landOn(m.roostPerch)).toBe(true);

  // Signal at once: the Wing follows for as long as it is wanted.
  const mid = (M2.zoneSouth + M2.zoneNorth) / 2;
  m.signal();
  expect(m.allies.every((a) => a.state === AllyState.Follow)).toBe(true);
  note(`signalled; column at ${columnN(m).toFixed(0)} marching ${m.dir > 0 ? 'north' : 'south'}`);

  /** Circle about a point at its height, for one step (as a player waits in the air). */
  const loiter = (at: { e: number; n: number; h: number }) => {
    const de = at.e - g.pos.e;
    const dn = at.n - g.pos.n;
    const d = Math.hypot(de, dn);
    const yaw = Math.atan2(de, dn) + (d < 18 ? (Math.PI / 2) * (1 - d / 36) : 0);
    p.fly(yaw, Math.max(-0.35, Math.min(0.35, (at.h - g.pos.h) * 0.08)));
    p.step({ forward: g.airSpeed < 12, flap: at.h - g.pos.h > 1.5 });
  };

  /** Steer along the line `lineAt` (m east at n) in direction `dir` (+1 north), level at the run height, for one step. */
  const along = (lineAt: (n: number) => number, dir: number, poop: boolean) => {
    const mark = m.dropPrediction();
    const ref = mark && !mark.onTarget ? mark.point : g.pos;
    const off = lineAt(ref.n) - ref.e + (lineAt(g.pos.n + dir * 25) - lineAt(g.pos.n));
    p.fly(Math.atan2(off, dir * 25), Math.max(-0.35, Math.min(0.35, (RUN_H - g.pos.h) * 0.08)));
    // (In steady flight the gull keeps its own pace along the column: no wingbeat of the player's.)
    p.step({ forward: g.flight === 'natural' && g.airSpeed < 12, flap: !poop && RUN_H - g.pos.h > 1.5 }, poop);
  };

  // The wasted pass: head-on, 8 m to the west of the column, released level with its middle as it comes between the
  // white lines. Out beyond the line where it will enter, wait there, and go to meet it.
  // The column's line is the crown of the road, which bears a little east going north.
  const lineE = paradeE;
  const wide = (n: number) => paradeE(n) - 8;
  expect(p.takeOff()).toBe(true);
  // Wait for a leg that has the column marching towards the stand from well short of it.
  const short = () => m.marchVelocity().n !== 0 && (mid - columnN(m)) * m.dir > 40;
  for (let i = 0; i < 200 * 60 && !short(); i++) loiter(v3(-330, 330, RUN_H + 6));
  const md = m.dir;
  let dir = -md;
  const entry = md > 0 ? M2.zoneSouth : M2.zoneNorth;
  const start = entry - dir * 60;
  expect(p.flyTo(v3(wide(start - dir * 25), start - dir * 25, RUN_H + 3), 6, 60)).toBe(true);
  for (let i = 0; i < 90 * 60 && (entry - columnN(m)) * md > 10; i++) loiter(v3(wide(start - dir * 25), start - dir * 25, RUN_H + 3));
  expect(p.flyTo(v3(wide(start), start, RUN_H + 3), 8, 30)).toBe(true);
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
  for (let i = 0; i < 1 * 60; i++) along(wide, dir, false);
  expect(m.brokenCount).toBe(0);

  // Recover and strike: until the formation breaks.
  let readyAt = NaN;
  let possibleAt = NaN;
  // The wasted pass is over once the Wing has left the leader's wing (to come round, or to go home).
  let passOver = false;
  const watch = () => {
    if (m.allies.some((a) => a.state !== AllyState.Follow)) passOver = true;
    if (!passOver) return;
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
      loiter(v3(lineE(columnN(m)) - 20, columnN(m), RUN_H + 3));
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
        loiter(v3(lineE(columnN(m)) - 20, columnN(m), RUN_H + 3));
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
      loiter(v3(lineE(columnN(m)) - 20, columnN(m), RUN_H + 3));
      watch();
    }
    // A run along the column from the side of it the gull is on: turn in behind it (or ahead of it) and come along it.
    const c = columnN(m);
    dir = g.pos.n > c ? -1 : 1;
    const startN = c - dir * 35;
    p.flyTo(v3(lineE(startN - dir * 20), startN - dir * 20, RUN_H + 3), 10, 30, watch);
    p.flyTo(v3(lineE(startN), startN, RUN_H + 3), 8, 30, watch);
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
  it('after a wasted pass between the white lines, the Wing re-forms and the formation is broken within 15 s', () => {
    // On today's main this pilot took 54 s to have the Wing back, 71 s to a strike that could count and 80 s to the
    // formation broken (reports/agents/parade.md).
    const r = missThenStrike();
    expect(r.toPossible, r.log.join('\n')).toBeLessThan(10);
    expect(r.toBroken, r.log.join('\n')).toBeLessThan(15);
  }, 60_000);

  it('after the first signal from the roof the call carries; after a break the Wing goes home to reload', () => {
    const m = new Mission2(m1World(), 11).init();
    m.start();
    const g = m.gull;
    // From the church roof, before any signal: no.
    m.signal();
    expect(m.allies.every((a) => a.state === AllyState.Roost)).toBe(true);
    // From the roost: yes; and with the Wing up, another signal changes nothing.
    g.spawn(v3(m.roostPerch.pos.e, m.roostPerch.pos.n, m.roostPerch.pos.h + 0.35), Math.PI / 2);
    m.signal();
    expect(m.allies.every((a) => a.state === AllyState.Follow)).toBe(true);
    m.signal();
    expect(m.allies.every((a) => a.state === AllyState.Follow)).toBe(true);
    // A break in front of the stand: the Wing circles and goes home.
    m.setParade(M2.stand.n + 4, -1);
    for (let i = 0; i < 4; i++) {
      const s = m.marchers[i * 3]!;
      m.spawnPoop(v3(s.pos.e, s.pos.n, s.pos.h + 2.4), v3(0, 0, -1), true);
      for (let k = 0; k < 6; k++) m.step(1 / 60, NO_CONTROLS);
    }
    expect(m.brokenCount).toBe(1);
    g.poop(m);
    for (let i = 0; i < 40 * 60 && !m.allies.every((a) => a.isReady()); i++) m.step(1 / 60, NO_CONTROLS);
    expect(m.allies.every((a) => a.isReady())).toBe(true);
    // Called from the Dorothy May, far from the roof: they come.
    g.spawn(v3(M2.dorothy.e, M2.dorothy.n, m.world.waterLevel + 4), 0);
    g.setMode(Mode.Air);
    m.signal();
    expect(m.allies.every((a) => a.state === AllyState.Follow)).toBe(true);
    for (let i = 0; i < 8 * 60; i++) m.step(1 / 60, { ...NO_CONTROLS, forward: true });
    for (const a of m.allies) expect(Math.hypot(a.pos.e - a.slotPosition(g).e, a.pos.n - a.slotPosition(g).n)).toBeLessThan(2);
  });
});
