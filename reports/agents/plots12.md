# plots12: loose kerbs, the last flat blocks, walls between the plots

The twelfth review's H-2 and H-6, and D389 (`reports/agents/briefs/plots12.md`), on `agent/plots12`. **It needs a bake.** The grids
are untouched here, so every test below ran over the old roofs. What was read and what is guessed: `docs/1967/plots12.md`.

## What was done

| Part | Before | Now |
| --- | --- | --- |
| 1. Loose kerbs | 367 runs of pavement drawn, 76 of them under 6 m | 298 runs, 7 under 6 m |
| 2. k 2502, Victoria Road | a flat block of three storeys | gone (`LATER_AT`): a tarred yard |
| 2. k 2892, by Coronation Park | a flat block 47 m long | four cottages at its west end; the rest is grass |
| 3. k 2888, Ridge Hill | a flat block | three houses stepping up the hill, and a wing |
| 3. k 2907, under School Lane | a flat block | its south half only, as two ranges, and a yard |
| 3. k 2418, by the Guildhall | a flat block of four storeys | three storeys to the road, a lower range behind |
| 3. k 2436, Albert Place | a flat block | two houses with a yard between |
| 4. Walls between back plots | none | 83 of rubble, 851 m, 1.2 to 1.5 m high |

- **Kerbs** (`layPavements`, `src/render/roads.ts`): a run under 6 m goes unless it meets another pavement or turns a corner. The seven kept
  are on Fairview Road, Albert Place, Crowther's Hill, Lower Street, College Way (two) and Rue De Courseulles Sur Mer.
- **Blocks**: fourteen ranges under their buildings' own numbers (`TOWN_BLOCKS`, `src/render/layout67/plan.ts`), 24 stacks.
- **Walls** (`src/render/layout67/plotWalls.ts`): on the line where two joined houses part, or half way between two apart, out from the back
  wall over ground painted as a back plot. Clarence Hill and Ridge Hill 13, the hill west of Clarence Street 1, north-west of Victoria Road 6,
  south of Victoria Road 16, Above Town 10, Crowther's Hill and the villas 13, Above Town's south end and Newcomen Road 24. Of 2,472 ends
  the rest have none: a road (1,170), a house (441) or unpainted ground (428) in the way, then the half-metre grids' edge, churches, landmarks,
  steep ground, trees and the files' points. Victoria Road's own backs and the flat town are not painted as plots, so have none.
  4,854 triangles; 15 draws on Balanced, 31 on Smooth, where none is drawn past 120 m. `tools/plots12/walls.txt` is the generator, kept as text.

## Two handoffs

**A ring of three cars.** `// handoff:` in `src/gull/game/roadTraffic.ts`, twenty lines. With the loose kerbs gone, `tankPatrol`'s half hour in File 3 failed: at the head
of the dead end by (−500, 754) one car turning, one coming in and one going out each waited for the next for the last 255 s, where 60 s is
allowed. No car is planned differently. A gone kerb puts somebody's feet 0.12 m lower, a car stops a moment later or sooner, and the three meet.
The fault was there already: the rule that breaks a wait of two did not know a wait of three. After 20 s the first by its name in the ring
now goes, and goes on until it is by. **It may pass through a corner of another car as it does**, as the first of two already may. The longest
wait in File 3 is now 20 s, in free flight 13 s. This is game logic, outside my files: please read it.

**The houses' small things.** `// handoff:` in `src/render/fabric/nearWorld.ts`, one line. A front's railings stand just inside the pavement; with a
loose pavement gone, building 2550's came out to the tar and into a parked car (CI's `nearThings`, on the first push). The strip where one
lay still counts as the street's side (`RoadNetwork.wasPavement`).

## What moved and what did not

Measured against `origin/lead/b10`'s own sources, on both presets.

- **The same:** every building's number (one outline fewer: 5,092), the dressing, the 58 vehicles and their roads, the 321 parked cars, the
  312 walkers, the furniture, the benches and every scenery list. **People:** six in the lower ferry's queue stand 1 to 9 mm lower; nobody else moved.
- **Houses:** three others changed: 2448, 2480 and 2492 have their painted storey lines 0.04 m lower or 0.01 m higher. The shops are the same 150.
- **Small things on the houses** (drawing only, of some 49,000): ten doors beside a gone kerb gain a step, three have a deeper one, four a scraper and one its
  milk; two fronts (2550 and 1166857) lose their railing.
- **Ground:** 21 points moved, by −0.02 to +0.10 m, all beside a gone kerb.

## What the bake will change

- **Kerbs:** 0.12 m lower where a run went, in 58 squares:
  (−720,480) (−700,500) (−520,300) (−500,300) (−540,420) (−560,500) (−640,400) (−620,400) (−600,420) (−560,440) (−560,540)
  (−560,580) (−540,440) (−520,240) (−520,420) (−480,360) (−540,520) (−480,380) (−500,440) (−400,680) (−440,440) (−440,540)
  (−420,300) (−440,360) (−440,340) (−420,400) (−360,180) (−320,640) (−300,660) (−380,440) (−420,480) (−320,720) (−320,700)
  (−340,600) (−320,580) (−360,160) (−460,240) (−340,180) (−320,180) (−300,80) (−320,100) (−300,100) (−300,180) (−300,580) (−280,620)
  (−300,720) (−300,700) (−260,960) (−320,−140) (−320,−160) (−300,−240) (−260,640) (0,20) (0,40) (100,80) (500,240) (300,180)
  (440,220)
  Files' points within 25 m of one: File 3's sergeant and barrel (17 m); File 5's start (17), the inn's perch (16), the staff car (25), a wheel (16); File
  6's office perch (12), its lamp (5), the winch key (12); free flight's market (18, 23) and survey stations (3 to 23).
- **Blocks,** highest point before and after (m):

| Block | Squares | Change |
| --- | --- | --- |
| 2418 | (−640, 320) (−620, 320) | 15.6 to 12.0 |
| | (−640, 300); (−620, 300) | 16.4 to 12.0; 15.6 to 10.6 (the Guildhall's own stack at 16.4 stays) |
| 2436 | (−640, 360); (−640, 340) | 8.9 to 8.0; 8.9 to 10.3 |
| | (−620, 340); (−620, 360) | 12.8 to 10.3; 10.1 to 8.0 |
| 2502 | (−600, 340) (−600, 360) (−580, 340) (−580, 360) (−580, 380) | 12.0 to 1.3–1.6, the ground |
| 2888 | (−420, 660) (−420, 680) (−400, 660) (−400, 680); (−380, 680) | 29.7 to 31.1; 29.7 to 26.8 |
| 2892 | (−420, 720) (−420, 740) (−400, 720) (−400, 740) | 14.1 to 14.9 |
| | (−380, 720); (−380, 740) | 14.1 to 11.0; 14.1 to 7.2 |
| 2907 | (−420, 160) (−420, 180); (−400, 160) (−400, 180) | 19.9 to 21.1; 19.9 to 20.9 |
| | (−420, 200) | 19.9 to 12.5 |

  One point of a file is within 25 m of a block: free flight's survey station on the Guildhall, 0.2 m from 2418. It stands on the Guildhall's own
  stack (16.44 m) and now looks over a ridge at 12.0 m. **Until the bake a gull there still meets the old flat top.** 2907 is about 105 m
  from File 6's office perch.
- **Walls:** 1.2 to 1.5 m higher along each, in 79 squares; no file's point is within 25 m:
  (−360,720) (−340,700) (−340,680) (−360,620) (−380,620) (−400,600) (−420,600) (−420,580) (−480,580) (−460,580) (−500,560)
  (−520,540) (−620,580) (−620,600) (−640,600) (−600,520) (−600,500) (−620,480) (−620,460) (−640,460) (−620,440) (−620,260)
  (−600,260) (−640,260) (−580,260) (−580,240) (−640,240) (−620,240) (−560,240) (−500,200) (−520,200) (−520,180) (−600,180)
  (−600,200) (−580,180) (−460,220) (−440,220) (−480,220) (−500,220) (−460,200) (−440,200) (−480,140) (−460,120) (−460,100)
  (−480,100) (−460,80) (−440,80) (−400,80) (−440,60) (−460,60) (−580,160) (−540,160) (−520,160) (−540,140) (−500,140) (−520,140)
  (−540,120) (−580,120) (−560,120) (−600,120) (−520,120) (−520,100) (−540,100) (−440,40) (−460,40) (−420,40) (−440,20) (−460,20)
  (−420,20) (−440,0) (−420,0) (−400,0) (−400,−20) (−400,−40) (−420,−20) (−420,−40) (−400,−60) (−360,−60) (−340,−60)

## What is guessed

| Thing | Read | Guessed |
| --- | --- | --- |
| 2502's plot | open ground on the sheets of about 1904 and 1960 | that it was tarred |
| 2892 | a building at the west end only, "Cottages" in 1904 | four of them, two storeys |
| 2888 | a long row with a wing | three houses, each about 2 m up from the last |
| 2907 | a building on the south half | a double pile; its height |
| 2418 | the end of a long row | three storeys, not four |
| 2436 | two buildings | their storeys and roofs; a candidate for the steam laundry, which nothing says |
| The walls | steep gardens "terraced with retaining walls" (`docs/1967/fabric.md`) | every wall's place, length, height and stone |

## What was run

`npm run typecheck` and `npm run lint`: exit 0. 34 test files, 241 tests, one file at a time on the merged tree, all exit 0:

`facadeAudit` 14, `streets67` 8, `hillCut` 6, `housesSame` 1, `looseKerbs` 2, `level12` 9, `blocks` 6, `backPlots` 4, `terrace`
15, `sandquay67` 11, `listed` 12, `roofs12` 8, `plots12` 5, `plotWalls` 6, `townsfolk` 10, `peopleTown` 6, `streams` 4, `solids`
24, `ferryQueues` 4, `oldtown` 3, `landmarks67` 6, `wildlife` 16, `wildlifeGround` 1, `kingswear5` 7, `kingswear7` 7, `guildhall`
2, `carsAndPeople` 2, `smoothTurns` 4, `roadTraffic` 5, `movers` 8, `trafficView` 1, `tankGun` 12, `tankEntrance` 1, `tankPatrol`
11.

`tankPatrol` first failed on part 1 (the handoff above). `facadeAudit` failed once after the merge with `level12`, 26 rows on streets out of line for
25: `level12` had taken the last place under the cap, and 2418's two ranges, flush in one line, were the 26th. The lower one now ends 0.6 m short.

CI's run of 0590f03 failed `nearThings` alone (the second handoff). Mended, it passes (13), and so do `looseKerbs`, `housesSame`, `facadeAudit`, `peopleTown`,
`plots12` and the roads' own tests, run again. The pictures and the two suites are from before that mend, which moves no more than the list above.

Suites, on the lead's sources and then on these, both after the merge with `level12`. All pass (`gate` 31 of 31, `budget` 35 of 35); no cap was raised.

| Figure | Cap | Before | After |
| --- | --- | --- | --- |
| Title, Smooth: programs | 56 | 55 | 55 |
| Title, Smooth: vertices | 7,730,000 | 7,326,755 | 7,343,587 |
| Town roofs, Smooth | 3.65 M | 3.55 M | 3.56 M |
| Lower ferry, Smooth | 4.15 M | 4.00 M | 4.00 M |
| File 1's opening, Smooth | 4.20 M | 3.91 M | 3.91 M |
| File 6's opening, Smooth | 4.05 M | 3.82 M | 3.82 M |
| Town roofs, Balanced | 8.80 M | 8.63 M | 8.65 M |
| Lower ferry, Balanced | 8.75 M | 8.51 M | 8.51 M |
| File 1's opening, Balanced | 11.65 M | 11.25 M | 11.25 M |
| File 6's opening, Balanced | 13.90 M | 13.74 M | 13.76 M |

The full `npm test` was left to CI, as `dec14.md` asks.

## Pictures

`docs/screenshots/plots12/`, 56 of them, `<view>_<preset>_before.jpg` and `_after.jpg`, "before" being the lead's sources at the same eye. `q_*` the
blocks, `r_*` four corners that lost a loose kerb (the market, St Saviour's, College Way, Kingswear's Higher Street), `v_*` the slopes with walls,
`v_clarence_night` at night, `v_above_ultra` on Ultra. I looked at all of the Balanced pairs, and at four of the Smooth ones and the Ultra one: nothing
floats. From `v_southford` only one wall is in view.

## What is left

- Walls where the ground is not painted as back plots: Victoria Road's own backs, the flat town, Townstal (`level12`'s report asks for them there).
- Hedges, sheds and steps between plots; the walls end square, with no return along the lane.
- `tools/houses/run.sh` gives way to its own browser (a dead process of it has no directory to read, which it takes for another's) and leaves
  the programs it started. I used my own script instead.

## Decisions for the owner (built as recommended, all open)

- **D413.** What stands on the two cleared plots: a tarred yard for 2502, grass beside 2892's cottages.
- **D414.** The shape and height of the other four (the table above).
- **D415.** Whether there are walls between plots at all. Recommended: yes, on the slopes only.
- **D416.** Their height and stone: 1.2 to 1.5 m, rubble. A gull can stand on one.
- **D417.** The kerbs' rule: 6 m, with seven short runs kept because they meet another pavement or turn a corner.

## For `CLAUDE.md`

> - **A loose end of pavement is not drawn, the last flat blocks are ranges, and the slopes have walls between their plots.** `layPavements` (`src/render/roads.ts`) drops a run under 6 m (`LOOSE_PAVEMENT_M`) that neither meets another pavement nor turns a corner: 69 went. A kerb is 0.12 m of solid ground, so a change to the rule is a bake, and it moves people's feet and with them the moment a car stops: run `tankPatrol`. Six flat blocks of the old town follow the sheets (`docs/1967/plots12.md`): 2502 is taken out (`LATER_AT`) and five are `TOWN_BLOCKS`; where two ranges of one building end in line, set one end 0.5 m or more off the other, or their floors fail the facade audit (its count of rows on streets is at its cap, 25). `PLOT_WALLS` (`src/render/layout67/plotWalls.ts`) is a list of 83 rubble walls, solid, the same on both presets, made once by a generator (`tools/plots12/walls.txt`) that keeps off roads, houses, landmarks, trees and the files' points; the people's plan keeps off them (`plotWallRings`). A change to one is a bake. On Smooth none is drawn past 120 m, so a new one goes in the list and never in a town-wide mesh. Three or more cars that each wait for the next at a junction are let out by the first by name after 20 s (`RING_STOOD_S`, `src/gull/game/roadTraffic.ts`). `tests/gull/plotWalls.test.ts`, `plots12.test.ts`, `tests/fabric/looseKerbs.test.ts`.
