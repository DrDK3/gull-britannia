/// <reference lib="webworker" />
import { packLayer } from '../ground67/pack';
import { believable, groundFromPixels, leafLevels } from './decode';

/** Gull Britannia (swatch): fetches one photographed picture, decodes it off the main thread and hands back its numbers. */
export type PhotoAsk = { id: number; url: string; kind: 'ground' | 'leaves'; n: number; tile?: number; rise?: number };
export type PhotoAnswer = { id: number; /** A ground packed as a layer of the grounds' detail (RGBA, rows south to north). */ layer?: Uint8Array; leaves?: Uint8Array[]; error?: string };

async function pixels(url: string, n: number): Promise<Uint8ClampedArray> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const bitmap = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  if (bitmap.width !== n || bitmap.height !== 2 * n) throw new Error(`${url} is ${bitmap.width} by ${bitmap.height}`);
  const g = new OffscreenCanvas(n, 2 * n).getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('no canvas in a worker');
  g.drawImage(bitmap, 0, 0);
  bitmap.close();
  return g.getImageData(0, 0, n, 2 * n).data;
}

self.onmessage = async (ev: MessageEvent<PhotoAsk>) => {
  const { id, url, kind, n, tile = 1, rise = 0 } = ev.data;
  const post = (a: PhotoAnswer, move: Transferable[] = []) => (self as unknown as Worker).postMessage(a, move);
  try {
    const px = await pixels(url, n);
    if (kind === 'ground') {
      const ground = groundFromPixels(px, n);
      if (!believable(ground.h, n)) throw new Error('the canvas did not give the picture back');
      const layer = new Uint8Array(n * n * 4);
      packLayer(layer, 0, n, ground.h, ground.t, tile, rise);
      post({ id, layer }, [layer.buffer]);
    } else {
      const cut = groundFromPixels(px, n).t;
      if (!believable(cut, n)) throw new Error('the canvas did not give the picture back');
      const leaves = leafLevels(px, n);
      post({ id, leaves }, leaves.map((l) => l.buffer));
    }
  } catch (e) {
    post({ id, error: String(e) });
  }
};
