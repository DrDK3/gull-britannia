# Agent ways: every road and path, and every sunken house (O-70, O-71, O-73)

The owner flew the live game on 16 December and asked for two things:
- every path and road checked ("too high above ground, too thick or disconnected", "breaks in the road");
- "sunken houses" found and corrected.

Branch `agent/ways`, from `lead/castleway` (c207cb1), with `origin/main` (d519d25) merged in.

## What changed

**Two new audits on the real town, measured on the meshes as built.**

- `tests/fabric/wayAudit.ts` and `wayAudit.test.ts` audit every road and path strip over the whole play area (`PLAY_BOUNDS` and its `also` boxes, both banks).
  - **How it reads.** It builds `RoadNetwork.mesh` and splits it into tops and faces. It reads every outer edge of a top every 0.5 m, and every profile across.
  - **What it reads against.** The ground as drawn: inside the town grid, the grid's triangles as snapped to the walls; beyond it, the 8 m terrain's own triangles (`src/render/farGround.ts`).
  - **What it allows.** A kerb up to 0.15 m. It passes over an edge against a building or Kingswear's formation wall.
  - **The classes:**
    - high: an edge more than 0.12 m over the ground, with nothing drawn down to it;
    - thick: a face more than 0.3 m deep;
    - buried edge and buried: the ground over the top by more than 0.05 m;
    - gap: another strip 0.5 to 1 m beyond the edge;
    - step: a strip beside it more than 0.05 m lower;
    - hole: the middle and an edge both open.
  - With `--silent=false` it lists the worst fifty of each class by place.
- `tests/fabric/sunkenAudit.ts` and `sunken.test.ts` count sunken houses by house.
  - Each house is judged by its worst wall of 3 m or more in play. Party walls are skipped.
  - The audit reads the drawn ground 0.5 m out from the wall. A wall fails if:
    - the ground is over its door's level (**door**); or
    - the ground is more than 0.3 m over the ground its shader was drawn for (**turf over**); or
    - less than 1.8 m of wall shows (**low**).

**Mends, by cause.** No road was added, removed or moved in plan.

1. **A road that leaves the town grid is now draped on the ground beyond it** (`src/render/roads.ts`: `DRAPE_STEP_M` 2 m, profile `drape`, `cross`).
   - Before: such a road was sampled every 6 m and laid level across at its higher edge, with an earth face down the other side. On the hill's and the creek's lanes (Fairview Road, Townstal, Week Lane) that came to 12 km of faces more than a metre deep.
   - Now: every sample outside the grid lies on the terrain's own drawn triangles, and the strip follows the drawn ground across. A road with any part in the grid is carved as before.
   - `DartScene` passes `far` to the network: the RDYC platform, then the town grid, then the terrain's triangles.
   - `net.mesh` now draws faces down to `drawnGroundAt` (the ground as drawn), not the raw grid.
2. **The paths' bench** (`src/render/roads.ts`).
   - `PATH_CLEAR` goes from 2.6 to 3.6 m.
   - Kingswear's paths now lie on a bench too. Before, they only lowered the ground under themselves, and for about 2 km they stood on faces over their slopes.
   - **No path's bench reaches the railway's bed.** The new `src/render/layout67/railBed.ts` (`railBedMask`) keeps 2.6 m from every running road's centre line, and the mask is passed to `carve`. Without it, the wider bench let the release road's ground down 0.5 m in a step, and `trains.test.ts` failed.
3. **A house's shelf may now be cut into a road's corridor beyond the road's own ground.**
   - `reached` is now marked only within `p.w + p.pave + OWN_M`, and everywhere in Kingswear.
   - Before, the corridor's fill at the road's level ran up to a lower house's back wall and buried it to the eaves (Southtown's river side, Fairview Road).
4. **The drawn ground is no longer pulled up a wall from the uphill side** (`src/render/fabric/groundFit.ts`, `UPHILL_KEEP_M` 0.5).
   - Before, `snapToWalls` moved any point within 1.5 cells of a wall to the wall's foot. A point metres above the house was moved too, which drew a bank of turf over its windows.
   - Now a point more than 0.5 m over the house's foot keeps its own height.

**The tests follow the game.**
- `tests/fabric/realData.ts` takes the same `far` and `railBedMask` as the game.
- `tests/fabric/roadAudit.ts` reads the terrain's own triangles beyond the grid and adds `net.cross`. Its NOW table is lowered.
- `facadeAudit.test.ts`: the limit on hill-facing wall showing under 1.8 m goes from 800 m to 710 m.
- `contour.test.ts`: both contour roads are now carved and draped. The Kingswear buried limit goes from 18 to 28 m; floating fell from 381 to 188 m.

## Numbers

**Ways audit** (metres, high detail, whole play area):

| Count | Before | Now |
| --- | ---: | ---: |
| thick (a face over 0.3 m) | 24,198 | 5,604 |
| thick over 1 m | 12,192 | 3,214 |
| high (edge in the air) | 7,975 | 4,006 |
| high over 1 m | 2,095 | 409 |
| buried edge | 6,052 | 2,516 |
| buried (ground over the top) | 2,314 | 1,425 |
| hole | 195 | 152 |
| step | 370 | 225 |
| gap | 361 | 526 |

- **Gap is up.** Country junctions that were drawn as wedges in the air before, and counted as high or step, now meet with a seam.
- **What is left of thick is mostly drawn on purpose:** the side walls of flights of steps down a slope, and Kingswear's Fore Street pavement over the railway's retaining wall.

**Sunken houses** (by house):

| Count | Before | Now |
| --- | ---: | ---: |
| houses | 1,567 | 992 |
| a door under the ground | 54 | 30 |
| turf over what is drawn clear of it | 1,345 | 732 |
| under 1.8 m of wall showing | 776 | 406 |
| turf 1 m or more over | 783 | 193 |

**roadAudit:**

| Count | Before | Now |
| --- | ---: | ---: |
| floating m | 218 | 182 |
| floating over 1 m, m | 9 | 3 |
| buried m | 796 | 566 |
| buried over 1 m, m | 178 | 175 |
| footway in building | 37 | 36 |

All its other counts are unchanged.

**facadeAudit, "a storey of a house above the hill":** 717 m at the start of the round, 699 m now. Walls showing nothing: 109 m.

## The worst hundred of the first audit, and what became of them

These are ranked by depth times the square root of length, and read against the audit as it stood before the rail-bed rule.
- **mended:** no fault lies within 8 m now.
- **less:** the worst fault within 8 m is under half as deep.

Of the hundred, 52 are mended, 26 are less and 22 are left. Most of those left are the side walls of steps and the pavement over the formation wall.

| # | kind | strip | at (e, n) | side | by / along | now |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | thick | carriageway | (-1017.1, 304.3) | Dartmouth, country | 4.95 m over 39 m | mended |
| 2 | thick | carriageway | (-968.5, 364.1) | Dartmouth, country | 5.41 m over 30 m | less (thick 1.12) |
| 3 | thick | steps | (421.6, -900.4) | Dartmouth, country | 4.8 m over 30.6 m | left (thick 4.8) |
| 4 | buried edge | steps | (433.3, -903.7) | Dartmouth, country | 5.5 m over 21.1 m | left (buried edge 0.71, thick 0.74) |
| 5 | thick | carriageway | (-789.6, 404.8) | Dartmouth, country | 3.79 m over 40.5 m | mended |
| 6 | thick | carriageway | (-1086.4, 312.7) | Dartmouth, country | 2.92 m over 67 m | mended |
| 7 | thick | carriageway | (-1018, 352.3) | Dartmouth, country | 4.51 m over 28 m | mended |
| 8 | thick | carriageway | (-1131.5, 257.6) | Dartmouth, country | 3.59 m over 40 m | mended |
| 9 | thick | carriageway | (-1161.6, 202.6) | Dartmouth, country | 3.52 m over 40.5 m | less (gap 0.25, gap 0.75) |
| 10 | thick | carriageway | (-917.7, 374.3) | Dartmouth, country | 3.26 m over 40.5 m | mended |
| 11 | thick | carriageway | (1287.3, -663.7) | Kingswear, country | 3.94 m over 27.5 m | less (buried edge 0.07, buried 0.1) |
| 12 | thick | carriageway | (-1113.9, 308.3) | Dartmouth, country | 3.09 m over 41.5 m | less (buried edge 0.05) |
| 13 | thick | carriageway | (561.2, -142.3) | Kingswear, country | 3.14 m over 40 m | less (high 0.19, high 0.15) |
| 14 | thick | pavement | (-1023.3, -69) | Dartmouth, country | 3.01 m over 40.5 m | mended |
| 15 | thick | carriageway | (-1087.4, 338.8) | Dartmouth, country | 2.96 m over 41.5 m | less (buried edge 0.06) |
| 16 | thick | carriageway | (-878, 382.1) | Dartmouth, country | 2.98 m over 40.5 m | mended |
| 17 | thick | carriageway | (-1105.9, 288.7) | Dartmouth, country | 3.45 m over 29.5 m | less (buried edge 0.08) |
| 18 | thick | pavement | (-1361.7, -82.4) | Dartmouth, country | 2.89 m over 41 m | mended |
| 19 | buried | carriageway | (-31.9, -557.5) | Dartmouth, country | 3.25 m over 31 m | left (buried edge 1.98, buried edge 1.04) |
| 20 | thick | pavement | (-995.2, -40) | Dartmouth, country | 2.83 m over 40.5 m | left (buried edge 0.92, thick 1.45) |
| 21 | thick | pavement | (-1321.9, -77.1) | Dartmouth, country | 2.78 m over 40.5 m | mended |
| 22 | buried edge | steps | (-309.5, -24.2) | Dartmouth | 3.7 m over 22.6 m | left (gap 0.25, high 0.49) |
| 23 | thick | carriageway | (-1223.4, 195.9) | Dartmouth, country | 2.66 m over 42 m | mended |
| 24 | high | carriageway | (-985.9, 359.9) | Dartmouth, country | 6.05 m over 8 m | less (high 1.29, thick 1.16) |
| 25 | thick | path | (395.5, -86) | Kingswear | 2.37 m over 51.5 m | less (thick 0.47, thick 0.9) |
| 26 | thick | pavement | (-1052.6, -96.4) | Dartmouth, country | 2.67 m over 40.5 m | mended |
| 27 | thick | carriageway | (-1842.6, 1122.1) | Dartmouth, country | 2.04 m over 67.5 m | less (gap 0.5) |
| 28 | thick | pavement | (-1238.5, -75.6) | Dartmouth, country | 2.82 m over 34 m | mended |
| 29 | thick | pavement | (289, -50) | Kingswear | 2.86 m over 33 m | left (buried edge 0.9, buried edge 2.33) |
| 30 | thick | pavement | (-1119.1, -117.6) | Dartmouth, country | 2.52 m over 41.5 m | mended |
| 31 | thick | carriageway | (-1141.2, 237.3) | Dartmouth, country | 3.58 m over 20.5 m | mended |
| 32 | thick | carriageway | (-1202.6, 161) | Dartmouth, country | 2.74 m over 34.5 m | mended |
| 33 | thick | pavement | (345.7, -62.2) | Kingswear | 3.24 m over 24.5 m | left (gap 0.75, buried edge 0.43) |
| 34 | thick | path | (-102.5, -443.4) | Dartmouth, country | 2.94 m over 29 m | left (high 0.9, high 2.34) |
| 35 | thick | carriageway | (472.5, -101.8) | Kingswear, country | 2.43 m over 40.5 m | less (high 0.22, high 0.22) |
| 36 | thick | carriageway | (530.3, -121.2) | Kingswear, country | 3.04 m over 25.5 m | mended |
| 37 | thick | pavement | (237.6, -38.2) | Kingswear | 2.69 m over 32.5 m | left (high 0.17, buried edge 0.47) |
| 38 | thick | carriageway | (-1234.2, 135.8) | Dartmouth, country | 2.38 m over 41.5 m | less (gap 0.25) |
| 39 | thick | carriageway | (589.7, -170.7) | Kingswear, country | 2.76 m over 30.5 m | mended |
| 40 | thick | carriageway | (-1183.3, 200.2) | Dartmouth, country | 2.78 m over 30 m | less (buried edge 0.1, buried edge 0.07) |
| 41 | thick | carriageway | (-1038.7, 362.5) | Dartmouth, country | 2.43 m over 38.5 m | mended |
| 42 | thick | carriageway | (-1055.9, 339.2) | Dartmouth, country | 2.35 m over 40.5 m | less (high 0.17) |
| 43 | thick | carriageway | (79.7, -606.9) | Dartmouth, country | 2.35 m over 40.5 m | left (high 0.86, high 1) |
| 44 | thick | carriageway | (137.2, 1353.8) | Kingswear, country | 2.28 m over 40.5 m | mended |
| 45 | thick | steps | (-381.9, 268.2) | Dartmouth | 1.66 m over 73.7 m | left (high 0.22, thick 0.44) |
| 46 | thick | pavement | (-1288, -71.6) | Dartmouth, country | 2.81 m over 25.5 m | mended |
| 47 | thick | carriageway | (-1314, 136) | Dartmouth, country | 2.21 m over 40.5 m | mended |
| 48 | thick | pavement | (-324.4, 19.5) | Dartmouth | 2.2 m over 40.5 m | left (thick 2.2) |
| 49 | thick | pavement | (-1085.7, -119) | Dartmouth, country | 2.42 m over 33 m | mended |
| 50 | thick | carriageway | (-838.7, 391.6) | Dartmouth, country | 2.89 m over 23 m | less (high 0.5, thick 1.25) |
| 51 | thick | carriageway | (259.7, -579) | Dartmouth, country | 5.64 m over 6 m | mended |
| 52 | thick | pavement | (-738.7, 57.3) | Dartmouth, country | 2.21 m over 39 m | less (thick 0.37, thick 0.47) |
| 53 | thick | carriageway | (-1800.3, 845.1) | Dartmouth, country | 2.18 m over 40 m | mended |
| 54 | thick | carriageway | (91.1, 1420.9) | Kingswear, country | 2.41 m over 32.5 m | mended |
| 55 | thick | pavement | (-310.4, -26.3) | Dartmouth | 2.91 m over 22 m | left (gap 0.25, high 0.49) |
| 56 | thick | carriageway | (-158.7, -409.6) | Dartmouth, country | 5.55 m over 6 m | less (thick 2.38, thick 1.94) |
| 57 | thick | carriageway | (231.6, 1280.6) | Kingswear, country | 2.02 m over 43.5 m | mended |
| 58 | thick | carriageway | (-1058.3, 366.6) | Dartmouth, country | 2.3 m over 33.5 m | mended |
| 59 | thick | carriageway | (111.8, 1385.1) | Kingswear, country | 2.09 m over 40.5 m | mended |
| 60 | thick | carriageway | (-1001.3, 386.5) | Dartmouth, country | 2.07 m over 41 m | less (buried edge 0.84, buried 0.72) |
| 61 | thick | pavement | (-758.3, 22) | Dartmouth, country | 2.1 m over 39.5 m | mended |
| 62 | thick | carriageway | (-1345, 110.1) | Dartmouth, country | 2.06 m over 41 m | mended |
| 63 | thick | carriageway | (253.8, -580) | Dartmouth, country | 5.36 m over 6 m | mended |
| 64 | thick | carriageway | (230, 1240.3) | Kingswear, country | 2.02 m over 42 m | mended |
| 65 | thick | path | (170.9, -586.6) | Dartmouth, country | 2.17 m over 36 m | left (high 0.38, thick 0.54) |
| 66 | thick | carriageway | (-1840.3, 848.7) | Dartmouth, country | 2.04 m over 40.5 m | mended |
| 67 | high | steps | (-272.1, 139.2) | Dartmouth | 3.02 m over 18.2 m | left (buried edge 1.67, high 3.02) |
| 68 | thick | pavement | (-962.6, -16.4) | Dartmouth, country | 2.01 m over 41 m | less (thick 0.32) |
| 69 | thick | carriageway | (-1706, 649.9) | Dartmouth, country | 2.02 m over 40.5 m | mended |
| 70 | thick | carriageway | (44.7, 1491) | Kingswear, country | 2.01 m over 40.5 m | mended |
| 71 | thick | carriageway | (-1050.5, 175.7) | Dartmouth, country | 1.43 m over 80 m | less (gap 0.5) |
| 72 | thick | carriageway | (-1161.5, 272.5) | Dartmouth, country | 2.13 m over 36 m | mended |
| 73 | thick | steps | (-253.3, -242.8) | Dartmouth, country | 2.63 m over 23.5 m | mended |
| 74 | thick | carriageway | (-1673.8, 625.5) | Dartmouth, country | 2 m over 40.5 m | mended |
| 75 | thick | carriageway | (-127.6, -610) | Dartmouth, country | 5.3 m over 5.5 m | left (buried edge 0.23, buried edge 0.09) |
| 76 | thick | carriageway | (-11.9, 1434.7) | Kingswear, country | 4.39 m over 8 m | mended |
| 77 | thick | carriageway | (473.5, 134.4) | Kingswear, country | 1.91 m over 40.5 m | less (thick 0.66, step 0.59) |
| 78 | buried | carriageway | (-14.7, -497.1) | Dartmouth, country | 2.42 m over 25 m | left (buried edge 1.07, buried edge 1.8) |
| 79 | high | carriageway | (-157.6, -414) | Dartmouth, country | 5.6 m over 4.5 m | less (thick 0.96, high 1.48) |
| 80 | high | steps | (-247.6, -247.6) | Dartmouth, country | 3.24 m over 13.3 m | mended |
| 81 | high | steps | (-272.1, 140.6) | Dartmouth | 2.84 m over 17.3 m | left (buried edge 1.67, high 3.02) |
| 82 | thick | pavement | (-694.1, 127.6) | Dartmouth | 1.89 m over 39 m | less (thick 0.4, buried edge 0.12) |
| 83 | high | path | (-286, -301.3) | Dartmouth, country | 3.25 m over 13 m | left (thick 2.67, high 2.19) |
| 84 | thick | carriageway | (21.5, 1524) | Kingswear, country | 1.84 m over 40.5 m | mended |
| 85 | thick | carriageway | (165.8, 1325.3) | Kingswear, country | 1.84 m over 40.5 m | mended |
| 86 | thick | carriageway | (265.6, -578) | Dartmouth, country | 4.77 m over 6 m | mended |
| 87 | thick | carriageway | (1029.9, -650.1) | Kingswear, country | 2.46 m over 22.5 m | less (buried 0.06) |
| 88 | thick | carriageway | (-4.4, 1425.7) | Kingswear, country | 4.55 m over 6.5 m | mended |
| 89 | thick | carriageway | (-1049.4, 274.7) | Dartmouth, country | 1.79 m over 41.5 m | mended |
| 90 | high | carriageway | (-1951.1, 921) | Dartmouth, country | 5.04 m over 5 m | less (buried edge 0.19, high 0.36) |
| 91 | high | carriageway | (-816.6, 398.6) | Dartmouth, country | 5.61 m over 4 m | mended |
| 92 | thick | carriageway | (1088.6, -600.3) | Kingswear, country | 1.74 m over 41.5 m | mended |
| 93 | buried edge | pavement | (230.6, 187.2) | Kingswear | 2.41 m over 21.6 m | left (high 0.81, high 0.66) |
| 94 | thick | steps | (466.7, -825.1) | Dartmouth, country | 2.35 m over 22.5 m | left (high 0.45, thick 0.68) |
| 95 | thick | carriageway | (-1075.3, 243.7) | Dartmouth, country | 1.76 m over 39.5 m | mended |
| 96 | thick | pavement | (414.8, -82.3) | Kingswear | 2.47 m over 20 m | left (buried edge 2.47, buried edge 2.66) |
| 97 | thick | carriageway | (-1976.9, 907.7) | Dartmouth, country | 2.16 m over 25.9 m | mended |
| 98 | high | carriageway | (-971, 368.2) | Dartmouth, country | 4.3 m over 6.5 m | less (thick 1.12) |
| 99 | thick | pavement | (-922.9, -9.1) | Dartmouth, country | 1.72 m over 40.5 m | mended |
| 100 | thick | carriageway | (-0.8, 1420.9) | Kingswear, country | 4.26 m over 6.5 m | mended |

## Pictures

`docs/screenshots/ways/` holds twelve places at 960×540, before and after, 72 pictures in all.
- **Views.** Each place is seen from the road at 1.8 m on both presets (`default` and `high`), and from about 25 m up on the default preset.
- **File names:** `NN-<fault>_<e>_<n>-<road|air>-<preset>-<before|after>.jpg`.
- **Builds.** Before is lead/castleway. After is this branch before the merge, with its trial bake.
- **Steps files.** `tools/ways/mk.cjs` writes them from `tools/ways/views.json`, the audit's forty worst places.

I looked at every after picture. What they show:
- **01, 04, 10, 11, 14, 17, 19, 20, 23:** an earth wall several metres high beside the road is gone, and the road lies on its hillside.
- **26:** the flight up the bank is drawn, where it was under the turf.
- **28, 35:** a house that was buried to its windows now stands with its wall clear.

Of the forty places, some show no change, rightly:
- Fore Street's pavement at Kingswear, which is the retaining wall.
- The river stairs at the South Embankment. Their side wall is now drawn down to the bed, as a stone flight against the quay.

## Trial bake (not committed; `public/geo` reset)

On the merged tree: `npm run build` exit 0, `bake:collision` 0, `bake:diff` 0, `build` 0. The `bake:diff` table:

| grid | cells changed | squares of 20 m |
| --- | ---: | ---: |
| town (0.5 m) | 90,365 | 360 |
| north (0.5 m) | 17,081 | 79 |
| college (0.5 m) | 4,325 | 28 |
| kingswear (0.5 m) | 22,286 | 102 |
| castle (0.5 m) | 5,371 | 18 |
| harbour (2 m) | 47,227 | 2,326 |
| range (2 m) | 3,313 | 167 |
| hill (2 m) | 15,015 | 1,046 |
| creek (2 m) | 8,066 | 350 |
| **all** | **213,049** | |

- **Lists changed:**
  - posts: 208 then and 208 now, contents changed;
  - cars: 39 of 308;
  - arms: 6 of 142;
  - station: 3 shapes, and 38 things of 672;
  - market: 24 shapes of 73, and 60 things of 254.
- **Why the cells changed.** The ground changes wherever roads and paths meet slopes or houses. The most change is on Fairview Road and Townstal at (-600, 200): up 8.6 m, down 3.8 m. Next come the creek's lanes and the castle's paths at (480, -740).
- **Why the lists changed.** The cars and arms stand on the roads' new levels.
- **Not traced:** why the market's and the station's lists changed. It may be the ground under their pieces, or the committed bake may have been stale. The lead should look at this when baking.

## How it was verified

**Checks on the merged tree, with the trial bake in place.**
- `npm run typecheck`: exit 0. `npm run lint`: exit 0.
- `npm run build`: exit 0.
- `npm test`: exit 0. 212 files and 1,831 tests passed in 2,557 s. This covers every scripted flight (`m*pilot`), the strangers, `openings`, `feet`, `filesFeet`, `photographs`, `camera`, `peopleTown` (three minutes on both presets), `tankPatrol` (the half hour), `tankEntrance`, `ferryQueues`, `riverTraffic`, `carsAndPeople`, `trains`, `inns`, `listed` and `landmarks67`.
- The tests the lead named for a change to a road's level, each run alone afterwards, all exit 0: `carsAndPeople` (2 passed), `roadTraffic` (5), `tankPatrol` (11), `patrols` (5), `peopleTown` (6), `townsfolk` (10).

**Before the merge** (first trial bake), `npm test` ran 5 failed and 203 passed files.
- Four failures were timeouts under load: `patrols`, `peopleTown`, `keptcolour`, and `tankPatrol`'s File 3 half hour. Run alone, all four passed.
- One was real: `trains`, where a car stood 0.28 m off the rail's height (the limit is 0.25 m). The wider path bench had let the release road's ground down at (226, 363). The rail-bed rule mends it.
- I then re-baked and ran alone `patrols`, `peopleTown`, `keptcolour`, `trains`, `trainsPilot`, `feet`, `platformFolk`, `monuments`, `kingswear3`, `kingswear4`, `kingswear5`, `filesFeet` and `tankPatrol`. All passed.

**The audits**, run alone on the final ground: `wayAudit`, `sunken`, `roadAudit`, `facadeAudit`, `contour`, `kingswear3` and `kingswear4`. All passed.

**Budget** (`tools/budget.cjs`, the mission views, before is lead/castleway and after is this branch):

| view and preset | draw calls | triangles |
| --- | --- | --- |
| File 1's opening, performance | 567 → 568 (cap 595) | 3.93 M → 4.02 M |
| File 1's opening, balanced | 1,636 → 1,640 | 11.41 M → 11.61 M |
| File 6's opening, balanced | 1,521 → 1,522 | 11.76 M → 11.76 M |

- **Where the cost is.** All of it is in the roads' mesh: `dart-fixed/roads` goes from 65 k to 112 k triangles on average on the performance preset, and from 131 k to 219 k on balanced. The cause is the draped roads' 2 m samples and two halves.
- **Geometry memory:** 279 MB → 294 MB (performance).
- **Game JavaScript per frame:** the after runs were taken while `npm test` was running, so their JavaScript times are not comparable.
- **Draw calls:** one more mesh in some views.

**`npm run e2e -- --only budget`:** 32 of 32 passed on the merged build.
- **Headroom is tight on one cap.** File 1's opening on balanced has 11.62 M triangles against a cap of 11.65 M.
- **Ways to make room**, if anything else needs it:
  - sample the draped roads every 3 m (`DRAPE_STEP_M`);
  - draw a draped road in one strip and not two halves.

**Load to the title** (`tools/measure-load.cjs`, 3 runs, median, a quiet machine): 19.4 s before, 20.9 s after.
- The scene is ready 1.3 s later: 11.2 s before, 12.5 s after. That is the draped roads' sampling and mesh.
- With the machine busy, the times were 25.6 s and 33.6 s, which is noise.

## Handoffs

There is no `// handoff:` line. Every change outside the brief's own files is marked `// Gull Britannia: (ways)`:
- `src/render/roads.ts` and `src/render/dart.ts` (both vendored);
- `src/render/fabric/groundFit.ts`;
- the new files `src/render/farGround.ts` and `src/render/layout67/railBed.ts`.

## The inn by the higher ferry (k 3174)

I left it alone, and the joinery is kept.
- By the audit, the Floating Bridge's bar at (-269, 957) is still sunken: the turf is 0.7 m over its own ground, and 1.15 m of wall shows (0.87 m before).
- Nothing in this round gives it a ground floor on its own ground. So `joinery` stays on its line of `INN_SIGNS`, and `inns.test.ts` and `listed.test.ts` were not touched.

## What is still wrong

- **Walls the audit counts as faults.** About 700 m are the drawn side walls of steps. About 120 m are path edges beside Kingswear's line, kept off the rail bed on purpose.
- **Junctions in the country.** Two strips meet with a seam or a small wedge (526 m counted as gap). I tried two junction patches (meeting at the higher level, then at the lower); neither was a net win, and both were reverted.
- **992 houses are still sunken by the audit.** The worst:
  - Kingswear's houses under Fore Street's bank, at (333, -81) and (285, -69): no wall shows over the street.
  - Houses under a road's bank, where the road has set the ground: Above Town, Clarence Hill, Townstal.
  - Houses at the grid's edge, where the terrain beyond is not cut for them: at (-986, 360) roofs show in the turf.
- **Steep country paths still float in places,** as before; the hairpin at (-348, -351) is one.
- **Footway in a building:** 36 m, almost as before (37 m).
- **The real bake is still to do.** The lead should bake, run `bake:diff`, and commit every file the bake changes.

## Decisions for the owner

- **D115: roads beyond the town grid lie on the ground as drawn.**
  - Before: a lane there was a run of 6 m slabs laid level across, and on a hillside it stood on an earth wall up to 6 m high on its lower side.
  - Draped: the lane tilts with the hill, as a real country lane does, and a car on it leans with it (cars read `surfaceAt`, which includes the tilt).
  - *Recommended:* drape, as built.
- **D116: a footpath lies on a level bench 3.6 m wide each side, Kingswear's paths too, but never in the railway's bed.**
  - The cost: the wider bench cuts more of a slope, leaving 3.6 m of graded ground beside every path.
  - The gain: in Kingswear the paths stood on faces up to a metre over their slopes for about 2 km.
  - The rail bed is excepted because the trains stand on the ground as drawn.
  - *Recommended:* as built.
- **D117: where a house and a road disagree, the house wins beyond the road's own ground.**
  - A road's corridor fill no longer reaches a lower house's back wall: a house's shelf may be cut into it beyond the road's strip, pavement and 3 m.
  - The drawn ground is no longer pulled up a wall from more than 0.5 m above the house.
  - The cost: beside some roads a bank is now drawn where a garden was level with the road.
  - *Recommended:* as built. The houses still sunken need a platform cut for each (the way E-28 proposes for St Petrox), which is a larger piece of work.
