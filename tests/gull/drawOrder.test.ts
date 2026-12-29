import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SkyDome } from '../../src/gull/view/skyDome';
import { WATER_MASK_ORDER } from '../../src/render/squibModel';
import { DRAW_ORDER, drawGroundLast } from '../../src/render/tiles';

/** (proof) The ground and the sky are the dearest pixels: they are worked out only where nothing stands before them. */
describe('the order the town is drawn in', () => {
  const mesh = (name: string) => Object.assign(new THREE.Mesh(), { name });
  it('is what stands, the roads, the ground, the sky, and then the water', () => {
    const root = new THREE.Group();
    const house = mesh('buildings');
    const late = Object.assign(mesh('landmark-fine'), { renderOrder: 1 });
    const roads = Object.assign(new THREE.Group(), { name: 'roads' }).add(mesh(''));
    const ground = Object.assign(new THREE.LOD(), { name: 'terrain-town' });
    ground.addLevel(mesh(''), 0);
    root.add(house, late, roads, ground);
    drawGroundLast(root);
    expect([house.renderOrder, late.renderOrder]).toEqual([0, 1]);
    expect(roads.children[0]!.renderOrder).toBe(DRAW_ORDER.roads);
    expect(ground.children[0]!.renderOrder).toBe(DRAW_ORDER.ground);
    // three.js sorts by a group's own order before anything else: it would put the ground after the water.
    expect([roads.renderOrder, ground.renderOrder]).toEqual([0, 0]);
    expect(new SkyDome().mesh.renderOrder).toBe(DRAW_ORDER.sky);
    const o = [0, DRAW_ORDER.roads, DRAW_ORDER.ground, DRAW_ORDER.sky, WATER_MASK_ORDER];
    expect(o).toEqual([...o].sort((a, b) => a - b));
  });
});
