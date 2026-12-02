import * as THREE from 'three';

/**
 * The hard ground about the houses (docs/1967/fabric.md, "Yards"): the 10 m satellite picture shows the ground
 * between buildings as grey-green smudges (and today's parked cars). In 1967 the ground within a few metres of a
 * town house was a paved or tarred yard, a passage or a forecourt; gardens and trees stay as the picture has them
 * (the terrain shader keeps green pixels green).
 *
 * A mask over both towns, 2 m a pixel: 1 on and within `REACH` m of a building's footprint, fading over a pixel or
 * two. Drawn once with a 2D canvas (no animation, a few milliseconds); undefined outside a browser.
 */
export const REACH_M = 4;
const CELL = 2;

export interface YardMask {
  texture: THREE.Texture;
  /** e0, n0, width, height (m). */
  box: THREE.Vector4;
}

export function yardMask(rings: readonly (readonly (readonly [number, number])[])[], bounds: { e0: number; n0: number; e1: number; n1: number }): YardMask | undefined {
  if (typeof document === 'undefined') return undefined;
  const nx = Math.ceil((bounds.e1 - bounds.e0) / CELL);
  const ny = Math.ceil((bounds.n1 - bounds.n0) / CELL);
  const canvas = document.createElement('canvas');
  canvas.width = nx;
  canvas.height = ny;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, nx, ny);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  ctx.lineJoin = 'round';
  ctx.lineWidth = (2 * REACH_M) / CELL;
  // Row 0 of the canvas is the south edge (n0), as the texture's v = 0 is row 0 with flipY off.
  for (const r of rings) {
    if (r.length < 3) continue;
    ctx.beginPath();
    r.forEach(([e, n], i) => {
      const x = (e - bounds.e0) / CELL;
      const y = (n - bounds.n0) / CELL;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.NoColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return { texture, box: new THREE.Vector4(bounds.e0, bounds.n0, nx * CELL, ny * CELL) };
}
