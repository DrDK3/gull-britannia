/**
 * Round "vessels" (O-68, second round): the ferries, the steamer and the ships lying still carry gear that is drawing
 * only and drawn close to. Each such mesh is a NearMesh (src/render/afloat/nearDetail.ts) whose first `solidCount`
 * vertices are the model as it was (what the measured shape reads), drawn alone beyond its range, under the water's
 * mirror and in a far shadow pass; the gear adds no mesh and no material; and a mooring line hangs below its chord.
 */
import * as THREE from 'three';
import { shapeOf } from '../../src/gull/view/solidShapes';
import { describe, expect, it } from 'vitest';
import { FERRIES_1967, bridge1967, float1967, gilbert1967, tug1967 } from '../../src/render/afloat/ferries1967';
import { rds1967 } from '../../src/render/afloat/riverboats1967';
import type { VesselState } from '../../src/sim/env/traffic';
import { coaster1967, paddler1967, tanker1967 } from '../../src/render/afloat/lying1967';
import { buildM5Prop } from '../../src/gull/view/m5props';
import { NEAR_DETAIL_M, NearMesh } from '../../src/render/afloat/nearDetail';
import { LINE_SAG, STERN_FAST, buoyLineMatrix, buoyWithLine, lineFast } from '../../src/render/afloat/mooringLines';
import type { Prop } from '../../src/gull/game/mission';

const MODELS: [string, () => THREE.Object3D][] = [
  ['tug', () => tug1967(0)],
  ['float', () => float1967(25, 10)],
  ['gilbert', () => gilbert1967(17.6, 4.1, 0)],
  ['cardiff', () => rds1967(30.5, 6.4, 3)],
  ['greenway', () => rds1967(14, 5, 2)],
  ['dartmouth', () => rds1967(26.5, 6.1, 5, false, 'DARTMOUTH CASTLE')],
  ['berry', () => rds1967(20, 5, 6, false, 'BERRY CASTLE')],
  ['bridge', () => bridge1967()],
  ['steamer', () => buildM5Prop({ id: 'duke', kind: 'paddle_steamer', pos: { e: 0, n: 0, h: 0 }, yaw: 0, data: { name: 'DUKE OF DEVONSHIRE' } } as unknown as Prop)],
  ['paddler', () => paddler1967(34.7, 8.5, false, 'KINGSWEAR CASTLE')],
  ['coaster', () => coaster1967(49, 8)],
  ['tanker', () => tanker1967(40, 7.5)],
];

const nears = (o: THREE.Object3D) => {
  const out: NearMesh[] = [];
  o.traverse((m) => {
    if (m instanceof NearMesh) out.push(m);
  });
  return out;
};

/** What the renderer would draw of a mesh from a camera at `at` (world), main pass: the vertex count. */
function drawn(m: NearMesh, at: THREE.Vector3, shadow = false): number {
  const cam = new THREE.PerspectiveCamera();
  cam.position.copy(at);
  cam.updateMatrixWorld(true);
  const g = m.geometry;
  if (shadow) m.onBeforeShadow(undefined as never, m, cam, cam, g, undefined as never, null as never);
  else m.onBeforeRender(undefined as never, undefined as never, cam, g, m.material as THREE.Material, null as never);
  // (ships) A redrawn ship's old outline comes first in her mesh and is never drawn.
  expect(g.drawRange.start).toBe((m.userData.skip as number | undefined) ?? 0);
  return Math.min(g.drawRange.count, g.getAttribute('position').count - g.drawRange.start);
}

describe('vessels: gear close to', () => {
  it('every detailed vessel has gear after her solid part, in a NearMesh', () => {
    for (const [id, make] of MODELS) {
      const o = make();
      o.updateMatrixWorld(true);
      const ns = nears(o);
      expect(ns.length, id).toBeGreaterThan(0);
      for (const m of ns) {
        const solid = (m.userData.farCount ?? m.userData.solidCount) as number;
        expect(solid, id).toBeGreaterThan(0);
        expect(solid, id).toBeLessThan(m.geometry.getAttribute('position').count);
        expect(m.geometry.index, id).toBeNull();
      }
    }
  });

  it('draws the gear close to, and only the model as it was far off, in the mirror and in a far shadow', () => {
    for (const [id, make] of MODELS) {
      const o = make();
      o.updateMatrixWorld(true);
      for (const m of nears(o)) {
        const skip = (m.userData.skip as number | undefined) ?? 0;
        const all = m.geometry.getAttribute('position').count - skip;
        const solid = ((m.userData.farCount ?? m.userData.solidCount) as number) - skip;
        const range = (m.userData.nearM as number | undefined) ?? NEAR_DETAIL_M;
        expect(drawn(m, new THREE.Vector3(0, 8, 12)), id).toBe(all);
        expect(drawn(m, new THREE.Vector3(0, 8, range + 40)), id).toBe(solid);
        expect(drawn(m, new THREE.Vector3(0, -8, 12)), `${id} mirror`).toBe(solid);
        expect(drawn(m, new THREE.Vector3(0, 8, 60), true), `${id} shadow`).toBe(solid);
      }
    }
  });

  it('keeps its copies at their own distance (traffic.ts clones share a geometry)', () => {
    const a = tug1967(0);
    const b = a.clone();
    b.position.set(500, 0, 0);
    a.updateMatrixWorld(true);
    b.updateMatrixWorld(true);
    const [ma] = nears(a);
    const [mb] = nears(b);
    expect(mb).toBeInstanceOf(NearMesh);
    expect(ma!.geometry).toBe(mb!.geometry);
    const at = new THREE.Vector3(0, 6, 10);
    const all = ma!.geometry.getAttribute('position').count;
    // (ships2) The tug has an outline that is measured and never drawn, first in her mesh.
    const { skip, farCount } = mb!.userData as { skip: number; farCount: number };
    expect(drawn(ma!, at)).toBe(all - skip);
    expect(drawn(mb!, at)).toBe(farCount - skip);
  });
});

describe('ships: solid by what is drawn', () => {
  const SHIPS = MODELS.filter(([id]) => ['steamer', 'paddler', 'coaster', 'tanker', 'cardiff', 'greenway', 'dartmouth', 'berry', 'gilbert', 'tug'].includes(id));

  it('each is one mesh for the ship, her wheels in it unless she is under way, so she costs no more draws than she did', () => {
    for (const [id, make] of SHIPS) {
      const meshes = nears(make());
      expect(meshes.length, id).toBe(1);
      const u = meshes[0]!.userData as { skip?: number; solidCount: number; farCount?: number };
      expect(u.solidCount, id).toBeGreaterThanOrEqual(u.skip ?? 0);
      expect(u.farCount ?? u.solidCount, id).toBeGreaterThanOrEqual(u.solidCount);
    }
  });

  it('what a gull meets is what it sees: the solid read from her and her drawing agree, place by place', () => {
    // (ships2, D258) Tops every quarter of a metre, of the shape the bake or the movers read and of the drawing far off (no rails,
    // stays or wires): each has the other's height, to 0.2 m, within a pace of a quarter of a metre. The Lower Ferry's float and tug and
    // No. 7 keep the outline they were measured by. tools/ships/truth.ts prints where the rest is.
    const LEAST: Record<string, number> = { steamer: 0.9, paddler: 0.86, coaster: 0.86, tanker: 0.9, cardiff: 0.87, dartmouth: 0.85, berry: 0.81, greenway: 0.8, gilbert: 0.8 };
    for (const [id, make] of SHIPS) {
      const least = LEAST[id];
      if (!least) continue;
      const o = make();
      const wakes: THREE.Object3D[] = [];
      o.traverse((c) => { if (c.name === 'wake' || c.name === 'lights') wakes.push(c); });
      for (const w of wakes) w.visible = false;
      o.updateMatrixWorld(true);
      const d = shapeOf(o, { cell: 0.2, open: 0.5, slice: 1, floor: 0.1, bottom: -1, tol: 0.08, bin: 0.25 });
      const ship = nears(o)[0]!;
      const u = ship.userData as { skip?: number; solidCount: number; farCount?: number };
      const [from, to] = [u.skip ?? 0, u.farCount ?? u.solidCount];
      ship.geometry.setDrawRange(from, to - from);
      const p = ship.geometry.getAttribute('position');
      const box = new THREE.Box3();
      const v = new THREE.Vector3();
      for (let i = from; i < to; i++) box.expandByPoint(v.fromBufferAttribute(p, i));
      // The drawing's tops, triangle by triangle on to the grid.
      const [x0, z0, nx, nz] = [box.min.x - 0.5, box.min.z - 0.5, Math.ceil((box.max.x - box.min.x + 1) / 0.25), Math.ceil((box.max.z - box.min.z + 1) / 0.25)];
      const [A, B] = [new Float64Array(nx * nz), new Float64Array(nx * nz)];
      const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      for (let i = from; i < to; i += 3) {
        a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
        const den = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
        if (Math.abs(den) < 1e-9) continue;
        for (let gz = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - z0) / 0.25)); gz < nz && z0 + gz * 0.25 <= Math.max(a.z, b.z, c.z); gz++) for (let gx = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - x0) / 0.25)); gx < nx && x0 + gx * 0.25 <= Math.max(a.x, b.x, c.x); gx++) {
          const [x, z] = [x0 + gx * 0.25, z0 + gz * 0.25];
          const [m, n] = [((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / den, ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / den];
          if (m < 0 || n < 0 || m + n > 1) continue;
          const y = m * a.y + n * b.y + (1 - m - n) * c.y;
          if (y > 0.15) A[gz * nx + gx] = Math.max(A[gz * nx + gx]!, y);
        }
      }
      for (let gz = 0; gz < nz; gz++) for (let gx = 0; gx < nx; gx++) {
        const [x, z] = [x0 + gx * 0.25, z0 + gz * 0.25];
        let y = 0;
        for (const q of d.boxes) if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1) y = Math.max(y, q.y1);
        for (const q of d.posts) if (Math.hypot(x - q.x, z - q.z) <= q.r) y = Math.max(y, q.y1);
        if (y > 0.15) B[gz * nx + gx] = y;
      }
      const like = (O: Float64Array, gx: number, gz: number, y: number) => {
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const [m, n] = [gx + dx, gz + dz];
          if (m >= 0 && n >= 0 && m < nx && n < nz && Math.abs(O[n * nx + m]! - y) <= 0.2) return true;
        }
        return false;
      };
      let [all, ok] = [0, 0];
      for (let gz = 0; gz < nz; gz++) for (let gx = 0; gx < nx; gx++) {
        const [q, r] = [A[gz * nx + gx]!, B[gz * nx + gx]!];
        if (!q && !r) continue;
        all++;
        if ((!r || like(A, gx, gz, r)) && (!q || like(B, gx, gz, q))) ok++;
      }
      expect(all, id).toBeGreaterThan(500);
      expect(ok / all, id).toBeGreaterThan(least);
    }
  });

  it('keeps the heights a gull has always stood at', () => {
    /** [x, z, height] in the model's frame: her decks, roofs, hatches and box tops as they were first baked. */
    const STANDS: Record<string, readonly (readonly [number, number, number])[]> = {
      steamer: [[1.5, 9, 3.92], [5.2, 0, 4.33], [1.4, 20, 1.6], [0.6, -8, 2]],
      paddler: [[0, -7, 2.61], [0, 6.5, 2.61], [3.4, 0.1, 2.79], [1.5, 13.5, 0.74]],
      coaster: [[1, -10.8, 2.64], [1, 2, 2.25], [1, 14.2, 5.42], [3.2, -14.5, 1.1]],
      tanker: [[0, -4, 2.79], [1.7, 0, 1.46], [0, 12, 5.26], [3.2, -2, 0.78]],
      dartmouth: [[0, -7, 4.43], [1.2, 4, 2.83], [0.3, 11.8, 2.83]],
      cardiff: [[1, -6, 2.66], [1.2, 5, 2.84], [0, 13, 2.84]],
      gilbert: [[1, 0, 2.67], [1, 4, 2.67], [-1, -1.2, 2.67]],
    };
    for (const [id, make] of SHIPS) for (const [x, z, y] of STANDS[id] ?? []) {
      const o = make();
      o.updateMatrixWorld(true);
      const d = shapeOf(o, { cell: 0.2, open: 0.5, slice: 1, floor: 0.1, bottom: -1, tol: 0.08, bin: 0.25 });
      const top = Math.max(...d.boxes.filter((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1).map((q) => q.y1));
      expect(Math.abs(top - y), `${id} at ${x}, ${z}: ${top}`).toBeLessThan(0.13);
    }
  });

  it('the float, the tug and No. 7 are drawn where they are solid: the deck their cars stand on', () => {
    for (const [id, make] of MODELS.filter(([k]) => k === 'float' || k === 'bridge' || k === 'tug')) {
      const o = make();
      o.updateMatrixWorld(true);
      const ship = nears(o).sort((a, b) => b.geometry.getAttribute('position').count - a.geometry.getAttribute('position').count)[0]!;
      const u = ship.userData as { skip: number; solidCount: number; farCount: number };
      ship.geometry.computeBoundingBox();
      const box = ship.geometry.boundingBox!;
      const top = (x: number, z: number, from: number, to: number): number => {
        ship.geometry.setDrawRange(from, to - from);
        const ray = new THREE.Raycaster(new THREE.Vector3(x, 40, z), new THREE.Vector3(0, -1, 0));
        const side = (ship.material as THREE.Material).side;
        const hit = ray.intersectObject(ship, false)[0];
        void side;
        return hit ? hit.point.y : -9;
      };
      let near = 0;
      let all = 0;
      const off: string[] = [];
      for (let z = box.min.z + 1.5; z < box.max.z - 1; z += 0.83) for (const x of [-2.3, -1.2, 0.55, 1.7, 2.45]) {
        const was = top(x, z, 0, u.solidCount);
        if (was < (id === 'bridge' ? -0.5 : 0.3)) continue; // No. 7's own mesh has her deck at 0
        const is = top(x, z, u.skip, u.farCount);
        all++;
        if (Math.abs(is - was) < 0.16) near++;
        else off.push(`${x} ${z.toFixed(1)}: ${was.toFixed(2)} drawn ${is.toFixed(2)}`);
      }
      expect(all, id).toBeGreaterThan(id === 'tug' ? 20 : 90);
      expect(near / all, `${id}\n${off.join('\n')}`).toBeGreaterThan(0.86);
    }
  });
});

describe('vessels: mooring lines', () => {
  it('a line hangs below its chord at the middle and meets both ends', () => {
    const geo = buoyWithLine();
    const pos = geo.getAttribute('position');
    const flag = geo.getAttribute('aLine');
    const m = new THREE.Matrix4();
    const to = new THREE.Vector3(3, 1.2, -2);
    buoyLineMatrix(m, 1, 0.5, to);
    const from = new THREE.Vector3(1, 0.05, -0.5);
    const v = new THREE.Vector3();
    let lowest = Infinity;
    for (let i = 0; i < pos.count; i++) {
      if (flag.getX(i) < 0.5) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      const t = v.clone().sub(from).dot(to.clone().sub(from)) / to.clone().sub(from).lengthSq();
      if (Math.abs(t - 0.5) < 0.01) lowest = Math.min(lowest, v.y - (from.y + (to.y - from.y) * t));
    }
    expect(lowest).toBeLessThan(-LINE_SAG * 0.8);
    // 185 buoys are in every view of the harbour: a ball of 80 triangles and a line of 40.
    expect(pos.count / 3).toBeLessThanOrEqual(120);
    expect(new THREE.Vector3(0, 0, 1).applyMatrix4(m).distanceTo(to)).toBeLessThan(1e-6);
    expect(new THREE.Vector3(0, 0, 0).applyMatrix4(m).distanceTo(from)).toBeLessThan(1e-6);
  });

  it('a stern line is made fast lower than the stem head', () => {
    const bow = lineFast(0, 0, 0.4, 10, 1, 0.11);
    const stern = lineFast(0, 0, 0.4, 10, -1, 0.11);
    expect(stern.y).toBeCloseTo(bow.y * STERN_FAST, 6);
  });
});

describe('vessels: the Lower Ferry’s ramp chains', () => {
  it('run from each ramp’s lip to the gallows beam whether the ramp is up or down on the slip', () => {
    const f = float1967(25, 10);
    const s = { kind: 'tug-float' } as unknown as VesselState;
    for (const [chains, ramp, end] of [['chains-bow', 'ramp-bow', -1], ['chains-stern', 'ramp-stern', 1]] as const) {
      const c = f.getObjectByName(chains)!;
      const r = f.getObjectByName(ramp)!;
      expect(c, chains).toBeDefined();
      for (const turn of [0, 0.2, -0.12]) {
        // As the traffic's view turns a ramp (src/render/traffic.ts): the bow's the other way from the stern's.
        r.rotation.x = end * turn;
        FERRIES_1967.sync!(f, s, true, 1 / 60);
        f.updateMatrixWorld(true);
        const foot = new THREE.Vector3(0, 0, 0).applyMatrix4(c.matrixWorld);
        const head = new THREE.Vector3(0, 1, 0).applyMatrix4(c.matrixWorld);
        // The foot is on the ramp's lip: 0.15 m over the ramp's plate, 3.4 m out from its hinge.
        const lip = new THREE.Vector3(0, 0.15, end * 3.4).applyMatrix4(r.matrixWorld);
        expect(foot.distanceTo(lip), `${chains} foot, turned ${turn}`).toBeLessThan(0.01);
        // The head is at the beam on the posts inboard of the hinge, the same place however the ramp lies.
        expect(Math.abs(head.z), `${chains} head inboard of the hinge`).toBeLessThan(Math.abs(r.position.z));
        expect(head.y - r.position.y, `${chains} head at the beam`).toBeCloseTo(2.9, 2);
        expect(head.x).toBeCloseTo(0, 6);
      }
    }
  });
});
