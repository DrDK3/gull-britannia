/**
 * File 7, flown by a pilot with the player's inputs only (pilot.ts) on the real, baked town: off the Dorothy May's
 * wheelhouse, out to the mark ahead of the cruiser, in over her bows under seven metres, down the lane between her
 * port side and the lighters under both booms, up at the ladder and one on the galley ventilator when the game's own
 * drop marker says it will land there. Nothing is placed: not the gull, not Gristle, not the drop.
 */
import { HALF_LENGTH, deckHalfAt, inCruiser } from '../../src/gull/game/cruiser';
import { Mode } from '../../src/gull/game/gull';
import { LADDER, M7_WATER, Mission7, SIDE_X, TUB, type Sight } from '../../src/gull/game/m7';
import type { Results } from '../../src/gull/game/mission';
import type { V3 } from '../../src/gull/game/world';
import { Pilot } from './pilot';
import { realTown } from './realtown';

export class RangePilot extends Pilot {
  declare readonly m: Mission7;
  log: string[] = [];
  results: Results | undefined;
  /** Every radio line and toast, as shown. */
  said: string[] = [];
  toasts: string[] = [];
  /** How the guns had the gull while it flew down the lane (every state seen there). */
  inLane = new Set<Sight>();
  /** The lowest the gull's breath and the most it was knocked about in the lane: nothing touched in a clean run. */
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
  m: Mission7;
  p: RangePilot;
}

export function fresh(seed = 1967): Run {
  const m = new Mission7(realTown(M7_WATER), seed).init();
  m.start();
  m.gull.controlsEnabled = true;
  return { m, p: new RangePilot(m) };
}

const leg = (r: Run, name: string, to: V3, radius: number, seconds: number): boolean => {
  const ok = r.p.flyTo(to, radius, seconds);
  r.p.note(`${name}: ${ok ? 'there' : 'NOT REACHED'}`);
  return ok;
};

/** Up off whatever the gull is on. */
export function up(r: Run): boolean {
  return r.m.gull.mode === Mode.Air || r.p.takeOff();
}

/** Out to the mark ahead of her, in over her bows and down the lane to the ladder. */
export function runIn(r: Run): boolean {
  const { m } = r;
  const at = (x: number, z: number, y: number) => m.at(x, z, y);
  return (
    up(r) &&
    leg(r, 'gate', m.gate(), 14, 90) &&
    leg(r, 'stem', at(-3.5, -HALF_LENGTH - 6, 3.5), 5, 40) &&
    leg(r, 'bow', at(-(deckHalfAt(-80) + 4), -80, 3.2), 4, 20) &&
    leg(r, 'lane', at(-(SIDE_X + 4.5), -58, 3.0), 4, 20) &&
    // Inside the whaler at the first boom, outside the painters' stage at the second, under both.
    leg(r, 'boom1', at(-(SIDE_X + 3.0), -40, 2.6), 3, 20) &&
    leg(r, 'boom2', at(-(SIDE_X + 5.2), -14, 2.6), 3, 20) &&
    leg(r, 'ladder', at(-(SIDE_X + 4.5), LADDER.z0 - 2, 3.0), 3, 20)
  );
}

/**
 * The climb at the ladder and the drop: up over the deck's edge and the gun tub towards the ventilator, letting go
 * when the game's drop marker is on it (or, with `release` false, never: a pass that misses). Returns whether it let go.
 */
export function climbAndDrop(r: Run, release = true): boolean {
  const { m, p } = r;
  const g = m.gull;
  const v = m.ventTop();
  let dropped = false;
  for (let i = 0; i < 6 * 60 && !m.hit; i++) {
    const q = inCruiser(g.pos.e, g.pos.n);
    const aim = { e: v.e, n: v.n, h: v.h + 2.6 };
    const de = aim.e - g.pos.e;
    const dn = aim.n - g.pos.n;
    const dh = aim.h - g.pos.h;
    p.fly(Math.atan2(de, dn), Math.max(-0.4, Math.min(0.7, Math.atan2(dh, Math.max(Math.hypot(de, dn), 6)))));
    const on = release && !!m.dropPrediction()?.onTarget;
    p.step(g.mode === Mode.Air ? { flap: dh > 0.5, forward: g.airSpeed < 12 } : { flap: true }, on);
    if (on && !dropped) {
      dropped = true;
      p.note('let go');
    }
    if (q.z > TUB.z + 14 || g.mode !== Mode.Air) break;
  }
  return dropped;
}

/**
 * Round again after a pass: down over her starboard side under her deck, forward under her side to her stem, and
 * out ahead of her low, in the arc where nothing bears. Returns whether it got out ahead.
 */
export function roundAgain(r: Run): boolean {
  const { m } = r;
  const at = (x: number, z: number, y: number) => m.at(x, z, y);
  const side = (z: number) => deckHalfAt(z) + 3.5;
  return (
    up(r) &&
    leg(r, 'over the side', at(side(40), 40, 3.0), 4, 20) &&
    leg(r, 'forward', at(side(-40), -40, 3.0), 4, 30) &&
    leg(r, 'her bow', at(side(-90), -90, 3.0), 4, 20) &&
    leg(r, 'ahead', at(0, -HALF_LENGTH - 70, 3.5), 8, 30)
  );
}

/** Let the file run to its end sheet. */
export function toTheEnd(r: Run, seconds = 30): boolean {
  return r.p.hold(seconds, {}, () => r.m.finished);
}
