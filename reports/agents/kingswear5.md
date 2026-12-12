# kingswear5: Kingswear's fifth pass (D44, K-6, the far windows, the man on the rail, the station)

Branch `agent/kingswear5`. Research and confidence in `docs/1967/kingswear-fifth.md`; pictures at 960×540 on both
presets, before and after, in `docs/screenshots/kingswear5/` (`<view>_<performance|balanced>_<before|after>.jpg`).
The picture, budget and load scripts are `tools/kingswear5/` (`round.sh`, `mk.cjs`).

## Item by item

1. **The seven flat-topped houses (D44).** All seven stood about 1960 by the six-inch sheet (E). Each is now drawn as
   pitched ranges inside its outline, with no building renumbered: `KINGSWEAR_HOUSES`, `kingswearParts` in
   `src/render/layout67/plan.ts`, taken by `buildBuildings` in `src/render/dart.ts` before the terrace rule (a flat
   outline whose point and number match is drawn as its parts; each part is an ordinary building job with its own
   shape, bearing, eaves and ridge). Kittery Court follows its list entry (V): a three-storey hipped main range along
   the river and a lower gabled wing to the north. 3762 keeps the 1960 gap between its two houses; only the south-east
   half of 3738 is drawn (the north-west half was not there about 1960). Parts cover 97 to 103 % of their outline (3738
   47 %, on purpose); every ridge is within 4.5 m of the old flat top (`tests/gull/kingswear5.test.ts` prints them).
2. **Far windows.** The window now fades to its mean share later (about two pixels a bay rather than three to ten),
   and across and up fade apart: a storey's row keeps a darker band until the storey is under about a pixel and a half
   (`src/render/fabric/facade.ts`, `farU`, `farV`). At 150 m to 300 m the fronts of Kingswear and Dartmouth read as rows
   of windows on both presets (`q01`, `x01`, `x02`). **At 400 to 500 m on the performance preset they still do not**:
   that preset renders at a fraction of the picture's size (`pixelRatioFor` × the dynamic scale, floor 0.35, in
   `src/gull/view/gullScene.ts`), so a house is three to six pixels tall and no shader can put rows in it. Balanced
   shows a faint band at `e02`. No cost: the same calls and triangles.
3. **3646's red tile.** Each house of a split terrace now takes its own roof by its own seed (`terraceRoof`,
   `src/render/fabric/facade.ts`): slate from the palette, red tile on one house in five only when the parent outline
   was a tiled one. 3646's eleven houses are now mostly slate.
4. **The man on the rail at (48.7, 95.5).** He was a crowd group (group 393 of `planCrowd`). `keepOffTracks`
   (`src/render/period/crowd.ts`), run in `population.ts` after `keepBehindQuays` and drawing from no stream, moves any
   group with someone inside 2.6 m of a Kingswear running road's centre line clear of every road, whole (people, props,
   benches), and only where the drawn ground takes it. One group moved, the same on both presets: to (47.66, 97.15),
   2.65 m from the road. Nothing else moved (`arranged.offTracks === 1`, tested).
5. **K-6, the slope's gardens.** Painted only: the green mask's alpha (unused till now) marks two areas of terraced
   garden, the hairpin of Church Hill and the slope between Beacon Road and the road above the shore
   (`KINGSWEAR_GARDENS`, 6,528 m²), and the ground's shader draws terraces every 1.5 m of height with 9 m plots of
   beds in rows, dug soil, rough grass and bushes, the odd glasshouse and tarred shed roof, worn paths and a wall or
   hedge on each riser (`src/render/green/greenMask.ts`, `src/render/green/ground.ts`). Nothing solid, no tree moved.
   The 1904 "Allotment Gardens" above the yard were built over by 1960 and are not drawn.
6. **The station against EPW024180 and EPW024212.** The loudest difference was the train shed's buffer end: the game
   left it an open tunnel, the photograph shows a gable. A boarded gable is drawn there above the eaves
   (`src/render/railway.ts`). The roof's tone is left as kingswear4 set it; the pontoon keeps its roof (D45).
7. **K-7, the foreshore rocks.** Not started.

## The solid town

The seven houses change the grids (their roofs) and the station's gable is inside the shed's existing cells. No list
changed. People: one crowd group moved (item 4); benches are unchanged (the move is after the plan, on no stream).

### Trial bake (`npm run bake:diff` against HEAD, then `git checkout -- public/geo`)

Taken after the merge of `origin/main` (75766b1). Only Kingswear's grids moved; **no list changed** (posts, scenery).

| grid | cells changed | squares of 20 m | where (largest) |
| --- | --- | --- | --- |
| town, north, college, castle | 0 | 0 | |
| kingswear (0.5 m) | 6,292 | 16 | (220, −20) 963, (180, 0) 942, (20, −60) 821, (−20, 20) 651, (40, −60) 641, (−20, 0) 490, (0, 20) 480 |
| harbour (2 m) | 885 | 35 | (320, 60) 74, (220, −20) 68, (180, 0) 65, (140, −120) 62, (220, −140) 60 |

7,177 cells in all. Up to 8.1 m up (a ridge over a flat top's edge, Kittery's hipped main range) and 12.7 m down (the
old flat top beyond a hip, 3762's gap, 3738's north-west half). Every square is at one of the seven houses. The full
unit tests on the trial bake: 1,297 of 1,299, the two others timed out under load (`firststarts2`, 600 s;
`tankPatrol`, 300 s) and passed alone on the same bake (12 of 12, 448 s).

## Budget (`tools/budget.cjs`, before = bd143db, after = this branch before the merge)

| preset | view | calls | triangles |
| --- | --- | --- | --- |
| balanced | s05_town_roofs_oblique | 879 → 879 | 8.21 M → 8.21 M |
| balanced | s08_lower_ferry | 1251 → 1251 | 8.11 M → 8.11 M |
| balanced | m1_opening | 1606 → 1606 | 11.19 M → 11.20 M |
| balanced | m6_opening | 1758 → 1758 | 13.63 M → 13.63 M |
| balanced | s06_kingswear_station | 848 → 848 | 6.62 M → 6.63 M |
| performance | s05_town_roofs_oblique | 401 → 401 | 3.54 M → 3.54 M |
| performance | s08_lower_ferry | 672 → 672 | 3.98 M → 3.98 M |
| performance | m1_opening | 564 → 564 | 3.96 M → 3.96 M |
| performance | m6_opening | 465 → 465 | 3.87 M → 3.87 M |
| performance | s06_kingswear_station | 436 → 436 | 3.08 M → 3.08 M |

Geometry memory 274.0 → 274.1 MB (balanced), 250.2 → 250.4 MB (performance); textures unchanged. The `budget` suite:
32 of 32. Load to the title screen (`measure-load`, three runs, median, a shared machine both times): 19.8 s before,
21.8 s after; the scene's share 12.4 → 13.6 s. Nothing in this pass adds loading work beyond a few hundred roof
triangles and one more mask channel, so I read the difference as the machine; worth a second look on a quiet one.

## Checks

After the merge of `origin/main`, with the committed grids: `npm run typecheck` 0, `npm run lint` 0, `npm test` 0
(152 files, 1,299 tests). `npm run build` 0 (twice, in the trial bake). The `budget` suite 32 of 32 (before the merge).
No "program not valid" in any picture run. New: `tests/gull/kingswear5.test.ts` (6 tests: the seven houses' parts,
only those seven, the rings, the roofs' seeds, nobody within 2.6 m of a track on either preset, the gardens' mask).

## Handoffs

- `tests/fabric/facadeAudit.ts`: the audit's jobs take the house parts as the game does (`// handoff: (kingswear5)`).
- `tests/fabric/terrace.test.ts`: expects each house's own roof (`terraceRoof`).
- `src/render/dart.ts`, `src/render/population.ts`, `src/render/railway.ts`: vendored, marked `// Gull Britannia`.

## What is left

- Far windows at 400 to 500 m on the performance preset: limited by the render scale, not the shader. A cheap option
  would be to darken the far wall a little by its window share, so a house at least reads as "windowed"; or accept it.
- K-7, the foreshore rocks toward Kingswear Castle.
- The slope's gardens are painted on the 4 m mask; their edges are as soft as that.
- Heights of the seven houses' eaves are assumed (A) except Kittery Court's storeys (V).

## For the owner

- **A bake is needed** (the seven houses' roofs). Recommend: bake with this branch; only Kingswear's grids move.
- **3738's north-west half and 3762's gap are now open ground**, as about 1960. Recommend: keep.
- **The slope's gardens**: how many were still worked in 1967 is not known; they are drawn worked. Recommend: keep, as
  the photographs of 1928 show them and they break up a bare green slope.

## The lead's notes on merging (12 December)

- Merged on `lead/kingswear5` over main at f87aa9d (File 5's D51 fix). `npm run typecheck` 0, `npm run lint` 0,
  `npm run build` 0.
- **The bake is the lead's** (77c1ecd): `bake:diff` gives town, north, college and castle 0 cells; kingswear 6,292
  cells in 16 squares of 20 m; harbour 885 cells in 35 squares; 7,177 in all; no list changed. The same as the trial
  bake above, to the cell, and every square is at one of the seven houses.
- After the bake: `npm test` 0, 153 files, 1,301 tests (1,155 s on a machine at load 8; nothing timed out). CI on
  77c1ecd: all 20 jobs passed, the `budget` suite among them (6.1 minutes), no cap raised.
- Read: `KINGSWEAR_HOUSES` and `kingswearParts`, the wall shader's `farU` and `farV`, `terraceRoof`, `keepOffTracks`,
  the gardens' mask and paint, the shed's gable. No player-facing line is new or changed.
- The lead's own pictures (ten views on both presets, 960×540, no "program not valid"; three of them also from a
  build of main at f87aa9d for a before): `docs/screenshots/kingswear5/lead_*`. Riversea was a 65 m flat-topped slab
  of four storeys and is two houses with a gap; the south slope's gardens read as terraced plots on both presets; the
  double pile reads as a stone house with a valley; nobody stands on the release road's stub. The agent's pairs show
  what they claim.
- **Found, not from this pass (K-10 in the backlog), and mended by the lead the same day:** the slope behind the
  terrace over the yard, at about (170 to 190, 50 to 85), was a pale blot that read as snow from the hill, on main
  before this pass too (`lead_l02_garden_hairpin_balanced_before.jpg`). It was today's picture showing the roofs of
  two of `KINGSWEAR_LATER`'s houses. The picture as drawn is grassed over under all 38 (`grassedDrape`); no tree
  moved and nothing was baked (`lead_k10_*`).
- The station pontoon's roof from Kingswear's quay reads as a dark flat panel with a grid (K-5, D45: still open).
- Recorded for the owner as D52 (3738's half and 3762's gap), D53 (the gardens as worked) and D54 (windows from 400 m
  on the lower preset); D44 is built; V-10 is closed but for K-5 (D45) and K-7.
