import * as THREE from 'three';

/** The ripples' slopes are kept in a byte as a share of this many times their root mean square. */
export const SLOPE_UNIT = 3;
const RIPPLE_N = 256;

/**
 * The river's ripples (agent tide): one small tile made once at the start (no download), two bytes a texel, the slopes of a patch
 * of short-crested waves running mostly along u: along u and along v, each a share of `unit` times their root mean
 * square. Every wave goes a whole number of times into the tile, so it has no seam.
 */
export function rippleSlopes(out: Uint8Array, size: number, unit: number): void {
  let seed = 412;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) >>> 8) / 16777216;
  const su = new Float32Array(size * size);
  const sv = new Float32Array(size * size);
  const WAVES = 46;
  for (let w = 0; w < WAVES; w++) {
    const k = 4.5 * Math.pow(26 / 4.5, (w + rnd()) / WAVES);
    // Most run with the wind, a few well across it.
    const s = 2 * rnd() - 1;
    const a = 1.25 * s * Math.abs(s) + 0.35 * (rnd() - 0.5);
    const kx = Math.round(k * Math.cos(a));
    const ky = Math.round(k * Math.sin(a));
    const kl = Math.hypot(kx, ky) || 1;
    const amp = 0.7 + 0.6 * rnd();
    const ph = 2 * Math.PI * rnd();
    const step = (2 * Math.PI) / size;
    const cx = Math.cos(kx * step);
    const sx = Math.sin(kx * step);
    for (let y = 0; y < size; y++) {
      let c = Math.cos(ky * step * y + ph);
      let q = Math.sin(ky * step * y + ph);
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        // (Crests a little sharper than troughs: the slope leans on its own second harmonic.)
        const sl = amp * (c + 0.22 * (2 * c * q));
        su[i]! += (sl * kx) / kl;
        sv[i]! += (sl * ky) / kl;
        const c2 = c * cx - q * sx;
        q = q * cx + c * sx;
        c = c2;
      }
    }
  }
  let v = 0;
  for (let i = 0; i < su.length; i++) v += su[i]! ** 2 + sv[i]! ** 2;
  const f = 1 / (unit * Math.sqrt(v / su.length));
  const byte = (x: number) => Math.round(255 * Math.min(1, Math.max(0, 0.5 + 0.5 * x * f)));
  for (let i = 0; i < su.length; i++) {
    out[i * 2] = byte(su[i]!);
    out[i * 2 + 1] = byte(sv[i]!);
  }
}

let made: THREE.DataTexture | undefined;
/** The tile as the water has it: one upload, repeating, with its smaller copies (which are flat: far off the ripples fade). */
export function rippleTexture(): THREE.DataTexture {
  if (made) return made;
  const bytes = new Uint8Array(RIPPLE_N * RIPPLE_N * 2);
  rippleSlopes(bytes, RIPPLE_N, SLOPE_UNIT);
  made = new THREE.DataTexture(bytes, RIPPLE_N, RIPPLE_N, THREE.RGFormat, THREE.UnsignedByteType);
  made.wrapS = made.wrapT = THREE.RepeatWrapping;
  made.magFilter = THREE.LinearFilter;
  made.minFilter = THREE.LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.needsUpdate = true;
  return made;
}
