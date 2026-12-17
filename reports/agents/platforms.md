# Agent platforms: sunken houses, earth on the tar, leaning lanes (second round on the owner's 16 December requests)

Branch `agent/platforms`, from `lead/round3-start` (d1837cd), with `origin/main` merged to a09d878. The owner asked:
"Please check for 'sunken houses' and correct" and "Please check every road in the game for graphic fidelity".
Decisions D134 to D136 are at the foot. **The ground changes: this needs a bake** (trial table below; the collision
files are not committed).

## What changed

### 1. Sunken houses (D134)

- **The audit was partly measuring itself** (`tests/fabric/sunkenAudit.ts`, `facadeAudit.ts`). It now does three
  things differently, and on the start (d1837cd) it counts 763 houses where it counted 991:
  - it reads each quad's own ground (a merged wall run's profile is not straight between its ends);
  - turf against a blank wall is no sill under the ground;
  - a door is read at the door's own bay (`baysFor`), at three points 0.5 m out.
- **A house the shelf cannot free is raised onto its hill** (`src/render/layout67/hillLift.ts`, used in
  `src/render/dart.ts`).
  - The shelf cut (`cutBehindHouses`) works only inside the towns' 4 m grid. Beyond it, and where the cut fell short
    inside it, a house stood with turf at its eaves.
  - `hillLift` reads the highest drawn ground 0.5 m out along every wall and raises the house until 2.6 m of wall
    shows (`HILL_LIFT.show`, as `HILL_CUT`): at most 6 m beyond the grid and 3.5 m inside it.
  - Outlines that touch (within 0.5 m) rise together (`groupLifts`), so a row stays a row.
  - A group with a landmark, a perched house or a listed house in it does not rise at all, so no listed line's
    storeys move. The lift goes on the datum too, so the floors stay in line.
  - Era 1967 only. No house is renumbered, no shop is made or unmade, and no terrace is made or unmade: those rules
    read `streetGroundAt`, which is unchanged.
- **Windows keep clear of the ground as drawn.** A sill now reads the higher of the grid's sample and the drawn ground
  (`townDrawing`), at the wall and, at its highest, 0.35 m round it (`drawnNear`: on the drawn ground's plane, the middle plus the radius times its slope, from three reads). Beyond the grid the walls now
  read the terrain's own 8 m triangles (`farGround`), which is what is drawn there.
- **A door off a street keeps a 5 cm step over the ground** (`doorBaysOn`'s `step`, `src/render/fabric/bays.ts`). On
  a street the old rule stands (−5 cm), so a door on a pavement keeps its place.

| Sunken audit (houses) | start, d1837cd | now |
| --- | ---: | ---: |
| houses | 763 | 144 |
| a door under the ground | 11 | 4 |
| turf over what is drawn clear of it (sill) | 473 | 54 |
| under 1.8 m of wall showing | 406 | 90 |
| turf 1 m or more over it | 49 | 2 |

By kind (the same classification probe on both):

| kind | start | now |
| --- | ---: | ---: |
| at the grid's edge or beyond (edge) | 250 | 26 |
| no shelf cut at all (uncut) | 220 | 34 |
| shelf cut, but short (cutShort) | 171 | 43 |
| a terrace's cut house (terracePiece) | 71 | 19 |
| a road or path within 5 m (road) | 51 | 22 |

Facades audit, walls facing the hill with under 1.8 m showing (now read against the drawn ground): 622 m becomes
143 m, and 78 m with nothing showing becomes 40.4 m. Rows out of line: 201, where the limit was 220 (it is now 201).

### 2. Earth on the tar at Kingswear (D135)

- I took the lead's `clearTar` from `lead/tar16` into `src/render/roads.ts`, called in `dart.ts` and `realData.ts`
  after the shelves.
- It works only at the two named places, `TAR_PLACES` (r 30 m): Fore Street above the station at (140, 130) and the
  Brixham Road junction at (225, 186).
- A point well inside an upper road's own carriageway, and on no lower road's tar, keeps the upper road's level
  (`CLEAR_TAR_HOLD_M`). Without that, Lower Contour Road's foot stood 1.8 m over the cleared ground.

Buried and buried-edge tar within 30 m of each place, by the ways audit:

| place | before | now | cost |
| --- | ---: | ---: | --- |
| Fore Street | 43.5 m | 0 | 4.5 m more edge over the lowered ground |
| the junction | 73 m | 13.5 m | 22 m more edge over the lowered ground |

### 3. Leaning lanes (D136)

A lane draped beyond the grid tilted with its hill: at (-1310, -80) a parked Land Rover leaned about 15°. Now:

- **The top across is a bench**, falling at most 1 in 12 (`DRAPE_CROSS_MAX`), set so that neither edge is under the
  ground (`tilt`). Beyond the grid the 8 m terrain cannot be cut, so the bench is fill.
- **A fall gentler than 1 in 8 is not benched** (`DRAPE_LEAN_OK`): the lane lies on its ground as before. The bench
  comes in fully at 1 in 4.
- **Where benching is turned off:**
  - over a lane's last 3 m to 12 m (`DRAPE_EASE_M`);
  - beside another road's end (the mouth of a lane);
  - where the lane comes into the grid;
  - on Kingswear's two contour roads, which agent contour laid on their hill.
- **The low side is a battered bank of 1 in 1.5** (`DRAPE_BATTER`), drawn by `face` out to the drawn ground and 0.3 m
  into it (`DRAPE_SINK`). It is drawn wherever the edge stands 3 cm over the ground (`DRAPE_FACE_M`). An upright face
  here stood 9 km of country lanes on green walls up to 3.4 m high.
- **Paths** still lie on the ground as drawn.
- The steepest fall across a benched lane is now 0.143 (1 in 7), at (-1514, -84). The lane in the brief is at 1 in 12.
- The ways audit reads a bank's foot running into the turf as meant, not as buried tar (`wayAudit.ts`). The roads
  audit's mirror of the face rule follows the mesh (`roadAudit.ts`).

### Not done (items 3 and 5 of the brief)

- **The hairpin at (-348, -351) and the country junction seams.** I did not reach them. Their ways-audit figures are
  unchanged: 17.6 m high at the hairpin, gap 470 m.
- **The Floating Bridge's bar, k 3174.** It is listed, so `hillLift` leaves it alone. Its sill is now clear (3 cm
  over), but its wall still shows only 1.15 m at (-274.1, 965.5). The `joinery` in `INN_SIGNS` stays; it can come out
  once the house is given its ground by its own listed line.

## Pictures

`docs/screenshots/platforms/`: 960×540, default and high presets, before (d1837cd) and after.

| file | place | views |
| --- | --- | --- |
| 01 | a house beyond the grid, (-1136, 210) | road and air |
| 04 | an in-grid lift, (333, -74) | air |
| 07 | Fore Street | road |
| 08 | the Brixham Road junction | air (its road eye is inside a hedge in both builds) |
| 10 | the lane, (-1310, -80) | road and air |

What they show:

- **01:** before, a roof on the turf; after, the house on its hill with its windows.
- **07:** the wedge of earth across the lower road is gone; a stone face stands down the upper road's edge.
- **08:** the island of turf over the junction's tar is gone.
- **10:** the road is level across and the van upright. From the air a pale bank runs down its low side; in the
  high preset it reads as gravel, and it wants an earth or grass colour (what is left, below).

## Verification

Every run on this branch merged with `origin/main` at a09d878. Exit codes are each command's own.

### Commands

| command | result |
| --- | --- |
| `npm run typecheck` | 0 |
| `npm run lint` | 0 |
| `npm run build` | 0 |
| `npm test`, on the trial bake | 1: 219 of 221 files passed, 1911 of 1913 tests |
| `npm test`, final (unbaked, as committed) | 0: 221 of 221 files, 1913 of 1913 tests |
| `npm run e2e -- --only budget` | 0: 32 of 32 checks passed, on the trial bake's build |

- **The trial-bake run.** Its two failures were `firststarts1` and `firststarts2`, timed out at 600 s while the budget
  runs and another agent's browser shared the machine. Run again alone they passed: 3 of 3, exit 0.
- **The named tests, on the trial bake**, in one run, every file passed: 34 files, 209 tests, exit 0. The list was:
  - the audits: sunken, wayAudit, roadAudit, facadeAudit, hillCut, contour;
  - the town's people and traffic: peopleTown, townsfolk, filesFeet, feet, patrols, tankPatrol, roadTraffic,
    ferryQueues, trains, trainsPilot;
  - kingswear3, kingswear4, kingswear5, monuments, listed, inns;
  - the pilots m1pilot to m7pilot, strangerFinishes1, strangerFinishes34, strangerFinishes5;
  - carsAndPeople and riverTraffic.
- **After the last changes** (the bench and the sill worked out once, a sill reading three points of the drawn ground,
  the performance preset's banks from 0.12 m), all drawing only: tests/fabric, contour, kingswear4 and kingswear5
  passed again (87 of 87).

### Audits: start (d1837cd) and now

Each NOW in the tests is set to what this branch reaches.

| audit | start | now |
| --- | --- | --- |
| sunken | see the tables above | see the tables above |
| facades: walls facing the hill, under 1.8 m showing / nothing showing | 622 m / 78 m | 143 m / 40.4 m |
| ways: buried edge | 2516 | 2415 |
| ways: buried | 1425 | 1344 |
| ways: gap | 526 | 470 |
| ways: hole | 152 | 150 |
| ways: thick | 5604 | 5604 |
| ways: high | 4006 | 4150 (rises: D136) |
| ways: step | 225 | 245 (rises: D136) |
| ways: high over 1 m | 409 | 460 (rises: D136) |
| roads: buried | 566 | 546 |
| roads: floating | 182 | 182 |
| contour: Lower Contour Road's floating points | 2 | 15 (rises: D135) |

### Trial bake

On the merge with a09d878: `npm run build && npm run bake:collision && npm run bake:diff && npm run build`, each
exit 0. Afterwards `git checkout -- public/geo`.

| grid | cells changed | squares of 20 m |
| --- | ---: | ---: |
| collision-town (0.5 m) | 34,949 | 134 |
| collision-north (0.5 m) | 2,086 | 10 |
| collision-college | 0 | 0 |
| collision-kingswear (0.5 m) | 14,998 | 54 |
| collision-castle | 0 | 0 |
| collision-harbour (2 m) | 18,167 | 802 |
| collision-range (2 m) | 1,029 | 73 |
| collision-hill (2 m) | 15,243 | 764 |
| collision-creek (2 m) | 3,200 | 177 |
| **in all** | **89,672** | |

- **The lists:** the scenery's `cars` changed, 19 of 308 (the parked cars on the benched lanes).
- **Where the cells move:**
  - every change is up (houses raised), except at the Brixham Road junction, where (240, 180) goes down 3.47 m and
    (120, 120) goes down 2.13 m (the tar cleared);
  - the largest rises are 3.5 m: the old town by (-300, -60), the hill west of the Embankment, Kingswear by (40, 0)
    to (140, -40), Sandquay's (-340, 1160) by 3.16 m.
- **Every file's scripted flight passed on it** (above).

### Budget (`tools/budget.cjs`, the four capped views; start d1837cd, then this branch)

| view | balanced triangles | cap | performance triangles | cap |
| --- | --- | ---: | --- | ---: |
| s05_town_roofs_oblique | 8.58 M → 8.63 M | 8.80 M | 3.59 M → 3.60 M | 3.65 M |
| s08_lower_ferry | 8.50 M → 8.57 M | 8.75 M | 4.137 M → 4.145 M | 4.15 M |
| m1_opening | 11.36 M → 11.42 M | 11.65 M | 4.07 M → 4.08 M | 4.20 M |
| m6_opening | 13.74 M → 13.79 M | 13.90 M | 3.99 M → 3.99 M | 4.05 M |

- **Draw calls** are within 7 of the start on every view.
- **The roads mesh at low detail:** the banks drawn from 3 cm took it from 421 k to 563 k triangles, and s08 to
  4.20 M, over its cap. At low detail the banks are drawn from 0.12 m, as before (445 k). s08's margin under its cap
  is now 4.5 k triangles.
- **At high detail** the roads mesh is 433 k → 574 k triangles.

### Load (`tools/measure-load.cjs`, 3 runs, median time to the title)

- **Main (a09d878) and this branch, back to back:** 21.6 s and 21.8 s.
- **An earlier pair**, before I cached the bench and cut the sill's reads: 26.2 s and 28.0 s.
- **In node:** the town's builder takes 5.9 s (start 5.2 s) and the roads mesh 1.44 s (start 1.03 s).
- The machine was shared throughout (load average about 5), so single figures move by seconds.

## What is left

- **The bench's bank colour.** It takes `BANK` (0x5d5a47), which reads pale from the air on the high preset; a turf
  tone would hide it.
- **A battered bank's open ends.** Where a pavement stops (a gate, a mouth) the bank ends with no cap; this is most of
  the ways audit's new "high" (about 95 m, mostly under 0.6 m).
- **The hairpin, the junction seams, and the Floating Bridge's ground** (above).
- **In-grid lifts near the files.** Sandquay's 3016 rises 3.15 m and the old town's houses by (-290, -60) up to 3.5 m.
  The pilots on the trial bake are the check; see Verification.

## Handoffs

None. Every change outside the brief's files is in vendored code and marked `// Gull Britannia:`.

## Decisions for the owner and the lead

- **D134: raise a house onto its hill where its shelf cannot be cut.** Recommendation: take it. It is the bulk of the
  fix (763 sunken houses to 144), it renumbers nothing, and it leaves listed houses and landmarks alone. It is a bake
  (every grid changes; table above).
- **D135: clear the tar only at the two named places, and keep an upper road's own strip.** Recommendation: take it.
  The cost is 26 m more edge over the lowered ground, and Lower Contour Road's last 15 m standing on its wall
  (`tests/gull/contour.test.ts` now allows 15, from 2). Taking the junction out of `TAR_PLACES` gives the 15 m back
  and the 73 m of earth on the tar with them.
- **D136: bench the steep lanes beyond the grid at 1 in 12, with a battered bank below.** Recommendation: take it.
  - It breaks the rule that an audit's count never rises: the ways audit's high goes 4006 to 4150 m, step 225 to
    245 m, high over 1 m 409 to 460 m. With the tar these are the only rises. Buried edge goes 2516 to 2415, buried
    1425 to 1344 and gap 526 to 470.
  - The bench alone accounts for about 95 m of the high and 16 m of the step. The rest is the tar (D135).
  - Setting `DRAPE_LEAN_OK` to `Infinity` in `src/render/roads.ts` lays every lane back on its ground (high about
    4056, step 229).
  - It is a bake: the cars list changes, 19 of 308 parked cars.
