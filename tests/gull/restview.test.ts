/**
 * (ninth, Z-23) File 7 opens with the gull on the Dorothy May's wheelhouse roof, looking out aft to the cruiser, and the
 * mast and the pots' derrick stand on the boat's middle line right behind her: the resting camera stood in them, and they
 * were drawn through her. Held without a renderer: from the gate's end on, the lens stands clear of both, neither crosses
 * the line to her, she and the ship are both well inside the picture, and turned away the chase is as it was.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { M5_WATER, Mission5 } from '../../src/gull/game/m5';
import { M7_WATER, Mission7 } from '../../src/gull/game/m7';
import { CRUISER } from '../../src/gull/game/cruiser';
import { ASIDE_AIM, CHASE_DIST, ChaseRig, asideEye, chaseBoom, groundAim } from '../../src/gull/view/chaseCam';
import { realTown } from './realtown';

type P3 = { e: number; n: number; h: number };
const dist = (a: P3, b: P3) => Math.hypot(a.e - b.e, a.n - b.n, a.h - b.h);
/** The least distance from a point to a segment. */
function off(p: P3, a: P3, b: P3): number {
  const d = { e: b.e - a.e, n: b.n - a.n, h: b.h - a.h };
  const k = Math.max(0, Math.min(1, ((p.e - a.e) * d.e + (p.n - a.n) * d.n + (p.h - a.h) * d.h) / (d.e * d.e + d.n * d.n + d.h * d.h)));
  return dist(p, { e: a.e + d.e * k, n: a.n + d.n * k, h: a.h + d.h * k });
}
/** Across and up from the middle of a picture taken from `eye` at `at` (deg). */
function seen(eye: P3, at: P3, p: P3): { across: number; up: number } {
  const yaw = Math.atan2(at.e - eye.e, at.n - eye.n);
  const pitch = Math.atan2(at.h - eye.h, Math.hypot(at.e - eye.e, at.n - eye.n));
  const d = { e: p.e - eye.e, n: p.n - eye.n, h: p.h - eye.h };
  const f = d.e * Math.sin(yaw) + d.n * Math.cos(yaw);
  const x = d.e * Math.cos(yaw) - d.n * Math.sin(yaw);
  const z = f * Math.cos(pitch) + d.h * Math.sin(pitch);
  return { across: (Math.atan2(x, z) * 180) / Math.PI, up: (Math.atan2(d.h * Math.cos(pitch) - f * Math.sin(pitch), z) * 180) / Math.PI };
}

/** The resting camera as the scene has it (gullScene.ts updateCamera), settled. */
function resting(m: Mission7, aside: number): { eye: P3; at: P3; gull: P3 } {
  const g = m.gull;
  const c = Math.cos(g.pitch);
  const look = { e: Math.sin(g.yaw) * c, n: Math.cos(g.yaw) * c, h: Math.sin(g.pitch) };
  const boom = chaseBoom(CHASE_DIST, 1, false, 0);
  const target = { e: g.pos.e, n: g.pos.n, h: g.pos.h + 0.3 };
  const rig = new ChaseRig();
  const r = rig.update({ target, look, dist: boom.dist, up: boom.up, dt: 1 / 60, snap: true });
  const eye = asideEye(r.eye, look, aside, 1);
  const ga = groundAim(r.aimAhead, 1, rig.rise);
  const to = asideEye(target, look, aside * ASIDE_AIM, 1);
  return { eye, at: { e: to.e + look.e * ga.ahead, n: to.n + look.n * ga.ahead, h: target.h - ga.drop + look.h * ga.ahead }, gull: { ...g.pos } };
}

describe('File 7 opens clear of the mast (Z-23)', () => {
  it('the resting camera stands beside the mast and the derrick, with the gull and the cruiser in the picture', () => {
    const m = new Mission7(realTown(M7_WATER), 1967).init();
    m.start();
    const dm = m.props.find((p) => p.id === 'dorothy')!;
    const wl = m.world.waterLevel;
    const at = (x: number, z: number, h: number): P3 => ({ e: dm.pos.e + Math.cos(dm.yaw) * x - Math.sin(dm.yaw) * z, n: dm.pos.n - Math.sin(dm.yaw) * x - Math.cos(dm.yaw) * z, h: wl + h });
    // The drawn mast and derrick (src/gull/view/props.ts buildBoat, the crabber: her middle line, 3.2 m forward).
    const mast = [at(0, -3.2, 0.95), at(0, -3.2, 0.95 + 4.5)] as const;
    const derrick = [at(0, -3.1, 1.85), at(0, -2.05, 3.35)] as const;
    expect(m.restAside()).not.toBe(0);
    const before = resting(m, 0);
    expect(off(before.eye, ...mast), 'as it was: the lens in the mast').toBeLessThan(0.5);
    const v = resting(m, m.restAside());
    const gull = seen(v.eye, v.at, v.gull);
    const ship = seen(v.eye, v.at, { e: CRUISER.e, n: CRUISER.n, h: wl + 12 });
    for (const [name, a, b, edge] of [['mast', ...mast, 51.3], ['derrick', ...derrick, 0]] as const) {
      expect(off(v.eye, a, b), `the lens to the ${name}`).toBeGreaterThan(1.2);
      for (let k = 0; k <= 20; k++) {
        const q = { e: a.e + ((b.e - a.e) * k) / 20, n: a.n + ((b.n - a.n) * k) / 20, h: a.h + ((b.h - a.h) * k) / 20 };
        const x = seen(v.eye, v.at, q).across;
        // The mast is past the edge of a 16:9 picture at the settings' own 70 degrees (51.2); the derrick, a thin pole, may
        // stand in the picture's margin, but beside her, on the far side from the ship.
        expect(Math.abs(x), `${name} at ${k}/20`).toBeGreaterThan(edge);
        expect(Math.abs(x) - Math.abs(gull.across), `${name} at ${k}/20 beside her`).toBeGreaterThan(8);
        expect(Math.sign(x)).toBe(Math.sign(gull.across));
      }
    }
    expect(Math.sign(ship.across)).toBe(-Math.sign(gull.across));
    expect(Math.abs(gull.across)).toBeLessThan(28);
    expect(Math.abs(gull.up)).toBeLessThan(18);
    expect(Math.abs(ship.across)).toBeLessThan(34);
    expect(Math.abs(ship.up)).toBeLessThan(20);
  });

  it('eases away as she turns, never jumps from side to side, and is nothing turned to the bow or off the roof', () => {
    const m = new Mission7(realTown(M7_WATER), 1967).init();
    m.start();
    const g = m.gull;
    const y0 = g.yaw;
    let last = m.restAside();
    for (let a = -1.4; a <= 1.4; a += 0.01) {
      // From aft round one way, back and round the other, as a player looking about does.
      g.yaw = y0 + 1.4 * Math.sin(((a + 1.4) / 2.8) * 2 * Math.PI);
      const now = m.restAside();
      expect(Math.abs(now - last)).toBeLessThan(0.12);
      last = now;
    }
    g.yaw = y0 + Math.PI;
    expect(m.restAside()).toBe(0);
    g.yaw = y0;
    g.pos.e += 3;
    expect(m.restAside()).toBe(0);
  });

  it('(secondlook) Files 1, 3 and 5 come down on the same roof, looking at the pot, and have the same', () => {
    for (const m of [new Mission1(realTown(), 1967).init(), new Mission3(realTown(M3_WATER), 1967).init(), new Mission5(realTown(M5_WATER), 1967).init()]) {
      m.start();
      const roof = m.perches.find((p) => p.id === 'dorothy:wheelhouse')!.pos;
      const pot = m.props.find((p) => p.id === 'dorothy:pot')!.pos;
      m.gull.spawn({ e: roof.e, n: roof.n, h: roof.h + 0.35 }, Math.atan2(pot.e - roof.e, pot.n - roof.n));
      for (let i = 0; i < 30; i++) m.step(1 / 60, NO_CONTROLS);
      expect(m.gull.isAirborne(), m.id).toBe(false);
      expect(Math.abs(m.restAside()), m.id).toBeGreaterThan(1);
    }
  });
});
