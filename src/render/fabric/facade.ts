import * as THREE from 'three';
import { BUMP_GLSL } from '../bump';
import { BAY, STOREY, hash01 } from './streetFit';
import { BAYS_GLSL } from './bays';

/**
 * The town's buildings as Dartmouth and Kingswear looked in June 1967 (docs/1967/fabric.md): the finishes (painted
 * render, roughcast, bare rubble, slate-hanging, brick), the 1967 palette, and the facades drawn per fragment from
 * each wall's coordinates: sash windows with glazing bars, sills and reveals; doors with fanlights and steps;
 * shopfronts with stall risers, plate glass, a fascia with plain trade lettering and a rolled blind; quoins, string
 * courses, plinths and rusticated ground floors; gable ends with a chimney breast; weathering under sills and eaves.
 * One material for every building (src/render/dart.ts merges them into a few meshes); variation by a fixed hash of
 * each building, never Math.random.
 *
 * Attributes per vertex (set by src/render/dart.ts):
 *   aWall   (u along the wall's run m (src/render/fabric/bays.ts), height above the datum in storey units·2.8, wall top
 *            likewise, style + seed/100)
 *   aGround (ground the wall faces rel. datum, its slope along the wall, door bits: bit bay + 1)
 *   aFace   (finish, flags, the run's length m, trade: 0 none, else the fascia's word + 1)
 * The windows are set out on whole bays fitted to each run (bays.ts): no window is cut by a corner.
 * Roofs and other faces carry zeros in all three.
 */

/** Wall finishes (aFace.x). */
export const FINISH = { paint: 0, roughcast: 1, rubble: 2, slate: 3, brick: 4, stucco: 5, slateAbove: 6 } as const;
/** Facade flags (bits of aFace.y). */
export const FLAG = { quoins: 1, strings: 2, rustic: 4, plinth: 8, gable: 16, street: 32, sixPane: 64, darkJoinery: 128, sooty: 256 } as const;

/** Plain trade lettering for fascias (rule 3: no brand, no person's name). */
export const TRADES = [
  'BAKER', 'BUTCHER', 'GROCER', 'CHEMIST', 'IRONMONGER', 'DRAPER', 'NEWSAGENT', 'FISH AND CHIPS',
  'TEA ROOMS', 'ANTIQUES', 'CHANDLER', 'OUTFITTER', 'HAIRDRESSER', 'TOBACCONIST', 'WOOL SHOP', 'CAFE',
] as const;

/**
 * The shopping streets of 1967 (the research report's DHRG directory: Duke Street, Foss Street, Fairfax Place, the
 * Quay, Lower Street, Smith and Higher Streets, the foot of Victoria Road; Kingswear's Fore Street and the Square):
 * rough boxes round them (E).
 */
export function inShopStreets(e: number, n: number): boolean {
  return (e >= -440 && e <= -290 && n >= 180 && n <= 470) || (e >= 20 && e <= 180 && n >= -90 && n <= 40);
}

/** sRGB hex to linear RGB scaled to a painted wall's albedo (the sun, sky and environment light would drive it white). */
const lin = (hex: number, k = 1): [number, number, number] => {
  const c = new THREE.Color().setHex(hex, THREE.SRGBColorSpace);
  return [c.r * k, c.g * k, c.b * k];
};
const ALBEDO = 0.74;

/**
 * Wall colours of 1967 with their shares (docs/1967/fabric.md, "Walls"): mostly off-white, cream and grey render,
 * weathered; bare grey-brown rubble; a few pale washes; very little strong paint.
 */
const WALLS: { hex: number; w: number; finish: number }[] = [
  { hex: 0xe6e1d3, w: 9, finish: FINISH.paint },
  { hex: 0xddd6c4, w: 9, finish: FINISH.paint },
  { hex: 0xd9d3c6, w: 8, finish: FINISH.paint },
  { hex: 0xe2ddd0, w: 6, finish: FINISH.stucco },
  { hex: 0xe3d6b4, w: 6, finish: FINISH.paint },
  { hex: 0xd8c79f, w: 5, finish: FINISH.paint },
  { hex: 0xdccfae, w: 4, finish: FINISH.stucco },
  { hex: 0xc4c1b8, w: 6, finish: FINISH.roughcast },
  { hex: 0xb4b1a8, w: 5, finish: FINISH.roughcast },
  { hex: 0xbdb9ae, w: 4, finish: FINISH.paint },
  { hex: 0x8c857a, w: 6, finish: FINISH.rubble },
  { hex: 0x7d776d, w: 5, finish: FINISH.rubble },
  { hex: 0x958a76, w: 4, finish: FINISH.rubble },
  { hex: 0xd9c2b8, w: 3, finish: FINISH.paint },
  { hex: 0xc9cfbb, w: 3, finish: FINISH.paint },
  { hex: 0xc3cbcf, w: 3, finish: FINISH.paint },
  { hex: 0xd9c38e, w: 3, finish: FINISH.paint },
  { hex: 0x8e4a3c, w: 2, finish: FINISH.brick },
  { hex: 0xdcd6c8, w: 5, finish: FINISH.slateAbove },
];
const WALL_SUM = WALLS.reduce((a, x) => a + x.w, 0);

/** Roofs: weathered blue-grey slate, a few plain clay tiles (docs/1967/fabric.md, "Roofs"). */
// Read under a blue sky, a bluish slate turns navy: kept near neutral, a little warm (the old palette's lesson).
const ROOFS = [0x4c4b48, 0x55534f, 0x4a4a49, 0x5c5a55, 0x474645, 0x52514d, 0x5a5955, 0x4e4d4b];
const TILE = 0x8a5040;

/** The rubble and slate the finishes are drawn in (linear, albedo scaled): exposed side walls take these. */
export const STONE = lin(0x847d72, ALBEDO);
export const SLATE_WALL = lin(0x4b4f55, ALBEDO);

export interface FacadeChoice {
  /** Linear RGB, scaled to a wall's albedo. */
  wall: [number, number, number];
  roof: [number, number, number];
  finish: number;
  /** FLAG bits for the whole building (the street and gable bits are added per wall). */
  flags: number;
  /** What an exposed party wall or a plain side wall is finished in: its colour and finish. */
  side: { wall: [number, number, number]; finish: number };
}

/** The facade of an ordinary town building, by a fixed hash of its index. */
export function facadeFor(idx: number, o: { storeys: number; shop: boolean; garage: boolean }): FacadeChoice {
  const h = (k: number) => hash01(idx, k);
  let pick = h(1) * WALL_SUM;
  let w = WALLS[0]!;
  for (const x of WALLS) {
    pick -= x.w;
    if (pick < 0) {
      w = x;
      break;
    }
  }
  let finish = w.finish;
  // Slate above a ground floor needs two storeys; never a shop's or a garage's front.
  if (finish === FINISH.slateAbove && (o.storeys < 2 || o.shop || o.garage)) finish = FINISH.paint;
  const wall = finish === FINISH.slateAbove ? lin(w.hex, ALBEDO) : lin(w.hex, ALBEDO);
  const roof = lin(h(2) < 0.025 ? TILE : ROOFS[Math.floor(h(3) * ROOFS.length)]!);
  let flags = 0;
  if (finish === FINISH.stucco) flags |= (h(4) < 0.7 ? FLAG.quoins : 0) | (h(5) < 0.6 ? FLAG.strings : 0) | (h(6) < 0.5 ? FLAG.rustic : 0);
  else if (finish === FINISH.paint && h(4) < 0.18) flags |= FLAG.quoins;
  if (finish !== FINISH.rubble && finish !== FINISH.brick && h(7) < 0.75) flags |= FLAG.plinth;
  if (h(8) < 0.35) flags |= FLAG.sixPane;
  if (h(9) < 0.18) flags |= FLAG.darkJoinery;
  if (h(10) < 0.5) flags |= FLAG.sooty;
  // Side and back walls: the same render on most; bare rubble or slate-hanging on others (exposed gables, E).
  const s = h(11);
  const side = s < 0.55 || finish === FINISH.rubble || finish === FINISH.brick ? { wall, finish: finish === FINISH.slateAbove || finish === FINISH.stucco ? FINISH.paint : finish } : s < 0.8 ? { wall: STONE, finish: FINISH.rubble } : { wall: SLATE_WALL, finish: FINISH.slate };
  return { wall, roof, finish, flags, side };
}

/**
 * Gull Britannia: a house of a terrace that is drawn from one outline (terrace.ts). A terrace was built at one time,
 * so its houses share the terrace's walling, roof and dressings (the outline's own number); only a painted front's
 * colour is the house's own, taken from the paints of that finish. Without this a slate terrace had one roof of red
 * tile in it and one front of brick (lead, 4 Dec 2026).
 */
export function terraceFacadeFor(parent: number, own: number, o: { storeys: number; shop: boolean; garage: boolean }): FacadeChoice {
  const base = facadeFor(parent, o);
  if (own === parent || base.finish === FINISH.rubble || base.finish === FINISH.brick) return base;
  const paints = WALLS.filter((x) => x.finish === base.finish);
  if (paints.length < 2) return base;
  let pick = hash01(own, 1) * paints.reduce((a, x) => a + x.w, 0);
  let w = paints[0]!;
  for (const x of paints) {
    pick -= x.w;
    if (pick < 0) {
      w = x;
      break;
    }
  }
  const wall = lin(w.hex, ALBEDO);
  return { ...base, wall, side: base.side.wall === base.wall ? { ...base.side, wall } : base.side };
}

/** The fascia lettering: one word per row, white on transparent, rows of 64 px in a 1024 px texture. */
function tradeAtlas(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, 1024, 1024);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  TRADES.forEach((t, i) => {
    let size = 46;
    g.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
    while (g.measureText(t).width > 980 && size > 20) g.font = `bold ${--size}px Georgia, 'Times New Roman', serif`;
    // Spaced capitals, as a signwriter's.
    g.fillText(t.split('').join(String.fromCharCode(8202)), 512, i * 64 + 34);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  return tex;
}

const S = STOREY.toFixed(2);
const B = BAY.toFixed(2);

/** The buildings' material (one for all; `uNight` 0 by day … 1 at night lights some windows). */
export function facadeMaterial(uniforms: { uNight: { value: number } }, low = false): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, envMapIntensity: 0.35 });
  // On a software renderer (detail 'low') the smaller ornaments are left out (quoins, string courses, rustication,
  // a gable's chimney breast, glazing bars of six-pane sashes, soot streaks, door panels): a shorter program to
  // compile at load and less to draw each frame.
  if (low) mat.defines = { ...(mat.defines ?? {}), FAB_LOW: '' };
  const atlas = tradeAtlas();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = uniforms.uNight;
    shader.uniforms.uTrade = { value: atlas };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aWall;\nattribute vec3 aGround;\nattribute vec4 aFace;\nvarying vec4 vWall;\nvarying vec3 vGround;\nvarying vec4 vFace;\nvarying vec3 vBWorld;\nvarying vec3 vBNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = aWall;\nvGround = aGround;\nvFace = aFace;\nvBWorld = transformed;\nvBNormal = objectNormal;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uNight;
        uniform sampler2D uTrade;
        varying vec4 vWall;
        varying vec3 vGround;
        varying vec4 vFace;
        varying vec3 vBWorld;
        varying vec3 vBNormal;
        float bHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        // 1 inside [a, b], 0 outside, its edges smoothed over the pixel's footprint w (in the same units as x).
        float aaBox(float x, float a, float b, float w) { return clamp(min(x - a, b - x) / w + 0.5, 0.0, 1.0); }
        float bNoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(bHash(i), bHash(i + vec2(1.0, 0.0)), u.x), mix(bHash(i + vec2(0.0, 1.0)), bHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        bool hasBit(float flags, float bit) { return mod(floor((flags + 0.5) / bit), 2.0) > 0.5; }
        // Joints of a coursed pattern: x along, y up, course height h, unit length l, the courses offset by half.
        // Returns (joint 0..1, cell id x, cell id y) with joints fading to their share when smaller than a pixel.
        vec3 courses(vec2 p, float l, float h, float jw) {
          float row = floor(p.y / h);
          float x = p.x / l + 0.5 * mod(row, 2.0);
          vec2 f = vec2(fract(x), fract(p.y / h));
          vec2 fw = max(fwidth(vec2(x, p.y / h)), vec2(1e-4));
          float jx = 1.0 - aaBox(f.x, jw * h / l, 1.0, fw.x);
          float jy = 1.0 - aaBox(f.y, jw, 1.0, fw.y);
          float far = smoothstep(0.15, 0.45, max(fw.x, fw.y));
          float j = mix(max(jx, jy), jw * (1.0 + h / l), far);
          return vec3(j, floor(x), row);
        }
        // Gull Britannia: (surfaces) a roof's own frame from its flat normal: x along the courses (m, level, across the
        // fall), y up the slope (m), z the slope's length per metre of height. Slates lie square to the ridge, whatever
        // way the roof faces (they were laid on the world's diagonal).
        vec3 roofFrame() {
          vec3 rn = normalize(vBNormal);
          float sinT = length(rn.xz);
          vec2 dd = sinT > 0.05 ? rn.xz / sinT : vec2(0.0, 1.0);
          float k = 1.0 / max(sinT, 0.3);
          return vec3(dot(vBWorld.xz, vec2(-dd.y, dd.x)), vBWorld.y * k, k);
        }
        // How much of a pattern of period 1 in u survives the pixel's footprint: 1 near, 0 once a cell is under ~2 px.
        float keep(float u) { return 1.0 - smoothstep(0.25, 0.55, fwidth(u)); }
        ${BUMP_GLSL}
        ${BAYS_GLSL}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          // One bump for every surface (one tilt in the program, not four: the compile time on a software renderer
          // grows with each copy). Slates: each course's lower edge proud of the next, joints staggered. Rubble:
          // each stone proud of its mortar. Roughcast: a coarse grain. Render: a little unevenness.
          float bumpH = 0.0;
          vec3 bumpK = vec3(0.0, 15.0, 140.0);
          if (vWall.w <= 0.0 && vWall.z <= 0.0 && vBNormal.y > 0.25) {
            // Gull Britannia: (surfaces) each course's tail proud of the next, on the roof's own frame (roofFrame).
            vec3 rf = roofFrame();
            float rowF = rf.y / 0.25;
            // Band-limited like the colour: the sawtooth's edges beat with the pixels (moire) once a course is a few
            // pixels deep, so the relief fades to flat before that.
            float colB = rf.x / 0.3 + 0.5 * mod(floor(rowF), 2.0);
            // Gull Britannia (agent landmarks2): a flat roof (felt, lead, asphalt) has no courses, so no relief: on a flat
            // roof rowF does not change, so nothing faded the 0.1 m grain along x, and it crawled orange and black in the
            // sun at range (the review of 10 Dec 2026, S-4: Sandquay's hotel wing, the Higher Ferry's shelter).
            float kRb = (1.0 - smoothstep(0.12, 0.3, fwidth(rowF))) * smoothstep(0.995, 0.97, normalize(vBNormal).y);
            float kCb = 1.0 - smoothstep(0.12, 0.3, fwidth(colB));
            bumpH = mix(0.5, fract(rowF), kRb) * 0.7 + 0.25 * mix(0.1, step(0.9, fract(colB)), kRb * kCb) + 0.15 * bNoise(vec2(rf.x, rf.y) * 9.0) * kRb;
            bumpK = vec3(1.0, 25.0, 220.0);
          } else if (vWall.z > 0.0) {
            float fin = vWall.y < -2.0 * ${S} ? 2.0 : floor(vFace.x + 0.5); // Gull Britannia: the retaining wall under a house (below)
            bool rub = fin > 1.5 && fin < 2.5;
            bool rough = fin > 0.5 && fin < 1.5;
            vec2 bf = rub ? vec2(2.6, 11.0) : rough ? vec2(19.0, 41.0) : vec2(7.0, 23.0);
            bumpH = bNoise(vWall.xy * bf.x) * 0.7 + bNoise(vWall.xy * bf.y) * 0.35;
            bumpK = rub ? vec3(1.2, 15.0, 120.0) : rough ? vec3(0.9, 10.0, 90.0) : vec3(0.5, 15.0, 140.0);
          }
          vec2 bumpD = vec2(dFdx(bumpH), dFdy(bumpH));
          float bumpS = bumpK.x * bumpFade(bumpK.y, bumpK.z);
          if (bumpS > 0.0) normal = bumpTilt(-vViewPosition, normal, bumpD * bumpS, faceDirection);
        }
`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float winLit = 0.0;
        if (vWall.z > 0.0) {
          float fin = floor(vFace.x + 0.5);
          float flags = floor(vFace.y + 0.5);
          float wallLen = vFace.z;
          float wstyle = floor(vWall.w);
          // Quantised: a hash of an interpolated value would differ pixel to pixel.
          float seed = floor(fract(vWall.w) * 100.0 + 0.5);
          float storeyY = vWall.y;
          // Gull Britannia: more than two floors below the ground floor, a wall is no longer the house but what it
          // stands on: a retaining wall of local rubble with no windows. On a steep street a house's wall is carried
          // down to the lowest ground round it (streetFit.ts); with windows all the way down, a house above Crowthers
          // Hill read as a seven-storey block.
          bool underWall = storeyY < -2.0 * ${S};
          if (underWall) {
            fin = 2.0;
            diffuseColor.rgb = vec3(0.152, 0.136, 0.113) * (0.9 + 0.2 * fract(seed * 0.13));
          }
          float cv = storeyY / ${S};
          float storey = floor(cv);
          float fv = fract(cv);
          float wv = max(fwidth(cv), 1e-4);
          float wy = max(fwidth(storeyY), 1e-4);
          float wx = max(fwidth(vWall.x), 1e-4);
          float farY = smoothstep(0.03, 0.09, wy);
          // ---------------------------------------------------------------- the wall's finish
          vec3 base = diffuseColor.rgb;
          if (fin > 1.5 && fin < 2.5) {
            // Local shale rubble: thin stones, about 0.34 by 0.14 m, laid roughly to courses, close in tone, in a
            // lighter lime mortar. (At 0.45 by 0.24 m with a wide range of tones it read as toy blocks from the air.)
            // Irregular: each course its own stone length, the joints wavering.
            float rowK = floor(storeyY / 0.14);
            float stretch = 0.6 + 0.8 * bHash(vec2(rowK, seed + 3.0));
            vec2 rp = vec2(vWall.x * stretch + 0.3 * bNoise(vec2(storeyY * 6.0, vWall.x * 0.5)), storeyY + 0.04 * bNoise(vec2(vWall.x * 3.0, 7.0)));
            vec3 c = courses(rp, 0.34, 0.14, 0.12);
            // Gull Britannia: (surfaces) each stone's tone fades to the mean once a stone is under a couple of pixels.
            float tone = mix(0.5, bHash(c.yz + seed), keep(storeyY / 0.14) * keep(rp.x / 0.34));
            // Broad weathering over several stones carries more of the variation than any one stone does.
            float broad = bNoise(vec2(vWall.x, storeyY) * 0.7 + seed);
            vec3 stone = base * (0.9 + 0.12 * tone + 0.1 * (broad - 0.5)) * mix(vec3(1.0), vec3(1.04, 1.0, 0.94), step(0.8, bHash(c.zy)));
            diffuseColor.rgb = mix(stone, base * 1.14, c.x * 0.45);
          } else if (fin > 2.5 && fin < 3.5 || (fin > 5.5 && storeyY > ${S} - 0.05)) {
            // Slate-hanging: courses of 0.2 m, slates 0.3 m wide, staggered; grey with a few purple slates.
            // The course lines (each slate's lower edge casting a thin shadow) carry it; the side joints are faint.
            vec3 c = courses(vec2(vWall.x, storeyY), 0.24, 0.13, 0.03);
            float t = mix(0.5, bHash(c.yz + 7.0), keep(storeyY / 0.13) * keep(vWall.x / 0.24));
            vec3 sl = vec3(0.068, 0.067, 0.066) * (0.92 + 0.14 * t);
            sl = mix(sl, vec3(0.072, 0.064, 0.07), step(0.88, bHash(c.zy + 3.0)));
            float edge = smoothstep(0.0, 0.2, fract(storeyY / 0.13));
            diffuseColor.rgb = sl * mix(0.72 + 0.28 * edge, 0.9, farY) * (1.0 - 0.06 * c.x);
          } else if (fin > 3.5 && fin < 4.5) {
            // Flemish bond brick, 0.225 by 0.075 m with lighter joints.
            vec3 c = courses(vec2(vWall.x, storeyY), 0.225, 0.075, 0.13);
            diffuseColor.rgb = mix(base * (0.85 + 0.3 * mix(0.5, bHash(c.yz), keep(storeyY / 0.075) * keep(vWall.x / 0.225))), vec3(0.42, 0.4, 0.36), c.x * 0.6);
          } else if (fin > 0.5 && fin < 1.5) {
            // Roughcast: speckled. Gull Britannia: (surfaces) faded to its mean by the pixel's footprint, not by range
            // (the 33 mm speckle crawled from 10 m; at night it read as tan dots under the lamps).
            vec2 rc = vec2(vWall.x, storeyY) * 30.0;
            float rk = keep(rc.x) * keep(rc.y);
            diffuseColor.rgb = base * (0.92 + 0.16 * mix(0.5, bHash(floor(rc)), rk));
          } else {
            // Painted render and stucco: brush and patch variation.
            diffuseColor.rgb = base * (0.95 + 0.08 * bNoise(vec2(vWall.x, storeyY) * 1.3));
          }
          // Gull Britannia: (facades) u runs from 0 at the start of the wall's run (a straight front) to its length.
          float uMid = vWall.x - wallLen * 0.5;
#ifndef FAB_LOW
          // Stucco: ground floor blocked out as ashlar (rustic), string courses at each floor, quoins at the corners.
          if (hasBit(flags, ${FLAG.rustic.toFixed(1)}) && storeyY > 0.0 && storeyY < ${S}) {
            vec3 c = courses(vec2(vWall.x, storeyY), 1.2, 0.35, 0.05);
            diffuseColor.rgb *= 1.0 - 0.3 * c.x;
          }
          if (hasBit(flags, ${FLAG.strings.toFixed(1)}) && storey > 0.5) {
            float band = aaBox(fv, -0.01, 0.045, wv) + aaBox(fv, 0.955, 1.01, wv);
            diffuseColor.rgb = mix(diffuseColor.rgb, base * 1.12, clamp(band, 0.0, 1.0) * step(storeyY, vWall.z - 0.3));
          }
          if (hasBit(flags, ${FLAG.quoins.toFixed(1)}) && wallLen > 2.0) {
            float uS = vWall.x;
            float dEnd = min(uS, wallLen - uS);
            float course = floor(storeyY / 0.32);
            float w = mod(course, 2.0) < 0.5 ? 0.55 : 0.32;
            float q = aaBox(dEnd, -1.0, w, wx) * (1.0 - smoothstep(0.88, 1.0, fract(storeyY / 0.32)) * (1.0 - farY));
            diffuseColor.rgb = mix(diffuseColor.rgb, base * vec3(1.1, 1.09, 1.05), q * step(-0.2, storeyY));
          }
          // Gable end: a chimney breast up the middle (a shallow pier catching the light differently).
          if (hasBit(flags, ${FLAG.gable.toFixed(1)}) && wallLen > 3.0) {
            float breast = aaBox(uMid, -0.6, 0.6, wx);
            float edgeL = aaBox(uMid, -0.66, -0.56, wx) + aaBox(uMid, 0.56, 0.66, wx);
            diffuseColor.rgb *= (1.0 + 0.05 * breast) * (1.0 - 0.12 * edgeL * (1.0 - farY));
          }
#endif

          // ---------------------------------------------------------------- openings
          // Gull Britannia: (facades) whole bays fitted to the run (src/render/fabric/bays.ts), each a little wider or
          // narrower than ${B} m; the openings keep their widths in metres (kB scales a 3 m bay's fractions to this one).
          float nB = bayCount(wallLen);
          float bw = wallLen / max(nB, 1.0);
          float kB = ${B} / bw;
          float cu = vWall.x / bw;
          float bay = floor(cu);
          float fu = fract(cu);
          float wu = max(fwidth(cu), 1e-4);
          float inRun = step(0.0, bay) * step(bay, nB - 0.5);
          float far = smoothstep(0.1, 0.3, max(wu, wv));
          bool shopStyle = (wstyle > 5.5 && wstyle < 6.5) || (wstyle > 7.5 && wstyle < 8.5) || wstyle > 8.5;
          bool navy = wstyle > 7.5 && wstyle < 8.5;
          bool timbered = wstyle > 8.5;
          vec3 timberCol = wstyle > 9.5 ? vec3(0.93, 0.92, 0.9) : vec3(0.07, 0.07, 0.08);
          bool shopFloor = shopStyle && abs(storey) < 0.5;
          float st = wstyle;
          if (wstyle > 6.5 || (wstyle > 5.5 && wstyle < 6.5)) st = 1.0;
          bool gableWall = hasBit(flags, ${FLAG.gable.toFixed(1)});
          vec3 frameCol = hasBit(flags, ${FLAG.darkJoinery.toFixed(1)}) ? vec3(0.06, 0.1, 0.07) : vec3(0.86, 0.86, 0.83);
          float inWin = 0.0;
          float glass = 0.0;
          float frame = 0.0;
          float sillBand = 0.0;
          float door = 0.0;
          float steps = 0.0;
          float doorStorey = 0.0;
          vec4 r = vec4(0.32, 0.68, 0.17, 0.85);
          if (vWall.w > 0.5) {
            // Sash windows: about 1.1 m by 1.9 m, narrower on some houses, shorter on the top floor.
            float hw = 0.165 + 0.035 * fract(seed * 0.37);
            r = vec4(0.5 - hw, 0.5 + hw, 0.17, 0.85);
            bool top = (storey + 1.0) * ${S} > vWall.z - 0.6;
            if (top && storey > 0.5) r.w = 0.72;
            float fw = 0.04;
            if (st > 1.5 && st < 2.5) { r = vec4(0.4, 0.6, 0.12, 0.92); fw = 0.025; }
            else if (st > 2.5 && st < 3.5) { r = vec4(0.47, 0.53, 0.35, 0.72); fw = 0.0; }
            else if (st > 3.5 && st < 4.5) { r = vec4(0.3, 0.7, 0.3, 0.8); fw = 0.03; }
            else if (st > 4.5 && st < 5.5) { r = vec4(0.06, 0.94, 0.12, 0.92); fw = 0.015; }
            // A gable end: a small window in a bay of some floors, clear of the chimney breast up its middle.
            if (gableWall && st < 1.5) r = vec4(0.39, 0.61, 0.3, 0.72);
            r.xy = clamp(0.5 + (r.xy - 0.5) * kB, 0.32 / bw, 1.0 - 0.32 / bw);
            float fwU = fw * kB;
            float gableOk = gableWall ? step(0.6 + 0.5 * (r.y - r.x) * bw + 0.15, abs((bay + 0.5) * bw - wallLen * 0.5)) * step(0.45, fract(seed * 0.61 + storey * 0.3)) : 1.0;
            if (shopFloor) { r = vec4(0.03, 0.97, 0.2, 0.7); fw = 0.02; fwU = fw; }
            // Whole windows only: the sill clear of the ground at both the window's edges, the head under the eaves.
            float sill = (storey + r.z) * ${S};
            float gL = vGround.x + vGround.y * ((bay + r.x) * bw - vWall.x);
            float gR = vGround.x + vGround.y * ((bay + r.y) * bw - vWall.x);
            float ok = inRun * (underWall ? 0.0 : 1.0) * gableOk * step(storeyY, vWall.z - 0.5) * step(max(gL, gR) + (shopFloor ? 0.0 : 0.4), sill) * step((storey + r.w) * ${S}, vWall.z - 0.25);
            float outerA = (r.y - r.x) * (r.w - r.z);
            float innerA = fw > 0.0 ? max(r.y - r.x - 2.0 * fwU, 0.0) * max(r.w - r.z - 2.8 * fw, 0.0) : outerA;
            float outerP = aaBox(fu, r.x, r.y, wu) * aaBox(fv, r.z, r.w, wv);
            float innerP = fw > 0.0 ? aaBox(fu, r.x + fwU, r.y - fwU, wu) * aaBox(fv, r.z + fw * 1.4, r.w - fw * 1.4, wv) : outerP;
            inWin = mix(outerP, outerA, far) * ok;
            glass = mix(innerP, innerA, far) * ok;
            if (st < 1.5 && !shopFloor) {
              // Sashes: the meeting rail and a glazing bar up the middle; on older houses six panes to a sash.
              float mu = (r.x + r.y) * 0.5;
              float mv = r.z + (r.w - r.z) * 0.52;
              float bars = max(aaBox(fu, mu - 0.008, mu + 0.008, wu), aaBox(fv, mv - 0.012, mv + 0.012, wv));
#ifndef FAB_LOW
              if (hasBit(flags, ${FLAG.sixPane.toFixed(1)})) {
                float third = (r.y - r.x) / 3.0;
                bars = max(bars, max(aaBox(fu, r.x + third - 0.006, r.x + third + 0.006, wu), aaBox(fu, r.y - third - 0.006, r.y - third + 0.006, wu)));
                bars = max(bars, max(aaBox(fv, r.z + (mv - r.z) * 0.5 - 0.007, r.z + (mv - r.z) * 0.5 + 0.007, wv), aaBox(fv, mv + (r.w - mv) * 0.5 - 0.007, mv + (r.w - mv) * 0.5 + 0.007, wv)));
              }
#endif

              glass *= 1.0 - mix(bars, 0.12, far);
              // A sill under the window, a little wider, and its shadow on the wall below.
              sillBand = aaBox(fu, r.x - 0.025, r.y + 0.025, wu) * aaBox(fv, r.z - 0.035, r.z, wv) * ok * (1.0 - far);
              float shadowBelow = aaBox(fu, r.x - 0.02, r.y + 0.02, wu) * aaBox(fv, r.z - 0.06, r.z - 0.035, wv) * ok * (1.0 - far);
              diffuseColor.rgb *= 1.0 - 0.35 * shadowBelow;
#ifndef FAB_LOW
              // Weathering: rain and soot streak the wall under each sill.
              if (hasBit(flags, ${FLAG.sooty.toFixed(1)}) && fin < 1.5) {
                float under = aaBox(fu, r.x + 0.02, r.y - 0.02, wu) * smoothstep(r.z - 0.5, r.z - 0.04, fv) * step(fv, r.z - 0.035);
                diffuseColor.rgb *= 1.0 - 0.1 * under * ok * (0.6 + 0.4 * bNoise(vec2(vWall.x * 9.0, 1.0)));
              }
#endif

            }
            float frameA = max(inWin - glass, 0.0);
            // Doors: the bays chosen on the CPU where the ground lets a door stand (a bit per bay in vGround.z), the
            // door from the ground floor's floor (the datum, y = 0) up, and stone steps from the ground up to it.
            // Gull Britannia: (facades) bit k of aGround.z is the run's bay k (src/render/fabric/bays.ts doorBaysOn).
            float gD = vGround.x + vGround.y * ((bay + 0.5) * bw - vWall.x);
            float doorBit = mod(floor((vGround.z + 0.5) / exp2(bay)), 2.0);
            float doorBay = (st < 1.5 || st > 3.5 && st < 4.5) ? step(0.5, doorBit) * inRun : 0.0;
            float doorH = 2.0;
            float dl = 0.5 - (shopFloor ? 0.12 : 0.14) * kB;
            float doorBox = aaBox(fu, dl, 1.0 - dl, wu) * aaBox(storeyY, 0.0, doorH, wy);
            door = doorBay * mix(doorBox, 0.2 * step(storeyY, doorH) * step(0.0, storeyY), far);
            steps = doorBay * aaBox(fu, dl - 0.03, 1.03 - dl, wu) * step(gD - 0.05, storeyY) * step(storeyY, 0.0);
            // The ground-floor window of a door's bay gives way to the door, its fanlight and its surround.
            doorStorey = doorBay * step(abs(storey), 0.5) * step(-0.3, storeyY);
            float fan = doorStorey * aaBox(fu, dl + 0.01, 0.99 - dl, wu) * aaBox(storeyY, doorH + 0.06, doorH + 0.38, wy);
            float surround = doorStorey * aaBox(fu, dl - 0.03, 1.03 - dl, wu) * aaBox(storeyY, 0.0, doorH + 0.44, wy);
            if (shopFloor) { fan = 0.0; surround = doorStorey * aaBox(fu, dl - 0.02, 1.02 - dl, wu) * aaBox(storeyY, 0.0, doorH + 0.05, wy); }
            inWin = mix(inWin * (1.0 - doorStorey), surround, doorStorey * (1.0 - far));
            glass = mix(glass * (1.0 - doorStorey), fan, doorStorey * (1.0 - far));
            frame = max(inWin - glass - door, 0.0);
            sillBand *= 1.0 - doorStorey;
          }
          // Slate-hanging above the ground floor, timbering, BRNC's bands, as before.
          if (timbered && storeyY > ${S} - 0.1) {
            float su = vWall.x / 0.9;
            float tu = fract(su);
            float swu = max(fwidth(su), 1e-4);
            float post = 1.0 - aaBox(tu, 0.08, 0.92, swu);
            float rails = (1.0 - aaBox(fv, 0.04, 0.96, wv)) + aaBox(fv, 0.12, 0.16, wv);
            float panel = floor(su);
            float d = mod(panel, 3.0) < 0.5 ? abs(tu - fv) : (mod(panel, 3.0) < 1.5 ? abs(tu - (1.0 - fv)) : 1.0);
            float brace = 1.0 - smoothstep(0.05, 0.05 + 2.0 * swu, d * 0.9);
            float timber = clamp(post + rails + brace, 0.0, 1.0);
            diffuseColor.rgb = mix(diffuseColor.rgb, timberCol, mix(timber, 0.32, max(far, smoothstep(0.08, 0.2, swu))));
          }
          vec3 stoneCol = vec3(0.62, 0.6, 0.55);
          if (st > 3.5 && st < 4.5) {
            float band = (1.0 - step(0.07, fv)) + step(vWall.z - 0.6, storeyY);
            diffuseColor.rgb = mix(diffuseColor.rgb, stoneCol, clamp(band, 0.0, 1.0) * step(0.5, storeyY));
          }
          // ---------------------------------------------------------------- the shopfront
          float trade = floor(vFace.w + 0.5);
          if (shopFloor && vWall.w > 0.5) {
            // Stall riser under the glass (painted dark or tiled), mullions every third of a bay, a transom, a
            // fascia with its cornice, a blind rolled in its box, pilasters at the ends.
            float riser = aaBox(storeyY, -0.5, 0.55, wy);
            float fascia = aaBox(storeyY, 2.08, 2.52, wy);
            float cornice = aaBox(storeyY, 2.52, 2.64, wy);
            float blindBox = aaBox(storeyY, 1.98, 2.08, wy);
            float mull = aaBox(fract(cu * 3.0), -0.04, 0.04, wu * 3.0) + aaBox(fract(cu * 3.0), 0.96, 1.04, wu * 3.0);
            float transom = aaBox(storeyY, 1.72, 1.77, wy);
            float sh1 = fract(seed * 0.173);
            vec3 board = sh1 < 0.3 ? vec3(0.04, 0.09, 0.06) : sh1 < 0.5 ? vec3(0.17, 0.04, 0.04) : sh1 < 0.7 ? vec3(0.04, 0.06, 0.13) : sh1 < 0.85 ? vec3(0.03, 0.03, 0.03) : vec3(0.62, 0.58, 0.48);
            if (navy) board = vec3(0.05, 0.08, 0.2);
            vec3 riserCol = fract(seed * 0.29) < 0.5 ? board * 1.1 : vec3(0.12, 0.13, 0.12);
            float glassShop = aaBox(storeyY, 0.6, 1.95, wy) * (1.0 - clamp(mull + transom, 0.0, 1.0) * (1.0 - far)) * (1.0 - doorStorey);
            float frameShop = aaBox(storeyY, 0.55, 2.0, wy) * (1.0 - doorStorey);
            vec3 shopFrame = mix(board * 1.4, vec3(0.8, 0.79, 0.74), step(0.6, fract(seed * 0.41)));
            diffuseColor.rgb = mix(diffuseColor.rgb, riserCol, riser * (1.0 - doorStorey));
            diffuseColor.rgb = mix(diffuseColor.rgb, shopFrame, frameShop);
            diffuseColor.rgb = mix(diffuseColor.rgb, board, fascia);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.78, 0.72), cornice);
            // The rolled blind: striped canvas in its box.
            float stripe = step(0.5, fract(vWall.x * 2.5));
            vec3 canvas = mix(vec3(0.55, 0.5, 0.38), mix(vec3(0.6, 0.15, 0.1), vec3(0.15, 0.3, 0.2), step(0.5, fract(seed * 0.53))), stripe * (1.0 - far));
            diffuseColor.rgb = mix(diffuseColor.rgb, canvas * 0.8, blindBox);
            // The lettering, centred on the wall, cream or gilt on a dark board, dark on a light one.
            if (trade > 0.5 && fascia > 0.01) {
              float textH = 0.36;
              float textW = textH * 16.0;
              float scale = min(1.0, wallLen * 0.85 / textW);
              vec2 tuv = vec2(uMid / (textW * scale) + 0.5, ((storeyY - 2.3) / (textH * scale)) + 0.5);
              if (tuv.x > 0.0 && tuv.x < 1.0 && tuv.y > 0.0 && tuv.y < 1.0) {
                float a = texture2D(uTrade, vec2(tuv.x, 1.0 - (trade - 1.0 + 1.0 - tuv.y) / 16.0)).r;
                vec3 ink = sh1 >= 0.85 ? vec3(0.05, 0.06, 0.05) : (fract(seed * 0.71) < 0.5 ? vec3(0.78, 0.6, 0.25) : vec3(0.85, 0.83, 0.76));
                diffuseColor.rgb = mix(diffuseColor.rgb, ink, a * fascia);
              }
            }

            glass = max(glass, glassShop * (1.0 - door));
            frame = max(frame, 0.0) * (1.0 - frameShop);
            // The shop's glass is lit later in the evening.
          }
          // ---------------------------------------------------------------- plinth, eaves, colours of the openings
          if (hasBit(flags, ${FLAG.plinth.toFixed(1)})) {
            float pl = step(storeyY, vGround.x + 0.42) * (1.0 - doorStorey * step(0.0, storeyY));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.09, 0.09), pl * 0.85);
          }
          // Under the eaves the wall is in the roof's shade; along the top a board (white on most, dark on the rest).
          float underEaves = vWall.z - storeyY;
          if (fin < 1.5 || fin > 4.5) {
            diffuseColor.rgb *= 1.0 - 0.18 * (1.0 - smoothstep(0.25, 0.9, underEaves));
            float board = smoothstep(0.24 + wy, 0.24 - wy, underEaves) * step(-0.5, underEaves);
            diffuseColor.rgb = mix(diffuseColor.rgb, fract(seed * 0.051) < 0.6 ? vec3(0.8, 0.8, 0.77) : vec3(0.07, 0.07, 0.08), board * (gableWall ? 0.0 : 1.0));
          }
          // Soot and weather: a little darker towards the top (smoke) and the foot (splash), and in broad patches.
          if (hasBit(flags, ${FLAG.sooty.toFixed(1)})) diffuseColor.rgb *= 1.0 - 0.1 * smoothstep(1.6, 0.2, underEaves);
          diffuseColor.rgb *= 0.9 + 0.12 * bNoise(vec2(vWall.x * 0.35, storeyY * 0.25) + seed);
          diffuseColor.rgb *= 0.74 + 0.26 * smoothstep(vGround.x - 0.1, vGround.x + 1.4, storeyY);
          float doorHash = fract(sin(dot(vec2(bay + seed * 3.1, seed), vec2(41.3, 289.1))) * 43758.5453);
          vec3 doorCol = doorHash < 0.3 ? vec3(0.03, 0.08, 0.05) : doorHash < 0.5 ? vec3(0.02, 0.02, 0.02) : doorHash < 0.65 ? vec3(0.12, 0.03, 0.03) : doorHash < 0.8 ? vec3(0.03, 0.05, 0.12) : doorHash < 0.9 ? vec3(0.13, 0.08, 0.04) : vec3(0.55, 0.52, 0.46);
#ifndef FAB_LOW
          // Panels: two tall over two short, as moulded lines.
          float panel = aaBox(fu, 0.5 - 0.1 * kB, 0.5 - 0.02 * kB, wu) + aaBox(fu, 0.5 + 0.02 * kB, 0.5 + 0.1 * kB, wu);
          panel *= aaBox(storeyY, 0.15, 0.85, wy) + aaBox(storeyY, 1.0, 1.85, wy);
          doorCol *= 1.0 - 0.25 * clamp(panel, 0.0, 1.0) * (1.0 - far);
#endif

          // The glass: dark rooms behind it and the sky in it, more of the sky at a glancing view (Fresnel) and in
          // the upper panes; set back in the wall, so the reveal shades its top.
          vec3 viewDir = normalize(cameraPosition - vBWorld);
          float cosv = abs(dot(viewDir, normalize(vBNormal)));
          float fres = 0.04 + 0.96 * pow(1.0 - cosv, 5.0);
          vec3 skyIn = mix(vec3(0.3, 0.37, 0.45), vec3(0.55, 0.63, 0.72), clamp((fv - r.z) / max(r.w - r.z, 0.01), 0.0, 1.0));
          vec3 glassCol = mix(vec3(0.03, 0.035, 0.042), skyIn * 0.85, 0.1 + 0.6 * fres);
          // Net curtains in many 1960s windows: a pale lower half.
          float nets = step(0.4, fract(seed * 0.83 + bay * 0.37 + storey * 0.21)) * (1.0 - step(0.5, float(shopFloor)));
          glassCol = mix(glassCol, vec3(0.42, 0.42, 0.4), nets * 0.55 * step(fv, r.z + (r.w - r.z) * 0.5) * (1.0 - far * 0.5));
          glassCol *= 1.0 - 0.35 * aaBox(fv, r.w - 0.1, r.w - 0.056, wv) * (1.0 - far);
          diffuseColor.rgb = mix(diffuseColor.rgb, doorCol, door);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.41, 0.38) * (0.8 + 0.2 * step(0.2, fract(storeyY / 0.17))), steps * (1.0 - far));
          // Navy surrounds about the Royal Castle Hotel's upper windows.
          if (navy && !shopFloor) {
            float sur = aaBox(fu, r.x - 0.05, r.y + 0.05, wu) * aaBox(fv, r.z - 0.055, r.w + 0.055, wv);
            float surA = (r.y - r.x + 0.1) * (r.w - r.z + 0.11);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.08, 0.2), max(mix(sur, surA, far) - inWin, 0.0));
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, frameCol * 0.95, sillBand);
          diffuseColor.rgb = mix(diffuseColor.rgb, frameCol, frame);
          diffuseColor.rgb = mix(diffuseColor.rgb, glassCol, glass);
          winLit = glass * step(shopFloor ? 0.2 : 0.6, fract(sin(dot(vec2(bay + seed, storey + seed * 1.7), vec2(12.9898, 78.233))) * 43758.5453));
        } else if (vBNormal.y > 0.25) {
          // Gull Britannia: (surfaces) slate, on the roof's own frame: courses of 0.25 m up the slope, slates 0.3 m
          // wide, staggered; each slate its own tone and the odd one replaced. Every pattern fades to its own mean as
          // it nears the pixel's size (no crawl, no change of tone with range). Weathering, low in contrast: lichen
          // in drifts along the courses, more towards the eaves; damp under the ridge; streaks down the fall.
          vec3 rf = roofFrame();
          float rowF = rf.y / 0.25;
          float row = floor(rowF);
          float colF = rf.x / 0.3 + 0.5 * mod(row, 2.0);
          float fwR = max(fwidth(rowF), 1e-4);
          float fwC = max(fwidth(colF), 1e-4);
          // A flat roof (lead or felt) has no courses.
          float pitched = smoothstep(0.995, 0.97, normalize(vBNormal).y);
          float kR = (1.0 - smoothstep(0.15, 0.35, fwR)) * pitched;
          float kC = (1.0 - smoothstep(0.15, 0.35, fwC)) * pitched;
          float kS = kR * kC;
          // The shadow under each course's tail (a tenth of the course) and the joints between slates (a twentieth).
          float tail = mix(0.1, 1.0 - aaBox(fract(rowF), 0.0, 0.9, fwR), kR);
          float joint = mix(0.05, 1.0 - aaBox(fract(colF), 0.025, 0.975, fwC), kS);
          float slate = bHash(vec2(floor(colF), row));
          float swap = step(0.985, bHash(vec2(floor(colF), row) + 17.0));
          float shade = (1.0 - 0.3 * tail) * (1.0 - 0.22 * joint) * (1.0 + (0.09 * (slate - 0.5) - 0.1 * (swap - 0.015)) * kS);
          diffuseColor.rgb *= shade / 0.958;
          vec3 slateCol = diffuseColor.rgb;
          // A replaced slate: bluer and cleaner than its neighbours.
          diffuseColor.rgb = mix(diffuseColor.rgb, slateCol * vec3(0.86, 0.92, 1.04), swap * kS);
          // Height below the ridge, along the slope (m); vGround.z marks a roof that carries its ridge and eaves.
          float fromRidge = vGround.z > 0.5 ? (vGround.x - vBWorld.y) * rf.z : 4.0;
          float toEaves = vGround.z > 0.5 ? (vBWorld.y - vGround.y) * rf.z : 4.0;
          float drift = bNoise(vec2(rf.x * 0.35, rf.y * 1.4) + 3.0) * 0.7 + bNoise(vec2(rf.x * 1.1, rf.y * 4.0) + 9.0) * 0.3 * keep(rf.y * 4.0);
          float lichen = smoothstep(0.6, 0.82, drift + 0.12 * (1.0 - smoothstep(0.5, 3.0, toEaves)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.155, 0.1), lichen * 0.32);
          float damp = (1.0 - smoothstep(0.15, 1.1, fromRidge)) * (0.6 + 0.4 * bNoise(vec2(rf.x * 0.8, 1.0)));
          diffuseColor.rgb *= 1.0 - 0.18 * damp;
#ifndef FAB_LOW
          float streak = smoothstep(0.55, 0.85, bNoise(vec2(rf.x * 1.7, rf.y * 0.15) + 5.0)) * keep(rf.x * 1.7);
          diffuseColor.rgb *= 1.0 - 0.08 * streak * smoothstep(0.3, 1.5, fromRidge);
#endif
          diffuseColor.rgb *= 0.93 + 0.1 * bNoise(vBWorld.xz * 0.15);
        }`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.72, 0.38) * 1.6 * winLit * uNight;');
  };
  return mat;
}
