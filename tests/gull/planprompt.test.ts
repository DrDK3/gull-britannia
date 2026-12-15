/**
 * (U-5, the fourth review) After Borovsky is tagged in File 1, the coach's prompt says the plan: wait while he is
 * watching the table, go when his back is turned. Before, it was the perch's description, and a literal stranger hopped
 * between the Quay lamp and the Custom House gutter for a minute and a half.
 *
 * (W-18, the sixth review) A back turned is not a man gone: between "wait" and "go" the plan says to wait until he is
 * out of earshot of the table (Mission1.goNow), since a wingbeat is heard at six metres and he turns at four; and with
 * under three seconds of his back left it says that it is too late for this round.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { GO as GO_RULE, M1, Mission1 } from '../../src/gull/game/m1';
import { M1_STORY } from '../../src/gull/game/story/m1';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';

const DT = 1 / 60;
const WAIT = M1_STORY.toasts!.planWait!;
const GO = M1_STORY.toasts!.planGo!;
const SOON = M1_STORY.toasts!.planSoon!;
const LATE = M1_STORY.toasts!.planLate!;
const SEEN = M1_STORY.toasts!.planSeen!;

function run(m: Mission1, seconds: number, until?: () => boolean): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, NO_CONTROLS);
    if (until?.()) return true;
  }
  return until ? until() : true;
}

describe('File 1: the plan after the tag', () => {
  it('says wait while he watches the table, wait for his ears when his back is turned and go when he is out of earshot, on the gutter', () => {
    const m = new Mission1(m1World(), 7).init();
    m.start();
    m.skipTutorial();
    const s = m.sentry;
    m.gull.spawn(m.gutterPerch.pos, Math.PI / 2, -0.5);
    m.gull.perch = m.gutterPerch;
    run(m, 1);
    expect(m.gull.isPerched()).toBe(true);
    // Untagged: the perch's own description, as before.
    expect(m.prompt()).not.toBe(WAIT);
    expect(m.prompt()).not.toBe(GO);
    s.tagged = true;
    m.completeObjective('scout');
    // Through one round of his: the prompt follows his back, and then his ears.
    const said = new Set<string>();
    const fromTable = () => Math.hypot(s.pos.e - M1.table.e, s.pos.n - M1.table.n);
    let soonNear = 0;
    for (let i = 0; i < 60 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      const p = m.prompt();
      said.add(p);
      expect(p).toBe(m.backTurned() ? { go: GO, near: SOON, late: LATE }[m.goNow()] : WAIT);
      expect(m.outOfEarshot()).toBe(m.goNow() === 'go');
      // "Go" is never said with him in earshot of the table, nor with under three seconds of his back left.
      if (p === GO) {
        expect(fromTable()).toBeGreaterThan(GO_RULE.earshot);
        expect(s.windowTimeLeft).toBeGreaterThanOrEqual(GO_RULE.left);
      }
      if (p === SOON && fromTable() < 5) soonNear++;
      // "Out of earshot" is never asked of a man who already is; "too late" only of one who is.
      if (p === SOON) expect(fromTable()).toBeLessThanOrEqual(GO_RULE.earshot);
      if (p === LATE) {
        expect(fromTable()).toBeGreaterThan(GO_RULE.earshot);
        expect(s.windowTimeLeft).toBeLessThan(GO_RULE.left);
      }
    }
    expect(said).toEqual(new Set([WAIT, SOON, GO, LATE]));
    // His back turned beside the table, four metres off: the plan says to wait for his ears.
    expect(soonNear).toBeGreaterThan(30);
    // At the river wall, looking out: go.
    expect(run(m, 60, () => s.stepIndex() === 2 && s.currentStep() !== undefined && Math.hypot(s.pos.e - M1.river.e, s.pos.n - M1.river.n) < 0.3)).toBe(true);
    expect(m.prompt()).toBe(GO);
    // (the lead) His back turned, but the gull itself in his eye: not "go", and not "watching the table" either.
    s.noticing = true;
    expect(m.backTurned()).toBe(false);
    expect(m.prompt()).toBe(SEEN);
    s.noticing = false;
    expect(m.prompt()).toBe(GO);
    // Watching the table, and the gull too: the table's line stands.
    expect(run(m, 90, () => m.tableWatched())).toBe(true);
    s.noticing = true;
    expect(m.prompt()).toBe(WAIT);
    s.noticing = false;
    expect(run(m, 90, () => m.backTurned())).toBe(true);
    // With the dispatch in the bill, the delivery leads again.
    m.gull.spawn(v3(M1.table.e + 0.9, M1.table.n + 0.1, 3.8), -Math.PI / 2);
    run(m, 0.3);
    m.interact();
    run(m, 0.1);
    expect(m.beak).toBe(m.dispatch);
    expect([WAIT, GO]).not.toContain(m.prompt());
  });
});
