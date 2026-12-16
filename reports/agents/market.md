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
