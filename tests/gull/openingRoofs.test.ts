import { chaseBoom, groundAim } from '../../src/gull/view/chaseCam';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LANDED_LOOK, Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import type { Mission1 } from '../../src/gull/game/m1';
import { createMission } from '../../src/gull/game/operations';
import { v3 } from '../../src/gull/game/world';
import { FLAT, LEAD_MOST, ROOF, ROOF_GLSL, ROOF_PARS_GLSL } from '../../src/render/fabric/roofs';
import { LEAD_FLAT, leadFlatGlsl } from '../../src/render/fabric/leadFlat';
import { copingColour, DRESS, DRESS_GLSL, DRESS_PARS, leadFlatColour, packFlat } from '../../src/render/landmarks67/surfaces';
import { buildTown } from '../fabric/facadeAudit';
import { realTown } from './realtown';

/**
 * Gull Britannia: (leads) the roofs the files open on and the first a gull lands on are drawn by a rule that knows what they are
 * covered with, and a landing ends with the town in view and not the roof (src/render/fabric/leadFlat.ts, Gull.faceSubject).
 */

const FLATS = ['m1', 'm2', 'm3', 'm4', 'm6'] as const;

/** The highest level face under a point, at most 0.6 m under h: its mesh's name and its aFace there. */
function under(root: THREE.Object3D, e: number, n: number, h: number): { mesh: string; face: number[]; at: number[] } | undefined {
  let best: { mesh: string; face: number[]; at: number[]; y: number } | undefined;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return;
    const p = mesh.geometry.getAttribute('position');
    const f = mesh.geometry.getAttribute('aFace');
    if (!p || !f || mesh.geometry.index) return;
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i + 2 < p.count; i += 3) {
      a.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
      if (Math.abs(a.x - e) > 80 || Math.abs(a.z + n) > 80) continue;
      b.fromBufferAttribute(p, i + 1).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(p, i + 2).applyMatrix4(mesh.matrixWorld);
      const d = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
      if (Math.abs(d) < 1e-6) continue;
      const s = ((e - a.x) * (c.z - a.z) - (c.x - a.x) * (-n - a.z)) / d;
      const t = ((b.x - a.x) * (-n - a.z) - (e - a.x) * (b.z - a.z)) / d;
      if (s < 0 || t < 0 || s + t > 1) continue;
      const y = a.y + s * (b.y - a.y) + t * (c.y - a.y);
      if (y > h + 0.1 || y < h - 0.6 || (best && y <= best.y)) continue;
      const g = mesh.geometry.getAttribute('aGround');
      best = { mesh: mesh.name, y, face: Array.from({ length: f.itemSize }, (_, k) => f.getComponent(i, k)), at: g ? [g.getX(i), g.getY(i), g.getZ(i)] : [] };
    }
  });
  return best;
}

describe('the roofs the files open on', () => {
  it('are each drawn as what they are covered with', () => {
    const town = buildTown();
    const seen: string[] = [];
    for (const id of FLATS) {
      const m = createMission(id, realTown(), 1);
      const p = m.gull.pos;
      const u = under(town.fixed, p.e, p.n, p.h);
      expect(u, `${id}: something under the gull`).toBeDefined();
      const flat = u!.face.length === 4 && u!.face[0] === ROOF.flat && Object.values(FLAT).includes(u!.face[1] as never) && u!.at[0]! > 1 && u!.at[1]! > 1 && u!.at[2] === 0;
      seen.push(`${id} ${u!.mesh} ${u!.face.join()}`);
      expect(flat || u!.face[0] === DRESS.leadFlat, seen.at(-1)).toBe(true);
    }
    // File 1's first landing is on the station's lead.
    const s = createMission('m1', realTown(), 1).perches.find((q) => q.id === 'station')!.pos;
    expect(under(town.fixed, s.e, s.n, s.h)!.face[0]).toBe(DRESS.leadFlat);
  });

  it('give their shaders whole and finite numbers', () => {
    for (const x of [...Object.values(LEAD_FLAT), LEAD_MOST]) expect(Number.isFinite(x) && x > 0).toBe(true);
    for (const s of [leadFlatGlsl('h', 'n'), ROOF_GLSL, ROOF_PARS_GLSL, DRESS_PARS, DRESS_GLSL]) {
      expect(s).not.toMatch(/NaN|undefined|Infinity|\bnull\b/);
      // GLSL ES 3 keeps these words for itself, and a shader with one draws nothing.
      expect(s).not.toMatch(/\b(?:float|vec[234]|int|bool)\s+(?:patch|sample|filter|input|output|common|active|half|cast|flat|partition)\b/);
    }
  });

  it('carry a flat’s place and size as the shader takes them apart', () => {
    for (const [long, wide] of [[14.35, 2.9], [3.5, 1.8], [25.55, 25.55]] as const) {
      const g = new THREE.BoxGeometry(wide, 0.05, long);
      const at = leadFlatColour(g.getAttribute('position'), g.index);
      const c = Array.from({ length: g.index!.count }, (_, i) => at(i));
      expect([Math.max(...c.map((q) => q[0])), Math.max(...c.map((q) => q[1])), Math.min(...c.flat())]).toEqual([expect.closeTo(long, 4), expect.closeTo(wide, 4), 0]);
      const z = c[0]![2];
      expect(z).toBe(packFlat(long, wide));
      expect(Math.fround(z)).toBe(z);
      expect(Math.abs(Math.floor(z / 512) / 20 - long)).toBeLessThan(0.03);
      expect(Math.abs((z % 512) / 20 - wide)).toBeLessThan(0.03);
    }
    const box = new THREE.BoxGeometry(0.35, 0.45, 9);
    const at = copingColour(box.getAttribute('position'), box.index);
    expect(Math.max(...Array.from({ length: box.index!.count }, (_, i) => at(i)[0]))).toBeCloseTo(9);
  });
});

describe('the first second after a landing (Gull.faceSubject)', () => {
  /** In to a perch with the view on it, as a landing is made; the pitch and bearing when the feet come down. */
  const landOn = (id: string, perch: string, from: readonly [number, number] = [6, 6]) => {
    const m = createMission(id, realTown(), 1);
    m.start();
    const g = m.gull;
    const p = m.perches.find((q) => q.id === perch)!;
    g.spawn(v3(p.pos.e + from[0], p.pos.n + from[1], p.pos.h + 6), Math.atan2(-from[0], -from[1]), -0.75);
    g.setMode(Mode.Air);
    expect(g.startSnap(p)).toBe(true);
    let first: number | undefined;
    let n = 0;
    let aimed = true;
    while (g.mode !== Mode.Ground && n++ < 300) {
      m.step(1 / 60, NO_CONTROLS);
      if (g.mode === Mode.Snap && g.pitch !== -0.75) aimed = false;
      if (first === undefined && g.turningTo) first = n;
    }
    expect(g.mode).toBe(Mode.Ground);
    return { m, g, aimed, lead: first === undefined ? undefined : (n - first) / 60 };
  };

  it('File 1’s station: the view sets out for the river before her feet are down; she turns once', () => {
    const { m, g, lead } = landOn('m1', 'station');
    expect(g.faced).toBe(1);
    expect(lead).toBeGreaterThan(0.3);
    expect(lead).toBeLessThanOrEqual(LANDED_LOOK.lead + 0.05);
    expect(g.pitch).toBeGreaterThan(-0.2);
    for (let i = 0; i < 120; i++) m.step(1 / 60, NO_CONTROLS);
    expect(g.faced).toBe(1);
  });

  it('straight in from the nest or come round after going over it, the station’s landing ends on the same view', () => {
    // From the south (the nest), from the north (over it and back), and from either side.
    const ends = ([[0, -9], [0, 9], [9, 0], [-9, 0], [3, 8]] as const).map((from) => landOn('m1', 'station', from));
    for (const { g, lead, aimed } of ends) {
      expect(aimed).toBe(true);
      expect(g.faced).toBe(1);
      expect(lead).toBeGreaterThan(0.3);
      expect(g.pitch).toBeGreaterThan(-0.2);
      expect(Math.abs(Math.atan2(Math.sin(g.yaw - ends[0]!.g.yaw), Math.cos(g.yaw - ends[0]!.g.yaw)))).toBeLessThan(0.05);
    }
  });

  it('a perch with no subject lifts the look off the roof, on its own bearing', () => {
    const { g, aimed } = landOn('m1', 'church');
    // Until then the aim is the player's: nothing of the turn is in the game's own look.
    expect(aimed).toBe(true);
    expect(g.pitch).toBeCloseTo(LANDED_LOOK.to, 6);
    expect(g.yaw).toBeCloseTo(Math.atan2(-6, -6), 6);
    expect(g.faced).toBe(1);
  });

  it('the player’s own look, once the feet are down, is the player’s', () => {
    const { m, g } = landOn('m1', 'church');
    g.look(0, -0.6);
    expect(g.pitch).toBeCloseTo(LANDED_LOOK.to - 0.6, 6);
    const was = g.pitch;
    for (let i = 0; i < 90; i++) m.step(1 / 60, NO_CONTROLS);
    expect(g.pitch).toBeCloseTo(was, 6);
  });

  it('not with something in the beak, nor with what the order is about close by', () => {
    const m = createMission('m1', realTown(), 1) as Mission1;
    m.start();
    m.skipTutorial();
    const at = m.perches.find((q) => q.id === 'church')!.pos;
    expect(m.liftsLook(at)).toBe(true);
    const target = m.currentTarget()!;
    expect(m.liftsLook(target)).toBe(false);
    m.beak = m.items[0];
    expect(m.beak && m.liftsLook(at)).toBe(false);
  });
});

describe('a closer look, on her feet', () => {
  // The lens is 30 degrees; y is 1 at the top of the picture. What she looks at, 60 m off, from the camera's own place and aim.
  const lookedAt = (ground: number): number => {
    const b = chaseBoom(5, 1, true, 0);
    const a = groundAim(8, ground);
    const down = Math.atan2(b.up + a.drop, b.dist + a.ahead);
    const to = Math.atan2(-b.up, b.dist + 60);
    return Math.tan(down + to) / Math.tan((15 * Math.PI) / 180);
  };
  it('has what she looks at in the picture, over the plates', () => {
    expect(lookedAt(0)).toBeGreaterThan(0);
    expect(lookedAt(0)).toBeLessThan(0.4);
    // The resting view's aim, at her feet, has it at the top edge, before any tip for the plates.
    expect(lookedAt(1)).toBeGreaterThan(0.7);
  });
});
