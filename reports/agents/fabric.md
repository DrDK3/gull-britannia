# Fabric: the town's buildings, roofs, streets and quays for 1967 (agent/fabric)

The reference is `docs/1967/fabric.md` (palette, windows, shopfronts, roofs, aerials, streets, quays, yards, with
sources; the web sources were read as search summaries only, several sites being unreachable from here).

**Steps done:** 1 (street-level fit), 2 (facades), 3 (palette), 4 (roofscape), 5 (streets and quays), 6 (yards, as
paved ground; no garden walls, sheds or washing lines). Step 7 (landmarks) was handed to the landmarks agent before
I started it: I changed none of its files.

## What a player sees

- **Houses stand on their streets.** Storeys are counted from the pavement in front, not from the lowest corner of
  the footprint; walls are drawn in pieces down to the ground they face; a building whose street is above its
  eaves is raised (at most 3.5 m), unless a perch stands on it. Doors stand on the pavement, with stone steps where
  the street falls away.
- **Facades** drawn per fragment on the merged building tiles: 2-over-2 and 6-over-6 sashes with sills and their
  shadow, panelled doors in period colours with fanlights and surrounds, shopfronts (stall riser, glass with
  mullions and transom, fascia and cornice, striped blind in its box, generic trade lettering from a 16-word atlas:
  FISH AND CHIPS, IRONMONGER, CHANDLER and so on; no names), stucco with quoins, string courses and a rusticated
  ground floor, coursed rubble, slate-hanging (whole fronts and above the ground floor), roughcast, a little brick;
  exposed gables in the side finish with a chimney breast and one small window a floor; plinths, eaves boards, soot
  and weather. All variation is a fixed hash of the building's index.
- **The 1967 palette:** off-white, cream, stone and grey render, bare rubble, a few muted greens, pinks and blues;
  weathered near-neutral slate (no orange roofs; 2.5% plain clay tile). Landmarks keep their own colours, scaled to
  the same albedo.
- **Roofscape:** stacks with an oversailing cap, lead flashing and one to four red or buff clay pots; ridge tiles on
  gables and hips; on 62% of stacks a mast with a Band I H or X for the BBC (North Hessary Tor) and, on most, a
  small Band III Yagi for Westward (Caradon Hill), pointed west-north-west. No UHF, no dishes. One mesh and one
  set of lines for the whole town (2 draw calls). Aerials are drawn at detail 'high' only.
- **Streets:** double yellow lines on five busy streets only (The Quay, Duke Street, Fairfax Place, Hauley Road,
  Victoria Road), centre lines on through roads only, granite setts at Bayard's Cove and the old Lower Street,
  cast-iron gully gratings along the kerbs, manhole covers, 600 by 450 mm concrete flags in staggered courses with
  the odd tarmac patch, and gentler asphalt mottling.
- **Quays** (and so the Boat Float's walls): coursed slate-stone rubble under dressed granite coping blocks, in
  place of the yacht club's pebble texture; cast-iron bollards every 16 m, mooring rings every 8 m, iron ladders
  every 48 m.
- **Yards:** within 4 m of a town building the satellite's grey-green smudge (and today's cars) becomes stone flags
  or tar, except where the picture is green (gardens and trees keep it).

## Numbers

Street fit, measured on the real town data by `tests/fabric/streetFit.test.ts` (1069 town buildings, 815 street
faces, landmarks excluded), drawn as before (storeys from each building's lowest ground) and as now:

| Street faces with | Before | After |
| --- | --- | --- |
| lowest sill under 0.3 m above the pavement (cut by it or at kerb height) | 43.1% | 1.1% |
| eaves under 2.2 m above the pavement | 22.9% | 2.2% |
| no door able to stand on the pavement | 81.1% | 20.6% |

254 buildings raised, the largest by 3.36 m; buildings under a perch point are never raised
(`PERCHED` in `src/render/fabric/streetFit.ts`).

Cost at survey views (renderer.info at 640×360, software default): draw calls 609 → 611, 544 → 546, 829 → 829
(views 01, 05, 08; budget +10%); triangles 3.00 M → 3.33 M (+11%), 3.26 M → 3.60 M (+10%), 3.83 M → 4.15 M (+8%)
(budget +30%).

Load to the title (`tools/measure-load.cjs`): this could not be measured cleanly. Four agents share the machine
and the baseline itself ran at 17 to 32 s (9.5 s when I started). Paired runs, main then this branch, back to back:
+2.5, +2.3, then (after the program was lightened) +7.1, +11.3, +5.8 s. The quietest pair was 17.0 s against
22.7 s. A CPU profile of each puts almost all the time in WebGL calls (program compiles and uploads) on SwiftShader,
which varied by several seconds between runs of the same build. **I believe this is over the 0.7 s budget**, mostly
the facade program's compile and a heavier building pass, and I could not get a reliable figure. What I did: one
bump tilt in place of four, and at detail 'low' a `FAB_LOW` define leaves the small ornaments out of the program.
Worth measuring again on a quiet machine before merging.

Unit tests: 489 before, 494 after (49 files). Type check and lint clean. With a local bake (build, bake, build;
grids not committed) `npm run e2e -- --only missions.e2e` passed 111 of 111. CI on `eff94f5` passed every job;
on `f3a996c` the launch and campaign suites first timed out (a page reload and a download waiting past 90 to
120 s) and passed on a re-run: a slower page on CI's software renderer makes those waits tighter.

Pictures: `docs/screenshots/1967/fabric/` (software default, detail 'low') and `docs/screenshots/1967/fabric/high/`
(`?quality=high`): the 16 survey views and five close-ups (c1, c2 hill streets; c3 Bayard's Cove; c4 the
Embankment's wall; c5 The Quay).

## Interfaces and files

- `src/render/fabric/streetFit.ts`: `fitBuilding`, `faceProfile`, `doorBays`, `wallFace`, `measureFace`,
  `PERCHED`, `hash01`. Pure, tested.
- `src/render/fabric/facade.ts`: `facadeFor(idx, …)`, `facadeMaterial(uniforms, low)`, `FINISH`, `FLAG`,
  `TRADES`, `inShopStreets`. Building tiles carry a fourth attribute, `aFace` (finish, flags, wall length, trade).
- `src/render/fabric/roofscape.ts`: `Roofscape` (stacks, pots, aerials, ridges), merged.
- `src/render/fabric/yards.ts`: the yard mask for the terrain shader.
- `src/render/dart.ts`: the building pass (fit, facade attributes, roofscape), the yard mask in `terrainDetail`.
  Changes carry `// Gull Britannia:` comments. Landmark walls now use their look's colour scaled by 0.72 (the
  facade albedo): the landmarks agent should know, as it will look a little darker than on main.
- `src/render/roads.ts`, `src/render/quays.ts` as above.
- `tests/fabric/realData.ts` loads the real town for tests.

No handoff edits outside my files.

## Collision: a bake is needed

Roofs moved: the 254 raised buildings' eaves and ridges rise by up to 3.36 m, and stacks, pots and ridge tiles now
stand on most roofs. The grids in `public/geo/collision-*` were not committed. Run `npm run build`,
`npm run bake:collision`, `npm run build`. Perch points were kept off raised buildings.

## Still wrong, frankly

- Coursed rubble and slate-hanging read as regular blocks close up; real Dartmouth rubble is more irregular.
- Exposed party walls are plain render planes: a big blank wall shows above lower neighbours on the hills.
- No bay windows, no jettied or timber-framed fronts outside the landmarks, no dormers, no rooflights.
- Yards are only paving: no garden walls, hedges, sheds, washing lines or allotments.
- The yard band in front of some street fronts is a wide strip of tar between pavement and house.
- Survey and CI pictures (detail 'low') leave out quoins, string courses, glazing bars and aerials; the owner's
  Balanced preset shows them.
- Load time (above).
