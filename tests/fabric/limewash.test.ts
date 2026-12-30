/**
 * A town of houses painted in different years (agent limewash): the fronts' ages over the real town, and what those
 * years may and may not do to a colour (docs/1967/fabric.md: cream, stone and white with a few pale washes).
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { COAT, coatAge, facadeFor, facadeMaterial, FINISH, paintOf, WALLS, yearsOf } from '../../src/render/fabric/facade';
import { LISTED_HOUSES } from '../../src/render/fabric/listed';
import { buildTown } from './facadeAudit';

const painted = new Set<number>([FINISH.paint, FINISH.roughcast, FINISH.stucco, FINISH.slateAbove]);
const kind = (seed: number) => { const a = coatAge(seed); return a < 0.3 ? 'fresh' : a < 1.2 ? 'middling' : 'old'; };
const lab = (c: readonly number[]) => {
  const [r, g, b] = c as [number, number, number];
  const f = (x: number) => (x > 0.008856 ? Math.cbrt(x) : 7.787 * x + 16 / 116);
  const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return { L: 116 * Y - 16, a: 500 * (X - Y), b: 200 * (Y - Z) };
};
const chroma = (c: readonly number[]) => Math.hypot(lab(c).a, lab(c).b);

describe('the age of a front’s paint', () => {
  it('is a few new, a few long neglected and most between, over the real town’s painted fronts', { timeout: 300_000 }, () => {
    const t = buildTown();
    const fronts = t.pieces.filter((p) => p.flag > 0 && painted.has(p.finish));
    const n = { fresh: 0, middling: 0, old: 0 };
    for (const p of fronts) n[kind(Math.floor((p.flag % 1) * 100 + 0.5))]++;
    expect(fronts.length).toBeGreaterThan(2000);
    const of = (k: keyof typeof n) => n[k] / fronts.length;
    expect(Math.abs(of('fresh') - COAT.fresh)).toBeLessThan(0.05);
    expect(Math.abs(of('old') - COAT.old)).toBeLessThan(0.05);
    expect(of('middling')).toBeGreaterThan(0.5);
  });

  it('is unlike between next-door numbers: never three new or three old side by side, and all kinds in any fifteen', () => {
    for (let num = 0; num < 97; num++) {
      const row = Array.from({ length: 15 }, (_, i) => kind(((num + i) * 37) % 97));
      expect(new Set(row).size, `from ${num}`).toBe(3);
      for (let i = 2; i < 15; i++) if (row[i] !== 'middling') expect(row[i] === row[i - 1] && row[i] === row[i - 2], `from ${num}`).toBe(false);
    }
  });
});

describe('what the years do to a colour', () => {
  it('leaves a new coat no paler than the palette and makes an old one darker, step by step', () => {
    for (const w of WALLS.filter((x) => painted.has(x.finish))) {
      const L = [0.05, 0.5, 1, 1.4, 1.8].map((a) => lab(yearsOf(paintOf(w.hex), a)).L);
      for (let i = 1; i < L.length; i++) expect(L[i]!).toBeLessThan(L[i - 1]!);
      expect(L[0]! - L[4]!).toBeGreaterThan(8);
      expect(L[0]!, "no paler than the palette").toBeLessThan(lab(paintOf(w.hex)).L + 0.5);
    }
  });

  it('keeps a listed house its line’s colour, new or old: the hue does not turn, and nothing comes out strong', () => {
    let n = 0;
    for (const h of LISTED_HOUSES) for (const hex of [h.front.wall, ...(h.paints ?? [])]) {
      if (h.front.finish !== FINISH.paint && h.front.finish !== FINISH.stucco && h.front.finish !== FINISH.roughcast) continue;
      n++;
      const was = lab(paintOf(hex));
      for (const age of [0.05, 0.8, 1.8]) {
        const now = lab(yearsOf(paintOf(hex), age));
        expect(Math.hypot(now.a - was.a, now.b - was.b), `${h.name} at ${age}`).toBeLessThan(6);
      }
    }
    expect(n).toBeGreaterThan(60);
  });

  it('leaves the town cream, stone and white with a few pale washes (docs/1967/fabric.md)', () => {
    // A wash is a hue of its own: pink, green, blue or ochre; about one front in six, and never saturated.
    const washes = new Set([0xd8b3a4, 0xbcc8a6, 0xb8c3c6, 0xd6bd86].map((x) => paintOf(x).join()));
    let washed = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) if (washes.has(facadeFor(i, { storeys: 2, shop: false, garage: false }).wall.join())) washed++;
    expect(washed / N).toBeGreaterThan(0.08);
    expect(washed / N).toBeLessThan(1 / 6);
    // The strongest a new coat may be: no more than a pale ochre's, and well short of a painted door's (over 30).
    for (const w of WALLS) if (painted.has(w.finish)) expect(chroma(yearsOf(paintOf(w.hex), 0.05)), w.hex.toString(16)).toBeLessThan(35);
  });
});

describe('the roofs', () => {
  it('come from a dozen quarries, none read as tile, with red tile on fewer than one in twenty', () => {
    const N = 4000;
    const slates = new Set<string>();
    let tiled = 0;
    for (let i = 0; i < N; i++) {
      const c = facadeFor(i, { storeys: 2, shop: false, garage: false }).roof;
      // src/render/dart.ts takes a red over 1.5 times the blue for tile.
      if (c[0] > 1.5 * c[2]) tiled++;
      else {
        expect(c[0] / c[2]).toBeLessThan(1.45);
        slates.add(c.join());
      }
    }
    expect(slates.size).toBe(12);
    expect(tiled / N).toBeGreaterThan(0.03);
    expect(tiled / N).toBeLessThan(0.05);
  });
});

describe('the shader', () => {
  const s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  facadeMaterial({ uNight: { value: 0 } }).onBeforeCompile(s as unknown as Parameters<THREE.Material['onBeforeCompile']>[0], undefined as unknown as THREE.WebGLRenderer);

  it('has one age a front, near and far, and puts no stain on a shop’s floor', () => {
    expect(s.fragmentShader.split('float age =').length).toBe(2);
    expect(s.fragmentShader).toContain('diffuseColor.rgb = mix(diffuseColor.rgb, wc, shopZoneK);');
    expect(s.fragmentShader).toContain('if (shopStyle) shopZoneK = 1.0 - aaBox(');
  });
});
