/**
 * Gull Britannia: the town's open ground of 1967, painted in the terrain's shader (src/render/dart.ts, terrainDetail)
 * from the mask of ./mask.ts (docs/1967/ground.md). Four surfaces, each cut along the zero line of its signed distance,
 * so edges are clean lines at any range, with a granite or concrete edging where paving meets earth and a dark joint
 * where two pavings meet:
 *
 *  - tar and chippings: grey, the chippings near to, patched with newer and older tar, oil where cars stand, iron
 *    gully gratings, paler where the traffic wears it;
 *  - granite setts in staggered courses, each stone its own grey, domed, with dark joints;
 *  - paving flags of 900 by 600 mm (on the level), or concrete ribbed across the slope (a ferry slip), weed-dark and
 *    slimy below high water;
 *  - loose ground: gravel on the Dartmouth side, cinders and ash on the railway's at Kingswear.
 *
 * Colours are linear albedos on the picture's own scale (times the terrain material's colour), chosen to sit with the
 * road meshes' asphalt and flags beside them (src/render/roads.ts). The fine pattern (chippings, courses, joints, oil,
 * gratings) is compiled in only with `GROUND_FINE` (the 'high' scenery detail); at 'low' each surface is a flat tone
 * with its edges. Illustrative (E).
 */

/** Declarations for the fragment shader's head. */
export const GROUND_HEAD = /* glsl */ `
uniform sampler2D uGround;
uniform vec4 uGroundBox;
`;

/**
 * The paint, inside terrainDetail's map_fragment block (after the mud and before the green agent's lawns). Uses its
 * vGround, vUpright, diffuse, tn, tHash and tNoise. Leaves gPaved (how much of the fragment is paved) and gBumpH (a
 * height for the bump: the setts' domes and the joints) for the normal's block after it.
 */
export const GROUND_PAINT = /* glsl */ `
float gPaved = 0.0;
float gBumpH = 0.0;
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
      // Courses run along the waterfront: north on the Dartmouth side, north-east along Kingswear's wharf.
      float ang = gp.x > -120.0 ? 0.62 : 0.0;
      vec2 q = vec2(gp.x * cos(ang) - gp.y * sin(ang), gp.x * sin(ang) + gp.y * cos(ang));
      // Gull Britannia (roads): a little paler, to meet the roads' weathered tar (src/render/roads.ts ASPHALT, about 0.09
      // linear): times the terrain's colour (0.254) this is about 0.09.
      vec3 tarC = vec3(0.355, 0.335, 0.307);
      vec3 settsC = vec3(0.46, 0.445, 0.42);
      vec3 flagC = vec3(0.74, 0.715, 0.67);
      float cind = step(-120.0, gp.x);
      vec3 looseC = mix(vec3(0.5, 0.46, 0.38), vec3(0.16, 0.152, 0.145), cind);
      float slope = smoothstep(0.996, 0.975, vUpright);
      // Weed and slime on what the tide covers (a slip below high water).
      float weed = smoothstep(2.0, 1.2, vGround.y);
#ifdef GROUND_FINE
      float fine = 1.0 - smoothstep(0.04, 0.14, mpp);
      // Tar and chippings.
      tarC *= 1.0 + (tNoise(gp * 31.0) + tNoise(gp * 13.0 + 3.7) - 1.0) * 0.22 * fine;
      tarC *= 0.86 + 0.28 * tNoise(gp * 0.45);
      vec2 pc = floor(q / vec2(4.2, 2.7));
      vec2 pf = fract(q / vec2(4.2, 2.7));
      float ph = tHash(pc + 17.0);
      float pin = step(0.8, ph) * step(0.1 + 0.2 * tHash(pc + 2.0), pf.x) * step(pf.x, 0.9) * step(0.12, pf.y) * step(pf.y, 0.75 + 0.2 * tHash(pc + 4.0));
      tarC *= mix(1.0, ph > 0.9 ? 0.7 : 1.14, pin * mid);
      vec2 oc = floor(gp / 2.7);
      vec2 of = fract(gp / 2.7) - 0.5;
      float oil = step(0.78, tHash(oc + 3.0)) * (1.0 - smoothstep(0.06, 0.3 + 0.12 * tNoise(gp * 3.1), length(of * vec2(1.0, 1.7))));
      tarC *= 1.0 - 0.5 * oil * mid;
      vec2 dc = floor(gp / 17.0);
      vec2 dpos = (dc + 0.2 + 0.6 * vec2(tHash(dc + 5.0), tHash(dc + 6.0))) * 17.0;
      vec2 dd = abs(gp - dpos);
      float gully = step(tHash(dc + 8.0), 0.55) * step(dd.x, 0.34) * step(dd.y, 0.25);
      float frame = step(0.27, dd.x) + step(0.18, dd.y);
      float bars = 0.5 + 0.5 * step(0.5, fract((gp.x - dpos.x) / 0.075));
      tarC = mix(tarC, vec3(0.045, 0.044, 0.043) * mix(0.8, mix(bars, 1.6, min(frame, 1.0)), fine), gully * mid);
      tarC *= 1.0 + 0.1 * smoothstep(0.55, 0.85, tNoise(gp * 0.11 + 4.0));
      // Granite setts, about 240 by 140 mm, in courses; each stone its own grey; dark joints. Gull Britannia:
      // (surfaces) hand-laid, not block paving: each course its own stone length and break, the joints wavering, the
      // stones' faces worn round; two wheel-polished lanes along the courses; tar patches where a sett was lifted.
      // The stones' tones and joints fade to their mean as they near the pixel's size.
      vec2 qw = q + vec2(0.03, 0.02) * (vec2(tNoise(q * 3.7), tNoise(q * 3.7 + 5.0)) - 0.5);
      float row = floor(qw.y / 0.14);
      float sx = qw.x / (0.24 * (0.8 + 0.4 * tHash(vec2(row, 3.0)))) + tHash(vec2(row, 9.0));
      vec2 sf = fract(vec2(sx, qw.y / 0.14));
      vec2 sid = vec2(floor(sx), row);
      vec2 sfw = fwidth(vec2(sx, qw.y / 0.14));
      float sFine = 1.0 - smoothstep(0.25, 0.55, max(sfw.x, sfw.y));
      vec2 sc = abs(sf - 0.5) * 2.0;
      float sj = mix(0.2, max(smoothstep(0.78, 0.97, sc.x), smoothstep(0.7, 0.95, sc.y)), sFine);
      float lane = smoothstep(0.35, 0.15, abs(abs(fract(q.y / 6.5) - 0.5) - 0.2) / 0.35);
      settsC *= mix(vec3(1.0), vec3(1.07, 1.0, 0.92), step(0.72, tHash(sid + 1.0)) * sFine) * (0.78 + 0.36 * mix(0.5, tHash(sid), sFine)) * (0.9 + 0.2 * tNoise(gp * 0.6));
      settsC *= 1.0 + 0.08 * lane;
      settsC *= 1.0 - 0.6 * sj * (1.0 - 0.4 * lane);
      float tarPatch = smoothstep(0.8, 0.84, tNoise(gp * 0.9 + 21.0)) * smoothstep(0.45, 0.55, tNoise(gp * 2.3 + 2.0));
      settsC = mix(settsC, vec3(0.1, 0.098, 0.094) * (0.9 + 0.2 * tNoise(gp * 2.0)), tarPatch * 0.7);
      // Flags, 900 by 600 mm in staggered courses, an odd one cracked or replaced in tar; or a slip's concrete, ribbed.
      vec2 fg = vec2(q.x / 0.6, q.y / 0.9);
      float frow = floor(fg.x);
      vec2 ff = fract(vec2(fg.x, fg.y + 0.5 * mod(frow, 2.0)));
      vec2 fid = vec2(frow, floor(fg.y + 0.5 * mod(frow, 2.0)));
      // Gull Britannia: (surfaces) joints and each flag's tone fade to their means, not to nothing.
      float fj = mix(0.035, max(smoothstep(0.95, 0.99, ff.x), smoothstep(0.965, 0.993, ff.y)), fine);
      float fh = tHash(fid + 7.0);
      vec3 flagsC = flagC * (0.9 + 0.12 * mix(0.5, fh, fine)) * (1.0 - 0.35 * fj) * (0.9 + 0.2 * tNoise(gp * 0.5));
      flagsC = mix(flagsC, tarC, step(0.975, fh) * fine);
      float tanA = sqrt(max(1.0 - vUpright * vUpright, 0.0)) / max(vUpright, 0.2);
      float rib = smoothstep(0.75, 0.95, fract(vGround.y / (0.3 * max(tanA, 0.02)))) * fine;
      vec3 slipC = flagC * 0.85 * (0.85 + 0.25 * tNoise(gp * 1.7)) * (1.0 - 0.3 * rib);
      flagC = mix(flagsC, slipC, slope);
      // Gravel or cinders: stones and grit near to, ash and puddles further.
      float stone = 0.6 * tNoise(gp * 26.0) + 0.4 * tNoise(gp * 9.0 + 1.3);
      looseC *= (1.0 + (stone - 0.5) * 0.45 * fine) * (0.8 + 0.4 * tNoise(gp * 0.7));
      looseC = mix(looseC, vec3(0.3, 0.14, 0.07), smoothstep(0.78, 0.86, stone) * cind * fine * 0.5);
      looseC = mix(looseC, looseC * 0.75, smoothstep(0.62, 0.9, tNoise(gp * 0.09 + 9.0)));
      gBumpH = gc.g * sin(sf.x * 3.1416) * sin(sf.y * 3.1416) * 0.45 * sFine - (gc.b * fj * 0.3) + gc.a * stone * 0.25 * fine;
#else
      tarC *= 0.86 + 0.28 * tn;
      settsC *= 0.86 + 0.28 * tn;
      flagC *= 0.9 + 0.2 * tn;
      looseC *= 0.8 + 0.4 * tn;
#endif
      flagC = mix(flagC, vec3(0.06, 0.07, 0.04), weed * 0.85);
      vec3 pave = (tarC * gc.r + settsC * gc.g + flagC * gc.b + looseC * gc.a) / max(cover, 1e-3);
      // Edges: a line where each surface's distance is near zero. Where two surfaces meet it is a dark joint (a
      // channel); where paving meets earth, an edging of granite or concrete just inside it.
      vec4 ge = 1.0 - smoothstep(vec4(0.05), 0.05 + gw, abs(gs));
      float e1 = max(max(ge.r, ge.g), max(ge.b, ge.a));
      float e2 = max(max(min(ge.r, ge.g), min(ge.r, ge.b)), max(max(min(ge.r, ge.a), min(ge.g, ge.b)), max(min(ge.g, ge.a), min(ge.b, ge.a))));
      vec4 gk = (1.0 - smoothstep(vec4(0.08), 0.08 + gw, abs(gs + 0.1))) * step(gs, vec4(0.0));
      float kerb = max(max(gk.r, gk.g), max(gk.b, gk.a)) * (1.0 - e2) * (1.0 - weed);
      pave = mix(pave, vec3(0.62, 0.6, 0.56) * (0.9 + 0.15 * tn), kerb * mid);
      pave *= 1.0 - 0.55 * e2 * mid;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * pave, cover);
      gPaved = cover;
    }
  }
}
`;
