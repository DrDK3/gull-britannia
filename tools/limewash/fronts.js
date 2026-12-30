/* global g */
// The page's side of the fronts' measure (agent limewash): FRONTS=1 SWAP=tools/limewash/fronts.js … tools/cinema/frames.cjs.
// Puts a switch in the houses' own shader: window.LW(0) the picture, LW(1) which front a pixel is (red its seed, green its
// finish and the way it looks, blue 200 on plain walling alone; a roof is 100 in both), LW(2) its colour with no light on it (square root).
(() => {
  const mats = new Set();
  g.view.scene.traverse((o) => { if (o.isMesh && (o.name === 'buildings' || o.parent?.name === 'buildings')) mats.add(o.material); });
  const uLw = { value: 0 };
  window.LW = (v) => { uLw.value = v; };
  for (const m of mats) {
    const before = m.onBeforeCompile;
    m.onBeforeCompile = function (s, r) {
      before.call(this, s, r);
      s.uniforms.uLw = uLw;
      const mark = 'winLit = max(winLit, shopLit);';
      if (!s.fragmentShader.includes(mark)) throw new Error('fronts.js: the mark is gone');
      s.fragmentShader = s.fragmentShader
        .replace(mark, `${mark}
          float lwPlain = step(max(max(inWin, door), max(clamp(sillBand + sillLit + sillDark, 0.0, 1.0), max(shopGlass, blocked))), 0.02) * step(0.99, shopZoneK) * (underWall ? 0.0 : 1.0);
          float lwBear = mod(floor(atan(wN.z, wN.x) * 2.5465 + 0.5), 16.0);
          lwId = vec4((seed + 1.0) / 255.0, (min(fin, 7.0) * 16.0 + lwBear + 128.0) / 255.0, lwPlain > 0.5 ? 200.0 / 255.0 : 0.0, 1.0);`)
        .replace('float rSeed = floor(vFace.z + 0.5);', 'float rSeed = floor(vFace.z + 0.5); lwId = vec4((rSeed + 1.0) / 255.0, 100.0 / 255.0, 100.0 / 255.0, 1.0);')
        .replace('#include <common>', '#include <common>\nuniform float uLw;\nvec4 lwId = vec4(0.0);\n');
      const end = s.fragmentShader.lastIndexOf('}');
      s.fragmentShader = `${s.fragmentShader.slice(0, end)}
  if (uLw > 1.5) gl_FragColor = vec4(sqrt(clamp(diffuseColor.rgb, 0.0, 1.0)), 1.0);
  else if (uLw > 0.5) gl_FragColor = lwId;
}`;
    };
    m.customProgramCacheKey = () => 'limewash-fronts';
    m.needsUpdate = true;
  }
})();
