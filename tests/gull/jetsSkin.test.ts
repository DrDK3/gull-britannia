/**
 * The jets' stars and numbers are paint (the lead, 23 December 2026): they were flat shapes held off the skin, a number
 * on a flat plate against a round nose, its top and bottom strokes 8 to 15 cm out in the air (the helicopters' fault,
 * which the owner saw: "the star beneath it appears to be floating"). Painted, a marking is the skin's own triangles.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { JET_TYPES, type JetTypeId } from '../../src/gull/game/jets';
import { jetGeometry } from '../../src/gull/view/jetModels';
import { jetMaterial } from '../../src/gull/view/jetsView';
import { MARK_RED, MARK_WHITE } from '../../src/gull/view/skin';

const IDS = Object.keys(JET_TYPES) as JetTypeId[];

function triangles(g: THREE.BufferGeometry): { tri: THREE.Triangle; rgb: [number, number, number] }[] {
  const p = g.getAttribute('position');
  const c = g.getAttribute('color');
  const v = (i: number) => new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
  const out: { tri: THREE.Triangle; rgb: [number, number, number] }[] = [];
  for (let i = 0; i < p.count; i += 3) out.push({ tri: new THREE.Triangle(v(i), v(i + 1), v(i + 2)), rgb: [c.getX(i), c.getY(i), c.getZ(i)] });
  return out;
}

const is = (rgb: readonly number[], k: readonly number[]) => Math.abs(rgb[0]! - k[0]!) + Math.abs(rgb[1]! - k[1]!) + Math.abs(rgb[2]! - k[2]!) < 0.01;

describe('the jets’ markings', () => {
  it('are on the skin: no star and no number stands off it or is sunk in it, and the skin is whole', () => {
    for (const id of IDS) {
      const bare = triangles(jetGeometry(id, '07', false));
      const all = triangles(jetGeometry(id, '07'));
      // Bare, it has no marking's paint anywhere.
      expect(bare.some((t) => is(t.rgb, MARK_RED) || is(t.rgb, MARK_WHITE)), id).toBe(false);
      const marks = all.filter((t) => is(t.rgb, MARK_RED) || is(t.rgb, MARK_WHITE));
      const q = new THREE.Vector3();
      let worst = 0;
      for (const m of marks) {
        for (const corner of [m.tri.a, m.tri.b, m.tri.c]) {
          let d = Infinity;
          for (const s of bare) {
            s.tri.closestPointToPoint(corner, q);
            d = Math.min(d, q.distanceTo(corner));
            if (d < 1e-6) break;
          }
          worst = Math.max(worst, d);
        }
      }
      // Paint is the skin: the same surface to a tenth of a millimetre (it was 12 to 15 cm at the nose).
      expect(worst, `${id}: a marking's corner off the skin`).toBeLessThan(1e-4);
      // Painting neither adds skin nor takes any away.
      const area = (ts: { tri: THREE.Triangle }[]) => ts.reduce((a, t) => a + t.tri.getArea(), 0);
      expect(Math.abs(area(all) - area(bare)) / area(bare), id).toBeLessThan(1e-6);
    }
  });

  it('are all there: a star over and under each wing and on each face of the fin, the number on each side of the nose', () => {
    for (const id of IDS) {
      const all = triangles(jetGeometry(id, '07'));
      const mid = (t: THREE.Triangle) => t.getMidpoint(new THREE.Vector3());
      const nrm = (t: THREE.Triangle) => t.getNormal(new THREE.Vector3());
      const red = all.filter((t) => is(t.rgb, MARK_RED));
      const white = all.filter((t) => is(t.rgb, MARK_WHITE));
      const L = JET_TYPES[id].length;
      // The number: red, on the nose's quarter, on its own side's wall (which is wound with its face to the axis).
      for (const side of [1, -1]) {
        const num = red.filter((t) => mid(t.tri).z < -L / 2 + 3.2 && mid(t.tri).x * side > 0.3 && Math.abs(nrm(t.tri).x) > 0.5);
        expect(num.reduce((a, t) => a + t.tri.getArea(), 0), `${id}: the number, side ${side}`).toBeGreaterThan(0.03);
      }
      // The stars: red with a white outline, on six faces.
      const faces: [string, (t: THREE.Triangle) => boolean][] = [];
      for (const side of [1, -1]) {
        for (const up of [1, -1]) faces.push([`wing ${side} ${up}`, (t) => mid(t).x * side > 1.5 && nrm(t).y * up > 0.9]);
        faces.push([`fin ${side}`, (t) => Math.abs(mid(t).x) < 0.2 && mid(t).y > 1 && nrm(t).x * side > 0.9]);
      }
      for (const [what, on] of faces) {
        const r = red.filter((t) => on(t.tri)).reduce((a, t) => a + t.tri.getArea(), 0);
        const w = white.filter((t) => on(t.tri)).reduce((a, t) => a + t.tri.getArea(), 0);
        // A five-pointed star of radius 0.38 to 0.45 m is 0.16 to 0.23 m²; its outline about half as much again.
        expect(r, `${id}: the red of the star, ${what}`).toBeGreaterThan(0.12);
        expect(w, `${id}: its white outline, ${what}`).toBeGreaterThan(0.05);
      }
    }
  });

  it('are read from outside: both faces of the skin are drawn, since a body of revolution is wound with its faces to its axis', () => {
    const m = jetMaterial();
    expect(m.side).toBe(THREE.DoubleSide);
    // Flat shading takes the normal from the picture: a face is lit as it lies from whichever side it is seen.
    expect(m.flatShading).toBe(true);
    // The reason, held: the fuselage's wall beside the number faces the axis.
    for (const id of IDS) {
      const L = JET_TYPES[id].length;
      const wall = triangles(jetGeometry(id, '07', false)).filter((t) => {
        const c = t.tri.getMidpoint(new THREE.Vector3());
        return c.z > -L / 2 + 1.6 && c.z < -L / 2 + 2.6 && c.x > 0.4 && Math.abs(c.y) < 0.25;
      });
      expect(wall.length, id).toBeGreaterThan(0);
      // If this fails the bodies have been turned right way out: then one face will do, and this test can say so.
      for (const t of wall) expect(t.tri.getNormal(new THREE.Vector3()).x, id).toBeLessThan(0);
    }
  });

  it('cost an aircraft no more than one draw and a few hundred triangles', () => {
    for (const id of IDS) expect(jetGeometry(id, '07').getAttribute('position').count / 3, id).toBeLessThan(2600);
  });
});
