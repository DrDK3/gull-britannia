/**
 * How the missile batteries are drawn (agent sams, O-102; src/render/battery/): the missiles' fins are fins, a launcher
 * comes right round and lifts without its beam or its missile going through anything drawn, what a gull stands on is
 * where it is drawn, the three levels are each a fraction of the last, and nothing hangs over the ground or is lost
 * under it.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BATTERY_SITES, P71, SM63, V600, V750, batterySolids, type LauncherSpec } from '../../src/gull/game/battery';
import { FAR_M, NEAR_M, batteryMeshes, updateBatteries } from '../../src/render/battery';
import { beamOf, launcherBase, launcherBeams, launcherTurn, railsAcross } from '../../src/render/battery/launcher';
import { MISSILE_PLANS, missile, planOf, practiceBands } from '../../src/render/battery/missile';
import type { Body } from '../../src/render/battery/kit';
import { realTownData } from '../fabric/realData';

const ground = realTownData().groundAt;

/** Points over every face of a skin, no more than `step` apart. */
function points(b: Body, step: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const [A, B, C] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < b.pos.length; i += 9) {
    A.fromArray(b.pos, i);
    B.fromArray(b.pos, i + 3);
    C.fromArray(b.pos, i + 6);
    const n = Math.max(1, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / step));
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) out.push(new THREE.Vector3().addScaledVector(A, 1 - (u + v) / n).addScaledVector(B, u / n).addScaledVector(C, v / n));
  }
  return out;
}

describe('the missile batteries as drawn', () => {
  it('gives every fin an area, a section and a plan that is no rectangle, out to the plan\'s own span', () => {
    for (const [M, P] of [[V750, MISSILE_PLANS.v750], [V600, MISSILE_PLANS.v600]] as const) {
      for (const [name, f] of Object.entries(P.fins)) {
        const root = f.root[1] - f.root[0];
        const tip = f.tip[1] - f.tip[0];
        const span = f.r[1] - f.r[0];
        expect(((root + tip) / 2) * span, name).toBeGreaterThan(0.01);
        expect(tip / root, `${name}: a rectangle`).toBeLessThan(0.85);
        expect(f.tip[0] - f.root[0], `${name}: its leading edge is swept`).toBeGreaterThan(0.08);
        expect(f.t[0], `${name}: thick at the root`).toBeGreaterThan(0.02);
        expect(f.t[1], `${name}: an edge at the tip`).toBeLessThan(f.t[0] * 0.4);
        expect(f.t[1]).toBeGreaterThan(0.004);
        expect(f.r[0], `${name}: let into the body`).toBeLessThan(M.boosterD / 2);
      }
      // As drawn: within its length, its widest where the plan has it, its body the plan's figures.
      for (const fine of [2, 1, 0] as const) {
        const b = missile(M, fine, false);
        const g = b.geometry();
        g.computeBoundingBox();
        expect(g.boundingBox!.min.z).toBeGreaterThan(-0.01);
        expect(g.boundingBox!.max.z).toBeCloseTo(M.length, 2);
        let far = 0;
        for (let i = 0; i < b.pos.length; i += 3) far = Math.max(far, Math.hypot(b.pos[i]!, b.pos[i + 1]!));
        expect(far).toBeGreaterThan(M.boosterFins / 2 - 0.02);
        expect(far).toBeLessThan(M.boosterFins / 2 + 0.05);
      }
      // The practice round carries three red bands, and they are the only difference.
      expect(practiceBands(M)).toHaveLength(3);
      for (const [a, b] of practiceBands(M)) expect(b - a).toBeGreaterThan(0.28);
      expect(planOf(M)).toBe(P);
    }
  });

  it('takes every launcher right round and through its lift with nothing drawn in the way', () => {
    // The body and the beam are what is held here: the fins stand in an X and pass either side of an outrigger. High
    // up its lift the tail comes down to the plan's own solids: past 38 degrees to the outriggers (0.45 m high) on their
    // four bearings, past 44 to the base's four corners, as it always has. There, nothing drawn may stand higher than
    // the plan's box does: the drawing adds nothing to what the figures already meet.
    const PLAN_ARMS = 0.51;
    for (const L of [SM63, P71] as LauncherSpec[]) {
      const name = L === SM63 ? 'SM-63' : '5P71';
      const M = L.missile;
      const stands = points(launcherBase(L, 2), 0.12);
      const turns = points(launcherTurn(L, 2), 0.1);
      const B = beamOf(L);
      const body: THREE.Vector3[] = [];
      for (const cx of railsAcross(L)) for (const p of points(missile(M, 1, false), 0.2)) if (Math.hypot(p.x, p.y) < M.boosterD / 2 + 0.03) body.push(p.add(new THREE.Vector3(cx, L.overBeam, L.tail - M.length)));
      const tips = [...points(launcherBeams(L, 2), 0.12), ...body];
      // The highest thing that stands at each distance from the middle: the beam passes over every bearing of it.
      const bin = 0.1;
      const high = new Map<number, number>();
      for (const p of stands) {
        const r = Math.floor(Math.hypot(p.x, p.z) / bin);
        high.set(r, Math.max(high.get(r) ?? -9, p.y));
      }
      for (let lift = L.lift[0]; lift <= L.lift[1]; lift += 2) {
        const m = new THREE.Matrix4().makeTranslation(0, L.pivotH, L.pivotBack).multiply(new THREE.Matrix4().makeRotationX((lift * Math.PI) / 180));
        const under = new Map<number, number>();
        const q = new THREE.Vector3();
        for (const p of tips) {
          q.copy(p).applyMatrix4(m);
          const r = Math.floor(Math.hypot(q.x, q.z) / bin);
          if (lift <= 38) expect(q.y, `${name} at ${lift}: the ground`).toBeGreaterThan(0.1);
          const h = high.get(r);
          if (h !== undefined && q.y < h - 0.02 && !(lift > 38 && h <= PLAN_ARMS) && !(lift > 44 && h <= L.baseH + 0.03 && (r + 1) * bin > L.half)) throw new Error(`${name} at ${lift} degrees: something that stands is ${(h - q.y).toFixed(2)} m into the beam's sweep, ${(r * bin).toFixed(1)} m out`);
          // And over its own turning frame, along its own line.
          for (const cx of railsAcross(L)) if (Math.abs(q.x - cx) < B.half) {
            const k = Math.floor(q.z / bin);
            under.set(k, Math.min(under.get(k) ?? 99, q.y));
          }
        }
        for (const p of turns) if (railsAcross(L).some((cx) => Math.abs(p.x - cx) < B.half - 0.01)) {
          const u = under.get(Math.floor(p.z / bin));
          if (u !== undefined) expect(u - p.y, `${name} at ${lift}: the frame at ${p.z.toFixed(2)}, ${p.y.toFixed(2)}`).toBeGreaterThan(-0.005);
        }
      }
    }
  });

  it('draws the top of every solid within 0.15 m of where a gull stands, on both presets', () => {
    const solids = batterySolids(ground);
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    for (const low of [false, true]) for (const m of batteryMeshes({ ground, low })) {
      m.lod.updateMatrixWorld(true);
      const mine = solids.filter((s) => s.piece.id.startsWith(`${m.site.id}-`));
      const boxes = mine.flatMap((s) => s.boxes);
      const inside = (b: (typeof boxes)[number], e: number, n: number, room: number) => {
        const [de, dn] = [e - b.e, n - b.n];
        return Math.abs(de * Math.sin(b.heading) + dn * Math.cos(b.heading)) < b.hz - room && Math.abs(de * Math.cos(b.heading) - dn * Math.sin(b.heading)) < b.hx - room;
      };
      let looked = 0;
      for (const s of mine) for (const b of s.boxes) {
        if (b.what === 'missile') continue; // Level under its cover, a round thing in square boxes: held by its axis.
        const bank = s.piece.kind === 'revetment';
        for (const [u, v] of [[0, 0], [0.7, 0.3], [-0.7, 0.5], [0.4, -0.7], [-0.3, -0.75]] as const) {
          // Across a bank its middle and two places toward its edges; along it, clear of the joints.
          const across = bank ? u * 0.35 : u;
          const [x, z] = [across * b.hx, v * b.hz];
          const e = b.e + Math.sin(b.heading) * z + Math.cos(b.heading) * x;
          const n = b.n + Math.cos(b.heading) * z - Math.sin(b.heading) * x;
          if (boxes.some((o) => o !== b && o.h1 > b.h1 + 0.01 && inside(o, e, n, -0.25))) continue;
          ray.set(new THREE.Vector3(e, b.h1 + 0.4, -n), down);
          ray.far = 4;
          const hit = ray.intersectObject(m.near, false)[0];
          expect(hit, `${s.piece.id} ${b.what}: nothing drawn at (${e.toFixed(1)}, ${n.toFixed(1)})`).toBeDefined();
          expect(Math.abs(hit!.point.y - b.h1), `${low ? 'low' : 'high'} ${s.piece.id} ${b.what} at ${u}, ${v}: drawn at ${hit!.point.y.toFixed(2)}, solid to ${b.h1.toFixed(2)}`).toBeLessThan(0.155);
          looked++;
        }
      }
      expect(looked).toBeGreaterThan(m.site.id === 's75' ? 300 : 120);
    }
  }, 240_000);

  it('has three levels, each a fraction of the last, and what turns is in every one it should be', () => {
    for (const low of [false, true]) for (const m of batteryMeshes({ ground, low })) {
      const near = m.stats.near + m.stats.fine;
      expect(m.stats.mid).toBeLessThan(near * (low ? 0.42 : 0.2));
      expect(m.stats.far).toBeLessThan(m.stats.mid * 0.1);
      expect(m.lod.levels.map((l) => l.distance)).toEqual([0, NEAR_M[m.site.id], FAR_M]);
      expect(NEAR_M[m.site.id] - m.site.wire).toBeGreaterThan(85);
      // A launcher laid is laid in both levels; a round away is away in both.
      const [a, b] = [0, 1].map((i) => m.lod.levels[i]!.object.getObjectByName(i ? 'battery-beams-mid' : 'battery-beams') as THREE.InstancedMesh);
      m.drawn.lay(0, 1.1, 0.5);
      m.drawn.commit();
      expect(b!.instanceMatrix).toBe(a!.instanceMatrix);
      m.drawn.showRail(m.drawn.practice, 0, false);
      const rails = ['battery-practice-rail-1', 'battery-practice-rail-1-mid'].map((name) => m.lod.getObjectByName(name)!);
      expect(rails.map((r) => r.visible)).toEqual([false, false]);
      // The search radar turns by the clock, and stands still when motion is reduced.
      const spins: THREE.Object3D[] = [];
      m.lod.traverse((o) => { if (o.userData.spin) spins.push(o); });
      expect(spins).toHaveLength(2);
      updateBatteries(m.lod, 2.5, false);
      expect(Math.abs(spins[0]!.rotation.y)).toBeGreaterThan(1);
      updateBatteries(m.lod, 2.5, true);
      for (const o of spins) expect(o.rotation.y).toBe(0);
      expect((m.near.material as THREE.MeshStandardMaterial).roughness).toBeGreaterThanOrEqual(0.85);
    }
  });

  it('hangs nothing over the ground and loses nothing under it', () => {
    for (const low of [false, true]) for (const m of batteryMeshes({ ground, low })) {
      m.lod.updateMatrixWorld(true);
      const o = m.lod.position;
      for (const mesh of [m.near, m.fine, m.mid]) {
        const p = mesh.geometry.getAttribute('position');
        // Every piece of work is a run of touching faces: here by 1 m squares, each square's lowest face at the ground
        // or under something that is (a wheel, a leg, a post).
        let deep = 0;
        for (let i = 0; i < p.count; i++) deep = Math.min(deep, p.getY(i) + o.y - ground(p.getX(i) + o.x, -(p.getZ(i) + o.z)));
        expect(deep, `${m.site.id} ${mesh.name}: lost under the ground`).toBeGreaterThan(-1.1);
      }
      // What stands stands on it: under every launcher's pads, every cabin's wheels and legs, every post of the wire.
      const s = m.site;
      const lowest = (x: number, z: number, r: number) => {
        let h = 99;
        for (const mesh of [m.near, m.fine]) {
          const p = mesh.geometry.getAttribute('position');
          for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < r && Math.abs(p.getZ(i) - z) < r) h = Math.min(h, p.getY(i) + o.y - ground(p.getX(i) + o.x, -(p.getZ(i) + o.z)));
        }
        return h;
      };
      for (const b of s.at) for (const a of [0, 90, 180, 270]) {
        const [q, t] = [(b * Math.PI) / 180, ((s.aim + a) * Math.PI) / 180];
        const r = s.launcher.reach - 0.3;
        expect(lowest(Math.sin(q) * s.ring + Math.sin(t) * r, -Math.cos(q) * s.ring - Math.cos(t) * r, 0.5), `${s.id}: a launcher's pad`).toBeLessThan(0.03);
      }
      for (let b = s.gate + 10; b < s.gate + 350; b += 34) expect(lowest(Math.sin((b * Math.PI) / 180) * s.wire, -Math.cos((b * Math.PI) / 180) * s.wire, 2.2), `${s.id}: the wire at ${b}`).toBeLessThan(0.03);
    }
    expect(BATTERY_SITES).toHaveLength(2);
  }, 120_000);
});
