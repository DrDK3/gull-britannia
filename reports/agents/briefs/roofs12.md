# Brief: roofs, chimneys and what was not there, after the twelfth review (agent roofs12)

Branch `agent/roofs12`, preview port 4365, decisions D381 to D385. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then the twelfth fresh-eyes review, `reports/reviews/fresh-eyes-2026-12-26-twelfth.md` (all of it: its census
and findings H-1 to H-17; its pictures are in `docs/screenshots/review-12/` and its counting tools in
`tools/review12/`: `holes.ts` is the count of finding H-5), then `docs/1967/buildings-record.md`,
`docs/1967/fabric.md` ("Roofs": a stack on each party wall and on gable ends) and `docs/1967/layout.md` (what
was built after 1967), and the reports of the sittings whose mechanisms you will use: `reports/agents/was67.md`
(later buildings taken out by their place, the ground grassed over, buildings recast as works),
`reports/agents/houses.md` (roofs in courses; the roof's ends), `reports/agents/storeys.md` and
`reports/agents/bays.md` (how a taller roof moved a file's flight, and how a bake's change was foretold by 20 m
square). The paragraphs of `CLAUDE.md` that begin "Fixed scenery changed? Bake", "The bake takes everything
drawn in the fixed scenery as solid", "A cell has two levels", "After a bake, run `npm test` again", "A
building's look is seeded by its number", "A building taken out of a road opens the road, and that re-deals the
town", "The satellite picture is today's, and the plans read it", "Kingswear's seven wide houses are drawn as
their ranges", "A listed house is one line in a table" (File 3's lines over the Quay, File 1's fronts), "A
church is a landmark with its own kit", "The Air Regiment's jets fly the river's line", "A town-wide mesh is
drawn in tiles" and "A shader that does not compile fails silently" are the rules you work inside.

- Your ground: the roof part of the town's builder (`src/render/dart.ts`: `hipRidge` and what chooses and raises
  a roof), `src/render/fabric/roofs.ts` and `roofscape.ts` (the stacks), `LATER_AT` in
  `src/gull/view/era1967.ts` and `ROAD_GHOSTS` in `src/render/population.ts` for part 1, the four lines of
  `BUILDINGS_1967` in `src/render/layout67/plan.ts` named in part 2, the grassed picture
  (`src/render/layout67/ground.ts`) for part 1, tests of your own in `tests/fabric/` and `tests/gull/`,
  `tools/houses/`, `tools/fronts/` and `tools/review12/` for pictures and counts, `docs/screenshots/roofs12/`.
- Not yours: the wall's plan, windows and doors (`wallPlan.ts`, `streetFit.ts`, `sideWalls.ts`, the wall's
  shader in `facade.ts`: agent `walls12` is at work there on findings H-3, H-4, H-8, H-10, H-14 and H-17);
  `TOWN_BLOCKS`, the sheds, the castle and the ground's shader (agent `blocks`, which is giving k 3077, 2646,
  2644 and 2478 pitched roofs: leave those four alone); the terrace rule (`src/render/fabric/terrace.ts`:
  finding H-1 is a later sitting's); every shop's trade, board and goods; the game's logic; the people's and
  the dressing's plans; the roads.
- **Buildings 3083 and 3082 keep their flat roofs** (decision D96: File 1's nest is on 3083's roof at
  (−297, 303)). No stack and no ridge is added to either.

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) A stranger looked at the buildings alone and ranked what still gives the model away. This
sitting is the review's findings that are solid and want one bake between them: buildings of the 1970s that
stand at Townstal, 1967's own works drawn as cottages, roofs that break at an inner corner, and too few
chimneys.

## What to do, in this order (surest first; a commit for each)

**Everything here is solid and you bake nothing**: the lead bakes when you hand back. For each part say in the
commit's message and in your report where the bake will change (by 20 m square), by how much the highest point
rises or falls, and what stands near (a file's perch, a guard, a sight line, a road, a mooring, the jets' line).
The files' own points are in your scratch directory (`points.json`: 430 keyed points of every file, as the tests'
real town gives them; `probe_points.ts.txt` is the probe that made it, to be run again as a temporary
`tests/gull/_probe*.test.ts` and deleted): **no new stack and no changed roof may stand within 6 m of any of
them, or in a line a file looks along, without your saying so by name and distance.**

1. **H-7, the 1970s at Townstal.** An industrial estate and schools stand on the hill: k 1308 (−1667, 404;
   2,743 m²), k 1340 (−1600, 427; 1,119 m²), k 1322, and k 1507 (−1559, −183; 3,793 m²), k 726 (−1695, −119;
   645 m²): house windows in rows on sheds 60 m long (`look_industry`, `look_schools`). `docs/1967/layout.md`
   dates the estate "1972 and later" and the Milton Lane schools 1974 and left both in for want of tracing;
   which outline is which the review inferred from the place. Check each against the record and the notes
   (grep for the place, not the number), then take out those that are later, by their place and keeping every
   number (`LATER_AT`), grass the picture over where they stood as `was67` did, and say what the ground there
   was (field, by the notes). **Before you take one out, ask whether it closed a road** (`clearOfBuildings`,
   `ROAD_GHOSTS`): an outline that did goes into `ROAD_GHOSTS`, so that no road opens and the town's traffic,
   parked cars and the tank's round are as they were (`tests/gull/tankPatrol.test.ts`, `solids.test.ts`: the
   `cars` list must not change). Record the question as D381 (the owner knows Townstal; built as you recommend).
2. **H-9, 1967's own works are drawn as cottages.** The paint works, the works shed and the long store on the
   North Embankment (k 5317, 5318, 5320, 5321; (−273, 583 to 710); lines of `BUILDINGS_1967`) have cream paint
   or hung slate, sashes, front doors on three and a chimney on three (`nembank_perch`). Make them works: brick
   or sheeting, wide doors, metal lights, no domestic stack (a works chimney only if a note says one stood).
   `was67` recast eight buildings so: use its kit and classes. The stacks going is the solid part.
3. **H-5, roofs that break at an inner corner.** A hipped outline with an inner corner is given one straight
   ridge (`hipRidge`). On 34 houses a slope then leans out over the yard, its back is not drawn and the sky
   shows through from below (`c_villa`: k 2327 at (−718, 570); the largest by the builder's figures are k 3024
   (−338, 588), k 2939 (−370, 714), k 3506 (51, −493), k 3262 (−288, −72), k 2263 (−473, 128)); on 73 a slope
   stands nearly upright with no slates (`look_hip_a`: k 2656; `look_hip_e`: k 1965); 81 houses have one or the
   other, and 126 houses of L or T plan are one ridge with no valley. **Only k 2327 and two of the facets have
   been seen; the rest are computed (`tools/review12/holes.ts`): look at a dozen from the yard before you
   mend.** The cure the review names: cut an L into its two ranges before the roof is chosen, each with its own
   ridge and a valley between (the parts of `KINGSWEAR_HOUSES`, by rule, with every part keeping its parent's
   number). Hold with a test of your own that no roof of the towns has a face seen from below or a slope
   steeper than a mansard's. A listed line's roof and a landmark's are as their entries say: leave them, and
   list any that the count names.
4. **H-11, too few chimneys.** Of 828 pitched houses of 40 m² and over in the two towns, 603 have one stack at
   one end and 37 none; our own note has a stack on each party wall and on gable ends, "almost every house".
   It shows most on the Quay (`quay_perch`). By rule: a stack at both ends of a ridge longer than 7 m, and one
   on each listed house that has none where its entry does not say otherwise (22 lines: some are garages and
   halls, which stay without). **File 3 is played over the Quay**: Sgt Sorokin reads the Boat Float from St
   Saviour's tower over Nos 8 and 9, and the nest on the bank's flat looks at the tower past the bank's own
   stack (`stackFar`); nothing new may stand in either line (`tests/gull/m3.test.ts`, `listed.test.ts`,
   `camera.test.ts`), and no stack on a roof a file perches on (Files 1 and 2 on St Saviour's and the station's
   flat, File 1's gutters and sill before the Custom Houses, File 6's two perches). A stack is under the jets by
   rule already (26 m). **On Smooth a new stack is a plain shaft with a cap and no pots or aerial**, so that the
   title's vertices come out no higher than they are today: see the rules below.
5. If time is left: the review's H-6 names five flat blocks agent `blocks` was not given: k 2418 (−621, 322),
   k 2907 (−405, 183), k 2892 (−395, 739), k 2888 (−395, 679), k 2436 (−613, 356) with k 2502 (−576, 372). Do
   not build them: say for each what the record and the notes have of it in 1967 (stood, later, or unknown), so
   that the next sitting can.

## Rules for every commit

- **No building is renumbered, and none becomes or stops being a shop.** `tests/fabric/housesSame.test.ts` (say
  which of its figures moved and why), `tests/fabric/facadeAudit.test.ts`, `streets67.test.ts`,
  `sideWalls.test.ts`, `terrace.test.ts`, `trades67.test.ts`, `tests/gull/listed.test.ts`, `solids.test.ts`,
  `townsfolk.test.ts`, `streams.test.ts`, `peopleTown.test.ts`, `landmarks67.test.ts`, `oldtown.test.ts`,
  `bays.test.ts`, `sandquay67.test.ts`, `grassOver.test.ts`, `tankPatrol.test.ts`, `jets.test.ts`,
  `helicopters.test.ts`, each alone.
- **A new or changed solid is tested where it stands** (a test of your own, `tests/gull/roofs12.test.ts`): every
  stack stands on its own roof inside its own outline and under 26 m; no roof you changed is higher than you
  say; nobody of the crowd stands where a building was taken out and fell (a person's feet are the drawn
  ground's); the points of every file keep their 6 m.
- **The scripted flights read the baked roofs, and the lead flies them after the bake.** Help them: list every
  file's point within 25 m of a roof or stack you changed, with the distance and the rise.
- **The low preset has almost no room before the title**: 7,684,814 vertices of a 7,730,000 cap and 55 programs
  of 56 (`gate` suite), and the landmarks are within 100 triangles of their cap of 55,000
  (`tests/gull/landmarks67.test.ts`). Add no material and no program. Agent `walls12` may use 10,000 of the
  45,000 vertices free; you come out no higher at the title on Smooth than today (part 1 gives some back; part
  4 is plain there). Raise no cap; if part 4 cannot fit, build what fits and give the measured figures for the
  rest. Run `npm run e2e -- --only budget` and `-- --only gate` before you hand back and give their figures
  before and after, and the load's (`tools/measure-load.cjs`).
- **Look after every change**, from the street, from the yard behind and from a gull's height, on Balanced and
  on Smooth (`performance`), and once on Ultra and once at night. Pictures before and after from the same eye,
  and every picture the review took of the thing you mended, retaken.
- What is a record and what is a guess is said in the file beside the thing and in your report. Sources are read
  for what each thing is; no text, plan or picture is copied. No lettering, no words for the player, no real
  person's name, no firm, no brand.
- No download, no install, no new dependency. If a command is refused, stop that line of work and say so in the
  hand-back; do not work round it.

## Verify and hand back

Type check (it reads the tests), lint, your tests and the ones above, each alone with its count; a build;
pictures before and after, kept small in `docs/screenshots/roofs12/`. Commit and push after every checked step.
Report in `reports/agents/roofs12.md`: each part as done, changed or left and why, with the counts before and
after (stacks, broken roofs, buildings out); for each part where the bake will change, by how much, and what
stands near and how far; the figures of the budget, the gate and the load before and after; the tests run with
their counts; rows D381 to D385 in `reports/backlog.md` for anything the owner must decide (built as you
recommend, recorded as open); what you still see as a model; every `// handoff:`; and a paragraph for
`CLAUDE.md` at the foot of the report (the lead adds it).
