import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LOOKS, PeopleDraw, personPartsGeometry, type DrawnPerson } from '../../src/render/people';
import { ferryQueues, fixedDeckAt, floatingDeckAt, standingSpots, walkKeepOut } from '../../src/render/dart';
import { planDressing } from '../../src/render/dressing/plan';
import { BUSY, rowsOf } from '../../src/render/period/crowd';
import { StreetLife } from '../../src/render/population';
import { STATIONS } from '../../src/gull/game/survey';
import { dressingInput, feetInput, realTownData } from '../fabric/realData';

/**
 * Agent figures2 (fresh-eyes review S-5, "Lego people" at 2 to 4 m): the townspeople's close form. The same parts, joints
 * and options as the near form, so the same shader poses it and shows one hat at a time; rounder, and few enough
 * triangles that the dozens within a few metres of the camera cost little.
 */
const tris = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3;
// The part, the role and the option are one attribute's x, y and z (`aKind`: src/render/people.ts partsToGeometry).
const KIND = { aPart: 0, aRole: 1, aOpt: 2 } as const;
const values = (g: THREE.BufferGeometry, name: keyof typeof KIND) => {
  const a = g.getAttribute('aKind');
  const s = new Set<number>();
  for (let i = 0; i < a.count; i++) s.add(a.getComponent(i, KIND[name]));
  return [...s].sort((x, y) => x - y);
};
const box = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox!;
};

describe('the townspeople close to', () => {
  it('has a close form for every look: the same parts and options as the near form, rounder, at a bounded cost', () => {
    const counts: string[] = [];
    for (let look = 0; look < LOOKS.length; look++) {
      const near = personPartsGeometry(look, look);
      const fine = personPartsGeometry(look, look, true);
      expect(values(fine, 'aPart'), `look ${look}`).toEqual(values(near, 'aPart'));
      expect(values(fine, 'aOpt'), `look ${look}`).toEqual(values(near, 'aOpt'));
      expect(values(fine, 'aRole'), `look ${look}`).toEqual(values(near, 'aRole'));
      // The same figure: as tall (to a couple of centimetres) and no broader than a coat's width more.
      const a = box(near);
      const b = box(fine);
      expect(Math.abs(b.max.y - a.max.y), `look ${look}`).toBeLessThan(0.03);
      expect(b.max.x - b.min.x, `look ${look}`).toBeLessThan(a.max.x - a.min.x + 0.06);
      // Several times the near form's triangles, and few enough for dozens of them at once.
      expect(tris(fine) / tris(near), `look ${look}`).toBeGreaterThan(2.5);
      expect(tris(fine), `look ${look}`).toBeLessThan(4500);
      counts.push(`${LOOKS[look]!.name}: ${tris(near)} → ${tris(fine)}`);
    }
    console.log('triangles, near → close:\n  ' + counts.join('\n  '));
  });

  it('keeps each shape’s smooth normals close to, and the near form’s flat ones', () => {
    // Flat: the three normals of every triangle are the same. Smooth: most triangles of the head are not.
    const flatShare = (g: THREE.BufferGeometry) => {
      const n = g.getAttribute('normal');
      let flat = 0;
      for (let t = 0; t < n.count; t += 3) if (n.getX(t) === n.getX(t + 1) && n.getY(t) === n.getY(t + 1) && n.getZ(t) === n.getZ(t + 2)) flat++;
      return flat / (n.count / 3);
    };
    expect(flatShare(personPartsGeometry(1, 1))).toBeGreaterThan(0.95);
    expect(flatShare(personPartsGeometry(1, 1, true))).toBeLessThan(0.5);
  });

  it('draws the people nearest the camera in the close form, the rest as before, and only as many as it has room for', () => {
    const draw = new PeopleDraw(50, 60, 600, 'townspeople', 7, 3);
    const person = (look: number): DrawnPerson => ({ look, scale: 1, r: 0.5, g: 0.5, b: 0.5, tone: [0, 0, 0], phase: 0, rate: 0, act: 0, seed: 0.5 });
    draw.begin();
    for (const d of [2, 3, 4, 5, 6.5]) draw.push(person(1), 0, 0, 0, 0, d * d);
    draw.push(person(0), 0, 0, 0, 0, 9);
    draw.push(person(0), 0, 0, 0, 0, 20 * 20);
    draw.push(person(2), 0, 0, 0, 0, 200 * 200);
    draw.end();
    // Look 1: three close (its room), two near; look 0: one close, one near; one far.
    expect(draw.closeDrawn).toBe(4);
    expect(draw.drawn).toEqual({ near: 7, far: 1 });
    const byName = Object.fromEntries(draw.meshes.map((m) => [m.name, m.visible ? m.count : 0]));
    expect(byName['townspeople-close-1']).toBe(3);
    expect(byName['townspeople-near-1']).toBe(2);
    expect(byName['townspeople-close-0']).toBe(1);
    expect(byName['townspeople-near-0']).toBe(1);
    expect(byName['townspeople-far']).toBe(1);
    // With no close range, nobody is drawn close (and there are no close meshes).
    const plain = new PeopleDraw(10, 60, 600, 'townspeople');
    plain.begin();
    plain.push(person(1), 0, 0, 0, 0, 1);
    plain.end();
    expect(plain.closeDrawn).toBe(0);
    expect(plain.meshes.some((m) => m.name.includes('close'))).toBe(false);
  });
});

// ---- the crowd with one another (arrangeCrowd), on the real town as src/render/dart.ts builds it.
const t = realTownData();
const f = t.features;
const deckAt = fixedDeckAt(f);
const surfaceAt = (e: number, n: number) => deckAt(e, n) ?? t.net.surfaceAt(e, n);
const rings = f.buildings.filter((b) => b.r.length >= 3).map((b) => b.r);
const dressing = planDressing(dressingInput(t)).pieces;
const town = (detail: 'high' | 'low', arrange = true) =>
  new StreetLife({
    roads: t.roads,
    groundAt: t.groundAt,
    surfaceAt,
    standing: standingSpots(f),
    queues: ferryQueues(f),
    detail,
    era: '1967',
    buildings: rings,
    dressing,
    floatingAt: floatingDeckAt(f),
    apronAt: (e, n) => t.net.apronAt(e, n),
    ...feetInput(t),
    keepOut: walkKeepOut({ club: () => false, standAt: (e, n) => t.net.surfaceAt(e, n) ?? t.groundAt(e, n), deckAt }),
    arrange,
  });
const benches = (life: StreetLife) => {
  const out: string[] = [];
  life.fixed.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (!m.isInstancedMesh || o.name !== 'benches') return;
    const mat = new THREE.Matrix4();
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, mat);
      out.push(Array.from(mat.elements, (v) => v.toFixed(3)).join(' '));
    }
  });
  return out.sort();
};
const inBusy = (p: { e: number; n: number }) => BUSY.some((b) => Math.hypot(p.e - b.e, p.n - b.n) < 60);

describe('the crowd with one another', () => {
  const planned = town('high', false);
  const high = town('high');
  const low = town('low');

  it('moves no bench, on either preset: the benches are solid and the plan that places them is untouched', () => {
    const before = benches(planned);
    expect(before.length).toBeGreaterThan(8);
    expect(benches(high)).toEqual(before);
    expect(benches(low)).toEqual(before);
  });

  it('stands the same people within a couple of metres of where the plan put them, the same on both presets', () => {
    const a = planned.standingPoses();
    const b = high.standingPoses();
    expect(b.length).toBe(a.length);
    const far = b.filter((p, i) => Math.hypot(p.e - a[i]!.e, p.n - a[i]!.n) > 2.6);
    expect(far).toEqual([]);
    const key = (p: { e: number; n: number; facing: number }) => `${p.e.toFixed(2)},${p.n.toFixed(2)},${p.facing.toFixed(2)}`;
    expect(low.standingPoses().map(key).sort()).toEqual(b.map(key).sort());
  });

  it('stands them in twos and threes, not in rows: no more than three abreast facing the same way in the busy places', () => {
    // A queue for the ferry is a line by nature, and left out. Rows counted generously: four or more abreast, each
    // within 4 m of the next, facing within 30° of one another.
    const rows = (life: StreetLife, gap: number) => rowsOf(life.standingPoses(false).filter(inBusy), 4, gap, 1, 0.5);
    const report: string[] = [];
    for (const gap of [2.2, 4, 6]) {
      const before = rows(planned, gap);
      const after = rows(high, gap);
      report.push(`gap ${gap} m: ${before.length} rows ${JSON.stringify(before)} → ${after.length} ${JSON.stringify(after)}`);
      expect(after.length, `gap ${gap}`).toBeLessThan(Math.max(1, before.length));
    }
    console.log('rows of four or more in the busy places, planned → arranged:\n  ' + report.join('\n  '));
    expect(rows(high, 4)).toEqual([]);
  });

  it('keeps the survey’s stations as clear to land on as they were', () => {
    const near = (life: StreetLife) => STATIONS.map((s) => life.standingPoses().filter((p) => Math.hypot(p.e - s.e, p.n - s.n) < 2).length);
    const before = near(planned);
    near(high).forEach((k, i) => expect(k, STATIONS[i]!.id).toBeLessThanOrEqual(before[i]!));
  });
});
