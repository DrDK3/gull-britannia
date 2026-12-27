import * as THREE from 'three';
import { DETAIL_GLSL, detailNear, readDetail, TILT_BY_GLSL, WET_GROUND } from './detail'; // Gull Britannia: (paving)
import { stonesGlsl } from './grain';
import { GROUND_UNIFORMS } from './uniforms';

/**
 * Gull Britannia (groundeye; W-15, X-8, D168): the vehicle ferries' slips, painted. The ramp itself (`buildSlipways`,
 * src/render/dart.ts) is as it was; it was one flat cream sheet over the ribbed concrete the ground's mask paints under
 * it. Now it is pitched stone in courses across the slip, one course in four laid proud for a grip, two lanes worn pale by the
 * cars, a granite margin down each side, dark and green below high water and wet at the tide. The sheets of about 1904
 * and 1960 give the slips' lines and no surface; pitched stone is an assumption (docs/1967/groundeye.md).
 *
 * The geometry gives `aSlip`: metres down the slip, metres across it from its middle, and half its width.
 */
export function slipMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uDetail = GROUND_UNIFORMS.uDetail; // Gull Britannia: (paving)
    shader.uniforms.uDetailTile = GROUND_UNIFORMS.uDetailTile; // Gull Britannia (swatch)
    shader.uniforms.uWet = GROUND_UNIFORMS.uWet;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aSlip;\nvarying vec3 vSlip;\nvarying vec2 vSlipH;')
      // Height above datum, and above the tide (the fixed scenery's group sits at -waterLevel).
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSlip = aSlip;\nvSlipH = vec2(transformed.y, (modelMatrix * vec4(transformed, 1.0)).y);');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vSlip;
        varying vec2 vSlipH;
        float slHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float slNoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(slHash(i), slHash(i + vec2(1.0, 0.0)), u.x), mix(slHash(i + vec2(0.0, 1.0)), slHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        float slJoint(float x, float hw, float fw) {
          float d = abs(fract(x + 0.5) - 0.5);
          float w = max(hw, fw);
          return mix((1.0 - smoothstep(w - fw, w + fw, d)) * (hw / w), 2.0 * hw, smoothstep(0.25, 0.5, fw));
        }
        ${stonesGlsl('slHash')}
        ${DETAIL_GLSL}
        ${TILT_BY_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        // Gull Britannia: (paving) the lie of the stones, along the slip and across it (./detail.ts).
        vec2 slLie = vec2(0.0);
        float gHigh = 0.5;
        float gPool = 0.0;
        float gPaved = 1.0;
        vec2 slDx = dFdx(vSlip.xy);
        vec2 slDy = dFdy(vSlip.xy);
        float gNear = ${detailNear('length(vViewPosition)')};
        {
          vec2 sp = vSlip.xy;
          vec2 sfw = max(fwidth(sp), vec2(1e-4));
          float mpp = length(sfw);
          float near = 1.0 - smoothstep(16.0, 26.0, length(vViewPosition));
          float mid = 1.0 - smoothstep(50.0, 80.0, length(vViewPosition));
          float ry = sp.x / 0.15 + 0.15 * (slNoise(sp * vec2(0.7, 0.9)) - 0.5);
          float row = floor(ry);
          float len = 0.24 + 0.14 * slHash(vec2(row, 3.0));
          float sx = sp.y / len + 7.0 * slHash(vec2(row, 9.0));
          vec2 id = vec2(floor(sx), row);
          float k = near * (1.0 - smoothstep(0.25, 0.6, min(sfw.x / 0.15, sfw.y / len)));
          float j = max(slJoint(ry, 0.09, sfw.x / 0.15), slJoint(sx, 0.045, sfw.y / len));
          vec3 c = vec3(0.142, 0.134, 0.12) * (0.84 + 0.32 * slNoise(sp * 0.5)) * (0.8 + 0.4 * mix(0.5, slHash(id), k));
          c = mix(c, c * vec3(1.1, 1.0, 0.88), step(0.75, slHash(id + 4.0)) * k);
          c *= gGrain(sp * 80.0, 0.4, near * (1.0 - smoothstep(0.35, 0.9, mpp * 80.0)));
          // One course in four proud, for a grip: its lower edge shades the next.
          float proud = step(3.0, mod(row, 4.0));
          c *= 1.0 + (0.1 * proud - 0.22 * step(mod(row, 4.0), 0.5) * (1.0 - smoothstep(0.0, 0.5, fract(ry)))) * (1.0 - smoothstep(0.2, 0.5, sfw.x / 0.15));
          // Worn by wheels, a car's track wide, either side of each lane's middle; oil down between them.
          float lane = abs(abs(sp.y) - vSlip.z * 0.48);
          float track = smoothstep(0.42, 0.1, abs(lane - 0.62));
          c *= 1.0 + mid * (0.13 * track - 0.16 * smoothstep(0.4, 0.05, lane) * slNoise(vec2(sp.x * 0.7, sp.y * 2.5)));
          c *= 1.0 - 0.55 * j * (1.0 - 0.4 * track * mid);
          // A patch where the stone was lost and made good in tar and mortar.
          float mend = smoothstep(0.76, 0.8, slNoise(sp * 0.42 + 19.0)) * mid;
          c = mix(c, vec3(0.105, 0.1, 0.092) * (0.9 + 0.2 * slNoise(sp * 6.0)), mend * 0.8);
          // The margin: granite kerbs down each side.
          float edge = vSlip.z - abs(sp.y);
          vec3 kerbC = vec3(0.235, 0.228, 0.212) * (0.88 + 0.2 * slHash(vec2(floor(sp.x / 1.1), sign(sp.y)))) * (1.0 - 0.5 * slJoint(sp.x / 1.1, 0.012, sfw.x / 1.1));
          c = mix(c, kerbC, (1.0 - smoothstep(0.32 - sfw.y, 0.32 + sfw.y, edge)) * 0.85);
          c *= 1.0 - 0.45 * slJoint(clamp((edge - 0.32) * 2.0, -0.5, 0.5), 0.03, 2.0 * sfw.y);
          // Weed and slime below high water, thickest in the joints and off the wheels' tracks; wet at the tide's edge.
          float n = slNoise(sp * vec2(1.1, 0.7) + 3.0);
          float weed = smoothstep(2.1, 1.1, vSlipH.x + 0.7 * (n - 0.5));
          vec3 weedC = mix(vec3(0.034, 0.04, 0.02), vec3(0.055, 0.075, 0.026), slNoise(sp * 3.1));
          c = mix(c, weedC, weed * (0.62 + 0.3 * j - 0.3 * track * mid));
          c *= 1.0 - 0.35 * smoothstep(0.75, 0.05, vSlipH.y - 0.4 * (n - 0.5));
          if (gNear > 0.0) {
            vec4 ds = ${readDetail('stone', 'sp', 'slDx', 'slDy')};
            vec2 se = 2.0 * vec2(fract(ry), fract(sx)) - 1.0;
            slLie = -0.05 * se * se * se / vec2(0.15, len) * k + vec2(0.22 * proud * (1.0 - weed), 0.0) * k + 0.8 * ds.xy;
            slLie *= gNear;
            c *= 1.0 + 1.3 * ds.w * gNear;
            gHigh = ds.z * (1.0 - j);
          }
          c *= 1.0 - gDrench * (0.3 + 0.16 * (1.0 - gHigh));
          diffuseColor.rgb = c;
        }`,
      )
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n        ${WET_GROUND}`)
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        if (gNear > 0.0) normal = gTiltBy(normal, vec2(dot(slLie, slDx), dot(slLie, slDy)));`,
      );
  };
  return m;
}
