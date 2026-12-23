// What hangs loose, and what is inside out, in every model the studio can draw (the owner: "the star beneath it appears
// to be floating"). Each model's triangles are welded into pieces; pieces whose surfaces come within `gap` of each
// other are one cluster, and so is the ground (y under 0.03) where the thing stands on it. A cluster away from the
// largest is loose. A closed piece of negative volume is wound inside out.
//   node_modules/.bin/esbuild tools/review10/loose.ts --bundle --platform=node --format=cjs --outfile=<scratch>/loose.cjs
//   node <scratch>/loose.cjs [gap m] [subject…]
import * as THREE from 'three';
import { makeSubject } from '../../src/studio/subjects';
import { VEHICLES } from '../../src/render/period/vehicles';
import { FLEET_67 } from '../../src/gull/game/fleet67';

const args = process.argv.slice(2);
const GAP = Number(args[0]) || 0.02;
const list = args.slice(1).length
  ? args.slice(1)
  : [
      ...VEHICLES.map((v) => `car:${v.id}`),
      ...FLEET_67.map((v) => `moored:${v.id}`),
      ...'dmu-motor dmu-trailer loco coach-maroon coach-bg van gate leaf arm'.split(' ').map((x) => `train:${x}`),
      ...'tug float gilbert cardiff greenway bridge paddler coaster tanker p122 p183 picket cruiser'.split(' ').map((x) => `river:${x}`),
      ...'mi4 mi6 ka15'.split(' ').map((x) => `heli:${x}`),
      ...'k6 pillar lampbox lampFloat lampBayard column belisha signNew signOld fingerpost busstop bench bollard bin pole placard'.split(' ').map((x) => `furn:${x}`),
      ...'rod bucket ball dog cup cone case basket crabline glasses balalaika bayan contrabass tambourine clipboard permit'.split(' ').map((x) => `thing:${x}`),
      ...'chip pasty bun crust dispatch document tin annex lid wheel film warrant mackerel sugar chips dossier carbon crab worm fishhead sandwich potato biscuit'.split(' ').map((x) => `item:${x}`),
      ...'nest table chair mug barrel field_kitchen pump sill bench newspaper lamp ammo_stack stand lectern refreshments pile lobster_pot bollard case ledge'.split(' ').map((x) => `prop:${x}`),
      ...'dorothy wendy lady'.split(' ').map((x) => `boat:${x}`),
      ...'submarine fuel_jetty quay_lamp stores crate bucket floating_bridge kulik_net dachshund paddle_steamer staff_car ferry_gate halt dmu pavilion paperweight jetty_rail launch winch boom winch_key searchlight lighter boat_boom whaler paint_stage ship_ladder paint_punt'.split(' ').map((x) => `set:${x}`),
      ...'friend banner samovar'.split(' ').map((x) => `payoff:${x}`),
      'battery:0', 'battery:1', 'coco:x',
    ];

class Find {
  p: number[] = [];
  add(): number { this.p.push(this.p.length); return this.p.length - 1; }
  of(i: number): number { while (this.p[i] !== i) i = this.p[i] = this.p[this.p[i]!]!; return i; }
  join(a: number, b: number): void { this.p[this.of(a)] = this.of(b); }
}

function triangles(root: THREE.Object3D): { v: Float64Array; mesh: string }[] {
  const out: { v: Float64Array; mesh: string }[] = [];
  root.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  const im = new THREE.Matrix4();
  root.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material;
    if (mat.transparent && mat.opacity < 0.2) return;
    const g = m.geometry;
    const pos = g.getAttribute('position');
    if (!pos) return;
    const idx = g.index;
    const n = idx ? idx.count : pos.count;
    const inst = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1;
    for (let k = 0; k < inst; k++) {
      const w = m.matrixWorld.clone();
      if ((m as THREE.InstancedMesh).isInstancedMesh) {
        (m as THREE.InstancedMesh).getMatrixAt(k, im);
        w.multiply(im);
      }
      if (Math.abs(w.determinant()) < 1e-12) continue;
      const flip = w.determinant() < 0;
      const v = new Float64Array(n * 3);
      for (let i = 0; i < n; i++) {
        const j = flip ? i - (i % 3) + [0, 2, 1][i % 3]! : i;
        p.fromBufferAttribute(pos, idx ? idx.getX(j) : j).applyMatrix4(w);
        v.set([p.x, p.y, p.z], i * 3);
      }
      out.push({ v, mesh: m.name || '?' });
    }
  });
  return out;
}

for (const id of list) {
  let root: THREE.Object3D;
  try {
    root = makeSubject(id, '', NaN).object;
  } catch (e) {
    console.log(id, 'ERR', String(e).slice(0, 100));
    continue;
  }
  const weld = new Map<string, number>();
  const uf = new Find();
  const at: number[][] = [];
  const tri: [number, number, number, string][] = [];
  for (const { v, mesh } of triangles(root)) {
    for (let i = 0; i + 8 < v.length; i += 9) {
      const c = [0, 1, 2].map((k) => {
        const q = [v[i + k * 3]!, v[i + k * 3 + 1]!, v[i + k * 3 + 2]!];
        const key = mesh + q.map((x) => Math.round(x * 5000)).join();
        let n = weld.get(key);
        if (n === undefined) { n = uf.add(); weld.set(key, n); at.push(q); }
        return n;
      }) as [number, number, number];
      if (c[0] === c[1] || c[1] === c[2] || c[0] === c[2]) continue;
      uf.join(c[0], c[1]);
      uf.join(c[1], c[2]);
      tri.push([...c, mesh]);
    }
  }
  interface Piece { tris: typeof tri; min: number[]; max: number[] }
  const pieces = new Map<number, Piece>();
  for (const t of tri) {
    const r = uf.of(t[0]);
    let q = pieces.get(r);
    if (!q) pieces.set(r, (q = { tris: [], min: [9e9, 9e9, 9e9], max: [-9e9, -9e9, -9e9] }));
    q.tris.push(t);
    for (const k of [0, 1, 2]) for (const a of [0, 1, 2]) {
      q.min[a] = Math.min(q.min[a]!, at[t[k] as number]![a]!);
      q.max[a] = Math.max(q.max[a]!, at[t[k] as number]![a]!);
    }
  }
  const all = [...pieces.values()];
  // Clusters: surfaces sampled every `GAP`/2 or so (coarser on big triangles would miss a contact), hashed.
  const cl = new Find();
  all.forEach(() => cl.add());
  const ground = cl.add();
  const grid = new Map<number, number>();
  const key = (a: number, b: number, c: number) => ((a + 65536) * 131072 + (b + 65536)) * 131072 + (c + 65536);
  const S = GAP;
  let samples = 0;
  const put = (i: number, x: number, y: number, z: number) => {
    samples++;
    const a = Math.floor(x / S), b = Math.floor(y / S), c = Math.floor(z / S);
    if (y < 0.03) cl.join(i, ground);
    const k0 = key(a, b, c);
    if (grid.get(k0) === i) return;
    for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) for (let dc = -1; dc <= 1; dc++) {
      const n = grid.get(key(a + da, b + db, c + dc));
      if (n !== undefined) cl.join(n, i);
    }
    grid.set(k0, i);
  };
  const box = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).length();
  if (box > 60 && !args[1]) { console.log(id, 'too big for this gap'); continue; }
  all.forEach((q, i) => {
    for (const t of q.tris) {
      const [a, b, c] = [at[t[0]]!, at[t[1]]!, at[t[2]]!];
      const e = Math.max(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!), Math.hypot(c[0]! - b[0]!, c[1]! - b[1]!, c[2]! - b[2]!), Math.hypot(a[0]! - c[0]!, a[1]! - c[1]!, a[2]! - c[2]!));
      const n = Math.min(400, Math.max(1, Math.ceil(e / S)));
      for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) {
        const f = u / n, g = w / n, h = 1 - f - g;
        put(i, a[0]! * f + b[0]! * g + c[0]! * h, a[1]! * f + b[1]! * g + c[1]! * h, a[2]! * f + b[2]! * g + c[2]! * h);
      }
      if (samples > 6e7) return;
    }
  });
  const groups = new Map<number, Piece[]>();
  all.forEach((q, i) => { const r = cl.of(i); (groups.get(r) ?? groups.set(r, []).get(r)!).push(q); });
  const size = (g: Piece[]) => g.reduce((s, q) => s + q.tris.length, 0);
  const sorted = [...groups.values()].sort((a, b) => size(b) - size(a));
  const rnd = (x: number) => +x.toFixed(2);
  const loose = sorted.slice(1).map((g) => {
    const lo = [0, 1, 2].map((a) => Math.min(...g.map((q) => q.min[a]!)));
    const hi = [0, 1, 2].map((a) => Math.max(...g.map((q) => q.max[a]!)));
    return `${g[0]!.tris[0]![3]} ${size(g)}t at (${lo.map((x, a) => rnd((x + hi[a]!) / 2)).join()}) size ${lo.map((x, a) => rnd(hi[a]! - x)).join('x')}`;
  });
  let inside = 0, insideTris = 0;
  const where: string[] = [];
  for (const q of all) {
    const edges = new Map<string, number>();
    let vol = 0;
    for (const t of q.tris) {
      const [a, b, c] = [at[t[0]]!, at[t[1]]!, at[t[2]]!];
      vol += (a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!)) / 6;
      for (const [x, y] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]] as const) { const k = x < y ? `${x},${y}` : `${y},${x}`; edges.set(k, (edges.get(k) ?? 0) + 1); }
    }
    if (q.tris.length >= 8 && [...edges.values()].every((n) => n === 2) && vol < -1e-7) {
      inside++; insideTris += q.tris.length;
      if (where.length < 4) where.push(`${q.tris[0]![3]} (${q.min.map((x, a) => rnd((x + q.max[a]!) / 2)).join()}) ${q.min.map((x, a) => rnd(q.max[a]! - x)).join('x')}`);
    }
  }
  if (loose.length || inside) console.log(`${id}: ${tri.length}t, ${all.length} pieces; LOOSE ${loose.length}: ${loose.slice(0, 7).join(' | ')}${inside ? `; INSIDE OUT ${inside} pieces ${insideTris}t: ${where.join(' | ')}` : ''}`);
  else console.log(`${id}: ${tri.length}t ok`);
}
