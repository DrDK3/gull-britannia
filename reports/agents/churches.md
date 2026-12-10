# Agent churches (backlog O-7: "Churches need greater detail")

Branch `agent/churches`, from main 2b7f658, merged with main 35be448. The research is `docs/1967/churches.md`; the
pictures are in `docs/screenshots/churches/`.

## What changed

Every church and chapel in the play area is now its own landmark, drawn as itself, where before most were the generic
rule's box with an 8.8 m stock tower and the wall shader's tall "office" windows.

- **St Saviour's** (`src/render/landmarks.ts`): windows in stone, not in the shader: four-light intersecting windows
  down the sides, a five-light Perpendicular east window with transom and hood mould; buttresses with offsets; a plinth;
  copings, kneelers and crosses on the gables; a crested ridge; the south porch, embattled, with the door and its
  ironwork (two trees and two lions, drawn in thin bars); the north door; round-headed belfry openings with a hood
  mould; the four pinnacle spirelets made posts.
- **St Petrox**: the twin gables (a flat-topped footprint drawn with two parallel gables over it), Tudor three-light
  windows, the west tower's buttresses, west window and stair turret with its vane, the door with a plaque, a small
  churchyard.
- **St Clement's, Townstal** (`src/render/landmarks67/churchPlan.ts`): a 21 m west tower with diagonal buttresses in
  three stages rising to finials, battlements, a stair turret, louvred two-light belfry openings, a west door and window,
  and the red flag on a flagstaff; a gabled porch; Perpendicular windows; a churchyard of 64 stones and tombs with a
  flagged path. It lies outside the collision grids: seen, not solid.
- **St Thomas's, Kingswear**: built on kingswear2's landmark (the tower, heights and walls kept). Its round-arched
  windows became Decorated Y-traceried ones in freestone with hood moulds, an intersecting east window; buttresses,
  copings, crosses; the tower's west window and door; a vane in the north-west corner of the leads; a churchyard.
- **St John the Baptist** and **St Barnabas**, Newcomen Road: St John's a tall gabled front with paired lancets, a
  roundel and an oculus; St Barnabas its two arcaded turrets with spires.
- **Chapels**: the Flavel (a big four-light intersecting window, oculus, finials, two doors), Foss Street (round-headed,
  a date stone) and Kingswear's Wesleyan chapel (round-headed, a date stone): gabled fronts, no tower.
- **Churchyards**: headstones, chest tombs and flagged paths placed on free ground (off the roads, outside buildings),
  from the town's own ground (`makeChurchGround`).

New files: `src/render/landmarks67/churches.ts` (the kit), `churchPlan.ts` (the new landmarks), `churchPosts.ts`
(posts for the bake), `tests/gull/churches.test.ts`, `tools/churches/` (the picture steps).

## Solid or not

Headstones, tombs, paths, crosses, ridge cresting, door ironwork and the flag are drawing only (`landmark-fine`).
Pinnacle spirelets, finials, vanes and the flagstaff are posts (`churchPosts()`, read by `gatherPosts`). Walls,
buttresses, porches, parapets and turrets are in the solid `landmark-details` mesh. Yews are not drawn.

## Handoffs (outside my files, each marked `// handoff: (churches)` or `// Gull Britannia: (churches)`)

1. `src/gull/view/heightCapture.ts`: imports `churchPosts` and adds them in `gatherPosts`.
2. `src/render/dart.ts` (vendored): `setChurchGround(makeChurchGround(...))` after the buildings list, so churchyards
   know the ground and the roads.
3. `src/render/landmarks67/kingswearPlan.ts` (kingswear2's file): the Wesleyan chapel gets `win: none` and the chapel kit.
4. `src/render/fabric/facade.ts`: `FLAG.noBoard` (512) and the eaves board left off walls that carry it; `dart.ts`
   sets it (`spec?.stone || church || chapel`); `Look.stone` in `landmarks.ts`.
5. `src/render/landmarks.ts`: `pinnacledTower` takes `belfry: 'round'` and registers its spirelets as posts; St
   Saviour's, St Petrox and St Thomas's specs; the unused `archedWindows` removed.

## Verification

- `npm run typecheck`, `npm run lint`: exit 0. `npm run build`: exit 0.
- Trial bake (build, `bake:collision`, `bake:diff`, build, `npm test`), then `git checkout -- public/geo`: the grids
  are not committed; the lead bakes. `bake:diff`: 4121 cells changed in all, every square at a church:
  - town (0.5 m): 2259 cells in 20 squares: the Flavel (-400/-380, 440/460: 1048 + 241 + 107 cells, up to 11 m up
    where its front and porch are, down 10.6 m where the generic stock tower was), St John's (-380, 100: 203),
    St Barnabas (-380/-360, 20/40: 96 + 77 + 57 + 34 + 13; down 7.3 m where the stock tower was), St Saviour's
    (-420/-400/-380, 320/340: 70 + 61 + 58 + 55 + 44 + 8; porches, buttresses, parapet), Foss Street (-460/-440, 460:
    72);
  - Kingswear (0.5 m): 195 cells in 6 squares round St Thomas's (40 to 80, 20 to 40);
  - castle (0.5 m): 1346 cells in 5 squares at St Petrox (the twin gables replacing the flat roof: up 7 m, down 5.8 m);
  - north, college: none;
  - harbour (2 m): 321 cells in 32 squares, the same places plus the Wesleyan chapel in Kingswear (280, 180/200).
- `npm test` on the baked grids: 113 files, 1059 tests passed (the survey, the M1 to M6 scripted flights and the
  camera tests among them). Perches read on the baked grids: St Saviour's survey station (-411.25, 346) stands at
  28.85 m (the tower's leads); the M1/M2 roof perch (-396, 346) at 14.21 m (ridge 14.3); M6's St Petrox perch
  (500, -645) at 23.30 m; St Thomas's tower at 25.30 m (the vane is a post, 2.1 m from the middle).
- The lead's review (two fixes, b756ea4): the wall shader's painted eaves board is left off walls carrying the new
  `FLAG.noBoard` (`src/render/fabric/facade.ts`), which `dart.ts` sets only on landmarks marked `stone: true` (every
  church and chapel spec) and on the generic churches and chapels; and the plinth is drawn in steps of about 2.5 m
  that go down to the ground where it falls below the floor (St Barnabas's apse). Checked at 960×540 on the higher
  preset, main against the fix, from the same fixed cameras: the band is gone from the Flavel's front, St John's,
  St Saviour's and St Barnabas's; the apse stands on its slope. Two ordinary views (the Embankment's shops at eye
  height, the roofs of the old town from 30 m) differ in about 0.2% of pixels at 3% fuzz, all of it walkers and sky:
  no house changed. The lead's bake after it: 16 cells.
- On main 9dc0d9a (the lead's merge, baked): typecheck, lint 0; `npm test` 119 files, 1088 tests passed. CI on the
  branch green at 0b42951 (all suites, the budget caps among them); the lead's CI green at b756ea4.
- Budget (`tools/budget.cjs`, balanced, five views: s05, s06, s08, m1, m6). Before is an older main (2b7f658), after
  is this branch before the lead's fixes, so a part of each difference is other agents' work merged between (the
  movers' and streets' groups moved too). The churches' own group, `landmark-details`, went from 11 to 25 calls and
  159 k to 289 k triangles a frame on average over the five views and all passes: no new mesh, but the bigger mesh is
  cut into more of `tiles.ts`'s 30,000-triangle tiles. Totals, calls / triangles:

  | view | before | after | cap |
  |---|---|---|---|
  | s05_town_roofs_oblique | 911 / 8.07 M | 958 / 8.05 M | 1000 / 8.8 M |
  | s06_kingswear_station | 899 / 6.81 M | 900 / 6.44 M | – |
  | s08_lower_ferry | 1257 / 8.04 M | 1304 / 7.85 M | 1370 / 8.75 M |
  | m1_opening | 1618 / 10.79 M | 1659 / 11.04 M | 1750 / 11.65 M |
  | m6_opening | 1769 / 12.40 M | 1835 / 13.07 M | 1990 / 13.9 M |

  The churches' solid kit is about 42 k triangles in all (St Barnabas 14 k, St Clement's 6.8 k, St Thomas's 8.9 k with
  kingswear2's tower), the fine kit (headstones, paths, ironwork, crests) about 5.5 k. Performance's run, and the
  pair of runs against main 5b14894 that would separate this work from the rest, were cut when the lead asked me to
  finish; the CI budget suite (both presets, caps) passed.
- Load to the title: 15.9 s before (median of 3) and 27.4 s after, but the after runs were taken while the machine's
  load average was 7 to 8 on four cores and rose run by run (22, 27, 31 s): not a fair comparison, and the planned
  interleaved runs were cut. The churches add work at load only in building the kit (tens of thousands of triangles)
  and one churchyard index over the footprints.

## Left

- St Saviour's aisles under their own roofs: not done, because the M1/M2 perch is on the present roof.
- The College chapel (Britannia Royal Naval College) is still the College's builder's.
- St Barnabas's castellated west gable and arcade.
- Clock hands: the faces are kingswear/landmarks' drawing, hands fixed; at the file's hour not done (would need the
  mission clock in the view; cheap, but outside my files).
- No yews.

## For the owner

- Parish notice (one line, if wanted): "The flag on the tower is the garrison's. The flagstaff remains the parish's,
  and is to be returned."
- St Clement's is outside the collision grids, so a gull flies through it. Recommendation: leave it so (it is a
  landmark seen from the river, and the gull is turned back before it); if a file ever goes up the hill, add it to
  `CAPTURE_AREAS` then.
- St Saviour's aisles under roofs of their own would be truer, but would move the M1/M2 roof perch. Recommendation:
  keep the single roof unless a file is rewritten round the church.
- Headstones and tombs are drawing only. Recommendation: keep them so; as solids they would trip a walking gull on
  every grave for no gain in play.

## Pictures

`docs/screenshots/churches/` (main 9dc0d9a, baked): `after-high-*` and `after-perf-*`, for each church from the air
(60 m off, 30 m up) and at a gull's eye, and the gull stood on St Saviour's, St Petrox's and St Thomas's towers from
the chase camera; `before-high-*`: main 5b14894 (before this work) at four of the same eye-level cameras; `fix-*`: the
lead's two fixes, main 5b14894 on the left against the fix on the right, with two ordinary streets. A full before set
on both presets was cut when the lead asked me to finish; earlier before pictures (another camera) showed every
church as the generic grey box with office windows and the 8.8 m stock tower. Steps: `node tools/churches/mk.cjs`,
then `tools/churches/run.sh`.
