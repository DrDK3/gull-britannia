import * as THREE from 'three';

/**
 * Gull Britannia (ground7; review seven, X-6): the faces of the shelves cut behind hillside houses
 * (src/render/layout67/hillCut.ts) drawn as retaining walls of coursed rubble, not as turf stood on end.
 *
 * The shelf is cut into the towns' 4 m grid, so the face it leaves behind a house is one cell wide: 2 to 7 m of fall
 * over 4 m. As turf it read as "sheer green walls ... modern landscaping" (the seventh review's ugliest picture, on
 * Lower Contour Road at Kingswear). Nobody on these hills leaves a cutting that steep in earth: the towns' banks behind
 * houses are walls of the local slate rubble, laid in rough courses with lime mortar, a coping at the head, weeds and
 * damp at the foot (docs/1967/ground7.md: the 25-inch sheet of about 1904 draws such walls along every terrace on the
 * hill; the stone and the courses are A).
 *
 * Drawing only. The shelves are worked out once the ground is cut (`setShelves`, from src/render/dart.ts) into a small
 * texture over the town grid: for each grid point on or beside a shelf that was cut by `SHELF_MIN_M` or more, 1 in
 * red, and in green and blue the height of the face's head and foot there. The terrain's shader (`SHELF_PAINT`, after
 * the ground's and the green paint) draws the wall wherever that texture says a shelf is near and the drawn ground is
 * steeper than a bank stands (its own facet, from the derivatives: the vertex normals are smoothed across the face).
 * Nothing solid moves: no bake.
 */
export const SHELF_UNIFORMS = {
  uShelf: { value: null as THREE.Texture | null },
  uShelfBox: { value: new THREE.Vector4(0, 0, 0, 0) },
};

/** A shelf shallower than this (m) is a bank of turf, and stays one. */
export const SHELF_MIN_M = 0.8;

export interface ShelfGrid {
  e0: number;
  n0: number;
  cell: number;
  nx: number;
  ny: number;
}

/**
 * Which grid points stand on or beside a shelf's face, and the face's head and foot (m ODN) there. `uncut` is the
 * ground the roads left, `cut` the ground once the shelves were cut, `final` the ground as drawn (later rules, the
 * Boat Float and Kingswear's formation, set some points again: a point they set is no shelf). Pure; for the tests.
 */
export function shelfFaces(g: ShelfGrid, uncut: Float32Array, cut: Float32Array, final: Float32Array): { on: Uint8Array; head: Float32Array; foot: Float32Array; i0: number; j0: number; i1: number; j1: number } {
  const N = g.nx * g.ny;
  const lowered = new Uint8Array(N);
  let i0 = g.nx;
  let j0 = g.ny;
  let i1 = -1;
  let j1 = -1;
  for (let v = 0; v < N; v++) {
    if (uncut[v]! - cut[v]! >= SHELF_MIN_M && final[v] === cut[v]) lowered[v] = 1;
  }
  const on = new Uint8Array(N);
  const head = new Float32Array(N);
  const foot = new Float32Array(N);
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const v = j * g.nx + i;
      let near = false;
      let hi = final[v]!;
      let lo = final[v]!;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const ii = i + di;
          const jj = j + dj;
          if (ii < 0 || jj < 0 || ii >= g.nx || jj >= g.ny) continue;
          const w = jj * g.nx + ii;
          if (lowered[w]) near = true;
          hi = Math.max(hi, final[w]!);
          lo = Math.min(lo, final[w]!);
        }
      }
      if (!near) continue;
      on[v] = 1;
      // The head: a point left standing is itself the head of the face below it; a lowered point takes the highest of
      // its neighbours. The foot the other way about.
      head[v] = lowered[v] ? hi : final[v]!;
      foot[v] = lowered[v] ? final[v]! : lo;
      i0 = Math.min(i0, i);
      j0 = Math.min(j0, j);
      i1 = Math.max(i1, i);
      j1 = Math.max(j1, j);
    }
  }
  return { on, head, foot, i0, j0, i1, j1 };
}

/**
 * Work out the shelves' faces and give them to the terrain's shader. Gull Britannia: (ground11, C-14) `banks` are grid
 * points whose cut face is a bank and not a wall: St Petrox's yard, whose back stands at about 45 degrees (2 to 7 m of
 * fall over the grid's 4 m), so that courses drawn on it read as a slope of paving slabs. The 25-inch sheet hachures it as a
 * bank (docs/1967/castleway.md). Alpha is 1 at and beside them, and there the shader draws turf with the slate through it.
 */
export function setShelves(g: ShelfGrid, uncut: Float32Array, cut: Float32Array, final: Float32Array, banks: readonly number[] = []): void {
  const f = shelfFaces(g, uncut, cut, final);
  SHELF_UNIFORMS.uShelf.value?.dispose();
  SHELF_UNIFORMS.uShelf.value = null;
  SHELF_UNIFORMS.uShelfBox.value.set(0, 0, 0, 0);
  if (f.i1 < f.i0) return;
  // One texel a grid point, with a texel of nothing round the edge so the sampler clamps to no wall.
  const i0 = Math.max(0, f.i0 - 1);
  const j0 = Math.max(0, f.j0 - 1);
  const w = Math.min(g.nx - 1, f.i1 + 1) - i0 + 1;
  const h = Math.min(g.ny - 1, f.j1 + 1) - j0 + 1;
  const bank = new Set<number>();
  for (const v of banks) for (const dj of [-1, 0, 1]) for (const di of [-1, 0, 1]) bank.add(v + dj * g.nx + di);
  const data = new Uint16Array(w * h * 4);
  const half = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const v = (j0 + j) * g.nx + (i0 + i);
      const k = (j * w + i) * 4;
      data[k] = half(f.on[v] ? 1 : 0);
      data[k + 1] = half(f.on[v] ? f.head[v]! : 0);
      data[k + 2] = half(f.on[v] ? f.foot[v]! : 0);
      data[k + 3] = half(bank.has(v) ? 1 : 0);
    }
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  SHELF_UNIFORMS.uShelf.value = t;
  // Texel (i, j) is centred on grid point (i0 + i, j0 + j), at e0 + (i0 + i + 0.5) * cell.
  SHELF_UNIFORMS.uShelfBox.value.set(g.e0 + i0 * g.cell, g.n0 + j0 * g.cell, w * g.cell, h * g.cell);
}

/** Declarations for the fragment shader's head. */
export const SHELF_HEAD = /* glsl */ `
uniform sampler2D uShelf;
uniform vec4 uShelfBox;
`;

/**
 * The walls, after the green paint (it needs tHash, tNoise, gJoint, diffuse, vGround, gPaved and gBumpH from the
 * blocks before it). The face's own slope from the derivatives; the pattern's derivatives are taken before the branch.
 * A wall is steeper than about 37 degrees and fully a wall by 44 (a bank of earth stands at about 35: E).
 */
export const SHELF_PAINT = /* glsl */ `
{
  vec3 shN = normalize(cross(dFdx(vGround), dFdy(vGround)));
  vec2 shP = vec2(vGround.x, -vGround.z);
  // The courses run along the face: its bearing snapped to 15 degrees, so the two triangles of one face agree.
  vec2 shH = vec2(shN.x, -shN.z);
  float shA = atan(shH.y, shH.x + 1e-6);
  shA = floor(shA / 0.2618 + 0.5) * 0.2618;
  float shU = dot(shP, vec2(-sin(shA), cos(shA)));
  // Rubble brought to courses, not brickwork: no two courses the same depth (0.18 to 0.37 m), each with its own
  // stone length (0.28 to 0.58 m, and one joint in four left out: see below) and its own break, and the beds a
  // little out of true along the wall.
  float shY = vGround.y + 0.07 * sin(vGround.y * 2.3) + 0.03 * sin(vGround.y * 6.1 + 1.0) + 0.03 * (tNoise(vec2(shU * 0.9, 3.0)) - 0.5);
  float shYr = shY / 0.24;
  float shRow = floor(shYr);
  float shLen = 0.28 + 0.3 * tHash(vec2(shRow, 1.3));
  float shSx = shU / shLen + tHash(vec2(shRow, 7.1));
  vec2 shFw = max(vec2(abs(dFdx(shSx)) + abs(dFdy(shSx)), abs(dFdx(shYr)) + abs(dFdy(shYr))), vec2(1e-4));
  float shWall = 0.0;
  vec4 sh = vec4(0.0);
  if (uShelfBox.z > 0.0) {
    vec2 suv = (shP - uShelfBox.xy) / uShelfBox.zw;
    if (suv.x > 0.0 && suv.y > 0.0 && suv.x < 1.0 && suv.y < 1.0) {
      sh = texture2D(uShelf, suv);
      shWall = smoothstep(0.35, 0.75, sh.r) * smoothstep(0.8, 0.72, abs(shN.y));
    }
  }
  // Gull Britannia: (ground11, C-14) a bank: rough turf, with the slate showing through where it is steepest, in broken
  // beds that dip a little along the hill. Every step of it fades out before it is finer than a pixel.
  float shBank = smoothstep(0.3, 0.7, sh.a);
  if (shBank > 0.001 && shWall > 0.001) {
    float bpp = length(fwidth(vGround));
    float bNear = 1.0 - smoothstep(0.03, 0.12, bpp);
    float bed = (vGround.y + 0.12 * shU + 0.25 * tNoise(vec2(shU * 0.35, vGround.y * 0.6))) / 0.19;
    float slab = tHash(vec2(floor(bed), floor(shU / 1.1 + 3.0 * tHash(vec2(floor(bed), 4.0)))));
    float lip = smoothstep(0.0, 0.3, fract(bed));
    vec3 slate = vec3(0.105, 0.108, 0.1) * mix(1.0, (0.78 + 0.44 * slab) * (0.72 + 0.28 * lip), bNear);
    slate = mix(slate, vec3(0.13, 0.135, 0.075), 0.5 * smoothstep(0.5, 0.8, tNoise(shP * 1.7 + 3.0)));
    float bare = tNoise(vec2(shU * 0.33, vGround.y * 0.8) + 7.0) * 0.6 + tNoise(vec2(shU * 1.4, vGround.y * 2.6)) * 0.4;
    bare = 0.85 * smoothstep(0.56, 0.72, bare + 0.25 * (0.72 - abs(shN.y)));
    // The turf is the hill's own above it, as painted, rougher and drier here.
    vec3 turf = diffuseColor.rgb * (0.78 + 0.4 * tNoise(shP * 0.9)) * mix(1.0, 0.75 + 0.5 * tNoise(vec2(shU * 7.0, vGround.y * 3.0)), bNear);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(turf, diffuse * slate, bare), shBank * shWall);
    gBumpH += shBank * shWall * bare * bNear * 0.25 * (lip - 0.5);
    shWall *= 1.0 - shBank;
  }
  // Gull Britannia: (finish12, H-12) from far off the face is the grid's own triangles, and grey stone in a green bank read
  // as a saw's teeth. Beyond a garden or two (22 to 60 m) the wall gives way, in broken patches, to the bank it stands in: ivy and
  // earth over most of it, the stone showing dull between. The paint's own mask; no vertex moves.
  float shFar = smoothstep(22.0, 60.0, length(vViewPosition));
  if (shWall > 0.001 && shFar > 0.0) {
    float shOver = 0.6 * tNoise(shP * 0.3 + 5.0) + 0.4 * tNoise(vec2(shU * 0.9, vGround.y * 0.7) + 9.0);
    float shToHead = smoothstep(0.0, 1.6, min(sh.g - vGround.y, vGround.y - sh.b));
    shWall *= 1.0 - shFar * (1.0 - 0.55 * shToHead * smoothstep(0.42, 0.7, shOver));
  }
  if (shWall > 0.001) {
    // A long stone among the short: an odd cell's near joint is left out half the time, and the two cells are one stone.
    float shCell = floor(shSx);
    float shOdd = mod(shCell, 2.0);
    float shDropL = shOdd * step(tHash(vec2(shCell, shRow) + 2.2), 0.5);
    float shDropR = (1.0 - shOdd) * step(tHash(vec2(shCell + 1.0, shRow) + 2.2), 0.5);
    vec2 sid = vec2(shCell - shDropL, shRow);
    float fine = 1.0 - smoothstep(0.25, 0.6, max(shFw.x, shFw.y));
    // Slate rubble: grey-brown, each stone a little its own, a few rusty, a few greener with lichen. (The lead: the
    // first paint had every stone its own strong colour, and near to the wall read as a quilt of tiles.)
    float hs = tHash(sid + 3.7);
    vec3 stone = vec3(0.19, 0.178, 0.155) * (0.84 + 0.3 * mix(0.5, hs, fine));
    stone = mix(stone, vec3(0.225, 0.17, 0.12), step(0.85, tHash(sid + 9.1)) * 0.35 * fine);
    stone = mix(stone, vec3(0.15, 0.17, 0.115), step(0.9, tHash(sid + 4.4)) * 0.3 * fine);
    // Lime mortar in the joints, paler, recessed and shaded under each course.
    float jx = gJoint(shSx, 0.06, shFw.x) * mix(0.75, fract(shSx) < 0.5 ? 1.0 - shDropL : 1.0 - shDropR, fine);
    float jy = gJoint(shYr, 0.09, shFw.y);
    float joint = max(jx, jy);
    vec3 wallC = mix(stone, vec3(0.3, 0.29, 0.26), joint * 0.75);
    wallC *= 1.0 - 0.25 * jy * fine;
    // Damp streaks down from the head, and patches of ivy, fern and valerian on the face.
    float streak = tNoise(vec2(shU * 1.3, vGround.y * 0.15));
    wallC *= 0.85 + 0.25 * streak;
    // Gull Britannia: (limewash) moss goes by the stones: along the joints first, then the ledge at each stone's top, one stone and not its
    // neighbour. As a cloud laid over them it ignored every joint.
    float grip = fine * (0.3 * joint + 0.12 * smoothstep(0.55, 0.95, fract(shYr)) + 0.16 * (hs - 0.5) - 0.07);
    wallC = mix(wallC, vec3(0.075, 0.1, 0.04), 0.65 * fine * joint * smoothstep(0.45, 0.7, tNoise(shP * 0.8 + vGround.y * 0.5 + 31.0)));
    float ivy = smoothstep(0.7, 0.82, tNoise(shP * 0.6 + vGround.y * 0.4 + 11.0) + grip) * (0.55 + 0.45 * tNoise(shP * 3.0 + vGround.y * 2.0));
    wallC = mix(wallC, vec3(0.04, 0.075, 0.025) * (0.8 + 0.4 * tNoise(shP * 3.0 + vGround.y)), ivy * 0.8);
    float fall = max(sh.g - sh.b, 0.0);
    // Weeds and damp earth along the foot.
    float atFoot = 1.0 - smoothstep(0.25, 0.8 + 0.5 * tNoise(vec2(shU * 0.7, 5.0)), vGround.y - sh.b - 1.2 * grip);
    wallC = mix(wallC, vec3(0.05, 0.085, 0.03) * (0.8 + 0.4 * tNoise(shP * 2.1)), atFoot * 0.8);
    // A coping of dressed stone along the head, where the face is a wall's height or more.
    float cop = step(1.2, fall) * smoothstep(0.32, 0.22, sh.g - vGround.y) * step(vGround.y, sh.g + 0.05);
    vec3 copC = vec3(0.36, 0.35, 0.32) * (0.85 + 0.2 * tHash(vec2(floor(shU / 0.6), 2.0)));
    copC *= 1.0 - 0.4 * gJoint(shU / 0.6, 0.03, shFw.x * shLen / 0.6);
    wallC = mix(wallC, copC, cop);
    wallC = mix(wallC, vec3(0.105, 0.105, 0.066), 0.6 * shFar); // (finish12) weathered, at that distance
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * wallC, shWall);
    // No grass tussocks on the wall; each stone a little proud of its joints.
    gPaved = max(gPaved, shWall);
    gBumpH += shWall * fine * (0.35 * (1.0 - joint) - 0.15) * (1.0 - cop);
  }
}
`;
