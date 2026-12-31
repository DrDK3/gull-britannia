/**
 * The exercise after File 2 (src/gull/game/exercise.ts), flown by a pilot with the player's inputs only (pilot.ts) on
 * the real, baked town, by each of the three ways its form knows: down the lane, unseen; down the lane, with a climb
 * into the guns and back; and round the outside of the lighters. Each ends on the Examiner's chair with {land}.
 */
import { HALF_LENGTH, deckHalfAt, inCruiser } from '../../src/gull/game/cruiser';
import { Exercise, Q1_WATER } from '../../src/gull/game/exercise';
import { Mode } from '../../src/gull/game/gull';
import { LIGHTER_OUT, SIDE_X, type Sight } from '../../src/gull/game/gunlane';
import type { Results } from '../../src/gull/game/mission';
import type { V3 } from '../../src/gull/game/world';
import { Pilot } from './pilot';
import { realTown } from './realtown';

export class ExercisePilot extends Pilot {
  declare readonly m: Exercise;
  log: string[] = [];
  results: Results | undefined;
  said: string[] = [];
  toasts: string[] = [];
  /** How the guns had the gull in the lane, and steps of it spent tumbling there. */
  inLane = new Set<Sight>();
  laneKnocks = 0;

  note(s: string): void {
    const g = this.g.pos;
    const q = inCruiser(g.e, g.n);
    this.log.push(`${this.m.elapsed.toFixed(1)}s x ${q.x.toFixed(1)} z ${q.z.toFixed(1)} y ${(g.h - this.m.world.waterLevel).toFixed(1)} ${this.g.modeName()} ${this.m.sight} ${s}`);
  }

  override step(c: Parameters<Pilot['step']>[0] = {}, poop = false): void {
    const was = this.m.sight;
    super.step(c, poop);
    if (this.m.sight !== was) this.note(`sight: ${was} to ${this.m.sight}`);
    if (this.m.inLane()) {
      this.inLane.add(this.m.sight);
      if (this.g.mode === Mode.Tumble) this.laneKnocks++;
    }
    for (const e of this.m.takeEvents()) {
      if (e.type === 'finished') this.results = e.results;
      if (e.type === 'radio') this.said.push(e.text);
      if (e.type === 'toast') this.toasts.push(e.text);
    }
  }
}

export interface Run {
  m: Exercise;
  p: ExercisePilot;
}

export function fresh(seed = 1967): Run {
  const m = new Exercise(realTown(Q1_WATER), seed).init();
  m.start();
  m.gull.controlsEnabled = true;
  return { m, p: new ExercisePilot(m) };
}

const leg = (r: Run, name: string, to: V3, radius: number, seconds: number): boolean => {
  const ok = r.p.flyTo(to, radius, seconds);
  r.p.note(`${name}: ${ok ? 'there' : 'NOT REACHED'}`);
  return ok;
};
export const up = (r: Run): boolean => r.m.gull.mode === Mode.Air || r.p.takeOff();

/** Down on the chair, and the sheet. */
export function land(r: Run): boolean {
  const chair = r.m.perches.find((p) => p.id === 'chair')!;
  const ok = r.p.landOn(chair, 20) || !!r.m.result;
  r.p.note(`the chair: ${ok ? 'down' : 'NOT DOWN'}`);
  return r.p.hold(12, {}, () => r.m.finished) && !!r.m.result;
}

/** Low and dead ahead of her to her stem, and in under her port bow to the lane's mouth. */
export function overHerBows(r: Run): boolean {
  const { m } = r;
  return (
    up(r) &&
    leg(r, 'ahead', m.at(0, -HALF_LENGTH - 150, 4), 14, 60) &&
    leg(r, 'stem', m.at(-3.5, -HALF_LENGTH - 6, 3.5), 5, 40) &&
    leg(r, 'bow', m.at(-(deckHalfAt(-80) + 4), -80, 3.2), 4, 20) &&
    leg(r, 'mouth', m.at(-(SIDE_X + 4.5), -58, 3.0), 4, 20)
  );
}

/** Along the lane from its mouth: inside the whaler, outside the painters, under both booms. */
export function downTheLane(r: Run): boolean {
  const { m } = r;
  return leg(r, 'boom1', m.at(-(SIDE_X + 3.0), -40, 2.6), 3, 20) && leg(r, 'boom2', m.at(-(SIDE_X + 5.2), -14, 2.6), 3, 20);
}

/** From the second boom, close along her side to her quarter. */
export function alongHerSide(r: Run): boolean {
  const { m } = r;
  return leg(r, 'lane end', m.at(-(SIDE_X + 4), 46, 3), 4, 20) && leg(r, 'quarter', m.at(-(deckHalfAt(92) + 3.5), 92, 2.6), 4, 20);
}

/** By the form: nothing bears all the way. */
export const theForm = (r: Run): boolean => overHerBows(r) && downTheLane(r) && alongHerSide(r) && land(r);

/** By the form, but up out of the lane over the lighters' far end until she has chalked the gull; then on, to the chair. */
export function theFormWithChalk(r: Run): boolean {
  const { m, p } = r;
  if (!(overHerBows(r) && downTheLane(r))) return false;
  for (let k = 0; k < 12 && m.tally.chalked === 0; k++) leg(r, 'up in sight', m.at(-(SIDE_X + 34), k % 2 ? 0 : 60, 16), 6, 10);
  if (!p.hold(8, {}, () => m.gull.mode !== Mode.Tumble)) return false;
  for (let k = 0; k < 6; k++) {
    if (m.result) break;
    if (!up(r)) return false;
    if (leg(r, 'back to her side', m.at(-(deckHalfAt(84) + 4), 84, 2.6), 5, 25)) break;
    p.hold(3, {}, () => m.gull.mode !== Mode.Tumble);
  }
  return backToTheChair(r);
}

/** Round the outside of the lighters, in plain view, getting up again as often as it is chalked. */
export function roundTheOutside(r: Run): boolean {
  const { m, p } = r;
  for (const [z, y] of [[-150, 5], [-60, 5], [0, 5], [60, 5], [104, 4]] as const)
    for (let k = 0; k < 8; k++) {
      if (!up(r)) return false;
      if (leg(r, `outside ${z}`, m.at(-(LIGHTER_OUT + 14), z, y), 9, 25)) break;
      p.hold(4, {}, () => m.gull.mode !== Mode.Tumble);
    }
  return backToTheChair(r);
}

/** On to the chair from wherever it is, however often it is knocked down on the way. */
export function backToTheChair(r: Run): boolean {
  const { m, p } = r;
  const chair = m.perches.find((q) => q.id === 'chair')!;
  for (let k = 0; k < 12 && !m.result; k++) {
    if (!up(r)) return false;
    p.landOn(chair, 12);
    p.hold(4, {}, () => m.gull.mode !== Mode.Tumble || !!m.result);
  }
  return land(r);
}
