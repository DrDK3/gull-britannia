/**
 * The chase camera close to a gull on her feet or on the water (review 1210, S-10; chaseCam.ts chaseBoom): about a
 * gull's height and 2 m back, so that she is about a fifth of the picture high; the flying boom as it was; the wheel
 * still scales it; and on File 1's table the sentry and a guard 15 m off are still in the picture.
 */
import { describe, expect, it } from 'vitest';
import { createMission } from '../../src/gull/game/operations';
import { dirOf, insideSolid2d, v3, type V3, type World } from '../../src/gull/game/world';
import { CHASE_DIST, ChaseRig, groundAim, GROUND_BOOM, GROUND_WING, WING_BOOM, chaseBoom, type CamProbe, type P3 } from '../../src/gull/view/chaseCam';
import { buried, inFrame, onScreen } from './cameraFrame';
import { realTown } from './realtown';

const probeOf = (w: World): CamProbe => ({ top: (e, n) => w.drawnTop(e, n), solid: (e, n, h) => w.solids.some((s) => h >= s.h0 && h <= s.h1 && insideSolid2d(s, e, n)) });

/** The chase camera as gullScene.ts runs it, settled on a still gull: where it stands and where it looks. */
function chase(w: World | undefined, body: V3, yaw: number, pitch: number, ground: number, chaseDist = CHASE_DIST): { eye: P3; dir: P3 } {
  const rig = new ChaseRig();
  const target = { e: body.e, n: body.n, h: body.h + 0.3 };
  const look = dirOf(yaw, pitch);
  const boom = chaseBoom(chaseDist, ground, false, 0);
  let r = rig.update({ target, look, dist: boom.dist, up: boom.up, dt: 1 / 60, snap: true, probe: w && probeOf(w) });
  for (let i = 0; i < 90; i++) r = rig.update({ target, look, dist: boom.dist, up: boom.up, dt: 1 / 60, probe: w && probeOf(w) });
  const ga = groundAim(r.aimAhead, ground, rig.rise);
  const aim = { e: target.e + look.e * ga.ahead, n: target.n + look.n * ga.ahead, h: target.h - ga.drop + look.h * ga.ahead };
  const d = Math.hypot(aim.e - r.eye.e, aim.n - r.eye.n, aim.h - r.eye.h);
  return { eye: r.eye, dir: { e: (aim.e - r.eye.e) / d, n: (aim.n - r.eye.n) / d, h: (aim.h - r.eye.h) / d } };
}

/** How much of the picture's height a standing gull takes (0 to 1): from her feet to the top of her head. */
function gullShare(cam: { eye: P3; dir: P3 }, body: V3): number {
  const feet = onScreen(cam.eye, cam.dir, v3(body.e, body.n, body.h - 0.13));
  const head = onScreen(cam.eye, cam.dir, v3(body.e, body.n, body.h + 0.45));
  return (head.y - feet.y) / 2;
}

describe('the chase boom (chaseCam.ts chaseBoom)', () => {
  it('in the air: the boom it always was', () => {
    const b = chaseBoom(CHASE_DIST, 0, false, 0);
    expect(b.dist).toBeCloseTo(4.2, 9);
    expect(b.up).toBeCloseTo(0.45 + 0.42, 9);
    const wide = chaseBoom(CHASE_DIST, 0, false, 1);
    expect(wide.dist).toBeCloseTo(4.2 * WING_BOOM.dist, 9);
    expect(chaseBoom(CHASE_DIST, 1, true, 0).dist).toBe(1.6);
  });

  it('on her feet or the water: 2 m back at about her height; the wheel scales it; with the Wing, 4 m back', () => {
    expect(chaseBoom(CHASE_DIST, 1, false, 0)).toEqual({ dist: GROUND_BOOM.dist, up: GROUND_BOOM.up });
    expect(chaseBoom(CHASE_DIST * 2, 1, false, 0).dist).toBeCloseTo(4, 9);
    expect(chaseBoom(1.8, 1, false, 0).dist).toBe(GROUND_BOOM.least);
    expect(chaseBoom(CHASE_DIST, 1, false, 1)).toEqual({ dist: GROUND_WING.dist, up: GROUND_WING.up });
    // Half way in, half way between.
    const half = chaseBoom(CHASE_DIST, 0.5, false, 0);
    expect(half.dist).toBeCloseTo((4.2 + 2) / 2, 9);
  });

  it('with nothing in the way the gull is about a fifth of the picture high on the ground, as against a tenth or less before', () => {
    const body = v3(0, 0, 10);
    const close = gullShare(chase(undefined, body, 0, -0.1, 1), body);
    const far = gullShare(chase(undefined, body, 0, -0.1, 0), body);
    expect(close).toBeGreaterThan(0.17);
    expect(close).toBeLessThan(0.3);
    expect(far).toBeLessThan(0.11);
    // She sits a little below the middle, clear of the foot of the screen (the radio's place): her feet above the
    // lowest quarter.
    const c = chase(undefined, body, 0, -0.1, 1);
    expect(onScreen(c.eye, c.dir, v3(body.e, body.n, body.h - 0.13)).y).toBeGreaterThan(-0.5);
    expect(onScreen(c.eye, c.dir, v3(body.e, body.n, body.h + 0.45)).y).toBeLessThan(0.2);
  });
});

describe('the close camera in the town', () => {
  it('File 1: on the table, the sentry and a guard 15 m beyond him in the picture; the camera clear of everything', () => {
    const m = createMission('m1', realTown(), 1);
    const table = m.props.find((p) => p.id === 'table')!.pos;
    const b = m.guards.find((g) => g.id === 'borovsky')!.pos;
    const body = v3(table.e, table.n, table.h + 0.78 + 0.13);
    const yaw = Math.atan2(b.e - body.e, b.n - body.n);
    const cam = chase(m.world, body, yaw, -0.12, 1);
    expect(buried(m.world, cam.eye, 0.2)).toBe(false);
    // The houses at the back of the table lift the boom over them (as they lifted the old one, to 4.6 m over her):
    // it stands about 2 m from her all the same.
    const d = Math.hypot(cam.eye.e - body.e, cam.eye.n - body.n, cam.eye.h - body.h);
    expect(d).toBeGreaterThan(1.2);
    expect(d).toBeLessThan(2.6);
    // His head and his boots, and a man 15 m further along the same line.
    expect(inFrame(onScreen(cam.eye, cam.dir, v3(b.e, b.n, b.h + 1.75)), 0.05)).toBe(true);
    expect(inFrame(onScreen(cam.eye, cam.dir, v3(b.e, b.n, b.h + 0.6)), 0.05)).toBe(true);
    const far = v3(b.e + Math.sin(yaw) * 15, b.n + Math.cos(yaw) * 15, m.world.groundAt(b.e + Math.sin(yaw) * 15, b.n + Math.cos(yaw) * 15) + 1.6);
    expect(inFrame(onScreen(cam.eye, cam.dir, far), 0.05)).toBe(true);
    // Seen from over the houses' shoulder she is foreshortened, but she is twice the size she was from 4.6 m up.
    expect(gullShare(cam, body)).toBeGreaterThan(2 * gullShare(chase(m.world, body, yaw, -0.12, 0), body));
  });

  it('swimming in the Boat Float: the camera low behind her, above the water', () => {
    const m = createMission('m1', realTown(), 1);
    const wl = m.world.waterLevel;
    const body = v3(-300, 395, wl + 0.05);
    const cam = chase(m.world, body, -Math.PI / 2, -0.05, 1);
    expect(cam.eye.h).toBeGreaterThan(wl + 0.25);
    expect(cam.eye.h).toBeLessThan(wl + 1.2);
    expect(gullShare(cam, body)).toBeGreaterThan(0.15);
  });
});
