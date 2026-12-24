/**
 * (W-18, the sixth review) File 1's plan is honest at either hand. The plan said "go" the moment the sentry's back
 * turned, while he still stood four metres from the table: a player who did as told took off beside him, was heard and
 * was spotted with the dispatch, and at the trackpad's turn rate one start in twenty was lost to the cap he throws.
 * Now "go" waits until he is out of earshot of the table (Mission1.outOfEarshot), and at the river wall, looking out,
 * he hears a wingbeat only right beside him (RoutineStep.hears): the straight way from the table to the pot passes
 * 5.2 m behind him there. The literal stranger takes the dispatch and finishes unseen, at the mouse's rate and at the
 * trackpad's.
 */
import { describe, expect, it } from 'vitest';
import { FLAP_HEARING } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS, type GullControls } from '../../src/gull/game/gull';
import { GO, M1, Mission1, RIVER_HEARS } from '../../src/gull/game/m1';
import { M1_STORY } from '../../src/gull/game/story/m1';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';
import { MOUSE_TURN, REVIEW_SEEDS, Stranger, TRACKPAD_TURN, layFile } from './stranger';

const DT = 1 / 60;
const T = M1_STORY.toasts!;
const GOES = [T.planGo!, T.planGoAir!];

function play(seed: number, turn: { yaw: number; pitch: number }) {
  const { m } = layFile('m1', { seed });
  const m1 = m as Mission1;
  const s = new Stranger(m);
  s.turn = turn;
  let soon = 0;
  let go = 0;
  let near = 0;
  s.each = () => {
    const p = s.coach.prompt()?.text ?? '';
    if (p === T.planSoon) soon++;
    if (!GOES.includes(p)) return;
    go++;
    // Never "go" with a man on his round within earshot of the table.
    for (const g of [m1.sentry, m1.watch?.corporal]) {
      if (!g || g.offDuty || g.isBusy() || g.routineStep < 0) continue;
      if (Math.hypot(g.pos.e - M1.table.e, g.pos.n - M1.table.n) <= GO.earshot) near++;
    }
  };
  m.start();
  while (m.running && m.elapsed < 400) s.play(Math.min(400, m.elapsed + 5));
  return { m, soon, go, near };
}

describe('File 1: the plan is honest at either hand (W-18)', () => {
  it('the literal stranger takes the dispatch and finishes unseen, at the mouse’s turn rate and at the trackpad’s', () => {
    // The two starts the trackpad once lost or nearly lost (the fourth and the eighteenth), and two more.
    for (const [turn, starts] of [[TRACKPAD_TURN, [0, 3, 17]], [MOUSE_TURN, [0, 3, 9, 17]]] as const) {
      for (const k of starts) {
        const seed = REVIEW_SEEDS[k]!;
        const r = play(seed, turn);
        const what = `seed ${seed} at ${turn.yaw} rad/s`;
        expect(r.m.outcome, what).toBe('complete');
        expect(r.m.elapsed, what).toBeLessThan(140);
        expect(r.m.stats.spotted, what).toBe(0);
        expect(r.m.approach().id, what).toBe('ghost');
        // Told to wait for his ears, then to go; and "go" was never said with him in earshot of the table.
        expect(r.soon, what).toBeGreaterThan(30);
        expect(r.go, what).toBeGreaterThan(10);
        expect(r.near, what).toBe(0);
      }
    }
  }, 900_000);

  it('at the river wall, looking out, the sentry hears a wingbeat only right beside him', () => {
    const m = new Mission1(m1World(), 7).init();
    m.start();
    m.skipTutorial();
    const s = m.sentry;
    const g = m.gull;
    const flap: GullControls = { ...NO_CONTROLS, flap: true };
    const fly = (e: number, n: number) => {
      g.spawn(v3(e, n, s.pos.h + 1.6), 0);
      g.setMode(Mode.Air);
      g.launched = true;
      g.flyDir = g.lookDir();
      g.airSpeed = 12;
      for (let i = 0; i < 4; i++) m.step(DT, flap);
      return Math.hypot(g.pos.e - s.pos.e, g.pos.n - s.pos.n);
    };
    const step = (seconds: number, until: () => boolean) => {
      for (let i = 0; i < seconds * 60 && !until(); i++) m.step(DT, NO_CONTROLS);
      return until();
    };
    // On his way to the wall he hears as any man does: a gull flapping five metres behind him.
    g.spawn(v3(M1.table.e - 40, M1.table.n - 40, 30), 0);
    expect(step(120, () => s.stepIndex() === 2 && !s.atStep)).toBe(true);
    expect(s.hearingRadius({ ...g, noise: 1, speed: () => 12 } as never)).toBeCloseTo(FLAP_HEARING, 5);
    // Standing at it, the wingbeat's reach is his plain hearing.
    g.spawn(v3(M1.table.e - 40, M1.table.n - 40, 30), 0);
    expect(step(30, () => s.stepIndex() === 2 && s.atStep)).toBe(true);
    expect(s.hearingRadius({ ...g, noise: 1, speed: () => 12 } as never)).toBeCloseTo(Math.max(FLAP_HEARING * RIVER_HEARS, s.hearing), 5);
    // A gull flying north 5.2 m behind him (the straight way from the table to the pot): not heard.
    const d = fly(s.pos.e - 5.2, s.pos.n - 0.5);
    expect(d).toBeGreaterThan(5);
    expect(d).toBeLessThan(FLAP_HEARING);
    expect(g.flapping).toBe(true);
    expect(s.seesGull).toBe(false);
    // The same wingbeat two metres behind him is.
    expect(fly(s.pos.e - 2, s.pos.n - 0.5)).toBeLessThan(s.hearing);
    expect(s.seesGull).toBe(true);
  });
});
