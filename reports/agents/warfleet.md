# Agent `warfleet`: the bridge of 1863, and Warfleet Road's footway

Branch `agent/warfleet`, 23 December 2026. Brief: `reports/agents/briefs/warfleet.md` (O-25, O-73, D99; D182 to D185).

**In short.** Castle Road now crosses Warfleet Creek Road on its stone arch; a gull can fly under it and stand on its
parapet, and people walk over it, under it and up its steps. The footpath beside Warfleet Road, which hung 1 to 3 m in the
air for 100 m, is that road's footway. The town was not re-dealt: moving traffic, parked cars, furniture and people are
planned exactly as before on both presets. **It needs the lead's bake.** Part 3's three smaller places were not begun.

## Measured first

| What | Before | Now |
| --- | --- | --- |
| Castle Road at the crossing | 6.2 m, on the lower road's level | 11.4 m, the lower road 5.7 m |
| Castle Road's end at Weeke Hill's foot | 14.47 m, a metre under Warfleet Road | 15.45 m, level with it |
| Clear under the arch's crown | none | about 5.1 m, 5.2 m wide |
| The footway's strip over the ground | 1 to 2.9 m | 0.1 to 0.2 m, and under 0.45 m everywhere tested |

The audits, over the whole play area (every existing cap still holds; none was raised):

| Ways audit (m) | Before | Now | | Roads audit | Before | Now |
| --- | --- | --- | --- | --- | --- | --- |
| standing high | 4,150 | 4,120 | | floating (m) | 182 | 182 |
| standing high by over 1 m | 460 | 424 | | buried (m) | 546 | 531 |
| thick faces | 5,604 | 5,544 | | inside a building | 78 | 78 |
| thick by over 1 m | 3,227 | 3,162 | | ends | 145 | 145 |
| holes | 150 | 110 | | walls | 43 | 43 |
| buried | 1,344 | 1,324 | | | | |
| buried edges | 2,415 | 2,394 | | **Sunken houses** | 144 | 144 |
| gaps | 470 | 469 | | | | |
| steps | 245 | 245 | | | | |

The ways audit passes over the edges of the 62 m that stand on the bridge's walls (`onBridge` in
`tests/fabric/wayAudit.ts`): the walls are a landmark that the audit does not see. So a small part of the fall in "high"
is that exclusion and not a mend.

## What is built

- **The road** (`RoadNetwork.holdBridge`, `src/render/roads.ts`): an even fall to the bench mark by the lime kiln. It is
  carried on walls on both sides for 62 m. The one place with made ground is the wedge between the road and the hillside
  above the steps. No road was added, taken out, split or reordered.
- **The bridge** (`src/render/layout67/warfleetBridge.ts` the plan, `src/render/landmarks67/warfleetBridge.ts` the model):
  arch, voussoirs, imposts, spandrels, drip course, buttresses on the river side, parapets with a weathered coping, a
  blank plaque (the real one names real people) and the steps, in local rubble. The same on both presets.
- **The footway** (`FOOTWAYS`, `layFootways`): the map's path 1041 takes Warfleet Road's level, a kerb up, along the edge
  of the tar. At two houses' corners, where there is no room, it is let 0.2 and 0.35 m on to the tar.

## Interfaces

- `RoadNetwork.surfaceAt(e, n, drawnOnly, level?)`: where one road is over another, `level` says which is meant: `{ h }`
  (the nearer in height), `{ de, dn }` (the way of travel) or `'ground'` (never the bridge). With no hint the upper road
  answers. Anything new that asks for a road's level at Warfleet should give one.
- `collision.json` has a new scenery list, **`bridges`** (tag `roof`: seen from under as its underside), written from
  `DartScene.bridgeSolids`: 235 boxes. The model (`warfleet-bridge`) and the road's strip on it (`RAISED_ROAD`) are in the
  bake's `SKIP`, so a change to the plan is a bake of the list; the grids hold only the changed ground.
- `Profile.raised` marks the samples on walls; `Profile.clear` narrows the bank cut behind a footway.

Changes outside my ground, each marked: `src/render/population.ts`, `src/gull/game/townsfolk.ts`,
`src/gull/game/roadTraffic.ts` and `src/gull/app/game.ts` pass the level hint through; `src/render/dart.ts` and
`src/gull/view/heightCapture.ts` take the model and the list.

## Estimates

All in `docs/1967/warfleet-bridge.md` §3: the span, springing and crown, the parapets, the buttresses' number, size and
places, the steps' width and pitch, every colour. The list entry gives no measurement.

## What was run

- **CI on `7d573b2`**, which has all of this branch's final source, on the grids as committed: type check, lint, build, all
  five parts of the unit tests and all 17 browser suites passed.
- **On the trial bake, here:** 24 files that read the grids, File 6's among them (328 tests), the files' pilots, the people
  and the trains (118), `tankPatrol` (11), `tests/fabric` (72) and `wayout4` passed.
- **Not confirmed on the bake: `firststarts1` and `firststarts2`.** Both ran past their 600 s limit twice here (615 and
  614 s, then 695 and 759 s, on a machine shared with other agents), so they gave no result. They passed on CI without the
  bake. They play File 1, where this work changes no cell.
- **`npm test` as one run on the bake was not finished:** after 50 minutes it had done 4 of some 240 files, and it was
  stopped. Its six failures were all runs past a time limit: `tankPatrol`'s three and `wayout4`'s one passed when run
  again, and the other two are the ones above.
- **After merging `origin/main` at the end:** type check, lint and build clean; the bridge's, the Yacht Club's shore's, `feet`,
  `m6pilot` and `tests/fabric` passed (110 tests), on `main`'s grids.
- `tests/gull/warfleetBridge.test.ts` is 13 tests: the levels, the air under the arch, a gull flown in from the creek under
  it and landed on the parapet by the pilot, a walker over, one under and one up the steps, and the footway.

**The trial bake** (not committed; `public/geo` restored). `bake:diff` against `origin/lead/small22`, which already has
the water's edge baked. This branch started before that bake, so against its own `HEAD` the table also lists the
Embankment's foreshore and Kingswear's shore, which are not this agent's:

```
collision-town.i16z: 0 cells of 0.5 m changed since origin/lead/small22, in 0 squares of 20 m
collision-north.i16z: 0 cells of 0.5 m changed since origin/lead/small22, in 0 squares of 20 m
collision-college.i16z: 0 cells of 0.5 m changed since origin/lead/small22, in 0 squares of 20 m
collision-kingswear.i16z: 601 cells of 0.5 m changed since origin/lead/small22, in 4 squares of 20 m
  (-40, 0)  268 cells, up 3.50 m, down -3.38 m
  (-40, 20)  146 cells, up 2.99 m, down -0.81 m
  (-20, 0)  129 cells, up 1.83 m, down -3.55 m
  (-20, 20)  58 cells, up 1.83 m, down -2.74 m
collision-castle.i16z: 0 cells of 0.5 m changed since origin/lead/small22, in 0 squares of 20 m
collision-harbour.i16z: 509 cells of 2 m changed since origin/lead/small22, in 25 squares of 20 m
  (-40, -620)  73 cells, up 4.62 m, down -1.32 m
  (-20, -640)  70 cells, up 1.09 m, down -0.75 m
  (-20, -620)  50 cells, up 0.00 m, down -0.61 m
  (-40, -640)  41 cells, up 0.87 m, down -0.53 m
  (-40, -600)  41 cells, up 2.79 m, down -1.53 m
  (-40, -660)  35 cells, up 0.00 m, down -0.07 m
  (-100, -460)  33 cells, up 2.01 m, down -2.16 m
  (-40, 0)  22 cells, up 3.44 m, down -0.85 m
  (-60, -480)  18 cells, up 1.89 m, down -1.79 m
  (-120, -460)  18 cells, up 3.54 m, down -2.53 m
  (-160, -420)  13 cells, up 0.18 m, down -0.79 m
  (-20, -660)  12 cells, up 0.82 m, down 0.00 m
  (-40, 20)  12 cells, up 2.94 m, down -0.73 m
  (-120, -440)  11 cells, up 0.06 m, down -2.57 m
  (0, -640)  10 cells, up 0.42 m, down 0.00 m
  (0, -660)  9 cells, up 0.39 m, down 0.00 m
  (-20, -600)  9 cells, up 0.00 m, down -0.31 m
  (-20, 0)  7 cells, up 0.94 m, down 0.00 m
  (-60, -600)  6 cells, up 0.23 m, down 0.00 m
  (-80, -480)  6 cells, up 0.15 m, down -1.81 m
  (-80, -460)  4 cells, up 0.23 m, down 0.00 m
  (-140, -440)  3 cells, up 0.19 m, down 0.00 m
  (-60, -620)  2 cells, up 1.15 m, down 0.00 m
  (-180, -400)  2 cells, up 0.00 m, down -0.26 m
  (-20, 20)  2 cells, up 0.15 m, down 0.00 m
collision-range.i16z: 0 cells of 2 m changed since origin/lead/small22, in 0 squares of 20 m
collision-hill.i16z: 0 cells of 2 m changed since origin/lead/small22, in 0 squares of 20 m
collision-creek.i16z: 0 cells of 2 m changed since origin/lead/small22, in 0 squares of 20 m
1110 cells changed in all.
collision.json: the scenery's "bridges" changed since origin/lead/small22: kind, tag, sight, afloat, shapes, things
The lists changed: commit the bake even if no cell did.
```

The squares at (−40, 0), (−40, 20), (−20, 0) and (−20, 20) are the Yacht Club's shore, which the lead changed (O-83) after this
branch began: they are not mine and go when the branches meet. All the rest are the bridge and the footway.

**The budget suite** passed before and after, no cap raised:

| View | Performance: calls, triangles | after | Balanced: calls, triangles | after |
| --- | --- | --- | --- | --- |
| s05 town roofs | 400, 3.52 M | the same | 906, 8.50 M | the same |
| s08 lower ferry | 664, 4.07 M | the same | 1,288, 8.44 M | the same |
| File 1's opening | 563, 3.99 M | the same | 1,554, 11.21 M | the same |
| File 6's opening | 470, 3.91 M | the same | 1,820, 13.67 M | 1,821, 13.68 M |

None of those four views looks at Warfleet. Not run: `measure-load`, and the browser suites other than `budget`.

**The town's plans**, compared item by item on both presets: moving traffic, parked cars, furniture and people, **no
difference**. 86 points of the town's 4 m ground changed.

## Pictures

`docs/screenshots/warfleet/`: nine fixed eyes, `_before` and `_after`, with `_high` for the Balanced preset. The asked
three are `road` (over Castle Road towards the castle), `lane_sw` and `lane_ne` (on the lower road, looking at the arch)
and `creek`. From the creek the arch is partly behind the houses each side of the lane. Steps in `tools/warfleet/mk.cjs`.

## Decisions

- **D182, the road's level.** 11.4 m over the arch, from the bench mark of about 1904. *Recommended: as built.*
- **D183, walls and sizes.** Walls both sides for 62 m; sizes estimated. *Recommended: as built.*
- **D184, the footway level or raised.** Built level. **There is evidence against it:** today's map has a 1.5 m flight of
  steps from the road up to the path at (−106, −442), found late, so part of it may be a raised pavement behind a low wall.
  No source gives a height. *Recommended: keep it level until someone who knows the road says otherwise.*
- **D185, a half-metre collision grid at Warfleet.** Not built. In 2 m cells the houses beside the lane are solid up to a
  metre over it, so a gull flying in from the creek must keep to the lane's north-west side. *Recommended: add one, about
  80 by 80 m, with the next bake that touches `CAPTURE_AREAS`.*

## Left

- Part 3, not begun: the slab up from Above Town (−286, −301); the bank at Swannaton Road's hairpin (−158, −414); the
  hairpin at (−348, −351). Measured in passing: the first stands 2.2 to 3.2 m over the ground for some 12 m, because the
  ground there is Above Town's corridor; the second is the road's own outer edge, up to 4.5 m over Warfleet Road's level;
  at the third nothing floats now, but one face 0.86 m deep is left for 8 m.
- Found: Warfleet Road is two pieces in the data and they meet 0.85 m apart at Ravensbury Drive's end (−107, −437).

## Proposed for `CLAUDE.md`

> - **Castle Road crosses Warfleet Creek Road on a bridge, so one place has two roads.** `src/render/layout67/warfleetBridge.ts`
>   is the plan (the list entry's bridge of 1863; every estimate in `docs/1967/warfleet-bridge.md`),
>   `RoadNetwork.holdBridge` holds the road's level on walls for 62 m, and the model is drawn from the same figures.
>   What is solid is the plan's boxes, the bake's `bridges` list (tag `roof`), with air under the arch; the model and the
>   road's strip on it are in the bake's `SKIP`. `RoadNetwork.surfaceAt` takes a hint of which road is meant (a height, a
>   way of travel, or `'ground'`); without one the upper road answers. A change to the plan is a bake.
>   `tests/gull/warfleetBridge.test.ts` flies a gull under it and walks people over, under and up the steps.
> - **A path of the map that is a road's footway is named in `FOOTWAYS`** (`src/render/roads.ts`): it takes the road's
>   level and lies along its tar. Left to itself a path reads its level off the hillside as it was before the road was cut,
>   and hangs over the road (Warfleet Road's did, by up to 3 m).
