/**
 * Gull Britannia: (groundwork) open tar with its history, for the two shaders that lay it: the quays and yards (./paint.ts) and
 * the ways across them (src/render/roads.ts), which must be the same tar at the same place or there is an edge between them.
 *
 * It was one even grain from the gull's feet to the railing. A quay's tar is laid a strip at a time, each strip its own age;
 * it is opened for a main or a drain and closed again, square, with a band of bitumen brushed round the cut; it cracks, and the
 * worst cracks are run in with bitumen; it falls to its gullies and is dark and silted about them; lorries turning on it
 * polish two tracks; and grit lies in the slack along its edges. All of it is a rule of place (E, D705), and drawing only.
 *
 * Its tones come from two readings of the town's one tile of noise (../noiseTile.ts), which every lit material holds already
 * for the clouds' shade: they took the place of seven noises worked out by hand, which is what pays for the rest.
 */

/** Strips of tar are this wide (m), across the courses, and this long. */
export const STRIP = { wide: 4.4, long: 21 } as const;
/** A patch at most to each cell of this size (m), and the share of the cells that has one. */
export const PATCH = { cell: [6.1, 4.7], share: 0.4 } as const;
/** Trenches: a line at most to this many metres across the courses and along them, the share that is there, half its width (m). */
export const TRENCH = { across: 19, along: 29, share: 0.5, half: 0.23 } as const;
/** Gullies: one at most to a square of this side (m), and the share that has one. */
export const GULLY = { cell: 17, share: 0.55 } as const;

const f = (x: number): string => x.toFixed(4);

/** GLSL: the town's tile of noise, declared once however many of a program's parts read it (src/gull/view/cloudShade.ts has the same words). */
export const TILE_HEAD = /* glsl */ `
#ifndef TILE_DECLARED
#define TILE_DECLARED
uniform sampler2D uTile;
#endif
// The tile laid over \`size\` metres, at the level that suits a pixel of \`px\` metres: it may be read inside any branch.
vec4 gTile(vec2 p, float size, float px) { return textureLod(uTile, p / size, log2(max(px * 256.0 / size, 1.0))); }
`;

/**
 * GLSL: `openTar( p, q, qfw, px, near, edge, lie )`, a factor on the tar's own colour, of mean about 1: `p` the place, `q` the same
 * along and across the courses with its change a pixel `qfw`, `px` a pixel (m), `near` the fine tier, `edge` how far in from the tar's
 * edge (m). `lie`: how polished it is; how much of its chippings stand; how low it lies (for the water after rain).
 */
export const openTarGlsl = (hash: string): string => /* glsl */ `
vec3 openTar(vec2 p, vec2 q, vec2 qfw, float px, float near, float edge, out vec3 lie) {
  vec4 a = gTile(p, 37.0, 0.6 * px);
  vec4 b = gTile(p.yx + 3.1, 9.7, 0.6 * px);
  float fw = max(qfw.x, qfw.y);
  float ln = 1.0 - smoothstep(0.05, 0.3, min(qfw.x, qfw.y)); // a line's fade, by the better of its two footprints
  float t = 0.76 + 0.28 * a.r + 0.2 * b.g;
  // The strips, and the joint between two of them, ravelled.
  vec2 sq = vec2(q.x, q.y + 0.12 * (a.g - 0.5)) / vec2(${f(STRIP.long)}, ${f(STRIP.wide)});
  float sr = floor(sq.y);
  sq.x += ${hash}(vec2(sr, 61.0));
  float sh = ${hash}(vec2(floor(sq.x), sr) + 62.0);
  t *= 0.9 + 0.2 * sh;
  vec2 sd = (0.5 - abs(fract(sq) - 0.5)) * vec2(${f(STRIP.long)}, ${f(STRIP.wide)});
  vec2 sl = 1.0 - smoothstep(vec2(0.012), vec2(0.035) + qfw, sd - 0.03 * b.g);
  float seam = max(sl.x * 0.02 / (0.02 + qfw.x), sl.y * 0.03 / (0.03 + qfw.y));
  // A patch, square to the courses, or a trench: how far inside its edge this place is (m), and its tar's tone.
  vec2 pc = floor(q / vec2(${f(PATCH.cell[0])}, ${f(PATCH.cell[1])}));
  float ph = ${hash}(pc + 17.0);
  float in1 = -9.0;
  float tone = 1.0;
  if (ph < ${f(PATCH.share)}) {
    vec2 hs = vec2(0.4 + 1.5 * ${hash}(pc + 2.0), 0.35 + 0.95 * ${hash}(pc + 4.0));
    vec2 at = (pc + 0.5) * vec2(${f(PATCH.cell[0])}, ${f(PATCH.cell[1])}) + (vec2(${hash}(pc + 6.0), fract(ph * 91.7)) - 0.5) * (vec2(${f(PATCH.cell[0])}, ${f(PATCH.cell[1])}) - 2.0 * hs - 0.3);
    vec2 e = hs - abs(q - at);
    in1 = min(e.x, e.y);
    tone = ph < ${f(PATCH.share * 0.62)} ? 0.66 : 1.2;
  }
  float ty = floor(q.y / ${f(TRENCH.across)});
  float tx = floor(q.x / ${f(TRENCH.along)});
  vec2 th = vec2(${hash}(vec2(ty, 41.0)), ${hash}(vec2(tx, 43.0)));
  // A trench runs from one of the other lines' cells to the next, and stops.
  vec2 there = step(vec2(${hash}(vec2(tx, ty) + 47.0), ${hash}(vec2(tx, ty) + 53.0)), vec2(${f(TRENCH.share)}));
  vec2 td = ${f(TRENCH.half)} - abs(vec2(q.y - (ty + 0.15 + 0.7 * th.x) * ${f(TRENCH.across)}, q.x - (tx + 0.15 + 0.7 * th.y) * ${f(TRENCH.along)})) - 9.0 * (1.0 - there);
  float in2 = max(td.x, td.y);
  if (in2 > in1) { in1 = in2; tone = 0.76; }
  in1 += 0.05 * (b.g - 0.5);
  float inside = smoothstep(-0.5 * fw - 0.004, 0.5 * fw + 0.004, in1);
  float band = (1.0 - smoothstep(0.03, 0.045 + fw, abs(in1))) * 0.035 / (0.035 + 0.5 * fw);
  t *= mix(1.0, tone, inside);
  // Cracks along the line where the noise crosses a half, and in some strips the worst of them run in with bitumen.
  float open = (1.0 - inside) * near;
  float crack = open * (1.0 - smoothstep(0.004, 0.016 + 1.2 * px, abs(b.r - 0.5))) * smoothstep(0.55, 0.75, a.g) * 0.02 / (0.02 + 0.7 * px);
  float run = (1.0 - inside) * step(0.55, sh) * (1.0 - smoothstep(0.003, 0.008 + 0.3 * px, abs(a.r - 0.52))) * 0.05 / (0.05 + px);
  // Oil and old stains: round, of every size, darkest in the middle.
  t *= 1.0 - 0.34 * smoothstep(0.9, 0.99, a.b);
  // Where lorries turn: two tracks on a curve, polished, the stones pressed in.
  vec2 wc = floor(p / 23.0);
  vec2 wo = p - (wc + 0.35 + 0.3 * vec2(${hash}(wc + 71.0), ${hash}(wc + 72.0))) * 23.0;
  float wr = abs(length(wo) - 6.2 - 3.0 * ${hash}(wc + 73.0));
  float track = smoothstep(0.3, 0.1, abs(wr - 0.74)) * smoothstep(0.3, 0.6, a.r) * step(${hash}(wc + 74.0), 0.7);
  t *= 1.0 + 0.1 * track;
  // The fall to a gully, dark and damp about it, and the slack along the tar's own edge.
  vec2 dc = floor(p / ${f(GULLY.cell)});
  vec2 dd = p - (dc + 0.2 + 0.6 * vec2(${hash}(dc + 5.0), ${hash}(dc + 6.0))) * ${f(GULLY.cell)};
  float grate = step(${hash}(dc + 8.0), ${f(GULLY.share)});
  float fall = grate * smoothstep(3.4, 0.2, length(dd) + 1.6 * (a.g - 0.5));
  float slack = smoothstep(1.1, 0.05, edge + 0.6 * (b.r - 0.5));
  t *= 1.0 - 0.24 * fall * fall - 0.12 * slack;
  t *= 1.0 - (0.42 * seam + 0.4 * crack) * ln;
  vec3 c = vec3(t);
  // Bitumen, black, and dull but for the sun.
  c = mix(c, vec3(0.3, 0.3, 0.305), 0.8 * max(band, run) * ln);
  // Pale grit washed to the slack places and left there.
  c = mix(c, vec3(1.32, 1.3, 1.24), 0.5 * smoothstep(0.62, 0.92, b.g + 0.35 * slack - 0.3 * track + 0.2 * (a.r - 0.5)) * (1.0 - 0.8 * fall));
  // The grating: its frame and bars.
  dd = abs(dd);
  if (grate > 0.5 && dd.x < 0.34 && dd.y < 0.25) {
    float frame = min(step(0.27, dd.x) + step(0.18, dd.y), 1.0);
    float bars = 0.5 + 0.5 * step(0.5, fract(dd.x / 0.075));
    c = mix(vec3(0.107), vec3(0.127) * mix(bars, 1.6, frame), 1.0 - smoothstep(0.02, 0.06, px));
  }
  lie = vec3(track * near, 1.0 - 0.45 * track - 0.5 * max(band, run) * ln - 0.25 * inside * step(tone, 1.0), 0.1 * fall);
  return c;
}
`;
