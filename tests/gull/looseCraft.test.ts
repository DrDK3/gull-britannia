/**
 * (craft3; review 10, B-7) Nothing of the river's vessels, the helicopters or the trains hangs in the air: each model's
 * triangles in pieces, pieces within 5 cm of each other as one, and one piece in all (tests/gull/looseParts.ts). The
 * moored fleet and the street's vehicles are held the same way in craft.test.ts.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FLOTILLA } from '../../src/gull/game/flotilla';
import { STOCK } from '../../src/gull/game/trains';
import { heliGeometry } from '../../src/gull/view/heliModels';
import { leafInnerGeometry } from '../../src/gull/view/trainInside';
import { stockGeometry, stockNearGeometry } from '../../src/gull/view/trainModels';
import { rds1967 } from '../../src/render/afloat/ferries1967';
import { coaster1967, paddler1967, picket1967, tanker1967 } from '../../src/render/afloat/lying1967';
import { flotillaModel } from '../../src/render/afloat/patrol1967';
import { looseClusters } from './looseParts';

/** What is drawn of a model near to: no wake, no lamps' glows, the nearest level of a LOD. */
function drawn(root: THREE.Object3D): THREE.BufferGeometry[] {
  root.updateMatrixWorld(true);
  const out: THREE.BufferGeometry[] = [];
  const walk = (o: THREE.Object3D): void => {
    if (o.name === 'wake' || o.name === 'lights') return;
    if (o instanceof THREE.LOD) {
      walk(o.levels[0]!.object);
      return;
    }
    const m = o as THREE.Mesh;
    if (m.isMesh) out.push(m.geometry.clone().applyMatrix4(m.matrixWorld));
    o.children.forEach(walk);
  };
  walk(root);
  return out;
}

describe('craft3: nothing hangs in the air', () => {
  const patrol = FLOTILLA.find((v) => v.kind === 'patrol-183')!;
  const vessels: Record<string, () => THREE.Object3D> = {
    'Cardiff Castle': () => rds1967(30.5, 6.4, 3),
    'Greenway boat': () => rds1967(14, 5, 2),
    paddler: () => paddler1967(34.7, 8.5, false, 'KINGSWEAR CASTLE'),
    coaster: () => coaster1967(49, 8),
    tanker: () => tanker1967(40, 7.5),
    'patrol 183': () => flotillaModel(patrol, patrol.land),
    'picket boat': () => picket1967(11, 3.2),
  };
  for (const [name, make] of Object.entries(vessels)) it(name, () => expect(looseClusters(drawn(make()))).toEqual([]), 60_000);

  it('the helicopters', () => {
    for (const h of ['mi4', 'ka15'] as const) expect(looseClusters([heliGeometry(h, '12')]), h).toEqual([]);
  }, 60_000);

  it('the trains near to: their insides in them, and within the measured body', () => {
    for (const kind of Object.keys(STOCK) as (keyof typeof STOCK)[]) {
      const near = stockNearGeometry(kind);
      const plain = stockGeometry(kind);
      expect(looseClusters([near]), kind).toEqual([]);
      expect(near.getAttribute('position').count / 3, kind).toBeLessThanOrEqual(15_000);
      expect(plain.getAttribute('position').count / 3, kind).toBeLessThanOrEqual(2_400);
      const [a, b] = [plain.boundingBox!.clone().expandByScalar(0.01), near.boundingBox!];
      expect(a.containsBox(b), kind).toBe(true);
    }
    expect(leafInnerGeometry(0.05).getAttribute('position').count / 3).toBeLessThanOrEqual(300);
  }, 120_000);
});
