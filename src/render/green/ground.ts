import * as THREE from 'three';

/**
 * What grows on the ground, painted into the terrain's shader after the satellite colours and the vendored
 * detail (src/render/dart.ts, terrainDetail): a one-line hook there calls `greenGround(shader)`.
 *
 *  - Lawns (the Royal Avenue Gardens, Coronation Park): close-mown, fresh green, mower stripes near to.
 *  - Vegetable plots behind the houses: red-brown Devon soil in rows of green.
 *  - Fields outside the towns, on gentle open ground (not wood, rock, roads or the foreshore): green fields as
 *    grazed pasture, pale straw ones as June hay lying in windrows, red-brown ones as ploughed Devon soil, and a
 *    shade along the picture's dark hedge lines, where townGreen.ts draws the hedgebanks themselves. The rows'
 *    directions are a hash (E). docs/1967/green.md.
 *
 * The mask (src/render/green/greenMask.ts) is set once it is built; until then nothing is painted.
 */
export const GREEN_UNIFORMS = {
  uGreen: { value: null as THREE.Texture | null },
  uGreenBox: { value: new THREE.Vector4(0, 0, 0, 0) },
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

const PAINT = /* glsl */ `
  #include <color_fragment>
  {
    vec2 gp = vec2(vGround.x, -vGround.z);
    vec4 gm = vec4(0.0);
    if (uGreenBox.z > 0.0) {
      vec2 guv = (gp - uGreenBox.xy) / uGreenBox.zw;
      if (guv.x > 0.0 && guv.y > 0.0 && guv.x < 1.0 && guv.y < 1.0) gm = texture2D(uGreen, guv);
    }
    // Fine detail (stripes, rows) only where a metre is bigger than a pixel or so.
    float gfine = 1.0 - smoothstep(0.25, 0.7, length(fwidth(gp)));
    float level = smoothstep(0.84, 0.92, vUpright) * (1.0 - tidal);
    // Lawns: mown in stripes along the gardens.
    float lawn = gm.r * smoothstep(0.84, 0.92, vUpright) * smoothstep(2.4, 3.0, vGround.y);
    float mow = step(0.5, fract(dot(gp, vec2(0.62, 0.78)) / 7.0));
    vec3 lawnCol = mix(vec3(0.085, 0.165, 0.04), vec3(0.105, 0.195, 0.05), mow * gfine) * (0.9 + 0.2 * tn);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * lawnCol, lawn * 0.92);
    // Vegetable plots: rows along e or n, a grass margin.
    float plot = gm.g * level * (1.0 - gm.r);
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
      // Pale, straw-coloured fields: June hay, cut and lying in windrows on the pale stubble.
      float row = smoothstep(0.22, 0.0, abs(fract(along / 4.6) - 0.5) - 0.1) * gfine;
      col = mix(col, diffuse * mix(vec3(0.15, 0.165, 0.065), vec3(0.2, 0.18, 0.075), row + 0.3 * (1.0 - gfine)) * (0.9 + 0.2 * tn), straw * 0.55);
      // Red-brown fields: ploughed Devon soil in furrows.
      float furrow = 0.88 + 0.18 * step(0.5, fract(along / 1.1)) * gfine;
      col = mix(col, diffuse * vec3(0.2, 0.085, 0.05) * (0.85 + 0.25 * tn) * furrow, soil * 0.7);
      // A darker band where the picture's hedges are (the hedgebanks themselves are drawn: townGreen.ts).
      col *= 1.0 - 0.12 * smoothstep(0.03, 0.08, dark);
      diffuseColor.rgb = mix(diffuseColor.rgb, col, open);
    }
    #endif
  }
`;

/** The hook: call at the end of the terrain material's onBeforeCompile, after its own replacements. */
export function greenGround(shader: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }): void {
  shader.uniforms.uGreen = GREEN_UNIFORMS.uGreen;
  shader.uniforms.uGreenBox = GREEN_UNIFORMS.uGreenBox;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform sampler2D uGreen;\nuniform vec4 uGreenBox;')
    .replace('#include <color_fragment>', PAINT);
}
