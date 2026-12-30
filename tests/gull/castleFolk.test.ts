/**
 * (castlefolk, O-96) The people at Dartmouth Castle in free flight, on the real, baked town (src/gull/game/castleFolk.ts):
 * nobody is a statue, nobody stands in a gull's way, nobody goes through a wall, the gun or another man, their feet are
 * on what is drawn, a gull is looked at and shooed and no more than that, and free flight is otherwise as it was: the
 * survey's station in the battery, the find, no guard, no alert.
 */
import { describe, expect, it } from 'vitest';
import { CASTLE, CastleFolk, ROUNDS, canStand, inTheWay } from '../../src/gull/game/castleFolk';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import type { Npc } from '../../src/gull/game/mission';
import { createMission } from '../../src/gull/game/operations';
import { PASSAGES, STAIR, passageAt, passageUI } from '../../src/gull/game/passages';
import { v3, wrapAngle } from '../../src/gull/game/world';
import { DT } from './pilot';
import { realTown } from './realtown';

const world = realTown();
const FAR = v3(0, 0, 60);
const INSIDE = ROUNDS.filter((r) => r.frame === 'battery' && r.h === PASSAGES.floor).map((r) => r.id);
const flat = (a: { e: number; n: number }, b: { e: number; n: number }) => Math.hypot(a.e - b.e, a.n - b.n);

/** Runs the castle alone for `s` seconds with the gull at `gull`, `see` called for each man each step. */
function run(seed: number, s: number, see: (n: Npc, t: number, was: { e: number; n: number; h: number; yaw: number }, c: CastleFolk) => void, gull: (t: number, c: CastleFolk) => ReturnType<typeof v3> = () => FAR, down = false): CastleFolk {
  const c = new CastleFolk(world, seed);
  for (let t = 0; t < s; t += DT) {
    const was = c.npcs.map((n) => ({ ...n.pos, yaw: n.yaw }));
    c.step(DT, gull(t, c), down);
    c.npcs.forEach((n, k) => see(n, t, was[k]!, c));
  }
  return c;
}

/** What every man must keep to, whatever the gull does. */
function lawful(n: Npc, t: number, was: { e: number; n: number; h: number; yaw: number }, c: CastleFolk): void {
  const at = `${n.id} at ${t.toFixed(2)}`;
  const d = flat(n.pos, was);
  // No jump, no spin, and a man who is walking is walking the way he faces.
  if (d > 1.6 * DT + 1e-4) throw new Error(`${at}: ${(d / DT).toFixed(2)} m/s`);
  if (Math.abs(wrapAngle(n.yaw - was.yaw)) > 5.1 * DT) throw new Error(`${at}: spins`);
  if (Math.abs(n.pos.h - was.h) > 0.04) throw new Error(`${at}: up or down ${(n.pos.h - was.h).toFixed(3)}`);
  if (INSIDE.includes(n.id)) {
    const [u, i] = passageUI(n.pos.e, n.pos.n);
    if (!canStand(u, i)) throw new Error(`${at}: in a wall or a thing at u ${u.toFixed(2)}, i ${i.toFixed(2)}`);
    if (!n.moving && inTheWay(u, i)) throw new Error(`${at}: stands in a way at u ${u.toFixed(2)}, i ${i.toFixed(2)}`);
  }
  for (const o of c.npcs) if (o !== n && Math.abs(o.pos.h - n.pos.h) < 1.5 && flat(o.pos, n.pos) < 0.5) throw new Error(`${at}: into ${o.id}, ${flat(o.pos, n.pos).toFixed(2)} m`);
}

describe('the castle’s people', () => {
  it('keeps three rounds or more in the passages, and none of their places is in a way or a wall', () => {
    expect(INSIDE.length).toBeGreaterThanOrEqual(3);
    expect(INSIDE.length).toBeLessThanOrEqual(5);
    for (const r of ROUNDS.filter((x) => INSIDE.includes(x.id))) {
      for (const s of r.stops) {
        const [u, i] = s.way[s.way.length - 1]!;
        expect(canStand(u, i), `${r.id} ${u}, ${i}`).toBe(true);
        expect(inTheWay(u, i), `${r.id} ${u}, ${i}`).toBe(false);
      }
    }
    // The ways themselves are ways: each doorway's middle, each gunport, the stair.
    for (const [u, i] of [[2.4, 5.5], [5.6, 5.5], [10.4, 5.5], [-2.2, 6.3], [2.4, 1], [6.4, 1], [10.4, 1], [6.4, 2], [13.7, 7.4], [13.7, 3]] as const) expect(inTheWay(u, i), `${u}, ${i}`).toBe(true);
  });

  it('moves every one of the passages’ people within any twenty seconds, on five seeds, and never through anything', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const last = new Map<string, { e: number; n: number; t: number }>();
      let longest = 0;
      run(seed, 240, (n, t, was, c) => {
        lawful(n, t, was, c);
        const l = last.get(n.id);
        if (!l || flat(l, n.pos) > 0.5) {
          if (l && INSIDE.includes(n.id)) longest = Math.max(longest, t - l.t);
          last.set(n.id, { e: n.pos.e, n: n.pos.n, t });
        } else if (INSIDE.includes(n.id)) expect(t - l.t, `${seed} ${n.id} at ${t.toFixed(1)}`).toBeLessThan(20);
      });
      expect(longest).toBeGreaterThan(3);
    }
  });

  it('has everybody go round: every place reached, and something done there; and none is ever wholly still', () => {
    const c0 = new CastleFolk(world, 1);
    const anims = new Map(c0.npcs.map((n) => [n.id, new Set<string>()]));
    const walked = new Map(c0.npcs.map((n) => [n.id, 0]));
    const stops = new Map(c0.npcs.map((n) => [n.id, new Set<number>()]));
    run(1, 240, (n, _t, was, c) => {
      anims.get(n.id)!.add(n.anim);
      walked.set(n.id, walked.get(n.id)! + flat(n.pos, was));
      const f = c.folk.find((x) => x.npc === n)!;
      if (f.state === 'stand') stops.get(n.id)!.add(f.k);
    });
    for (const r of ROUNDS) {
      expect(stops.get(r.id)!.size, r.id).toBe(r.stops.length);
      for (const s of r.stops) expect(anims.get(r.id)!.has(s.anim), `${r.id} ${s.anim}`).toBe(true);
      expect(walked.get(r.id)!, r.id).toBeGreaterThan(20);
    }
    // The clock their gestures run on always runs (it stood still: the statue).
    run(2, 60, (n) => expect(Number.isFinite(n.phase)).toBe(true));
    const c = new CastleFolk(world, 3);
    const before = c.npcs.map((n) => n.phase);
    for (let k = 0; k < 60; k++) c.step(DT, FAR, false);
    c.npcs.forEach((n, k) => expect(n.phase, n.id).toBeGreaterThan(before[k]! + 0.2));
  });

  it('keeps everybody’s feet on what is drawn', () => {
    run(1, 200, (n, t) => {
      if (INSIDE.includes(n.id)) return expect(n.pos.h).toBe(PASSAGES.floor);
      if (n.id === 'castle_sentry') {
        // On the battery's roof (over the vaults, which the grids do not hold), inside its parapet and clear of the stair.
        const [u, i] = passageUI(n.pos.e, n.pos.n);
        if (n.pos.h !== PASSAGES.top || u < 0.3 || u > STAIR.u0 - 0.5 || i < 1.2 || i > PASSAGES.BACK - 0.6) throw new Error(`the sentry at u ${u.toFixed(2)}, i ${i.toFixed(2)}`);
        return;
      }
      const q = 0.28;
      const f = [[0, 0], [q, 0], [-q, 0], [0, q], [0, -q]].map(([a, b]) => world.footAt(n.pos.e + a!, n.pos.n + b!));
      if (n.pos.h > Math.max(...f) + 0.12 || n.pos.h < Math.min(...f) - 0.12) throw new Error(`${n.id} at ${t.toFixed(1)}: feet ${n.pos.h.toFixed(2)} on ${f.map((x) => x.toFixed(2)).join(' ')} at ${n.pos.e.toFixed(1)}, ${n.pos.n.toFixed(1)}`);
    });
  });

  it('is looked at and shooed, a step back, when a gull comes to a man’s feet, and he goes back to his work', () => {
    const [ge, gn] = passageAt(6.4, 1.9);
    const gull = v3(ge, gn, PASSAGES.floor + 0.3);
    let shooed = 0;
    let looked = 0;
    let walked = 0;
    run(
      1,
      120,
      (n, t, was, c) => {
        lawful(n, t, was, c);
        if (n.id !== 'archivist') return;
        if (n.anim === 'shoo') shooed += DT;
        const b = Math.abs(wrapAngle(Math.atan2(gull.e - n.pos.e, gull.n - n.pos.n) - n.yaw - n.headYaw));
        if (b < 0.35) looked += DT;
        if (n.moving) walked += DT;
      },
      () => gull,
      true,
    );
    expect(shooed).toBeGreaterThan(2);
    expect(shooed).toBeLessThan(40);
    expect(looked).toBeGreaterThan(20);
    expect(walked).toBeGreaterThan(5);
  });

  it('keeps every man out of the way of a gull that stands in it: in each doorway, on each perch, on their own ways', () => {
    for (const [u, i] of [[2.4, 4.6], [5.6, 5.5], [10.4, 5.5], [10.4, 4.2], [-2.2, 6.3], [-2.2, 5.0], [6.4, 2.0], [2.4, 2.0], [10.4, 2.0], [4.0, 7.45], [8.7, 7.4], [13.2, 7.4]] as const) {
      const [e, n] = passageAt(u, i);
      const gull = v3(e, n, PASSAGES.floor + 0.3);
      run(2, 75, lawful, () => gull, true);
    }
    // And one that walks the length of the passage and back.
    run(3, 90, lawful, (t) => {
      const [e, n] = passageAt(4.8 + 7.4 * Math.sin(t * 0.25), 7.4);
      return v3(e, n, PASSAGES.floor + 0.3);
    }, true);
  });

  it('is the same castle for the same seed, and is in free flight only', () => {
    const a = run(7, 60, () => undefined);
    const b = run(7, 60, () => undefined);
    expect(a.npcs).toEqual(b.npcs);
    for (const id of ['m6', 'm8']) expect(createMission(id, world, 1).npcs.some((n) => ROUNDS.some((r) => r.id === n.id && r.id !== 'archivist')), id).toBe(false);
  });
});

describe('free flight with its people about', () => {
  it('has the archivist at the middle gunport first, the find, the survey’s station and no alert', () => {
    const m = new FreeFlight(world, 'calm').init();
    m.start();
    expect(m.guards.length).toBe(0);
    // handoff: (cove) Bayard's Cove has four of its own (cove.ts).
    expect(m.npcs.filter((n) => !n.id.startsWith('cove_')).length).toBe(ROUNDS.length);
    expect(m.npcs[0]!.id).toBe('archivist');
    const [e, n] = passageAt(6.4, 2.0);
    m.gull.spawn(v3(e, n, PASSAGES.floor), 0);
    m.gull.setMode(Mode.Ground);
    const heat = m.gull.mode;
    let said = 0;
    let fixed = false;
    let moved = 0;
    let was = { ...m.npcs[0]!.pos };
    for (let k = 0; k < 60 * 25; k++) {
      m.step(DT, NO_CONTROLS);
      moved += flat(was, m.npcs[0]!.pos);
      was = { ...m.npcs[0]!.pos };
      if (m.passagesFound) said++;
      if (m.survey.isFixed('old-battery')) fixed = true;
      for (const x of m.npcs) expect(x.speech, x.id).toBeUndefined();
    }
    expect(said).toBeGreaterThan(0);
    expect(m.takeFound()).toBe('m8');
    expect(fixed).toBe(true);
    expect(moved).toBeGreaterThan(1);
    // Nobody has pushed her: she stands where she stood.
    expect(m.gull.mode).toBe(heat);
    expect(Math.hypot(m.gull.pos.e - e, m.gull.pos.n - n)).toBeLessThan(0.3);
    expect(CASTLE.minds).toBeLessThan(CASTLE.seesIn);
  });
});
