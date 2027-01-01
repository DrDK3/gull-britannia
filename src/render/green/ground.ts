import * as THREE from 'three';
import { CRICKET } from './grounds';
import { LAWN_EDGE_GLSL, LAWN_GLSL } from './lawns';
import { HILL_LINES } from '../layout67/plan';
import { DETAIL } from '../ground67/detail';

/**
 * What grows on the ground, painted into the terrain's shader after the satellite colours and the vendored
 * detail (src/render/dart.ts, terrainDetail): a one-line hook there calls `greenGround(shader)`.
 *
 *  - Lawns (the Royal Avenue Gardens, Coronation Park): close-mown, fresh green, mower stripes near to.
 *  - Vegetable plots behind the houses: red-brown Devon soil in rows of green.
 *  - Fields outside the towns, on gentle open ground (not wood, rock, roads or the foreshore): green fields as
 *    grazed pasture in patches, some of it in flower, pale straw ones as June hay lying in windrows, red-brown ones as ploughed Devon soil, and a
 *    shade along the picture's dark hedge lines, where townGreen.ts draws the hedgebanks themselves. The rows'
 *    directions are a hash (E). docs/1967/green.md.
 *
 * The mask (src/render/green/greenMask.ts) is set once it is built; until then nothing is painted.
 */
export const GREEN_UNIFORMS = {
  uGreen: { value: null as THREE.Texture | null },
  uGreenBox: { value: new THREE.Vector4(0, 0, 0, 0) },
  // Gull Britannia (agent grounds): the College's cricket field (centre e, n, boundary radius, the pitch's bearing).
  uCricket: { value: CRICKET.map((c) => new THREE.Vector4(c.e, c.n, c.r, (c.bearingDeg * Math.PI) / 180)) },
};

/** Set the mask (RGBA bytes, rows south to north) and where it lies (e0, n0, width, height in metres). */
export function setGreenMask(bytes: Uint8Array, nx: number, ny: number, box: THREE.Vector4): void {
  const t = new THREE.DataTexture(bytes, nx, ny, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  GREEN_UNIFORMS.uGreen.value?.dispose();
  GREEN_UNIFORMS.uGreen.value = t;
  GREEN_UNIFORMS.uGreenBox.value.copy(box);
}

/**
 * Gull Britannia (shade; Z-16): the floor of a wood is not black. Taking the terms away one at a time under the castle and
 * from the sea (tools/shade/mk.cjs, `terms`) named the ground's own albedo, not the shadow: with every shadow off it was
 * still 15, 50, 26 of 255. The terrain's colour is a quarter of the picture's (`color: 0x8a8a8a`, src/render/dart.ts: the
 * picture has the sun in it already), which is right for a field in the sun; a wood's floor is the picture's darkest
 * pixels, three or four parts in a hundred, and a quarter of that under the sky alone is a tenth of the boughs over it.
 *
 * So ground as dark as that gives back the sky's light as leaf litter does, in the sun and out of it (`inSun`,
 * decision D199). As first built it was given to shade alone and never past `shadeOfSun` of what the sun would add
 * there (uncapped, every tree's shadow was lighter than the sunlit floor beside it); that left the sunlit floor black.
 */
export const LITTER = {
  /** Leaf litter's light under the sky (linear), a dark brown-green. */
  albedo: [0.072, 0.064, 0.027] as const,
  /** All of it on ground as dark as `from` (lightness, on the picture's scale), none at `to`. */
  from: 0.045,
  to: 0.1,
  /** The most a shadow is given back, as a share of the sunlight it is without. */
  shadeOfSun: 0.75,
  /**
   * D199: `true` gives the litter to the sunlit floor of a wood as well, uncapped. That is what cures the black
   * (24, 28, 22 becomes 49, 53, 35 of 255 on the bank under the battery's wood, against 28, 32, 24 with `false`),
   * and it moves the colour of the darkest ground in the sun, which the brief ruled out. On by the lead's eye
   * (23 Dec 2026, the agent's recommendation): with `false` the castle's woods still stood on black ground.
   */
  inSun: true as boolean,
} as const;

/** How much litter shows (0 … 1) on ground of lightness `lum` (on the picture's scale): the shader's rule, for tests. */
export function litterShare(lum: number): number {
  const t = Math.min(1, Math.max(0, (lum - LITTER.from) / (LITTER.to - LITTER.from)));
  return 1 - t * t * (3 - 2 * t);
}

/**
 * The light the litter adds: `litter` under the sky, `sun` the sunlight the ground would have, `lit` the part it has.
 * With `inSun` (as drawn: LITTER.inSun) all of it wherever the ground is; without, in shade alone and capped.
 */
export function litterLight(litter: number, sun: number, lit: number, inSun: boolean = LITTER.inSun): number {
  if (inSun) return litter;
  return Math.min(litter, LITTER.shadeOfSun * sun) * (1 - Math.min(1, Math.max(0, lit)));
}

const LITTER_GLSL = /* glsl */ `
  #include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
  {
    // Gull Britannia (shade): leaf litter on shaded ground as dark as a wood's floor (LITTER, above).
    const vec3 LW3 = vec3(0.2126, 0.7152, 0.0722);
    float litL = dot(diffuseColor.rgb, LW3) / max(dot(diffuse, LW3), 1e-3);
    // On a steep bank's rock its ochre lichen takes it too: left out, the lichen came out as dark blots.
    litL /= 1.0 + 2.0 * rock;
    float litK = (1.0 - smoothstep(${LITTER.from.toFixed(4)}, ${LITTER.to.toFixed(4)}, litL)) * litOn;
    // The sunlight this ground would have with nothing in the way (light 0 is the sun on every preset), and its share.
    float litSun = dot(diffuseColor.rgb * directionalLights[0].color, LW3) * RECIPROCAL_PI * max(dot(normal, directionalLights[0].direction), 0.0);
    float litHas = clamp(dot(reflectedLight.directDiffuse, LW3) / max(litSun, 1e-6), 0.0, 1.0);
    vec3 litC = litK * (0.8 + 0.4 * tn) * (irradiance + iblIrradiance) * RECIPROCAL_PI * vec3(${LITTER.albedo.map((x) => x.toFixed(4)).join(', ')});
    ${LITTER.inSun ? '' : `litC *= min(1.0, ${LITTER.shadeOfSun.toFixed(2)} * litSun / max(dot(litC, LW3), 1e-6)) * (1.0 - litHas);`}
    reflectedLight.indirectDiffuse += litC;
  }
  #endif
`;

/** GLSL's own number: always with a point. */
const gl = (x: number): string => x.toFixed(2);

/**
 * Gull Britannia: (ground10, B-12) HILL_LINES as the shader's arithmetic: no texture is read, and nothing is worked out
 * for a fragment outside their box (60 by 80 m of Kingswear).
 */
const HILL_LINES_GLSL = ((): string => {
  const pts = HILL_LINES.flatMap((l) => l.line);
  const es = pts.map((p) => p[0]);
  const ns = pts.map((p) => p[1]);
  const near = (kind: 'path' | 'hedge', v: string) =>
    HILL_LINES.filter((l) => l.kind === kind)
      .flatMap((l) => l.line.slice(1).map((b, i) => `${v} = min(${v}, lineOff(gp, vec2(${gl(l.line[i]![0])}, ${gl(l.line[i]![1])}), vec2(${gl(b[0])}, ${gl(b[1])})) - ${gl(l.width / 2)});`))
      .join('\n      ');
  return /* glsl */ `
    if (gp.x > ${gl(Math.min(...es) - 2)} && gp.x < ${gl(Math.max(...es) + 2)} && gp.y > ${gl(Math.min(...ns) - 2)} && gp.y < ${gl(Math.max(...ns) + 2)}) {
      float wayD = 99.0;
      float hedgeD = 99.0;
      ${near('path', 'wayD')}
      ${near('hedge', 'hedgeD')}
      float lineW = max(length(fwidth(gp)), 0.12);
      float off = (tNoise(gp * 1.7) - 0.5) * 0.5;
      // Worn earth and stone, greener at its edges; and a clipped hedge's dark top.
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(0.3, 0.26, 0.19) * (0.85 + 0.3 * tn), (1.0 - gPaved) * (1.0 - smoothstep(-0.1, lineW, wayD + off * 0.4)) * 0.9);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * mix(vec3(0.03, 0.055, 0.02), vec3(0.055, 0.1, 0.03), tNoise(gp * 2.3)), (1.0 - gPaved) * (1.0 - smoothstep(-0.1, lineW, hedgeD + off)));
    }`;
})();

const PAINT_FNS = /* glsl */ `
float lineOff(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0));
}
`;

const PAINT = /* glsl */ `
  #include <color_fragment>
  // Gull Britannia (shade): where the litter may show (LITTER_GLSL): not on lawn, paving or the foreshore.
  float litOn = 0.0;
  {
    vec2 gp = vec2(vGround.x, -vGround.z);
    // Outside the mask's box nothing is lawn, plot or town, and nothing is a terraced garden either: alpha is 255
    // everywhere but Kingswear's slope and Dartmouth's back plots (greenMask.ts). Left at 0 it painted every hill beyond the box, Old Mill Creek
    // and Noss among them, as garden terraces with glasshouses (the lead, O-21).
    vec4 gm = vec4(0.0, 0.0, 0.0, 1.0);
    if (uGreenBox.z > 0.0) {
      vec2 guv = (gp - uGreenBox.xy) / uGreenBox.zw;
      if (guv.x > 0.0 && guv.y > 0.0 && guv.x < 1.0 && guv.y < 1.0) gm = texture2D(uGreen, guv);
    }
    // Fine detail (stripes, rows) only where a metre is bigger than a pixel or so.
    float gfine = 1.0 - smoothstep(0.25, 0.7, length(fwidth(gp)));
    float level = smoothstep(0.84, 0.92, vUpright) * (1.0 - tidal);
    // Lawns: mown in stripes along the gardens.
    // Gull Britannia: (shade, Z-20) in the Gardens' corner by the engine house down to 2.3 m, not 3: it lies at 2.35 to 3 m,
    // and the picture's brown earth came through the grass there. Every other lawn is as it was.
    vec2 gcorner = smoothstep(vec2(24.0, 26.0), vec2(20.0, 20.0), abs(gp - vec2(-363.0, 466.0)));
    float lawnLow = 0.7 * gcorner.x * gcorner.y;
    float lawn = gm.r * smoothstep(0.84, 0.92, vUpright) * smoothstep(2.4 - lawnLow, 3.0 - lawnLow, vGround.y);
    // Gull Britannia: (limewash) each lawn mown along its own longest side, and walked bare at the corners (./lawns.ts).
    // Gull Britannia: (groundwork) where the lawn ends: ragged and trodden (LAWN_EDGE_GLSL).
${LAWN_EDGE_GLSL}
${LAWN_GLSL}
    lawnCol = mix(lawnCol, vec3(0.152, 0.142, 0.072) * (0.8 + 0.4 * lawnT.g), 0.75 * trod);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * lawnCol, lawn * 0.92);
    // Gull Britannia (agent grounds): a cricket field in June: the outfield mown in broad stripes across the pitch, the
    // square closer mown and paler, the pitch in play worn to straw with white creases, a white boundary line.
    for (int ci = 0; ci < ${CRICKET.length}; ci++) {
      vec4 cf = uCricket[ci];
      vec2 cd = gp - cf.xy;
      float cr = length(cd);
      if (cr < cf.z + 3.0) {
        vec2 ca = vec2(sin(cf.w), cos(cf.w));
        vec2 cq = vec2(dot(cd, ca), dot(cd, vec2(ca.y, -ca.x)));
        float cfw = max(fwidth(cr), 0.02);
        float stripe = step(0.5, fract(cq.x / 9.0));
        vec3 field = mix(vec3(0.09, 0.175, 0.045), vec3(0.115, 0.205, 0.055), mix(0.5, stripe, gfine));
        float square = step(abs(cq.x), 12.0) * step(abs(cq.y), 11.0);
        field = mix(field, mix(vec3(0.13, 0.2, 0.065), vec3(0.15, 0.215, 0.075), step(0.5, fract(cq.y / 3.05))), square);
        float strip = step(abs(cq.x), 10.06) * step(abs(cq.y), 1.52);
        field = mix(field, vec3(0.26, 0.24, 0.13) * (0.9 + 0.2 * tn), strip);
        float crease = (1.0 - smoothstep(0.03, 0.03 + cfw, abs(abs(cq.x) - 8.84))) * step(abs(cq.y), 1.83) + (1.0 - smoothstep(0.03, 0.03 + cfw, abs(abs(cq.x) - 10.06))) * step(abs(cq.y), 1.4);
        field = mix(field, vec3(0.75), min(1.0, crease) * gfine);
        float rope = 1.0 - smoothstep(0.12, 0.12 + cfw * 1.5, abs(cr - cf.z));
        field = mix(field, vec3(0.7), rope);
        float inside = 1.0 - smoothstep(cf.z + 1.0, cf.z + 3.0, cr);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * field * (0.92 + 0.16 * tn), inside * level);
      }
    }
    // Vegetable plots: rows along e or n, a grass margin.
    // (fields) The mask's G is a plot in the towns and, outside them, a hedge's foot or a gateway (FIELD_MASK, ./hedgebank.ts).
    float inTown = smoothstep(0.0, 0.4, gm.b);
    // (fields) Where turf or mud is painted by the metre there is no leaf litter: it came up in every dark blade and hoofmark.
    float turfed = 0.0;
    float plot = gm.g * level * (1.0 - gm.r) * inTown;
    if (plot > 0.01) {
      vec2 pc = floor(gp / 12.0);
      vec2 pf = fract(gp / 12.0) * 12.0;
      float inner = step(1.0, pf.x) * step(pf.x, 11.0) * step(1.0, pf.y) * step(pf.y, 11.0);
      float along = tHash(pc + 3.1) < 0.5 ? gp.x : gp.y;
      float row = smoothstep(0.35, 0.6, abs(fract(along / 0.8) - 0.5) * 2.0) * gfine;
      float bare = step(0.7, tHash(pc + floor(along / 4.0) + 9.7));
      vec3 soil = vec3(0.13, 0.068, 0.042) * (0.85 + 0.3 * tn);
      vec3 crop = vec3(0.05, 0.1, 0.028);
      vec3 vegCol = mix(soil, mix(crop, soil, 0.35 + 0.65 * (1.0 - gfine)), row * (1.0 - bare));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * mix(lawnCol, vegCol, inner), plot * 0.9);
    }
    // Gull Britannia (kingswear5): Kingswear's terraced gardens (the mask's alpha 0; review five, K-6): a terrace each
    // 1.5 m of height, so the strips follow the contours; its downhill edge a low stone wall or a hedge; on each, plots
    // of 9 m: beds in rows along the terrace, dug soil, rough grass, fruit bushes, now and then a glasshouse or a tarred
    // shed roof. Paint only: nothing here stands or is solid. (The lead, review twelve, H-2) Dartmouth's back plots are
    // the same paint at part strength (the mask's alpha is BACK_PLOT.alpha there), so the picture's green comes through.
    float terr = (1.0 - gm.a) * (1.0 - gm.r) * (1.0 - tidal) * smoothstep(0.45, 0.6, vUpright);
    if (terr > 0.01) {
      float th = vGround.y / 1.5;
      float band = floor(th);
      float fh = fract(th);
      float fwh = max(fwidth(th), 1e-4);
      vec2 tc = floor(gp / 9.0);
      vec2 tf = fract(gp / 9.0) * 9.0;
      float kind = tHash(tc + vec2(band * 1.7, band * 0.31) + 5.3);
      vec3 soilT = vec3(0.13, 0.068, 0.042) * (0.85 + 0.3 * tn);
      vec3 cropT = vec3(0.05, 0.1, 0.028);
      float rowT = smoothstep(0.35, 0.6, abs(fract(fh * 5.0) - 0.5) * 2.0);
      vec3 bed = mix(mix(soilT, cropT, rowT), mix(soilT, cropT, 0.5), 1.0 - gfine);
      vec3 grassT = vec3(0.1, 0.16, 0.045) * (0.88 + 0.24 * tn);
      vec3 bush = mix(vec3(0.03, 0.06, 0.02), vec3(0.06, 0.1, 0.03), tNoise(gp * 0.9));
      vec3 col = kind < 0.38 ? bed : kind < 0.52 ? soilT * 0.95 : kind < 0.76 ? grassT : bush;
      // A glasshouse (white-painted bars over the glass) or a shed's tarred roof in the middle of some plots.
      float mid = step(1.5, tf.x) * step(tf.x, 7.5) * step(0.3, fh) * step(fh, 0.92);
      float bars = 1.0 - 0.35 * smoothstep(0.4, 0.5, abs(fract(gp.x / 0.6) - 0.5) * 2.0) * gfine;
      if (kind > 0.88 && kind < 0.95) col = mix(col, vec3(0.36, 0.4, 0.4) * bars, mid);
      else if (kind >= 0.95) col = mix(col, vec3(0.045, 0.043, 0.04), mid * step(3.0, tf.x) * step(tf.x, 6.0));
      // The paths between plots, worn earth.
      col = mix(col, vec3(0.14, 0.11, 0.075), (1.0 - smoothstep(0.5, 0.5 + length(fwidth(tf)), min(tf.x, 9.0 - tf.x))) * 0.8);
      // The terrace's edge: its wall's coping or its hedge, along the downhill side.
      float riser = 1.0 - smoothstep(0.14, 0.14 + fwh, fh);
      vec3 edgeCol = tHash(vec2(band, floor(gp.x / 18.0)) + 2.1) < 0.55 ? vec3(0.17, 0.16, 0.14) * (0.9 + 0.2 * tn) : vec3(0.03, 0.055, 0.02);
      col = mix(col, edgeCol, riser);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * col, terr * 0.92);
    }
${HILL_LINES_GLSL}
    // Fields and hedgebanks: outside the towns, on open, gentle ground above the shore. The picture shows the
    // real hedges as dark lines a pixel wide between the fields: a pixel darker than the four around it is a
    // hedge, drawn as a narrow, lumpy, dark bank; the field's own colour says what is in it.
    float open = (1.0 - gm.b) * smoothstep(0.72, 0.85, vUpright) * (1.0 - tidal) * smoothstep(5.0, 11.0, vGround.y) * smoothstep(0.035, 0.06, pl) * (1.0 - smoothstep(0.26, 0.34, pl));
    #ifdef USE_MAP
    if (open > 0.01) {
      vec2 tx = 1.0 / vec2(textureSize(map, 0));
      const vec3 LW = vec3(0.2126, 0.7152, 0.0722);
      float lc = dot(texture2D(map, vMapUv).rgb, LW);
      float ln = 0.25 * (dot(texture2D(map, vMapUv + vec2(tx.x * 1.4, 0.0)).rgb, LW) + dot(texture2D(map, vMapUv - vec2(tx.x * 1.4, 0.0)).rgb, LW)
        + dot(texture2D(map, vMapUv + vec2(0.0, tx.y * 1.4)).rgb, LW) + dot(texture2D(map, vMapUv - vec2(0.0, tx.y * 1.4)).rgb, LW));
      float dark = (ln - lc) / max(ln, 0.02);
      // Rows run one way in each 150 m (a field's worth; the real fields' directions are not known).
      vec2 fc = floor(gp / 150.0);
      float ang = tHash(fc + 7.0) * 3.1416;
      vec2 dir = vec2(cos(ang), sin(ang));
      float along = dot(gp, dir);
      vec3 col = diffuseColor.rgb;
      // The picture was taken in a dry July: most of its straw fields were green in June. Hay on a few of them.
      float straw = smoothstep(0.02, 0.08, px.r - px.g * 0.92) * (1.0 - smoothstep(0.08, 0.16, px.r - px.g)) * step(tHash(fc + 19.0), 0.4);
      float soil = smoothstep(0.08, 0.16, px.r - px.g) * (1.0 - smoothstep(0.1, 0.16, pl));
      float grass = 1.0 - max(straw, soil);
      // Pasture: grazed, a little greener than the dry summer picture (its own colour, tinted), mottled near to.
      col = mix(col, col * vec3(0.92, 1.1, 0.8) * (0.9 + 0.2 * tn), grass * 0.8);
      // (fields) What the picture's dry July turned brown was green in June: most of the way back.
      col = mix(col, vec3(min(col.r, col.g * 0.8), col.g * 1.08, col.b * 0.8), grass * smoothstep(0.86, 1.02, px.r / max(px.g, 0.01)) * 0.6);
      // (fields) No pasture is one colour. Broad and middling patches of grazed turf, yellower, and of lush, bluer; a
      // field in three or so a meadow in flower, buttercups lying in drifts; then, near to, the blades, the rank tufts
      // that cattle leave round dung, and the flowers one by one. Each goes to its mean before it is a pixel across.
      float gpx = max(length(fwidth(gp)), 1e-4);
      float sward = tNoise(gp * 0.047 + 17.0) * 0.6 + tNoise(gp * 0.16) * 0.4;
      col *= mix(vec3(1.0), mix(vec3(1.3, 1.16, 0.86), vec3(0.7, 0.86, 0.84), smoothstep(0.25, 0.75, sward)), grass);
      float meadow = smoothstep(0.5, 0.62, tNoise(gp / 130.0 + 5.3)) * grass;
      float drift = meadow * smoothstep(0.42, 0.72, tNoise(gp * 0.09 + 31.0) * 0.7 + tNoise(gp * 0.5) * 0.3);
      float seen = 1.0 - smoothstep(0.02, 0.07, gpx);
      col += diffuse * vec3(0.105, 0.075, 0.0) * drift * (1.0 - 0.75 * seen);
      // Damp places on the easier ground, dark and rushy; and the beasts' own paths, a foot or so wide, wandering across
      // the field and lost again, worn to earth here and there.
      float damp = smoothstep(0.66, 0.78, tNoise(gp / 34.0 + 71.0) * 0.8 + tNoise(gp * 0.21) * 0.2) * smoothstep(0.95, 0.985, vUpright) * grass;
      col *= mix(vec3(1.0), vec3(0.55, 0.7, 0.72) * (0.8 + 0.4 * tNoise(gp * 1.3)), damp * 0.8);
      float pathN = tNoise(gp / 46.0 + 19.0) + 0.035 * tNoise(gp * 0.35);
      float pathD = abs(pathN - 0.52) / max(length(vec2(dFdx(pathN), dFdy(pathN))) / gpx, 0.006);
      float path = (1.0 - smoothstep(0.12, 0.42, pathD)) * smoothstep(0.42, 0.6, tNoise(gp / 21.0 + 3.0)) * (1.0 - smoothstep(0.35, 1.1, gpx)) * grass;
      col = mix(col, mix(col * vec3(1.25, 1.12, 0.85), diffuse * vec3(0.17, 0.11, 0.066), smoothstep(0.4, 0.7, tNoise(gp * 1.7))), path * 0.75);
      if (gpx < 0.8 && grass > 0.01) {
        float blade = tNoise(gp * vec2(9.0, 7.0)) * 0.5 + tNoise(gp * vec2(23.0, 27.0) + 3.0) * 0.5;
        col *= mix(1.0, 0.55 + 0.9 * blade, (1.0 - smoothstep(0.05, 0.16, gpx)) * grass);
        vec2 tuC = floor(gp / 2.4);
        float tuH = tHash(tuC + 41.0);
        vec2 tuP = (fract(gp / 2.4) - 0.5 - (vec2(fract(tuH * 17.0), fract(tuH * 53.0)) - 0.5) * 0.55) * 2.4;
        float tuR = length(tuP) + 0.35 * (tNoise(gp * 3.7) - 0.5);
        float tuK = (1.0 - smoothstep(0.12, 0.4, gpx)) * grass * (1.0 - meadow);
        col = mix(col, col * vec3(0.5, 0.66, 0.55) * (0.7 + 0.6 * blade), step(0.7, tuH) * (1.0 - smoothstep(0.28, 0.5, tuR)) * tuK);
        col = mix(col, diffuse * vec3(0.075, 0.058, 0.032), step(0.965, tuH) * (1.0 - smoothstep(0.12, 0.16, length(tuP))) * tuK);
        if (seen > 0.0) {
          vec2 buC = floor(gp / 0.21);
          float buH = tHash(buC + 73.0);
          vec2 buP = fract(gp / 0.21) - 0.5 - (vec2(fract(buH * 13.0), fract(buH * 37.0)) - 0.5) * 0.6;
          float bloom = 1.0 - smoothstep(0.045, 0.09, length(buP));
          col = mix(col, diffuse * vec3(0.95, 0.68, 0.03), bloom * step(1.0 - 0.34 * drift, buH) * seen);
          // Daisies in the turf, in small companies.
          col = mix(col, diffuse * vec3(0.6, 0.6, 0.52), bloom * step(buH, 0.09 * smoothstep(0.55, 0.8, tNoise(gp * 0.7 + 60.0))) * seen * grass);
        }
      }
      // Pale, straw-coloured fields: June hay, cut and lying in windrows on the pale stubble. (fields) The rows are read
      // from as far as they are a few pixels apart, and near to the hay is loose and the stubble shows between.
      float rowSeen = 1.0 - smoothstep(0.7, 1.9, gpx);
      float hayN = tNoise(gp * vec2(5.0, 6.0)) * 0.6 + tNoise(gp * 17.0) * 0.4;
      float row = smoothstep(0.24, 0.02, abs(fract(along / 4.6 + 0.06 * (tNoise(gp * 0.4) - 0.5)) - 0.5) - 0.06);
      vec3 hay = mix(vec3(0.125, 0.15, 0.05), vec3(0.27, 0.225, 0.095) * mix(1.0, 0.65 + 0.7 * hayN, 1.0 - smoothstep(0.08, 0.25, gpx)), mix(0.42, row, rowSeen));
      col = mix(col, diffuse * hay * (0.9 + 0.2 * tn), straw * 0.8);
      // Red-brown fields: ploughed Devon soil in furrows.
      float furrow = 0.88 + 0.18 * step(0.5, fract(along / 1.1)) * gfine;
      col = mix(col, diffuse * vec3(0.2, 0.085, 0.05) * (0.85 + 0.25 * tn) * furrow, soil * 0.7);
      // A darker band where the picture's hedges are (the hedgebanks themselves are drawn: townGreen.ts).
      col *= 1.0 - 0.12 * smoothstep(0.03, 0.08, dark);
      col = mix(col, max(col, diffuse * vec3(0.04, 0.06, 0.02)), grass);
      turfed = open * grass;
      diffuseColor.rgb = mix(diffuseColor.rgb, col, open);
    }
    #endif
    // Gull Britannia (agent grounds): the floor of a wood, where the picture is dark green outside the towns: under and
    // between the crowns, holly, bramble and bracken in shade, blotched at the scale of a crown, so a wood on a steep
    // bank reads as undergrowth and canopy, not as the bank's bare facets.
    float woodPx = step(px.r * 1.1, px.g) * step(px.b * 1.06, px.g) * (1.0 - smoothstep(0.05, 0.085, pl));
    float woodFloor = woodPx * (1.0 - gm.b) * (1.0 - gm.r) * (1.0 - tidal) * smoothstep(4.0, 9.0, vGround.y);
    if (woodFloor > 0.01) {
      float blot = tNoise(gp * 0.17) * 0.65 + tNoise(gp * 0.6 + 3.0) * 0.35;
      // Agent green3: a little lighter and greener than it was, so that a gap in the canopy reads as the shade under
      // it (holly, bracken, the lower boughs), not as a black hole in the wood.
      vec3 under = mix(vec3(0.052, 0.078, 0.028), vec3(0.088, 0.122, 0.04), blot) * (0.85 + 0.3 * tn);
      // Gull Britannia (canopy): and last autumn's leaves lying between them, brown and broken: a wood's floor is litter, not turf.
      float dropped = smoothstep(0.34, 0.62, tNoise(gp * 0.31 + 9.0) * 0.7 + tNoise(gp * 1.1 + 4.0) * 0.3);
      float scrap = gfine > 0.01 ? mix(0.5, tNoise(gp * 9.0) * 0.45 + tNoise(gp * 21.0 + 6.0) * 0.55, gfine) : 0.5;
      under = mix(under, mix(vec3(0.05, 0.036, 0.024), vec3(0.135, 0.095, 0.054), scrap), dropped * 0.85);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * under, woodFloor * 0.75);
    }
    // Gull Britannia: (fields) the longer grass along a hedge's foot, in seed and paler, with nettles and docks in it; and
    // before and behind a gate the turf trodden to red earth, wet and pocked by hooves. From the mask, wherever the
    // hedges are drawn: under one the picture is as dark as a wood, and was painted as a wood's floor.
    float rural = gm.g * (1.0 - inTown) * (1.0 - tidal) * (1.0 - gPaved);
    if (rural > 0.01) {
      float ragged = tNoise(gp * 0.9 + 2.0) * 0.6 + tNoise(gp * 3.3) * 0.4;
      float bare = smoothstep(0.52, 0.8, rural + 0.24 * (ragged - 0.5));
      float rank = smoothstep(0.08, 0.36, rural + 0.18 * (ragged - 0.5));
      float seed = tNoise(gp * vec2(8.0, 11.0)) * 0.55 + tNoise(gp * 29.0) * 0.45;
      vec3 longGrass = mix(vec3(0.105, 0.165, 0.045), vec3(0.24, 0.245, 0.1), smoothstep(0.35, 0.75, ragged)) * mix(1.0, 0.45 + 1.1 * seed, gfine);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * longGrass, rank * 0.8);
      float hoof = tNoise(gp * 6.1 + 9.0) * 0.6 + tNoise(gp * 14.0) * 0.4;
      vec3 trodden = mix(vec3(0.2, 0.115, 0.07), vec3(0.085, 0.052, 0.036), mix(0.5, smoothstep(0.3, 0.7, hoof), gfine)) * (0.8 + 0.4 * ragged);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * trodden, bare * 0.9);
      turfed = max(turfed, max(bare, rank));
    }
    // Gull Britannia: (blocks) grass does not grow up to a house's wall: a hand or two of trodden earth and drips from the
    // eaves at its foot, broken along it. From near to only (it is under a pixel beyond), by the courses' field's B.
    if (gPaved < 0.99 && vUpright > 0.8 && tidal < 0.5 && uGroundBox.z > 0.0 && dot(vViewPosition, vViewPosition) < 8100.0) {
      vec2 wuv = (gp - uGroundBox.xy) / uGroundBox.zw;
      if (wuv.x > 0.0 && wuv.y > 0.0 && wuv.x < 1.0 && wuv.y < 1.0) {
        // (Well inside an outline there is no wall: a house 1967 does not draw, or draws in part.)
        float footD = texture2D(uCourse, wuv).b * (255.0 / 32.0) - 4.0;
        float worn = smoothstep(-0.9, -0.4, footD) * smoothstep(0.75, 0.3, footD + 0.5 * (tNoise(gp * 1.9 + 5.0) - 0.5)) * smoothstep(90.0, 60.0, length(vViewPosition));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(0.13, 0.112, 0.083) * (0.8 + 0.4 * tNoise(gp * 7.0)), worn * 0.75 * (1.0 - gPaved));
      }
    }
    // Gull Britannia: (paving) what is not paved, from a gull's eye (../ground67/detail.ts): turf in blades, shingle and mud on the
    // foreshore, bare earth between. One ground is read, whichever this is most, and it goes flat where two meet.
    if (gNear > 0.0 && gPaved < 0.99) {
      float shoreK = max(mud, wetBand);
      float grassy = smoothstep(0.02, 0.2, diffuseColor.g / max(max(diffuseColor.r, diffuseColor.b), 1e-4) - 1.0);
      float isShore = step(0.5, shoreK);
      float isTurf = (1.0 - isShore) * step(0.5, grassy);
      float stony = step(0.75, vGround.y + 0.9 * (tNoise(gp * 0.35 + 15.0) - 0.5));
      float layer = isTurf > 0.5 ? ${DETAIL.turf.layer}.0 : isShore * stony > 0.5 ? ${DETAIL.shingle.layer}.0 : ${DETAIL.earth.layer}.0;
      vec4 dn = gDetail(layer, gp, gDx, gDy);
      float sure = smoothstep(0.0, 0.3, abs(shoreK - 0.5)) * mix(smoothstep(0.0, 0.3, abs(grassy - 0.5)), 1.0, isShore);
      float bareK = (1.0 - gPaved) * (1.0 - rock) * gNear * sure;
      // A mown lawn's blades are short, and lie the way the mower went.
      float shortK = mix(1.0, 0.7, lawn);
      diffuseColor.rgb *= 1.0 + bareK * dn.w * mix(1.1, mix(1.9, 1.6, lawn), isTurf);
      gSlope += bareK * dn.xy * mix(1.0, 0.9 * shortK, isTurf);
      gHigh = mix(gHigh, dn.z, bareK);
      if (lawn > 0.01) {
        // The mower lays the blades one way and then the other: each stripe leans, and takes the sun by it. And June's daisies, in companies.
        gSlope += lawn * gNear * mowK * (mow - 0.5) * 0.16 * mowA;
        vec2 daC = floor(gp / 0.17);
        float daH = tHash(daC + 173.0);
        vec2 daP = fract(gp / 0.17) - 0.5 - (vec2(fract(daH * 13.0), fract(daH * 37.0)) - 0.5) * 0.6;
        float daisy = step(daH, 0.2 * smoothstep(0.5, 0.75, tNoise(gp * 0.45 + 60.0))) * (1.0 - smoothstep(0.06, 0.1, length(daP))) * (1.0 - smoothstep(0.02, 0.06, length(gDx) + length(gDy)));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(0.62, 0.62, 0.55), daisy * lawn * gNear);
      }
    }
    litOn = (1.0 - turfed) * (1.0 - lawn) * (1.0 - gPaved) * (1.0 - max(mud, fsWet)) * smoothstep(2.6, 3.6, vGround.y);
  }
`;

/** The hook: call at the end of the terrain material's onBeforeCompile, after its own replacements. */
export function greenGround(shader: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }): void {
  shader.uniforms.uGreen = GREEN_UNIFORMS.uGreen;
  shader.uniforms.uGreenBox = GREEN_UNIFORMS.uGreenBox;
  shader.uniforms.uCricket = GREEN_UNIFORMS.uCricket;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\nuniform sampler2D uGreen;\nuniform vec4 uGreenBox;\nuniform vec4 uCricket[${CRICKET.length}];\n${PAINT_FNS}`)
    .replace('#include <color_fragment>', PAINT)
    .replace('#include <lights_fragment_end>', LITTER_GLSL);
}
