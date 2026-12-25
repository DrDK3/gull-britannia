/**
 * (lastfiles, V-9) File 2 flown on the real, baked town by a competent pilot with the player's inputs only (pilot.ts):
 * the Adjutant scouted from the station roof, the Wing signalled from the Royal Castle Hotel, runs down the column
 * against the march between the white lines with drops let go on ON TARGET, as many passes as it takes; then the Order
 * off the lectern in the chaos and into the Dorothy May's pot. Nothing is placed. The fifth review had no figure for
 * File 2 on the real town; this is it (reports/agents/lastfiles.md).
 */
import { Mode } from '../../src/gull/game/gull';
import { M2, Mission2, paradeE } from '../../src/gull/game/m2';
import type { Results } from '../../src/gull/game/mission';
import { AllyState } from '../../src/gull/game/parade';
import { v3, type V3 } from '../../src/gull/game/world';
import { WATER } from './m1world';
import { Pilot } from './pilot';
import { realTown } from './realtown';

export class ParadePilot extends Pilot {
  declare readonly m: Mission2;
  log: string[] = [];
  results: Results | undefined;
  /** Every radio line said, with when. */
  said: { t: number; text: string }[] = [];
  passes = 0;

  note(s: string): void {
    const g = this.g.pos;
    this.log.push(`${this.m.elapsed.toFixed(1)}s (${g.e.toFixed(1)},${g.n.toFixed(1)},${g.h.toFixed(2)}) ${this.g.modeName()} ${s}`);
  }

  override step(c = {}, poop = false): void {
    super.step(c, poop);
    for (const e of this.m.takeEvents()) {
      if (e.type === 'finished') this.results = e.results;
      if (e.type === 'radio') this.said.push({ t: this.m.elapsed, text: e.text });
    }
  }

  /** Wait (looking at something, if given) until `until`, or the time is up. */
  wait(seconds: number, until: () => boolean, look?: () => V3): boolean {
    for (let i = 0; i < seconds * 60; i++) {
      if (until()) return true;
      if (look && this.g.mode !== Mode.Air) this.lookAt(look());
      this.step();
    }
    return until();
  }
}

export interface Flight {
  m: Mission2;
  p: ParadePilot;
}

export function fresh(seed = 1967): Flight {
  const m = new Mission2(realTown(WATER), seed).init();
  m.start();
  return { m, p: new ParadePilot(m) };
}

function fail(p: ParadePilot, why: string): false {
  p.note(`FAILED: ${why}`);
  return false;
}

/** The road under the column's line at `n` (m ODN). */
const roadH = (m: Mission2, n: number) => m.world.groundAt(paradeE(n), n);

/** Scout the Adjutant from the start (the station roof), then to the hotel roof. */
export function toTheRoost(f: Flight): boolean {
  const { m, p } = f;
  for (let i = 0; i < 10 * 60 && !m.voronova.tagged; i++) {
    p.lookAt(m.voronova.headPosition());
    p.step({ scout: true });
  }
  if (!m.voronova.tagged) return fail(p, 'Voronova never tagged');
  p.note('Voronova tagged');
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.landOn(m.roostPerch, 60)) return fail(p, 'not on the roost');
  p.note('on the roost');
  return true;
}

/**
 * One pass: wait (on the roost, or circling) until the column's head is about 18 m short of the stand's middle and
 * coming on, signal if the Wing is home, and fly the run down the column's line against the march, letting go on ON
 * TARGET while the column is between the lines. `aim` > 0 puts the run that far wide of the column (a missed pass);
 * (sitting2) `behind` brings it in from behind the column, with the march.
 */
export function aPass(f: Flight, aim = 0, behind = false): boolean {
  const { m, p } = f;
  const g = p.g;
  const mid = (M2.zoneSouth + M2.zoneNorth) / 2;
  const lead = 18;
  const ready = () => {
    const ahead = (mid - m.anchorN) * m.dir;
    const wing = m.allies.every((a) => a.state === AllyState.Follow) || m.allies.every((a) => a.isReady());
    return ahead > lead - 2 && ahead < lead + 2 && m.marchVelocity().n !== 0 && m.chaosTimer <= 0 && wing;
  };
  // Wait: on the roost if there, else circling over the river off the hotel.
  const hold = v3(-262, 360, 30);
  for (let i = 0; i < 300 * 60 && !ready(); i++) {
    if (g.mode === Mode.Air) {
      const de = hold.e - g.pos.e;
      const dn = hold.n - g.pos.n;
      const d = Math.hypot(de, dn);
      p.fly(Math.atan2(de, dn) + (d < 18 ? (Math.PI / 2) * (1 - d / 36) : 0), Math.max(-0.35, Math.min(0.35, (hold.h - g.pos.h) * 0.08)));
      p.step({ forward: g.airSpeed < 12, flap: hold.h - g.pos.h > 1.5 });
    } else p.step();
  }
  if (!ready()) return fail(p, 'the column never came on with the Wing ready');
  if (m.allies.some((a) => a.state !== AllyState.Follow)) {
    if (g.mode !== Mode.Ground || g.perch !== m.roostPerch) {
      if (!p.landOn(m.roostPerch, 60)) return fail(p, 'not back on the roost to signal');
      // Wait again for the moment, now on the roost.
      for (let i = 0; i < 200 * 60 && !ready(); i++) p.step();
    }
    m.signal();
    if (!m.allies.every((a) => a.state === AllyState.Follow)) return fail(p, 'the Wing did not come');
    p.note('signalled');
  }
  const flownDir = behind ? m.dir : -m.dir;
  const lineAt = (n: number) => paradeE(n) + aim;
  const startN = Math.max(m.anchorN, m.anchorN - m.dir * 6) * (flownDir > 0 ? 0 : 1) + Math.min(m.anchorN, m.anchorN - m.dir * 6) * (flownDir > 0 ? 1 : 0) - flownDir * 75;
  if (g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off');
  const runH = roadH(m, startN) + 14;
  if (!p.flyTo(v3(lineAt(startN - flownDir * 40), startN - flownDir * 40, runH + 3), 10, 60)) return fail(p, 'not lined up');
  if (!p.flyTo(v3(lineAt(startN), startN, runH + 3), 10, 60)) return fail(p, 'not at the start of the run');
  const endN = startN + flownDir * 190;
  let released = 0;
  const broken = m.brokenCount;
  for (let i = 0; i < 40 * 60 && Math.abs(g.pos.n - endN) > 8 && m.brokenCount === broken; i++) {
    const aheadN = g.pos.n + flownDir * 25;
    const dh = roadH(m, g.pos.n) + 14 - g.pos.h;
    const mark = m.dropPrediction();
    const ref = mark && !mark.onTarget ? mark.point : g.pos;
    const off = lineAt(ref.n) - ref.e + (lineAt(aheadN) - lineAt(g.pos.n));
    p.look(Math.atan2(off, aheadN - g.pos.n), Math.max(-0.35, Math.min(0.35, dh * 0.08)));
    const pred = m.dropPrediction();
    const press = aim === 0 ? !!pred?.onTarget && m.inZone() && g.payload > 0 && released < 2 : m.inZone() && g.payload > 0 && released < 2;
    if (press) {
      const before = m.stats.drops;
      p.step({ forward: g.airSpeed < 12 }, true);
      if (m.stats.drops > before) released++;
    } else p.step({ forward: g.airSpeed < 12, flap: dh > 1.5 });
  }
  for (let i = 0; i < 4 * 60 && m.brokenCount === broken; i++) p.step({ forward: true });
  p.passes++;
  p.note(`pass ${p.passes}: released ${released}, broken ${m.brokenCount > broken}`);
  return true;
}

/** Passes until the formation breaks (the first `wide` of them on purpose wide of the column). */
export function theStrike(f: Flight, wide = 0, most = 8): boolean {
  const { m, p } = f;
  for (let k = 0; k < most && m.brokenCount === 0; k++) if (!aPass(f, k < wide ? 9 : 0)) return false;
  return m.brokenCount > 0 || fail(p, `no strike in ${most} passes`);
}

/** The Order off the lectern while the parade is in chaos, and into the Dorothy May's pot. */
export function theOrder(f: Flight): boolean {
  const { m, p } = f;
  const g = p.g;
  const doc = () => m.document.pos;
  if (g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off');
  // In low from the river behind the stand, under its canopy (from above, the assist puts the gull on the canopy).
  if (!p.flyTo(v3(doc().e + 25, doc().n, doc().h + 4), 6, 40)) return fail(p, 'not behind the stand');
  if (!p.flyTo(v3(doc().e + 9, doc().n, doc().h + 1), 3, 20)) return fail(p, 'not at the stand');
  for (let i = 0; i < 15 * 60 && m.beak !== m.document; i++) {
    p.lookAt(doc(), false);
    if (/order/i.test(m.prompt()) && /^(\{interact\}|\[E\])/.test(m.prompt())) {
      m.interact();
      p.step();
      continue;
    }
    p.step(g.mode === Mode.Air ? { land: true } : {});
  }
  if (m.beak !== m.document) return fail(p, `no Order: ${m.prompt()}`);
  p.note('the Order');
  if (!p.takeOff()) return fail(p, 'no take-off with the Order');
  const pot = m.pot.pos;
  if (!p.flyTo(v3(pot.e, pot.n, pot.h + 8), 10, 90)) return fail(p, 'not at the Dorothy May');
  for (let i = 0; i < 25 * 60 && !m.delivered; i++) {
    p.lookAt(pot, false);
    if (m.dropInRange(m.document) && /^(\{interact\}|\[E\])/.test(m.prompt())) {
      m.interact();
      p.step();
      continue;
    }
    p.step(g.mode === Mode.Air ? { land: true } : {});
  }
  return m.delivered || fail(p, `not delivered: ${m.prompt()}`);
}

export function review(f: Flight, seconds = 60): boolean {
  const { p } = f;
  return p.wait(seconds, () => !!p.results) || fail(p, 'no review');
}

/** The whole file, quietly and competently. */
export function wholeFile(f: Flight, wide = 0): boolean {
  return toTheRoost(f) && theStrike(f, wide) && theOrder(f) && review(f);
}
