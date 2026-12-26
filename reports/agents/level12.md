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

