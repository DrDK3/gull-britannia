import { DETAIL, DETAIL_N, type DetailLayer, setDetail } from '../ground67/detail';
import { GROUND_UNIFORMS } from '../ground67/uniforms';
import { photoGround } from './load';
import { PHOTO_GROUNDS } from './plan';

/**
 * Gull Britannia (swatch, D511 to D513): the photographed grounds in the made ones' places. They are asked for once the
 * title is up (`fetchGrounds`) and laid as a file starts (`layGrounds`), where nobody is standing on them. What does not
 * come leaves its made layer as it was. The array is the same size either way, so a photograph costs a player its
 * download and nothing in a frame.
 */
/** The grounds laid from a photograph; the others stay made (which is the better, and why: reports/agents/swatch.md). */
export const LAID: readonly DetailLayer[] = ['tar', 'stone', 'loose', 'earth', 'turf', 'shingle'];

/** Who fetches them: not a telephone or a tablet, not Smooth (its scenery is low), not who has asked to be spared data. */
export const wantsGrounds = (o: { finger: boolean; scenery: 'low' | 'high'; saveData: boolean }): boolean => !o.finger && o.scenery === 'high' && !o.saveData;

/** What has come and is not yet laid. */
let came: Partial<Record<DetailLayer, Uint8Array>> = {};
let asked: Promise<void> | undefined;

/** Bring them, once a visit. Nothing waits for this but a script that takes pictures. */
export function fetchGrounds(): Promise<void> {
  asked ??= Promise.all(
    LAID.map(async (name) => {
      const layer = await photoGround(name);
      if (layer) came[name] = layer;
    }),
  ).then(() => undefined);
  return asked;
}

/** `made` with the layers that came in their places, and the metres each layer's tile then covers. */
export function withLayers(made: Uint8Array, tiles: ArrayLike<number>, layers: Partial<Record<DetailLayer, Uint8Array>>, n: number): { bytes: Uint8Array; tiles: number[] } {
  const bytes = made.slice();
  const out = Array.from(tiles);
  for (const [name, layer] of Object.entries(layers) as [DetailLayer, Uint8Array][]) {
    bytes.set(layer, DETAIL[name].layer * n * n * 4);
    out[DETAIL[name].layer] = PHOTO_GROUNDS[name].tile;
  }
  return { bytes, tiles: out };
}

/** Lay what has come since the last file. True if the array was changed (the caller sends it to the card then and there). */
export function layGrounds(): boolean {
  const now = GROUND_UNIFORMS.uDetail.value.image as { data: Uint8Array; width: number };
  // The made set is not there yet: the photographs wait for the next file, or it would be laid over them.
  if (now.width !== DETAIL_N || !Object.keys(came).length) return false;
  const { bytes, tiles } = withLayers(now.data, GROUND_UNIFORMS.uDetailTile.value, came, DETAIL_N);
  came = {};
  setDetail(bytes, DETAIL_N, tiles);
  return true;
}

