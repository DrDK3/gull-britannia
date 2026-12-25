/**
 * A picture of a battery's piece without a browser (as tools/ships/preview.ts):
 *
 *   node node_modules/.bin/tsx tools/sams/preview.ts <subject> <out.ppm> <eye x,y,z> <at x,y,z> [2|1|0] [fov] [lift,traverse]
 *
 * subject: v750, v600 (`:p` for the practice round), a kind of cabin, `launcher:0|1`, `site:0|1`, `near|mid|far`
 * through the fineness. Plain sun and sky on the vertex colours, back faces culled as the game culls them.
 */
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';

const [what, out, eyeS, atS, fineS = '2', fov = '40', layS = ''] = process.argv.slice(2) as string[];
const fine = Number(fineS) as 0 | 1 | 2;
const root = new THREE.Group();
const mat = new THREE.MeshStandardMaterial();
const add = (g: THREE.BufferGeometry) => root.add(new THREE.Mesh(g, mat));
const [kind, arg] = what!.split(':');
if (kind === 'v750' || kind === 'v600') {
  const { missile } = await import('../../src/render/battery/missile');
  const { V600, V750 } = await import('../../src/gull/game/battery');
  add(missile(kind === 'v750' ? V750 : V600, fine, arg === 'p').geometry());
} else if (kind === 'site') {
  const { buildBatteries, practiceLaunchers } = await import('../../src/render/battery');
  const b = buildBatteries({ ground: () => 0, low: fine === 1 });
  const lod = b.group.children[Number(arg)] as THREE.LOD;
  lod.position.set(0, 0, 0);
  const lvl = fine === 0 ? Number(process.env.LEVEL ?? 1) : 0;
  if (layS) {
    const [el, tr] = layS.split(',').map(Number);
    const d = practiceLaunchers(b.group)[Number(arg)]!;
    for (let i = 0; i < d.count; i++) d.lay(i, (tr! * Math.PI) / 180, (el! * Math.PI) / 180);
    d.aim((tr! * Math.PI) / 180, (el! * Math.PI) / 180);
    d.commit();
  }
  root.add(lod.levels[lvl]!.object);
  console.log(JSON.stringify(b.stats));
} else {
  const { pieceForPreview } = await import('../../src/render/battery');
  root.add(pieceForPreview(what!, fine));
}
root.updateMatrixWorld(true);
const S = Number(process.env.SS ?? 2);
const [W, H] = [960 * S, 540 * S];
const cam = new THREE.PerspectiveCamera(Number(fov), W / H, 0.1, 800);
cam.position.fromArray(eyeS!.split(',').map(Number));
cam.lookAt(...(atS!.split(',').map(Number) as [number, number, number]));
cam.updateMatrixWorld(true);
const vm = cam.matrixWorldInverse.elements;
const pr = cam.projectionMatrix.elements;
const Z = new Float32Array(W * H).fill(Infinity);
const px = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px.set([0xa9 + (20 * y) / H, 0xbf + (14 * y) / H, 0xd4], (y * W + x) * 3);
const sun = new THREE.Vector3(0.55, 0.62, 0.45).normalize();
const curve = (v: number) => { const x = v * 1.9; return 255 * Math.min(1, ((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)) ** (1 / 2.2)); };
function tri(p: number[], n: number[], c: number[]): void {
  const s: [number, number, number][] = [];
  for (let k = 0; k < 9; k += 3) {
    const [x, y, z] = [p[k]!, p[k + 1]!, p[k + 2]!];
    const vz = vm[2]! * x + vm[6]! * y + vm[10]! * z + vm[14]!;
    if (vz > -0.1) return;
    const vx = vm[0]! * x + vm[4]! * y + vm[8]! * z + vm[12]!;
    const vy = vm[1]! * x + vm[5]! * y + vm[9]! * z + vm[13]!;
    s.push([((pr[0]! * vx) / -vz / 2 + 0.5) * W, (0.5 - (pr[5]! * vy) / -vz / 2) * H, -1 / vz]);
  }
  const [A, B, C] = s as [[number, number, number], [number, number, number], [number, number, number]];
  const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
  if (area >= 0) return;
  const lit = [0, 3, 6].map((k) => 0.36 + 0.2 * n[k + 1]! + 1.0 * Math.max(0, n[k]! * sun.x + n[k + 1]! * sun.y + n[k + 2]! * sun.z));
  const [x0, x1] = [Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0])))];
  const [y0, y1] = [Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])))];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const [qx, qy] = [x + 0.5, y + 0.5];
    const a = ((B[0] - qx) * (C[1] - qy) - (C[0] - qx) * (B[1] - qy)) / area;
    const b = ((C[0] - qx) * (A[1] - qy) - (A[0] - qx) * (C[1] - qy)) / area;
    const d = 1 - a - b;
    if (a < 0 || b < 0 || d < 0) continue;
    const z = 1 / (a * A[2] + b * B[2] + d * C[2]);
    const k = y * W + x;
    if (z >= Z[k]!) continue;
    Z[k] = z;
    const l = a * lit[0]! + b * lit[1]! + d * lit[2]!;
    for (let j = 0; j < 3; j++) px[k * 3 + j] = curve((a * c[j]! + b * c[3 + j]! + d * c[6 + j]!) * l);
  }
}
if (!process.env.NOFLOOR) for (let x = -120; x < 120; x += 8) for (let z = -120; z < 120; z += 8) {
  const g = (Math.abs(x + z) / 8) % 2 ? [0.075, 0.1, 0.035] : [0.08, 0.108, 0.038];
  const N = [0, 1, 0, 0, 1, 0, 0, 1, 0];
  tri([x, -0.02, z, x, -0.02, z + 8, x + 8, -0.02, z + 8], N, [...g, ...g, ...g]);
  tri([x, -0.02, z, x + 8, -0.02, z + 8, x + 8, -0.02, z], N, [...g, ...g, ...g]);
}
let count = 0;
const M = new THREE.Matrix4();
const v = new THREE.Vector3();
const draw = (g: THREE.BufferGeometry, m: THREE.Matrix4) => {
  const [p, c, nr] = ['position', 'color', 'normal'].map((k) => g.getAttribute(k) as THREE.BufferAttribute);
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  if (Math.abs(m.determinant()) < 1e-9) return;
  for (let i = 0; i < p!.count; i += 3) {
    const [P, N, C]: [number[], number[], number[]] = [[], [], []];
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(p!, i + k).applyMatrix4(m).toArray(P, k * 3);
      v.fromBufferAttribute(nr!, i + k).applyMatrix3(nm).normalize().toArray(N, k * 3);
      C.push(c!.getX(i + k), c!.getY(i + k), c!.getZ(i + k));
    }
    tri(P, N, C);
    count++;
  }
};
root.traverseVisible((o) => {
  const m = o as THREE.InstancedMesh;
  if (!m.isMesh) return;
  if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); draw(m.geometry, M.premultiply(m.matrixWorld)); }
  else draw(m.geometry, m.matrixWorld);
});
if (S === 1) writeFileSync(out!, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), px]));
else {
  const [w, h] = [W / S, H / S];
  const o = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let j = 0; j < 3; j++) {
    let t = 0;
    for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) t += px[((y * S + a) * W + x * S + b) * 3 + j]!;
    o[(y * w + x) * 3 + j] = t / (S * S);
  }
  writeFileSync(out!, Buffer.concat([Buffer.from(`P6 ${w} ${h} 255\n`), o]));
}
console.log(what, fine, count, 'triangles');
