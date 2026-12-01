import { it } from 'vitest';
import { FRAME } from '../../src/gull/game/m4boat';
import { fresh, homeWithTheWheel, inWithTheStores, outWithTheStores, review, takeTheWheel } from './m4pilot';

it('dev', () => {
  const f = fresh();
  const b = f.m.watch.borovsky;
  f.m.watchers.push({
    step: () => {
      const t = f.m.elapsed;
      if (t > 110 && t < 123 && Math.round(t * 60) % 30 === 0) {
        const r = f.m.watch.ratings[0]!; const rl = FRAME.local(r.pos); console.log('R', r.stateName, r.routineStep, r.atStep, rl.a.toFixed(1), rl.c.toFixed(1), r.stepTimeLeft.toFixed(1), JSON.stringify(FRAME.local(f.m.gull.pos)));
        const l = FRAME.local(b.pos);
        console.log(t.toFixed(2), 'B', b.stateName, b.routineStep, b.atStep, l.a.toFixed(1), l.c.toFixed(1), ((b.facingYaw() * 180) / Math.PI).toFixed(0), b.suspicion.toFixed(0), b.seesGull, b.noticing);
      }
    },
  });
  const ok = inWithTheStores(f) && takeTheWheel(f) && outWithTheStores(f) && homeWithTheWheel(f) && review(f);
  console.log(ok, f.p.results?.total, f.p.results?.grade, f.p.results?.approach?.id, '\n' + f.p.log.join('\n'));
}, 120000);
