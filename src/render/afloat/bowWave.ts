import * as THREE from 'three';
import { flagMotionReduced } from '../flagMotion';
import type { Hull } from '../vessels';
import { shellAt } from './shipwright';

/**
 * Gull Britannia: (ships2) the water a vessel under way puts up against her own side: a bow wave piled at her stem and
 * thrown off it, broken water down her sides, the boil under her stern. The long wake, its arms and its lane are the water
 * shader's (src/render/water.ts, `setWakes`); this is only what stands above the surface and touches the hull, so that
 * the wave begins where her waterline is and not at an ellipse about her.
 *
 * One mesh of some 200 triangles a vessel, named 'wake' (drawing only: solidShapes.ts leaves those out). It is laid on
 * her waterline as drawn (`waterline`, `blunt`), its height goes with the square of her speed as a real one does, and it is
 * not drawn at all for a vessel lying still. Its foam stays where it is on the water as she goes through it; under reduced
 * motion the foam is there and does not move.
 */

/** A point of her waterline: half-breadth and station (x, z), stem to stern. */
type Line = readonly (readonly [number, number])[];

/** How much of the picture's repeat a metre of water is. */
const PER_M = 1 / 3.4;
/** The water a wave stands over, above the model's own (m): over the river's ripples. */
const LIFT = 0.06;
/** She is under way above this (m/s). */
const STILL = 0.25;

/** The waterline of a shell as drawn. */
export function waterline(h: Hull, n = 12): Line {
  const y = 0.05;
  const [a, b] = [shellAt(h, y, -h.length / 2).z, shellAt(h, y, h.length / 2).z];
  return Array.from({ length: n + 1 }, (_, i) => {
    // Closer together forward, where the wave is.
    const p = shellAt(h, y, a + (b - a) * (i / n) ** 1.4);
    return [p.x, p.z] as const;
  });
}

/** The waterline of a square-ended vessel: half her breadth, and half her length at the water. */
export function blunt(half: number, end: number): Line {
  const c = half * 0.88;
  return [[0, -end], [c, -end], [half, -end + 0.6], ...[-0.7, -0.4, 0, 0.4, 0.75].map((f): [number, number] => [half, f * end]), [half, end - 0.6], [c, end]];
}

let foamMap: THREE.Texture | undefined;
/** Broken water: a tile of lace, holes and threads drawn out along the vessel's way (u), white with its own alpha. */
function foam(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  if (foamMap) return foamMap;
  const N = 128;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  if (!g) return null;
  const rnd = (x: number, y: number, p: number) => {
    const s = Math.sin((((x % p) + p) % p) * 127.1 + (((y % p) + p) % p) * 311.7 + p) * 43758.5453;
    return s - Math.floor(s);
  };
  const noise = (x: number, y: number, p: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t)) as [number, number];
    return (rnd(i, j, p) * (1 - u) + rnd(i + 1, j, p) * u) * (1 - v) + (rnd(i, j + 1, p) * (1 - u) + rnd(i + 1, j + 1, p) * u) * v;
  };
  const px = g.createImageData(N, N) as ImageData | undefined; // (the measuring tools' stand-in canvas has none)
  if (!px) return null;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [u, v] = [x / N, y / N];
    // Lace: bright where a slow noise crosses its middle, torn by two finer ones.
    const n = 0.55 * noise(u * 6, v * 6, 6) + 0.3 * noise(u * 14, v * 14, 14) + 0.15 * noise(u * 32, v * 32, 32);
    const lace = 1 - Math.min(1, Math.abs(n - 0.5) * 9);
    const body = Math.min(1, Math.max(0, (n - 0.44) * 5));
    const k = (y * N + x) * 4;
    px.data.set([255, 255, 255, Math.round(255 * Math.min(1, 0.12 + 0.55 * body + 0.6 * lace * lace))], k);
  }
  g.putImageData(px, 0, 0);
  foamMap = new THREE.CanvasTexture(c);
  foamMap.wrapS = foamMap.wrapT = THREE.RepeatWrapping;
  foamMap.colorSpace = THREE.SRGBColorSpace;
  return foamMap;
}

/** The foam's own material: lit as the hull is, so it is no lamp at night; its strength is in the vertices. */
export function foamMaterial(): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ color: 0xf1f6f5, map: foam(), vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
}

/** Each vertex: place, foam's place (its station along her), strength. */
class Sheet {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];
  row(ps: readonly (readonly [number, number, number, number])[]): number {
    const at = this.pos.length / 3;
    for (const [x, y, z, a] of ps) {
      this.pos.push(x, y, z);
      this.uv.push(z * PER_M, x * PER_M * 1.3);
      this.col.push(1, 1, 1, a);
    }
    return at;
  }
  join(a: number, b: number, n: number): void {
    for (let k = 0; k + 1 < n; k++) this.idx.push(a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k);
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4));
    // Lit from above wherever it leans, as white water is.
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(this.idx);
    return g;
  }
}

const lerpAt = (f: number, table: readonly (readonly [number, number])[]): number => {
  for (let i = 0; i + 1 < table.length; i++) {
    const [[a, p], [b, q]] = [table[i]!, table[i + 1]!];
    if (f <= b) return p + ((q - p) * (f - a)) / (b - a);
  }
  return table[table.length - 1]![1];
};

/** The wave's height against her side by the share of her length from the stem (1 is its highest), and the foam's strength there. */
const CREST = [[0, 0.7], [0.05, 1], [0.13, 0.72], [0.26, 0.24], [0.5, 0.1], [0.8, 0.2], [1, 0.3]] as const;
const WHITE = [[0, 0.95], [0.08, 1], [0.2, 0.75], [0.4, 0.42], [0.7, 0.34], [1, 0.7]] as const;

export interface Wash {
  /** Double-ended: her wave is at whichever end goes first. */
  double?: boolean;
  /** Fuller hulls pile more water before them (1). */
  heap?: number;
}

/** The wave for a waterline, not drawn until `runWash` finds her moving. */
export function bowWave(line: Line, beam: number, o: Wash = {}): THREE.Mesh {
  const s = new Sheet();
  const [z0, z1] = [line[0]![1], line[line.length - 1]![1]];
  const L = z1 - z0;
  for (const side of [-1, 1]) {
    let last = -1;
    line.forEach(([x, z], i) => {
      const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      // Outward of her side in plan; at the stem's middle, straight ahead.
      let [nx, nz] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      if (x < 0.08 && i === 0) [nx, nz] = [0.25, -1];
      const f = (z - z0) / L;
      const crest = lerpAt(f, CREST);
      const white = lerpAt(f, WHITE);
      // Thrown off her side: close in at the stem, wider as it goes aft.
      const w = beam * (0.1 + 0.16 * Math.min(1, f * 3)) + 0.12;
      const p = (d: number, y: number, k: number) => [side * (x + nx * d), y, z + nz * d, k] as const;
      const row = s.row([p(-0.12, crest * 0.75, white), p(w * 0.32, crest, white), p(w * 0.62, crest * 0.4, white * 0.62), p(w, 0, 0)]);
      if (last >= 0) s.join(last, row, 4);
      last = row;
    });
  }
  // Under her stern: the boil, as wide as she is there, falling away aft.
  const x1 = Math.max(beam * 0.24, line[line.length - 1]![0] * 0.9);
  let last = -1;
  for (const [d, k, w, y] of [[-0.35, 0.75, 1, 0.16], [0.5, 1, 1.05, 0.3], [beam * 0.55, 0.6, 1.2, 0.1], [beam * 1.2, 0.28, 1.35, 0], [beam * 2, 0, 1.45, 0]] as const) {
    const row = s.row([-1, -0.5, 0, 0.5, 1].map((f) => [f * x1 * w, y * (1 - f * f), z1 + d, Math.abs(f) === 1 ? 0 : k] as const));
    if (last >= 0) s.join(last, row, 5);
    last = row;
  }
  const m = new THREE.Mesh(s.build(), foamMaterial());
  m.name = 'wake';
  m.position.y = LIFT;
  m.renderOrder = 3;
  m.visible = false;
  m.userData.wash = { double: o.double ?? false, heap: o.heap ?? 1 } satisfies Required<Wash>;
  return m;
}

/** A copy's own material, with its own place on the picture (traffic.ts copies its models). */
export function ownWash(m: THREE.Mesh): void {
  const mat = (m.material as THREE.MeshLambertMaterial).clone();
  if (mat.map) mat.map = mat.map.clone();
  m.material = mat;
}

/**
 * Set a wave for this frame: her speed through the water (m/s), the seconds since the last frame, whether she goes stern
 * first in her model's frame. A vessel that is not double-ended puts up no bow wave going astern (the water's shader draws
 * none for her either).
 */
export function runWash(m: THREE.Mesh, sog: number, dt: number, astern = false): void {
  const w = m.userData.wash as Required<Wash>;
  m.visible = sog > STILL && (w.double || !astern);
  if (!m.visible) return;
  // A wave stands at the stem as high as the water's speed lifts it (v²/2g), less than all of it, up to 0.6 m.
  m.scale.y = Math.min(0.6, 0.05 + w.heap * 0.75 * ((sog * sog) / 19.62));
  m.rotation.y = astern ? Math.PI : 0;
  const mat = m.material as THREE.MeshLambertMaterial;
  mat.opacity = 0.9 * Math.min(1, ((sog - STILL) / 1.5) ** 0.7);
  if (mat.map && !flagMotionReduced()) mat.map.offset.x = (mat.map.offset.x - sog * dt * PER_M) % 1;
}
