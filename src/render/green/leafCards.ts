import * as THREE from 'three';
import { leafTexture } from '../photo/load';
import { LEAF_CELLS, LEAF_TEST, LEAF_NAMES, type Leaf } from '../photo/plan';

/**
 * Gull Britannia (canopy): the photographed sprigs on the leaf cards of the trees, the hedges and the grass. One sheet,
 * read by the shaders those things already have: no program of its own. It is fetched once the title is up and laid as
 * a file starts, as the photographed grounds are (../photo/load.ts); until then, on the Smooth preset, and wherever it
 * does not come, the cards keep the leaves the shader cuts for itself, whole.
 */
const blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
blank.needsUpdate = true;

export const LEAF_UNIFORMS = {
  uLeaves: { value: blank as THREE.Texture },
  /** 1 once the photographed sprigs are laid. */
  uLeavesOn: { value: 0 },
};

/** The wind on what grows (set by the woodland, still under reduced motion): the time, how hard, and which way it blows (scene x, z). */
export const GREEN_WIND = { uGreenTime: { value: 0 }, uGreenSway: { value: 0 }, uBlow: { value: new THREE.Vector2(1, 0) } };

let waiting: THREE.Texture | null = null;
let asked: Promise<void> | undefined;

/** Have the sheet fetched (once): after the grounds and by their rule (../photo/lay.ts), so never before the title is up nor on Smooth. */
export function fetchLeaves(): Promise<void> {
  return (asked ??= leafTexture().then((t) => {
    if (!t) return;
    t.anisotropy = 4;
    waiting = t;
  }));
}

/** Lay what has come: as a file starts, before its first frame. True if there was something to lay (the caller sends it to the card). */
export function layLeaves(): boolean {
  if (!waiting) return false;
  LEAF_UNIFORMS.uLeaves.value = waiting;
  LEAF_UNIFORMS.uLeavesOn.value = 1;
  waiting = null;
  return true;
}

export const leafIndex = (leaf: Leaf): number => LEAF_NAMES.indexOf(leaf);

/** Each sprig's own mean colour (linear, measured on the sheet): divided out, so that a tree keeps the colour its kind and its place give it. */
export const LEAF_MEAN: Record<Leaf, readonly [number, number, number]> = {
  sycamore: [0.091, 0.167, 0.022], oak: [0.089, 0.167, 0.028], ash: [0.099, 0.146, 0.034], beech: [0.099, 0.169, 0.036],
  elm: [0.074, 0.132, 0.024], hawthorn: [0.063, 0.087, 0.02], blackthorn: [0.077, 0.111, 0.026], hazel: [0.083, 0.168, 0.024],
  bramble: [0.081, 0.102, 0.029], ivy: [0.062, 0.116, 0.032], pine: [0.063, 0.082, 0.026], yew: [0.029, 0.047, 0.011],
  cypress: [0.045, 0.109, 0.022], palm: [0.103, 0.14, 0.045], grass: [0.05, 0.062, 0.016], bracken: [0.05, 0.085, 0.016],
};

/**
 * `leafSpray(p, r, kind, seed, dx, dy, size, tone, tilt)`: the sprigs on a card, `p` metres from its middle, `r` its half size in metres
 * and `kind` the sprig's number on the sheet. False between the leaves. `tone` is the leaf's colour over its sheet's mean
 * (about 1), `tilt` which way the sprig hangs. `size` is a sprig's own across. Three layers of sprigs, each on a grid turned its own
 * way (on level grids they stood in rows, and a crown read as a printed dot screen), one place in eight empty; a sprig is there or not, never cut, so the card's edge is leaves. The slopes are given: the grid jumps.
 */
export const LEAF_CARD_GLSL = /* glsl */ `
  uniform sampler2D uLeaves;
  uniform float uLeavesOn;
  const vec3 LEAF_MEAN[${LEAF_NAMES.length}] = vec3[](${LEAF_NAMES.map((n) => `vec3(${LEAF_MEAN[n].map((x) => x.toFixed(3)).join(', ')})`).join(', ')});
  float sHash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  /** (farwood) How many rows of sprigs are read on a card: fewer far off (a tree's own shader sets it). */
  int leafRows = 3;
  /** One sprig: \`f\` from its foot's middle, 0 … 1 both ways; the alpha tested. */
  bool leafAt(vec2 f, float kind, vec2 dx, vec2 dy, out vec3 tone) {
    if (f.x <= 0.004 || f.y <= 0.004 || f.x >= 0.996 || f.y >= 0.996) return false;
    float k = floor(kind + 0.5);
    vec2 cell = vec2(mod(k, ${LEAF_CELLS}.0), ${LEAF_CELLS - 1}.0 - floor(k / ${LEAF_CELLS}.0));
    vec4 s = textureGrad(uLeaves, (cell + f) / ${LEAF_CELLS}.0, dx / ${LEAF_CELLS}.0, dy / ${LEAF_CELLS}.0);
    if (s.a < ${LEAF_TEST.toFixed(2)}) return false;
    tone = s.rgb / LEAF_MEAN[int(k)];
    return true;
  }
  bool leafSpray(vec2 p, float r, float kind, float seed, vec2 dx, vec2 dy, float size, out vec3 tone, out vec2 tilt) {
    tilt = vec2(0.0);
    for (int g = 0; g < leafRows; g++) {
      float fg = float(g);
      float ga = seed * 2.7 + fg * 1.05;
      mat2 G = mat2(cos(ga), -sin(ga), sin(ga), cos(ga));
      vec2 off = vec2(fg * 0.37 + seed, fg * 0.61 + seed * 1.7);
      vec2 q = G * p / size + off;
      vec2 c = floor(q);
      float h = sHash(vec3(c, seed + fg * 7.0));
      // A sprig whose middle is past the card's ragged edge is not there at all.
      vec2 at = (c + 0.5 - off) * G * size;
      if (length(at) > r * (0.62 + 0.36 * fract(h * 5.7)) || fract(h * 23.7) < 0.12) continue;
      vec2 f = (fract(q) - 0.5) * G;
      float an = (h - 0.5) * 2.6 - 0.7 * at.x / r;
      float cs = cos(an), sn = sin(an);
      float big = (0.92 + 0.3 * fract(h * 7.1)) * size;
      mat2 turn = mat2(cs, -sn, sn, cs);
      if (leafAt(turn * f * size / big + 0.5, kind, turn * dx / big, turn * dy / big, tone)) {
        // The sprigs behind are in the shade of those before; each takes the sun its own way.
        tone *= (1.0 - 0.17 * fg) * (0.82 + 0.36 * fract(h * 3.3));
        tilt = vec2(fract(h * 11.3), fract(h * 17.9)) - 0.5;
        return true;
      }
    }
    return false;
  }
  /** The same sprigs laid over a surface near to, by the face it turns: \`p\` in metres in the world's frame. False in the dark between. */
  bool leafSkin(vec3 p, float kind, float seed, float size, out vec3 tone) {
    vec3 px = dFdx(p);
    vec3 py = dFdy(p);
    vec3 a = abs(cross(px, py));
    float d = max(length(px), length(py));
    vec2 s = a.y > max(a.x, a.z) ? p.xz : a.x > a.z ? p.zy : p.xy;
    vec2 tilt;
    return leafSpray(s, 1e6, kind, seed, vec2(d, 0.0), vec2(0.0, d), size, tone, tilt);
  }
`;

/**
 * `leafFan(q, kind, seed, dx, dy, tone, tilt)`: three sprigs fanned from the foot of a small card (q -1 … 1 across and up
 * it), for a hedge's shoots, a fern, a tuft of grass: life size on a card their own size.
 */
export const LEAF_FAN_GLSL = /* glsl */ `
  /** A tuft's blades: the sheet's own, from where they part, in two rows one before the other. */
  bool bladeFan(vec2 q, float seed, vec2 dx, vec2 dy, out vec3 tone) {
    float up = q.y * 0.5 + 0.5;
    for (int g = 0; g < 2; g++) {
      float h = sHash(vec3(seed, float(g) * 3.7, 2.1));
      // (A clump is wider than it is tall: more of the sheet across, and its foot a round one.)
      vec2 k = vec2(0.36 * (h < 0.5 ? 1.0 : -1.0), 0.19 + 0.03 * h);
      // Closer at the foot than at the tips.
      float x = q.x / (0.55 + 0.45 * up);
      if (abs(x) < 1.0 && up > 0.24 * x * x && leafAt(vec2(0.5 + (h - 0.5) * 0.3 + x * k.x, 0.2 + up * 2.0 * k.y), ${leafIndex('grass')}.0, dx * k, dy * k, tone)) {
        tone = mix(vec3(1.0), tone, 0.6) * (float(g) > 0.5 ? 0.85 : 1.0);
        return true;
      }
    }
    return false;
  }
  bool leafFan(vec2 q, float kind, float seed, vec2 dx, vec2 dy, out vec3 tone, out vec2 tilt) {
    tilt = vec2(0.0);
    for (int g = 0; g < 3; g++) {
      float fg = float(g);
      float h = sHash(vec3(seed, fg * 3.7, 1.3));
      float an = (fg - 1.0) * 0.5 + (h - 0.5) * 0.3;
      float cs = cos(an), sn = sin(an);
      float big = 1.3 + 0.3 * fract(h * 7.1);
      mat2 turn = mat2(cs, -sn, sn, cs);
      if (leafAt(turn * (q + vec2(0.0, 0.98)) / big + vec2(0.5, 0.0), kind, turn * dx / big, turn * dy / big, tone)) {
        tone *= (1.0 - 0.15 * fg) * (0.8 + 0.4 * fract(h * 3.3));
        tilt = vec2(fract(h * 11.3), fract(h * 17.9)) - 0.5;
        return true;
      }
    }
    return false;
  }
`;

/** Metres across a sprig as drawn on a card: about life size (LEAVES), a little under for a sycamore and over for the small-leaved kinds, which would only shimmer. */
export const SPRIG_M = 0.44;
