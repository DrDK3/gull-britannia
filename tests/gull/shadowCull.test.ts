import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { castOnlyInto, castWholeOnlyInto, setShadowCull, shadowCullFrame } from '../../src/render/shadowCull';
import { tileMesh } from '../../src/render/tiles';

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

  it('keeps what is never culled by its bounds in every view, and out of the maps it is not given', () => {
    const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 25000);
    camera.position.set(0, 20, 0);
    camera.lookAt(0, 0, -100);
    camera.updateMatrixWorld();
    const maps = [0, 1, 2].map((i) => ({ shadow: new THREE.DirectionalLight().shadow, near: [0, 180, 400][i]!, far: [200, 420, Infinity][i]! }));
    shadowCullFrame(camera, new THREE.Vector3(0.3, -0.8, 0.3).normalize(), maps, false);
    // The maps' own frustums, not widened: the flock's stored bounds are a metre at the origin, behind every one of them.
    const f = maps.map((m) => m.shadow.getFrustum());
    for (const x of f) x.setFromProjectionMatrix(new THREE.Matrix4().makeOrthographic(-5, 5, 5, -5, 0.1, 10).multiply(new THREE.Matrix4().makeTranslation(0, 0, -5000)));
    const flock = box(0, 1, 9000, 1);
    flock.frustumCulled = false;
    castWholeOnlyInto(flock, 0b011);
    expect(flock.frustumCulled).toBe(true);
    expect(f.map((x) => flock.intersectsFrustum(x))).toEqual([true, true, false]);
    // A view that looks nowhere near its stored bounds still draws it.
    expect(flock.intersectsFrustum(new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().makeOrthographic(-1, 1, 1, -1, 0.1, 2)))).toBe(true);
    setShadowCull(false);
    expect(f.map((x) => flock.intersectsFrustum(x))).toEqual([true, true, true]);
    setShadowCull(true);
  });
});

/** Low houses spread over a square `span` metres a side, merged into one mesh (as the roofscape is). */
function flatTown(span: number, n = 400): THREE.Mesh {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(4, 6, 4);
    g.translate(((i * 37) % 100) / 100 * span - span / 2, 3, ((i * 61) % 100) / 100 * span - span / 2);
    geos.push(g);
  }
  const m = new THREE.Mesh(mergeGeometries(geos)!, new THREE.MeshStandardMaterial());
  m.name = 'town';
  return m;
}

/** A view from `up` metres over `c`, looking level to the north: it passes over whatever lies flat under it. */
function over(c: THREE.Vector3, up: number): THREE.Frustum {
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 25000);
  camera.position.set(c.x, c.y + up, c.z);
  camera.lookAt(c.x, c.y + up, c.z - 100);
  camera.updateMatrixWorld();
  return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
}

describe('a tile is culled by its box (the lead)', () => {
  it('leaves a wide flat tile out of a pass that only its sphere reaches, and keeps it where its triangles are', () => {
    setup(); // installs the culling
    const whole = flatTown(1200);
    const tiles = tileMesh(whole, 600, 100);
    expect(tiles).not.toBe(whole);
    tiles.updateMatrixWorld(true);
    let tried = 0;
    for (const t of tiles.children as THREE.Mesh[]) {
      const bs = t.geometry.boundingSphere!;
      if (bs.radius < 40) continue;
      tried++;
      // From 0.8 of its radius over its middle, looking level: the sphere is in the view, no triangle is.
      const above = over(bs.center, bs.radius * 0.8);
      setShadowCull(false);
      expect(t.intersectsFrustum(above)).toBe(true); // three.js's own test, by the sphere
      setShadowCull(true);
      expect(t.intersectsFrustum(above)).toBe(false);
      // From 2 m over its middle the houses in front are in the view.
      const among = over(bs.center, 2 - bs.center.y);
      expect(t.intersectsFrustum(among)).toBe(true);
    }
    expect(tried).toBeGreaterThan(4);
  });

  it('never drops a tile that has a triangle in the view (every tile, sixty views)', () => {
    setup();
    const tiles = tileMesh(flatTown(1200), 600, 100);
    tiles.updateMatrixWorld(true);
    const p = new THREE.Vector3();
    for (let k = 0; k < 60; k++) {
      const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 25000);
      camera.position.set(((k * 131) % 1400) - 700, 2 + ((k * 17) % 90), ((k * 71) % 1400) - 700);
      camera.lookAt(((k * 53) % 800) - 400, (k % 3) * 10, ((k * 29) % 800) - 400);
      camera.updateMatrixWorld();
      const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const t of tiles.children as THREE.Mesh[]) {
        if (t.intersectsFrustum(f)) continue;
        // Left out: then no corner of any of its triangles is in the view.
        const pos = t.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i++) expect(f.containsPoint(p.fromBufferAttribute(pos, i))).toBe(false);
      }
    }
  });

  it('leaves a mesh that is not a tile to three.js’s own test', () => {
    setup();
    const whole = flatTown(300);
    whole.updateMatrixWorld(true);
    whole.geometry.computeBoundingSphere();
    whole.geometry.computeBoundingBox();
    const bs = whole.geometry.boundingSphere!;
    expect(whole.intersectsFrustum(over(bs.center, bs.radius * 0.8))).toBe(true);
  });
});
