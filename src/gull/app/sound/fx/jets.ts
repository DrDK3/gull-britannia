/**
 * (jets5; the owner, 24 Dec 2026: "Please improve jet sounds as they approach from down river") How an aircraft of a low
 * pass is heard: from where it is, how fast it closes and which end of it is towards the ear, never from a clock. Pure:
 * the engine (engine.ts setAircraft) plays it and tools/foley/jets.ts renders it to a file by the same rules.
 *
 * A pass was three recordings fired by the mission's clock, and measured from the Embankment it was thirteen seconds of
 * approach at the same level everywhere, eight seconds of silence (twenty, at the castle) and a roar that came 1.2 s
 * after the aircraft, the same for one as for three. Now each aircraft has three loops of its own (beds.ts TEXTURES):
 *
 * - `jet_rumble`: the low end, which carries: it is all there is at two kilometres.
 * - `jet_whine`: the compressor, heard from ahead of the aircraft and inside six or seven hundred metres.
 * - `jet_roar`: the jet itself, tearing; loudest behind, so it breaks as the aircraft goes over.
 *
 * What is heard now left the aircraft some time ago (343 m/s against its 110), so it is heard from where it was then.
 * The pitch falls as it passes by the same figures; the top is lost to the air with distance; and close to, the echo
 * off the water runs after the sound itself and closes on it, the sweep that says "aircraft" to anybody.
 */
import type { V3 } from '../../../game/world';
import { SOUND_MS, panAt } from './mix';

/** An aircraft in the air: a key of its own, where it is and how it moves (m, m/s), and its type. */
export interface AirborneJet {
  key: string;
  at: V3;
  vel: V3;
  type: string;
}

/** How it is heard: each loop's gain, the play rate, the low-pass (Hz), left to right, the echo's lag (s) and level, and how far it was (m). */
export interface JetHeard {
  rumble: number;
  whine: number;
  roar: number;
  rate: number;
  lp: number;
  pan: number;
  lag: number;
  echo: number;
  d: number;
  /** (soundstage) Where it is heard from: metres from the ear. */
  from: V3;
}

/** The three loops, by layer. */
export const JET_TEX = { rumble: 'jet_rumble', whine: 'jet_whine', roar: 'jet_roar' } as const;
export type JetLayer = keyof typeof JET_TEX;
export const JET_LAYERS = Object.keys(JET_TEX) as JetLayer[];

/** Each layer's level beside the aircraft (dB on its texture), how near is "beside" (m), and how fast it falls beyond. */
export const JET_LEVEL: Record<JetLayer, { db: number; ref: number; fall: number }> = {
  rumble: { db: -12, ref: 150, fall: 0.85 },
  whine: { db: -15, ref: 250, fall: 1.6 },
  roar: { db: -1, ref: 300, fall: 1.7 },
};

/**
 * The types by ear: the big one's note is lower and its roar heavier, the old one is smaller and all whine. A play
 * rate, and a gain (dB) on its roar.
 */
export const JET_VOICE: Record<string, { rate: number; roar: number; whine: number }> = {
  mig21: { rate: 1, roar: 0, whine: 0 },
  su7: { rate: 0.86, roar: 1, whine: -1.5 },
  mig17: { rate: 1.13, roar: -1.5, whine: 2 },
};

/** Sound is never heard from more than this long ago (s): beyond a kilometre and a half nobody can say where it is. */
const LATE_MOST_S = 4;
const dB = (x: number) => Math.pow(10, x / 20);
const smooth = (x: number, a: number, b: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const near = (d: number, ref: number, fall: number) => Math.pow(1 + (d / ref) ** 2, -fall / 2);

/** How much of the top the air leaves at `d` m (the low-pass, Hz): all of it overhead, under 600 Hz at two kilometres. */
export const jetAir = (d: number): number => Math.max(320, Math.min(16000, 16000 / (1 + (d / 110) ** 1.12)));

/** An aircraft as heard at `me` facing `yaw`, over water at `water` (m ODN), `ahead` seconds from now by its own way. */
export function hearJet(a: AirborneJet, me: V3, yaw: number, ahead = 0, water = 2): JetHeard {
  const v = a.vel;
  let e = a.at.e + v.e * ahead - me.e;
  let n = a.at.n + v.n * ahead - me.n;
  let h = a.at.h + v.h * ahead - me.h;
  // Where it was when what is heard now left it: |r - v t| = C t.
  const v2 = v.e * v.e + v.n * v.n + v.h * v.h;
  const rv = e * v.e + n * v.n + h * v.h;
  const r2 = e * e + n * n + h * h;
  const q = SOUND_MS * SOUND_MS - v2;
  const late = Math.min(LATE_MOST_S, (Math.sqrt(rv * rv + q * r2) - rv) / q);
  e -= v.e * late;
  n -= v.n * late;
  h -= v.h * late;
  const d = Math.max(1, Math.hypot(e, n, h));
  const speed = Math.sqrt(v2);
  // The cosine between its nose and the way to the ear: 1 it comes straight at the ear, -1 it goes straight away.
  const nose = speed > 1 ? -(e * v.e + n * v.n + h * v.h) / (speed * d) : 0;
  const L = JET_LEVEL;
  const k = JET_VOICE[a.type] ?? JET_VOICE['mig21']!;
  const hs = Math.max(1, h + me.h - water);
  const hm = Math.max(0.5, me.h - water);
  const flat = Math.hypot(e, n);
  return {
    rumble: dB(L.rumble.db) * near(d, L.rumble.ref, L.rumble.fall),
    // Ahead of the intake; the air has it all by a kilometre.
    whine: dB(L.whine.db + k.whine) * near(d, L.whine.ref, L.whine.fall) * (0.12 + 0.88 * smooth(nose, -0.45, 0.5)) * Math.exp(-d / 1500),
    // Behind the pipe: half of it from ahead, whole from a little past overhead on.
    roar: dB(L.roar.db + k.roar) * near(d, L.roar.ref, L.roar.fall) * (0.42 + 0.58 * smooth(-nose, -0.55, 0.35)),
    rate: k.rate / (1 - (speed / SOUND_MS) * nose),
    lp: jetAir(d),
    pan: panAt(Math.atan2(e, n), yaw, d),
    // The way by the water is longer than the straight one by this much.
    lag: Math.min(0.045, Math.max(0.0004, (Math.hypot(flat, hs + hm) - Math.hypot(flat, hs - hm)) / SOUND_MS)),
    echo: 0.55 * (1 - smooth(d, 250, 900)),
    d,
    from: { e, n, h },
  };
}

/**
 * How many go over: five are louder than one, and not five times as loud (the levels the owner approved on 22 December
 * are a flight's, whatever its size). The gain on each of `n`.
 */
export const crowdGain = (n: number): number => Math.pow(Math.max(1, n), -0.4);

/** What a deaf player reads of a pass (audio.ts), by where it comes from. */
export const JET_CAPTIONS = {
  river: { coming: 'Jets coming down the river', over: 'Jets roar overhead', away: 'Jets going away to sea' },
  sea: { coming: 'Jets coming in from the sea', over: 'Jets roar overhead', away: 'Jets going away up the river' },
} as const;

/** When each is said: as a flight is first about, as the first of it comes by the ear, and as the last goes away from it. */
export class PassCaptions {
  private flight?: number;
  private said = 0;

  /** The flight about now (its number, where from, its aircraft), or none; the ear. The caption due, or undefined. */
  step(flight: number | undefined, from: 'river' | 'sea', jets: readonly AirborneJet[], me: V3): string | undefined {
    if (flight === undefined) {
      this.flight = undefined;
      return undefined;
    }
    const words = JET_CAPTIONS[from];
    if (flight !== this.flight) {
      this.flight = flight;
      this.said = 1;
      return words.coming;
    }
    if (this.said >= 3 || !jets.length) return undefined;
    const closing = (j: AirborneJet) => (j.at.e - me.e) * j.vel.e + (j.at.n - me.n) * j.vel.n < 0;
    const by = jets.filter((j) => !closing(j));
    if (this.said === 1 && by.length) {
      this.said = 2;
      return words.over;
    }
    // The last of them is by, and four hundred metres off.
    if (this.said === 2 && by.length === jets.length && jets.every((j) => Math.hypot(j.at.e - me.e, j.at.n - me.n) > 400)) {
      this.said = 3;
      return words.away;
    }
    return undefined;
  }
}
