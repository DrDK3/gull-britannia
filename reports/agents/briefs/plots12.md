# Brief: the blocks that were not there, loose kerbs and walls between plots (agent plots12)

Branch `agent/plots12`, preview port 4345, decisions D413 to D417. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then the twelfth fresh-eyes review, `reports/reviews/fresh-eyes-2026-12-26-twelfth.md` (findings H-2 and H-6 are
yours; its pictures are in `docs/screenshots/review-12/`: `foss_perch`, `t_low`, `victoria_perch`,
`above_perch`, `s_southford`, `clarence_perch`, and Kingswear's `kwhill_perch`, `priory_foot` for what a lived-in
slope looks like), then `reports/agents/roofs12.md` (its part 5, "The five blocks nobody was given": the table
you build from; and how it took thirteen buildings out by place with `LATER_AT` and grassed their yards with
`LATER_GROUNDS`), `reports/agents/blocks.md` (`TOWN_BLOCKS`: a flat-topped block drawn as pitched ranges, and
k 2478's open yard), `reports/agents/finish12.md` (part 6, the loose kerbs, and Spittis Park's garden walls),
`reports/agents/kingswear7.md` (garden walls along three hill roads: solid, with rings the people's plan keeps
off) and `reports/agents/level12.md` if it is there when you start (level terraces cut into houses: the rows
your walls stand behind). The paragraphs of `CLAUDE.md` that begin "Fixed scenery changed? Bake", "The bake
takes everything drawn in the fixed scenery as solid", "A cell has two levels", "A building's look is seeded by
its number", "A building taken out of a road opens the road", "The old streets' plain flat blocks are ranges"
(`TOWN_BLOCKS` in `src/render/layout67/plan.ts`), "A house on a hillside stands on a shelf
cut for it", "Every place of the people's plans has its own random stream", "The street's solid things must not
depend on the preset", "The satellite picture is today's, and the plans read it", "A town-wide mesh is drawn in
tiles" and "After a bake, run `npm test` again" are the rules you work inside.

- Your ground: `LATER_AT`, `LATER_GROUNDS` (`src/gull/view/era1967.ts`) and `TOWN_BLOCKS`
  (`src/render/layout67/plan.ts`) for the six blocks below; `pavedSides` in `src/render/roads.ts` for the kerbs
  and nothing else of the roads; a new file of your own for walls between plots (beside
  `src/render/layout67/kingswearStreetWalls.ts`, whose mechanism you follow); tests of your own in `tests/fabric/`
  and `tests/gull/`; `docs/screenshots/plots12/`.
- Not yours: the terrace rule and a wall's windows, doors and walling; roofs' shapes and stacks; the listed
  table but for a line you are told to add; every shop's trade; the game's logic; the people's and the
  dressing's plans but for a ring of ground they must keep off; the roads' lines, widths and levels; the ground's
  levels (no cut, no fill).
- **Buildings 3083 and 3082 keep their shape and their flat roofs** (decision D96: File 1's nest).

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) Thirteen sittings are live. Of the twelfth review's findings three want a bake and are still
open: six of today's blocks still stand over the old town as flat boxes (H-6), Dartmouth's houses have garden
paint behind them but no walls (H-2), and 76 pieces of pavement under 6 m long stand alone at corners (D389).

## What to do, in this order (surest first; a commit for each)

**Everything here is solid and you bake nothing**: the lead bakes when you hand back. For each part say in the
commit's message and in your report where the bake will change (by 20 m square), by how much the highest point
rises or falls, and what stands near (a file's perch, a guard, a sight line, a road, a mooring, the jets' line).
The files' own points are in your scratch directory (`points.json`: 430 keyed points of every file;
`probe_points.ts.txt` is the probe that made it).

1. **Loose kerbs (D389).** `pavedSides` (`src/render/roads.ts`) draws a pavement sample by sample with no least
   length, so at a corner of several roads a step or two stands alone (`reports/agents/finish12.md` has eight
   places by the Pannier Market and Victoria Road). Take out a run under 6 m that joins no other pavement at
   either end (a run that meets another road's pavement round the corner is not loose: say how you tell). The
   same rule answers `pavementDrawn`, `footway` and `surfaceAt`, so people's feet follow by themselves: prove it
   (`tests/gull/peopleTown.test.ts`, `townsfolk.test.ts`, `streams.test.ts`). **Nothing else may move**: the
   kerbs' parked cars, the 58 vehicles and the 300 walkers are seeded picks over the road list, and a change
   that re-deals them moves solid cars all over both towns. Compare the baked `cars` list's plan before and
   after (`tests/gull/sceneryPlans.ts`, `solids.test.ts`) and say that it is the same, car for car. Count the
   runs before and after.

2. **The two blocks that were not there** (roofs12's reading of the six-inch sheet of about 1960):
   k 2892 (−395, 739), a "terrace" 43 by 15 m near Coronation Park: open ground, but for a small building at
   its west end; k 2502 (−576, 372), "apartments" on Victoria Road: open ground. Take both out by place
   (`LATER_AT`: every other building keeps its number; `tests/gull/sandquay67.test.ts` and
   `tests/fabric/streets67.test.ts` pin the counts) and say what the ground is instead: read the sheet's
   description in `roofs12.md` and the record (`docs/1967/buildings-record.md`, `docs/1967/layout.md`); where
   nothing says, a walled yard of tar or cinders in a street, grass by the park (`LATER_GROUNDS` repaints the
   picture as drawn). For k 2892's small building, keep the west end as a low pitched range (`TOWN_BLOCKS`) if
   you can place it from the sheet's words; if not, say so and leave open ground. **If an outline closed a road
   or a lane to traffic, it goes into `ROAD_GHOSTS`** (`src/render/population.ts`), so that no road is opened
   and nothing is re-dealt. The people's and the dressing's plans read the buildings: say who now stands or
   what now hangs where a wall was, and mend what floats.

3. **The four that stood in another shape.** k 2888 (−395, 679): a long building on nearly the same outline:
   pitched ranges under slate (`TOWN_BLOCKS`), eaves by its storeys, not a flat box of 11 m. k 2907 (−405, 183):
   a building on the south half only, joined to the next one east: draw the south half as a range and leave
   the north half a yard. k 2418 (−621, 322): the east end of a long row, not four storeys on its own: a house
   of that row's eaves and roof. k 2436 (−613, 356): two smaller buildings on the plot (a candidate for the
   steam laundry, R-45): two ranges with a yard between. Every height, split and roof is a guess: say so in
   the table of your report and in `docs/1967/buildings-record.md` (rows R-44, R-45). k 2418 stands 10 m from
   free flight's survey station on the Guildhall (`survey:guildhall` in `points.json`), k 2907 about 105 m from
   File 6's office: say what each perch now sees, and keep File 3's sight lines over the Quay as they are.

4. **A wall between two back plots** (H-2; the paint is done: `BACK_PLOT`, `DARTMOUTH_GARDENS`, `backPlotAt` in
   `src/render/green/greenMask.ts`). Behind a row of houses whose back ground is painted as plots, a rubble
   wall from the party line of two houses outward, by rule, 1.2 to 1.5 m high and 0.4 m thick, following the
   ground, 6 to 14 m long, ending where the paint ends, a road, a path, another building or a tree's trunk is
   met; and one wall along the plots' far end where a lane or a path passes. **Only inside the fine grids**
   (`CAPTURE_AREAS`, `src/gull/app/game.ts`: half-metre cells; in 2 m cells a wall 0.4 m thick becomes a block
   2 m wide that nobody can see). Solid (drawn in the fixed scenery, as Kingswear's street walls are), with
   rings that the people's and the dressing's plans keep off (`streetWallRings` is the pattern: no bench may
   move; prove the solid street is the same on both presets and that nobody of the standing crowd moved but
   those within a wall's reach). Not behind a landmark, not in a churchyard, not on a file's ground: nothing
   within 8 m of any point in `points.json`, nothing under a file's sight line you cannot show is lower than
   what is already there. **A budget**: 30,000 triangles at most on Balanced and none on Smooth beyond 120 m
   (File 6's opening on Balanced has 13.84 M of its 13.90 M, the roofs' view 8.53 M of 8.80 M, and the title on
   Smooth 7.30 M vertices of 7.73 M: run `npm run e2e -- --only budget` and `--only gate` before and after, and
   raise no cap). Start with Above Town's slope and the backs of Victoria Road and Clarence Hill; count the
   walls and say where the rule gave none. If the budget or the proof will not hold, stop at parts 1 to 3 and
   say what part 4 would need.

## Verify

- `npm run typecheck`, `npm run lint`, your own tests, and by name: `tests/fabric/facadeAudit.test.ts`,
  `streets67.test.ts`, `hillCut.test.ts`, `tests/gull/sandquay67.test.ts`, `listed.test.ts`, `roofs12.test.ts`,
  `townsfolk.test.ts`, `peopleTown.test.ts`, `streams.test.ts`, `solids.test.ts`, `tankPatrol.test.ts`,
  `ferryQueues.test.ts`, `oldtown.test.ts`, `landmarks67.test.ts`. The scripted flights will be flown by the
  lead on the new grids; fly none on the old ones as proof.
- Pictures before and after at the same eyes, on Balanced and Smooth, of each block, of four corners that lost
  a loose kerb, and of three slopes with walls (and one at night, one on Ultra). `tools/houses/shots.cjs` with
  a `VIEW` and a pattern that names only your views.
- The `budget` and `gate` suites, before and after, with the figures in your report.

## Decisions for the owner (D413 to D417)

Build what you recommend and record each as open: what stands on each of the two cleared plots; the shape and
height given to each of the four; whether walls between plots are right at all, and their height; anything else
you had to choose.

## Hand back

`reports/agents/plots12.md`: what changed, part by part, with counts; where the bake will change and by how
much; what is guessed; what was run, with numbers; what is left; the decisions; and at its foot a paragraph for
`CLAUDE.md` (you do not edit that file, nor `reports/backlog.md`).
