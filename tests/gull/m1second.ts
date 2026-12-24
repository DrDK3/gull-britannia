/**
 * File 1's second sitting, flown by a pilot that knows it (the player's inputs only: m1pilot.ts). What it knows is what
 * Mother says: they all come to a noise. The pasty for lunch; the carbon from the courier's elbow, whose shout takes
 * both soldiers up the lane; the carbon set down on the Custom House gutter; the mug and then the dispatch from a table
 * with nobody in earshot; and two journeys to the pot.
 */
import { M1, Mission1 } from '../../src/gull/game/m1';
import { Mode } from '../../src/gull/game/gull';
import { v3, type World } from '../../src/gull/game/world';
import { CovePilot, alongTheQuay, awayRoundTheTown, type Flight } from './m1pilot';

export function beginAgain(world: World, seed = 7, onBegin?: (m: Mission1) => void): Flight {
  const m = new Mission1(world, seed, 2).init();
  onBegin?.(m);
  m.start();
  return { p: new CovePilot(m), m };
}

/** To the Boat Float with whatever is in the beak, and hand it over at the pot. */
export function toThePot({ p, m }: Flight): boolean {
  const pot = m.pot.pos;
  p.cruiseTo(v3(pot.e, pot.n, pot.h + 3), 16, 90);
  const ok = p.pressWhen(/Deliver/, v3(pot.e, pot.n, pot.h + 1.6), 30);
  p.note(`handed over: ${ok}; tumbles so far ${m.stats.tumbles}`);
  return ok;
}

/** From above the table: down onto it, the mug off, and the dispatch in the beak. */
export function takeFromUnderTheMug({ p, m }: Flight, seconds = 14): boolean {
  const g = p.g;
  const T = () => m.dispatch.pos;
  for (let i = 0; i < seconds * 60; i++) {
    if (m.beak) return true;
    const t = T();
    const d = Math.hypot(t.e - g.pos.e, t.n - g.pos.n, t.h - g.pos.h);
    p.lookAt(v3(t.e, t.n, t.h + 0.6));
    if (/Tug|Snatch courier/.test(m.prompt()) && i % 12 === 0) m.interact();
    if (g.mode === Mode.Ground) p.step(d > 1.4 ? { forward: true } : {});
    else p.step({ back: g.speed() > Math.max(5.5, Math.min(12, 2 + 1.5 * d)) });
  }
  return !!m.beak;
}

export function theNoise(world: World, seed = 7, onBegin?: (m: Mission1) => void, lunch = true): Flight {
  const f = beginAgain(world, seed, onBegin);
  const { p, m } = f;
  p.takeOff();
  // Lunch, from the sill, eaten going away from the shouting.
  // (play10) Missed on two starts of twenty (16838, 103947): it goes round once more, as a player would. Without lunch
  // the file does not end, papers or no papers.
  const pasty = { ...m.pasty.pos };
  for (let go = 0; lunch && go < 3 && !m.beak; go++) {
    p.cruiseTo(v3(pasty.e + 6, pasty.n + 20, pasty.h + 7), 8, 90);
    p.note(`pasty: ${p.pressWhen(/Snatch pasty/, v3(pasty.e, pasty.n, pasty.h + 0.4), 20)}`);
    p.climbOut(Math.PI * 0.75, pasty.h + 14, 6);
  }
  if (lunch) m.eat();
  p.cruiseTo(v3(-300, -20, 26), 12, 30, 26);
  p.circle(24, 26);
  // The carbon: over the roofs from the south-west, off the barrel, and up.
  const c = m.carbon!;
  p.cruiseTo(v3(-360, 60, 26), 14, 60, 28);
  p.cruiseTo(v3(c.pos.e - 14, c.pos.n - 3, c.pos.h + 9), 6, 40, 20);
  p.note(`carbon: ${p.pressWhen(/Snatch carbon/, v3(c.pos.e, c.pos.n, c.pos.h + 0.4), 20)}; worst ${p.worst.toFixed(0)}`);
  const cried = p.t;
  p.climbOut(0.9, c.pos.h + 13, 6);
  // Onto the gutter with it, and set it down.
  const gp = m.gutterPerch.pos;
  p.cruiseTo(v3(gp.e + 12, gp.n + 14, gp.h + 4), 5, 12, gp.h + 5);
  p.note(`on the gutter: ${p.landOn(m.gutterPerch, 20)}, ${(p.t - cried).toFixed(0)} s after the cry; near ${[m.sentry, m.watch.corporal].map((x) => Math.hypot(x.pos.e - M1.table.e, x.pos.n - M1.table.n).toFixed(0)).join('/')}, ${m.sentry.stateName}/${m.watch.corporal.stateName}`);
  if (m.beak === c) m.interact();
  for (let i = 0; i < 40 * 60 && !m.nobodyNear(); i++) p.step();
  p.note(`the table: nobody near ${m.nobodyNear()}`);
  p.note(`dispatch: ${takeFromUnderTheMug(f)}; spotted ${m.stats.spotted}`);
  p.climbOut(alongTheQuay(m) + 0.15, m.dispatch.home.pos.h + 18, 10);
  awayRoundTheTown(p);
  toThePot(f);
  p.climbOut(-2.4, 24, 8);
  p.cruiseTo(v3(gp.e + 3, gp.n + 30, gp.h + 7), 8, 90, 32);
  p.note(`carbon again: ${p.pressWhen(/Snatch carbon/, v3(c.pos.e, c.pos.n, c.pos.h + 0.5), 25)}`);
  p.climbOut(-Math.PI / 4, gp.h + 12, 8);
  toThePot(f);
  p.circle(16, 14, () => !!p.results);
  return f;
}
