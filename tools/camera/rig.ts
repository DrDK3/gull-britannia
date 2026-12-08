// The chase camera's boom (chaseCam.ts) for a gull at a point on the real town: where it stands and why.
//   npx tsx tools/camera/rig.ts <e> <n> <h above the top> <yaw rad> [pitch rad]
import { realTown } from '../../tests/gull/realtown';
import { ChaseRig, clearFraction, swingUp, type CamProbe } from '../../src/gull/view/chaseCam';
import { dirOf, insideSolid2d } from '../../src/gull/game/world';
import { buried, seen } from '../../tests/gull/cameraFrame';

const [e, n, dh, yaw, pitch = -0.15] = process.argv.slice(2).map(Number) as number[];
const w = realTown();
const probe: CamProbe = { top: (a, b) => w.cellTop(a, b), solid: (a, b, c) => w.solids.some((s) => c >= s.h0 && c <= s.h1 && insideSolid2d(s, a, b)) };
const target = { e: e!, n: n!, h: Math.max(w.cellTop(e!, n!), w.waterLevel) + dh! };
const look = dirOf(yaw!, pitch);
const rig = new ChaseRig();
let r = rig.update({ target, look, dist: 4.2, up: 0.87, dt: 1 / 60, snap: true, probe });
for (let i = 0; i < 30; i++) r = rig.update({ target, look, dist: 4.2, up: 0.87, dt: 1 / 60, probe });
const f = (x: number) => x.toFixed(2);
console.log(`target (${f(target.e)}, ${f(target.n)}, ${f(target.h)})  eye (${f(r.eye.e)}, ${f(r.eye.n)}, ${f(r.eye.h)}) top ${f(w.cellTop(r.eye.e, r.eye.n))}`);
console.log(`rise ${f(rig.rise)} pull ${f(rig.pull)} buried ${buried(w, r.eye, 0.05)} seen ${seen(w, r.eye, target, 0.3)}`);
for (const a of [0, 0.3, 0.6, 0.9, 1.2]) console.log(`  rise ${a}: clear ${f(clearFraction(target, swingUp(rig.off, a), probe))}`);
// The first point between the camera and the gull that is inside something.
{
  const a = r.eye;
  const b = target;
  const d = Math.hypot(b.e - a.e, b.n - a.n, b.h - a.h);
  for (let i = 1; i < d / 0.05; i++) {
    const t = (i * 0.05) / d;
    const q = { e: a.e + (b.e - a.e) * t, n: a.n + (b.n - a.n) * t, h: a.h + (b.h - a.h) * t };
    if (buried(w, q)) {
      console.log(`  in the way: (${f(q.e)}, ${f(q.n)}, ${f(q.h)}) top ${f(w.cellTop(q.e, q.n))}, ${f((1 - t) * d)} m from the gull`);
      break;
    }
  }
}
