/**
 * File 3's second sitting, flown by a pilot that knows it (the player's inputs only: m3pilot.ts). Osipov will not count
 * gulls, so he is sent to look at something: the sardine-tin lid from under the photographer's eye as he winds on, let
 * go on the station's roof, and the ledge under the wall until the tower's glass has found it.
 */
import { M3_SECOND, M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { v3 } from '../../src/gull/game/world';
import { FloatPilot, RIVER_NORTH, RIVER_SOUTH, type Flight } from './m3pilot';
import { realTown } from './realtown';

export function beginAgain(seed = 7, onBegin?: (m: Mission3) => void): Flight {
  const m = new Mission3(realTown(M3_WATER), seed, 2).init();
  onBegin?.(m);
  m.start();
  return { p: new FloatPilot(m), m };
}

export function theLid(seed = 7, onBegin?: (m: Mission3) => void): Flight {
  const f = beginAgain(seed, onBegin);
  const { p, m } = f;
  p.takeOff();
  const lid = m.sardineLid;
  // The ledge under the wall first, out of everybody's eye, until Borovsky is at the Boat Float's rail (the far end of
  // his walk) or on his way there, and the photographer is about to wind on.
  const wall = m.perches.find((x) => x.id === 'wall')!;
  p.route(RIVER_NORTH, 6, 40);
  p.note(`first the ledge: ${p.settleOn(wall, 30)}`);
  const b = m.borovsky;
  const ph = m.photographer;
  p.wait(120, () => b.routineStep === 3 && b.atStep && b.stepTimeLeft > 1 && ph.routineStep === 0 && ph.atStep && ph.stepTimeLeft < 4.5);
  p.takeOff();
  p.cruiseTo(v3(-258, 374, 5), 4, 10, 5);
  p.note(`photographer ${m.photographer.routineLabels()[m.photographer.routineStep]}; Borovsky ${Math.hypot(m.borovsky.pos.e - lid.pos.e, m.borovsky.pos.n - lid.pos.n).toFixed(0)} m off`);
  p.note(`lid: ${p.pressWhen(/Snatch sardine-tin lid/, () => v3(lid.pos.e, lid.pos.n, lid.pos.h + 0.4), 20)}; shouts ${m.stats.shouts}`);
  p.climbOut(0.4, lid.pos.h + 8, 5);
  const r = M3_SECOND.roof;
  const h = m.world.footAt(r.e, r.n);
  p.note(`let go: ${p.pressWhen(/Let the lid go/, () => v3(r.e, r.n, h + 3), 25)}`);
  p.cruiseTo(v3(-258, 372, 3), 4, 20, 3);
  p.note(`the ledge: ${p.settleOn(wall, 30)}; lid out ${m.lidSetOut()}`);
  const ok = p.wait(200, () => m.secondStage() === 'go');
  p.note(`go: ${ok}; glass ${p.glass()}; boat ${m.watch.boat}`);
  p.note(`on the wheelhouse: ${p.dashToBoat()}; glass ${p.glass()}`);
  p.note(`tin: ${p.takeTin()}; read ${m.readByTower}`);
  // (ninth, Z-11) It has been polished: over the north of the Boat Float to the river, under the wall, and the weed.
  p.climbOut(Math.atan2(1, 1.4), 6.5, 6);
  p.route([v3(-300, 414, 7), v3(-276, 416, 6.5), v3(-256, 402, 5)], 6, 40);
  p.note(`the ledge with the tin: ${p.settleOn(wall, 30)}; glints ${m.glints}`);
  m.press('interact');
  p.note(`dull: ${p.wait(20, () => m.dulled)}`);
  p.takeOff();
  p.route(RIVER_SOUTH, 6, 40);
  p.home();
  p.awaitReview();
  return f;
}

