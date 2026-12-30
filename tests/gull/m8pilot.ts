/**
 * File 8, played by a pilot with the player's inputs only (pilot.ts) on the real, baked town: from the gun's casemate
 * by the doorways and the passage to look at the archivist, back to the gun and {interact} beside it once he is at his
 * table, his table while he is at the gun, the file taken, out by the passage and up the stair, off the roof to the
 * Dorothy May and the file into Mr Tozer's pot. Nothing is placed: not the gull, not the archivist, not the file.
 */
import { Mode } from '../../src/gull/game/gull';
import { M8, M8_WATER, Mission8, m8At } from '../../src/gull/game/m8';
import type { Results } from '../../src/gull/game/mission';
import { inPassages, passageUI } from '../../src/gull/game/passages';
import { DT, Pilot } from './pilot';
import { realTown } from './realtown';

export class ArchivePilot extends Pilot {
  declare readonly m: Mission8;
  log: string[] = [];
  results: Results | undefined;
  said: string[] = [];
  /** The longest time without a prompt on the screen, before the file was delivered (s). */
  bare = 0;
  private bareNow = 0;

  note(s: string): void {
    const g = this.g.pos;
    const [u, i] = passageUI(g.e, g.n);
    this.log.push(`${this.m.elapsed.toFixed(1)}s (${u.toFixed(2)}, ${i.toFixed(2)}) h ${g.h.toFixed(2)} ${this.g.modeName()} ${s}`);
  }

  override step(c: Parameters<Pilot['step']>[0] = {}, poop = false): void {
    super.step(c, poop);
    for (const e of this.m.takeEvents()) {
      if (e.type === 'finished') this.results = e.results;
      if (e.type === 'radio') this.said.push(e.text);
    }
    if (!this.m.delivered) {
      this.bareNow = this.m.prompt() ? 0 : this.bareNow + DT;
      this.bare = Math.max(this.bare, this.bareNow);
    }
  }

  /** Walk to (u, i) of the battery by the player's inputs: the view on it, {forward} when facing it, a hop if stuck. */
  walk(p: readonly [number, number], seconds = 20, h?: number): boolean {
    const g = this.g;
    const to = m8At(p, h);
    let stuck = 0;
    for (let k = 0; k < seconds / DT; k++) {
      if (Math.hypot(to.e - g.pos.e, to.n - g.pos.n) < 0.3) return true;
      const want = Math.atan2(to.e - g.pos.e, to.n - g.pos.n);
      this.look(want, -0.15, false);
      const off = Math.abs(Math.atan2(Math.sin(want - g.yaw), Math.cos(want - g.yaw)));
      stuck = g.speed() < 0.15 && off < 0.4 ? stuck + DT : 0;
      const hop = stuck > 0.6;
      if (hop) stuck = 0;
      this.step({ forward: off < 0.4, flap: hop });
      if (g.mode === Mode.Air && !inPassages(g.pos.e, g.pos.n, g.pos.h)) {
        // A hop on the stair: down again at once.
        this.step({ land: true });
      }
    }
    return false;
  }

  /** Walk a way of points. */
  walkWay(way: readonly (readonly [number, number])[], seconds = 20, h?: number): boolean {
    for (const p of way) if (!this.walk(p, seconds, h)) return false;
    return true;
  }

  /** Wait (standing, the view where it is) until `until`, at most `seconds`. */
  wait(seconds: number, until: () => boolean): boolean {
    return this.hold(seconds, {}, until);
  }
}

const IN1 = [2.4, 4.1] as const;
const OUT1 = [2.4, 7.35] as const;
const IN2 = [5.6, 4.1] as const;
const OUT2 = [5.6, 7.35] as const;
const BESIDE = [3.75, 3.95] as const;

export interface ArchiveRun {
  m: Mission8;
  p: ArchivePilot;
  ok: boolean;
  why: string;
}

/** Play File 8 on `seed` to its end. */
export function playArchive(seed = 1967, watch?: (m: Mission8) => void): ArchiveRun {
  const m = new Mission8(realTown(M8_WATER), seed).init();
  m.start();
  watch?.(m); // (nearlens) whoever follows the camera through it (nearWalks.ts)
  const p = new ArchivePilot(m);
  const fail = (why: string): ArchiveRun => {
    p.note(`FAILED: ${why}`);
    return { m, p, ok: false, why };
  };
  const a = m.archivist;
  // To the passage at his doorway, and look at him.
  if (!p.walkWay([IN1, OUT1, OUT2])) return fail('not to his doorway');
  for (let k = 0; k < 4 / DT && m.objectiveState('scout') !== 'done'; k++) {
    p.lookAt(a.headPosition(), false);
    p.step({ scout: true });
  }
  if (m.objectiveState('scout') !== 'done') return fail('never tagged him');
  p.note('tagged');
  // Back to the gun, beside it; once he is at his table, out of true.
  if (!p.walkWay([OUT1, IN1, BESIDE, M8.gunSpot])) return fail('not back to the gun');
  if (!p.wait(30, () => m.atDesk())) return fail('he never sat down');
  m.interact();
  p.step();
  if (m.gunUses !== 1) return fail(`the gun not moved: ${m.prompt()}`);
  p.note('the gun out of true');
  // Let him by, then his table.
  // (finder, Y-6) The first time, he goes back for his pen: the table is his only when he is at the gun with it.
  if (!p.wait(60, () => m.atGun() && m.penFoundAt >= 0)) return fail('he never reached the gun with his pen');
  if (!p.walkWay([BESIDE, IN1, OUT1, OUT2, IN2, M8.fileSpot])) return fail('not to his table');
  for (let k = 0; k < 3 / DT && m.beak !== m.dossier; k++) {
    if (k % 30 === 0) m.interact();
    p.lookAt(m.dossier.pos, false);
    p.step();
  }
  if (m.beak !== m.dossier) return fail(`no file: ${m.prompt()}`);
  p.note('the file');
  // Out by the passage and up the stair.
  if (!p.walkWay([IN2, OUT2, M8.stairFoot])) return fail('not to the stair');
  if (!p.walk(M8.stairHead, 25)) return fail('not up the stair');
  if (m.beak !== m.dossier) return fail(`the file taken back: ${m.caught}`);
  p.note('on the roof');
  // Off the roof, over the water to the Dorothy May, and down by the pot with {land} on the marker.
  if (!p.takeOff()) return fail('no take-off');
  const pot = m.pot.pos;
  if (!p.flyTo({ e: pot.e, n: pot.n, h: m.world.waterLevel + 9 }, 18, 90)) return fail('not out to the Dorothy May');
  for (let k = 0; k < 25 / DT && p.g.mode !== Mode.Ground; k++) {
    p.lookAt(pot, false);
    p.step({ land: true });
  }
  if (p.g.mode !== Mode.Ground) return fail('not down on her');
  for (let k = 0; k < 15 / DT && !m.delivered; k++) {
    const g = p.g;
    if (m.dropInRange(m.dossier)) {
      m.interact();
      p.step();
      continue;
    }
    const want = Math.atan2(pot.e - g.pos.e, pot.n - g.pos.n);
    p.look(want, -0.2, false);
    p.step({ forward: Math.abs(Math.atan2(Math.sin(want - g.yaw), Math.cos(want - g.yaw))) < 0.5 });
  }
  if (!m.delivered) return fail(`not delivered: ${m.prompt()}`);
  p.note('in the pot');
  // The turn, and the review.
  p.hold(60, {}, () => !!p.results);
  if (!p.results) return fail('no review');
  return { m, p, ok: true, why: '' };
}
