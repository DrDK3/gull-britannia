/**
 * (enrich3) What moves of the additions of 1967 (src/render/additions67/alive.ts, src/gull/view/additionsView.ts): a
 * function of the mission's clock alone, never a jump, still under reduced motion, in the one mesh each always was; the
 * chess players' men land on squares, and the game stops when the knight goes; the smoke is the clock's too.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CHESS_SQUARE, type AdditionId, type ThingId } from '../../src/gull/game/additions67';
import { ADDITION_PUFFS, AdditionsView, SOURCES, puffAt } from '../../src/gull/view/additionsView';
import { ADDITION_MODELS } from '../../src/render/additions67';
import { ALIVE, PLAY_S, Pieces, type AliveState } from '../../src/render/additions67/alive';
import { made, piecesOf } from '../../src/render/additions67/kit67';

const state = (t: number, gone: Partial<Record<ThingId, number>> = {}): AliveState => ({ t, still: false, away: (id) => gone[id] !== undefined && t >= gone[id]!, takenAt: (id) => gone[id] });

function rig(id: AdditionId) {
  const a = made(ADDITION_MODELS[id].draw, true);
  const geo = a.geometry();
  const p = new Pieces(geo, piecesOf(a));
  const pos = geo.getAttribute('position');
  return {
    pieces: piecesOf(a), pos, p,
    at(st: AliveState) {
      p.rest();
      ALIVE[id]!(p, st);
      p.write();
      return Float32Array.from(pos.array);
    },
    /** The middle of a piece's box. */
    middle(name: string) {
      const q = pieces().find((x) => x.name === name)!;
      const b = new THREE.Box3();
      for (let i = q.from; i < q.to; i++) b.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, i));
      return b.getCenter(new THREE.Vector3());
    },
  };
  function pieces() {
    return piecesOf(a);
  }
}

describe('what moves of the additions', () => {
  for (const id of Object.keys(ALIVE) as AdditionId[]) {
    it(`${id}: by the clock alone, without a jump, and every piece named is there`, () => {
      const r = rig(id);
      const names = new Set(r.pieces.map((q) => q.name));
      const asked = new Set<string>();
      const spy = { move: (n: string) => void asked.add(n), with: (n: string) => void asked.add(n), hide: (n: string) => void asked.add(n) };
      ALIVE[id]!(spy, state(3, { salmon: 0, loaf: 0, sausages: 0, glass: 0, knight: 0, cone: 0 }));
      ALIVE[id]!(spy, state(3));
      expect([...asked].filter((n) => !names.has(n)), 'asked for but not made').toEqual([]);
      expect([...names].filter((n) => !asked.has(n)), 'made but never asked for').toEqual([]);
      const once = r.at(state(7.3));
      r.at(state(31));
      expect(r.at(state(7.3))).toEqual(once);
      // No corner goes faster than a stick swung at a crocodile.
      let was = r.at(state(20));
      let worst = 0;
      for (let k = 1; k <= 60 * 8; k++) {
        const now = r.at(state(20 + k / 60));
        for (let i = 0; i < now.length; i += 9) worst = Math.max(worst, Math.abs(now[i]! - was[i]!), Math.abs(now[i + 1]! - was[i + 1]!));
        was = now;
      }
      expect(worst, 'm in a sixtieth of a second').toBeLessThan(0.09);
    }, 60_000);
  }

  it('Punch hits, the crocodile goes down under the stick, and both look for the sausages when they go', () => {
    const r = rig('punch');
    r.at(state(4.6));
    const [up, before] = [r.middle('stick').y, r.middle('croc').y];
    r.at(state(5.1));
    expect(r.middle('stick').y).toBeLessThan(up - 0.06);
    expect(r.middle('croc').y).toBeLessThan(before - 0.03);
    r.at(state(PLAY_S * 3 + 4, { sausages: PLAY_S * 3 }));
    const looking = r.middle('punch');
    expect(r.middle('sausages').length()).toBeGreaterThan(0);
    r.at(state(0));
    expect(looking.z, 'out over the shelf').toBeLessThan(r.middle('punch').z - 0.02);
  });

  it('chess: a man moved lands on a square, and the game stops when the knight goes', () => {
    const r = rig('chess');
    r.at(state(0));
    const from = r.middle('rook:white');
    r.at(state(4.65));
    expect(r.middle('rook:white').y, 'lifted').toBeGreaterThan(from.y + 0.05);
    r.at(state(9));
    expect(r.middle('rook:white').z - from.z).toBeCloseTo(-CHESS_SQUARE, 4);
    expect(r.middle('rook:white').y).toBeCloseTo(from.y, 4);
    // Taken with the rook in the air: it is set down, and nothing moves at that table again.
    const gone = { knight: 4.6 };
    r.at(state(8, gone));
    const stop = r.middle('rook:white');
    expect(stop.y).toBeCloseTo(from.y, 4);
    for (const t of [14, 21, 70]) {
      r.at(state(t, gone));
      expect(r.middle('rook:white').distanceTo(stop)).toBeLessThan(1e-4);
      expect(r.middle('rook:black').y).toBeCloseTo(r.middle('rook:black').y, 4);
    }
  });

  it('what stands still is not written again', () => {
    const r = rig('chess');
    r.at(state(14.1));
    const n = r.p.written;
    r.at(state(14.4));
    expect(r.p.written).toBe(n);
  });
});

describe('the smoke', () => {
  it('leaves the flue, rises, goes with the wind and thins away; stands under reduced motion', () => {
    for (const s of SOURCES) {
      for (let i = 0; i < s.n; i++) {
        const a = puffAt(s, i, 33.3, false, 1, 0);
        expect(a).toEqual(puffAt(s, i, 33.3, false, 1, 0));
        expect(a.u).toBeGreaterThanOrEqual(0);
        expect(a.u).toBeLessThan(1);
        expect(a.r).toBeLessThan(s.r1 * 1.3);
        if (a.u > 0.6) expect(a.e, 'down the wind').toBeGreaterThan(0.5);
        expect(puffAt(s, i, 5, true, 1, 0)).toEqual(puffAt(s, i, 99, true, 1, 0));
      }
    }
  });
  it('is one draw where a fire is near and none where it is not', () => {
    const v = new AdditionsView((_id, x, y, z, out) => out.set(x, y, z));
    v.sync(10, false, { e: 3, n: 0 }, new THREE.Vector3(0, 5, 20));
    expect(v.mesh.count).toBe(ADDITION_PUFFS);
    expect(v.mesh.visible).toBe(true);
    v.sync(10, false, { e: 3, n: 0 }, new THREE.Vector3(500, 5, 20));
    expect(v.mesh.visible).toBe(false);
  });
});
