/**
 * The lead, 14 December: a change to the town stays where it is made. The street's plans decide each place on a random
 * stream of its own (src/render/period/streams.ts). Before, one stream ran through the whole town, and a wall moved at
 * the Boat Float moved the benches at Bayard's Cove (the benches are solid: a bake, and the scripted flights with it).
 */
import { describe, expect, it } from 'vitest';
import { ferryQueues, fixedDeckAt, floatingDeckAt, standingSpots, walkKeepOut } from '../../src/render/dart';
import { planDressing } from '../../src/render/dressing/plan';
import { StreetLife, type StreetLifeOptions } from '../../src/render/population';
import { cm, nameKey, placeRng, placeSeed } from '../../src/render/period/streams';
import { dressingInput, feetInput, realTownData } from '../fabric/realData';

function street(change: (o: StreetLifeOptions) => StreetLifeOptions = (o) => o): StreetLife {
  const t = realTownData();
  const f = t.features;
  const deckAt = fixedDeckAt(f);
  return new StreetLife(
    change({
      roads: t.roads,
      groundAt: t.groundAt,
      surfaceAt: (e, n) => deckAt(e, n) ?? t.net.surfaceAt(e, n),
      standing: standingSpots(f),
      queues: ferryQueues(f),
      detail: 'high',
      era: '1967',
      buildings: f.buildings.filter((b) => b.r.length >= 3).map((b) => b.r),
      dressing: planDressing(dressingInput(t)).pieces,
      floatingAt: floatingDeckAt(f),
      railway: f.railway,
      apronAt: (e, n) => t.net.apronAt(e, n),
      ...feetInput(t),
      keepOut: walkKeepOut({ club: () => false, standAt: (e, n) => t.net.surfaceAt(e, n) ?? t.groundAt(e, n), deckAt }),
    }),
  );
}

type At = { e: number; n: number; what: string };

/** Everybody standing or sitting, every bench and everything held or set down, with what makes each who they are. */
function standingTown(street: StreetLife): At[] {
  const life = street as unknown as {
    still: { e: number; n: number; facing: number; occasion?: string; person: { look: number; act: number; seed: number; scale: number } }[];
    crowdProps: { id: string; e: number; n: number }[];
    fixed: StreetLife['fixed'];
  };
  const out: At[] = [];
  for (const s of life.still) {
    if (s.occasion) continue;
    out.push({ e: s.e, n: s.n, what: `person ${s.e.toFixed(2)} ${s.n.toFixed(2)} ${s.facing.toFixed(2)} ${s.person.look} ${s.person.act} ${s.person.seed.toFixed(4)} ${s.person.scale.toFixed(3)}` });
  }
  for (const p of life.crowdProps) out.push({ e: p.e, n: p.n, what: `${p.id} ${p.e.toFixed(2)} ${p.n.toFixed(2)}` });
  life.fixed.traverse((o) => {
    const m = o as unknown as { name: string; isInstancedMesh?: boolean; count: number; instanceMatrix: { array: ArrayLike<number> } };
    if (m.name !== 'benches' || !m.isInstancedMesh) return;
    const a = m.instanceMatrix.array;
    for (let i = 0; i < m.count; i++) out.push({ e: a[i * 16 + 12]!, n: -a[i * 16 + 14]!, what: `bench ${a[i * 16 + 12]!.toFixed(2)} ${(-a[i * 16 + 14]!).toFixed(2)}` });
  });
  return out;
}

/** What differs between two towns farther than `r` m from (e, n). */
function differsBeyond(a: At[], b: At[], e: number, n: number, r: number): string[] {
  const far = (x: At) => Math.hypot(x.e - e, x.n - n) > r;
  const A = new Set(a.filter(far).map((x) => x.what));
  const B = new Set(b.filter(far).map((x) => x.what));
  return [...[...A].filter((x) => !B.has(x)).map((x) => `gone: ${x}`), ...[...B].filter((x) => !A.has(x)).map((x) => `new: ${x}`)];
}

describe('a stream for every place', () => {
  it('gives a place its own seed, and another place another', () => {
    expect(placeSeed(7, 1, 2, 3)).toBe(placeSeed(7, 1, 2, 3));
    const seeds = new Set<number>();
    for (let what = 1; what <= 3; what++) for (let e = -5; e <= 5; e++) for (let n = -5; n <= 5; n++) seeds.add(placeSeed(99, what, cm(e * 0.01), cm(n * 0.01)));
    expect(seeds.size).toBe(3 * 11 * 11);
    expect(nameKey('The Quay')).not.toBe(nameKey('The Square'));
    // The first numbers of neighbouring places are spread over the whole range, not in step with one another.
    const firsts: number[] = [];
    for (let i = 0; i < 400; i++) firsts.push(placeRng(4242, 4, -300 + i * 0.01, 250).next());
    const mean = firsts.reduce((s, x) => s + x, 0) / firsts.length;
    expect(mean).toBeGreaterThan(0.44);
    expect(mean).toBeLessThan(0.56);
    let up = 0;
    for (let i = 1; i < firsts.length; i++) if (firsts[i]! > firsts[i - 1]!) up++;
    expect(up).toBeGreaterThan(160);
    expect(up).toBeLessThan(240);
  });

  const town = standingTown(street());

  it('leaves the rest of the town alone when a quay loses its standing spots', () => {
    const spots = standingSpots(realTownData().features);
    // The spot with the most others about it: the busiest quay.
    const c = spots.map((p) => ({ p, k: spots.filter((q) => Math.hypot(q.e - p.e, q.n - p.n) < 15).length })).sort((a, b) => b.k - a.k)[0]!.p;
    const without = standingTown(street((o) => ({ ...o, standing: (o.standing ?? []).filter((p) => Math.hypot(p.e - c.e, p.n - c.n) >= 15) })));
    expect(without.length).toBeLessThan(town.length);
    expect(differsBeyond(town, without, c.e, c.n, 30)).toEqual([]);
  }, 60_000);

  it('leaves the rest of the town alone when the ground at one rail is cut away', () => {
    // The North Embankment's rail well north of the Gardens, clear of every open place of the plan.
    const at = { e: -262, n: 560 };
    const cut = standingTown(street((o) => ({ ...o, groundAt: (e, n) => o.groundAt(e, n) - (Math.hypot(e - at.e, n - at.n) < 14 ? 6 : 0) })));
    const near = (x: At) => Math.hypot(x.e - at.e, x.n - at.n) < 14;
    // Something stood there, and no longer does.
    expect(town.filter(near).length).toBeGreaterThan(0);
    expect(differsBeyond(town, cut, at.e, at.n, 40)).toEqual([]);
  }, 60_000);

  it('plans the same town twice', () => {
    expect(differsBeyond(town, standingTown(street()), 0, 0, -1)).toEqual([]);
  }, 60_000);
});
