/**
 * Gull Britannia (agent portrait, O-118): what cloth, leather, skin and hair look like within a few metres, for the street's
 * people (./people.ts), the crews and the files' own people (src/gull/view/rig.ts castMaterial) alike: one rule in one
 * place. Worked in the shader on the triangles that are there, from where a point is on the body standing at rest; it adds
 * no texture and no attribute, and all of it is gone before it is finer than a pixel.
 *
 * A patch puts CLOSE_GLSL before its own function, starts from `pdRise = 0`, and hands the outcome on: `pdRough` to the
 * roughness, `pdTilt` to the normal. Heights are in metres off the skin.
 */

/**
 * A normal leaned by the slope of what stands on the surface: `d` is how much that rises (m) from this pixel to the next, across
 * and up the screen, as three.js reads a bump map. Taken from the shader's own derivatives it is good for soft shapes only; a
 * pattern with edges works its slope out (plumage.ts), or every edge is a row of blocks two pixels wide.
 */
export function tiltGLSL(name: string, maxStep: number): string {
  const s = maxStep.toFixed(4);
  return /* glsl */ `
vec3 ${name}(vec3 n, vec2 d) {
  vec3 tx = dFdx(-vViewPosition);
  vec3 ty = dFdy(-vViewPosition);
  vec3 r1 = cross(ty, n);
  vec3 r2 = cross(n, tx);
  float det = dot(tx, r1);
  vec3 g = sign(det) * (clamp(d.x, -${s}, ${s}) * r1 + clamp(d.y, -${s}, ${s}) * r2);
  float L = max(abs(det), 1e-9);
  g *= min(1.0, 0.7 * L / max(length(g), 1e-9)); // (never more than 35 degrees)
  return normalize(L * n - g);
}
`;
}

/** What a cloth is woven of (pdWeave): the look and the seed choose for the street, the coat for the cast. */
export const CLOTH = { cotton: 0, tweed: 1, serge: 2, knit: 3, oilskin: 4, greatcoat: 5 } as const;

export const CLOSE_GLSL = /* glsl */ `
float pdRise = 0.0;
float pdRough = 0.86;
float pdHash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float pdNoise(vec2 q) {
  vec2 i = floor(q);
  vec2 f = fract(q);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(pdHash(i), pdHash(i + vec2(1.0, 0.0)), f.x), mix(pdHash(i + vec2(0.0, 1.0)), pdHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// 1 on a line of half-width w at signed distance d, softened by the pixel's footprint fw.
// A line thinner than a pixel is drawn a pixel wide and as much fainter, so it neither vanishes nor crawls.
float pdLine(float d, float w, float fw) { float W = max(w, 0.6 * fw); return (w / W) * (1.0 - smoothstep(W, W + 1.5 * fw, abs(d))); }
// 1 inside a disc of radius r about the origin.
float pdDot(vec2 d, float r, float fw) { float R = max(r, 0.6 * fw); return (r * r) / (R * R) * (1.0 - smoothstep(R, R + 1.5 * fw, length(d))); }
${tiltGLSL('pdTilt', 0.006)}
// The cloth's own grain (CLOTH), st in metres along the surface. "fine" is 1 where a pixel is a few millimetres.
vec3 pdWeave(vec3 col, vec2 st, float kind, float fine, float near) {
  float nap = pdNoise(st * 420.0) * 0.5 + pdNoise(st * 140.0) * 0.5;
  float worn = pdNoise(st * 9.0 + 3.0) - 0.5;
  col *= 1.0 + 0.08 * worn * near;
  if (kind < 0.5) {
    // Cotton: a plain weave, a little creased.
    col *= 1.0 + (nap - 0.5) * 0.12 * fine;
    pdRise += 0.0011 * near * pdNoise(st * vec2(46.0, 30.0));
    pdRough = 0.84;
  } else if (kind < 1.5) {
    // Tweed: a herringbone, flecked.
    float row = st.x * 38.0;
    float bone = abs(fract(st.y * 150.0 + abs(fract(row) - 0.5) * 6.0) - 0.5) * 2.0;
    float fleck = step(0.93, pdHash(floor(st * 300.0)));
    col *= 1.0 + ((bone - 0.5) * 0.34 + (nap - 0.5) * 0.2) * fine;
    col = mix(col, col * 1.5 + 0.05, fleck * 0.35 * fine);
    pdRough = 0.92;
  } else if (kind < 2.5) {
    // Serge: a fine twill on the slant, worn to a dull shine where it is rubbed.
    float twill = abs(fract((st.x + st.y) * 190.0) - 0.5) * 2.0;
    col *= 1.0 + ((twill - 0.5) * 0.16 + (nap - 0.5) * 0.1) * fine;
    pdRough = 0.8 - 0.1 * clamp(worn * 2.0, 0.0, 1.0);
  } else if (kind < 3.5) {
    // Knitted: ribs of stitches, each a little v.
    float across = st.x / 0.0075;
    float v = fract(st.y / 0.0065 + abs(fract(across) - 0.5) * 1.1);
    float rib = abs(fract(across) - 0.5) * 2.0;
    col *= 1.0 - fine * (0.2 * rib * rib + 0.14 * smoothstep(0.6, 1.0, v));
    pdRise += 0.0012 * fine * (1.0 - rib * rib);
    pdRough = 0.94;
  } else if (kind < 4.5) {
    // Oilskin: no weave to be seen, a wet shine, cracked where it folds.
    col *= 1.0 - 0.18 * near * smoothstep(0.62, 0.8, pdNoise(st * vec2(60.0, 24.0)));
    pdRise += 0.0016 * near * pdNoise(st * vec2(34.0, 20.0));
    pdRough = 0.42;
  } else {
    // A greatcoat's cloth: thick, felted, hairy.
    col *= 1.0 + (nap - 0.5) * 0.26 * fine;
    pdRise += 0.0008 * fine * nap;
    pdRough = 0.95;
  }
  return col;
}
// Cloth that hangs: upright folds round the body, none at "high", deepest (m) at "low". Whole numbers of them, so that they meet behind.
float pdHang(vec3 p, float high, float low, float deep, float seed, float near) {
  float d = clamp((high - p.y) / max(high - low, 0.01), 0.0, 1.0);
  float a = atan(p.x, -p.z);
  float lean = 3.0 * pdNoise(p.xz * 7.0 + seed * 31.0) + 1.6 * p.y;
  float s = 0.6 * sin(a * 9.0 + lean + seed * 40.0) + 0.4 * sin(a * 16.0 - lean * 1.7 + seed * 17.0);
  pdRise += deep * d * s * near;
  return 1.0 + 0.16 * d * s * near;
}
// Cloth pulled across a trunk: long soft folds from the arms' pits down towards the waist.
float pdDrag(vec3 p, float seed, float near) {
  float s = pdNoise(vec2((abs(p.x) * 1.3 + p.y) * 17.0 + seed * 23.0, (abs(p.x) - p.y * 0.8) * 5.0 + p.z * 4.0)) - 0.5;
  pdRise += 0.0075 * s * near;
  return 1.0 + 0.16 * s * near;
}
// Cloth crushed in the crook of a joint: "along" metres from it, "bend" 0 straight to 1 doubled, "inner" 1 inside the crook.
float pdCrook(float along, float across, float bend, float inner, float near) {
  float w = exp(-along * along * 190.0) * (0.25 + 0.75 * bend) * (0.3 + 0.7 * inner);
  float s = sin(along * 135.0 + 7.0 * pdNoise(vec2(across * 24.0, along * 16.0)) + across * 40.0);
  pdRise += 0.0034 * w * s * near;
  return 1.0 - near * w * (0.12 - 0.12 * s);
}
// Polished leather: darker at the welt, dull with dust at the toe and creased across where the foot bends.
vec3 pdLeather(vec3 col, vec3 p, float fw, float near) {
  col *= 1.0 - 0.45 * near * pdLine(p.y - 0.013, 0.0016, fw);
  col += 0.03 * near * smoothstep(0.045, 0.012, p.y) * pdNoise(p.xz * 60.0);
  float vamp = smoothstep(0.03, 0.0, abs(p.z + 0.07)) * smoothstep(0.035, 0.05, p.y) * step(p.y, 0.11);
  pdRise += 0.0012 * near * vamp * sin(p.z * 520.0 + p.x * 60.0);
  pdRough = mix(0.6, 0.38, near);
  return col;
}
// Skin: never one colour; a shine on what stands out.
vec3 pdSkin(vec3 col, vec3 p, float near) {
  float m = pdNoise(p.xy * 55.0 + p.z * 40.0) - 0.5;
  pdRough = 0.66;
  return col * (1.0 + near * m * vec3(0.05, 0.09, 0.09));
}
// The head's skin beside its features, on the street's own head (bodyShape.ts STREET_HEAD): the hollows of the ears, the shade
// under the jaw and the lower lip, and the shade a hat's brim keeps on the brow and the eyes (brim: 0 bare to 1).
vec3 pdHead(vec3 col, vec3 p, float brim, float fw, float near) {
  float front = smoothstep(-0.02, -0.06, p.z);
  col *= 1.0 - 0.3 * near * smoothstep(1.478, 1.455, p.y);
  vec2 er = vec2((p.z - 0.012) / 0.0095, (p.y - 1.5785) / 0.017);
  float eared = step(0.0835, abs(p.x)) * near;
  col *= mix(vec3(1.0), vec3(1.06, 0.88, 0.84) * (1.0 - 0.42 * exp(-dot(er, er) * 1.4)), eared);
  vec2 lq = vec2(p.x / 0.018, (p.y - 1.5165) / 0.0045);
  col *= 1.0 - 0.16 * near * front * exp(-dot(lq, lq));
  vec2 nq = vec2(p.x / 0.011, (p.y - 1.5555) / 0.011);
  col = mix(col, col * vec3(1.07, 0.9, 0.87), 0.6 * near * front * exp(-dot(nq, nq)));
  col *= 1.0 - 0.34 * brim * front * smoothstep(1.572, 1.628, p.y);
  return col;
}
// A hand: the creases over the knuckles and the finger's middle joint, a nail. y0 is the wrist's height, k the hand's size.
vec3 pdHand(vec3 col, vec3 p, float x0, float y0, float k, float fw, float near) {
  float down = (y0 - p.y) / k;
  float back = step(0.0, (p.x - x0) * sign(x0));
  float s = 0.2 * pdLine(down - 0.072, 0.0014, fw) + 0.16 * pdLine(down - 0.1, 0.0011, fw);
  col *= 1.0 - near * back * s;
  col *= mix(vec3(1.0), vec3(1.04, 0.92, 0.9), near * smoothstep(0.06, 0.075, down));
  col = mix(col, col * vec3(1.14, 1.02, 1.0) + 0.02, 0.6 * near * back * smoothstep(0.113, 0.117, down));
  return col;
}
// Hair in locks: strands from the crown, a sheen across them where they turn over the head, a parting with the scalp in it.
vec3 pdHair(vec3 col, vec3 p, float parting, float fw, float near) {
  float a = atan(p.x, p.z);
  float strands = pdNoise(vec2(a * 46.0, p.y * 90.0)) * 0.6 + pdNoise(vec2(a * 140.0, p.y * 30.0)) * 0.4;
  float lock = pdNoise(vec2(a * 13.0 + p.y * 24.0, p.y * 22.0));
  col *= 0.8 + 0.4 * mix(0.5, strands * 0.65 + lock * 0.35, near);
  pdRise += near * (0.0035 * lock + 0.0009 * strands);
  float part = pdLine(p.x - 0.03, 0.0016, fw) * step(1.645, p.y) * smoothstep(0.035, -0.02, p.z) * near * parting;
  col = mix(col, col * 0.5 + vec3(0.13, 0.085, 0.06), 0.75 * part);
  pdRough = mix(0.8, 0.56, near);
  return col;
}
`;
