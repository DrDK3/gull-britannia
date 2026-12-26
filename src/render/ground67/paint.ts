/**
 * Gull Britannia: the town's open ground of 1967, painted in the terrain's shader (src/render/dart.ts, terrainDetail)
 * from the mask of ./mask.ts (docs/1967/ground.md). Four surfaces, each cut along the zero line of its signed distance,
 * so edges are clean lines at any range, with a granite or concrete edging where paving meets earth and a dark joint
 * where two pavings meet:
 *
 *  - tar and chippings: grey, the chippings near to, cracked, patched with newer and older tar (a seam round each
 *    patch), oil where cars stand, iron gully gratings, paler where the traffic wears it, dull damp in its low spots;
 *  - granite setts in staggered courses, each stone its own grey, domed, with dark joints;
 *  - paving flags of 900 by 600 mm (on the level), or concrete ribbed across the slope (a ferry slip), weed-dark and
 *    slimy below high water;
 *  - loose ground: gravel on the Dartmouth side; cinders and ash on the railway's at Kingswear, with the ghosts of
 *    lifted sidings (sleeper marks and oil) and puddles.
 *
 * Colours are linear albedos on the picture's own scale (times the terrain material's colour), chosen to sit with the
 * road meshes' asphalt and flags beside them (src/render/roads.ts). Gull Britannia (streets): the same on every preset;
 * the fine pattern fades out by distance (see GROUND_PAINT). Illustrative (E).
 */

import { openGroundGlsl, stonesGlsl } from './grain'; // Gull Britannia: (groundeye)

/** Declarations for the fragment shader's head. */
export const GROUND_HEAD = /* glsl */ `
uniform sampler2D uGround;
uniform vec4 uGroundBox;
uniform sampler2D uCourse;
// Gull Britannia (streets): a line of half-width hw (in the pattern's units) at each integer of x, faded to its mean
// coverage as the pattern nears the pixel (fw: the pattern's change per pixel), so it never breaks into speckle.
float gJoint(float x, float hw, float fw) {
  float d = abs(fract(x + 0.5) - 0.5);
  float w = max(hw, fw);
  return mix((1.0 - smoothstep(w - fw, w + fw, d)) * (hw / w), 2.0 * hw, smoothstep(0.25, 0.5, fw));
}
`;

/** Gull Britannia: (groundeye) the grain and the open ground (./grain.ts), after the shader's own tHash and tNoise. */
export const GROUND_GRAIN = stonesGlsl('tHash') + openGroundGlsl('tNoise');

/** Gull Britannia (streets): the fine tier is worked out within this distance of the eye (m), fading from FINE_FROM. */
export const FINE_TO = 26;
export const FINE_FROM = 16;
/** Gull Britannia (groundeye): the roughness of a puddle: matt enough to take almost no mirror of the sky (finish.ts MATT). */
export const GROUND_DAMP = 0.8;
/** Gull Britannia (streets): the courses' field is snapped to panels of this angle (radians; 7.5 degrees). */
/** Gull Britannia (streets): the mid tier's reach (m from the eye): its noise is worked out only nearer than MID_TO, and fades
 * to each surface's mean from MID_FROM. Beyond, a surface is its plain tone, as before this round. */
export const MID_FROM = 50;
export const MID_TO = 80;
export const COURSE_PANEL = Math.PI / 24;

/**
 * The paint, inside terrainDetail's map_fragment block (after the mud and before the green agent's lawns). Uses its
 * vGround, vUpright, vViewPosition, d2w, diffuse, tn, tHash and tNoise. Leaves gPaved (how much of the fragment is
 * paved), gBumpH (a height for the bump: the setts' domes, the joints, the chippings) and gWet (puddles, 0 … 1, for
 * the roughness) for the blocks after it.
 *
 * Gull Britannia (streets): two tiers, the same on every preset. The mid tier (each surface's tone at a metre and
 * more: patches, oil, gratings, ash, puddles, the ghosts of lifted sidings) is cheap and fades with the size of a
 * pixel, and is worked out only within MID_TO (beyond, each surface is its plain tone; on a software renderer it
 * otherwise cost about half a frame again from the air). The fine tier (chippings, cracks, every sett and flag with its joints, the bump) is worked out only within
 * FINE_TO of the eye, in a branch, and fades out from FINE_FROM; each joint fades by its own axis's footprint, so the
 * joints running away from a walking gull still show when those across its view have gone to their mean. Courses run
 * along the nearest quay face, road or house front (mask.ts buildCourseField; backlog E-20), in panels of 7.5 degrees
 * where the field bends: a pattern turned smoothly about a far origin would shear. Each surface is worked out only
 * where it lies (a branch per surface; most fragments are one), with the derivatives taken before the branches.
 */
export const GROUND_PAINT = /* glsl */ `
float gPaved = 0.0;
float gBumpH = 0.0;
float gWet = 0.0;
if (uGroundBox.z > 0.0) {
  vec2 gp = vec2(vGround.x, -vGround.z);
  vec2 guv = (gp - uGroundBox.xy) / uGroundBox.zw;
  if (guv.x > 0.0 && guv.y > 0.0 && guv.x < 1.0 && guv.y < 1.0) {
    // Signed distance (m) to the edge of each surface, negative inside; cut at zero, anti-aliased by the pixel.
    vec4 gs = texture2D(uGround, guv) * (255.0 / 32.0) - 4.0;
    vec4 gw = max(fwidth(gs), vec4(0.004));
    vec4 gc = clamp(0.5 - gs / gw, 0.0, 1.0);
    float cover = min(1.0, gc.r + gc.g + gc.b + gc.a);
    // Gull Britannia: (surfaces) no paving on the river's side of a quay below its top (a hand-drawn quay reaches past
    // its wall into the river, and the 4 m ground stands a little above the bed there): under shallow water it showed
    // as pale stains along the walls. Only in the water mask (d2w, metres into the tidal water); a low street behind a
    // wall is paved. A slip, which is a slope, goes on down into the water.
    float gSlip = smoothstep(0.996, 0.975, vUpright);
    cover *= max(max(gSlip, smoothstep(1.3, 2.1, vGround.y)), smoothstep(1.0, -3.0, d2w));
    if (cover > 0.001) {
      float mpp = length(fwidth(gp));
      float mid = 1.0 - smoothstep(0.25, 0.8, mpp);
      float near = 1.0 - smoothstep(${FINE_FROM.toFixed(1)}, ${FINE_TO.toFixed(1)}, length(vViewPosition));
      float fine = (1.0 - smoothstep(0.05, 0.2, mpp)) * near;
      float midN = 1.0 - smoothstep(${MID_FROM.toFixed(1)}, ${MID_TO.toFixed(1)}, length(vViewPosition));
      // Courses along the nearest edge (the field), else along the waterfront as before (east on the Dartmouth side,
      // north-east along Kingswear's wharf). The field's angle is snapped to panels.
      // Gull Britannia (the lead): the field holds the angle modulo a quarter turn, and the quarter turn apart (A),
      // so a wall and its return are one frame and meet in a clean seam (mask.ts buildCourseField).
      vec4 cf = texture2D(uCourse, guv);
      float th = 0.25 * atan(cf.g * 2.0 - 1.0, cf.r * 2.0 - 1.0);
      th = floor(th / ${COURSE_PANEL.toFixed(5)} + 0.5) * ${COURSE_PANEL.toFixed(5)} + step(0.5, cf.a) * 1.5707963;
      // Gull Britannia: (groundeye) how far the nearest house wall is (m; mask.ts), for the grime and weed at its foot.
      // Gull Britannia: (blocks) on either side of it: a yard inside an outline of today's that 1967 leaves open is below zero
      // all over, and had the weed of a wall's foot in blotches from side to side.
      float wallD = abs(cf.b * (255.0 / 32.0) - 4.0);
      vec2 cu = vec2(cos(th), sin(th));
      vec2 q = vec2(dot(gp, cu), dot(gp, vec2(-cu.y, cu.x)));
      // Gull Britannia (roads): a little paler, to meet the roads' weathered tar (src/render/roads.ts ASPHALT, about 0.09
      // linear): times the terrain's colour (0.254) this is about 0.09.
      vec3 tarC = vec3(0.355, 0.335, 0.307);
      vec3 settsC = vec3(0.46, 0.445, 0.42);
      vec3 flagC = vec3(0.74, 0.715, 0.67);
      float cind = step(-120.0, gp.x);
      vec3 looseC = mix(vec3(0.5, 0.46, 0.38), vec3(0.16, 0.152, 0.145), cind);
      // Gull Britannia (kingswear4; review K-4): the idle yard at every distance, not one flat grey like tar: old ballast
      // browner in broad drifts, and weed coming through the cinders in patches a few tens of metres across (a yard out
      // of use since 1965: inferred).
      if (cind > 0.0) {
        looseC = mix(looseC, vec3(0.2, 0.172, 0.142), 0.6 * smoothstep(0.35, 0.7, tNoise(gp * 0.035 + 5.0)));
        looseC = mix(looseC, vec3(0.1, 0.12, 0.062), 0.5 * smoothstep(0.55, 0.78, tNoise(gp * 0.06 + 13.0)));
      }
      float slope = smoothstep(0.996, 0.975, vUpright);
      // Weed and slime on what the tide covers (a slip below high water).
      float weed = smoothstep(2.0, 1.2, vGround.y);
      // Gull Britannia (streets): each surface is worked out only where it is (most fragments are one surface), and
      // the derivatives the patterns need are taken here, outside those branches: q's change per pixel, along and across.
      vec2 qfw = max(fwidth(q), vec2(1e-4));
      // Puddles in the low spots of tar and cinders (none on a slope). Gull Britannia: (groundeye; W-15) what is left of
      // the last rain under a dry sky: a dull dark damp with a rim of dried silt. It was a mirror, and a mirror under a
      // blue sky is a sky-blue puddle.
      float puddle = 0.0;
      float silt = 0.0;
      if (gc.r + gc.a > 0.0 && midN > 0.0) {
        float dip = tNoise(gp * 0.23 + 31.0) * 0.7 + tNoise(gp * 0.9 + 7.0) * 0.3;
        puddle = smoothstep(0.8, 0.86, dip) * (1.0 - slope) * midN;
        silt = smoothstep(0.76, 0.8, dip) * (1.0 - smoothstep(0.8, 0.83, dip)) * (1.0 - slope) * midN * mid;
      }
      if (gc.r > 0.0 && midN > 0.0) {
        // ---- Tar and chippings. Mid tier: tones at a metre and more. ----
        vec3 tar0 = tarC;
        tarC *= (0.82 + 0.34 * tNoise(gp * 0.45)) * (1.0 + 0.24 * (tNoise(gp * 1.7 + 2.0) - 0.5) * (1.0 - smoothstep(0.2, 0.45, mpp)));
        // Patches of newer (darker) and older (paler) tar, square to the courses.
        vec2 pc = floor(q / vec2(4.2, 2.7));
        vec2 pf = fract(q / vec2(4.2, 2.7));
        float ph = tHash(pc + 17.0);
        float px0 = 0.1 + 0.2 * tHash(pc + 2.0);
        float py1 = 0.75 + 0.2 * tHash(pc + 4.0);
        float pin = step(0.74, ph) * step(px0, pf.x) * step(pf.x, 0.9) * step(0.12, pf.y) * step(pf.y, py1);
        tarC *= mix(1.0, ph > 0.87 ? 0.7 : 1.15, pin * mid);
        // Oil where cars and lorries stood.
        vec2 oc = floor(gp / 2.7);
        vec2 of = fract(gp / 2.7) - 0.5;
        float oil = step(0.76, tHash(oc + 3.0)) * (1.0 - smoothstep(0.06, 0.3 + 0.12 * tNoise(gp * 3.1), length(of * vec2(1.0, 1.7))));
        tarC *= 1.0 - 0.5 * oil * mid;
        // Iron gully gratings, one in a 17 m square or so.
        vec2 dc = floor(gp / 17.0);
        vec2 dpos = (dc + 0.2 + 0.6 * vec2(tHash(dc + 5.0), tHash(dc + 6.0))) * 17.0;
        vec2 dd = abs(gp - dpos);
        float gully = step(tHash(dc + 8.0), 0.55) * step(dd.x, 0.34) * step(dd.y, 0.25);
        tarC *= 1.0 + 0.1 * smoothstep(0.55, 0.85, tNoise(gp * 0.11 + 4.0));
        if (near > 0.0) {
          // Fine tier. Gull Britannia: (groundeye) the chippings as a bed of stones, each its own grey (./grain.ts), worn
          // into the tar in places so that the black shows between; they were a few pale dashes on a smear.
          float rub = tNoise(gp * 5.3 + 1.1);
          float chips = gGrain(gp * 60.0, 0.42 + 0.3 * rub, near * (1.0 - smoothstep(0.35, 0.9, mpp * 60.0)));
          float grit = (chips - 1.0) + (tNoise(gp * 17.0 + 3.7) - 0.5) * 0.35 * fine;
          tarC *= (1.0 + grit) * (1.0 + 0.16 * (rub - 0.5) * fine);
          // Cracks in the old tar, wandering mostly along the courses, and the seam round a patch.
          float crN = abs(tNoise(q * vec2(0.5, 1.6) + 11.0) - 0.5);
          float crack = (1.0 - smoothstep(0.0, 0.012 + 0.5 * qfw.x + 1.6 * qfw.y, crN)) * smoothstep(0.55, 0.7, tNoise(gp * 0.21 + 5.0));
          float pEdge = min(min(pf.x - px0, 0.9 - pf.x) * 4.2, min(pf.y - 0.12, py1 - pf.y) * 2.7);
          float seam = pin * (1.0 - smoothstep(0.0, 0.03 + max(qfw.x, qfw.y), pEdge));
          tarC *= 1.0 - (0.4 * crack + 0.35 * seam) * fine;
          // The gratings' frame and bars.
          float frame = step(0.27, dd.x) + step(0.18, dd.y);
          float bars = 0.5 + 0.5 * step(0.5, fract((gp.x - dpos.x) / 0.075));
          tarC = mix(tarC, vec3(0.045, 0.044, 0.043) * mix(0.8, mix(bars, 1.6, min(frame, 1.0)), fine), gully * mid);
          gBumpH += gc.r * grit * 0.1;
        } else {
          tarC = mix(tarC, vec3(0.036), gully * mid);
        }
        tarC = mix(tarC, vec3(0.42, 0.4, 0.36), 0.3 * silt);
        tarC = mix(tarC, tarC * 0.66, puddle);
        tarC = mix(tar0, tarC, midN);
      }
      if (gc.g > 0.0 && midN > 0.0) {
        // ---- Granite setts. ----
        vec3 setts0 = settsC * 0.97;
        settsC *= 0.86 + 0.28 * tNoise(gp * 0.6);
        float tarPatch = smoothstep(0.8, 0.84, tNoise(gp * 0.9 + 21.0)) * smoothstep(0.45, 0.55, tNoise(gp * 2.3 + 2.0));
        settsC = mix(settsC, vec3(0.1, 0.098, 0.094) * (0.9 + 0.2 * tNoise(gp * 2.0)), tarPatch * 0.7);
        if (near > 0.0) {
          // About 240 by 140 mm, in courses; each stone its own grey; dark joints. Gull Britannia: (surfaces) hand-laid,
          // not block paving: each course its own stone length and break, the joints wavering, the stones' faces worn
          // round; two wheel-polished lanes along the courses. Each joint fades by its own axis.
          vec2 qw = q + vec2(0.03, 0.02) * (vec2(tNoise(q * 3.7), tNoise(q * 3.7 + 5.0)) - 0.5);
          float row = floor(qw.y / 0.14);
          float sLen = 0.24 * (0.8 + 0.4 * tHash(vec2(row, 3.0)));
          float sx = qw.x / sLen + tHash(vec2(row, 9.0));
          vec2 sf = fract(vec2(sx, qw.y / 0.14));
          vec2 sid = vec2(floor(sx), row);
          vec2 sfw = qfw / vec2(sLen, 0.14);
          float sFine = (1.0 - smoothstep(0.25, 0.55, min(sfw.x, sfw.y))) * near;
          float sj = mix(0.2, min(1.0, max(gJoint(sx, 0.07, sfw.x), gJoint(qw.y / 0.14, 0.11, sfw.y)) * 1.6), near);
          float lane = smoothstep(0.35, 0.15, abs(abs(fract(q.y / 6.5) - 0.5) - 0.2) / 0.35);
          settsC *= mix(vec3(1.0), vec3(1.07, 1.0, 0.92), step(0.72, tHash(sid + 1.0)) * sFine) * (0.78 + 0.36 * mix(0.5, tHash(sid), sFine));
          settsC *= 1.0 + 0.08 * lane;
          settsC *= 1.0 - 0.6 * sj * (1.0 - 0.4 * lane);
          gBumpH += gc.g * sin(sf.x * 3.1416) * sin(sf.y * 3.1416) * 0.45 * sFine;
          // Gull Britannia: (groundeye) near to, the granite's own speckle, and moss in a joint here and there, thick
          // where nobody walks (between the lanes and at a wall's foot).
          settsC *= gGrain(gp * 90.0, 0.4, near * (1.0 - smoothstep(0.35, 0.9, mpp * 90.0)));
          float moss = smoothstep(0.5, 0.72, tNoise(gp * 0.8 + 41.0) * 0.6 + 0.4 * smoothstep(0.9, 0.1, wallD)) * (1.0 - lane);
          settsC = mix(settsC, vec3(0.15, 0.19, 0.075), sj * moss * 0.7 * sFine);
          // The working quay: tar and paint spilt, and the ring a wet warp left where it was coiled down, one in some.
          vec2 wc = floor(gp / 3.4);
          vec2 wp = gp - (wc + 0.25 + 0.5 * vec2(tHash(wc + 51.0), tHash(wc + 52.0))) * 3.4;
          float wr = length(wp) + 0.05 * (tNoise(gp * 3.0) - 0.5);
          float wk = tHash(wc + 53.0);
          float warp = step(0.62, wk) * step(wk, 0.82) * smoothstep(0.17, 0.2, wr) * smoothstep(0.42, 0.36, wr) * (0.55 + 0.45 * smoothstep(0.2, 0.8, abs(fract(wr / 0.045) - 0.5) * 2.0));
          float spilt = step(0.82, wk) * smoothstep(0.24, 0.2, wr + 0.22 * (tNoise(gp * 7.0 + 5.0) - 0.5));
          settsC = mix(settsC, settsC * 0.62, warp * fine);
          settsC = mix(settsC, vec3(0.07, 0.068, 0.066), spilt * 0.85 * fine);
        } else {
          settsC *= 0.8;
        }
        settsC = mix(setts0, settsC, midN);
      }
      if (gc.b > 0.0) {
        // ---- Flags, or a slip's concrete. ----
        flagC *= 0.88 + 0.24 * tNoise(gp * 0.5);
        // Gull Britannia: (groundeye) paler where people walk, a stride out from the wall, and grimed along its foot.
        flagC *= 1.0 + (0.07 * smoothstep(0.5, 1.0, wallD) * smoothstep(2.2, 1.6, wallD) - 0.16 * smoothstep(0.7, 0.1, wallD)) * mid * (1.0 - slope);
        if (near > 0.0) {
          // 900 by 600 mm in courses along the edge, staggered; an odd one cracked, or replaced in tar. A slip ribbed.
          float frow = floor(q.y / 0.6);
          float fx = q.x / 0.9 + 0.5 * mod(frow, 2.0);
          vec2 fid = vec2(floor(fx), frow);
          float fj = mix(0.035, max(gJoint(fx, 0.012, qfw.x / 0.9), gJoint(q.y / 0.6, 0.016, qfw.y / 0.6)), near);
          float fh = tHash(fid + 7.0);
          vec3 flagsC = flagC * (0.9 + 0.14 * mix(0.5, fh, near)) * (1.0 - 0.45 * fj);
          flagsC = mix(flagsC, vec3(0.4, 0.385, 0.36), step(0.975, fh) * near);
          // Gull Britannia: (groundeye) a flag's face: its own sand and grit, a stain or two, and the arris worn at each joint.
          flagsC *= gGrain(gp * 90.0, 0.12, near * (1.0 - smoothstep(0.35, 0.9, mpp * 90.0)));
          flagsC *= 1.0 + (0.2 * (tNoise(gp * 5.1 + fid * 0.7) - 0.5) + 0.12 * (tNoise(gp * 17.0) - 0.5)) * fine;
          flagsC *= 1.0 - 0.14 * max(gJoint(fx, 0.035, qfw.x / 0.9), gJoint(q.y / 0.6, 0.05, qfw.y / 0.6)) * fine;
          float fcr = abs(tNoise(q * vec2(2.2, 3.1) + fid) - 0.5);
          flagsC *= 1.0 - 0.35 * step(0.93, tHash(fid + 3.0)) * (1.0 - smoothstep(0.0, 0.015 + 2.2 * qfw.x + 3.1 * qfw.y, fcr)) * fine;
          float tanA = sqrt(max(1.0 - vUpright * vUpright, 0.0)) / max(vUpright, 0.2);
          float rib = smoothstep(0.75, 0.95, fract(vGround.y / (0.3 * max(tanA, 0.02)))) * fine;
          vec3 slipC = flagC * 0.85 * (0.85 + 0.25 * tNoise(gp * 1.7)) * (1.0 - 0.3 * rib);
          flagC = mix(flagsC, slipC, slope);
          gBumpH -= gc.b * fj * 0.3;
        } else {
          flagC *= 0.968;
          flagC = mix(flagC, flagC * 0.85, slope);
        }
        flagC = mix(flagC, vec3(0.06, 0.07, 0.04), weed * 0.85);
      }
      // Gull Britannia: (ground11, C-9) Dartmouth's open ground is worked out beyond the mid tier too: the lanes across it
      // (src/render/roads.ts) are, and from the air they lay on it as pale and dark bands.
      if (gc.a > 0.0 && (midN > 0.0 || cind < 0.5)) {
        // ---- Loose ground: ash and wet patches; at Kingswear pale ash in drifts, black coal dust where the wagons were
        // tipped, and the ghosts of lifted sidings along the courses (the wharf): the old road's bed in paler ballast,
        // the sleepers' places dark across it every 0.75 m, oil black down its middle where engines stood. ----
        vec3 looseC0 = looseC * mix(1.0, 0.8, cind);
        looseC *= 0.78 + 0.44 * tNoise(gp * 0.7);
        float ashN = tNoise(gp * 0.3 + 3.0);
        looseC = mix(looseC, vec3(0.3, 0.29, 0.27) * (0.85 + 0.3 * tNoise(gp * 1.1)), smoothstep(0.5, 0.8, ashN) * cind * 0.55);
        looseC = mix(looseC, vec3(0.06, 0.058, 0.056), smoothstep(0.6, 0.85, tNoise(gp * 0.5 + 17.0)) * cind * 0.45);
        looseC = mix(looseC, looseC * 0.72, smoothstep(0.62, 0.9, tNoise(gp * 0.09 + 9.0)));
        // Gull Britannia (station67): no ghosts of lifted sidings. No road at Kingswear is known to have been lifted by
        // June 1967 (docs/1967/kingswear-station.md §6), and the ghosts, heavy from the air, lay under and beside the
        // rails of the 1967 plan.
        looseC = mix(looseC0, mix(looseC, looseC * 0.55, puddle * cind), midN);
        // Gull Britannia: (groundeye) on Dartmouth's side, open ground of rolled gravel (./grain.ts), the same as the roads'
        // shader lays on the lanes across it. 0.254 is the terrain's own colour, which multiplies all of this.
        if (cind < 0.5) {
          float openH;
          float dryK = smoothstep(1.4, 2.5, vGround.y + (tNoise(gp * 0.7) - 0.5) * 0.5); // no grass under high water
          looseC = openGround(gp, near, mpp, mix(0.62, 0.14, smoothstep(0.0, -1.8, gs.a)) * dryK, openH) / 0.254;
          // Under high water it is wet shingle, dark and a little green.
          looseC *= mix(vec3(0.5, 0.54, 0.46), vec3(1.0), dryK);
          looseC = mix(looseC, looseC * 0.75, puddle);
          gBumpH += gc.a * openH;
        } else if (near > 0.0) {
          // Gravel or cinders: stones and grit near to, rust in the cinders.
          float stone = 0.6 * tNoise(gp * 26.0) + 0.4 * tNoise(gp * 9.0 + 1.3);
          looseC *= 1.0 + (stone - 0.5) * 0.5 * fine;
          looseC *= gGrain(gp * 40.0, 0.7, near * (1.0 - smoothstep(0.35, 0.9, mpp * 40.0))); // Gull Britannia: (groundeye)
          looseC = mix(looseC, vec3(0.3, 0.14, 0.07), smoothstep(0.78, 0.86, stone) * cind * fine * 0.5);
          gBumpH += gc.a * stone * 0.25 * fine;
        }
      }
      gBumpH *= near * (1.0 - puddle);
      // Gull Britannia: (groundeye) how damp, for the roughness (src/render/dart.ts), which stays matt: GROUND_DAMP.
      gWet = puddle * (gc.r + gc.a * cind * 0.4) * mid;
      // Gull Britannia: (groundeye) weed at a wall's foot, in the joint nobody treads: broken along the wall, none in a
      // working doorway's width here and there. On every surface but a slip.
      float footW = smoothstep(0.34, 0.02, wallD + 0.16 * (tNoise(gp * 4.3 + 2.0) - 0.5)) * smoothstep(0.42, 0.6, tNoise(gp * 0.7 + 23.0)) * (1.0 - slope) * midN * mid;
      vec3 pave = (tarC * gc.r + settsC * gc.g + flagC * gc.b + looseC * gc.a) / max(cover, 1e-3);
      // Edges: a line where each surface's distance is near zero. Where two surfaces meet it is a dark joint (a
      // channel); where paving meets earth, an edging of granite or concrete just inside it.
      vec4 ge = 1.0 - smoothstep(vec4(0.05), 0.05 + gw, abs(gs));
      float e2 = max(max(min(ge.r, ge.g), min(ge.r, ge.b)), max(max(min(ge.r, ge.a), min(ge.g, ge.b)), max(min(ge.g, ge.a), min(ge.b, ge.a))));
      vec4 gk = (1.0 - smoothstep(vec4(0.08), 0.08 + gw, abs(gs + 0.1))) * step(gs, vec4(0.0));
      // Gull Britannia: (groundeye) no edging round loose ground: gravel and cinders run out into the earth.
      float kerb = max(max(gk.r, gk.g), gk.b) * (1.0 - gc.a) * (1.0 - e2) * (1.0 - weed);
      pave = mix(pave, vec3(0.62, 0.6, 0.56) * (0.9 + 0.15 * tn), kerb * mid);
      pave *= 1.0 - 0.55 * e2 * mid * (1.0 - 0.8 * step(abs(gs.a), 0.4));
      pave = mix(pave, vec3(0.17, 0.225, 0.085) * (0.7 + 0.6 * tNoise(gp * 9.0)), footW * 0.75);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * pave, cover);
      gPaved = cover;
    }
  }
}
`;
