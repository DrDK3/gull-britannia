/**
 * Fits the plane of the bare ground under each haunt that stands on something, and writes it to
 * src/gull/game/wildlifeGround.ts: run it after a haunt is moved.
 *   FAUNA_WRITE=1 npx vitest run tests/gull/wildlifeGround.test.ts
 */
import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GROUND } from '../../src/gull/game/wildlifeGround';
import { HAUNTS, RARE } from '../../src/gull/game/wildlifePlan';
import { realTownData } from '../fabric/realData';

it('the ground under the haunts', () => {
  const t = realTownData();
  const rows: string[] = [];
  const off: string[] = [];
  const r2 = (x: number, d: number) => +x.toFixed(d);
  const seen = new Set<string>();
  for (const h of [...HAUNTS, ...RARE.flatMap((r) => r.at)]) {
    if (h.on === 'air' || h.on === 'water' || h.on === 'mark' || h.on === 'deck' || h.on === 'mud') continue;
    const key = `${h.e},${h.n}`;
    if (seen.has(key)) continue;
    seen.add(key);
    let s0 = 0;
    let see = 0;
    let snn = 0;
    let she = 0;
    let shn = 0;
    let k = 0;
    // A square of points about the middle, so that the fit's sums part into one for each slope.
    for (let i = -4; i <= 4; i++) {
      for (let j = -4; j <= 4; j++) {
        const x = (i / 4) * h.r;
        const y = (j / 4) * h.r;
        const g = t.groundAt(h.e + x, h.n + y);
        s0 += g;
        k++;
        see += x * x;
        snn += y * y;
        she += x * g;
        shn += y * g;
      }
    }
    if (Math.abs((GROUND[key]?.[0] ?? -99) - s0 / k) > 0.4) off.push(key);
    rows.push(`  '${key}': [${r2(s0 / k, 2)}, ${r2(she / see, 3)}, ${r2(shn / snn, 3)}],`);
  }
  if (process.env.FAUNA_WRITE) {
    const src = `/** The bare ground under the wildlife's haunts: written by tests/gull/wildlifeGround.test.ts, not by hand. */\nexport const GROUND: Readonly<Record<string, readonly [number, number, number]>> = {\n${rows.join('\n')}\n};\n`;
    writeFileSync(new URL('../../src/gull/game/wildlifeGround.ts', import.meta.url), src);
  } else {
    expect(off, 'run it with FAUNA_WRITE=1').toEqual([]);
    expect(Object.keys(GROUND).length).toBe(rows.length);
  };
}, 200000);
