/**
 * Round "faces": the bodies of the street's people and the cast (src/render/bodyShape.ts). What the eye found wrong
 * near to was joints and things hung on a body: a ball beside a sleeve, a card on a chest, hair through a hat. These
 * hold the shapes that cured it.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { drape } from '../../src/render/bodyShape';
import { personPartsGeometry } from '../../src/render/people';
import { LOOKS, figureGeometry } from '../../src/gull/view/figures';

const LOOK_IDS = [0, 1, 2, 3, 4];
interface V { x: number; y: number; z: number; part: number; role: number; opt: number }
function verts(look: number, fine: boolean): V[] {
  const g = personPartsGeometry(look, look, fine);
  const p = g.getAttribute('position');
  const k = g.getAttribute('aKind');
  return Array.from({ length: p.count }, (_, i) => ({ x: p.getX(i), y: p.getY(i), z: p.getZ(i), part: k.getX(i), role: k.getY(i), opt: k.getZ(i) }));
}
const BODY = 0;
const HEAD = 7;
const HAIR = 4;
const SHIRT = 1;
const SKIN = 3;
/** The triangles for which `keep` holds, as a geometry. */
function only(look: number, keep: (v: V) => boolean): THREE.BufferGeometry {
  const vs = verts(look, true);
  const out: number[] = [];
  for (let i = 0; i < vs.length; i += 3) if (keep(vs[i]!)) for (const v of vs.slice(i, i + 3)) out.push(v.x, v.y, v.z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return g;
}

describe('a body near to', () => {
  it('keeps its shoulder where it is however far the arm swings: the cap is as round as a wheel about the joint', () => {
    for (const look of LOOK_IDS) for (const fine of [true, false]) for (const part of [5, 6]) {
      // The sleeve turns about the line (y 1.38, z 0): at each x every vertex of its cap is as far from that line.
      const cap = verts(look, fine).filter((v) => v.part === part && v.role === SHIRT && v.y >= 1.38 - 1e-5);
      const at = new Map<string, number[]>();
      for (const v of cap) at.set(v.x.toFixed(4), [...(at.get(v.x.toFixed(4)) ?? []), Math.hypot(v.y - 1.38, v.z)]);
      expect(at.size, `look ${look}`).toBeGreaterThan(2);
      for (const r of at.values()) expect(Math.max(...r) - Math.min(...r), `look ${look} part ${part}`).toBeLessThan(0.002);
      // It stands no more than a centimetre over the trunk beside it.
      const trunk = Math.max(...verts(look, fine).filter((v) => v.part === BODY && v.role === SHIRT && v.opt === 0 && Math.abs(v.x) > 0.1).map((v) => v.y));
      expect(Math.max(...cap.map((v) => v.y)) - trunk, `look ${look}`).toBeLessThan(0.012);
    }
  });

  it('wears its shirt front, tie, lapels and pockets in the surface of the chest, not on it', () => {
    // A jacket and a tunic are one trunk: with a shirt, a tie and lapels cut into it, it is still that trunk.
    const trunk = (v: V) => v.part === BODY && v.opt === 0 && v.role !== 2 && v.y < 1.46;
    const [jacket, tunic] = [drape(only(0, trunk)), drape(only(3, trunk))];
    for (const x of [-0.09, -0.04, -0.011, 0, 0.02, 0.06, 0.1]) for (const y of [1.0, 1.18, 1.27, 1.31, 1.38]) {
      expect(jacket(x, y), `${x}, ${y}`).toBeLessThan(-0.03);
      expect(Math.abs(jacket(x, y) - tunic(x, y)), `${x}, ${y}`).toBeLessThan(0.0015);
    }
  });

  it('has every hat outside the hair under it, and the ears clear of both', () => {
    const width = (vs: V[]) => Math.max(...vs.map((v) => Math.abs(v.x)));
    for (const [look, opts] of [[0, [1, 2]], [2, [2, 3]], [3, [1, 2, 3]], [4, [1]]] as const) {
      const head = verts(look, true).filter((v) => v.part === HEAD);
      const line = (v: V) => v.y > 1.645 && v.y < 1.69;
      for (const opt of opts) expect(width(head.filter((v) => v.opt === opt && line(v))), `look ${look} hat ${opt}`).toBeGreaterThan(width(head.filter((v) => v.role === HAIR && v.opt === 0 && line(v))));
      const ear = (v: V) => v.y > 1.55 && v.y < 1.6;
      expect(width(head.filter((v) => v.role === SKIN && ear(v)))).toBeGreaterThan(width(head.filter((v) => v.role === HAIR && ear(v))) + 0.002);
    }
  });

  it('draws the ranks, who march by the dozen or line a deck, at half the cost of the people with names', () => {
    for (const l of Object.values(LOOKS)) {
      const n = figureGeometry(l).index.length / 3;
      if (/^(marcher|crew\d|band_|bandmaster|drummer|bugler|bassdrum)/.test(l.id)) expect(n, l.id).toBeLessThan(2400);
      else expect(n, l.id).toBeGreaterThan(2800);
    }
  });
});
