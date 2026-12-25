/**
 * A picture of a vessel without a browser, to look at a model while another agent has the machine's one browser:
 *
 *   npx tsx tools/ships/preview.ts <vessel> <out.ppm> <eye x,y,z> <at x,y,z> [near|far|solid] [fov]
 *
 * vessel: coaster, tanker, paddler, totnes, duke, bridge, tug, float, gilbert, cardiff, dartmouth, berry, greenway. Plain sun and sky on the vertex colours, back faces
 * culled as the game culls them, the water as a flat green plane. The eye is in the model's frame (x starboard, y up,
 * z aft). `far` draws what is drawn beyond her near distance; `solid` the outline she is measured by.
 */
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';

const { coaster1967, tanker1967, paddler1967 } = await import('../../src/render/afloat/lying1967');
const { buildM5Prop } = await import('../../src/gull/view/m5props');
const F = { ...(await import('../../src/render/afloat/ferries1967')), ...(await import('../../src/render/afloat/riverboats1967')) };
const [what, out, eyeS, atS, tier = 'near', fov = '45'] = process.argv.slice(2);
const make: Record<string, () => THREE.Object3D> = {
  coaster: () => coaster1967(49, 8),
  tanker: () => tanker1967(40, 7.5),
  paddler: () => paddler1967(34.7, 8.5, false, 'KINGSWEAR CASTLE'),
  totnes: () => paddler1967(34.7, 8.5, true, 'TOTNES CASTLE'),
  duke: () => buildM5Prop({ id: 'duke', kind: 'paddle_steamer', pos: { e: 0, n: 0, h: 0 }, yaw: 0, data: { name: 'DUKE OF DEVONSHIRE' } } as never),
  bridge: () => F.bridge1967(),
  tug: () => F.tug1967(0),
  float: () => F.float1967(25, 10),
  cardiff: () => F.rds1967(30.5, 6.4, 3),
  dartmouth: () => F.rds1967(26.5, 6.1, 3, false, 'DARTMOUTH CASTLE'),
  berry: () => F.rds1967(20, 5, 3, false, 'BERRY CASTLE'),
  greenway: () => F.rds1967(14, 5, 2),
  gilbert: () => F.gilbert1967(17.6, 4.1, 0),
};
// (enrich) add:<id>, an addition of 1967 (src/render/additions67/): near, far, or `solid` as the plan's boxes.
if (what!.startsWith('add:')) {
  const { ADDITION_MODELS } = await import('../../src/render/additions67/index');
  const { made } = await import('../../src/render/additions67/kit67');
  const { ADDITION_SHAPES } = await import('../../src/gull/game/additions67');
  const id = what!.slice(4) as keyof typeof ADDITION_MODELS;
  make[what!] = () => {
    const g = new THREE.Group();
    if (tier === 'solid') for (const [x0, x1, z0, z1, y0, y1] of ADDITION_SHAPES[id]().b) g.add(new THREE.Mesh(new THREE.BoxGeometry(x1! - x0!, y1! - y0!, z1! - z0!).translate((x0! + x1!) / 2, (y0! + y1!) / 2, (z0! + z1!) / 2), new THREE.MeshStandardMaterial({ color: 0xb08a5a })));
    else g.add(new THREE.Mesh(made(ADDITION_MODELS[id].draw, tier !== 'far', id === 'net-beach' ? (x) => -0.16 * x : undefined).geometry(), new THREE.MeshStandardMaterial()));
    return g;
  };
}
const o = make[what!]!();
o.updateMatrixWorld(true);
const [W, H] = [1120, 630];
const cam = new THREE.PerspectiveCamera(Number(fov), W / H, 0.2, 800);
cam.position.fromArray(eyeS!.split(',').map(Number));
cam.lookAt(...(atS!.split(',').map(Number) as [number, number, number]));
cam.updateMatrixWorld(true);
const view = cam.matrixWorldInverse;
const pr = cam.projectionMatrix.elements;
const Z = new Float32Array(W * H).fill(Infinity);
const px = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px.set([0xb9 - y / 12, 0xc9 - y / 14, 0xd4 - y / 20], (y * W + x) * 3);
const sun = new THREE.Vector3(0.55, 0.62, -0.45).normalize();
const srgb = (v: number) => 255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const tri = (P: THREE.Vector3[], n: THREE.Vector3, c: [number, number, number], shine: number) => {
  const v = P.map((p) => p.clone().applyMatrix4(view));
  if (v.some((p) => p.z > -0.2)) return;
  const s = v.map((p) => [((pr[0]! * p.x) / -p.z / 2 + 0.5) * W, (0.5 - (pr[5]! * p.y) / -p.z / 2) * H, -1 / p.z] as const);
  const area = (s[1]![0] - s[0]![0]) * (s[2]![1] - s[0]![1]) - (s[2]![0] - s[0]![0]) * (s[1]![1] - s[0]![1]);
  if (area >= 0) return;
  const lit = 0.34 + 0.2 * n.y + 1.05 * Math.max(0, n.dot(sun));
  const col = c.map((k) => srgb(k * lit + shine * 0.25 * Math.max(0, n.y + 0.4)));
  const [x0, x1] = [Math.max(0, Math.floor(Math.min(...s.map((q) => q[0])))), Math.min(W - 1, Math.ceil(Math.max(...s.map((q) => q[0]))))];
  const [y0, y1] = [Math.max(0, Math.floor(Math.min(...s.map((q) => q[1])))), Math.min(H - 1, Math.ceil(Math.max(...s.map((q) => q[1]))))];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const [qx, qy] = [x + 0.5, y + 0.5];
    const a = ((s[1]![0] - qx) * (s[2]![1] - qy) - (s[2]![0] - qx) * (s[1]![1] - qy)) / area;
    const b = ((s[2]![0] - qx) * (s[0]![1] - qy) - (s[0]![0] - qx) * (s[2]![1] - qy)) / area;
    const d = 1 - a - b;
    if (a < 0 || b < 0 || d < 0) continue;
    const z = 1 / (a * s[0]![2] + b * s[1]![2] + d * s[2]![2]);
    const k = y * W + x;
    if (z >= Z[k]!) continue;
    Z[k] = z;
    px.set(col, k * 3);
  }
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
for (let x = -120; x < 120; x += 12) for (let z = -120; z < 120; z += 12) {
  const q = [V(x, 0, z), V(x, 0, z + 12), V(x + 12, 0, z + 12), V(x + 12, 0, z)];
  tri([q[0]!, q[1]!, q[2]!], V(0, 1, 0), [0.012, 0.05, 0.05], 0);
  tri([q[0]!, q[2]!, q[3]!], V(0, 1, 0), [0.012, 0.05, 0.05], 0);
}
let count = 0;
o.traverseVisible((x) => {
  const m = x as THREE.Mesh;
  if (!m.isMesh || m.name === 'wake' || (m.material as THREE.Material).transparent) return;
  const g = m.geometry;
  const p = g.getAttribute('position');
  const c = g.getAttribute('color') as THREE.BufferAttribute | undefined;
  const nr = g.getAttribute('normal');
  const f = g.getAttribute('aFinish') as THREE.BufferAttribute | undefined;
  const base = (m.material as THREE.MeshStandardMaterial).color ?? new THREE.Color(1, 1, 1);
  const n = g.index?.count ?? p.count;
  const u = m.userData as { skip?: number; solidCount?: number; farCount?: number };
  const [a, b] = tier === 'solid' ? [0, u.solidCount ?? n] : [u.skip ?? 0, tier === 'far' ? (u.farCount ?? u.solidCount ?? n) : n];
  const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
  for (let i = a; i < b; i += 3) {
    const id = [0, 1, 2].map((k) => (g.index ? g.index.getX(i + k) : i + k));
    const P = id.map((k) => new THREE.Vector3().fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld));
    const N = id.reduce((s, k) => s.add(new THREE.Vector3().fromBufferAttribute(nr, k)), V(0, 0, 0)).applyMatrix3(nm).normalize();
    const col: [number, number, number] = c ? [c.getX(id[0]!) * base.r, c.getY(id[0]!) * base.g, c.getZ(id[0]!) * base.b] : [base.r, base.g, base.b];
    tri(P, N, col, f && f.getX(id[0]!) < -0.5 ? 1 : 0);
    count++;
    if ((m.material as THREE.Material).side === THREE.DoubleSide) tri([P[0]!, P[2]!, P[1]!], N.clone().negate(), col, 0);
  }
});
writeFileSync(out!, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), px]));
console.log(what, tier, count, 'triangles');
