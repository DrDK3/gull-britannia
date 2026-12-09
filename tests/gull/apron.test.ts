/**
 * The Embankments' parking aprons (src/render/roads.ts, `setAprons`): tar at the carriageway's level under the bays
 * where cars stand nose to the river, in place of that side's kerb and pavement. Before them a bay car's back wheels
 * stood on the pavement and its front wheels on the quay beyond and below it (owner, 9 December: "Cars seem to have
 * tyres embedded in parking spaces").
 */
import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { WALL_KINDS, planDressing } from '../../src/render/dressing/plan';
import { BAY, BAY_HEAD, BAY_ROADS, embankmentBays, restOn, wheelsOf } from '../../src/render/period/street';
import { APRON_REACH, ROAD_STYLE, RoadNetwork } from '../../src/render/roads';
import { realTownData } from '../fabric/realData';

/** A straight Embankment running north, the river to the east of it: level quay, then the water. */
const ROAD_E = -286;
const roads = { roads: [{ c: 's', n: 'South Embankment', l: [[ROAD_E, 120], [ROAD_E, 260]] as [number, number][] }] };
const QUAY = 3;
const quay = (e: number) => (e < ROAD_E + 11 ? QUAY : -2);
const ground = (e: number, _n: number) => quay(e);
const names = new Set(['South Embankment']);
/** Not the bay across either end of this one road. */
const inside = (b: { n: number }) => b.n > 122 && b.n < 258;

function network(aprons: boolean, buildings?: [number, number][][]) {
  const net = new RoadNetwork(roads, ground);
  const bays = embankmentBays(roads.roads, (e, n) => Math.max(ground(e, n), net.surfaceAt(e, n) ?? -Infinity), buildings);
  if (aprons) net.setAprons(bays, names);
  const heightAt = (e: number, n: number) => {
    const s = net.surfaceAt(e, n);
    const a = net.apronAt(e, n);
    if (a !== undefined) return s === undefined ? a : Math.max(s, a);
    return s ?? ground(e, n);
  };
  return { net, bays, heightAt };
}

describe('the Embankment parking apron', () => {
  it('has bays all along the quay, their middles 5.6 m from the road, clear of the files', () => {
    const { bays } = network(false);
    expect(bays.length).toBeGreaterThan(30);
    for (const b of bays) expect(b.e).toBeCloseTo(ROAD_E + 3.5 + BAY.depth / 2, 1);
    for (let i = 1; i < bays.length; i++) expect(Math.abs(Math.abs(bays[i]!.n - bays[i - 1]!.n) - BAY.pitch)).toBeLessThan(0.05);
  });

  it('takes the kerb and pavement on the river side only, and is level with the carriageway', () => {
    const before = network(false);
    const after = network(true);
    const n = 200;
    const h = after.net.surfaceAt(ROAD_E, n)!;
    expect(h).toBeCloseTo(before.net.surfaceAt(ROAD_E, n)!, 6);
    // Before: a kerb to step up on both sides, and nothing called an apron.
    expect(before.net.surfaceAt(ROAD_E + 3.5, n)! - h).toBeCloseTo(ROAD_STYLE.kerb, 3);
    expect(before.net.apronAt(ROAD_E + 5, n)).toBeUndefined();
    // After: the river side is tar at the road's level out past the cars' noses.
    expect(after.net.surfaceAt(ROAD_E + 3.5, n)! - h).toBeCloseTo(0, 3);
    for (const lat of [3.5, 5, 7.7, BAY_HEAD]) expect(after.net.apronAt(ROAD_E + lat, n)! - h).toBeCloseTo(0, 3);
    expect(after.net.apronAt(ROAD_E + APRON_REACH + 0.3, n)).toBeUndefined();
    // The town side keeps its pavement.
    expect(after.net.surfaceAt(ROAD_E - 3.5, n)! - h).toBeCloseTo(ROAD_STYLE.kerb, 3);
    expect(after.net.apronAt(ROAD_E - 5, n)).toBeUndefined();
  });

  it('does not change where `surfaceAt` answers: who may stand where is planned from that', () => {
    const before = network(false);
    const after = network(true);
    for (let n = 125; n < 255; n += 1.7) {
      for (let lat = -9; lat <= 9; lat += 0.45) {
        expect(after.net.surfaceAt(ROAD_E + lat, n) === undefined, `at lat ${lat.toFixed(2)}, n ${n.toFixed(1)}`).toBe(before.net.surfaceAt(ROAD_E + lat, n) === undefined);
      }
    }
  });

  it('stands every bay car level, where without it the car pitched nose down off the pavement', () => {
    const before = network(false);
    const after = network(true);
    const w = wheelsOf(3.9, 1.5);
    const east = Math.PI / 2;
    let worstBefore = 0;
    // (This road ends in nothing: a bay across its very end has two wheels off the map. In the town a road ends in another.)
    for (const b of after.bays.filter(inside)) {
      const rest = restOn(after.heightAt, b.e, b.n, east, w.halfBase, w.halfTrack);
      expect(Math.abs(rest.pitch)).toBeLessThan(0.005);
      expect(Math.abs(rest.roll)).toBeLessThan(0.005);
      expect(rest.off).toBeLessThan(0.01);
      worstBefore = Math.min(worstBefore, restOn(before.heightAt, b.e, b.n, east, w.halfBase, w.halfTrack).pitch);
    }
    expect(worstBefore).toBeLessThan(-0.04);
  });

  it('is not laid under a house on the quay', () => {
    const house: [number, number][] = [[ROAD_E + 4, 180], [ROAD_E + 9, 180], [ROAD_E + 9, 200], [ROAD_E + 4, 200]];
    const { net, bays } = network(true, [house]);
    expect(bays.some((b) => b.n > 181 && b.n < 199)).toBe(false);
    expect(net.apronAt(ROAD_E + 6, 190)).toBeUndefined();
    expect(net.surfaceAt(ROAD_E + 3.5, 190)! - net.surfaceAt(ROAD_E, 190)!).toBeCloseTo(ROAD_STYLE.kerb, 3);
    // Either side of it the apron is there.
    expect(net.apronAt(ROAD_E + 6, 160)).toBeDefined();
    expect(net.apronAt(ROAD_E + 6, 220)).toBeDefined();
  });

  it('is drawn where it is stood on: tar under every bay, and no paving left over it', () => {
    const { net, bays } = network(true);
    const group = net.mesh(ground);
    let tar = 0;
    const apronN: number[] = [];
    const paving: [number, number][] = [];
    group.traverse((o) => {
      const g = (o as THREE.Mesh).geometry;
      if (!g?.getAttribute) return;
      const pos = g.getAttribute('position');
      const kind = g.getAttribute('aKind');
      if (!pos || !kind) return;
      for (let i = 0; i < pos.count; i++) {
        const k = Math.round(kind.getX(i));
        if (k === 7) {
          tar++;
          apronN.push(-pos.getZ(i));
        } else if (k === 2) paving.push([pos.getX(i), -pos.getZ(i)]);
      }
    });
    expect(tar).toBeGreaterThan(40);
    const n0 = Math.min(...apronN);
    const n1 = Math.max(...apronN);
    // Under every bay, with a wheel's room to spare at the ends.
    for (const b of bays.filter(inside)) expect(b.n - 1 > n0 && b.n + 1 < n1).toBe(true);
    // No paving on the river side along the apron (its ends may meet the apron's).
    expect(paving.filter(([e, n]) => e > ROAD_E && n > n0 + 0.1 && n < n1 - 0.1)).toHaveLength(0);
    // The town side's pavement runs on beside it.
    expect(paving.filter(([e, n]) => e < ROAD_E && n > n0 + 0.1 && n < n1 - 0.1).length).toBeGreaterThan(40);
  });
});

// ---- the real town: the dressing keeps out of the bays (a board in a bay is a board under a bumper).
describe('the dressing and the Embankments’ bays (the real town)', () => {
  const t = realTownData();
  const stand = (e: number, n: number) => Math.max(t.groundAt(e, n), t.net.surfaceAt(e, n) ?? -Infinity);
  const houses = t.features.buildings.filter((b) => b.r.length >= 3).map((b) => b.r as [number, number][]);
  t.net.setAprons(embankmentBays(t.roads.roads, stand, houses), new Set(BAY_ROADS));
  const apron = (e: number, n: number) => t.net.apronAt(e, n) !== undefined;
  const input = { buildings: t.features.buildings, roads: t.roads.roads, stand: (e: number, n: number) => Math.max(stand(e, n), t.net.apronAt(e, n) ?? -Infinity) };

  it('has aprons along both Embankments', () => {
    const marked = t.net.profiles.filter((p) => p.apron.some((a) => a !== 0)).map((p) => p.name);
    expect(new Set(marked)).toEqual(new Set(BAY_ROADS));
  });

  it('stands nothing on an apron, and still places everything it asks for', () => {
    const onApron = (plan: ReturnType<typeof planDressing>) => plan.pieces.filter((p) => !WALL_KINDS.has(p.kind) && apron(p.e, p.n)).map((p) => `${p.kind} ${p.face ?? ''} (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`);
    // Without being told of the aprons the plan puts boards in the bays: the fault this guards.
    expect(onApron(planDressing(input)).length).toBeGreaterThan(0);
    const plan = planDressing({ ...input, apron });
    expect(onApron(plan)).toEqual([]);
    expect(plan.missed).toEqual([]);
  });
});
