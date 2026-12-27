import { describe, expect, it } from 'vitest';
import { DETAIL, DETAIL_LAYERS, MADE_TILES, packLayer, readDetail, setDetail } from '../../src/render/ground67/detail';
import { GROUND_UNIFORMS } from '../../src/render/ground67/uniforms';
import { LAID, layGrounds, wantsGrounds, withLayers } from '../../src/render/photo/lay';
import { PHOTO_GROUNDS } from '../../src/render/photo/plan';

/** Gull Britannia (swatch): a photographed ground takes its own layer's place and no other's, and nobody is sent one who should not be. */
describe('the photographed grounds laid', () => {
  const N = 8;
  const made = new Uint8Array(N * N * 4 * DETAIL_LAYERS).fill(7);

  it('a layer that came takes its place with its own tile; the rest stay made', () => {
    const layer = new Uint8Array(N * N * 4).fill(200);
    const { bytes, tiles } = withLayers(made, MADE_TILES, { shingle: layer }, N);
    for (const [name, d] of Object.entries(DETAIL)) {
      const mine = bytes.subarray(d.layer * N * N * 4, (d.layer + 1) * N * N * 4);
      expect(mine.every((b) => b === (name === 'shingle' ? 200 : 7)), name).toBe(true);
      expect(tiles[d.layer], name).toBe(name === 'shingle' ? PHOTO_GROUNDS.shingle.tile : d.tile);
    }
    expect(made.every((b) => b === 7)).toBe(true);
  });

  it('with nothing come, the made ground and its tiles stand', () => {
    setDetail(made.slice(), N);
    const before = GROUND_UNIFORMS.uDetail.value;
    expect(layGrounds()).toBe(false);
    expect(GROUND_UNIFORMS.uDetail.value).toBe(before);
    [...GROUND_UNIFORMS.uDetailTile.value].forEach((t, i) => expect(t).toBeCloseTo(MADE_TILES[i]!, 5));
  });

  it('the shader is given a layer and no tile of its own, and the layers are in the order of their numbers', () => {
    expect(readDetail('earth', 'p', 'x', 'y')).toBe('gDetail(3.0, p, x, y)');
    expect(Object.values(DETAIL).map((d) => d.layer)).toEqual([0, 1, 2, 3, 4, 5]);
    for (const name of LAID) expect(PHOTO_GROUNDS[name].tile).toBeGreaterThan(0);
  });

  it('a hollow is a hollow: the slope of a packed layer falls towards it', () => {
    const h = Float32Array.from({ length: N * N }, (_, k) => (k % N) / N);
    const out = new Uint8Array(N * N * 4);
    packLayer(out, 0, N, h, new Float32Array(N * N), 1, 0.1);
    expect(out[4 * 4]).toBeGreaterThan(128);
    expect(out[4 * 4 + 1]).toBe(128);
  });

  it('not to a telephone, nor on Smooth, nor to whoever spares their data', () => {
    expect(wantsGrounds({ finger: false, scenery: 'high', saveData: false })).toBe(true);
    expect(wantsGrounds({ finger: true, scenery: 'high', saveData: false })).toBe(false);
    expect(wantsGrounds({ finger: false, scenery: 'low', saveData: false })).toBe(false);
    expect(wantsGrounds({ finger: false, scenery: 'high', saveData: true })).toBe(false);
  });
});
