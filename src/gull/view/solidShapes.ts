/**
 * handoff: (solids) The solid shape of a drawn model, read from its triangles: a few upright boxes for its bulk (a
 * car's bonnet, cabin and boot; a hull's slices, the deck and the cabin on it) and a post for each thin upright that
 * stands clear of it (a mast). For src/gull/game/scenery.ts, which places them in the world.
 *
 * How: the model's triangles are sampled densely and binned into a grid of cells seen from above, each cell keeping
 * the highest point in it and which heights it holds. The bulk is that height map opened by a square of `open` metres
 * (what is thinner than that goes: rigging, rails, a mast, an aerial). A cell that rises more than a metre over the
 * bulk and is filled from top to bottom for more than `postRun` metres is part of a post (a mast is; a stay, a shroud
 * or a forestay, slanting through a cell, is not). The bulk is cut into slices along the model, each a box to its
 * deck (the low part of its width) and a box over what stands on that deck; slices alike are merged.
 */
import * as THREE from 'three';
import type { Shape, ShapeBox, ShapePost } from '../game/scenery';

export interface ShapeOpts {
  /** Cell size of the height map (m, model frame). */
  cell: number;
  /** Things thinner than this (m) are not bulk. */
  open: number;
  /** Slice length along the model (m). */
  slice: number;
  /** Below this height (m) is not part of the bulk (the water at a boat's waterline, the road under a car). */
  floor: number;
  /** Where the boxes start (m): the ground, or below a boat's waterline. */
  bottom: number;
  /** Two slices whose tops are within this (m) are merged. */
  tol: number;
  /** A post is filled from its top down for at least this (m). */
  postRun?: number;
  /** Heights binned for the posts (m). */
  bin?: number;
}

const NONE = -Infinity;

/** Every triangle of the model, in its own frame (its root's transform left out). */
function triangles(root: THREE.Object3D): Float32Array {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const m = new THREE.Matrix4();
  const out: number[] = [];
  const v = new THREE.Vector3();
  // A model with levels of detail is measured as it is drawn close to: its first level alone, whichever level the last
  // camera left showing. (The patrol vessels' plain far shape is one mesh, and it was measured with the near model
  // whenever the camera stood far off at the bake: a block of nothing astern of the submarine chaser.)
  const meshes: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D, shown: boolean) => {
    if ((o as THREE.Mesh).isMesh && shown) meshes.push(o as THREE.Mesh);
    const lod = o as THREE.LOD;
    const near = lod.isLOD ? lod.levels[0]?.object : undefined;
    for (const c of o.children) {
      if (near) {
        if (c === near) walk(c, true);
        else if (!lod.levels.some((l) => l.object === c)) walk(c, c.visible);
      } else walk(c, c.visible);
    }
  };
  walk(root, root.visible);
  for (const mesh of meshes) {
    const g = mesh.geometry as THREE.BufferGeometry;
    const pos = g.getAttribute('position');
    if (!pos) continue;
    m.multiplyMatrices(inv, mesh.matrixWorld);
    const idx = g.index;
    // handoff: (craft) a vessel kit's drawing-only fittings come after its solid parts (vessels.ts Kit.fine).
    const count = Math.min(idx ? idx.count : pos.count, (mesh.userData.solidCount as number | undefined) ?? Infinity);
    const im = (mesh as THREE.InstancedMesh).isInstancedMesh ? (mesh as THREE.InstancedMesh) : undefined;
    const insts = im ? im.count : 1;
    const mi = new THREE.Matrix4();
    for (let k = 0; k < insts; k++) {
      const mm = im ? new THREE.Matrix4().multiplyMatrices(m, (im.getMatrixAt(k, mi), mi)) : m;
      for (let i = 0; i < count; i++) {
        const j = idx ? idx.getX(i) : i;
        v.fromBufferAttribute(pos, j).applyMatrix4(mm);
        out.push(v.x, v.y, v.z);
      }
    }
  }
  return Float32Array.from(out);
}

/** The solid shape of a model (or a geometry), in its own frame. */
export function shapeOf(model: THREE.Object3D | THREE.BufferGeometry, o: ShapeOpts): Shape {
  const root = (model as THREE.BufferGeometry).isBufferGeometry ? new THREE.Mesh(model as THREE.BufferGeometry) : (model as THREE.Object3D);
  const tri = triangles(root);
  if (!tri.length) return { boxes: [], posts: [] };
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  let yMax = -Infinity;
  for (let i = 0; i < tri.length; i += 3) {
    x0 = Math.min(x0, tri[i]!);
    x1 = Math.max(x1, tri[i]!);
    yMax = Math.max(yMax, tri[i + 1]!);
    z0 = Math.min(z0, tri[i + 2]!);
    z1 = Math.max(z1, tri[i + 2]!);
  }
  const c = o.cell;
  const ox = x0 - c;
  const oz = z0 - c;
  const nx = Math.ceil((x1 - ox) / c) + 2;
  const nz = Math.ceil((z1 - oz) / c) + 2;
  const H = new Float64Array(nx * nz).fill(NONE);
  const bin = o.bin ?? 0.25;
  const nb = Math.max(1, Math.ceil((yMax - o.floor) / bin) + 1);
  const fill = new Uint8Array(nx * nz * nb);
  const put = (x: number, y: number, z: number) => {
    const i = Math.floor((x - ox) / c);
    const j = Math.floor((z - oz) / c);
    if (i < 0 || j < 0 || i >= nx || j >= nz) return;
    const k = j * nx + i;
    if (y > H[k]!) H[k] = y;
    const b = Math.floor((y - o.floor) / bin);
    if (b >= 0 && b < nb) fill[k * nb + b] = 1;
  };
  // Each triangle sampled at about a quarter of a cell (and of a height bin) apart.
  const step = Math.min(c, bin) / 4;
  for (let t = 0; t < tri.length; t += 9) {
    const ax = tri[t]!, ay = tri[t + 1]!, az = tri[t + 2]!;
    const bx = tri[t + 3]!, by = tri[t + 4]!, bz = tri[t + 5]!;
    const cx = tri[t + 6]!, cy = tri[t + 7]!, cz = tri[t + 8]!;
    const len = Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - ax, cy - ay, cz - az), Math.hypot(cx - bx, cy - by, cz - bz));
    const n = Math.max(1, Math.ceil(len / step));
    for (let i = 0; i <= n; i++) {
      for (let j = 0; i + j <= n; j++) {
        const u = i / n;
        const w = j / n;
        const a = 1 - u - w;
        put(ax * a + bx * u + cx * w, ay * a + by * u + cy * w, az * a + bz * u + cz * w);
      }
    }
  }
  // The bulk: H opened by a square of side `open` (erode, then dilate), above the floor.
  const r = Math.max(0, Math.round(o.open / c / 2));
  const at = (A: Float64Array, i: number, j: number) => (i < 0 || j < 0 || i >= nx || j >= nz ? NONE : A[j * nx + i]!);
  const lowH = new Float64Array(nx * nz);
  for (let k = 0; k < nx * nz; k++) lowH[k] = H[k]! > o.floor ? H[k]! : NONE;
  const pass = (src: Float64Array, min: boolean): Float64Array => {
    // Separable: along x, then along z.
    const tmp = new Float64Array(nx * nz);
    const dst = new Float64Array(nx * nz);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        let v = min ? Infinity : NONE;
        for (let d = -r; d <= r; d++) {
          const q = at(src, i + d, j);
          v = min ? Math.min(v, q) : Math.max(v, q);
        }
        tmp[j * nx + i] = v;
      }
    }
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        let v = min ? Infinity : NONE;
        for (let d = -r; d <= r; d++) {
          const q = at(tmp, i, j + d);
          v = min ? Math.min(v, q) : Math.max(v, q);
        }
        dst[j * nx + i] = v;
      }
    }
    return dst;
  };
  const B = r > 0 ? pass(pass(lowH, true), false) : lowH;
  const cellX = (i: number) => ox + (i + 0.5) * c;
  const cellZ = (j: number) => oz + (j + 0.5) * c;

  // Posts: cells well over the bulk, filled from their top down for postRun.
  const run = Math.max(1, Math.round((o.postRun ?? 1.5) / bin));
  const postCell = new Uint8Array(nx * nz);
  const runBottom = new Float64Array(nx * nz);
  for (let k = 0; k < nx * nz; k++) {
    const h = H[k]!;
    if (h === NONE || h - Math.max(B[k]!, o.floor) < 1) continue;
    const top = Math.min(nb - 1, Math.floor((h - o.floor) / bin));
    let b = top;
    while (b >= 0 && fill[k * nb + b]) b--;
    if (top - b >= run) {
      postCell[k] = 1;
      runBottom[k] = o.floor + (b + 1) * bin;
    }
  }
  const posts: ShapePost[] = [];
  const seen = new Uint8Array(nx * nz);
  for (let k = 0; k < nx * nz; k++) {
    if (!postCell[k] || seen[k]) continue;
    const cells: number[] = [];
    const stack = [k];
    seen[k] = 1;
    while (stack.length) {
      const q = stack.pop()!;
      cells.push(q);
      const qi = q % nx;
      const qj = (q - qi) / nx;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const i = qi + di;
          const j = qj + dj;
          if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
          const p = j * nx + i;
          if (postCell[p] && !seen[p]) {
            seen[p] = 1;
            stack.push(p);
          }
        }
      }
    }
    let sx = 0;
    let sz = 0;
    let top = NONE;
    let foot = Infinity;
    for (const q of cells) {
      sx += cellX(q % nx);
      sz += cellZ(Math.floor(q / nx));
      top = Math.max(top, H[q]!);
      foot = Math.min(foot, runBottom[q]!);
    }
    const px = sx / cells.length;
    const pz = sz / cells.length;
    let rad = 0;
    for (const q of cells) rad = Math.max(rad, Math.hypot(cellX(q % nx) - px, cellZ(Math.floor(q / nx)) - pz));
    // A cluster wider than a post is not one (the edge of something drawn finer than the bulk keeps).
    if (rad > 0.6) continue;
    posts.push({ x: px, z: pz, y0: foot, y1: top, r: Math.max(0.05, rad + c / 4) });
  }

  // The bulk in slices along z; in each, the tops across it in runs of about one height, a box to each run's top.
  type Slab = { x0: number; x1: number; z0: number; z1: number; y1: number };
  // (ships2) A model that says how finely it is to be read along its length (the larger ships: SOLID_SLICE, shipwright.ts).
  const per = Math.max(1, Math.round(((root.userData.solidSlice as number | undefined) ?? o.slice) / c));
  const slabs: Slab[][] = [];
  const top = new Float64Array(nx);
  for (let j0 = 0; j0 < nz; j0 += per) {
    top.fill(NONE);
    for (let j = j0; j < Math.min(nz, j0 + per); j++) for (let i = 0; i < nx; i++) top[i] = Math.max(top[i]!, B[j * nx + i]!);
    const za = oz + j0 * c;
    const zb = oz + Math.min(nz, j0 + per) * c;
    const runs: Slab[] = [];
    let i = 0;
    while (i < nx) {
      if (top[i] === NONE) {
        i++;
        continue;
      }
      let lo = top[i]!;
      let hi = lo;
      let k = i + 1;
      while (k < nx && top[k] !== NONE && Math.max(hi, top[k]!) - Math.min(lo, top[k]!) <= o.tol) {
        lo = Math.min(lo, top[k]!);
        hi = Math.max(hi, top[k]!);
        k++;
      }
      runs.push({ x0: ox + i * c, x1: ox + k * c, z0: za, z1: zb, y1: hi });
      i = k;
    }
    slabs.push(runs);
  }
  // Along z, a run carries on into the next slice's run of the same width and about the same top.
  const boxes: ShapeBox[] = [];
  let open: Slab[] = [];
  for (const runs of slabs) {
    const next: Slab[] = [];
    for (const r of runs) {
      const k = open.findIndex((q) => Math.abs(q.z1 - r.z0) < 1e-6 && Math.abs(q.x0 - r.x0) < 1e-6 && Math.abs(q.x1 - r.x1) < 1e-6 && Math.abs(q.y1 - r.y1) <= o.tol);
      if (k >= 0) {
        const q = open.splice(k, 1)[0]!;
        next.push({ ...q, z1: r.z1, y1: Math.max(q.y1, r.y1) });
      } else next.push({ ...r });
    }
    for (const q of open) boxes.push({ x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, y0: o.bottom, y1: q.y1 });
    open = next;
  }
  for (const q of open) boxes.push({ x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, y0: o.bottom, y1: q.y1 });
  return { boxes, posts };
}

/**
 * Gull Britannia: (motors) a road vehicle's shape with nothing narrow standing out past its ends: a box narrower than
 * `narrow` (m across) where it stands alone is cut back to the bow and the stern of the whole body. A number plate, an over-rider, a spare
 * wheel or a ladder on a tail read as a box a hand's breadth deep past the stern, and a gull walking along it caught
 * at its corner (reports/agents/roads.md: "a towbar"). What is drawn there stays drawn; only the solid is cut.
 */
export function trimEnds(shape: Shape, narrow = 1.2): Shape {
  // The bow and the stern are where the body is whole across: the union of the boxes over a slice of its length is
  // `narrow` or wider. Single boxes will not do: a bonnet between humped wings is several narrow columns.
  const cuts = [...new Set(shape.boxes.flatMap((b) => [b.z0, b.z1]))].sort((a, b) => a - b);
  let bow = Infinity, stern = -Infinity;
  for (let i = 1; i < cuts.length; i++) {
    const z = (cuts[i - 1]! + cuts[i]!) / 2;
    const spans = shape.boxes.filter((b) => b.z0 <= z && b.z1 >= z).map((b) => [b.x0, b.x1] as const).sort((a, b) => a[0] - b[0]);
    let across = 0, from = 0, to = -Infinity;
    for (const [a, b] of spans) {
      if (a > to) { if (to > -Infinity) across += to - from; from = a; to = b; } else to = Math.max(to, b);
    }
    if (to > -Infinity) across += to - from;
    if (across >= narrow) { bow = Math.min(bow, cuts[i - 1]!); stern = Math.max(stern, cuts[i]!); }
  }
  if (!(stern > bow)) return shape;
  const boxes: ShapeBox[] = [];
  for (const b of shape.boxes) {
    if (Math.min(b.z1, stern) - Math.max(b.z0, bow) > 0.01) boxes.push({ ...b, z0: Math.max(b.z0, bow), z1: Math.min(b.z1, stern) });
  }
  return { boxes, posts: shape.posts };
}
