/**
 * The foreshore under the South Embankment and the berth at the station's pontoon at File 3's low tide (X-17,
 * src/render/layout67/foreshore.ts), on the real town: water under the pontoon and under the ferry, mud that falls
 * from the wall to the river with no bank and no pool, and everything the files stand on where it was.
 */
import { describe, expect, it } from 'vitest';
import { physicsGround } from '../../src/app/geoLoader';
import { M1 } from '../../src/gull/game/m1';
import { M3_WATER } from '../../src/gull/game/m3';
import { STATION_PIER } from '../../src/gull/game/stationPier';
import { boatfloatDepth } from '../../src/render/boatfloatPlan';
import { EMBANKMENT_FACE, FORESHORE, MUD, layForeshore, offTheWall } from '../../src/render/layout67/foreshore';
import { feetInput, realTownData } from '../fabric/realData';
import { realTown } from './realtown';

const t = realTownData();
const s = t.town.spec;
const cell = (e: number, n: number) => Math.floor((n - s.n0) / s.cell) * s.nx + Math.floor((e - s.e0) / s.cell);
const drawn = feetInput(t).feetAt;
/** (e, n) `d` m out from the wall at local n. */
const face = (n: number): number => {
  for (let k = 1; k < EMBANKMENT_FACE.length; k++) {
    const [a, b] = [EMBANKMENT_FACE[k - 1]!, EMBANKMENT_FACE[k]!];
    if (n >= a[1] && n <= b[1]) return a[0] + ((b[0] - a[0]) * (n - a[1])) / (b[1] - a[1]);
  }
  return NaN;
};

describe("the Embankment's foreshore at File 3's low water", () => {
  it('is measured at the lowest water any file plays at', () => {
    expect(M3_WATER).toBeCloseTo(-2.42, 2);
  });

  it("follows the quay wall's own line", () => {
    const wall = t.quays.find((q) => q.line.some((p) => Math.hypot(p[0] + 271.7, p[1] - 122) < 0.6))!;
    expect(wall).toBeTruthy();
    for (const [e, n] of EMBANKMENT_FACE) expect(Math.min(...wall.line.map((p) => Math.hypot(p[0] - e, p[1] - n))), `(${e}, ${n})`).toBeLessThan(0.2);
  });

  it('floats the pontoon, and the ferry at its river face', () => {
    const P = STATION_PIER.pontoon;
    // Along the pontoon and across it, and on out over the ferry's berth (9 m off the river face).
    for (let u = -P.length / 2 - 4; u <= P.length / 2 + 4; u += 1) {
      for (let v = -P.width / 2; v <= P.width / 2 + 9; v += 1) {
        const [e, n] = STATION_PIER.at(u, v);
        const water = M3_WATER - drawn(e, n);
        expect(water, `water at (${e.toFixed(1)}, ${n.toFixed(1)}), ${v.toFixed(1)} m across`).toBeGreaterThan(v > P.width / 2 ? 2 : 0.6);
      }
    }
  });

  it('leaves nothing dry at the outer end of the bridge', () => {
    const [e, n] = STATION_PIER.bridge.pontoon;
    expect(drawn(e, n)).toBeLessThan(M3_WATER - 0.6);
  });

  it('falls from the wall with no step, no bank and no pool cut off', () => {
    const skipped: string[] = [];
    for (let n = FORESHORE.from + FORESHORE.ease; n <= FORESHORE.to - FORESHORE.ease; n += 2) {
      // The four landings of the wall's own steps are drawn on the ground they were on.
      if ([[136, 160], [175, 185], [192, 204], [252, 272]].some(([a, b]) => n > a! && n < b!)) {
        skipped.push(String(n));
        continue;
      }
      let last = Infinity;
      let wet = false;
      for (let d = 1.5; d <= 55; d += 1) {
        const [e, m] = [face(n) + d, n];
        const h = drawn(e, m);
        // Never rises on the way out by more than the grid's own unevenness: no bank, so no pool behind one.
        // (The outfall off the Boat Float's bridge has sides, which a line straight out from the wall crosses aslant.)
        if (n < 386 || n > 414) expect(h, `rises at (${e.toFixed(1)}, ${m}), ${d} m out`).toBeLessThan(last + 0.3);
        last = Math.min(last, h);
        if (h < M3_WATER) wet = true;
        // On the mud no step: 0.6 m in 4 m, as long as both ends are out of the water.
        const on = drawn(e + 4, m);
        if (d < MUD.out - 4 && h > M3_WATER && on > M3_WATER) expect(h - on, `a step at (${e.toFixed(1)}, ${m})`).toBeLessThanOrEqual(0.95);
      }
      expect(wet).toBe(true);
    }
    expect(skipped.length).toBeLessThan(45);
    // No pool: every wet metre between the wall and 60 m out joins the river without crossing the mud.
    const [n0, n1] = [FORESHORE.from, FORESHORE.to];
    const [W, H] = [60, n1 - n0];
    const isWet = Array.from({ length: W * H }, (_, k) => drawn(face(n0 + Math.floor(k / W)) + (k % W) + 0.5, n0 + Math.floor(k / W)) < M3_WATER);
    const seen = new Uint8Array(W * H);
    const todo: number[] = [];
    for (let j = 0; j < H; j++) todo.push(j * W + W - 1);
    while (todo.length) {
      const k = todo.pop()!;
      if (seen[k] || !isWet[k]) continue;
      seen[k] = 1;
      const [i, j] = [k % W, Math.floor(k / W)];
      if (i > 0) todo.push(k - 1);
      if (i < W - 1) todo.push(k + 1);
      if (j > 0) todo.push(k - W);
      if (j < H - 1) todo.push(k + W);
    }
    const pools = isWet.map((x, k) => (x && !seen[k] ? `${n0 + Math.floor(k / W)}: ${k % W} m` : '')).filter(Boolean);
    expect(pools).toEqual([]);
  });

  it("has an edge that wanders, not one ruled beside the wall", () => {
    const edge: number[] = [];
    for (let n = 296; n <= 344; n += 2) {
      let d = 1;
      while (drawn(face(n) + d, n) > M3_WATER && d < 30) d += 0.1;
      edge.push(d);
    }
    expect(Math.max(...edge)).toBeLessThan(13);
    expect(Math.max(...edge) - Math.min(...edge)).toBeGreaterThan(1);
  });

  it('is the same in the ground the physics reads, and touches nothing on the land or in the Boat Float', () => {
    const before = Float32Array.from(t.town.values);
    // Laid again on ground raised everywhere by 5 m, it may move only what is before the wall.
    const up = before.map((h) => h + 5);
    const laid = Float32Array.from(up);
    layForeshore(s, laid);
    for (let j = 0; j < s.ny; j++) {
      for (let i = 0; i < s.nx; i++) {
        const k = j * s.nx + i;
        if (laid[k] === up[k]) continue;
        const e = s.e0 + (i + 0.5) * s.cell;
        const n = s.n0 + (j + 0.5) * s.cell;
        expect(offTheWall(e, n)!, `(${e}, ${n})`).toBeGreaterThan(0);
        expect(boatfloatDepth(e, n), `(${e}, ${n}) in the Boat Float`).toBeLessThan(0);
      }
    }
    const phys = physicsGround({ spec: s, values: t.town.values }, t.quays);
    for (let n = 280; n < 386; n += 4) for (let d = 6; d < 55; d += 4) expect(phys.values[cell(face(n) + d, n)]!).toBeCloseTo(t.town.values[cell(face(n) + d, n)]!, 1);
  });

  it('leaves what the files stand on where it was', () => {
    const w = realTown();
    // The station's roof (Files 1 and 2), the quay at the rail (File 3), the Lower Ferry's slip, the Boat Float's mud.
    expect(w.footAt(M1.stationRoof.e, M1.stationRoof.n)).toBeGreaterThan(5);
    for (const [e, n, h] of [[-277, 340, 2.8], [-274, 380, 3.1], [-272, 414, 3.1], [-278, 300, 2.8]] as const) expect(drawn(e, n), `(${e}, ${n})`).toBeCloseTo(h, 0);
    for (const [e, n, h] of [[-262, 106, -4.0], [-270, 106, -1.6], [-270, 118, 0.0], [-266, 118, -1.1]] as const) expect(t.town.values[cell(e, n)]!, `the ferry's slip (${e}, ${n})`).toBeCloseTo(h, 1);
  });
});
