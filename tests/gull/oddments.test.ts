// Agent oddments: rules of its mends that can be held without a browser.
import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ROOF_ENDS, roofShade } from '../../src/render/landmarks';
import { kingswearPlatform } from '../../src/render/landmarks67/kingswear';
import { setRoofPlan } from '../../src/render/landmarks67/kingswearPlatform';
import { CANOPY, CANOPY_FORM, SHED, platformLevel, trainShedSolids } from '../../src/render/railway';
import { Atlas } from '../../src/gull/view/art4';
import { paintJobs } from '../../src/gull/view/batteryInside';
import { LOCKERS, lockerDoorOf, paintBelow } from '../../src/gull/view/s197Below';
import { M1 } from '../../src/gull/game/m1';
import { LEADED_GABLES, SLATED_BLOCKS } from '../../src/render/layout67/plan';
import { buildTown } from '../fabric/facadeAudit';
import { realTownData } from '../fabric/realData';

describe("the shade of Kingswear's roofs on Smooth (item 18)", () => {
  const t = realTownData();
  const kp = kingswearPlatform(t.features.railway!, t.groundAt)!;
  const top = platformLevel(kp.main, kp.prof, kp.platform!);
  const { boxes } = trainShedSolids(kp.main, kp.prof, kp.platform!, top);
  /** Whether anything solid of the roofs, walls and valances stands between a place and the sun. */
  const blocked = (at: readonly [number, number, number], sun: readonly [number, number, number]) =>
    boxes.some((b) => {
      const c = Math.cos(b.heading);
      const s = Math.sin(b.heading);
      const de = at[0] - b.e;
      const dn = at[1] - b.n;
      let lo = 0;
      let hi = Infinity;
      for (const [o, d, r] of [
        [de * c - dn * s, sun[0] * c - sun[2] * s, b.hx],
        [de * s + dn * c, sun[0] * s + sun[2] * c, b.hz],
        [at[2] - (b.h0 + b.h1) / 2, sun[1], (b.h1 - b.h0) / 2],
      ] as const) {
        if (Math.abs(d) < 1e-9) {
          if (Math.abs(o) > r) return false;
          continue;
        }
        const [p, q] = [(-r - o) / d, (r - o) / d];
        lo = Math.max(lo, Math.min(p, q));
        hi = Math.min(hi, Math.max(p, q));
      }
      return lo < hi;
    });

  it('has the ends of the shed and the canopy as they are built', () => {
    expect(ROOF_ENDS).toEqual({ shed: SHED.to, canopy: CANOPY.to, near: CANOPY_FORM.nearW });
  });

  it('says what the roofs as built say, place by place, from morning to evening', () => {
    setRoofPlan(kp, top);
    let same = 0;
    let all = 0;
    let dark = 0;
    for (const elevation of [12, 25, 40, 55, 63])
      for (let azimuth = 70; azimuth <= 290; azimuth += 20) {
        const c = Math.cos((elevation * Math.PI) / 180);
        const sun = [c * Math.sin((azimuth * Math.PI) / 180), Math.sin((elevation * Math.PI) / 180), c * Math.cos((azimuth * Math.PI) / 180)] as const;
        for (let s = 2; s < 99; s += 3.1) {
          const q = kp.at(s);
          for (let w = 2; w < q.far - 0.3; w += 0.8) {
            const at = [q.p.e + q.re * w, q.p.n + q.rn * w, top + 0.02] as const;
            const shade = roofShade(at, sun) === 0;
            all++;
            if (shade) dark++;
            if (shade === blocked(at, sun)) same++;
          }
        }
      }
    expect(dark / all).toBeGreaterThan(0.4);
    expect(dark / all).toBeLessThan(0.97);
    expect(same / all).toBeGreaterThan(0.92);
  });
});

describe("File 1's first frame (item 13)", () => {
  it('has no roof of bright tile, and no painted gable over a neighbour\'s slope, before the nest', () => {
    const near: { roof: boolean; c: [number, number, number] }[] = [];
    buildTown().fixed.traverse((o) => {
      const m = o as THREE.Mesh;
      const g = m.geometry;
      if (!m.isMesh || m.name !== 'buildings' || !g.getAttribute('aWall')) return;
      const p = g.getAttribute('position');
      const c = g.getAttribute('color');
      const w = g.getAttribute('aWall');
      for (let i = 0; i + 2 < p.count; i += 3) {
        const e = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
        const n = -(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
        if (e < -311 || e > -290 || n < M1.nest.n + 2 || n > M1.nest.n + 35) continue;
        near.push({ roof: w.getZ(i) === 0, c: [c.getX(i), c.getY(i), c.getZ(i)] });
      }
    });
    const roofs = near.filter((x) => x.roof);
    expect(roofs.length).toBeGreaterThan(8);
    for (const x of roofs) expect(x.c[0] / x.c[2]).toBeLessThan(1.45);
    // The gable of 3114 over 3118's two slopes is lead: there is some, and it is darker than any painted wall about it.
    expect(near.some((x) => !x.roof && Math.abs(x.c[0] - 0.135) < 1e-3)).toBe(true);
    for (const num of LEADED_GABLES) expect(SLATED_BLOCKS.has(num)).toBe(false);
  });
});

describe('the blank things (item 16)', () => {
  const sheets: [string, number, (a: Atlas) => void][] = [
    ['the battery', 1024, (a) => void paintJobs(a)],
    ['S-197 below', 2048, paintBelow],
  ];
  it.each(sheets)('%s has every picture in a place of its own on its sheet', (_, size, lay) => {
    const a = new Atlas(size, size);
    lay(a);
    const all = [...a.regions];
    expect(all.length).toBeGreaterThan(15);
    const over: string[] = [];
    for (const [i, [name, p]] of all.entries()) {
      if (p.x < 0 || p.y < 0 || p.x + p.w > size || p.y + p.h > size) over.push(name);
      for (const [other, q] of all.slice(i + 1)) if (p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h) over.push(`${name} on ${other}`);
    }
    expect(over).toEqual([]);
  });

  it('deals the lockers their doors with no two alike side by side', () => {
    for (let k = 1; k < LOCKERS; k++) expect(lockerDoorOf(k)).not.toBe(lockerDoorOf(k - 1));
  });
});
