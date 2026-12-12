/**
 * Bayard's Cove Fort as its sources describe it (src/render/bayards.ts; owner, 12 December 2026): a thick curving wall
 * round a yard cut out of the cliff, eleven gunports, a doorway from the quay and a way out to Castle Steps, a wall-walk
 * with what is left of a parapet. The wall is drawn with real openings, so each face is looked at from the side it is
 * seen from: a face turned the wrong way is not drawn, and the ray goes through it.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BAYARDS_FORT, FORT_OPENINGS, FORT_WALL, bayardsFortFootprint, buildBayardsCoveFort, fortLightAt, fortOpeningAt, fortStretches, withBayardsFort } from '../../src/render/bayards';
import { insideRing, landmarkFor } from '../../src/render/landmarks';
import { realTownData } from '../fabric/realData';

const F = BAYARDS_FORT;
const T = F.thickness;
const fort = buildBayardsCoveFort();
fort.updateMatrixWorld(true);
const ray = new THREE.Raycaster();

/** The first thing a ray meets from (e, n, h) going (de, dn, dh): how far, and how high. */
function look(e: number, n: number, h: number, de: number, dn: number, dh = 0): { d: number; y: number; name: string } | undefined {
  ray.set(new THREE.Vector3(e, h, -n), new THREE.Vector3(de, dh, -dn).normalize());
  const hit = ray.intersectObject(fort, true)[0];
  return hit ? { d: hit.distance, y: hit.point.y, name: hit.object.name } : undefined;
}

describe("Bayard's Cove Fort", () => {
  it('is the size and the shape the sources give', () => {
    const es = FORT_WALL.map((v) => v.at[0]);
    const ns = FORT_WALL.map((v) => v.at[1]);
    const across = [Math.max(...es) - Math.min(...es), Math.max(...ns) - Math.min(...ns)].sort((a, b) => a - b);
    // About 17.7 by 21.3 m outside; the river wall 1.8 m thick and 4.6 m above the yard.
    expect(Math.abs(across[0]! - 17.7)).toBeLessThan(3);
    expect(Math.abs(across[1]! - 21.3)).toBeLessThan(3);
    expect(T).toBeCloseTo(1.8, 5);
    expect(F.topM - F.floorM).toBeCloseTo(4.6, 5);
    // Eleven gunports: nine open, one blocked, one made a way through; and the doorway from the quay.
    const kinds = FORT_OPENINGS.map((o) => o.kind);
    expect(kinds.filter((k) => k === 'port')).toHaveLength(9);
    expect(kinds.filter((k) => k === 'blocked')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'way')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'door')).toHaveLength(1);
    expect(kinds.filter((k) => k !== 'door')).toHaveLength(F.ports);
    // The wall turns one way all round (a curve out into the river, with no kink back).
    const st = fortStretches();
    for (let i = 0; i + 1 < st.length; i++) {
      const turn = st[i]!.d[0] * st[i + 1]!.d[1] - st[i]!.d[1] * st[i + 1]!.d[0];
      expect(turn, `corner ${i + 1}`).toBeLessThan(0);
    }
    // No opening is cut into a corner.
    for (const o of FORT_OPENINGS) {
      const s = st[o.seg]!;
      const { width } = fortOpeningAt(o);
      expect(o.s * s.len - width / 2 - 0.3, `${o.kind} on stretch ${o.seg}`).toBeGreaterThan(Math.max(0, s.in0));
      expect(o.s * s.len + width / 2 + 0.3, `${o.kind} on stretch ${o.seg}`).toBeLessThan(Math.min(s.len, s.in1));
    }
  });

  it('is the landmark, and its footprint is the wall', () => {
    const ring = bayardsFortFootprint();
    expect(insideRing(ring, F.centre[0], F.centre[1])).toBe(true);
    expect(landmarkFor(ring)?.id).toBe('bayards-fort');
    const f = withBayardsFort({ buildings: [] as unknown[] });
    expect(f.buildings).toHaveLength(1);
  });

  it("has the map's footpath through its two ways", () => {
    const t = realTownData();
    const path = t.roads.roads.find((r) => r.c === 'f' && r.l.some((p) => Math.hypot(p[0] + 291.3, p[1] + 9.4) < 0.3) && r.l.some((p) => Math.hypot(p[0] + 290.7, p[1] + 25.9) < 0.3));
    expect(path, 'the footpath from the quay to Castle Steps').toBeTruthy();
    const ends: Record<string, [number, number]> = { door: [-291.3, -9.4], way: [-290.7, -25.9] };
    for (const o of FORT_OPENINGS.filter((q) => q.kind === 'door' || q.kind === 'way')) {
      const c = fortOpeningAt(o);
      const [e, n] = ends[o.kind]!;
      const depth = (e - c.e) * c.inn[0] + (n - c.n) * c.inn[1];
      const across = Math.abs((e - c.e) * c.inn[1] - (n - c.n) * c.inn[0]);
      // The path's end is in the wall's thickness and a walker (0.25 m) has room each side.
      expect(depth, o.kind).toBeGreaterThan(-0.3);
      expect(depth, o.kind).toBeLessThan(T + 0.3);
      expect(across, o.kind).toBeLessThan(c.width / 2 - 0.3);
    }
  });

  it('stands on a yard cut level out of the cliff', () => {
    const t = realTownData();
    for (const n of [-12, -16, -20, -24]) {
      for (const e of [-297.5, -294, -290, -286]) expect(t.groundAt(e, n), `(${e}, ${n})`).toBeLessThan(F.floorM + 0.06);
      // The hillside behind is left as it was.
      expect(t.groundAt(-302, n)).toBeGreaterThan(6.5);
    }
  });

  it('shows a whole face to the river and to the yard, round its openings', () => {
    const st = fortStretches();
    st.forEach((s, i) => {
      const open = FORT_OPENINGS.filter((o) => o.seg === i).map((o) => ({ x: o.s * s.len, hw: fortOpeningAt(o).width / 2 + 0.2 }));
      // From the river: three heights at each of several places clear of the openings.
      for (const f of [0.08, 0.3, 0.7, 0.92]) {
        const x = f * s.len;
        if (open.some((o) => Math.abs(x - o.x) < o.hw + 0.1)) continue;
        for (const h of [0.2, 3.0, 6.2]) {
          const from = [s.a[0] + s.d[0] * x - s.inn[0] * 5, s.a[1] + s.d[1] * x - s.inn[1] * 5] as const;
          const hit = look(from[0], from[1], h, s.inn[0], s.inn[1]);
          expect(hit?.d, `stretch ${i} from outside at ${x.toFixed(1)} m, ${h} m up`).toBeGreaterThan(4.8);
          expect(hit?.d, `stretch ${i} from outside at ${x.toFixed(1)} m, ${h} m up`).toBeLessThan(5.05);
        }
      }
    });
    // From the yard, on a pier beside each embrasure (stretches 1 to 9), and on the two side walls clear of the steps.
    const inside: [number, number][] = [[0, 7.2], [10, 4.0]];
    for (let i = 1; i <= 9; i++) inside.push([i, st[i]!.in0 + 0.12]);
    for (const [i, x] of inside) {
      const s = st[i]!;
      const from = [s.a[0] + s.d[0] * x + s.inn[0] * (T + 2), s.a[1] + s.d[1] * x + s.inn[1] * (T + 2)] as const;
      const hit = look(from[0], from[1], F.floorM + 1.2, -s.inn[0], -s.inn[1]);
      expect(hit?.d, `stretch ${i} from the yard`).toBeGreaterThan(1.9);
      expect(hit?.d, `stretch ${i} from the yard`).toBeLessThan(2.1);
    }
  });

  it('can be seen through at every gunport and walked through at both ways, and not at the blocked port', () => {
    for (const o of FORT_OPENINGS) {
      const c = fortOpeningAt(o);
      const h = o.kind === 'port' || o.kind === 'blocked' ? (F.portSillM + F.portHeadM) / 2 : F.floorM + 1.0;
      const hit = look(c.e - c.inn[0] * 5, c.n - c.inn[1] * 5, h, c.inn[0], c.inn[1]);
      if (o.kind === 'blocked') {
        expect(hit?.d, 'the blocked port').toBeGreaterThan(5.3);
        expect(hit?.d, 'the blocked port').toBeLessThan(5.5);
      } else {
        // Nothing until well into the yard (the far wall, the cliff, or nothing at all).
        expect(hit?.d ?? Infinity, `${o.kind} on stretch ${o.seg}`).toBeGreaterThan(5 + T + 2);
        // And from the yard outwards.
        const back = look(c.e + c.inn[0] * (T + 2), c.n + c.inn[1] * (T + 2), h, -c.inn[0], -c.inn[1]);
        expect(back?.d ?? Infinity, `${o.kind} on stretch ${o.seg}, outwards`).toBeGreaterThan(T + 2);
      }
      // The jambs are there: a look across the throat from its middle meets stone on both sides.
      if (o.kind !== 'blocked') {
        for (const side of [-1, 1]) {
          const j = look(c.e + c.inn[0] * 0.5, c.n + c.inn[1] * 0.5, h, c.inn[1] * side, -c.inn[0] * side);
          expect(j?.d, `${o.kind} on stretch ${o.seg}: a jamb`).toBeLessThan(c.width / 2 + 0.35);
        }
        // And a head over it: stone above the middle of the throat.
        const up = look(c.e + c.inn[0] * 0.9, c.n + c.inn[1] * 0.9, h, 0, 0, 1);
        expect(up?.d, `${o.kind} on stretch ${o.seg}: a head`).toBeLessThan(2.4);
      }
    }
  });

  it('has a wall-walk, what is left of a parapet, and a flat head where a gull lands', () => {
    const st = fortStretches();
    st.forEach((s, i) => {
      for (const f of [0.25, 0.5, 0.75]) {
        const x = f * s.len;
        const walk = [s.a[0] + s.d[0] * x + s.inn[0] * 1.1, s.a[1] + s.d[1] * x + s.inn[1] * 1.1] as const;
        expect(look(walk[0], walk[1], 20, 0, 0, -1)?.y, `the wall-walk on stretch ${i}`).toBeCloseTo(F.walkM, 2);
        const edge = [s.a[0] + s.d[0] * x + s.inn[0] * 0.2, s.a[1] + s.d[1] * x + s.inn[1] * 0.2] as const;
        const want = F.walkM + s.upA + (s.upB - s.upA) * f;
        // (The corners are mitred, so the head's slope is a little askew of the wall's line.)
        expect(Math.abs((look(edge[0], edge[1], 20, 0, 0, -1)?.y ?? 0) - want), `the parapet on stretch ${i}`).toBeLessThan(0.04);
        expect(want).toBeLessThanOrEqual(F.topM + 1e-6);
      }
    });
    // The flat head between corners 4 and 5: 1.8 m of wall with nothing standing on it (src/gull/game/m1.ts).
    const head = st[4]!;
    expect(head.upA).toBe(0);
    expect(head.upB).toBe(0);
    for (const depth of [0.2, 0.9, 1.6]) {
      const p = [head.a[0] + head.d[0] * head.len * 0.5 + head.inn[0] * depth, head.a[1] + head.d[1] * head.len * 0.5 + head.inn[1] * depth] as const;
      expect(look(p[0], p[1], 20, 0, 0, -1)?.y).toBeCloseTo(F.walkM, 2);
    }
    // The light stands on the wall-walk.
    const l = fortLightAt();
    expect(look(l.e, l.n, 20, 0, 0, -1)?.y).toBeCloseTo(F.walkM, 2);
  });

  it('has a floor, a cliff at its back and a shelf over the cliff', () => {
    expect(look(-290, -17.5, 20, 0, 0, -1)?.y).toBeCloseTo(F.floorM + 0.02, 2);
    // The cliff, looked at from the yard, and the shelf from above.
    for (const n of [-13, -17, -21, -24]) {
      const hit = look(-292, n, F.floorM + 1.5, -1, 0);
      expect(hit?.name, `the cliff at n ${n}`).toBe('bayards-cliff');
      expect(hit?.d, `the cliff at n ${n}`).toBeGreaterThan(5.3);
      expect(hit?.d, `the cliff at n ${n}`).toBeLessThan(6.6);
      const shelf = look(-300.5, n, 20, 0, 0, -1);
      expect(shelf?.name, `the shelf at n ${n}`).toBe('bayards-yard');
      expect(shelf?.y, `the shelf at n ${n}`).toBeGreaterThan(7.4);
      expect(shelf?.y, `the shelf at n ${n}`).toBeLessThan(8.4);
    }
  });

  it('is drawn in few triangles and stays inside its own ground', () => {
    let triangles = 0;
    const box = new THREE.Box3();
    fort.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      triangles += g.getAttribute('position').count / 3;
      g.computeBoundingBox();
      box.union(g.boundingBox!);
    });
    expect(triangles).toBeGreaterThan(700);
    expect(triangles).toBeLessThan(3000);
    expect(box.min.y).toBeGreaterThanOrEqual(F.footM - 0.01);
    expect(box.max.y).toBeLessThan(8.5);
    // East of the hillside, and between the house at the quay's end and Castle Steps (z is south).
    expect(box.min.x).toBeGreaterThan(-304);
    expect(box.max.x).toBeLessThan(-281);
    expect(-box.max.z).toBeGreaterThan(-27.3);
    expect(-box.min.z).toBeLessThan(-7.5);
  });
});
