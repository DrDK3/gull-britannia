import { describe, expect, it } from 'vitest';
import { realTownData, type RealTown } from '../fabric/realData';
import { modernRoad } from '../../src/gull/view/era1967';
import { KINGSWEAR_BOX, KINGSWEAR_HILL, onKingswearHill } from '../../src/render/layout67/plan';
import { Woodland } from '../../src/render/trees';
import { TOWNS } from '../../src/render/population';

/**
 * Agent contour: Kingswear's roads audited, the owner's "every road needs to be checked for completion - some roads are
 * incomplete and lack graphic fidelity. Some are broken, incomplete and have bushes growing in them". Four counts in
 * KINGSWEAR_BOX and over the contour roads (CONTOUR, out to their north-east end), each a metre of road's centre line
 * sampled every metre: inside a building's outline; standing more than 0.5 m over the drawn ground, or more than 0.3 m
 * under it; and the road ends that meet no other road. Before (origin/main, 15 Dec 2026) and after:
 *
 *                       Kingswear box     contour roads
 *   in a building        49 m → 49 m       3 m → 3 m      (the wharf's lanes, the Square through No. k3515: not mine)
 *   floating > 0.5 m    653 m → 396 m   1576 m → 510 m   (Lower and Higher Contour Roads were not carved)
 *   buried > 0.3 m       25 m → 18 m      15 m → 3 m
 *   loose ends           15 → 15           6 → 6
 *
 * The trees: on the real picture (the plan read with the drape as the game reads it, measured by hand: the picture is a
 * JPEG this test cannot open) 27 woods' trees stood with their trunks in Higher and Lower Contour Roads; now none. The
 * rule is held here on a picture that is all wood, so it holds whatever the picture.
 */
const CONTOUR = { eMin: 180, eMax: 900, nMin: 80, nMax: 560 } as const;
type Box = { eMin: number; eMax: number; nMin: number; nMax: number };
const inBox = (b: Box, e: number, n: number) => e >= b.eMin && e <= b.eMax && n >= b.nMin && n <= b.nMax;
const inside = (r: readonly (readonly [number, number])[], e: number, n: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ei, ni] = r[i]!;
    const [ej, nj] = r[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) c = !c;
  }
  return c;
};
const segDist = (l: readonly (readonly [number, number])[], e: number, n: number) => {
  let best = Infinity;
  for (let i = 1; i < l.length; i++) {
    const [ae, an] = l[i - 1]!;
    const [be, bn] = l[i]!;
    const de = be - ae;
    const dn = bn - an;
    const u = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
    best = Math.min(best, Math.hypot(e - ae - de * u, n - an - dn * u));
  }
  return best;
};

function audit(t: RealTown, box: Box) {
  const roads = t.roads.roads.filter((r) => !modernRoad(r) && r.c !== 'x' && r.l.length >= 2);
  const blds = t.features.buildings.filter((b) => b.r.length >= 3 && b.r.some(([e, n]) => inBox({ eMin: box.eMin - 60, eMax: box.eMax + 60, nMin: box.nMin - 60, nMax: box.nMax + 60 }, e, n)));
  let inBuilding = 0;
  let floating = 0;
  let buried = 0;
  const floats = new Map<string, number>();
  for (const r of roads) {
    const path = r.c === 'f' || r.c === 'w';
    for (let i = 1; i < r.l.length; i++) {
      const [ae, an] = r.l[i - 1]!;
      const [be, bn] = r.l[i]!;
      const L = Math.hypot(be - ae, bn - an);
      for (let s = 0; s < L; s += 1) {
        const e = ae + ((be - ae) * s) / L;
        const n = an + ((bn - an) * s) / L;
        if (!inBox(box, e, n)) continue;
        if (blds.some((b) => inside(b.r, e, n))) inBuilding++;
        const top = path ? t.net.pathTop(e, n) : t.net.surfaceAt(e, n, true);
        if (top === undefined) continue;
        const g = t.groundAt(e, n);
        if (top - g > 0.5) {
          floating++;
          floats.set(r.n ?? r.c, (floats.get(r.n ?? r.c) ?? 0) + 1);
        }
        if (g - top > 0.3) buried++;
      }
    }
  }
  let loose = 0;
  for (const r of roads) {
    for (const [e, n] of [r.l[0]!, r.l[r.l.length - 1]!]) {
      if (!inBox(box, e, n)) continue;
      if (!t.roads.roads.some((o) => o !== r && o.l.length >= 2 && !modernRoad(o) && segDist(o.l, e, n) < 2)) loose++;
    }
  }
  return { inBuilding, floating, buried, loose, floats };
}

describe("Kingswear's roads (agent contour)", () => {
  it('are no worse than the audit found them, and the contour roads lie on their hill', () => {
    const t = realTownData();
    const kw = audit(t, KINGSWEAR_BOX);
    const ct = audit(t, CONTOUR);
    console.log(`Kingswear: ${JSON.stringify({ ...kw, floats: undefined })}; contour roads: ${JSON.stringify({ ...ct, floats: undefined })}`);
    expect(kw.inBuilding).toBeLessThanOrEqual(49);
    expect(kw.floating).toBeLessThanOrEqual(400);
    // (ways) 28 with Kingswear's paths on benches as Dartmouth's are (floating 381 to 188).
    expect(kw.buried).toBeLessThanOrEqual(28);
    expect(kw.loose).toBeLessThanOrEqual(15);
    expect(ct.inBuilding).toBeLessThanOrEqual(3);
    expect(ct.floating).toBeLessThanOrEqual(515);
    expect(ct.buried).toBeLessThanOrEqual(3);
    expect(ct.loose).toBeLessThanOrEqual(6);
    // Lower Contour Road stood up to 2 m over the hill for 654 m; now a metre at its foot, where it meets Brixham Road.
    // (platforms, D135) 15 since the earth was cleared off Brixham Road's tar at the junction (TAR_PLACES in
    // src/render/roads.ts): where the two roads' strips overlap, the lower road's level wins and Lower Contour Road's
    // last 15 m stand on the wall drawn down its edge (agent ways had 2: buried and buried edge there were 73 m). For
    // the lead to take or refuse with D135; taking the junction out of TAR_PLACES gives back 2.
    expect(ct.floats.get('Lower Contour Road') ?? 0).toBeLessThanOrEqual(15);
    expect(kw.floats.get('Lower Contour Road') ?? 0).toBeLessThanOrEqual(15);
  }, 300_000);

  it('carve the two contour roads, and no other road that leaves the grid', () => {
    const t = realTownData();
    const spec = t.town.spec;
    const e1 = spec.e0 + spec.nx * spec.cell - 8;
    const leaving = t.net.profiles.filter((p) => p.c !== 'f' && p.c !== 'w' && p.carved && (p.e[0]! > e1 || p.e[p.e.length - 1]! > e1));
    // (ways) A road with any of its line in the grid is carved there and draped on the drawn ground beyond it
    // (src/render/roads.ts): the contour roads among them, and every sample past the grid's edge is draped.
    const names = new Set(leaving.map((p) => p.name));
    expect(names.has('Lower Contour Road') && names.has('Higher Contour Road')).toBe(true);
    for (const p of leaving) for (let k = 0; k < p.e.length; k++) if (p.e[k]! > e1 + 1) expect(p.drape?.[k], `${p.name} at ${p.e[k]!.toFixed(0)}`).toBe(1);
  }, 300_000);

  it('have no tree planted in them on Kingswear\'s hill, not even in a wood', () => {
    const t = realTownData();
    // A picture that is all dark wood over the hill: every planting spot outside the houses is a wood's tree.
    const drape = { e0: KINGSWEAR_HILL.eMin - 40, n0: KINGSWEAR_HILL.nMin - 40, cell: 10, nx: 0, ny: 0 };
    drape.nx = Math.ceil((KINGSWEAR_HILL.eMax + 40 - drape.e0) / drape.cell);
    drape.ny = Math.ceil((KINGSWEAR_HILL.nMax + 40 - drape.n0) / drape.cell);
    const pixels = new Uint8ClampedArray(drape.nx * drape.ny * 4);
    for (let i = 0; i < drape.nx * drape.ny; i++) pixels.set([38, 82, 36, 255], i * 4);
    const net = t.net;
    const w = new Woodland({
      pixels,
      drape,
      groundAt: t.groundAt,
      planGroundAt: t.streetGroundAt,
      buildings: t.features.buildings.map((b) => b.r as [number, number][]),
      onRoad: (e, n) => net.surfaceAt(e, n) !== undefined,
      // As src/render/dart.ts.
      keepOff: (e, n) => onKingswearHill(e, n) && net.surfaceAt(e, n) !== undefined,
      towns: TOWNS,
    });
    const trees = w.treesIn(KINGSWEAR_HILL.eMin, KINGSWEAR_HILL.nMin, KINGSWEAR_HILL.eMax, KINGSWEAR_HILL.nMax);
    expect(trees.length).toBeGreaterThan(1000);
    const inRoad = trees.filter((tr) => net.surfaceAt(tr.e, tr.n, true) !== undefined || net.pathTop(tr.e, tr.n) !== undefined);
    expect(inRoad.map((tr) => `${tr.e.toFixed(0)},${tr.n.toFixed(0)}`)).toEqual([]);
  }, 300_000);
});
