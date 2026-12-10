// The chase camera in the old town's narrow streets (review 3, T-4), without a renderer: how near the camera comes to a
// flying gull held still at each place (and at points round it, every way), with and without the lift over the eaves.
//   npx tsx tools/frontdoor2/streets.ts
import { realTown } from '../../tests/gull/realtown';
import { ChaseRig, CHASE_DIST } from '../../src/gull/view/chaseCam';
import { insideSolid2d } from '../../src/gull/game/world';

const w = realTown();
// [name, e, n, height (m ODN, as the review's S.at)]
export const STREETS: [string, number, number, number][] = [
  ['k05 Lower Street', -340, 300, 6],
  ['k05b Lower Street west', -371, 324, 7],
  ['x02 Seven Stars', -389, 336, 7],
  ['Higher Street by the Cherub', -378, 268, 8],
  ['Foss Street', -446, 460, 8],
  ['Duke Street', -392, 409, 8],
];
const probe = { top: (e: number, n: number) => w.cellTop(e, n), solid: (e: number, n: number, h: number) => w.solids.some((s) => h >= s.h0 && h <= s.h1 && insideSolid2d(s, e, n)) };
for (const [name, e0, n0, h] of STREETS) {
  for (const lift of [false, true]) {
    const ds: number[] = [];
    for (let de = -6; de <= 6; de += 2) {
      for (let dn = -6; dn <= 6; dn += 2) {
        const target = { e: e0 + de, n: n0 + dn, h: h + 0.3 };
        // A gull in the air, low over the street: clear of the scenery by half a metre (the review's poses were so).
        if (target.h < w.cellTop(target.e, target.n) + 0.5) continue;
        for (let hd = 0; hd < 360; hd += 45) {
          const yaw = (hd * Math.PI) / 180;
          const p = -0.12;
          const look = { e: Math.sin(yaw) * Math.cos(p), n: Math.cos(yaw) * Math.cos(p), h: Math.sin(p) };
          const rig = new ChaseRig();
          let r = { eye: target, aimAhead: 0 };
          for (let i = 0; i < 90; i++) r = rig.update({ target, look, dist: CHASE_DIST, up: 0.45 + CHASE_DIST * 0.1, dt: 1 / 60, probe, lift });
          ds.push(Math.hypot(r.eye.e - target.e, r.eye.n - target.n, r.eye.h - target.h));
        }
      }
    }
    ds.sort((a, b) => a - b);
    const close = ds.filter((d) => d < 2.5).length;
    console.log(`${name.padEnd(28)} lift ${lift ? 'on ' : 'off'}  poses ${ds.length}  under 2.5 m: ${close}  nearest ${ds[0]?.toFixed(2)} m  median ${ds[ds.length >> 1]?.toFixed(2)} m`);
  }
}
