/**
 * Flags and names (the owner, 9 December 2026: "Please ensure flags hang and fly correctly, aligned with the
 * flagpoles. Some boat names don't bond to the hull; they seem to float."): a flag hangs from its hoist, which stays
 * on its staff whatever the wind does; a name is a strip that lies on the hull's own shell.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { nameStrip } from '../../src/render/afloat/ferries1967';
import { rds1967, rdsHull, rdsShell } from '../../src/render/afloat/riverboats1967';
import { nameArc } from '../../src/render/afloat/lying1967';
import { flagDroop, flagYaw, hangFlag } from '../../src/render/vane';
import { Kit, hull } from '../../src/render/vessels';

describe('a flag on its staff', () => {
  const HOIST = 0.4;
  const FLY = 0.8;
  const staffs: [string, THREE.Vector3 | undefined][] = [
    ['a plumb staff', undefined],
    ['an ensign staff raked aft', new THREE.Vector3(0, 1.3, 0.25).normalize()],
  ];
  for (const [name, staff] of staffs) {
    it(`on ${name}: the hoist lies along it and the fly streams downwind, in any wind`, () => {
      const pivot = new THREE.Group();
      const flag = new THREE.Object3D();
      pivot.add(flag);
      const up = staff ?? new THREE.Vector3(0, 1, 0);
      for (const fromDeg of [0, 70, 155, 225, 335])
        for (const speed of [0, 1.5, 5, 11]) {
          const { yaw, aws } = flagYaw((fromDeg * Math.PI) / 180, speed, 0.6, 0);
          const droop = flagDroop(aws);
          pivot.rotation.y = yaw;
          hangFlag(flag, yaw, droop, staff);
          pivot.updateMatrixWorld(true);
          // The foot of the hoist: that far down the staff from the head, exactly.
          const foot = new THREE.Vector3(0, -HOIST, 0).applyMatrix4(flag.matrixWorld);
          expect(foot.distanceTo(up.clone().multiplyScalar(-HOIST)), `${fromDeg}° ${speed} m/s`).toBeLessThan(1e-9);
          // The head of the fly: the cloth's length from the head of the hoist, fallen by the droop, and downwind.
          const fly = new THREE.Vector3(FLY, 0, 0).applyMatrix4(flag.matrixWorld);
          expect(fly.length()).toBeCloseTo(FLY, 9);
          expect(fly.y).toBeCloseTo(-FLY * Math.sin(droop), 9);
          expect(Math.atan2(-fly.z, fly.x)).toBeCloseTo(Math.atan2(Math.sin(yaw), Math.cos(yaw)), 9);
        }
    });
  }

  it('hangs down its staff in a calm and stands out from it in a breeze', () => {
    expect(flagDroop(0)).toBeGreaterThan(1.2);
    expect(flagDroop(8)).toBeLessThan(0.05);
  });
});

describe('a name on a hull', () => {
  // A hull with a fine entry and flared bows, like the river's passenger boats.
  const kit = new Kit();
  const L = 18;
  const h = hull(kit, {
    length: L, beam: 4.6, freeboard: 1.3, draft: 0.9, sheerBow: 0.5, sheerStern: 0.15, stemRake: 0.9, entry: 0.42, transom: 0.7, flare: 0.16,
    colours: { bottom: 0x3a1414, boot: 0x111111, topsides: 0xeeeeee, deck: 0x8a6a48 },
  });
  const built = kit.build('hull');
  built.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  /** The shell's outside at height y, station z, on one side (its x), by a ray from abeam. */
  const shellX = (side: number, y: number, z: number) => {
    ray.set(new THREE.Vector3(side * 20, y, z), new THREE.Vector3(-side, 0, 0));
    return ray.intersectObject(built, true)[0]?.point.x;
  };
  const z = -L * 0.3;
  const width = 4.2;

  it('lies on the planking from end to end, on both bows', () => {
    for (const side of [-1, 1]) {
      const p = nameStrip(h, z, width, 0.42, 0.42, side).getAttribute('position');
      expect(p.count).toBe(30);
      let most = 0;
      for (let i = 0; i < p.count; i++) {
        const x = shellX(side, p.getY(i), p.getZ(i));
        expect(x, `no shell abeam of point ${i}`).toBeDefined();
        const off = (p.getX(i) - x!) * side;
        // Outside the shell, never in it, and by no more than a coat of paint and the planking's facets.
        expect(off, `point ${i}`).toBeGreaterThan(0);
        most = Math.max(most, off);
      }
      expect(most).toBeLessThan(0.03);
    }
  });

  it('as a flat board at the sheer’s breadth it stood a hand or more off the bow (what it was)', () => {
    const y = h.sheer(z) - 0.42;
    const board = h.half(z) + 0.03;
    const forward = shellX(1, y, z - width / 2)!;
    expect(board - forward).toBeGreaterThan(0.1);
  });

  it('reads towards the bow on starboard and aft on port, and faces outboard', () => {
    for (const side of [-1, 1]) {
      const g = nameStrip(h, z, width, 0.42, 0.42, side);
      const p = g.getAttribute('position');
      const uv = g.getAttribute('uv');
      const n = g.getAttribute('normal');
      // The text's left end (u = 0) and right end (u = 1), along the hull.
      let left = 0;
      let right = 0;
      for (let i = 0; i < p.count; i++) {
        if (uv.getX(i) === 0) left = p.getZ(i);
        if (uv.getX(i) === 1) right = p.getZ(i);
        expect(n.getX(i) * side).toBeGreaterThan(0.5);
      }
      if (side > 0) expect(right).toBeLessThan(left);
      else expect(right).toBeGreaterThan(left);
    }
  });
});

describe('a name round a paddle box', () => {
  it('follows the rim, faces outboard and reads from left to right over the top on both sides', () => {
    for (const side of [-1, 1]) {
      const g = nameArc(1.3, 1.68, 2.25, side);
      const p = g.getAttribute('position');
      const uv = g.getAttribute('uv');
      const idx = g.getIndex()!;
      for (let i = 0; i < p.count; i++) {
        const r = Math.hypot(p.getY(i), p.getZ(i));
        expect(p.getX(i)).toBe(0);
        // On its radius (the foot of the letters inside, their heads outside) and above the sponson.
        expect(r).toBeCloseTo(uv.getY(i) ? 1.68 : 1.3, 6);
        expect(p.getY(i)).toBeGreaterThan(0.5);
        // The reader stands abeam: their right is the bow (-z) on starboard, the stern on port.
        const right = -side * p.getZ(i);
        if (Math.abs(uv.getX(i) - 0.5) > 1e-6) expect(Math.sign(right)).toBe(Math.sign(uv.getX(i) - 0.5));
      }
      // Every face turned outboard.
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      const c = new THREE.Vector3();
      for (let i = 0; i < idx.count; i += 3) {
        a.fromBufferAttribute(p, idx.getX(i));
        b.fromBufferAttribute(p, idx.getX(i + 1));
        c.fromBufferAttribute(p, idx.getX(i + 2));
        expect(b.sub(a).cross(c.sub(a)).x * side).toBeGreaterThan(0);
      }
    }
  });
});

describe("a river boat's saloon", () => {
  // The Dartmouth Castle's name had a white lump over its middle: her forward saloon, a plain box as wide as her deck
  // amidships, stood out through her topsides where the hull draws in to the bow. Seen from abeam, below her sheer,
  // nothing of her may stand outside her own hull.
  /** Her hull and houses (the kit's meshes), without her lights' sprites, which a ray cannot be cast at here. */
  const body = (boat: THREE.Group): THREE.Object3D => boat.children.find((c) => c.name === 'river-cruiser' || c.name === 'river-boat')!;
  const first = (o: THREE.Object3D, side: number, y: number, z: number): number => {
    const ray = new THREE.Raycaster(new THREE.Vector3(side * 12, y, z), new THREE.Vector3(-side, 0, 0), 0, 12);
    const hit = ray.intersectObject(o, true)[0];
    return hit ? side * hit.point.x : 0;
  };
  for (const [what, L, B] of [['Dartmouth Castle', 26.5, 6.1], ['Berry Castle', 20, 5], ['Cardiff Castle', 30.5, 6.4]] as const) {
    it(`the ${what}: no part of the saloon shows through the hull's side beside it`, () => {
      const kit = new Kit();
      // (ships2) Her hull as she is drawn: the old one is what she is measured by, and is not seen.
      const h = rdsShell(kit, rdsHull(new Kit(), L, B), L, B);
      const bare = kit.build('bare');
      const boat = body(rds1967(L, B, 3, false, ''));
      bare.updateMatrixWorld(true);
      boat.updateMatrixWorld(true);
      let n = 0;
      // The saloon's length (rds1967: 0.22 L about 0.25 L forward of amidships), clear of the tyres abaft it.
      for (let z = -0.36 * L; z <= -0.15 * L; z += 0.35)
        for (const side of [-1, 1])
          for (const down of [0.08, 0.3, 0.55, 0.8]) {
            const y = h.sheer(z) - down;
            const hullAt = first(bare, side, y, z);
            expect(hullAt).toBeGreaterThan(0.5);
            expect(first(boat, side, y, z), `z ${z.toFixed(2)} side ${side} ${down} m below the sheer`).toBeLessThan(hullAt + 0.002);
            n++;
          }
      expect(n).toBeGreaterThan(80);
    });
  }

  it('its sides stand within the deck all along, and as wide as before where the hull is full', () => {
    const L = 26.5;
    const B = 6.1;
    const kit = new Kit();
    const h = rdsHull(kit, L, B);
    const boat = body(rds1967(L, B, 3, false, 'DARTMOUTH CASTLE'));
    boat.updateMatrixWorld(true);
    // Above the bulwark the first thing a ray meets is the saloon's side.
    const wall = (z: number): number => {
      const ray = new THREE.Raycaster(new THREE.Vector3(12, h.deck(-0.25 * L) + 1.2, z), new THREE.Vector3(-1, 0, 0), 0, 12);
      return ray.intersectObject(boat, true)[0]!.point.x;
    };
    for (let z = -0.34 * L; z <= -0.16 * L; z += 0.4) {
      expect(wall(z)).toBeLessThan(h.deckHalf(z) + 0.01); // (ships2) the lights' frames stand proud of it by a finger
      expect(wall(z)).toBeGreaterThan(Math.min(B / 2 - 0.6, h.deckHalf(z) - 0.04) - 0.11); // (ships2) a light's glass is 7 cm in from the wall, and the wall is straight between its corners
    }
    expect(Math.abs(wall(-0.2 * L) - (B / 2 - 0.6))).toBeLessThan(0.08);
  });
});
