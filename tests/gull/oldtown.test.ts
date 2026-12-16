/** Round "oldtown": Dartmouth's old town as itself (docs/1967/oldtown.md), built without a browser on the real data. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { features1967 } from '../../src/gull/view/era1967';
import { landmarkFor } from '../../src/render/landmarks';
import { MODELLED_67, buildLandmarks67 } from '../../src/render/landmarks67';
import { INN_BOARDS, OLDTOWN_LANDMARKS, OLDTOWN_MODELLED } from '../../src/render/landmarks67/oldtownPlan';
import { notAShop } from '../../src/render/dressing/civic';
import { inShopStreets } from '../../src/render/fabric/facade';

const f = features1967(JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url), 'utf8')) as DartFeatures);
const ground = () => 6;

describe('the old town', () => {
  it('puts each of its buildings on exactly one footprint, the named ones on their names', () => {
    for (const spec of OLDTOWN_LANDMARKS) {
      const hits = f.buildings.filter((b) => landmarkFor(b.r)?.id === spec.id);
      expect(hits.length, spec.id).toBe(1);
    }
    expect(f.buildings.find((b) => landmarkFor(b.r)?.id === 'seven-stars')?.n).toBe('Seven Stars');
    expect(f.buildings.find((b) => landmarkFor(b.r)?.id === 'cherub')?.n).toBe('The Cherub');
    expect(f.buildings.find((b) => landmarkFor(b.r)?.id === 'agincourt-house')?.n).toBe('Bayards Cove Inn');
  });

  it('takes the Seven Stars and the Cherub out of the generic generator and draws them, named', () => {
    for (const id of OLDTOWN_MODELLED) expect(MODELLED_67).toContain(id);
    const lm = buildLandmarks67({ buildings: f.buildings, ferries: f.ferries, ground, train: false });
    expect(lm.stats.modelled).toEqual(expect.arrayContaining(['seven-stars', 'cherub']));
    // Still cheap: the whole 1967 landmark set without the train (landmarks3: with the castle and the market, which
    // were 25 000 before them; the frame's budget is held by tests/e2e/budget.e2e.cjs).
    expect(lm.stats.triangles).toBeLessThan(43000);
  });

  it("hangs every inn's 1967 name on its own wall, on a building that is not a shop", () => {
    const lm = buildLandmarks67({ buildings: f.buildings, ferries: f.ferries, ground, train: false });
    const placed = lm.stats.innBoards ?? [];
    expect(placed.map((b) => b.text).sort()).toEqual(INN_BOARDS.map((b) => b.text).sort());
    for (const ib of INN_BOARDS) {
      const b = f.buildings.find((x) => landmarkFor(x.r) === undefined && inRing(x.r, ib.at));
      expect(b, ib.text).toBeDefined();
      // (market) An outline with no name outside the shop streets is no shop by rule (the George & Dragon's).
      expect(notAShop(b!.n) || (b!.n == null && !inShopStreets(ib.at[0], ib.at[1])), `${ib.text} (${b!.n})`).toBe(true);
      const p = placed.find((x) => x.text === ib.text)!;
      // The point 1.5 m in front of the board is in front of its own wall and inside no building: a wall that can
      // be seen from its street, not a party wall.
      expect(edgeDistance(b!.r, [p.e, p.n]), ib.text).toBeLessThan(1.7);
      expect(edgeDistance(b!.r, [p.e, p.n]), ib.text).toBeGreaterThan(1.3);
      expect(f.buildings.filter((x) => inRing(x.r, [p.e, p.n])).map((x) => x.n ?? '?'), ib.text).toEqual([]);
    }
  });
});

function inRing(r: readonly (readonly [number, number])[], [e, n]: readonly [number, number]): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[i]!;
    const [bx, by] = r[j]!;
    if (ay > n !== by > n && e < ((bx - ax) * (n - ay)) / (by - ay) + ax) c = !c;
  }
  return c;
}

function edgeDistance(r: readonly (readonly [number, number])[], [e, n]: readonly [number, number]): number {
  let d = Infinity;
  for (let i = 0; i < r.length; i++) {
    const [ax, ay] = r[i]!;
    const [bx, by] = r[(i + 1) % r.length]!;
    const dx = bx - ax;
    const dy = by - ay;
    const u = Math.max(0, Math.min(1, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(ax + dx * u - e, ay + dy * u - n));
  }
  return d;
}
