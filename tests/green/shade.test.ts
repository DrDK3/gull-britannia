import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildCoastRocks, rockFacet, coastRockMaterial } from '../../src/render/coastRocks';
import { LITTER, litterLight, litterShare } from '../../src/render/green/ground';
import { Kit, landmarkFor, type Extra } from '../../src/render/landmarks';
import { Front, ccw } from '../../src/render/landmarks67/front';
import { facingDir } from '../../src/render/landmarks';
import { realTownData } from '../fabric/realData';

/** Gull Britannia (shade; review 9, Z-16 and Z-20): reports/agents/shade.md. Drawing only. */

describe('wooded ground in shade (Z-16)', () => {
  it('shows litter on ground as dark as a wood\'s floor', () => {
    for (const lum of [0, 0.02, 0.04]) expect(litterShare(lum)).toBe(1);
    expect(litterShare(0.07)).toBeLessThan(litterShare(0.05));
  });
  it('changes no field, lawn or paving, in the sun or out', () => {
    // The lawns' two greens (greenGround) and the field's: 0.128 and up.
    for (const lum of [LITTER.to, 0.128, 0.2, 0.5]) expect(litterShare(lum)).toBe(0);
  });
  it('lifts the floor in the sun as in the shade (D199), so no shadow is brighter than the sunlit ground beside it', () => {
    expect(LITTER.inSun).toBe(true);
    for (const sun of [0, 0.01, 0.05, 0.3]) {
      // The same litter with the sun on it and without: what the sun adds is on top.
      expect(litterLight(0.05, sun, 1)).toBe(0.05);
      expect(litterLight(0.05, sun, 0)).toBe(0.05);
    }
  });
  it('as first built, in shade alone: ground in the sun left as it was, and a shadow capped under the sun it is without', () => {
    for (const sun of [0, 0.01, 0.05, 0.3]) {
      expect(litterLight(0.05, sun, 1, false)).toBe(0);
      expect(litterLight(0.05, sun, 0, false)).toBeLessThanOrEqual(sun);
    }
    expect(litterLight(0.02, 0.1, 0, false)).toBe(0.02);
  });
  it('is a dark brown-green, darker than the boughs over it', () => {
    const [r, g, b] = LITTER.albedo;
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
    const oak = new THREE.Color().setHex(0x46562a, THREE.SRGBColorSpace);
    expect(0.2126 * r + 0.7152 * g + 0.0722 * b).toBeLessThan(0.2126 * oak.r + 0.7152 * oak.g + 0.0722 * oak.b);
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
  it('gives a boulder, which has no cliff top, a colour at every height and slope (it was not a number over 3.3 m)', () => {
    const c = new THREE.Color();
    for (let y = -2; y <= 40; y += 0.7) {
      for (let up = 0; up <= 1; up += 0.125) {
        rockFacet(c, 377 + y, y, 120 - up, up, Infinity);
        expect(Number.isFinite(c.r) && Number.isFinite(c.g) && Number.isFinite(c.b)).toBe(true);
        expect(c.g).toBeGreaterThanOrEqual(0);
        expect(c.g).toBeLessThanOrEqual(0.55);
      }
    }
    // Level, and over high water: grass can hold on it. Under high water, none.
    expect(rockFacet(c, 0, 5, 0, 0.95, Infinity).g).toBeGreaterThan(0.5);
    expect(rockFacet(c, 0, 2, 0, 0.95, Infinity).g).toBe(0);
  });
  it('builds boulders whose every number is a number, high on the shore as well as low', () => {
    const boulders = [0, 1, 2, 3, 4, 5].map((k) => ({ e: 370 + 3 * k, n: -119, size: 1.5 + 0.5 * k, base: 1 + 1.5 * k, seed: 11 + k }));
    const group = buildCoastRocks({ runs: [], boulders }, { ground: () => 4 });
    let seen = 0;
    group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const name of ['position', 'color', 'normal']) {
        const a = mesh.geometry.getAttribute(name);
        expect(a, name).toBeTruthy();
        for (let i = 0; i < a.array.length; i++) if (!Number.isFinite(a.array[i]!)) throw new Error(`${mesh.name}: ${name}[${i}] is ${a.array[i]}`);
        seen += a.count;
      }
    });
    expect(seen).toBeGreaterThan(6 * 20 * 3);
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
