/**
 * A short generated room for the music's renders in Node (agent maestro): eight damped combs and four all-passes a
 * side, after Schroeder and Moorer, about 0.9 s to fall 60 dB. The game has no second hall of its own (agent foley's
 * reverberation send is the game's); this is only so that what the tools measure and what the owner hears in the
 * audition is near what the game will play once the music is sent to that hall (docs/sound/music.md says how much).
 */
import type { Stereo } from './mix';

const COMBS = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
const ALLPASS = [556, 441, 341, 225];
const SPREAD = 23;

function side(input: Float32Array, sr: number, offset: number, feedback: number, damp: number, len: number): Float32Array {
  const k = sr / 44100;
  const out = new Float32Array(len);
  for (const d0 of COMBS) {
    const d = Math.round((d0 + offset) * k);
    const buf = new Float32Array(d);
    let idx = 0;
    let store = 0;
    for (let i = 0; i < len; i++) {
      const y = buf[idx]!;
      store = y * (1 - damp) + store * damp;
      buf[idx] = (i < input.length ? input[i]! : 0) + store * feedback;
      out[i] = out[i]! + y;
      if (++idx >= d) idx = 0;
    }
  }
  for (const d0 of ALLPASS) {
    const d = Math.round((d0 + offset) * k);
    const buf = new Float32Array(d);
    let idx = 0;
    for (let i = 0; i < len; i++) {
      const b = buf[idx]!;
      const x = out[i]!;
      buf[idx] = x + b * 0.5;
      out[i] = b - x;
      if (++idx >= d) idx = 0;
    }
  }
  return out;
}

/**
 * The music in a room: the dry signal and the room's, the room `wetDb` under the dry (−14 dB is a small studio with
 * the band close to the microphones). Returns a new buffer with the room's tail.
 */
export function inRoom(dry: Stereo, sr: number, o: { wetDb?: number; size?: number; damp?: number; predelay?: number } = {}): Stereo {
  const tail = Math.round(1.4 * sr);
  const len = dry.left.length + tail;
  const size = o.size ?? 0.72;
  const damp = o.damp ?? 0.45;
  const pre = Math.round((o.predelay ?? 0.012) * sr);
  const mono = new Float32Array(dry.left.length + pre);
  for (let i = 0; i < dry.left.length; i++) mono[i + pre] = (dry.left[i]! + dry.right[i]!) * 0.5 * 0.015;
  const wl = side(mono, sr, 0, size, damp, len);
  const wr = side(mono, sr, SPREAD, size, damp, len);
  const wet = Math.pow(10, (o.wetDb ?? -14) / 20);
  // The room's level is set against the dry: its gain is measured once (it depends only on size), not guessed.
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const dl = i < dry.left.length ? dry.left[i]! : 0;
    const dr = i < dry.right.length ? dry.right[i]! : 0;
    left[i] = dl + wl[i]! * wet * 8;
    right[i] = dr + wr[i]! * wet * 8;
  }
  return { left, right };
}
