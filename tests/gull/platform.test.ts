/**
 * Something that moves and can be stood on (world.ts Platform, File 5's ferry and later the finale's): a raft on the
 * stand-in river, moving north at a ferry's pace. The gull rides it standing and walking, lands on it and takes off
 * from it as from a roof; perches, drop points and things set down on it go with it; a man aboard is carried; and the
 * drop marker shows where a drop will land on it.
 */
import { describe, expect, it } from 'vitest';
import { Guard } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS, RADIUS, type GullControls } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { Mission, type MissionEvent } from '../../src/gull/game/mission';
import { v3, type Platform, type Solid, type V3 } from '../../src/gull/game/world';
import { testWorld } from './helpers';

const DT = 1 / 60;
/** The raft: 12 m by 6 m over the river (bed −4, water 0.5), its deck 1.5 m up, a box on it 2 m higher. */
const DECK = 1.5;
const SPEED = 1.2;

class RaftMission extends Mission {
  raft!: Platform;
  deck!: Solid;
  moving = true;
  protected setup(): void {
    this.id = 'raft';
    this.deck = this.box(15, -20, 0, 3, 6, -0.5, DECK, 'deck');
    const hut = this.box(15, -24, 0, 1, 1, DECK, DECK + 2, 'hut');
    this.raft = this.world.addPlatform('raft', [this.deck, hut]);
    this.addPerch('hut', v3(15, -24, DECK + 2), 'The hut');
    this.addDrop('mark', v3(15, -16, DECK + 0.05), 'the mark', ['wheel'], 'nest', 1.2);
    this.spawnGull(v3(15, -18, DECK + RADIUS + 0.02), 0);
  }
  protected override movePlatforms(dt: number): void {
    if (this.moving) this.world.movePlatform(this.raft, v3(0, SPEED * dt, 0), dt);
  }
}

function raft(): RaftMission {
  const m = new RaftMission(testWorld()).init();
  m.start();
  return m;
}

function run(m: Mission, seconds: number, c: Partial<GullControls> = {}, until?: () => boolean, poop = false): MissionEvent[] {
  const out: MissionEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c }, poop && i === 0);
    out.push(...m.takeEvents());
    if (until?.()) break;
  }
  return out;
}

/** Where a point is on the raft (its offset from the deck's middle). */
const onRaft = (m: RaftMission, p: V3) => ({ e: p.e - m.deck.e, n: p.n - (m.deck as { n: number }).n });

describe('a platform', () => {
  it('moves its solids, and says how far and how fast it moved in each step', () => {
    const m = raft();
    run(m, 1);
    expect(m.deck.n).toBeCloseTo(-20 + SPEED, 1);
    expect(m.raft.delta.n).toBeCloseTo(SPEED * DT, 6);
    expect(m.raft.vel.n).toBeCloseTo(SPEED, 6);
    m.moving = false;
    run(m, DT);
    expect(m.raft.delta.n).toBe(0);
    expect(m.raft.vel.n).toBe(0);
  });

  it('carries a gull standing on it, which stays where it stood on the deck', () => {
    const m = raft();
    run(m, 0.5);
    const before = onRaft(m, m.gull.pos);
    expect(m.gull.riding).toBe(m.raft);
    run(m, 10);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.gull.pos.n).toBeGreaterThan(-18 + SPEED * 9.5);
    const after = onRaft(m, m.gull.pos);
    expect(Math.hypot(after.e - before.e, after.n - before.n)).toBeLessThan(0.05);
    expect(m.gull.pos.h - RADIUS).toBeCloseTo(DECK, 1);
  });

  it('lets the gull walk about on it at its own pace, relative to the deck', () => {
    const m = raft();
    run(m, 0.5);
    const a = onRaft(m, m.gull.pos);
    // Facing north (with the raft), walk for a second: the gull covers its walk on the deck, the raft its own way.
    run(m, 1, { forward: true });
    const b = onRaft(m, m.gull.pos);
    expect(b.n - a.n).toBeGreaterThan(1.5);
    expect(b.n - a.n).toBeLessThan(2.6);
  });

  it('carries perches, drop points and anything set down on it', () => {
    const m = raft();
    const perch0 = { ...m.perches[0]!.pos };
    const drop0 = { ...m.drops[0]!.pos };
    const wheel = m.addItem('wheel', v3(13, -17, DECK + 0.02));
    run(m, 0.2);
    // Set something down from the beak, too: the gull walks off and it stays on the deck.
    m.beak = undefined;
    const crust = m.addItem('crust', v3(17, -15, DECK + 0.02));
    crust.drop();
    run(m, 5);
    expect(m.perches[0]!.pos.n - perch0.n).toBeCloseTo(SPEED * 5.2, 1);
    expect(m.drops[0]!.pos.n - drop0.n).toBeCloseTo(SPEED * 5.2, 1);
    expect(wheel.state).toBe(ItemState.Placed);
    expect(wheel.pos.n).toBeCloseTo(-17 + SPEED * 5.2, 1);
    expect(crust.state).toBe(ItemState.Loose);
    expect(crust.onWater).toBe(false);
    expect(crust.pos.h).toBeGreaterThan(DECK - 0.1);
    expect(crust.pos.n).toBeCloseTo(-15 + SPEED * 5, 0);
  });

  it('takes off as from a roof', () => {
    const m = raft();
    run(m, 0.5);
    run(m, 1.5, { flap: true });
    expect(m.gull.mode).toBe(Mode.Air);
    expect(m.gull.riding).toBeUndefined();
    expect(m.gull.pos.h).toBeGreaterThan(DECK + 1.5);
  });

  it('is landed on as a roof is, perch or no perch, while it moves', () => {
    const m = raft();
    // Off and away to the south, then back with the landing assist on the hut.
    m.gull.spawn(v3(15, -50, DECK + 8), 0, -0.1);
    m.gull.takeOff();
    const hut = m.perches[0]!;
    let perched = false;
    for (let i = 0; i < 20 * 60 && !perched; i++) {
      const g = m.gull;
      const to = v3(hut.pos.e - g.pos.e, hut.pos.n - g.pos.n, hut.pos.h - g.pos.h);
      g.yaw = Math.atan2(to.e, to.n);
      g.pitch = Math.atan2(to.h, Math.hypot(to.e, to.n));
      const near = Math.hypot(to.e, to.n) < 14;
      m.step(DT, { ...NO_CONTROLS, forward: !near && g.airSpeed < 11, land: near });
      m.takeEvents();
      perched = g.mode === Mode.Ground && g.perch === hut;
    }
    expect(perched).toBe(true);
    expect(Math.hypot(m.gull.pos.e - hut.pos.e, m.gull.pos.n - hut.pos.n)).toBeLessThan(0.4);
    // And then rides it.
    const n0 = m.gull.pos.n;
    run(m, 3);
    expect(m.gull.pos.n - n0).toBeCloseTo(SPEED * 3, 1);
    expect(m.gull.perch).toBe(hut);
  });

  it('marks a drop where it will land on the moving deck, and the drop lands there', () => {
    const m = raft();
    // Hanging still in the air (braking, no wind) 12 m above the raft's stern: the deck slides north under the drop.
    m.gull.spawn(v3(15, -15, DECK + 12), Math.PI, 0);
    m.gull.takeOff();
    // (1.5 s: since December 2026 a take-off is a leap and a second of beats before it can brake.)
    run(m, 1.5, { back: true });
    const pred = m.dropPrediction();
    expect(pred).toBeDefined();
    expect(pred!.point.h).toBeCloseTo(DECK, 0);
    // The marker sits on the deck spot that will be under the drop, not on the spot under the gull now.
    const spot = onRaft(m, pred!.point);
    const under = onRaft(m, m.gull.pos);
    let splat: Extract<MissionEvent, { type: 'splat' }> | undefined;
    for (let i = 0; i < 4 * 60 && !splat; i++) {
      m.step(DT, { ...NO_CONTROLS, back: true }, i === 0);
      splat = m.takeEvents().find((e) => e.type === 'splat') as typeof splat;
    }
    expect(splat).toBeDefined();
    // Where on the deck it landed, at the moment it landed: where the marker said, well aft of the spot under the gull.
    const landed = onRaft(m, splat!.at);
    expect(Math.hypot(landed.e - spot.e, landed.n - spot.n)).toBeLessThan(0.6);
    expect(under.n - landed.n).toBeGreaterThan(0.8);
  });

  it('carries a man aboard with his round, his errand and his search', () => {
    const m = raft();
    const g = new Guard('mate', 'The mate', m, m.rng);
    g.routine = [
      { e: 14, n: -22, wait: 3 },
      { e: 16, n: -18, wait: 3 },
    ];
    g.distractions['tea'] = [{ e: 15, n: -21 }];
    g.groundOverride = () => m.deck.h1;
    m.addGuard(g);
    const d = v3(0.5, 2, 0);
    g.carry(d);
    expect(g.pos.n).toBeCloseTo(-20, 6);
    expect(g.routine[1]!.n).toBeCloseTo(-16, 6);
    expect(g.distractions['tea']![0]!.n).toBeCloseTo(-19, 6);
    expect(g.area.eMin).toBe(-1e4 + 0.5);
  });

  it('leaves a world without platforms exactly as it was', () => {
    const w = testWorld();
    expect(w.platforms.length).toBe(0);
    expect(w.platformAt(0, 0, 2)).toBeUndefined();
    const a = v3(-20, 0, 10);
    const b = v3(-20, 0, -10);
    expect(w.raycast(a, b, 2)).toEqual(w.raycast(a, b));
  });
});
