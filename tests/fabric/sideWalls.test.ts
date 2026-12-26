import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FINISH } from '../../src/render/fabric/facade';
import { CLEAR, LEAST_RUN, MOST, PART_M, PLACES, REACH_M, SIDE, onWall, packSides, planSides, sideBox, unpackSides, type Before, type BlankWall, type SideOpening } from '../../src/render/fabric/sideWalls';
import { ROOF_SLOGAN } from '../../src/render/dressing/plan';
import { FLAT, ROOF } from '../../src/render/fabric/roofs';
import { STOREY } from '../../src/render/fabric/streetFit';
import { buildTown } from './facadeAudit';

/** Gull Britannia: (sides) the few openings of a blank side wall (src/render/fabric/sideWalls.ts). Drawing only, by rule. */
const open: Before = { roofAt: () => -Infinity, groundAt: () => 0, stacks: () => [] };
const wall = (o: Partial<BlankWall> = {}): BlankWall => {
  const runLen = o.runLen ?? 9;
  const top = 3 * STOREY;
  return { key: 1, num: 1, runLen, datum: 0, scale: 1, zTop: top, gable: false, stack: false, pieces: [{ p0: [0, 0], p1: [runLen, 0], u0: 0, u1: runLen, top0: top, top1: top }], ...o };
};
const many = (o: Partial<BlankWall>, b: Before = open) => Array.from({ length: 500 }, (_, key) => planSides(wall({ ...o, key }), b));

describe('a blank wall’s openings', () => {
  it('come back from the two numbers a varying carries', () => {
    for (const os of many({ runLen: 24 })) for (const stack of [false, true]) {
      const c = packSides(os, stack);
      expect(c.face).toBeLessThan(2 ** 19 + 1);
      expect(c.gnd).toBeLessThan(2 ** 18);
      expect(c.face).toBeGreaterThan(0.5);
      expect(unpackSides(stack ? c.face - 2 ** 18 : c.face, c.gnd)).toEqual(os);
    }
  });
  it('are few: none on a short wall, four at most, one sash to a floor in each part of 14 m', () => {
    expect(many({ runLen: LEAST_RUN - 0.1 }).every((x) => !x.length)).toBe(true);
    for (const L of [9, 13.9, 45]) for (const os of many({ runLen: L })) {
      expect(os.length).toBeLessThanOrEqual(MOST);
      const rooms = os.filter((o) => o.kind === SIDE.sash || o.kind === SIDE.blocked).map((o) => o.floor + 100 * Math.floor((o.place * Math.max(1, Math.floor(L / PART_M))) / PLACES));
      expect(new Set(rooms).size).toBe(rooms.length);
    }
  });
  it('stand over a neighbour’s roof and never behind it: a party wall between two of one height is blank', () => {
    const b: Before = { ...open, roofAt: () => 3 * STOREY };
    expect(many({}, b).every((x) => !x.length)).toBe(true);
    const low = 4;
    const over = many({}, { ...open, roofAt: () => low });
    expect(over.some((x) => x.length)).toBe(true);
    for (const os of over) for (const o of os) expect(sideBox(o, 9, 3 * STOREY).sill).toBeGreaterThanOrEqual(low + CLEAR);
  });
  it('keep off a chimney breast and a neighbour’s stack', () => {
    for (const os of many({ stack: true, gable: true })) for (const o of os) {
      const x = sideBox(o, 9, 3 * STOREY);
      expect(Math.max(x.a - 4.5, 4.5 - x.b)).toBeGreaterThan(0.6);
    }
    const s = [{ at: [3, -0.5] as const, top: 20 }];
    for (const os of many({}, { ...open, stacks: () => s })) for (const o of os) {
      const x = sideBox(o, 9, 3 * STOREY);
      expect(Math.min(Math.abs(x.a - 3), Math.abs(x.b - 3))).toBeGreaterThan(0.5);
    }
  });
});

describe('the blank walls of the real town', () => {
  const town = buildTown();
  // What was drawn, read back from the shader's attributes; and every roof as built, by brute force, not the rule's own index.
  const roofs = new Map<string, (typeof town.roofs)[number][]>();
  for (const r of town.roofs) {
    const xs = [r.a[0]!, r.b[0]!, r.c[0]!];
    const ys = [r.a[1]!, r.b[1]!, r.c[1]!];
    for (let x = Math.floor(Math.min(...xs) / 8); x <= Math.floor(Math.max(...xs) / 8); x++) for (let y = Math.floor(Math.min(...ys) / 8); y <= Math.floor(Math.max(...ys) / 8); y++) roofs.set(`${x},${y}`, [...(roofs.get(`${x},${y}`) ?? []), r]);
  }
  const roofAt = (e: number, n: number) => {
    let best = -Infinity;
    for (const { a, b, c } of roofs.get(`${Math.floor(e / 8)},${Math.floor(n / 8)}`) ?? []) {
      const d = (b[1]! - c[1]!) * (a[0]! - c[0]!) + (c[0]! - b[0]!) * (a[1]! - c[1]!);
      if (Math.abs(d) < 1e-9) continue;
      const l1 = ((b[1]! - c[1]!) * (e - c[0]!) + (c[0]! - b[0]!) * (n - c[1]!)) / d;
      const l2 = ((c[1]! - a[1]!) * (e - c[0]!) + (a[0]! - c[0]!) * (n - c[1]!)) / d;
      if (l1 < 0 || l2 < 0 || l1 + l2 > 1) continue;
      best = Math.max(best, l1 * a[2]! + l2 * b[2]! + (1 - l1 - l2) * c[2]!);
    }
    return best;
  };
  const drawn: { w: BlankWall; os: SideOpening[] }[] = town.sideWalls.map((w) => ({ w, os: w.openings! }));

  it('are told to the shader as they were planned', () => {
    const codes = new Set<string>();
    for (const m of town.fixed.children as THREE.Mesh[]) {
      if (m.name !== 'buildings') continue;
      const at = (n: string) => m.geometry.getAttribute(n);
      const [W, G, F] = [at('aWall'), at('aGround'), at('aFace')];
      // (No row of windows is drawn there: aWall.w stays under a half.)
      for (let i = 0; i < W.count; i++) if (W.getZ(i) > 0 && W.getW(i) < 0.5 && F.getW(i) > 1.5) codes.add(`${F.getW(i)},${G.getZ(i)},${F.getZ(i).toFixed(2)}`);
    }
    for (const { w, os } of drawn) if (os.length) {
      const c = packSides(os, w.stack);
      expect(codes.has(`${c.face},${c.gnd},${Math.fround(w.runLen).toFixed(2)}`), `${w.num}`).toBe(true);
    }
  });

  it('have openings where they stand clear, and stay blank where they do not', () => {
    const n = { walls: drawn.length, long: drawn.filter((x) => x.w.runLen >= LEAST_RUN).length, opened: drawn.filter((x) => x.os.length).length, openings: 0, sash: 0, stair: 0, attic: 0, blocked: 0 };
    for (const { os } of drawn) for (const o of os) {
      n.openings++;
      n[(['sash', 'stair', 'attic', 'blocked'] as const)[o.kind]!]++;
    }
    console.log('side walls', JSON.stringify(n));
    expect(n.opened).toBeGreaterThan(120);
    expect(n.blocked).toBeLessThan(0.25 * n.openings);
    const bad: string[] = [];
    for (const { w, os } of drawn) for (const o of os) {
      const x = sideBox(o, w.runLen, w.zTop);
      const [sill, head] = [w.datum + x.sill / w.scale, w.datum + x.head / w.scale];
      if (x.a < CLEAR - 0.01 || x.b > w.runLen - CLEAR + 0.01) bad.push(`${w.num}: at a corner`);
      for (const u of [x.a, (x.a + x.b) / 2, x.b]) {
        const q = onWall(w, u, 0);
        if (!q || q.top - head < CLEAR - 0.01) bad.push(`${w.num}: at its eaves`);
        for (const d of [0.1, 0.6, REACH_M]) {
          const g = onWall(w, u, d);
          if (g && roofAt(g.e, g.n) > sill - CLEAR + 0.05) bad.push(`${w.num}: ${sill.toFixed(1)} under a roof at ${roofAt(g.e, g.n).toFixed(1)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('hang no slate on an ordinary flat-topped block', () => {
    const slate: number[] = [FINISH.slate, FINISH.slateAbove];
    expect(town.houses.filter((h) => h.shape === 'f' && !h.landmark && !h.listed && (slate.includes(h.finish!) || slate.includes(h.side!))).map((h) => h.num)).toEqual([]);
  });

  it('lay each ordinary flat roof with felt, lead, asphalt or chippings in its own frame, and fresh tar under the painted order, there alone', () => {
    const kinds = [0, 0, 0, 0, 0, 0];
    let slogan = 0;
    for (const m of town.fixed.children as THREE.Mesh[]) {
      if (m.name !== 'buildings') continue;
      const at = (n: string) => m.geometry.getAttribute(n);
      const [P, N, W, G, F] = [at('position'), at('normal'), at('aWall'), at('aGround'), at('aFace')];
      for (let i = 0; i < P.count; i += 3) {
        if (W.getZ(i) !== 0 || W.getW(i) !== 0 || F.getX(i) !== ROOF.flat || G.getZ(i) > 0.5) continue;
        const k = F.getY(i);
        if (k < 1) continue;
        expect(N.getY(i)).toBeGreaterThan(0.9);
        kinds[k]!++;
        for (let j = i; j < i + 3; j++) {
          expect(Math.min(W.getX(j), W.getY(j))).toBeGreaterThan(-0.01);
          expect(W.getX(j)).toBeLessThan(G.getX(j) + 0.01);
          expect(W.getY(j)).toBeLessThan(G.getY(j) + 0.01);
        }
        const [e, n] = [0, 1, 2].reduce((x, j) => [x[0]! + P.getX(i + j) / 3, x[1]! - P.getZ(i + j) / 3], [0, 0]);
        if (Math.hypot(e! - ROOF_SLOGAN.e, n! - ROOF_SLOGAN.n) < 5) {
          slogan++;
          expect(k).toBe(FLAT.tarred);
        }
      }
    }
    console.log('flat roofs, triangles by kind', JSON.stringify(kinds));
    expect(slogan).toBeGreaterThan(0);
    for (const k of [FLAT.felt, FLAT.lead, FLAT.asphalt, FLAT.chippings]) expect(kinds[k]).toBeGreaterThan(20);
    expect(kinds[FLAT.tarred]).toBeLessThan(20);
  });
});
