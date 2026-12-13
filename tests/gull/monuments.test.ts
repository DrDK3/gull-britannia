/**
 * The list's small monuments (src/render/landmarks67/monuments.ts): the war memorial cross, Kingswear's lychgate, the
 * market's horse trough, the milepost and the cross shafts by St Saviour's and St Petrox's, on the real town; and the
 * footpath past St Petrox's tower, which ran through it while the tower stood off its outline.
 */
import { describe, expect, it } from 'vitest';
import { Kit, PETROX_TOWER, insideRing } from '../../src/render/landmarks';
import { churchPosts } from '../../src/render/landmarks67/churchPosts';
import {
  LYCHGATE,
  MEMORIAL,
  MILEPOST,
  PETROX_SHAFT,
  SAVIOURS_SHAFT,
  TROUGH,
  buildLychgate,
  buildMemorial,
  buildMilepost,
  buildPetroxShaft,
  buildSavioursShaft,
  buildTrough,
  frameToEN,
  prismGeometry,
} from '../../src/render/landmarks67/monuments';
import { drawnFootInput, realTownData } from '../fabric/realData';
import { street } from './moverPlans';
import { realTown } from './realtown';

const t = realTownData();
const w = realTown();

function kits(): { solid: Kit; thin: Kit } {
  const solid = new Kit();
  solid.fine = new Kit();
  return { solid, thin: solid.fine };
}
const top = (k: Kit) => {
  let y = -Infinity;
  for (let i = 1; i < k.pos.length; i += 3) y = Math.max(y, k.pos[i]!);
  return y;
};
/** Into a frame: how far left of `along` and how far along it (e, n) is from `at`. */
function inFrame(at: readonly [number, number], bearingDeg: number, e: number, n: number): [number, number] {
  const b = (bearingDeg * Math.PI) / 180;
  const de = e - at[0];
  const dn = n - at[1];
  return [-Math.cos(b) * de + Math.sin(b) * dn, Math.sin(b) * de + Math.cos(b) * dn];
}

describe('the small monuments', () => {
  it('winds every face of a prism outwards, whichever way its outline is given', () => {
    const outline: [number, number][] = [[-1.3, 0], [1.3, 0], [1.3, 2.2], [0, 3.3], [-1.3, 2.2]];
    for (const o of [outline, [...outline].reverse()]) {
      const p = prismGeometry(o, 1.25, 1.75).getAttribute('position');
      expect(p.count).toBe((3 * 2 + 5 * 2) * 3);
      const c = [1.5, 1.6, 0];
      for (let i = 0; i < p.count; i += 3) {
        const a = [p.getX(i), p.getY(i), p.getZ(i)];
        const b = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
        const d = [p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)];
        const u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
        const v = [d[0]! - a[0]!, d[1]! - a[1]!, d[2]! - a[2]!];
        const nrm = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
        const out = [(a[0]! + b[0]! + d[0]!) / 3 - c[0]!, (a[1]! + b[1]! + d[1]!) / 3 - c[1]!, (a[2]! + b[2]! + d[2]!) / 3 - c[2]!];
        expect(nrm[0]! * out[0]! + nrm[1]! * out[1]! + nrm[2]! * out[2]!, `triangle ${i / 3}`).toBeGreaterThan(0);
      }
    }
  });

  it('maps a frame the way it is drawn: along its bearing, and left of it', () => {
    const [e, n] = frameToEN([10, 20], 90, 0, 2);
    expect(e).toBeCloseTo(12, 6);
    expect(n).toBeCloseTo(20, 6);
    const [le, ln] = frameToEN([10, 20], 0, 1, 0);
    expect(le).toBeCloseTo(9, 6);
    expect(ln).toBeCloseTo(20, 6);
    expect(inFrame([10, 20], 90, 12, 20)[1]).toBeCloseTo(2, 6);
  });

  it('draws each to its size on the real ground, the thin things apart from the solid', () => {
    let triangles = 0;
    const count = (k: { solid: Kit; thin: Kit }) => (triangles += (k.solid.pos.length + k.thin.pos.length) / 9);
    // The memorial: steps and pedestal solid to 2 m, the cross drawing only to 5 m.
    const m = kits();
    buildMemorial(m.solid, t.groundAt);
    const gm = t.groundAt(...MEMORIAL.at);
    expect(top(m.solid)).toBeCloseTo(gm + 2.02, 2);
    expect(top(m.thin)).toBeCloseTo(gm + MEMORIAL.height, 2);
    count(m);
    // The lychgate: its copings over the ridge, a little over 3.3 m above the path.
    const l = kits();
    buildLychgate(l.solid, t.groundAt);
    expect(top(l.solid)).toBeGreaterThan(LYCHGATE.level + LYCHGATE.eaves + LYCHGATE.rise);
    expect(top(l.solid)).toBeLessThan(LYCHGATE.level + LYCHGATE.eaves + LYCHGATE.rise + 0.3);
    expect(top(l.thin)).toBeLessThan(top(l.solid));
    count(l);
    // The trough: its raised end 1.3 m over the pavement, the rest under a metre.
    const tr = kits();
    buildTrough(tr.solid, t.groundAt);
    expect(top(tr.solid) - t.groundAt(...TROUGH.at)).toBeGreaterThan(1.3);
    expect(top(tr.solid) - t.groundAt(...TROUGH.at)).toBeLessThan(1.6);
    count(tr);
    // The milepost and the shaft: drawing only.
    const mp = kits();
    buildMilepost(mp.solid, t.groundAt);
    expect(mp.solid.pos.length).toBe(0);
    expect(top(mp.thin) - t.groundAt(...MILEPOST.at)).toBeCloseTo(MILEPOST.height, 2);
    count(mp);
    const sh = kits();
    buildSavioursShaft(sh.solid, t.groundAt);
    expect(sh.solid.pos.length).toBe(0);
    expect(top(sh.thin) - t.groundAt(...SAVIOURS_SHAFT.at)).toBeCloseTo(SAVIOURS_SHAFT.height, 2);
    count(sh);
    const ps = kits();
    buildPetroxShaft(ps.solid, t.groundAt);
    expect(ps.solid.pos.length).toBe(0);
    expect(top(ps.thin) - t.groundAt(...PETROX_SHAFT.at)).toBeCloseTo(PETROX_SHAFT.height + PETROX_SHAFT.rise, 2);
    count(ps);
    expect(triangles).toBeLessThan(1600);
    for (const k of [m, l, tr, mp, sh, ps]) for (const v of [...k.solid.pos, ...k.thin.pos]) expect(Number.isFinite(v)).toBe(true);
    // Their thin uprights are posts for the collision's plan.
    const posts = churchPosts().map((p) => p.what);
    expect(posts).toEqual(expect.arrayContaining(['the war memorial cross', "Kingswear's milepost", "St Saviour's cross shaft", "St Petrox's cross shaft"]));
  });

  it('stands each outside every building, and the wall-side ones beside their walls', () => {
    const spots: [string, readonly [number, number], number][] = [
      ['memorial', MEMORIAL.at, 1.75],
      ['lychgate', LYCHGATE.at, 1.75],
      ['trough', TROUGH.at, 0.4],
      ['milepost', MILEPOST.at, 0.15],
      ['shaft', SAVIOURS_SHAFT.at, 0.15],
      ['petrox shaft', PETROX_SHAFT.at, 0.15],
    ];
    const toRing = (ring: readonly (readonly [number, number])[], e: number, n: number) => {
      let best = Infinity;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i]!;
        const b = ring[(i + 1) % ring.length]!;
        const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
        const f = Math.max(0, Math.min(1, ((e - a[0]) * (b[0] - a[0]) + (n - a[1]) * (b[1] - a[1])) / l2));
        best = Math.min(best, Math.hypot(e - a[0] - (b[0] - a[0]) * f, n - a[1] - (b[1] - a[1]) * f));
      }
      return best;
    };
    for (const [name, at, r] of spots) {
      let nearest = Infinity;
      for (const b of t.features.buildings) {
        const ring = b.r as [number, number][];
        if (Math.abs(ring[0]![0] - at[0]) > 80 || Math.abs(ring[0]![1] - at[1]) > 80) continue;
        expect(insideRing(ring, at[0], at[1]), `${name} inside building ${b.k}`).toBe(false);
        nearest = Math.min(nearest, toRing(ring, at[0], at[1]));
      }
      expect(nearest, name).toBeGreaterThan(r);
      // The milepost is "immediately south of" its hotel, the shaft a foot from the church, the trough 2 m off the market.
      if (name === 'milepost' || name.endsWith('shaft')) expect(nearest, name).toBeLessThan(0.7);
      if (name === 'trough') expect(nearest, name).toBeLessThan(2.2);
    }
  });

  it("keeps clear of the street's people on both presets, and lets the churchyard path through the gate", () => {
    for (const detail of ['high', 'low'] as const) {
      const s = street(detail);
      const keep: [string, readonly [number, number], number, number][] = [
        ['memorial', MEMORIAL.at, 2.3, 2.6],
        ['trough', TROUGH.at, 1.2, 1.4],
        ['milepost', MILEPOST.at, 0.7, 0.8],
        ['shaft', SAVIOURS_SHAFT.at, 0.7, 0.8],
        ['petrox shaft', PETROX_SHAFT.at, 0.7, 0.8],
      ];
      const inGate = (e: number, n: number) => {
        const [x, z] = inFrame(LYCHGATE.at, LYCHGATE.along, e, n);
        return { x, z, within: Math.abs(z) < LYCHGATE.halfLength + 0.3 && Math.abs(x) < LYCHGATE.halfWidth + 0.3 };
      };
      for (const [e, n] of s.standingNow()) {
        for (const [name, at, r] of keep) expect(Math.hypot(e - at[0], n - at[1]), `${detail}: someone stands at the ${name}`).toBeGreaterThan(r);
        expect(inGate(e, n).within, `${detail}: someone stands in the lychgate`).toBe(false);
      }
      let through = 0;
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        if (!(len > 0)) continue;
        for (let x = 0; x <= len; x += 0.4) {
          const p = s.routeAt(k, x);
          for (const [name, at, , r] of keep) expect(Math.hypot(p.e - at[0], p.n - at[1]), `${detail}: route ${k} passes the ${name}`).toBeGreaterThan(r);
          const g = inGate(p.e, p.n);
          if (!g.within) continue;
          // Through the middle of the way in, a pace clear of each wall's inner face.
          expect(Math.abs(g.x), `${detail}: route ${k} at the gate`).toBeLessThan(LYCHGATE.halfWidth - 0.5 - 0.6);
          through += 1;
        }
      }
      expect(through, detail).toBeGreaterThan(4);
    }
  });

  it('is in the grids: the memorial and the trough stand solid, and the lychgate has a roof, a floor and steps', () => {
    // The memorial: the pedestal 2 m over the lawn, and a step (not the pedestal) 1.3 m from its middle.
    const gm = t.groundAt(...MEMORIAL.at);
    expect(w.cellTop(...MEMORIAL.at)).toBeGreaterThan(gm + 1.8);
    expect(w.footAt(MEMORIAL.at[0] + 1.3, MEMORIAL.at[1]) - gm).toBeGreaterThan(0.1);
    expect(w.footAt(MEMORIAL.at[0] + 1.3, MEMORIAL.at[1]) - gm).toBeLessThan(0.45);
    expect(w.footAt(MEMORIAL.at[0] + 2.6, MEMORIAL.at[1]) - gm).toBeLessThan(0.1);
    expect(w.postsNear(MEMORIAL.at[0], MEMORIAL.at[1], 0.5).length).toBeGreaterThan(0);
    // The trough.
    expect(w.cellTop(...TROUGH.at) - t.groundAt(...TROUGH.at)).toBeGreaterThan(0.8);
    // The milepost and the shaft are posts.
    expect(w.postsNear(MILEPOST.at[0], MILEPOST.at[1], 0.5).length).toBeGreaterThan(0);
    expect(w.postsNear(SAVIOURS_SHAFT.at[0], SAVIOURS_SHAFT.at[1], 0.5).length).toBeGreaterThan(0);
    expect(w.postsNear(PETROX_SHAFT.at[0], PETROX_SHAFT.at[1], 0.5).length).toBeGreaterThan(0);
    // The lychgate's roof over the path, and its walls either side.
    const L = LYCHGATE;
    expect(w.cellTop(...L.at)).toBeGreaterThan(L.level + L.eaves + L.rise - 0.4);
    for (const side of [1, -1]) expect(w.cellTop(...frameToEN(L.at, L.along, side * (L.halfWidth - 0.25), 0))).toBeGreaterThan(L.level + L.eaves + 0.5);
    // The path's own level is the floor's.
    expect(t.net.pathTop(...L.at)!).toBeCloseTo(L.level, 1);
  });

  it('walks the churchyard path from the road to the church without a step higher than a stair', () => {
    const s = street('high');
    const foot = drawnFootInput(t);
    s.setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : foot(e, n)));
    // The path from Church Hill up through the gate (the footpath whose line passes the gate's middle).
    let seg = -1;
    for (let k = 0; k < 4000 && seg < 0; k++) {
      const len = s.routeLength(k);
      for (let x = 0; x <= len; x += 0.4) {
        const p = s.routeAt(k, x);
        if (Math.hypot(p.e - LYCHGATE.at[0], p.n - LYCHGATE.at[1]) < 0.4) seg = k;
      }
    }
    expect(seg).toBeGreaterThanOrEqual(0);
    const len = s.routeLength(seg);
    let last: number | undefined;
    let worst = 0;
    let inside = 0;
    for (let x = 0; x <= len; x += 0.05) {
      const p = s.routeAt(seg, x);
      const y = s.feetOfWalker(p.e, p.n);
      if (last !== undefined) worst = Math.max(worst, Math.abs(y - last));
      last = y;
      const [fx, fz] = inFrame(LYCHGATE.at, LYCHGATE.along, p.e, p.n);
      if (Math.abs(fz) < LYCHGATE.halfLength && Math.abs(fx) < 0.6) {
        // Under the roof they walk on the floor, not on the slates.
        expect(y, `at ${x.toFixed(2)} m`).toBeGreaterThan(LYCHGATE.level - 0.1);
        expect(y, `at ${x.toFixed(2)} m`).toBeLessThan(LYCHGATE.level + 0.1);
        inside += 1;
      }
    }
    expect(inside).toBeGreaterThan(20);
    // It was a metre at once, where the level strip left the falling ground.
    expect(worst).toBeLessThan(0.4);
  });

  // E-27: St Petrox's tower was drawn 5.6 m north-west of the square the church's outline gives it, on the footpath
  // from the road to the castle, and people walked through it.
  it('lets the footpath past St Petrox pass its tower, which stands on the church\u2019s own outline', () => {
    const T = PETROX_TOWER;
    const b = (T.bearingDeg * Math.PI) / 180;
    /** Along the church's axis (east) and across it (south) from the tower's middle. */
    const inTower = (e: number, n: number): [number, number] => {
      const de = e - T.at[0];
      const dn = n - T.at[1];
      return [Math.sin(b) * de + Math.cos(b) * dn, Math.cos(b) * de - Math.sin(b) * dn];
    };
    // The tower is the square that stands out of the church's west end: every corner on or inside the outline.
    const church = t.features.buildings.find((x) => insideRing(x.r as [number, number][], 512, -646))!;
    const ring = church.r as [number, number][];
    const edge = (e: number, n: number) => {
      let best = Infinity;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i]!;
        const c = ring[(i + 1) % ring.length]!;
        const l2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 || 1;
        const f = Math.max(0, Math.min(1, ((e - a[0]) * (c[0] - a[0]) + (n - a[1]) * (c[1] - a[1])) / l2));
        best = Math.min(best, Math.hypot(e - a[0] - (c[0] - a[0]) * f, n - a[1] - (c[1] - a[1]) * f));
      }
      return best;
    };
    for (const [su, sv] of [[-1, -1], [-1, 1], [1, 1], [1, -1]] as const) {
      const e = T.at[0] + (Math.sin(b) * su * T.w) / 2 + (Math.cos(b) * sv * T.w) / 2;
      const n = T.at[1] + (Math.cos(b) * su * T.w) / 2 - (Math.sin(b) * sv * T.w) / 2;
      expect(insideRing(ring, e, n) || edge(e, n) < 0.35, `corner ${su}, ${sv} at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBe(true);
    }
    // Its west face is the outline's, and the shaft a foot from it.
    const [su, sv] = inTower(...PETROX_SHAFT.at);
    expect(-su - T.w / 2).toBeGreaterThan(0.25);
    expect(-su - T.w / 2).toBeLessThan(0.6);
    expect(Math.abs(sv)).toBeLessThan(T.w / 2);
    for (const detail of ['high', 'low'] as const) {
      const s = street(detail);
      let beside = 0;
      let nearest = Infinity;
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        if (!(len > 0)) continue;
        for (let x = 0; x <= len; x += 0.2) {
          const p = s.routeAt(k, x);
          if (Math.hypot(p.e - T.at[0], p.n - T.at[1]) > 12) continue;
          const [u, v] = inTower(p.e, p.n);
          // How far outside the tower's square (negative inside it).
          const out = Math.max(Math.abs(u), Math.abs(v)) - T.w / 2;
          nearest = Math.min(nearest, out);
          if (out < 3) beside++;
        }
      }
      // A walker is a quarter of a metre round: the path passes the tower's south-west corner half a metre off.
      expect(nearest, `${detail}: the path's nearest to the tower`).toBeGreaterThan(0.35);
      expect(beside, `${detail}: the path still passes the tower`).toBeGreaterThan(10);
    }
  }, 300_000);
});
