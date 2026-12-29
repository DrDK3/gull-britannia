/**
 * An audio clock and a mixer in plain numbers (agent overture): enough of Web Audio for the music's player to run on in
 * Node, sample by sample, faster than time: gains that follow their automation, and buffers started and stopped where
 * they are told. The tests listen to what comes out; tools/score/seam.ts does with the shipped files.
 */
type Ev = { k: 'set' | 'lin' | 'tau'; v: number; t: number; tc: number };

class Param {
  private evs: Ev[] = [];
  private base: number;
  constructor(v: number) {
    this.base = v;
  }
  get value(): number {
    return this.base;
  }
  set value(v: number) {
    this.base = v;
    this.evs = [];
  }
  private add(e: Ev): void {
    this.evs.push(e);
    this.evs.sort((a, b) => a.t - b.t);
  }
  setValueAtTime(v: number, t: number): void {
    this.add({ k: 'set', v, t, tc: 0 });
  }
  linearRampToValueAtTime(v: number, t: number): void {
    this.add({ k: 'lin', v, t, tc: 0 });
  }
  setTargetAtTime(v: number, t: number, tc: number): void {
    this.add({ k: 'tau', v, t, tc });
  }
  cancelScheduledValues(t: number): void {
    this.evs = this.evs.filter((e) => e.t < t);
  }
  at(t: number): number {
    let v = this.base;
    let from = 0;
    let cur: Ev | undefined;
    for (const e of this.evs) {
      if (e.t > t) {
        if (e.k !== 'lin') break;
        const a = cur?.k === 'tau' ? cur.v + (v - cur.v) * Math.exp(-(from - from) / cur.tc) : v;
        return a + ((e.v - a) * (t - from)) / Math.max(1e-9, e.t - from);
      }
      if (cur?.k === 'tau') v = cur.v + (v - cur.v) * Math.exp(-(e.t - cur.t) / cur.tc);
      if (e.k !== 'tau') v = e.v;
      cur = e;
      from = e.t;
    }
    return cur?.k === 'tau' ? cur.v + (v - cur.v) * Math.exp(-(t - cur.t) / cur.tc) : v;
  }
  /** Forget what is past. */
  settle(t: number): void {
    if (this.evs.length < 12) return;
    const v = this.at(t);
    this.evs = [{ k: 'set', v, t, tc: 0 }, ...this.evs.filter((e) => e.t > t)];
  }
}

export class SimBuffer {
  readonly numberOfChannels: number;
  readonly length: number;
  readonly sampleRate: number;
  private readonly ch: Float32Array[];
  constructor(ch: Float32Array[], rate: number) {
    this.ch = ch;
    this.numberOfChannels = ch.length;
    this.length = ch[0]!.length;
    this.sampleRate = rate;
  }
  get duration(): number {
    return this.length / this.sampleRate;
  }
  getChannelData(i: number): Float32Array {
    return this.ch[i]!;
  }
}

class Node {
  readonly gain?: Param;
  to: Node[] = [];
  connect(n: Node): Node {
    this.to.push(n);
    return n;
  }
  disconnect(): void {
    this.to = [];
  }
}
class Gain extends Node {
  override readonly gain = new Param(1);
}
class Source extends Node {
  buffer?: SimBuffer;
  onended?: () => void;
  when = Infinity;
  offset = 0;
  end = Infinity;
  private readonly sim: Sim;
  constructor(sim: Sim) {
    super();
    this.sim = sim;
  }
  start(when = 0, offset = 0): void {
    this.when = Math.max(when, this.sim.currentTime);
    this.offset = offset;
    this.sim.sources.add(this);
    this.sim.starts.push({ when: this.when, asked: when, offset, buffer: this.buffer! });
  }
  stop(t = 0): void {
    this.end = Math.min(this.end, t);
  }
}

export class Sim {
  readonly sampleRate: number;
  currentTime = 0;
  readonly destination = new Node();
  sources = new Set<Source>();
  /** Everything ever started, for the tests. */
  starts: { when: number; asked: number; offset: number; buffer: SimBuffer }[] = [];
  /** The most buffers sounding at once. */
  most = 0;
  constructor(rate = 48000) {
    this.sampleRate = rate;
  }
  /** How many buffers are sounding now (not those only set to). */
  get sounding(): number {
    return [...this.sources].filter((s) => s.when <= this.currentTime).length;
  }
  createGain(): Gain {
    return new Gain();
  }
  createBufferSource(): Source {
    return new Source(this);
  }
  /** Go on by `secs` without listening. */
  skip(secs: number): void {
    const t = (this.currentTime += secs);
    let sounding = 0;
    for (const s of [...this.sources]) {
      sounding++;
      if (Math.min(s.end, s.when + s.buffer!.duration - s.offset) > t) continue;
      this.sources.delete(s);
      queueMicrotask(() => s.onended?.());
    }
    this.most = Math.max(this.most, sounding);
  }
  /** Go on by `secs`, and give back what was heard. */
  render(secs: number): [Float32Array, Float32Array] {
    const n = Math.round(secs * this.sampleRate);
    const out: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
    const t0 = this.currentTime;
    const dt = 1 / this.sampleRate;
    let sounding = 0;
    for (const s of [...this.sources]) {
      const b = s.buffer!;
      const end = Math.min(s.end, s.when + b.duration - s.offset);
      const i0 = Math.max(0, Math.ceil((s.when - t0) / dt - 1e-6));
      const i1 = Math.min(n, Math.floor((end - t0) / dt));
      if (i1 > i0) sounding++;
      // Every way from the source to the destination, as the gains on it.
      const ways: Param[][] = [];
      const walk = (x: Node, g: Param[]) => {
        for (const y of x.to) {
          if (y === this.destination) ways.push(g);
          else walk(y, y.gain ? [...g, y.gain] : g);
        }
      };
      walk(s, []);
      const L = b.getChannelData(0);
      const R = b.getChannelData(Math.min(1, b.numberOfChannels - 1));
      for (const way of ways) {
        // Gains worked every 32 samples, straight between.
        const STEP = 32;
        const at = (i: number) => way.reduce((a, p) => a * p.at(t0 + i * dt), 1);
        for (let k = i0; k < i1; k += STEP) {
          const m = Math.min(i1, k + STEP);
          const a = at(k);
          const z = at(m);
          if (!a && !z) continue;
          for (let i = k; i < m; i++) {
            const g = a + ((z - a) * (i - k)) / (m - k);
            const x = (t0 + i * dt - s.when + s.offset) * b.sampleRate;
            const j = Math.floor(x);
            const f = x - j;
            const read = (c: Float32Array): number => {
              const p0 = c[j - 1] ?? 0;
              const p1 = c[j] ?? 0;
              const p2 = c[j + 1] ?? 0;
              const p3 = c[j + 2] ?? 0;
              return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
            };
            out[0]![i]! += g * read(L);
            out[1]![i]! += g * read(R);
          }
        }
      }
      if (end <= t0 + secs) {
        this.sources.delete(s);
        queueMicrotask(() => s.onended?.());
      }
    }
    this.most = Math.max(this.most, sounding);
    this.currentTime = t0 + n * dt;
    return out;
  }
}

/** Let what was promised come true (a fetch, a decode). */
export const settle = async (): Promise<void> => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};
