/**
 * The landmarks' fronts (agent fronts): the near level about the camera (src/render/landmarks67/close.ts), the surfaces
 * a colour names (surfaces.ts), the South Embankment's row (embankmentPlan.ts) and the building record's small landmarks
 * (record.ts), on the real town.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DartScene } from '../../src/render/dart';
import { Kit, insideRing, landmarkFor } from '../../src/render/landmarks';
import { CLOSE, CloseLevel } from '../../src/render/landmarks67/close';
import { YORK_HOUSE } from '../../src/render/landmarks67/embankmentPlan';
import { BARNABAS_WALL, CONDUITS } from '../../src/render/landmarks67/record';
import { DRESS, DRESSED } from '../../src/render/landmarks67/surfaces';
import { kingswearParts } from '../../src/render/layout67/plan';
import { buildTown } from '../fabric/facadeAudit';
import { realTownData } from '../fabric/realData';
import { street } from './moverPlans';

const t = realTownData();
/** The town as the game builds it, and the near kit its builders were given (the scene drops it once it is cut up). */
const near = (() => {
  let kept: Kit | undefined;
  const prototype = Object.create(DartScene.prototype, { closeKit: { get: () => kept, set: (k: Kit | undefined) => { if (k) kept = k; } } }) as object;
  const built = buildTown({ prototype });
  return { built, kit: kept! };
})();

describe('the near level', () => {
  it('is made of whole, finite triangles, each with a surface', () => {
    const k = near.kit;
    expect(k.pos.length).toBeGreaterThan(9 * 20_000);
    expect(k.pos.length % 9).toBe(0);
    expect(k.face.length).toBe(k.pos.length / 3);
    expect(k.pos.every(Number.isFinite)).toBe(true);
  });

  it('never draws more than its preset allows, wherever the camera is, and nothing beyond its reach', () => {
    for (const low of [false, true]) {
      const cap = low ? CLOSE.low : CLOSE.high;
      const level = new CloseLevel(near.kit, low);
      const eye = new THREE.Vector3();
      for (const s of level.squares) expect(s.triangles).toBeLessThan(cap.triangles);
      // Nothing is made until the camera comes near it: the title screen's load has a cap (the gate suite).
      expect(level.squares.some((s) => s.mesh)).toBe(false);
      expect(level.group.children.map((o) => o.visible)).toEqual([false]); // the one triangle its shader is compiled by
      for (const s of level.squares) {
        level.update(eye.set(s.x + 9, s.y + 4, s.z + 9));
        expect(level.drawn.triangles).toBeLessThanOrEqual(cap.triangles);
        expect(level.drawn.squares).toBeGreaterThan(0);
        // (It looks again only when the eye has moved half a metre.)
        for (const q of level.squares) if (q.mesh?.visible) expect(Math.hypot(q.x - eye.x, q.y - eye.y, q.z - eye.z) - q.r).toBeLessThan(cap.reach + 0.5);
      }
      level.update(eye.set(700, 60, 900));
      expect(level.drawn.triangles).toBe(0);
    }
  });

  it('is kept out of the bake: none of it hangs in the fixed scenery', () => {
    near.built.fixed.traverse((o) => expect(o.name).not.toBe('fronts-near'));
  });
});

describe('the glass', () => {
  it('lies in the plane of nothing else drawn on its wall: two skins in one plane flicker', () => {
    // (No. 3 South Embankment's was at its plaster's own 0.03 m, and showed as pink panes on both presets.)
    type Tri = { p: THREE.Vector3[]; n: THREE.Vector3; f: number };
    const cells = new Map<string, Tri[]>();
    const glass: { t: Tri; c: THREE.Vector3 }[] = [];
    near.built.fixed.updateMatrixWorld(true);
    near.built.fixed.traverse((o) => {
      const m = o as THREE.Mesh;
      const face = m.isMesh ? m.geometry.getAttribute('aFace') : undefined;
      if (!face || !/^landmark-(fine|details)/.test(m.name)) return;
      const pos = m.geometry.getAttribute('position');
      const index = m.geometry.index;
      const count = index ? index.count : pos.count;
      for (let i = 0; i < count; i += 3) {
        const at = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k));
        const p = at.map((k) => new THREE.Vector3().fromBufferAttribute(pos, k).applyMatrix4(m.matrixWorld));
        const n = p[1]!.clone().sub(p[0]!).cross(p[2]!.clone().sub(p[0]!));
        if (n.length() < 1e-6 || Math.abs(n.y) > 0.3 * n.length()) continue;
        const t: Tri = { p, n: n.normalize(), f: face.getX(at[0]!) };
        const lo = p[0]!.clone().min(p[1]!).min(p[2]!);
        const hi = p[0]!.clone().max(p[1]!).max(p[2]!);
        for (let x = Math.floor(lo.x / 2); x <= hi.x / 2; x++) for (let z = Math.floor(lo.z / 2); z <= hi.z / 2; z++) {
          const key = `${x},${z}`;
          const list = cells.get(key);
          if (list) list.push(t);
          else cells.set(key, [t]);
        }
        if (t.f === DRESS.glass) glass.push({ t, c: p[0]!.clone().add(p[1]!).add(p[2]!).divideScalar(3) });
      }
    });
    expect(glass.length).toBeGreaterThan(1000);
    const plane = new THREE.Plane();
    const on = new THREE.Vector3();
    const bad = new Set<string>();
    /** Whether `o` covers the point, and how far it stands before the pane (m). */
    const over = (o: Tri, t: Tri, c: THREE.Vector3): number | undefined => {
      plane.setFromNormalAndCoplanarPoint(o.n, o.p[0]!);
      return THREE.Triangle.containsPoint(plane.projectPoint(c, on), o.p[0]!, o.p[1]!, o.p[2]!) ? on.sub(c).dot(t.n) : undefined;
    };
    for (const { t, c } of glass) {
      const about = cells.get(`${Math.floor(c.x / 2)},${Math.floor(c.z / 2)}`) ?? [];
      const same = about.filter((o) => o.f !== t.f && o.n.dot(t.n) > 0.999 && Math.abs(over(o, t, c) ?? 1) < 0.004);
      // (The back of a pane's box, against the wall it hangs on, is seen by nobody.)
      if (!same.length || about.some((o) => o.n.dot(t.n) < -0.999 && Math.abs((over(o, t, c) ?? 1) - 0.07) < 0.075)) continue;
      bad.add(`(${c.x.toFixed(1)}, ${(-c.z).toFixed(1)}) at ${c.y.toFixed(1)}: ${same.map((o) => o.f).join(' ')}`);
    }
    expect([...bad]).toEqual([]);
  });
});

describe('the surfaces', () => {
  it('names each colour once and to a surface the shader knows', () => {
    const known = new Set<number>([1, 5, ...Object.values(DRESS)]);
    for (const [hex, face] of DRESSED) expect(known.has(face), hex.toString(16)).toBe(true);
  });

  it('writes where on a pane each vertex is, and leaves other stuffs their colour', () => {
    const kit = new Kit().dress();
    kit.add(new THREE.PlaneGeometry(1.2, 1.8), new THREE.Matrix4(), 0x1d2731);
    expect(kit.face.every((f) => f === DRESS.glass)).toBe(true);
    const u = kit.col.filter((_, i) => i % 3 === 0);
    expect(Math.max(...u) - Math.min(...u)).toBeGreaterThan(0.5);
    const plain = new Kit();
    plain.add(new THREE.PlaneGeometry(1.2, 1.8), new THREE.Matrix4(), 0x1d2731);
    expect(plain.face.every((f) => f === 0)).toBe(true);
  });
});

describe('the South Embankment by its entries', () => {
  it("draws York House's outline as York House and No. 1 the Quay, and keeps to that outline", () => {
    const b = t.features.buildings.find((x) => x.k === YORK_HOUSE.k)!;
    const parts = kingswearParts(b as never)!;
    expect(parts).toHaveLength(2);
    expect(parts.map((p) => landmarkFor(p.r as [number, number][])?.id)).toEqual(['york-house', 'one-the-quay']);
    const area = (r: readonly (readonly [number, number])[]) => Math.abs(r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * p[1], 0)) / 2;
    expect(Math.abs(parts.reduce((a, p) => a + area(p.r), 0) / area(b.r as [number, number][]) - 1)).toBeLessThan(0.06);
  });

  it('gives each house of the row its own front', () => {
    const ids = [[-304, 339], [-302, 331], [-302, 325], [-302, 318]].map(([e, n]) => landmarkFor(t.features.buildings.find((x) => insideRing(x.r as [number, number][], e!, n!))!.r as [number, number][])?.id);
    expect(new Set(ids).size).toBe(4);
  });
});

describe("the record's small landmarks", () => {
  const spots: [string, readonly [number, number], number][] = [
    ...CONDUITS.filter((c) => c.free).map((c): [string, readonly [number, number], number] => [c.id, c.at, Math.hypot(c.w, c.d) / 2 + 0.25]),
    ...[0.1, 0.3, 0.7, 0.9].map((f): [string, readonly [number, number], number] => ["St Barnabas's wall", [BARNABAS_WALL.from[0] + (BARNABAS_WALL.to[0] - BARNABAS_WALL.from[0]) * f, BARNABAS_WALL.from[1] + (BARNABAS_WALL.to[1] - BARNABAS_WALL.from[1]) * f], 0.4]),
  ];

  it('has nobody standing in one, nobody walking through one, and no parked car on one, on both presets', () => {
    for (const detail of ['high', 'low'] as const) {
      const s = street(detail);
      const found: string[] = [];
      for (const [e, n] of s.standingNow()) for (const [name, at, r] of spots) if (Math.hypot(e - at[0], n - at[1]) < r) found.push(`${detail}: someone stands at ${name}`);
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        for (let x = 0; len > 0 && x <= len; x += 0.4) {
          const p = s.routeAt(k, x);
          for (const [name, at, r] of spots) if (Math.hypot(p.e - at[0], p.n - at[1]) < r) found.push(`${detail}: a route passes ${name}`);
        }
      }
      expect([...new Set(found)]).toEqual([]);
    }
  });
});
