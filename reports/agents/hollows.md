# Agent `hollows`: the ground under the roads and paths, third round

Branch `agent/hollows`, 23 December 2026. Brief: `reports/agents/briefs/hollows.md` (O-70, O-73, Z-16; D212 to D217).

**In short.** All four items are built. Buried road fell from 962 m to 345 m and its buried edges from 1,261 m to 609 m;
edges in the air from 3,826 m to 734 m; every side road that ends on another road meets it at its level, but for four
yard lanes at Sandquay; 65 houses that had no door at all have one, with steps. **One of the brief's limits is not met:
"thick" rose by 1,602 m (30 per cent)**, though "high" fell by twice that (D212). **It needs the lead's bake.** No road's
or path's line in plan has moved.

## Item 1's question, answered

Of the 2,223 m of road that the ways audit called buried or with a buried edge at the start:

| Where | Metres |
| --- | --- |
| **two roads at different levels in one 4 m cell** | **about 1,448** |
| lanes draped beyond the towns' grid | 184 |
| the same road at a bend, and the rest | 160 |
| ground no road made | 129 |
| **a hollow in the long profile** (the castle lane's patch) | **about 102** |
| a point snapped to a wall | 95 |
| another rule's ground (a yard, a quay, the formation) | 65 |
| a footpath's level | 28 |

So the hollow is a real class but a small one. The most of it is the grid carrying straight from an upper road's corner
to a lower road's, over the lower one's tar. Both have the same cause, triangles between points that are each right, so
one rule does for both.

## What is built

1. **No turf over the tar.** `RoadNetwork.clearStrips` (`src/render/roads.ts`), called straight after `clearTar` in
   `src/render/dart.ts` and `tests/fabric/realData.ts`. Every carved road is read as it is drawn, against the ground's
   triangles as they are drawn; where the turf is over the tar the triangle's corners are lowered, never raised, by the
   least that clears it. A corner that is another road's own ground gives 0.1 m only, the road's own 0.2 m, any other
   1.5 m. Without those limits Kingswear's contour roads stood in the air again (`contour.test.ts` failed at 533 m
   floating against its 400 m), which is why some turf is left on lower roads' edges.
2. **A side road on a main road's middle.** `meetRoadEnds` now joints an end to the road whose middle it lies on, by the
   same rule and limits. Of 93 such ends 66 were more than 5 cm off and 20 more than 0.3 m; now four are.
   Those four are lanes in Sandquay's yard, 0.9 to 2.6 m under Sandquay Road: the map stops them at the foot of its wall
   and only the drawing carried them on (`joinNearEnds`), so they are left where the yard is (D214).
3. **The steep paths**, each by a rule, none by name:
   - *The bank from Above Town* (leaning slab) and *the hairpin at (−348, −351)*: within a road's corridor a path now has
     the ground cut or filled under its own strip, from 1.5 m beyond the road's. The worst of the slab went from 3.25 m to
     1.6 m, the hairpin from 1.36 m to 0.86 m. The slab's bank is steep enough now that the ground is drawn as rock beside it.
   - *The bank by Swannaton Road's hairpin*: a true difference of up to 3.3 m between two roads 5 m apart. It is now a
     stone wall and not a sheet of earth: any face more than 0.9 m high is stone, wherever its road began.
   - With these, a face is drawn on every step whose edge stands over the ground, down to the lowest ground of
     that step (it was drawn only between two readings that both stood over it, which is most of the old "high"), and a
     pavement that stops has an end.
4. **A door on a ramp.** `rampDoorBayOn` (`src/render/fabric/bays.ts`). A house with no level bay on any street wall has
   its door in the bay where the street comes nearest its ground floor from below, with up to 1.5 m of steps: where the
   ground crosses the floor if it does, else where the fewest steps are wanted. The steps are the wall shader's, now
   drawn down to the street under each of them (`facade.ts`). 67 houses take it; 65 of them had no door.

## The audits

| Ways audit (m) | Before | Now | | | Before | Now |
| --- | --- | --- | --- | --- | --- | --- |
| buried | 1,245 | 599 | | thick | 5,404 | **7,006** |
| of it road | 962 | 345 | | of it road | 2,787 | 3,977 |
| buried edge | 2,302 | 1,594 | | of it path | 2,616 | 3,029 |
| of it road | 1,261 | 609 | | thick over 1 m | 3,127 | 3,905 |
| high | 3,826 | 734 | | gap | 479 | 445 |
| high over 1 m | 351 | 117 | | step | 116 | 72 |
| high and thick | 9,230 | 7,740 | | hole | 110 | 108 |

**Doors**, by house (5,999 drawn, terraces house by house): with none at all, 4,042 before and 3,978 now; in the
towns 459 before and 421 now (of 1,199). No house in the towns lost its door. One outside them did: a detached
block at (651, 408) behind Kingswear, off any street, whose ground fell 0.1 m below what the plain rule allows. The
Warfleet house (3526) has its door again; that came of the ground (items 1 to 3), which gives it a level bay, and not of
the ramp rule. I have no picture
of its door: no eye I tried on it was clear of trees and neighbours.

## The trial bake (files put back, not committed)

`npm run bake:diff`: **19,391 cells in all**, nearly all lowered, wherever a road or a path runs:

| Grid | Cells | 20 m squares |
| --- | --- | --- |
| town (0.5 m) | 6,409 | 81 |
| kingswear (0.5 m) | 4,219 | 44 |
| harbour (2 m) | 3,728 | 516 |
| north (0.5 m) | 2,224 | 30 |
| college (0.5 m) | 1,910 | 19 |
| castle (0.5 m) | 557 | 7 |
| range, creek, hill (2 m) | 230, 111, 3 | 25, 8, 1 |

Lists: posts 5 of 214, cars 3 of 309 (heights and tilts; none moved in plan), arms 2 of 142, market 14 of 254 and bridges 4 of
236. The five posts, two arms, and the market's and bridges' things I read had moved by 1 to 5 cm in height.

## Verified

- `npm run typecheck`, `npm run lint`, `npm run build`: exit 0.
- On the committed grids: `vitest run tests/fabric tests/green` with contour, petroxYard, bayards, kingswear*, boatfloat,
  monuments, listed and solids: 224 passed, exit 0.
- With the trial bake in place: File 1 to 8's pilots, m6end, stranger*, firststarts*, openings, filesFeet, photographs,
  monuments, peopleTown, roadTraffic, ferryQueues, tankPatrol, tankEntrance, trains, trainsPilot, listed, townsfolk. The machine
  was shared and loaded, and nine tests in seven files ran past their time limits. I ran those seven files again from
  copies with longer limits (deleted since): 35 passed and **one failed by its own numbers**:
- **`tankPatrol.test.ts`, "goes its round among the traffic and the people", fails on the baked grids** (2 car samples and 3
  walker samples inside the hull's footprint; 0 wanted). It passes on the committed grids. A bus's tail swings into the tank at (-248, 910), and
  walker 249 steps by its bow at (-347, 354). I set the tank out 5, 11, 20, 33 and 47 s later, on this branch baked and on the start of the
  branch (a1c8cf0): here all five pass; there the 20 s one fails (a car at (-267, 721)). So one round in six brushes
  something on either ground: the fault is older than this work, and the bake re-deals which second shows it. I have not
  touched the play or the test. **The lead will meet it after the bake.**
- After merging `origin/main` (6d3c685): type check, lint and build exit 0; `tests/fabric`, contour, monuments, solids and File 5's
  pilot, 125 passed. The bake, the other flights, the pictures and the budget are from before that merge.
- Budget (`tools/budget.cjs`), calls unchanged, triangles before and after, all under the suite's caps: roofs view 8.55 to 8.56 M on Balanced and
  3.53 to 3.54 M on Smooth; File 6's opening 13.34 to 13.36 M and 3.78 to 3.79 M. The geometry takes 2 to 3 MB more. Load time was
  not measured, nor was any browser suite run here.
- Pictures, before on the left: `docs/screenshots/hollows/`, seven places on both presets (`high`, `smooth`), all looked at. The hairpin's are taken with the woods hidden, as nothing of it is seen through them.

## Pins moved

- `tests/fabric/wayAudit.test.ts`, `NOW`: every count to where it is now. All fell but **thick** (all, road, path, over
  1 m) and **gap on paths** (96 to 99 m: slivers that were read as a high edge). The reason is written beside them.
- New: the castle lane has no turf within 6 m of (492.6, −668.7) and buried road is at most half of 962 m; the three
  steep places' limits; every end on a road's middle within 6 cm but the four (`roadJoints.test.ts`); the ramp doors
  and the Warfleet house (`facadeAudit.test.ts`).
- `sunken`, `contour`, `roadAudit`, and the old pins of `facadeAudit` and `roadJoints`: not touched, all pass.

## Decisions

- **D212, thick for buried and high.** The brief allowed "high" and "thick" a rise of a tenth of what "buried" fell. High
  fell 3,092 m, thick rose 1,602 m. Built: an edge that stood over nothing has a wall, and an upper road stands on its
  wall down to the lower one, where a wedge of turf lay on that road's tar. I recommend keeping it. The alternative is
  a battered bank for carved roads, as the draped lanes have; there is seldom room for one between two of Kingswear's roads.
- **D213, stone from 0.9 m.** Any face more than 0.9 m high is stone. I recommend it: tall earth faces read as cardboard.
- **D214, Sandquay's four lanes** stop under Sandquay Road's wall. Recommended: leave them, or let the lead stop the
  drawing from carrying them on to the road, which changes a line in plan and so re-deals the traffic.
- **D215, turf left on some lower edges**, rather than upper roads in the air (the 0.1 m limit). Recommended.
- **D216, doors on a ramp: up to 1.5 m of steps**, drawn on the wall's face like all this town's steps, not solid. Recommended.
- **D217, houses off any street** keep the old rule, so many have no visible door. Given the ramp rule as well, 239 more would
  have one. Tried, and left out as beyond the brief.

## For CLAUDE.md (proposed)

> - **The ground is cleared from the tar after it is carved, and an edge that stands has a wall.** The town's ground is
>   straight triangles between points 4 m apart, so two roads a storey apart in one cell, or a hollow in one road, put turf
>   over tar though every point is right. `RoadNetwork.clearStrips` (`src/render/roads.ts`, after `clearTar`, in
>   `src/render/dart.ts` and in the tests' real town) lowers the triangles' corners by the least that clears the strip as
>   drawn; a point that is another road's own ground gives 0.1 m only (`STRIP_HELD_M`: without that Kingswear's contour
>   roads stand in the air). `meetRoadEnds` brings an end that lies on another road's middle to that road's level, except
>   where only the drawing carried it there (`carriedEnd`: four lanes at Sandquay). A road's or a path's face is drawn
>   on every step whose edge stands over the ground and is stone above 0.9 m (`EARTH_FACE_M`). A change to any of it is a
>   bake. `tests/fabric/wayAudit.test.ts`, `roadJoints.test.ts`; `WayAudit.readings` says where every metre is.
> - **A house on a ramp has steps to its door** (`rampDoorBayOn`, `src/render/fabric/bays.ts`): where no street wall has a
>   level bay, the bay where the street comes nearest the floor from below, 1.5 m of steps at most. `DartScene.rampDoors` lists them.

## Handoffs and what is left

- No `// handoff:` in the code. Outside my ground, item 4 needed `src/render/dart.ts` (where doors are chosen) and
  `src/render/fabric/facade.ts` (one line: the steps' foot), and `tests/fabric/facadeAudit.ts` (it reports the ramp doors).
- The tank's round, above: for whoever has the play.
- Left: 345 m of buried road and 609 m of edge, mostly on lower roads beside upper ones; 254 m of buried footpath
  and 985 m of its edge, hardly touched (the clearing is for roads); rock-coloured slopes beside the path up from Above Town.
- Commits end with the attribution lines this session's harness gives (Claude Opus 5.6), not those of the task message.
