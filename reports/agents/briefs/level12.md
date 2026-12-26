# Brief: a terrace on level ground is its houses, after the twelfth review (agent level12)

Branch `agent/level12`, preview port 4375, decisions D391 to D395. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then the twelfth fresh-eyes review, `reports/reviews/fresh-eyes-2026-12-26-twelfth.md` (all of it; finding H-1,
section 7's cost table and section 9, "The one systematic change", are yours; its pictures are in
`docs/screenshots/review-12/`: `townstal_perch`, `estate_perch`, `upper_perch`, `sandquay_perch`; its counting
tools are in `tools/review12/`: `census.ts` builds the town and writes a row a building, `level.ts` asks the
game's own `planTerrace` what `level` would cut), then `reports/agents/kingswear4.md` (where `level` was first
given, and what a level row's houses share), `reports/agents/storeys.md` (a row's storeys by its street, and how
taller roofs moved the files' flights), `reports/agents/blocks.md` (`rowPaint`: no two neighbours in one paint),
and, if they are there when you start, `reports/agents/walls12.md` (a second row of windows and a door for
houses that had none: the same houses as yours) and `reports/agents/roofs12.md` (a stack at both ends of a
ridge; Townstal's buildings of the 1970s taken out). The paragraphs of `CLAUDE.md` that begin "A long outline on
a hill is drawn as several houses", "Kingswear's long outlines are houses on the level", "A house on a hillside
stands on a shelf cut for it", "A house's storeys are counted from its street", "A building's look is seeded by
its number", "A listed house is one line in a table" (a `row`'s `level`), "The old streets' plain flat blocks
are ranges", "Fixed scenery changed? Bake", "A cell has two levels", "After a bake, run `npm test` again", "The
street's solid things must not depend on the preset", "A town-wide mesh is drawn in tiles" and "A shader that
does not compile fails silently" are the rules you work inside.

- Your ground: the terrace rule (`src/render/fabric/terrace.ts`) and where the town's builder asks it
  (`terraceOf` in `src/render/dart.ts`: the options given to `planTerrace`, and what a house of a terrace is
  built with), what a plain house is on the low preset (see "The low preset" below), tests of your own in
  `tests/fabric/` and `tests/gull/`, `tools/review12/`, `tools/houses/` and `tools/fronts/` for counts and
  pictures, `docs/screenshots/level12/`.
- Not yours: a wall's windows, doors and walling (`wallPlan.ts`, `streetFit.ts`, `sideWalls.ts`, the wall's
  shader in `facade.ts`: agent `walls12`); the roof's shape and the stacks' rule (`hipRidge`, `roofs.ts`,
  `roofscape.ts`, `LATER_AT`: agent `roofs12`); night windows, shelves' faces and the near pieces (agent
  `finish12`); `TOWN_BLOCKS` and the listed table but for a line you are told to add; every shop's trade; the
  game's logic; the people's and the dressing's plans; the roads; the ground.
- **Buildings 3083 and 3082 keep their shape and their flat roofs** (decision D96: File 1's nest).

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) The review's largest finding by count: **a terrace on level ground is drawn as one long house**.
268 outlines, 6,050 m of them, would be 1,119 houses: one roof, one stack, often no door, where a street of
family houses stood. The rule that cuts a terrace into houses asks for a fall of 1.8 m along it (`MIN_FALL_M`),
except at Kingswear, which is given `level`. The review's count by place:

| Where | Outlines | Length | Houses made |
| --- | --- | --- | --- |
| Townstal and the hill, e < −1000 | 177 | 4,194 m | 773 |
| Upper Dartmouth, −1000 to −720 | 26 | 534 m | 99 |
| Everywhere nearer | 65 | 1,322 m | 247 |

## What to do, in this order (surest first; a commit for each)

**Everything here is solid and you bake nothing**: the lead bakes when you hand back. For each part say in the
commit's message and in your report where the bake will change (by 20 m square), by how much the highest point
rises or falls, and what stands near (a file's perch, a guard, a sight line, a road, a mooring, the jets' line).
The files' own points are in your scratch directory (`points.json`: 430 keyed points of every file;
`probe_points.ts.txt` is the probe that made it, to be run again as a temporary `tests/gull/_probe*.test.ts` and
deleted).

1. **Townstal and the hill (e < −1000): give `level`.** No file plays there. Run `tools/review12/level.ts`
   first and keep its list (which outlines, how many houses each). Then:
   - Look at the 24 flat-topped outlines among the 268 before you cut one: a block of flats, a school, a works
     or a garage court stays whole. Say which you kept whole and why (the record, `docs/1967/layout.md`, the
     outline's shape and place); if `roofs12` has taken Townstal's buildings of the 1970s out, they are gone
     already.
   - A level row's houses share one datum and one storey line (Kingswear's rule: `House.datum`); each takes its
     own paint by `rowPaint`, its own door and, by the roofs' rule, its own stack. Semi-detached pairs and rows
     of four are what Townstal's estates of the 1930s to the 1950s are: check the house widths the rule gives
     against that (a house 4 to 7 m wide; a pair is two houses, not one of 12 m), and say what you chose.
   - **Nothing hung on a wall may float** (`WALL_ANCHORS`, the anchor margin): `level` at Kingswear came with
     `anchorMargin: 3`. Say what you gave Townstal and what hangs within reach of a cut wall.
   - **The shelves**: `cutBehindHouses` cuts for a whole outline's eaves, and the terrace rule reads the ground
     as the roads left it, so that a shelf makes or unmakes no terrace. Keep that: no shelf may move because an
     outline is now houses (`tests/fabric/hillCut.test.ts`; the ground is solid). If one must, stop and say so.
2. **Upper Dartmouth (−1000 ≤ e < −720): the same, 26 outlines.** No file's own ground, but the tank's long
   round and the jets pass nearer: list every file's point within 25 m of a roof that changes.
3. **Everywhere nearer (65 outlines, 247 houses): one outline at a time, and only where it is safe.** Files 1,
   2, 3 and 4 play among these. Cut an outline only if no file's point is within 25 m of it and no line a file
   looks along passes over it (File 3: St Saviour's tower to the Boat Float, the bank's flat to the tower; File
   4: the wing's roof to S-197's berth; File 1: the Custom Houses' fronts; File 2: the parade); list the ones
   you left for that reason, each with the point and the distance, so that the lead can decide them with the
   flights in hand. A listed line and a landmark are never cut by this (their entries say what they are); an
   outline in `TOWN_BLOCKS` or `KINGSWEAR_HOUSES` is already its parts.
4. **Say what is left**: the outlines `level` still does not cut and why (`planTerrace`'s own reasons, counted),
   and what a stranger still sees at Townstal from `townstal_perch` and `estate_perch` after your work.

Do not begin the review's H-2 (yards, walls and gardens behind Dartmouth's houses): it is a later sitting's. Do
not build the five flat blocks of H-6 (k 2418, 2907, 2892, 2888, 2436 with 2502).

## The low preset

**The low preset ("Smooth", `performance`) has almost no room before the title**: about 7,690,000 vertices of a
7,730,000 cap and 55 programs of 56 (`gate` suite, `TITLE_CAPS` in `tests/e2e/gate.e2e.cjs`; `walls12` and
`finish12` may have used a few thousand more by the time you start: measure first), and the review reckons 851
more houses at 0.3 to 0.5 million vertices. The owner's default stands: **Townstal's houses are built plain on
Smooth so that they fit**, and no cap is raised by you.

- **What is solid is the same on every preset** (the bake is taken at full detail and every player collides
  with it): a roof's shape and height, a stack's shaft, a porch or a bay if the rule gives one. On Smooth these
  are drawn, plainly: a stack is a shaft and a cap.
- **What is drawing only may be left out on Smooth for a house of a level row beyond the old town**: pots,
  aerials, gutters and downpipes, party-wall copings, the near pieces of doors and windows, anything of
  `nearPlan`. Where the houses of a level row share a ridge and an eaves, their roof may be drawn there as one
  roof (the same shape as the bake's) with each house's paint, door and windows on the wall below it: that is
  the cheapest honest form, and the first to try.
- **Measure before you design**: the title's vertices on Smooth before your work, after part 1 at full detail,
  and after part 1 plain; then decide. If part 1 does not fit even plain, cut as many outlines as fit, nearest
  the river first (they are seen soonest), give the measured figure a house, and say how many vertices the rest
  would want: the lead decides the cap with the owner. Balanced and Ultra take every house at full detail; say
  what that does to the `budget` suite's views and its caps (read `docs/perf/budget-after.md` first), and to
  the load's time.
- Add no material and no program.

## Rules for every commit

- **No building is renumbered, and none becomes or stops being a shop.** `tests/fabric/housesSame.test.ts` (say
  which of its figures moved and why), `tests/fabric/facadeAudit.test.ts` (pairs out of line: a level row's
  houses share a datum and count as in line), `terrace.test.ts`, `streets67.test.ts`, `sideWalls.test.ts`,
  `hillCut.test.ts`, `keepStoreys.test.ts`, `trades67.test.ts`, `tests/gull/listed.test.ts`, `kingswear4.test.ts`,
  `kingswear5.test.ts`, `blocks.test.ts`, `solids.test.ts`, `townsfolk.test.ts`, `streams.test.ts`,
  `peopleTown.test.ts`, `sandquay67.test.ts`, `tankPatrol.test.ts`, `jets.test.ts`, `helicopters.test.ts`, each
  alone.
- **The people's, the dressing's and the trees' plans read the data as it was**: a cut outline moves no person,
  no bench, no parked car and no tree (`tests/gull/townsfolk.test.ts`, `solids.test.ts`: the `cars` list must
  not change; `tests/green/`).
- **A new or changed solid is tested where it stands** (a test of your own, `tests/fabric/level12.test.ts`):
  every house of a level row stands inside its parent's outline and carries its parent's number; no roof you
  changed is higher than you say; no stack stands over 26 m (the mast ceiling the jets lean on); the count of
  outlines cut and houses made, by place, is pinned; the outlines you kept whole are named.
- **The scripted flights read the baked roofs, and the lead flies them after the bake.** Help them: list every
  file's point within 25 m of a roof or stack you changed, with the distance and the rise.
- **Look after every change**, from the street, from the yard behind and from a gull's height, on Balanced and
  on Smooth, and once on Ultra and once at night. Pictures before and after from the same eye, and every
  picture the review took of the thing you mended, retaken (`tools/review12/places.cjs` has each place's eyes).
- What is a record and what is a guess is said in the file beside the thing and in your report. Sources are read
  for what each thing is; no text, plan or picture is copied. No lettering, no words for the player, no real
  person's name, no firm, no brand.
- No download, no install, no new dependency. If a command is refused, stop that line of work and say so in the
  hand-back; do not work round it.

## Verify and hand back

Type check (it reads the tests), lint, your tests and the ones above, each alone with its count; a build;
pictures before and after, kept small in `docs/screenshots/level12/`. Commit and push after every checked step.
Report in `reports/agents/level12.md`: each part as done, changed or left and why, with the counts before and
after (outlines cut, houses made, kept whole) by place; for each part where the bake will change, by how much,
and what stands near and how far; the figures of the budget, the gate (the title's vertices on Smooth at each
step) and the load before and after; the tests run with their counts; rows D391 to D395 in `reports/backlog.md`
for anything the owner must decide (built as you recommend, recorded as open); what you still see as a model;
every `// handoff:`; and a paragraph for `CLAUDE.md` at the foot of the report (the lead adds it).
