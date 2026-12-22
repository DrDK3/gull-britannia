/**
 * Scenes, mixed in Node as the engine (src/gull/app/sound/fx/engine.ts) mixes them in the browser: the soundscape's
 * beds for a moment of play (soundscape.ts bedsFor), their textures looping from a random point through their
 * filters, their scattered one-shots, the moment's own one-shots, placed by mix.ts (fall-off, the air's low-pass,
 * pan, the send to the hall), the buses' levels, the hall by convolution, and the effects and master volumes at their
 * defaults with the master chain's fixed gains. Left out: the glue compressor and the limiter (so a peak here is the
 * worst case), and the mist's air filter (none of these scenes is in mist).
 */
import { bedsFor, placeOf, type SceneState, type Source } from '../../src/gull/game/soundscape';
import { LOOPS, RECIPES } from '../../src/gull/app/sound/recipes';
import { bakeAll } from '../../src/gull/app/sound/fx/bake';
import { BED_DEFS, bakeTexture, farAt, farGain, type BedEvent } from '../../src/gull/app/sound/fx/beds';
import { impulse } from '../../src/gull/app/sound/fx/hall';
import { FX } from '../../src/gull/app/sound/fx/index';
import { fft } from '../../src/gull/app/sound/fx/loudness';
import { BUS_DB, FX_TRIM_DB, airAt, busOf, fallOff, panAt, sendAt } from '../../src/gull/app/sound/fx/mix';
import { Svf } from '../../src/gull/app/sound/fx/dsp';
import { rng, type Rng } from '../../src/gull/app/sound/fx/rng';
import type { V3 } from '../../src/gull/game/world';

const dB = (x: number) => Math.pow(10, x / 20);
/** The defaults (settings.ts: master 0.8, effects 0.9) and the master chain's fixed gains (synth.ts: headroom −5 dB, trim −2.5 dB). */
export const OUT_GAIN = 0.8 * 0.9 * dB(-5) * dB(-2.5) * dB(FX_TRIM_DB);

interface Shot {
  t: number;
  name: string;
  at?: V3;
  gainDb?: number;
  rate?: number;
}

interface Scene {
  note: string;
  state: SceneState;
  shots: (r: Rng, secs: number) => Shot[];
}

const ME: V3 = { e: 0, n: 0, h: 0 };
const src = (kind: string, id: string, e: number, n: number, h: number, speed = 0, data: Record<string, unknown> = {}): Source => ({ kind, id, pos: { e, n, h }, speed, visible: true, data });

export const SCENES: Record<string, Scene> = {
  quay: {
    note: 'The Boat Float on a calm morning: the gull on the rail, boats about, a car along the Embankment, the town behind.',
    state: { file: 'free', airborne: false, airSpeed: 0, diving: false, height: 4, windKn: 6, waterNear: 0.4, shore: 0.8, people: 7, built: 0.4, trees: 0, clear: 0, indoors: 'no', mist: 0, dark: 0, alert: 0, walkers: 0, over: false, sources: [src('moorings', 'moorings', 18, 6, 1, 0, { boats: 7 }), src('road', 'car', -14, 4, 3, 9)] },
    shots: (r, secs) => {
      const out: Shot[] = [];
      for (let t = 2; t < secs; t += 4 + r() * 6) out.push({ t, name: 'step_quay', gainDb: -10 }, { t: t + 0.25, name: 'step_quay', gainDb: -10, rate: 1.05 });
      out.push({ t: 11, name: 'squawk', gainDb: -2 }, { t: 33, name: 'long_call', gainDb: -2 }, { t: 47, name: 'grab', gainDb: 0 }, { t: 47.4, name: 'gulp', gainDb: 0 });
      return out;
    },
  },
  river: {
    note: 'High over the river in a breeze: the gull cruising at 12 m/s, beating now and then, the harbour far below.',
    state: { file: 'free', airborne: true, airSpeed: 12, diving: false, height: 60, windKn: 14, waterNear: 1, shore: 0, people: 0, built: 0, trees: 0, clear: 60, indoors: 'no', mist: 0, dark: 0, alert: 0, walkers: 0, over: false, sources: [] },
    shots: (r, secs) => {
      const out: Shot[] = [];
      // Bouts of wingbeats (game.ts plays a flap at −8 dB, rate 0.9 to 1.1), glides between.
      for (let t = 1; t < secs; t += 5 + r() * 8) {
        const n = 3 + Math.floor(r() * 6);
        for (let i = 0; i < n; i++) out.push({ t: t + i * 0.32, name: 'flap', gainDb: -8, rate: 0.9 + 0.2 * r() });
      }
      out.push({ t: 20, name: 'squawk', gainDb: -2 }, { t: 41, name: 'gust', gainDb: -10 });
      return out;
    },
  },
  // (the lead, O-80) The places the owner flew through and found alike: each is a minute of standing still there.
  moorings: {
    note: 'Low over the trots in a breeze: the gull gliding at 8 m among nine moored boats, open water all round.',
    state: { file: 'free', airborne: true, airSpeed: 10, diving: false, height: 8, windKn: 12, waterNear: 1, shore: 0.05, people: 0, built: 0, trees: 0, clear: 8, indoors: 'no', mist: 0, dark: 0, alert: 0, walkers: 0, over: false, sources: [src('moorings', 'moorings', 20, 10, 1, 0, { boats: 9 })] },
    shots: () => [],
  },
  street: {
    note: 'On a shop’s gutter in Foss Street at midday: a dozen people below, roofs all round, no water in sight.',
    state: { file: 'free', airborne: false, airSpeed: 0, diving: false, height: 9, windKn: 5, waterNear: 0, shore: 0, people: 13, built: 0.8, trees: 0.05, clear: 0, indoors: 'no', mist: 0, dark: 0, alert: 0, walkers: 0, over: false, sources: [src('road', 'car', 30, -10, 3, 6)] },
    shots: () => [],
  },
  wood: {
    note: 'Over the hanging wood above Kingswear in a breeze: the gull at 12 m over the crowns, 110 m over the river, nobody about.',
    state: { file: 'free', airborne: true, airSpeed: 10, diving: false, height: 110, windKn: 11, waterNear: 0, shore: 0, people: 0, built: 0, trees: 0.95, clear: 12, indoors: 'no', mist: 0, dark: 0, alert: 0, walkers: 0, over: false, sources: [] },
    shots: () => [],
  },
  below: {
    note: 'Below decks in S-197 (File 4): the hull, the generator alongside, a sailor walking, the hatch, stores coming aboard.',
    state: { file: 'm4', airborne: false, airSpeed: 0, diving: false, height: 1, windKn: 10, waterNear: 0.6, indoors: 'steel', mist: 0, dark: 1, alert: 0, walkers: 1, over: false, sources: [src('submarine', 's197', 6, 0, 1, 0, {})] },
    shots: (r, secs) => {
      const out: Shot[] = [];
      for (let t = 3; t < secs; t += 6 + r() * 6) out.push({ t, name: 'step_steel', gainDb: -10 }, { t: t + 0.3, name: 'step_steel', gainDb: -10 });
      out.push({ t: 14, name: 'hatch', at: { e: 8, n: 3, h: 2 } }, { t: 30, name: 'crate_land', at: { e: 5, n: -4, h: 1 }, gainDb: -2 }, { t: 30.2, name: 'winch', at: { e: 5, n: -4, h: 3 }, gainDb: -8 }, { t: 44, name: 'tag' });
      return out;
    },
  },
};

/** A buffer of channels at a rate, read with linear interpolation (as an AudioBufferSourceNode does). */
interface Clip {
  sr: number;
  chans: Float32Array[];
}

function addClip(out: [Float64Array, Float64Array], sr: number, c: Clip, at: number, rate: number, g: number, pan: number, lp: number, loop = false, offset = 0, until = out[0].length / sr): void {
  const step = (rate * c.sr) / sr;
  const len = c.chans[0]!.length;
  const i0 = Math.max(0, Math.round(at * sr));
  const i1 = Math.min(out[0].length, loop ? Math.round(until * sr) : i0 + Math.ceil(len / step));
  // Equal-power pan (the StereoPanner on a mono source).
  const p = (Math.max(-1, Math.min(1, pan)) + 1) / 2;
  const gl = g * Math.cos((p * Math.PI) / 2);
  const gr = g * Math.sin((p * Math.PI) / 2);
  const fl = lp < 17000 ? [new Svf(sr, lp, 0.707), new Svf(sr, lp, 0.707)] : undefined;
  let pos = offset * c.sr;
  for (let i = i0; i < i1; i++) {
    let k = Math.floor(pos);
    if (loop) k %= len;
    else if (k >= len - 1) break;
    const f = pos - Math.floor(pos);
    const read = (ch: Float32Array) => ch[k]! + (ch[(k + 1) % len]! - ch[k]!) * f;
    let l = read(c.chans[0]!);
    let r = c.chans[1] ? read(c.chans[1]) : l;
    if (fl) {
      fl[0]!.tick(l);
      fl[1]!.tick(r);
      l = fl[0]!.lp;
      r = fl[1]!.lp;
    }
    if (c.chans[1]) {
      out[0][i] = out[0][i]! + l * g * Math.min(1, 1 - pan);
      out[1][i] = out[1][i]! + r * g * Math.min(1, 1 + pan);
    } else {
      out[0][i] = out[0][i]! + l * gl;
      out[1][i] = out[1][i]! + r * gr;
    }
    pos += step;
  }
}

/** A texture through a layer's filter (fixed tone): filtered once over its whole loop. */
function filtered(c: Clip, f: { type: string; f: number; q?: number } | undefined): Clip {
  if (!f) return c;
  return {
    sr: c.sr,
    chans: c.chans.map((ch) => {
      const s = new Svf(c.sr, Math.min(f.f, c.sr * 0.45), f.q ?? 0.707);
      const o = new Float32Array(ch.length);
      // Run it twice round so the loop's start has the filter's state from its end.
      for (let pass = 0; pass < 2; pass++)
        for (let i = 0; i < ch.length; i++) {
          s.tick(ch[i]!);
          o[i] = f.type === 'lowpass' ? s.lp : f.type === 'highpass' ? s.hp : s.bp;
        }
      return o;
    }),
  };
}

/** Convolve a signal with an impulse response (one large FFT a channel). */
function convolve(x: Float64Array, h: Float32Array): Float64Array {
  let n = 1;
  while (n < x.length + h.length) n <<= 1;
  const ar = new Float64Array(n);
  const ai = new Float64Array(n);
  const br = new Float64Array(n);
  const bi = new Float64Array(n);
  ar.set(x);
  br.set(h);
  fft(ar, ai);
  fft(br, bi);
  for (let i = 0; i < n; i++) {
    const r = ar[i]! * br[i]! - ai[i]! * bi[i]!;
    const im = ar[i]! * bi[i]! + ai[i]! * br[i]!;
    ar[i] = r;
    ai[i] = -im;
  }
  fft(ar, ai);
  const out = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = ar[i]! / n;
  return out;
}

/** What a bed came to in a scene: its level (dB RMS at the bus, before the bus's and the output's gains) and how many of its scattered sounds were heard. */
export interface Stem {
  bed: string;
  rmsDb: number;
  events: number;
}

export function renderScene(name: string, secs: number, sr: number, stems?: Stem[]): { L: Float32Array; R: Float32Array } {
  const sc = SCENES[name];
  if (!sc) throw new Error(`no scene ${name}`);
  const r = rng(0x5ce + name.length);
  const room = placeOf(sc.state);
  const n = Math.round(secs * sr);
  const buses = new Map<string, [Float64Array, Float64Array]>();
  const bus = (b: string) => {
    let x = buses.get(b);
    if (!x) buses.set(b, (x = [new Float64Array(n), new Float64Array(n)]));
    return x;
  };
  const send: [Float64Array, Float64Array] = [new Float64Array(n), new Float64Array(n)];
  const takes = new Map<string, Clip[]>();
  const takesOf = (nm: string) => {
    let t = takes.get(nm);
    if (!t) takes.set(nm, (t = bakeAll(nm, FX[nm]!)));
    return t;
  };
  const place = (at: V3 | undefined, ref: number) => {
    if (!at) return { g: 1, pan: 0, lp: 20000, d: 0 };
    const de = at.e - ME.e;
    const dn = at.n - ME.n;
    const d = Math.hypot(de, dn, at.h - ME.h);
    return { g: fallOff(d, ref), pan: panAt(Math.atan2(de, dn), 0, d), lp: airAt(d), d };
  };
  /** One one-shot, as Engine.play does it. */
  const shot = (s: Shot, into?: { out: [Float64Array, Float64Array]; level: number; pan: number; lp: number }) => {
    const rec = RECIPES[s.name];
    const def = FX[s.name];
    if (!rec || !def) return;
    const p = place(s.at, rec.ref ?? 8);
    let g = dB(s.gainDb ?? 0) * p.g * (into?.level ?? 1);
    let rate = s.rate ?? 1;
    let lp = Math.min(p.lp, into?.lp ?? 20000);
    const sp = def.spread;
    if (sp?.rate) rate *= 1 + (r() * 2 - 1) * sp.rate;
    if (sp?.gain) g *= dB((r() * 2 - 1) * sp.gain);
    if (sp?.bright) lp = Math.min(lp, 18000 * Math.pow(2, -4 * sp.bright * r()));
    const t = takesOf(s.name);
    const clip = t[Math.floor(r() * t.length)]!;
    const b = busOf(rec.group, s.name);
    const out = into?.out ?? bus(b);
    addClip(out, sr, clip, s.t, rate, g, into ? into.pan : p.pan, lp);
    if (!into && (s.at || b === 'gull')) addClip(send, sr, clip, s.t, rate, g * sendAt(room, p.d) * dB(BUS_DB[b]), p.pan, lp);
  };
  // The beds.
  const beds = bedsFor(sc.state);
  for (const bd of beds) {
    const def = BED_DEFS[bd.name];
    const meta = LOOPS[bd.name];
    if (!def || !meta) continue;
    const p = place(bd.at, meta.ref ?? 20);
    const level = bd.gain * p.g;
    if (level < 0.006) continue;
    const tone = bd.tone ?? 0;
    const b = busOf(meta.group, bd.name);
    const out: [Float64Array, Float64Array] = [new Float64Array(n), new Float64Array(n)];
    for (const L of def.layers) {
      const tex = bakeTexture(L.tex);
      const f = L.filter ? { ...L.filter, f: L.filter.f + ((L.filter.fTone ?? L.filter.f) - L.filter.f) * tone } : undefined;
      const g = dB(L.db + ((L.dbTone ?? L.db) - L.db) * tone);
      const rate = L.rateTone ? 1 + (L.rateTone - 1) * tone : 1;
      addClip(out, sr, filtered(tex, f), 0, rate, g, 0, 20000, true, r() * tex.chans[0]!.length / tex.sr, secs);
    }
    // The scattered sounds, by the engine's rules (engine.ts spellFrom, scatter): spells with silences between, each
    // call from somewhere between the nearest and the furthest it comes.
    let heard = 0;
    const spellFrom = (e: BedEvent, t: number, first: boolean, was?: boolean) => {
      const pan = (r() * 2 - 1) * (e.pan ?? 0);
      if (!e.spell) return { on: true, until: Infinity, pan };
      const mid = (x: [number, number]) => (x[0] + x[1]) / 2;
      const on = first ? r() < mid(e.spell.on) / (mid(e.spell.on) + mid(e.spell.off)) : !was;
      const [lo, hi] = on ? e.spell.on : e.spell.off;
      return { on, until: t + (lo + r() * (hi - lo)) * (first ? r() : 1), pan };
    };
    for (const e of def.events ?? []) {
      let sp = spellFrom(e, 0, true);
      for (let t = e.every[0] * r() + r() * (e.every[1] - e.every[0]) * 0.5; t < secs; t += e.every[0] + r() * (e.every[1] - e.every[0])) {
        while (t >= sp.until) sp = spellFrom(e, sp.until, false, sp.on);
        if (!sp.on || (e.toneMin !== undefined && tone < e.toneMin)) continue;
        const k = e.burst ? e.burst[0] + Math.floor(r() * (e.burst[1] - e.burst[0] + 1)) : 1;
        const pan = e.spell ? Math.max(-1, Math.min(1, sp.pan + (r() * 2 - 1) * 0.12)) : (r() * 2 - 1) * (e.pan ?? 0);
        const d = e.far ? farAt(e.far, r()) : 0;
        const farDb = e.far ? 20 * Math.log10(farGain(d, e.far[0])) : 0;
        let tt = t;
        for (let j = 0; j < k; j++) {
          shot({ t: tt, name: e.name, gainDb: e.gainDb + farDb, rate: e.rate ? e.rate[0] + r() * (e.rate[1] - e.rate[0]) : 1 }, { out, level: 1, pan: bd.at ? 0 : pan, lp: e.far ? airAt(d) : 20000 });
          heard++;
          if (e.gap) tt += e.gap[0] + r() * (e.gap[1] - e.gap[0]);
        }
      }
    }
    if (stems) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += (out[0][i]! * level) ** 2 + (out[1][i]! * level) ** 2;
      stems.push({ bed: bd.key ?? bd.name, rmsDb: 10 * Math.log10(sum / (2 * n) + 1e-12), events: heard });
    }
    // The bed's level, low-pass and pan, then its bus and its send.
    const target = bus(b);
    const pp = (Math.max(-1, Math.min(1, p.pan)) + 1) / 2;
    const fl = [new Svf(sr, Math.min(p.lp, sr * 0.45), 0.707), new Svf(sr, Math.min(p.lp, sr * 0.45), 0.707)];
    const s = bd.at ? sendAt(room, p.d) : sendAt(room, 20);
    for (let i = 0; i < n; i++) {
      let l = out[0][i]! * level;
      let rr = out[1][i]! * level;
      if (bd.at) {
        fl[0]!.tick(l);
        fl[1]!.tick(rr);
        l = fl[0]!.lp * Math.cos((pp * Math.PI) / 2) * Math.SQRT2;
        rr = fl[1]!.lp * Math.sin((pp * Math.PI) / 2) * Math.SQRT2;
      }
      target[0][i] = target[0][i]! + l;
      target[1][i] = target[1][i]! + rr;
      send[0][i] = send[0][i]! + l * s * dB(BUS_DB[b]);
      send[1][i] = send[1][i]! + rr * s * dB(BUS_DB[b]);
    }
  }
  for (const s of sc.shots(r, secs)) if (s.t < secs - 0.5) shot(s);
  // The buses, the hall, and the output gains.
  const L = new Float64Array(n);
  const R = new Float64Array(n);
  for (const [b, [l, rr]] of buses) {
    const g = dB(BUS_DB[b as keyof typeof BUS_DB]);
    for (let i = 0; i < n; i++) {
      L[i] = L[i]! + l[i]! * g;
      R[i] = R[i]! + rr[i]! * g;
    }
  }
  const ir = impulse(room, sr);
  const wl = convolve(send[0], ir.chans[0]!);
  const wr = convolve(send[1], ir.chans[1]!);
  const oL = new Float32Array(n);
  const oR = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    oL[i] = (L[i]! + wl[i]!) * OUT_GAIN;
    oR[i] = (R[i]! + wr[i]!) * OUT_GAIN;
  }
  return { L: oL, R: oR };
}
