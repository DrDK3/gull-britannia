import * as THREE from 'three';
import { castOnlyInto } from '../shadowCull';
import { FORMS, hedgeSkin, lineAt, Mesh, type HedgeLine, type HedgeRules, type SkinForm } from './hedgebank';

/**
 * Gull Britannia (agent fields): the hedgebanks drawn (./hedgebank.ts has their shapes). All of them plain, in tiles
 * so that a view draws only what it sees; and about the camera, nearest first, each length again in its near form
 * (lumps, leaf sprays, stone courses, what grows on the bank), whose plain form is then left out of its tile. A near
 * length is made when the camera first comes within reach of it, a few at a time, and let go when it is far behind.
 *
 * Every mesh is an InstancedMesh of one in the flower beds' material (`speckled`, ./townGreen.ts): one shader program
 * for the lot, and none of it is compiled in play.
 */

/** The near form by preset: how far it is drawn (m) and the most triangles of it. */
export const NEAR = { high: { reach: 48, triangles: 44_000, form: FORMS.near }, low: { reach: 30, triangles: 18_000, form: FORMS.nearLow } } as const satisfies Record<string, { reach: number; triangles: number; form: SkinForm }>;

const TILE_M = 400;

interface Tile {
  mesh: THREE.InstancedMesh;
  /** Every triangle of it, and each length's: the first index and how many. */
  all: Uint16Array;
  runs: Map<number, readonly [number, number]>;
  left: string;
}

interface Length {
  line: HedgeLine;
  tile: Tile;
  e: number;
  n: number;
  h: number;
  r: number;
  mesh?: THREE.InstancedMesh;
  triangles: number;
  d: number;
}

export class HedgeField {
  readonly group = new THREE.Group();
  private readonly tiles: Tile[] = [];
  private readonly lengths: Length[] = [];
  private readonly drawnNear = new Set<Length>();
  /** For the tests, the tools and the report. */
  readonly triangles: number;
  drawn = { lengths: 0, triangles: 0 };

  constructor(readonly lines: readonly HedgeLine[], private readonly rules: HedgeRules, private readonly material: THREE.Material, private readonly low: boolean) {
    this.group.name = 'hedges';
    const cells = new Map<string, number[]>();
    lines.forEach((l, k) => {
      const c = `${Math.floor((l.p0[0] + l.p1[0]) / 2 / TILE_M)},${Math.floor((l.p0[1] + l.p1[1]) / 2 / TILE_M)}`;
      const list = cells.get(c);
      if (list) list.push(k);
      else cells.set(c, [k]);
    });
    let triangles = 0;
    for (const list of cells.values()) {
      const m = new Mesh();
      const runs = new Map<number, readonly [number, number]>();
      for (const k of list) {
        const from = m.index.length;
        hedgeSkin(m, lines[k]!, FORMS.far, rules);
        runs.set(k, [from, m.index.length - from]);
      }
      triangles += m.index.length / 3;
      const mesh = this.mesh(m, false);
      const tile: Tile = { mesh, all: (mesh.geometry.index!.array as Uint16Array).slice(), runs, left: '' };
      this.tiles.push(tile);
      for (const k of list) {
        const l = lines[k]!;
        const p = lineAt(l, 0.5);
        this.lengths[k] = { line: l, tile, e: p.e, n: p.n, h: rules.groundAt(p.e, p.n) + 1.2, r: l.len / 2, triangles: 0, d: 0 };
      }
    }
    this.triangles = triangles;
  }

  private mesh(m: Mesh, near: boolean): THREE.InstancedMesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(m.nor, (v) => Math.round(v * 127)), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(m.col, (v) => Math.round(Math.min(1, v) * 65535)), 3, true));
    g.setAttribute('aStuff', new THREE.BufferAttribute(new Float32Array(m.stuff), 1));
    g.setAttribute('aCard', near ? new THREE.BufferAttribute(new Float32Array(m.card), 4) : new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
    if (m.pos.length / 3 > 65535) throw new Error('a tile of hedges is past its index');
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(m.index), 1));
    g.computeBoundingSphere();
    // The leaf sprays are spread in the shader.
    if (near) g.boundingSphere!.radius += 0.5;
    const mesh = new THREE.InstancedMesh(g, this.material, 1);
    mesh.setMatrixAt(0, new THREE.Matrix4());
    mesh.computeBoundingSphere();
    mesh.name = near ? 'hedges-near' : 'hedges';
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  /** `eye` in the scenery's own frame (heights above datum); at most `most` lengths made now. */
  update(eye: THREE.Vector3, most = Infinity): void {
    const { reach, triangles, form } = this.low ? NEAR.low : NEAR.high;
    const want: Length[] = [];
    for (const l of this.lengths) {
      l.d = Math.max(0, Math.hypot(l.e - eye.x, l.n + eye.z, l.h - eye.y) - l.r);
      if (l.d < reach) want.push(l);
      else if (l.mesh && l.d > reach * 2.5) {
        this.group.remove(l.mesh);
        l.mesh.geometry.dispose();
        l.mesh.dispose();
        l.mesh = undefined;
      }
    }
    want.sort((a, b) => a.d - b.d);
    this.drawnNear.clear();
    let sum = 0;
    for (const l of want) {
      if (!l.mesh) {
        if (most-- <= 0) continue;
        const m = new Mesh();
        hedgeSkin(m, l.line, form, this.rules);
        l.mesh = this.mesh(m, true);
        l.mesh.castShadow = true;
        castOnlyInto(l.mesh, 0b011); // handoff: (cinema) the nearest map now ends at 45 m (sunlight.ts)
        l.triangles = m.index.length / 3;
      }
      if (sum + l.triangles > triangles) break;
      sum += l.triangles;
      this.drawnNear.add(l);
    }
    for (const l of this.lengths) if (l.mesh) l.mesh.visible = this.drawnNear.has(l);
    this.drawn = { lengths: this.drawnNear.size, triangles: sum };
    for (const t of this.tiles) {
      const near = [...t.runs.keys()].filter((k) => this.drawnNear.has(this.lengths[k]!));
      const left = near.join();
      if (left === t.left) continue;
      t.left = left;
      const index = t.mesh.geometry.index!;
      const out = index.array as Uint16Array;
      let n = 0;
      for (const [k, [from, count]] of t.runs) {
        if (near.includes(k)) continue;
        out.set(t.all.subarray(from, from + count), n);
        n += count;
      }
      index.needsUpdate = true;
      t.mesh.geometry.setDrawRange(0, n);
    }
  }
}
