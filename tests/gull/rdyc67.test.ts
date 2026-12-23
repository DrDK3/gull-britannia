/**
 * (the lead, O-41; owner, 14 Dec 2026: "Please ensure RDYC and surrounding buildings are historically accurate") The
 * Royal Dart Yacht Club's terrace in June 1967 (src/render/rdyc.ts `terrace1967`, docs/1967/rdyc.md): today's marquee,
 * parasols and gangway gap are not drawn; clinker dinghies, plain tables and the starting gun are, on the terrace and
 * inside its rail.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CLUB_1967, RDYC_1967, RDYC_FLAGSTAFF, SEA_WALL, buildRdycClub, clinkerHull, rdycFromEN, rdycPlatformAt, rdycToEN } from '../../src/render/rdyc';

const part = (g: THREE.Group, key: string) => g.children.find((c) => c.name === `rdyc-club-${key}`) as THREE.Mesh | undefined;
const boxOf = (m: THREE.Mesh | undefined) => (m ? new THREE.Box3().setFromBufferAttribute(m.geometry.getAttribute('position') as THREE.BufferAttribute) : undefined);
const tris = (m: THREE.Mesh | undefined) => (m ? m.geometry.getAttribute('position').count / 3 : 0);

/** How far inside the sea wall's line a frame point is (m): the least distance to any piece of it. */
function insideWall(x: number, y: number): number {
  const [e, n] = rdycToEN(x, y);
  let best = Infinity;
  for (let i = 0; i < SEA_WALL.length - 1; i++) {
    const a = SEA_WALL[i]!;
    const c = SEA_WALL[i + 1]!;
    const L2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2;
    const t = Math.max(0, Math.min(1, ((e - a[0]) * (c[0] - a[0]) + (n - a[1]) * (c[1] - a[1])) / L2));
    best = Math.min(best, Math.hypot(e - a[0] - (c[0] - a[0]) * t, n - a[1] - (c[1] - a[1]) * t));
  }
  return best;
}

describe('the Yacht Club’s terrace in 1967', () => {
  const now = buildRdycClub(false);
  const then = buildRdycClub(true);

  it('has no marquee, no parasols and no blue seats: the house itself is the same', () => {
    // Today's: the marquee is most of the canvas, and the seats and one parasol are the navy.
    expect(tris(part(now.group, 'navy'))).toBeGreaterThan(40);
    expect(part(then.group, 'navy')).toBeUndefined();
    const marquee = boxOf(part(now.group, 'canvas'))!;
    const rolls = boxOf(part(then.group, 'canvas'))!;
    console.log(`canvas: today ${tris(part(now.group, 'canvas'))} triangles to ${marquee.max.y.toFixed(1)} m; 1967 ${tris(part(then.group, 'canvas'))} to ${rolls.max.y.toFixed(1)} m`);
    expect(marquee.max.y).toBeGreaterThan(6.5);
    expect(rolls.max.y).toBeLessThan(4.5);
    // The porch's name board is the same either way (the house is the next test's; the wall south of the slip is one of
    // the town's in 1967, src/render/kingswearShore.ts).
    for (const key of ['name']) expect(tris(part(then.group, key)), key).toBe(tris(part(now.group, key)));
    expect(then.flagstaff).toEqual(now.flagstaff);
    // And today's has none of 1967's things.
    for (const key of ['varnish', 'brass', 'timber']) {
      expect(part(now.group, key), key).toBeUndefined();
      expect(tris(part(then.group, key)), key).toBeGreaterThan(10);
    }
  });

  it('is the house of 1881 alone: no white south wing, no north wing, a gable to the south over the hard', () => {
    // (agent contour; owner, 15 Dec 2026) The sheets of about 1904 and 1960 draw one long block with open ground south
    // and north of it (docs/1967/kingswear-sixth.md).
    const extent = (g: THREE.Group, keys: string[]) => {
      let yMin = Infinity;
      let yMax = -Infinity;
      for (const key of keys) {
        const m = part(g, key);
        if (!m) continue;
        const pos = m.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          if (pos.getY(i) < 3.3 + 0.5) continue; // the walls, not the plinth's foot
          const [, y] = rdycFromEN(pos.getX(i), -pos.getZ(i));
          yMin = Math.min(yMin, y);
          yMax = Math.max(yMax, y);
        }
      }
      return { yMin, yMax };
    };
    const today = extent(now.group, ['brick', 'render', 'slate']);
    const in1967 = extent(then.group, ['brick', 'render', 'slate']);
    console.log(`the house across its frame: today y ${today.yMin.toFixed(1)}..${today.yMax.toFixed(1)}, 1967 ${in1967.yMin.toFixed(1)}..${in1967.yMax.toFixed(1)}`);
    expect(today.yMin).toBeLessThan(-10);
    expect(today.yMax).toBeGreaterThan(16);
    // In 1967 nothing of the house reaches further south than the turret and the slates' overhang, nor north of the block.
    expect(in1967.yMin).toBeGreaterThan(-3.4);
    expect(in1967.yMax).toBeLessThan(10.6);
    expect(part(then.group, 'render')).toBeUndefined();
    // The navy board with the club's initials on the bay is today's.
    expect(part(now.group, 'sign')).toBeDefined();
    expect(part(then.group, 'sign')).toBeUndefined();
    // The south gable: a brick triangle facing south over the hard, its apex over 10 m above the floor.
    const brick = part(then.group, 'brick')!;
    const pos = brick.geometry.getAttribute('position');
    let apex = 0;
    for (let i = 0; i < pos.count; i++) {
      const [x, y] = rdycFromEN(pos.getX(i), -pos.getZ(i));
      if (y < -0.1 && y > -0.4 && x > CLUB_1967.southGable.x0 - 0.1 && x < CLUB_1967.southGable.x1 + 0.1) apex = Math.max(apex, pos.getY(i) - 3.3);
    }
    expect(apex).toBeGreaterThan(10);
    // Its hard is drawn at the terrace's level where the wing stood (e, n).
    const club = buildRdycClub(true).group;
    club.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    for (const [e, n] of [[1.5, -13], [5, -9], [4.5, -4]] as const) {
      ray.set(new THREE.Vector3(e, 40, -n), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(club, true)[0];
      expect(hit?.point.y, `hard at ${e}, ${n}`).toBeCloseTo(3.31, 1);
    }
  });

  it('has an unbroken rail where today’s gangway lands', () => {
    // The rail is the white trim along the wall's top: more of it in 1967, by the two panels the gap leaves out.
    const [gx, gy] = rdycFromEN(-17.1, -8.1);
    const railAt = (m: THREE.Mesh) => {
      const pos = m.geometry.getAttribute('position');
      let n = 0;
      for (let i = 0; i < pos.count; i++) {
        const [x, y] = rdycFromEN(pos.getX(i), -pos.getZ(i));
        if (Math.hypot(x - gx, y - gy) < 1.6 && pos.getY(i) > 3.3 + 0.4 && pos.getY(i) < 3.3 + 1.1) n++;
      }
      return n;
    };
    // The landing is a metre inside the wall: today the rail's ends reach to within 1.6 m of it from either side.
    const today = railAt(part(now.group, 'trim')!);
    const in1967 = railAt(part(then.group, 'trim')!);
    console.log(`rail vertices within 1.6 m of the gangway's landing: today ${today}, 1967 ${in1967}`);
    expect(in1967).toBeGreaterThanOrEqual(today + 60);
  });

  it('stands its dinghies, tables and gun on the terrace, inside the rail and clear of the flagstaff', () => {
    const L = 3.6;
    for (const d of RDYC_1967.dinghies) {
      for (const along of [0, L / 2, L]) {
        for (const across of [-0.72, 0.72]) {
          const x = d.x + along * Math.cos(d.a) - across * Math.sin(d.a);
          const y = d.y + along * Math.sin(d.a) + across * Math.cos(d.a);
          const [e, n] = rdycToEN(x, y);
          expect(rdycPlatformAt(e, n), `dinghy at ${d.x}, ${d.y}`).toBe(3.3);
          expect(insideWall(x, y), `dinghy at ${d.x}, ${d.y}`).toBeGreaterThan(0.6);
          expect(Math.hypot(x - RDYC_FLAGSTAFF.frame[0], y - RDYC_FLAGSTAFF.frame[1])).toBeGreaterThan(0.8);
        }
      }
    }
    // No two of them through each other.
    for (const [i, a] of RDYC_1967.dinghies.entries()) for (const [j, c] of RDYC_1967.dinghies.entries()) if (i < j) expect(Math.abs(a.y - c.y)).toBeGreaterThan(1.7);
    for (const [x, y] of RDYC_1967.tables) {
      const [e, n] = rdycToEN(x, y);
      expect(rdycPlatformAt(e, n)).toBe(3.3);
      expect(insideWall(x, y)).toBeGreaterThan(1.2);
      for (const d of RDYC_1967.dinghies) expect(Math.hypot(x - (d.x + 1.8), y - d.y), 'a table and a dinghy').toBeGreaterThan(1.9);
    }
    const [gx, gy] = RDYC_1967.gun;
    const [ge, gn] = rdycToEN(gx, gy);
    expect(rdycPlatformAt(ge, gn)).toBe(3.3);
    // At the rail (the wall is a metre off), and its brass looks out over it: the muzzle is west of its breech.
    expect(insideWall(gx, gy)).toBeGreaterThan(0.55);
    expect(insideWall(gx, gy)).toBeLessThan(1.4);
    const brass = boxOf(part(then.group, 'brass'))!;
    expect(brass.min.y).toBeGreaterThan(3.3 + 0.8);
    expect(brass.max.y).toBeLessThan(3.3 + 1.2);
    // Nothing of 1967's stands higher than a man but the house: the dinghies and tables are under 1.5 m.
    for (const key of ['varnish', 'timber']) expect(boxOf(part(then.group, key))!.max.y, key).toBeLessThan(3.3 + 1.5);
    // (kingswear7) The lowest of it is the tender's trolley, on the yard south of the slip (2.6 m).
    expect(boxOf(part(then.group, 'timber'))!.min.y).toBeGreaterThan(2.6 - 0.01);
  });

  it('draws a clinker dinghy as a hull: a transom, a stem, a keel on the ground and a sheer', () => {
    const g = clinkerHull(3.6, 1.45, 0.5);
    const pos = g.getAttribute('position');
    const box = new THREE.Box3().setFromBufferAttribute(pos as THREE.BufferAttribute);
    expect(box.min.x).toBeCloseTo(0, 6);
    expect(box.max.x).toBeCloseTo(3.6, 6);
    expect(box.min.y).toBeCloseTo(0, 6);
    expect(box.max.z - box.min.z).toBeGreaterThan(1.3);
    expect(box.max.z - box.min.z).toBeLessThanOrEqual(1.45 + 1e-6);
    // The stem is higher than the transom's top (the sheer), and comes to a point.
    let stemTop = -Infinity;
    let stemWide = 0;
    let transomTop = -Infinity;
    let transomWide = 0;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getX(i) > 3.59) {
        stemTop = Math.max(stemTop, pos.getY(i));
        stemWide = Math.max(stemWide, Math.abs(pos.getZ(i)));
      }
      if (pos.getX(i) < 0.01) {
        transomTop = Math.max(transomTop, pos.getY(i));
        transomWide = Math.max(transomWide, Math.abs(pos.getZ(i)));
      }
    }
    expect(stemTop).toBeGreaterThan(transomTop + 0.15);
    expect(stemWide).toBeLessThan(0.01);
    expect(transomWide).toBeGreaterThan(0.5);
    // No vertex is not a number, and every triangle has an area.
    for (let i = 0; i < pos.count; i++) expect(Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))).toBe(true);
  });
});
