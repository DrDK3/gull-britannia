/**
 * St Petrox's yard (src/render/layout67/petroxYard.ts; castleway, E-28, D98): the church stands at the level of its
 * doors on a yard cut out of the hillside, and the footpath round its west end and south side lies on that yard. On the
 * real town (tests/fabric/realData.ts), whose ground is made as the game's is.
 */
import { describe, expect, it } from 'vitest';
import { LANDMARKS, PETROX_TOWER, PETROX_TOWER_TOP, insideRing } from '../../src/render/landmarks';
import { PETROX_EAVES, PETROX_FLOOR, PETROX_YARD, inPetroxYard } from '../../src/render/layout67/petroxYard';
import { M6 } from '../../src/gull/game/m6route';
import { realTownData } from '../fabric/realData';

const t = realTownData();
const church = t.features.buildings.find((b) => insideRing(b.r as [number, number][], 512, -646))!;

/** The point `d` m out from the middle of the outline's edge a→b, on the side away from the church. */
function outFrom(a: readonly [number, number], b: readonly [number, number], d: number): [number, number] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const nrm: [number, number] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  const inwards = insideRing(church.r as [number, number][], m[0] + nrm[0] * 0.3, m[1] + nrm[1] * 0.3);
  const s = inwards ? -d : d;
  return [m[0] + nrm[0] * s, m[1] + nrm[1] * s];
}

describe("St Petrox's yard", () => {
  it('holds the church in it, and the tower and File 6’s perch where they were', () => {
    for (const [e, n] of church.r) expect(inPetroxYard(e, n) || e > 520, `${e}, ${n}`).toBe(true);
    expect(PETROX_YARD.length).toBeGreaterThan(4);
    expect(PETROX_TOWER_TOP).toBe(23.3);
    expect(M6.petrox).toEqual({ e: PETROX_TOWER.at[0], n: PETROX_TOWER.at[1] });
    const petrox = LANDMARKS.find((l) => l.id === 'st-petrox')!;
    expect(petrox.heights!.base).toBe(7.6);
    expect(petrox.heights!.eaves).toBe(PETROX_EAVES);
    // The nave's walls stand over the floor, and the tower over the nave's ridge.
    expect(PETROX_EAVES - PETROX_FLOOR).toBeGreaterThan(4);
    expect(PETROX_TOWER_TOP - PETROX_EAVES).toBeGreaterThan(5);
  });

  it("cuts the ground at the tower's west face, the main door and along the south aisle to the floor", () => {
    const T = PETROX_TOWER;
    const b = (T.bearingDeg * Math.PI) / 180;
    // The west face's middle and both its corners, a metre out (west along the church's axis).
    for (const sv of [-0.4, 0, 0.4]) {
      const e = T.at[0] - Math.sin(b) * (T.w / 2 + 1) + Math.cos(b) * sv * T.w;
      const n = T.at[1] - Math.cos(b) * (T.w / 2 + 1) - Math.sin(b) * sv * T.w;
      // It had been 13.5 to 15.4 m: the hillside's turf up the tower.
      expect(Math.abs(t.groundAt(e, n) - PETROX_FLOOR), `west face ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeLessThan(0.6);
    }
    // The main door, in the west end of the north aisle (src/render/landmarks.ts petroxDetails), 1.5 m out.
    expect(Math.abs(t.groundAt(502.7, -643.0) - PETROX_FLOOR)).toBeLessThan(0.6);
    // Three metres off the south aisle's wall (the outline's longest edge facing south): it had been 15 to 17 m.
    const ring = church.r as [number, number][];
    let south: [[number, number], [number, number]] | undefined;
    let len = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!;
      const c = ring[(i + 1) % ring.length]!;
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (l > len && (a[1] + c[1]) / 2 < -650) {
        len = l;
        south = [a, c];
      }
    }
    const [a, c] = south!;
    const out = outFrom(a, c, 3);
    const dq: [number, number] = [out[0] - (a[0] + c[0]) / 2, out[1] - (a[1] + c[1]) / 2];
    for (const f of [0.25, 0.5, 0.75]) {
      const g = t.groundAt(a[0] + (c[0] - a[0]) * f + dq[0], a[1] + (c[1] - a[1]) * f + dq[1]);
      // Not over the windows' sills (1.2 m over the floor); towards the east end the ground falls away under the floor.
      expect(g - PETROX_FLOOR, `south aisle at ${f}`).toBeLessThan(0.6);
      expect(g - PETROX_FLOOR, `south aisle at ${f}`).toBeGreaterThan(-1.6);
    }
  });

  it('lays the footpath round the west end and the south side on the yard, with no step in it', () => {
    // The map's path from the castle's gate past the tower's west face and along the south aisle (it went over a hump
    // of 16 m at the tower's south-west corner).
    const p = t.net.profiles.find((q) => q.c === 'f' && [...q.e].some((e, k) => Math.hypot(e - 500, q.n[k]! + 651.7) < 1) && [...q.e].some((e, k) => Math.hypot(e - 520.9, q.n[k]! + 660.3) < 1))!;
    expect(p).toBeDefined();
    let on = 0;
    let worst = 0;
    for (let k = 0; k < p.e.length; k++) {
      if (k > 0) worst = Math.max(worst, Math.abs(p.h[k]! - p.h[k - 1]!) / Math.max(0.5, p.s[k]! - p.s[k - 1]!));
      if (!inPetroxYard(p.e[k]!, p.n[k]!) || p.e[k]! > 522) continue;
      on++;
      expect(Math.abs(p.h[k]! - PETROX_FLOOR), `path at ${p.e[k]!.toFixed(1)}, ${p.n[k]!.toFixed(1)}`).toBeLessThan(0.5);
      // The ground under it, and the turf a metre either side, is not over it.
      const le = -p.dn[k]!;
      const ln = p.de[k]!;
      for (const o of [-1, 0, 1]) expect(t.groundAt(p.e[k]! + le * o, p.n[k]! + ln * o) - p.h[k]!).toBeLessThan(0.3);
    }
    expect(on).toBeGreaterThan(6);
    // No stretch of it rises faster than one in one.
    expect(worst).toBeLessThan(1);
  });

  it('gives the trees’ plan the hillside as it was: the yard is not in the ground as the roads left it', () => {
    let cut = 0;
    for (let n = -662; n <= -634; n += 4) {
      for (let e = 494; e <= 526; e += 4) {
        if (!inPetroxYard(e, n)) continue;
        expect(t.streetGroundAt(e, n)).toBeGreaterThanOrEqual(t.groundAt(e, n) - 0.01);
        if (t.streetGroundAt(e, n) > t.groundAt(e, n) + 1) cut++;
      }
    }
    expect(cut).toBeGreaterThan(5);
  });
});
