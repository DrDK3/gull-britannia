import { PATINA_PARS_GLSL, patinaUniforms } from './patina'; // Gull Britannia: (patina)
import * as THREE from 'three';
import type { QuayWall } from '../sim/env/quays';

/** Below this (m ODN) the stone is wet and weedy (about mean high water, E). */
const WEED_ODN = 2.0;
/** The wall's foot, well below the lowest tide and the bed beside it (m ODN). */
const FOOT_ODN = -4;
/** Coping stones along the top: their width and thickness (m). */
const COPING_W = 0.9;
const COPING_T = 0.3;

/**
 * The towns' quay walls (src/sim/env/quays.ts) in rubble stone, as the owner's photographs show them along both
 * waterfronts: grey-brown stone, dark with weed below high water, and a course of lighter coping stones on top.
 * One mesh. Gull Britannia: the stone is drawn per fragment as coursed slate-stone rubble (long, thin, grey and
 * brown stones with dark joints), the coping as dressed granite blocks; uv is in metres (u along, v up).
 */
export function quayMesh(walls: readonly QuayWall[]): THREE.Mesh {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], n: number[], uva: number[][], ca: number[][]) => {
    for (const [p, t, k] of [[a, uva[0], ca[0]], [b, uva[1], ca[1]], [c, uva[2], ca[2]], [a, uva[0], ca[0]], [c, uva[2], ca[2]], [d, uva[3], ca[3]]] as [number[], number[], number[]][]) {
      pos.push(p[0]!, p[1]!, p[2]!);
      nor.push(n[0]!, n[1]!, n[2]!);
      uv.push(t[0]!, t[1]!);
      col.push(k[0]!, k[1]!, k[2]!);
    }
  };
  const tone = (y: number) => (y < WEED_ODN ? [0.5, 0.52, 0.42] : [1, 1, 1]);
  const coping = [1.35, 1.32, 1.25];
  // Gull Britannia: the quay furniture of 1967 (docs/1967/fabric.md, "Streets"): cast-iron bollards on the coping,
  // mooring rings let into the face, and iron ladders down to the water. Painted black, rusting (E: spacing).
  const IRON = [0.13, 0.13, 0.14];
  /** A box centred at (e, n), from y0 up h, half-sizes hu along (ue, un) and hv across. */
  const box = (e: number, n: number, y0: number, ue: number, un: number, hu: number, hv: number, h: number, c: number[]) => {
    const ve = un;
    const vn = -ue;
    const at = (a: number, b: number, y: number) => [e + ue * a + ve * b, y, -(n + un * a + vn * b)];
    const z = [[0, 0], [0, 0], [0, 0], [0, 0]];
    const cs = [c, c, c, c];
    const y1 = y0 + h;
    quad(at(-hu, -hv, y0), at(hu, -hv, y0), at(hu, -hv, y1), at(-hu, -hv, y1), [ve, 0, -vn].map((x) => -x), z, cs);
    quad(at(hu, hv, y0), at(-hu, hv, y0), at(-hu, hv, y1), at(hu, hv, y1), [ve, 0, -vn], z, cs);
    quad(at(hu, -hv, y0), at(hu, hv, y0), at(hu, hv, y1), at(hu, -hv, y1), [ue, 0, -un], z, cs);
    quad(at(-hu, hv, y0), at(-hu, -hv, y0), at(-hu, -hv, y1), at(-hu, hv, y1), [-ue, 0, un], z, cs);
    quad(at(-hu, -hv, y1), at(hu, -hv, y1), at(hu, hv, y1), at(-hu, hv, y1), [0, 1, 0], z, cs);
  };
  /** Positions every `step` m along the wall's whole length, offset by `first`, that fall in [s0, s0 + len). */
  const every = (s0: number, len: number, step: number, first: number) => {
    const out: number[] = [];
    for (let x = Math.ceil((s0 - first) / step) * step + first; x < s0 + len; x += step) if (x >= s0) out.push(x - s0);
    return out;
  };
  for (const w of walls) {
    let s = 0;
    for (let k = 1; k < w.line.length; k++) {
      const [ae, an] = w.line[k - 1]!;
      const [be, bn] = w.line[k]!;
      const len = Math.hypot(be - ae, bn - an);
      if (len < 1e-3) continue;
      // The face looks out over the water: the right of the line's direction (the land is on its left).
      const ue = (be - ae) / len;
      const un = (bn - an) / len;
      const ne = un;
      const nn = -ue;
      const n3 = [ne, 0, -nn];
      const top = w.top;
      // The face in two bands, weedy below high water and clean above.
      for (const [y0, y1] of [[FOOT_ODN, WEED_ODN], [WEED_ODN, top]] as [number, number][]) {
        if (y1 <= y0) continue;
        quad([ae, y0, -an], [be, y0, -bn], [be, y1, -bn], [ae, y1, -an], n3, [[s, y0], [s + len, y0], [s + len, y1], [s, y1]], [tone(y0), tone(y0), tone(y0), tone(y0)]);
      }
      // Coping: its outer face, then its top, reaching back over the filled quay.
      const oe = ne * 0.05;
      const on = nn * 0.05;
      const ie = -ne * COPING_W;
      const inn = -nn * COPING_W;
      const yT = top + COPING_T;
      quad([ae + oe, top, -(an + on)], [be + oe, top, -(bn + on)], [be + oe, yT, -(bn + on)], [ae + oe, yT, -(an + on)], n3, [[s, 100], [s + len, 100], [s + len, 100.3], [s, 100.3]], [coping, coping, coping, coping]);
      quad([ae + oe, yT, -(an + on)], [be + oe, yT, -(bn + on)], [be + ie, yT, -(bn + inn)], [ae + ie, yT, -(an + inn)], [0, 1, 0], [[s, 100.3], [s + len, 100.3], [s + len, 101.2], [s, 101.2]], [coping, coping, coping, coping]);
      if (w.plain) { s += len; continue; } // Gull Britannia: (kingswear7) a garden's wall
      // Bollards on the coping every 16 m, rings in the face every 8 m, a ladder every 48 m.
      for (const d of every(s, len, 16, 6)) {
        const e = ae + ue * d - ne * 0.5;
        const n = an + un * d - nn * 0.5;
        box(e, n, yT, ue, un, 0.13, 0.13, 0.5, IRON);
        box(e, n, yT + 0.5, ue, un, 0.18, 0.18, 0.08, IRON);
      }
      for (const d of every(s, len, 8, 2)) {
        const e = ae + ue * d + ne * 0.04;
        const n = an + un * d + nn * 0.04;
        const y = top - 0.55;
        box(e, n, y, ue, un, 0.03, 0.03, 0.12, IRON);
        box(e - ue * 0.11, n - un * 0.11, y - 0.24, ue, un, 0.02, 0.025, 0.24, IRON);
        box(e + ue * 0.11, n + un * 0.11, y - 0.24, ue, un, 0.02, 0.025, 0.24, IRON);
        box(e, n, y - 0.26, ue, un, 0.13, 0.025, 0.04, IRON);
      }
      for (const d of every(s, len, 48, 20)) {
        if (d < 0.6 || d > len - 0.6) continue;
        const e = ae + ue * d + ne * 0.08;
        const n = an + un * d + nn * 0.08;
        const foot = Math.max(FOOT_ODN + 2, -1.5);
        for (const side of [-0.22, 0.22]) box(e + ue * side, n + un * side, foot, ue, un, 0.025, 0.03, top + 0.6 - foot, IRON);
        for (let y = foot + 0.3; y < top; y += 0.3) box(e, n, y, ue, un, 0.22, 0.02, 0.03, IRON);
      }
      s += len;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aQuv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  // Gull Britannia: (the lead, C-16) the material's shader hook below is a closure of this function, and kept with it
  // were these four lists (12 MB of plain numbers) for as long as the walls were drawn.
  pos.length = nor.length = uv.length = col.length = 0;
  const mat = new THREE.MeshStandardMaterial({ color: 0x7a736a, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  mat.onBeforeCompile = (shader) => {
    patinaUniforms(shader); // Gull Britannia: (patina) the stone's age, by the rule the churches have
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aQuv;\nvarying vec2 vQuv;\nvarying vec3 vQp;\nvarying vec3 vQn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQuv = aQuv;\nvQp = transformed;\nvQn = objectNormal;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vQuv;
        varying vec3 vQp;
        varying vec3 vQn;
        float qHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        ${PATINA_PARS_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          vec2 q = vQuv;
          float fw = max(fwidth(q.x), fwidth(q.y));
          float fine = 1.0 - smoothstep(0.08, 0.25, fw);
          if (q.y > 99.0) {
            // Dressed granite coping blocks, 1.2 m long, paler, with thin joints. Gull Britannia: (surfaces)
            // each block its own grey, the outer arris worn round and darker, the joints fading to their
            // mean with range; a rust stain round each bollard's foot and down the face under it (every 16 m from 6).
            float bx = q.x / 1.2;
            float blk = floor(bx);
            float kB = 1.0 - smoothstep(0.02, 0.06, fw);
            float joint = mix(0.03, smoothstep(0.965, 0.99, fract(bx)), kB);
            float tone = mix(0.98, 0.92 + 0.12 * qHash(vec2(blk, 2.0)), 1.0 - smoothstep(0.3, 0.6, fw / 1.2));
            float arris = 1.0 - smoothstep(0.0, 0.07, abs(q.y - 100.3));
            diffuseColor.rgb *= vec3(1.1, 1.08, 1.04) * tone * (1.0 - 0.35 * joint) * (1.0 - 0.18 * arris);
            float bd = q.x - (floor((q.x - 6.0) / 16.0 + 0.5) * 16.0 + 6.0);
            float onTop = step(100.3, q.y);
            float rust = onTop * (1.0 - smoothstep(0.12, 0.45, length(vec2(bd, q.y - 100.8)))) + (1.0 - onTop) * (1.0 - smoothstep(0.06, 0.2, abs(bd)));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.09, 0.04), rust * 0.35);
          } else {
            // Coursed rubble of local slate-stone: thin courses 0.1 to 0.22 m high, stones 0.2 to 0.6 m long with
            // wavering joints, each its own grey-brown; dark recessed mortar; darker and greener towards the foot.
            // Gull Britannia: (surfaces) the joints and tones fade to their means by the pixel's footprint in the
            // courses (they crawled from 15 m), and a rust streak runs down the face from each ladder (48 m from 20).
            // Gull Britannia (streets; review T-13): the joints straight, not waved: close to (a swimming gull at 1 m)
            // the sine wobble read as melted crazy paving. Hand-laid instead: in courses of 0.17 m each stone its own
            // height (0.12 to 0.16 m) and length, sitting a little high or low in its course between its own bed and top
            // joints, its end joints leaning a little.
            float row = floor(q.y / 0.17);
            float ch = 0.17;
            float y = fract(q.y / ch);
            float len = 0.22 + 0.4 * qHash(vec2(row, 3.0));
            float x0 = q.x / len + qHash(vec2(row, 5.0)) * 7.0;
            float stone = floor(x0 + 0.18 * (y - 0.5) * (qHash(vec2(floor(x0), row + 11.0)) - 0.5));
            float x = x0 + 0.18 * (y - 0.5) * (qHash(vec2(stone, row + 11.0)) - 0.5);
            float fx = fract(x);
            float kY = 1.0 - smoothstep(0.35, 0.7, fwidth(q.y / ch));
            float kX = 1.0 - smoothstep(0.35, 0.7, fwidth(x));
            float k2 = kX * kY;
            float t = qHash(vec2(stone, row));
            vec3 tint = mix(vec3(1.0), vec3(1.05, 1.0, 0.93), step(0.6, qHash(vec2(row, stone + 9.0))) * k2);
            float topJ = 0.76 + 0.16 * qHash(vec2(row, stone + 4.0));
            float botJ = 0.07 * qHash(vec2(row, stone + 7.0));
            float jyw = max(fwidth(y), 1e-4);
            float jxw = max(fwidth(fx), 1e-4);
            float jEnd = smoothstep(0.93 - jxw, 0.95 + jxw, fx) + 1.0 - smoothstep(0.0, 0.02 + jxw, fx);
            float jBed = smoothstep(topJ - jyw, topJ + jyw, y) + 1.0 - smoothstep(botJ, botJ + jyw, y);
            float joint = mix(0.22, max(min(jEnd, 1.0) * kX, min(jBed, 1.0)), kY);
            // Gull Britannia: (shade) the stones nearer one another and the mortar less black: from a swimming gull's 3 m the
            // pattern was louder than the wall. The mean is as it was.
            float tone = mix(0.99, 0.89 + 0.2 * t, k2);
            vec2 sp = q * 12.0;
            float spK = (1.0 - smoothstep(0.25, 0.55, fwidth(sp.x))) * (1.0 - smoothstep(0.25, 0.55, fwidth(sp.y)));
            diffuseColor.rgb *= tint * tone * (1.0 - 0.4 * joint) * (0.96 + 0.08 * mix(0.5, qHash(floor(sp)), spK)) / 0.967;
            float ld = q.x - (floor((q.x - 20.0) / 48.0 + 0.5) * 48.0 + 20.0);
            float streak = (1.0 - smoothstep(0.15, 0.5, abs(ld))) * (0.6 + 0.4 * sin(q.x * 23.0 + q.y * 0.7));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.08, 0.04), streak * 0.25);
          }
          // Gull Britannia: (patina) lichen on the coping, runs and lime down the face, weed below the tide's mark as it was.
          vec2 aq = vec2(q.x, min(q.y, 99.0));
          vec3 qn = normalize(vQn);
          vec3 aged = stoneAge(diffuseColor.rgb, texture2D(uTile, (qn.y > 0.7 ? vQp.xz : aq) * 0.19), texture2D(uTile, aq * vec2(0.27, 0.019) + 0.17), texture2D(uTile, vec2(q.x, vQp.y) * 0.037 + 0.31), vQp, qn, fw);
          diffuseColor.rgb = mix(diffuseColor.rgb, aged, smoothstep(0.0, 1.0, vQp.y));
        }`,
      );
  };
  const m = new THREE.Mesh(g, mat);
  m.name = 'quay-walls';
  m.castShadow = m.receiveShadow = true;
  return m;
}
