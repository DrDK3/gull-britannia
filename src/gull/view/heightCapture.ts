/**
 * The solid town, read from the picture: the Dart scene's fixed scenery (ground, quays, buildings, walls, steps,
 * masts, the station, the fort) is drawn once from straight above into an off-screen target, with a shader that
 * writes each surface's height instead of its colour, and read back into height grids (src/gull/game/world.ts).
 * A roof the player sees is a roof the gull lands on; a gap between two houses is a gap the gull can fly down.
 *
 * Each grid cell takes the highest of several samples (supersampled), so thin things (a mast, a railing, a
 * lamp post) are not missed. People and moving cars are left out (they move), and so are the trees, which are
 * built around the camera as it moves: their crowns are added from the woodland's own plan instead.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { DartScene } from '../../render/dart';
import { POLES } from '../../render/dressing/plan';
import { MAST } from '../../render/green/grounds';
import { piecePosts } from '../../render/dressing/build'; // handoff: (garrison) the watchtowers' and flagstaffs' posts
import { churchPosts } from '../../render/landmarks67/churchPosts'; // handoff: (churches)
import { ALOFT as KINGSWEAR_ALOFT, FOOTBRIDGE_SOLIDS, POSTS as KINGSWEAR_POSTS } from '../../render/landmarks67/kingswearYard'; // Gull Britannia: (the lead) Kingswear's posts
import { SHED_SOLIDS, type ShedBox } from '../../render/railway'; // Gull Britannia: (the lead, O-45) the train shed's roofs, walls and posts
import { plantList } from '../game/plant'; // (noss) the yard's plant
import { additionsAfloatList, additionsList } from '../game/additions67'; // (enrich, O-98)
import { batteryList } from '../game/battery'; // (battery) the missile batteries
import { marketList } from '../game/market'; // handoff: (market) the Pannier Market's arcades and stalls
import { NOSS_PLANT } from '../../render/sandquay67/plan'; // (noss)
import { furnitureGeometry, type FurnitureId } from '../../render/period/furniture';
import { RDYC_FLAGSTAFF, RDYC_FRAME, rdycToEN } from '../../render/rdyc';
import type { Grid, Post } from '../game/world';
// Gull Britannia: (solids) the parked cars and what lies afloat, solid at their drawn shape.
import { plannedCars } from '../../render/layout67/carparks';
import { notParked, restOn, wheelsOf } from '../../render/period/street';
// handoff: (craft) a parked vehicle's shape is measured from its solid parts (vehicleShapeGeometry).
import { VEHICLE, vehicleShapeGeometry, type VehicleId } from '../../render/period/vehicles';
import { VARIANTS_1967 } from '../../render/afloat/fleet1967';
import { mooringTrot } from '../../sim/env/trots';
import { berthType } from '../game/fleet67'; // Gull Britannia (agent afloat2)
import { GOODS_PLANT } from '../../render/layout67/goodsPlan'; // handoff: (goods)
import { GOODS_POSTS } from '../../render/layout67/goodsYard67'; // handoff: (goods)
import { HARD_POSTS } from '../../render/sandquay67/index'; // handoff: (afloat2) the masts on Sandquay's hard
import { mooredPoses } from './river1967';
import { shapeOf, trimEnds, type ShapeOpts } from './solidShapes';
import { shapeToData, type SceneryList, type SceneryThing, type ShapeData } from '../game/scenery';
import { CRUISER, cruiserShape } from '../game/cruiser';
import { RAISED_ROAD } from '../../render/roads'; // (warfleet)
import { seaplaneBuoyList } from '../game/seaplanes'; // handoff: (floats)
import { passagesList } from '../game/passages'; // handoff: (passages)

export interface CaptureArea {
  e0: number;
  n0: number;
  e1: number;
  n1: number;
  /** Grid cell (m). */
  cell: number;
  /** Samples per cell along each side (the cell keeps the highest). */
  ss: number;
  /** handoff: (footing) What the bake calls its file (collision-<name>.i16z). */
  name?: string;
}

/** Objects that move, or are not solid, by name (src/render/population.ts and friends). */
// (the lead, O-45) 'train-shed': Kingswear's train shed and canopy are roofs with the platform under them. The grids
// hold heights only, so what is solid of them is listed with the air under it (sceneryLists 'station', gatherPosts).
// Parked cars are left out too: how many are drawn depends on the scenery detail, and the baked world must suit all.
// handoff: (jets) the Air Regiment's aircraft fly; never solid.
const SKIP = new Set(['cars', 'parked-cars', 'walkers', 'people-on-quays', 'people-on-pontoons', 'woodland', 'dressing', 'crowd-things', 'landmark-fine', 'layout67-fine', 'trains', 'jets', 'helicopters', /* handoff: (floats) */ 'seaplanes', 'train-shed', 'trade-fronts', 'trade-lettering',  'steamer-run', 'plant', 'battery', 'additions', 'market', 'market-day', 'passages-inside', 'passages-gun', 'warfleet-bridge', 'near-things', 'fauna', 'herd-cattle', 'herd-sheep', 'gull-flock', 'street-dogs', RAISED_ROAD]); // handoff: (fauna) the wildlife, the field's herds, the flock and the street's dogs are drawing only // handoff: (houses2) the houses' small things near the camera are drawing only // (warfleet) the bridge at Warfleet and the road over it are solid by their plan (sceneryLists 'bridges') // handoff: (passages) the Old Battery's inside detail is drawing only (and the gun in it, a mesh of its own that File 8 turns); its over-air parts are solid by their plan (sceneryLists 'passages') // (market) the Pannier Market's open parts are solid by their plan (sceneryLists 'market'); handoff: (things) so are its stalls, a mesh of their own now ('market-day') // (battery) the missile batteries are solid by their plan (sceneryLists 'battery') // (noss) a yard's plant is solid by its plan (sceneryLists 'plant') // (grounds) the goods yard's drums, boxes and crates are drawing only // handoff: (landmarks2) finials and vanes are drawing only // handoff: (dressing) the set-dressing is drawing only // handoff: (trains) the trains move (src/gull/view/trainsView.ts)

/**
 * Whether an object of the fixed scenery is left out of the solid town, by its name. The townspeople
 * (src/render/people.ts PeopleDraw: `townspeople-near-0` … `townspeople-far`) walk, and a file clears them and the
 * things they hold (`crowd-things`) off its ground: baked in, each would be a post nobody can see. Their benches
 * (`benches`) are furniture, always drawn, and stay solid.
 */
export const notSolid = (name: string): boolean => SKIP.has(name) || name.startsWith('townspeople');

const OFFSET = 100;
const SCALE = 1000;

const material = () =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying float vY;
      void main() {
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        #endif
        vec4 w = modelMatrix * p;
        vY = w.y;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying float vY;
      void main() {
        float v = floor(clamp((vY + ${OFFSET.toFixed(1)}) * ${SCALE.toFixed(1)}, 1.0, 16777000.0));
        float r = floor(v / 65536.0);
        float g = floor((v - r * 65536.0) / 256.0);
        float b = v - r * 65536.0 - g * 256.0;
        gl_FragColor = vec4(r / 255.0, g / 255.0, b / 255.0, 1.0);
      }`,
  });

/** Decode one read-back pixel to a height (m ODN), or NaN where nothing was drawn. */
export function decodeHeight(r: number, g: number, b: number, a: number): number {
  if (a < 128) return NaN;
  return (r * 65536 + g * 256 + b) / SCALE - OFFSET;
}

/** Encode a height as the shader does (for tests). */
export function encodeHeight(h: number): [number, number, number, number] {
  const v = Math.floor(Math.min(16777000, Math.max(1, (h + OFFSET) * SCALE)));
  const r = Math.floor(v / 65536);
  const g = Math.floor((v - r * 65536) / 256);
  return [r, g, v - r * 65536 - g * 256, 255];
}

/**
 * handoff: (footing) Two levels in one cell when its samples, sorted, have a gap wider than this (m): an eave over the
 * street, a chimney on the slates, a parapet over its roof. A slope's samples follow on closely and stay one level.
 */
export const SPLIT_GAP = 0.3;
/** A cell whose samples all lie within this of its top (m) is flat. */
const FLAT = 0.04;
/** The most a cell's lower level may lie below its top (m): beyond, it is nothing drawn (off the map). */
const MAX_DROP = 300;

/**
 * Keep the highest sample in each cell of `grid` from a tile of read-back pixels. handoff: (footing) Where the grid has
 * `cover` and `drop` (and ss is the grid's own), also which samples make the cell's top and how far below it the rest
 * lie (Grid.cover): a cell is read whole from one tile, so these are the tile's.
 */
export function foldTile(grid: Grid, px: Uint8Array, w: number, h: number, ss: number, ci0: number, cj0: number): void {
  const cw = Math.floor(w / ss);
  const ch = Math.floor(h / ss);
  const n = ss * ss;
  const sample = new Float64Array(n);
  const sorted = new Float64Array(n);
  const detail = !!grid.cover && !!grid.drop && (grid.ss ?? 4) === ss;
  for (let cj = 0; cj < ch; cj++) {
    const gj = cj0 + cj;
    if (gj < 0 || gj >= grid.ny) continue;
    for (let ci = 0; ci < cw; ci++) {
      const gi = ci0 + ci;
      if (gi < 0 || gi >= grid.nx) continue;
      let top = NaN;
      for (let y = 0; y < ss; y++) {
        let k = ((cj * ss + y) * w + ci * ss) * 4;
        for (let x = 0; x < ss; x++, k += 4) {
          const v = decodeHeight(px[k]!, px[k + 1]!, px[k + 2]!, px[k + 3]!);
          sample[y * ss + x] = v;
          if (v === v && !(v <= top)) top = v;
        }
      }
      const idx = gj * grid.nx + gi;
      const old = grid.h[idx]!;
      if (top === top && !(top <= old)) grid.h[idx] = top;
      if (!detail || top !== top) continue;
      // Where the samples fall apart into two levels: the widest gap between neighbours in height, if it is wide.
      for (let q = 0; q < n; q++) sorted[q] = sample[q] === sample[q] ? sample[q]! : -Infinity;
      sorted.sort();
      let gap = 0;
      let cut = -Infinity;
      for (let q = n - 1; q > 0; q--) {
        const d = sorted[q]! - sorted[q - 1]!;
        if (d > gap) {
          gap = d;
          cut = sorted[q - 1]!;
        }
      }
      if (gap > SPLIT_GAP) {
        let bits = 0;
        for (let q = 0; q < n; q++) if (sample[q] === sample[q] && sample[q]! > cut) bits |= 1 << q;
        grid.cover![idx] = bits;
        grid.drop![idx] = Number.isFinite(cut) ? Math.min(MAX_DROP, top - cut) : MAX_DROP;
      } else {
        // One level: flat (no bits: World.footAt reads the top), or sloping (every bit: it reads the slope from the
        // neighbouring cells). The drop is only kept where there are two levels.
        grid.cover![idx] = top - sorted[0]! < FLAT ? 0 : (1 << n) - 1;
        grid.drop![idx] = 0;
      }
    }
  }
}

/** Raise the cells under each tree's crown to its top (the trees are drawn later, near the camera). */
export function addTrees(grid: Grid, trees: readonly { e: number; n: number; ground: number; crown: number; h: number; conifer: boolean }[]): void {
  for (const t of trees) {
    const r = t.crown * (t.conifer ? 0.3 : 0.38);
    const top = t.ground + t.h * 0.94;
    const i0 = Math.floor((t.e - r - grid.e0) / grid.cell);
    const i1 = Math.floor((t.e + r - grid.e0) / grid.cell);
    const j0 = Math.floor((t.n - r - grid.n0) / grid.cell);
    const j1 = Math.floor((t.n + r - grid.n0) / grid.cell);
    for (let j = Math.max(0, j0); j <= Math.min(grid.ny - 1, j1); j++) {
      for (let i = Math.max(0, i0); i <= Math.min(grid.nx - 1, i1); i++) {
        const ce = grid.e0 + (i + 0.5) * grid.cell;
        const cn = grid.n0 + (j + 0.5) * grid.cell;
        if (Math.hypot(ce - t.e, cn - t.n) > r + grid.cell * 0.5) continue;
        const k = j * grid.nx + i;
        if (!(grid.h[k]! >= top)) {
          grid.h[k] = top;
          // handoff: (footing) A crown fills its cell: one level.
          if (grid.cover) grid.cover[k] = 0;
          if (grid.drop) grid.drop[k] = 0;
        }
      }
    }
  }
}

/**
 * handoff: (footing) The posts of each piece of street furniture that is one (src/render/period/furniture.ts, as it
 * draws them): [across, along (m, in the piece's own frame: along is its local z, towards the road negative), foot, top
 * (m above where it stands), radius (m)]. A post is solid to the gull at its drawn thickness (World.posts) and is left
 * out of the height grids, where it was either missed between samples or baked as a square column. Pieces not listed
 * here (the kiosk, the pillar box, the bench, the placard) are wide enough for the grids and stay in them.
 */
export const FURNITURE_POSTS: Partial<Record<FurnitureId, readonly (readonly [number, number, number, number, number])[]>> = {
  lampFloat: [
    [0, 0, 0, 0.9, 0.21],
    [0, 0, 0.9, 3.3, 0.07],
    [-0.58, 0, 3.15, 3.8, 0.17],
    [0.58, 0, 3.15, 3.8, 0.17],
  ],
  lampBayard: [
    [0, 0, 0, 0.25, 0.45],
    [0, 0, 0.25, 0.85, 0.25],
    [0, 0, 0.85, 3.1, 0.07],
    [0, 0, 3.05, 3.8, 0.22],
  ],
  column: [
    [0, 0, 0, 7.2, 0.11],
    [0, -1.35, 7.3, 7.7, 0.32],
  ],
  lampbox: [
    [0, 0, 0, 1.06, 0.05],
    [0, 0, 1.06, 1.58, 0.21],
  ],
  belisha: [
    [0, 0, 0, 2.4, 0.05],
    [0, 0, 2.38, 2.72, 0.17],
  ],
  signNew: [
    [0, 0, 0, 2.2, 0.04],
    [0, -0.05, 1.45, 2.35, 0.37],
  ],
  signOld: [
    [0, 0, 0, 2.4, 0.04],
    [0, -0.05, 1.4, 2.75, 0.3],
  ],
  fingerpost: [[0, 0, 0, 2.86, 0.07]],
  busstop: [
    [0, 0, 0, 2.6, 0.04],
    [0, -0.25, 2.2, 2.56, 0.24],
    [0, -0.18, 1.34, 1.76, 0.17],
  ],
  bin: [
    [0, 0, 0, 1.1, 0.04],
    [0, -0.24, 0.6, 1.1, 0.22],
  ],
  pole: [[0, 0, 0, 9, 0.115]],
};

/**
 * Round "solids": the arms the street's furniture holds out level, each a box in the piece's own frame [across from,
 * across to, along from, along to, from, to (m above where it stands)], turned about the post by `turn` (rad, as the
 * piece's builder turns it, src/render/period/furniture.ts). A fingerpost's arms (drawn 3 cm thick, met as 10 cm so a
 * gull can stand on one), a telegraph pole's two crossarms (with their insulators), a concrete column's swan neck, a lamp's lantern arms.
 */
export const FURNITURE_ARMS: Partial<Record<FurnitureId, readonly { box: readonly [number, number, number, number, number, number]; turn?: number }[]>> = {
  fingerpost: [
    { box: [0.075, 0.925, -0.05, 0.05, 2.325, 2.475], turn: 0.4 },
    { box: [0.075, 0.925, -0.05, 0.05, 2.075, 2.225], turn: -1.2 },
    { box: [0.075, 0.925, -0.05, 0.05, 1.825, 1.975], turn: 2.3 },
  ],
  // (A pole's crossarm to the tops of the insulators on it: what a gull would stand on.)
  pole: [{ box: [-0.7, 0.7, -0.06, 0.06, 8.455, 8.65] }, { box: [-0.7, 0.7, -0.06, 0.06, 7.855, 8.05] }],
  // (A column's swan neck, and the long bowl of its lantern beyond the round of its post.)
  column: [{ box: [-0.06, 0.06, -1.2, -0.05, 7.45, 7.66] }, { box: [-0.06, 0.06, -0.55, -0.05, 7.1, 7.66] }, { box: [-0.3, 0.3, -1.77, -0.93, 7.4, 7.6] }],
  lampFloat: [{ box: [-0.42, 0.42, -0.05, 0.05, 3.2, 3.42] }],
};

/** Where a point of a piece's own frame (across, along) lies, for a piece at (e, n) turned to `yaw` (as population.ts turns it). */
function pieceToEN(e: number, n: number, yaw: number, x: number, z: number): [number, number] {
  // The geometry is turned by −yaw about the scene's up, then set at (e, y, −n).
  const t = -yaw;
  const sx = x * Math.cos(t) + z * Math.sin(t);
  const sz = -x * Math.sin(t) + z * Math.cos(t);
  return [e + sx, n - sz];
}

/**
 * handoff: (footing) Every post the gull can reach, from the scenery's own plans: the street's lamps, poles and
 * signs (population.ts), the College's flagpoles (dressing/plan.ts POLES), the Yacht Club's flagstaff (rdyc.ts).
 * Rounded to the centimetre, as the bake stores them.
 */
export function gatherPosts(dart: DartScene): Post[] {
  const out: Post[] = [];
  const cm = (v: number) => Math.round(v * 100) / 100;
  const put = (e: number, n: number, h0: number, h1: number, r: number) => out.push({ e: cm(e), n: cm(n), h0: cm(h0), h1: cm(h1), r: cm(r) });
  for (const f of dart.streetLife?.furnitureStanding() ?? []) {
    for (const [x, z, h0, h1, r] of FURNITURE_POSTS[f.id] ?? []) {
      const [e, n] = pieceToEN(f.e, f.n, f.yaw, x, z);
      put(e, n, f.foot + h0, f.foot + h1, r);
    }
  }
  for (const p of POLES) put(p.e, p.n, p.base, p.base + p.height, 0.08);
  // Gull Britannia: (the lead, O-22) the College's mast on the parade ground (src/render/green/grounds.ts MAST: drawn
  // under the woodland's group, which the bake leaves out, so a gull flew through 24 m of mast). Its yard, gaff and
  // shrouds stay drawing only.
  const mastFoot = dart.groundAt(MAST.at[0], MAST.at[1]);
  put(MAST.at[0], MAST.at[1], mastFoot, mastFoot + MAST.height * 0.5, 0.2);
  put(MAST.at[0], MAST.at[1], mastFoot + MAST.height * 0.5, mastFoot + MAST.height, 0.12);
  // handoff: (garrison) the garrison's flagstaffs, on their own and on the watchtowers (dressing/build.ts piecePosts).
  for (const p of dart.dressingPieces) {
    for (const [x, z, h0, h1, r] of piecePosts(p)) {
      const [e, n] = pieceToEN(p.e, p.n, p.yaw, x, z);
      put(e, n, p.h + h0, p.h + h1, r);
    }
  }
  // Gull Britannia: (the lead) Kingswear's signals with their dolls, the platform's lamps and the water crane (round
  // "kingswear"), from the plan that draws them: filled when the landmarks are built, which is before any bake.
  for (const p of [...KINGSWEAR_POSTS, ...KINGSWEAR_ALOFT]) put(p.e, p.n, p.ground, p.ground + p.height, p.radius);
  // (the lead, O-45) the train shed's posts on the platform side and the canopy's piers (src/render/railway.ts).
  for (const p of SHED_SOLIDS.posts) put(p.e, p.n, p.ground, p.ground + p.height, p.radius);
  // handoff: (churches) the churches' pinnacles' spirelets, finials, vanes and flagstaff, drawn in landmark-fine.
  for (const p of churchPosts()) put(p.e, p.n, p.ground, p.ground + p.height, p.radius);
  // handoff: (afloat2) the masts of the boats on Sandquay's hard, filled when the yard is built (before any bake).
  for (const p of GOODS_POSTS) put(p.e, p.n, p.ground, p.ground + p.height, p.radius); // handoff: (goods) the loading gauge
  for (const p of HARD_POSTS) put(p.e, p.n, p.h0, p.h1, p.r);
  const [fe, fn] = rdycToEN(RDYC_FLAGSTAFF.frame[0], RDYC_FLAGSTAFF.frame[1]);
  put(fe, fn, RDYC_FRAME.floorOdn, RDYC_FRAME.floorOdn + 0.5, 0.24);
  put(fe, fn, RDYC_FRAME.floorOdn + 0.5, RDYC_FRAME.floorOdn + RDYC_FLAGSTAFF.height + 0.25, 0.11);
  return out;
}

/**
 * The street furniture without its posts (they are World.posts), to stand in for the drawn furniture while the
 * height grids are read: the kiosks, pillar boxes and placards are still baked.
 */
function furnitureWithoutPosts(dart: DartScene): THREE.BufferGeometry | undefined {
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  const geos: THREE.BufferGeometry[] = [];
  for (const f of dart.streetLife?.furnitureStanding() ?? []) {
    if (FURNITURE_POSTS[f.id]) continue;
    q.setFromAxisAngle(up, -f.yaw);
    // handoff: (things) as it is measured, not as it is drawn: the drawing's finer pieces change no cell.
    geos.push(furnitureGeometry(f.id, false, 'solid').clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(f.e, f.foot, -f.n), q, one)));
  }
  return geos.length ? (mergeGeometries(geos) ?? undefined) : new THREE.BufferGeometry();
}

/**
 * Capture the Dart scene's fixed scenery over `areas` (finest last is fine: the world picks the finest grid that
 * covers a point). Call before the scene is added to the view, or with it in place: the group is lent to a scene
 * of its own for the capture and put back.
 */
export async function captureHeights(renderer: THREE.WebGLRenderer, dart: DartScene, areas: readonly CaptureArea[], onProgress?: (done: number, total: number) => void): Promise<Grid[]> {
  const TILE = Math.min(1024, renderer.capabilities.maxTextureSize);
  const target = new THREE.WebGLRenderTarget(TILE, TILE, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: true, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const scene = new THREE.Scene();
  const mat = material();
  scene.overrideMaterial = mat;
  const fixed = dart.fixed;
  const parent = fixed.parent;
  const y0 = fixed.position.y;
  scene.add(fixed);
  fixed.position.y = 0;
  // Hide what moves or is not solid, and draw every LOD at its finest.
  const restore: (() => void)[] = [];
  // handoff: (footing) The street furniture is read without its posts (gatherPosts lists them).
  const furniture = fixed.getObjectByName('street-furniture') as THREE.Mesh | undefined;
  const without = furniture?.isMesh ? furnitureWithoutPosts(dart) : undefined;
  if (furniture && without) {
    const g = furniture.geometry;
    furniture.geometry = without;
    restore.push(() => {
      furniture.geometry = g;
      without.dispose();
    });
  }
  fixed.traverse((o) => {
    if (notSolid(o.name) || (o as THREE.Line).isLine || (o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite) {
      const v = o.visible;
      o.visible = false;
      restore.push(() => (o.visible = v));
    }
    const lod = o as THREE.LOD;
    if (lod.isLOD) {
      const auto = lod.autoUpdate;
      const vis = lod.levels.map((l) => l.object.visible);
      lod.autoUpdate = false;
      lod.levels.forEach((l, i) => (l.object.visible = i === 0));
      restore.push(() => {
        lod.autoUpdate = auto;
        lod.levels.forEach((l, i) => (l.object.visible = vis[i]!));
      });
    }
  });
  const prevTarget = renderer.getRenderTarget();
  const prevClear = renderer.getClearColor(new THREE.Color());
  const prevAlpha = renderer.getClearAlpha();
  const prevShadow = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  camera.up.set(0, 0, -1);
  const px = new Uint8Array(TILE * TILE * 4);
  const grids: Grid[] = [];
  const jobs: { grid: Grid; a: CaptureArea; ti: number; tj: number }[] = [];
  for (const a of areas) {
    const nx = Math.ceil((a.e1 - a.e0) / a.cell);
    const ny = Math.ceil((a.n1 - a.n0) / a.cell);
    const grid: Grid = { e0: a.e0, n0: a.n0, cell: a.cell, nx, ny, h: new Float32Array(nx * ny).fill(NaN) };
    // handoff: (footing) What lies inside each cell, where there are 16 samples or fewer to a cell (a bit each).
    if (a.ss * a.ss <= 16) {
      grid.ss = a.ss;
      grid.cover = new Uint16Array(nx * ny).fill((1 << (a.ss * a.ss)) - 1);
      grid.drop = new Float32Array(nx * ny);
    }
    grids.push(grid);
    const cellsPerTile = Math.floor(TILE / a.ss);
    for (let tj = 0; tj < ny; tj += cellsPerTile) for (let ti = 0; ti < nx; ti += cellsPerTile) jobs.push({ grid, a, ti, tj });
  }
  try {
    let done = 0;
    for (const { grid, a, ti, tj } of jobs) {
      const span = Math.floor(TILE / a.ss) * a.cell;
      const te0 = a.e0 + ti * a.cell;
      const tn0 = a.n0 + tj * a.cell;
      camera.left = 0;
      camera.right = span;
      camera.bottom = 0;
      camera.top = span;
      camera.updateProjectionMatrix();
      // Camera at the tile's south-west corner, looking straight down, north up the picture.
      camera.position.set(te0, 2000, -tn0);
      camera.lookAt(te0, 0, -tn0);
      camera.updateMatrixWorld();
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, true);
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, TILE, TILE, px);
      foldTile(grid, px, TILE, TILE, a.ss, ti, tj);
      onProgress?.(++done, jobs.length);
      // Let the page breathe between tiles (a software renderer takes a while over each).
      await new Promise((r) => setTimeout(r, 0));
    }
  } finally {
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClear, prevAlpha);
    renderer.shadowMap.enabled = prevShadow;
    for (const r of restore) r();
    fixed.position.y = y0;
    scene.remove(fixed);
    if (parent) parent.add(fixed);
    target.dispose();
    mat.dispose();
  }
  const wood = dart.woodland;
  if (wood) for (const g of grids) addTrees(g, wood.treesIn(g.e0, g.n0, g.e0 + g.nx * g.cell, g.n0 + g.ny * g.cell));
  return grids;
}

// ------------------------------------------------------------------ the scenery's solids (handoff: solids)

/** How the shapes are read (src/gull/view/solidShapes.ts), by what is read. */
const CAR_SHAPE: ShapeOpts = { cell: 0.05, open: 0.3, slice: 0.2, floor: 0.05, bottom: 0, tol: 0.04 };
const SMALL_SHAPE: ShapeOpts = { cell: 0.05, open: 0, slice: 0.2, floor: 0.05, bottom: 0, tol: 0.04 };
/** The berthed boats are built 10 m long and drawn scaled to each boat. */
const BOAT_SHAPE: ShapeOpts = { cell: 0.1, open: 0.3, slice: 0.5, floor: 0.05, bottom: -0.6, tol: 0.06 };
const DINGHY_SHAPE: ShapeOpts = { cell: 0.05, open: 0, slice: 0.25, floor: 0.03, bottom: -0.4, tol: 0.04 };
const VESSEL_SHAPE: ShapeOpts = { cell: 0.2, open: 0.5, slice: 1, floor: 0.1, bottom: -1, tol: 0.08, bin: 0.25 };

const r2 = (v: number) => Math.round(v * 100) / 100;
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/**
 * Every solid of the scenery that the height grids do not hold, from the scene's own plans, as the bake lists them
 * (collision.json `scenery`) and the game places them (src/gull/game/scenery.ts): the parked vehicles (the street's,
 * on both presets, and the forecourt's at Sandquay), the moored boats (on a swinging mooring both the way she lies to
 * the ebb and to the flood, from the stream's pattern `ebbAt`), the boats in the berths taken, the Boat Float's, the
 * vessels lying still and the moored ships. Plain data, rounded to the centimetre.
 */
export function gatherScenery(dart: DartScene, ebbAt: (n: number, e: number) => { n: number; e: number } | undefined): SceneryList[] {
  return sceneryLists({ parked: dart.streetLife?.parkedRest ?? [], ground: (e, n) => dart.groundAt(e, n), ...dart.afloat, ebbAt, furniture: dart.streetLife?.furnitureStanding() ?? [], station: [...SHED_SOLIDS.boxes, ...FOOTBRIDGE_SOLIDS.boxes], bridges: dart.bridgeSolids }); // handoff: (station67) and Kingswear's footbridge, with the air under it
}

/** What the scenery's solids are read from: the scene's plans (gatherScenery), or the same plans built by a test. */
export interface SceneryInput {
  /** The street's parked vehicles as drawn (src/render/population.ts StreetLife.parkedRest). */
  parked: readonly { id: VehicleId; e: number; n: number; yaw: number; pitch: number; roll: number; tip?: number; off: number; h: number }[];
  /** The ground as drawn (m ODN), which the forecourt's cars at Sandquay stand on. */
  ground: (e: number, n: number) => number;
  moorings: DartScene['afloat']['moorings'];
  berths: DartScene['afloat']['berths'];
  boatfloat: DartScene['afloat']['boatfloat'];
  lying: DartScene['afloat']['lying'];
  ships: DartScene['afloat']['ships'];
  ebbAt: (n: number, e: number) => { n: number; e: number } | undefined;
  /** The street furniture as it stands (StreetLife.furnitureStanding), for the arms it holds out (FURNITURE_ARMS). */
  furniture: readonly { id: FurnitureId; e: number; n: number; yaw: number; foot: number }[];
  /** (the lead, O-45) Kingswear's train shed and canopy as level boxes (src/render/railway.ts trainShedSolids). */
  station?: readonly ShedBox[];
  /** (warfleet) The bridge at Warfleet as level boxes (src/render/layout67/warfleetBridge.ts). */
  bridges?: readonly ShedBox[];
}

/** Level boxes with the air under them (tag 'roof': seen from below as their undersides), a shape for each size of box. */
export function roofList(kind: string, boxes: readonly ShedBox[]): SceneryList {
  const shapes: ShapeData[] = [];
  const known = new Map<string, number>();
  const things: SceneryThing[] = [];
  for (const b of boxes) {
    const dims = [r2(b.hx), r2(b.hz), r2(b.h1 - b.h0)] as const;
    const key = dims.join(':');
    let k = known.get(key);
    if (k === undefined) {
      k = shapes.length;
      known.set(key, k);
      shapes.push({ b: [[-dims[0], dims[0], -dims[1], dims[1], 0, dims[2]]], p: [] });
    }
    things.push({ shape: k, at: [r2(b.e), r2(b.n), r4(b.heading), r2(b.h0)] });
  }
  return { kind, tag: 'roof', sight: true, afloat: false, shapes, things };
}

/** The lists of gatherScenery, from its input. */
export function sceneryLists(input: SceneryInput): SceneryList[] {
  const out: SceneryList[] = [];
  // The parked vehicles: a shape for each kind.
  const carShapes: ShapeData[] = [];
  const carShape = new Map<VehicleId, number>();
  const shapeOfCar = (id: VehicleId): number => {
    let k = carShape.get(id);
    if (k === undefined) {
      k = carShapes.length;
      carShapes.push(shapeToData(VEHICLE[id].kind === 'small' ? shapeOf(vehicleShapeGeometry(id), SMALL_SHAPE) : trimEnds(shapeOf(vehicleShapeGeometry(id), CAR_SHAPE))));
      carShape.set(id, k);
    }
    return k;
  };
  const cars: SceneryThing[] = [];
  for (const p of input.parked) {
    if (notParked(p)) continue;
    cars.push({ shape: shapeOfCar(p.id), at: [r2(p.e), r2(p.n), r4(p.yaw), r2(p.h), r4(p.pitch), r4(p.roll)] });
  }
  // The forecourt's rows at Sandquay (src/render/layout67/carparks.ts), on the ground under their wheels as drawn there.
  const ground = input.ground;
  for (const c of plannedCars()) {
    const yaw = (c.facingDeg * Math.PI) / 180;
    const w = wheelsOf(VEHICLE[c.id].L, VEHICLE[c.id].W);
    const rest = restOn(ground, c.e, c.n, yaw, w.halfBase, w.halfTrack);
    cars.push({ shape: shapeOfCar(c.id), at: [r2(c.e), r2(c.n), r4(yaw), r2(rest.h + 0.02), r4(rest.pitch), r4(rest.roll)] });
  }
  out.push({ kind: 'cars', tag: 'car', sight: true, afloat: false, shapes: carShapes, things: cars });

  // The moored boats and the berths taken: the period's variants (src/render/berthed.ts picks them by kind and seed).
  const af = input;
  const ebbAt = input.ebbAt;
  const boatShapes = VARIANTS_1967.map((v) => {
    const g = v.make();
    const d = shapeToData(shapeOf(g, BOAT_SHAPE));
    g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    return d;
  });
  // (agent afloat2) each mooring's planned boat (src/gull/game/fleet67.ts), the berths by kind and seed.
  const variant = (kind: 'yacht' | 'motor', seed: number) => berthType(kind, seed);
  const boats: SceneryThing[] = [];
  for (const m of af.moorings) {
    const [a, b] = mooredPoses(m, mooringTrot(m) !== undefined ? undefined : ebbAt(m.n, m.e));
    const kind = m.k === 'motor' ? 'motor' : 'yacht';
    boats.push({ shape: m.v ?? variant(kind, m.h), at: [r2(a!.e), r2(a!.n), r4(a!.heading), 0, 0, 0, r4(m.l / 10)], flood: b ? [r2(b.e), r2(b.n), r4(b.heading)] : undefined, buoy: [m.e, m.n] });
  }
  for (const s of af.berths) boats.push({ shape: variant(s.kind, s.seed), at: [r2(s.e), r2(s.n), r4(s.heading), 0, 0, 0, r4(s.length / 10)] });
  out.push({ kind: 'moorings', tag: 'boat', sight: true, afloat: true, shapes: boatShapes, things: boats });

  // The Boat Float's boats, which take the ground at low water.
  const floatShapes: ShapeData[] = [];
  const floatShape = new Map<number, number>();
  const dinghies: SceneryThing[] = [];
  for (const b of af.boatfloat) {
    const kind = b.k % 8;
    let k = floatShape.get(kind);
    if (k === undefined) {
      k = floatShapes.length;
      floatShapes.push(shapeToData(shapeOf(b.obj, DINGHY_SHAPE)));
      floatShape.set(kind, k);
    }
    dinghies.push({ shape: k, at: [r2(b.e), r2(b.n), r4(b.heading), 0], bed: r2(b.bed) });
  }
  out.push({ kind: 'boatfloat', tag: 'boat', sight: true, afloat: true, shapes: floatShapes, things: dinghies });

  // The vessels lying still (each her own group, by name: a file that draws her itself leaves ours out) and the ships.
  const vessels: SceneryThing[] = [];
  const vesselShapes: ShapeData[] = [];
  for (const v of [...af.lying.map((l) => ({ ...l, group: l.name as string | undefined })), ...af.ships.map((sh) => ({ ...sh, group: undefined }))]) {
    // Gull Britannia: (flotilla) a crabber at a wall's foot takes the mud at low water: her bed.
    const bed = 'bed' in v && v.bed !== undefined ? r2(v.bed) : undefined;
    vessels.push({ shape: vesselShapes.length, at: [r2(v.e), r2(v.n), r4(v.heading), 0], group: v.group, ...(bed !== undefined ? { bed } : {}) });
    // The cruiser's shape is her plan's own (src/gull/game/cruiser.ts): her drawing is made from the same figures, and a
    // measured shape would be one box a slice over everything that stands on her deck.
    vesselShapes.push(v.group === CRUISER.name ? cruiserShape() : shapeToData(shapeOf(v.obj, VESSEL_SHAPE)));
  }
  out.push({ kind: 'vessels', tag: 'vessel', sight: true, afloat: true, shapes: vesselShapes, things: vessels });

  // The furniture's arms: a shape for each arm of each kind, turned with the piece (a shape's heading turns it as the
  // scene turns the piece: by −heading about the up).
  const armShapes: ShapeData[] = [];
  const armShape = new Map<string, number>();
  const arms: SceneryThing[] = [];
  for (const f of input.furniture) {
    (FURNITURE_ARMS[f.id] ?? []).forEach((a, i) => {
      const key = `${f.id}:${i}`;
      let k = armShape.get(key);
      if (k === undefined) {
        k = armShapes.length;
        armShape.set(key, k);
        const [x0, x1, z0, z1, y0, y1] = a.box;
        armShapes.push({ b: [[x0, x1, z0, z1, y0, y1]], p: [] });
      }
      arms.push({ shape: k, at: [r2(f.e), r2(f.n), r4(f.yaw - (a.turn ?? 0)), r2(f.foot)] });
    });
  }
  out.push({ kind: 'arms', tag: 'arm', sight: false, afloat: false, shapes: armShapes, things: arms });

  // (the lead, O-45) Kingswear's train shed and canopy: roofs, boarded walls and gables, each a level box with the air
  // under it, where the height grids could only hold a block to the ground. A shape for each size of box.
  out.push(roofList('station', input.station ?? []));
  // (noss) the yard's plant at Noss: cranes, the derrick and the sheerlegs, as level boxes with the air under them and
  // posts, from the plan that draws them (src/gull/game/plant.ts, src/render/sandquay67/plan.ts NOSS_PLANT).
  out.push(plantList(NOSS_PLANT));
  out.push(plantList(GOODS_PLANT, 'goods-plant')); // handoff: (goods) the crane in Kingswear's goods yard, likewise
  // (battery) the garrison's missile batteries: launchers, missiles on their rails, revetments, cabins and vans, as level
  // boxes and posts, from the plan that draws them (src/gull/game/battery.ts), each on the ground under it as drawn.
  out.push(batteryList(input.ground));
  // (enrich, O-98) the additions of 1967 (src/gull/game/additions67.ts), afloat and ashore, from the plan that draws them.
  out.push(additionsAfloatList(), additionsList(input.ground));
  out.push(marketList(input.ground)); // handoff: (market)
  // (warfleet) the bridge of 1863 at Warfleet: the deck with the air under its arch, the parapets, the buttresses.
  out.push(roofList('bridges', input.bridges ?? []));
  out.push(seaplaneBuoyList()); // handoff: (floats) the courier seaplane's buoy and her launch's (src/gull/game/seaplanes.ts)
  out.push(passagesList()); // handoff: (passages) the Old Battery's vaults and lintels, over air (src/gull/game/passages.ts)
  return out;
}
