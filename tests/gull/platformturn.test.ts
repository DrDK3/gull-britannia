/**
 * A platform that turns as well as moves (world.ts `turnPlatform`, File 6's S-197 following the river round): a long
 * raft on the stand-in river, swinging round a quarter turn while it goes. The gull standing on it goes round with it
 * and keeps its place on the deck and its heading to the deck; a perch on it goes round too; and one that only moves is
 * carried exactly as before.
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS, RADIUS } from '../../src/gull/game/gull';
import { Mission } from '../../src/gull/game/mission';
import { v3, type Platform, type Solid, type BoxSolid } from '../../src/gull/game/world';
import { testWorld } from './helpers';

const DT = 1 / 60;
const DECK = 1.5;
/** A quarter turn over this long (s), at this pace along (m/s). */
const TURN_TIME = 10;
const SPEED = 1.0;

class SwingMission extends Mission {
  raft!: Platform;
  deck!: BoxSolid;
  yaw = 0;
  protected setup(): void {
    this.id = 'swing';
    this.deck = this.box(15, -20, 0, 2, 8, -0.5, DECK, 'deck') as BoxSolid;
    const hut = this.box(15, -26, 0, 1, 1, DECK, DECK + 2, 'hut');
    this.raft = this.world.addPlatform('raft', [this.deck, hut as Solid]);
    this.addPerch('hut', v3(15, -26, DECK + 2), 'The hut');
    // The gull stands 5 m ahead of the deck's middle (north), facing along the deck.
    this.spawnGull(v3(15, -15, DECK + RADIUS + 0.02), 0);
  }
  protected override movePlatforms(dt: number): void {
    if (this.elapsed > TURN_TIME) return;
    const d = (Math.PI / 2 / TURN_TIME) * dt;
    const about = { e: this.deck.e, n: this.deck.n };
    this.world.turnPlatform(this.raft, about, d);
    this.yaw += d;
    // And along its new heading.
    this.world.movePlatform(this.raft, v3(Math.sin(this.yaw) * SPEED * dt, Math.cos(this.yaw) * SPEED * dt, 0), dt);
  }
}

function swing(): SwingMission {
  const m = new SwingMission(testWorld()).init();
  m.start();
  return m;
}

function run(m: Mission, seconds: number): void {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, { ...NO_CONTROLS });
    m.takeEvents();
  }
}

describe('a platform that turns', () => {
  it('turns its solids about a point: a box turns with it', () => {
    const m = swing();
    run(m, TURN_TIME + 0.5);
    // A quarter turn clockwise: the deck, long north-south, is now long east-west (its yaw a quarter turn back).
    expect(m.deck.yaw).toBeCloseTo(-Math.PI / 2, 2);
    expect(m.yaw).toBeCloseTo(Math.PI / 2, 2);
  });

  it('carries the gull round: the same place on the deck, the same heading to it, still standing', () => {
    const m = swing();
    const g = m.gull;
    run(m, 0.5);
    expect(g.mode).toBe(Mode.Ground);
    const off0 = { e: g.pos.e - m.deck.e, n: g.pos.n - m.deck.n };
    const yaw0 = g.yaw - m.yaw;
    run(m, TURN_TIME);
    expect(g.mode).toBe(Mode.Ground);
    expect(g.riding).toBe(m.raft);
    // Its offset from the deck's middle, turned back by the deck's turn, is where it was.
    const off = { e: g.pos.e - m.deck.e, n: g.pos.n - m.deck.n };
    const c = Math.cos(-m.yaw);
    const s = Math.sin(-m.yaw);
    const back = { e: off.e * c + off.n * s, n: -off.e * s + off.n * c };
    expect(back.e).toBeCloseTo(off0.e, 0);
    expect(back.n).toBeCloseTo(off0.n, 0);
    expect(Math.abs(Math.atan2(Math.sin(g.yaw - m.yaw - yaw0), Math.cos(g.yaw - m.yaw - yaw0)))).toBeLessThan(0.05);
    // And it is still on the deck, at the deck's height.
    expect(Math.abs(g.pos.h - (DECK + RADIUS))).toBeLessThan(0.1);
  });

  it('takes a perch on it round as well', () => {
    const m = swing();
    const hut = m.perches.find((p) => p.id === 'hut')!;
    run(m, TURN_TIME + 0.2);
    const hs = m.raft.solids[1]!;
    expect(Math.hypot(hut.pos.e - hs.e, hut.pos.n - hs.n)).toBeLessThan(0.3);
  });

  it('a platform that only moves is carried exactly as before (no turn this step)', () => {
    const w = testWorld();
    const s = { kind: 'box', e: 0, n: 0, yaw: 0, hx: 1, hy: 1, h0: 0, h1: 1 } as const;
    const p = w.addPlatform('p', [{ ...s }]);
    w.movePlatform(p, v3(1, 2, 0), DT);
    expect(w.platformMoved(p)).toBe(true);
    expect(p.turn).toBeUndefined();
    const q = w.carried(p, v3(5, 5, 1));
    expect(q).toEqual(v3(6, 7, 1));
    w.tick(DT);
    expect(w.platformMoved(p)).toBe(false);
  });
});
