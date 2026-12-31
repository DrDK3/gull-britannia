import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLOUD_PARS_GLSL } from '../../src/gull/view/cloudShade';
import { LAWN_EDGE_GLSL, LAWN_GLSL, lawnEnds } from '../../src/render/green/lawns';
import { NIGHT_BOUNCE, WET, WET_GROUND } from '../../src/render/ground67/detail';
import { GROUND_GRAIN, GROUND_PAINT, SETT, settShape } from '../../src/render/ground67/paint';
import { openTarGlsl, PATCH, TILE_HEAD } from '../../src/render/ground67/tar';

/** Gull Britannia (groundwork): the open ground near to (reports/agents/groundwork.md). Drawing only. */

describe('open tar', () => {
  const tar = openTarGlsl('H');
  it('is a rule of place alone, so a patch stays where it is', () => {
    // No clock, no eye, no screen: what it is given is the place, a pixel's size and the fades.
    expect(tar).not.toMatch(/uTime|cameraPosition|gl_FragCoord|vViewPosition/);
    // It is called inside branches, so it takes no derivative and reads no texture that would.
    expect(tar + TILE_HEAD).not.toMatch(/fwidth|dFd[xy]|texture2D|texture\(/);
  });
  it('is one function for the quays and for the ways across them', () => {
    expect(GROUND_GRAIN).toContain(openTarGlsl('tHash'));
    const roads = readFileSync('src/render/roads.ts', 'utf8');
    expect(roads).toContain("${openTarGlsl('rHash')}");
    expect(roads).toContain('tarP * openTar(gAt,');
    expect(GROUND_PAINT).toContain('tarC *= openTar(gp,');
  });
  it('takes the noise the clouds hold already, declared by the same words', () => {
    const guard = /#ifndef TILE_DECLARED\n#define TILE_DECLARED\nuniform sampler2D uTile;\n#endif/;
    expect(TILE_HEAD).toMatch(guard);
    expect(CLOUD_PARS_GLSL).toMatch(guard);
  });
  it('keeps the largest patch inside its own cell', () => {
    expect(2 * (0.4 + 1.5) + 0.3).toBeLessThan(PATCH.cell[0]);
    expect(2 * (0.35 + 0.95) + 0.3).toBeLessThan(PATCH.cell[1]);
  });
  it('has no word GLSL keeps for itself, and no whole number where a float is wanted', () => {
    const all = [tar, TILE_HEAD, LAWN_EDGE_GLSL, LAWN_GLSL, WET_GROUND, settShape('sj', 'se', 'vec2(0.2, 0.14)', 'px')].join('\n').replace(/\/\/.*$/gm, '');
    expect(all).not.toMatch(/\b(?:float|vec[234]|int|bool)\s+(?:patch|sample|filter|input|output|common|active|cast|half|flat|smooth)\b/);
    expect(all).not.toMatch(/NaN|undefined|Infinity/);
    expect(all).not.toMatch(/(?:float\s+\w+\s*=|[-+*/(,])\s*\d+\s*(?=[-+*/),;])/);
  });
});

describe('a lawn', () => {
  it('is whole where the mask is, and nothing where it is not', () => {
    for (const rag of [-1, 0, 1]) {
      expect(lawnEnds(1, rag)).toEqual({ grass: 1, trod: 0 });
      expect(lawnEnds(0, rag).grass).toBe(0);
    }
  });
  it('gives out within a metre, not over the mask’s four, and is trodden inside its edge', () => {
    let last = -1;
    let part = 0;
    for (let i = 0; i <= 100; i++) {
      const { grass } = lawnEnds(i / 100, 0);
      expect(grass).toBeGreaterThanOrEqual(last - 1e-9);
      last = grass;
      if (grass > 0.02 && grass < 0.98) part++;
    }
    expect(part * 0.04).toBeLessThan(1); // a hundredth of the mask's 4 m texel is 0.04 m
    expect(lawnEnds(0.45, 0).trod).toBeGreaterThan(0.5);
    expect(lawnEnds(0.45, 1).grass).toBe(1);
    expect(lawnEnds(0.45, -1).grass).toBe(0);
  });
  it('is drawn so for the shader alone: the plans read the mask, which does not know of it', () => {
    for (const file of ['src/render/green/greenMask.ts', 'src/render/green/placeGreen.ts', 'src/render/trees.ts']) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/lawnEnds|LAWN_EDGE|from '\.\/lawns'|\/tar'/);
    }
  });
});

describe('setts and the wet', () => {
  it('fills a joint with grit: lighter than the black it was, darker than the stone', () => {
    // On the terrain's scale: the stone's mean 0.45, the old joint 0.4 of it.
    const joint = 0.45 * (1 - +SETT.grit) + 0.243 * +SETT.grit;
    expect(joint).toBeGreaterThan(0.45 * 0.4 * 1.4);
    expect(joint).toBeLessThan(0.45 * 0.8);
  });
  it('shines smoother under the lamps, and by day on Smooth no more than it did', () => {
    expect(WET.low).toBeLessThan(WET.lowDay);
    expect(WET_GROUND).toMatch(/#ifndef USE_CSM\s+gFilm = mix\(0\.4200, gFilm, uLamp\.z\)/);
    expect(NIGHT_BOUNCE).toBeLessThanOrEqual(0.5);
  });
});
