/**
 * (interiors, O-131) The four rooms' looks are drawing only, and these hold them to it: what was left lying about keeps
 * off the gull's way, the things she comes for and the places people stand; the light is strongest where the file wants
 * her to look; a man's hands do nothing of their own unless he is at his own place; the ferry's deck is never measured.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GuardState, type Guard } from '../../src/gull/game/guard';
import { CEIL, FLOOR, M4_WATER, SPOT } from '../../src/gull/game/m4boat';
import { CIRCLE, HALF_BEAM, HALF_LEN, KULIK, PADDLE_PORT, PADDLE_STBD, TOWER } from '../../src/gull/game/m5ferry';
import { Atlas } from '../../src/gull/view/art4';
import { buildBatteryInside } from '../../src/gull/view/batteryInside';
import { CIRCLE_LAMP, DECK_THINGS, ferryDeck } from '../../src/gull/view/ferryDeck';
import { Mesher } from '../../src/gull/view/props';
import { RoomLight, type Box, type V } from '../../src/gull/view/roomlight';
import { KEEP_CLEAR, ambientBelow, lampsBelow, leaveThings, paintBelow } from '../../src/gull/view/s197Below';
import { drawnAnim, taskOf } from '../../src/gull/view/tasks';

const bright = (l: RoomLight, p: V): number => {
  const o: [number, number, number] = [0, 0, 0];
  l.at(p[0], p[1], p[2], 0, 1, 0, o);
  return 0.3 * o[0] + 0.59 * o[1] + 0.11 * o[2];
};

describe('S-197 below', () => {
  const Y = (h: number) => h - M4_WATER;
  const a = new Atlas(1024, 1024);
  paintBelow(a);
  const small: Box[] = [];
  leaveThings(new Mesher(), a, small);

  it('has a dozen things or more, none in the passage, on the pipes or on what she comes for', () => {
    expect(small.length).toBeGreaterThanOrEqual(12);
    for (const b of small) {
      const where = `at a ${(-b.z0).toFixed(2)}, c ${b.x0.toFixed(2)} to ${b.x1.toFixed(2)}`;
      expect(b.x0 > 0.3 || b.x1 < -0.3 || -b.z0 > 16.5, where).toBe(true);
      expect(b.y1, where).toBeLessThan(Y(CEIL) - 0.5);
      for (const k of KEEP_CLEAR) {
        const da = Math.max(-b.z1 - k.a, k.a + b.z0, 0);
        const dc = Math.max(b.x0 - k.c, k.c - b.x1, 0);
        expect(Math.hypot(da, dc), `${where} by ${k.a}`).toBeGreaterThan(0.12);
      }
    }
  });

  it('is brightest at the wheel, then where Golubev writes', () => {
    const light = new RoomLight({ lamps: lampsBelow(), boxes: [], walls: () => false, ambient: (_x, _y, z) => ambientBelow(-z) });
    const at = (x: { a: number; c: number }, h: number) => bright(light, [x.c, Y(h), -x.a]);
    const wheel = at(SPOT.wheel, FLOOR + 0.98);
    expect(wheel).toBeGreaterThan(1.3 * at(SPOT.log, FLOOR + 0.78));
    for (const [aa, c] of [[-4.6, 0], [-6.5, 0], [-1, 0], [6, 0], [10, 0]] as const) expect(wheel, `passage at ${aa}`).toBeGreaterThan(2.5 * at({ a: aa, c }, FLOOR + 0.02));
  });
});

describe('the ferry’s deck', () => {
  /** Where the file's people stand (m5watch.ts), and the circle. */
  const PEOPLE: readonly (readonly [number, number])[] = [[-1.8, -1.2], [-2.4, -0.6], [1.4, -2], [1.8, 2.2], [-11, 3.2], [-13, -2.6], [KULIK.x, KULIK.c], [12, 1.8], [10.5, 3.6], [CIRCLE.x, CIRCLE.c]];

  it('leaves its things on her, at the sides, clear of the people, the circle and the wheels', () => {
    for (const t of DECK_THINGS) {
      expect(Math.abs(t.x) + t.hx, t.id).toBeLessThan(HALF_LEN - 0.3);
      expect(Math.abs(t.c) + t.hc, t.id).toBeLessThan(HALF_BEAM);
      // The middle of the deck is a road and a line of sight.
      expect(Math.abs(t.c) - t.hc, t.id).toBeGreaterThan(4.1);
      expect(t.h, t.id).toBeLessThan(1.1);
      for (const [x, c] of PEOPLE) {
        const d = Math.hypot(Math.max(Math.abs(t.x - x) - t.hx, 0), Math.max(Math.abs(t.c - c) - t.hc, 0));
        expect(d, `${t.id} by (${x}, ${c})`).toBeGreaterThan(x === CIRCLE.x && c === CIRCLE.c ? CIRCLE.r + 0.1 : 0.5);
      }
      for (const p of [PADDLE_PORT, PADDLE_STBD, TOWER]) expect(t.x + t.hx < p.x0 || t.x - t.hx > p.x1 || t.c + t.hc < p.c0 || t.c - t.hc > p.c1, `${t.id} in a box`).toBe(true);
      for (const o of DECK_THINGS) if (o !== t) expect(Math.abs(o.x - t.x) > o.hx + t.hx || Math.abs(o.c - t.c) > o.hc + t.hc, `${t.id} in ${o.id}`).toBe(true);
    }
  });

  it('is never measured, and lies on her within a hand’s breadth', () => {
    const { mesh, flame } = ferryDeck();
    expect(mesh.userData['solidCount']).toBe(0);
    expect(mesh.userData['farCount']).toBeGreaterThan(300);
    mesh.geometry.computeBoundingBox();
    const b = mesh.geometry.boundingBox!;
    expect(b.min.y).toBeGreaterThan(0);
    expect(Math.max(-b.min.x, b.max.x)).toBeLessThanOrEqual(HALF_BEAM + 0.01);
    expect(Math.max(-b.min.z, b.max.z)).toBeLessThanOrEqual(HALF_LEN);
    expect(mesh.geometry.getAttribute('position').count / 3).toBeLessThan(5000);
    // The lamp hangs by the circle, over a man's head.
    expect(Math.hypot(flame[0] - CIRCLE.c, -flame[2] - CIRCLE.x)).toBeLessThan(CIRCLE.r + 0.1);
    expect(CIRCLE_LAMP.h).toBeGreaterThan(2);
    const m = mesh.material as THREE.MeshStandardMaterial;
    expect(m.roughness).toBeGreaterThan(0.55);
  });
});

describe('the Old Battery', () => {
  it('has its light worked out afterwards, in jobs, and then in full (what lies about is held to the way in passages.test.ts)', () => {
    const b = buildBatteryInside([0, 0]);
    expect(b.room.ready).toBe(false);
    b.room.work();
    expect(b.room.ready).toBe(true);
    const lit = b.room.geometry.getAttribute('aLit');
    let worst = 0;
    for (let i = 0; i < lit.count * 4; i++) worst = Math.max(worst, Number.isFinite(lit.array[i]!) ? lit.array[i]! : 99);
    expect(worst).toBeLessThanOrEqual(2);
  }, 60_000);
});

describe('what the men do with their hands', () => {
  const man = (id: string, routineStep: number, over: Partial<Guard> = {}) => ({ id, routineStep, atStep: true, moving: false, state: GuardState.Routine, anim: 'read', ...over }) as Guard;

  it('is a task only at his own place, standing, in the ordinary way', () => {
    expect(taskOf('m4', man('golubev', 0))).toBe('dial');
    expect(taskOf('m5', man('osipov', 0))).toBe('behind');
    for (const over of [{ moving: true }, { atStep: false }, { state: GuardState.Alert }]) expect(taskOf('m4', man('golubev', 0, over as Partial<Guard>))).toBeUndefined();
    // Nobody of the same name in another file.
    expect(taskOf('m5', man('krull', 0))).toBeUndefined();
    expect(taskOf('m1', man('golubev', 0))).toBeUndefined();
  });

  it('changes the drawn pose only where the Colonel’s tea is poured', () => {
    expect(drawnAnim('m6', man('orderly', 2, { anim: 'idle' }))).toBe('pour');
    expect(drawnAnim('m6', man('orderly', 1, { anim: 'idle' }))).toBe('idle');
    expect(drawnAnim('m4', man('orderly', 2, { anim: 'idle' }))).toBe('idle');
  });
});
