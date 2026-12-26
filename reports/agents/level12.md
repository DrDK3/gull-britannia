# level12: a row on level ground is drawn as its houses

The twelfth review's H-1 (`reports/agents/briefs/level12.md`), on `agent/level12`. **It needs a bake.** The grids are untouched
here, so every test below ran over the old roofs.

## What was done

| Part | Outlines cut | Houses made | Kept whole by name | State |
| --- | --- | --- | --- | --- |
| 1. Townstal and the hill, e < −1000 | 161 | 618 | 7 | Done |
| 2. Upper Dartmouth, −1000 to −720 | 12 | 41 | 10 (the College's 7, a house, a barn, a flat block) | Done |
| 3. Everywhere nearer | 40 | 151 | 23, four of them for a file's point | Done |
| All | **213** | **810** (they were 213) | 40 | |

The town has 6,555 houses for 5,958. The rule and the names with a reason each are in one file, `src/render/fabric/levelRows.ts`.

- **Widths.** The six-inch sheet of about 1960, read by eye, has Townstal's blocks with their gardens: 14 to 17 m in two gardens,
  24 m in four. So an estate's row is cut 5 to 8.4 m a house, even numbers before odd (`ESTATE_WIDTH`): 40 pairs or so, the rest
  mostly fours and sixes. Below the hill, 4.2 to 8 m and any number (`STREET_WIDTH`). The kind is read; each count is a guess.
- **Heights: a row stands exactly where its long house stood.** Kingswear's way (the row set by its street, two storeys at least)
  raised roofs here by up to 5.9 m where a road runs behind. So a new option, `stand` (`src/render/fabric/terrace.ts`), keeps the
  outline's base, eaves and ridge, and `standOf` in `src/render/dart.ts` fits the outline to its street once for all its houses.
- **One floor a row**, where most of its houses have a way in (up by 1.5 m at most, no row of windows lost). By `walls12`'s rules
  665 of the 810 have a door; with the floor left at the long house's, 472 had. Rows with two rows of windows: 435 houses of 810.
- **Cut square.** The rule's cuts follow a line between the end walls' middles, and a stepped end sent them askew by 15° and more.
  `square` cuts across the long walls; a short outline whose house would not fill 0.8 of its box is left whole.
- **Paint** by `rowPaint`, walling and roof by the terrace's rules. Below the hill there is a stack on each party wall, by the rule that was there; at Townstal two houses
  share one (`paired`), of one pot or two, and on Smooth it is a shaft and a cap.
- **Nothing hung floats.** Dartmouth keeps the default 25 m anchor margin: seven outlines are whole for it (four would be cut at 3 m).

**Kept whole at Townstal:** 1244, 1246, 1278, 1292 (blocks 9 to 10.6 m deep), 730 (one of four alike) and 1303 (58 m, beside the works), none
on the sheet; 1559, one house of sixteen corners. **Upper Dartmouth:** 2068, 2101, 2114, 2115, 2186, 2318, 2319, 2323 (the College's);
2071 (one house); 2236 (a barn). **Nearer:** 2283, 2325, 2429, 2454, 2650, 2877, 2887, 2892, 2907 (H-6), 2999, 3146, 3179, 3183, 3377, 3506,
3549, 3550, 3635, 3773, 3922: a wall, an outbuilding, a works, the front of something larger, or one house.
**For a file's point (D395):** 2899 (15.7 m from File 6's nest perch), 3096 (11.4 m from File 3's opening), 3105 and 3121 (18.9 and 10.4 m from
File 6's office perch).

**Seven flat tops were cut** (1086, 1088, 1110, 1432, 1944, 1971, 2025): long hatched rows with garden plots on the sheet. They have pitched
roofs now, the old flat top half way up the slope.

**What `level` still does not cut, in play** (`tools/review12/level.ts` on the new census): too small 1,175; class 118; shape 112; named 102;
bends 77; anchor 7; deep 4; no clean cut 7; steep 3; perched 2; and 52 it would cut and this does not: the 40 above and 12 whose houses
would not be square. Some 529 more outside the play area stay whole: nobody comes near.

## Proof that nothing else moved

- **Numbers:** `streets67.test.ts` reads a level row as the one building it was, and its hash of every house's number, place and part is the
  one it had. **Shops:** the same 150.
- **People, benches, crowd's props, parked cars, walkers, the dressing, every scenery list and the ground** (222,588 points): the same
  hashes on the base and here, on both presets. So no shelf moved. The trees' plan reads the same outlines, picture and ground.
- **Houses:** 4,844 outlines have the same walls, roof and stacks, and every eaves but the seven flat tops' is where it was.
- `housesSame`: walls and roofs 318,300 to 339,276 vertices, stacks 1,181,574 to 1,173,150, details unchanged.

## What the bake will change

382 squares of 20 m: 299 at Townstal, 23 in upper Dartmouth, 60 nearer.

- **Townstal** (−2,210 to −1,000, −800 to 1,000): slopes move by a few centimetres, but at the seven flat tops the ridge goes up
  and the eaves down by 1.2 to 1.65 m: most at (−1500, 420), (−1120, 460), (−1160, 180), (−1920, 240), (−1910, 200), (−1840, 200) and (−1030, 270).
- **Upper Dartmouth:** by 0.2 m at most, but where a hip is now a gable.
- **Nearer:** 0.3 m at most but at hips that are gables: (−600, 420) +1.4; (−390, 640) +1.9; (−170, −370) +2.4 and −2.5; (−260, −260) +0.7 and −1.2;
  (460, −100) −0.7.
- **Stacks:** 517 new and 490 gone, one cell or two each, their tops 0.9 m over the ridge: 329 and 393 at Townstal, 41 and 24, 147 and 73.
- **Near a file's point: nothing within 25 m.** Nearest: 3146's neighbour 3143, 52 m from the wing's roof (File 4), its new stacks 54 m off
  at 14.9 m; 3011, 73 m. None stands under the wing's look to S-197's berth (the rows are south of it), Sgt Sorokin's sweep, the bank's flat
  to the tower, the Custom Houses or the parade. No ridge by the river is higher than it was: 3019's 27.4 m, the highest, stood before.

## Load, budget and gate

CI's own suites on the base (`b27e6d0`) and here (`5ad0173`). No cap raised, no new material or program.

| | Base | A stack on every party wall | As built | Cap |
| --- | --- | --- | --- | --- |
| Smooth, vertices at the title | 7,468,439 | 7,528,085 | **7,498,859** | 7,730,000 |
| Geometries, programs at the title | 1,573, 55 | 1,576, 55 | 1,576, 55 | 1,726, 56 |
| Balanced, File 6's opening, triangles | 13.85 M | 13.92 to 13.93 M (**failed**) | **13.88 M** | 13.90 M |
| Balanced, File 1's opening | 11.36 M | 11.39 to 11.41 M | 11.38 M | 11.65 M |
| Balanced, the roofs, oblique | 8.57 M | 8.63 to 8.67 M | 8.59 M | 8.80 M |
| Balanced, the lower ferry | 8.47 M | 8.50 to 8.51 M | 8.49 M | 8.75 M |
| Smooth: roofs, ferry, File 1, File 6 | 3.53, 3.99, 3.98, 3.91 M | 3.55, 4.00, 3.98, 3.92 M | 3.54, 4.00, 3.98, 3.92 M | 3.65, 4.15, 4.20, 4.05 M |

- **Part 1 alone, step by step on Smooth**, reckoned from the town built without a browser and not read at the title: about +97,000 with
  its stacks at full detail, about +28,000 with them plain. Both fitted under the title's cap. It was Balanced's File 6 that did not
  hold them, so Townstal's houses share stacks on every preset. **File 6's opening has 0.02 M left:** the next sitting must take before it adds.
- **Load:** CI's title came up in 22.3 s before, then 15.9, 23.1 and 19.7 s here: the machines differ by more than any change. The builder's
  own share was 243 ms before, 189 to 226 after. Not measured on this machine: other agents held the browser.

## Tests

On CI, the whole of `npm test` in five parts (321 files, all passed), type check, lint, build and all eighteen browser suites.
Here, each alone, exit 0: `level12` 9, `housesSame` 1, `streets67` 8, `walls12` 6, `facadeAudit` 14, `sunken` 2, `sideWalls` 8, `wallPlan` 7,
`hillCut` 6, `listed` 12, `blocks` 6, `sandquay67` 11, `kingswear4` 6, `kingswear5` 7, `townsfolk` 10, `streams` 4, `peopleTown` 6, `solids` 24, `tankPatrol` 11,
`roofs12` 8, `roofs` 4, `terrace` 15, `wayAudit` 7. New: `tests/fabric/level12.test.ts` (the counts by place, houses inside their outline and under
its number, one level a row, no ridge raised, a pair's one stack, and every outline kept whole by name). **Not run: any test on new
grids.** After the bake the scripted flights want their usual run.

Handoffs, each marked: `few` in `roofscape.ts`; `HouseBuilt.stand` in `streets67.ts`; `tests/fabric/facadeAudit.ts` (the corner between two houses of a row is
not a window grid that starts again) and `sunkenAudit.ts` (a row counts once, as it did). The last two change how an audit counts, not its caps.

## Pictures

`docs/screenshots/level12/`, `<view>-<before|after|smooth|ultra|night>.jpg`: ten views before and after on Balanced from the same eyes
(the review's four perches; a street, a yard, a flat top, a gull's height over Townstal, one view of upper Dartmouth and one of
Sandquay), four on Smooth, one on Ultra, two after dark. Looked at, all 27: the long blocks read as rows of houses from the ground
and from the air on each setting; no gap at a party wall, no floating stack. The small drawn things of a yard (a step, a bin, a
coal bunker, a washing line) now stand at the new doors: drawing only. "Before" is the lead's branch at `d40133b`; "after" has
`554081f` merged as well, so the crews afloat are in it.

## What still reads as a model

- Townstal's bungalows in steps and L-shapes (k 555, 734, 1556, 1570, 1571, 1573) are still one building each: the rule cannot cut them.
- A row has one ridge and one eaves, since it keeps the long house's: its houses differ by paint, door and stack alone.
- From a perch the hipped bungalows of Townstal's middle (`estate_perch`) are now what a stranger sees first: wide, alike and in open grass, with no
  garden walls or hedges between them (H-2's ground, not begun).
- 145 of the 810 houses have no door, for want of ground near their floor; 375 have one row of windows, because the data gives them one.
- The flat blocks k 730 and k 1303, and H-6's, are still plain boxes.

## For `CLAUDE.md`

> - **A row on level ground is drawn as its houses, at the heights its long house had.** `levelRow` (`src/render/fabric/levelRows.ts`) gives the terrace rule `level` for every outline in play outside Kingswear: an estate's widths at Townstal (e < −1000: pairs and fours, 5 to 8.4 m a house) and a street's elsewhere (4.2 to 8 m), cut square to the long walls (`square`). 213 outlines are 810 houses. `stand` keeps the outline's base, eaves, ridge and floors: `standOf` (`src/render/dart.ts`) fits the row to its street once, and lets its one floor up by 1.5 m at most where that gives more houses a door. Kingswear's rows do not use it. An outline that must stay one building (a works, the College's, a block of flats, one house, or a row with a file's point within 25 m) is named in `KEPT_WHOLE` with why. No building is renumbered, and the people's, dressing's, traffic's and trees' plans do not know of it. A pair at Townstal has one stack (`paired`), on the wall between, because File 6's opening on Balanced has 0.02 M triangles left under its cap. Roofs and stacks are in the grids, so a change to any of it is a bake. `tests/fabric/level12.test.ts` holds it, and its counts by place are pinned.
