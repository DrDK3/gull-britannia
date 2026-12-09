import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fixedDeckAt, ferryQueues, floatingDeckAt, standingSpots, walkKeepOut } from '../../src/render/dart';
import { planDressing } from '../../src/render/dressing/plan';
import { BUSY, LOOK, OCCASION_M2, inAreas, missionGround } from '../../src/render/period/crowd';
import { StreetLife } from '../../src/render/population';
import { setFlagMotionReduced } from '../../src/render/flagMotion';
import { realTownData } from '../fabric/realData';

/**
 * File 2's occasion (agent parade2; fresh-eyes review R-10): the town turned out behind a rope for the Inspection,
 * drawn with the townsfolk's own machinery (src/render/period/crowd.ts planOccasion, src/render/population.ts).
 */
const t = realTownData();
const f = t.features;
const deckAt = fixedDeckAt(f);
const surfaceAt = (e: number, n: number) => deckAt(e, n) ?? t.net.surfaceAt(e, n);
const rings = f.buildings.filter((b) => b.r.length >= 3).map((b) => b.r);
const dressing = planDressing({ buildings: f.buildings, roads: t.roads.roads, stand: (e, n) => Math.max(t.groundAt(e, n), t.net.surfaceAt(e, n) ?? -Infinity) }).pieces;

function town(detail: 'high' | 'low'): StreetLife {
  return new StreetLife({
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
    keepOut: walkKeepOut({ club: () => false, standAt: (e, n) => t.net.surfaceAt(e, n) ?? t.groundAt(e, n), deckAt }),
  });
}

type StillView = { e: number; n: number; occasion?: string; person: { look: number; act: number; seed: number } };
const stills = (life: StreetLife) => (life as unknown as { still: StillView[] }).still;
const near = (pts: [number, number][], e: number, n: number) => pts.filter((p) => Math.hypot(p[0] - e, p[1] - n) < 60).length;

describe('File 2’s occasion: the town behind the rope', () => {
  const life = town('high');
  const low = town('low');
  const before = life.peopleNow().length;

  it('is not there until File 2 is played, and goes home after', () => {
    expect(life.occasionNow().length).toBe(0);
    life.setCleared(missionGround('m2', {}));
    life.setOccasion('m2');
    const n = life.occasionNow().length;
    console.log(`occasion: ${n} people (balanced), ${life.occasionCount} planned; lower preset ${low.occasionCount}`);
    expect(n).toBeGreaterThan(220);
    expect(n).toBeLessThan(420);
    expect(low.occasionCount).toBeLessThan(life.occasionCount);
    expect(low.occasionCount).toBeGreaterThan(150);
    life.setOccasion(undefined);
    life.setCleared([]);
    expect(life.peopleNow().length).toBe(before);
  });

  it('makes the South Embankment the fullest place in the town while File 2 is played', () => {
    life.setCleared(missionGround('m2', {}));
    life.setOccasion('m2');
    const pts = life.peopleNow();
    const counts = BUSY.map((b) => near(pts, b.e, b.n));
    console.log(BUSY.map((b, i) => `${b.name} ${counts[i]}`).join('; '));
    const south = counts[BUSY.findIndex((b) => b.name === 'South Embankment')]!;
    for (let i = 0; i < BUSY.length; i++) if (BUSY[i]!.name !== 'South Embankment') expect(south, BUSY[i]!.name).toBeGreaterThan(counts[i]! * 1.5);
    life.setOccasion(undefined);
    life.setCleared([]);
  });

  it('keeps off the road, the stand, the peg, the chairs, the urn’s way and the sentries', () => {
    life.setOccasion('m2');
    const pts = life.occasionNow();
    expect(pts.filter(([e, n]) => inAreas(OCCASION_M2.keepOut, e, n, 0.3)).length).toBe(0);
    // The carriageway, between the kerbs (the column's road): nobody.
    expect(pts.filter(([e, n]) => e > OCCASION_M2.kerbW(n) - 0.2 && e < OCCASION_M2.kerbE(n) + 0.3 && n > 256 && n < 356).length).toBe(0);
    // Nobody in the river: everyone on dry ground.
    expect(pts.filter(([e, n]) => t.groundAt(e, n) < 2.3 && t.net.surfaceAt(e, n) === undefined).length).toBe(0);
    life.setOccasion(undefined);
  });

  it('puts the children at the front and the garrison off duty among them', () => {
    const occ = stills(life).filter((s) => s.occasion === 'm2');
    const kids = occ.filter((s) => s.person.seed < 0);
    const garrison = occ.filter((s) => s.person.look === LOOK.garrison);
    expect(kids.length).toBeGreaterThan(30);
    expect(garrison.length).toBeGreaterThan(10);
    // At the front: every child stands within a metre of a rope.
    const ropeE = (n: number) => [OCCASION_M2.kerbW(n) - 0.2, OCCASION_M2.kerbE(n) + 0.25];
    expect(kids.filter((k) => !ropeE(k.n).some((e) => Math.abs(k.e - e) < 1.0)).length).toBe(0);
  });

  it('stirs when the parade breaks, and not under reduced motion', () => {
    const occ = stills(life).filter((s) => s.occasion === 'm2');
    const acts = () => occ.map((s) => s.person.act).join();
    life.setOccasion('m2');
    const calm = acts();
    life.setOccasion('m2', true);
    const stirred = acts();
    expect(stirred).not.toBe(calm);
    life.setOccasion('m2', false);
    expect(acts()).toBe(calm);
    setFlagMotionReduced(true);
    life.setOccasion('m2', true);
    expect(acts()).toBe(calm);
    setFlagMotionReduced(false);
    life.setOccasion(undefined);
  });

  it('is drawn, and is the same each time (seeded)', () => {
    life.setOccasion('m2');
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(-289, 20, -300);
    life.update(0, cam);
    life.update(0.1, cam);
    expect(life.counts.drawn.near).toBeGreaterThan(200);
    const again = town('high');
    again.setOccasion('m2');
    expect(again.occasionNow()).toEqual(life.occasionNow());
    life.setOccasion(undefined);
  });

  it('leaves nothing in the air on the lower preset: every cup, cone and ball has its holder', () => {
    for (const l of [life, low]) {
      const groups = new Set((l as unknown as { still: { group: number; occasion?: string }[] }).still.filter((x) => x.occasion).map((x) => x.group));
      const things = (l as unknown as { crowdProps: { group: number }[] }).crowdProps.filter((x) => x.group >= 1_000_000);
      expect(things.length).toBeGreaterThan(8);
      expect(things.filter((x) => !groups.has(x.group)).length).toBe(0);
    }
  });
});
