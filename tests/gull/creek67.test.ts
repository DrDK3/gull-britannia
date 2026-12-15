/**
 * Old Mill Creek and Noss as they stood in June 1967 (the owner, 14 December 2026: "please ensure old mill creek is
 * historically accurate"; docs/1967/creek.md). The boatyard at the creek's head is sheds, not rows of cottages; at
 * Noss the works stands where the sheet of about 1960 has it, on a yard's ground, and today's commercial building
 * on Noss Creek's mud is gone; and no hill beyond the green mask's box is painted as garden terraces.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { CREEK_BOX } from '../../src/gull/game/playArea';
import { LATER_AT, laterAt } from '../../src/gull/view/era1967';
import { GREEN_BOX } from '../../src/render/green/greenMask';
import { greenGround } from '../../src/render/green/ground';
import { LANDMARKS, NOSS, WIN, landmarkFor } from '../../src/render/landmarks';
import { AREAS, inside, treelessAt } from '../../src/render/layout67/plan';
import { NOSS_GROUND, NOSS_PLANT, NOSS_SHEDS, NOSS_SLIPS, nossShedAt } from '../../src/render/sandquay67/plan';
import { realTownData } from '../fabric/realData';

const GEO = new URL('../../public/geo/', import.meta.url);
const today = JSON.parse(readFileSync(new URL('features.json', GEO), 'utf8')) as DartFeatures;
const centre = (r: readonly (readonly [number, number])[]) => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length] as const;

/** The four corners and the middle of a shed. */
function corners(s: (typeof NOSS_SHEDS)[number]): [number, number][] {
  const t = (s.bearing * Math.PI) / 180;
  return ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0, 0]] as const).map(([a, c]) => [
    s.at[0] + Math.sin(t) * a * s.len + Math.cos(t) * c * s.wid,
    s.at[1] + Math.cos(t) * a * s.len - Math.sin(t) * c * s.wid,
  ]);
}

describe('Old Mill Creek in 1967', () => {
  it('draws the boatyard at its head as six sheds, each its own landmark, none a row of cottages', () => {
    const town = realTownData().features.buildings;
    const yard = LANDMARKS.filter((l) => l.id.startsWith('creek-yard-'));
    expect(yard.length).toBe(6);
    const found = new Set<number>();
    for (const spec of yard) {
      const hit = town.map((b, i) => ({ b, i })).filter(({ b }) => landmarkFor(b.r)?.id === spec.id);
      expect(hit.length, spec.id).toBe(1);
      found.add(hit[0]!.i);
      // A shed: blank walls under a pitched roof, and at the creek's head.
      expect(spec.win, spec.id).toBe(WIN.none);
      expect(spec.shape, spec.id).toBe('g');
      const [e, n] = centre(hit[0]!.b.r);
      expect(Math.hypot(e + 1775, n - 1140), spec.id).toBeLessThan(90);
      expect(e > CREEK_BOX.eMin && e < CREEK_BOX.eMax && n > CREEK_BOX.nMin && n < CREEK_BOX.nMax, spec.id).toBe(true);
    }
    expect(found.size).toBe(6);
  });

  it('paints no garden terraces beyond the green mask: outside its box the mask reads as open country', () => {
    const shader = { uniforms: {}, fragmentShader: 'void main() {\n#include <color_fragment>\n}' };
    greenGround(shader);
    expect(shader.fragmentShader).toContain('vec4 gm = vec4(0.0, 0.0, 0.0, 1.0);');
    expect(shader.fragmentShader).not.toContain('vec4 gm = vec4(0.0);');
    // The creek's head and Noss are both beyond the box, which is why it showed there.
    const out = (e: number, n: number) => e < GREEN_BOX.e0 || n < GREEN_BOX.n0 || e > GREEN_BOX.e0 + GREEN_BOX.nx * GREEN_BOX.cell || n > GREEN_BOX.n0 + GREEN_BOX.ny * GREEN_BOX.cell;
    expect(out(-1790, 1130)).toBe(true);
    expect(out(-180, 2060)).toBe(true);
  });
});

describe('Noss works in 1967', () => {
  it('takes out the commercial building of 2023 on Noss Creek, and nothing else there', () => {
    const at = LATER_AT.find((m) => m.why.includes('Noss Creek'))!;
    expect(at).toBeDefined();
    const gone = today.buildings.filter((b) => laterAt(b.r) && Math.hypot(centre(b.r)[0] - at.e, centre(b.r)[1] - at.n) < 4);
    expect(gone.length).toBe(1);
    const town = realTownData().features.buildings;
    expect(town.some((b) => Math.hypot(centre(b.r)[0] - at.e, centre(b.r)[1] - at.n) < 4)).toBe(false);
    const inBox = (b: { r: readonly (readonly [number, number])[] }) => {
      const [e, n] = centre(b.r);
      return e > -300 && e < 20 && n > 1850 && n < 2180;
    };
    expect(today.buildings.filter(inBox).length - town.filter(inBox).length).toBe(1);
  });

  it('dresses what is kept as a works: no glazing of today, no flat marina roofs', () => {
    expect(NOSS.look.win).not.toBe(WIN.glazed);
    expect(NOSS.look.shape).toBe('g');
    const near = LANDMARKS.filter((l) => l.id.startsWith('noss-'));
    expect(near.length).toBeGreaterThanOrEqual(4);
    for (const l of near) expect(l.win, l.id).not.toBe(WIN.glazed);
    expect(LANDMARKS.some((l) => l.id.startsWith('noss-commercial'))).toBe(false);
    const town = realTownData().features.buildings;
    for (const l of near) expect(town.filter((b) => landmarkFor(b.r)?.id === l.id).length, l.id).toBe(1);
  });

  it('stands every shed on the ground it is given, clear of what is kept, of the cranes, the sheerlegs and the slip', () => {
    const t = realTownData();
    expect(NOSS_SHEDS.length).toBe(12);
    for (const s of NOSS_SHEDS) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const [e, n] of corners(s)) {
        const g = t.groundAt(e, n);
        lo = Math.min(lo, g);
        hi = Math.max(hi, g);
        expect(nossShedAt(e, n), s.id).toBe(true);
        for (const b of t.features.buildings) expect(inside(b.r, e, n), `${s.id} (${e.toFixed(1)}, ${n.toFixed(1)})`).toBe(false);
      }
      // Above high water, its floor between the lowest and the highest ground under it, and room to stand up in.
      expect(lo, s.id).toBeGreaterThan(2.4);
      expect(s.base, s.id).toBeGreaterThanOrEqual(lo - 0.6);
      expect(s.base, s.id).toBeLessThanOrEqual(hi + 0.6);
      expect(s.eaves - hi, s.id).toBeGreaterThan(2.2);
      expect(s.ridge, s.id).toBeGreaterThan(s.eaves + 1);
    }
    for (const c of NOSS_PLANT) expect(nossShedAt(c.at[0], c.at[1], 3), c.id).toBe(false);
    // (noss) The building berth's head is at the works' doors (docs/1967/noss.md): it runs up to them and not into them.
    for (const sl of NOSS_SLIPS) {
      for (let f = 0; f <= 1; f += 0.1) expect(nossShedAt(sl.from[0] + (sl.to[0] - sl.from[0]) * f, sl.from[1] + (sl.to[1] - sl.from[1]) * f, f === 0 ? 0.5 : sl.width / 2 + 2)).toBe(false);
    }
  });

  it('gives the works a yard’s ground with no garden tree on it or in a shed', () => {
    const area = AREAS.find((a) => a.id === 'noss-works')!;
    expect(area.ground).toBe('ballast');
    expect(area.buildings).toBe(false);
    expect(area.roads).toBe(false);
    expect(area.keepNumbers).toBe(true);
    expect(area.ring).toBe(NOSS_GROUND);
    const t = realTownData();
    // Its edge keeps off the foreshore (the highest water any file plays at is under 2.5 m).
    for (const [e, n] of NOSS_GROUND) expect(t.groundAt(e, n), `(${e}, ${n})`).toBeGreaterThan(2.0);
    // The big building's bays, its wing and the south shed are on it.
    for (const id of ['works-bay-1', 'works-bay-2', 'works-bay-3', 'works-bay-4', 'works-big-shed', 'works-north', 'south-shed', 'south-shed-west']) {
      const s = NOSS_SHEDS.find((x) => x.id === id)!;
      expect(inside(NOSS_GROUND, s.at[0], s.at[1]), id).toBe(true);
    }
    for (const s of NOSS_SHEDS) for (const [e, n] of corners(s)) expect(treelessAt(e, n), s.id).toBe(true);
    // And the rule does not reach the woods across the river or the town.
    expect(treelessAt(-700, 1560)).toBe(false);
    expect(treelessAt(-450, 2050)).toBe(false);
  });
});
