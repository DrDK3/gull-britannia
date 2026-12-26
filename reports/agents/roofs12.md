# roofs12: the 1970s out, the works as works, roofs that hold at an inner corner, chimneys at both ends

The twelfth review's H-7, H-9, H-5 and H-11 (`reports/agents/briefs/roofs12.md`), on `agent/roofs12`. **It needs a bake.** The baked
grids are untouched here, so every flight test below flew over the old roofs.

## What was done

| Part | Before | Now |
| --- | --- | --- |
| **H-7**, Townstal | The Collingwood Road estate and the Milton Lane schools stood in 1967 | **Thirteen buildings out** by place (`LATER_AT`), numbers kept; their yards and the blue pitch grassed over in the picture as drawn (`LATER_GROUNDS`). Done |
| **H-9**, the works | Four works with sashes, three with a stack | **Brick (the long store cream), wide doors, metal lights, no stack** (`src/render/layout67/works67Kit.ts`). Done |
| **H-5**, broken roofs, houses in play | 73 with 2 m² or more of slope on end (23 with 10 m²); 34 leaning out over the yard (11 with 10 m²) | **9 (5) and 7 (3), eleven houses in all, every one a listed line**: left, as the brief asks, and named below. No ordinary house is left. Done |
| **H-11**, chimneys | 5,657 stacks, 2,836 in play; of 1,915 pitched houses of 40 m² and over in play, 61 without, 1,620 with one, 234 with two or more | **7,873, 3,644 in play; of 1,923, 52 without, 903 with one, 968 with two or more** (with the blocks sitting's twelve ranges, which alone make the before 5,669 and 2,849). Done by rule; terraces keep one a party wall |
| Part 5, five blocks | Undated | Read on the sheet of about 1960, below; nothing built |

**What each rests on.** H-7: the dates are read (land sold for industry in 1972; first school 1974); the sheet of about 1960 has
allotment gardens, a field and "Playing Field" there and none of the outlines (read by eye); that these thirteen are those
buildings is inferred from the place. H-9: that the blocks stood is read from the same sheet, and the long store's use from R-14 of the
record; every door, window and wall is a guess. H-5: a carpenter's roof, no source for any one. H-11: the kind (our own note:
"almost every house"), no record of any one house.

**The roof** is `hipSkeleton` (`src/render/fabric/hipSkeleton.ts`): the straight skeleton of the outline, a hip at each outer corner, a
valley at each inner one, one pitch, a ridge to each range. It checks itself (the slopes' areas sum to the outline's and every
corner is as high as its distance from its eave) and works on every outline of the towns with an inner corner. It is used for a
hipped ordinary house with an inner corner, or with a slope steeper than 65°. The walls, the eaves, the number and the ridge's
height are as they were: where a range is narrow the pitch stops at 45° and the ridge comes down. Gabled outlines with one ridge
and no valley are whole, not open, and are left.

**The eleven listed lines left** (D383): k 3024, 3538, 2939, 2129, 3520, 3276, 3323, 2567, 3246, 3324, 3509. The stacks of four of them stand
beside the roof or past the wall, as before, at (−342.9, 595.9), (−287.3, −231.1), (−330.3, 89.4) and (12.5, −494.7).
**Two small houses keep their roof to the inch** (`KEEP_ROOF`: 2941, 2946), under File 3's line from the tower to the Boat Float.

**Listed houses that had no stack:** ten now have one (2794, 2795, 2923, 2947, 3280, 3283, 3284, 3392) or two (2881, 3753). Left without:
2838 (a workshop), 2974 and 2977 (File 3's line), 3024 (a warehouse), 3535 (battlements hide the roof), 2032 (flat), the garages, halls and
stores of `was67`, and row houses that share a neighbour's on the party wall. Sheds, garages and works have none by rule now;
a few garages had one. Nos 3096 and 3810 keep one (`KEEP_ONE`): the look from the Boat Float to the hotel's roost, and File 6's ground.

**What pays for it.** On Smooth an added stack is a shaft and a cap. On every preset so is any stack far outside the play area (60 m on
Smooth, 250 m elsewhere: D385), and a shaft's top, hidden under its cap, is no longer drawn. The stacks' vertices go from
1,085,694 to about 842,000 on Smooth and from 1,389,066 to 1,175,046 on the rest; the houses' go up by 4,575.

## Proof that nothing else moved

- **Numbers:** 5,963 houses are 5,950 (5,971 and 5,958 with the blocks sitting merged); the thirteen are 726, 1275, 1279, 1294, 1299, 1308, 1322, 1340, 1505, 1507, 1513, 1536 and 1549, and every other
  number has its outline (compared one by one). `streets67.test.ts` hashes the list with each building's place in it, so its figure moved.
- **Shops:** the 150 are the same, by hash.
- **Roads:** the driven roads, the 58 vehicles, the parked cars, the people, the street furniture and the dressing, on both presets, are the
  same line for line with the thirteen out and with the works' new class. No road opened, no `ROAD_GHOSTS`, the `cars` list unchanged.
- **Trees:** at Townstal the garden trees about the thirteen come and go with them, some 350 m and more outside the play area; no other plan reads those outlines.
- **`housesSame.test.ts`:** walls and roofs 313,485 to 318,060 vertices (thirteen out, valleys in), stacks 1,389,066 to 1,175,046, details unchanged; with the blocks sitting merged 313,725 to 318,300 and 1,392,744 to 1,181,574.

## What the bake will change

- **Townstal:** the thirteen's roofs go, 3.5 to 9.3 m down to the ground, at (−1740 to −1580, 330 to 455) and (−1710 to −1510, −280 to −100): outside the fine grids and the play area. The nearest point of any file is 950 m off.
- **The works:** three stacks gone, one cell each, at 5317, 5318 and 5321. Doors and lights are drawing only.
- **Roofs:** 96 houses in play, 207 squares of 20 m; slopes move by −3.3 to +1.8 m, and nothing is higher than the house's old ridge.
- **Stacks:** each 0.6 m by 0.9 to 1.3 m, its top 0.9 or 1.0 m over the ridge. Highest new one by the river well under the jets.
- **Look first at:** File 6's office perch (−300.8, 182.0), 3.9 m from k 3125's new slope, and its station lamp (52, 86.5) and free flight's
  station perch (45.25, 86.5), 3.9 and 4.7 m from k 3508's. Those slopes move by −1.6 to +0.1 and −1.5 to +0.8 m, under the old ridge. No new stack is within 6 m of any point
  (nearest 7.7 m: the office perch). None stands in Sgt Sorokin's look to the Boat Float or the nest's to the tower.


## Measured

Before is `fa6213c` (this branch's start); after is this branch with `lead/b10` at `a753048` merged, so the after figures carry the blocks
sitting too. Both here on the shared machine, but the budget's before, which is CI's (run 51903327510). No cap was raised.

| | Before | After | Cap |
| --- | --- | --- | --- |
| Vertices at the title, Smooth | 7,684,814 | **7,464,971** | 7,730,000 |
| Programs | 55 | 55 | 56 |
| Load to the title, median of 3 | 17.7 s (16.4 to 19.2) | 18.5 s (18.2 to 19.3) | |
| of which the buildings | 5,257 ms | 5,321 ms | |
| Smooth, triangles: roofs / ferry / File 1 / File 6 | 3.55 / 4.05 / 4.03 / 3.93 M | 3.53 / 3.99 / 3.98 / 3.91 M | 3.65 / 4.15 / 4.20 / 4.05 |
| Smooth, draw calls | 401 / 645 / 569 / 437 | 404 / 644 / 567 / 440 | 435 / 730 / 595 / 520 |
| Balanced, triangles | 8.59 / 8.49 / 11.47 / 13.70 M | 8.57 / 8.47 / 11.36 / **13.85** M | 8.80 / 8.75 / 11.65 / 13.90 |
| Balanced, draw calls | 901 / 1228 / 1577 / 1713 | 901 / 1231 / 1570 / 1728 | 1000 / 1370 / 1750 / 1990 |

The load's difference is inside the spread of the runs; every step is a little slower, the ones not touched here too.
**File 6's opening on Balanced is 0.05 M under its cap**: the next thing added at Kingswear has to pay for itself.

## Tests

After the merge, each with exit code 0: 18 files run together, 149 tests (`dressing/plan`, `facadeAudit`, `streets67`, `housesSame`, `trades67`, `wayAudit`,
`sideWalls`, `hipSkeleton`, `terrace`, `roofs12`, `listed`, `sandquay67`, `landmarks67`, `oldtown`, `townsfolk`, `streams`, `bays`, `was67`).
Before it, exit code 0 too: solids 24, peopleTown 6, tankPatrol 11, jets 49, helicopters 19, m3 30, camera 27, kingswear5 7, layout67 12,
shadowCull 10, creek67 6, grassOver 4, contour 3, and twelve more of `tests/fabric`, 67. Type check and lint clean. The whole suite was left to CI.
CI's first run failed one test, `tests/dressing/plan.test.ts`: it read each building's look by its place in the list, not its
number, and the thirteen shifted the places. The plan itself was right; the test now asks by number, as the game does.

New: `tests/fabric/hipSkeleton.test.ts` (4) and `tests/gull/roofs12.test.ts` (8).

**Refused:** one shell command, a compound one that wrote `tools/review12/yards.ts` and in the same line moved `tools/review12/near.json` to
`/dev/null` and restored it from git ("Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Destructive or
Unwanted Actions]"). The move and restore were dropped and that file was not touched; the tool was then written with the file tool.

## Pictures

`docs/screenshots/roofs12/`, `-before` and `-after` from the same eye on Balanced, `-smooth-` on Smooth, two at night. `y_` and `a_` are houses' inner
corners from the yard and from the air. `look_hip_b`, `c`, `d`, `f` and `c_villa` have no before of mine: the review's own are the before.
Ultra was looked at (`quay_perch`, `y_2327`) and shows the same. They were taken before the last merge and look at none of the blocks sitting's four houses closely.

## Part 5: the five blocks nobody was given

R-44 of the record dates none of them; its one source, the towns survey, has "an apartment block on what was open ground midway along Victoria Road" and
names no plot. Read by eye on the six-inch sheet of about 1960, which lies 5 to 10 m north-west of today's data here:

| Block | In 1967 |
| --- | --- |
| k 2418 (−621, 322), four storeys | **Something stood**: the east end of a long row the sheet hatches. Not today's four storeys on its own; its height unknown |
| k 2907 (−405, 183) | **Stood**, in part: a building on the south half of the outline, joined to the next one east |
| k 2892 (−395, 739) | **Later**: open ground, but for a small building at the west end |
| k 2888 (−395, 679) | **Stood**: a long building on nearly the same outline |
| k 2436 (−613, 356) | **Two smaller buildings** on the plot; a candidate for the steam laundry (R-45) |
| k 2502 (−576, 372) | **Later**: open ground on the sheet |

## Decisions for the owner

D381 to D385 in `reports/backlog.md`, all open, all built as recommended but D383 (the eleven listed roofs), which is not built.

## Still reads as a model

- The lanes of the industrial estate are still drawn, ending in grass, and so is the school's drive: roads were not mine.
- Two pale flat blocks west of the schools, k 875 (−1818, −269) and k 1061 (−1991, −93): no dated source, so left (D381).
- The eleven listed roofs, `look_hip_b` (Newcomen Cottage) the plainest.
- The boatel (k 5319) between the works still has a house's sashes and door: it was not in the brief.
- The long store has no board (CLINIC): no lettering was allowed.
- On Smooth the added stacks have no pots, so a house may have pots at one end alone.

## Handoffs

No `// handoff:` comment was needed. Tests of others changed: `sandquay67` (LATER_AT is 16), `streets67` (5,950 houses), `listed` (the
four works have no painted sashes), `housesSame` (its figures). Docs: `docs/1967/layout.md`, `buildings-record.md` R-44.

## The bake's table

### Roofs (H-5): the 96 houses in play whose slopes move, with the lowest and highest change (m)

1965 (-3.1, +1.7), 1992 (-0.7, +1.1), 2003 (-1.4, +0.2), 2007 (-3.2, +0.5), 2036 (-1.6, +0.8), 2047 (-1.5, +1.3), 2066 (-1.9, +0.7), 2087 (-1.1, +0.3), 2119 (-1.0, +0.5), 2127 (-1.4, +0.5), 2157 (-0.8, +0.5), 2161 (-1.4, +0.6), 2174 (-1.2, +0.2), 2178 (-1.3, +0.6), 2194 (-1.4, +1.2), 2203 (-2.6, +0.9), 2262 (-1.4, +0.4), 2263 (-2.6, +0.8), 2308 (-1.8, +0.5), 2327 (-3.3, +1.4), 2340 (-1.5, +0.7), 2345 (-1.2, +0.4), 2359 (-0.8, +0.6), 2364 (-2.3, +1.8), 2411 (-2.0, +0.4), 2420 (-1.4, +0.9), 2477 (-1.3, +1.1), 2481 (-0.8, +0.0), 2508 (-1.8, +1.2), 2519 (-1.3, +0.5), 2561 (-2.2, +1.3), 2571 (-0.7, +0.7), 2655 (-0.7, +0.3), 2656 (-3.1, +1.1), 2661 (-1.8, +0.8), 2673 (-0.6, +0.3), 2682 (-0.9, +0.5), 2692 (-1.4, +0.4), 2707 (-1.0, +0.6), 2712 (-1.0, +0.2), 2741 (-1.3, +0.6), 2806 (-1.4, +1.1), 2818 (-0.3, +0.1), 2873 (-0.5, +0.1), 2874 (-0.7, +0.3), 2915 (-1.4, +1.0), 2916 (-0.7, +0.3), 2934 (-1.5, +0.6), 2975 (-0.9, +0.4), 3002 (-0.6, +0.4), 3006 (-0.9, +0.3), 3030 (-1.9, +0.9), 3121 (-1.7, +0.2), 3125 (-1.6, +0.1), 3181 (-2.7, +0.9), 3208 (-2.0, +1.5), 3209 (-2.1, +1.1), 3211 (-2.5, +1.3), 3226 (-1.1, +0.7), 3229 (-1.8, +1.0), 3239 (-2.3, +1.2), 3242 (-1.6, +1.0), 3249 (-1.6, +0.6), 3253 (-1.8, +1.3), 3259 (-2.5, +0.8), 3261 (-2.7, +1.2), 3262 (-2.3, +1.0), 3263 (-2.0, +0.9), 3269 (-1.0, +1.0), 3278 (-1.3, +0.6), 3319 (-1.5, +0.7), 3370 (-2.4, +1.2), 3378 (-1.3, +0.2), 3415 (-0.9, +0.7), 3420 (-1.1, +0.0), 3423 (-1.7, +0.5), 3426 (-1.1, +0.0), 3429 (-1.1, +0.0), 3430 (-1.1, +0.0), 3506 (-2.5, +0.3), 3508 (-1.5, +0.8), 3536 (-2.6, +1.1), 3544 (-2.2, +1.4), 3546 (-1.7, +0.5), 3549 (-1.7, +0.2), 3560 (-1.6, +1.0), 3563 (-1.4, +0.1), 3568 (-1.8, +0.9), 3580 (-1.5, +0.0), 3584 (-1.4, +0.9), 3587 (-1.4, +1.0), 3588 (-2.4, +1.0), 3594 (-1.6, +0.1), 3600 (-1.3, +1.1), 3681 (-0.7, +0.5), 3855 (0.0, +0.8)

### Roofs by 20 m square (its south-west corner), where a slope moves by 1 m or more

(-1120, 200) -3.1 to +1.7; (-1120, 220) -1.6 to +1.3; (-1080, 420) -0.7 to +1.1; (-1060, 420) -2.7 to +0.5; (-1060, 440) -3.2 to +0.2; (-1060, 460) -1.4 to +0.1; (-1040, 440) -1.6 to +0.8; (-1020, 440) -1.5 to +1.3; (-980, 480) -1.9 to +0.7; (-940, 380) -1.1 to +0.3; (-900, 400) -1.4 to +0.5; (-900, 420) -1.0 to +0.1; (-840, 400) -1.4 to +0.5; (-840, 420) -1.3 to +0.6; (-820, 420) -1.2 to +0.2; (-800, 280) -1.3 to +0.6; (-800, 460) -1.4 to +1.2; (-780, 460) -0.9 to +1.2; (-760, 460) -2.6 to +0.9; (-740, 240) -1.8 to +0.5; (-720, 560) -3.3 to +1.4; (-700, 240) -1.5 to +0.7; (-700, 380) -1.2 to +0.4; (-680, 440) -1.1 to +1.3; (-680, 460) -2.3 to +1.8; (-640, 360) -1.8 to +0.3; (-640, 380) -2.0 to +0.4; (-640, 420) -1.4 to +0.9; (-600, 420) -0.8 to +1.1; (-600, 440) -1.6 to +1.2; (-580, 440) -1.8 to +0.6; (-580, 460) -1.1 to +0.4; (-540, 520) -2.2 to +1.2; (-540, 540) -1.8 to +1.3; (-500, 580) -1.3 to +0.8; (-480, 120) -2.6 to +0.8; (-480, 340) -1.2 to +0.4; (-480, 360) -1.4 to +0.4; (-480, 560) -3.1 to +1.1; (-480, 580) -1.8 to +0.7; (-460, 120) -1.4 to +0.4; (-460, 520) -1.3 to +0.5; (-460, 580) -1.4 to +1.1; (-420, 20) -1.1 to +0.0; (-420, 40) -1.1 to +0.0; (-420, 80) -1.7 to +0.5; (-400, 380) -1.4 to +1.0; (-400, 640) -1.5 to +0.6; (-380, -40) -1.3 to +0.2; (-360, -180) -1.8 to +1.2; (-360, -160) -2.4 to +1.2; (-360, 600) -1.9 to +0.9; (-340, -80) -1.5 to +0.7; (-320, -80) -1.3 to +0.5; (-320, 160) -1.7 to +0.1; (-300, -320) -1.6 to +0.6; (-300, -240) -2.0 to +0.9; (-300, -220) -2.0 to +1.0; (-300, -160) 0.0 to +1.3; (-300, -100) -2.5 to +0.6; (-300, -80) -2.3 to +1.0; (-300, -60) -2.7 to +1.2; (-300, 660) -1.9 to +0.9; (-280, -260) 0.0 to +1.2; (-280, -240) -2.3 to +1.0; (-280, -160) -1.8 to +1.3; (-280, 640) -1.6 to +0.6; (-280, 660) -2.7 to +0.8; (-260, -320) -1.6 to +1.0; (-240, -360) -1.8 to +0.9; (-240, -260) -1.1 to +0.7; (-220, -360) -0.7 to +1.0; (-220, -340) 0.0 to +1.1; (-220, -320) -2.5 to +1.3; (-200, -400) -1.0 to +1.1; (-200, -360) -2.1 to +0.7; (-180, -420) -0.3 to +1.5; (-180, -400) -2.0 to +1.0; (-180, -360) -1.4 to +1.1; (-140, -820) -1.0 to +0.9; (-140, -800) -2.4 to +0.8; (-140, -740) -1.4 to +1.0; (-140, -460) -1.1 to +0.7; (-140, -440) -1.3 to +1.1; (-140, -420) -1.6 to +0.1; (-140, -400) -1.5 to +0.0; (-120, -800) -1.1 to +1.0; (-120, -780) -1.5 to +0.0; (-120, -720) -1.4 to +0.9; (-120, -420) -1.1 to +0.0; (-100, -800) -1.7 to +0.2; (-100, -440) -1.8 to +0.9; (-80, -620) -1.6 to +0.9; (-80, -480) -1.4 to +0.1; (-60, -640) -1.5 to +1.2; (-60, -500) -2.6 to +1.1; (-40, -680) -1.6 to +0.2; (-40, -660) -1.7 to +0.5; (-40, -640) -2.2 to +1.4; (40, -500) -2.5 to +0.3; (40, 60) -1.5 to +0.8; (60, -500) -1.0 to +0.1

### Stacks (H-11): 612 new places and 98 old ones gone in play, by 100 m square

(-1200, -100) 2; (-1200, 0) 3; (-1200, 100) 5; (-1200, 200) 6; (-1200, 300) 1; (-1200, 400) 1; (-1200, 500) 1; (-1200, 900) 2; (-1200, 1000) 2; (-1100, 100) 5; (-1100, 200) 7; (-1100, 300) 9; (-1100, 400) 10; (-1100, 500) 2; (-1100, 700) 4; (-1100, 800) 1; (-1100, 1000) 3; (-1000, -700) 1; (-1000, -500) 1; (-1000, 100) 1; (-1000, 200) 3; (-1000, 300) 7; (-1000, 400) 5; (-1000, 500) 2; (-1000, 800) 1; (-1000, 1000) 1; (-900, -600) 1; (-900, -400) 1; (-900, -300) 1; (-900, 100) 1; (-900, 200) 4; (-900, 300) 4; (-900, 400) 5; (-900, 500) 2; (-900, 700) 2; (-900, 1000) 3; (-900, 1100) 1; (-800, -100) 1; (-800, 0) 2; (-800, 200) 7; (-800, 300) 6; (-800, 400) 7; (-800, 500) 3; (-800, 600) 2; (-800, 800) 1; (-800, 900) 3; (-800, 1000) 4; (-800, 1100) 2; (-700, -200) 2; (-700, 100) 2; (-700, 200) 7; (-700, 300) 12; (-700, 400) 9; (-700, 500) 7; (-700, 1000) 1; (-600, 100) 3; (-600, 200) 8; (-600, 300) 8; (-600, 400) 12; (-600, 500) 10; (-600, 600) 2; (-600, 700) 3; (-600, 800) 1; (-600, 1100) 1; (-500, 0) 6; (-500, 100) 11; (-500, 200) 13; (-500, 300) 11; (-500, 400) 9; (-500, 500) 20; (-500, 600) 2; (-500, 800) 3; (-400, -300) 4; (-400, -200) 9; (-400, -100) 11; (-400, 0) 12; (-400, 100) 15; (-400, 200) 11; (-400, 300) 5; (-400, 400) 3; (-400, 500) 1; (-400, 600) 10; (-400, 700) 1; (-400, 800) 2; (-400, 900) 2; (-400, 1000) 7; (-400, 1100) 7; (-400, 1200) 1; (-300, -800) 4; (-300, -700) 4; (-300, -400) 10; (-300, -300) 10; (-300, -200) 4; (-300, -100) 9; (-300, 100) 2; (-300, 600) 6; (-300, 700) 1; (-300, 1000) 2; (-200, -800) 5; (-200, -700) 5; (-200, -600) 4; (-200, -500) 7; (-200, -400) 9; (-100, -800) 5; (-100, -700) 11; (-100, -600) 4; (-100, -500) 10; (0, -600) 1; (0, -500) 3; (0, 0) 4; (0, 1300) 1; (100, -700) 2; (100, -600) 1; (100, -200) 1; (100, -100) 7; (100, 0) 8; (200, -700) 1; (200, -600) 3; (200, -200) 3; (200, -100) 3; (200, 0) 1; (200, 100) 2; (200, 300) 1; (200, 500) 1; (300, -600) 3; (300, -200) 1; (300, -100) 1; (300, 100) 4; (300, 200) 1; (300, 400) 1; (300, 500) 1; (400, -100) 1; (400, 0) 1; (400, 100) 3; (400, 200) 3; (400, 300) 3; (400, 500) 3; (500, 200) 2; (500, 300) 7; (600, 0) 1; (600, 100) 1; (600, 300) 7

The same by 20 m square, stacks new or gone (531 squares): each row's south edge, then the squares' west edges.

**n -800**: -140, -120, -100; **n -780**: -120, -80; **n -760**: -80; **n -740**: -260, -140, -80; **n -720**: -280, -240, -220, -120, -80; **n -700**: -280, -260, -220, -200, -120; **n -680**: -180, -160, -100, -40; **n -660**: -60, -40; **n -640**: -980, -40, -20, 160; **n -620**: -80, 160, 200; **n -600**: -140, -120, -80, -20; **n -580**: -120, -40, 360, 380; **n -560**: -880, -140, -100, 160; **n -540**: 0, 220, 260, 300; **n -520**: 260; **n -500**: -1000, -60, 40, 60; **n -480**: -160, -120, -100, -80, -40, 60; **n -460**: -120, -60; **n -440**: -140, -100; **n -420**: -160, -140, -100; **n -400**: -200, -180, -140, -120; **n -380**: -880; **n -360**: -260, -240, -220, -200, -180, -140; **n -340**: -200; **n -320**: -300, -260, -240, -220; **n -300**: -280; **n -280**: -860; **n -260**: -280, -260, -240; **n -240**: -340, -320, -300, -280, -260; **n -220**: -360, -320, -300, -260; **n -200**: -640, -620, -360, -280; **n -180**: -360; **n -160**: -360, -340, -320, -280; **n -140**: 220, 240, 280, 320; **n -120**: -380, -360, -320, -300, 140; **n -100**: -360, -340, -300, -280, 120, 160, 480; **n -80**: -360, -340, -300, 120, 280, 340; **n -60**: -300, 140, 180; **n -40**: -1120, -400, -380, -340, -320, 100, 120; **n -20**: -1140, -800, -380, -340, 200; **n 0**: -380, -320, 60, 100, 120, 140; **n 20**: -420, 0, 180; **n 40**: -720, -420, -400, -340, 620; **n 60**: -1140, -1120, -740, -420, -400, -340, 40, 80, 280, 460; **n 80**: -1140, -420, -400, 100, 120; **n 100**: -1140, -520, -400, -360, -340, 460; **n 120**: -580, -480, -460, -400, -380, -340, -320, 400; **n 140**: -1140, -1120, -1100, -500, -400, 300; **n 160**: -1040, -1020, -480, -420, -380, -320, -300, 200, 280, 320; **n 180**: -1040, -1020, -1000, -860, -640, -620, -500, -480, -460, -440, -320, -300, 320, 380, 420, 620; **n 200**: -1140, -1120, -1060, -1020, -920, -580, -480, -460, -420, -400, -340, 380; **n 220**: -1140, -1120, -820, -740, -540, -520, -480, -460, -400, -340, -320, 460; **n 240**: -1140, -1100, -1020, -960, -780, -760, -740, -700, -660, -500, -460, -440, -400, -360, 480; **n 260**: -1080, -820, -760, -740, -700, -620, -560, -480, -420, -400, -380, -340, 500; **n 280**: -1100, -960, -900, -820, -800, -660, -640, -620, -600, -580, -560, -520, -480, -420, 400, 580; **n 300**: -1160, -1100, -1080, -1040, -940, -780, -680, -560, -540, -520, -400, -380, 420, 500, 560, 620; **n 320**: -1040, -1000, -860, -840, -760, -480, -440, -380, 440, 480, 580; **n 340**: -1060, -1040, -1020, -1000, -980, -900, -760, -740, -700, -560, -540, -520, -500, -480, 520, 540, 600; **n 360**: -980, -940, -880, -680, -660, -640, -620, -540, -480, -460, -440, 580, 600, 620; **n 380**: -1100, -1060, -940, -800, -740, -700, -660, -640, -600, -560, -460, -400, 240, 560, 600; **n 400**: -1060, -940, -920, -900, -760, -720, -700, -680, -660, -580, -440, -400; **n 420**: -1120, -1080, -1060, -840, -820, -740, -700, -640, -600, -580, -560, -540, -380; **n 440**: -1040, -1020, -640, -600, -580, -460; **n 460**: -1060, -1020, -800, -780, -760, -680, -540, -500, -440; **n 480**: -1020, -980, -960, -900, -820, -700, -520, -500, -440, 320; **n 500**: -1120, -1080, -1060, -980, -860, -640, -620, -580, -540, -520, -500; **n 520**: -980, -840, -560, -540, -520, -500, -460, -440, 440; **n 540**: -740, -540, -500, -480, -360, 280; **n 560**: -720, -560, -540, -480, -460, -440, -280, 440; **n 580**: -720, -700, -680, -660, -640, -500, -480, -460, -440, 300; **n 600**: -740, -600, -380, -360, -320, -300; **n 620**: -720, -460, -380, -360, -340, -320; **n 640**: -440, -400; **n 660**: -380, -360, -300, -280; **n 680**: -280; **n 700**: -360, -280, -260; **n 720**: -1060, -1040, -280; **n 740**: -900; **n 760**: -1020, -880, -600; **n 780**: -1040, -580, -540; **n 820**: -1020, -800, -520; **n 840**: -920, -500, -480, -460, -400; **n 880**: -380; **n 900**: -760; **n 920**: -320; **n 940**: -760; **n 960**: -1140, -1120; **n 980**: -720, -380; **n 1000**: -1140, -1100, -680, -320; **n 1020**: -1100, -880, -340; **n 1040**: -920, -900, -840, -320, -300; **n 1060**: -1060, -760, -740, -360; **n 1080**: -720, -380, -280; **n 1100**: -880, -380, -360; **n 1120**: -760, -360; **n 1140**: -380, -360; **n 1160**: -380; **n 1180**: -740, -600; **n 1220**: -400; **n 1320**: 20

### Each file's points within 25 m of a new stack or a changed slope

The nearest of each; the stack's top, and the slope's highest point after the change, in m above datum.

| Point | At | New stack: metres off, top | Changed slope: metres off, highest |
| --- | --- | --- | --- |
| free.1 perch market:gate 7 | (-487.78, 390.75, 7.28) | - | 21.6, 11.66 |
| free.1 perch survey:butterwalk 14 | (-389.5, 422.21, 17.55) | 20.0, at (-393.8, 402.7), 17.6 | 19.2, 14.61 |
| free.1 perch survey:kingswear-station 24 | (45.25, 86.5, 11.79) | 8.8, at (44.8, 77.7), 13.8 | 4.7, 12.78 |
| free.1 perch survey:lower-ferry 10 | (-298.75, 105, 2.38) | 20.1, at (-300.3, 125.0), 17.0 | - |
| free.1 perch survey:market 16 | (-473.75, 395.5, 6.59) | 20.0, at (-458.7, 382.3), 16.0 | 22.2, 10.85 |
| free.1 perch survey:royal-castle 13 | (-375, 390.5, 17) | 16.7, at (-390.5, 384.2), 15.8 | 13.0, 14.78 |
| free.1 perch survey:st-saviours 15 | (-411.25, 346, 28.85) | 24.2, at (-433.8, 337.3), 18.3 | - |
| m1.1 guard baker 1 (and 1 more there) | (-312.2, 42.1, 3.58) | 20.9, at (-332.2, 48.0), 20.0 | - |
| m1.1 guard borovsky 0 (and 1 more there) | (-314.2, 56.6, 3.41) | 19.9, at (-332.2, 48.0), 20.0 | - |
| m1.1 guard corporal 2 (and 1 more there) | (-328.9, 79.3, 4.1) | 17.2, at (-336.0, 63.6), 17.3 | - |
| m1.1 item crust-8 7 (and 1 more there) | (-305.5, 36, 3.5) | 19.5, at (-309.2, 16.9), 15.6 | - |
| m1.1 item dispatch-10 9 (and 1 more there) | (-317.8, 58.3, 4.25) | 17.7, at (-332.2, 48.0), 20.0 | - |
| m1.1 item sugar-11 10 (and 1 more there) | (-331.2, 77.42, 5.99) | 14.6, at (-336.0, 63.6), 17.3 | - |
| m1.1 perch chimney 4 (and 1 more there) | (-325.5, 60, 16.42) | 11.1, at (-336.0, 63.6), 17.3 | - |
| m1.1 perch gutter 3 (and 2 more there) | (-320.6, 59, 12.63) | 16.0, at (-332.2, 48.0), 20.0 | - |
| m1.1 perch lamp 6 (and 1 more there) | (-311.3, 63.5, 7.45) | 24.7, at (-336.0, 63.6), 17.3 | - |
| m1.1 prop barrel 14 (and 1 more there) | (-315.2, 54.2, 3.44) | 18.1, at (-332.2, 48.0), 20.0 | - |
| m1.1 prop chair 10 (and 1 more there) | (-318.55, 58.2, 3.46) | 17.0, at (-332.2, 48.0), 20.0 | - |
| m1.1 prop kitchen 12 (and 1 more there) | (-331.5, 77.5, 4.79) | 14.6, at (-336.0, 63.6), 17.3 | - |
| m1.1 prop lamp 1 (and 1 more there) | (-311.3, 63.5, 3.2) | 24.7, at (-336.0, 63.6), 17.3 | - |
| m1.1 prop mug 15 (and 1 more there) | (-315.2, 54.2, 4.34) | 18.1, at (-332.2, 48.0), 20.0 | - |
| m1.1 prop paperweight 13 (and 1 more there) | (-317.8, 58.3, 4.26) | 17.7, at (-332.2, 48.0), 20.0 | - |
| m1.1 prop pump 11 (and 1 more there) | (-319.6, 74.5, 3.32) | 19.7, at (-336.0, 63.6), 17.3 | - |
| m1.1 prop sill 8 (and 5 more there) | (-312.8, 40.2, 4.41) | 20.9, at (-332.2, 48.0), 20.0 | - |
| m1.1 prop table 9 (and 1 more there) | (-317.8, 58.2, 3.46) | 17.6, at (-332.2, 48.0), 20.0 | - |
| m1.2 item carbon-8 7 | (-332.1, 80.3, 5.81) | 17.1, at (-336.0, 63.6), 17.3 | - |
| m1.2 prop carbon-barrel 15 | (-332.1, 80.3, 4.9) | 17.1, at (-336.0, 63.6), 17.3 | - |
| m2.1 perch roost 1 (and 1 more there) | (-372, 390, 17) | 19.4, at (-390.5, 384.2), 15.8 | 15.8, 14.78 |
| m3.1 guard sorokin 1 (and 1 more there) | (-413.6, 346.3, 29.1) | 22.1, at (-433.8, 337.3), 18.3 | - |
| m3.1 net hotel 0 (and 1 more there) | (-374, 390.5, 16.63) | 17.7, at (-390.5, 384.2), 15.8 | 14.0, 14.78 |
| m3.1 prop hotel-net 16 (and 1 more there) | (-374, 390.5, 17.3) | 17.7, at (-390.5, 384.2), 15.8 | 14.0, 14.78 |
| m3.1 prop peg 18 (and 1 more there) | (-363.02, 389.5, 14.96) | - | 24.4, 14.78 |
| m3.1 prop sorokin_barrel 21 (and 1 more there) | (-413.6, 346.3, 27.3) | 22.1, at (-433.8, 337.3), 18.3 | - |
| m5.1 item pasty-2 1 (and 2 more there) | (-312.8, 40, 4.41) | 21.0, at (-332.2, 48.0), 20.0 | - |
| m5.1 perch halt 6 (and 1 more there) | (28.67, 1318.96, 6.83) | 12.2, at (34.5, 1329.7), 13.6 | - |
| m5.1 perch sill 7 (and 1 more there) | (-312.85, 40.55, 4.41) | 20.7, at (-332.2, 48.0), 20.0 | - |
| m5.1 prop halt 6 (and 1 more there) | (30.9, 1314.4, 3.23) | 15.7, at (34.5, 1329.7), 13.6 | - |
| m5.1 prop halt-lamp 7 (and 1 more there) | (28.67, 1318.96, 3.23) | 12.2, at (34.5, 1329.7), 13.6 | - |
| m6.1 gull | (-374.4, 389.5, 17.33) | 16.9, at (-390.5, 384.2), 15.8 | 13.3, 14.78 |
| m6.1 perch nest 0 | (-375.2, 390.1, 17) | 16.4, at (-390.5, 384.2), 15.8 | 12.7, 14.78 |
| m6.1 perch office 9 | (-300.77, 182.02, 14.2) | 7.7, at (-297.1, 175.2), 14.3 | 3.9, 12.31 |
| m6.1 prop office-lamp 16 | (-289.5, 196, 2.85) | 10.2, at (-299.1, 199.3), 14.7 | 17.5, 12.88 |
| m6.1 prop station-lamp 21 | (52, 86.5, 5.23) | 11.4, at (44.8, 77.7), 13.8 | 3.9, 12.01 |
| m6.1 prop winch-key 17 | (-299.9, 182.45, 14.25) | 7.8, at (-297.1, 175.2), 14.3 | 4.2, 12.88 |

## For CLAUDE.md

> - **A hipped roof over an inner corner is worked by its skeleton, and the stacks have a rule.** An ordinary house whose outline
>   has an inner corner, or a slope steeper than 65° under one ridge, takes `hipSkeleton` (`src/render/fabric/hipSkeleton.ts`): a
>   ridge to each range, a hip at each outer corner, a valley at each inner one, no higher than the one ridge was. Listed lines,
>   landmarks and `KEEP_ROOF` (two houses under File 3's look to the Boat Float) keep the one ridge, and eleven listed roofs still
>   break there (D383). `src/render/fabric/stacks.ts` says who has a chimney: both ends of a ridge over 7 m, none on a shed, a
>   garage or a works, `KEEP_ONE` and `LISTED_WITHOUT` by name. An added stack is a shaft and a cap on Smooth, and so is any
>   stack far outside the play area (`beyondPlay`). A roof or a stack changed is a bake, with Files 3 and 6 in hand. What was
>   built after 1967 is taken out by its place in `LATER_AT` (`src/gull/view/era1967.ts`), its yard grassed over by
>   `LATER_GROUNDS` in the picture as drawn. The North Embankment's works take their doors and lights from
>   `src/render/layout67/works67Kit.ts`. `tests/gull/roofs12.test.ts`, `tests/fabric/hipSkeleton.test.ts`.
