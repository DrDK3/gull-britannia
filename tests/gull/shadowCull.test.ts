import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { castOnlyInto, setShadowCull, shadowCullFrame } from '../../src/render/shadowCull';

/** A camera 20 m up at the origin looking north (−z), and the sun from the south-west at 38°. */
function setup(mirror = false) {
  const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 25000);
  camera.position.set(0, 20, 0);
  camera.lookAt(0, 0, -100);
  camera.updateMatrixWorld();
  const el = (38 * Math.PI) / 180;
  const az = (225 * Math.PI) / 180; // towards the sun: south-west
  const toSun = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  const shadow = new THREE.DirectionalLight().shadow;
  // The map is read from 0 to 120 m deep (a near cascade).
  shadowCullFrame(camera, toSun.clone().negate(), [{ shadow, near: 0, far: 120 }], mirror);
  return { frustum: shadow.getFrustum(), toSun };
}

function box(x: number, y: number, z: number, s = 2): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s));
  m.position.set(x, y, z);
  m.updateMatrixWorld();
  return m;
}

/** An all-enclosing frustum, as a shadow camera's box that holds every caster. */
function wide(f: THREE.Frustum): THREE.Frustum {
  for (const p of f.planes) p.set(new THREE.Vector3(1, 0, 0), 1e9);
  return f;
}

describe('shadow caster culling (budget)', () => {
  it('keeps a caster in view and one just out of view whose shadow falls into it', () => {
    const { frustum, toSun } = setup();
    wide(frustum);
    expect(box(0, 1, -50).intersectsFrustum(frustum)).toBe(true);
    // 30 m up the sunlight from a point in view, behind the camera's near plane: its shadow lands in view.
    const p = new THREE.Vector3(0, 0, -15).addScaledVector(toSun, 30);
    expect(p.z).toBeGreaterThan(0); // behind the camera
    expect(box(p.x, p.y, p.z).intersectsFrustum(frustum)).toBe(true);
  });

  it('drops a caster behind the camera whose shadow falls further behind, and one far off to the side', () => {
    const { frustum } = setup();
    wide(frustum);
    expect(box(0, 1, 60).intersectsFrustum(frustum)).toBe(false);
    expect(box(-400, 1, -60).intersectsFrustum(frustum)).toBe(false);
  });

  it('drops a caster beyond the depth the map is read to', () => {
    const { frustum } = setup();
    wide(frustum);
    expect(box(0, 1, -300).intersectsFrustum(frustum)).toBe(false);
  });

  it('leaves the main view alone, and draws everything when turned off', () => {
    const { frustum } = setup();
    wide(frustum);
    const main = wide(new THREE.Frustum());
    expect(box(0, 1, 60).intersectsFrustum(main)).toBe(true);
    setShadowCull(false);
    expect(box(0, 1, 60).intersectsFrustum(frustum)).toBe(true);
    setShadowCull(true);
  });

  it('keeps a tall caster seen only in the water’s mirror while the mirror is drawn', () => {
    // High above, just beyond the top of the view (looking north and down a little): in the mirror it is in view.
    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 25000);
    camera.position.set(0, 5, 0);
    camera.lookAt(0, -2, -100);
    camera.updateMatrixWorld();
    const shadow = new THREE.DirectionalLight().shadow;
    const down = new THREE.Vector3(0, -1, 0.0001).normalize(); // noon: shadows straight down
    shadowCullFrame(camera, down, [{ shadow, near: 0, far: Infinity }], false);
    wide(shadow.getFrustum());
    const high = box(0, 80, -60, 4);
    expect(high.intersectsFrustum(shadow.getFrustum())).toBe(true); // its shadow falls straight down into view
    // A caster above the view whose shadow (straight down) lands behind the camera: dropped without the mirror…
    const behind = box(0, 60, 30, 4);
    expect(behind.intersectsFrustum(shadow.getFrustum())).toBe(false);
    // …and kept with it only if the mirrored view reaches it (it does not here: the mirror shows what is in front).
    shadowCullFrame(camera, down, [{ shadow, near: 0, far: Infinity }], true);
    expect(behind.intersectsFrustum(shadow.getFrustum())).toBe(false);
  });

  it('casts a mesh only into the cascades it is given, and keeps a stand-in out of the view', () => {
    const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 25000);
    camera.position.set(0, 20, 0);
    camera.lookAt(0, 0, -100);
    camera.updateMatrixWorld();
    const maps = [0, 1, 2].map((i) => ({ shadow: new THREE.DirectionalLight().shadow, near: [0, 180, 400][i]!, far: [200, 420, Infinity][i]! }));
    shadowCullFrame(camera, new THREE.Vector3(0.3, -0.8, 0.3).normalize(), maps, false);
    const f = maps.map((m) => wide(m.shadow.getFrustum()));
    const main = wide(new THREE.Frustum());
    const detailed = box(0, 1, -50, 400);
    const standIn = box(0, 1, -50, 400);
    castOnlyInto(detailed, 0b011);
    castOnlyInto(standIn, 0b100, true);
    expect(f.map((x) => detailed.intersectsFrustum(x))).toEqual([true, true, false]);
    expect(f.map((x) => standIn.intersectsFrustum(x))).toEqual([false, false, true]);
    expect(detailed.intersectsFrustum(main)).toBe(true);
    expect(standIn.intersectsFrustum(main)).toBe(false);
    setShadowCull(false);
    expect(f.map((x) => detailed.intersectsFrustum(x))).toEqual([true, true, true]);
    expect(standIn.intersectsFrustum(f[2]!)).toBe(false);
    setShadowCull(true);
  });
});
