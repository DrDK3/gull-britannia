/**
 * The 1967 river's models (src/render/afloat/): each builds, has no broken vertices, stays within a triangle budget,
 * and No. 7 in the traffic is File 5's model, her waterline at y = 0.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FERRIES_1967, bridge1967 } from '../../src/render/afloat/ferries1967';
import { Lying1967 } from '../../src/render/afloat/lying1967';
import { NearMesh } from '../../src/render/afloat/nearDetail';
import { VARIANTS_1967 } from '../../src/render/afloat/fleet1967';
import { FREEBOARD } from '../../src/gull/game/m5ferry';
import type { VesselState } from '../../src/sim/env/traffic';

function stats(o: THREE.Object3D): { tris: number; meshes: number; bad: number } {
  let tris = 0;
  let meshes = 0;
  let bad = 0;
  // (ships2) Not what is measured and never drawn (Kit.solid).
  o.traverse((c) => {
    if (!(c instanceof THREE.Mesh) || !c.visible) return;
    meshes++;
    const g = c.geometry as THREE.BufferGeometry;
    const p = g.getAttribute('position');
    tris += ((g.index ? g.index.count : p.count) - ((c.userData.skip as number | undefined) ?? 0)) / 3;
    for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i]!)) bad++;
  });
  return { tris, meshes, bad };
}

/** Triangles drawn of `o` for an eye 10 m over `at`: each mesh by its own near distance and draw range. */
function seenFrom(o: THREE.Object3D, at: THREE.Vector3): number {
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(at.x, 10, at.z);
  cam.updateMatrixWorld(true);
  let n = 0;
  o.traverse((c) => {
    if (!(c instanceof THREE.Mesh) || !c.visible) return;
    const g = c.geometry as THREE.BufferGeometry;
    if (c instanceof NearMesh) c.onBeforeRender(null as never, null as never, cam, g);
    const all = g.index ? g.index.count : g.getAttribute('position').count;
    n += Math.max(0, Math.min(all - g.drawRange.start, g.drawRange.count)) / 3;
  });
  return n;
}

describe('the river’s models of June 1967', () => {
  it('builds the ferries, the vessels lying still and the moored fleet, without broken vertices and within budget', () => {
    const report: Record<string, { tris: number; meshes: number }> = {};
    const add = (name: string, o: THREE.Object3D, maxTris: number) => {
      const s = stats(o);
      report[name] = { tris: s.tris, meshes: s.meshes };
      expect(s.bad, name).toBe(0);
      expect(s.tris, name).toBeLessThan(maxTris);
    };
    add('float', FERRIES_1967.model('tug-float', 25, 10, 0)!, 30_000);
    add('tug', FERRIES_1967.tug(), 20_000);
    add('No. 7', FERRIES_1967.model('floating-bridge', 42, 12, 0)!, 60_000);
    add('Gilbert', FERRIES_1967.model('passenger-ferry', 17.6, 4.1, 0)!, 30_000);
    add('river boat', FERRIES_1967.model('river-cruiser', 30.5, 6.4, 0)!, 56_000);
    // (ships2) Her near shape has everyone aboard; far off she is under a tenth of it.
    expect(seenFrom(FERRIES_1967.model('river-cruiser', 30.5, 6.4, 0)!, new THREE.Vector3(120, 0, 0)), 'river boat far off').toBeLessThan(4_000);
    // (ships) The vessels lying still within the same 200,000, counted as an eye meets them: from beside each vessel in
    // turn, whole within a mesh's near distance and in her far shape beyond it (nearDetail.ts). Counted all near at once and with the
    // measured outlines that are never drawn, as this did before December's redrawing, they come to about 290,000.
    const lying = new Lying1967().group;
    lying.updateMatrixWorld(true);
    expect(stats(lying).bad, 'lying').toBe(0);
    const worst = Math.max(...lying.children.map((v) => seenFrom(lying, v.position)));
    report.lying = { tris: worst, meshes: stats(lying).meshes };
    expect(worst, 'lying').toBeLessThan(200_000);
    VARIANTS_1967.forEach((v, i) => add(`moored ${i} (${v.kind})`, v.make(), 8_000));
    console.log(report);
  });

  it('draws No. 7 once, as File 5 does, her deck a freeboard above the water', () => {
    const b = bridge1967();
    expect(b.getObjectByName('no7')!.position.y).toBe(FREEBOARD);
    // The traffic view takes 'ramp-…' and 'lights' as its own: none of hers carries those names.
    const names: string[] = [];
    b.traverse((o) => names.push(o.name));
    expect(names.filter((n) => n.startsWith('ramp-') || n === 'lights')).toEqual([]);
    expect(names).toContain('no7:ramp-k');
  });

  it('lowers the prow towards the slip at a berth and turns her paddles under way', () => {
    const b = bridge1967();
    const s = { kind: 'floating-bridge', ramp: 0, sog: 0 } as unknown as VesselState;
    FERRIES_1967.sync!(b, s, true, 0);
    expect(b.getObjectByName('no7:ramp-k')!.rotation.x).toBeLessThan(0);
    expect(b.getObjectByName('no7:ramp-d')!.rotation.x).toBeLessThan(0); // raised: its own end's sign
    const under = { kind: 'floating-bridge', ramp: 1, sog: 1 } as unknown as VesselState;
    FERRIES_1967.sync!(b, under, true, 1);
    const wheel = b.getObjectByName('no7')!.children.find((c) => c.name === 'wheel')!;
    expect(wheel.rotation.x).not.toBe(0);
  });

  it('carries no radar, no hazard chevrons and no modern hull on the moored fleet', () => {
    for (const v of VARIANTS_1967) {
      const names: string[] = [];
      v.make().traverse((o) => names.push(o.name));
      expect(names.join(' ')).not.toMatch(/radar|motor-cruiser|berthed-yacht/);
    }
  });
});
