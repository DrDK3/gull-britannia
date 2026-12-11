import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fixedDeckAt, ferryQueues, floatingDeckAt, standingSpots, walkKeepOut } from '../../src/render/dart';
import { planDressing } from '../../src/render/dressing/plan';
import { M2, RANKS, paradeE } from '../../src/gull/game/m2';
import { BUSY, COLUMN_LANE, LOOK, OCCASION_M2, inAreas, laneE, missionGround } from '../../src/render/period/crowd';
import { StreetLife } from '../../src/render/population';
import { setFlagMotionReduced } from '../../src/render/flagMotion';
import { dressingInput, feetInput, realTownData } from '../fabric/realData';

/**
 * File 2's occasion (agent parade2; fresh-eyes review R-10): the town turned out behind a rope for the Inspection,
 * drawn with the townsfolk's own machinery (src/render/period/crowd.ts planOccasion, src/render/population.ts).
 */
const t = realTownData();
const f = t.features;
const deckAt = fixedDeckAt(f);
const surfaceAt = (e: number, n: number) => deckAt(e, n) ?? t.net.surfaceAt(e, n);
const rings = f.buildings.filter((b) => b.r.length >= 3).map((b) => b.r);
const dressing = planDressing(dressingInput(t)).pieces;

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
    apronAt: (e, n) => t.net.apronAt(e, n),
    ...feetInput(t),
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
    // People are solid now (they are movers the gull collides with), so both presets plan the same crowd.
    expect(low.occasionCount).toBe(life.occasionCount);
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

  it('keeps the column’s lane and the band clear: nobody, no mast and no rope where the men march or play', () => {
    // The lane is the game's: three files 1.6 m apart about the crown of the road (paradeE), the length of the beat.
    const L = COLUMN_LANE;
    for (let n = 250; n <= 360; n += 5) expect(laneE(n), `the lane's middle at ${n}`).toBeCloseTo(paradeE(n), 6);
    expect(L.half).toBe(1.6);
    expect(L.n0).toBeLessThanOrEqual(M2.routeSouth);
    expect(L.n1).toBeGreaterThanOrEqual(M2.routeNorth);
    const inLane = (e: number, n: number, room: number) => n > L.n0 && n < L.n1 && Math.abs(e - laneE(n)) < L.half + room;
    for (const l of [life, low]) {
      l.setCleared(missionGround('m2', {}));
      l.setOccasion('m2');
      const pts = l.occasionNow();
      expect(pts.filter(([e, n]) => inLane(e, n, L.room)).length).toBe(0);
      // The band: the bandmaster and two ranks of four in the mouth of Raleigh Street. Nobody stands among them.
      const B = RANKS.band;
      const band: [number, number][] = [[RANKS.bandmaster.e, RANKS.bandmaster.n]];
      for (let r = 0; r < 2; r++) for (let f = 0; f < 4; f++) band.push([B.e - r * B.rank, B.n + (f - 1.5) * B.file]);
      for (const [be, bn] of band) expect(pts.filter(([e, n]) => Math.hypot(e - be, n - bn) < 1.3).length, `band man at ${be}, ${bn}`).toBe(0);
      l.setOccasion(undefined);
      l.setCleared([]);
    }
    for (const m of OCCASION_M2.masts) expect(inLane(m.e, m.n, L.room), `mast at ${m.e}, ${m.n}`).toBe(false);
    for (const line of OCCASION_M2.ropes) {
      const [[e0, n0], [e1, n1]] = line as [[number, number], [number, number]];
      for (let k = 0; k <= 20; k++) expect(inLane(e0 + ((e1 - e0) * k) / 20, n0 + ((n1 - n0) * k) / 20, L.room - 0.01), `rope from ${n0}`).toBe(false);
    }
    // And when the formation breaks, the men run about between the ropes, not through the town or the companies.
    // (The area's east and west are measured from the column's line.)
    for (let n = M2.chaosArea.nMin; n <= M2.chaosArea.nMax; n += 4) expect(paradeE(n) + M2.chaosArea.eMin, `at ${n}`).toBeGreaterThan(OCCASION_M2.kerbW(n) - 0.2 + 0.4);
    for (const c of RANKS.companies) {
      for (let i = 0; i < c.men; i++) {
        const n = c.n0 + i * RANKS.interval;
        expect(paradeE(n) + M2.chaosArea.eMax, `company man at ${n}`).toBeLessThan(RANKS.liningE(n) - 0.9);
      }
    }
  });

  it('leaves nothing in the air on the lower preset: every cup, cone and ball has its holder', () => {
    for (const l of [life, low]) {
      // (The occasion's people, and the garrison's men at their tea urns, groups from 2,000,000: agent garrison.)
      const groups = new Set((l as unknown as { still: { group: number; occasion?: string }[] }).still.filter((x) => x.occasion || x.group >= 2_000_000).map((x) => x.group));
      const things = (l as unknown as { crowdProps: { group: number }[] }).crowdProps.filter((x) => x.group >= 1_000_000);
      expect(things.length).toBeGreaterThan(8);
      expect(things.filter((x) => !groups.has(x.group)).length).toBe(0);
    }
  });
});
