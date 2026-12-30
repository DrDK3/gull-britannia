/**
 * (nearlens) The chase camera, taken through a walk without a renderer and measured in every frame.
 *
 * Nothing of the camera is copied here: the pose is the controller's own (`GullGame.pose`), what the camera may read of
 * the world is the controller's own (`GullGame.cameraWorld`), and the placing is the scene's own
 * (`GullScene.updateCamera`: the rig, the room's walls, the tips, the blends), run on a scene that has a camera and no
 * renderer. So what is measured is the camera of the frame as it would be drawn.
 *
 * Two things are read off each frame:
 *
 * - **Where the lens is.** Inside a person (a post of BODY_R, from the feet to the crown), inside something solid (the
 *   baked grids as drawn, a file's solids, the scenery's, the posts), and whether a
 *   corner of the near plane is (what is cut open at the picture's edge).
 * - **How much of the gull is seen.** Twelve points of her, each a line from the lens: stopped by a solid, by a person
 *   who is drawn whole, or off the picture. A person drawn thin (src/render/closeFade.ts) lets the line by. tools/nearlens/ counts
 *   the pixels in the browser; this is the same question asked of the game's own shapes.
 */
import * as THREE from 'three';
import { GullGame } from '../../src/gull/app/game';
import { keepAt } from '../../src/render/closeFade';
import { ChaseRig } from '../../src/gull/view/chaseCam';
import { GULL_FLOOR_Y, GullScene } from '../../src/gull/view/gullScene';
import type { GullPose, GullSceneEnv } from '../../src/gull/view/gullScene';
import { NearLens } from '../../src/gull/view/nearLens';
import type { Mission } from '../../src/gull/game/mission';
import { isAlive } from '../../src/gull/game/movers';
import { insideSolid2d, type Solid, type V3, type World } from '../../src/gull/game/world';

/** A person as drawn, about: the trunk's half width with a coat on (m), and how tall. */
export const BODY_R = 0.28;
export const BODY_H = 1.78;

export interface Body {
  id: string;
  e: number;
  n: number;
  h: number;
  /** Their crown. */
  top: number;
}

/** Everybody within `reach` of a point: the file's people, and the street's. */
export function bodiesNear(m: Mission, at: { e: number; n: number }, reach = 12): Body[] {
  const out: Body[] = [];
  const near = (p: { e: number; n: number }) => Math.hypot(p.e - at.e, p.n - at.n) < reach;
  for (const g of m.guards) if (near(g.pos)) out.push({ id: g.id, e: g.pos.e, n: g.pos.n, h: g.pos.h, top: g.pos.h + BODY_H });
  for (const n of m.npcs) if (near(n.pos)) out.push({ id: n.id, e: n.pos.e, n: n.pos.n, h: n.pos.h, top: n.pos.h + BODY_H });
  for (const s of m.world.sceneryNear(at.e, at.n, reach)) if (isAlive(s)) out.push({ id: s.mover?.id ?? 'someone', e: s.e, n: s.n, h: s.h0, top: s.h1 });
  return out;
}

const inBody = (b: Body, p: V3) => p.h > b.h && p.h < b.top && Math.hypot(p.e - b.e, p.n - b.n) < BODY_R;

/** What solid thing a point is in, or undefined. */
export function solidAt(w: World, p: V3, solids: readonly Solid[]): string | undefined {
  for (const s of solids) if (p.h > s.h0 && p.h < s.h1 && insideSolid2d(s, p.e, p.n)) return s.tag || 'solid';
  // Under a roof the grids know only the roof's top: inside a room of the world, what is solid is in the lists.
  if (w.rooms.length && w.roomAt(p.e, p.n, p.h, 0)) return undefined;
  return p.h < w.drawnTop(p.e, p.n) - 0.02 ? 'scenery' : undefined;
}

export interface Frame {
  t: number;
  eye: V3;
  body?: string;
  solid?: string;
  /** What a corner of the near plane is in. */
  cornerBody?: string;
  cornerSolid?: string;
  /** Of twelve points of her, those seen; and what stopped the rest, most often. */
  seen: number;
  by?: string;
  /** Out of the picture on purpose: scouting on her feet, or in the first person. */
  apart: boolean;
  /** How far the lens moved against her since the last frame (m), and turned (rad). */
  moved: number;
  turned: number;
}

export interface Tally {
  frames: number;
  body: number;
  solid: number;
  cornerBody: number;
  cornerSolid: number;
  /** The longest run with none of her seen (s), and all such frames. */
  hiddenS: number;
  hidden: number;
  /** The largest move of the lens against her in one frame (m). */
  jump: number;
  who: Record<string, number>;
}

const FRAME = 1 / 60;

export class WalkCamera {
  readonly frames: Frame[] = [];
  readonly scene: GullScene;
  private readonly game: GullGame;
  /** How much of a person is drawn at a point, by the drawing's own rule (src/render/closeFade.ts): half gone, she is seen through it. */
  thin = (eye: V3, gull: V3, p: V3): boolean => !this.m.gull.scouting && keepAt({ x: p.e, y: p.h, z: -p.n }, { x: eye.e, y: eye.h, z: -eye.n }, { x: gull.e, y: gull.h, z: -gull.n }) < 0.5;
  on = true;
  private last?: { off: V3; q: THREE.Quaternion };

  constructor(
    readonly m: Mission,
    readonly reduced = false,
  ) {
    const s = Object.create(GullScene.prototype) as Record<string, unknown>;
    Object.assign(s, {
      camera: new THREE.PerspectiveCamera(70, 16 / 9, 0.25, 4000),
      rig: new ChaseRig(),
      lensKeeper: new NearLens(),
      lensLook: new THREE.Vector3(0, 0, -1),
      waterLevel: m.world.waterLevel,
      mode: 'chase',
      chaseDist: 4.2,
      groundK: 1,
      gullFloor: GULL_FLOOR_Y,
      plateFloor: -0.55, // the prompt's plate, as play has it most of the time
      gateTip: 0,
      early: 0,
      feetTip: 0,
      scoutK: 0,
      baseFov: 70,
      fov: 70,
      reducedMotion: reduced,
      systemReduced: false,
      cameraLean: 0.5,
      wasGate: false,
      wasClose: false,
      wasGateFrame: false,
      lastLook: { yaw: 0, pitch: 0 },
      scenicT: 0,
      camVel: new THREE.Vector3(),
      bank: 0,
      wideK: 0,
      bobT: 0,
      shake: 0,
      roomId: '',
    });
    this.scene = s as unknown as GullScene;
    const g = Object.create(GullGame.prototype) as Record<string, unknown>;
    Object.assign(g, { mission: m, world: m.world, prev: { ...m.gull.pos }, started: true, st: { gate: 'flying' }, gateHeld: undefined });
    this.game = g as unknown as GullGame;
  }

  /** Follow the mission: a frame is placed and read after every step it takes, whoever steps it. */
  follow(): this {
    const step = this.m.step.bind(this.m);
    this.m.step = (...a: Parameters<Mission['step']>) => {
      step(...a);
      if (this.on) this.frame();
    };
    return this;
  }

  /**
   * The player's inputs of every step from now on, as `[looks, presses, controls, poop, camera on, where she is]`: the
   * browser plays them again (tools/nearlens/see.cjs) and draws the frames the camera was read in.
   */
  record(): unknown[] {
    const m = this.m;
    const g = m.gull;
    const steps: unknown[] = [];
    let looks: number[] = [];
    let calls: [string, ...unknown[]][] = [];
    let inside = false;
    const wrap = (o: object, name: string, keep: (a: unknown[]) => void) => {
      const f = (o as Record<string, (...a: unknown[]) => unknown>)[name]!.bind(o);
      (o as Record<string, unknown>)[name] = (...a: unknown[]) => {
        if (inside) return f(...a);
        keep(a);
        inside = true;
        const out = f(...a);
        inside = false;
        return out;
      };
    };
    wrap(g, 'look', (a) => looks.push(a[0] as number, a[1] as number));
    for (const n of ['interact', 'press', 'signal', 'eat']) wrap(m, n, (a) => calls.push([n, ...a]));
    wrap(m, 'step', (a) => {
      const c = Object.entries(a[1] as Record<string, unknown>).filter(([, v]) => v);
      steps.push([looks, calls, c.map(([k]) => k), a[2] ? 1 : 0, this.on ? 1 : 0, [g.pos.e, g.pos.n, g.pos.h].map((v) => Math.round(v * 1000) / 1000)]);
      looks = [];
      calls = [];
    });
    return steps;
  }

  private get camera(): THREE.PerspectiveCamera {
    return this.scene.camera;
  }

  private world3(v: THREE.Vector3): V3 {
    return { e: v.x, n: -v.z, h: v.y + this.m.world.waterLevel };
  }

  frame(): Frame {
    const m = this.m;
    const w = m.world;
    const priv = this.game as unknown as { prev: V3; pose(a: number): GullPose; cameraWorld?(p: GullPose): Partial<GullSceneEnv>; solidsNear(s: readonly Solid[], at: V3): GullSceneEnv['solidAt'] };
    priv.prev = m.gull.pos;
    const pose = priv.pose(1);
    const env = priv.cameraWorld
      ? priv.cameraWorld(pose)
      : { groundAt: (e: number, n: number) => w.cellTop(e, n), solidAt: priv.solidsNear([...w.solids, ...w.sceneryNear(pose.e, pose.n, 42)], pose) };
    (this.scene as unknown as { waterLevel: number }).waterLevel = w.waterLevel;
    (this.scene as unknown as { updateCamera(g: GullPose, e: GullSceneEnv): void }).updateCamera(pose, { ...env, time: 0, frameDt: FRAME, waterLevel: w.waterLevel, windFromDir: 0, windSpeed: 0 });
    const cam = this.camera;
    cam.updateMatrixWorld(true);
    const eye = this.world3(cam.position);
    const gull = m.gull.pos;
    const bodies = bodiesNear(m, eye);
    const near = [...w.solids, ...w.sceneryNear(eye.e, eye.n, 8).filter((s) => !isAlive(s)), ...w.postsNear(eye.e, eye.n, 8)].filter((s) => Math.hypot(s.e - eye.e, s.n - eye.n) - (s.kind === 'cyl' ? s.r : Math.hypot(s.hx, s.hy)) < 8);
    const f: Frame = { t: m.elapsed, eye, seen: 0, apart: m.gull.scouting, moved: 0, turned: 0 };
    f.body = bodies.find((b) => inBody(b, eye))?.id;
    f.solid = solidAt(w, eye, near);
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      const c = this.world3(new THREE.Vector3(x, y, -1).unproject(cam));
      f.cornerBody ??= bodies.find((b) => inBody(b, c))?.id;
      f.cornerSolid ??= solidAt(w, c, near);
    }
    // Twelve points of her, along and across the way she faces.
    const yaw = m.gull.yaw;
    const at = (a: number, c: number, h: number): V3 => ({ e: gull.e + Math.sin(yaw) * a + Math.cos(yaw) * c, n: gull.n + Math.cos(yaw) * a - Math.sin(yaw) * c, h: gull.h + h });
    const points = [at(0, 0, 0), at(0.24, 0, 0.1), at(0.3, 0, 0.16), at(-0.26, 0, 0.02), at(-0.14, 0, 0.05), at(0.12, 0, 0.04), at(0, 0.11, 0), at(0, -0.11, 0), at(0, 0, 0.13), at(0, 0.05, -0.18), at(0, -0.05, -0.18), at(0.15, 0, -0.08)];
    const by: Record<string, number> = {};
    for (const p of points) {
      const s = new THREE.Vector3(p.e, p.h - w.waterLevel, -p.n).project(cam);
      if (s.z > 1 || Math.abs(s.x) > 1 || Math.abs(s.y) > 1) {
        by['off the picture'] = (by['off the picture'] ?? 0) + 1;
        continue;
      }
      const d = Math.hypot(p.e - eye.e, p.n - eye.n, p.h - eye.h);
      let stop: string | undefined;
      for (let r = 0.25; r < d - 0.3 && !stop; r += 0.05) {
        const q = { e: eye.e + ((p.e - eye.e) * r) / d, n: eye.n + ((p.n - eye.n) * r) / d, h: eye.h + ((p.h - eye.h) * r) / d };
        const b = bodies.find((x) => inBody(x, q));
        if (b && !this.thin(eye, gull, q)) stop = b.id;
        else stop = solidAt(w, q, near);
      }
      if (stop) by[stop] = (by[stop] ?? 0) + 1;
      else f.seen++;
    }
    if (!f.seen) f.by = Object.entries(by).sort((a, b) => b[1] - a[1])[0]?.[0];
    const off = { e: eye.e - gull.e, n: eye.n - gull.n, h: eye.h - gull.h };
    if (this.last) {
      f.moved = Math.hypot(off.e - this.last.off.e, off.n - this.last.off.n, off.h - this.last.off.h);
      f.turned = cam.quaternion.angleTo(this.last.q);
    }
    this.last = { off, q: cam.quaternion.clone() };
    this.frames.push(f);
    return f;
  }

  /** The count over the frames from `from` on. */
  tally(from = 0, to = Infinity): Tally {
    const t: Tally = { frames: 0, body: 0, solid: 0, cornerBody: 0, cornerSolid: 0, hiddenS: 0, hidden: 0, jump: 0, who: {} };
    let run = 0;
    const name = (k: string) => (t.who[k] = (t.who[k] ?? 0) + 1);
    for (const f of this.frames.slice(from, to)) {
      t.frames++;
      if (f.body) {
        t.body++;
        name(`in ${f.body}`);
      }
      if (f.solid) {
        t.solid++;
        name(`in ${f.solid}`);
      }
      if (f.cornerBody && !f.body) {
        t.cornerBody++;
        name(`corner in ${f.cornerBody}`);
      }
      if (f.cornerSolid && !f.solid) {
        t.cornerSolid++;
        name(`corner in ${f.cornerSolid}`);
      }
      if (!f.seen && !f.apart) {
        t.hidden++;
        run += FRAME;
        t.hiddenS = Math.max(t.hiddenS, run);
        name(`hidden by ${f.by}`);
      } else run = 0;
      t.jump = Math.max(t.jump, f.moved);
    }
    return t;
  }
}

/** A row of the table. */
export function row(place: string, t: Tally): string {
  const who = Object.entries(t.who)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([k, v]) => `${k} ${v}`)
    .join(', ');
  return `| ${place} | ${t.frames} | ${t.body} | ${t.cornerBody} | ${t.solid} | ${t.cornerSolid} | ${t.hiddenS.toFixed(2)} | ${t.jump.toFixed(2)} | ${who} |`;
}

/** What every walk is held to: no frame from inside a body or a thing, never lost for more than half a second, no leaping. */
export function faults(cam: WalkCamera, reduced: boolean): string[] {
  const t = cam.tally();
  const out: string[] = [];
  if (t.body) out.push(`${t.body} frames inside a body`);
  if (t.solid) out.push(`${t.solid} frames inside a solid`);
  if (t.hiddenS > 0.5) out.push(`the gull wholly hidden for ${t.hiddenS.toFixed(2)} s`);
  // A way with something solid in it is passed at once; under reduced motion a room is a cut, as every change of view is.
  const leaps = cam.frames.filter((f) => f.moved > 0.6).length;
  if (!reduced && leaps > 8) out.push(`${leaps} leaps of the lens over 0.6 m in a frame`);
  if (!reduced && t.jump > 1.8) out.push(`a leap of ${t.jump.toFixed(2)} m`);
  return out;
}
