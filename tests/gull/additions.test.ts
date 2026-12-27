/**
 * The additions of June 1967 (src/gull/game/additions67.ts, src/render/additions67/; owner, O-98): each stands clear of
 * everything the river and the garrison already have, its people stand on it or on the ground as drawn, what is drawn of
 * it is what is solid of it, and it is the same on both presets. No bake is needed to run this: the lists are the plan's.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { data1967, ferryTracks, moorings1967 } from '../../src/gull/view/era1967';
import { FIXED_AFLOAT_1967, LANDINGS_CLEAR_1967, mooredPoses, swingPoses, trotSweep, hullsOverlap, type Footprint } from '../../src/gull/view/river1967';
import { mooringTrot } from '../../src/sim/env/trots';
import { ADDITION_FOLK, ADDITION_GROUP, ADDITION_LINES, ADDITION_PLACES, ADDITION_SHAPES, FLYING_BOAT, HB_BANK, HB_PLANK, HOUSEBOAT, NET_BEACH, NET_BOAT, netAt, additionFolkAt, additionFoot, additionsAfloatList, additionsList, placeAt, type AdditionId } from '../../src/gull/game/additions67';
import { ADDITION_MODELS } from '../../src/render/additions67';
import { made } from '../../src/render/additions67/kit67';
import { HELI_STATIONS } from '../../src/gull/game/helicopters';
import { S197_TRACK } from '../../src/gull/game/m6route';
import { steamerRound, steamerWay } from '../../src/gull/game/steamer';
import { insideSolid2d } from '../../src/gull/game/world';
import { listSolids } from '../../src/gull/game/scenery';
import { notBaked, realTown } from './realtown';
import { riverData } from './riverData';
import { realTownData } from '../fabric/realData';
import { streetOf } from './sceneryPlans';

const R = riverData();
const IDS = Object.keys(ADDITION_PLACES) as AdditionId[];
const AFLOAT = IDS.filter((id) => ADDITION_MODELS[id].afloat);

/** A place's solid parts on the map, as footprints. */
function footprints(id: AdditionId): (Footprint & { y0: number; y1: number })[] {
  const p = ADDITION_PLACES[id];
  return ADDITION_SHAPES[id]().b.map(([x0, x1, z0, z1, y0, y1]) => {
    const [e, n] = placeAt(p, (x0! + x1!) / 2, (z0! + z1!) / 2);
    return { id, e, n, heading: p.heading, length: z1! - z0!, beam: x1! - x0!, y0: y0!, y1: y1! };
  });
}

const ground = (e: number, n: number) => realTownData().groundAt(e, n);
/** The ground in a place's own frame, from its foot, as the drawing is given it. */
const groundIn = (id: AdditionId) => (x: number, z: number) => (ADDITION_MODELS[id].afloat ? 0 : ground(...placeAt(ADDITION_PLACES[id], x, z)) - additionFoot(id, ground));
const drawn = (id: AdditionId, near: boolean) => made(ADDITION_MODELS[id].draw, near, groundIn(id));

function town() {
  const w = realTown();
  for (const l of [additionsAfloatList(), additionsList(ground)]) w.addScenery(listSolids(notBaked(l)));
  return w;
}

describe('the additions of 1967', () => {
  it('lie afloat clear of the moorings, the ferries, the vessels, the aircraft’s stations and S-197', () => {
    const f = data1967(R.data).features!;
    const w = realTown();
    const others: Footprint[] = [...FIXED_AFLOAT_1967, ...ferryTracks(f)];
    for (const m of moorings1967(f, R.geo)) others.push(...(mooringTrot(m) !== undefined ? [trotSweep(m) ?? mooredPoses(m, undefined)[0]!] : swingPoses(m)));
    for (const id of AFLOAT) for (const b of footprints(id)) {
      const wide = { ...b, length: b.length + 3, beam: b.beam + 3 };
      const hit = others.filter((o) => Math.hypot(o.e - b.e, o.n - b.n) < 60 && hullsOverlap(wide, o));
      expect(hit.map((o) => o.id), `${id} at (${b.e.toFixed(0)}, ${b.n.toFixed(0)})`).toEqual([]);
      for (const s of Object.values(HELI_STATIONS)) expect(Math.hypot(s.e - b.e, s.n - b.n), `${id}: a helicopter's station`).toBeGreaterThan(27 + b.length / 2);
      for (const p of [...steamerRound(), ...steamerWay()]) expect(Math.hypot(p.e - b.e, p.n - b.n), `${id}: the Duke's round`).toBeGreaterThan(12);
      for (let t = 0; t < S197_TRACK.length; t += 3) { const p = S197_TRACK.at(t); if (Math.hypot(p.e - b.e, p.n - b.n) < 15) throw new Error(`${id}: S-197's way at ${t}`); }
      expect(b.y1, `${id}: under the mast ceiling`).toBeLessThan(20);
      for (const { ring, name } of LANDINGS_CLEAR_1967) expect(ring.every(([e, n]) => Math.hypot(e - b.e, n - b.n) > 15), `${id}: ${name}`).toBe(true);
      expect(w.inPlay(b.e, b.n), `${id}: in the play area`).toBe(true);
    }
  }, 300_000);

  it('floats the flying boat at low water', () => {
    for (const b of footprints('flying-boat')) expect(R.geo.bedElevation(b.n, b.e)).toBeLessThan(-5);
  });

  it('stands ashore on open ground: no road, no building, no tree, nothing of the scenery’s, and level under what stands level', () => {
    const w = realTown();
    const net = realTownData().net;
    for (const id of ['kitchen', 'carrier', 'net-beach'] as const) for (const b of footprints(id)) {
      for (const [x, z] of [[0, 0], [b.beam / 2, b.length / 2], [-b.beam / 2, b.length / 2], [b.beam / 2, -b.length / 2], [-b.beam / 2, -b.length / 2]] as const) {
        const [e, n] = placeAt(b, x, z);
        const g = ground(e, n);
        expect(net.surfaceAt(e, n), `${id}: a road at (${e.toFixed(0)}, ${n.toFixed(0)})`).toBeUndefined();
        expect(w.cellTop(e, n) - g, `${id}: something over (${e.toFixed(0)}, ${n.toFixed(0)})`).toBeLessThan(id === 'net-beach' ? 0.9 : 0.5);
        if (id !== 'net-beach') expect(Math.abs(g - additionFoot(id, ground)), `${id}: level`).toBeLessThan(0.25);
        expect(w.sceneryNear(e, n, 1.5).filter((s) => s.group !== id && s.h1 > g + 0.2).length, `${id}: a solid by (${e.toFixed(0)}, ${n.toFixed(0)})`).toBe(0);
      }
    }
  });

  it('settles the houseboat in her mud, her deck over the highest water, her plank on the bank', () => {
    for (let z = -9; z <= 10; z += 3) for (const x of [-2, 0, 2]) {
      const [e, n] = placeAt(HOUSEBOAT, x, z);
      const g = ground(e, n);
      expect(g, `the bed at ${x}, ${z}`).toBeLessThan(HOUSEBOAT.h + 0.2);
      if (x === 0 && Math.abs(z) < 5) expect(HOUSEBOAT.h - 1.05 - g, `daylight under her at ${z}`).toBeLessThan(0.1);
    }
    expect(HOUSEBOAT.h + 1.36).toBeGreaterThan(2.45);
    const [e, n] = placeAt(HOUSEBOAT, HB_PLANK.x1, HB_PLANK.z);
    expect(Math.abs(HOUSEBOAT.h + HB_BANK - ground(e, n))).toBeLessThan(0.15);
    expect(realTown().inPlay(HOUSEBOAT.e, HOUSEBOAT.n)).toBe(true);
  });

  it('floats the net’s boat, and has the head rope’s end on the beach', () => {
    for (const b of footprints('net-boat')) expect(ground(b.e, b.n)).toBeLessThan(-1.8);
    const [x, z] = netAt(1);
    const [e, n] = placeAt(NET_BOAT, x, z);
    expect(Math.hypot(e - NET_BEACH.e, n - NET_BEACH.n)).toBeLessThan(1.5);
    expect(ground(NET_BEACH.e, NET_BEACH.n)).toBeGreaterThan(2);
  });

  it('draws what is solid: no solid part stands out of its drawing, and none of the drawing’s bulk is without one', () => {
    for (const id of IDS) {
      const g = { near: drawn(id, true), far: drawn(id, false) };
      const boxes = ADDITION_SHAPES[id]().b;
      const all = new THREE.Box3();
      for (const [x0, x1, z0, z1, y0, y1] of boxes) all.union(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
      for (const k of ['near', 'far'] as const) {
        const p = g[k].pos;
        expect(p.every(Number.isFinite), `${id} ${k}`).toBe(true);
        const seen = new THREE.Box3().setFromArray(p);
        // The solid is inside the drawing, a hand to spare.
        expect(seen.clone().expandByScalar(0.25).containsBox(new THREE.Box3(all.min.clone().setY(Math.max(all.min.y, seen.min.y)), all.max)), `${id} ${k}: ${JSON.stringify([seen, all])}`).toBe(true);
      }
      // Each solid top has something drawn within 0.3 m of it, over its middle.
      const pos = g.near.pos;
      for (const [x0, x1, z0, z1, , y1] of boxes) {
        let best = Infinity;
        for (let i = 0; i < pos.length; i += 3) if (pos[i]! > x0! - 0.35 && pos[i]! < x1! + 0.35 && pos[i + 2]! > z0! - 0.35 && pos[i + 2]! < z1! + 0.35) best = Math.min(best, Math.abs(pos[i + 1]! - y1!));
        expect(best, `${id}: the top at y ${y1} of the box at x ${x0}..${x1}, z ${z0}..${z1}`).toBeLessThan(0.32);
      }
    }
  });

  it('keeps every shape within its triangles', () => {
    const CAP: Record<AdditionId, [number, number]> = { 'flying-boat': [26_000, 5_000], 'net-boat': [9_000, 1_700], 'net-beach': [4_200, 900], kitchen: [7_500, 2_100], houseboat: [18_000, 2_200], carrier: [14_000, 2_800], kvass: [12_000, 1_200], punch: [7_200, 720], bust: [14_600, 1_200], lorry: [19_600, 1_900], 'road-gang': [20_500, 2_000], chess: [10_200, 750], 'ice-cream': [13_500, 1_350], despatch: [12_000, 1_200], siren: [4_500, 450] };
    for (const id of IDS) {
      const g = { near: drawn(id, true), far: drawn(id, false) };
      expect(g.near.triangles, `${id} near`).toBeLessThan(CAP[id][0]);
      expect(g.far.triangles, `${id} far`).toBeLessThan(CAP[id][1]);
    }
  });

  it('stands its people on it, or on the ground as drawn, the same on both presets', () => {
    const plans = (['high', 'low'] as const).map((d) => streetOf(d).peoplePlan().standing.filter((x) => x.group >= ADDITION_GROUP && x.group < ADDITION_GROUP + 1_000_000));
    expect(plans[0]!.length).toBe(ADDITION_FOLK.length);
    expect(plans[1]).toEqual(plans[0]);
    const w = town();
    ADDITION_FOLK.forEach((m, i) => {
      const at = additionFolkAt(m, ground);
      const p = plans[0]![i]!;
      expect(Math.hypot(p.e - at.e, p.n - at.n)).toBeLessThan(0.01);
      expect(Math.abs(p.h - at.y), `${m.of}: ${m.x}, ${m.z}: feet`).toBeLessThan(m.y === undefined ? 0.12 : 0.001);
      if (m.y === undefined) {
        // On the ground, clear of everything solid (a roof over a head is not in the way of it).
        expect(w.sceneryNear(at.e, at.n, 0.15).filter((s) => insideSolid2d(s, at.e, at.n) && s.h1 > at.y + 0.2 && s.h0 < at.y + 1.8 && !(m.act === 'sit' && s.h1 < at.y + 0.6)).length, `${m.of}: ${m.x}, ${m.z}`).toBe(0);
        return;
      }
      // On a deck: a solid's top within a hand, and it carries the gull at the same height.
      const feet = at.floating ? w.waterLevel + at.y : at.y;
      const solid = w.sceneryNear(at.e, at.n, 0).filter((s) => s.tag === (at.floating ? 'vessel' : 'roof'));
      expect(solid.some((s) => Math.abs(s.h1 - feet) < 0.12), `${m.of}: ${m.x}, ${m.z}: feet ${feet.toFixed(2)}, tops ${solid.map((s) => s.h1.toFixed(2)).join(' ')}`).toBe(true);
    });
  }, 300_000);

  it('gives Mother one short line for each, without a key or a raised voice', () => {
    for (const l of ADDITION_LINES) {
      expect(l.line.length).toBeLessThan(140);
      expect(l.line).not.toMatch(/[!{}]/);
    }
  });

  it('carries a gull on the flying boat’s wing', () => {
    const w = town();
    const [e, n] = placeAt(FLYING_BOAT, 9.5, -0.6);
    expect(w.sceneryNear(e, n, 0).some((s) => Math.abs(s.h1 - w.waterLevel - 3.85) < 0.2)).toBe(true);
  });
});
