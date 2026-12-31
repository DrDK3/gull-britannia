import * as THREE from 'three';
import { PATINA_PARS_GLSL, patinaUniforms } from '../patina';
import { FOCSLE_Y, FUNNEL, FUNNELS, HALF_LENGTH, deckAt } from '../../gull/game/cruiser';

/**
 * Gull Britannia: (strakes) what the cruiser's plating looks like, worked by its place on her: plates in strakes with the
 * shade of their laps, rivets and weld beads near to, the frames showing faintly through, paint touched up in another
 * mixing of the same grey, rust under her scuppers, scuttles and hawse pipes, salt on her bows, weed and a wet line at the
 * water. Colour, roughness and the normal only: no vertex moves, nothing is solid, nothing changes of itself. Her frame
 * floats (Lying1967 puts it at the water), so y = 0 is the water at every tide and the wet line is a height in it.
 *
 * A vertex says what it belongs to in `aHull` (`hullAttribute`): the kind of thing, how far along the plating it is, and how
 * far under the deck's edge. Everything in chance's hands is a multiple of an irrational number, the same here (for the
 * tests) and in the shader: the same wear at the same place every time, and no two lengths of her side alike.
 *
 * Every line is worked as the share of the pixel it covers, so it goes to its mean before it can shimmer.
 */
export const WEAR = {
  /** The strakes' edges on the forecastle's side: `edge` over the water and every `strake` from it (m; drawn out with the sheer). */
  strake: 1.85,
  edge: 1.55,
  /** A plate's length, and how far each strake's butts are shifted from the one below (as a share of it). */
  plate: 6.4,
  shift: 0.382,
  /** Her frames (m apart). */
  frame: 0.8,
  /** One scupper to each such length of her deck's edge, and how far under it (m). */
  bay: 7.3,
  scupper: 0.24,
  /** The scuttles: the first, how far apart, the last (along her), the rows over the water forward of the break and abaft it; the glass and the rim. */
  scuttle0: -88,
  scuttleEvery: 3.2,
  scuttle1: 98.4,
  rows: [2.3, 4.5],
  rowAft: 2.2,
  glass: 0.165,
  rim: 0.225,
  /** One scuttle in so many has its deadlight down (a share). */
  shut: 0.16,
  /** The hawse pipe, along her, and how far under the deck's edge its bolster is. */
  hawse: -97,
  hawseUnder: 1.7,
  /** The top of the black boot topping, and the most and the least the wet line stands over the water (m). */
  boot: 0.5,
  wetLow: 0.1,
  wetHigh: 0.34,
} as const;

/** What a vertex of her paint belongs to (`aHull.x`). */
export const HULL_KIND = { other: 0, port: 1, starboard: 2, funnel: 3 } as const;

const G1 = 0.75487767;
const G2 = 0.56984029;
const G3 = 0.61803399;
const fract = (x: number) => x - Math.floor(x);
/** A number in 0 … 1 for a place (a, b): hullChance in the shader. */
export const hullChance = (a: number, b: number): number => fract(a * G1 + b * G2 + 0.137);

/** The scupper of one bay on one side: where along her, how much rust it weeps (0 none … 1), how far down, how wide (m). */
export function scupperRun(bay: number, side: 1 | 2): { along: number; strength: number; length: number; width: number } {
  const c = hullChance(bay, side * 3);
  const d = fract(bay * G3 + side * 0.29);
  return {
    along: (bay + 0.2 + 0.6 * c) * WEAR.bay,
    strength: Math.max(0, d - 0.22) / 0.78,
    length: 1.1 + 4.2 * fract(c * 7 + d),
    width: 0.06 + 0.13 * fract(d * 5 + c),
  };
}

/** The tone of a plate, −1 … 1. */
export const plateTone = (plate: number, strake: number, side: 1 | 2): number => hullChance(plate, strake + side * 11) * 2 - 1;

/** Is this scuttle's deadlight down? */
export const deadlight = (scuttle: number, row: number, side: 1 | 2): boolean => fract(scuttle * G3 + row * 0.41 + side * 0.23) < WEAR.shut;

/** The wet line's height over the water at a chance of the tile's (0 … 1). */
export const wetLine = (t: number): number => WEAR.wetLow + (WEAR.wetHigh - WEAR.wetLow) * t;

/**
 * Give her near mesh its `aHull`: (kind, along her, under the deck's edge, how far the face looks up). Its first `shell`
 * vertices are the plating (hullInto), its next `ends` the stem's and the stern's faces, which are measured across.
 */
export function hullAttribute(g: THREE.BufferGeometry, shell: number, ends: number): void {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const a = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    let kind: number = HULL_KIND.other;
    let along = z + x;
    let under = 0;
    if (i < shell) {
      kind = x < 0 ? HULL_KIND.port : HULL_KIND.starboard;
      along = z;
      // The deck's edge over this vertex: the quads end on the break, the forecastle's before it and the quarterdeck's after.
      const tri = i - (i % 6);
      let mid = 0;
      for (let k = 0; k < 6; k++) mid += p.getZ(tri + k) / 6;
      under = deckAt(mid) - y;
      if (mid < 0) under = deckAt(z) - y;
    } else if (i < shell + ends) {
      kind = HULL_KIND.port;
      along = z < 0 ? -HALF_LENGTH - 3 + x : HALF_LENGTH + 12 + x;
      under = deckAt(z < 0 ? -HALF_LENGTH : HALF_LENGTH) - y;
    } else if (y > FUNNEL.casingTop - 0.01 && Math.abs(x) < FUNNEL.x + 0.1) {
      const f = FUNNELS.find((q) => Math.abs(z - q.z - FUNNEL.rake / 2) < FUNNEL.half + 0.6 && y < q.top + 0.01);
      if (f) {
        kind = HULL_KIND.funnel;
        under = f.top - y;
      }
    }
    a.set([kind, along, under, n.getY(i)], i * 4);
  }
  g.setAttribute('aHull', new THREE.BufferAttribute(a, 4));
}

const f = (x: number) => x.toFixed(5);
const W = WEAR;

const PARS = /* glsl */ `
varying vec4 vHull;
varying float vHullY;
varying vec3 vAft;
float hullChance(float a, float b) { return fract(a * ${f(G1)} + b * ${f(G2)} + 0.137); }
// The share of a pixel w wide that a line of half-width h covers, its middle d away.
float hullLine(float d, float h, float w) {
  float v = max(w, 0.0005);
  return clamp((min(d + 0.5 * v, h) - max(d - 0.5 * v, -h)) / v, 0.0, 1.0);
}
`;

const COLOUR = /* glsl */ `
#include <color_fragment>
float hullRough = 0.0;
vec2 hullBump = vec2(0.0); // along her, and up
{
  float side = step(1.5, vHull.x);
  float along = vHull.y;
  float y = vHullY;
  float under = vHull.z;
  vec2 at = vec2(along + side * 37.0, y);
  float wz = fwidth(along);
  float wy = fwidth(y);
  vec4 broad = texture2D(uTile, at * vec2(0.071, 0.13) + 0.31);
  vec4 runs = texture2D(uTile, at * vec2(0.63, 0.045));
  vec3 c = diffuseColor.rgb;
  float upright = 1.0 - smoothstep(0.4, 0.7, abs(vHull.w));
  // What the weather brings down any upright face of her, and a grey that is never one grey.
  float dirt = smoothstep(0.5, 0.95, runs.g) * upright;
  if (vHull.x > 0.5 && vHull.x < 2.5) {
    float s1 = side + 1.0;
    // ---- the plates
    float full = max(y + under, ${f(FOCSLE_Y)});
    float q = y * ${f(FOCSLE_Y)} / full;
    float row = (q - ${f(W.edge)}) / ${f(W.strake)};
    float k = floor(row);
    float h = (row - k) * ${f(W.strake)};
    float up = h < ${f(W.strake / 2)} ? h : h - ${f(W.strake)}; // from the nearest edge, + over it
    float len = along / ${f(W.plate)} + k * ${f(W.shift)};
    float i = floor(len);
    float g = (len - i) * ${f(W.plate)};
    float tone = hullChance(i, k + s1 * 11.0) * 2.0 - 1.0;
    float grey = smoothstep(${f(W.boot - 0.01)}, ${f(W.boot + 0.01)}, y);
    c *= 1.0 + grey * (0.13 * tone + 0.22 * (broad.r - 0.5));
    // Touched up: part of a plate in another mixing of the grey, rolled on, its ends ragged.
    float t1 = hullChance(i * 3.0 + 1.0, k * 5.0 + s1);
    if (t1 > 0.58 && grey > 0.0) {
    float t2 = fract(t1 * 9.0);
    float mid = ${f(W.plate)} * (0.25 + 0.5 * t2);
    float wide = 0.7 + 1.9 * fract(t1 * 23.0);
    float rag = 0.12 * (runs.r - 0.5) + 0.05 * (broad.a - 0.5);
    float patchy = smoothstep(-0.03 - wz, 0.03 + wz, wide - abs(g - mid) + rag)
      * smoothstep(-0.02, 0.05 + wy, h - 0.1 * t2 + rag) * smoothstep(-0.02, 0.05 + wy, ${f(W.strake)} * (0.55 + 0.6 * t2) - h + rag);
    c = mix(c, c * (t2 > 0.45 ? vec3(1.24, 1.27, 1.30) : vec3(0.76, 0.79, 0.84)), patchy * grey * 0.85);
    }
    // The lap: a hair of dark at the edge, its shade on the plate below, the light it takes above.
    if (abs(up) < 0.3 + wy) {
    float lap = hullLine(up, 0.009, wy);
    float near = clamp(1.0 - wy / 0.09, 0.0, 1.0);
    c *= 1.0 - grey * (0.5 * lap + near * (up < 0.0 ? 0.24 * exp(up / 0.055) : -0.13 * exp(-up / 0.04)));
    hullBump.y += grey * near * (up < 0.0 ? -0.10 * exp(up / 0.05) : 0.16 * exp(-up / 0.03));
    // Rivets along it, near to only.
    if (wz < 0.03 && wy < 0.03) {
      float rr = length(vec2((fract(along / 0.11) - 0.5) * 0.11, up - 0.055));
      float seen = (1.0 - wz / 0.03) * (1.0 - wy / 0.03);
      c *= 1.0 + grey * seen * smoothstep(0.018 + wy, 0.012, rr) * (0.35 * clamp((up - 0.055) / 0.014, -1.0, 1.0) - 0.06);
    }
    }
    // The butts' welds, a bead proud of the plate.
    float gb = g < ${f(W.plate / 2)} ? g : g - ${f(W.plate)};
    c *= 1.0 - grey * (0.30 * hullLine(gb, 0.011, wz) - 0.10 * hullLine(gb - 0.024, 0.011, wz));
    // Plating drawn in between her frames: the light finds it when it is low.
    float fr = along * ${f((Math.PI * 2) / W.frame)};
    float seenF = clamp(1.0 - wz / ${f(W.frame * 0.4)}, 0.0, 1.0) * (0.4 + broad.g);
    hullBump.x += grey * seenF * 0.085 * sin(fr);
    hullBump.y += grey * 0.05 * (h / ${f(W.strake)} - 0.5);
    c *= 1.0 + grey * seenF * 0.035 * cos(fr);
    // ---- dirt from the deck's edge down, and salt on her bows
    c *= 1.0 - grey * 0.34 * dirt * (0.12 + 0.88 * exp(-under / 1.1)) * (0.4 + 1.2 * broad.g);
    float salt = smoothstep(-52.0, -100.0, along) * smoothstep(5.5, 0.6, y) * smoothstep(0.35, 0.9, runs.r * 0.6 + broad.g * 0.5);
    c = mix(c, vec3(0.30, 0.32, 0.32), 0.42 * salt * grey);
    // ---- the scuppers, and what has run from them
    float bay = floor(along / ${f(W.bay)});
    float c1 = hullChance(bay, s1 * 3.0);
    float d1 = fract(bay * ${f(G3)} + s1 * 0.29);
    float sx = along - (bay + 0.2 + 0.6 * c1) * ${f(W.bay)} + 0.05 * (broad.g - 0.5) * under;
    float rust = 0.0;
    if (abs(sx) < 1.6 + wz) {
    float force = max(0.0, d1 - 0.22) / 0.78;
    float down = (under - ${f(W.scupper)}) / (1.1 + 4.2 * fract(c1 * 7.0 + d1));
    float girth = (0.06 + 0.13 * fract(d1 * 5.0 + c1)) * (0.45 + 0.9 * clamp(down, 0.0, 1.0)) + 0.5 * wz;
    float run = exp(-sx * sx / (girth * girth)) * step(0.0, down) * (1.0 - smoothstep(0.15, 1.0, down));
    float wide2 = girth * 3.2;
    float stain = exp(-sx * sx / (wide2 * wide2)) * step(0.0, down) * (1.0 - smoothstep(0.3, 1.25, down));
    rust = force * run * (0.45 + 0.75 * runs.g);
    c *= 1.0 - 0.34 * stain * (0.35 + 0.65 * runs.r);
    }
    // ---- her scuttles: glass in a rim, an eyebrow over it, one in six with its deadlight down, and each its weep
    float sn = floor((along - ${f(W.scuttle0)}) / ${f(W.scuttleEvery)} + 0.5);
    float inRow = step(-0.5, sn) * step(sn, ${f(Math.round((W.scuttle1 - W.scuttle0) / W.scuttleEvery))});
    float dz = along - ${f(W.scuttle0)} - sn * ${f(W.scuttleEvery)};
    bool aft = y + under < ${f(FOCSLE_Y - 0.5)};
    float r0 = aft ? ${f(W.rowAft)} : (y > 3.4 ? ${f(W.rows[1])} : ${f(W.rows[0])});
    float rowN = !aft && y > 3.4 ? 1.0 : 0.0;
    float dy = y - r0;
    float r = length(vec2(dz, dy));
    float wr = max(wz, wy);
    float disc = 0.0;
    float pane = 0.0;
    float rim = 0.0;
    float lid = 0.0;
    float lit = 0.0;
    if (inRow > 0.5 && abs(dz) < 0.34 + 2.0 * wz) {
    disc = (1.0 - smoothstep(${f(W.rim)} - 0.5 * wr, ${f(W.rim)} + 0.5 * wr, r));
    pane = (1.0 - smoothstep(${f(W.glass)} - 0.5 * wr, ${f(W.glass)} + 0.5 * wr, r));
    lid = step(fract(sn * ${f(G3)} + rowN * 0.41 + s1 * 0.23), ${f(W.shut)});
    float weep = exp(-dz * dz / (0.006 + 0.25 * wz * wz)) * step(dy, -0.18) * exp((dy + 0.2) / 0.8);
    float wet1 = fract(sn * ${f(G1)} + rowN * 0.33 + s1 * 0.5);
    rust = max(rust, weep * wet1 * wet1 * (0.25 + 0.7 * runs.g));
    c *= 1.0 - 0.3 * weep * runs.r;
    float brow = hullLine(r - 0.285, 0.014, wr) * smoothstep(0.02, 0.12, dy);
    lit = clamp(dy / ${f(W.rim)}, -1.0, 1.0);
    c *= 1.0 - 0.34 * brow - 0.3 * (1.0 - disc) * exp(-max(0.0, r - ${f(W.rim)}) / 0.04) * smoothstep(0.1, -0.15, dy);
    rim = hullLine(r - ${f(W.glass)}, 0.010, wr);
    }
    // ---- the hawse pipe: where the cable has rubbed her bright, and what has come down from it
    float hx = along - ${f(W.hawse)} - 0.16 * (under - ${f(W.hawseUnder)});
    float hy = under - ${f(W.hawseUnder)};
    if (hy > 0.2 && abs(hx) < 2.6) {
    float hawse = exp(-hx * hx / (0.22 + 0.10 * max(hy, 0.0))) * smoothstep(0.2, 1.6, hy) * (0.55 + 0.45 * smoothstep(9.0, 2.0, hy));
    rust = max(rust, hawse * smoothstep(0.25, 0.8, runs.g * 0.75 + broad.g * 0.35) * 0.95);
    }
    // Rust breaks out along a lap here and there, and at the topping's edge.
    float broken = smoothstep(0.80, 1.0, broad.g + 0.35 * (runs.r - 0.5));
    if (broken > 0.0) rust = max(rust, 0.55 * broken * min(1.0, hullLine(up + 0.02, 0.03, wy) + 0.7 * hullLine(y - ${f(W.boot + 0.04)}, 0.05, wy)));
    rust = clamp(rust, 0.0, 1.0);
    if (rust > 0.0) c = mix(c, mix(vec3(0.165, 0.068, 0.028), vec3(0.075, 0.031, 0.016), runs.a * 0.7 + 0.3 * rust), 0.86 * rust * mix(0.4, 1.0, grey));
    hullRough += 0.12 * rust;
    // The hole itself, and the scuttle over all that runs behind it.
    c = mix(c, vec3(0.012), hullLine(length(vec2(sx * 0.6, under - ${f(W.scupper)})), 0.055, wr) * grey);
    vec3 rimC = diffuseColor.rgb * (1.12 + 0.35 * lit);
    vec3 glassC = mix(rimC * 0.9, vec3(0.010, 0.014, 0.018) * (1.0 + 1.6 * (0.5 - 0.5 * lit)), 1.0 - lid);
    c = mix(c, rimC, disc);
    c = mix(c, glassC, pane);
    c *= 1.0 - 0.55 * rim;
    hullRough -= 0.55 * pane * (1.0 - lid);
    hullBump += disc * (1.0 - pane) * vec2(dz, dy) * 1.6;
  } else {
    // Everything over her decks: the same grey, less looked at. A funnel is burnt brown under its cap.
    c *= 1.0 + 0.24 * (broad.r - 0.5) - 0.30 * dirt * (0.3 + broad.g);
    float spot = upright * smoothstep(0.86, 0.97, runs.g) * smoothstep(0.55, 0.8, broad.g);
    c = mix(c, vec3(0.13, 0.055, 0.025), 0.45 * spot);
    if (vHull.x > 2.5) {
      float below = under - ${f(FUNNEL.cap)};
      float heat = step(0.0, below) * exp(-below / 1.3) * (0.55 + 0.7 * runs.r);
      c = mix(c, vec3(0.055, 0.042, 0.033), clamp(0.8 * heat, 0.0, 0.9));
      c *= 1.0 - 0.35 * smoothstep(0.45, 0.9, runs.g) * exp(-max(below, 0.0) / 4.0);
    }
  }
  if (vHull.x > 0.5 && vHull.x != 3.0 && y < 1.3 && upright > 0.02) {
    // ---- the water: scum where it has stood, weed, and the wet
    float swell = broad.r * 0.6 + runs.r * 0.4;
    float wetTop = ${f(W.wetLow)} + ${f(W.wetHigh - W.wetLow)} * swell;
    float scum = smoothstep(1.25, 0.5, y) * (1.0 - smoothstep(0.0, 0.05, 0.5 - y)) * (0.35 + 0.65 * runs.r);
    c = mix(c, vec3(0.060, 0.062, 0.046), 0.5 * scum);
    float topping = 1.0 - smoothstep(${f(W.boot - 0.01)}, ${f(W.boot + 0.01)}, y);
    c = mix(c, vec3(0.075, 0.075, 0.066), topping * 0.55 * smoothstep(0.35, 0.8, broad.g) * smoothstep(wetTop, wetTop + 0.12, y));
    float weed = topping * smoothstep(wetTop + 0.05 + 0.14 * runs.g, wetTop - 0.10, y);
    c = mix(c, mix(vec3(0.030, 0.052, 0.012), vec3(0.062, 0.078, 0.018), runs.a), weed * (0.45 + 0.5 * smoothstep(0.3, 0.7, broad.g)));
    float wet = smoothstep(wetTop + 0.02 + wy, wetTop - 0.02, y);
    c *= 1.0 - 0.42 * wet;
    hullRough -= 0.5 * wet;
  }
  diffuseColor.rgb = max(c, vec3(0.0));
}
`;

/** Her near model's paint: the standard material with her wear in it. One material, one draw, and no texture but the town's tile. */
export function hullPaint(opts: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...opts });
  m.onBeforeCompile = (shader) => {
    patinaUniforms(shader);
    shader.vertexShader = 'attribute vec4 aHull;\nvarying vec4 vHull;\nvarying float vHullY;\nvarying vec3 vAft;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHull = aHull;\nvHullY = position.y;\nvAft = normalMatrix * vec3( 0.0, 0.0, 1.0 );');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PATINA_PARS_GLSL}\n${PARS}`)
      .replace('#include <color_fragment>', COLOUR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + hullRough, 0.12, 1.0 );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal + vAft * hullBump.x + ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz * hullBump.y );');
  };
  m.customProgramCacheKey = () => 'cruiser-wear-v3';
  return m;
}

/**
 * The craft and the gear in her lane (src/gull/view/m7craft.ts, examRaft.ts): weather on wood, rope and canvas, and weed and a
 * wet line where they float. A small program of its own, with one reading of the tile: these fill more of the screen in
 * the lane than she does, and under her own long one they cost twice what her side did. `aCraft`: along it, and how far
 * the face looks up. `off` sets two of a kind apart (m).
 */
export function craftAttribute(g: THREE.BufferGeometry, off = 0): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const a = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) a.set([p.getZ(i) + p.getX(i) + off, Math.abs(n.getY(i))], i * 2);
  g.setAttribute('aCraft', new THREE.BufferAttribute(a, 2));
  return g;
}

export function craftPaint(opts: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...opts });
  m.onBeforeCompile = (shader) => {
    patinaUniforms(shader);
    shader.vertexShader = 'attribute vec2 aCraft;\nvarying vec3 vCraft;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCraft = vec3( aCraft, position.y );');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n#ifndef TILE_DECLARED\n#define TILE_DECLARED\nuniform sampler2D uTile;\n#endif\nvarying vec3 vCraft;')
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec4 craftTile = texture2D(uTile, vec2(vCraft.x * 0.31, vCraft.z * 0.045 + vCraft.y * vCraft.x * 0.05));
        float craftSide = 1.0 - 0.7 * vCraft.y;
        diffuseColor.rgb *= 0.92 + 0.20 * craftTile.r - 0.34 * craftSide * max(craftTile.g - 0.5, 0.0);
        // Weed at the water and the wet over it, ragged by the tile.
        float craftWet = clamp((0.30 + 0.22 * craftTile.g - vCraft.z) * 5.0, 0.0, 1.0) * craftSide;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.034, 0.046, 0.013), 0.72 * craftWet);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor -= 0.5 * craftWet;');
  };
  m.customProgramCacheKey = () => 'craft-wear-v1';
  return m;
}
