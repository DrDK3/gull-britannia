# The last plain blocks

Agent `blocks`, branch `agent/blocks`, from `lead/b10` at 5c7446c. For O-104. No word for the player, no texture, material or
program, no cap raised. Brief: `reports/agents/briefs/blocks.md`. Sources and what is guessed: `docs/1967/blocks.md`.

**The next worst building I saw: Noss's brick sheds.** They were the College's cleaned red on plain boxes and read as salmon paint.
They and the boat shed now take a sooty brick (`SOOTY_BRICK`, `src/render/landmarks.ts`; drawing only).

## Where each part stands

| Part | State | Bake |
| --- | --- | --- |
| 1. Pitched roofs on 3077, 2646, 2644, 2478 | **Built**, as twelve ranges (`TOWN_BLOCKS`). The eastern half of 2478 is open yard, as on both sheets. | **Yes** |
| 2. Noss's sunk shed (3173) | **Built:** eaves 7.2 m, ridge 11.4 m, doors, lights and gutters. | **Yes** |
| 3. The castle's round tower | **Built.** Courses run level round it. The square tower and the stair turret are flat-faced and never had the fault. | none |
| 4. Sandquay's sheds, and the flat blocks | **Built:** the two sheds re-coloured under asbestos sheet; a coping and a string on seven blocks. **Not built:** window bars and new rainwater goods on those seven. | none |
| 5. The long pale rows | **Built** as a rule for every terrace, not a list of rows: no two neighbours in one paint, nor both off-white. | none |
| 6. Grey facets in the timbered fronts' roofs | **Built:** every gable and dormer takes slates in courses. A tiled one stays plain. | none |
| 7. Moss on paved yards; lawn at a wall | **Built.** The green was the weed of a wall's foot: a yard inside an outline of today's counted as wall from side to side. | none |
| 8. The next worst building | **Built**, above. | none |

## For the bake

| Building | Highest point | 20 m squares (south-west corners) |
| --- | --- | --- |
| 3077 | 9.6 to 10.65 m | (−340, 220), (−320, 220) |
| 2646 | 18.7 to 20.85 m | (−520, 500), (−520, 520), (−500, 500), (−500, 520) |
| 2644 | 11.2 to 13.38 m | (−520, 480), (−520, 500), (−500, 480), (−500, 500), (−480, 480), (−480, 500) |
| 2478 | 8.4 to 10.67 m | (−620, 360 to 400), (−600, 360 to 400), (−580, 380) |
| 3173 | 6.8 to 11.4 m | (−280, 2120), (−260, 2100), (−260, 2120), (−240, 2100), (−240, 2120) |

Between the ranges the ground comes down to a yard, so cells fall as well as rise. **What stands near:** 3077 is 32.6 m from File 1's
crust and 36 m from File 6's lamp; File 1's nest is about 70 m off. 2646 and 2644 are 37 and 28.6 m from File 6's way at (−448, 510).
Nothing a file uses is within 40 m of 2478 or 60 m of the shed. Nobody of the crowd stands in one, no walker's route
and no tank's round enters one, on both presets, and File 1's and File 3's sight lines pass clear (`tests/gull/blocks.test.ts`).
**No scripted flight has been flown on new grids:** until the bake, the gull meets the old flat tops.

## Proof that nothing else moved

`tests/fabric/housesSame.test.ts` hashes every wall, roof, stack and landmark detail of the real town. It moved twice, for parts 1 and 2,
and its figures were re-recorded each time: buildings 313,485 to 313,725 vertices, stacks 1,389,066 to 1,392,744, details unchanged. After
part 2 it has not moved through any later commit. `streets67` now counts 5,971 houses for 5,963: twelve ranges for four outlines, under the
same numbers. No shop was made or unmade.

## Figures

FIGURES

## Tests

TESTS

## Pictures

`docs/screenshots/blocks/`: before on the left, after on the right, from one eye. PICS

## Edits outside the brief's files

- `// handoff: (blocks)` in `src/render/dart.ts`, twice: a landmark shed's roof of sheets (`Look.sheeted`), and plain slate on the four blocks.
- `src/render/dart.ts` hands a terrace's house numbers to `terraceFacadeFor`; `src/render/fabric/facade.ts` has `rowPaint` (part 5).
- `src/render/fabric/listed.ts`: seven lines in `HUNG_HOUSES`, for buildings the brief names only as "the plain flat-roofed blocks".

## What still reads as a model

- **2808, (−440, 662), on the crest of Clarence Hill**: a white flat-topped block 52 m long. It is in the record's R-44, flats of no known date.
- **The seven flat blocks are still flat**, and 2650 and 2876 are white boxes with rows of house windows.
- **2183** at the College is not on the sheet of about 1960 (D374).
- **Noss's other small brick sheds** have no doors: they are ordinary outlines, not landmarks, so `SHEDS` cannot name them.

## For the owner

D371 to D375 (`reports/backlog.md`). D371, D372, D373 and D375 are built as recommended; D374 changes nothing.

No command was refused.

## For CLAUDE.md

- **The old streets' plain flat blocks are ranges, and a shed can be sheeted.** `TOWN_BLOCKS` also draws 3077, 2646, 2644 and 2478, which
  nobody listed, all under slate (`SLATED_BLOCKS`, `src/render/layout67/plan.ts`); the eastern half of 2478 is open yard: a change is a bake.
  Noss's brick shed has its own `heights`, because the data counts them from the river's bed. A landmark's `sheeted` gives its roof
  corrugated asbestos or iron. A flat block's coping is a line in `PARAPETED` (`src/render/fabric/listed.ts`). A terrace's houses take their paints by
  `rowPaint` (`src/render/fabric/facade.ts`), each unlike the last. A round wall of rubble tells the kit's shader its radius after the point
  in its face's code (`drum`, `src/render/landmarks67/castle.ts`), or its courses smear into upright streaks. The ground's distance to a wall
  (the courses' field, B) is negative all over an outline that 1967 leaves open: take its absolute value, or keep off below zero.
  `tests/gull/blocks.test.ts`; `docs/1967/blocks.md`.
