# Brief: the flight area to the hilltop and Old Mill Creek (agent millcreek)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the owner's list, the rules of the machine, sources, how to
hand back: all of it binds and is not repeated here), then `docs/1967/layout.md`, `docs/1967/sandquay.md`,
`docs/1967/green.md` and `docs/perf/budget-after.md`.

- Branch: `agent/millcreek`. Preview port: 4263. Scratch: the path the lead gives you.
- Your ground: everything west of e −1000 and north of n 1350 on Dartmouth's side (Townstal's hilltop, the College's
  back, Old Mill Creek and the shore up to it), and the river and the far bank north of the Higher Ferry (Noss).

## The owner's words

> "Please extend the flight area to the top of the hill in Dartmouth and over toward old mill creek (I want flight
> enable across this area, as a future update will include new levels incorporating Dittisham) - please ensure old
> mill creek is historically accurate."

## What is known

- The play area is a box: `PLAY_BOUNDS` (`src/gull/app/game.ts`): e −1150 to 640, n −820 to 1350, in metres from
  the Yacht Club. The gull is turned back at its edge. The 2 m collision grid (`CAPTURE_AREAS`, `harbour`) covers
  e −1200 to 600, n −800 to 1400; beyond a grid the world knows only the bare ground (`beyond`), so houses and trees
  out there are not solid.
- The data reaches much further: the terrain (8 m) and the buildings and roads of today cover e −3200 to 3600,
  n −5200 to 4560 (`public/geo/manifest.json`), which takes in Dittisham; the fine ground for the picture
  (`town.i16z`, 4 m) covers e −1000 to 800, n −1000 to 1700. So west of e −1000 the drawn ground is the coarse grid.
- By the map's projection the creek's mouth is at about (−800, 1950) and its head, at Old Mill, about (−1900, 2000);
  St Clement's at Townstal is at about (−1430, 610) and the hill's top is west of it. Check these against the
  buildings and the water mask before you rely on them.
- Outside the old box, 1967's rules have hardly been applied: the buildings drawn there are today's (the estates of
  the 1970s and after at Townstal, the industrial estate, the park and ride's ground, the marina's sheds and
  pontoons at Noss as they are now). `docs/1967/layout.md` says how a building of today was judged against the
  sheet of about 1960 and what else it took to call it later than June 1967.

## The work

1. **Say how far, then open it.** Propose the new box with a picture of the map: west to the top of the hill with
   room to turn (about e −2200), north past the creek (about n 2500), the river's width up to Noss and the far bank.
   The lead's default if you find no reason against it: e −2200 to 640, n −820 to 2500. Then: `PLAY_BOUNDS`; the
   collision grid (the 2 m `harbour` area grown, or a second coarser one for the new ground: measure the bake's
   time, the files' size and the load, and choose; a fine 0.5 m area only where a player will land, at the creek's
   head and mouth); the edge's behaviour at the new edge (how the gull is turned back, the minimap and the survey's
   map if they show the box: `src/gull/ui/`, `public/geo/minimap.png`); the wind over the new ground
   (`src/gull/game/` reads the baked roofs and the ground: no dead air behind a hill, `tests/gull/realtown.ts`);
   the jets' line, which runs up the river (`RIVER_PATH`, `src/gull/game/jets.ts`: where they come from and go
   to now that the player can see further north); the garrison's tank never goes north of n 931 and need not.
   Free flight is where a player will use the new ground first: fly it there, from the nest to the creek and back
   and up to the hilltop and back, by `tests/gull/pilot.ts` (the player's inputs only) and by hand in pictures.
2. **What is drawn there must be 1967, to the standard of the town.** The fine ground stops at e −1000: say what the
   hilltop looks like on the coarse grid and, if it is poor, how to mend it inside the budget. Buildings: by the
   sheet of about 1960 and the dated sources, take out what is later than June 1967 with the numbering kept
   (`keepNumbers` areas; `tests/gull/sandquay67.test.ts` pins the count), and draw what stood and is gone
   (`BUILDINGS_1967`). Townstal in 1967: St Clement's and its churchyard (drawn already: `churchPlan.ts`), the
   council estates as far as they had got, farms and fields with hedges where estates now stand (`FIELD_HEDGES`,
   `drape1967`'s `AREAS`: the picture is today's and the plans read it), the reservoir, the water tower if it stood.
   Trees are solid by their plan: a change to which trees exist is a bake.
3. **Old Mill Creek as it was in June 1967.** From the sheets, the air photographs and the written record, with
   each fact's source and E or A: the creek's shape at high and low water (it dries to mud: the game's files play
   at levels from −2.42 to 2.26 m, and free flight at 2.06); the wooded banks and what kind of wood; the old mill
   and the houses at its head, the bridge and the lanes down to it; the lime kilns and quays on its shores; what lay
   in the creek in 1967 (it was a place of laid-up vessels and hulks: which, where, of what kind, and nothing
   drawn that the record does not support); the College's and the Navy's use of the shore between Sandquay and the
   creek; the Higher Ferry's shore road. On the far bank: Noss and the shipyard that was at work there in 1967
   (sheds, slipways, cranes, the railway passing behind it on its way to Kingswear, which is `kingswear6`'s line
   south of the Higher Ferry and yours north of it: agree the join through the lead). A vessel lying still is a
   lying vessel (`FIXED_AFLOAT_1967`, `src/gull/view/river1967.ts`), solid through the scenery's lists; a hulk on
   the mud is fixed scenery and is baked.
4. **Somewhere to land, something to find.** The new ground must reward the flight: perches at the creek (a hulk's
   rail, the mill's roof, the kiln), a survey station or two if free flight's survey has room
   (`src/gull/game/free.ts`), and nothing that needs a file's rules. Check each perch from the chase camera.

## What will bite you here

- **The budget.** More ground in view is more triangles and draw calls in every pass, on both presets; the capped
  views are at their caps. Measure the new views (add them to `tools/budget/views.cjs`), and the old capped ones
  before and after: a town-wide mesh is cut into tiles culled by their box (`src/render/tiles.ts`), so what you add
  far from the town should cost the town's views nothing. If it does, find out why before going on.
- **The bake.** A bigger grid is a longer bake and a bigger download; the load to the title must not grow by more
  than a second (`node tools/measure-load.cjs`), and CI's suites each stay under 15 minutes.
- **Tests that know the box.** `PLAY_BOUNDS` is read by the people's plan (`src/render/population.ts`) and by tests;
  the street's 1,290 people and the 58 vehicles must stay the same on both presets and must not thin out over the
  old town because the box grew (`tests/gull/peopleTown.test.ts`, `townsfolk.test.ts`).
- File 4 plays at Sandquay, at the south edge of your ground, and the jets pass over it: nothing new and tall by
  the water within their 10 m (`tests/gull/jets.test.ts`), nothing that changes File 4's sight lines
  (`tests/gull/m4pilot.ts`).

## Since this brief was written (the lead, 14 December)

The standing crowd is planned place by place now (`src/render/period/streams.ts`; `CLAUDE.md`, "Every place of the
people's plans"): growing the box no longer moves a person or a bench in the old town. The walkers, the vehicles and
the kerbs' parked cars are still picks over the whole road list, so new roads in the box reshuffle those everywhere
(parked cars are solid: one bake, every file's flights).

## Since this brief was written (the lead, 15 December): the flight is open, and the map above was wrong

Step 1 is done by the lead (`reports/agents/creek.md`; `CLAUDE.md`, "The play area is four boxes"). Do not redo it:
build on it.

- **The boxes.** `HILL_BOX` (e −2200 to −900, n −800 to 1350) and `CREEK_BOX` (e −2200 to 640, n 1100 to 2500) are in
  `PLAY_BOUNDS.also` (`src/gull/game/playArea.ts`), each joined to the next by more than the wind's edge. The 2 m
  grids `hill` and `creek` lie under them (`CAPTURE_AREAS`). The whole bake takes about 40 s here (build 19 s, bake
  39 s), not the many minutes this brief feared; the two grids are 1.0 MB. A fine 0.5 m grid where a player will
  land (step 4) is still yours.
- **Where things are, by the baked ground, not by my first guess.** The creek's mouth is at about (−500 to −700,
  1450 to 1700), with drying flats to (−1100, 1800); from there it runs south-west as one long arm, by (−1400, 1330)
  and (−1700, 1150), to its head at about (−1900, 950), where the ground is at the tide's level. The mill's
  buildings are about (−1800, 1150). Townstal's church is about (−1400, 560) by the projection (check it against
  `churchPlan.ts`); the ground there is 97 to 109 m. The highest ground of the hill is (−970, −370), 182 m, which
  was inside the old box all along. Noss is on the east bank at about (−300 to 0, 1700 to 2200).
- **What the first pictures show** (`reports/agents/creek.md` lists them): the hill and the creek are drawn and
  solid, with today's buildings (the building over the water at the creek's head is the boatyard's boathouse, which
  the sheet of about 1960 has; and the creek's yard and Noss have since been done for 1967 by the lead:
  `docs/1967/creek.md` says what is drawn, what is guessed and what is left for you); nothing moves on the
  hill, because the moving traffic keeps to the old box and 300 m round it by fixed numbers
  (`src/render/population.ts`, "the moving traffic keeps to the roads in and about the play area"): widening that
  is a seeded pick over more roads, which re-deals the 58 vehicles all over the town.
- **The aircraft.** The jets' warning still counts down to the Higher Ferry, and up-river of it an aircraft touches
  nothing (`Jets.meet`); a flight appears about 100 m beyond the north edge, 110 m up (decision D69). The
  helicopters' stations are as they were. Anything tall you add by the river north of the ferry is under the jets'
  line all the same (`tests/gull/jets.test.ts` flies every slot against the grids, the new ones too).
- **The train.** A gull riding a train is still put off at Hoodown, (230, 449), where the grids hold trees over the
  line; the line itself runs on inside the play area to n 2470 before its edge would end the ride.
- **Mother.** In free flight she says where the hilltop and the creek are, once each (`PLACE_LINES`,
  `src/gull/game/free.ts`). If you move what the lines are about, move their points.
- **Tests.** `tests/gull/flightArea.test.ts` holds the seams, the grids and a flight by the player's inputs from the
  town to Townstal, the creek's head, its mouth, Noss and home. A test that leaves a gull flying hands off can no
  longer count on the old north or west edge to turn it.
