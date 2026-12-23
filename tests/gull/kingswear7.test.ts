/**
 * Kingswear by the owner's word of 23 December (O-83): the Priory behind the Yacht Club and the old house on the sea wall
 * south of its slip, drawn as the ranges the sheets hatch; their brick walls, the listed gateway and Kittery Court's
 * doorway; and the hill roads' garden walls. Each wall is off the streets, clear of whoever walks or stands, on both
 * presets, and its openings can be walked through.
 */
import { describe, expect, it } from 'vitest';
import { Kit, landmarkFor } from '../../src/render/landmarks';
import { KIT_FACE } from '../../src/render/landmarks';
import { listedHouse } from '../../src/render/fabric/listed';
import { GARDEN_WALLS, KITTERY_DOORWAY, PRIORY_GATEWAY, SEA_HOUSE_YARD, gardenWallRings, seaHouseYardAt } from '../../src/render/kingswearShore';
import { STREET_WALLS, streetWallRings } from '../../src/render/layout67/kingswearStreetWalls';
import { KINGSWEAR_OLD_HOUSES, inside, kingswearParts } from '../../src/render/layout67/plan';
import { buildKingswearWalls } from '../../src/render/landmarks67/kingswearWalls';
import { mayHaveShopfront } from '../../src/render/dressing/plan';
import { shoreSlipAt } from '../../src/render/shoreSlips';
import { realTownData } from '../fabric/realData';
import { street } from './moverPlans';

type P = readonly [number, number];
const t = realTownData();
const byK = (k: number) => t.features.buildings.find((b) => b.k === k)!;
const rings = [...gardenWallRings(), ...streetWallRings()];

/** How far (e, n) is from a ring: 0 inside. */
function gap(r: readonly P[], e: number, n: number): number {
  if (inside(r as [number, number][], e, n)) return 0;
  let best = Infinity;
  for (let i = 0; i < r.length; i++) {
    const a = r[i]!;
    const b = r[(i + 1) % r.length]!;
    const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
    const f = Math.max(0, Math.min(1, ((e - a[0]) * (b[0] - a[0]) + (n - a[1]) * (b[1] - a[1])) / l2));
    best = Math.min(best, Math.hypot(e - a[0] - (b[0] - a[0]) * f, n - a[1] - (b[1] - a[1]) * f));
  }
  return best;
}
const nearest = (e: number, n: number) => rings.reduce((d, r) => (Math.abs(r[0]![0] - e) > 60 || Math.abs(r[0]![1] - n) > 60 ? d : Math.min(d, gap(r, e, n))), Infinity);

describe('Kingswear 1967: the Priory and the house on the sea wall (O-83)', () => {
  it('draws each as the ranges the sheets hatch, with its own number, and no landmark in its place', () => {
    for (const h of KINGSWEAR_OLD_HOUSES) {
      const b = byK(h.k);
      expect(inside(b.r, h.at[0], h.at[1]), h.what).toBe(true);
      expect(landmarkFor(b.r), h.what).toBeUndefined();
      expect(listedHouse(h.k), h.what).toBeDefined();
      const parts = kingswearParts(b)!;
      expect(parts, h.what).toHaveLength(2);
      for (const p of parts) {
        expect(p.e - p.b, h.what).toBeGreaterThan(3.4);
        expect(p.t, h.what).toBeLessThan(13.5);
      }
    }
    // The Priory is a house: the low streets' rule would have made it a shop by its number.
    expect(mayHaveShopfront(byK(3516) as Parameters<typeof mayHaveShopfront>[0], 3516)).toBe(false);
  });

  it('keeps the old houses off the slip, the streets and each other', () => {
    for (const h of KINGSWEAR_OLD_HOUSES) {
      for (const p of kingswearParts(byK(h.k))!) {
        for (let i = 0; i < 4; i++) {
          const a = p.r[i]!;
          const b = p.r[(i + 1) % 4]!;
          for (let f = 0; f < 1; f += 0.05) {
            const [e, n] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
            expect(shoreSlipAt(e, n), h.what).toBeUndefined();
            expect(t.net.surfaceAt(e, n), `${h.what} at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeUndefined();
          }
        }
      }
    }
  });

  it("paves the sea-wall house's yard at the sea wall's level", () => {
    expect(seaHouseYardAt(6, -29)).toBe(SEA_HOUSE_YARD.top);
    expect(t.groundAt(6, -29)).toBe(SEA_HOUSE_YARD.top);
    expect(seaHouseYardAt(2, -34)).toBeUndefined();
  });
});

describe("Kingswear 1967: the old walls (O-83)", () => {
  it('stands every wall off the streets, the slip and the houses', () => {
    for (const r of rings) {
      for (let i = 0; i < 4; i++) {
        const a = r[i]!;
        const b = r[(i + 1) % 4]!;
        for (let f = 0; f < 1; f += 0.04) {
          const [e, n] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
          expect(t.net.surfaceAt(e, n), `a wall in the street at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeUndefined();
          expect(shoreSlipAt(e, n), `a wall on the slip at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeUndefined();
        }
      }
    }
    for (const { line } of STREET_WALLS) for (const [e, n] of line) for (const b of t.features.buildings) if (Math.abs(b.r[0]![0] - e) < 60 && Math.abs(b.r[0]![1] - n) < 60) expect(inside(b.r, e, n), `${b.k}`).toBe(false);
  });

  it('has nobody standing at a wall and no route through one, on both presets', () => {
    for (const d of ['high', 'low'] as const) {
      const s = street(d);
      for (const [e, n] of s.standingNow()) expect(nearest(e, n), `${d}: someone stands at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeGreaterThan(0.35);
      let near = Infinity;
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        if (!(len > 0)) continue;
        for (let x = 0; x <= len; x += 0.4) {
          const p = s.routeAt(k, x);
          if (p.e < -20 || p.e > 270 || p.n < -130 || p.n > 100) continue;
          near = Math.min(near, nearest(p.e, p.n));
        }
      }
      expect(near, d).toBeGreaterThan(0.45);
    }
  });

  it('leaves the two gateways open, wide enough to walk through', () => {
    for (const g of [PRIORY_GATEWAY, KITTERY_DOORWAY]) {
      expect(g.opening).toBeGreaterThanOrEqual(0.9);
      expect(Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1])).toBeGreaterThan(g.opening + 0.4);
    }
    // Nothing solid in either way up to a man's height: no triangle of the walls crosses its middle there.
    const kit = new Kit();
    kit.fine = new Kit();
    buildKingswearWalls(kit, t.groundAt);
    for (const g of [PRIORY_GATEWAY, KITTERY_DOORWAY]) {
      const [me, mn] = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2];
      const floor = t.groundAt(me, mn);
      for (let i = 0; i < kit.pos.length; i += 3) {
        if (Math.hypot(kit.pos[i]! - me, -kit.pos[i + 2]! - mn) > 0.42) continue;
        const y = kit.pos[i + 1]!;
        expect(y < floor + 0.1 || y > floor + 1.8, `something at ${(y - floor).toFixed(2)} m in the way`).toBe(true);
      }
    }
  });

  it('is old brick where the owner says so and stone where the list does, about head height, and cheap', () => {
    for (const w of GARDEN_WALLS) expect(w.face, w.what).toBe(w.what.startsWith('Kittery') ? 'rubble' : 'brick');
    const kit = new Kit();
    kit.fine = new Kit();
    buildKingswearWalls(kit, t.groundAt);
    const brick = kit.face.filter((f) => f === KIT_FACE.brick).length / 3;
    expect(brick).toBeGreaterThan(400);
    const triangles = (kit.pos.length + kit.fine.pos.length) / 9;
    console.log(`Kingswear's walls: ${triangles} triangles, ${brick} of them brick`);
    expect(triangles).toBeLessThan(9000);
    for (const v of [...kit.pos, ...kit.fine.pos]) expect(Number.isFinite(v)).toBe(true);
    // Along Priory Street the garden wall stands 2.2 to 2.9 m over the pavement.
    for (let i = 0; i < kit.pos.length; i += 3) {
      const [e, n] = [kit.pos[i]!, -kit.pos[i + 2]!];
      if (e < 18 || e > 20.5 || n < -8 || n > 8) continue;
      expect(kit.pos[i + 1]! - t.groundAt(e, n)).toBeLessThan(3.1);
    }
  });
});
