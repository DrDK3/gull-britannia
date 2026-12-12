/**
 * The listed houses (src/render/fabric/listed.ts; the owner's O-11): Bayard's Cove's row, the houses round the lower
 * ferry and Kingswear's Ship Inn, drawn by the town's rule with each list entry's walling, storeys and roof. Held on the
 * real town as the game builds it (tests/fabric/facadeAudit.ts runs the buildings pass headless).
 */
import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { FINISH } from '../../src/render/fabric/facade';
import { LISTED_HOUSES, facesBearing, listedHouse, type ListedHouse } from '../../src/render/fabric/listed';
import { insideRing, landmarkFor } from '../../src/render/landmarks';
import { M1 } from '../../src/gull/game/m1';
import { buildTown, type Piece } from '../fabric/facadeAudit';
import { realTownData } from '../fabric/realData';

const t = realTownData();
const B = buildTown();
const dataOf = (h: ListedHouse) => t.features.buildings.find((b) => b.k === h.k)!;

/** The house's own walls among the pass's pieces: both ends on its outline, the wall facing out of it. */
function wallsOf(h: ListedHouse): (Piece & { brg: number })[] {
  const ring = dataOf(h).r as [number, number][];
  const onRing = (p: [number, number]) => {
    let best = Infinity;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!;
      const c = ring[(i + 1) % ring.length]!;
      const l2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 || 1;
      const f = Math.max(0, Math.min(1, ((p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1])) / l2));
      best = Math.min(best, Math.hypot(p[0] - a[0] - (c[0] - a[0]) * f, p[1] - a[1] - (c[1] - a[1]) * f));
    }
    return best;
  };
  const out: (Piece & { brg: number })[] = [];
  for (const p of B.pieces) {
    if (onRing(p.p0) > 0.05 || onRing(p.p1) > 0.05) continue;
    const len = Math.hypot(p.p1[0] - p.p0[0], p.p1[1] - p.p0[1]) || 1;
    // Outward is the right of travel: a step in from the wall's middle must be inside the house.
    const oe = (p.p1[1] - p.p0[1]) / len;
    const on = -(p.p1[0] - p.p0[0]) / len;
    const me = (p.p0[0] + p.p1[0]) / 2;
    const mn = (p.p0[1] + p.p1[1]) / 2;
    if (!insideRing(ring, me - oe * 0.3, mn - on * 0.3)) continue;
    out.push({ ...p, brg: ((Math.atan2(oe, on) * 180) / Math.PI + 360) % 360 });
  }
  return out;
}

const STREET = 32;
const GABLE = 16;
const windowed = (p: Piece) => p.flag > 0;
/** The highest point of a wall (a gable end is drawn in pieces that meet at the ridge). */
const peakOf = (p: Piece) => Math.max(...p.quads.flatMap((q) => [q.ta, q.tb]));

/** Vertices of a named mesh of the pass inside a box (m east, m north, m ODN). */
function verticesIn(name: string, e0: number, e1: number, n0: number, n1: number, h0: number, h1: number): number {
  let count = 0;
  for (const m of B.fixed.children) {
    if (m.name !== name) continue;
    const P = (m as THREE.Mesh).geometry.getAttribute('position');
    for (let i = 0; i < P.count; i++) {
      const e = P.getX(i);
      const n = -P.getZ(i);
      const y = P.getY(i);
      if (e >= e0 && e <= e1 && n >= n0 && n <= n1 && y >= h0 && y <= h1) count++;
    }
  }
  return count;
}

describe('the listed houses', () => {
  it('names each house by its own number, at a point inside its outline, and none is a landmark', () => {
    expect(new Set(LISTED_HOUSES.map((h) => h.k)).size).toBe(LISTED_HOUSES.length);
    for (const h of LISTED_HOUSES) {
      const b = dataOf(h);
      expect(b, h.name).toBeDefined();
      expect(insideRing(b.r as [number, number][], h.at[0], h.at[1]), h.name).toBe(true);
      const others = t.features.buildings.filter((x) => x !== b && insideRing(x.r as [number, number][], h.at[0], h.at[1]));
      expect(others.map((x) => x.k), h.name).toEqual([]);
      expect(landmarkFor(b.r as [number, number][]), h.name).toBeUndefined();
      expect(listedHouse(h.k)).toBe(h);
    }
  });

  it('draws each one whole, with its walls up to its own eaves', () => {
    for (const h of LISTED_HOUSES) {
      expect(B.jobs.filter((j) => j.num === h.k).length, h.name).toBe(1);
      const walls = wallsOf(h).filter(windowed);
      expect(walls.length, h.name).toBeGreaterThanOrEqual(1);
      if (h.eaves === undefined) continue;
      // No wall stops short of the eaves given, and none is lifted past them by the street's fit.
      for (const w of walls) {
        expect(Math.min(w.top0, w.top1), `${h.name} facing ${w.brg.toFixed(0)}`).toBeGreaterThan(h.eaves - 0.02);
        expect(Math.min(w.top0, w.top1), `${h.name} facing ${w.brg.toFixed(0)}`).toBeLessThan(h.eaves + 0.02);
      }
    }
  });

  it("counts each front's storeys as its entry does, from the street to the eaves", () => {
    for (const h of LISTED_HOUSES) {
      if (h.storeys === undefined) continue;
      const fronts = wallsOf(h).filter((w) => windowed(w) && (w.flags & STREET || h.also?.some((x) => facesBearing(w.brg, x.faces))));
      expect(fronts.length, h.name).toBeGreaterThanOrEqual(1);
      for (const w of fronts) {
        const eaves = Math.min(w.top0, w.top1);
        // (A gable's corner is a hand above the eaves where the outline is not square to the ridge.)
        expect(Math.abs((eaves - w.datum) / w.storeyH - h.storeys), `${h.name} facing ${w.brg.toFixed(0)}`).toBeLessThan(0.15);
        expect(w.storeyH, h.name).toBeGreaterThanOrEqual(2.3);
        expect(w.storeyH, h.name).toBeLessThanOrEqual(3.2);
        // The street is at the storeys' foot: within a step of the ground the front stands on.
        expect(Math.abs(Math.min(w.g0, w.g1) - w.datum), `${h.name} facing ${w.brg.toFixed(0)}`).toBeLessThan(1.3);
      }
    }
  });

  it("finishes each wall as the entry says: the front's on its fronts, the side's behind", () => {
    for (const h of LISTED_HOUSES) {
      for (const w of wallsOf(h).filter(windowed)) {
        const where = `${h.name} facing ${w.brg.toFixed(0)}`;
        const rear = !!h.back?.some((d) => facesBearing(w.brg, d));
        const shown = h.also?.find((x) => facesBearing(w.brg, x.faces));
        if (rear) expect(w.finish, where).toBe(h.side.finish);
        else if (shown) expect(w.finish, where).toBe(shown.finish ?? h.front.finish);
        else if (w.flags & STREET) expect(w.finish, where).toBe(h.front.finish);
        else expect(w.finish, where).toBe(h.side.finish === FINISH.stucco ? FINISH.paint : h.side.finish);
        // A wall the entry shows is never drawn as a blank gable end with a chimney breast.
        if (shown) expect(w.flags & GABLE, where).toBe(0);
      }
    }
  });

  it('makes and unmakes no shop', () => {
    // The dressing's plan has the shop rule too (src/render/dressing/plan.ts): a shop made here would move its wall pieces.
    const shops = B.shops.map((s) => s.num).filter((k) => listedHouse(k));
    expect(shops.sort()).toEqual([3301, 3302]);
  });

  it('gives the gabled fronts their gables and the hipped houses their hips', () => {
    for (const h of LISTED_HOUSES) {
      if (!h.roof) continue;
      const b = dataOf(h);
      const top = h.top ?? b.t;
      const walls = wallsOf(h);
      const highest = Math.max(...walls.map(peakOf));
      if (h.roof.s === 'h') {
        // Every wall stops at the eaves; the roof rises over them to the top.
        const eaves = h.eaves ?? b.e!;
        expect(highest, h.name).toBeLessThan(eaves + 0.3);
        const ring = b.r as [number, number][];
        const own = B.roofs.filter((r) => insideRing(ring, (r.a[0]! + r.b[0]! + r.c[0]!) / 3, (r.a[1]! + r.b[1]! + r.c[1]!) / 3));
        const peak = Math.max(...own.flatMap((r) => [r.a[2]!, r.b[2]!, r.c[2]!]));
        expect(peak, h.name).toBeGreaterThan(eaves + 0.7);
        expect(peak, h.name).toBeLessThan(top + 0.3);
      } else {
        // The wall that faces along the ridge rises to the ridge.
        const d = h.roof.d;
        const ends = walls.filter((w) => facesBearing(w.brg, d) || facesBearing(w.brg, d + 180));
        expect(ends.length, h.name).toBeGreaterThanOrEqual(1);
        expect(Math.max(...ends.map(peakOf)), h.name).toBeGreaterThan(top - 0.4);
      }
    }
  });

  it('builds the bays and dormers solid and the ironwork as drawing only', () => {
    // The Cobbles' two bays and Holset House's stand out from their fronts at the first floor.
    for (const k of [3283, 3284, 3280, 3286]) {
      const h = listedHouse(k)!;
      const [e, n] = h.at;
      expect(verticesIn('landmark-details', e - 9, e + 9, n - 9, n + 9, 5.5, 10), h.name).toBeGreaterThan(30);
    }
    // No. 6 and Morocco House have their balconies in the mesh the bake leaves out.
    for (const k of [3300, 3298]) {
      const h = listedHouse(k)!;
      const [e, n] = h.at;
      expect(verticesIn('landmark-fine', e - 9, e + 9, n - 9, n + 9, 6, 8.2), h.name).toBeGreaterThan(200);
    }
    // File 1's windowsill is on Morocco House's front: nothing solid is added over it or beside it.
    const s = M1.sill;
    expect(verticesIn('landmark-details', s.e - 2.5, s.e + 2.5, s.n - 2.5, s.n + 2.5, 2, 12)).toBe(0);
  });
}, 600_000);
