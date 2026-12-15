# Agent kingswear6: Kingswear's track plan, and Spittis Park and Orchard Terrace (O-62)

Brief: `reports/agents/briefs/kingswear6.md`. The owner's notes: "Train lines are not drawn or configured correctly.",
"The train station and platform area are not drawn correctly.", and the contour roads in detail. Research and every
letter (V verified, E estimated, A assumed): `docs/1967/kingswear6.md`. Pictures: `docs/screenshots/kingswear6/`.

## O-62 first (its own step)

Commit 25b3c59 on `agent/kingswear6-spittis` (off main 3765222, mergeable alone; merged into this branch too). Spittis
Park (#3773, k 3684) is twelve houses of the 1930s in three hipped blocks of four stepping up the bank
(`KINGSWEAR_HOUSES`), and Orchard Terrace, the owner's Orchard Park (#3759, k 3670), five houses on one level; both are
lines of `src/render/fabric/listed.ts` (`thirtiesTerraces`): roughcast, red tile, canted bays and paired door hoods
(solid), front gardens with walls, gates and steps (drawing only). Nothing of `KINGSWEAR_LATER` was put back; no
building renumbered. Trial bake: 343 cells of the harbour grid in 12 squares round the two outlines, nothing else, no
list; full `npm test` on it 194 files, 1,683 passed. Assumed: twelve houses, tile, colours, bays and hoods, the stepping,
the gardens' depths. The lead then took it to main as 51e3342 with his own part on top (gardens on the drawn ground,
Orchard Terrace's garden 7.1 m deep, not my 10.8, which stood across half the road; paired doors under a hood; greyer
paving and walls), merged here as 5ef0198 with his side kept.

## The track: before and after

| What | Before | Now |
| --- | --- | --- |
| Release road | 3.06 to 3.12 m off platform 1's road, through the shed's outer wall for 31 m | 3.4 m centres from the crossover to the bridge |
| Crossover | A straight diagonal | Two eased turnouts of about 1 in 7 |
| Wharf-side road | 1.61 m from the release road, joined to nothing | Eases in to 3.4 m and into the release road by a turnout |
| Yard | A fan of four, one beginning in mid-air, crossing at 10 to 25° with no points | Three spokes off the turntable's rim (1904 and 1960 sheets), each to a buffer stop |
| Wharf line | Joined nothing | Round onto the wall's line and into the release road (radius 150 m) |
| North of the creek | Three of today's roads beside the running line | One: the Hoodown road, out at (229.7, 408.6), back in at (233.2, 590.0) |
| Corners | Kinks to 24.6° | Eased; every laid road 100 m radius or more (wharf-side 78 m) |
| Buffer stops | None | At every unjoined end except the turntable's |
| Turnouts | Two sets of sleepers through each other | Long timbers under both roads where centres are under 3 m; check rails |

The 1967 roads are laid by rule in `src/render/layout67/kingswearRoads67.ts` (`roads1967`, `TURNTABLE_67`) and built by
id in `kingswearTrack.ts`; the drawing of turnouts is in the vendored `src/render/railway.ts` (`findTurnouts`,
`turnoutAt`, `checkRails`, marked `Gull Britannia (kingswear6)`), and `RailLine` has an `id`
(`src/sim/env/railway.ts`). The trains run on the new roads: the run-round goes main, crossover, release, over the
bridge, the Hoodown road and back; the envelope table in `reports/agents/trains.md` is rewritten for it.

Moved for it, each the least it takes: three yard lamps (2.8 m from every road), two discs (1.8 m), platform 1's
starter (to the river side of the release road, 2.6 m), the home bracket (1.5 m west), the signal box (0.2 m west of the
1904 sheet's "S.B."), the survey's goods-yard station (onto the stored van on carriage siding 1: `src/gull/game/survey.ts`),
wagons and yard things onto the new roads.

Free water at the wharf: this round put nothing in or over the water. The jetty (`WHARF_JETTY`, kingswear3) and the
wharf wall are as they were; on the wharf only the rails and the wharf road's crates (moved 19 m along it) changed. I
did not measure the free water along the wall for a patrol vessel: whoever berths one should take the jetty's T-head and
the moorings' swings (`tests/gull/afloat.test.ts`) as the limits. No crane was added, so no `Machine`.

## Verification

On the branch after merging main ef30e6b (888954b): type check 0, lint 0, build 0.

Trial bake (build, `bake:collision`, `bake:diff`, build, `npm test`; then `git checkout -- public/geo`, nothing of it
committed):

| Grid | Cells changed | Where |
| --- | --- | --- |
| kingswear (0.5 m) | 12,063 in 49 squares | The yard and the throat: (240, 280) 803 cells, (240, 260) 768, (120, 160) 655, (220, 260) 635, (160, 200) 623, (140, 180) 612; wagons moved onto the spokes (up to ±3.9 m), lamps, discs, the ballast of the new roads (±0.3 m) |
| harbour (2 m) | 1,772 in 119 squares | e 40 to 300: the same yard under the kingswear grid, and the running line eased north of the creek to n 600 (±0.5 m) |
| creek (2 m) | 127 in 57 squares | The running line's eased corners up the east bank, ±0.18 m at most |
| town, north, college, castle, range, hill | 0 | |
| Lists | `posts` (202, the same count: the moved signals, discs, lamps), the scenery's `station` (10 of 57 shapes, 34 of 587 things) | No `cars`, `moorings` or `vessels` change: the traffic is not re-dealt |

`npm test` on it: 195 files, 1,689 tests, 1,688 passed. The one failure is
`keptcolour.test.ts` (File 5's crossing) timing out at 60 s on this shared machine; run alone it passes (8 of 8, under
two minutes). On the bake before the ef30e6b merge, the same timeouts hit trains, monuments, peopleTown, tankPatrol and
keptcolour; run again together they passed but keptcolour, which passes alone. `motors.test.ts` passes: the GAZ-69 at
(55.25, 55) did not need moving (only rails changed, no driven road).

One test was changed: `tests/ground/courses.test.ts`, "lie along the rails in Kingswear's yard": the yard's roads are
now spokes of the turntable 15° apart, so a point 6 m off one is as near the next, and four of twelve points lay along
the neighbouring spoke. A point now passes if its course is within 0.2 rad of any rail within 8 m. Note that the test
checks only twelve points: the eased running and platform roads are in pieces under 8 m, which it skips.

Pictures, 960×540, before and after, balanced and performance (`?quality=low`), ten views:
`docs/screenshots/kingswear6/track_v01..v10_*`. Seen: the turnouts' long timbers and check rails, the three spokes off
the turntable with their wagons, the release road clear of the shed's wall, buffer stops, the Hoodown road beyond the
bridge.

Budget (`tools/budget.cjs`), all passes together:

| View | Balanced calls / triangles | Performance calls / triangles |
| --- | --- | --- |
| s06_kingswear_station | 852 / 6.58 M (docs/perf: 899 / 6.75 M) | 440 / 3.03 M (452 / 2.99 M) |
| g2_kingswear_yard | 848 / 6.44 M | 447 / 2.86 M |

The railway's own group is 39 to 51 calls and 159 to 161 k triangles in the main pass (balanced), 81 to 82 k
(performance). Load to the title screen, three runs on the built site: median 22.1 s (21.9 to 26.7) on this shared
machine. The `budget` e2e suite: 32 of 32 passed (File 6's opening at 13.63 M triangles against its 13.90 M cap).

## Handoffs

- `src/render/dart.ts`: `railway: f.railway?.lines` handed to the landmarks (`// handoff: (kingswear6)`), so the yard's
  roads, stops and wagons follow the plan of 1967.
- Vendored: `src/render/railway.ts` (turnouts), `src/sim/env/railway.ts` (`RailLine.id`), both marked.
- `src/gull/game/survey.ts`: the goods-yard station moved (above).
- `reports/agents/trains.md`: the envelope table.

## What is left

- The station building, the platforms' faces and the canopy were not redrawn this round (item 3): the time went to the
  track and to O-62. The record for them is in `docs/1967/kingswear.md` and the list entry quoted in the research.
- The contour roads (item 4) were not touched beyond O-62; `contour.test` numbers unchanged.
- Waterhead and Hoodown (item 5): only the Hoodown road.
- No source of the 1960s counts the yard's roads in June 1967; three spokes is the 1960 sheet's (E).

## For the owner

- Spittis Park as twelve houses, and red tile on both terraces: say if either is wrong.
- The yard of 1967 as three spokes of the turntable and one road beyond the creek (after the 1960 sheet): goods ended
  in June 1965, so a yard emptier still may be truer.
