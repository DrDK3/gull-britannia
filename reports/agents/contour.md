# contour: Kingswear's waterfront and hill for June 1967

Branch `agent/contour`. Research and every letter of confidence in `docs/1967/kingswear-sixth.md`. Pictures at 960×540
on both presets, before (origin/main of 15 December) and after, in `docs/screenshots/contour/`
(`<view>_<balanced|low>_<before|after>.jpg`; `low` is `?quality=low`).

## For the owner: thing by thing

| Thing | What it was in June 1967, and how we know | What the game drew | What it draws now | Pictures |
| --- | --- | --- | --- | --- |
| Royal Dart Yacht Club | The clubhouse of 1881 alone, one long block on the shore: the house and its turret, the east range in line. The OS 25-inch sheet of about 1904 and the six-inch of about 1960 hatch one block and nothing south or north of it (maps: certain that it was one block); an air photograph of 1928 shows a smaller gable to the south beside the turret over an open veranda (estimate). The club's history (Wikipedia): clubhouse 1881, refitted 1974, rebuilt in part 1991, which is when today's white wings came | Today's club: the house with a white-rendered wing over the hard and another to the north | The house alone, red brick, its south gable with paired windows over the hard, a veranda's roof along the river wing, one chimney; the hard where the south wing stands | `r1_club_sw`, `r2_club_above` |
| Royal Dart Hotel | Italianate stucco under a low slate roof (its list entry: certain); the navy paint is today's | Navy front, today's sign | Stone-coloured stucco, the sign dark on cream (paint only) | `r3_waterfront` |
| The Cottage, the Square's building, Kittery Court, the Priory's gateway | All standing (maps; list entries) | As kingswear5 drew them | Unchanged | `r2_club_above` |
| The Ship Inn (D57) | Not settled: no inn is lettered by the club in 1904 | — | Unchanged; still open | — |
| The church on Lower Contour Road | Kingswear's Wesleyan Methodist chapel: "Methodist Chapel (Wesleyan)" against it on the 1904 sheet, standing on the 1960 sheet (maps, by position). No photograph found | A cream cottage with a round-headed door | A stone chapel: grey slatestone rubble, freestone dressings, slate roof with copings, eaves raised to a hall's, pointed door and windows with hoods, a round window and date stone in the gable (form assumed) | `r4_chapel` |
| Spittis Park and Orchard Park | **Not found** in any map, list or page I could reach. Read as the houses along the contour roads that 1967 did not have: sixteen of today's houses there are on neither the 1904 nor the 1960 sheet (maps: medium confidence). The 1960 sheet shows orchard by Upper Wood Lane | Today's houses | The sixteen taken out (numbers kept, roofs grassed over in the picture) | `r5_lower_contour`, `r7_contour_hill` |
| Lower and Higher Contour Roads | Both on the 1960 sheet; Higher Contour Road not on the 1904 (through Kingswear Wood) (maps) | Both stood up to 2 m in the air over the hillside below them for 600 m (they end just past the edge of the town's fine ground, and such a road was not cut in); 27 woodland trees stood in them; a path beside Lower Contour Road floated 2.8 m over the road's cut | Both cut into their hill as the town's other roads are; no tree in a road on Kingswear's hill; the path comes down to the cut | `r5_lower_contour`, `r6_higher_contour_wood` |
| Every other Kingswear road | Kept as the data has them | — | Counted by a test (below); the rest of what is wrong is listed at the end | `r8_overview` |

Estimates one photograph would mend: the club's walling colour, its veranda and porch, and the four slips on the hard;
the chapel's walling, windows and porch; which houses were Spittis Park and Orchard Park; the hotel's colour.

## What changed (files)

- `src/render/rdyc.ts`: in 1967 the club is the house of 1881 (`CLUB_1967`), and the former wing's ground is a hard
  drawn at the terrace's level (`CLUB_1967.hard`). Laying it in the ground's rule (`RDYC_PLATFORM`) instead re-dealt
  the town's 300 walkers and put one 0.25 m up on a Dartmouth path (`peopleTown`), so the platform is as it was.
  `tests/gull/rdyc67.test.ts`.
- `src/render/royalDart.ts`, `src/render/dart.ts` (one line, marked): the hotel's 1967 paint.
- `src/render/layout67/plan.ts`: sixteen houses into `KINGSWEAR_LATER`; `KINGSWEAR_HILL`, `onKingswearHill`.
- `src/render/landmarks67/kingswearPlan.ts`: `kingswear-chapel` as a stone chapel (its roof is higher: a bake).
- `src/render/roads.ts` (vendored, marked): a road east of the river with 85 % of its length in the town's grid is
  carved (`CONTOUR_EAST_M`, `CONTOUR_IN_GRID`, `mostlyInGrid`: only Lower Contour Road and Higher Contour Road below
  their junction); a footpath east of the river that crosses a carved road's corridor comes down to it (in `carve`).
- `src/render/trees.ts` (vendored, marked), `src/render/dart.ts`: `WoodlandInput.keepOff`, no tree of any kind in a
  drawn road on Kingswear's hill.
- `tests/gull/contour.test.ts`: the audit. `docs/1967/kingswear-sixth.md`.

No road was added to or taken from the roads list, so **no driven road opened, closed or moved** and the traffic, the
kerb parking and the tank's round are dealt as before. Lower Contour Road and the lower Higher Contour Road lie lower
(cut into the hill), so their cars and walkers' heights there change. No building renumbered. No `// handoff:` marks.

## The road audit (`tests/gull/contour.test.ts`)

Metres of centre line, sampled every metre; trees measured on the real picture by hand (the test holds the rule on a
picture all of wood, since it cannot open the JPEG).

| | Kingswear box before → after | Contour roads before → after |
| --- | --- | --- |
| inside a building | 49 → 49 | 3 → 3 |
| more than 0.5 m over the drawn ground | 653 → 395 | 1576 → 510 |
| more than 0.3 m under it | 25 → 18 | 15 → 3 |
| ends that meet no road | 15 → 15 | 6 → 6 |
| trees with their trunks in a road or path | 0 → 0 | 27 → 0 |
| hedges across a road | 0 → 0 | 1 → 1 |

## Verification

All on the branch after merging origin/main (84208df), unless said.

- `npm run typecheck` 0, `npm run lint` 0, `npm run build` 0.
- Full `npm test` before the trial bake: 7 failed of 1668. Three were 60 s time-outs under load (`keptcolour` twice,
  `monuments`: they pass alone); `feet` (2) read the old grids against the newly cut Lower Contour Road (they pass
  after the bake); `peopleTown` (2) was a walker re-dealt by the widened club platform, mended by drawing the hard
  instead (that test then passed).
- Trial bake (`npm run build`, `bake:collision` 0, `bake:diff` 0, `build` 0, `npm test`): **191 files, 1668 tests
  passed, exit 0**, among them the scripted flights (`m*pilot*`, `m5*`, `m6*`, `m6end`, `strangerFinishes*`, `openings`,
  `filesFeet`, `photographs`). The grids were then put back (`git checkout -- public/geo`): **the lead bakes**.
- `tests/gull/contour.test.ts` 3 passed; `tests/gull/rdyc67.test.ts` 5 passed.
- Load to the title (`node tools/measure-load.cjs`, 3 runs, medians, ms): before 17,167 and 18,700; after 18,948 and
  19,462 (two rounds, the second in the other order). About a second slower, with origin/main's own changes in "after"
  as well as mine; not separated.
- Budget (`node tools/budget.cjs`, four views: s06_kingswear_station, g2_kingswear_yard, s05_town_roofs_oblique,
  m6_opening): balanced calls 861→847, 852→842, 929→933, 1556→1544; triangles 6.58→6.57 M, 6.44→6.44 M,
  8.33→8.45 M (the roofscape's tiles, +29 k), 13.26→13.25 M. Performance: calls 438→436, 441→441, 424→424, 368→368;
  triangles within 0.01 M. `npm run e2e -- --only budget`: 32 of 32 passed (m6_opening 1,791 calls of 1,990, 13.73 M of 13.90 M triangles).

### The trial bake (`npm run bake:diff`, cells changed)

| Grid | Cells | Where (20 m squares) |
| --- | --- | --- |
| collision-kingswear (0.5 m) | 1,509 in 6 squares | the chapel (240, 180): 640, up 3.6 m; the club (0, −20): 375, up 5.8 / down 13.3 m (the wing gone); (0, 0) 217 and (−20, −20) 195 (the north wing gone, the hard); (240, 200) 78; (−20, 0) 4 |
| collision-harbour (2 m) | 3,532 in 118 squares | all within e 240 to 600, n 180 to 600: the contour roads cut into the hill, the sixteen houses gone (down up to 15 m), and the trees' plan where the ground under it moved (up to 7 m) |
| town, north, college, castle, range, hill, creek | 0 | |

A first trial bake also changed 147 cells by St Petrox and the Old Battery (at most 0.82 m down): the footpaths' rule
had reached the paths across the castle car park's road. The rule is now kept north of n = −260 (`CONTOUR_SOUTH_M`),
and the third bake leaves the castle's grids untouched. The full suite passed on the second bake; on the third the
affected tests passed (27 files, 219 tests: `contour`, `feet`, `filesFeet`, `peopleTown`, `photographs`, `openings`,
`kingswear*`, `m1/m3/m4pilot`, `m5*`, `m6*`, `m6end`, `strangerFinishes*`, `trains*`, `rdyc67`).

No list changed (posts, scenery, moorings).

## Still wrong

- The Square's road runs 8 m through the building on its east side (k3515); two lanes by the wharf run through the
  station's buildings (the railway's ground, not this brief).
- Brixham Road stands about a metre over the creek's edge for 100 m (perhaps a causeway: not checked); Higher Contour
  Road north of the junction (63 % in the grid) still rides on its hill; steep footpaths still float (O-16), Beacon
  Road's path by 64 m of the 396.
- The slips on the club's hard are not drawn (a ground change); the people's keep-out round the club (`rdycKeepOut`,
  `src/render/dart.ts`) still follows today's footprint, so nobody stands where the south wing was.
- The Ship Inn (D57) and the two "Parks" are not identified.

## For the owner to decide

- Whether Spittis Park and Orchard Park are what I took them for (later houses), or something else.
- Whether the carving rule for roads leaving the grid should be extended to Dartmouth's side (the roads agent's
  ground): about 25 other roads that leave the grid, on both sides, ride on the hill the same way.
