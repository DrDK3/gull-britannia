import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ferryQueues, fixedDeckAt, floatingDeckAt, standingSpots, walkKeepOut } from '../../src/render/dart';
import { planDressing } from '../../src/render/dressing/plan';
import { inPlanting, planAvenueGardens } from '../../src/render/green/placeGreen';
import { BUSY, FILE_GROUND, inAreas, missionGround } from '../../src/render/period/crowd';
import { StreetLife } from '../../src/render/population';
import { peopleIdle } from '../../src/render/people';
import { setFlagMotionReduced } from '../../src/render/flagMotion';
import { notSolid } from '../../src/gull/view/heightCapture';
import { dressingInput, feetInput, realTownData } from '../fabric/realData';

/**
 * The townspeople where a gull flies (agent townsfolk; fresh-eyes review R-2): the real town's street built as
 * src/render/dart.ts builds it, and the people counted within 60 m of the eight busy places.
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

const near = (pts: [number, number][], e: number, n: number) => pts.filter((p) => Math.hypot(p[0] - e, p[1] - n) < 60).length;

/** Before this work (987e730), counted the same way: walkers at their start and everyone standing. */
const BEFORE: Record<'high' | 'low', number[]> = {
  high: [7, 10, 6, 6, 8, 12, 12, 13],
  low: [1, 8, 3, 0, 3, 7, 7, 7],
};

describe('the townspeople of a June Saturday', () => {
  const lives = { high: town('high'), low: town('low') };

  // Round 2 (lead's review, after the first round's four times read as a quiet town): roughly double that again,
  // and the lower preset (every software-rendered machine's) with the same standing crowd and fewer walkers. Both
  // are measured against the balanced preset's count before this work.
  it('fills the busy places: about eight times as many people as before, on both presets', () => {
    const before = BEFORE.high.reduce((a, b) => a + b, 0);
    const totals: Record<string, number> = {};
    for (const detail of ['high', 'low'] as const) {
      const life = lives[detail];
      const pts = life.peopleNow();
      const counts = BUSY.map((b) => near(pts, b.e, b.n));
      console.log(`${detail}: ${pts.length} people; ${BUSY.map((b, i) => `${b.name} ${BEFORE[detail][i]} -> ${counts[i]}`).join('; ')}; scenes ${JSON.stringify(life.counts.scenes)}`);
      const after = counts.reduce((a, b) => a + b, 0);
      totals[detail] = pts.length;
      expect(after / before).toBeGreaterThan(detail === 'high' ? 6 : 5);
      expect(after / before).toBeLessThan(12);
      // Every busy place has a crowd, and none is more than about 25 times as full as it was.
      counts.forEach((c, i) => {
        expect(c, BUSY[i]!.name).toBeGreaterThanOrEqual(detail === 'high' ? 40 : 30);
        expect(c, BUSY[i]!.name).toBeLessThan(Math.max(8, BEFORE.high[i]!) * 25);
      });
    }
    // People are solid (movers the gull collides with), so both presets have the same people, walkers included.
    expect(totals.low).toBe(totals.high!);
  });

  it('is the same each time (seeded)', () => {
    expect(town('low').peopleNow()).toEqual(lives.low.peopleNow());
  });

  it('stands nobody in a building, on the carriageway of a moving road or in the river', () => {
    const inside = (ring: readonly (readonly [number, number])[], e: number, n: number) => {
      let c = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ei, ni] = ring[i]!;
        const [ej, nj] = ring[j]!;
        if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) c = !c;
      }
      return c;
    };
    const life = lives.high;
    const still = (life as unknown as { still: { e: number; n: number; y: number; floating: boolean }[] }).still;
    let bad = 0;
    for (const s of still) {
      if (s.floating) continue;
      const box = rings.filter((r) => r.some(([e, n]) => Math.abs(e - s.e) < 40 && Math.abs(n - s.n) < 40));
      if (box.some((r) => inside(r, s.e, s.n))) {
        console.log('in a building', s.e.toFixed(1), s.n.toFixed(1));
        bad++;
      }
      // On a drawn surface (pavement, quay, deck) or dry ground, at its height.
      const want = surfaceAt(s.e, s.n);
      if (want !== undefined && Math.abs(want - s.y) > 0.05 && Math.abs(t.groundAt(s.e, s.n) - s.y) > 0.6) {
        console.log('off the surface', s.e.toFixed(1), s.n.toFixed(1), s.y.toFixed(2), want.toFixed(2));
        bad++;
      }
    }
    expect(bad).toBe(0);
  });

  it('stands nobody in the Gardens’ flower beds, sitting or standing', () => {
    const planting = planAvenueGardens([-305.8, 451.8]);
    for (const detail of ['high', 'low'] as const) {
      const still = (lives[detail] as unknown as { still: { e: number; n: number }[] }).still;
      const inBeds = still.filter((s) => inPlanting(planting, s.e, s.n, 0.25));
      expect(inBeds.map((s) => `(${s.e.toFixed(1)}, ${s.n.toFixed(1)})`), detail).toEqual([]);
      // And the Gardens are still sat in.
      expect(lives[detail].counts.scenes['deckchair'] ?? 0).toBeGreaterThanOrEqual(40);
    }
  });

  it('clears an operation’s ground: the parade route in File 2, the Cove in File 1', () => {
    const life = town('low');
    const all = life.peopleNow().length;
    const m2 = missionGround('m2', {});
    // (O-43) and the bandstand, where the garrison's folk band plays only in free flight and File 1.
    expect(m2.length).toBe(FILE_GROUND.m2!.length + 1);
    life.setCleared(m2);
    const pts = life.peopleNow();
    expect(pts.length).toBeLessThan(all);
    // Nobody standing on the parade's road or the stand (walkers in it are not drawn, and turn back at its edge).
    // handoff: (parade2) not the occasion's people (tests/gull/occasion.test.ts): they are drawn only while File 2 is played, behind its rope.
    const still = (life as unknown as { still: { e: number; n: number; cleared: boolean; occasion?: string }[] }).still.filter((s) => !s.cleared && !s.occasion);
    expect(still.filter((s) => inAreas(m2, s.e, s.n)).length).toBe(0);
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(-289, 20, -300);
    for (let i = 0; i <= 120; i++) life.update(i / 4, cam);
    expect(life.counts.drawn.near + life.counts.drawn.far).toBeGreaterThan(0);
    life.setCleared([]);
    expect(life.peopleNow().length).toBe(all);
    expect(missionGround('free', {})).toEqual([]);
  });

  it('draws the near ones in detail and the far ones plainly, and nobody beyond range', () => {
    const life = lives.high;
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(-300, 15, -420);
    life.update(0, cam);
    life.update(0.1, cam);
    const d = life.counts.drawn;
    expect(d.near).toBeGreaterThan(20);
    expect(d.far).toBeGreaterThan(d.near);
    cam.position.set(20000, 15, -20000);
    life.update(0.2, cam);
    expect(life.counts.drawn).toEqual({ near: 0, far: 0 });
  });

  // The collision bake reads the town's solid shape from everything drawn in the fixed scenery, less what it knows by
  // name not to be solid (src/gull/view/heightCapture.ts). The first bake after the crowd went in froze about a
  // hundred townspeople into the grid: posts 1 to 2 m high on the promenades, unseen wherever a file clears its
  // ground. Whatever the street adds is named here as solid furniture, or the bake must leave it out.
  it('is not baked into the solid town: people, the things they hold and the traffic are left out by name', () => {
    const SOLID = new Set(['benches', 'street-furniture', 'placards', 'parked-buses']);
    for (const life of [lives.high, lives.low]) {
      const names = new Set<string>();
      life.fixed.traverse((o) => {
        const m = o as THREE.Mesh & THREE.Line;
        // Lines (the wires) are never solid, whatever their name.
        if (o.name && (m.isMesh || o.children.length) && !m.isLine && o !== life.fixed) names.add(o.name);
      });
      expect([...names].some((n) => n.startsWith('townspeople'))).toBe(true);
      expect(names.has('crowd-things')).toBe(true);
      const undecided = [...names].filter((n) => !notSolid(n) && !SOLID.has(n));
      expect(undecided).toEqual([]);
      expect([...names].filter((n) => n.startsWith('townspeople') || n === 'crowd-things' || n === 'cars').every(notSolid)).toBe(true);
    }
    expect(notSolid('benches')).toBe(false);
  });

  // The bake reads the solid town at full detail, and every player's gull collides with that one bake. The benches
  // came from the one random stream after the traffic and the walkers, whose numbers go with the preset: so the lower
  // preset drew its benches (and stood its people) elsewhere, and a gull there landed through the benches it saw and
  // stood on ones it did not. The plan is now the same on both: found at the close-up round's bake, 9 December.
  it('has the same solid street on both presets: benches, furniture, placards and buses where the bake has them', () => {
    const solid = (life: StreetLife) => {
      const out = new Map<string, string[]>();
      life.fixed.traverse((o) => {
        const m = o as THREE.InstancedMesh;
        if (!m.isMesh || !['benches', 'street-furniture', 'placards', 'parked-buses'].includes(o.name)) return;
        const list: string[] = [];
        if (m.isInstancedMesh) {
          // Each bench where it stands and the way it faces, to the centimetre.
          const mat = new THREE.Matrix4();
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, mat);
            list.push(Array.from(mat.elements, (v) => v.toFixed(2)).join(' '));
          }
        } else {
          // A merged mesh's forms go with the preset; what it covers does not (to 0.3 m).
          m.geometry.computeBoundingBox();
          const b = m.geometry.boundingBox!;
          list.push([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map((v) => (Math.round(v / 0.3) * 0.3).toFixed(1)).join(' '));
        }
        out.set(o.name, list.sort());
      });
      return out;
    };
    const high = solid(lives.high);
    const low = solid(lives.low);
    // (The placards' bills need a canvas for their texture, which a test has not: they stand at listed places.)
    expect([...high.keys()].sort()).toEqual(['benches', 'parked-buses', 'street-furniture']);
    expect(high.get('benches')!.length).toBeGreaterThan(8);
    for (const [name, list] of high) expect(low.get(name), name).toEqual(list);
    // The people standing, sitting and waiting are the same people in the same places.
    const key = (p: readonly [number, number]) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
    expect(lives.low.standingNow().map(key).sort()).toEqual(lives.high.standingNow().map(key).sort());
    // Round "solids": both presets park the same vehicles in the same places (a parked car is solid to the gull).
    expect(lives.low.parkedAt.length).toBeGreaterThan(150);
    expect(lives.low.parkedAt.map(key)).toEqual(lives.high.parkedAt.map(key));
    expect(lives.low.parkedRest).toEqual(lives.high.parkedRest);
  });

  // Gull Britannia (agent agitprop): the garrison's news kiosks and poster columns are solid (dressing-solid, baked),
  // and the Premier's boards stand among the street's things: none of them in a parked vehicle, on a bench, against
  // the street's furniture or in the middle of a crowd, on either preset.
  it('stands the kiosks, the poster columns and the Premier’s boards clear of the vehicles, benches, furniture and people', () => {
    const ours = dressing.filter((p) => p.kind === 'kiosk' || p.kind === 'column' || (p.kind === 'board' && p.face?.startsWith('premier-')));
    expect(ours.filter((p) => p.kind === 'kiosk').length).toBeGreaterThanOrEqual(3);
    expect(ours.filter((p) => p.kind === 'column').length).toBeGreaterThanOrEqual(2);
    const half = (k: string) => (k === 'kiosk' ? 1.7 : k === 'column' ? 0.8 : 0.5);
    for (const detail of ['high', 'low'] as const) {
      const life = lives[detail];
      const inner = life as unknown as { plan: { furniture: { e: number; n: number; id: string }[] }; still: { e: number; n: number; cleared: boolean }[] };
      const benches: [number, number][] = [];
      life.fixed.traverse((o) => {
        const m = o as THREE.InstancedMesh;
        if (o.name !== 'benches' || !m.isInstancedMesh) return;
        const mat = new THREE.Matrix4();
        const v = new THREE.Vector3();
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, mat);
          v.setFromMatrixPosition(mat);
          benches.push([v.x, -v.z]);
        }
      });
      for (const p of ours) {
        const where = `${detail}: ${p.kind} ${p.face ?? ''} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`;
        const r = half(p.kind);
        // A parked vehicle is 4.5 m long at most: its middle well away.
        for (const [e, n] of life.parkedAt) expect(Math.hypot(e - p.e, n - p.n), `${where} and a vehicle at (${e.toFixed(1)}, ${n.toFixed(1)})`).toBeGreaterThan(r + 2.6);
        for (const [e, n] of benches) expect(Math.hypot(e - p.e, n - p.n), `${where} and a bench`).toBeGreaterThan(r + 1.3);
        for (const f of inner.plan.furniture) expect(Math.hypot(f.e - p.e, f.n - p.n), `${where} and a ${f.id}`).toBeGreaterThan(r + 0.8);
        for (const s of inner.still) expect(Math.hypot(s.e - p.e, s.n - p.n), `${where} and a person standing`).toBeGreaterThan(r + 0.2);
      }
    }
  });

  it('holds the idle movement still under reduced motion (walkers still walk)', () => {
    const life = lives.low;
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(-300, 15, -420);
    setFlagMotionReduced(true);
    life.update(1, cam);
    expect(peopleIdle.value).toBe(0);
    setFlagMotionReduced(false);
    life.update(1.1, cam);
    expect(peopleIdle.value).toBe(1);
  });
});
