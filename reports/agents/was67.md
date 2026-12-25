# was67: the buildings that were something else in June 1967

Branch `agent/was67`, from `lead/b10`. The work is `reports/agents/briefs/was67.md`; what is read, inferred and guessed of
each row is `docs/1967/was67.md`; pictures before and after are in `docs/screenshots/was67/` (`r16_air_balanced.jpg` is
R-16 from the air on Balanced; `_smooth` is the performance preset). **Nothing is baked**: the drawn town is ahead of the
grids until the lead bakes.

## The rows

| Row | Done | Bake |
| --- | --- | --- |
| R-16 | Put back: building 3665 at (341, 135). The record's "3754" is its place in today's list, not its number | (341, 135) |
| R-15 | New: the hall by the Flavel church, 18 by 9 m, number 5330 | (-415, 448) |
| R-67 | Recast: Townstal Farmhouse (1909), two gabled ranges, a porch, a line in the listed houses | (-1186, 552) |
| R-65 | Recast: Kingswear Park (3709), an L of two hipped ranges, 4 m west of today's outline by the sheet | (464, 85) |
| R-13 | Recast: the primary school (2925), walled yard, bell turret | (-381, 196) |
| R-12 | Recast: the removals store (3092) and its walled yard | (-322, 587) |
| R-11 | Recast: the motor agent's garage (2872), parapet and two pumps solid | (-422, 535) |
| R-29 | Recast: the eastern warehouse (3000), two ridges | (-352, 577) |
| R-30 | Drawn: boarding, loading doors, hoists on 3024 and 3008 | none (drawing only) |
| R-54 | Recast: the pottery's stores (3539), two ranges stepping up the bank | (-41, -694), File 6 passes |
| R-61 | Out: 3761, 3763, 3757, 3781, 3774, 3480 | (262, 29), (260, -11), (283, 107), (216, -105), (226, -145), (135, -116); File 5 passes |
| R-62 | Out: 3740, 3716, 3729, 3679, 3713, 3714, 3708, 3674, 3703, 3791 | (339, -63), (409, -46), (367, -37), (389, 147), (429, 125), (424, 67), (480, 26), (375, 218), (464, 299), (187, -43) |
| R-63 | **Half done.** Out: 3503. Left: 3471 at (155, -33), without which the pavement runs through the old wall beside it (`kingswear7.test.ts`) | (65, -24) |

In all: 17 taken out, 1 put back, 1 new, 8 recast on their own outlines, 2 dressed. **No number moved**
(`kingswear2.test.ts`, `sandquay67.test.ts`): the hall takes the last number, after Sandquay's, through `late: true`.
Rows the brief left alone were left alone. In every place taken out the shelf cut for the house goes with it and trees
and gardens grow there by their own rules, so the bake changes ground and trees there, not only a roof.

## What the town around it does

The street's and the dressing's plans were dumped before and after on both presets (2,523 lines each: people, benches,
parked cars, driven and closed roads, dressing): **one line differs**, the festival's banner. No road was opened or
closed, so nothing went into `ROAD_GHOSTS`. No shop was made or unmade.

No perch, item, guard or route point of any file lies within a changed building's plan or beside it (a search of
`src/gull/game/` for coordinates). File 5's course passes R-61's six; File 6's listed points keep 30 m or more from the stores at Warfleet. The
ridges stay under what they replace at the avenue (the store 11.0 m above datum, the flats 14), and nothing here lies
between St Saviour's or the bank and the Boat Float.

## For others

- `src/render/layout67/was67.ts`: `RECAST_1967`, the plan (parts in metres on a building's own frame).
  `src/render/layout67/was67Kit.ts`: what hangs on them. `HousePart.shed` makes a range blind and without a stack.
- **Handoffs**: `src/render/dart.ts`, two (a part's class is passed on; a shed's range has no stack);
  `src/render/dressing/plan.ts`, one (`banner-festival` down from 12.4 to 8.85 m: it hung on the flats' third storey and would
  have hung in the air).
- `src/render/fabric/listed.ts`: eight lines together at the end, and `extras` with one sentence of a note changed on the
  existing lines of 3024 and 3008, which R-30 needed.
- `tests/fabric/housesSame.test.ts` pins the whole town's houses: it is re-measured here and **will conflict with
  whoever else changes a house**. Take either side and run it: it prints the new figures.
- `tests/fabric/wayAudit.test.ts`: figures re-measured. High fell by 17 m, thick rose by 6 (over 1 m by 15): a road's edge that hung
  in the air behind a house now shows its face. CI caught this; I had not run it.

## Verified

- Type check and lint: clean. Named test files, each alone, all passing on the finished code: was67 (6 tests, new), listed 12,
  solids 24, townsfolk 10, streams 4, motors 6, kingswear2 10, kingswear3 12, kingswear4 6, kingswear5 7, kingswear7 7,
  kingswearHall 7, grassOver 4, era1967 5, sandquay67 11, layout67 12, signsFit 12, peopleTown 6, feet 10, occasion 8,
  station67 10, garrisonPosts 3, camera 27, photographs 24, soundPlaces 4, jets 49, helicopters 19; the pilots of Files 1, 3, 4,
  5, 6 and 8 (6, 9, 7, 8, 6, 1); housesSame 1, facadeAudit 14, hillCut 6, terrace 14, streetFit 8, parkedClear 2, wayAudit 7,
  roadAudit 2, tests/dressing 28, tests/green 29. tankPatrol 11 passed (13 minutes), begun on code without the stacks'
  change. **All of these fly on the old grids: the bake needs the files' flights again.**
- `npm run e2e -- --only budget`: 35 of 35, exit 0, on the last build (the merge after it brought no drawing).
- Triangles, before and after, whole frame (`tools/budget.cjs`):

| View | Balanced | Smooth |
| --- | --- | --- |
| s05 town roofs | 8.60 to 8.63 M (cap 8.80) | 3.56 to 3.57 M (cap 3.65) |
| s06 Kingswear station | 6.60 to 6.63 M | 3.04 to 3.05 M |
| s08 lower ferry | 8.44 to 8.48 M (cap 8.75) | 4.05 to 4.07 M (cap 4.15) |

  Draw calls are the same in all six. `landmark-fine` has 9,000 more triangles, all of it doors, boards and panes.
- Looked at: 32 views, before and after, on both presets, and three close to. The chimneys and aerials the sheds
  had at first, and the sail loft's windows sunk in its boards, were found that way and put right.

## Guessed

The whole form of R-11, R-12, R-13, R-15 and R-54; the openings of R-29; which walls carry R-30's boards; the porch's side
at R-67; every height. The store's ridge is 8.5 m over the avenue, where the record suggests 7: the loading door
over the wide one, and the banner, need it.

## For the owner

| | Question | Built, as recommended |
| --- | --- | --- |
| D347 | The small garage at (155, -33) in Kingswear, not on the sheet of about 1960: keep it? | **Kept.** A private garage of the 1960s is likely, and the wall beside it was drawn with it there. |
| D348 | The school, the removals store, the garage and the pottery's stores are plain things of their kind. Does anyone remember them? | **As drawn**, until a photograph says otherwise. Each is one entry in `was67.ts`. |
| D349 | The church's hall of the 1950s: on the plot west of Flavel Place, its end to the street? | **Yes.** Nobody has said where it stood. |
| D350 | The festival's banner now covers the upper half of the store's front. Leave it there? | **Yes.** It reads well from the Embankment. |

D351 is not used.

## A paragraph for CLAUDE.md

- **An outline of today that was something else in 1967 is recast on its own outline, with its number.** `RECAST_1967`
  (`src/render/layout67/was67.ts`) has eight of them (the motor agent's garage on Zion Place, the removals store on Mayor's
  Avenue, the school in Higher Street, the hall by the Flavel church, the eastern warehouse, the pottery's stores at
  Warfleet, Kingswear Park, Townstal Farmhouse) as ranges in a frame of their own (`x` along the front, `y` back), drawn
  by `KINGSWEAR_HOUSES`' mechanism; the people's and the dressing's plans still read the outline as today's data has it.
  A range with `shed: true` has no windows by rule and no stack: its doors, windows, hoists and boards are hung by
  `was67Kit.ts` (`kit.thin`, drawing only), called from the building's line in `listed.ts`. Solid there: roofs, the garage's
  parapet and pumps, the yards' walls, the school's turret, the farmhouse's porch. A building added now goes into
  `BUILDINGS_1967` with `late: true`, after Sandquay's, or Sandquay's numbers move. A house taken out of Kingswear uncovers
  the road's edge and the pavement it hid: run `wayAudit` and `kingswear7`. `tests/gull/was67.test.ts` holds it; what is
  read and what is guessed: `docs/1967/was67.md`.
