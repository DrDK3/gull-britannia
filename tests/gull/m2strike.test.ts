/**
 * (W-3, the sixth review) File 2 teaches its strike.
 *
 * The review: the one prompt that named {poop} ("Fly along the column and {poop}: the Wing drops when you do.") came up
 * as the gull left the Wing's roof and was learnt by any drop anywhere; the literal stranger dropped there and then, or
 * never, held {land} at the strike's marker (the column's head) and came down among the men; and Mother's "how" counted
 * only passes in which the leader had dropped, so it never came. 4 of the review's 20 starts finished, none by a strike.
 *
 * Now the marker leads a run along the road (Mission2.runMarker), the screen names {poop} only when a drop let go a
 * reaction's time from now would break the formation (Mission2.strikeKey), the lesson is learnt by the strike alone, and
 * a pass over the column with nothing dropped is counted, so the help comes. Held here on the stand-in town; the whole
 * file on the real one is strangerFinishes2.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS, type GullControls } from '../../src/gull/game/gull';
import { HITS_TO_BREAK, M2, Mission2, RUN, STRIKE_HELP, paradeE } from '../../src/gull/game/m2';
import { toast } from '../../src/gull/game/story';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';
import { Stranger } from './stranger';

const DT = 1 / 60;

/** File 2 with the Wing signalled from its roof: the strike is the order. */
function signalled(seed = 11): Mission2 {
  const m = new Mission2(m1World(), seed).init();
  m.start();
  // The Adjutant scouted (the order before this one), and up to the roof.
  m.setObjective('scout', 'done');
  m.gull.spawn(v3(m.roostPerch.pos.e, m.roostPerch.pos.n, m.roostPerch.pos.h + 0.35), Math.PI / 2);
  m.signal();
  expect(m.objectiveState('strike')).toBe('active');
  return m;
}

/** The leader in the air over the road at `n`, flying `dir` (+1 north) at the run's speed. */
function overTheRoad(m: Mission2, n: number, dir: number, off = 0): void {
  const g = m.gull;
  g.spawn(v3(paradeE(n) + off, n, m.world.groundAt(paradeE(n), n) + RUN.h + 4), dir > 0 ? 0 : Math.PI);
  g.setMode(Mode.Air);
  g.launched = true;
  g.flyDir = g.lookDir();
  g.airSpeed = RUN.speed;
}

function step(m: Mission2, c: Partial<GullControls> = {}): void {
  m.step(DT, { ...NO_CONTROLS, ...c }, false);
}

/** The stranger, with its drop taken away: it reads and flies, and never presses {poop}. */
class Watcher extends Stranger {
  override step(c: Partial<GullControls> = {}): void {
    super.step(c, false);
  }
}

const LINES = ['strikeRound', 'strikeNotYet', 'strikeAlong', 'strikeNow'].map((k) => toast('m2', k));

describe('File 2 teaches its strike (W-3)', () => {
  it('the marker leads a run along the road, upwind of its crown, and never stands on the column', () => {
    const m = signalled();
    // On the Wing's roof, away from the road: the nearer end of the run, at flying height.
    const roost = m.gull.pos;
    const end = Math.abs(roost.n - RUN.north) <= Math.abs(roost.n - RUN.south) ? RUN.north : RUN.south;
    let t = m.currentTarget()!;
    expect(t.n).toBe(end);
    expect(t.h).toBeCloseTo(m.world.groundAt(paradeE(end), end) + RUN.h, 5);
    expect(Math.abs(t.e - paradeE(end))).toBeLessThan(3);
    // Flying the road southwards: the marker is ahead on the road, the way the gull goes.
    m.runDir = 1;
    overTheRoad(m, 330, -1);
    for (let i = 0; i < 30; i++) step(m, { forward: true });
    expect(m.runDir).toBe(-1);
    t = m.currentTarget()!;
    expect(t.n).toBeCloseTo(m.gull.pos.n - RUN.ahead, 5);
    expect(Math.abs(t.e - paradeE(t.n))).toBeLessThan(3);
    // Northwards: ahead the other way; and at the north end the run turns round.
    overTheRoad(m, 300, 1);
    for (let i = 0; i < 30; i++) step(m, { forward: true });
    expect(m.runDir).toBe(1);
    expect(m.currentTarget()!.n).toBeCloseTo(m.gull.pos.n + RUN.ahead, 5);
    overTheRoad(m, RUN.north - 4, 1);
    step(m);
    expect(m.runDir).toBe(-1);
    expect(m.currentTarget()!.n).toBeLessThan(m.gull.pos.n);
    // Off to one side of the road, an end again; and the column's head is never the marker.
    overTheRoad(m, 300, 1, RUN.near + 10);
    step(m);
    expect([RUN.north, RUN.south]).toContain(m.currentTarget()!.n);
    const head = m.anchor();
    expect(Math.hypot(m.currentTarget()!.e - head.e, m.currentTarget()!.n - head.n)).toBeGreaterThan(20);
  });

  it('a drop off the Wing’s roof does not end the lesson: the plan stays on the screen until the strike', () => {
    const m = signalled();
    const s = new Stranger(m);
    // On the Wing’s roof with the Wing called: the roof’s hint (how to call them) gives way to the plan’s first step.
    m.gull.perch = m.roostPerch;
    expect(m.gull.isPerched()).toBe(true);
    s.coach.step(0);
    expect(s.coach.lessonId()).toBe('strike');
    expect(s.coach.prompt()?.text).toBe(toast('m2', 'strikeUp'));
    // Up off the roof, and a drop at once, as the review’s stranger made it.
    for (let i = 0; i < 4 * 60 && !m.gull.isAirborne(); i++) s.step({ flap: true });
    expect(m.gull.isAirborne()).toBe(true);
    const before = m.stats.drops;
    s.step({}, true);
    expect(m.stats.drops).toBe(before + 1);
    for (let i = 0; i < 60; i++) s.step({ forward: true });
    expect(s.coach.lessonId()).toBe('strike');
    expect(LINES).toContain(s.coach.prompt()?.text);
    expect(s.coach.learned()).not.toContain('strike');
  });

  it('the screen names {poop} only at the moment: the column between the lines and the Wing’s marks on the men', () => {
    const m = signalled();
    const s = new Watcher(m);
    let nows = 0;
    let was = '';
    s.each = () => {
      const key = m.strikeKey() ?? '';
      const text = s.coach.prompt()?.text ?? '';
      if (m.gull.isAirborne() && key) expect(LINES, `at ${m.elapsed.toFixed(1)} s`).toContain(text);
      expect(/\{poop\}/.test(text), `"${text}" at ${m.elapsed.toFixed(1)} s (${key})`).toBe(key === 'now');
      if (key === 'now' && was !== 'now') {
        nows++;
        expect(m.inZone()).toBe(true);
        expect(m.wingFormed()).toBe(true);
        expect(m.wingPrediction(RUN.lead).filter((k) => k.onTarget).length).toBeGreaterThanOrEqual(RUN.marks);
        expect(RUN.marks).toBeGreaterThan(HITS_TO_BREAK);
      }
      was = key;
    };
    s.play(240);
    expect(nows, 'the moment never came in four minutes of flying the run').toBeGreaterThan(0);
    expect(m.stats.drops).toBe(0);
    // Over them again and again with nothing dropped: each a pass, so Mother says so, then how, and the ring helps.
    expect(m.dryPasses).toBeGreaterThanOrEqual(STRIKE_HELP.ring);
    expect(m.passesMissed).toBe(m.dryPasses);
    const radio = s.said.filter((x) => x.type === 'radio').map((x) => x.text);
    const dry = radio.findIndex((x) => x.startsWith('Over them, and nothing dropped'));
    const how = radio.findIndex((x) => x.startsWith('From above and ahead of them'));
    expect(dry).toBeGreaterThanOrEqual(0);
    expect(how).toBeGreaterThan(dry);
    expect(radio.filter((x) => x.startsWith('Over them, and nothing dropped'))).toHaveLength(1);
    expect(radio.filter((x) => x.startsWith('From above and ahead of them'))).toHaveLength(1);
    expect(m.dropHelp()).toBe(true);
    expect(m.objectiveState('strike')).toBe('active');
  }, 120_000);

  it('the literal stranger, pressing {poop} when the screen names it, breaks the formation', () => {
    for (const seed of [11, 1967, 5]) {
      const m = signalled(seed);
      const s = new Stranger(m);
      let pressedOutside = 0;
      let drops = 0;
      let taken: boolean | undefined;
      s.each = () => {
        // The window the strike buys opens with the banner: the three sent to the chaos are busy from the moment they
        // set off (`rapt`), and a shout in the street does not turn one of them on his way.
        if (taken === undefined && m.brokenCount === 1) taken = [m.voronova, m.kulik, m.osipov].every((g) => g.isBusy() && !g.hearNoise(m.gull.pos, 'shout'));
        if (m.stats.drops !== drops) {
          drops = m.stats.drops;
          // Every drop it makes is made on "now" (it presses a reaction's time after reading it, while it is still up).
          if (!m.inZone()) pressedOutside++;
        }
      };
      while (m.running && m.elapsed < 240 && m.objectiveState('strike') !== 'done') s.play(m.elapsed + 5);
      expect(m.objectiveState('strike'), `seed ${seed}: no strike in four minutes (${m.stats.drops} drops, ${m.passesMissed} passes)`).toBe('done');
      expect(m.brokenCount, `seed ${seed}`).toBe(1);
      expect(taken, `seed ${seed}: a man sent to the chaos is not taken up with it from the start`).toBe(true);
      expect(pressedOutside, `seed ${seed}: a drop with the column outside the lines`).toBe(0);
      expect(m.stats.drops, `seed ${seed}`).toBeLessThanOrEqual(3);
      expect(M2.zoneSouth).toBeLessThan(M2.zoneNorth);
    }
  }, 240_000);
});
