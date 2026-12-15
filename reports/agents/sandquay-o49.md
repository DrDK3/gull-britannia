# Agent sandquay-o49: Sandquay and the locale as in June 1967 (backlog O-49)

Branch `agent/sandquay-o49`. Research: `docs/1967/sandquay.md`, section "The record, read again". Pictures:
`docs/screenshots/sandquay-o49/` (960×540, `high` = `?quality=high`, `perf` = the performance preset; before and
after of each view).

## My first list, from my own "before" pictures (loudest first)

1. At the foot of the College's ground where Sandquay Road turns up, a flat-topped block of eight storeys faces the
   road (today's outline 2886: it runs 44 m up a bank of one in two, and its top, 28 m, is the hill's). It is the
   tallest thing at Sandquay from the river and from the air.
2. On the bank west of the road, the upper terrace (3017) is a flat-topped red-brick block of four and five rows of
   windows: it reads as flats of the 1970s.
3. The Dart Marina Hotel, which the owner will look for by the ferry, is drawn there as a grey block of the old yard;
   the cream, red-roofed "hotel" stands 80 m north along the road.
4. The apron's repair has a stack of steel plate: a shipyard's, at a yacht marina (D48).
5. The College's boat sheds: on my pictures they stand behind a stone quay wall, as the sheet of about 1960 has them,
   not in the water (the old note in `landmarks-audit.md` is out of date).
6. A tall gabled house of four storeys to the road at (-354.7, 1156.2), a tall chimney in a different place on the
   1947 photograph from the game's: not settled by the record I could read.

## What became of each

1. **Done.** Drawn as two ranges of two storeys under slate on the level by the road, where the sheet hatches a
   block of about 28 by 20 m and the 1947 photograph has low buildings (`SANDQUAY_BLOCKS`, k 2886). Pairs
   `v5_north_air`, `v2_yard_from_roof`, `v1_reach_midriver40`.
2. **Done.** Three blocks of the terrace, three storeys under slate, stepping down as the lane falls north (k 3017).
   Its walling is still the town's rule (brick). Pairs `w5_north_end_road`, `w6_bank_from_road`, `v1_reach_midriver40`.
3. **Done, as recommended below.** The building by the ferry is the hotel's main house in the hotel's cream
   (`dart-marina-hotel`, colour only). The north range keeps its form, its roof and File 4's words. Pair
   `w4_hotel_from_river`.
4. **Done.** Sawn planking in its place, the same size (`APRON_WORK.planking`). Pair `w7_apron_planking`.
5. **Nothing to do.** Pairs `w1_sheds_low`, `w2_sheds_side`.
6. **Left**, with what would settle each in `docs/1967/sandquay.md`.

## Sources and confidence

See `docs/1967/sandquay.md`. In short: the Devon Historic Coastal and Market Towns Survey (E: the yard's history, the
1958 decision to make a yacht marina, offices and workshops converted, the dry dock filled, single-storey service
buildings; terraces at two levels on the west side by the 1950s); the air photograph EAW007575 of 1947 (E for 1947);
the OS six-inch sheet of about 1960 (E for what stood, read for positions only); the 25-inch of about 1904; Wikipedia
on the Higher Ferry and Philip and Son; the inn's list entry 1297083. The new forms (storeys, roofs) are A.
dartmarina.com, francisfrith.com and dartmouth-history.org.uk refused with 403 and were not retried;
`www.britainfromabove.org.uk` is refused by the proxy, the bare host served the pictures.

## What changed in the solid town

- Two outlines' roofs (2886, 3017) through `kingswearParts`: the cells under them change (2886 drops from 28 m to
  about 13 m at the road). No building is renumbered, the list of buildings, the hill's shelves (`housesToCut` reads
  the data, not the parts) and the people's and dressing's plans are unchanged.
- The apron's plate stack becomes planking of the same footprint and height.
- The hotel's colour: drawing only.

## Interfaces

- `SANDQUAY_BLOCKS` (`src/render/sandquay67/plan.ts`): `{ at, k, what, parts: HousePart[] }`, found by
  `kingswearParts` after `TOWN_BLOCKS`.
- `APRON_WORK.plate` is renamed `APRON_WORK.planking`.

## Handoffs

- `src/render/layout67/plan.ts` `kingswearParts`: looks in `SANDQUAY_BLOCKS` too (`// handoff: (sandquay-o49)`).
- `tests/gull/kingswear5.test.ts`: the count of outlines drawn as parts includes `SANDQUAY_BLOCKS`
  (`// handoff: (sandquay-o49)`).

## How it was verified

- `npm run typecheck` exit 0, `npm run lint` exit 0 (on the branch, again after each merge of `origin/main`, last
  at ef30e6b).
- New tests in `tests/gull/sandquay67.test.ts` ("The west side of Sandquay Road"): each outline found by its point
  and number, each part inside it, pitched, never over the data's top, its base within a metre of the ground under it,
  at most three storeys, and more than 30 m from File 4's roof and on the far side of the road from the yard.
  `sandquay67`, `kingswear5`, `motors` and `fabric/facadeAudit`: 35 of 35 after the last merge.
- **Trial bake** (build, `bake:collision`, `bake:diff`, build; then `git checkout -- public/geo`, nothing committed):

  | Grid | Cells changed | Where (20 m squares) |
  | --- | --- | --- |
  | north (0.5 m) | 2,477 in 8 squares | (-360, 1120) 749, (-360, 1100) 736, (-340, 1080) 500, (-360, 1080) 258, (-360, 1140) 188, (-340, 1100) 39: the upper terrace (down to 13.6 m where the flat block's edges were, up to 1.9 m at the new ridges); (-260, 1000) 4 cells and (-340, 1060) 3: the planking (0.35 m) and the terrace's south end |
  | harbour (2 m) | 436 in 16 squares | (-400, 1160) 72, (-420, 1160) 50, (-380, 1180) 41, (-400, 1180) 40, (-380, 1160) 31, (-420, 1180) 4: the block at the College's foot (down 17 to 24 m); the rest the terrace as above |
  | town, college, kingswear, castle, range, hill, creek | 0 | |

  2,913 cells in all; **no list changed** (posts, scenery, cars, moorings). Nothing changed at File 4's yard, its
  berth or the GAZ-66's place on the hard ((-351.5, 1192), square (-360, 1180): no cell).
- `npm test` on the trial-baked tree (before the last merge): 1,681 of 1,685; the four failures were timeouts under a
  load of 8 on four cores (`tankPatrol` two half-hour runs at 300 s, `keptcolour` two at 60 s), and both files passed
  alone (19 of 19). Every scripted flight (`m*pilot*`, `stranger*`, `openings`, `filesFeet`, `photographs`, `m4*`,
  `planprompt34`, `wayin*`, `camera`, `m6*`, `helicopters`, `jets`) passed in that run.
- Pictures: 960x540 on both presets, no shader warning in any log. The views from the water at the College's sheds
  and the hotel from the river (`w1`, `w2`, `w4`) have no performance-preset "before": I took those first on the
  higher preset only.
- Budget (`node tools/budget.cjs`, `m4_opening`, main against this branch with the trial bake): balanced 961 calls
  and 7.52 M triangles before and after (7.53 M: +1 k in the roofscape), performance 406 calls and 3.03 M before
  and after. The `budget` e2e suite runs on CI with the push.

## What is still wrong

- The chimney's place, the north range's use and colours, the pink and yellow sheds' places, the wing (all A or
  guessed, as before; see the doc's list of what a photograph would settle).
- 3017's walling is brick by the town's rule; the record does not say what it was.
- The tall gabled house at (-354.7, 1156.2) and the College's flat-topped block at (-391.2, 1206.5) are as the data has
  them; the small building at the water at (-434.6, 1363.1) is not on the sheet of about 1960 but one sheet is not
  proof of a later date.
- The lead bakes: the two outlines' roofs need a bake on `main` to be solid as drawn.

## For the owner to decide

1. **The hotel (recommended: as built).** The record makes the building by the ferry the hotel of 1961 (it has run
   there since; the north range came down in 2003-06 as "old offices"). Built: the building by the ferry in the
   hotel's cream; the north range, which File 4 calls "the hotel" and on whose wing Mrs Wimbush waits, kept as part of
   the same conversion of offices and workshops to residential use. If the owner would rather File 4 named it for
   what it more likely was, its words change in three places (`src/gull/game/story/m4.ts`: the briefing's "roof of the
   hotel", the perch's name "Hotel roof, Sandquay"; the survey's line in `src/gull/game/survey.ts`), and nothing solid.
2. **D48 (recommended: keep the yard at work, as a yacht yard).** The record is firm: a yacht marina from 1958-65,
   with its hard and two slips kept to 2003; steel and shipbuilding went to Noss. Built: the steel plate is planking.
3. **Things one photograph from the owner would settle:** whether the north range was hotel rooms or the marina's
   offices in 1967, and its colours; where the chimney stood (on the yard by the engine house, or west of the road as
   in 1947); what the two blocks on the bank looked like (walling, storeys); the pink and yellow sheds' places.

## The lead's part (15 December)

- Merged on `lead/sandquay49` over `main` ef30e6b (the cars of 1967). `npm run typecheck` exit 0, `npm run lint` exit 0.
- The bake (build, `bake:collision`, `bake:diff`, build): the north grid 2,477 cells in 8 squares, the harbour 436 in
  16, every other grid 0; 2,913 cells in all and no list changed: the trial bake's figures to the cell.
- On the baked tree: `sandquay67`, `kingswear5`, `motors`, `m4`, `m4pilot`, `garrisonPosts`, `photographs`,
  `filesFeet`, `planprompt34`, `fabric/facadeAudit`, `fabric/hillCut`: 11 files, 119 tests, all pass.
- Pictures of my own at 960×540 on both presets, from the road at 1.8 m and from a gull's height (six kept beside the
  agent's as `lead_*.png`): the two ranges at the College's foot, the upper terrace from the road at both ends and
  from the air, the hotel from the road and the river, the planking, the reach from mid-river. No shader warning.
  What they show that is still wrong is older than this work: the bank under the upper terrace is lumpy turf heaped
  against its ground floor (the backlog's O-49, "Left").
- The backlog: O-49 built, D48 amended, D78 (which building File 4 calls the hotel) open. `CLAUDE.md`: the yard's
  bullet names `SANDQUAY_BLOCKS` and the planking.
