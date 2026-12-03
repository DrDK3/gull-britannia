# Green: trees, hedges, fields, gardens, parks (agent `green`, branch `agent/green`)

**The tree plan did not change: no rebake needed.** `Woodland.treesIn()` returns exactly what it did (same places,
heights, crowns, conifer flags); only how trees are drawn changed. Nothing new is solid: everything added lives under
the woodland's group, which the collision capture skips (`SKIP` in `src/gull/view/heightCapture.ts`).

## What a player now sees

- **Trees by kind**, chosen from the same plan by place and a hash (`src/render/green/treeKinds.ts`): domed oaks in the
  hanging woods (with ash and sycamore), tall narrow **elms** as the hedgerow trees of the fields (June 1967, before
  Dutch elm disease), small garden trees and shrubs down to the ground in the towns, dark yews and cypresses in
  gardens, flat-topped pines on bare trunks. Each kind has its own green (olive oak, dark elm, lighter ash, blue-green
  pine, near-black yew) and each tree its own variation.
- **Crowns of clustered, jagged clumps** (a ring of five, three above) on a trunk that forks into three limbs; darker
  and bluer underneath and inside, warmer and lighter on the sunlit top (vertex colour, no textures); no two crowns the
  same width each way. One shape per family (broadleaf, conifer) reshaped by kind in the vertex shader, so all kinds
  share one draw call per chunk as before. The far form (three coarser clumps) keeps the near outline and colour.
- **Sway**: leaves move gently with the wind (stronger in a stronger wind), the top most; the shadows move with them.
  Off under reduced motion (the game's setting or the system's, via `flagMotionReduced()`).
- **Royal Avenue Gardens**: a mown lawn (it was grey paving before), 36 oval flower beds of bedding colours beside the
  footpaths and round the bandstand, 10 Cordyline ("Torbay") palms. **Coronation Park**: mown grass in stripes.
- **Back gardens**: about one open plot in six a vegetable plot (red-brown soil in rows), 62 sheds, 49 washing lines.
- **Fields and hedgebanks**: about 1,500 lengths of Devon hedgebank (grassy bank, hedge on top) drawn **where the
  satellite picture shows today's hedges** as dark lines between fields; pasture greener and tussocky, straw-coloured
  fields (some of them: the picture is of a dry July) as June hay lying in windrows, red-brown ones as ploughed
  Devon soil in furrows. 184 South Devon cattle
  (light golden-red, a few darker) and 107 sheep in herds on open, gentle field ground.
- **Foreshore**: unchanged (the vendored terrain shader already paints mud, weed and shingle below high water).

Research with sources: `docs/1967/green.md`. Pictures: `docs/screenshots/1967/green/` (before and after pairs,
lowest preset and a few on high).

## Numbers (lowest preset, 640×360, survey views; trees brought to their near form first in both)

| View | Draw calls before → after | Triangles before → after |
| --- | --- | --- |
| 01 embankment | 573 → 579 (+1.0 %) | 3,330,802 → 3,485,264 (+4.6 %) |
| 05 roofs | 459 → 467 (+1.7 %) | 3,667,179 → 3,765,563 (+2.7 %) |
| 08 lower ferry | 731 → 739 (+1.1 %) | 4,153,490 → 4,235,154 (+2.0 %) |
| 11 trots | 450 → 456 (+1.3 %) | 3,358,667 → 3,453,635 (+2.8 %) |

Within the limits (+10 % calls, +30 % triangles). **High preset** (`?quality=high`, same views): draw calls 1337 → 1348,
1237 → 1250, 1595 → 1607, 1174 → 1185 (about +1 %); triangles 10.53 M → 11.27 M, 12.22 M → 12.70 M, 12.62 M → 13.32 M,
10.68 M → 11.30 M (+4 to +7 %; the trees' clumps are drawn into the shadow map too). Steps: `tools/greenperf.json`
(it brings the trees round the camera to their near form before counting: under software rendering the woodland's
eight-frame update would otherwise leave the start's trees in place). Views for pictures: `tools/green1967.json`.

Load to title (`tools/measure-load.cjs`, 3 runs each, medians, served back to back): before 10.5, 14.2, 15.1 s; after
11.7, 11.8, 11.5 s. The machine was shared and noisy (other agents shooting); no clean figure, but no sign of growth
beyond the noise. The green's own build (mask, plans, meshes) measured 85 ms in the browser. Nothing animates on the
loading screen.

CI on the branch (run 47042682866): type check, lint, tests, build and all thirteen browser suites passed.

Tests: `npm run typecheck` clean, `npm run lint` clean, `npm test` 58 files, 566 tests passed (13 new in
`tests/green/`: tree kinds, shapes, the mask, herds, gardens, beds and palms, hedges).

## Interfaces

- `Woodland.update(camera, maxNew, time?, windSpeed?)`: time and wind drive the sway (dart.ts passes them).
- `Woodland.green: TownGreen` (`src/render/green/townGreen.ts`): the drawn-only group and its counts.
- `greenGround(shader)` (`src/render/green/ground.ts`): the terrain shader hook; `GREEN_UNIFORMS` hold the mask.
- `LAWNS`, `GREEN_BOX`, `buildGreenMask`, `maskAt` (`greenMask.ts`); `planHerds`, `planGardens`, `planAvenueGardens`,
  `planHedges`, `isField` (`placeGreen.ts`); all pure.

## Changes to vendored files

- `src/render/trees.ts`: the shapes and material moved to `src/render/green/treeShapes.ts`; `mesh()` sets each tree's
  kind and tint; `update()` takes time and wind; the constructor builds the town green. Planting (`plant()`,
  `treesIn()`) untouched.
- `src/render/dart.ts`: three lines, each marked `// Gull Britannia:` (an import, the hook at the end of
  `terrainDetail`, time and wind passed to the woodland).

## What is still wrong or left out

- Trees are still faceted solids, not leaf cards: close to (under 30 m) they read as low-poly. Leaf cards would cost
  textures or many more triangles; not done.
- The hedgebanks are straight boxes from pixel to pixel (10 m steps, diagonals on curves) and only today's hedges;
  the ones grubbed out since 1967 are missing. Fields' row directions are a hash, not the field's long side.
- Garden things are placed by a hash beside houses, not in surveyed plots; some sheds stand where a garden tree also
  stands. Washing does not move.
- The terrain's own speckled, bluish bump on open ground (vendored) still makes some pasture look grey from low down.
- Not done: churchyards as such, allotment sites as such, the Royal Avenue Gardens fountain (1897; the landmarks
  agent's), hay in cocks or bales, people in the parks.
- The Royal Avenue Gardens' flower beds alias into a busy speckle at a distance on the low preset.

## For the owner

- Hedges come from the 2025 satellite picture. Drawing the extra 1967 hedges would mean tracing 1960s Ordnance Survey
  maps by hand (Crown copyright in them has run out, 50 years from publication; tracing is slow work); say if it is
  wanted.
- Palms: the Gardens have Chusan palms today; Cordylines are drawn as the South Devon seaside palm of the period.
