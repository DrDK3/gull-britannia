import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { MoverPose } from '../../src/gull/game/movers';
import type { SteamerRun } from '../../src/gull/game/steamer';
import { SteamerView } from '../../src/gull/view/steamerView';
import { PUFF_DETAIL } from '../../src/render/puff';

/**
 * The Duke's standing plume (reduced motion: every puff at its own fixed age). Each puff is drawn out along the wind
 * about as far as the next one stands, so the plume is one thing and no more: lying with steam up, eight puffs stand
 * under a second apart, and drawn out for the 2.5 s between puffs made they lay three deep in a hard dark ribbon.
 */
const WIND = { e: 5, n: 3 };

function standing(underWay: boolean, share: number): { n: number; drawn: number; apart: number } {
  PUFF_DETAIL.share = share;
  const ship = { solid: true, drawn: (_alpha: number, out: MoverPose) => out };
  const run = { sails: true, ship, wheel: 0, v: underWay ? 4 : 0, astern: false, underWay } as unknown as SteamerRun;
  const view = new SteamerView(run);
  view.sync(1, (e, n, h, out) => out.set(e, h, -n), 100, true, WIND);
  const mesh = view.group.children.find((o) => (o as THREE.InstancedMesh).isInstancedMesh) as THREE.InstancedMesh;
  const m = mesh.instanceMatrix.array;
  const w = Math.hypot(WIND.e, WIND.n);
  // Along the wind, in the scene (x = e, z = −n).
  const along = (x: number, z: number) => (x * WIND.e - z * WIND.n) / w;
  let [lo, hi, drawn] = [Infinity, -Infinity, 0];
  for (let k = 0; k < mesh.count; k++) {
    const at = along(m[k * 16 + 12]!, m[k * 16 + 14]!);
    lo = Math.min(lo, at);
    hi = Math.max(hi, at);
    drawn += Math.abs(along(m[k * 16 + 4]!, m[k * 16 + 6]!)) / mesh.count;
  }
  return { n: mesh.count, drawn, apart: (hi - lo) / (mesh.count - 1) };
}

describe('the Duke’s standing plume', () => {
  afterEach(() => {
    PUFF_DETAIL.share = 1;
  });

  for (const underWay of [false, true]) {
    for (const share of [1, 0.7]) {
      it(`${underWay ? 'under way' : 'lying'}, ${share === 1 ? 'every puff' : 'seven in ten'}: a puff is drawn out as far as the next, and no further`, () => {
        const p = standing(underWay, share);
        expect(p.n).toBeGreaterThanOrEqual(underWay ? 16 : 5);
        expect(p.drawn / p.apart).toBeGreaterThan(0.6);
        expect(p.drawn / p.apart).toBeLessThan(1.2);
      });
    }
  }
});
