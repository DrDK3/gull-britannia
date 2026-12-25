/**
 * What is solid of the larger vessels, measured from their models as the bake and tools/movers-shapes.ts measure them,
 * written to a file, so that a redrawing can be shown to have moved nothing (agent ships):
 *
 *   npx tsx tools/ships/measure.ts before.json      … redraw …      npx tsx tools/ships/measure.ts after.json before.json
 *
 * The names and pennants are drawn on canvases, which Node has not: a stand-in makes their meshes as a browser does, for
 * the bake reads those too. Prints each vessel's boxes and posts, her triangles as measured, far and near, and whether
 * she is the same as in the second file.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';

const ctx: unknown = new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop: () => undefined }) : () => undefined), set: () => true });
(globalThis as { document?: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };

const { shapeOf } = await import('../../src/gull/view/solidShapes');
const { shapeToData } = await import('../../src/gull/game/scenery');
const { Lying1967 } = await import('../../src/render/afloat/lying1967');
const F = { ...(await import('../../src/render/afloat/ferries1967')), ...(await import('../../src/render/afloat/riverboats1967')) };

const SHAPE = { cell: 0.2, open: 0.5, slice: 1, floor: 0.1, bottom: -1, tol: 0.08, bin: 0.25 };
const hide = (o: THREE.Object3D) => (o.traverse((x) => { if (x.name === 'wake' || x.name === 'lights') x.visible = false; }), o);
const models: [string, THREE.Object3D][] = new Lying1967().vessels.map((v) => [v.name, v.obj]);
models.push(['Cardiff Castle', hide(F.rds1967(30.5, 6.4, 3))], ['Greenway boat', hide(F.rds1967(14, 5, 2))], ['floating bridge', hide(F.bridge1967())], ['float', hide(F.float1967(25, 10))], ['tug', hide(F.tug1967(0))], ['passenger ferry', hide(F.gilbert1967(17.6, 4.1, 0))]);
const [out, against] = process.argv.slice(2);
const was = against ? (JSON.parse(readFileSync(against, 'utf8')) as Record<string, unknown>) : undefined;
const now: Record<string, unknown> = {};
let moved = 0;
for (const [name, o] of models) {
  const d = shapeToData(shapeOf(o, SHAPE));
  now[name] = d;
  let [measured, far, near, meshes] = [0, 0, 0, 0];
  o.traverseVisible((x) => {
    const m = x as THREE.Mesh;
    if (!m.isMesh) return;
    meshes++;
    const n = m.geometry.index?.count ?? m.geometry.getAttribute('position').count;
    const u = m.userData as { solidCount?: number; skip?: number; farCount?: number };
    measured += (u.solidCount ?? n) / 3;
    far += ((u.farCount ?? u.solidCount ?? n) - (u.skip ?? 0)) / 3;
    near += (n - (u.skip ?? 0)) / 3;
  });
  const same = was ? JSON.stringify(was[name]) === JSON.stringify(d) : undefined;
  if (same === false) moved++;
  console.log(`${name.padEnd(46)} boxes ${d.b.length} posts ${d.p.length} meshes ${meshes} | measured ${measured} far ${far} near ${near}${same === undefined ? '' : same ? ' | same' : ' | MOVED'}`);
}
writeFileSync(out!, JSON.stringify(now));
process.exit(moved ? 1 : 0);
