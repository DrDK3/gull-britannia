# Brief: the blocks, sheds and stone that still read as a model (agent blocks)

Branch `agent/blocks`, preview port 4375, decisions D371 to D375. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then `docs/1967/buildings-record.md` (the record of June 1967), `docs/1967/ground7.md` (how four flat-topped
outlines on the South Embankment were redrawn as the ranges the old sheets hatch: the pattern for part 1), and the
last sections of the reports whose leftovers these are: `reports/agents/sides.md` ("For a later bake", "What still
reads as a model"), `reports/agents/bays.md` (its part 7 and "still reads as a model"), `reports/agents/fronts.md`
("Still reads as a model"), `reports/agents/houses2.md` ("What still reads as a model, and why"). The paragraphs of
`CLAUDE.md` that begin "A listed house is one line in a table", "Kingswear's seven wide houses are drawn as their
ranges" (the mechanism of `TOWN_BLOCKS`), "A blank side wall has its few openings by rule, and a flat roof its
own", "A bay on a house nobody listed is `HUNG_HOUSES`", "A landmark's colour says what it is made of", "Dartmouth
Castle, the Pannier Market and the Guildhall have their own files", "An ordinary old house takes its walling and
its storeys from its street", "Fixed scenery changed? Bake", "A building's look is seeded by its number", "A
town-wide mesh is drawn in tiles", "A matt surface takes no mirror of the sky" and "A shader that does not compile
fails silently" are the rules you work inside.

- Your ground: `TOWN_BLOCKS` in `src/render/layout67/plan.ts` and lines in `src/render/fabric/listed.ts` **for the
  buildings named below and no others**; the landmarks' own files for the sheds and the castle
  (`src/render/landmarks67/castle.ts`, `sheds.ts`, `src/render/sandquay67/`, `src/render/landmarks.ts` for a
  spec's `heights` and paint); a row's `paints` for part 5; tests of your own in `tests/gull/` and
  `tests/fabric/`; `tools/fronts/` and `tools/houses/` for pictures; `docs/screenshots/blocks/`.
- Not yours: every shop's trade, board and goods (`trades67.ts`, `tradeFronts.ts`, `shops.ts`, `goods.ts`: agent
  `trades2` is at work there); the game's logic; the people's and the dressing's plans; the roads. The wall's and
  the roof's shaders (`src/render/fabric/facade.ts`, `roofs.ts`) and the ground's (`src/render/ground67/paint.ts`,
  `src/render/green/ground.ts`) are yours only for parts 4, 6 and 7 as named there, by the smallest change.
- **Not yours at all: buildings 3083 and 3082 (the long blocks behind the South Embankment at Fairfax Place).**
  File 1's nest is on 3083's flat roof at (−297, 303) and the game's first picture is taken low behind it, over
  3082 (decision D96 stands). Change neither's shape, height or roof.

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) Nine sittings have worked through the record: later buildings out, storeys and walling by street,
landmarks' stuffs and mouldings, trades, side walls, bays and outworks. Each sitting ended with a short list of
what it still saw as a model and could not reach. This sitting is those lists, worst first.

## What to do, in this order (surest first; a commit for each)

Parts 1 and 2 are solid: each changes what the bake reads. **You bake nothing**: the lead bakes when you hand
back. For each, say in the commit's message and in your report where the bake will change cells (by 20 m square),
by how much the highest point rises, and what stands near (a file's perch, a guard, a road, a mooring).

1. **Pitched roofs for the big blocks the data has flat.** Four outlines of today's data stand in old streets as
   flat-topped slabs: k 3077 (23 by 16 m at about (−326, 228), top 9.6 m), k 2646 (24 by 25 m at (−497, 516), base
   4.7, top 18.7 m), k 2644 (38 by 23 m at (−494, 497), top 11.2 m) and k 2478 (40 by 26 m at (−593, 388), top
   8.4 m). First find out what each was in June 1967 from the record, `docs/1967/landmarks-audit.md`,
   `docs/1967/listed-index.md` and the other notes in `docs/1967/` (grep for the place, not the number): a block
   that is later than 1967 is `LATER_AT`'s or a recast's business and you say so and leave it; a block that stood
   is drawn as the ranges such a building had (`TOWN_BLOCKS`, `parts: true` on a line if it has one): pitched or
   hipped slate ranges with their own eaves, a valley or a lead flat between a double pile, the eaves no higher
   than the data's top unless the record gives storeys. Where nothing says what stood there, draw the plainest
   honest thing (ranges under slate to the street, a yard roof behind) and call it a guess (form and heights A).
   No building is renumbered and none becomes or stops being a shop. **The highest point of each may rise by a
   roof's pitch and no more; say the figure.** 3077 has File 1's and File 6's points within 25 m: list them with
   their distances and keep your ridge out of any line a file looks along (`tests/gull/camera.test.ts`,
   `photographs.test.ts`, `m1pilot`, `m6pilot`).
2. **Noss's sunk shed** (the data gives its eaves 1.74 m *below* its ground of 2.6 m: `reports/agents/bays.md`).
   Give it its own eaves and top as a spec's `heights` (the mechanism Tudor House uses), from its plan and its
   neighbours' heights; then its doors and lights are a line in `SHEDS`. Solid: a bake. Nothing of it may stand
   in the yard's working ground (`tests/gull/nossPlant.test.ts`) or change a crane.
3. **Dartmouth Castle's round tower**: its stone reads as thin upright streaks, because the wall's courses are
   mapped along a curve wrongly. Make the courses run level round the drum (the mapping, not a new material),
   and look at the square tower and the stair turret beside it for the same fault. Drawing only. File 6's and
   File 8's perches and rooms are here: nothing solid moves, nothing over a doorway a gull walks through.
4. **The sheds that are still a flat colour**: k 2882 and k 2883 at Sandquay ((−386, 1262) and (−406, 1298): two
   big mint-green industrial sheds) and the plain flat-roofed blocks at the College and at Sandquay that
   `bays` names. First say what each was in 1967 (`docs/1967/sandquay.md` or its like; decision D48 says the
   yard is at work). A shed of the yard is tarred or cream-painted sheeting or brick with a sheeted roof, with
   doors, lights and gutters by a line in `SHEDS`; a College block has parapet, coping, rainwater goods and its
   windows' bars. Drawing only unless a height is plainly wrong (then it joins part 2's bake and you say so).
   File 4 plays through Sandquay: nothing new south of s 77 or nearer the road than c 8 in the yard.
5. **The upper hill's long pale rows**: terraces of ten or more houses in one paint (`sides` names them; look
   along Above Town, Crowthers Hill, Clarence Hill and Victoria Road's upper end from a gull's height). A row's
   houses take paints in turn (`paints` on a row's line; the terrace rule's own choice elsewhere). Give the long
   rows the mix their streets had by the record's words, no two neighbours alike, nothing bright. Drawing only:
   prove no height and no outline moved (`tests/fabric/housesSame.test.ts`).
6. **The plain grey facets in the valleys of the timbered landmarks' roofs** in Fairfax Place and Duke Street
   (`sides`): a valley's facet takes the roof's slate, not a flat grey. Drawing only.
7. **The moss on paved yards** (`s_mayors`, `t_garages` in the houses' views; a pale yard at about (−354, 580)):
   hard-edged green blotches that read as camouflage. It is in the ground's shader: soften the edge and thin
   the cover so that it reads as damp in the joints and the shaded corners, on all three presets. And the lawn
   that meets a back wall with a hard line: a narrow worn or paved margin at the wall's foot. Smallest change,
   drawing only, and look at Royal Avenue Gardens, the College's grounds and Coronation Park afterwards, since
   they share the shader.
8. If time is left: what you yourself see as the next worst building when you fly both banks at a gull's height
   on Smooth, said first in your report before you build it.

## Rules for every commit

- **No building is renumbered, none becomes or stops being a shop, and no height changes but in parts 1 and 2**
  (and part 4 only as said). `tests/fabric/housesSame.test.ts` (say which of its figures moved and why),
  `tests/fabric/facadeAudit.test.ts`, `tests/fabric/streets67.test.ts`, `tests/gull/listed.test.ts`,
  `tests/fabric/sideWalls.test.ts`, `tests/fabric/trades67.test.ts`, `tests/gull/townsfolk.test.ts`,
  `tests/gull/streams.test.ts`, `tests/gull/solids.test.ts`, `tests/gull/landmarks67.test.ts`,
  `tests/gull/oldtown.test.ts`, `tests/gull/bays.test.ts`, `tests/gull/tankPatrol.test.ts`.
- **A new or taller solid is tested where it stands** (a test of your own, `tests/gull/blocks.test.ts`): each
  redrawn block keeps inside its own outline, no part's eaves is under the ground, the ridge is no higher than
  you say, nobody of the crowd stands in it on either preset, and the tank's sweep clears it.
- **The low preset has almost no room before the title**: about 7.68 M vertices of a 7.73 M cap and 55 programs
  of 56 (`gate` suite), and the landmarks are within 100 triangles of their cap of 55,000
  (`tests/gull/landmarks67.test.ts`). Add no material and no program; what you add near the camera goes in the
  near level; a piece that needs triangles in the landmarks' mesh saves them elsewhere first. Read
  `docs/perf/budget-after.md` before you think of raising a cap, and raise none without saying what it buys.
  Run `npm run e2e -- --only budget` and `-- --only gate` before you hand back and give their figures before and
  after.
- **Look after every change**, from the street and from a gull's height, on Balanced and on Smooth
  (`performance`), and once on Ultra and once at night. Pictures before and after from the same eye.
- What is a record and what is a guess is said in the file beside the thing and in your report. Sources are read
  for what each thing is; no text, plan or picture is copied. No lettering but a shed's painted number, no words
  for the player, no real person's name, no firm, no brand.
- No download, no install, no new dependency. If a command is refused, stop that line of work and say so in the
  hand-back; do not work round it.

## Verify and hand back

Type check (it reads the tests), lint, your tests and the ones above, each alone with its count; a build;
pictures before and after, kept small in `docs/screenshots/blocks/`. Commit and push after every checked step.
Report in `reports/agents/blocks.md`: each part as done, changed or left and why; for each solid part where the
bake will change, by how much, and what stands near and how far; what each block was in 1967 and how sure; the
figures of the budget and the gate before and after; the tests run with their counts; rows D371 to D375 in
`reports/backlog.md` for anything the owner must decide (built as you recommend, recorded as open); what you
still see as a model; every `// handoff:`; and a paragraph for `CLAUDE.md` at the foot of the report (the lead
adds it).
