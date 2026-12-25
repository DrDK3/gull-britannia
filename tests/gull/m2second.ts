/**
 * (sitting2, D327) File 2 sat a second time, flown on the real, baked town by a pilot that knows it, with the player's
 * inputs only: the glasses fetched from the table while nobody is at it and let go over the river, then the Wing, the
 * column and the two hitches; or the glasses left where they are, and the Wing brought in from the end nobody is
 * looking at. With the narrator attached, as the game has it.
 */
import { Mode } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { M2, type Mission2 } from '../../src/gull/game/m2';
import { TABLE } from '../../src/gull/game/m2second';
import { Narrator } from '../../src/gull/game/narrator';
import { v3 } from '../../src/gull/game/world';
import { ParadePilot, aPass, review, type Flight } from './m2real';
import { layFile } from './stranger';

export function beginAgain2(seed: number): Flight {
  const m = layFile('m2', { seed, sitting: 2 }).m as Mission2;
  new Narrator(m).attach();
  m.start();
  return { m, p: new ParadePilot(m) };
}

function fail(p: ParadePilot, why: string): false {
  p.note(`FAILED: ${why}`);
  return false;
}

/** The sentry with the glasses, tagged from the station roof. */
export function theSentry(f: Flight): boolean {
  const { m, p } = f;
  for (let i = 0; i < 10 * 60 && !m.osipov.tagged; i++) {
    p.lookAt(m.osipov.headPosition());
    p.step({ scout: true });
  }
  return m.osipov.tagged || fail(p, 'Osipov never tagged');
}

/** To the pile, wait for the table to be left, over to it, and out over the river with the glasses. */
export function theGlasses(f: Flight): boolean {
  const { m, p } = f;
  const g = p.g;
  const plan = m.again!;
  // Knocked out of the beak on the way (a cap, a shoo) they are tidied back to the table, and it is all to do again.
  for (let k = 0; k < 5 && !plan.gone; k++) {
    if (g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off');
    if (!p.landOn(m.perchById('pile'), 60)) return fail(p, 'not on the pile');
    if (!p.wait(120, () => plan.unattended(), () => v3(TABLE.e, TABLE.n, plan.glasses.home.pos.h))) return fail(p, 'the table was never left');
    if (g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off');
    for (let i = 0; i < 12 * 60 && m.beak !== plan.glasses && plan.glasses.state === ItemState.Placed; i++) {
      p.lookAt(plan.glasses.pos, false);
      if (/^(\{interact\}|\[E\])/.test(m.prompt()) && m.findGrabbable() === plan.glasses) m.interact();
      p.step(g.mode === Mode.Air ? { land: true } : {});
    }
    if (m.beak !== plan.glasses) continue;
    p.note('the glasses');
    // Turned to the river before it leaves the table: the other way is over the stand.
    const river = v3(M2.pile.e + 14, M2.pile.n, 6);
    p.wait(1.2, () => false, () => river);
    if (g.mode !== Mode.Air) p.takeOff();
    if (p.flyTo(v3(M2.pile.e + 14, M2.pile.n, 8), 5, 30) && m.beak === plan.glasses) m.interact();
    p.wait(3, () => plan.gone);
  }
  if (!plan.gone) return fail(p, 'the glasses are not in the river');
  p.note('the glasses are gone');
  return p.landOn(m.roostPerch, 60) || fail(p, 'not on the roost');
}

/** The two hitches in the chaos, and the Order into the pot. */
export function theHitches(f: Flight): boolean {
  const { m, p } = f;
  const g = p.g;
  const doc = () => m.document.pos;
  if (g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off');
  if (!p.flyTo(v3(doc().e + 25, doc().n, doc().h + 4), 6, 40)) return fail(p, 'not behind the stand');
  if (!p.flyTo(v3(doc().e + 9, doc().n, doc().h + 1), 3, 20)) return fail(p, 'not at the stand');
  for (let i = 0; i < 12 * 60 && m.beak !== m.document && m.objectiveState('document') === 'active'; i++) {
    p.lookAt(doc(), false);
    if (/^\{interact\} Slip/.test(m.prompt())) m.interact();
    p.step(g.mode === Mode.Air ? { land: true } : {});
  }
  if (m.beak !== m.document) return fail(p, `no Order: ${m.prompt()}`);
  p.note('the Order');
  if (!p.takeOff()) return fail(p, 'no take-off with the Order');
  const pot = m.pot.pos;
  if (!p.flyTo(v3(pot.e, pot.n, pot.h + 8), 10, 90)) return fail(p, 'not at the Dorothy May');
  for (let i = 0; i < 25 * 60 && !m.delivered; i++) {
    p.lookAt(pot, false);
    if (m.dropInRange(m.document) && /^(\{interact\}|\[E\])/.test(m.prompt())) m.interact();
    p.step(g.mode === Mode.Air ? { land: true } : {});
  }
  return m.delivered || fail(p, `not delivered: ${m.prompt()}`);
}

/** Passes and hitches until the Order is home, the launch has gone, or `most` passes have been flown. */
function theRest(f: Flight, most = 6, behind = false): boolean {
  const { m, p } = f;
  for (let k = 0; k < most && !m.delivered && !m.lostTo; k++) {
    const broken = m.brokenCount;
    if (!aPass(f, 0, behind)) return false;
    if (m.brokenCount > broken && theHitches(f)) break;
  }
  return m.delivered || fail(p, 'not delivered');
}

/** The whole file by its usual way. */
export function withoutGlasses(seed: number): Flight {
  const f = beginAgain2(seed);
  if (theSentry(f) && theGlasses(f) && theRest(f)) review(f);
  return f;
}

/** The other way: the glasses let be, and the Wing brought in from the end nobody is looking at: behind the column. */
export function theBlindEnd(seed: number): Flight {
  const f = beginAgain2(seed);
  const { m, p } = f;
  if (theSentry(f) && p.takeOff() && p.landOn(m.roostPerch, 60) && theRest(f, 6, true)) review(f);
  return f;
}

/** One pass as the first sitting taught it: against the march, and into the glasses. */
export function theWatchedEnd(seed: number): Flight {
  const f = beginAgain2(seed);
  const { m, p } = f;
  if (p.takeOff() && p.landOn(m.roostPerch, 60)) aPass(f);
  return f;
}
