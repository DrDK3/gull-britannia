import * as THREE from 'three';
import type { Pt } from './mask';

/**
 * Gull Britannia: rails set flush in a quay (Kingswear's wharf road, ./areas.ts WHARF_RAILS): two rusty rail heads with
 * the dark flangeway inside each, laid a centimetre or two proud of the ground on thin strips (one mesh, one draw
 * call; under 400 triangles). Flat: nothing here changes what the gull meets.
 */
const GAUGE = 1.435;
/** Rail head and flangeway widths (m). */
const HEAD = 0.07;
const GROOVE = 0.05;

export function flushRails(lines: readonly (readonly Pt[])[], ground: (e: number, n: number) => number): THREE.Mesh {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const head = new THREE.Color(0x6e5a4c).convertSRGBToLinear();
  const groove = new THREE.Color(0x1c1a18).convertSRGBToLinear();
  /** A strip between lateral offsets a and b along the line, sampled every metre. */
  const strip = (line: readonly Pt[], a: number, b: number, c: THREE.Color) => {
    for (let s = 1; s < line.length; s++) {
      const [ae, an] = line[s - 1]!;
      const [be, bn] = line[s]!;
      const len = Math.hypot(be - ae, bn - an);
      if (len < 1e-3) continue;
      const ue = (be - ae) / len;
      const un = (bn - an) / len;
      const steps = Math.max(1, Math.ceil(len));
      let prev = -1;
      for (let k = 0; k <= steps; k++) {
        const f = (k / steps) * len;
        const e = ae + ue * f;
        const n = an + un * f;
        const cur = pos.length / 3;
        for (const off of [a, b]) {
          const pe = e - un * off;
          const pn = n + ue * off;
          pos.push(pe, ground(pe, pn) + 0.025, -pn);
          col.push(c.r, c.g, c.b);
        }
        if (prev >= 0) idx.push(prev, prev + 1, cur, prev + 1, cur + 1, cur);
        prev = cur;
      }
    }
  };
  for (const line of lines) {
    for (const side of [-1, 1]) {
      const r = (side * GAUGE) / 2;
      strip(line, r - side * GROOVE, r, groove);
      strip(line, r, r + side * HEAD, head);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  // Flat on the quay: every normal up (the strips' winding differs from side to side; they are drawn double-sided).
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: pos.length }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ground67-rails';
  mesh.receiveShadow = true;
  return mesh;
}
