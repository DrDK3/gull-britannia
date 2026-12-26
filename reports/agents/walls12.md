# walls12: walls, windows and doors after the twelfth review

Branch `agent/walls12`, from `lead/b10`. Brief: `reports/agents/briefs/walls12.md`. Everything here is drawing: no height, outline, roof or solid moved, so **no bake**.

## What was done

| Part | State |
| --- | --- |
| 1. H-3, the slab (k 3083, k 3082) | **Done.** Both have rendered walls, rows of sashes, a string at each floor and a door to the river. `src/render/fabric/ownWalls.ts` |
| 2. H-17, brick heads | **Done.** `brickHeads` (`listed.ts`) asks the ground along the wall, as the wall's own windows do, and leaves out a head whose window the ground has reached. The other line that uses it, k 3820, still has all 20 of its heads, with their jambs; the Almshouses lose 11 of 18 on the upper road's side and none on the other |
| 3. H-14, slate to the pavement | **Done by rule.** A wholly slate wall that no list entry speaks of is slate from the first floor up, gables and blank ends too |
| 4. H-4, one row of windows | **Done for 196 houses** (below) |
| 5. H-8, no way in | **Done in the main** (below) |
| 6. H-10, inns | **Done, all eight.** `src/render/landmarks67/innFronts.ts` |
| 7. Single houses | **Nothing taken.** k 2898 is now a bank by `trades2`'s work. Above Town's run is `blocks`'s. k 2980 and k 2978 do show three rows to the Quay: the census counts from the street behind, a floor up |

### Counts, before and after

By the review's own census (`tools/review12/census.ts`), the same filter both times.

| | Before | After |
| --- | --- | --- |
| Buildings of 40 m² or more with no door on any wall (of 2,012) | 1,091 | 249 |
| Houses with 3 m or more of street front and no door on it (of 1,057) | 133 | 94 |
| Houses with 4 m or more of wall and one row of windows | 366 | 128 |

- `lead/b10` at 441d2a6 (with `blocks`) was merged afterwards, and the after figures on that tree are 250 of 2,020, 95 of 1,060 and 128.
- The last row's filter is wider than the review's, which found 202: I could not reproduce that number exactly from its text. Compare the two columns, not the review's figure.
- The census reads one piece of a wall in several, and does not know a door drawn by a landmark's kit. So 94 is a little high: four of them are inns whose door is now the kit's, five are listed shops with the shop's door on another wall or piece, and three more have a door on another piece of the same front (k 2980, 1165068, 1233349).
- **Why the rest have no door.** Street fronts: 64 have the ground over the floor along the whole front (often a road metres above), 9 stand more than 1.9 m over the street, 8 have no level place for a step, one is too short. All walls: 104 ground over the floor, 57 too high over the ground, 34 a neighbour or a gable's stack in the way, 24 too steep, 17 under 2.4 m to the eaves.
- **Why the rest have one row.** 89 have 4.0 to 4.35 m of wall, which will not take two rows at 2.4 m. 39 are taller: their floors are given by a street or an entry, or a second row would have put them out of line with the house beside.
- Kingswear's terrace over the yard (k 3646): 4 street doors of 13 before, 10 now by the census (one more, before and after, is on a piece it does not read). Warfleet's k 3595 and k 3600 each have one on their road.

### Rules added

- `lowStorey` (`streetFit.ts`): the storey comes down to 2.4 m at the least where that makes a second row, or the data's own count.
- `wayIn.ts`: a door for a house the older rule left without. A street wall first, then the wall nearest a way. Never into a bank, over the tide, on the railway, through a neighbour, or behind a bay. Up to 1.5 m of steps, 1.9 m on a street.
- `doorLevel`: a house on no street has its ground floor let up to the grass at its door by 0.9 m at most.
- In `dart.ts`, a house whose road runs a floor over or under the data's base has its door a floor up or down on the same storey lines, if that puts nothing out of line.
- `RowIndex.outOfLine` (`rows.ts`) is asked before any of these: storeys already in line with a built neighbour are not moved out of it.
- `KIT_DOOR` (`ownWalls.ts`): the wall draws no house door on the front of an inn.

### Listed lines and slate

Two lines changed, because their entries say "above": No. 35 Newcomen Road (k 3355) and No. 34 Clarence Hill's east end (k 2472). The others keep a wholly slate wall, because their entries say slate-hung and give no limit: k 3287, 3264, 3504 (south end), 3820, 3057, 3033, 2728, 2734, 2700, 2699, 2906, 2849, 3276, 3246, 3247, 2539, 3134, 2159, 3197 (front), 2747.

## Guessed, and how sure

- **The slab (D376): a guess.** Nobody at hand knows what stood there in 1967. Being a rendered store let as rooms is only the plainest reading of the two outlines.
- **Which bay each inn's door is in, the paint and the window sizes (D380): guesses.** That an inn had a wide door and frosted lower panes is general knowledge of the period, not a source for these eight.
- **Second rows (D377) and doors (D378): rules, not records.** Any one house may be wrong.

## Proof that nothing solid moved

`tests/fabric/housesSame.test.ts` (the hash of every house's shape) and `tests/gull/solids.test.ts` pass. No file under `public/geo/` is touched.

## Two tests whose measure changed

- `tests/fabric/facadeAudit.ts`: two houses on the same storey lines whose ground floors are a whole storey apart now count as in line. Without this, Kingswear's terraces with a door a floor up were counted as four faults though their windows are level. No cap was raised.
- `tests/gull/inns.test.ts`: expects the new fronts, and now checks that none of the eight has a house door left on its front.

## Figures

Before is `lead/b10` at b58a8df on this machine. After is the merged tree, so it holds `trades2`'s and `blocks`'s work as well as mine: `budget` and `gate` from CI run 51917688323, the load from this machine. Every cap holds and none was raised.

| | Before | After | Cap |
| --- | --- | --- | --- |
| Smooth, triangles: roofs / ferry / File 1 / File 6 | 3.55 / 4.05 / 4.03 / 3.93 M | the same | 3.65 / 4.15 / 4.20 / 4.05 M |
| Smooth, draw calls | 401 / 645 / 569 / 437 | 403 / 648 / 570 / 442 | 435 / 730 / 595 / 520 |
| Balanced, triangles | 8.59 / 8.49 / 11.47 / 13.70 M | 8.61 / 8.49 / 11.51 / 13.73 M | 8.80 / 8.75 / 11.65 / 13.90 M |
| Balanced, draw calls | 901 / 1228 / 1577 / 1713 | 904 / 1232 / 1587 / 1727 | 1000 / 1370 / 1750 / 1990 |
| Vertices at the title, Smooth | 7,684,814 | 7,690,106 (5,292 more, all agents) | 7,730,000 |
| Programs | 55 | 55 | 56 |
| Load to the title, median of three | 17.5 s | 15.8 s (the machine was quieter: not a gain) | |

## Tests

Each run alone, on the merged tree; all exit 0.

- `tests/fabric/housesSame.test.ts`: 1 passed
- `tests/fabric/facadeAudit.test.ts`: 14 passed
- `tests/fabric/streets67.test.ts`: 8 passed
- `tests/fabric/sideWalls.test.ts`: 8 passed
- `tests/fabric/streetFit.test.ts`: 8 passed
- `tests/fabric/terrace.test.ts`: 15 passed
- `tests/fabric/trades67.test.ts`: 8 passed
- `tests/fabric/shops.test.ts`: 6 passed
- `tests/fabric/nearThings.test.ts`: 13 passed
- `tests/fabric/wallPlan.test.ts`: 7 passed
- `tests/fabric/keepStoreys.test.ts`: 3 passed
- `tests/fabric/sunken.test.ts`: 2 passed
- `tests/fabric/walls12.test.ts`: 6 passed
- `tests/gull/solids.test.ts`: 24 passed
- `tests/gull/listed.test.ts`: 12 passed
- `tests/gull/signsFit.test.ts`: 12 passed
- `tests/gull/bays.test.ts`: 10 passed
- `tests/gull/fronts.test.ts`: 9 passed
- `tests/gull/landmarks67.test.ts`: 6 passed
- `tests/gull/oldtown.test.ts`: 3 passed
- `tests/gull/kingswear4.test.ts`: 6 passed
- `tests/gull/kingswear5.test.ts`: 7 passed
- `tests/gull/finish.test.ts`: 8 passed
- `tests/gull/market.test.ts`: 8 passed
- `tests/gull/inns.test.ts`: 6 passed
- `tests/gull/steamPacket.test.ts`: 4 passed
- `tests/gull/photographs.test.ts`: 24 passed
- `tests/gull/camera.test.ts`: 27 passed
- `tests/gull/townsfolk.test.ts`: 10 passed
- `tests/gull/streams.test.ts`: 4 passed

`npm run typecheck` and `npm run lint`: exit 0. I did not run the full `npm test` here; CI does.

## Pictures

`docs/screenshots/walls12/`: `before_*` and `after_*` from the same place on Balanced, `smooth_*`, `ultra_*`, `night_*`.

Looked at on Balanced and Smooth, on Ultra (the Embankment and two inns) and at night (the Embankment and three inns). At night the frosted panes and door lights of an inn glow with the town's windows. They are flat white, as all lit windows are (H-15). The Market Inn has no before picture (my first camera stood inside a roof), and a beam crosses the after one.

## What still reads as a model

- A second row on a house with high ground before it has short windows at the foot (`after_c_council_b`). They are true to the ground, but look like cellar lights.
- A house with a 2.4 m storey has a door 1.71 m high beside people of 1.7 m.
- k 3278 and k 3279 are slate only on their top floor or two as seen from below, since the storeys are counted from Newcomen Road above them.
- Kingswear's terrace over the yard: its back (`w_kwterr2`) is still one long wall with few openings.
- The Ship in Dock has one broad window, not two: Ridge Hill has risen past the second. The Dartmouth Arms has one because its front is 3.8 m wide.
- An inn's lit panes at night are flat white slabs.
- The eight inns share one pattern of door and window.

## Handoffs

None marked `// handoff:`. Files touched outside my own, each marked `// Gull Britannia: (walls12)`: `dart.ts`, `bays.ts`, `facade.ts`, `wallPlan.ts`, `streetFit.ts`, `rows.ts`, `nearPlan.ts`, `listed.ts`, `inns.ts`, `george.ts`, `surfaces.ts` and `landmarks67/index.ts`.

## For the owner

D376 to D380 in `reports/backlog.md`, built as recommended and open.

## For CLAUDE.md

- **Every house is to have a way in, and the rule asks the ground.** After every house is up, one with no door (or none on its street) is given one (`wayIn`, `src/render/fabric/wayIn.ts`): a street wall first, then the wall nearest a way, up to 1.5 m of steps (1.9 m on a street), never into a bank, over the tide, on the rails, through a neighbour or behind a bay. A house whose door is drawn by a kit is named in `DRAWN` there, and an inn's front in `KIT_DOOR` (`src/render/fabric/ownWalls.ts`), or it gets a second door. A house on no street has its ground floor let up to its grass by 0.9 m at most (`doorLevel`), and one whose road runs a floor off its base has the door a floor up or down on the same lines. A house nobody's street or entry gives its storeys takes them down to 2.4 m where that makes a second row (`lowStorey`, `src/render/fabric/streetFit.ts`). All of it asks `outOfLine` (`src/render/fabric/rows.ts`) first, and is drawing only: no vertex moves (`tests/fabric/housesSame.test.ts`). Hung slate starts at the first floor on any wall no entry speaks of. A big building the rules get wrong is one line in `OWN_WALLS`: the slab on the South Embankment, a guess (D376). An inn's front (a wide door, a light, two frosted windows) is `pubFront` (`src/render/landmarks67/innFronts.ts`), one `pub` a line in `INN_SIGNS`. `tests/fabric/walls12.test.ts`, `tests/gull/inns.test.ts`.
