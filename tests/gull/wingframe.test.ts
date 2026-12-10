/**
 * The Bomber Wing in the picture (fresh-eyes review R-10: "None of the four Wing gulls was in frame with the leader").
 * While the Wing follows, the chase camera stands back (gullScene.ts: `wide`, `wideK`); this flies File 2 on the real
 * town with the player's inputs, runs the camera's own boom (chaseCam.ts ChaseRig) as the scene does, and holds the
 * leader and all four wingmen inside the 16:9 picture, flying level down the column and in a 30° bank.
 */
import { describe, expect, it } from 'vitest';
import { Mode } from '../../src/gull/game/gull';
import { Mission2, paradeE } from '../../src/gull/game/m2';
import { AllyState } from '../../src/gull/game/parade';
import { insideSolid2d, v3, type V3, type World } from '../../src/gull/game/world';
import { ChaseRig, WING_BOOM, type CamProbe } from '../../src/gull/view/chaseCam';
import { cameraBank } from '../../src/gull/view/cameraLean';
import { FOV, inFrame, onScreen } from './cameraFrame';
import { Pilot } from './pilot';
import { realTown } from './realtown';

const probeOf = (w: World): CamProbe => ({ top: (e, n) => w.cellTop(e, n), solid: (e, n, h) => w.solids.some((s) => h >= s.h0 && h <= s.h1 && insideSolid2d(s, e, n)) });

/** The chase camera of gullScene.ts with the Wing following (wideK at 1), and its lean at the default setting (0.5). */
class Camera {
  private readonly rig = new ChaseRig();
  private bank = 0;
  constructor(private readonly w: World) {}
  frame(g: Mission2['gull'], dt: number, snap = false): { eye: V3; dir: V3; roll: number } {
    const dist = 4.2 * WING_BOOM.dist;
    const target = v3(g.pos.e, g.pos.n, g.pos.h + 0.3);
    const c = Math.cos(g.pitch);
    const look = v3(Math.sin(g.yaw) * c, Math.cos(g.yaw) * c, Math.sin(g.pitch));
    const r = this.rig.update({ target, look, dist, up: 0.45 + dist * 0.1 + WING_BOOM.up, dt, snap, probe: probeOf(this.w) });
    const aim = v3(target.e + look.e * r.aimAhead, target.n + look.n * r.aimAhead, target.h + look.h * r.aimAhead);
    const d = v3(aim.e - r.eye.e, aim.n - r.eye.n, aim.h - r.eye.h);
    const l = Math.hypot(d.e, d.n, d.h);
    this.bank += (cameraBank(g.roll, true, false, 0.5) - this.bank) * (1 - Math.exp(-6 * dt));
    return { eye: r.eye, dir: v3(d.e / l, d.n / l, d.h / l), roll: this.bank * 0.5 };
  }
}

/** Where a point falls in the picture, the camera's lean applied (the picture turns about its middle). */
function shot(cam: { eye: V3; dir: V3; roll: number }, p: V3): { x: number; y: number; ahead: number } {
  const s = onScreen(cam.eye, cam.dir, p, FOV);
  // Turn in screen units of equal size (x is scaled by the aspect), then back.
  const a = 16 / 9;
  const x = s.x * a;
  const c = Math.cos(cam.roll);
  const n = Math.sin(cam.roll);
  return { x: (x * c + s.y * n) / a, y: -x * n + s.y * c, ahead: s.ahead };
}

/** In the turn, the view is held this far off the path (rad): a steady bank of about 30° (Gull: bank towards the view). */
// (0.3 until December 2026: the gull now banks to the herring gull's 70° at most, and holds a 30° bank at a little more.)
const TURN_VIEW = 0.34;

function flyDownTheColumn(seed: number, heading: number, bankDeg: number): { worst: number; frames: number; bank: number } {
  const w = realTown();
  const m = new Mission2(w, seed).init();
  m.start();
  const p = new Pilot(m);
  const g = m.gull;
  // Over the Embankment road at 14 m, flying along it, the Wing scrambled and on the leader's wing.
  const startN = heading === 0 ? 262 : 350;
  g.spawn(v3(paradeE(startN), startN, w.groundAt(paradeE(startN), startN) + 14), heading, 0);
  g.setMode(Mode.Air);
  g.launched = true;
  g.airSpeed = 11.5;
  g.vel = v3(Math.sin(heading) * 11.5, Math.cos(heading) * 11.5, 0);
  for (const a of m.allies) a.scramble();
  m.snapFlock();
  const cam = new Camera(w);
  cam.frame(g, 1 / 60, true);
  let worst = 0;
  let frames = 0;
  let maxBank = 0;
  for (let i = 0; i < 9 * 60; i++) {
    const t = i / 60;
    // Level for three seconds; then a steady turn, the view held off the heading until the bank is built.
    const turn = bankDeg > 0 && t > 3;
    p.look(turn ? Math.atan2(g.flyDir.e, g.flyDir.n) + TURN_VIEW : heading, 0);
    p.step();
    const c = cam.frame(g, 1 / 60);
    if (t < 2) continue;
    const following = m.allies.every((a) => a.state === AllyState.Follow);
    expect(following).toBe(true);
    const bank = Math.abs(g.roll) * (180 / Math.PI);
    if (bankDeg > 0 && (t < 3.5 || bank < bankDeg - 4 || bank > bankDeg + 6)) continue;
    maxBank = Math.max(maxBank, bank);
    frames++;
    const pts = [v3(g.pos.e, g.pos.n, g.pos.h), ...m.allies.map((a) => a.pos)];
    for (const q of pts) {
      const s = shot(c, q);
      worst = Math.max(worst, Math.abs(s.x), Math.abs(s.y));
      expect(inFrame(s, 0.08), `t ${t.toFixed(2)} bank ${bank.toFixed(0)} ${JSON.stringify(s)}`).toBe(true);
    }
  }
  return { worst, frames, bank: maxBank };
}

describe('the Bomber Wing in the chase camera’s picture', () => {
  it('flying level down the column, south and north, all four and the leader are in frame', () => {
    for (const [seed, heading] of [[11, Math.PI], [3, 0]] as const) {
      const r = flyDownTheColumn(seed, heading, 0);
      expect(r.frames).toBeGreaterThan(300);
    }
  });

  it('in a 30° bank, all four and the leader are in frame', () => {
    const r = flyDownTheColumn(11, Math.PI, 30);
    expect(r.bank).toBeGreaterThanOrEqual(28);
    expect(r.frames).toBeGreaterThan(30);
  });
});
