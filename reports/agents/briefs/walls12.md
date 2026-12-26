# Brief: walls, windows and doors after the twelfth review (agent walls12)

Branch `agent/walls12`, preview port 4383, decisions D376 to D380. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then the twelfth fresh-eyes review, `reports/reviews/fresh-eyes-2026-12-26-twelfth.md` (all of it: its census,
its place-by-place table and findings H-1 to H-17; its pictures are in `docs/screenshots/review-12/` and its
counting tools in `tools/review12/`), then `docs/1967/buildings-record.md` and `docs/1967/fabric.md`, and the
reports of the sittings whose mechanisms you will use: `reports/agents/houses.md` (the wall's plan: depth in
every opening), `reports/agents/storeys.md` (a house's storeys from its street), `reports/agents/sides.md` (a
blank side wall's openings by rule; doors on Smooth), `reports/agents/fronts.md` and `reports/agents/bays.md`
(the near level; how they kept under the caps). The paragraphs of `CLAUDE.md` that begin "A house's storeys are
counted from its street", "A listed house is one line in a table", "An ordinary old house takes its walling and
its storeys from its street", "A blank side wall has its few openings by rule", "A shop is a shop by rule",
"A long outline on a hill is drawn as several houses", "Kingswear's long outlines are houses on the level",
"A house at the tide stands on a river wall", "A building's look is seeded by its number", "A matt surface takes
no mirror of the sky" and "A shader that does not compile fails silently" are the rules you work inside.

- Your ground: the wall's plan and its rules (`src/render/fabric/wallPlan.ts`, `streetFit.ts`, `sideWalls.ts`,
  `rows.ts`, `facade.ts` for the wall's shader and the choice of a wall's stuff), the builder's wall part in
  `src/render/dart.ts` by the smallest change, lines and helpers in `src/render/fabric/listed.ts` **for the
  buildings named below**, the inns (`INN_BOARDS` in `src/render/landmarks67/oldtownPlan.ts` and what hangs
  them), tests of your own in `tests/fabric/` and `tests/gull/`, `tools/fronts/`, `tools/houses/` and
  `tools/review12/` for pictures and counts, `docs/screenshots/walls12/`.
- Not yours: anything solid. **This sitting is drawing only and nothing is baked**: no eaves, top, base, roof,
  stack, bay, dormer, porch or outline changes, and no building is renumbered, added or taken out. Not yours:
  the roofs and stacks (`src/render/fabric/roofs.ts`, `roofscape.ts`, the roof part of `dart.ts`, `hipRidge`),
  `BUILDINGS_1967` and `LATER_AT` (agent `roofs12` is at work there, on findings H-5, H-7, H-9 and H-11);
  `TOWN_BLOCKS`, the sheds, the castle, the ground's shader and the long rows' `paints` (agent `blocks`); every
  shop's trade, board and goods; the game's logic; the people's and the dressing's plans; the roads.
- **Buildings 3083 and 3082 keep their shape, height and flat roofs** (decision D96: File 1's nest is on 3083's
  roof at (−297, 303) and the game's first picture is taken low behind it). Part 1 is their walls and nothing
  else of them.

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) Eleven sittings have worked through the town's record. A stranger then looked at the buildings
alone and ranked what still gives the model away. This sitting is the review's findings that are walls, windows
and doors: none needs a bake, so each can be live the day it is proved.

## What to do, in this order (surest first; a commit for each)

1. **H-3, the slab on the waterfront.** k 3083 at (−320, 300) is 48 by 7 m and 13.3 m high; its river end (7.4 m
   wide) and one long side are bare rubble with three small openings, in the middle of the finest row on the
   river (`look_slab`, `first_boat`, `sembank_perch`). Coat the river end as its front is coated, with sashes in
   rows and a string at each floor, and give the long side the windows a building of four storeys has; then
   k 3082's front beside it at (−320, 291), which is flat with a plank for a door. What 3083 was in 1967 nobody
   has said (the record's R-28 is its neighbour): build the plainest honest thing, a rendered warehouse or
   store turned to rooms, call it a guess in the file and in your report, and record the question (D376). Walls
   only. Look at it from the water, from the Embankment and from File 1's nest and first picture
   (`tests/gull/photographs.test.ts`, `camera.test.ts`).
2. **H-17, brick window heads over nothing**: Sarah Roope's Almshouses, k 3504 at (61, 5) in Kingswear, show
   five red strips on bare wall on the upper road's side, two cut off by the road (`look_hip_f`). `brickHeads`
   (`src/render/fabric/listed.ts`) lays a head at every bay of every storey without asking whether the wall drew
   a window there, or where the road is. Make it ask the wall's own plan; look at the other line that uses it.
3. **H-14, slate from ridge to pavement**: k 2911 (−394, 301), k 3278 and k 3279 (−302, −70 and −63) and the end
   of Clarence Hill's first terrace are hung with slate to the ground (`smith_foot`, `newcomen_perch`). Our own
   note hangs slate on upper floors (`docs/1967/fabric.md`). By rule: a wall wholly of hung slate is slate above
   its ground floor and render or rubble below, with the line at the first floor. A listed line whose entry
   says slate-hung to the ground keeps it: say which.
4. **H-4, two-storey houses with one row of windows.** 202 houses stand 4 m or more from floor to eaves and are
   drawn with one row, because a second row wants about 5.1 m at the default storey of 2.8 m (`rowsUnder`,
   `src/render/fabric/streetFit.ts`); the windows then sit at the grass under three metres of blank wall
   (`c_council_b`, `c_number_b`). For a house with no street's rule and no listed line, let the storey go down
   to 2.4 m where that makes two rows, and use the data's own count of floors where it has one (38 houses).
   No height changes: the windows move, the eaves do not. A house in a row keeps in line with its neighbours
   (`tests/fabric/facadeAudit.test.ts` counts the pairs out of line: do not lose one), a shop's floor is as it
   was, and anything hung on a wall by its storeys (an inn's board, a sign: `boardFoot`, `WALL_ANCHORS`) still
   sits in a blank band: look at each one your rule touches. Say how many of the 202 now have two rows and why
   the rest do not (`tools/review12/census.ts` counts them).
5. **H-8, houses with no way in.** 1,091 of 2,012 buildings of 40 m² and over have no door on any wall, and 133
   of the 1,057 with a wall on a street have none on it (23 of them listed). A house without a door gets one, on
   the wall nearest a road or a path, where the ground allows a threshold (not into a bank, not over water, not
   onto a railway, not through a neighbour: `wallInTide`, the terrace rule's own doors and the side walls' rule
   show how each is asked). The street wall first: the 133. A door is the wall's own (painted in its plan, with
   the depth `houses` gave an opening, and on Smooth as `sides` drew doors there); it adds no mesh of its own
   far off. Kingswear's terrace of four storeys, k 3646 (255 to 312, 199 to 252), has four front doors for
   thirteen houses; Warfleet's k 3595 and k 3600 have none on their road. Count before and after with the
   census; a listed line is given its door only where its entry does not say otherwise.
6. **H-10, an inn is a house with a board.** The Market Inn, k 2719 (−459, 402), and the Ship in Dock, k 3139
   (−303, 710), have no door; the Seale Arms, k 2569 (−543, 380), has three house doors in a row
   (`c_street_a`, `c_inn_b`). One front for an inn, for the eight on `INN_BOARDS`: a wide door with a step and
   a lamp over it, two broad windows with their lower panes frosted, and no second or third house door on that
   front. The Steam Packet at Kingswear has such a front already (O-84): use what drew it. Drawing only, in the
   near level where it is near work; no lettering beyond the board each has, no brewery, no brand.
7. If time is left: the review's place-by-place table has single houses that are walls only and yours: the white
   corner house k 2898 (−398, 401), "one coat, one roof, one window eleven times"; the run of ten all white on
   Above Town (`look_crowther`: only if agent `blocks` has not taken it, and it has the long rows); k 2980 and
   k 2978 on the Quay, where the data counts three floors and two are drawn (File 3 plays over the Quay: a
   window row is drawing, an eaves is not yours). Say first in your report which you took.

## Rules for every commit

- **Nothing solid moves, and every commit's message ends "bake: none".** Prove it:
  `tests/fabric/housesSame.test.ts` (say which of its figures moved and why), `tests/gull/solids.test.ts`.
  Also, each alone: `tests/fabric/facadeAudit.test.ts`, `streets67.test.ts`, `sideWalls.test.ts`,
  `streetFit.test.ts`, `terrace.test.ts`, `trades67.test.ts`, `shops.test.ts`, `tests/gull/listed.test.ts`,
  `signsFit.test.ts`, `nearThings.test.ts`, `bays.test.ts`, `fronts.test.ts`, `landmarks67.test.ts`,
  `oldtown.test.ts`, `kingswear4.test.ts`, `finish.test.ts`.
- **No building is renumbered and none becomes or stops being a shop.** The dressing's and the people's plans
  read the data as it was and have their own copy of the shop rule: a door or a window you add must not move a
  bench, a bin, a sign or a person (`tests/gull/townsfolk.test.ts`, `streams.test.ts`).
- **The low preset has almost no room before the title**: 7,684,814 vertices of a 7,730,000 cap and 55 programs
  of 56 (`gate` suite), and the landmarks are within 100 triangles of their cap of 55,000
  (`tests/gull/landmarks67.test.ts`). Add no material and no program. Of the 45,000 vertices free you may use
  10,000 (agent `roofs12` needs the rest); what you add near the camera goes in the near level; a piece that
  needs triangles in the landmarks' mesh saves them elsewhere first. Raise no cap. Run
  `npm run e2e -- --only budget` and `-- --only gate` before you hand back and give their figures before and
  after, and the load's (`tools/measure-load.cjs`).
- **Look after every change**, from the street and from a gull's height, on Balanced and on Smooth
  (`performance`), and once on Ultra and once at night (a new window is lit like its neighbours). Pictures
  before and after from the same eye, and every picture the review took of the thing you mended, retaken.
- What is a record and what is a guess is said in the file beside the thing and in your report. Sources are read
  for what each thing is; no text, plan or picture is copied. No words for the player, no real person's name, no
  firm, no brand.
- No download, no install, no new dependency. If a command is refused, stop that line of work and say so in the
  hand-back; do not work round it.

## Verify and hand back

Type check (it reads the tests), lint, your tests and the ones above, each alone with its count; a build;
pictures before and after, kept small in `docs/screenshots/walls12/`. Commit and push after every checked step.
Report in `reports/agents/walls12.md`: each part as done, changed or left and why, with the census's figures
before and after (doors, rows of windows); the proof that nothing solid moved; the figures of the budget, the
gate and the load before and after; the tests run with their counts; rows D376 to D380 in `reports/backlog.md`
for anything the owner must decide (built as you recommend, recorded as open); what you still see as a model;
every `// handoff:`; and a paragraph for `CLAUDE.md` at the foot of the report (the lead adds it).
