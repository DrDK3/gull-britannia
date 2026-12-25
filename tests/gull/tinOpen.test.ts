/**
 * (O-100) File 3's tin, open on the ledge: while the gull goes through it the tin lies open on the stone with what has
 * come out of it beside it, a layer more at each press, and is shut and in the bill again at the end. The tenth
 * review's round left the papers "in the words". Where it is put down is the game's (`Mission3.tinOpen`): on the open
 * part of the step, clear of the wall, the wrack and the gull.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { M3, M3_FIRST, M3_WATER, Mission3, TIN_CLEAR_M, TIN_SPOTS } from '../../src/gull/game/m3';
import { v3 } from '../../src/gull/game/world';
import { buildOpenTin, showOpenTin } from '../../src/gull/view/items';
import { PropShop } from '../../src/gull/view/props';
import { realTown } from './realtown';

const DT = 1 / 60;

function onTheLedge(de = 0, dn = 0) {
  const m = new Mission3(realTown(M3_WATER), 7, 1).init();
  m.start();
  m.skipTutorial();
  const step = (s: number) => {
    for (let i = 0; i < s * 60; i++) m.step(DT, NO_CONTROLS);
  };
  step(0.1);
  m.tin.locked = false;
  m.tin.hold();
  m.beak = m.tin;
  (m as unknown as { onItemGrabbed(i: unknown): void }).onItemGrabbed(m.tin);
  const p = m.perches.find((x) => x.id === 'wall')!;
  m.gull.spawn(v3(p.pos.e + de, p.pos.n + dn, p.pos.h + 0.31), 0);
  m.gull.mode = Mode.Ground;
  m.borovsky.offDuty = true;
  step(0.2);
  return { m, step, top: p.pos.h };
}

/** The open tin and its papers reach this far from where it is put down (m): along the step, and towards the river and the wall. */
const REACH = { along: 0.25, river: 0.14, wall: 0.08 };

describe('File 3: the tin open on the ledge (O-100)', () => {
  it('is shut until the first press, shows a layer more at each, and is shut again at the last', () => {
    const { m, step } = onTheLedge();
    expect(m.tinOpen()).toBeUndefined();
    for (let k = 1; k <= M3_FIRST.layers; k++) {
      m.interact();
      expect(m.tinOpen()?.layers).toBe(k);
      step(M3_FIRST.layerS + 0.1);
      expect(m.tinOpen()?.layers, 'still out while the next press is waited for').toBe(k);
    }
    m.interact();
    expect(m.counted).toBe(true);
    expect(m.tinOpen()).toBeUndefined();
  });

  it('lies on the open stone of the step: off the quay, off the wrack’s side of the perch, and clear of the gull', () => {
    for (const [de, dn] of [[0, 0], [TIN_SPOTS[0]!.e, TIN_SPOTS[0]!.n], [0.2, -0.3], [-0.1, 0.4]] as const) {
      const { m, top } = onTheLedge(de, dn);
      m.interact();
      const o = m.tinOpen()!;
      expect(o, `open with the gull at ${de}, ${dn}`).toBeDefined();
      expect(o.pos.h).toBeCloseTo(top, 6);
      // Its front is to the river (east), so it lies along the step (north and south).
      expect(Math.sin(o.yaw)).toBeCloseTo(-1, 6);
      // The step's top is 2.3 m by 2.2 m about a point 0.6 m west of the perch; the quay's wall stands over its west part.
      const [ce, cn] = [M3.ledge.e - 0.6, M3.ledge.n];
      expect(Math.abs(o.pos.n - cn) + REACH.along, 'along the step').toBeLessThan(1.1);
      expect(o.pos.e + REACH.river, 'the river edge').toBeLessThan(ce + 1.15);
      for (const s of [-1, 0, 1]) {
        expect(m.world.footAt(o.pos.e - REACH.wall, o.pos.n + s * REACH.along), 'not under the quay').toBeLessThan(top);
      }
      expect(Math.hypot(o.pos.e - m.gull.pos.e, o.pos.n - m.gull.pos.n), 'not under the gull').toBeGreaterThan(TIN_CLEAR_M - 0.05);
    }
  });

  it('is not open in the air, and is open again with the same layers when the gull comes back down', () => {
    const { m, step } = onTheLedge();
    m.interact();
    step(M3_FIRST.layerS + 0.1);
    m.interact();
    expect(m.tinOpen()?.layers).toBe(2);
    const was = { ...m.gull.pos };
    m.gull.spawn(v3(was.e + 6, was.n, was.h + 6), 0);
    m.gull.mode = Mode.Air;
    expect(m.tinOpen()).toBeUndefined();
    m.gull.spawn(v3(was.e, was.n, was.h), 0);
    m.gull.mode = Mode.Ground;
    expect(m.tinOpen()?.layers).toBe(2);
  });

  it('is drawn standing on the stone, within its reach, with as much out as has been looked at', () => {
    const g = buildOpenTin(new PropShop([]));
    const names = g.children.map((c) => c.name).sort();
    expect(names).toEqual(['in1', 'in2', 'out1', 'out2', 'out3', 'tin']);
    expect(g.visible).toBe(false);
    const shown = (n: number) => {
      showOpenTin(g, n);
      return g.children.filter((c) => c.visible).map((c) => c.name).sort();
    };
    expect(shown(1)).toEqual(['in1', 'out1', 'tin']);
    expect(shown(2)).toEqual(['in2', 'out1', 'out2', 'tin']);
    expect(shown(3)).toEqual(['out1', 'out2', 'out3', 'tin']);
    expect(shown(0)).toEqual([]);
    expect(g.visible).toBe(false);
    showOpenTin(g, 3);
    const box = new THREE.Box3().setFromObject(g);
    // The frame is the tin's: x along it, +z its front. On the ledge +z is the river and x runs along the step.
    expect(box.min.y).toBeGreaterThan(-0.0005);
    expect(box.max.y, 'the lid stands back, about 7 cm up').toBeGreaterThan(0.06);
    expect(box.max.y).toBeLessThan(0.1);
    expect(Math.max(-box.min.x, box.max.x)).toBeLessThan(REACH.along);
    expect(box.max.z).toBeLessThan(REACH.river);
    expect(-box.min.z).toBeLessThan(REACH.wall);
    // The lid's inside faces the front: the open tin's back is no further back than the hinge and the lid's lean.
    const tin = new THREE.Box3().setFromObject(g.getObjectByName('tin')!);
    expect(tin.max.z).toBeCloseTo(0.0375, 2);
    let tris = 0;
    g.traverse((o) => {
      const geo = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
      if (geo) tris += (geo.index ? geo.index.count : geo.getAttribute('position').count) / 3;
    });
    expect(tris).toBeLessThan(3500);
  });
});
