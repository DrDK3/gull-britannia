/**
 * The music mixed (agent maestro): notes rendered by their instruments (instruments.ts), placed in time and in the
 * stereo, and summed into a bar's buffer. Pure: Float32Arrays in and out, so the game (through a worker or in idle
 * slices), the tools and the tests all mix the same way.
 *
 * Rendered notes are kept in a small cache (by instrument, pitch, length and touch, a little rounded, and one of three
 * variations), because a written tune repeats its notes; the cache holds no more than its byte budget.
 */
import { barSeconds, barSoundings, type Cue, type Part, type Sounding } from './arrange';
import { INSTRUMENTS } from './instruments';

export interface Stereo {
  left: Float32Array;
  right: Float32Array;
}

export class NoteCache {
  private map = new Map<string, Float32Array>();
  private bytes = 0;
  hits = 0;
  misses = 0;
  /** Milliseconds spent rendering notes, all told, and the longest single note. */
  renderMs = 0;
  longestMs = 0;

  constructor(
    readonly sr: number,
    readonly maxBytes = 8 * 1024 * 1024,
    private readonly now: () => number = () => 0,
  ) {}

  get size(): number {
    return this.bytes;
  }

  /** Forget every note (the recordings have come, and the next bar is to be played on them). */
  clear(): void {
    this.map.clear();
    this.bytes = 0;
  }

  note(s: Sounding): Float32Array {
    const ins = INSTRUMENTS[s.inst];
    const durQ = ins.struck ? 0 : ins.sustained ? Math.round(s.dur * 40) / 40 : Math.round(Math.min(s.dur, 6) * 20) / 20;
    const velQ = Math.round(s.vel * 16) / 16;
    const variant = s.seed % 3;
    const key = `${s.inst}:${ins.unpitched ? 0 : s.midi}:${durQ}:${velQ}:${variant}`;
    const hit = this.map.get(key);
    if (hit) {
      this.hits++;
      // Most recently used last.
      this.map.delete(key);
      this.map.set(key, hit);
      return hit;
    }
    this.misses++;
    const t0 = this.now();
    const buf = ins.render({ midi: s.midi, dur: durQ, vel: velQ, seed: 7919 * (variant + 1) + s.midi }, this.sr);
    const ms = this.now() - t0;
    this.renderMs += ms;
    this.longestMs = Math.max(this.longestMs, ms);
    this.map.set(key, buf);
    this.bytes += buf.byteLength;
    while (this.bytes > this.maxBytes && this.map.size > 1) {
      const [k, v] = this.map.entries().next().value as [string, Float32Array];
      this.map.delete(k);
      this.bytes -= v.byteLength;
    }
    return buf;
  }
}

/** Constant-power gains for a pan of −1 to 1. */
export function panGains(pan: number): [number, number] {
  const a = ((Math.max(-1, Math.min(1, pan)) + 1) * Math.PI) / 4;
  return [Math.cos(a), Math.sin(a)];
}

/** Mix notes into a stereo buffer (each note at its time `t` in seconds); its length is the last note's end. */
export function mixNotes(sounds: Sounding[], cache: NoteCache, minSeconds = 0): Stereo {
  const sr = cache.sr;
  const rendered = sounds.map((s) => ({ s, buf: cache.note(s) }));
  let len = Math.ceil(minSeconds * sr);
  for (const { s, buf } of rendered) len = Math.max(len, Math.round(s.t * sr) + buf.length);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  for (const { s, buf } of rendered) {
    const [gl, gr] = panGains(s.pan);
    const off = Math.round(s.t * sr);
    const g = s.gain;
    for (let i = 0; i < buf.length; i++) {
      const x = buf[i]! * g;
      left[off + i] = left[off + i]! + x * gl;
      right[off + i] = right[off + i]! + x * gr;
    }
  }
  return { left, right };
}

/** One bar of a cue, mixed: its buffer runs on past the bar line by as long as its last note rings. */
export function renderBar(cue: Cue, bar: number, cache: NoteCache, rung = 0, filter?: (p: Part) => boolean): Stereo & { seconds: number } {
  const b = cue.loop ? ((bar % cue.bars) + cue.bars) % cue.bars : bar;
  return { ...mixNotes(barSoundings(cue, bar, rung, filter), cache), seconds: barSeconds(cue, b) };
}

/**
 * A run of bars of a cue mixed end to end (for the tools and the tests): `from` for `count` bars at rung `rung`
 * (a function of the bar for a rise and fall), into one buffer with its last notes' tails.
 */
export function renderCue(cue: Cue, cache: NoteCache, o: { from?: number; count?: number; rung?: number | ((bar: number) => number) } = {}): Stereo & { seconds: number } {
  const from = o.from ?? 0;
  const count = o.count ?? cue.bars;
  const sr = cache.sr;
  const pieces: { at: number; st: Stereo }[] = [];
  let at = 0;
  for (let k = 0; k < count; k++) {
    const bar = from + k;
    const rung = typeof o.rung === 'function' ? o.rung(bar) : (o.rung ?? 0);
    const r = renderBar(cue, bar, cache, rung);
    pieces.push({ at, st: r });
    at += r.seconds;
  }
  return { ...joinAt(pieces, sr, at), seconds: at };
}

/** Stereo pieces laid at their times (s) into one buffer at least `minSeconds` long. */
export function joinAt(pieces: { at: number; st: Stereo }[], sr: number, minSeconds = 0): Stereo {
  let len = Math.ceil(minSeconds * sr);
  for (const p of pieces) len = Math.max(len, Math.round(p.at * sr) + p.st.left.length);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  for (const p of pieces) {
    const off = Math.round(p.at * sr);
    for (let i = 0; i < p.st.left.length; i++) {
      left[off + i] = left[off + i]! + p.st.left[i]!;
      right[off + i] = right[off + i]! + p.st.right[i]!;
    }
  }
  return { left, right };
}
