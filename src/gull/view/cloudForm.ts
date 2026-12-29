import * as THREE from 'three';

/**
 * (agent skies) The form of a cloud, 256² texels, made once at the start (no download): what `noiseTile` has not, round growths with
 * creases between them, as a heap of cumulus has, and the way each slopes, so that one reading gives a puff and the side
 * of it the sun is on.
 *   red          the puffs: 0 in a crease, 1 at a crown
 *   green, blue  how fast they rise along x and along y (0.5: level)
 *   alpha        wisps: soft torn vapour, for an edge that is drying up
 */
export const FORM_N = 256;
/** What green and blue hold: the rise in a texel's width times this, over 0.5. */
export const FORM_SLOPE = 5;

export function cloudForm(size = FORM_N): Uint8Array {
  let seed = 612;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) >>> 8) / 16777216;
  const smooth = (n: number, amp: number, out: Float32Array) => {
    const L = Float32Array.from({ length: n * n }, rnd);
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * n;
      const j = Math.floor(fy);
      const v = fy - j;
      const sv = v * v * (3 - 2 * v);
      const a = j * n;
      const b = ((j + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * n;
        const i = Math.floor(fx);
        const u = fx - i;
        const su = u * u * (3 - 2 * u);
        const k = (i + 1) % n;
        const p = L[a + i]! + (L[a + k]! - L[a + i]!) * su;
        const q = L[b + i]! + (L[b + k]! - L[b + i]!) * su;
        out[y * size + x]! += amp * (p + (q - p) * sv - 0.5);
      }
    }
  };
  const N = size * size;
  // A slow bend, so that no growth is a plain round one.
  const bx = new Float32Array(N);
  const by = new Float32Array(N);
  for (const b of [bx, by]) {
    smooth(7, 0.05, b);
    smooth(17, 0.016, b);
  }
  const puffs = new Float32Array(N);
  for (const [n, amp] of [[5, 0.5], [11, 0.27], [23, 0.15], [47, 0.08]] as const) {
    const px = Float32Array.from({ length: n * n }, rnd);
    const py = Float32Array.from({ length: n * n }, rnd);
    for (let i = 0; i < N; i++) {
      const X = (((i % size) / size + bx[i]! + 1) % 1) * n;
      const Y = ((Math.floor(i / size) / size + by[i]! + 1) % 1) * n;
      const cx = Math.floor(X);
      const cy = Math.floor(Y);
      let d = 9;
      for (let y = -1; y <= 1; y++) {
        for (let x = -1; x <= 1; x++) {
          const k = ((cy + y + n) % n) * n + ((cx + x + n) % n);
          const ex = cx + x + 0.1 + 0.8 * px[k]! - X;
          const ey = cy + y + 0.1 + 0.8 * py[k]! - Y;
          d = Math.min(d, ex * ex + ey * ey);
        }
      }
      puffs[i]! += amp * (1 - Math.min(1, d * 0.95));
    }
  }
  const wisps = new Float32Array(N);
  const raw = new Float32Array(N);
  for (const [n, amp] of [[8, 1], [19, 0.55], [43, 0.32], [90, 0.18]] as const) smooth(n, amp, raw);
  for (let i = 0; i < N; i++) {
    const x = Math.floor((i % size) + bx[i]! * size * 2.4 + size) % size;
    const y = Math.floor(Math.floor(i / size) + by[i]! * size * 2.4 + size) % size;
    wisps[i] = raw[y * size + x]!;
  }
  const spread = (f: Float32Array) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of f) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    for (let i = 0; i < N; i++) f[i] = (f[i]! - lo) / (hi - lo);
  };
  spread(puffs);
  spread(wisps);
  const out = new Uint8Array(N * 4);
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const dx = puffs[y * size + ((x + 1) % size)]! - puffs[y * size + ((x + size - 1) % size)]!;
      const dy = puffs[((y + 1) % size) * size + x]! - puffs[((y + size - 1) % size) * size + x]!;
      out[i * 4] = byte(puffs[i]!);
      out[i * 4 + 1] = byte(0.5 + (dx / 2) * FORM_SLOPE);
      out[i * 4 + 2] = byte(0.5 + (dy / 2) * FORM_SLOPE);
      out[i * 4 + 3] = byte(wisps[i]!);
    }
  }
  return out;
}

let form: THREE.DataTexture | undefined;
export function cloudFormTile(): THREE.DataTexture {
  if (form) return form;
  form = new THREE.DataTexture(cloudForm(), FORM_N, FORM_N, THREE.RGBAFormat, THREE.UnsignedByteType);
  form.wrapS = form.wrapT = THREE.RepeatWrapping;
  form.magFilter = THREE.LinearFilter;
  form.minFilter = THREE.LinearMipmapLinearFilter;
  form.generateMipmaps = true;
  form.needsUpdate = true;
  return form;
}
