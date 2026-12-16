import * as THREE from 'three';

/**
 * Gull Britannia: (craft) a moored boat's line to her buoy. The owner, 16 December 2026: "Please improve graphic
 * fidelity of all boats"; a boat on a mooring with no line to it reads as adrift. Each buoy of the harbour's moorings
 * (src/render/dart.ts buildMoorings) is drawn with its line, in the buoys' one instanced mesh (no draw call of its
 * own): the line runs from the buoy to the boat's stem head (on a trot, to the nearer end of her), and the instance's
 * matrix stretches it to its length while the shader keeps the buoy round. Drawing only: a buoy and its line are not
 * solid, as the buoy never was.
 *
 * Frame: the floating group's (x east, y up from the water, z = −n).
 */

/** The line's radius (m): a mooring pennant of about 20 mm rope, drawn a little stouter to be seen from the air. */
export const LINE_R = 0.03;
/** The stem head's height over the water, as a share of a boat's length (the fleet's models: about 1.05 m on 10 m). */
export const STEM_HEAD = 0.105;
/**
 * Each type's stem head over the water, as a share of her length, in FLEET_67's order (measured from the drawn models,
 * built 10 m long: tests/gull/craft.test.ts holds each to its model). A dinghy's sheer stands higher for her length
 * than a cutter's, and a line made fast at the cutter's height hung over her bow.
 */
export const STEM_HEADS_67: readonly number[] = [
  0.11, 0.11, 0.11, 0.113, 0.113, 0.113, 0.11, 0.11, 0.113, 0.125, 0.125, 0.14, 0.16, 0.16, 0.16, 0.175, 0.175, 0.155, 0.14, 0.14, 0.113,
];

/** The rope's colour (sRGB): weathered manila. */
export const ROPE = 0x6b5e45;

/** The buoy (radius 0.3 m, at the origin) and its line (along +z from 0 to 1), with `aLine` 0 on the buoy and 1 on the line. */
export function buoyWithLine(): THREE.BufferGeometry {
  const ball = new THREE.SphereGeometry(0.3, 10, 8).toNonIndexed();
  const line = new THREE.CylinderGeometry(LINE_R, LINE_R, 1, 5, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2).toNonIndexed();
  const out = new THREE.BufferGeometry();
  const pos: number[] = [];
  const nor: number[] = [];
  const flag: number[] = [];
  for (const [g, f] of [[ball, 0], [line, 1]] as const) {
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      flag.push(f);
    }
  }
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('aLine', new THREE.Float32BufferAttribute(flag, 1));
  out.computeBoundingSphere();
  return out;
}

/** The buoys' material, taught to keep the buoy round while its instance stretches the line, and the line rope-coloured. */
export function buoyLineMaterial(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const rope = new THREE.Color(ROPE);
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute float aLine;\nvarying float vLine;\n' + shader.vertexShader
      .replace(
        '#include <beginnormal_vertex>',
        ['#include <beginnormal_vertex>', 'vLine = aLine;', '#ifdef USE_INSTANCING', 'float lineLen = max(length(instanceMatrix[2].xyz), 1e-3);', 'if (aLine < 0.5) objectNormal.z *= lineLen;', '#endif'].join('\n'),
      )
      .replace('#include <begin_vertex>', ['#include <begin_vertex>', '#ifdef USE_INSTANCING', 'if (aLine < 0.5) transformed.z /= lineLen;', '#endif'].join('\n'));
    shader.fragmentShader = 'varying float vLine;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(${rope.r.toFixed(4)}, ${rope.g.toFixed(4)}, ${rope.b.toFixed(4)}), vLine);`,
    );
  };
  m.customProgramCacheKey = () => 'buoy-line-v1';
  return m;
}

/** Where a buoy's line is made fast aboard: the stem head (`end` 1) or the stern (−1) of a boat at (e, n) heading `heading`, `l` long, her stem head `head` × l over the water (STEM_HEADS_67). */
export function lineFast(e: number, n: number, heading: number, l: number, end: 1 | -1, head = STEM_HEAD): THREE.Vector3 {
  const d = end * (l / 2 - 0.05 * l / 10);
  return new THREE.Vector3(e + Math.sin(heading) * d, head * l, -(n + Math.cos(heading) * d));
}

const Z = new THREE.Vector3(0, 0, 1);
const tmpQ = new THREE.Quaternion();
const tmpD = new THREE.Vector3();
const tmpS = new THREE.Vector3();

/** The instance matrix of a buoy at (e, n) on the water (y 0.05) with its line to `to` (the floating group's frame). */
export function buoyLineMatrix(out: THREE.Matrix4, e: number, n: number, to: THREE.Vector3 | undefined): THREE.Matrix4 {
  const from = new THREE.Vector3(e, 0.05, -n);
  if (!to) return out.makeTranslation(from.x, from.y, from.z).multiply(new THREE.Matrix4().makeScale(1, 1, 1e-3));
  tmpD.subVectors(to, from);
  const len = Math.max(1e-3, tmpD.length());
  tmpQ.setFromUnitVectors(Z, tmpD.multiplyScalar(1 / len));
  return out.compose(from, tmpQ, tmpS.set(1, 1, len));
}
