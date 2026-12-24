/**
 * How far what is solid of a larger vessel is from what is drawn of her (agent ships2, D258): rays down on the drawn ship (rails, stays
 * and wires left out: her far shape and what is measured with it) and on the solid of a file `measure.ts` wrote, every
 * 0.25 m. Prints, of the points either has, how many agree to 0.2 m within a pace of 0.25 m, how many are solid higher than
 * anything drawn there and drawn higher than anything solid; and the worst places.
 *
 *   npx tsx tools/ships/truth.ts <measured.json> [a name]
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const { Lying1967 } = await import('../../src/render/afloat/lying1967');
const F = { ...(await import('../../src/render/afloat/ferries1967')), ...(await import('../../src/render/afloat/riverboats1967')) };
const [file, want = '.'] = process.argv.slice(2);
type D = { b: number[][]; p: number[][] };
const shapes = JSON.parse(readFileSync(file!, 'utf8')) as Record<string, D>;
const models: [string, THREE.Object3D][] = new Lying1967().vessels.map((v) => [v.name, v.obj]);
models.push(['Cardiff Castle', F.rds1967(30.5, 6.4, 3)], ['Greenway boat', F.rds1967(14, 5, 2)], ['passenger ferry', F.gilbert1967(17.6, 4.1, 0)], ['tug', F.tug1967(0)]);
for (const [name, o] of models) {
  if (!new RegExp(want).test(name)) continue;
  o.position.set(0, 0, 0);
  o.rotation.set(0, 0, 0);
  o.updateMatrixWorld(true);
  const ms: THREE.Mesh[] = [];
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh || typeof m.userData.solidCount !== 'number') return;
    m.geometry.setDrawRange((m.userData.skip as number | undefined) ?? 0, ((m.userData.farCount ?? m.userData.solidCount) as number) - ((m.userData.skip as number | undefined) ?? 0));
    (m.material as THREE.Material).side = THREE.DoubleSide;
    m.visible = true;
    ms.push(m);
  });
  if (!ms.length) continue;
  const box = new THREE.Box3();
  for (const m of ms) box.union(new THREE.Box3().setFromBufferAttribute(m.geometry.getAttribute('position') as THREE.BufferAttribute));
  const d = shapes[name]!;
  const down = new THREE.Vector3(0, -1, 0);
  const [x0, z0] = [box.min.x - 0.5, box.min.z - 0.75];
  const [nx, nz] = [Math.ceil((box.max.x - x0 + 0.5) / 0.25), Math.ceil((box.max.z - z0 + 0.75) / 0.25)];
  const A = new Float32Array(nx * nz);
  const B = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const [x, z] = [x0 + i * 0.25, z0 + j * 0.25];
    const hit = new THREE.Raycaster(new THREE.Vector3(x, 30, z), down).intersectObjects(ms, false)[0]?.point.y ?? -9;
    let solid = -9;
    for (const [a0, a1, b0, b1, , y1] of d.b as [number, number, number, number, number, number][]) if (x >= a0 && x <= a1 && z >= b0 && z <= b1) solid = Math.max(solid, y1);
    for (const [px, pz, , y1, r] of d.p as [number, number, number, number, number][]) if (Math.hypot(x - px, z - pz) <= r) solid = Math.max(solid, y1);
    A[j * nx + i] = hit > 0.15 ? hit : 0;
    B[j * nx + i] = solid > 0.15 ? solid : 0;
  }
  // A place agrees when the other has a top within 0.2 m of its own within a pace of 0.25 m: the solid is in cells of 0.2 m.
  const like = (O: Float32Array, i: number, j: number, y: number) => {
    let best = Infinity;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const [p, q] = [i + di, j + dj];
      if (p < 0 || q < 0 || p >= nx || q >= nz) continue;
      best = Math.min(best, Math.abs(O[q * nx + p]! - y));
    }
    return best;
  };
  let [n, ok, air, thin] = [0, 0, 0, 0];
  const worst: [number, string][] = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const [a, b] = [A[j * nx + i]!, B[j * nx + i]!];
    if (!a && !b) continue;
    n++;
    const [up, down2] = [b ? like(A, i, j, b) : 0, a ? like(B, i, j, a) : 0];
    if (Math.max(up, down2) <= 0.2) ok++;
    else {
      if (up > 0.2 && b > a) air++;
      if (down2 > 0.2 && a > b) thin++;
      worst.push([Math.max(up, down2), `${(x0 + i * 0.25).toFixed(2)} ${(z0 + j * 0.25).toFixed(2)} drawn ${a.toFixed(2)} solid ${b.toFixed(2)}`]);
    }
  }
  console.log(`${name.padEnd(32)} ${n} points, ${((100 * ok) / n).toFixed(1)}% agree, solid over the drawing ${air}, drawn over the solid ${thin}`);
  if (want !== '.') for (const [, w] of worst.sort((p, q) => q[0] - p[0]).slice(0, 40)) console.log('  ', w);
}
