/**
 * Agent manner: a person of the street as they are drawn, worked back from what the people's shader is given
 * (src/render/people.ts POSE_GLSL), so that a test can follow the feet over the ground and the joints from frame to
 * frame on the real street. It catches what `StreetLife` hands to `PeopleDraw.push`, frame by frame.
 */
import * as THREE from 'three';
import { G, LEG } from '../../src/render/gait';
import { footOf } from '../../src/render/footwork';
import type { PeopleDraw } from '../../src/render/people';
import type { StreetLife } from '../../src/render/population';

/** One person in one frame: where, the sixteen, the head, and each foot's place as drawn. */
export interface Drawn {
  k: number;
  e: number;
  n: number;
  y: number;
  yaw: number;
  act: number;
  scale: number;
  g: number[];
  head: number;
  nod: number;
  /** Right foot, left foot. */
  feet: [Sole, Sole];
}
export interface Sole {
  /** The heel's and the toe's end of the sole, on the map and in height (m). */
  heel: [number, number, number];
  toe: [number, number, number];
}

const HIP_X = 0.09;

/** A foot from the numbers the shader is given: forward, right and up of where the person stands (at stature 1). */
function sole(g: ArrayLike<number>, at: number, left: boolean, tone: { footR?: number; footL?: number; footPlaces?: number }): { heel: number[]; toe: number[] } {
  const [hi, ki, fi] = left ? [G.hipL, G.kneeL, G.footL] : [G.hipR, G.kneeR, G.footR];
  const [hip, knee, foot] = [g[at + hi]!, g[at + ki]!, g[at + fi]!];
  const f = footOf(tone, left);
  const side = left ? -1 : 1;
  const H = LEG.hip + g[at + G.rise]!;
  const part = (fwd: number, x: number, down: number) => {
    // The foot turned out at the ankle, pitched, then the shin and the thigh.
    const x1 = x * Math.cos(f.yaw) + fwd * Math.sin(f.yaw);
    const f1 = -x * Math.sin(f.yaw) + fwd * Math.cos(f.yaw);
    const rot = (z: number, y: number, a: number): [number, number] => [z * Math.cos(a) - y * Math.sin(a), y * Math.cos(a) + z * Math.sin(a)];
    let [z, y] = rot(f1, down, foot);
    y -= LEG.link;
    [z, y] = rot(z, y, knee);
    y -= LEG.link;
    [z, y] = rot(z, y, hip);
    // What the legs lean by (the pelvis's shift ends at the soles) and where the foot is set to the side.
    const t = Math.min(1, Math.max(0, (y + LEG.hip - LEG.footTop) / (LEG.hip - LEG.footTop)));
    return [z, side * HIP_X + x1 + f.x * (1 - t) + g[at + G.run]! * t, H + y];
  };
  return { heel: part(-LEG.heel, 0, -LEG.ankle), toe: part(LEG.toe, 0, -LEG.ankle) };
}

/** Both feet (right, left) of somebody at (e, n, h) facing `yaw`, on the map. */
export function figureOf(g: ArrayLike<number>, at: number, packed: { footR?: number; footL?: number; footPlaces?: number }, e: number, n: number, h: number, yaw: number, scale: number): [Sole, Sole] {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const world = (v: number[]): [number, number, number] => [e + (v[0]! * s + v[1]! * c) * scale, n + (v[0]! * c - v[1]! * s) * scale, h + v[2]! * scale];
  return [false, true].map((left) => {
    const q = sole(g, at, left, packed);
    return { heel: world(q.heel), toe: world(q.toe) };
  }) as [Sole, Sole];
}

/**
 * How far the foot that bears went over the ground between two frames (m). Which of the two that is cannot be told by
 * height on a hill or a stair, so it is the stiller: whoever walks has one foot down at every moment.
 */
export function bearing(was: readonly [Sole, Sole], now: readonly [Sole, Sole]): number {
  let slip = Infinity;
  for (const f of [0, 1] as const) {
    const end = now[f].heel[2] < now[f].toe[2] ? 'heel' : 'toe';
    slip = Math.min(slip, Math.hypot(now[f][end][0] - was[f][end][0], now[f][end][1] - was[f][end][1]));
  }
  return slip;
}

/** Everyone drawn in the last `update`, in the order of the plan. */
export function watch(life: StreetLife): { frame: Drawn[] } {
  const people = (life as unknown as { people: PeopleDraw }).people;
  const out: { frame: Drawn[] } = { frame: [] };
  const push = people.push.bind(people);
  const begin = people.begin.bind(people);
  people.begin = () => {
    out.frame = [];
    begin();
  };
  people.push = (p, x, y, z, yaw, d2) => {
    push(p, x, y, z, yaw, d2);
    if (!p.gait || d2 > people.nearRange ** 2) return;
    const at = p.gaitAt ?? 0;
    const feet = figureOf(p.gait!, at, p, x, -z, y, yaw, p.scale);
    out.frame.push({ k: at / 16, e: x, n: -z, y, yaw, act: p.act, scale: p.scale, g: Array.from({ length: 16 }, (_, i) => p.gait![at + i]!), head: p.rate, nod: p.phase, feet });
  };
  return out;
}

export function cameraAt(e: number, n: number, h: number, le: number, ln: number, lh: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  cam.position.set(e, h, -n);
  cam.lookAt(le, lh, -ln);
  cam.updateMatrixWorld(true);
  return cam;
}

export const JOINTS = [G.hipR, G.kneeR, G.footR, G.hipL, G.kneeL, G.footL, G.twist, G.roll, G.lean, G.armR, G.armL, G.elbR, G.elbL] as const;

/** What a run of frames says of how people move. */
export class Tally {
  private last = new Map<number, Drawn>();
  private at = new Map<number, number>();
  private frames = 0;
  /** Planted feet: how far they went over the ground (m), over how many person-seconds of walking; the worst in one frame. */
  slid = 0;
  walked = 0;
  worst = 0;
  /** Starts and stops alone. */
  slidEnds = 0;
  ends = 0;
  jumps: number[] = [];
  yawJump = 0;
  headAway = 0;
  headTurns = 0;
  private away = new Map<number, boolean>();
  private speed = new Map<number, number>();
  private endUntil = new Map<number, number>();
  t = 0;
  /** How far each person's feet slid (m), by their place in the plan. */
  by = new Map<number, number>();
  /** ... on a straight way at a steady pace, and turning. */
  straight = [0, 0];
  turning = [0, 0];
  /** The next frame does not follow the last. */
  cut(): void {
    this.frames += 2;
  }
  add(frame: readonly Drawn[], dt: number, only: (d: Drawn) => boolean = () => true): void {
    this.t += dt;
    this.frames++;
    for (const d of frame) {
      const was = this.at.get(d.k) === this.frames - 1 ? this.last.get(d.k) : undefined;
      this.at.set(d.k, this.frames);
      this.last.set(d.k, d);
      if (!was || !only(d) || !only(was)) {
        this.speed.delete(d.k);
        this.endUntil.delete(d.k);
        continue;
      }
      const v = Math.hypot(d.e - was.e, d.n - was.n) / dt;
      const v0 = was && this.speed.has(d.k) ? this.speed.get(d.k)! : v;
      this.speed.set(d.k, v);
      if (v > 0.2 !== v0 > 0.2) {
        this.ends++;
        this.endUntil.set(d.k, this.t + 0.8);
      }
      let jump = 0;
      for (const j of JOINTS) jump = Math.max(jump, Math.abs(d.g[j]! - was.g[j]!));
      this.jumps.push(jump);
      this.yawJump = Math.max(this.yawJump, Math.abs(Math.atan2(Math.sin(d.yaw - was.yaw), Math.cos(d.yaw - was.yaw))));
      const near = (this.endUntil.get(d.k) ?? -1) > this.t;
      if (v > 0.2 || near) {
        this.walked += dt;
        const slip = bearing(was.feet, d.feet);
        this.slid += slip;
        this.by.set(d.k, (this.by.get(d.k) ?? 0) + slip);
        if (near) this.slidEnds += slip;
        const turn = Math.abs(Math.atan2(Math.sin(d.yaw - was.yaw), Math.cos(d.yaw - was.yaw))) / dt;
        const way = near ? undefined : turn > 0.5 ? this.turning : turn < 0.05 ? this.straight : undefined;
        if (way) {
          way[0]! += slip;
          way[1]! += dt;
        }
        this.worst = Math.max(this.worst, slip);
        const off = Math.abs(d.head) > 0.25;
        if (off) this.headAway += dt;
        if (off && !this.away.get(d.k)) this.headTurns++;
        this.away.set(d.k, off);
      }
    }
  }
  say(): string {
    const j = [...this.jumps].sort((a, b) => a - b);
    const at = (q: number) => (j[Math.floor(q * (j.length - 1))] ?? 0).toFixed(3);
    return [
      `walked ${this.walked.toFixed(0)} person-seconds, ${this.ends} starts and stops`,
      `the bearing foot slid ${((this.slid / this.walked) * 1000).toFixed(1)} mm a second (straight on ${((this.straight[0]! / this.straight[1]!) * 1000).toFixed(1)}, turning ${((this.turning[0]! / this.turning[1]!) * 1000).toFixed(1)}), at a start or stop ${((this.slidEnds / Math.max(1, this.ends)) * 1000).toFixed(0)} mm each, worst in a frame ${(this.worst * 1000).toFixed(1)} mm`,
      `joints a frame (rad): middle ${at(0.5)}, 99th ${at(0.99)}, 99.9th ${at(0.999)}, most ${at(1)}; the body turned ${this.yawJump.toFixed(3)} at most`,
      `the head off the way they go: ${((this.headAway / this.walked) * 100).toFixed(1)} per cent of the time, ${((this.headTurns / this.walked) * 60).toFixed(2)} times a minute each`,
    ].join('\n');
  }
}
