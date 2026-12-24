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
import { ADDITION_FOLK, ADDITION_GROUP, ADDITION_LINES, ADDITION_PLACES, ADDITION_SHAPES, FLYING_BOAT, additionFolkAt, additionsAfloatList, placeAt, type AdditionId } from '../../src/gull/game/additions67';
import { ADDITION_MODELS } from '../../src/render/additions67';
import { made } from '../../src/render/additions67/kit67';
import { HELI_STATIONS } from '../../src/gull/game/helicopters';
import { S197_TRACK } from '../../src/gull/game/m6route';
import { steamerRound, steamerWay } from '../../src/gull/game/steamer';
import { listSolids } from '../../src/gull/game/scenery';
import { realScenery, realTown } from './realtown';
import { riverData } from './riverData';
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

function town() {
  const w = realTown();
  for (const l of [additionsAfloatList()]) if (!realScenery().some((x) => x.kind === l.kind)) w.addScenery(listSolids(l));
  return w;
}

describe('the additions of 1967', () => {
  it('lie afloat clear of the moorings, the ferries, the vessels, the aircraft’s stations and S-197', () => {
    const f = data1967(R.data).features!;
    const w = realTown();
    const others: Footprint[] = [...FIXED_AFLOAT_1967, ...ferryTracks(f)];
    for (const m of moorings1967(f, R.geo)) others.push(...(mooringTrot(m) !== undefined ? [trotSweep(m) ?? mooredPoses(m)[0]!] : swingPoses(m)));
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

  it('draws what is solid: no solid part stands out of its drawing, and none of the drawing’s bulk is without one', () => {
    for (const id of IDS) {
      const g = { near: made(ADDITION_MODELS[id].draw, true), far: made(ADDITION_MODELS[id].draw, false) };
      const boxes = ADDITION_SHAPES[id]().b;
      const all = new THREE.Box3();
      for (const [x0, x1, z0, z1, y0, y1] of boxes) all.union(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
      for (const k of ['near', 'far'] as const) {
        const p = g[k].pos;
        expect(p.every(Number.isFinite), `${id} ${k}`).toBe(true);
        const drawn = new THREE.Box3().setFromArray(p);
        // The solid is inside the drawing, a hand to spare.
        expect(drawn.clone().expandByScalar(0.25).containsBox(new THREE.Box3(all.min.clone().setY(Math.max(all.min.y, drawn.min.y)), all.max)), `${id} ${k}: ${JSON.stringify([drawn, all])}`).toBe(true);
      }
      // Each solid top has something drawn within 0.3 m of it, over its middle.
      const pos = g.near.pos;
      for (const [x0, x1, z0, z1, , y1] of boxes) {
        let best = Infinity;
        for (let i = 0; i < pos.length; i += 3) if (pos[i]! > x0! - 0.35 && pos[i]! < x1! + 0.35 && pos[i + 2]! > z0! - 0.35 && pos[i + 2]! < z1! + 0.35) best = Math.min(best, Math.abs(pos[i + 1]! - y1!));
        expect(best, `${id}: the top at y ${y1} of the box at x ${x0}..${x1}, z ${z0}..${z1}`).toBeLessThan(0.3);
      }
    }
  });

  it('keeps every shape within its triangles', () => {
    const CAP: Record<AdditionId, [number, number]> = { 'flying-boat': [26_000, 5_000] };
    for (const id of IDS) {
      const g = { near: made(ADDITION_MODELS[id].draw, true), far: made(ADDITION_MODELS[id].draw, false) };
      expect(g.near.triangles, `${id} near`).toBeLessThan(CAP[id][0]);
      expect(g.far.triangles, `${id} far`).toBeLessThan(CAP[id][1]);
    }
  });

  it('stands its people on it, or on the ground as drawn, the same on both presets', () => {
    const plans = (['high', 'low'] as const).map((d) => streetOf(d).peoplePlan().standing.filter((x) => x.group >= ADDITION_GROUP));
    expect(plans[0]!.length).toBe(ADDITION_FOLK.length);
    expect(plans[1]).toEqual(plans[0]);
    const w = town();
    ADDITION_FOLK.forEach((m, i) => {
      const at = additionFolkAt(m);
      const p = plans[0]![i]!;
      expect(Math.hypot(p.e - at.e, p.n - at.n)).toBeLessThan(0.01);
      if (m.y === undefined) return;
      // Afloat: on a solid's top within a hand, and it carries the gull at the same height.
      const solid = w.sceneryNear(at.e, at.n, 0).filter((s) => s.tag === 'vessel');
      expect(solid.some((s) => Math.abs(s.h1 - (w.waterLevel + m.y!)) < 0.12), `${m.of}: ${m.x}, ${m.z}: tops ${solid.map((s) => (s.h1 - w.waterLevel).toFixed(2)).join(' ')}`).toBe(true);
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
