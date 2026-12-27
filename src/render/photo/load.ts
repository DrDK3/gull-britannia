import * as THREE from 'three';
import { LEAF_FILE, LEAF_N, PHOTO_GROUNDS, PHOTO_N, type PhotoGround } from './plan';
import type { PhotoAnswer, PhotoAsk } from './worker';

/**
 * Gull Britannia (swatch): brings the photographed surfaces. Nothing calls this before the title is up, nothing waits
 * for it, and whatever does not come (no file, no worker, a browser that will not give a canvas's pixels back) comes
 * as null: the made ground stays, whole. A ground may change only as a file starts, never under a standing gull:
 * whoever calls keeps what comes until then.
 */
const BASE = `${import.meta.env.BASE_URL}photo/`;

let worker: Worker | null = null;
let next = 0;
const waiting = new Map<number, (a: PhotoAnswer) => void>();

function ask(file: string, kind: PhotoAsk['kind'], n: number): Promise<PhotoAnswer> {
  return new Promise((done) => {
    const id = next++;
    try {
      if (!worker) {
        worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (ev: MessageEvent<PhotoAnswer>) => settle(ev.data);
        worker.onerror = () => {
          for (const w of [...waiting.keys()]) settle({ id: w, error: 'the worker stopped' });
        };
      }
      waiting.set(id, done);
      worker.postMessage({ id, url: new URL(BASE + file, location.href).href, kind, n } satisfies PhotoAsk);
    } catch (e) {
      waiting.delete(id);
      done({ id, error: String(e) });
    }
  });
}

function settle(a: PhotoAnswer): void {
  const done = waiting.get(a.id);
  waiting.delete(a.id);
  // The worker is let go when it has nothing left to do: its canvases are several megabytes.
  if (waiting.size === 0) {
    worker?.terminate();
    worker = null;
  }
  if (a.error) console.info(`photographed surface left out: ${a.error}`);
  done?.(a);
}

/** One ground's height and tone (rows from the south) with the size to lay it at, for `packLayer`; null if it does not come. */
export async function photoGround(name: PhotoGround): Promise<{ h: Float32Array; t: Float32Array; tile: number; rise: number } | null> {
  const { file, tile, rise } = PHOTO_GROUNDS[name];
  const { ground } = await ask(file, 'ground', PHOTO_N);
  return ground ? { ...ground, tile, rise } : null;
}

/** The leaf atlas with small copies that keep their cover: test its alpha at LEAF_TEST, never blend it. Null if it does not come. */
export async function leafTexture(): Promise<THREE.DataTexture | null> {
  const { leaves } = await ask(LEAF_FILE, 'leaves', LEAF_N);
  if (!leaves) return null;
  const tex = new THREE.DataTexture(leaves[0]!, LEAF_N, LEAF_N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.mipmaps = leaves.map((data, i) => ({ data, width: LEAF_N >> i, height: LEAF_N >> i }));
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
