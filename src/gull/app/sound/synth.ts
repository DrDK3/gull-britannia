/**
 * Recipes (recipes.ts) made into Web Audio graphs. Works on a live AudioContext and on an OfflineAudioContext alike
 * (tools/measure-sound.cjs renders through the latter). Every node made is counted (`Synth.alive`), and every graph is
 * taken apart when its last source ends, so the count is the number of nodes in use now.
 */
import { limit } from './limit/node';
import { LOOPS, RECIPES, type FilterSpec, type Layer, type LoopRecipe, type Recipe } from './recipes';

const SILENT = 0.0001;

/** A small seeded random source (the noise, and where in it each sound starts). */
export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * The end of the mix: 5 dB of headroom, a fast compressor (hard above −6 dBFS), a trim, and (mixdown) the limiter that
 * lets nothing over the line whatever comes (limit/node.ts), into `out`. Returns the node to feed. The game and the measuring tool both use it, so what is measured is what is heard.
 */
export function masterChain(ctx: BaseAudioContext, out: AudioNode = ctx.destination): GainNode {
  return masterParts(ctx, out).input;
}

/** (soundstage) The same, with its limiter in hand, so that what it takes off can be read (sound/stage/bench.ts). */
export function masterParts(ctx: BaseAudioContext, out: AudioNode = ctx.destination): { input: GainNode; limiter: DynamicsCompressorNode; trim: GainNode } {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 3;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.2;
  // The compressor adds its own make-up gain; a trim after it keeps the peak under −1 dBFS with room to spare.
  const trim = ctx.createGain();
  trim.gain.value = Math.pow(10, -2.5 / 20);
  limiter.connect(trim);
  void limit(ctx, trim, out);
  const headroom = ctx.createGain();
  headroom.gain.value = Math.pow(10, -5 / 20);
  headroom.connect(limiter);
  return { input: headroom, limiter, trim };
}

export interface LoopHandle {
  name: string;
  /** The bed's level (the soundscape's gain times distance), and its pan. */
  level: GainNode;
  pan?: StereoPannerNode;
  /** Where its scattered one-shots go (after level). */
  input: AudioNode;
  setTone(tone: number, t: number): void;
  stop(t: number): void;
  /** Its scattered one-shots: when each is next due. */
  next: number[];
  recipe: LoopRecipe;
}

export class Synth {
  readonly white: AudioBuffer;
  readonly brown: AudioBuffer;
  /** Nodes made and not yet taken apart. */
  alive = 0;
  /** The most there have been at once. */
  peakAlive = 0;

  constructor(
    readonly ctx: BaseAudioContext,
    readonly rand: () => number = seeded(12345),
  ) {
    const len = Math.floor(ctx.sampleRate * 2);
    this.white = ctx.createBuffer(1, len, ctx.sampleRate);
    this.brown = ctx.createBuffer(1, len, ctx.sampleRate);
    const w = this.white.getChannelData(0);
    const b = this.brown.getChannelData(0);
    const r = seeded(777);
    let last = 0;
    for (let i = 0; i < len; i++) {
      w[i] = r() * 2 - 1;
      last = (last + 0.02 * w[i]!) / 1.02;
      b[i] = last * 3.5;
    }
    // A loop's seam: fade the brown buffer's ends together so it loops without a click.
    const fade = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      b[len - fade + i] = b[len - fade + i]! * (1 - k) + b[i]! * k;
    }
  }

  private count(n: number): void {
    this.alive += n;
    if (this.alive > this.peakAlive) this.peakAlive = this.alive;
  }

  /** Take these nodes apart when `src` ends. */
  private release(src: AudioScheduledSourceNode, nodes: AudioNode[]): void {
    src.onended = () => {
      for (const n of nodes) n.disconnect();
      this.count(-nodes.length);
    };
  }

  private filterNode(f: FilterSpec, rate: number, t: number, dur: number): BiquadFilterNode {
    const b = this.ctx.createBiquadFilter();
    b.type = f.type;
    const k = f.track ? rate : 1;
    b.frequency.setValueAtTime(f.f * k, t);
    if (f.to) b.frequency.exponentialRampToValueAtTime(f.to * k, t + dur);
    b.Q.value = f.q ?? 0.7;
    return b;
  }

  /** Play a recipe into `out` at `t`. Returns when it ends. */
  play(r: Recipe, out: AudioNode, t: number, rate = 1, gain = 1, depth = 0): number {
    let end = t;
    for (const l of r.layers) end = Math.max(end, this.layer(l, out, t, rate, gain, depth));
    return end;
  }

  playName(name: string, out: AudioNode, t: number, rate = 1, gain = 1): number {
    const r = RECIPES[name];
    return r ? this.play(r, out, t, rate, gain) : t;
  }

  private layer(l: Layer, out: AudioNode, t0: number, rate: number, gain: number, depth: number): number {
    const ctx = this.ctx;
    if (l.src === 'ref') {
      const sub = RECIPES[l.name];
      if (!sub || depth > 3) return t0;
      return this.play(sub, out, t0 + (l.at ?? 0), rate * (l.rate ?? 1), gain * Math.pow(10, (l.gainDb ?? 0) / 20), depth + 1);
    }
    const t = t0 + (l.at ?? 0);
    const hold = l.hold ?? 0;
    const dur = l.a + hold + l.d;
    const end = t + dur;
    const nodes: AudioNode[] = [];
    const g = ctx.createGain();
    nodes.push(g);
    const peak = Math.max(SILENT * 2, l.peak * gain);
    g.gain.setValueAtTime(SILENT, t);
    g.gain.exponentialRampToValueAtTime(peak, t + l.a);
    if (hold > 0) g.gain.setValueAtTime(peak, t + l.a + hold);
    g.gain.exponentialRampToValueAtTime(SILENT, end);
    g.gain.setValueAtTime(0, end + 0.001);
    g.connect(out);
    let into: AudioNode = g;
    if (l.filter) {
      const f = this.filterNode(l.filter, rate, t, dur);
      f.connect(g);
      nodes.push(f);
      into = f;
    }
    let main: AudioScheduledSourceNode;
    if (l.src === 'noise') {
      const s = ctx.createBufferSource();
      s.buffer = l.color === 'brown' ? this.brown : this.white;
      s.playbackRate.value = l.rate ?? 1;
      s.connect(into);
      s.start(t, this.rand() * 1.5);
      s.stop(end + 0.02);
      nodes.push(s);
      main = s;
    } else {
      const make = (cents: number) => {
        const o = ctx.createOscillator();
        o.type = l.wave;
        o.detune.value = cents;
        const p = l.pitch;
        o.frequency.setValueAtTime(p[0]![1] * rate, t);
        for (let i = 1; i < p.length; i++) {
          const [pt, pf, lin] = p[i]!;
          if (lin) o.frequency.linearRampToValueAtTime(pf * rate, t + pt);
          else o.frequency.exponentialRampToValueAtTime(Math.max(1, pf * rate), t + pt);
        }
        o.connect(into);
        o.start(t);
        o.stop(end + 0.02);
        return o;
      };
      const o = make(0);
      nodes.push(o);
      if (l.detune) {
        const o2 = make(l.detune);
        this.count(1);
        this.release(o2, [o2]);
      }
      if (l.vib) {
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.value = l.vib.hz;
        lg.gain.value = l.vib.depth * rate;
        lfo.connect(lg).connect(o.frequency);
        lfo.start(t);
        lfo.stop(end + 0.02);
        this.count(2);
        this.release(lfo, [lfo, lg]);
      }
      main = o;
    }
    this.count(nodes.length);
    this.release(main, nodes);
    return end;
  }

  /** Start a bed: its layers run until stopped; `level` starts silent. */
  loop(name: string, out: AudioNode, t: number, panned = false): LoopHandle | undefined {
    const r = LOOPS[name];
    if (!r) return undefined;
    const ctx = this.ctx;
    const level = ctx.createGain();
    level.gain.value = 0;
    let pan: StereoPannerNode | undefined;
    if (panned && 'createStereoPanner' in ctx) {
      pan = ctx.createStereoPanner();
      level.connect(pan).connect(out);
    } else level.connect(out);
    // A silent clock, so that a bed of scattered one-shots alone still has a source to end on when it is stopped.
    const clock = ctx.createConstantSource();
    clock.offset.value = 0;
    clock.connect(level);
    clock.start(t);
    const all: AudioNode[] = [level, clock, ...(pan ? [pan] : [])];
    const sources: AudioScheduledSourceNode[] = [clock];
    const toned: { l: (typeof r.layers)[number]; g: GainNode; f?: BiquadFilterNode; o?: OscillatorNode[] }[] = [];
    for (const l of r.layers) {
      const g = ctx.createGain();
      g.gain.value = l.gain;
      g.connect(level);
      all.push(g);
      let into: AudioNode = g;
      let f: BiquadFilterNode | undefined;
      if (l.filter) {
        f = ctx.createBiquadFilter();
        f.type = l.filter.type;
        f.frequency.value = l.filter.f;
        f.Q.value = l.filter.q ?? 0.7;
        f.connect(g);
        all.push(f);
        into = f;
      }
      if (l.lfo) {
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.value = l.lfo.hz;
        if (l.lfo.on === 'gain') {
          // A wobble between (1 − depth) and 1 of the layer's gain: a gain stage in front of the layer's own.
          const w = ctx.createGain();
          w.gain.value = 1 - l.lfo.depth / 2;
          lg.gain.value = l.lfo.depth / 2;
          w.connect(into);
          into = w;
          all.push(w);
          lfo.connect(lg).connect(w.gain);
        } else if (f) {
          lg.gain.value = l.lfo.depth;
          lfo.connect(lg).connect(f.frequency);
        }
        lfo.start(t);
        sources.push(lfo);
        all.push(lfo, lg);
      }
      const os: OscillatorNode[] = [];
      if (l.src === 'noise') {
        const s = ctx.createBufferSource();
        s.buffer = l.color === 'brown' ? this.brown : this.white;
        s.loop = true;
        s.connect(into);
        s.start(t, this.rand() * 1.9);
        sources.push(s);
        all.push(s);
      } else {
        for (const cents of l.detune ? [0, l.detune] : [0]) {
          const o = ctx.createOscillator();
          o.type = l.wave ?? 'sine';
          o.frequency.value = l.f ?? 100;
          o.detune.value = cents;
          o.connect(into);
          o.start(t);
          sources.push(o);
          all.push(o);
          os.push(o);
        }
      }
      toned.push({ l, g, f, o: os });
    }
    this.count(all.length);
    let stopped = false;
    const handle: LoopHandle = {
      name,
      level,
      pan,
      input: level,
      recipe: r,
      next: (r.events ?? []).map((e) => t + e.every[0] + this.rand() * (e.every[1] - e.every[0])),
      setTone: (x, at) => {
        const k = Math.max(0, Math.min(1, x));
        for (const { l, g, f, o } of toned) {
          if (l.gainTone !== undefined) g.gain.setTargetAtTime(l.gain + (l.gainTone - l.gain) * k, at, 0.25);
          if (f && l.filter?.fTone !== undefined) f.frequency.setTargetAtTime(l.filter.f + (l.filter.fTone - l.filter.f) * k, at, 0.25);
          if (o && l.f && l.fTone) for (const n of o) n.frequency.setTargetAtTime(l.f * (1 + (l.fTone - 1) * k), at, 0.4);
        }
      },
      stop: (at) => {
        if (stopped) return;
        stopped = true;
        level.gain.cancelScheduledValues(at);
        level.gain.setTargetAtTime(0, at, 0.15);
        for (const s of sources) s.stop(at + 1);
        const last = sources[sources.length - 1];
        const done = () => {
          for (const n of all) n.disconnect();
          this.count(-all.length);
        };
        if (last) last.onended = done;
        else done();
      },
    };
    return handle;
  }
}
