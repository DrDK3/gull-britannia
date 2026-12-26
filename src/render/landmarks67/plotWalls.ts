/**
 * Gull Britannia: (plots12, H-2) the walls between Dartmouth's back plots, as the plan has them (../layout67/plotWalls.ts):
 * rubble under a rough coping, each following its ground. Solid: `plot-walls` is part of the fixed scenery, and the bake
 * takes it. In squares, each a level of detail with nothing for its far level, so that a wall is drawn only where it is more
 * than a pixel or two (the bake draws every level's nearest: src/gull/view/heightCapture.ts). One material, the kit's.
 */
import * as THREE from 'three';
import { KIT_FACE, Kit, kitMaterial } from '../landmarks';
import { PLOT_WALL, PLOT_WALLS, plotWallHeight } from '../layout67/plotWalls';
import { castOnlyInto } from '../shadowCull';
import { Front } from './front';

/** By preset: the squares' side, and how far from the camera the furthest of a square's walls is still drawn (m). */
export const PLOT_WALLS_DRAWN = { high: { square: 120, reach: 520 }, low: { square: 48, reach: 120 } } as const;
/** A length of wall between two readings of the ground (m). */
const LENGTH = 2;
const RUBBLE = [0x857f74, 0x8b8272, 0x7d786f] as const;
const COPING = 0x8c8378;

type Ground = (e: number, n: number) => number;

/** A box `l` long whose foot and top slope from one end to the other; without the faces that never show. */
function length(l: number, foot: readonly [number, number], top: readonly [number, number], thick: number, faces: readonly number[]): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(l, 1, thick);
  // three.js's box is indexed a face at a time: +x, -x, +y, -y, +z, -z.
  const ix = [...g.getIndex()!.array];
  g.setIndex(faces.flatMap((f) => ix.slice(f * 6, f * 6 + 6)));
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const end = p.getX(i) > 0 ? 1 : 0;
    p.setY(i, p.getY(i) > 0 ? top[end] : foot[end]);
  }
  g.computeVertexNormals();
  return g;
}

/** One wall in a kit. */
export function plotWall(kit: Kit, a: readonly [number, number], b: readonly [number, number], ground: Ground): void {
  const F = new Front([a[0], a[1]], [b[0], b[1]]);
  const n = Math.max(1, Math.round(F.length / LENGTH));
  const l = F.length / n;
  const h = plotWallHeight(a[0], a[1]);
  const hex = RUBBLE[Math.abs(Math.round(a[0] * 7 + a[1] * 3)) % RUBBLE.length]!;
  // The top stands `h` over the higher of the ground on its two sides, the foot 0.4 m under the lower.
  const at = Array.from({ length: n + 1 }, (_, i) => {
    const s = [-0.3, 0, 0.3].map((o) => ground(...F.en(i * l, o)));
    return { top: Math.max(...s) + h, foot: Math.min(...s) - 0.4 };
  });
  const plain = kit.surface;
  for (let i = 0; i < n; i++) {
    const [p, q] = [at[i]!, at[i + 1]!];
    const ends = [...(i === n - 1 ? [0] : []), ...(i === 0 ? [1] : [])];
    const m = F.m((i + 0.5) * l, 0, 0);
    kit.surface = KIT_FACE.rubble;
    kit.add(length(l, [p.foot, q.foot], [p.top, q.top], PLOT_WALL.thick, [...ends, 4, 5]), m, hex);
    kit.surface = plain;
    kit.add(length(l, [p.top, q.top], [p.top + 0.1, q.top + 0.1], PLOT_WALL.thick + 0.08, [...ends, 2, 4, 5]), m, COPING);
  }
}

export function buildPlotWalls(ground: Ground, low: boolean): { group: THREE.Group; triangles: number } {
  const { square, reach } = PLOT_WALLS_DRAWN[low ? 'low' : 'high'];
  const group = new THREE.Group();
  group.name = 'plot-walls';
  const kits = new Map<string, Kit>();
  for (const { line: [a, b] } of PLOT_WALLS) {
    const k = `${Math.floor((a[0] + b[0]) / 2 / square)},${Math.floor((a[1] + b[1]) / 2 / square)}`;
    let kit = kits.get(k);
    if (!kit) kits.set(k, (kit = new Kit()));
    plotWall(kit, a, b, ground);
  }
  const material = kitMaterial();
  let triangles = 0;
  for (const kit of kits.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(kit.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(kit.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(kit.col, 3));
    g.setAttribute('aFace', new THREE.Float32BufferAttribute(kit.face, 1));
    g.computeBoundingSphere();
    triangles += kit.pos.length / 9;
    const { center: c, radius: r } = g.boundingSphere!;
    const lod = new THREE.LOD();
    lod.name = 'plot-walls';
    lod.position.copy(c);
    g.translate(-c.x, -c.y, -c.z);
    const mesh = new THREE.Mesh(g, material);
    mesh.name = 'plot-walls';
    mesh.receiveShadow = true;
    mesh.castShadow = !low;
    if (!low) castOnlyInto(mesh, 0b011);
    lod.addLevel(mesh, 0);
    lod.addLevel(new THREE.Object3D(), Math.max(1, reach - r));
    group.add(lod);
  }
  return { group, triangles };
}
