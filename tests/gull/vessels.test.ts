/**
 * Round "vessels" (O-68, second round): the ferries, the steamer and the ships lying still carry gear that is drawing
 * only and drawn close to. Each such mesh is a NearMesh (src/render/afloat/nearDetail.ts) whose first `solidCount`
 * vertices are the model as it was (what the measured shape reads), drawn alone beyond its range, under the water's
 * mirror and in a far shadow pass; the gear adds no mesh and no material; and a mooring line hangs below its chord.
 */
import * as THREE from 'three';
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

describe('ships: redrawn inside the outline they are measured by', () => {
  const SHIPS = MODELS.filter(([id]) => ['steamer', 'paddler', 'coaster', 'tanker', 'cardiff', 'greenway', 'dartmouth', 'berry', 'gilbert', 'tug'].includes(id));

  it('each is one mesh for the ship, her wheels in it unless she is under way, so she costs no more draws than she did', () => {
    for (const [id, make] of SHIPS) {
      const meshes = nears(make());
      expect(meshes.length, id).toBe(1);
      const ship = meshes[0]!;
      const u = ship.userData as { skip: number; solidCount: number; farCount: number };
      expect(u.skip, id).toBeGreaterThan(0);
      expect(u.solidCount, id).toBeGreaterThanOrEqual(u.skip);
      expect(u.farCount, id).toBeGreaterThan(u.solidCount);
    }
  });

  it('is drawn where she is solid: her deck, hatches and roofs are at the heights a gull stands at', () => {
    // Rays down on the drawn ship and on the measured outline, over the decks: the two tops agree to a hand.
    // (ships2) The Lower Ferry's float and No. 7 too, whose cars and people stand on what is solid.
    for (const [id, make] of [...SHIPS, ...MODELS.filter(([k]) => k === 'float' || k === 'bridge')]) {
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
      expect(all, id).toBeGreaterThan(({ greenway: 35, berry: 35, gilbert: 35, tug: 20 } as Record<string, number>)[id] ?? 90);
      expect(near / all, `${id}\n${off.join('\n')}`).toBeGreaterThan(id === 'greenway' ? 0.75 : id === 'berry' ? 0.82 : 0.86); // a small boat's rail and bulwarks are more of what is met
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
