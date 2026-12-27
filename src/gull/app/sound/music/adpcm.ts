/**
 * The recorded notes' files (agent score67): IMA ADPCM in a WAV, four bits a sample, mono. Decoded here in a few
 * lines and not by `decodeAudioData`, for three reasons: it is the same in every browser and in Node, so the tests
 * hear what the player hears; it is done in the music's worker and costs the page nothing; and any note can be read
 * out of the packed file when it is wanted, so the set takes the same memory as it took on the wire. Pure.
 *
 * Every note of a pack begins on a block, so a note is read without reading those before it.
 */

const STEPS = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552,
  1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767,
];
const TURN = [-1, -1, -1, -1, 2, 4, 6, 8];

/** Bytes in a block, and the samples it holds: one whole in its head, then two a byte. */
export const BLOCK = 512;
export const PER_BLOCK = (BLOCK - 4) * 2 + 1;

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);

/** One step of the coder both ways: the change a four-bit code stands for. */
function change(code: number, step: number): number {
  let d = step >> 3;
  if (code & 4) d += step;
  if (code & 2) d += step >> 1;
  if (code & 1) d += step >> 2;
  return code & 8 ? -d : d;
}

/** Whole samples (−32768 to 32767) as blocks; the last block is made up with silence. */
export function encode(pcm: Int16Array): Uint8Array {
  const blocks = Math.ceil(pcm.length / PER_BLOCK);
  const out = new Uint8Array(blocks * BLOCK);
  let index = 0;
  for (let b = 0; b < blocks; b++) {
    const at = (i: number) => pcm[b * PER_BLOCK + i] ?? 0;
    let pred = at(0);
    const o = b * BLOCK;
    out[o] = pred & 255;
    out[o + 1] = (pred >> 8) & 255;
    out[o + 2] = index;
    for (let i = 1; i < PER_BLOCK; i++) {
      const step = STEPS[index]!;
      let diff = at(i) - pred;
      let code = 0;
      if (diff < 0) {
        code = 8;
        diff = -diff;
      }
      if (diff >= step) {
        code |= 4;
        diff -= step;
      }
      if (diff >= step >> 1) {
        code |= 2;
        diff -= step >> 1;
      }
      if (diff >= step >> 2) code |= 1;
      pred = clamp(pred + change(code, step), -32768, 32767);
      index = clamp(index + TURN[code & 7]!, 0, 88);
      const k = i - 1;
      out[o + 4 + (k >> 1)] = out[o + 4 + (k >> 1)]! | (k & 1 ? code << 4 : code);
    }
  }
  return out;
}

/** `length` samples from block `block` on, −1 to 1. */
export function decode(data: Uint8Array, block: number, length: number): Float32Array {
  const out = new Float32Array(length);
  let n = 0;
  for (let b = block; n < length; b++) {
    const o = b * BLOCK;
    if (o + BLOCK > data.length) break;
    let pred = ((data[o]! | (data[o + 1]! << 8)) << 16) >> 16;
    let index = clamp(data[o + 2]!, 0, 88);
    out[n++] = pred / 32768;
    for (let k = 0; k < PER_BLOCK - 1 && n < length; k++) {
      const byte = data[o + 4 + (k >> 1)]!;
      const code = k & 1 ? byte >> 4 : byte & 15;
      pred = clamp(pred + change(code, STEPS[index]!), -32768, 32767);
      index = clamp(index + TURN[code & 7]!, 0, 88);
      out[n++] = pred / 32768;
    }
  }
  return out;
}

/** The file round the blocks: a WAV any sound program opens (format 0x11). */
export function wav(blocks: Uint8Array, sr: number): Uint8Array {
  const out = new Uint8Array(60 + blocks.length);
  const v = new DataView(out.buffer);
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  v.setUint32(4, 52 + blocks.length, true);
  text(8, 'WAVEfmt ');
  v.setUint32(16, 20, true);
  v.setUint16(20, 0x11, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sr, true);
  v.setUint32(28, Math.round((sr * BLOCK) / PER_BLOCK), true);
  v.setUint16(32, BLOCK, true);
  v.setUint16(34, 4, true);
  v.setUint16(36, 2, true);
  v.setUint16(38, PER_BLOCK, true);
  text(40, 'fact');
  v.setUint32(44, 4, true);
  v.setUint32(48, (blocks.length / BLOCK) * PER_BLOCK, true);
  text(52, 'data');
  v.setUint32(56, blocks.length, true);
  out.set(blocks, 60);
  return out;
}

/** The blocks in such a file, or undefined if it is not one of ours (an error page, a cut-off download). */
export function blocksOf(file: Uint8Array, sr: number): Uint8Array | undefined {
  if (file.length < 60 + BLOCK) return undefined;
  const v = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (v.getUint32(0, false) !== 0x52494646 || v.getUint16(20, true) !== 0x11 || v.getUint32(24, true) !== sr || v.getUint16(32, true) !== BLOCK) return undefined;
  return v.getUint32(56, true) === file.length - 60 ? file.subarray(60) : undefined;
}
