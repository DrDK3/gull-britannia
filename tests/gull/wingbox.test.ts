/**
 * File 2: the Wing's box on the ground (M2-1). Mission2.wingPrediction says where each of the Wing's drops would land
 * if the leader released now; the drops, released for real by the pilot, land there.
 */
import { describe, expect, it } from 'vitest';
import { Mode } from '../../src/gull/game/gull';
import { M2, Mission2, paradeE, type WingMark } from '../../src/gull/game/m2';
import { AllyState } from '../../src/gull/game/parade';
import { v3, type V3 } from '../../src/gull/game/world';
import { m1World } from './m1world';
import { Pilot } from './pilot';

const RUN_H = 3.5 + 14;

/** Signal from the roost, then fly along the Embankment road at the run height towards `toN`, `aside` m east of it. */
function airborne(seed: number, parade: { n: number; dir: 1 | -1 }, fromN: number, toN: number, aside: number) {
  const m = new Mission2(m1World(), seed).init();
  m.start();
  const p = new Pilot(m);
  expect(p.takeOff()).toBe(true);
  expect(p.landOn(m.roostPerch)).toBe(true);
  // handoff: (parade2) the file starts on the station roof now: face up the river on the roost, as the gull used to
  // land there from St Saviour's, so that the run starts as it did.
  for (let i = 0; i < 90; i++) {
    p.look(0.5, 0);
    p.step();
  }
  m.signal();
  expect(m.allies.every((a) => a.state === AllyState.Follow)).toBe(true);
  expect(p.takeOff()).toBe(true);
  const lineAt = (n: number) => paradeE(n) + aside;
  const dir = Math.sign(toN - fromN);
  expect(p.flyTo(v3(lineAt(fromN - dir * 40), fromN - dir * 40, RUN_H + 3), 8, 60)).toBe(true);
  expect(p.flyTo(v3(lineAt(fromN), fromN, RUN_H), 6, 60)).toBe(true);
  m.setParade(parade.n, parade.dir);
  const along = () => {
    const g = m.gull;
    const mark = m.dropPrediction();
    const ref = mark && !mark.onTarget ? mark.point : g.pos;
    const off = lineAt(ref.n) - ref.e + (lineAt(g.pos.n + dir * 25) - lineAt(g.pos.n));
    p.look(Math.atan2(off, dir * 25), Math.max(-0.35, Math.min(0.35, (RUN_H - g.pos.h) * 0.08)));
    p.step({ forward: g.airSpeed < 12, flap: RUN_H - g.pos.h > 1.5 });
  };
  return { m, p, along, dir };
}

/** Release now (as the poop button does), then let everything land: where each drop of the Wing's came down. */
function releaseAndWatch(m: Mission2, p: Pilot, along: () => void): { splats: V3[]; flockHits: number } {
  m.takeEvents();
  const hits0 = m.stats.flockHits;
  m.gull.poop(m);
  for (let i = 0; i < 4 * 60; i++) along();
  const splats = m.takeEvents().flatMap((e) => (e.type === 'splat' ? [e.at] : []));
  void p;
  return { splats, flockHits: m.stats.flockHits - hits0 };
}

const nearest = (at: V3, all: V3[]) => Math.min(...all.map((s) => Math.hypot(s.e - at.e, s.n - at.n)));

describe('File 2: the Wing’s box', () => {
  it('is eight marks, two to each wingman, laid as a box about the leader’s own mark', () => {
    // handoff: (solids) 2 m west of the column's line, not 6: the banner masts' arms over the road are solid now, and
    // from 6 m out the Wing's right-hand file passed under the arm of the mast at n 316 and one drop came down on it.
    const { m, along } = airborne(11, { n: 270, dir: 1 }, 330, 300, -2);
    for (let i = 0; i < 60; i++) along();
    const marks = m.wingPrediction();
    expect(marks.length).toBe(8);
    const lead = m.dropPrediction()!;
    // Across: half the marks a file to the left of the leader's track, half a file to the right.
    const g = m.gull;
    const f = Math.hypot(g.vel.e, g.vel.n);
    const fe = g.vel.e / f;
    const fn = g.vel.n / f;
    const rel = marks.map((k) => ({ x: (k.point.e - lead.point.e) * fn - (k.point.n - lead.point.n) * fe, y: (k.point.e - lead.point.e) * fe + (k.point.n - lead.point.n) * fn }));
    expect(rel.filter((r) => Math.abs(r.x + 1.6) < 0.5).length).toBe(4);
    expect(rel.filter((r) => Math.abs(r.x - 1.6) < 0.5).length).toBe(4);
    // Along: a rank short of the leader's mark, level, and two beyond (on each side). The box is laid on the column,
    // which is marching towards the leader here: over the ground it is shorter by the ratio of ground speed to closing
    // speed.
    const closing = f + M2.speed;
    const ys = rel.map((r) => r.y).sort((a, b) => a - b);
    // (The whole box lies about half a metre short of the leader's mark: 0.495 m on the old line due north, 0.501 m on
    // the road's own, where the gull makes 10.0 m/s over the ground against 10.2.)
    for (const [i, want] of [-1.8, -1.8, 0, 0, 1.8, 1.8, 3.6, 3.6].entries()) expect(Math.abs(ys[i]! - (want * f) / closing)).toBeLessThan(0.6);
    // Nothing shown when the Wing is not out, or the leader has nothing to drop.
    g.payload = 0;
    expect(m.wingPrediction().length).toBe(0);
  });

  it('the drops land where the marks are, on the open road', () => {
    for (const seed of [11, 5]) {
      // The column is far off at the south end; fly over the empty road in front of the stand.
      const { m, p, along } = airborne(seed, { n: 262, dir: 1 }, 345, 300, 0);
      for (let i = 0; i < 40; i++) along();
      const marks: WingMark[] = m.wingPrediction();
      expect(marks.length).toBe(8);
      expect(marks.every((k) => !k.onTarget)).toBe(true);
      const { splats } = releaseAndWatch(m, p, along);
      // Every mark has a splat on it, within the scatter of a wingman's drop (about 0.2 m) and a little more.
      for (const k of marks) expect(nearest(k.point, splats)).toBeLessThan(0.4);
    }
  });

  it('marks on the column say which drops will hit a man: about as many hit', () => {
    let predicted = 0;
    let hit = 0;
    for (const seed of [11, 5, 7]) {
      // Head-on along the centre file, released when the leader's own mark is on the column.
      const { m, p, along } = airborne(seed, { n: 300, dir: -1 }, 330, 300, 0);
      let marks: WingMark[] = [];
      for (let i = 0; i < 20 * 60; i++) {
        along();
        const lead = m.dropPrediction();
        if (lead?.onTarget && m.gull.mode === Mode.Air) {
          marks = m.wingPrediction();
          break;
        }
      }
      expect(marks.length).toBe(8);
      const r = releaseAndWatch(m, p, along);
      predicted += marks.filter((k) => k.onTarget).length;
      hit += r.flockHits;
    }
    expect(predicted).toBeGreaterThanOrEqual(6);
    expect(Math.abs(hit - predicted)).toBeLessThanOrEqual(2);
  });
});
