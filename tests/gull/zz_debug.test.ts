import { it } from 'vitest';
import { fresh, takeTheWheel, boardTheFerry, theExchange, perch } from './m5pilot';
it('debug', () => {
  const f = fresh();
  const { m, p } = f;
  const w = m.watch;
  takeTheWheel(f);
  boardTheFerry(f);
  theExchange(f);
  p.takeOff();
  p.settleOn(perch(m, 'paddlebox:stbd'), 30);
  p.wait(300, () => w.s > 380);
  p.takeOff();
  p.settleOn(perch(m, 'gate'), 40);
  let last = ""; const out: string[] = [];
  for (let i = 0; i < 120 * 60; i++) {
    p.step();
    const st = `${w.krullPhase} dog=${w.dog.doing} k=${w.krull.stateName} step=${w.krull.routineStep} b=${w.borovsky.stateName} crust=${m.crust.state}`;
    if (st !== last) {
      out.push([m.elapsed.toFixed(1), st, w.krull.pos.e.toFixed(1), w.krull.pos.n.toFixed(1), 'dog', w.dog.pos.e.toFixed(1), w.dog.pos.n.toFixed(1)].join(' '));
      last = st;
    }
  }
  throw new Error(out.join("\n") + "\n" + p.log.join("\n"));
});
