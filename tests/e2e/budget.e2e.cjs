// End-to-end: the frame budget. At fixed views, on Balanced (cascaded shadows, the water's reflection) and on
// Performance, a frame's draw calls and triangles (all passes together: the view, the shadow maps, the reflection)
// stay under caps set about 10% above what the scenery cost when they were set (docs/perf/budget-after.md). A change
// that blows the budget fails here; read where the cost went with tools/budget.cjs, and either win it back or, if
// the cost is worth it, raise the cap here with a line in the report saying why.
//
// Also: the view draws something (a broken shader draws nothing and is cheap), and no shader fails to compile.
//
// And, since this is the suite that opens the real town on both presets: every bench drawn on the street stands where
// the baked collision has one. The bake is taken at full detail and is the same for every player, so a bench the lower
// preset plans elsewhere is one a gull lands through, with an unseen one beside it; and a change to the people's plan
// without a bake fails here on both (CLAUDE.md, "The street's solid things must not depend on the preset").
//
// Counts do not depend on the machine or the picture's size, so this is drawn small and is as reliable on CI's
// software renderer as on a graphics card. About five minutes here (311 s on 3 December 2026).
//
//   node tests/e2e/budget.e2e.cjs <url>
const { launch, tally, waitFor, watchShaders } = require('./lib.cjs');
const { prepare, measure, totals, place } = require('../../tools/budget/views.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

/**
 * Caps per preset and view: draw calls and triangles per frame, all passes.
 *
 * 12 December 2026 (the lead): Performance s05's triangles were raised from 3.65 M to 3.70 M for a day. Kingswear's
 * long outlines drawn as houses (agent kingswear4; the fifth review's K-3) took the view from 3.64 M to 3.66 M: the
 * new roofs were drawn into Dartmouth's shadow map from across the river. The cap is back at 3.65 M: a tile of a
 * town-wide mesh is now culled by its box as well as its sphere (tileInFrustum, src/render/shadowCull.ts), which took
 * this view to 3.54 M (s08 4.07 to 3.98 M, m1 4.02 to 3.96 M, m6 3.88 to 3.86 M) with the pictures the same. The
 * view has still crept from 3.37 M since the caps were set (docs/perf/budget-after.md): what reaches a cap wins
 * triangles back, and reports/backlog.md (P-5) says where they are.
 *
 * 27 December 2026 (agent encore): File 9's lighter off Warfleet, the frame its shot is watched in, is capped too, 10% over
 * what this suite measured there on CI: 533 calls and 3.44 M on Performance, 1,882 and 13.33 M on Balanced.
 *
 * 28 December 2026 (agent windscreen): the New Ground's cars from a gull's height, 10% over what the view cost before the
 * cars had insides: 472 calls and 3.01 M on Performance, 883 and 6.32 M on Balanced.
 */
const CAPS = {
  performance: {
    s05_town_roofs_oblique: { calls: 435, tris: 3.65e6 },
    s08_lower_ferry: { calls: 730, tris: 4.15e6 },
    m1_opening: { calls: 595, tris: 4.2e6 },
    m6_opening: { calls: 520, tris: 4.05e6 },
    m9_lighter: { calls: 585, tris: 3.78e6 },
    x4_new_ground_near: { calls: 520, tris: 3.31e6 },
  },
  balanced: {
    s05_town_roofs_oblique: { calls: 1000, tris: 8.8e6 },
    s08_lower_ferry: { calls: 1370, tris: 8.75e6 },
    m1_opening: { calls: 1750, tris: 11.65e6 },
    m6_opening: { calls: 1990, tris: 13.9e6 },
    m9_lighter: { calls: 2070, tris: 14.65e6 },
    x4_new_ground_near: { calls: 970, tris: 6.95e6 },
  },
};
/** (the lead, D662) Views whose light casts no shadow: File 6's late dusk (src/gull/view/night6.ts; SunLight.set). */
const NO_SHADOW = new Set(['m6_opening']);
/** The view itself draws at least this much (a town with no houses is cheap and wrong). */
const FLOOR = { calls: 150, tris: 1e6 };

/** The Balanced preset's options (src/render/graphics.ts), stored before the load. */
const BALANCED = { resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false };

/**
 * The game at its title screen (asked from here, with lib's waitFor). Drawn small, so the URL carries `play`: a window
 * under 560 px is otherwise shown the landing page, and the game is never started.
 */
async function openAt(browser, query, stored) {
  const context = await browser.newContext({ viewport: { width: 480, height: 270 } });
  // The preset's options in storage before the page loads, as a player who was given that preset has them: a software
  // renderer is given Smooth, which draws no mirror in the water, and options applied after the load miss the first
  // frames (E-30: the first mirror was refused by the graphics library on Balanced, and nothing here loaded on it).
  if (stored) {
    await context.addInitScript((json) => {
      try {
        localStorage.setItem('gull-britannia.graphics.v1', json);
      } catch {
        // No storage: the options are applied after the load, as before.
      }
    }, JSON.stringify(stored));
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  watchShaders(page, errors);
  // The photographs are fetched by a worker, so the page's own list of resources has none of them.
  const photos = [];
  context.on('request', (r) => r.url().includes('/photo/') && photos.push({ file: r.url().split('/').pop(), at: Date.now() }));
  const said = [];
  page.on('console', (m) => said.length < 20 && m.type() !== 'debug' && said.push(`${m.type()}: ${m.text().slice(0, 160)}`));
  const t0 = Date.now();
  await page.goto(url + query);
  const screen = await waitFor(page, () => ['title', 'error'].includes(window.__gull?.game.state.screen) && window.__gull.game.state.screen, null, 420000, 500);
  console.log(`${query || '(default)'}: ${screen || 'no title'} after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (screen !== 'title') {
    const at = await page.evaluate(() => ({ screen: window.__gull?.game.state.screen, text: document.body.innerText.slice(0, 300) })).catch((e) => e.message);
    console.log('where it stopped:', JSON.stringify(at), '\nconsole:', said.join('\n  '), '\nerrors:', errors.join(' | '));
    throw new Error(`the game did not reach its title screen (${screen || 'timed out'})`);
  }
  return { page, errors, photos };
}

const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : String(n));

/** Each bench drawn in the fixed scenery: where it stands, and how far the baked grid rises over its feet there. */
const benchesDrawn = (page) =>
  page.evaluate(() => {
    const g = window.__gull.game;
    const T = window.__gull.THREE;
    const out = [];
    g.dart.fixed.traverse((o) => {
      if (o.name !== 'benches' || !o.isInstancedMesh) return;
      const m = new T.Matrix4();
      const p = new T.Vector3();
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        p.setFromMatrixPosition(m);
        let top = -1e9;
        // A bench on a jetty's deck (the Town Jetty's, since the people's plan has a stream for each place) stands
        // over the foreshore: where a person stands there (groundAt) is the bed under the deck, so what is drawn
        // under the point (footAt) is read as well, and counts when it is a bench's height over the bench's feet.
        let deck = -1e9;
        for (const [de, dn] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
          top = Math.max(top, g.world.groundAt(p.x + de, -p.z + dn));
          const d = g.world.footAt(p.x + de, -p.z + dn) - p.y;
          if (d <= 1.1) deck = Math.max(deck, d);
        }
        const rise = top - p.y;
        out.push({ at: `${p.x.toFixed(1)},${(-p.z).toFixed(1)}`, rise: +(rise < 0.3 && deck >= 0.3 ? deck : rise).toFixed(2) });
      }
    });
    return out;
  });

/**
 * E-29: the water blurs its mirror through the picture's smaller copies, and one texel too bright for a half float
 * (the sun's glint off something wet) made a block of the far river black for a frame. Here a thing far too bright is
 * hung before the mirror and the mirror drawn by hand: the scene's own picture must hold it (or this proves nothing),
 * and the picture the water reads must hold no texel past its ceiling (MIRROR_MAX, src/render/reflection.ts) and
 * none that is not a number.
 */
const MIRROR_MAX = 8;
const mirrorHolds = (page) =>
  page.evaluate(() => {
    const v = window.__gull.game.view;
    const R = v.reflection;
    if (!R || !R.picture || R.quality === 'off') return { ok: false, why: 'no mirror on this preset' };
    const fog = v.scene.fog?.color;
    if (!fog) return { ok: false, why: 'no haze colour' };
    // A plain mesh of the scene's own to borrow a shape and a material's class from.
    let src = null;
    v.scene.traverse((o) => {
      if (src || o.type !== 'Mesh' || !o.material || Array.isArray(o.material) || !o.material.isMeshStandardMaterial) return;
      const g = o.geometry;
      if (!g?.attributes?.position || g.attributes.position.count > 20000) return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere.radius > 0.2 && g.boundingSphere.radius < 60) src = o;
    });
    if (!src) return { ok: false, why: 'no mesh to borrow' };
    const half = (h) => {
      const e = (h >> 10) & 31;
      const m = h & 1023;
      if (e === 31) return m ? NaN : Infinity;
      return (e === 0 ? (m / 1024) * 2 ** -14 : (1 + m / 1024) * 2 ** (e - 15)) * (h & 0x8000 ? -1 : 1);
    };
    const read = (rt) => {
      const w = rt.width;
      const h = rt.height;
      const buf = new Uint16Array(w * h * 4);
      v.renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
      let bad = 0;
      let max = 0;
      for (let i = 0; i < w * h * 4; i++) {
        if (i % 4 === 3) continue;
        const x = half(buf[i]);
        if (!Number.isFinite(x)) bad++;
        else if (x > max) max = x;
      }
      return { w, h, bad, max: +max.toFixed(2) };
    };
    const draw = () => R.render(v.renderer, v.scene, v.camera, v.mirrorHidden(), fog, true);
    // Once without it, for the mirror camera's place and what a clean scene holds.
    if (!draw()) return { ok: false, why: 'the mirror was not drawn (the camera at the water?)' };
    const before = read(R.target);
    const o = R.cam.position.clone();
    const d = R.cam.getWorldDirection(o.clone());
    if (!(d.y > 0.05)) return { ok: false, why: 'the camera does not look down at the water' };
    const at = o.clone().addScaledVector(d, (14 - o.y) / d.y);
    const bs = src.geometry.boundingSphere;
    const lamp = new src.constructor(src.geometry, new src.material.constructor({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 1e9 }));
    const k = 8 / bs.radius;
    lamp.scale.setScalar(k);
    lamp.position.copy(at).addScaledVector(bs.center, -k);
    lamp.frustumCulled = false;
    v.scene.add(lamp);
    const drawn = draw();
    const scene = read(R.target);
    const picture = read(R.picture);
    v.scene.remove(lamp);
    lamp.material.dispose();
    // And once more without it: the picture the next frame's water reads is the scene's again.
    draw();
    const after = read(R.picture);
    return { ok: drawn, before, scene, picture, after, lampAt: at.toArray().map((x) => Math.round(x)) };
  });

(async () => {
  const browser = await launch();
  for (const [preset, views] of Object.entries(CAPS)) {
    const { page, errors, photos } = await openAt(browser, preset === 'balanced' ? '?play&quality=high' : '?play', preset === 'balanced' ? BALANCED : null);
    if (preset === 'balanced') {
      const loaded = await page.evaluate(() => window.__gull.game.view.graphics);
      check('balanced: the game loaded with the mirror in the water on', loaded.water === 'high' && loaded.reflections === 'low', `${loaded.preset}: water ${loaded.water}, reflections ${loaded.reflections}`);
    }
    // A bench's seat is 0.45 m over its feet and its back 0.85 m; bare ground under one reads 0.1 m or less.
    const benches = await benchesDrawn(page);
    const bare = benches.filter((b) => b.rise < 0.3);
    check(`${preset}: every bench drawn is solid where it stands`, benches.length >= 8 && bare.length === 0, `${benches.length} benches; not in the collision: ${bare.map((b) => `${b.at} (${b.rise} m)`).join(' | ') || 'none'}`);
    await prepare(page, preset);
    for (const [name, cap] of Object.entries(views)) {
      const r = await measure(page, name);
      const t = totals(r);
      const passes = Object.entries(r.passes)
        .map(([p, x]) => `${p} ${x.calls}/${fmt(x.tris)}`)
        .join(', ');
      check(`${preset} ${name}: draw calls within ${cap.calls}`, t.calls <= cap.calls, `${t.calls}: ${passes}`);
      check(`${preset} ${name}: triangles within ${fmt(cap.tris)}`, t.tris <= cap.tris, fmt(t.tris));
      const main = r.passes.main ?? { calls: 0, tris: 0 };
      check(`${preset} ${name}: the view draws the town`, main.calls >= FLOOR.calls && main.tris >= FLOOR.tris, `${main.calls} calls, ${fmt(main.tris)}`);
      if (preset === 'balanced') {
        const cascades = ['shadow0', 'shadow1', 'shadow2'].filter((p) => r.passes[p]?.calls > 0).length;
        // (the lead, D662) File 6 opens under late dusk, the owner's choice: its light casts no shadow, and no map is drawn.
        if (NO_SHADOW.has(name)) check(`${preset} ${name}: no shadow map drawn under a light that casts none`, cascades === 0, Object.keys(r.passes).join(' '));
        else check(`${preset} ${name}: three shadow cascades drawn`, cascades === 3, Object.keys(r.passes).join(' '));
      }
    }
    if (preset === 'balanced') {
      // From over the river, looking down at the water.
      await place(page, { free: true, cam: [[-150, 300, 40], [-60, 300, 0]] });
      const m = await mirrorHolds(page);
      const said = JSON.stringify(m).slice(0, 260);
      check('balanced: a thing too bright for a half float is in the mirror’s scene', m.ok && m.before.bad === 0 && (m.scene.bad > 0 || m.scene.max > 1000), said);
      check(`balanced: the picture the water reads holds no texel past ${MIRROR_MAX}, and none that is not a number`, m.ok && m.picture.bad === 0 && m.picture.max <= MIRROR_MAX + 0.01 && m.picture.max > 0.3 && m.after.bad === 0, said); // handoff: (cinema) something is in it: the sky, 0.98 at its brightest (it was 4.38, a sky brighter than sunlit paint)
    }
    // (swatch, D512, D513) The photographed grounds come after the title and never before it, and on Smooth not at all.
    const titleAt = await page.evaluate(() => performance.timeOrigin + performance.getEntriesByName('gb:title')[0].startTime);
    const early = photos.filter((p) => p.at < titleAt);
    const tiles = await page.evaluate(async () => { await window.__gull.game.groundsCame; return window.__gull.game.groundTiles(); });
    // handoff: (canopy) the five grounds and, after them, the one sheet of leaves.
    const grounds = photos.filter((p) => p.file.startsWith('ground-'));
    const inOrder = photos.length === 6 && grounds.length === 5 && photos[5].file === 'leaves.webp';
    if (preset === 'balanced') check('balanced: the photographed grounds and leaves were asked for after the title, and the grounds are laid', tiles.length === 6 && Math.abs(tiles[5] - 1) < 1e-3 && inOrder && !early.length, `tiles ${tiles}; ${photos.map((p) => `${p.file} ${Math.round(p.at - titleAt)} ms`).join(', ')}`);
    else check('performance: no photograph is asked for, and the made ground lies', photos.length === 0 && Math.abs(tiles[5] - 1.7) < 1e-3, `tiles ${tiles}; ${photos.map((p) => p.file).join(' ')}`);
    check(`${preset}: no page or shader errors, and no draw refused`, errors.length === 0, errors.join(' | ').slice(0, 300));
    await page.context().close();
  }
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
