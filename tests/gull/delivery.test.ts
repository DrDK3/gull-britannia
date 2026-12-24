/**
 * (V-1, the fifth review) A delivery lands. The literal stranger held {land} at File 3's nest and at Mrs Wimbush with the
 * item in its beak, came down on the perch beside them (2 to 8 m off; 3 m off), and never handed it over. Now: {land}
 * near where the order wants the item comes down there; on its feet within HAND_OVER_M on the same level the gull
 * hands it over; beside it the prompt says the one thing to do; and nothing is delivered that the player does not let
 * go of. The stranger's whole files are in strangerFinishes.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { Coach } from '../../src/gull/game/coach';
import { Mode, NO_CONTROLS, type GullControls } from '../../src/gull/game/gull';
import type { Item } from '../../src/gull/game/items';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4boat';
import { Mission4 } from '../../src/gull/game/m4';
import { DELIVERY_REACH, HAND_OVER_M, type Mission } from '../../src/gull/game/mission';
import { v3, type V3 } from '../../src/gull/game/world';
import { realTown } from './realtown';

const DT = 1 / 60;

function step(m: Mission, n: number, c: Partial<GullControls> = {}): void {
  for (let i = 0; i < n; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c });
    m.takeEvents();
  }
}

/** The item in the beak as a grab would put it there, with the file's own consequences (the next order). */
function give(m: Mission, it: Item): void {
  it.locked = false;
  it.hold();
  m.beak = it;
  (m as unknown as { onItemGrabbed(i: Item): void }).onItemGrabbed(it);
}

/** Put the gull in the air at `from`, looking at `at`. */
function airborneAt(m: Mission, from: V3, at: V3): void {
  const g = m.gull;
  const yaw = Math.atan2(at.e - from.e, at.n - from.n);
  const flat = Math.hypot(at.e - from.e, at.n - from.n);
  g.spawn(from, yaw, Math.atan2(at.h - from.h, flat));
  g.setMode(Mode.Air);
  g.launched = true;
  g.airSpeed = 9;
  g.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 };
  g.vel = { e: g.flyDir.e * 9, n: g.flyDir.n * 9, h: 0 };
}

function file3(): Mission3 {
  const m = new Mission3(realTown(M3_WATER), 7).init();
  m.start();
  m.skipTutorial();
  m.lessonsSkipped = true;
  m.counted = true; // (play10) looked through already, under the wall
  give(m, m.tin);
  return m;
}

function file4(): Mission4 {
  const m = new Mission4(realTown(M4_WATER), 7).init();
  m.start();
  m.lessonsSkipped = true;
  give(m, m.wheel);
  return m;
}

describe('a delivery lands (V-1)', () => {
  it('File 3: {land} 9 m from the nest, looking at its marker, comes down at the nest, and {interact} hands the tin over', () => {
    const m = file3();
    expect(m.objectiveState('home')).toBe('active');
    expect(m.wantedDrop()).toBe(m.home);
    const nest = m.home.pos;
    // From the Boat Float's side, a little above the roofs, as the stranger came in.
    airborneAt(m, v3(nest.e + 3, nest.n + 8, nest.h + 4), nest);
    let down = false;
    for (let i = 0; i < 4 * 60 && !down; i++) {
      step(m, 1, { land: true });
      down = m.gull.mode === Mode.Ground;
    }
    expect(down).toBe(true);
    expect(Math.hypot(m.gull.pos.e - nest.e, m.gull.pos.n - nest.n)).toBeLessThan(1);
    expect(m.dropInRange(m.tin)).toBe(m.home);
    expect(new Coach(m).prompt()?.text).toBe('{interact} Deliver: the nest');
    m.interact();
    step(m, 1);
    expect(m.delivered).toBe(true);
  });

  it('File 4: {land} 9 m from Mrs Wimbush, looking at her marker, comes down beside her, and the wheel is handed over', () => {
    const m = file4();
    expect(m.wantedDrop()).toBe(m.roof);
    const at = m.roof.pos;
    airborneAt(m, v3(at.e + 8, at.n - 3, at.h + 3), at);
    let down = false;
    for (let i = 0; i < 4 * 60 && !down; i++) {
      step(m, 1, { land: true });
      down = m.gull.mode === Mode.Ground;
    }
    expect(down).toBe(true);
    expect(m.dropInRange(m.wheel)).toBe(m.roof);
    m.interact();
    step(m, 1);
    expect(m.delivered).toBe(true);
  });

  it('on its feet within HAND_OVER_M of the nest, on the same level, the gull hands over; further off, the prompt says walk', () => {
    const m = file3();
    const nest = m.home.pos;
    const w = m.world;
    // Along the roof from the nest, at the gull's feet height there.
    const standAt = (d: number) => {
      for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.8, 2.4, -0.8, -2.4]) {
        const e = nest.e + Math.sin(yaw) * d;
        const n = nest.n + Math.cos(yaw) * d;
        const h = w.footAt(e, n);
        if (Math.abs(h - (nest.h - 0.05)) < 0.3) return v3(e, n, h);
      }
      return undefined;
    };
    const near = standAt(HAND_OVER_M - 0.4)!;
    expect(near, 'a spot on the nest’s own roof, 2.6 m off').toBeDefined();
    // Further than the nest's own radius, so only the new rule takes it.
    expect(Math.hypot(near.e - nest.e, near.n - nest.n)).toBeGreaterThan(m.home.radius);
    m.gull.spawn(v3(near.e, near.n, near.h + 0.35), 0);
    step(m, 2);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.dropInRange(m.tin)).toBe(m.home);

    const far = standAt(HAND_OVER_M + 2);
    if (far) {
      m.gull.spawn(v3(far.e, far.n, far.h + 0.35), 0);
      step(m, 2);
      expect(m.dropInRange(m.tin)).toBeUndefined();
      expect(new Coach(m).prompt()?.text).toBe('Hold {forward} to walk to the nest, then {interact}.');
      // A press here does not put the tin down on the roof.
      m.interact();
      step(m, 1);
      expect(m.beak).toBe(m.tin);
    }
  });

  it('in the air the prompt says where the tin goes and how to come down, never "set down"', () => {
    const m = file3();
    const nest = m.home.pos;
    airborneAt(m, v3(nest.e + 30, nest.n + 40, nest.h + 12), nest);
    step(m, 2);
    const text = new Coach(m).prompt()?.text ?? '';
    // (walkout) The way home's plan speaks first in File 3 (D108): it names the nest, or the bank's
    // roof while the glass is on the way, and always how to come down.
    expect(text).toMatch(/nest|bank’s roof/);
    expect(text).toMatch(/Hold \{land\} at the marker\.$/);
    expect(text).not.toMatch(/set down|\{interact\}/i);
  });

  it('flying over the nest with the tin delivers nothing: the player still has to let go', () => {
    const m = file3();
    const nest = m.home.pos;
    airborneAt(m, v3(nest.e - 12, nest.n, nest.h + 2.5), v3(nest.e + 12, nest.n, nest.h + 2.5));
    for (let i = 0; i < 4 * 60; i++) step(m, 1, { forward: true });
    expect(m.delivered).toBe(false);
    expect(m.beak).toBe(m.tin);
  });

  it('the landing assist keeps its old choice when the view is on another perch, not the marker', () => {
    const m = file3();
    const nest = m.home.pos;
    // Looking away from the nest, out over the Boat Float, 8 m off: no pull to the nest behind the gull.
    const from = v3(nest.e + 2, nest.n + 8, nest.h + 3);
    airborneAt(m, from, v3(from.e, from.n + 30, from.h - 6));
    const p = m.findPerch(m.gull.pos, m.gull.lookDir(), 18, 42);
    expect(p?.id).not.toBe('nest');
    expect(DELIVERY_REACH).toBe(10);
  });
});
