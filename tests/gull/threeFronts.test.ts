/**
 * The three fronts of agent houses2: the Royal Castle Hotel's ground floor (list entry 1218065), the Butterwalk's shopfronts
 * (1197516) and the Pannier Market's stone and slate (1297094): drawing only, near their walls, and few triangles.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { KIT_FACE, Kit, facing } from '../../src/render/landmarks';
import { landmarkFor } from '../../src/render/landmarks';
import { BUTTERWALK, buildWalkShops } from '../../src/render/landmarks67/butterwalk';
import { royalCastleDetails } from '../../src/render/landmarks67/details';
import { Front, ccw } from '../../src/render/landmarks67/front';
import { buildMarket } from '../../src/render/landmarks67/market';
import { realTownData } from '../fabric/realData';

const t = realTownData();
const ringOf = (id: string) => ccw(t.features.buildings.find((b) => landmarkFor(b.r)?.id === id)!.r);
/** Along and out of a front, and up, for every vertex of a kit. */
const inFront = (F: Front, pos: readonly number[]) => {
  const out: [number, number, number][] = [];
  for (let i = 0; i < pos.length; i += 3) {
    const [u, v] = F.uv(pos[i]!, -pos[i + 2]!);
    out.push([u, v, pos[i + 1]!]);
  }
  return out;
};

describe('the three fronts', () => {
  it('gives the Royal Castle a door and columns, a hand proud of its wall, in the thin kit alone', () => {
    const ring = ringOf('royal-castle-hotel');
    const kit = new Kit();
    kit.fine = new Kit();
    royalCastleDetails(kit, 2.3, 16, ring);
    const F = new Front(...facing(ring, 30, 130));
    const at = inFront(F, kit.fine.pos).filter(([, , y]) => y < 2.3 + 2.8);
    expect(at.length / 3).toBeGreaterThan(400);
    expect(kit.fine.pos.length / 9).toBeLessThan(2300);
    for (const [u, v, y] of at) {
      expect(u).toBeGreaterThan(-0.05);
      expect(u).toBeLessThan(F.length + 0.05);
      // The step alone comes further, and it is under the door's foot.
      expect(v).toBeLessThan(y < 2.3 + 0.51 ? 0.35 : 0.21);
    }
  });

  it("stands the Butterwalk's four shopfronts at the back of the walk, clear of the piers and of the way through", () => {
    const lod = buildWalkShops(['butterwalk-1', 'butterwalk-2', 'butterwalk-3', 'butterwalk-4'].map(ringOf));
    const mesh = lod.levels[0]!.object as THREE.Mesh;
    const pos = Array.from(mesh.geometry.getAttribute('position').array);
    const F = new Front(BUTTERWALK.a, BUTTERWALK.b);
    for (const [, v, y] of inFront(F, pos)) {
      expect(v).toBeGreaterThan(-BUTTERWALK.walk);
      expect(v).toBeLessThan(-BUTTERWALK.walk + 0.45);
      expect(y).toBeLessThan(BUTTERWALK.walkTop + 0.001);
    }
    expect(pos.length / 9).toBeLessThan(2300);
    expect(lod.name).toBe('near-things');
  });

  it('lays the Pannier Market in rubble and slate, and moves none of it', () => {
    const kit = new Kit();
    const open = new Kit();
    buildMarket(kit, open, t.groundAt, []);
    const share = (k: Kit, f: number) => k.face.filter((x) => x === f).length;
    expect(share(kit, KIT_FACE.rubble)).toBeGreaterThan(300);
    expect(share(kit, KIT_FACE.slate)).toBeGreaterThan(20);
    expect(share(open, KIT_FACE.slate)).toBeGreaterThan(20);
    expect(kit.named).toBeUndefined();
  });
});
