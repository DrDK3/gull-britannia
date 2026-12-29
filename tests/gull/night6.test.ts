import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { M6_CONDITIONS, M6_SUN_RATE } from '../../src/gull/game/m6';
import { T_TRAIN } from '../../src/gull/game/m6route';
import { nightLook, NIGHTS6 } from '../../src/gull/view/night6';
import { sunPosition } from '../../src/sim/env/sun';
import { RDYC_ORIGIN } from '../../src/sim/geo/projection';

const sun = (ms: number) => sunPosition(ms, RDYC_ORIGIN.lat, RDYC_ORIGIN.lon);

describe('File 6’s darker nights (D662)', () => {
  it('nobody meets them: the switch stands at today’s sky, which this table says nothing of', () => {
    expect(readFileSync(new URL('../../src/gull/app/game.ts', import.meta.url), 'utf8')).toMatch(/night6: Night6 = 'today';/);
    expect(nightLook('today', 0)).toBeUndefined();
  });

  it('each is darker than today’s at the gate and at the last train, and moves in between', () => {
    const t0 = Date.parse(M6_CONDITIONS.startTime);
    for (const n of NIGHTS6.slice(1)) {
      let was = nightLook(n, 0)!;
      expect(was.sunElevationDeg, n).toBeLessThan(sun(t0).elevationDeg - 5);
      expect(nightLook(n, T_TRAIN)!.sunElevationDeg, n).toBeLessThan(sun(t0 + T_TRAIN * 1000 * M6_SUN_RATE).elevationDeg - 5);
      expect(nightLook(n, T_TRAIN)!.sunElevationDeg, n).toBeLessThan(was.sunElevationDeg - 4);
      for (let t = 1; t <= 700; t++) {
        const now = nightLook(n, t)!;
        expect(Math.abs(now.sunElevationDeg - was.sunElevationDeg), `${n} ${t}`).toBeLessThan(0.03);
        expect(Math.abs(now.cloud! - was.cloud!), `${n} ${t}`).toBeLessThan(0.002);
        was = now;
      }
    }
  });

  it('late dusk opens at the true hour: the sun as it stood at Dartmouth at 22.05 BST that evening', () => {
    const real = sun(Date.parse('1967-06-16T21:05:00Z'));
    expect(nightLook('dusk', 0)!.sunElevationDeg).toBeCloseTo(real.elevationDeg, 0);
    expect(Math.abs(nightLook('dusk', 0)!.sunAzimuthDeg - real.azimuthDeg)).toBeLessThan(1);
  });
});
