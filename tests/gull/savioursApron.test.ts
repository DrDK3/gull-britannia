/**
 * (ground11, C-11) The paved apron at St Saviour's east end (src/render/layout67/savioursApron.ts), on the real town: at
 * one level, with its steps coming up to it and its kerb whole; low enough for Files 1, 2 and 3; and nothing of a road,
 * a path or the church moved for it.
 */
import { describe, expect, it } from 'vitest';
import { Kit } from '../../src/render/landmarks';
import { buildSavioursApron } from '../../src/render/landmarks67/monuments';
import { SAVIOURS_FLAGS, SAVIOURS_GREEN, SAVIOURS_KERB, SAVIOURS_KERB_LINE, SAVIOURS_LEVEL } from '../../src/render/layout67/savioursApron';
import { LAWNS, VERGES } from '../../src/render/green/greenMask';
import { drawnFootInput, realTownData } from '../fabric/realData';
import { realTown } from './realtown';

const t = realTownData();
const inRing = (r: readonly (readonly [number, number])[], x: number, y: number) => {
  let c = false;
  for (let i = 0, k = r.length - 1; i < r.length; k = i++) if (r[i]![1] > y !== r[k]![1] > y && x < ((r[k]![0] - r[i]![0]) * (y - r[i]![1])) / (r[k]![1] - r[i]![1]) + r[i]![0]) c = !c;
  return c;
};

describe("St Saviour's apron", () => {
  it('lies at one level from the church to its kerb', () => {
    for (let n = 341; n <= 351; n += 0.5) for (let e = -376.2; e <= -374.3; e += 0.3) expect(Math.abs(t.groundAt(e, n) - SAVIOURS_LEVEL), `${e.toFixed(1)}, ${n}`).toBeLessThan(0.08);
  });

  it('has a kerb whole round it, faced outwards, flush with the paving', () => {
    const kit = new Kit();
    kit.fine = new Kit();
    buildSavioursApron(kit, (e, n) => t.groundAt(e, n));
    const P = kit.pos;
    let top = -Infinity;
    for (let i = 1; i < P.length; i += 3) top = Math.max(top, P[i]!);
    expect(top).toBeCloseTo(SAVIOURS_KERB, 3);
    expect(P.length / 9).toBeLessThanOrEqual(30);
    // Every face looks up or away from the apron, or it is not drawn.
    for (let i = 0; i < P.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((k) => [P[i + k]!, P[i + k + 1]!, P[i + k + 2]!]) as [number[], number[], number[]];
      const [u, v] = [[0, 1, 2].map((k) => b[k]! - a[k]!), [0, 1, 2].map((k) => c[k]! - a[k]!)] as [number[], number[]];
      const nrm = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      if (Math.abs(nrm[1]!) > 1e-6) expect(nrm[1]!).toBeGreaterThan(0);
      else expect(nrm[0]! * (a[0]! + 376.5) + nrm[2]! * (a[2]! + 345)).toBeGreaterThan(0);
    }
    // Along its line, 5 cm in from the face, a stone's top is found every 10 cm, no gap but a joint.
    const over = (e: number, n: number) => {
      const z = -n;
      for (let i = 0; i < P.length; i += 9) {
        const v = [0, 3, 6].map((k) => [P[i + k]!, P[i + k + 1]!, P[i + k + 2]!]);
        if (v.some((q) => q[1]! < SAVIOURS_KERB - 0.03)) continue;
        const s = [0, 1, 2].map((k) => (v[(k + 1) % 3]![0]! - v[k]![0]!) * (z - v[k]![2]!) - (v[(k + 1) % 3]![2]! - v[k]![2]!) * (e - v[k]![0]!));
        if (s.every((x) => x <= 1e-6) || s.every((x) => x >= -1e-6)) return true;
      }
      return false;
    };
    for (let i = 1; i < SAVIOURS_KERB_LINE.length; i++) {
      const [a, b] = [SAVIOURS_KERB_LINE[i - 1]!, SAVIOURS_KERB_LINE[i]!];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [ue, un] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      for (let d = 0.1; d < L - 0.1; d += 0.1) {
        const [e, n] = [a[0] + ue * d - un * 0.05, a[1] + un * d + ue * 0.05];
        expect(over(e, n) || over(e + ue * 0.03, n + un * 0.03), `${e.toFixed(2)}, ${n.toFixed(2)}`).toBe(true);
        expect(SAVIOURS_KERB - t.groundAt(a[0] + ue * d + un * 0.3, a[1] + un * d - ue * 0.3), `drop at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeLessThan(1.2);
      }
    }
  });

  it('has no earth over the street, the steps or the footpath beside it, and leaves the perch on the roof', () => {
    const foot = drawnFootInput(t);
    for (let n = 326; n <= 372; n += 0.5) for (let e = -412; e <= -362; e += 0.5) {
      const road = t.net.surfaceAt(e, n, true);
      if (road !== undefined) expect(t.groundAt(e, n) - road, `${e}, ${n}`).toBeLessThan(0.06);
    }
    expect(foot).toBeTruthy();
    expect(realTown().footAt(-396, 346)).toBeGreaterThan(12);
  });

  it('is flags and grass, and nothing between', () => {
    expect(VERGES.some((v) => v.ring === SAVIOURS_GREEN)).toBe(true);
    expect(LAWNS.some((l) => l.ring === SAVIOURS_GREEN)).toBe(false);
    for (let i = 1; i < SAVIOURS_KERB_LINE.length; i++) for (const k of [0.2, 0.5, 0.8]) {
      const [a, b] = [SAVIOURS_KERB_LINE[i - 1]!, SAVIOURS_KERB_LINE[i]!];
      const [e, n] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [oe, on] = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
      expect(inRing(SAVIOURS_FLAGS, e - oe * 0.4, n - on * 0.4)).toBe(true);
      expect(inRing(SAVIOURS_GREEN, e + oe * 0.4, n + on * 0.4)).toBe(true);
    }
  });
});
