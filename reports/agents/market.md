# Agent market: the Pannier Market on market day, and the George & Dragon (backlog O-65, O-66)

Branch `agent/market`. The owner, 15 December 2026: "Please make the market in Dartmouth historically accurate and
accessible / Please add the George & Dragon pub". Research: `docs/1967/market.md` (every fact marked V, E or A).
Pictures: `docs/screenshots/market/` (960×540; `balanced_` is the default preset on a software renderer, `high_` is
`?quality=high`; `_before` is main, `_after` this branch with the trial bake).

**A bake is needed** on hand-back: the market (cells and the new `market` list) and the George & Dragon's new eaves
and roof (it was drawn as a bungalow; now two storeys). The trial bake below was taken before the inn's change, so the
lead's bake will also change the cells under building 2890 at (-393.5, 536.8). Nothing of File 3's sight lines (St
Saviour's tower to the Boat Float, the bank's flat to the tower) passes over Mayor's Avenue, 150 m north of the float;
the tank's round passes on the avenue's road, which no height of a house touches.

## My first list, from the "before" pictures, and what became of it

1. *The market was a closed block: the grid had it solid from the gate to the Court House; no way in.* Done: both
   carriageways, the south arcades either side of the gate, three bays of the north arcade and the covered way to
   Market Street are open, roofs with air under them (`high_market_yard_after`, `high_market_arcade_after`, `market_stalls_after`).
2. *The south range was two shops of the town's rule (a hardware shop, a café) with today's names.* Done: the list
   entry says the outer walls are blind panels; the south range is the market's own again (owner decision D82 below).
3. *No market: an empty yard.* Done: five stalls with striped awnings, the garrison's inspection table and notice, a
   weighing machine, thirteen people (`market_stalls_after`, `market_air_n_after`).
4. *The Court House a box.* Done: open arcade of round arches on square columns, the band, the east steps and landing,
   deep eaves on brackets, bargeboards, the board of 1839.
5. *The George & Dragon not there.* Done: building 2890 named, its board, its painted sign, the garrison's notice,
   two storeys (`gd_road_before`/`_after`, `gd_near_after`).

## What was built, and where

**The plan** (`src/gull/game/market.ts`, DOM-free): the market's frame (`marketAt`, `marketUV`), its figures
(`MARKET_PLAN`), the four hipped ranges (`RANGES`), the open parts (`OPEN_PARTS`), the south gate, the stalls and the
weigher, `marketSolids(ground)` (roofs as steps 0.4 m wide, tie-beams, walls over the openings, lintels, granite
posts as posts, the early stalls' counters, the gate's piers and attic, the Court House's columns, storey, blocked
bays, roof, stack and steps, the stalls, awnings and poles, the weigher), `marketList(ground)` (the bake's scenery list
`market`, tag `roof`), `marketPerches`, `marketFolk`, `inMarketYard` and `MARKET_LINE`.

**The drawing** (`src/render/landmarks67/market.ts`): the closed ranges (walls, blind panels, the blocked arcades with
lock-ups, the west range's blocked carriageway under its gable, the stacks with paired diagonal brick shafts, hipped
slate roofs) in the baked `landmarks67` mesh; every open part, the Court House and market day in a new mesh `market`,
which the bake leaves out by name (`SKIP`, `src/gull/view/heightCapture.ts`). The south range's pieces of the data
(2680, 2683, 2730, 2753 of today's list) are now landmarks (`MARKET_LANDMARKS`): no building is renumbered.

**Solid**: the closed ranges by being drawn (baked); the open parts by the plan's list. **Drawing only**: trusses'
struts, the butcher's rail and hooks, the folded gates, bargeboards and pendants, crates, valances, goods.

**People**: thirteen, a fixed plan appended last to the standing people after the batteries' crews
(`MARKET_FOLK_GROUP` 8,000,000; `createRng(seed + 1967)`), the same on both presets; they answer a gull as the street
does. Nobody of the street stands in a gateway or a stall (`tests/gull/market.test.ts`). No bench moved.

**Perches** (free flight): the greengrocer's awning, the Court House's landing, the gate's ridge. No lamp: none
stands in the yard in the sources read.

**Words** (every new player-facing line):
- Mother, free flight, the first time the gull stands in the yard (103 characters): "The Pannier Market. Market day.
  The garrison weighs every cabbage. Do not get onto the scales, Scrumpy."
- Perch names: "Market stall awning", "Court House steps", "Market gate".
- The inspection notice: "ИНСПЕКЦИЯ ПРОДУКТОВ / INSPECTION OF PRODUCE / ALL PRODUCE TO BE PRESENTED · GULLS ARE NOT
  PRODUCE" (Russian 1.25, English 1.0).
- The Court House's board: "NOTICE / NO MULES TO BE LEFT ON ANY PUBLIC / HIGHWAY, MARKET PLACE OR SLIP / BY ORDER ·
  1839".
- The George & Dragon: its board "GEORGE & DRAGON"; the notice by its door "КОМЕНДАТУРА / THE KOMMANDATURA DOES NOT /
  RECOGNISE DRAGONS. / SAINTS TO REGISTER AT ROOM 4." (Russian 1.0, English 0.62).

**The George & Dragon** (`src/render/landmarks67/george.ts`; a line of `INN_BOARDS`; `notAShop`; a line of
`LISTED_HOUSES` for its storeys): two storeys over the avenue (datum 2.85, eaves 9.0, top 11.6: E, the data's height
is the default 6.9 m and drawn from it the inn read as a bungalow), painted front, dark joinery; the board between the
two rows of windows (`boardFoot`); a hanging sign on a wrought-iron bracket at the first floor (St George on a white
horse, the red cross on his shield, a green dragon with red wings, sky blue, a gilt frame; no brewery, no mark).

**No food item** at the stalls: it would want a new carried item and its own tests; the street's people already feed
the gull.

## Handoffs (changes outside my files, each marked)

- `src/gull/view/heightCapture.ts`: `'market'` in `SKIP`; `marketList(input.ground)` in `sceneryLists`.
- `src/render/population.ts`: the market's people after the batteries' crews.
- `src/render/landmarks67/index.ts`: the `market` mesh; the George & Dragon's sign and notice.
- `src/render/landmarks67/oldtownPlan.ts`: the inn's line in `INN_BOARDS`.
- `src/render/dressing/civic.ts`: the inn in `PUBLIC_HOUSES`.
- `src/render/fabric/listed.ts`: the inn's line (k 2890).
- `src/gull/game/free.ts`: Mother's line and the three perches.
- `src/gull/game/photographs.ts`: File 5's reveal print ("The Pannier Market. The room above it.") now looks at the
  Court House's upper storey; its old subject sat on the east range's roof, which is now pitched, and the print fell
  back to looking straight down.
- Tests: `facadeAudit.test.ts` (shops ≥ 150, was > 150: the south range's two shops), `landmarks67.test.ts` (seven
  meshes, was six), `oldtown.test.ts` (an unnamed inn outside the shop streets is no shop), `permits`, `lookouts`,
  `folkBand` (the people after them include the market's).

## Verification

Each to a log, judged by its exit code.

- `npm run typecheck`: 0. `npm run lint`: 0. `npm run build`: 0.
- `npm test` with the trial bake in place: 1704 passed, 5 failed (the people's-order tests of the permits, the
  lookouts and the band, which count who stands after them; the walk test, which the tests' town flooded at its water
  level; File 5's reveal print). All five fixed and run again with the bake: 26 and 2 passed.
- `npm test` without the bake (as `main`'s grids stand, which CI runs): 1706 passed, 1 skipped (the walk test, which
  needs the bake), 2 failed: `keptcolour` timed out under load (60 s) and passed alone; File 5's print, fixed to hold
  on either grid (passed with and without the bake).
- `tests/gull/market.test.ts`: 7 tests; 6 run on today's grids, all 7 with the bake.
- Triangles of the 1967 landmarks on the real ground: main 31,494, branch 31,478 (the market's drawing cut to its old
  cost); the capped test (flat ground, the train): 42,680 of 43,000.

**Trial bake** (build, `bake:collision`, `bake:diff`, build; `public/geo` put back afterwards, nothing committed).
Taken before the George & Dragon's storeys, which add cells round (-393.5, 536.8):

| grid | cells changed | squares of 20 m |
|---|---|---|
| collision-town (0.5 m) | 5,099 | (-520, 400) 1,039; (-500, 400) 983; (-500, 420) 671; (-520, 380) 618; (-480, 400) 604; (-500, 380) 597; (-480, 380) 357; (-520, 420) 133; (-480, 420) 97 |
| collision-harbour (2 m) | 369 | the same nine squares |
| north, college, kingswear, castle, range, hill, creek | 0 | |
| `collision.json` lists | `market` new | no other list changed (cars, people's benches, moorings as they were) |

Every changed square is the market's. Down by up to 9.8 m where the old block stood over the yard, the arcades and the
Court House; up by up to 4.8 m at the new stacks and the gate's gable.

**Budget** (`tools/budget.cjs`, main → branch, five views; the branch's run with the trial bake):

| view | balanced calls | balanced triangles | performance calls | performance triangles |
|---|---|---|---|---|
| s05_town_roofs_oblique | 941 → 943 | 8.41 M → 8.48 M | 425 → 427 | 3.45 M → 3.49 M |
| s01_embankment_street | 1108 → 1106 | 7.34 M → 7.36 M | 559 → 559 | 3.49 M → 3.51 M |
| s02_boat_float | 815 → 818 | 7.92 M → 7.99 M | 357 → 359 | 3.24 M → 3.28 M |
| m3_opening | 1054 → 1056 | 10.47 M → 10.54 M | 244 → 246 | 2.93 M → 2.98 M |
| m2_opening | 1438 → 1438 | 12.25 M → 12.30 M | 458 → 459 | 4.10 M → 4.13 M |
| m1_opening (performance) | | | 585 → 587 (cap 595) | 3.93 M → 3.97 M |

The two calls are the `market` mesh and its shadow; it cannot join `landmarks67` because the bake must leave it out
by name. `npm run e2e -- --only budget` (before the merge of main): 32 of 32 passed.

**Load to the title** (`tools/measure-load.cjs`, 3 runs, median; the shared machine was busy): default 16.6 s →
17.4 s; `?quality=high` 19.3 s → 19.8 s. The difference is within this machine's spread between runs.

**After merging `origin/main`** (patrol vessels, matt paint, medals, the bridge's faces): `npm run typecheck` 0,
`npm run lint` 0, `npm run build` 0, `npm test` 0 (200 files, 1,745 passed, 1 skipped: the walk test, which waits for
the bake). File 1's opening on the performance preset: 574 draw calls of the cap of 595 (main 572; the market adds
its mesh and the mesh's shadow).

## What is left

- The market's openings in 1967 beyond the list entry's "partly" and "totally blocked": which north bays were open,
  and whether the east and west arcades were. A photograph from before 1975 would settle it.
- The tests' town floods the yard and Victoria Road at its default water level (the walk test runs at low water);
  whether the game's own water does at high tide was not checked.
- The cost: the market and the inn add one draw call (the `market` mesh) and no triangles overall to the landmarks
  (31,494 → 31,478 on the real ground), but the budget tool counts the `landmarks67` group about 15 k triangles higher
  in its main pass; not explained.

## For the owner

- **D82, the south range's shops.** The brief said the south range keeps its shop doors; the list entry says its
  outer walls are blind panels, and its two shops by rule were today's businesses. Built: blind. *Recommended: keep.*
- **D83, the market's open parts.** Built: the south arcades, the north carriageway and three bays east of it, the
  covered way open; the east and west ranges closed with lock-ups. *Recommended: keep*; more can be opened as plan
  edits and a bake.
- **D84, the George & Dragon's height.** Two storeys is an estimate. *Recommended: keep* until a photograph says
  otherwise.

## The lead's pass (16 December)

- **Merged** on `lead/market` from `main` d86c698: no conflict. Read: the report, the changes to shared files
  (`free.ts`, `photographs.ts`, `population.ts`, `heightCapture.ts`, the tests' counts), the research note's account of
  the inn and of the 1839 board (the board's words are the game's own; no mayor is named), and every new line.
- **Baked** (build, `bake:collision`, `bake:diff`, build): `collision-town` 5,748 cells in twelve 20 m squares and
  `collision-harbour` 419 in the same twelve: the nine about the market and three under the inn ((-400, 520),
  (-400, 540), (-420, 520), up 2.6 to 3.0 m: its second storey). The scenery's list `market` is new; no other list
  changed.
- **The yard was water.** The agent's note that "the tests' town floods the yard" was true of the game too. The yard's
  baked ground is 1.15 to 1.79 m above datum and Victoria Road before the gate 1.34 to 1.61 m; free flight opens with
  the water at 1.18 m and rising to 1.38 m, File 6 plays at 1.77 m, File 5 at 2.12 m and File 4 at 2.26 m. The picture
  keeps that ground dry (the water mask: tidal water and 24 m of bank), but `World` took every cell under the water's
  level for water: 331 of 591 points of the yard a metre apart at free flight's high water, all of them in Files 4 and
  5. A gull that came down in the market paddled on the cobbles, and a thing dropped there floated. **Put right at the
  root**: `World` is given the picture's mask (`tidal`; `src/gull/game/tideMask.ts`), from `DartScene.maskDistance` in
  the game and from the same PNG in the tests' real town (`tests/gull/realtown.ts` reads it with node's zlib; the file
  is 8-bit grey with no colour chunk, so the canvas and the test read the same numbers). `waterAt` and `surfaceAt` are
  the only two places the world compares with the level, and both now ask `tideReaches`. The wind still takes the level
  over low ground, so no scripted flight changed. `tests/gull/tideMask.test.ts` (6): the margin is the picture's; Victoria
  Road, Market Street and every metre of the yard are ground at 2.12 and 2.26 m while the river, the fairway, Sandquay
  and the Range are water; a gull put down on the cobbles at 2.26 m stands, and one put down on the river floats. The
  market's walk test now runs at File 4's high water instead of at low water.
- **In the game itself** (the built site, free flight, then the water set to 2.26 m): `isWater` is false at three points
  of the yard and two of Victoria Road and true in the river; a gull put down at the yard's middle is on its feet
  (mode 0) 0.3 m over the cobbles (its centre). Picture: `docs/screenshots/market/lead_high_gull_on_cobbles_highwater.jpg`.
- **What else the rule changes**: with the mask, 1,581 of 146,171 samples of ground under 2.3 m in the play area (4 m
  apart) are inland of the margin and so no longer water at high tide: the valley floor behind Noss (about 700), Victoria
  Road's west end and the market (about 630), the head of Waterhead Creek (about 100), a cove east of the castle (about
  80). None was drawn as water before. The Boat Float of 1967 is inside the mask or within 12 m of it.
- **Checks** (each to a log, by its exit code): `npm run typecheck` 0, `npm run lint` 0, `npm run build` 0; 28 test
  files one at a time, all 0 (before the slates): market (7 of 7 with the bake), tideMask, listed, facadeAudit, oldtown, landmarks67,
  permits, lookouts, folkBand, photographs, solids, survey, m3, planprompt34, camera, creek67, nossPlant, afloat,
  ferryQueues, delivery, boatfloat, m5, flotilla, townsfolk, m3pilot, m5pilot, peopleTown, tankPatrol (658 s). CI on
  4165483 (run 49688400969): all 21 jobs passed, the three unit shards and the budget suite among them.
- **Slates that were never drawn.** From the north the market's roofs were brown (the agent's own picture from the
  north shows it; from the south every roof was slate). The cause was not the winding: `rangeRoofAt` and `courtRoofAt`
  answered -Infinity for a point a rounding error past the roof's edge, and an eaves' corner (a middle plus a half
  width) is such a point as often as not: by the figures, both eaves of the north range, the east range's towards the
  yard and the Court House's north one. Each slope with a corner at -Infinity was not drawn at all; the flat heads of
  the walls showed in its place, and the bake had taken them for the roof (4.6 m where the ridge is 6.7 m). The roof
  functions now take a point within `ROOF_EDGE` (a thousandth of a millimetre) of the edge as on the roof.
  `tests/gull/market.test.ts` (8 now): every eaves is on its roof; no vertex of the market is off in the blue; a slate
  is drawn over every slope of the four ranges (142 points half way up) and of the Court House, and the grid has it
  over every closed length. Before the second bake that test failed on the north range at 4.6 m, as it should.
- **The flowers stall stood in a kiosk.** The dressing's newspaper kiosk (`KIOSKS`, (-490.5, 417): an earlier agent's,
  and solid) is at (25.0, 28.75) of the market's frame, and the flowers were at (24.0, 28.6): the kiosk stood through
  the awning. The stall is on the yard's east side now, beyond the eggs ((29.6, 23.6), along v), clear of the kiosk, of
  the walk round the Court House and of the map's path to the yard's north-east corner.
- **Baked again**: `collision-town` 823 cells in six 20 m squares about the market, all up (to 3.12 m), and
  `collision-harbour` 58 in the same six; the scenery's `market` list (12 things of 254: the stall). Nothing else.
- **Pictures** (mine, 960×540; the higher preset kept as `docs/screenshots/market/lead_high_*`, the lower preset looked
  at and not kept): Victoria Road at 1.8 m to the south gate; the yard at 1.8 m to the Court House with the stalls;
  under the south-west arcade; the covered way from Market Street; the north carriageway; from a gull's height, from
  the north and from straight above after the slates; the flowers and the eggs; the kiosk; the George & Dragon from
  Mayors Avenue at 1.8 m. The market reads as four low slate ranges round a cobbled yard on market day, and the inn as
  a two-storey painted inn with its board and hanging sign.
- **The stacks' shafts** (16 December, `lead/polish-dec16`): a bright orange-red against the buff walls in the sun;
  now a sootier brick (`BRICK`, `src/render/landmarks67/market.ts`). A colour only: no bake.
- **Still wrong, seen in the pictures**: the
  map's footpaths cross the cobbles as pale paved strips with a wedge where two meet; the valley floor behind Noss lies
  under high water and is drawn dry and dark, as it was.
