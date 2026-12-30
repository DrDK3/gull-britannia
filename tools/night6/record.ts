/**
 * File 6's quiet way, flown by the tests' pilot (tests/gull/m6pilot.ts: a player's inputs only) and written down a step
 * at a time, for tools/night6/shoot.cjs to play again in the page and photograph (agent skies, O-131 part 5c).
 *   node_modules/.bin/tsx tools/night6/record.ts <out.json> [seed]
 */
import { writeFileSync } from 'node:fs';
import { fresh, intoHisHand, review, theDoze, theMoonSide, theRing } from '../../tests/gull/m6pilot';

const [out, seed = '1967'] = process.argv.slice(2);
if (!out) throw new Error('usage: record.ts <out.json> [seed]');
const f = fresh(+seed);
const { m, p } = f;
const steps: (number | string)[][] = [];
const acts: { at: number; fn: string; arg?: string }[] = [];
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const step = m.step.bind(m);
m.step = (dt, c, poop) => {
  const held = (Object.keys(c) as (keyof typeof c)[]).filter((k) => c[k] === true).join(' ');
  const look = [r3(m.gull.yaw), r3(m.gull.pitch)];
  step(dt, c, poop);
  const g = m.gull;
  steps.push([held, ...look, r3(g.pos.e), r3(g.pos.n), r3(g.pos.h), r3(g.vel.e), r3(g.vel.n), r3(g.vel.h), g.mode, r3(g.airSpeed), r3(g.roll), g.perch?.id ?? '']);
};
const interact = m.interact.bind(m);
m.interact = () => {
  acts.push({ at: steps.length, fn: 'interact' });
  return interact();
};
const press = m.press.bind(m);
m.press = (id) => {
  if (id !== 'interact') acts.push({ at: steps.length, fn: 'press', arg: id });
  return press(id);
};
const ok = theDoze(f) && intoHisHand(f) && theMoonSide(f) && theRing(f) && review(f);
writeFileSync(out, JSON.stringify({ seed: +seed, steps, acts, log: p.log }));
console.log(ok, steps.length, 'steps', acts.length, 'presses');
console.log(p.log.join('\n'));
