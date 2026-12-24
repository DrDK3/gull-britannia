/**
 * File 5's second sitting, flown by a pilot that knows it (the player's inputs only: m5pilot.ts). The skipper's pasty
 * off the starboard paddle box, set down behind Krull's back while she crosses; the wheel, mid-river, and out from under Kulik;
 * a second pasty from Mrs Pascoe; and that one at Borovsky's gate while Krull has both hands in his pockets.
 */
import { Mode } from '../../src/gull/game/gull';
import { M5_WATER, Mission5 } from '../../src/gull/game/m5';
import { v3 } from '../../src/gull/game/world';
import { FerryPilot, boardTheFerry, fail, home, perch, review, theExchange, type Flight } from './m5pilot';
import { realTown } from './realtown';

export function beginAgain5(seed = 7, onBegin?: (m: Mission5) => void): Flight {
  const m = new Mission5(realTown(M5_WATER), seed, 2).init();
  onBegin?.(m);
  m.start();
  return { m, p: new FerryPilot(m) };
}

/** A pasty from a perch beside it. */
export function fetchLunch(f: Flight, at: 'paddlebox:stbd' | 'sill'): boolean {
  const { m, p } = f;
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, at), 150)) return fail(p, `not at ${at}`);
  if (!p.wait(4, () => /Snatch pasty/.test(m.prompt()))) return fail(p, `no pasty prompt: ${m.prompt()}`);
  p.press(/Snatch pasty/);
  p.note(`lunch from ${at}`);
  return m.coat!.isLunch(m.beak) || fail(p, 'no pasty in the beak');
}

/** Lunch set down behind Krull, and a button gone; or away (`leave`) as soon as it is down, before anybody looks. */
export function serveLunch(f: Flight, leave = false): boolean {
  const { m, p } = f;
  const c = m.coat!;
  const before = c.buttons;
  if (!p.chase(() => c.feedAt(), 4, 12, 150)) return fail(p, 'never reached Krull');
  // Down behind him, and let it go as soon as the screen offers it.
  let down = false;
  for (let i = 0; i < 20 * 60 && !down; i++) {
    down = p.press(/Set lunch down/);
    if (down || p.g.mode === Mode.Snap) {
      if (!down) p.step();
      continue;
    }
    const s = c.feedAt();
    p.lookAt(s);
    if (p.g.mode === Mode.Air) p.step({ land: true, back: Math.hypot(s.e - p.g.pos.e, s.n - p.g.pos.n) < 3 });
    else p.step({ forward: true });
  }
  if (!down) return fail(p, `no prompt to set lunch down: ${m.prompt()}`);
  p.note(`lunch is served; Krull ${m.watch.krull.stateName}, seen coming ${c.lifts}`);
  if (leave) return p.takeOff() || fail(p, 'no take-off from the deck');
  return p.wait(25, () => c.buttons < before, () => m.watch.dog.pos) || fail(p, `she did not eat it: ${m.watch.dog.doing}`);
}

/**
 * (play10, B-9) The short way, and the one the screen gives a gull that is quick with the first lunch: both of them while
 * she crosses, the second down the river and back before mid-river; then the wheel, the circle, and the post off the
 * dog there and then.
 */
export function twoLunches(seed = 7, onBegin?: (m: Mission5) => void): Flight {
  const f = beginAgain5(seed, onBegin);
  const { m, p } = f;
  if (!fetchLunch(f, 'paddlebox:stbd') || !p.takeOff() || !serveLunch(f)) return f;
  p.note(`next: ${m.prompt()}`);
  if (!fetchLunch(f, 'sill') || !p.takeOff() || !serveLunch(f)) return f;
  p.note(`coat open, Krull ${m.watch.krullPhase}: ${m.prompt()}`);
  if (!theWheel(f) || !boardTheFerry(f) || !theExchange(f)) return f;
  p.note(`out of the circle in ${(m.leftCircleAt - m.exchangeAt).toFixed(2)} s`);
  if (!p.takeOff() || !p.settleAt(() => m.film.pos, 60)) return fail(p, 'not down by the dog'), f;
  return theFilm(f);
}

/** The wheel off the inn's roof. */
function theWheel(f: Flight): boolean {
  const { m, p } = f;
  if (p.g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off for the wheel');
  // ({land} at the marker comes down beside the wheel, which is not the roof's own perch.)
  if (!p.settleOn(perch(m, 'inn'), 90) && !(m.gull.mode === Mode.Ground && Math.hypot(m.wheel.pos.e - m.gull.pos.e, m.wheel.pos.n - m.gull.pos.n) < 3)) return fail(p, 'not back on the inn roof');
  return (p.walkTo(() => m.wheel.pos, 0.6, 5) && p.wait(3, () => /Take the wheel/.test(m.prompt())) && p.press(/Take the wheel/)) || fail(p, `no wheel: ${m.prompt()}`);
}

/** The long way, as it was: the wheel after the first lunch, and the second at Borovsky's gate. */
export function lunchAtTheGate(seed = 7, onBegin?: (m: Mission5) => void): Flight {
  const f = beginAgain5(seed, onBegin);
  const { m, p } = f;
  const w = m.watch;
  if (!fetchLunch(f, 'paddlebox:stbd') || !p.takeOff() || !serveLunch(f, true)) return f;
  // The wheel, while she eats it.
  // ({land} at the marker comes down beside the wheel, which is not the roof's own perch.)
  if (!p.settleOn(perch(m, 'inn'), 90) && !(m.gull.mode === Mode.Ground && Math.hypot(m.wheel.pos.e - m.gull.pos.e, m.wheel.pos.n - m.gull.pos.n) < 3)) return fail(p, 'not back on the inn roof'), f;
  if (!p.walkTo(() => m.wheel.pos, 0.6, 5) || !p.wait(3, () => /Take the wheel/.test(m.prompt())) || !p.press(/Take the wheel/)) return fail(p, `no wheel: ${m.prompt()}`), f;
  if (m.coat!.buttons !== 1) return fail(p, 'she did not eat the first'), f;
  if (!boardTheFerry(f) || !theExchange(f)) return f;
  p.note(`out of the circle in ${(m.leftCircleAt - m.exchangeAt).toFixed(2)} s`);
  // Mrs Pascoe's, and back to the steamer's saloon roof, out of everybody's sight, until Borovsky has the dog.
  if (!fetchLunch(f, 'sill')) return f;
  if (!p.takeOff() || !p.settleOn(perch(m, 'steamer:box'), 200)) return fail(p, 'not on the steamer'), f;
  p.wait(200, () => w.gateHold || w.krullPhase === 'halt', () => w.dog.pos);
  p.note(`Krull at ${w.krullPhase}`);
  if (!p.takeOff() || !serveLunch(f)) return f;
  return theFilm(f);
}

/** Off the deck with it at once, low down the river: nobody aboard is given time to look twice. */
function homeFromTheDeck(f: Flight): boolean {
  const { m, p } = f;
  if (!p.takeOff()) return fail(p, 'no take-off with the film');
  for (const wp of [v3(-60, 900, m.world.waterLevel + 8), v3(-200, 600, m.world.waterLevel + 10)]) if (!p.chase(() => wp, 0, 12, 120)) return fail(p, `lost on the way home at ${wp.e},${wp.n}`);
  return p.deliver(150) || fail(p, 'not delivered');
}

/** The film out of the open coat, home with it, and the review. */
function theFilm(f: Flight): Flight {
  const { m, p } = f;
  const w = m.watch;
  if (!p.walkTo(() => w.dog.collar(), 1.0, 8) || !p.wait(6, () => /film/.test(m.prompt()), () => w.dog.collar()) || !p.press(/film/)) return fail(p, `no film: ${m.prompt()}`), f;
  p.note(`the film, ${m.filmHow}, Krull ${w.krullPhase}`);
  if (w.krullAboard ? homeFromTheDeck(f) : home(f)) review(f);
  return f;
}

/**
 * Mid-river missed on the way out, the wheel never lifted, and Mother's advice taken as she gives it: the dog's other
 * lunch meanwhile, the wheel on the return crossing, and the film from the halt before the 07.05.
 */
export function theReturnAgain(seed = 7): Flight {
  const f = beginAgain5(seed);
  const { m, p } = f;
  const w = m.watch;
  if (!fetchLunch(f, 'paddlebox:stbd') || !p.takeOff() || !serveLunch(f, true)) return f;
  if (!p.settleOn(perch(m, 'steamer:box'), 90)) return fail(p, 'not on the steamer'), f;
  if (!p.wait(300, () => m.second)) return fail(p, 'the exchange was not put to the return'), f;
  p.note('put to the return');
  if (!fetchLunch(f, 'sill') || !p.takeOff() || !serveLunch(f)) return f;
  p.note(`coat open, Krull ${w.krullPhase}: ${m.prompt()}`);
  if (!p.takeOff() || (!p.settleOn(perch(m, 'inn'), 90) && p.g.mode !== Mode.Ground)) return fail(p, 'not back on the inn roof'), f;
  if (!p.walkTo(() => m.wheel.pos, 0.6, 5) || !p.wait(3, () => /Take the wheel/.test(m.prompt())) || !p.press(/Take the wheel/)) return fail(p, `no wheel: ${m.prompt()}`), f;
  p.note('the wheel');
  if (!boardTheFerry(f) || !theExchange(f)) return f;
  p.note('exchanged on the return');
  if (!p.takeOff() || !p.settleAt(() => m.film.pos, 60)) return fail(p, 'not down by the dog'), f;
  return theFilm(f);
}
