import { chance, reachTo } from './idle';
import { ACT, SALUTE } from './people';

/**
 * Gull Britannia: (agent manner) how each person answers a gull. The people's shader has one shoo, one throw, one look up
 * (./people.ts), so two people driving the same gull off were one person twice, and every answer ended between one frame
 * and the next. Here each has a way of their own, by their number: the shader's arms are taken off and theirs put on in
 * the walk's sixteen, so it costs nothing on the card; and whatever an arm was at when an answer ends (or turns into the
 * next) comes back over a quarter of a second (`BACK_S`).
 *
 * When an answer begins, strikes and ends is the game's (src/gull/game/townsfolk.ts): `pr` is how far through it they
 * are, the wind-up to the half and the act after, and nothing here moves that. A salute is as drilled.
 */

const { sin, max, min, exp } = Math;
const BACK_S = 0.14;
/** The eight figures: the arms (right, left), the elbows, the forearms' turns in, the shoulders' turn (the walk's twist) and the lean. */
const N = 8;
const AR = 0, AL = 1, ER = 2, EL = 3, IR = 4, IL = 5, TW = 6, LN = 7;

const ss = (a: number, b: number, x: number) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const HIP = reachTo(0.17, 1.06, -0.17);
const BROW = reachTo(0.1, 1.6, -0.2);
const PLACKET = reachTo(0.06, 1.24, -0.17);

const SHADER = [0, 0, 0, 0];
/** The arms the shader itself gives an answer (./people.ts POSE_GLSL; `t` its idle clock, `seed` the seed's fraction). */
export function shaderArms(act: number, pr: number, t: number, seed: number, out: number[] = SHADER): number[] {
  out[AR] = out[AL] = out[ER] = out[EL] = 0;
  if (act === ACT.kick) out[AL] = 0.5;
  else if (act === ACT.throw) {
    out[AL] = 0.4;
    out[AR] = pr < 0.5 ? -2.5 * ss(0, 0.5, pr) : pr < 0.65 ? mix(-2.5, 1.3, ss(0.5, 0.65, pr)) : mix(1.3, 0.2, ss(0.65, 1, pr));
  } else if (act === ACT.offer) out[AR] = ss(0, 0.4, pr) * 1.2 + 0.4 * (ss(0.48, 0.55, pr) - ss(0.55, 0.75, pr));
  else if (act === ACT.wave) {
    const w = ss(0, 0.25, pr);
    out[AL] = w * (2.5 + 0.45 * sin(t * 13 + seed * 3 + 1.6));
    out[AR] = w * (2.5 + 0.45 * sin(t * 13 + seed * 3));
    out[EL] = out[ER] = w * 0.25;
  } else if (act === ACT.point) out[AR] = ss(0, 0.3, pr) * 2.1;
  else if (act === ACT.duck) {
    const d = ss(0, 0.35, pr) * (1 - ss(0.85, 1, pr));
    out[AL] = out[AR] = 2.6 * d;
    out[EL] = out[ER] = d;
  } else if (act === ACT.shield) {
    const d = ss(0, 0.3, pr);
    out[AL] = out[AR] = 0.9 * d;
    out[EL] = out[ER] = 1.6 * d;
  } else if (act === ACT.salute) {
    const d = ss(0, 0.3, pr) * (1 - ss(0.85, 1, pr));
    out[AR] = d * SALUTE.arm;
    out[ER] = d * SALUTE.elbow;
  }
  return out;
}

/** What person `key` does in `act`, `pr` of the way through: the eight figures, whole. */
export function answerInto(out: { [i: number]: number }, key: number, act: number, pr: number, t: number, seed: number, child: boolean): void {
  for (let i = 0; i < N; i++) out[i] = 0;
  const way = chance(key, 70, act);
  const own = chance(key, 71, act);
  const quick = 7 + 5 * chance(key, 72, act);
  const set = (arm: number, elbow: number, turn: number, to: readonly number[], w: number) => {
    out[arm] = to[0]! * w;
    out[elbow] = to[1]! * w;
    out[turn] = to[2]! * w;
  };
  // Every arm has something of its owner's in it.
  const up = 0.85 + 0.3 * own;
  if (act === ACT.wave) {
    const w = ss(0, 0.28, pr);
    const s = sin(t * quick + own * 6.3);
    // Drawn back a little before the first of it.
    const back = ss(0, 0.12, pr) * (1 - ss(0.12, 0.3, pr));
    if (way < 0.3 || child) {
      // Both hands, pushed at it from the chest.
      out[AR] = w * (1.05 * up + 0.35 * s);
      out[AL] = w * (1.05 * up + 0.35 * sin(t * quick + own * 6.3 + 0.5));
      out[ER] = w * (0.75 - 0.55 * s);
      out[EL] = w * (0.75 - 0.55 * sin(t * quick + own * 6.3 + 0.5));
      out[LN] = w * (0.1 + 0.05 * s);
    } else if (way < 0.62) {
      // One hand, a sweep from the elbow, the other on the hip or hanging.
      out[AR] = w * (1.25 * up + 0.28 * s);
      out[ER] = w * (0.85 + 0.6 * sin(t * quick + own * 6.3 - 0.8));
      out[IR] = w * (0.35 + 0.35 * s);
      if (own < 0.6) set(AL, EL, IL, HIP, w);
      out[TW] = w * -0.12 * s;
      out[LN] = w * 0.07;
    } else if (way < 0.84) {
      // Both arms over the head.
      out[AR] = w * (2.35 * up + 0.4 * s);
      out[AL] = w * (2.2 * up + 0.4 * sin(t * quick * 0.94 + own * 6.3 + 1.7));
      out[ER] = w * (0.35 + 0.3 * sin(t * quick - 0.7));
      out[EL] = w * (0.4 + 0.3 * sin(t * quick * 0.94 + 0.9));
      out[TW] = w * 0.1 * s;
    } else {
      // A fist.
      out[AR] = w * (1.95 + 0.12 * s);
      out[ER] = w * (1.35 + 0.35 * s);
      out[IR] = w * 0.25;
      out[AL] = w * -0.2;
      out[EL] = w * 0.3;
      out[LN] = w * 0.12;
    }
    out[LN] = out[LN]! - 0.09 * back;
  } else if (act === ACT.throw) {
    // Back and round with the elbow bent, over, and the shoulders come through with it.
    const b = ss(0, 0.45, pr);
    const f = ss(0.5, 0.65, pr);
    const r = ss(0.68, 1, pr);
    out[AR] = mix(mix(-1.9 * up * b, 1.45, f), 0.15, r);
    out[ER] = mix(mix((0.8 + 0.9 * way) * b, 0.12, f), 0.25, r);
    out[AL] = mix((0.5 + 0.7 * own) * b, -0.55 * way, f) * (1 - r);
    out[EL] = (0.1 + 0.6 * way) * b * (1 - r);
    out[TW] = mix(mix((0.3 + 0.12 * own) * b, -0.32, f), 0, r);
    out[LN] = mix(mix(-0.06 * b, 0.12, f), 0, r);
  } else if (act === ACT.kick) {
    // Out for balance, against the leg.
    const b = ss(0, 0.45, pr);
    const f = ss(0.5, 0.68, pr);
    const r = ss(0.75, 1, pr);
    out[AL] = mix(mix(-0.5 * way * b, 0.5 + 0.8 * way, f), 0.05, r);
    out[AR] = mix(mix((0.1 + 0.6 * own) * b, -0.3 - 0.8 * own, f), 0.05, r);
    out[EL] = (0.15 + 0.8 * own) * b * (1 - 0.6 * r);
    out[ER] = (0.15 + 0.8 * way) * b * (1 - 0.6 * r);
    out[TW] = mix(mix(-0.15 * b, 0.22, f), 0, r);
  } else if (act === ACT.offer) {
    const d = ss(0, 0.42, pr);
    const give = ss(0.46, 0.56, pr) - ss(0.6, 0.85, pr);
    out[AR] = d * (0.72 + 0.35 * own) + 0.45 * give;
    out[ER] = d * (0.75 - 0.35 * own) - 0.3 * give;
    out[LN] = 0.12 * d * way + 0.08 * give;
    if (way < 0.35) set(AL, EL, IL, HIP, d);
    else if (way < 0.6) set(AL, EL, IL, PLACKET, d);
  } else if (act === ACT.point) {
    const d = ss(0, 0.3, pr);
    out[AR] = d * (1.95 + 0.25 * own) + 0.05 * d * sin(t * quick * 0.4);
    out[ER] = mix(0.9 * ss(0, 0.15, pr), 0.08 + 0.15 * way, ss(0.12, 0.32, pr));
    if (way < 0.4) set(AL, EL, IL, HIP, d);
    out[TW] = -0.14 * d;
    out[LN] = -0.05 * d;
  } else if (act === ACT.look) {
    if (way < 0.22) set(AR, ER, IR, BROW, 1);
    else if (way < 0.42) {
      set(AR, ER, IR, HIP, 1);
      set(AL, EL, IL, HIP, own < 0.5 ? 1 : 0);
    } else if (way < 0.55) set(AR, ER, IR, PLACKET, 1);
    out[LN] = -0.04 - 0.05 * own;
  } else {
    shaderArms(act, pr, t, seed, SHADER);
    for (let i = 0; i < 4; i++) out[i] = SHADER[i]!;
    if (act === ACT.duck || act === ACT.shield) {
      out[AL] = out[AL]! * (0.85 + 0.25 * own);
      out[EL] = out[EL]! * (0.9 + 0.3 * way);
      out[TW] = (own - 0.5) * 0.4 * (SHADER[AL]! > 0 ? min(1, SHADER[AL]!) : 0);
    }
  }
}

const NOW = new Float64Array(N);

/** The answers of a number of people, each under their own index: what an arm was at outlasts the answer it was in. */
export class Answers {
  private state = new Float32Array(0);
  private acts = new Uint8Array(0);
  /** The forearms' turns in of the last person worked (./idle.ts packTurns). */
  readonly turns = { r: 0, l: 0 };

  room(count: number): void {
    if (this.acts.length === count) return;
    this.acts = new Uint8Array(count);
    // What was last shown, and what is left of it over what is wanted.
    this.state = new Float32Array(count * N * 2);
  }

  /** Person `k`'s arms and shoulders laid over this frame's walk or idle pose at `at` in `gait` (its offsets: `into`). True while there is any. */
  lay(k: number, key: number, act: number, pr: number, clock: number, seed: number, child: boolean, dt: number, fresh: boolean, gait: Float32Array, at: number, into: Readonly<{ armR: number; armL: number; elbR: number; elbL: number; twist: number; lean: number }>): boolean {
    const answering = act > 8.5 && act < 17.5 ? act : 0;
    const was = this.acts[k]!;
    if (!answering && !was) return false;
    const o = k * N * 2;
    const st = this.state;
    if (answering) answerInto(NOW, key, act, pr, clock, seed, child);
    else NOW.fill(0);
    const shown = answering || 255;
    if (was !== shown) {
      for (let i = 0; i < N; i++) st[o + N + i] = fresh && was ? st[o + i]! - NOW[i]! : fresh ? -NOW[i]! : 0;
      this.acts[k] = shown;
    }
    const keep = exp(-dt / BACK_S);
    let left = 0;
    for (let i = 0; i < N; i++) {
      const r = (st[o + N + i] = st[o + N + i]! * keep);
      st[o + i] = NOW[i]! + r;
      left = max(left, Math.abs(r));
    }
    if (!answering && left < 0.002) this.acts[k] = 0;
    const s = shaderArms(answering, pr, clock, seed);
    gait[at + into.armR]! += st[o + AR]! - s[AR]!;
    gait[at + into.armL]! += st[o + AL]! - s[AL]!;
    gait[at + into.elbR]! += st[o + ER]! - s[ER]!;
    gait[at + into.elbL]! += st[o + EL]! - s[EL]!;
    gait[at + into.twist]! += st[o + TW]!;
    gait[at + into.lean]! += st[o + LN]!;
    this.turns.r = st[o + IR]!;
    this.turns.l = st[o + IL]!;
    return true;
  }
}
