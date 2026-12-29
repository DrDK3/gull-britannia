/**
 * (O-129) File 1's trouble, made by a pilot with the player's inputs only (pilot.ts, m1pilot.ts): the pasty stolen
 * under Mrs Pascoe's nose, a drop on the wet kerb, the gulls called down on somebody's lunch.
 */
import { Mode } from '../../src/gull/game/gull';
import { M1 } from '../../src/gull/game/m1';
import { TROUBLE } from '../../src/gull/game/m1trouble';
import { ItemState, type Item } from '../../src/gull/game/items';
import { GuardState } from '../../src/gull/game/guard';
import { v3, type V3 } from '../../src/gull/game/world';
import { alongTheQuay, type Flight } from './m1pilot';

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Behind the town, out of everybody's sight. */
export function behind({ p }: Flight): void {
  p.climbOut(p.g.yaw, 26, 8);
  p.cruiseTo(v3(-368, 95, 32), 18, 40, 32);
}

/** Over the river off the cove, on the wing, from where the quay, the sill and the lane's foot are all in view. */
export function offTheCove({ p }: Flight, h = 16): void {
  p.cruiseTo(v3(-285, 70, h), 12, 60, 26);
}

/** The pasty, from the river, while she stands at her door looking at it. Returns whether it is in the beak. */
export function stealPasty(f: Flight, it: Item = f.m.pasty, seen = true): boolean {
  const { p, m } = f;
  const b = m.watch.baker;
  const s = it.home.pos;
  p.cruiseTo(v3(s.e + 22, s.n + 3, s.h + 6), 7, 60, 22);
  const door = () => b.routine[b.routineStep]?.label === 'at her door' && b.atStep;
  p.circle(30, s.h + 8, () => door() === seen);
  return p.swoopAndSnatch(v3(s.e + 11, s.n + 0.5, s.h + 3), () => it.pos, 14);
}

/** Eat what is in the beak, on the wing. */
export function eat({ p, m }: Flight): void {
  m.eat();
  for (let i = 0; i < 3 * 60; i++) {
    p.look(p.g.yaw, 0.25);
    p.step(p.g.mode === Mode.Air ? { forward: p.g.airSpeed < 11, flap: p.g.pos.h < 24 } : { flap: i % 20 < 10 });
  }
}

/** A run up the lane at `over` metres above `to`, letting go when the drop marker is on it, and straight on. */
export function bomb(f: Flight, to: V3, over = 12, tries = 5, stay = false): boolean {
  const { p, m } = f;
  const g = p.g;
  const runH = to.h + over;
  for (let k = 0; k < tries; k++) {
    p.cruiseTo(v3(to.e + 62, to.n - 4, runH + 2), 9, 60, runH + 2);
    for (let i = 0; i < 14 * 60 && g.pos.e > to.e - 22; i++) {
      const dh = Math.max(runH, p.clearance(-1, 0, 18) + 2) - g.pos.h;
      const mark = m.dropPrediction();
      const off = mark && !mark.onTarget ? to.n - mark.point.n : to.n - g.pos.n;
      p.look(Math.atan2(-22, clamp(off, -8, 8)), clamp(dh * 0.08, -0.35, 0.35));
      const pred = m.dropPrediction();
      const press = !!pred?.onTarget && Math.hypot(pred.point.e - to.e, pred.point.n - to.n) < 0.9;
      const before = m.stats.drops;
      p.step({ forward: g.airSpeed < 12, flap: dh > 1 }, press);
      if (m.stats.drops > before) {
        // On, over the roofs, while it lands; or round and round over the place, to see.
        if (stay) {
          for (let j = 0; j < 5 * 60; j++) {
            p.look(Math.atan2(to.e - g.pos.e, to.n - g.pos.n), 0);
            p.step({ back: g.airSpeed > 6, flap: g.pos.h < runH - 1 });
          }
          return true;
        }
        for (let j = 0; j < 4 * 60; j++) {
          p.look(-Math.PI / 2, 0.22);
          p.step({ forward: true, flap: g.pos.h < runH + 6 });
        }
        return true;
      }
    }
  }
  return false;
}

/** With food in the beak: land by `at`, set it down, step back and call. */
export function callTheMob(f: Flight, at: { e: number; n: number }): boolean {
  const { p, m } = f;
  const g = p.g;
  const h = m.world.groundAt(at.e, at.n);
  const to = v3(at.e, at.n, h + 0.4);
  p.cruiseTo(v3(at.e + 9, at.n - 1, h + 7), 6, 60, h + 14);
  for (let i = 0; i < 14 * 60 && g.mode !== Mode.Ground; i++) {
    p.lookAt(to);
    p.step({ back: Math.hypot(to.e - g.pos.e, to.n - g.pos.n) < 10 && g.airSpeed > 5 });
  }
  if (g.mode !== Mode.Ground) return false;
  for (let i = 0; i < 6 * 60 && Math.hypot(at.e - g.pos.e, at.n - g.pos.n) > 1; i++) {
    p.lookAt(to);
    p.step({ forward: true });
  }
  if (m.beak) m.interact();
  for (let i = 0; i < 30; i++) p.step();
  m.signal();
  return m.trouble!.log.times('mob') > 0;
}

/** Away from there, up. */
export function away({ p, m }: Flight): void {
  p.takeOff();
  p.climbOut(alongTheQuay(m), 24, 8);
}

/** Both soldiers' backs to the table, and nobody near it. */
export const tableAlone = ({ m }: Flight): boolean => m.backTurned() && m.goNow() === 'go';

/** Wait off the cove until the plan says go, then a low pass over the table and out along the quay. */
export function takeTheDispatch(f: Flight, wait = 90): boolean {
  const { p, m } = f;
  const T = m.dispatch.home.pos;
  p.circle(wait, T.h + 12, () => tableAlone(f));
  let got = p.swoopAndSnatch(v3(T.e + 0.6, T.n + 15, T.h + 3), () => m.dispatch.pos);
  // Overshot into the lane: up, and round again from further out while the table is still alone.
  if (!got) {
    p.climbOut(p.g.yaw, T.h + 16, 6);
    p.cruiseTo(v3(T.e + 6, T.n + 40, T.h + 14), 8, 30, 20);
    p.circle(wait, T.h + 12, () => tableAlone(f));
    got = p.swoopAndSnatch(v3(T.e + 0.6, T.n + 15, T.h + 3), () => m.dispatch.pos);
  }
  p.climbOut(alongTheQuay(m) + 0.15, T.h + 18, 8);
  return got;
}

export const calm = ({ m }: Flight): boolean => m.sentry.state === GuardState.Routine;
export const placed = (it: Item): boolean => it.state === ItemState.Placed;
export { M1, TROUBLE };

/** The run of two chains that fed each other and a third that went wrong: the owner's third report. */
export function troubledRun(f: Flight): boolean {
  const { p, m } = f;
  // Called down at the sill, the gulls rob Mrs Pascoe: a statement, and nothing in the operative's own beak.
  if (!callTheMob(f, { e: -310.2, n: 39 })) return false;
  away(f);
  behind(f);
  // Then the kerb, from low down, and round to look at it: the Starshina looks up.
  const K = m.trouble!.kerb.pos;
  p.circle(60, 30, () => calm(f) && m.trouble!.log.has('pasty.watch'));
  bomb(f, v3(K.e, K.n, K.h), 9, 5, true);
  behind(f);
  p.circle(100, 30, () => calm(f) && m.alert.level === 0);
  offTheCove(f);
  // And the dispatch, when the corporal has gone back to his tea and the round comes to the river.
  return takeTheDispatch(f, 200);
}

/**
 * A run over `to` along compass `along` with nothing marked there: let go when the ring (which every drop has) is on it.
 * For free flight, where a sentry's list is nobody's target but the player's.
 */
export function bombByEye(p: Flight['p'], to: V3, along: number, over = 12, tries = 6): boolean {
  const { g, m } = p;
  const de = Math.sin(along);
  const dn = Math.cos(along);
  const runH = to.h + over;
  for (let k = 0; k < tries; k++) {
    p.climbOut(p.g.yaw, runH + 10, 8);
    p.cruiseTo(v3(to.e - de * 50, to.n - dn * 50, runH + 2), 6, 60, runH + 8);
    for (let i = 0; i < 14 * 60; i++) {
      const ahead = (to.e - g.pos.e) * de + (to.n - g.pos.n) * dn;
      if (ahead < -8) break;
      const mark = m.dropPrediction()?.point;
      const at = mark ?? g.pos;
      const off = (to.e - at.e) * dn - (to.n - at.n) * de;
      // The ring is steered at the place, not the bird.
      const left = (to.e - at.e) * de + (to.n - at.n) * dn;
      const aim = along + clamp(Math.atan2(off * 1.6, Math.max(left, 5)), -0.7, 0.7);
      p.look(aim, clamp((runH - g.pos.h) * 0.08, -0.35, 0.35));
      const press = !!mark && Math.hypot(mark.e - to.e, mark.n - to.n) < 0.45;
      const before = m.stats.drops;
      p.step({ forward: g.airSpeed < 11, flap: g.pos.h < runH - 1 }, press);
      if (m.stats.drops > before) {
        p.climbOut(p.g.yaw, runH + 8, 4);
        return true;
      }
    }
  }
  return false;
}
