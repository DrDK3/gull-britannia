/**
 * Mist lying on the water (File 5): two soft, drifting sheets a little above the river, under the scene's own haze,
 * so that the mist is seen as a layer on the water and not only as distance fading. Lit low from the east (the sun is
 * just up): brighter and warmer on the east side of the picture, cooler and greyer to the west. As thick as the
 * mission's mist says (Mist.thickness), and gone when it burns off.
 *
 * One mesh, one draw call; it follows the camera across the water. Nothing is allocated after it is built.
 */
import * as THREE from 'three';
import { hash } from './art4';

const SIZE = 1400;
/** Heights of the sheets above the water (m). */
const LAYERS = [0.9, 3.2];

function mistTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  if (!x) return null;
  x.clearRect(0, 0, 256, 256);
  // Soft blobs, drawn wrapped so that the texture tiles.
  for (let i = 0; i < 70; i++) {
    const cx = hash(i + 1) * 256;
    const cy = hash(i + 2) * 256;
    const r = 18 + 50 * hash(i + 3);
    const a = 0.08 + 0.16 * hash(i + 4);
    for (const ox of [-256, 0, 256])
      for (const oy of [-256, 0, 256]) {
        const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.fillRect(cx + ox - r, cy + oy - r, 2 * r, 2 * r);
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 7);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class MistLayer {
  readonly mesh: THREE.Mesh;
  private readonly material: THREE.MeshBasicMaterial;
  private drift = 0;

  constructor() {
    const pos: number[] = [];
    const col: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const N = 8;
    LAYERS.forEach((y, l) => {
      const base = pos.length / 3;
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          const x = (i / N - 0.5) * SIZE;
          const z = (j / N - 0.5) * SIZE;
          pos.push(x, y, z);
          // East (+x) lit by the low sun: warmer and brighter; west cooler. The edges fade out.
          const east = i / N;
          const edge = Math.min(1, 4 * Math.min(i / N, 1 - i / N, j / N, 1 - j / N));
          const k = edge * (0.75 + 0.35 * east);
          col.push(k * (0.86 + 0.14 * east), k * (0.88 + 0.08 * east), k * (0.92 - 0.04 * east));
          uv.push(i / N + l * 0.37, j / N + l * 0.61);
        }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const a = base + j * (N + 1) + i;
          idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
        }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.material = new THREE.MeshBasicMaterial({ map: mistTexture(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, opacity: 0 });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.name = 'mist';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
  }

  /** Follow the camera over the water (scene y 0), as thick as `thickness` (0..1); `quiet` drifts it slower. */
  update(camera: THREE.Camera, thickness: number, dt: number, quiet: boolean): void {
    const k = Math.max(0, Math.min(1, thickness));
    this.mesh.visible = k > 0.03;
    if (!this.mesh.visible) return;
    this.material.opacity = 0.25 + 0.55 * k;
    // Snapped to the texture's tile so that it does not swim with the camera; it drifts on the morning air.
    const tile = SIZE / 7;
    this.mesh.position.set(Math.round(camera.position.x / tile) * tile, 0, Math.round(camera.position.z / tile) * tile);
    this.drift += dt * (quiet ? 0.0015 : 0.004);
    const map = this.material.map;
    if (map) map.offset.set(this.drift, this.drift * 0.4);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
  }
}
