import * as THREE from 'three';
// Gull Britannia: the trees are drawn by kind (oak, elm, sycamore, garden tree, shrub, pine, yew) from the same
// plan; shapes, kinds and the swaying material live in src/render/green/.
import { flagMotionReduced } from './flagMotion';
import { crownShape, isConiferKind, KIND_LEAF, kindTint, STAND_LEAF, standOf, standTint, TreeKind, treeKind } from './green/treeKinds';
import { GREEN_WIND } from './green/leafCards';
import { broadleafShape, CLOSE_M, coniferShape, treeDepthMaterial, treeMaterial, WOOD_PACK, type TreeUniforms } from './green/treeShapes';
import { buildTownGreen, type TownGreen } from './green/townGreen';
import type { Way } from './green/hedgebank';
import { groundsTrees, inEstate, type GroundsTree } from './green/grounds';

/**
 * Woodland and hedgerow trees, where the satellite image (the terrain drape, Sentinel-2, 10 m) shows them: a
 * dark, green-dominant pixel is woodland (the Dart valley's hanging oak woods), a lighter green one field or
 * pasture with an occasional hedgerow tree. Since the photo round (the owner's photographs of the harbour), the
 * steep valley sides outside the towns are wooded down to the rocks wherever the picture is dark or spoiled
 * (a pale 10 m pixel of surf or sunlit rock), and the towns' gardens have trees and shrubs between the houses,
 * as the photographs show. Trees are kept off the water and foreshore, out of building footprints and off the
 * roads. Positions, sizes and kinds are drawn from a seeded hash of the place (the same trees every time), not
 * surveyed: illustrative (E). Built in chunks around the camera as instanced meshes, with a coarser shape
 * further off; beyond that the drape's colour stands for the woods.
 */

export interface WoodlandInput {
  /** The drape's pixels (RGBA, rows north to south) and where they lie. */
  pixels: Uint8ClampedArray;
  drape: { nx: number; ny: number; cell: number; e0: number; n0: number };
  /** Ground (m ODN) where the picture draws it. */
  groundAt(e: number, n: number): number;
  /**
   * Gull Britannia: (the lead, O-44) the ground the plan reads for its slopes, where that is not the ground as drawn:
   * the ground before a shelf was cut behind any house (src/render/layout67/hillCut.ts). A garden's tree is likelier
   * on a steep plot, and read on the shelves' banks a tree grew at a house's gable where there was none: the trees
   * are solid and File 6 looks between them, so the plan stays as it was and each tree stands on the ground as cut.
   */
  planGroundAt?(e: number, n: number): number;
  /** Gull Britannia: (fields) the roads, lanes and tracks a field's gate opens on (waysOf, ./green/hedgebank.ts). */
  ways?: readonly Way[];
  /** Building footprints (e, n rings): no trees in them. */
  buildings?: [number, number][][];
  /** On a road (no tree there). */
  onRoad?: (e: number, n: number) => boolean;
  /**
   * Gull Britannia: (agent contour) where no tree of any kind stands, a wood's included: the drawn roads on Kingswear's
   * hill, where Higher Contour Road runs through the wood and the picture's canopy over it planted trunks in the road.
   */
  keepOff?: (e: number, n: number) => boolean;
  /**
   * Gull Britannia: (the lead) on the paved ground behind a quay wall: no garden tree or shrub is invented there (the
   * picture's own trees keep theirs; the 10 m picture cannot tell warm pavement from straw, so it is not asked).
   */
  onQuay?: (e: number, n: number) => boolean;
  /** The towns (garden trees and shrubs; no woodland by slope), as well as wherever houses stand. */
  towns?: readonly { eMin: number; eMax: number; nMin: number; nMax: number }[];
  /** Bare ground where no tree grows: the cliffs' rock and the open coast (src/sim/env/coastRocks.ts). */
  bare?: (e: number, n: number) => boolean;
  /**
   * Gull Britannia (agent budget): near chunks in blocks (default true). Worth it with three shadow cascades, which then
   * draw only the blocks whose shadows they need; with one map round the gull (Performance) it only adds draw calls.
   */
  blocks?: boolean;
}

const CHUNK = 400;
/** handoff: (roads) Gull Britannia: how far a trunk keeps from a road's or a path's edge (m). */
export const ROAD_CLEAR_M = 0.6;
const SPACING = 8.5;
const NEAR_M = 850;
const FAR_M = 2300;
const DROP_M = 2700;
/** Ground below this (m ODN) is foreshore or water: no trees (about high water springs, E). */
const SHORE_ODN = 3.2;

function hash(x: number, y: number, k: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

interface TreeList {
  broad: Float32Array; // e, n, y, crown, height, yaw, tint
  conifer: Float32Array;
  /**
   * Agent green3: the same trees as drawn, by the shape their kind takes (a planned conifer may be drawn as a broadleaf:
   * treeKind), DSTRIDE each: the plan's seven numbers and the kind. The plan's lists stay as they were for the bake.
   */
  draw: { broad: Float32Array; conifer: Float32Array };
}

interface Chunk {
  key: string;
  ce: number;
  cn: number;
  trees: TreeList;
  // Gull Britannia (agent budget): a list (a near chunk is drawn in blocks).
  meshes?: { near: boolean; list: THREE.InstancedMesh[] };
}

/** Gull Britannia (agent budget): side of the blocks a near chunk is drawn in (m). */
const BLOCK_M = 200;

/** A chunk's trees in blocks of BLOCK_M a side: [broadleaf, conifer] lists per block. */
function blocks(c: Chunk): [Float32Array, Float32Array][] {
  const per = Math.ceil(CHUNK / BLOCK_M);
  const split = (list: Float32Array) => {
    const out: number[][] = Array.from({ length: per * per }, () => []);
    for (let o = 0; o < list.length; o += DSTRIDE) {
      const i = Math.min(per - 1, Math.max(0, Math.floor((list[o]! - c.ce) / BLOCK_M)));
      const j = Math.min(per - 1, Math.max(0, Math.floor((list[o + 1]! - c.cn) / BLOCK_M)));
      for (let k = 0; k < DSTRIDE; k++) out[j * per + i]!.push(list[o + k]!);
    }
    return out.map((a) => Float32Array.from(a));
  };
  const b = split(c.trees.draw.broad);
  const f = split(c.trees.draw.conifer);
  return b.map((x, k) => [x, f[k]!]);
}

const STRIDE = 7;
/** Agent green3: a drawn tree: the plan's seven numbers and its kind. (canopy) And how deep in a wood it stands. */
const DSTRIDE = 9;

export class Woodland {
  readonly group = new THREE.Group();
  private readonly chunks = new Map<string, Chunk>();
  // Gull Britannia: kinds of tree, clustered crowns, a gentle sway (src/render/green/treeShapes.ts).
  private readonly uniforms: TreeUniforms = { uTime: { value: 0 }, uSway: { value: 0 }, uClose: { value: new THREE.Vector4(0, 0, 0, 0) } };
  private readonly material = treeMaterial(this.uniforms);
  /**
   * Gull Britannia (agent trees): the close form, for the trees within CLOSE_M of the eye: the near shape with leaf
   * sprays over its clumps, so a crown seen from a few metres reads as leaves, not facets. Two meshes (broadleaf,
   * conifer) refilled as the eye moves; the near and far forms skip the trees inside its sphere (in their vertex
   * shader). It casts no shadow of its own: the near form, the same clumps, still casts each tree's.
   */
  private readonly closeMaterial: THREE.MeshStandardMaterial;
  private readonly close: { broad: THREE.InstancedMesh; conifer: THREE.InstancedMesh; at: THREE.Vector3; filled: boolean };
  private readonly depthMaterial = treeDepthMaterial(this.uniforms);
  private readonly geo = { broadNear: broadleafShape(true), broadFar: broadleafShape(false), coniferNear: coniferShape(true), coniferFar: coniferShape(false) };
  private readonly built = new Set<Chunk>();
  private readonly occupied: Set<number>;
  /** 24 m cells with a building within about one cell: gardens there, not woods. */
  private readonly settled = new Set<number>();
  /** Building footprints on a 4 m grid, no margin (garden trees grow right up to the houses). */
  private readonly footprint = new Set<number>();
  private frames = 0;
  /** Gull Britannia (canopy): where a thing lies that the player must see (e, n): no grass stands about it. Set by the game. */
  clear?: () => readonly (readonly [number, number])[];
  /** Gull Britannia: what else grows (src/render/green/townGreen.ts). */
  readonly green: TownGreen;
  /** Gull Britannia (agent grounds): the College's avenues and clumps (src/render/green/grounds.ts). */
  private readonly designed: GroundsTree[];
  /** How many trees there are in the chunks built so far (for tests and the report). */
  count = 0;

  constructor(private readonly input: WoodlandInput) {
    this.group.name = 'woodland';
    // Building footprints on an 8 m grid (with a cell's margin), where no tree stands.
    this.occupied = new Set();
    for (const ring of input.buildings ?? []) {
      let e0 = Infinity;
      let e1 = -Infinity;
      let n0 = Infinity;
      let n1 = -Infinity;
      for (const [e, n] of ring) {
        e0 = Math.min(e0, e);
        e1 = Math.max(e1, e);
        n0 = Math.min(n0, n);
        n1 = Math.max(n1, n);
      }
      for (let i = Math.floor(e0 / 8) - 1; i <= Math.floor(e1 / 8) + 1; i++) for (let j = Math.floor(n0 / 8) - 1; j <= Math.floor(n1 / 8) + 1; j++) this.occupied.add(cellKey(i, j));
      for (let i = Math.floor(e0 / 4); i <= Math.floor(e1 / 4); i++) for (let j = Math.floor(n0 / 4); j <= Math.floor(n1 / 4); j++) this.footprint.add(cellKey(i, j));
      for (let i = Math.floor(e0 / 24) - 1; i <= Math.floor(e1 / 24) + 1; i++) for (let j = Math.floor(n0 / 24) - 1; j <= Math.floor(n1 / 24) + 1; j++) this.settled.add(cellKey(i, j));
    }
    // Gull Britannia (agent grounds): the College's planted trees, off its roads and buildings.
    this.designed = groundsTrees((e, n) => !input.onRoad?.(e, n) && !this.occupied.has(cellKey(Math.floor(e / 8), Math.floor(n / 8))));
    // Gull Britannia: the drawn-only green (beds, palms, sheds, washing, cattle, sheep) and the ground's mask.
    // (fauna2) A tree's solid is the cells under the heart of its crown, 2 m square (heightCapture.ts): a beast keeps clear of them.
    this.green = buildTownGreen(input, (e, n) => this.pixel(e, n), (e, n, r) => this.treesIn(e - 12, n - 12, e + 12, n + 12).some((t) => Math.hypot(t.e - e, t.n - n) < t.crown * 0.38 + 1.5 + r), (e, n) => this.density(e, n));
    this.group.add(this.green.group);
    this.closeMaterial = treeMaterial(this.uniforms, true, input.blocks === false); // (canopy) no photographed sprigs on Smooth
    // Gull Britannia (agent trees): the close form, made now (empty, hidden) so the loading screen compiles its shader.
    const make = (geo: THREE.BufferGeometry) => {
      // The sprays reach past the clumps (they are spread in the vertex shader): room for them in the culling.
      geo.boundingSphere!.radius *= 1.3;
      const m = new THREE.InstancedMesh(geo, this.closeMaterial, Woodland.CLOSE_MAX);
      m.geometry.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(Woodland.CLOSE_MAX), 1));
      m.geometry.setAttribute('aShape', new THREE.InstancedBufferAttribute(new Float32Array(Woodland.CLOSE_MAX * 4), 4));
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      m.count = 0;
      m.visible = false;
      m.receiveShadow = true;
      m.castShadow = false;
      m.name = 'woodland-close';
      m.userData.noAO = true;
      this.group.add(m);
      return m;
    };
    this.close = { broad: make(broadleafShape(true, true)), conifer: make(coniferShape(true, true)), at: new THREE.Vector3(), filled: false };
  }

  /** The drape's pixel (sRGB 0–255) at (e, n), or undefined off the picture. */
  private pixel(e: number, n: number): [number, number, number] | undefined {
    const d = this.input.drape;
    const i = Math.floor((e - d.e0) / d.cell);
    const j = d.ny - 1 - Math.floor((n - d.n0) / d.cell);
    if (i < 0 || j < 0 || i >= d.nx || j >= d.ny) return undefined;
    const k = (j * d.nx + i) * 4;
    const px = this.input.pixels;
    return [px[k]!, px[k + 1]!, px[k + 2]!];
  }

  /** Woodland density 0…1 from the drape at (e, n): dark green woods, an occasional tree in green fields. */
  density(e: number, n: number): number {
    const p = this.pixel(e, n);
    if (!p) return 0;
    const [r, g, b] = p;
    if (!(g > r * 1.12 && g > b * 1.08)) return 0;
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    const wood = Math.min(1, Math.max(0, (72 - lum) / 14));
    const hedge = lum < 100 ? 0.012 : 0;
    return Math.max(wood * 0.92, hedge);
  }

  /**
   * Woods on a steep bank (outside the towns) where the picture cannot be trusted: dark of any hue (woods
   * shading the water's edge) or pale and grey (surf, sunlit rock, a white boat). Steep green fields keep
   * their grass. 0…1.
   */
  steepWood(e: number, n: number, slope: number): number {
    const p = this.pixel(e, n);
    if (!p) return 0;
    const [r, g, b] = p;
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const dark = lum < 82 ? 1 : 0;
    const pale = lum > 105 && sat < 30 ? 0.8 : 0;
    const k = Math.min(1, Math.max(0, (slope - 0.32) / 0.22));
    return k * Math.max(dark, pale) * 0.9;
  }

  private plant(ce: number, cn: number): TreeList {
    const broad: number[] = [];
    const con: number[] = [];
    const towns = this.input.towns ?? [];
    const G = (e: number, n: number) => this.input.groundAt(e, n);
    const P = this.input.planGroundAt ? (e: number, n: number) => this.input.planGroundAt!(e, n) : G; // Gull Britannia: (O-44)
    for (let n = cn; n < cn + CHUNK; n += SPACING) {
      for (let e = ce; e < ce + CHUNK; e += SPACING) {
        const x = e + (hash(e, n, 1) - 0.5) * SPACING * 0.9;
        const y = n + (hash(e, n, 2) - 0.5) * SPACING * 0.9;
        const town = towns.some((t) => x >= t.eMin && x <= t.eMax && y >= t.nMin && y <= t.nMax) || this.settled.has(cellKey(Math.floor(x / 24), Math.floor(y / 24)));
        let p = this.density(x, y);
        let garden = false;
        // Gull Britannia (agent grounds): the College's grounds are laid out (its avenues and clumps, added below); only
        // the picture's own woods stand there besides.
        if (p < 0.5 && inEstate(x, y)) continue;
        if (p < 0.5) {
          const ground0 = P(x, y);
          if (!(ground0 > SHORE_ODN)) continue;
          const slope = Math.hypot(P(x + 3, y) - P(x - 3, y), P(x, y + 3) - P(x, y - 3)) / 6;
          if (town) {
            // Gardens: a tree or a shrub on most open plots, more on the steep gardens of the hillsides (E).
            const g = 0.5 + 0.3 * Math.min(1, slope / 0.5);
            if (g > p) {
              p = g;
              garden = true;
            }
          } else p = Math.max(p, this.steepWood(x, y, slope));
        }
        if (p <= 0 || hash(e, n, 3) > p) continue;
        if (garden ? this.footprint.has(cellKey(Math.floor(x / 4), Math.floor(y / 4))) : this.occupied.has(cellKey(Math.floor(x / 8), Math.floor(y / 8)))) continue;
        const ground = G(x, y);
        if (!(ground > SHORE_ODN)) continue;
        // handoff: (roads) Gull Britannia: (the owner, 15 Dec 2026: "Some are broken, incomplete and have bushes growing in them")
        // no tree or shrub on a road or a path, in the woods as in the towns, nor with its trunk within a hand of one's edge:
        // a wood's trees were planted on its lanes and paths (Gallants Bower's, Swannaton Road's), and a trunk 0.4 m
        // inside an edge read as a bush in the road. A wood's lanes and paths are now open rides under the canopy.
        if (this.input.onRoad && [[0, 0], [ROAD_CLEAR_M, 0], [-ROAD_CLEAR_M, 0], [0, ROAD_CLEAR_M], [0, -ROAD_CLEAR_M]].some(([de, dn]) => this.input.onRoad!(x + de!, y + dn!))) continue;
        if (this.input.keepOff?.(x, y)) continue; // Gull Britannia: (agent contour)
        // Gull Britannia: (the lead) no invented shrub on a paved quay. One stood on the pavement by the Boat Float's
        // rail, under the survey's station: the gull had to stand on its crown, which the close camera does not draw
        // from inside, so it stood on air (review T-7).
        if (garden && this.input.onQuay?.(x, y)) continue;
        if (!town && this.input.bare?.(x, y)) continue;
        const isConifer = hash(e, n, 4) < (garden ? 0.18 : 0.1);
        let h = isConifer ? 12 + 9 * hash(e, n, 5) : 10 + 8 * hash(e, n, 5);
        // Crowns wider than the spacing in woodland, so the canopy closes over.
        let crown = isConifer ? 3.6 + 1.8 * hash(e, n, 6) : (p > 0.3 ? 10 : 7) + 4 * hash(e, n, 6);
        if (garden) {
          // Garden trees and shrubs: smaller, and half of them bushes (E).
          const shrub = hash(e, n, 9) < 0.5;
          h = shrub ? 2 + 1.5 * hash(e, n, 5) : 5 + 5 * hash(e, n, 5);
          crown = shrub ? 2.4 + 1.6 * hash(e, n, 6) : (isConifer ? 3 : 4.5) + 3 * hash(e, n, 6);
        }
        // Gull Britannia (agent grounds): a wood's trees were tried sunk into their slopes (up to 4.5 m), so the crowns
        // stepped down a hill as one canopy. The crowns are solid, and lower crowns opened sight lines across the
        // harbour: File 6's searchlight then found Mrs Wimbush on the Wing's route. Left as it was until the missions'
        // sight lines can be re-tuned with it (reports/agents/grounds.md).
        const sink = garden ? 0.2 : 0.4;
        (isConifer ? con : broad).push(x, y, ground - sink, crown, h, hash(e, n, 7) * Math.PI * 2, hash(e, n, 8));
      }
    }
    for (const t of this.designed) {
      if (t.e < ce || t.e >= ce + CHUNK || t.n < cn || t.n >= cn + CHUNK) continue;
      const ground = G(t.e, t.n);
      if (!(ground > SHORE_ODN)) continue;
      broad.push(t.e, t.n, ground - 0.3, t.crown, t.h, t.yaw, t.tint);
    }
    return this.drawn(Float32Array.from(broad), Float32Array.from(con));
  }

  /** Gull Britannia (canopy): the share of the eight places a crown's width off where the picture has wood (0 … 1). */
  private within(e: number, n: number): number {
    let k = 0;
    for (const [a, b] of [[10, 0], [7, 7], [0, 10], [-7, 7], [-10, 0], [-7, -7], [0, -10], [7, -7]] as const) if (this.density(e + a, n + b) > 0.5) k++;
    return k / 8;
  }

  /** Agent green3: each planned tree's kind, once, and the lists by the shape it is drawn with. */
  private drawn(broad: Float32Array, conifer: Float32Array): TreeList {
    const db: number[] = [];
    const dc: number[] = [];
    for (const [list, con] of [[broad, false], [conifer, true]] as const) {
      for (let o = 0; o < list.length; o += STRIDE) {
        const wood = this.density(list[o]!, list[o + 1]!);
        const kind = treeKind({ e: list[o]!, n: list[o + 1]!, crown: list[o + 3]!, h: list[o + 4]!, conifer: con }, wood);
        const out = isConiferKind(kind) ? dc : db;
        for (let k = 0; k < STRIDE; k++) out.push(list[o + k]!);
        // A wood's broadleaves drawn a little wider than planned, so the crowns close into one canopy (the bake's crown
        // is the plan's, well inside what is drawn); a planned conifer drawn as a broadleaf in a wood takes a crown of
        // its neighbours' kind. Width only: no tree is drawn taller than planned.
        if (wood >= 0.3 && (kind === TreeKind.Oak || kind === TreeKind.Sycamore || kind === TreeKind.Elm)) out[out.length - 4]! *= con ? 1.7 : 1.18;
        // A planned conifer in the hedges drawn as an elm: tall and narrow, but an elm's billowing head, not a spire.
        else if (con && kind === TreeKind.Elm) out[out.length - 4]! *= 1.35;
        // Gull Britannia (canopy): 0 in the open, about a half at a wood's edge, 1 inside it: the light under its neighbours.
        out.push(kind, kind === TreeKind.Garden || kind === TreeKind.Shrub || kind === TreeKind.Yew ? 0 : this.within(list[o]!, list[o + 1]!));
      }
    }
    return { broad, conifer, draw: { broad: Float32Array.from(db), conifer: Float32Array.from(dc) } };
  }

  /** Gull Britannia: one tree of a drawn list (at offset o) into instance k of a mesh: its place, its kind, its tint, its crown. */
  private place(m: THREE.InstancedMesh, kinds: Float32Array, shapes: Float32Array, k: number, list: Float32Array, o: number): void {
    const mat = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    q.setFromAxisAngle(Y, list[o + 5]!);
    mat.compose(new THREE.Vector3(list[o]!, list[o + 2]!, -list[o + 1]!), q, new THREE.Vector3(list[o + 3]!, list[o + 4]!, list[o + 3]!));
    m.setMatrixAt(k, mat);
    const kind = list[o + 7]! as TreeKind;
    kinds[k] = kind;
    shapes.set(crownShape(list[o]!, list[o + 1]!), k * 4);
    shapes[k * 4 + 3]! += WOOD_PACK * list[o + 8]!; // (canopy) packed with the missing tier, a whole number: no slot is left for it alone
    const [tr, tg, tb] = kindTint(kind, list[o + 6]!);
    // Agent green3: the stand's own green over the tree's (several greens to a hillside).
    const [sr, sg, sb] = kind === TreeKind.Yew || kind === TreeKind.Shrub ? [1, 1, 1] : standTint(list[o]!, list[o + 1]!);
    c.setHex(KIND_LEAF[kind]!, THREE.SRGBColorSpace);
    const [lr, lg, lb] = kind === TreeKind.Sycamore ? STAND_LEAF[standOf(list[o]!, -list[o + 1]!)] : [1, 1, 1]; // Gull Britannia (farwood)
    c.setRGB(c.r * tr * sr * lr, c.g * tg * sg * lg, c.b * tb * sb * lb);
    m.setColorAt(k, c);
  }

  private mesh(list: Float32Array, geo: THREE.BufferGeometry): THREE.InstancedMesh {
    const count = list.length / DSTRIDE;
    // Gull Britannia: each tree's kind (from the plan, unchanged) reshapes it in the shader; its tint is the
    // kind's leaf colour times its own variation (src/render/green/treeKinds.ts).
    const m = new THREE.InstancedMesh(geo.clone(), this.material, Math.max(1, count));
    // Gull Britannia (canopy): Ultra's occlusion draws every mesh with a stock material, so it saw each tree unshaped, beside the
    // one in the picture, and blackened the trunks. The shade in a wood is the trees' own now (WOOD_LIGHT, ./green/treeShapes.ts).
    m.userData.noAO = true;
    m.customDepthMaterial = this.depthMaterial;
    m.count = count;
    const kinds = new Float32Array(Math.max(1, count));
    const shapes = new Float32Array(Math.max(1, count) * 4);
    for (let k = 0; k < count; k++) this.place(m, kinds, shapes, k, list, k * DSTRIDE);
    m.geometry.setAttribute('aKind', new THREE.InstancedBufferAttribute(kinds, 1));
    m.geometry.setAttribute('aShape', new THREE.InstancedBufferAttribute(shapes, 4));
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.frustumCulled = true;
    m.castShadow = m.receiveShadow = true;
    m.computeBoundingSphere();
    return m;
  }

  /**
   * Build, coarsen and drop chunks around the camera: every few frames (whether or not the simulation is
   * running), nearest first, a few new chunks at a time so no frame stalls.
   */
  update(camera: THREE.Camera, maxNew = 3, time?: number, windSpeed?: number, windFromDir = 4): void {
    // Gull Britannia: the leaves sway with the wind (m/s), still under reduced motion.
    if (time !== undefined) this.uniforms.uTime.value = time;
    this.uniforms.uSway.value = flagMotionReduced() || time === undefined ? 0 : Math.min(1.6, 0.35 + (windSpeed ?? 5) / 9);
    GREEN_WIND.uGreenTime.value = this.uniforms.uTime.value;
    GREEN_WIND.uGreenSway.value = this.uniforms.uSway.value;
    GREEN_WIND.uBlow.value.set(-Math.sin(windFromDir), Math.cos(windFromDir)); // (canopy) blowing from there, in the scene's x and z
    if (this.frames++ % 8 !== 0) return;
    const cx = camera.position.x;
    const cn = -camera.position.z;
    // The first time, everything in range (planting is cheap: about a millisecond a chunk).
    let budget = this.chunks.size ? maxNew : Infinity;
    const r = Math.ceil(FAR_M / CHUNK);
    const i0 = Math.floor(cx / CHUNK);
    const j0 = Math.floor(cn / CHUNK);
    const near: [number, number, number][] = [];
    for (let j = j0 - r; j <= j0 + r; j++) {
      for (let i = i0 - r; i <= i0 + r; i++) {
        const d = Math.hypot(i * CHUNK + CHUNK / 2 - cx, j * CHUNK + CHUNK / 2 - cn);
        if (d <= FAR_M) near.push([d, i, j]);
      }
    }
    near.sort((a, b) => a[0] - b[0]);
    const wanted: [number, Chunk][] = [];
    for (const [d, i, j] of near) {
      const key = `${i},${j}`;
      let c = this.chunks.get(key);
      if (!c) {
        if (budget-- <= 0) continue;
        c = { key, ce: i * CHUNK, cn: j * CHUNK, trees: this.plant(i * CHUNK, j * CHUNK) };
        this.chunks.set(key, c);
        this.count += (c.trees.broad.length + c.trees.conifer.length) / STRIDE;
      }
      wanted.push([d, c]);
    }
    for (const [d, c] of wanted) {
      const near = d < NEAR_M;
      if (c.meshes && c.meshes.near === near) continue;
      if (c.meshes) this.dropMeshes(c);
      if (!c.trees.draw.broad.length && !c.trees.draw.conifer.length) continue;
      // Gull Britannia (agent budget): a near chunk in blocks of BLOCK_M a side, each its own mesh, so the view and each
      // shadow cascade draw only the blocks they see (the same trees); no mesh for an empty list.
      const list: THREE.InstancedMesh[] = [];
      for (const [broad, conifer] of near && this.input.blocks !== false ? blocks(c) : [[c.trees.draw.broad, c.trees.draw.conifer] as const]) {
        if (broad.length) list.push(this.mesh(broad, near ? this.geo.broadNear : this.geo.broadFar));
        if (conifer.length) list.push(this.mesh(conifer, near ? this.geo.coniferNear : this.geo.coniferFar));
      }
      c.meshes = { near, list };
      if (list.length) this.group.add(...list);
      this.built.add(c);
    }
    for (const c of [...this.built]) {
      if (Math.hypot(c.ce + CHUNK / 2 - cx, c.cn + CHUNK / 2 - cn) > DROP_M) {
        this.dropMeshes(c);
        this.built.delete(c);
      }
    }
    this.updateClose(camera);
    // Gull Britannia: (fields) the hedges about the eye in their near form.
    this.green.field.update(this.group.worldToLocal(camera.getWorldPosition(new THREE.Vector3())), maxNew > 100 ? Infinity : 2); // two at a time in play: 1.5 ms each
    this.green.tufts.update(this.group.worldToLocal(camera.getWorldPosition(new THREE.Vector3())), maxNew > 100 ? Infinity : 3, this.clear?.() ?? []);
  }

  /** Gull Britannia (agent trees): most trees the close form holds per family (its meshes' size). */
  private static readonly CLOSE_MAX = 400;

  /**
   * Gull Britannia (agent trees): refill the close form when the eye has moved a few metres: every tree whose foot is
   * within CLOSE_M of the eye. The sphere handed to the shaders is the same one, so each tree is drawn by exactly one
   * form (both test the same numbers on the graphics card).
   */
  private updateClose(camera: THREE.Camera): void {
    const eye = this.group.worldToLocal(camera.getWorldPosition(new THREE.Vector3()));
    const cl = this.close;
    if (cl.filled && cl.at.distanceToSquared(eye) < 16) return;
    cl.filled = true;
    cl.at.copy(eye);
    // A little wider on the CPU than the shader's sphere, so a tree on its edge is never left out of both.
    const r = CLOSE_M + 2;
    const fill = (m: THREE.InstancedMesh, conifer: boolean) => {
      const kinds = (m.geometry.getAttribute('aKind') as THREE.InstancedBufferAttribute).array as Float32Array;
      const shapes = (m.geometry.getAttribute('aShape') as THREE.InstancedBufferAttribute).array as Float32Array;
      let k = 0;
      for (const c of this.chunks.values()) {
        if (!c.meshes?.near || Math.abs(c.ce + CHUNK / 2 - eye.x) > CHUNK / 2 + r || Math.abs(c.cn + CHUNK / 2 + eye.z) > CHUNK / 2 + r) continue;
        const list = conifer ? c.trees.draw.conifer : c.trees.draw.broad;
        for (let o = 0; o < list.length && k < Woodland.CLOSE_MAX; o += DSTRIDE) {
          const dx = list[o]! - eye.x;
          const dy = list[o + 2]! - eye.y;
          const dz = -list[o + 1]! - eye.z;
          if (dx * dx + dy * dy + dz * dz > r * r) continue;
          this.place(m, kinds, shapes, k++, list, o);
        }
      }
      m.count = k;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.geometry.getAttribute('aKind').needsUpdate = true;
      m.geometry.getAttribute('aShape').needsUpdate = true;
      m.computeBoundingSphere();
      m.visible = k > 0;
    };
    fill(cl.broad, false);
    fill(cl.conifer, true);
    // The near and far forms leave the inside of this sphere to the close form (none if it is full, so nothing is lost).
    const full = cl.broad.count >= Woodland.CLOSE_MAX || cl.conifer.count >= Woodland.CLOSE_MAX;
    this.uniforms.uClose.value.set(eye.x, eye.y, eye.z, full ? 0 : CLOSE_M * CLOSE_M);
    if (full) cl.broad.visible = cl.conifer.visible = false;
  }

  // Gull Britannia: the trees in a box (planted as update() would plant them), so the game can make them solid.
  treesIn(e0: number, n0: number, e1: number, n1: number): { e: number; n: number; ground: number; crown: number; h: number; conifer: boolean }[] {
    const out: { e: number; n: number; ground: number; crown: number; h: number; conifer: boolean }[] = [];
    for (let j = Math.floor(n0 / CHUNK); j <= Math.floor(n1 / CHUNK); j++) {
      for (let i = Math.floor(e0 / CHUNK); i <= Math.floor(e1 / CHUNK); i++) {
        const key = `${i},${j}`;
        let c = this.chunks.get(key);
        if (!c) {
          c = { key, ce: i * CHUNK, cn: j * CHUNK, trees: this.plant(i * CHUNK, j * CHUNK) };
          this.chunks.set(key, c);
          this.count += (c.trees.broad.length + c.trees.conifer.length) / STRIDE;
        }
        for (const [list, conifer] of [[c.trees.broad, false], [c.trees.conifer, true]] as const) {
          for (let o = 0; o < list.length; o += STRIDE) {
            const e = list[o]!;
            const n = list[o + 1]!;
            if (e < e0 || e > e1 || n < n0 || n > n1) continue;
            out.push({ e, n, ground: list[o + 2]!, crown: list[o + 3]!, h: list[o + 4]!, conifer });
          }
        }
      }
    }
    return out;
  }

  private dropMeshes(c: Chunk): void {
    if (!c.meshes) return;
    for (const m of c.meshes.list) {
      this.group.remove(m);
      m.geometry.dispose();
      m.dispose();
    }
    c.meshes = undefined;
  }
}

const Y = new THREE.Vector3(0, 1, 0);

const cellKey = (i: number, j: number) => i * 100003 + j;
