/**
 * (jets5) A low pass as a player hears it, in Node: the game's own flight (game/jets.ts) flown past somebody standing still,
 * each aircraft heard by the engine's own rules (fx/jets.ts hearJet) and mixed to the ears (heard.ts). No town, no beds:
 * the aircraft alone.
 *
 *   npx tsx tools/foley/jets.ts <outdir|-> [shape,shape…] [place,place…] [river|sea] [name]
 *
 * Prints, for each shape at each place, how near it came and when, the loudest 400 ms and when, the peak, and then second by
 * second loudness (LUFS) / the spectrum's centre (Hz) / right over left (dB). With a directory, writes a WAV of each
 * (`<name>-<place>-<shape>.wav`; name: "after"). `-` measures and writes nothing.
 */
import { JET_SHAPES, Jets, type JetFrom } from '../../src/gull/game/jets';
import { bakeTexture } from '../../src/gull/app/sound/fx/beds';
import { Delay, Svf } from '../../src/gull/app/sound/fx/dsp';
import { impulse } from '../../src/gull/app/sound/fx/hall';
import { JET_LAYERS, JET_TEX, crowdGain, hearJet, type AirborneJet, type JetHeard } from '../../src/gull/app/sound/fx/jets';
import { BUS_DB, sendAt } from '../../src/gull/app/sound/fx/mix';
import { rng } from '../../src/gull/app/sound/fx/rng';
import { loudest, overTime, peak, toEars } from './heard';
import { convolve } from './scene';
import { writeWav } from './wav';

const SR = 48000;
/** Four places a player sits (e, n, h in m; the way they face, compass rad). */
export const EARS: Record<string, { e: number; n: number; h: number; yaw: number }> = {
  embankment: { e: -262, n: 420, h: 5.5, yaw: Math.PI / 2 },
  castle: { e: 540, n: -690, h: 21.5, yaw: -0.6 },
  platform: { e: 60, n: 80, h: 5, yaw: -Math.PI / 2 },
  river: { e: -60, n: 300, h: 32, yaw: 0 },
};

/** The shape flown past `me`: the two ears, and when the nearest aircraft was nearest, how far. */
export function hearPass(shape: string, from: JetFrom, me: (typeof EARS)[string], seed = 11): { ch: Float32Array[]; near: number; at: number; by: number[] } {
  const jets = new Jets();
  jets.reset('free', seed);
  const f = jets.begin({ t: 0, emit: () => undefined }, { shape, from });
  const r = rng(seed);
  const tex = JET_LAYERS.map((k) => bakeTexture(JET_TEX[k]));
  const TICK = SR / 60;
  const secs = Math.ceil((jets.trackOf(f).length - jets.trackOf(f).entry) / 110 + 12 + f.aircraft.at(-1)!.back / 110) + 2;
  const n = secs * SR;
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const sL = new Float64Array(n);
  const sR = new Float64Array(n);
  const crowd = crowdGain(f.aircraft.length) * Math.pow(10, BUS_DB.world / 20);
  const voices = f.aircraft.map((a) => ({
    a,
    pos: tex.map((t) => r() * t.chans[0]!.length),
    tune: 1 + (r() * 2 - 1) * 0.025,
    lp: new Svf(SR, 1000, 0.6),
    lag: new Delay(0.05 * SR),
    now: undefined as JetHeard | undefined,
    out: 0,
    d: Infinity,
    t: 0,
  }));
  let near = Infinity;
  let at = 0;
  for (let k = 0; k * TICK < n; k++) {
    if (k) {
      for (const m of jets.movers) Object.assign(m.prev, m.pose);
      jets.step(1 / 60, { t: k / 60, waterLevel: 2, emit: () => undefined });
    }
    for (const v of voices) {
      const m = v.a.mover;
      const on = !!jets.flight && !v.a.gone && m.active;
      const p = m.pose;
      const j: AirborneJet = { key: m.id, at: p, vel: k ? m.vel : { e: 0, n: 0, h: 0 }, type: v.a.type.id };
      const next = on ? hearJet(j, me, me.yaw, 0, 2) : v.now;
      if (!next) continue;
      const was = v.now ?? next;
      v.now = next;
      if (on) {
        const d = Math.hypot(p.e - me.e, p.n - me.n, p.h - me.h);
        if (d < v.d) [v.d, v.t] = [d, k / 60];
        if (d < near) [near, at] = [d, k / 60];
      }
      const i0 = Math.round(k * TICK);
      const i1 = Math.min(n, Math.round((k + 1) * TICK));
      const fade = Math.exp(-1 / ((on ? 0.8 : 0.5) * SR));
      v.lp.set(next.lp, 0.55);
      const send = sendAt('open', next.d);
      for (let i = i0; i < i1; i++) {
        const u = (i - i0) / (i1 - i0);
        const mix = (q: 'rumble' | 'whine' | 'roar' | 'rate' | 'pan' | 'lag' | 'echo') => was[q] + (next[q] - was[q]) * u;
        let x = 0;
        JET_LAYERS.forEach((l, q) => {
          const b = tex[q]!.chans[0]!;
          const c = v.pos[q]!;
          const c0 = Math.floor(c);
          x += (b[c0]! + (b[(c0 + 1) % b.length]! - b[c0]!) * (c - c0)) * mix(l);
          v.pos[q] = (c + (mix('rate') * v.tune * tex[q]!.sr) / SR) % b.length;
        });
        v.lp.tick(x);
        v.lag.write(v.lp.lp);
        v.out = (on ? 1 : 0) + (v.out - (on ? 1 : 0)) * fade;
        const y = (v.lp.lp + mix('echo') * v.lag.read(mix('lag') * SR)) * v.out * crowd;
        const p4 = ((mix('pan') + 1) * Math.PI) / 4;
        const l = y * Math.cos(p4);
        const rr = y * Math.sin(p4);
        L[i] = L[i]! + l;
        R[i] = R[i]! + rr;
        sL[i] = sL[i]! + l * send;
        sR[i] = sR[i]! + rr * send;
      }
    }
  }
  const ir = impulse('open', SR);
  const wl = convolve(sL, ir.chans[0]!);
  const wr = convolve(sR, ir.chans[1]!);
  for (let i = 0; i < n; i++) {
    L[i] = L[i]! + wl[i]!;
    R[i] = R[i]! + wr[i]!;
  }
  toEars([L, R], SR);
  return { ch: [L, R], near, at, by: voices.map((v) => v.t) };
}

/** When the loudest 400 ms falls (s, its middle). */
export function loudestAt(ch: Float32Array[]): number {
  let best = -Infinity;
  let at = 0;
  const w = 0.4 * SR;
  for (let i = 0; i + w <= ch[0]!.length; i += 0.1 * SR) {
    const x = loudest(ch.map((c) => c.subarray(i, i + w)), SR);
    if (x > best) [best, at] = [x, (i + w / 2) / SR];
  }
  return at;
}

if (process.argv[1]?.endsWith('foley/jets.ts')) {
  const [out, shapes = 'singleton,vic,vic of five', places = Object.keys(EARS).join(','), from = 'river', name = 'after'] = process.argv.slice(2);
  if (!out) {
    console.error('usage: npx tsx tools/foley/jets.ts <outdir|-> [shapes] [places] [river|sea] [name]');
    process.exit(2);
  }
  for (const place of places.split(',')) {
    for (const shape of shapes.split(',')) {
      if (!JET_SHAPES.some((s) => s.id === shape)) throw new Error(`no shape ${shape}: ${JET_SHAPES.map((s) => s.id).join(', ')}`);
      const p = hearPass(shape, from as JetFrom, EARS[place]!);
      console.log(`\n== ${place}, ${shape}, from the ${from}: nearest ${p.near.toFixed(0)} m at ${p.at.toFixed(1)} s (each by at ${p.by.map((x) => x.toFixed(1)).join(', ')}); loudest ${loudest(p.ch, SR).toFixed(1)} LUFS at ${loudestAt(p.ch).toFixed(1)} s; peak ${peak(p.ch).toFixed(1)} dBTP`);
      console.log(overTime(p.ch, SR).map((s) => (s.lufs > -70 ? `${s.t}:${s.lufs.toFixed(0)}/${s.hz.toFixed(0)}/${s.side.toFixed(1)}` : `${s.t}:--`)).join('  '));
      if (out !== '-') writeWav(`${out}/${name}-${place}-${shape.replace(/ /g, '-')}.wav`, p.ch, SR);
    }
  }
}
