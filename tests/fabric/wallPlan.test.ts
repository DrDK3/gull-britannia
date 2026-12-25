import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { baysFor } from '../../src/render/fabric/bays';
import { FLAG } from '../../src/render/fabric/facade';
import { LARDER, NO_PLAN, PEAK, RISE_STEP, SASH, extraOpenings, packPlan, planWall, unpackPlan, type WallFacts } from '../../src/render/fabric/wallPlan';
import { STOREY } from '../../src/render/fabric/streetFit';
import { buildTown } from './facadeAudit';

/** Gull Britannia: (houses) what an ordinary wall has besides its sashes (src/render/fabric/wallPlan.ts). */
const wall = (o: Partial<WallFacts>): WallFacts => ({ key: 1, runLen: 9, zTop: 2 * STOREY, street: false, gable: false, close: false, rise: 0, stack: false, ground: () => 0, doors: () => false, ...o });
const many = (o: Partial<WallFacts>) => Array.from({ length: 400 }, (_, key) => planWall(wall({ ...o, key })));

describe('a wall’s plan', () => {
  it('comes back from its one number, which a varying carries exactly', () => {
    for (const p of [...many({ runLen: 30 }), ...many({ gable: true, rise: 3, stack: true }), ...many({ gable: true, rise: 3 })]) {
      const code = packPlan(p);
      expect(code).toBeLessThan(2 ** 18 - 1);
      expect(unpackPlan(code, p.gable)).toEqual({ ...p, rise: Math.round(p.rise / RISE_STEP) * RISE_STEP });
    }
  });

  it('gives a wall a metre from its neighbour nothing new to look out of', () => {
    for (const p of many({ close: true })) expect([p.landing, p.larder, p.soil, p.peak]).toEqual([-1, 0, 0, 0]);
    for (const p of many({ close: true, gable: true, rise: 4 })) expect(p.peak).toBe(0);
  });

  it('puts no larder’s light in a door or a sash, and none under the ground', () => {
    const { w } = baysFor(9);
    const got = many({ doors: (k) => k === 0 });
    expect(got.some((p) => p.larder > 0)).toBe(true);
    expect(got.every((p) => p.landing !== 0)).toBe(true);
    // (A sash is at most 1.2 m wide, a door with its frame 1.02 m.)
    expect(w / 2 - 0.62 - LARDER.half).toBeGreaterThan(0.2);
    expect(many({ ground: () => 1.5 }).every((p) => p.larder === 0)).toBe(true);
  });

  it('lifts the ground floor’s sills only where the ground takes its windows', () => {
    expect(planWall(wall({})).raise).toBe(0);
    const p = planWall(wall({ ground: () => SASH.sill * STOREY - 0.1 }));
    expect(p.raise).toBeGreaterThan(0);
    expect(planWall(wall({ ground: () => 3 })).raise).toBe(0);
  });

  it('keeps the peak’s light under its verge', () => {
    for (const p of [...many({ gable: true, rise: 2.4 }), ...many({ gable: true, rise: 3.5, stack: true })]) {
      for (const o of extraOpenings(p, 9, 2 * STOREY, () => 0)) {
        const far = Math.max(Math.abs(o.a - 4.5), Math.abs(o.b - 4.5));
        expect(o.head).toBeLessThan(2 * STOREY + p.rise * (1 - far / 4.5));
      }
    }
    expect(PEAK.off - PEAK.half).toBeGreaterThan(0.66);
  });
});

describe('the plans on the real town', () => {
  const seen = new Map<string, { plan: ReturnType<typeof unpackPlan>; len: number; zTop: number }>();
  buildTown().fixed.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.name !== 'buildings') return;
    const pos = m.geometry.getAttribute('position');
    const nor = m.geometry.getAttribute('normal');
    const face = m.geometry.getAttribute('aFace');
    const wallA = m.geometry.getAttribute('aWall');
    for (let i = 0; i < pos.count; i++) {
      const code = face.getW(i);
      if (wallA.getZ(i) <= 0 || code > -0.5) continue;
      const u = wallA.getX(i);
      const start = [pos.getX(i) - nor.getZ(i) * u, pos.getZ(i) + nor.getX(i) * u].map((x) => x.toFixed(1)).join();
      const gable = Math.floor(face.getY(i) / FLAG.gable) % 2 === 1;
      seen.set(`${start},${nor.getX(i).toFixed(2)}`, { plan: unpackPlan(-code - 1, gable), len: face.getZ(i), zTop: wallA.getZ(i) });
    }
  });

  it('gives the town’s sides and backs their stairs, larders and pipes', () => {
    const all = [...seen.values()];
    const count = (f: (p: typeof NO_PLAN) => boolean) => all.filter((x) => f(x.plan)).length;
    const got = { walls: all.length, raised: count((p) => p.raise > 0), landing: count((p) => p.landing >= 0), larder: count((p) => p.larder > 0), soil: count((p) => p.soil > 0), pipes: count((p) => p.pipe > 0), peak: count((p) => p.peak > 0), breast: count((p) => p.breast) };
    console.log('wall plans', JSON.stringify(got));
    for (const n of [got.raised, got.landing, got.larder, got.soil, got.pipes, got.peak, got.breast]) expect(n).toBeGreaterThan(50);
  });

  it('names no bay its wall has not got', () => {
    for (const { plan: p, len } of seen.values()) {
      const { n } = baysFor(len);
      expect(p.landing).toBeLessThan(n);
      expect(p.larder).toBeLessThan(Math.max(n, 1));
      expect(p.soil).toBeLessThan(Math.max(n, 1));
    }
  });
});
