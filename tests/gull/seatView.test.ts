/**
 * F-9: the crate under the courier at his lunch hung in the air above the field-kitchen lane after a file at another
 * tide. It was placed once, when the view was built, with the scene's water level of the last frame drawn; it is now
 * placed each frame, as every prop is.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Mission1 } from '../../src/gull/game/m1';
import { MissionView } from '../../src/gull/view/missionView';
import { m1World } from './m1world';

describe('F-9: a seat crate stands where its sitter sits, whatever the water did before', () => {
  it('follows the scene’s water level of the frame it is drawn in, not the one it was built in', () => {
    const m = new Mission1(m1World(), 7).init();
    // The view's water level, as gullScene keeps it: the last file's (File 3, low water) until a frame is drawn.
    let water = -2.42;
    const toScene = (e: number, n: number, h: number, out = new THREE.Vector3()) => out.set(e, h - water, -n);
    const view = new MissionView(m, toScene);
    const courier = m.watch.courier;
    // The first frame of File 1 is drawn at File 1's water.
    water = m.world.waterLevel;
    view.sync(1 / 60, new THREE.PerspectiveCamera());
    const near = view.group.children.filter((o) => Math.hypot(o.position.x - courier.pos.e, -o.position.z - courier.pos.n) < 0.2);
    expect(near.length).toBeGreaterThan(0);
    // On the ground he sits on: no more than the crate's own height above it.
    for (const o of near) expect(Math.abs(o.position.y + water - courier.pos.h)).toBeLessThan(0.6);
  });
});
