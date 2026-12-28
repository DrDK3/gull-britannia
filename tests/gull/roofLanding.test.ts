/**
 * (O-125) The owner, 28 December 2026: "In 'Chip off the old block', I land on the roof and walk to the target, but it
 * doesn't recognise I'm there". File 1's order "Land on the station roof" was done only by the assist's glide onto the
 * marked spot itself: a gull set down elsewhere on the roof (the prompt says "look at the roof", and the roof is 20 m
 * long), or one that flew down beside the marker, was on its feet with no perch, and walking to the marker told nobody.
 *
 * Now: on its feet anywhere on the station's roof is landed (Mission1.onStationRoof), and in every file a gull that
 * walks onto a perch, or comes down beside one by any way, is on it and the mission is told (Gull.groundStep, land).
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS, WALK_ON_M, type GullControls } from '../../src/gull/game/gull';
import { M1, Mission1, STATION_ROOF } from '../../src/gull/game/m1';
import type { MissionEvent } from '../../src/gull/game/mission';
import { dist, v3, type V3, type World } from '../../src/gull/game/world';
import { m1World } from './m1world';
import { realTown } from './realtown';

const DT = 1 / 60;

/** File 1 in its lessons, off the nest and in the air: "Land on the station roof" is the order. */
function airborne(world: World): { m: Mission1; ev: MissionEvent[]; step: (n: number, c?: Partial<GullControls>) => void } {
  const m = new Mission1(world, 7).init();
  m.start();
  const ev: MissionEvent[] = [];
  const step = (n: number, c: Partial<GullControls> = {}): void => {
    for (let i = 0; i < n; i++) {
      m.step(DT, { ...NO_CONTROLS, ...c });
      ev.push(...m.takeEvents());
    }
  };
  step(30);
  for (let i = 0; i < 600 && m.objectiveState('perch') !== 'active'; i++) step(1, { flap: true, forward: true });
  expect(m.objectiveState('perch')).toBe('active');
  return { m, ev, step };
}

/**
 * Come down as a player does who is not looking at the marker: in the air just over a point, the view turned to `yaw`
 * and a little down, {land} held until it is on its feet. (With the marker in view {land} glides onto the marked spot,
 * which always counted; steady flight holds its height with no key held.) Answers where it stood the gull.
 */
function comeDown(m: Mission1, step: (n: number, c?: Partial<GullControls>) => void, at: { e: number; n: number }, yaw: number, over = 0.9): V3 {
  const top = m.world.footAt(at.e, at.n);
  m.gull.spawn(v3(at.e, at.n, top + over), yaw, -0.5);
  m.gull.setMode(Mode.Air);
  m.gull.launched = true;
  m.gull.airSpeed = 0.5;
  m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 };
  m.gull.vel = { e: 0, n: 0, h: 0 };
  for (let i = 0; i < 400 && m.gull.mode !== Mode.Ground; i++) step(1, { land: true });
  expect(m.gull.mode).toBe(Mode.Ground);
  return { ...m.gull.pos };
}

const perchedToasts = (ev: MissionEvent[]): string[] => ev.filter((e) => e.type === 'toast' && e.text.startsWith('Perched:')).map((e) => (e as { text: string }).text);
const said = (ev: MissionEvent[], start: string): boolean => ev.some((e) => e.type === 'radio' && e.text.startsWith(start));

describe('File 1: landed on the station roof, wherever on it (O-125)', () => {
  // The real roof: the flat's south end (8 m from the marker), a ventilator's top, the slope, the canopy over the pavement.
  const places: [string, { e: number; n: number }][] = [
    ['the flat, south end', { e: -276, n: 366 }],
    ['a ventilator on the flat, north of the marker', { e: -276, n: 374 }],
    ['the east slope', { e: -273.6, n: 370 }],
    ['the canopy', { e: -281.4, n: 372 }],
  ];
  for (const [name, at] of places) {
    it(`on the real town: ${name}`, () => {
      const { m, ev, step } = airborne(realTown());
      // The view along the building, away from the marker (south of it looking south, north of it looking north): not
      // out over the eaves, where the look rests on the road or the river and the assist takes the gull down there.
      const stood = comeDown(m, step, at, at.n >= M1.stationRoof.n ? 0 : Math.PI);
      // Well away from the marked spot: this is no landing "beside the perch", and the gull is on no perch.
      expect(dist(stood, m.stationPerch.pos)).toBeGreaterThan(2.5);
      expect(m.gull.perch).toBeUndefined();
      step(60);
      expect(m.gull.mode).toBe(Mode.Ground);
      expect(m.objectiveState('perch')).toBe('done');
      expect(m.inLessons()).toBe(false);
      // Mother's line waits its turn behind what she was saying (Mission.say), and is said.
      for (let i = 0; i < 1500 && !said(ev, 'Good landing.'); i++) step(1);
      expect(said(ev, 'Good landing.')).toBe(true);
      expect(m.stationPerch.highlight).toBe(false);
    });
  }

  it('the owner’s own road: down on the roof away from the marker, then a walk to it', () => {
    const { m, ev, step } = airborne(m1World());
    const at = { e: M1.stationRoof.e + 1, n: M1.stationRoof.n - 5.5 };
    const stood = comeDown(m, step, at, Math.PI);
    expect(dist(stood, m.stationPerch.pos)).toBeGreaterThan(4);
    step(60);
    // Recognised on landing: the order is ticked before a step is taken.
    expect(m.objectiveState('perch')).toBe('done');
    // And the walk to the marked spot puts the gull on the perch itself, said once.
    const toMarker = Math.atan2(M1.stationRoof.e - m.gull.pos.e, M1.stationRoof.n - m.gull.pos.n);
    m.gull.yaw = toMarker;
    for (let i = 0; i < 600 && !m.gull.perch; i++) step(1, { forward: true });
    expect(m.gull.perch).toBe(m.stationPerch);
    expect(dist(m.gull.pos, m.stationPerch.pos)).toBeLessThan(WALK_ON_M + 0.35);
    step(120);
    expect(perchedToasts(ev)).toEqual([`Perched: ${m.stationPerch.name}`]);
  });

  it('not the pavement beside the station, and not a roof across the road', () => {
    const { m, step } = airborne(realTown());
    // The Embankment's pavement west of the canopy.
    comeDown(m, step, { e: -285.5, n: 372 }, -Math.PI / 2);
    step(120);
    expect(m.onStationRoof()).toBe(false);
    expect(m.objectiveState('perch')).toBe('active');
    // The quay east of the building, by the river.
    comeDown(m, step, { e: -270, n: 373 }, Math.PI);
    step(120);
    expect(m.onStationRoof()).toBe(false);
    expect(m.objectiveState('perch')).toBe('active');
    expect(m.inLessons()).toBe(true);
  });

  it('a bounce off the slates is not a landing: it must be on its feet a moment', () => {
    const { m } = airborne(m1World());
    const g = m.gull;
    g.spawn(v3(M1.stationRoof.e + 2, M1.stationRoof.n - 6, m.stationPerch.pos.h + 0.31), 0, 0);
    g.setMode(Mode.Ground);
    expect(g.timeInMode).toBeLessThan(STATION_ROOF.settled);
    expect(m.onStationRoof()).toBe(false);
  });
});

describe('a gull that walks onto a perch, or comes down beside it, is on it (O-125)', () => {
  function quiet(): { m: Mission1; ev: MissionEvent[]; step: (n: number, c?: Partial<GullControls>) => void } {
    const m = new Mission1(m1World(), 7).init();
    m.start();
    m.skipTutorial();
    m.lessonsSkipped = true;
    const ev: MissionEvent[] = [];
    const step = (n: number, c: Partial<GullControls> = {}): void => {
      for (let i = 0; i < n; i++) {
        m.step(DT, { ...NO_CONTROLS, ...c });
        ev.push(...m.takeEvents());
      }
    };
    return { m, ev, step };
  }

  it('walking on: on it inside WALK_ON_M, told once, and off it again beyond the perch’s reach', () => {
    const { m, ev, step } = quiet();
    const p = m.stationPerch;
    const stood = comeDown(m, step, { e: p.pos.e, n: p.pos.n - 4 }, Math.PI, 0.5);
    expect(dist(stood, p.pos)).toBeGreaterThan(3);
    step(30);
    expect(m.gull.perch).toBeUndefined();
    expect(perchedToasts(ev)).toEqual([]);
    m.gull.yaw = 0; // north, to the perch and on past it
    let onAt = -1;
    let offAt = -1;
    for (let i = 0; i < 900; i++) {
      step(1, { forward: true });
      const d = dist(m.gull.pos, p.pos);
      if (onAt < 0 && m.gull.perch === p) onAt = d;
      if (onAt >= 0 && offAt < 0 && !m.gull.perch) offAt = d;
      if (offAt >= 0 && m.gull.pos.n > p.pos.n + 3) break;
    }
    expect(onAt).toBeGreaterThan(0.5);
    expect(onAt).toBeLessThan(WALK_ON_M);
    expect(offAt).toBeGreaterThan(1.5);
    // Told once on the way through, not at every step inside the reach, nor again on the way out.
    expect(perchedToasts(ev)).toEqual([`Perched: ${p.name}`]);
    expect(m.gull.perch).toBeUndefined();
  });

  it('down beside it by any way but the glide (Gull.land): on it, and told', () => {
    const { m, ev, step } = quiet();
    const p = m.stationPerch;
    // In the air a hand's breadth over the roof, a metre from the marked spot, and down: no glide has been made.
    m.gull.spawn(v3(p.pos.e + 0.9, p.pos.n + 0.4, p.pos.h + 0.33), 0, 0);
    m.gull.setMode(Mode.Air);
    m.gull.land(false, m);
    expect(m.gull.perch).toBe(p);
    step(30);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.gull.perch).toBe(p);
    expect(perchedToasts(ev)).toEqual([`Perched: ${p.name}`]);
  });

  it('the glide onto a perch still tells the mission once, not twice', () => {
    const { m, ev, step } = quiet();
    const p = m.stationPerch;
    const from = v3(p.pos.e, p.pos.n - 9, p.pos.h + 3);
    m.gull.spawn(from, 0, Math.atan2(p.pos.h - from.h, 9));
    m.gull.setMode(Mode.Air);
    m.gull.launched = true;
    m.gull.airSpeed = 7;
    m.gull.flyDir = { e: 0, n: 1, h: 0 };
    m.gull.vel = { e: 0, n: 7, h: 0 };
    for (let i = 0; i < 400 && m.gull.mode !== Mode.Ground; i++) step(1, { land: true });
    step(60);
    expect(m.gull.perch).toBe(p);
    expect(perchedToasts(ev)).toEqual([`Perched: ${p.name}`]);
  });
});
