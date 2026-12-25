/**
 * (O-100) File 3's tin, open on the ledge: while the gull goes through it the tin lies open on the stone with what has
 * come out of it beside it, a layer more at each press, and is shut and in the bill again at the end. The tenth
 * review's round left the papers "in the words". Where it is put down is the game's (`Mission3.tinOpen`): on the open
 * part of the step, clear of the wall and the wrack, and where the player's view has it whichever way the gull faces.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { M3, M3_FIRST, M3_WATER, Mission3, TIN_SPOTS, TIN_VIEW } from '../../src/gull/game/m3';
import { v3, wrapAngle } from '../../src/gull/game/world';
import { buildOpenTin, showOpenTin } from '../../src/gull/view/items';
import { LEDGE_WRACK, PropShop } from '../../src/gull/view/props';
import { realTown } from './realtown';

const DT = 1 / 60;

function onTheLedge(de = 0, dn = 0, yaw = 0) {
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
  m.gull.spawn(v3(p.pos.e + de, p.pos.n + dn, p.pos.h + 0.31), yaw);
  m.gull.mode = Mode.Ground;
  m.borovsky.offDuty = true;
  step(0.2);
  return { m, step, top: p.pos.h };
}

/** What is drawn, piece by piece, as it lies on the ledge: metres north and east of where the tin is put down. */
function footprint(): Array<{ name: string; n: [number, number]; e: [number, number] }> {
  const g = buildOpenTin(new PropShop([]));
  showOpenTin(g, M3_FIRST.layers);
  // The tin's frame is x along it and +z its front; on the ledge its front is to the river, so x is north and z east.
  return g.children.map((c) => {
    const b = new THREE.Box3().setFromObject(c);
    return { name: c.name, n: [b.min.x, b.max.x], e: [b.min.z, b.max.z] };
  });
}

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

  it('every place it may lie is on the open stone of the step, off the quay and off the wrack', () => {
    const { m, top } = onTheLedge();
    const parts = footprint();
    // The step's top is 2.3 m by 2.2 m about a point 0.6 m west of the perch; the quay's wall stands over its west part.
    const [ce, cn] = [M3.ledge.e - 0.6, M3.ledge.n];
    for (const s of TIN_SPOTS) {
      for (const p of parts) {
        const e = [M3.ledge.e + s.e + p.e[0], M3.ledge.e + s.e + p.e[1]] as const;
        const n = [M3.ledge.n + s.n + p.n[0], M3.ledge.n + s.n + p.n[1]] as const;
        const at = `${p.name} at ${s.e}, ${s.n}`;
        expect(Math.max(Math.abs(n[0] - cn), Math.abs(n[1] - cn)), `${at}: along the step`).toBeLessThan(1.1);
        expect(e[1], `${at}: the river edge`).toBeLessThan(ce + 1.15);
        for (const y of n) expect(m.world.footAt(e[0], y), `${at}: not under the quay`).toBeLessThan(top);
        // The wrack lies in the ledge's own frame: x east and z south of its middle.
        for (const [, w, d, x, z] of LEDGE_WRACK) {
          const clear = e[0] > ce + x + w / 2 || e[1] < ce + x - w / 2 || n[0] > cn - z + d / 2 || n[1] < cn - z - d / 2;
          expect(clear, `${at}: on the wrack at ${x}, ${z}`).toBe(true);
        }
      }
    }
  });

  it('lies where the player’s view has it, whichever way the gull faces: not under her, nor close before her', () => {
    for (let k = 0; k < 16; k++) {
      const yaw = (k / 16) * 2 * Math.PI - Math.PI;
      for (const [de, dn] of [[0, 0], [0.15, -0.3], [-0.05, -0.46], [0.2, 0.4]] as const) {
        const { m } = onTheLedge(de, dn, yaw);
        m.interact();
        const o = m.tinOpen()!;
        const at = `facing ${yaw.toFixed(2)} at ${de}, ${dn}`;
        expect(o, at).toBeDefined();
        expect(TIN_SPOTS.some((s) => Math.abs(M3.ledge.e + s.e - o.pos.e) + Math.abs(M3.ledge.n + s.n - o.pos.n) < 1e-9), at).toBe(true);
        // Its front is to the river (east), so it lies along the step.
        expect(Math.sin(o.yaw)).toBeCloseTo(-1, 6);
        const [e, n] = [o.pos.e - m.gull.pos.e, o.pos.n - m.gull.pos.n];
        const d = Math.hypot(e, n);
        expect(d, `${at}: not under the gull`).toBeGreaterThan(TIN_VIEW.under);
        // {land} puts her on the perch, and from there one place or another is always in view. Walked off it into the
        // middle of the bare stone she may have none, and the tin lies at the furthest.
        if (de !== 0 || dn !== 0) continue;
        expect(d, `${at}: clear of her`).toBeGreaterThanOrEqual(TIN_VIEW.clear);
        const ahead = Math.abs(wrapAngle(Math.atan2(e, n) - m.gull.yaw)) < TIN_VIEW.hidden;
        expect(ahead && d < TIN_VIEW.ahead, `${at}: hidden before her`).toBe(false);
      }
    }
  });

  it('stays where it was put down while she turns, and is moved only from under her feet', () => {
    const { m, step } = onTheLedge(0, 0, 0);
    m.interact();
    const was = { ...m.tinOpen()!.pos };
    m.gull.yaw = Math.PI;
    step(0.5);
    expect(m.tinOpen()!.pos, 'she has turned to face it').toEqual(was);
    m.gull.spawn(v3(was.e + 0.05, was.n, m.gull.pos.h), Math.PI);
    m.gull.mode = Mode.Ground;
    step(0.2);
    const now = m.tinOpen()!.pos;
    expect(Math.hypot(now.e - was.e, now.n - was.n), 'she walked onto it: it is moved').toBeGreaterThan(0.3);
    expect(Math.hypot(now.e - m.gull.pos.e, now.n - m.gull.pos.n), 'and is not under her').toBeGreaterThan(TIN_VIEW.under);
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

  it('is drawn standing on the stone, with as much out as has been looked at', () => {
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
    expect(box.min.y).toBeGreaterThan(-0.0005);
    expect(box.max.y, 'the lid stands back, about 7 cm up').toBeGreaterThan(0.06);
    expect(box.max.y).toBeLessThan(0.1);
    expect(Math.max(-box.min.x, box.max.x), 'along the step').toBeLessThan(0.25);
    // The body stands where the shut tin's does, and the lid leans back from its hinge.
    const tin = new THREE.Box3().setFromObject(g.getObjectByName('tin')!);
    expect(tin.max.z).toBeCloseTo(0.0375, 2);
    expect(tin.min.z).toBeLessThan(-0.05);
    let tris = 0;
    g.traverse((o) => {
      const geo = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
      if (geo) tris += (geo.index ? geo.index.count : geo.getAttribute('position').count) / 3;
    });
    expect(tris).toBeLessThan(3500);
  });
});
