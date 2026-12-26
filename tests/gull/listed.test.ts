/**
 * The listed houses (src/render/fabric/listed.ts; the owner's O-11): Bayard's Cove's row, the houses round the lower
 * ferry, the Quay's, Fairfax Place's and Higher Street's, and Kingswear's almshouses, cottages and Ship Inn, drawn by
 * the town's rule with each list entry's walling, storeys and roof. Held on the real town as the game builds it
 * (tests/fabric/facadeAudit.ts runs the buildings pass headless).
 */
import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { FINISH } from '../../src/render/fabric/facade';
import { TRADES } from '../../src/render/fabric/shops';
import { LISTED_HOUSES, facesBearing, listedHouse, listedRowHouse, type ListedHouse } from '../../src/render/fabric/listed';
import { Kit, buildExtra, insideRing, landmarkFor } from '../../src/render/landmarks';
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

/** Which house of a row a wall is on (0 has the row's number; src/render/fabric/terrace.ts houseNumber). */
function houseOf(h: ListedHouse, w: Piece): number {
  const len = Math.hypot(w.p1[0] - w.p0[0], w.p1[1] - w.p0[1]) || 1;
  const e = (w.p0[0] + w.p1[0]) / 2 - ((w.p1[1] - w.p0[1]) / len) * 0.3;
  const n = (w.p0[1] + w.p1[1]) / 2 + ((w.p1[0] - w.p0[0]) / len) * 0.3;
  const job = B.jobs.find((j) => (j.num === h.k || (j.num > 1_000_000 && Math.floor((j.num - 1_000_000) / 64) === h.k)) && insideRing(j.ring as [number, number][], e, n));
  if (!job) throw new Error(`${h.name}: a wall on no house of the row`);
  return job.num === h.k ? 0 : (job.num - 1_000_000) % 64;
}

const STREET = 32;
const GABLE = 16;
const NO_BOARD = 512;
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

/** Is the outline convex (no notch in it)? */
function convex(ring: [number, number][]): boolean {
  let sign = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const c = ring[(i + 2) % ring.length]!;
    const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(z) < 0.05) continue;
    if (sign && Math.sign(z) !== sign) return false;
    sign = Math.sign(z);
  }
  return true;
}

/** (roofs12, H-9) The North Embankment's works of 1967 (src/render/layout67/works67Kit.ts). */
const WORKS = new Set([5317, 5318, 5320, 5321]);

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
      // (Kittery Court and Dartmouth's two blocks are drawn as their ranges, each a job with its number; a row is cut
      // into its houses, the first with the row's number; no other is cut, by the terrace rule or any.)
      const jobs = B.jobs.filter((j) => j.num === h.k).length;
      if (h.parts) expect(jobs, h.name).toBeGreaterThanOrEqual(1);
      else expect(jobs, h.name).toBe(1);
      if (h.row) {
        // Its other houses: numbered from the row's (src/render/fabric/terrace.ts houseNumber), two at least.
        const houses = B.jobs.filter((j) => j.num > 1_000_000 && Math.floor((j.num - 1_000_000) / 64) === h.k).length;
        expect(houses, h.name).toBeGreaterThanOrEqual(1);
        // A row has no heights of its own: each house has its own.
        expect([h.datum, h.eaves, h.top, h.roof, h.parts], h.name).toEqual([undefined, undefined, undefined, undefined, undefined]);
        // Its storeys are the entry's, or the rule's own count with a house or two of its own (`houses`).
        expect(h.storeys !== undefined || h.houses !== undefined, h.name).toBe(true);
        // A house named in `houses` is one of the row's.
        for (const i of Object.keys(h.houses ?? {}).map(Number)) {
          expect(B.jobs.filter((j) => j.num === (i === 0 ? h.k : 1_000_000 + h.k * 64 + i)).length, `${h.name}, house ${i}`).toBe(1);
        }
      } else expect([h.level, h.houses], h.name).toEqual([undefined, undefined]);
      if (h.parts) continue;
      if (WORKS.has(h.k)) continue; // (roofs12) a works has no painted sashes: its doors and lights are its kit's (tests/gull/roofs12.test.ts)
      const walls = wallsOf(h).filter(windowed);
      expect(walls.length, h.name).toBeGreaterThanOrEqual(1);
      if (h.eaves === undefined) continue;
      // No wall stops short of the eaves given, and none is lifted past them by the street's fit.
      // (A gable end's lower corner is a hand above the eaves where the outline is not square to the ridge.)
      const data = dataOf(h);
      const ridge = h.roof ? ('d' in h.roof ? h.roof.d : undefined) : data.s === 'g' ? data.d : undefined;
      // (Under a gabled roof a wall set back in a notch of the outline is nearer the ridge and meets the slope higher
      // up: Nos 1 and 2 Charles Street's back.)
      const notched = ridge !== undefined && !convex(data.r as [number, number][]);
      for (const w of walls) {
        const end = ridge !== undefined && (facesBearing(w.brg, ridge) || facesBearing(w.brg, ridge + 180));
        expect(Math.min(w.top0, w.top1), `${h.name} facing ${w.brg.toFixed(0)}`).toBeGreaterThan(h.eaves - 0.02);
        if (notched && !(w.flags & STREET)) continue;
        expect(Math.min(w.top0, w.top1), `${h.name} facing ${w.brg.toFixed(0)}`).toBeLessThan(h.eaves + (end ? 0.3 : 0.05));
      }
    }
  });

  it("counts each front's storeys as its entry does, from the street to the eaves", () => {
    for (const h of LISTED_HOUSES) {
      if (h.storeys === undefined && !h.houses) continue;
      const fronts = wallsOf(h).filter((w) => windowed(w) && (w.flags & STREET || h.also?.some((x) => facesBearing(w.brg, x.faces))));
      expect(fronts.length, h.name).toBeGreaterThanOrEqual(1);
      for (const w of fronts) {
        const eaves = Math.min(w.top0, w.top1);
        // (A house of a row with its own count stands taller or lower than its neighbours.)
        const tall = h.row ? h.houses?.[houseOf(h, w)]?.tall : undefined;
        if (tall !== undefined) {
          expect(Math.abs((eaves - w.datum) / w.storeyH - tall), `${h.name} facing ${w.brg.toFixed(0)}`).toBeLessThan(0.15);
          expect(w.storeyH, h.name).toBeGreaterThanOrEqual(2.3);
          continue;
        }
        if (h.storeys === undefined) continue;
        // (A gable's corner is a hand above the eaves where the outline is not square to the ridge.)
        // (A row's houses step with their street and take their neighbours' floor lines where a front goes straight on,
        // by up to 0.9 m: src/render/fabric/rows.ts.)
        expect(Math.abs((eaves - w.datum) / w.storeyH - h.storeys), `${h.name} facing ${w.brg.toFixed(0)}`).toBeLessThan(h.row ? 0.35 : 0.15);
        expect(w.storeyH, h.name).toBeGreaterThanOrEqual(2.3);
        expect(w.storeyH, h.name).toBeLessThanOrEqual(3.2);
        // No front hangs in the air: the ground is never more than a step below the storeys' foot.
        expect(Math.min(w.g0, w.g1), `${h.name} facing ${w.brg.toFixed(0)}`).toBeGreaterThan(w.datum - 1.3);
      }
      // The street is at the storeys' foot at one front at least: within a step of the ground it stands on. (A house
      // on a hill has a street higher up its back: the almshouses between their two roads, Higher Street's houses.)
      expect(Math.min(...fronts.map((w) => Math.abs(Math.min(w.g0, w.g1) - w.datum))), h.name).toBeLessThan(1.3);
    }
  });

  it("finishes each wall as the entry says: the front's on its fronts, the side's behind", () => {
    for (const row of LISTED_HOUSES) {
      const all = wallsOf(row).filter(windowed);
      // (A row's houses are each a house: one with no street under any wall of its own shows its front's walling all
      // round, and one named in `houses` has its own walling.)
      const groups = new Map<number, typeof all>();
      for (const w of all) {
        const i = row.row ? houseOf(row, w) : 0;
        groups.set(i, [...(groups.get(i) ?? []), w]);
      }
      for (const [i, walls] of groups) {
        const h = row.row ? listedRowHouse(row, i) : row;
        // A house with no street under any wall shows its front's walling all round, but on its gable ends.
        const onStreet = walls.some((w) => w.flags & STREET);
        const plain = (f: number) => (f === FINISH.stucco ? FINISH.paint : f);
        for (const w of walls) {
          const where = `${h.name} facing ${w.brg.toFixed(0)}`;
          const rear = !!h.back?.some((d) => facesBearing(w.brg, d));
          const shown = h.also?.find((x) => facesBearing(w.brg, x.faces));
          // (storeys) A wall its entry hangs with slate, or an exposed gable of a house whose gables are.
          const hung = !shown && h.slate && (h.slate === 'gables' ? w.flags & GABLE : h.slate.faces.some((d) => facesBearing(w.brg, d)));
          if (hung) expect(w.finish, where).toBe(h.slate !== 'gables' && h.slate?.above ? FINISH.slateAbove : FINISH.slate);
          else if (rear) expect(w.finish, where).toBe(h.side.finish);
          else if (shown) expect(w.finish, where).toBe(shown.finish ?? h.front.finish);
          else if (w.flags & STREET) expect(w.finish, where).toBe(h.front.finish);
          else if (!onStreet && !(w.flags & GABLE)) expect(w.finish, where).toBe(plain(h.front.finish));
          else expect(w.finish, where).toBe(plain(h.side.finish));
          // A wall the entry shows is never drawn as a blank gable end with a chimney breast.
          if (shown) expect(w.flags & GABLE, where).toBe(0);
        }
      }
    }
  });

  it('makes and unmakes no shop', () => {
    // The dressing's plan has the shop rule too (src/render/dressing/plan.ts): a shop made here would move its wall pieces.
    // These are the shops the rule made of these houses before the table had a line (a house in the low streets by the
    // water with a street under a wall, by its number: src/render/dart.ts shopFront).
    const shops = B.shops.map((s) => s.num).filter((k) => listedHouse(k));
    expect(shops.sort((a, b) => a - b)).toEqual([2533, 2611, 2668, 2674, 2697, 2698, 2699, 2701, 2722, 2723, 2726, 2727, 2728, 2734, 2752, 2792, 2793, 2799, 2800, 2802, 2804, 2827, 2838, 2839, 2841, 2843, 2923, 2926, 2927, 2942, 2943, 2944, 2947, 2950, 2953, 2961, 2967, 2981, 2982, 2983, 2984, 2985, 2986, 2987, 2995, 2996, 2997, 3033, 3034, 3048, 3056, 3057, 3059, 3060, 3084, 3301, 3302]);
  });

  it('shows framing only over a shop, and gives the bank its trade', () => {
    for (const h of LISTED_HOUSES) {
      if (!h.front.timber) continue;
      // The style draws a shop's floor under the framing: a house that is no shop by rule must not take it.
      expect(B.shops.some((s) => s.num === h.k), h.name).toBe(true);
      const fronts = wallsOf(h).filter((w) => windowed(w) && w.flags & STREET && !h.back?.some((d) => facesBearing(w.brg, d)));
      expect(fronts.length, h.name).toBeGreaterThanOrEqual(1);
      for (const w of fronts) expect(Math.floor(w.flag), `${h.name} facing ${w.brg.toFixed(0)}`).toBe(9);
    }
    for (const h of LISTED_HOUSES) {
      if (!h.shop) continue;
      expect(TRADES.includes(h.shop), h.name).toBe(true);
      expect(B.shops.find((s) => s.num === h.k)?.trade, h.name).toBe(TRADES.indexOf(h.shop) + 1);
    }
    // A shop on the Quay's west side has its shopfront on the Quay, where its entry puts it.
    for (const k of [2942, 2943, 2944]) {
      const h = listedHouse(k)!;
      const quay = wallsOf(h).filter((w) => windowed(w) && facesBearing(w.brg, 78));
      expect(quay.length, h.name).toBeGreaterThanOrEqual(1);
      for (const w of quay) expect(w.trade, h.name).toBeGreaterThan(0);
    }
  });

  it('gives the gabled fronts their gables and the hipped houses their hips', () => {
    for (const h of LISTED_HOUSES) {
      if (!h.roof) continue;
      const b = dataOf(h);
      const top = h.top ?? b.t;
      const walls = wallsOf(h);
      const highest = Math.max(...walls.map(peakOf));
      const ring = b.r as [number, number][];
      const own = B.roofs.filter((r) => insideRing(ring, (r.a[0]! + r.b[0]! + r.c[0]!) / 3, (r.a[1]! + r.b[1]! + r.c[1]!) / 3));
      const peak = Math.max(...own.flatMap((r) => [r.a[2]!, r.b[2]!, r.c[2]!]));
      expect(peak, h.name).toBeLessThan(top + 0.3);
      if (h.roof.s === 'h') {
        // Every wall stops at the eaves; the roof rises over them to the top.
        const eaves = h.eaves ?? b.e!;
        expect(highest, h.name).toBeLessThan(eaves + 0.3);
        expect(peak, h.name).toBeGreaterThan(eaves + 0.7);
      } else {
        // The roof rises to the ridge, and so does a wall that faces along it (where one is drawn: a house between
        // two of its own height has neither gable end showing).
        expect(peak, h.name).toBeGreaterThan(top - 0.4);
        const d = h.roof.d;
        const ends = walls.filter((w) => facesBearing(w.brg, d) || facesBearing(w.brg, d + 180));
        if (ends.length) expect(Math.max(...ends.map(peakOf)), h.name).toBeGreaterThan(top - 0.4);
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
    // The Quay: No. 12's gables stand on its eaves (solid), and No. 13's jetties are in the mesh the bake leaves out.
    const no12 = listedHouse(2944)!;
    expect(verticesIn('landmark-details', no12.at[0] - 14, no12.at[0] + 14, no12.at[1] - 12, no12.at[1] + 12, no12.eaves! + 0.5, no12.eaves! + 4)).toBeGreaterThan(12);
    const no13 = listedHouse(2943)!;
    expect(verticesIn('landmark-fine', no13.at[0] - 9, no13.at[0] + 9, no13.at[1] - 6, no13.at[1] + 6, 5, 9)).toBeGreaterThan(40);
    // Church Park Cottages: six gables over the front and four porches below them, all solid.
    const cp = listedHouse(3820)!;
    expect(verticesIn('landmark-details', cp.at[0] - 18, cp.at[0] + 18, cp.at[1] - 16, cp.at[1] + 16, 10, 24)).toBeGreaterThan(150);
    // File 1's windowsill is on Morocco House's front: nothing solid is added over it or beside it.
    const s = M1.sill;
    expect(verticesIn('landmark-details', s.e - 2.5, s.e + 2.5, s.n - 2.5, s.n + 2.5, 2, 12)).toBe(0);
  });

  it("shows a gable's face, not the end of its roof", () => {
    // The kit's gable (every dormer; York House's, Tudor House's and the listed fronts' gables) once drew its roof as a
    // closed block 0.4 m out over the face: looked at from the front, the first thing seen was slate.
    const kit = new Kit();
    const WALL = 0xffffff;
    const ROOF = 0x000000;
    // A wall along +e at n = 0 whose outside is to the south (the right of travel a to b).
    buildExtra(kit, { kind: 'gables', a: [0, 0], b: [6, 0], count: 1, eavesM: 10, rise: 3, depth: 4, wall: WALL, roof: ROOF, board: 0x808080 });
    // Looking north from 5 m out at points on the face; the scene's z is -n.
    const first = (e: number, h: number): number => {
      const o = [e, h, 5];
      let best = Infinity;
      let colour = -1;
      for (let i = 0; i < kit.pos.length; i += 9) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = kit.pos.slice(i, i + 9) as [number, number, number, number, number, number, number, number, number];
        // The ray runs along -z: where it crosses the triangle's plane, and whether that is inside it (in x, y).
        const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
        if (Math.abs(d) < 1e-9) continue;
        const u = ((o[0]! - ax) * (cy - ay) - (cx - ax) * (o[1]! - ay)) / d;
        const v = ((bx - ax) * (o[1]! - ay) - (o[0]! - ax) * (by - ay)) / d;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const z = az + u * (bz - az) + v * (cz - az);
        const dist = o[2]! - z;
        if (dist > 0 && dist < best) {
          best = dist;
          colour = kit.col[i]!;
        }
      }
      return colour;
    };
    // The middle of the face and a point low at one side, clear of the bargeboards: the wall's own white.
    for (const [e, h] of [[3, 11], [3, 10.5], [1.6, 10.4], [4.4, 10.4]] as const) expect(first(e, h), `at ${e}, ${h}`).toBeGreaterThan(0.5);
  });

  it('paints no eaves board across a front that stands under its own gable', () => {
    for (const k of [3280, 2943, 3283, 3284]) {
      const h = listedHouse(k)!;
      const d = (h.roof as { d: number }).d;
      const fronts = wallsOf(h).filter((w) => windowed(w) && facesBearing(w.brg, d));
      expect(fronts.length, h.name).toBeGreaterThan(0);
      for (const w of fronts) expect(w.flags & NO_BOARD, h.name).toBe(NO_BOARD);
    }
    // A front under its eaves keeps its board.
    const morocco = wallsOf(listedHouse(3298)!).filter((w) => windowed(w) && w.flags & STREET);
    expect(morocco.length).toBeGreaterThan(0);
    for (const w of morocco) expect(w.flags & NO_BOARD).toBe(0);
  });

  it('stands Tudor House and the Shambles three storeys over Higher Street', () => {
    // The data's eaves were 0.6 m and 2.3 m over the pavement at their fronts (docs/1967/landmarks-audit.md, section 5).
    for (const [k, id] of [[2963, 'tudor-house'], [2949, 'the-shambles']] as const) {
      const b = t.features.buildings.find((x) => x.k === k)!;
      expect(landmarkFor(b.r as [number, number][])?.id).toBe(id);
      const ring = b.r as [number, number][];
      const fronts = B.pieces.filter((p) => {
        const len = Math.hypot(p.p1[0] - p.p0[0], p.p1[1] - p.p0[1]) || 1;
        const oe = (p.p1[1] - p.p0[1]) / len;
        const on = -(p.p1[0] - p.p0[0]) / len;
        const me = (p.p0[0] + p.p1[0]) / 2;
        const mn = (p.p0[1] + p.p1[1]) / 2;
        const brg = ((Math.atan2(oe, on) * 180) / Math.PI + 360) % 360;
        return p.flag > 0 && facesBearing(brg, 277) && insideRing(ring, me - oe * 0.3, mn - on * 0.3) && !insideRing(ring, me + oe * 0.3, mn + on * 0.3);
      });
      expect(fronts.length, id).toBeGreaterThan(0);
      for (const p of fronts) {
        const ground = Math.max(p.g0, p.g1);
        expect(Math.min(p.top0, p.top1) - ground, id).toBeGreaterThan(7.8);
        expect(Math.abs(p.datum - ground), id).toBeLessThan(0.7);
        expect(p.storeyH, id).toBeGreaterThan(2.5);
        expect(p.storeyH, id).toBeLessThan(3.1);
      }
    }
  });

  it('stands the Mansion House, the Old Post Office and Agincourt House three storeys over their streets, each with its front drawn', () => {
    // The data's eaves gave the Mansion House two storeys under a gable and the Post Office two and a half under a
    // gable to the Embankment (docs/1967/landmarks-audit.md, section 15). Their fronts are geometry in the fine kit.
    const fine = B.fixed.getObjectByName('landmark-fine') as THREE.Mesh;
    const pos = fine.geometry.getAttribute('position');
    const houses = [[3053, 'mansion-house', 180], [3117, 'old-post-office', 90], [3341, 'agincourt-house', 87], [2963, 'tudor-house', 277], [2949, 'the-shambles', 277]] as const;
    for (const [k, id, faces] of houses) {
      const b = t.features.buildings.find((x) => x.k === k)!;
      expect(landmarkFor(b.r as [number, number][])?.id).toBe(id);
      const ring = b.r as [number, number][];
      const fronts = B.pieces.filter((p) => {
        const len = Math.hypot(p.p1[0] - p.p0[0], p.p1[1] - p.p0[1]) || 1;
        const oe = (p.p1[1] - p.p0[1]) / len;
        const on = -(p.p1[0] - p.p0[0]) / len;
        const me = (p.p0[0] + p.p1[0]) / 2;
        const mn = (p.p0[1] + p.p1[1]) / 2;
        const brg = ((Math.atan2(oe, on) * 180) / Math.PI + 360) % 360;
        return len > 4 && facesBearing(brg, faces) && insideRing(ring, me - oe * 0.3, mn - on * 0.3) && !insideRing(ring, me + oe * 0.3, mn + on * 0.3);
      });
      expect(fronts.length, id).toBeGreaterThan(0);
      for (const p of fronts) {
        const ground = Math.max(p.g0, p.g1);
        expect(Math.min(p.top0, p.top1) - ground, id).toBeGreaterThan(7.8);
        // An eaves wall, level from end to end: the Post Office's roof runs with its street, the Mansion House's is hipped.
        if (k === 3053 || k === 3117 || k === 3341) expect(Math.abs(p.top0 - p.top1), id).toBeLessThan(0.4);
        // The front's own pieces: within a hand of the wall's face, along it, above the street.
        const len = Math.hypot(p.p1[0] - p.p0[0], p.p1[1] - p.p0[1]);
        const ue = (p.p1[0] - p.p0[0]) / len;
        const un = (p.p1[1] - p.p0[1]) / len;
        let on = 0;
        for (let i = 0; i < pos.count; i++) {
          const de = pos.getX(i) - p.p0[0];
          const dn = -pos.getZ(i) - p.p0[1];
          const u = de * ue + dn * un;
          const v = de * un - dn * ue;
          if (u > -0.3 && u < len + 0.3 && v > 0.005 && v < 0.7) on++;
        }
        expect(on, `${id}: its front's pieces`).toBeGreaterThan(300);
      }
    }
    // The Shambles' back part on Smith Street stands to its front's eaves, under the one roof.
    const back = wallsOf(listedHouse(2967)!).filter((w) => w.flags & STREET);
    expect(back.length).toBeGreaterThan(0);
    for (const w of back) expect(Math.min(w.top0, w.top1)).toBeGreaterThan(14.8);
  });
}, 600_000);
