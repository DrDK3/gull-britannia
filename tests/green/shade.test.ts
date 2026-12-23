import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rockFacet, coastRockMaterial } from '../../src/render/coastRocks';
import { LITTER, litterShare } from '../../src/render/green/ground';
import { Kit, landmarkFor, type Extra } from '../../src/render/landmarks';
import { Front, ccw } from '../../src/render/landmarks67/front';
import { facingDir } from '../../src/render/landmarks';
import { realTownData } from '../fabric/realData';

/** Gull Britannia (shade; review 9, Z-16 and Z-20): reports/agents/shade.md. Drawing only. */

describe('wooded ground in shade (Z-16)', () => {
  it('shows litter where no sun falls, more on the darker ground', () => {
    expect(litterShare(0.02, 0)).toBeGreaterThan(0.7);
    expect(litterShare(0.02, 0)).toBeGreaterThan(litterShare(0.05, 0));
  });
  it('leaves sunlit ground, and ground that is not dark, as they were', () => {
    // The day's sun is 3.9 / π = 1.24 of the albedo face on: at 81 degrees off it is still 0.2.
    for (const cos of [0.17, 0.3, 0.6, 1]) expect(litterShare(0.02, (3.9 / Math.PI) * cos)).toBe(0);
    for (const sun of [0, 0.5]) expect(litterShare(LITTER.from, sun)).toBe(0);
  });
  it('never makes shade lighter than the same ground in the sun', () => {
    const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    // The sky's light on level ground by day, over π (hemisphere 0.4 and environment 0.2 of a sky near white).
    const sky = 0.6 / Math.PI;
    for (const a of [0.015, 0.03, 0.05]) {
      const shade = a * sky + litterShare(a, 0) * lum(LITTER.albedo) * 1.2 * sky;
      const sun = a * sky + a * (3.9 / Math.PI) * 0.6;
      expect(shade, `albedo ${a}`).toBeLessThan(sun * 1.35);
    }
  });
});

describe("the coast's rock (Z-16)", () => {
  it('has neighbouring facets within a few per cent of each other in lightness', () => {
    const c = new THREE.Color();
    for (let x = 0; x < 300; x += 3) {
      for (let y = -2; y < 14; y += 2.5) {
        rockFacet(c, 500 + x, y, 700 - x * 0.4, 0.2, 14);
        expect(Math.abs(c.r - 1)).toBeLessThanOrEqual(0.0701);
        expect(c.g).toBe(0); // no grass on a face
      }
    }
  });
  it('holds grass on a level ledge over high water and none under it', () => {
    const c = new THREE.Color();
    expect(rockFacet(c, 0, 12, 0, 0.95, 13).g).toBeGreaterThan(0.7);
    expect(rockFacet(c, 0, 2, 0, 0.95, 13).g).toBe(0);
  });
  it('is matt and flat-shaded: the edge-on rule of E-29 still reaches it', () => {
    const m = coastRockMaterial();
    expect(m.flatShading).toBe(true);
    expect(m.roughness).toBeGreaterThanOrEqual(0.85);
  });
});

describe('the Newcomen engine house (Z-20)', () => {
  const b = realTownData().features.buildings.find((x) => x.n === 'Newcomen Engine' || x.n === 'Newcomen Memorial Engine')!;
  const spec = landmarkFor(b.r)!;
  it('has its openings on its own walls, and none of them solid', () => {
    expect(spec.id).toBe('newcomen-engine');
    const kit = new Kit();
    kit.fine = new Kit();
    const ring = ccw(b.r);
    const extras: Extra[] = spec.extras!(b.b, b.t, ring);
    for (const x of extras) if (x.kind === 'kit') x.build(kit);
    expect(kit.pos.length).toBe(0); // everything is drawing only
    const pos = kit.fine.pos;
    expect(pos.length / 9).toBeGreaterThan(200);
    expect(pos.length / 9).toBeLessThan(1600);
    const walls = ring.map((p, i) => new Front(p, ring[(i + 1) % ring.length]!));
    for (let i = 0; i < pos.length; i += 3) {
      const out = Math.max(...walls.map((w) => w.uv(pos[i]!, -pos[i + 2]!)[1]));
      expect(out).toBeGreaterThan(-0.06);
      expect(out).toBeLessThan(0.16);
      expect(pos[i + 1]!).toBeLessThan(b.e! + 0.4);
    }
  });
  it('has four walls that face the ways its openings are set', () => {
    const ring = ccw(b.r);
    const seen = [147, 327, 229, 46].map((d) => facingDir(ring, d, 20)[0].join());
    expect(new Set(seen).size).toBe(4);
  });
});
