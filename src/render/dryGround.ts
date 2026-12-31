// Gull Britannia: (proof3) the low ground inland that the river never reaches (the old Mill Pool: Victoria Road and the
// Pannier Market, 1.2 to 1.8 m above datum, under many a tide).
//
// The river is one sheet drawn everywhere and left out over dry ground, once with a `discard` in its program. With one
// anywhere in a program a renderer may not ask first whether a pixel is hidden: the sheet under the town was then worked
// out in full behind every street. Now dry ground is let through instead, and where it lies lower than the tide, and so
// would have the sheet's depth over it, a flat plate at the water's level marks it in the stencil beforehand, as over an
// open hatch, and nothing of the river is drawn there.
import * as THREE from 'three';

/** A cell's side (m), and how high the ground may be (m above datum) for a tide to stand over it: the highest played, and to spare. */
const CELL_M = 4;
const LOW_ODN = 3;
/** Looked at first in squares of this many cells: one whose corners and middle are all above `HIGH_ODN` has no low ground. */
const BLOCK = 4;
const HIGH_ODN = 9;

/**
 * Flat strips at y = 0 (x east, z south) over the cells that are wholly dry by the outline of the tidal water (`distance`,
 * m, more than 0 in the water; dry beyond `margin` of bank) and have low ground at a corner or in the middle. `box`: e0, n0, width, height (m).
 */
export function dryGroundGeometry(box: { x: number; y: number; z: number; w: number }, distance: (e: number, n: number) => number, ground: (e: number, n: number) => number, margin: number): THREE.BufferGeometry | undefined {
  const pos: number[] = [];
  const idx: number[] = [];
  const S = CELL_M * BLOCK;
  const around = (e: number, n: number, s: number, f: (e: number, n: number) => boolean): boolean => f(e + s / 2, n + s / 2) || f(e, n) || f(e + s, n) || f(e, n + s) || f(e + s, n + s);
  const wet = (e: number, n: number) => distance(e, n) >= -margin;
  const low = (e: number, n: number) => ground(e, n) < LOW_ODN;
  const nx = Math.ceil(box.z / S) * BLOCK;
  const ny = Math.ceil(box.w / S) * BLOCK;
  const dry = new Uint8Array(nx * ny);
  for (let bj = 0; bj < ny; bj += BLOCK) for (let bi = 0; bi < nx; bi += BLOCK) {
    const be = box.x + bi * CELL_M;
    const bn = box.y + bj * CELL_M;
    if (distance(be + S / 2, bn + S / 2) > S - margin || !around(be, bn, S, (e, n) => ground(e, n) < HIGH_ODN)) continue;
    for (let j = bj; j < bj + BLOCK; j++) for (let i = bi; i < bi + BLOCK; i++) {
      const e = box.x + i * CELL_M;
      const n = box.y + j * CELL_M;
      if (!around(e, n, CELL_M, wet) && around(e, n, CELL_M, low)) dry[j * nx + i] = 1;
    }
  }
  // One strip for each run of cells along a row.
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!dry[j * nx + i]) continue;
    const from = i;
    while (i + 1 < nx && dry[j * nx + i + 1]) i++;
    const e0 = box.x + from * CELL_M;
    const e1 = box.x + (i + 1) * CELL_M;
    const n = box.y + j * CELL_M;
    const k = pos.length / 3;
    pos.push(e0, 0, -n, e1, 0, -n, e1, 0, -n - CELL_M, e0, 0, -n - CELL_M);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  if (!idx.length) return undefined;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
