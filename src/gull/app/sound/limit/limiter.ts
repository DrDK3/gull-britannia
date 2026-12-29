/**
 * (mixdown, O-127) The limiter at the end of the mix: a true one. It looks 2 ms ahead, reads the true peak (four times
 * oversampled, between the samples as a loudspeaker makes them) and turns the gain down before the peak arrives, so that
 * nothing leaves over the ceiling; below it, it is a delay of 2 ms and nothing else. Pure arithmetic, block by block: run
 * on the audio thread by worklet.ts, and by tests/gull/limiter.test.ts.
 *
 * How: the gain each moment needs, the least of those over the look-ahead, let up slowly, and averaged over the same
 * look-ahead. An average of numbers each low enough is low enough, so the line holds whatever comes.
 */

/** The ceiling (dBTP), under the −1 the mix is held to: the oversampling is out by a tenth or two at most. */
export const CEILING_DB = -1.3;
const LOOK_S = 0.002;
const RELEASE_S = 0.12;
/** Between two samples a wave may stand this much over both: under it nothing need be worked out. */
const QUIET = 0.5;
const TAPS = 12;

/** The three points between two samples: a windowed sinc of twenty-four taps each. */
const PHASES = [1, 2, 3].map((p) => {
  const row = new Float32Array(2 * TAPS);
  for (let j = 0; j < 2 * TAPS; j++) {
    const x = j - (TAPS - 1) - p / 4;
    row[j] = (Math.sin(Math.PI * x) / (Math.PI * x)) * (0.5 + 0.5 * Math.cos((Math.PI * x) / (TAPS + 1)));
  }
  return row;
});

export class Limiter {
  private readonly ceil: number;
  private readonly look: number;
  private readonly size: number;
  private readonly delay: Float32Array[];
  /** The gain asked for at each of the last samples; the averaged ones; the candidates for the least of the window. */
  private readonly box: Float32Array;
  private sum: number;
  private readonly wants: Float32Array;
  private readonly dq: Int32Array;
  private head = 0;
  private tail = 0;
  private g = 1;
  private readonly up: number;
  private i = 0;
  /** The least gain given since this was last read (1 for none): what it took off. */
  least = 1;

  constructor(rate: number, channels = 2, ceilingDb = CEILING_DB) {
    this.ceil = Math.pow(10, ceilingDb / 20);
    this.look = Math.max(8, Math.round(LOOK_S * rate));
    this.size = 1 << Math.ceil(Math.log2(4 * this.look + 4 * TAPS));
    this.delay = Array.from({ length: channels }, () => new Float32Array(this.size));
    this.box = new Float32Array(this.look).fill(1);
    this.sum = this.look;
    this.wants = new Float32Array(this.size).fill(1);
    this.dq = new Int32Array(this.size);
    this.up = 1 - Math.exp(-1 / (RELEASE_S * rate));
  }

  /** How late the sound leaves (samples). */
  get latency(): number {
    return this.look + TAPS;
  }

  process(input: readonly Float32Array[], output: readonly Float32Array[]): void {
    const n = output[0]!.length;
    const mask = this.size - 1;
    const { look, ceil, wants, dq, box, delay } = this;
    const late = this.latency;
    for (let k = 0; k < n; k++) {
      const i = this.i++;
      let peak = 0;
      for (let c = 0; c < delay.length; c++) {
        const d = delay[c]!;
        const x = (input[c] ?? input[0])?.[k] ?? 0;
        d[i & mask] = x;
        // The point TAPS back has as many samples after it as before: its own height and the three between it and the next.
        const at = i - TAPS;
        const a = Math.abs(d[at & mask]!);
        const b = Math.abs(d[(at + 1) & mask]!);
        const m = a > b ? a : b;
        if (m > peak) peak = m;
        if (m > QUIET * ceil)
          for (const row of PHASES) {
            let y = 0;
            for (let j = 0; j < 2 * TAPS; j++) y += d[(at - TAPS + 1 + j) & mask]! * row[j]!;
            if (y < 0) y = -y;
            if (y > peak) peak = y;
          }
      }
      const want = peak > ceil ? ceil / peak : 1;
      wants[i & mask] = want;
      // The least wanted over the last `look` samples (a queue of the candidates, least first).
      while (this.tail > this.head && wants[dq[(this.tail - 1) & mask]! & mask]! >= want) this.tail--;
      dq[this.tail++ & mask] = i;
      while (dq[this.head & mask]! <= i - look - 1) this.head++;
      const low = wants[dq[this.head & mask]! & mask]!;
      this.g = low < this.g ? low : this.g + (low - this.g) * this.up;
      const b = i % look;
      this.sum += this.g - box[b]!;
      box[b] = this.g;
      if (this.sum > look) this.sum = look;
      const gain = this.sum / look;
      if (gain < this.least) this.least = gain;
      const from = (i - late) & mask;
      for (let c = 0; c < output.length; c++) output[c]![k] = (delay[c] ?? delay[0]!)[from]! * gain;
    }
    // Rounding never builds up.
    if (this.i % (look * 64) < n) {
      let s = 0;
      for (const v of box) s += v;
      this.sum = s;
    }
  }
}
