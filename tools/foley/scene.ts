/**
 * Scenes, mixed in Node as the engine (src/gull/app/sound/fx/engine.ts) mixes them in the browser: the soundscape's
 * beds for a moment of play (soundscape.ts bedsFor), their textures in strands (stage/strand.ts) through their
 * filters, their scattered one-shots, the moment's own one-shots, placed by mix.ts (fall-off, the air's low-pass,
 * pan, the send to the hall), the buses' levels, the hall by convolution, and the effects and master volumes at their
 * defaults with the master chain's fixed gains. Left out: the glue compressor and the limiter (so a peak here is the
 * worst case), and the mist's air filter (none of these scenes is in mist).
 */
import { CALL_OF, Callers } from '../../src/gull/app/sound/callers';
import type { Creature } from '../../src/gull/game/wildlife';
import { bedsFor, placeOf, type SceneState, type Source } from '../../src/gull/game/soundscape';
import { LOOPS, RECIPES } from '../../src/gull/app/sound/recipes';
import { bakeAll } from '../../src/gull/app/sound/fx/bake';
import { BED_DEFS, bakeTexture } from '../../src/gull/app/sound/fx/beds';
import { TakeBag, firstGap, gapOf, heardAt, spellFrom, strew } from '../../src/gull/app/sound/fx/strew';
import { impulse } from '../../src/gull/app/sound/fx/hall';
import { FX } from '../../src/gull/app/sound/fx/index';
import { fft } from '../../src/gull/app/sound/fx/loudness';
import { nextPiece } from '../../src/gull/app/sound/stage/strand';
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

const STILL: SceneState = { file: 'free', airborne: false, airSpeed: 0, diving: false, height: 3, windKn: 8, waterNear: 0, shore: 0, people: 0, built: 0, trees: 0, clear: 0, indoors: 'no', mist: 0, dark: 0, alert: 0, walkers: 0, over: false, sources: [] };

export const SCENES: Record<string, Scene> = {
  quay: {
    note: 'The Boat Float on a calm morning: the gull on the rail, boats about, a car along the Embankment, the town behind.',
    state: { file: 'free', airborne: false, airSpeed: 0, diving: false, height: 4, windKn: 6, waterNear: 0.4, shore: 0.8, quay: 0.9, people: 7, built: 0.4, trees: 0, clear: 0, indoors: 'no', mist: 0, dark: 0, alert: 0, walkers: 0, over: false, sources: [src('moorings', 'moorings', 18, 6, 1, 0, { boats: 7 }), src('road', 'car', -14, 4, 3, 9)] },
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
  // (habitat) A minute standing still in each other kind of place.
  gardens: {
    note: 'On a chimney above Ridge Hill at midday: gardens and lanes below, three people about, the river out of hearing.',
    state: { ...STILL, height: 45, windKn: 6, people: 3, built: 0.8, trees: 0.15 },
    shots: () => [],
  },
  tower: {
    note: 'On the battlements of St Saviour’s: jackdaws, swifts, the street small below.',
    state: { ...STILL, height: 24, windKn: 9, people: 20, built: 0.8, clear: 20, sources: [src('tower', 'saviours', 3, 3, 0)] },
    shots: () => [],
  },
  field: {
    note: 'Low over the hill’s fields: grass in the wind, a lark up, sheep.',
    state: { ...STILL, airborne: true, airSpeed: 9, height: 150, clear: 6, windKn: 11, field: 0.95 },
    shots: () => [],
  },
  creek: {
    note: 'On the mud at Old Mill Creek at low water: nobody, and the banks’ woods either side.',
    state: { ...STILL, height: 1, windKn: 4, waterNear: 0.3, shore: 0.45, mud: 0.95, bare: 0.8, trees: 0.25 },
    shots: () => [],
  },
  cliff: {
    note: 'On the rocks under the castle: the swell breaking, a kittiwake or two.',
    state: { ...STILL, height: 5, windKn: 12, waterNear: 0.5, shore: 0.9, sea: 1, surf: 1, sources: [src('tower', 'castle', 60, 50, 14)] },
    shots: () => [],
  },
  range: {
    note: 'Afloat in the Range: the swell’s breath and nothing near.',
    state: { ...STILL, height: 0.3, windKn: 12, waterNear: 1, shore: 0, sea: 1 },
    shots: () => [],
  },
  night: {
    note: 'File 6, after dark, at the edge of the wood above Kingswear in a breeze.',
    state: { ...STILL, file: 'm6', dark: 1, height: 60, windKn: 14, trees: 0.7, built: 0.1 },
    shots: () => [],
  },
  dawn: {
    note: 'File 5 at five in the morning: in mid-river in the mist, the banks’ birds beginning.',
    state: { ...STILL, file: 'm5', mist: 0.7, dark: 0.2, airborne: true, airSpeed: 9, height: 12, clear: 12, windKn: 3, waterNear: 1, shore: 0 },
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
type Pair = [Float64Array, Float64Array];

/** A one-shot into `out`: at a rate, a level, a pan and a low-pass that hold for its length. */
function addClip(out: Pair, sr: number, c: Clip, at: number, rate: number, g: number, pan: number, lp: number): void {
  const step = (rate * c.sr) / sr;
  const len = c.chans[0]!.length;
  const i0 = Math.max(0, Math.round(at * sr));
  const i1 = Math.min(out[0].length, i0 + Math.ceil(len / step));
  // Equal-power pan (the StereoPanner on a mono source).
  const p = (Math.max(-1, Math.min(1, pan)) + 1) / 2;
  const gl = g * Math.cos((p * Math.PI) / 2);
  const gr = g * Math.sin((p * Math.PI) / 2);
  const fl = lp < 17000 ? [new Svf(sr, lp, 0.707), new Svf(sr, lp, 0.707)] : undefined;
  let pos = 0;
  for (let i = i0; i < i1; i++) {
    const k = Math.floor(pos);
    if (k >= len - 1) break;
    const f = pos - k;
    const read = (ch: Float32Array) => ch[k]! + (ch[k + 1]! - ch[k]!) * f;
    let l = read(c.chans[0]!);
    let r = c.chans[1] ? read(c.chans[1]) : l;
    if (fl) {
      fl[0]!.tick(l);
      fl[1]!.tick(r);
      l = fl[0]!.lp;
      r = fl[1]!.lp;
    }
    out[0][i] = out[0][i]! + l * (c.chans[1] ? g * Math.min(1, 1 - pan) : gl);
    out[1][i] = out[1][i]! + r * (c.chans[1] ? g * Math.min(1, 1 + pan) : gr);
    pos += step;
  }
}

/** Convolve a signal with an impulse response (one large FFT a channel). */
export function convolve(x: Float64Array, h: Float32Array): Float64Array {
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
  /** The same by stretches of STRETCH_S seconds (a journey's log). */
  by: number[];
}
export const STRETCH_S = 10;

/** A moment of a render: what is about, and where the listener is and faces. */
export interface Moment {
  state: SceneState;
  me: V3;
  yaw: number;
}

export interface Rendered {
  L: Float32Array;
  R: Float32Array;
  stems: Stem[];
  /** The soonest any take of a sound came round again (s), and which. No two are at one pitch, level and place. */
  again: { name: string; s: number };
}

export function renderScene(name: string, secs: number, sr: number): Rendered {
  const sc = SCENES[name];
  if (!sc) throw new Error(`no scene ${name}`);
  return renderMoments(() => ({ state: sc.state, me: ME, yaw: 0 }), sc.shots, secs, sr, 0x5ce + name.length);
}

/**
 * (fauna2) With FAUNA_NEAR=<metres>, each species whose call a bed scatters stands about the listener at that distance,
 * three of each, so that every such call comes from a creature (sound/callers.ts): the most the wildlife can do to a scene.
 */
const NEAR = (() => {
  const d = Number(process.env['FAUNA_NEAR'] ?? 0);
  if (!d) return undefined;
  const c = new Callers();
  c.creatures = Object.values(CALL_OF).flatMap(({ species, doing }, j) =>
    [0, 1, 2].map((i) => {
      const a = j * 1.3 + i * 2.1;
      return { id: `${species[0]}:${i}`, species: species[0]!, state: doing[0]!, pos: { e: ME.e + d * Math.sin(a), n: ME.n + d * Math.cos(a), h: ME.h }, yaw: 0, phase: 0, seen: true } as unknown as Creature;
    }),
  );
  return c;
})();

/** How often the beds are asked for (s), and the engine's glide toward what they say (engine.ts steerBed's constant). */
const CONTROL_S = 0.25;
const GLIDE_S = 0.3;

/** A bed's course through a render: its level, tone, pan, low-pass and distance at each control step. */
interface Course {
  bed: string;
  placed: boolean;
  gain: Float64Array;
  tone: Float64Array;
  pan: Float64Array;
  lp: Float64Array;
  d: Float64Array;
}

/**
 * (habitat) A render of anything that has a state from moment to moment: a scene that stands still, or a gull's
 * journey (journey.ts). The beds rise, fall, turn and change their tone as the engine steers them, and a bed's
 * scattered sounds begin their spells as it is first heard.
 */
export function renderMoments(moment: (t: number) => Moment, shots: Scene['shots'], secs: number, sr: number, seed: number): Rendered {
  const r = rng(seed);
  // Which creature calls is drawn apart, so that a scene with them is the same scene to the ear's clock.
  const whose = rng(seed + 1);
  const n = Math.round(secs * sr);
  const steps = Math.ceil(secs / CONTROL_S) + 2;
  const moments = Array.from({ length: steps }, (_, i) => moment(Math.min(secs, i * CONTROL_S)));
  const momentAt = (t: number) => moments[Math.max(0, Math.min(steps - 1, Math.floor(t / CONTROL_S)))]!;
  // The hall is one place's for a whole render: the longest held.
  const rooms = new Map<ReturnType<typeof placeOf>, number>();
  for (const m of moments) rooms.set(placeOf(m.state), (rooms.get(placeOf(m.state)) ?? 0) + 1);
  const room = [...rooms].sort((a, b) => b[1] - a[1])[0]![0];
  const buses = new Map<string, Pair>();
  const bus = (b: string) => {
    let x = buses.get(b);
    if (!x) buses.set(b, (x = [new Float64Array(n), new Float64Array(n)]));
    return x;
  };
  const send: Pair = [new Float64Array(n), new Float64Array(n)];
  const takes = new Map<string, Clip[]>();
  const takesOf = (nm: string) => {
    let t = takes.get(nm);
    if (!t) takes.set(nm, (t = bakeAll(nm, FX[nm]!)));
    return t;
  };
  const place = (at: V3 | undefined, ref: number, m: Moment) => {
    if (!at) return { g: 1, pan: 0, lp: 20000, d: 0 };
    const de = at.e - m.me.e;
    const dn = at.n - m.me.n;
    const d = Math.hypot(de, dn, at.h - m.me.h);
    return { g: fallOff(d, ref), pan: panAt(Math.atan2(de, dn), m.yaw, d), lp: airAt(d), d };
  };
  const bag = new TakeBag();
  const played: { t: number; key: string; name: string }[] = [];
  /** One one-shot, as Engine.play does it, of the take given. */
  const shot = (s: Shot, k: number, into?: { out: Pair; pan: number; lp: number }) => {
    const rec = RECIPES[s.name];
    const def = FX[s.name];
    if (!rec || !def) return;
    const p = place(s.at, rec.ref ?? 8, momentAt(s.t));
    let g = dB(s.gainDb ?? 0) * p.g;
    let rate = s.rate ?? 1;
    let lp = Math.min(p.lp, into?.lp ?? 20000);
    const sp = def.spread;
    if (sp?.rate) rate *= 1 + (r() * 2 - 1) * sp.rate;
    if (sp?.gain) g *= dB((r() * 2 - 1) * sp.gain);
    if (sp?.bright) lp = Math.min(lp, 18000 * Math.pow(2, -4 * sp.bright * r()));
    const t = takesOf(s.name);
    const b = busOf(rec.group, s.name);
    addClip(into?.out ?? bus(b), sr, t[k]!, s.t, rate, g, into ? into.pan : p.pan, lp);
    if (!into && (s.at || b === 'gull')) addClip(send, sr, t[k]!, s.t, rate, g * sendAt(room, p.d) * dB(BUS_DB[b]), p.pan, lp);
  };
  // Each bed's course.
  const courses = new Map<string, Course>();
  moments.forEach((m, i) => {
    for (const bd of bedsFor(m.state)) {
      const meta = LOOPS[bd.name];
      if (!BED_DEFS[bd.name] || !meta) continue;
      const key = bd.key ?? bd.name;
      let c = courses.get(key);
      if (!c) {
        const blank = (x: number) => new Float64Array(steps).fill(x);
        courses.set(key, (c = { bed: bd.name, placed: !!bd.at, gain: blank(0), tone: blank(-1), pan: blank(0), lp: blank(20000), d: blank(20) }));
      }
      const p = place(bd.at, meta.ref ?? 20, m);
      const level = bd.gain * p.g;
      c.gain[i] = level < 0.006 ? 0 : level;
      c.tone[i] = bd.tone ?? 0;
      c.pan[i] = p.pan;
      c.lp[i] = Math.min(p.lp, sr * 0.45);
      if (bd.at) c.d[i] = p.d;
    }
  });
  // The engine's glide; a tone that is not asked for holds.
  const glide = 1 - Math.exp(-CONTROL_S / GLIDE_S);
  for (const c of courses.values()) {
    for (let i = 0; i < steps; i++) if (c.tone[i]! < 0) c.tone[i] = i ? c.tone[i - 1]! : (c.tone.find((x) => x >= 0) ?? 0);
    for (let i = 1; i < steps; i++) {
      c.gain[i] = c.gain[i - 1]! + (c.gain[i]! - c.gain[i - 1]!) * glide;
      c.tone[i] = c.tone[i - 1]! + (c.tone[i]! - c.tone[i - 1]!) * glide;
      c.pan[i] = c.pan[i - 1]! + (c.pan[i]! - c.pan[i - 1]!) * glide;
    }
  }
  // The scattered sounds, by the engine's own rules (strew.ts), over each stretch in which their bed is heard; then
  // every sound of the render in its order, for which take each is.
  const step = (t: number) => Math.min(steps - 1, Math.floor(t / CONTROL_S));
  interface Due extends Shot {
    bed?: string;
    pan: number;
    lp: number;
    k: number;
  }
  const due: Due[] = shots(r, secs).filter((s) => s.t < secs - 0.5).map((s) => ({ ...s, pan: 0, lp: 20000, k: 0 }));
  for (const [key, c] of courses) {
    for (let i = 0; i < steps; i++) {
      if (c.gain[i]! < 0.006 || (i && c.gain[i - 1]! >= 0.006)) continue;
      let j = i;
      while (j < steps && c.gain[j]! >= 0.006) j++;
      const from = i * CONTROL_S;
      const to = Math.min(secs, j * CONTROL_S);
      for (const e of BED_DEFS[c.bed]!.events ?? []) {
        let sp = spellFrom(e, from, r, true);
        for (let t = from + firstGap(e, r); t < to; t += gapOf(e, r)) {
          while (t >= sp.until) sp = spellFrom(e, sp.until, r, false, sp.on);
          if (!sp.on || c.gain[step(t)]! < 0.02 || !heardAt(e, c.tone[step(t)]!)) continue;
          for (const x of strew(e, sp, momentAt(t).yaw, r, CALL_OF[e.name] && NEAR ? () => NEAR.find(e, sp, momentAt(t).me, whose()) : undefined)) due.push({ t: t + x.dt, name: x.name, gainDb: x.gainDb, rate: x.rate, bed: key, pan: c.placed ? 0 : x.pan, lp: x.lp, k: 0 });
        }
      }
    }
  }
  due.sort((a, b) => a.t - b.t);
  for (const d of due) {
    d.k = bag.next(d.name, takesOf(d.name).length, r);
    played.push({ t: d.t, key: `${d.name}:${d.k}`, name: d.name });
  }
  const stems: Stem[] = [];
  for (const [key, c] of courses) {
    const def = BED_DEFS[c.bed]!;
    const at = (a: Float64Array, i: number) => {
      const x = i / sr / CONTROL_S;
      const j = Math.min(steps - 2, Math.floor(x));
      return a[j]! + (a[j + 1]! - a[j]!) * (x - j);
    };
    const out: Pair = [new Float64Array(n), new Float64Array(n)];
    for (const L of def.layers) {
      const tex: Clip = bakeTexture(L.tex);
      const len = tex.chans[0]!.length;
      const fl = L.filter ? [new Svf(sr, L.filter.f, L.filter.q ?? 0.707), new Svf(sr, L.filter.f, L.filter.q ?? 0.707)] : undefined;
      // (soundstage) A strand of pieces, as the engine lays them (stage/strand.ts): the one that sounds, and the last under it.
      let piece = nextPiece(len / tex.sr, r, undefined, L.rateTone !== undefined);
      let began = 0;
      let pos = piece.from * tex.sr;
      let last = { pos: 0, g: 0 };
      let g = 0;
      let rate = 1;
      for (let i = 0; i < n; i++) {
        if ((i & 255) === 0) {
          const tone = at(c.tone, i);
          g = dB(L.db + ((L.dbTone ?? L.db) - L.db) * tone);
          rate = ((L.rateTone ? 1 + (L.rateTone - 1) * tone : 1) * tex.sr) / sr;
          if (fl) for (const f of fl) f.set(Math.min(sr * 0.45, L.filter!.f + ((L.filter!.fTone ?? L.filter!.f) - L.filter!.f) * tone), L.filter!.q ?? 0.707);
        }
        if (i / sr - began >= piece.lasts) {
          last = { pos, g: dB(piece.db) };
          piece = nextPiece(len / tex.sr, r, piece.from, L.rateTone !== undefined);
          began = i / sr;
          pos = piece.from * tex.sr;
        }
        const u = began ? Math.min(1, (i / sr - began) / piece.fade) : 1;
        const up = dB(piece.db) * Math.sin((u * Math.PI) / 2);
        const down = last.g * Math.cos((u * Math.PI) / 2);
        for (let ch = 0; ch < 2; ch++) {
          const x = tex.chans[ch] ?? tex.chans[0]!;
          const read = (p: number) => {
            const j = Math.floor(p) % len;
            return x[j]! + (x[(j + 1) % len]! - x[j]!) * (p - Math.floor(p));
          };
          let v = read(pos) * up + (u < 1 ? read(last.pos) * down : 0);
          if (fl) {
            const s = fl[ch]!;
            s.tick(v);
            v = L.filter!.type === 'lowpass' ? s.lp : L.filter!.type === 'highpass' ? s.hp : s.bp;
          }
          // A mono texture is panned to the middle at equal power, as the engine's panner has it.
          out[ch as 0 | 1][i] = out[ch as 0 | 1][i]! + v * g * (tex.chans[1] ? 1 : Math.SQRT1_2);
        }
        pos = (pos + rate) % len;
        last.pos = (last.pos + rate) % len;
      }
    }
    const mine = due.filter((d) => d.bed === key);
    for (const d of mine) shot(d, d.k, { out, pan: d.pan, lp: d.lp });
    const heard = mine.length;
    // The bed's level, low-pass and pan, then its bus and its send.
    const b = busOf(LOOPS[c.bed]!.group, c.bed);
    const target = bus(b);
    const fl = [new Svf(sr, c.lp[0]!, 0.707), new Svf(sr, c.lp[0]!, 0.707)];
    const by = new Array<number>(Math.ceil(secs / STRETCH_S)).fill(0);
    let sum = 0;
    let s = 0;
    let pp = 0.5;
    for (let i = 0; i < n; i++) {
      if (c.placed && (i & 255) === 0) for (const f of fl) f.set(at(c.lp, i), 0.707);
      if ((i & 255) === 0) {
        s = c.placed ? sendAt(room, at(c.d, i)) : sendAt(room, 20);
        pp = (Math.max(-1, Math.min(1, at(c.pan, i))) + 1) / 2;
      }
      const level = at(c.gain, i);
      let l = out[0][i]! * level;
      let rr = out[1][i]! * level;
      if (c.placed) {
        fl[0]!.tick(l);
        fl[1]!.tick(rr);
        l = fl[0]!.lp * Math.cos((pp * Math.PI) / 2) * Math.SQRT2;
        rr = fl[1]!.lp * Math.sin((pp * Math.PI) / 2) * Math.SQRT2;
      }
      const pw = l * l + rr * rr;
      sum += pw;
      by[Math.floor(i / sr / STRETCH_S)]! += pw;
      target[0][i] = target[0][i]! + l;
      target[1][i] = target[1][i]! + rr;
      send[0][i] = send[0][i]! + l * s * dB(BUS_DB[b]);
      send[1][i] = send[1][i]! + rr * s * dB(BUS_DB[b]);
    }
    const inDb = (p: number, over: number) => 10 * Math.log10(p / (2 * over) + 1e-12);
    stems.push({ bed: key, rmsDb: inDb(sum, n), events: heard, by: by.map((p) => inDb(p, STRETCH_S * sr)) });
  }
  for (const d of due) if (!d.bed) shot(d, d.k);
  // How soon a take came round again.
  const lastAt = new Map<string, number>();
  const again = { name: '', s: Infinity };
  for (const p of played) {
    const was = lastAt.get(p.key);
    if (was !== undefined && p.t - was < again.s) Object.assign(again, { name: p.name, s: p.t - was });
    lastAt.set(p.key, p.t);
  }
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
  return { L: oL, R: oR, stems, again };
}
