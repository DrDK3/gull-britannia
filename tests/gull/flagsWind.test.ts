/**
 * Every flag turns with the wind (the owner, 14 December 2026: "Please ensure all flags and ensigns are consistent and
 * change direction with the wind"). Two kinds were fixed on one bearing until then: the flags on the towers (Dartmouth
 * Castle's, St Saviour's, St Clement's), drawn as boxes, and the small ensigns at the sterns of the moored boats,
 * part of each boat's model. A tower's cloth is now flown by the dressing's flags with the garrison's own, and a
 * boat's by the moored fleet from her staff: this holds each to the wind, and to the one design.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FLEET_67 } from '../../src/gull/game/fleet67';
import { ENSIGN_FLAG, VARIANTS_1967, ensignGeometry, type EnsignAt } from '../../src/render/afloat/fleet1967';
import { BerthedFleet } from '../../src/render/berthed';
import { buildDressing } from '../../src/render/dressing/build';
import { Kit } from '../../src/render/landmarks';
import { churchPosts, towerCloths } from '../../src/render/landmarks67/churchPosts';
import { TOWER_FLAG, towerFlag } from '../../src/render/landmarks67/churches';

const DEG = Math.PI / 180;
/** The colours of every flag (src/render/occupationEnsigns.ts ENSIGN_INK), as the cloth's vertices carry them. */
const RED = new THREE.Color(0xb3261e);
const WHITE = new THREE.Color(0xf2efe6);
const BLUE = new THREE.Color(0x1c2f70);
const GOLD = new THREE.Color(0xf2c14e);
const same = (r: number, g: number, b: number, c: THREE.Color) => Math.abs(r - c.r) + Math.abs(g - c.g) + Math.abs(b - c.b) < 1e-4;

/** Where the wind blows to, as a unit vector in the scene (x east, z south): the wind comes from `fromDir` (rad, compass). */
const downwind = (fromDir: number) => new THREE.Vector3(-Math.sin(fromDir), 0, Math.cos(fromDir));

describe("a tower's flag", () => {
  const staff = { e: 120, n: -40, y: 30, height: 7 };
  const kit = new Kit();
  kit.fine = new Kit();
  towerFlag(kit, staff.e, staff.n, staff.y, staff.height, 'the test tower flagstaff');
  const cloth = towerCloths().find((c) => c.what === 'the test tower flagstaff')!;

  it('is a staff that is drawn and a post, and a cloth handed to the wind', () => {
    // The staff and its ball are drawing only (the fine kit), and nothing of the cloth is drawn with them: 8 sides
    // of staff and a small ball, where the box-built flag was 26 boxes more.
    expect(kit.pos.length).toBe(0);
    expect(kit.fine!.pos.length / 9).toBeLessThan(140);
    const post = churchPosts().find((p) => p.what === 'the test tower flagstaff')!;
    expect(post).toMatchObject({ e: staff.e, n: staff.n, ground: staff.y, height: staff.height });
    expect(cloth).toMatchObject({ e: staff.e, n: staff.n, w: TOWER_FLAG.w, h: TOWER_FLAG.h });
    // Hoisted close up under the ball, the whole cloth above a man's head on the tower's leads.
    expect(cloth.top).toBeCloseTo(staff.y + staff.height - 0.15, 2);
    expect(cloth.top - cloth.h - staff.y).toBeGreaterThan(2.2);
  });

  it('flies downwind of its staff whichever way the wind blows, with the garrison’s own', () => {
    const d = buildDressing({ buildings: [], roads: [], ground: () => 5, cloths: [cloth] });
    const flags = d.group.getObjectByName('dressing-flags') as THREE.Mesh;
    const all = flags.geometry.getAttribute('position');
    // The garrison's own flags stand at their fixed places even in an empty town; the tower's cloth is flown after
    // them, the last grid of 9 by 4 points in the one mesh.
    expect(all.count % 36).toBe(0);
    expect(all.count).toBeGreaterThan(36);
    const first = all.count - 36;
    const pos = { count: 36, at: (i: number) => new THREE.Vector3().fromBufferAttribute(all, first + i) };
    const pivot = new THREE.Vector3(cloth.e, cloth.top, -cloth.n);
    for (const from of [0, 60, 135, 225, 310]) {
      const fromDir = from * DEG;
      for (const time of [0, 1.3, 7.7]) {
        d.update(time, () => ({ fromDir, speed: 9 }));
        const mean = new THREE.Vector3();
        let far = 0;
        for (let i = 0; i < pos.count; i++) {
          const p = pos.at(i);
          mean.add(p);
          far = Math.max(far, p.distanceTo(pivot));
        }
        mean.divideScalar(pos.count).sub(pivot);
        const flat = new THREE.Vector3(mean.x, 0, mean.z);
        // The middle of the cloth lies downwind of the hoist, within the swing of a flag in a fresh breeze.
        expect(flat.length(), `from ${from}`).toBeGreaterThan(0.9);
        expect(flat.normalize().dot(downwind(fromDir)), `from ${from} at ${time}`).toBeGreaterThan(0.93);
        // The hoist stays on the staff: no point is further from its head than the cloth is long across.
        expect(far).toBeLessThan(Math.hypot(cloth.w, cloth.h) + 0.3);
      }
    }
    // In a calm it hangs: the middle of the cloth close in under the hoist.
    d.update(3, () => ({ fromDir: 0, speed: 0.2 }));
    const hang = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) hang.add(pos.at(i));
    hang.divideScalar(pos.count).sub(pivot);
    expect(Math.hypot(hang.x, hang.z)).toBeLessThan(0.6);
    expect(hang.y).toBeLessThan(-1);
  });
});

describe("a moored boat's ensign", () => {
  it('is not part of her model: a staff at her stern, and where the cloth is bent on', () => {
    let staffs = 0;
    VARIANTS_1967.forEach((v, i) => {
      const at = v.make().userData.ensign as EnsignAt | undefined;
      if (!at) return;
      staffs++;
      // On the centre line at her stern, above her deck, and of a size for her.
      expect(at.z, v.id).toBeGreaterThan(3.5);
      expect(at.y, v.id).toBeGreaterThan(1.0);
      expect(at.y, v.id).toBeLessThan(3.2);
      expect(at.k, v.id).toBeGreaterThanOrEqual(1);
      // The garrison's own (its launch, the sloop it requisitioned) wear the white ensign; everyone else, the old
      // pinnace in private hands among them, the harbour's red flag.
      expect(at.naval, v.id).toBe(FLEET_67[i]!.id === 'garrison-launch' || FLEET_67[i]!.id === 'requisitioned');
    });
    expect(staffs).toBeGreaterThan(12);
  });

  it('is the one design: the red flag, or the white ensign, with the Union Flag in the upper hoist', () => {
    for (const naval of [false, true]) {
      const g = ensignGeometry(naval);
      const pos = g.getAttribute('position');
      const col = g.getAttribute('color');
      const field = naval ? WHITE : RED;
      let canton = 0;
      let device = 0;
      let band = 0;
      for (let i = 0; i < pos.count; i++) {
        const [y, z] = [pos.getY(i), pos.getZ(i)];
        // The hoist is on the staff (z 0) and the fly runs out along +z; the cloth is as large as it is said to be.
        expect(z).toBeGreaterThanOrEqual(0);
        expect(z).toBeLessThanOrEqual(ENSIGN_FLAG.fly + 1e-6);
        expect(Math.abs(y)).toBeLessThanOrEqual(ENSIGN_FLAG.hoist / 2 + 1e-6);
        const [r, gg, b] = [col.getX(i), col.getY(i), col.getZ(i)];
        if (same(r, gg, b, BLUE) && y > -0.01) {
          // The Union Flag's blue is only in the upper hoist quarter.
          canton++;
          expect(z).toBeLessThanOrEqual(ENSIGN_FLAG.fly / 2);
          expect(y).toBeGreaterThanOrEqual(-1e-6);
        } else if (same(r, gg, b, BLUE)) band++;
        if (same(r, gg, b, naval ? RED : GOLD) && z > ENSIGN_FLAG.fly * 0.6) device++;
        expect(same(r, gg, b, field) || same(r, gg, b, BLUE) || same(r, gg, b, WHITE) || same(r, gg, b, RED) || same(r, gg, b, GOLD)).toBe(true);
      }
      expect(canton).toBeGreaterThan(0);
      expect(device).toBeGreaterThan(0);
      // The white ensign's blue band along its foot; the red flag has none.
      expect(band > 0).toBe(naval);
      // Both faces are in the cloth: half the triangles face each way.
      const nor = g.getAttribute('normal');
      let port = 0;
      for (let i = 0; i < nor.count; i++) if (nor.getX(i) < 0) port++;
      expect(port).toBe(nor.count / 2);
      // Each triangle is wound to face the way its skin lies, and the paint is over the field on both faces: a skin
      // wound the wrong way is not drawn, and the eye then sees the far face's plain field through the cloth (as the
      // first pictures had it: a red flag with nothing on it).
      const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < pos.count; i += 3) {
        a.fromBufferAttribute(pos, i);
        b.fromBufferAttribute(pos, i + 1).sub(a);
        c.fromBufferAttribute(pos, i + 2).sub(a);
        const faces = b.cross(c).x;
        expect(Math.sign(faces)).toBe(Math.sign(a.x));
        expect(Math.sign(nor.getX(i))).toBe(Math.sign(a.x));
        const isField = same(col.getX(i), col.getY(i), col.getZ(i), field) && Math.abs(Math.abs(a.x) - 0.002) < 1e-6;
        if (!isField) expect(Math.abs(a.x)).toBeGreaterThan(0.003);
      }
    }
  });

  it('flies downwind from her staff however she lies, and hangs in a calm', () => {
    const fleet = new BerthedFleet(8, 420, 3000, '1967');
    const sloop = FLEET_67.findIndex((t) => t.id === 'sloop-white');
    const pinnace = FLEET_67.findIndex((t) => t.id === 'garrison-launch');
    // Three boats lying three ways: bows north, bows east, and the garrison's launch bows south-west.
    const boats = [
      { n: 100, e: 0, heading: 0, length: 9, kind: 'yacht' as const, seed: 1, visible: true, variant: sloop },
      { n: 130, e: 20, heading: 90 * DEG, length: 8, kind: 'yacht' as const, seed: 2, visible: true, variant: sloop },
      { n: 160, e: -20, heading: 225 * DEG, length: 11, kind: 'motor' as const, seed: 3, visible: true, variant: pinnace },
    ];
    boats.forEach((b, i) => fleet.set(i, b));
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 20, -120);
    fleet.update(camera);
    expect(fleet.ensignsFlying).toEqual([2, 1]);
    const red = fleet.group.getObjectByName('berthed-ensigns') as THREE.InstancedMesh;
    const white = fleet.group.getObjectByName('berthed-ensigns-naval') as THREE.InstancedMesh;
    const m = new THREE.Matrix4();
    const fly = (mesh: THREE.InstancedMesh, i: number) => {
      mesh.getMatrixAt(i, m);
      return { fly: new THREE.Vector3().setFromMatrixColumn(m, 2), hoist: new THREE.Vector3().setFromMatrixColumn(m, 1), at: new THREE.Vector3().setFromMatrixPosition(m) };
    };
    for (const from of [20, 110, 200, 290]) {
      const fromDir = from * DEG;
      fleet.setWind(fromDir);
      fleet.update(camera);
      for (const time of [0.5, 4.2]) {
        fleet.updateVanes(undefined, 8, time);
        for (const [mesh, i] of [[red, 0], [red, 1], [white, 0]] as const) {
          const f = fly(mesh, i);
          const flat = new THREE.Vector3(f.fly.x, 0, f.fly.z).normalize();
          expect(flat.dot(downwind(fromDir)), `from ${from}`).toBeGreaterThan(0.97);
          // The hoist stays plumb on the staff, whatever the fly does.
          expect(f.hoist.clone().normalize().y).toBeCloseTo(1, 6);
        }
      }
    }
    // Each cloth is bent on at her own stern: aft of her middle by nearly half her length, above the water.
    boats.forEach((b, k) => {
      const f = fly(k < 2 ? red : white, k < 2 ? k : 0);
      const aft = new THREE.Vector3(-Math.sin(b.heading), 0, Math.cos(b.heading));
      const rel = f.at.clone().sub(new THREE.Vector3(b.e, 0, -b.n));
      expect(rel.dot(aft)).toBeGreaterThan(b.length * 0.38);
      expect(rel.dot(aft)).toBeLessThan(b.length * 0.6);
      expect(f.at.y).toBeGreaterThan(1.0);
    });
    // The garrison's is the larger flag.
    expect(fly(white, 0).hoist.length()).toBeGreaterThan(fly(red, 0).hoist.length() * 1.4);
    // In a calm the fly falls: it points down more than out.
    fleet.updateVanes(undefined, 0.3, 9);
    const calm = fly(red, 0).fly.normalize();
    expect(calm.y).toBeLessThan(-0.8);
    // Out of range she is a plain far model and flies nothing.
    camera.position.set(0, 20, -2000);
    fleet.update(camera);
    expect(fleet.ensignsFlying).toEqual([0, 0]);
  });
});
