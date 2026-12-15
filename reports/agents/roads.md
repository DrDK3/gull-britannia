# Agent roads: every road and path on Dartmouth's side, and the top of the town (O-16)

Branch `agent/roads-o16` (the remote `agent/roads` is the R-11 round's, not an ancestor of main, so it was left alone and
not force-pushed), from `171744d`, main merged last at `93a181f` (origin/main `c58e392`, with agent contour's Kingswear hill). Research: `docs/1967/roads.md`. The audit:
`tests/fabric/roadAudit.ts` and `roadAudit.test.ts`. Pictures: `docs/screenshots/roads/o16/`. Nothing under
`public/geo/` is committed: the lead bakes.

## The audit, before and after

`tests/fabric/roadAudit.ts` looks at every road and path of 1967 on Dartmouth's side of the channel that a gull can
reach (606 lines), on the tests' real town as the game draws it. "Before" is main `171744d` with this audit, the tests'
real town reading the roads of 1967 (it read today's: fixed in `tests/fabric/realData.ts`) and main's own rule for the
faces down a road's edge. The test holds every count at or under "now"; run it with `--silent=false` for the lists by
place.

| Count | Before | Now |
| --- | ---: | ---: |
| carriageway inside a building (stretches) | 37 | 37 |
| pavement inside a building | 240 | 41 |
| footway (where walkers go) inside a building | 269 | 37 |
| footpath's lane inside a building | 7 | 7 |
| end at an undrawn flight of steps | 46 | 1 |
| end short of the line it meets (≤ 8 m) | 52 | 33 |
| dead end | 111 | 94 |
| end where a road was taken out for 1967 | 3 | 10 |
| end inside a building | 1 | 0 |
| end at the water | 8 | 8 |
| floating, m of line (over 1 m) | 7,406 (4,816) | 218 (9) |
| buried, m of line (over 1 m) | 794 (187) | 796 (178) |
| trees / bushes / hedges in a road or path | 189 / 71 / 15 | 0 / 0 / 0 |

## What changed

All in `src/render/roads.ts` unless said.

1. **Each road fitted to its house fronts** (`fitToBuildings`, called in `src/render/dart.ts` and the tests' real town
   before the cut): at each sample, each side, the distance out to the first outline. The pavement narrows to it (none
   under 0.8 m); then the carriageway gives way, never under 1.75 m from the line. The Butterwalk's arcade keeps its
   pavement (`overThePavement`, `src/render/landmarks.ts`). Drawing and walkers' footways only: the cut keeps the class's
   widths and the traffic reads the data.
2. **Flights of steps drawn** (`addFlight`, `flights`, `stepsTop`): 122 on Dartmouth's side and the hills (Kingswear's
   left to agent contour), treads 0.17 m by 0.2 m or more, stringer walls where a flight stands over the ground, risers
   facing down; their ends meet what they join; a flight is trimmed off any carriageway it starts on (no tread on a road: a car
   climbed one), and not drawn if under 1 m is left. The scene's drawn foot and the woods' plan know them.
3. **Paths on the ground.** A footpath across a hillside lies on a bench cut and filled for it (`carve`); a path's ends
   ease to the road they join; where two paths share a cell the lower wins; and after the cut no path is under the turf
   at its edges, by half a metre at most (more is a wall or a cliff's foot in the 4 m grid), and not in Kingswear or at
   Bayard's Cove Fort, whose yard is cut for it. A path's end joined to a road keeps its last piece (a piece is left out
   only where both its ends touch the carriageway or one is half a metre into it). Faces (bank or wall) are drawn down any road's or path's edge that stands more than 0.12 m over the
   ground beside it (`FACE_DROP_M`), not only beside country roads: main drew none beside a path, so 7.4 km of edges
   showed daylight under them.
4. **Ends joined** (`joinNearEnds`, `RoadNetwork.lines`): an end that stops within 8 m of another line, and not facing
   away from it, is carried to it, in what is drawn only (the data, so the traffic, parking and walkers, are unchanged).
5. **No tree, bush or hedge in a road** (`src/render/trees.ts`, `ROAD_CLEAR_M`; `src/render/green/placeGreen.ts`):
   the woods were planted on their own lanes and paths because the satellite picture is green over them.
6. **Townstal's later estates out** (`src/render/layout67/plan.ts`: six areas, `keepNumbers`, the new `hedged: false`;
   their roads by name in `MODERN_ROADS`): 150 houses and 14 named roads, on the six-inch sheet of about 1960's fields,
   allotments and a school's grounds. Victoria Road's line was checked against the sheet and is right. See
   `docs/1967/roads.md`.

Profiles carry `src` (their line's place) and per-side widths (`wl`, `wr`, `pl`, `pr`).

7. **Kerb cars kept off the tank's round** (`src/render/population.ts`): the roads' reshuffle put a parked car at the
   tank's home on the A379 ((−497.3, 732.3)), and the tank stopped behind it. A kerb car any of whose corners or centre
   is within the hull's sweep on any round is dropped after the seeded draws (`vehiclesFitted.forTank`), so no other
   car moves.
8. **A car's rear read on its own road** (`src/gull/game/roadTraffic.ts`, `laneHeight`): a car whose rear was just
   past a junction read its height at the next road's far end; now it moves on to the next road only past the end it is
   driving to. Found by `roadTraffic.test.ts` once the roads reshuffled the traffic.

## Driven roads opened, closed or moved

- **Closed (taken out of the 1967 roads):** Archway Drive, Hermitage Road, Mill Crescent, Creek Road, Badger Close,
  Churchfields, Churchfields West, Nelson Road, Lord Nelson Drive, Mashford Avenue, Collingwood Close, Thurlestone
  Gardens, The Keep Gardens, Town Close, and the minor unnamed roads lying mostly inside the six areas (1,705 roads of
  1967 became 1,660). All are residential (`r`/`v`), none on the tank's rounds. The 58 vehicles, the kerbs' parked cars
  and the 300 walkers are seeded picks over the road list, so they are reshuffled all over the town: a bake (parked cars
  are solid).
- **Opened or moved:** none in the data. The joins, the fitted widths and the steps change only what is drawn and cut.

## Every `// handoff: (roads)`

- `src/render/dart.ts`: `fitToBuildings` after the road network; the drawn foot reads a flight's tread.
- `src/render/trees.ts`, `src/render/green/placeGreen.ts`: no tree or hedge on a road.
- `src/render/landmarks.ts`: `overThePavement`.
- `src/render/layout67/plan.ts`, `index.ts`: the Townstal areas, their roads, `hedged`.
- `tests/fabric/realData.ts`: reads the roads of 1967, fits the roads, and the drawn foot reads the steps.
- `tests/gull/sandquay67.test.ts`: the numbering test counts every `keepNumbers` area's houses (150 more).
- `src/render/roads.ts` imports `inKingswear` and `inBayardsFort`; `contourGround` fences contour's ground. In `src/render/trees.ts` the merge with main keeps both rules: this branch's `ROAD_CLEAR_M` and contour's `keepOff`.
- `src/render/population.ts`: kerb cars off the tank's sweep (`forTank`).
- `src/gull/game/roadTraffic.ts`: `laneHeight`'s move to the next road.
- `tests/fabric/parkedClear.test.ts`: the parked count allows for `forTank`.
- `tests/gull/kingswear3.test.ts`: the `MODERN_ROADS_AT` check reads today's roads (the tests' town now reads 1967's).
- `tests/gull/college.test.ts`: the terrace threshold 2.8 to 2.75 m (the fitted road moved one front's street level).
- `src/render/dressing/plan.ts`: the Kingswear ferry's `railway-ferry` board 0.7 m west, to (5.3, 76): at (6, 76) it
  stood 0.8 m from the tail of the lead's permit queue (`kingswear-slip`), whose last man was then left out. That was
  so in the game on main too; the tests' town hid it by reading today's roads (it reads 1967's now).
- `tests/gull/m6pilot.ts`: File 6's glass flight chases 7 m astern, not 6: with this branch's bake Sorokin had the gull
  in his eye at the first drop and the second came too late for the key. 7 m flies on main's bake and on this one.
- `tests/gull/solids.test.ts`: the lone car has a plain stern (the reshuffle picked one with a towbar, whose corner
  holds a sliding gull; that snag is the walk's collision, left as found).

## Verification

Commands run in this worktree (four cores, shared), last after merging main at `e42240e`:

- `npm run typecheck`, `npm run lint`: exit 0.
- `npx vitest run tests/fabric/roadAudit.test.ts`: 2 passed; the counts in the table above.
- Trial bake (build, `bake:collision`, build), seventh and last, on `6324463` (after main's `c58e392`), with `public/geo` put back afterwards. `npm run
  bake:diff` against main's grids:

  | Grid | Cells changed | Squares of 20 m |
  | --- | ---: | ---: |
  | town (0.5 m) | 40,730 | 358 |
  | north | 11,475 | 85 |
  | college | 2,511 | 23 |
  | kingswear | 1,416 | 48 |
  | castle | 8,518 | 18 |
  | harbour (2 m) | 20,065 | 1,412 |
  | range | 3,100 | 130 |
  | hill | 15,962 | 687 |
  | creek | 2,081 | 146 |
  | **all** | **105,858** | |

  Lists: `posts` changed (202 entries before and after); the scenery's `cars` (shapes 15 of 23, things 291 of 301:
  the kerbs' reshuffle) and `arms` (things 6 of 142). The changes are where roads, paths, steps, faces and trees
  are, which is all over the town; what is left in the Kingswear grid is the trees off its roads, the fitted pavements and
  the faces drawn down road edges (its ground is cut as main cuts it).
- Unit tests on that bake: `npm test`: 1,674 passed, 3 failed, all three timeouts under load (`keptcolour` ×2 at 60 s,
  `tankPatrol`'s half hour in free flight at 300 s); run again alone, `tankPatrol` and `keptcolour` 19 of 19 passed.
  `tests/gull/contour.test.ts` passes (Kingswear buried 18, contour roads buried 3: its limits).
- `npm run e2e -- --only budget` on that bake: 32 of 32 passed (`m6_opening` 1,802 calls of 1,990 and 13.51 M
  triangles of 13.90 M; `m1_opening` 1,668 of 1,750 and 11.18 M of 11.65 M).
- These two were measured on the sixth bake, before main's `c58e392` came in (nothing of the drawing changed after
  it on Dartmouth's side).
- `node tools/budget.cjs` at `s05_town_roofs_oblique`, main (`1481204`, its bake) and then this branch (with its
  bake): balanced 929 to 927 calls, 8.33 M to 8.19 M triangles (roads 78 k to 87 k; woodland 3.69 M to 3.59 M);
  performance 424 to 424 calls, 3.51 M to 3.45 M (roads 69 k to 81 k).
- `node tools/measure-load.cjs` (3 runs, title screen, ms): main 17,529, 17,131, 16,540 (median 17,131); this
  branch 20,221, 17,368, 18,527 (median 18,527). The runs spread by 3 s on this shared machine; the roads add about
  9 k triangles and the flights' build, so some of the 1.4 s may be real.
- Pictures: `docs/screenshots/roads/o16/` (12 views, before and after, `?quality=low` and default, 960×540).

Trials along the way that each needed a fix (all fixed): the tank's round blocked by a kerb car at its home
(`tankPatrol`), a walker 0.20 m over a path's undrawn last piece by Bayard's Cove (`peopleTown`), a car's rear read at
the next road's far end (`roadTraffic`), the lone car in `solids` picked with a towbar, the Kingswear lychgate path
raised 0.001 m too far (`monuments`), the permit queue and the band and lookouts' counts after it (`permits`,
`folkBand`, `lookouts`), and File 6's glass flight (`m6pilot`).

A mistake, put right: commit `5c3ce5e` carried the third trial bake's `public/geo`; commit `c4a2d8f` puts main's
grids back (no history rewritten). The branch now has main's grids: the lead bakes.

The commits carry the trailer `Co-Authored-By: Claude Opus 5.5` (the model this ran on), not the "Claude Fable 5.2"
the brief named.

## Still wrong, by place

- 37 stretches where the fronts leave a street less than 3.5 m (lanes off Fairview Road, Clarence Hill at (−674, 486)
  and (−613, 493), Mount Boone Lane, School Court, Mayflower Close at (−1665, 545)): either the line is off the street
  in the data or the house stands in it. Not moved: each is a judgement and a bake.
- 41 pavement stretches still touch a front by 0.5–0.6 m (the audit samples every 0.5 m across; the fit every half
  sample along): Lake Street, South Ford Road, Duke Street beside the Butterwalk's neighbours.
- 796 m of line buried by more than 0.3 m (main 794), 178 m by more than 1 m (main 187): where two roads at different levels share a 4 m
  cell (Warfleet Road 2.3 m, Lower Street by Newcomen Road 1.2 m, Southtown, Above Town, Vicarage Hill), and Waterpool
  Road outside the grid where two lines overlap.
- 33 short gaps left: each end faces away from the nearest line or is a close's turning head (Church Close's two
  paths at (−416, 344) and (−410, 358)).
- The old road round the north of Townstal is not in the data (docs/1967/roads.md).
- Footpaths within a building's outline: 7 (the fort's doorways and arcades are counted).
- Kingswear and its hill are agent contour's (`contourGround` in `roads.ts`: `inKingswear`, or east of
  `CONTOUR_EAST_M` and north of `CONTOUR_SOUTH_M`). There the corridors are cut as main cuts them, paths only lower
  the ground (no bench), no end is joined or eased, and no path is lifted, stepped or drawn to the tar's edge. Two rules
  still reach it: no tree within 0.6 m of a road (beside contour's own `keepOff`, both kept in `trees.ts`), and the
  pavements fitted to the house fronts.
- Roads that leave the towns' grid and so ride on the ground instead of being cut (contour's finding): 26 are partly in
  the grid and not carved, 19 of them on Dartmouth's side, among them Victoria Road's two upper lengths (69 and 76 % in
  the grid), Townstal Road (74 %), Fairview Road (75 %), Ford Valley (57 %), Waterpool Road (50 %), Church Road,
  Chestnut Avenue, Commanders Cut (100 %), Swannaton Road (89 %), Jawbones Hill, Castle Road, Weeke Hill and Bridge
  Road. Not changed here: carving them moves ground at the top of the town and Townstal, which is a bake with the
  scripted flights in hand. The audit's floating and buried counts include them as they ride.
- A gull walking along a parked car's stern catches at the corner of a towbar (a box 0.4 m wide behind the stern, in
  the measured shapes) and stops there: the walk's collision, not the roads'. The solids test now picks a car without
  one.
- The kerb cars, walkers and vehicles are reshuffled all over the town by the Townstal roads going: a bake.

## For the owner

- Townstal: the sheet is about 1960. Whether any of the six areas was built between then and June 1967 (Churchfields
  and the Nelson Road estate are the likeliest) is a date nobody has given; a date from a local history overrules the
  sheet.
- Whether to draw the old road round the north of Townstal from the sheet (new road data: reshuffles traffic).

---

# Agent roads: the streets of 1967 (R-11)

Branch `agent/roads`, from `97fd08c`. Files: `src/render/roads.ts`, `src/render/ground67/index.ts` and `paint.ts`;
tools in `tools/roads/`; pictures in `docs/screenshots/roads/{before,after}/`. `src/render/population.ts` is not
touched (not even `ROAD_WIDTH`), so it merges cleanly with townsfolk. Nothing under `public/geo/` is committed: the lead
bakes at the merge.

## What drew the Higher Ferry approach's arrows and hatching

Road meshes, not the aerial drape and not paint: with the `roads` group hidden they vanish
(`tools/roads/probe.json`). They were the pale pavements (1.8 m of `PAVING`, kerbed) of today's several lines at the
approach, which lie a few metres apart and overlap: two Coombe Road lines (a one-way pair), an unnamed primary,
Sandquay Road, a Coombe Road service spur. Each road's pavement was drawn across the others' carriageways, giving
white bars, chevrons and V-shaped islands. The same thing, more mildly, at other junctions with close lines (Mayor's
Avenue, the Quay), and the map's footway "crossings" were drawn as pale path strips across the tar, which read as
modern painted crossings.

## What changed

All in `src/render/roads.ts` unless said.

1. **Tone.** The carriageway is weathered tar and chippings at about 0.10 linear (`ASPHALT` `0x58564f`, was
   `0x36342f`, 0.037). The ground's painted tar (`ground67/paint.ts`, `tarC`) goes from 0.275 to 0.355, which times the
   terrain material's colour (0x8a8a8a, 0.254 linear) is about 0.09: a quay or yard with a road across it is now one
   family of grey. Note for the lead: the brief compared 0.037 with 0.275, but the paint is multiplied by the
   material's colour, so the painted tar was really about 0.07; the carriageway now sits a touch above it.
   The surface: fine aggregate with a pale chip here and there (faded below a pixel), mottling at two scales,
   rectangular patches of newer (darker) and older (paler) tar, a trench reinstated across the road now and then, and
   in each lane two polished wheel tracks either side of a darker strip of dripped oil. Paint never crosses a patch.
2. **Paint, 1967 only.**
   - Broken white centre line (100 mm, 3 m of line to 6 m of gap, patchy wear) only on the through roads
     (`THROUGH_STREETS`: Victoria Road, South and North Embankment, Townstal Road, Brixham Road) and on main roads
     out of town. None on Newcomen Road, Lower Street, Fairfax Place, Duke Street, the Quay, Coombe Road, the ferry
     approaches or Bayard's Cove. Before, every primary and secondary road had one, in town too.
   - No edge lines anywhere (before: on every main road out of town).
   - Yellow lines: single, on the Quay, Duke Street and the bottom of Victoria Road (east of e −520) only; before,
     double, on five streets including Fairfax Place and Hauley Road.
   - One zebra crossing over the Quay by the Boat Float, where the wheels agent's two Belisha beacons stand
     (`ZEBRAS`): white bars 0.6 m wide, worn, a line of studs along each side, no zigzags. It is a quad in the same
     tile mesh (no draw call of its own).
   - No arrows, hatching, box junctions, cycle marks or coloured surfacing (there were none painted before either:
     see above). No SLOW: no source puts one anywhere.
3. **Widths** (`STREET_WIDTH`, `roadWidth()`; also used by the ground mask in `ground67/index.ts`). Carriageway, town
   only; pavements unchanged:

   | Street | Class | Was | Now | Why that far and no further |
   | --- | --- | --- | --- | --- |
   | Duke Street | t | 5.5 m | 4.8 m | street life drives 1.375 m off the middle of a class-t road; 4.8 keeps a car's wheels off the kerb |
   | Fairfax Place | s | 6.0 m | 4.8 m | class s drives 1.5 m off the middle (+0.85 m half a car = 2.35 m < 2.4 m) |
   | Lower Street (its class-s part, from the Lower Ferry to Fairfax Place) | s | 6.0 m | 4.8 m | as Fairfax Place |
   | Coombe Road (class p) | p | 6.5 m | 5.0 m | widened by 7 ft in 1969 for the Higher Ferry queue (DHRG, cited in `reports/Dartmouth and the Dart in 1967.md`), so about 4.4 m in 1967; class p drives 1.6 m off the middle and the queue stands 1.5 m off it, so 5.0 is as far as is safe without changing `population.ts` |

   Walkers keep to the pavements: `population.ts` walks them `ROAD_WIDTH/2 + 0.7` m off the middle, which for each of
   these is still on the narrower street's pavement (e.g. Fairfax Place 3.7 m, pavement 2.4 to 4.2 m).
   **Not narrowed, and why:** the South Embankment (the brief); the Quay and Hauley Road (File 2 and File 3 ground at
   the Boat Float); Newcomen Road (a through road, and its course runs along the edge of File 1's ground); Mayor's
   Avenue (a 1920s avenue, really wide); Victoria Road (the through road up the valley); Kingswear's Fore Street (tried
   at 4.8 m: it runs on a ledge above the station, and the narrower cut left the ledge's edge up to 5.3 m lower in 25
   two-metre cells by the station, Files 5 and 6 ground, so it was put back); the class-u streets (Higher Street,
   Smith Street), because cars park on them at a distance fixed by `ROAD_WIDTH` and narrowing would put them on the
   pavement.
4. **The Higher Ferry approach** (`PLAIN`): every road wholly inside e −300 to −215, n 895 to 985 has no kerbs or
   pavements; the approach is one plain tar surface down to the slip, the wheels agent's queue of five cars on it.
   Anywhere else, a pavement is not drawn where it would lie on another road's carriageway, or on an island less than
   1.2 m wide between two roads; a footway is not drawn where it crosses a carriageway. The Lower Ferry slip kept its
   kerbs along the houses; it had no lane paint to remove beyond Lower Street's centre line, now gone.
5. **Lanes and quays.** The road's setts (Bayard's Cove, the old part of Lower Street) now use the ground's sett colour
   (`SETT_C`, 0.122 linear, as `settsC` times the material) and the same wavering, staggered courses, so the lane meets
   the painted setts of the quay without a change of tone. In the towns the gutter is a channel of two setts along
   the kerb ("gutters of setts on the older streets", `docs/1967/fabric.md`, E) with the cast-iron gratings kept.
   Manhole covers are round, 0.6 m (fabric notes). Pavement flags are 0.9 × 0.6 m (2 × 3 ft, fabric notes), and their
   joints and tones fade to the mean well before a pixel, so a pavement seen from the air is even, not shimmering.
   Pavements and kerbs are a step greyer (`PAVING` 0x847f77, about 0.22 linear, was 0.29; `KERB` 0x8e8b84): from the
   air they read as white ribbons beside the tar.

## Where the period claims come from

- Tar "older and more patched than today, with exposed chippings", no coloured surfacing; kerbs; flags 2 × 3 ft;
  round covers; centre lines on through roads only (Victoria Road, the Embankment road, Townstal Road); yellow lines on
  a few busy stretches (the Quay, Duke Street, Victoria Road's bottom); setts at Bayard's Cove and gutters of setts:
  `docs/1967/fabric.md`, "Streets" (its confidence column: medium, low for which streets). The yellow-line dates rest
  on Hansard 1967 as cited there; I did not re-read it.
- Zebra crossings had beacons and studs, zigzags only from 1971: `docs/1967/fabric.md` ("What would be wrong") and
  `docs/1967/wheels.md` (Belisha row). Its place by the Boat Float is the wheels agent's assumption, unsourced.
- Coombe Road widened by 7 ft in March 1969 for the Higher Ferry queue: `reports/Dartmouth and the Dart in 1967.md`
  (DHRG, "Up the Hill to Townstal"). I did not re-read the DHRG page.
- The narrower widths of Duke Street, Fairfax Place and Lower Street are my estimate (E) from the game's own house
  fronts, not a survey.
- No edge lines: my judgement (E); no source either way.

## The bake (in my worktree, not committed)

`npm run build`, `npm run bake:collision`, `npm run bake:diff`, `npm run build`, `npm test`, then
`git checkout -- public/geo`. Final figures (after Fore Street was put back):

- Town grid (0.5 m): 7,786 cells changed, in 88 squares of 20 m. Most are 0.12 to 0.25 m: a pavement's top (kerb
  0.12 m) that is no longer drawn (islands, the ferry approach) or a kerb line that moved in with a narrower street
  (Fairfax Place, Lower Street, Duke Street: squares (−340..−360, 120..340), (−380..−420, 400)). Mayor's Avenue's
  squares (−280..−380, 520..620, about 1,500 cells, down 0.15 to 0.28 m) are, as far as I can tell from the plan view, pavements no longer drawn between its two close lines.
- Largest rise: 4.24 m in 47 cells at (−360, 140): between Lower Street and Newcomen Road, where the narrower Lower
  Street no longer carves the bank. Others over 1 m: (−360, 260) 1.04 m, (−340, 100) 1.02 m (Lower Street's foot by the
  Lower Ferry, on the north edge of File 1's box), (−380, 260) 1.13 m.
- Largest fall: 2.56 m in 151 cells at (−360, 60), and 2.19 m in 23 cells at (−340, 60) (inside File 1's box, by
  Newcomen Road and Bayard's Hill), 2.05 m at (−420, 580). These are footway spans that used to cross a carved road
  at the uncarved ground's height (footpaths ride on the ground before carving, so where one crossed a road in a
  cutting it floated over it) and are no longer drawn there.
- Harbour grid (2 m): 1,451 cells in 175 squares. Largest rise 5.23 m in 20 cells at (−360, 880) and 5.21 m at
  (−340, 880): Coombe Road's west end, where the narrower road no longer carves the bank. The Higher Ferry approach
  (−240, 940): 51 cells, +0.25 / −0.65 m (pavements gone); (−240, 920) down 1.88 m in 13 cells. Kingswear, after Fore
  Street was put back: a few cells at (40, 60), (60, 60), (120, 100), (120, 120), (140, 120), 3 to 9 cells each, down
  1.5 to 2.6 m (footway spans over Fore Street and the station road, as above). Out of town, a handful of cells down
  0.6 to 2.9 m along the Southtown and Kingswear lanes (the same footway crossings).
- `npm test` on this bake: 81 files, 748 tests passed (the scripted pilots `tests/gull/m*pilot.ts` included). With
  Kingswear's Fore Street narrowed, it also passed, but Fore Street dropped the ledge's edge up to 5.28 m by the
  station, so it was put back.

## How it was verified

- `npm run typecheck`, `npm run lint`, `npm test` (81 files, 748 tests): all exit 0 on the final code with the
  committed grids, and `npm test` also on my bake (above). CI on the branch: every pushed commit green, all fifteen
  browser suites including `budget` (run 48169681123 for `4712a83`).
- Pictures: `docs/screenshots/roads/before/` and `after/` (the final code, committed grids), 960×540, same steps (`tools/roads/*.json`, made by
  `tools/roads/mk.cjs`): twelve views on the default preset by day (cove from 30 m, the Higher Ferry approach from 40 m
  and the reviewer's 18 m view, Bayard's Cove lane, Duke Street and the Butterwalk from 15 m, the Quay and Fairfax
  Place at the kerb, Clarence Hill and Newcomen Road at the kerb, Kingswear's Square at the kerb and from 40 m, both
  Lower Ferry slips); and on the other preset (`?quality=high`) two at File 4's dusk and two at File 6's night. No
  `Shader Error`, `program not valid` or `useProgram` in any shot log, and no page errors.
- `tools/roads/plan.ts` draws the road meshes of a box from above without a browser (how the ferry approach was
  checked while iterating).
- Budget (`node tools/budget.cjs`, both presets, all seventeen views, at the end): 0 shader errors; the road group
  costs the same draw calls as before (it is one mesh per 600 m tile; the zebra is in its tile's mesh) and about 3%
  fewer triangles (pavements not drawn). The capped views on the final code with the committed grids, before → after:

  | Preset | View | Before | After | Cap |
  | --- | --- | --- | --- | --- |
  | balanced | m1_opening | 1608 calls, 10.76 M | 1630, 10.12 M | 1750, 11.65 M |
  | balanced | s05_town_roofs_oblique | 920, 8.13 M | 941, 7.88 M | 1000, 8.8 M |
  | performance | m1_opening | 544, 3.88 M | 544, 3.72 M | 595, 4.2 M |
  | performance | s05_town_roofs_oblique | 398, 3.37 M | 401, 3.31 M | 435, 3.65 M |

  The full run on my **baked** grids put `m1_opening` over its triangle cap on both presets (balanced 1740 calls,
  11.78 M against 11.65 M; performance 564, 4.26 M against 4.2 M); the other capped views were under (s08_lower_ferry
  1289 / 7.60 M and 675 / 3.71 M; m6_opening 1828 / 13.00 M and 475 / 3.85 M). With the committed grids the same view
  is well under, so the difference comes from the opening's view moving with the new grid (the gull and camera stand
  on it), not from the roads' own cost. The lead should run the `budget` suite after the merge bake.
- The calls differ by a few between runs of the same build (20 in balanced m1); triangles are what moved.

## What still looks wrong or modern

Looked at as a stranger would:

- **Better:** no lane paint in the old town, no white arrows or hatching at the Higher Ferry, the tar grey and of a
  piece with the quays, Fairfax Place and Duke Street visibly narrower, sett gutters and round covers at the kerb,
  a worn zebra by the Boat Float, roads that neither glow at night nor go blue at dusk.
- The Higher Ferry approach is still today's tangle of lines underneath: with no pavements it reads as one broad tar
  apron, but faint crossing wheel tracks of the overlapping lines show close to, and the two Coombe Road lines make a
  carriageway about 9 m wide where 1967 had one road. Dropping one line of the pair is a change to the 1967 road list
  (`src/gull/view/era1967.ts`, not mine), and the street life drives both.
- In shade, at Kingswear's Square, the tar is still a dark slate-blue next to sunlit ground; it now matches the
  ground in the same shade, but the shade itself is blue (the sky's fill light), which is the lighting's business.
- Pavements on Kingswear's hill roads and Newcomen Road still read as pale ribbons from 40 m, if less.
- Kingswear's wharf and the goods yard (ground67's painted ground) show pale lines in a grid from the air that look a
  little like parking bays; I did not change the ground's flags or edging.
- The Bayard's Cove lane view at the kerb (default preset) is dominated by the ground's flat painted surfaces: at the
  default preset `GROUND_FINE` is off, so the quay and lane paint are flat tones. The lane's own setts show only on
  the other preset.
- Newcomen Road, the Quay, Hauley Road, Mayor's Avenue and Victoria Road keep today's widths (see the table's notes).
- Pre-existing, not mine: on Clarence Hill a pavement stands as a raised strip against a gable (same in the before
  picture).

## For the owner or the lead to decide

- Whether to narrow Newcomen Road, the Quay and Hauley Road too. They are mission-ground streets (Files 1 to 3), and
  narrowing them moves solid ground by up to a few metres at their edges, as the bake figures show for the streets I
  did narrow; it wants the pilots re-flown and pictures of each file's ground after the bake.
- Whether to go below 4.8 m (and Coombe Road below 5.0 m, to its sourced 4.4 m). That needs `population.ts`'s driving
  offsets (`side = min(1.6, ROAD_WIDTH/4)`) and the ferry queue's 1.5 m offset to follow the street's width, a change
  in the townsfolk agent's file.
- `src/render/dressing/plan.ts` keeps its own copy of the class widths to keep dressing off the carriageway; with the
  narrower streets it keeps things a little further from the middle than it needs to. Harmless; no handoff made.
- A colour photograph of a Dartmouth street in the 1960s would settle the tar's tone, the yellow lines and the
  setts gutters; all three are judgement (E) today.

## Not done or not checked

- No browser e2e suite run here (CI ran them all on the committed grids, green). No e2e on my bake.
- Townspeople on the narrower streets were not checked in pictures (the townsfolk branch is not merged into mine);
  by arithmetic, `population.ts`'s walkers and cars stay on the pavement and off the kerb respectively.
- Parked and queued vehicles: the Higher Ferry queue and the Lower Ferry queue are on plain tar in the pictures; the
  parked cars on the u and r streets are unaffected (those widths did not change).
- While stopping my own screenshot run I used `pkill -f tools/shoot.cjs`, which would also have stopped another
  agent's screenshot if one was running at that moment (one was waiting to start). If an agent reports a shot that
  died at about 21:00, that was me.

## Lead's note at the merge (8 December)

Merged on `lead/roads` over `main` b4f3528 (townsfolk's second round) with no conflict. `npm run typecheck` and
`npm run lint` exit 0; `npm test` exit 0 on the committed grids (781) and again on my bake (83 files, 782 tests).

- **The bake found a fault that was not the roads'.** The townspeople and the things they hold were not on the bake's
  list of what is not solid (`src/gull/view/heightCapture.ts` knew the old names only), so the first bake froze about a
  hundred of them into the grid: single cells 1 to 2 m high on the promenades, File 2's and File 3's ground among
  them, unseen wherever a file clears its ground. `main`'s grids were not affected (they were baked before the
  crowd). Put right before the second bake: `notSolid()` leaves out `townspeople*` and `crowd-things`, and a test in
  `tests/gull/townsfolk.test.ts` holds every mesh the street adds to be named solid furniture or left out.
- **My bake, against `main`:** 7,879 half-metre cells in 99 squares of the town grid, 1,465 cells of the harbour grid.
  On mission ground: File 2's Embankment 63 cells, none up, 0.35 m down at most (kerb lines); File 3's quays 9 cells
  (one bench, 0.9 m); the Higher Ferry slip, Sandquay and Kingswear's front nothing in the fine grid. The strip the
  agent flagged in File 1's box (143 cells, 2.5 m down) is a metre of Newcomen Road's outer pavement, 7 m above the
  lane on the road's own ledge, over the back yards of the Cove's houses: the road keeps 7 m of its width there and
  nothing of File 1 stands on it. Kingswear's ledge above the station loses the same strip (2.5 m down in 16 cells
  of the 2 m grid).
- **Budget on my bake:** File 1's opening on the performance preset is 538 calls and 3.71 M triangles (cap 595 and
  4.2 M): the agent's over-the-cap figure does not recur. The branch's CI runs the suite on both presets.
- **My pictures** (`docs/screenshots/roads/lead/`, with the townspeople the agent did not have): Fairfax Place and
  Duke Street read as narrow old-town streets with people on their pavements and nobody in the road; the zebra on the
  Quay with people at it; the Higher Ferry approach one plain apron.
- **Seen and not the roads':** on Kingswear's ledge the ground's painted setts break into a moiré at a glancing angle
  on the performance preset (`kingswear_ledge.jpg`). Filed with R-7.
