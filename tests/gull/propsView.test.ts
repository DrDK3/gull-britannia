import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ANNEX_A } from '../../src/gull/game/m3';
import { PropShop, boatLookOf, buildArtProp, buildBoat, propTexts } from '../../src/gull/view/props';
import { MudFlat } from '../../src/gull/view/mud';
import { gullGeometry } from '../../src/gull/view/gullModel';
import { Effects, LampGlows } from '../../src/gull/view/effects';

/** Every mesh under an object, its geometry's bounds in the object's frame. */
function meshesOf(o: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  o.updateMatrixWorld(true);
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) out.push(c as THREE.Mesh);
  });
  return out;
}

function finite(g: THREE.BufferGeometry): boolean {
  for (const name of ['position', 'normal', 'color', 'uv']) {
    const a = g.getAttribute(name);
    if (!a) return false;
    const arr = a.array as Float32Array;
    for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i]!)) return false;
  }
  return true;
}

describe('props', () => {
  const shop = new PropShop(propTexts(ANNEX_A.map((b, i) => ({ kind: b.kind, data: { name: b.name, colour: b.colour, aground: true, list: i + 1 } }))));

  it('a boat is one mesh, well formed, the size of the solids its mission gives it', () => {
    for (const [i, b] of ANNEX_A.entries()) {
      const p = { kind: b.kind, pos: { h: 0 }, data: { name: b.name, colour: b.colour, aground: true, list: i + 1 } };
      const boat = buildArtProp(p, shop)!;
      const meshes = meshesOf(boat);
      expect(meshes).toHaveLength(1);
      const g = meshes[0]!.geometry;
      expect(finite(g)).toBe(true);
      const box = new THREE.Box3().setFromObject(boat);
      // Within the hull's solid (1.7 m either side, 5 m fore and aft), give or take fenders, the boom and a masthead
      // swung out by the heel (the box is of the heeled bounds, a little large).
      expect(box.max.x).toBeLessThan(2.6);
      expect(box.min.x).toBeGreaterThan(-2.6);
      expect(box.min.z).toBeGreaterThan(-5.6);
      expect(box.max.z).toBeLessThan(6.0);
      // The deck where people stand, the wheelhouse roof where the gull does.
      const ray = new THREE.Raycaster(new THREE.Vector3(0, 10, -1.5), new THREE.Vector3(0, -1, 0));
      const roof = ray.intersectObject(boat, true)[0]!.point.y;
      const deck = b.kind === 'trawler' ? 1.0 : 0.95;
      expect(Math.abs(roof - (deck + 1.9))).toBeLessThan(0.08);
      ray.set(new THREE.Vector3(0.3, 10, 1.0), new THREE.Vector3(0, -1, 0));
      const onDeck = ray.intersectObject(boat, true)[0]!.point.y;
      expect(Math.abs(onDeck - deck)).toBeLessThan(0.2);
    }
  });

  it('a boat on the mud lies over on her bilge; afloat she is upright', () => {
    const b = ANNEX_A[8]!;
    const look = boatLookOf({ kind: 'crabber', data: { name: b.name, colour: b.colour, aground: true, list: 9 } });
    expect(look.dorothy).toBe(true);
    const aground = buildBoat(look, shop);
    const afloat = buildBoat({ ...look, aground: false }, shop);
    expect(Math.abs(aground.getObjectByName('heel')!.rotation.z)).toBeGreaterThan(0.03);
    expect(afloat.getObjectByName('heel')!.rotation.z).toBe(0);
  });

  it('a hull is planked right to the stem, and no triangle is half in a picture (review 10, B-1)', () => {
    // The planking's strip is the top eighth of the sheet and the plain colour one white spot near its foot. A triangle
    // with a corner on each is drawn from what lies between them, which is empty and so not drawn: the bow was a slot.
    const [wu, wv] = PropShop.WHITE;
    for (const [i, b] of ANNEX_A.entries()) {
      const p = { kind: b.kind, pos: { h: 0 }, data: { name: b.name, colour: b.colour, aground: false, list: i + 1 } };
      const g = meshesOf(buildArtProp(p, shop)!)[0]!.geometry;
      const pos = g.getAttribute('position');
      const uv = g.getAttribute('uv');
      const white = (k: number) => uv.getX(k) === wu && uv.getY(k) === wv;
      let mixed = 0;
      let stem = 0;
      for (let k = 0; k + 2 < pos.count; k += 3) {
        const w = [white(k), white(k + 1), white(k + 2)];
        if (w.some(Boolean) && !w.every(Boolean)) mixed++;
        // A planked triangle that reaches the middle line in the foremost metre and a half, above the water.
        const fore = [k, k + 1, k + 2].every((j) => pos.getZ(j) < -3.4 && pos.getY(j) > 0.2);
        const atStem = [k, k + 1, k + 2].some((j) => Math.abs(pos.getX(j)) < 0.05);
        if (fore && atStem && !w[0] && uv.getY(k) > 0.87) stem++;
      }
      expect(mixed, b.name).toBe(0);
      expect(stem, b.name).toBeGreaterThan(8);
    }
  });

  it('the shop works without a page (no names drawn, a white texel for everything)', () => {
    expect(shop.material.map).toBeNull();
    expect(PropShop.WHITE[0]).toBeGreaterThan(0.9);
    expect(propTexts([{ kind: 'crabber', data: { name: 'DOROTHY MAY' } }])).toContain('DOROTHY MAY');
  });
});

describe('mud', () => {
  it('covers the floor of the basin and not its walls, and takes footprints', () => {
    const top = (e: number, n: number) => (e < -336 || e > -295 || n < 370 || n > 418 ? 3.2 : -1.1);
    const mud = new MudFlat(top);
    const pos = mud.mesh.geometry.getAttribute('position');
    expect(pos.count).toBeGreaterThan(1500);
    for (let i = 0; i < pos.count; i++) {
      const e = pos.getX(i);
      const n = -pos.getZ(i);
      expect(e).toBeGreaterThanOrEqual(-337);
      expect(e).toBeLessThanOrEqual(-294);
      expect(n).toBeGreaterThanOrEqual(369);
      expect(n).toBeLessThanOrEqual(419);
      expect(pos.getY(i)).toBeLessThan(-0.9);
    }
    expect(mud.heightAt(-315, 392)).toBeCloseTo(-1.05, 1);
    expect(mud.heightAt(-500, 392)).toBeUndefined();
    for (let k = 0; k < 200; k++) mud.print(-315 + k * 0.1, 392, -1.05, 0, k % 2 ? 1 : -1);
    expect(mud.prints.count).toBe(160);
    mud.dispose();
  });
});

describe('the player gull reads', () => {
  it('has an outline shell, marked for the outline material, and the flock has none', () => {
    const hero = gullGeometry('hero');
    expect(hero.shell).toBeDefined();
    let shell = 0;
    for (const s of hero.shell!) shell += s;
    expect(shell).toBeGreaterThan(500);
    expect(gullGeometry('flock').shell).toBeUndefined();
  });
});

describe('effects', () => {
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
  camera.position.set(0, 2, 6);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();

  it('every effect lives a while, then is gone, and nothing is drawn when idle', () => {
    const fx = new Effects();
    const at = new THREE.Vector3();
    fx.splash(at, 0, 1);
    fx.dust(at, 1);
    fx.feathers(at, 1);
    fx.burst(at, new THREE.Vector3(0, 0, 1), 0.12);
    fx.steam(at, 0.05);
    fx.trail(at);
    fx.wind(camera, 1, new THREE.Vector3(0, 0, 20), 0.5);
    fx.update(1 / 60, camera);
    expect(fx.puffs.live).toBeGreaterThan(10);
    expect(fx.bits.live).toBeGreaterThan(5);
    expect(fx.rings.live).toBe(2);
    expect(fx.streaks.live).toBeGreaterThan(5);
    for (const m of [fx.puffs, fx.bits, fx.rings, fx.streaks]) expect(m.mesh.visible).toBe(true);
    for (let i = 0; i < 60 * 4; i++) fx.update(1 / 60, camera);
    for (const m of [fx.puffs, fx.bits, fx.rings, fx.streaks]) {
      expect(m.live).toBe(0);
      expect(m.mesh.visible).toBe(false);
    }
    const arr = fx.puffs.mesh.instanceMatrix.array as Float32Array;
    for (let i = 0; i < arr.length; i++) expect(Number.isFinite(arr[i]!)).toBe(true);
    fx.dispose();
  });

  it('reduced motion: fewer, and no wind streaks', () => {
    const loud = new Effects();
    const quiet = new Effects();
    quiet.quiet = true;
    for (const fx of [loud, quiet]) {
      fx.dust(new THREE.Vector3(), 1);
      fx.feathers(new THREE.Vector3(), 1);
      fx.wind(camera, 1, new THREE.Vector3(0, 0, 20), 0.5);
      fx.trail(new THREE.Vector3());
      fx.update(1 / 60, camera);
    }
    expect(quiet.puffs.live).toBeLessThan(loud.puffs.live * 0.6);
    expect(quiet.bits.live).toBeLessThan(loud.bits.live);
    expect(quiet.streaks.live).toBe(0);
  });

  it('lamplight shows only when it is dark', () => {
    const lamps = new LampGlows(4);
    lamps.set(0, 0, 4, 0, 0);
    lamps.update(camera);
    expect(lamps.group.children.every((c) => !c.visible)).toBe(true);
    lamps.level = 1;
    lamps.update(camera);
    expect(lamps.group.children.every((c) => c.visible)).toBe(true);
    lamps.dispose();
  });
});
