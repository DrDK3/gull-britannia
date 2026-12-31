// (proof3) Where the river's sheet is kept off low dry ground (src/render/dryGround.ts), on the real town.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dryGroundGeometry } from '../../src/render/dryGround';
import { MASK_MARGIN_M } from '../../src/render/water';
import { realTideDistance, realTown } from './realtown';

describe('low ground that is dry at every tide', () => {
  const at = realTideDistance();
  const town = realTown();
  const ground = (e: number, n: number) => town.groundAt(e, n);
  const g = dryGroundGeometry({ x: -900, y: -100, z: 1000, w: 900 }, at, ground, MASK_MARGIN_M)!;
  const p = g.getAttribute('position');
  const has = (e: number, n: number) => {
    for (let k = 0; k < p.count; k += 4) if (e >= p.getX(k) && e <= p.getX(k + 1) && -n <= p.getZ(k) && -n >= p.getZ(k + 2)) return true;
    return false;
  };
  it('covers Victoria Road and the market, and is a small plate', () => {
    for (const [e, n] of [[-490, 378], [-520, 372], [-460, 392]] as const) expect(has(e, n), `${e}, ${n}`).toBe(true);
    expect(p.count / 4).toBeLessThan(600);
  });
  it('never lies over the river or the bank the river is drawn on', () => {
    for (let k = 0; k < p.count; k += 4) for (let e = p.getX(k); e <= p.getX(k + 1); e += 2) for (const n of [-p.getZ(k), -p.getZ(k + 2)]) expect(at(e, n), `${e}, ${n}`).toBeLessThan(-MASK_MARGIN_M);
  });
  it('the river’s program has no `discard`, so what is hidden may be left out before it is worked', () => {
    const src = readFileSync('src/render/water.ts', 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/\bdiscard\b/);
    expect(src).toContain('if (dry) gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);');
  });
});
