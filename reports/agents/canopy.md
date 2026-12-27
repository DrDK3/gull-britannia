# canopy: the woods, the hedges and what grows

Branch `agent/canopy`, 27 December 2026. Pictures: `docs/screenshots/canopy/`, before on the left, after on the right.

**Which base.** "Before" is commit 6ba7ac4, my first base (before Noss and before the photographed grounds). "After" is my branch with `lead/b10` merged up to 97c63c0. So where a pair shows bare ground, part of the change in it is `swatch`'s, and the title's vertices rose by Noss's share, not mine: against `lead/b10`'s own 7,508,506 the title now has 7,508,751.

## What was built

| Step | Balanced and Ultra | Smooth |
| --- | --- | --- |
| 1. A crown is leaves | Within 55 m the leaf cards carry sprigs from the photographed sheet, the alpha tested. They fade in by the distance of the tree's foot, from 55 m to 32 m, never by a clock. The faces of a crown's lumps that lie buried in other lumps are gone (188 triangles to 155 for a near broadleaf), and the lumps draw in 14 per cent as the sprigs grow. The lumps carry the same sprigs, dark between them | The same shapes and the same fade, with the leaves the shader has always cut for itself |
| 2. Light in a wood | A tree knows how deep in its wood it stands and is darkened from its head down, at the corners, so a pixel pays nothing. A leaf with the sun behind it is turned to the light and tinted yellow-green. Sycamore, ash or beech goes by the 40 m of wood a tree is in | The same |
| 3. Trunks and the floor | Bark in ridges. Ivy on one tree in three, by place, up to its own height. Leaf litter on a wood's floor | The same, the ivy by noise |
| 4. A hedge is a body | Its face near to is the same sprigs as its shoots. A ragged top, bramble, bracken and ivy on the bank, cow parsley as it was | Shoots and bank plants, the face as it was |
| 5. Grass that stands up | Clumps within 9 m of the eye on fields, verges, churchyards and the castle's turf; bracken in a wood. Up to 2,600 clumps of four cards | Within 5.5 m, up to 640 clumps of two cards |
| 6. The gardens | The Cordylines' dead leaves hang (they were a cone like a lampshade) and the live ones arch. The beds are a low bank cut from the turf, not a cake tin | The same |

Nothing was added, moved or made taller by the plan, and nothing here is solid.

**Until the leaves come.** `Game.bringGrounds` fetches the sheet after the grounds, by the same rule: once the title is up, never on Smooth, on a telephone or for a browser asked to spare data. It is laid as a file starts (`Game.layGrounds`). Until then, and wherever it does not come, a crown is whole, with the leaves the shader cuts for itself: the picture Smooth has.

**Food (O-105).** No grass stands within 0.7 m of anything that lies where it can be picked up. `c11_food_in_grass` has two chips and a pasty in long grass on Balanced and on Smooth, and all three are plain to see.

**Reduced motion.** The leaves, the hedges and the grass stand still.

## Tried and taken out

- **Sprigs on level grids.** They stood in rows, and a crown read as a printed dot screen. Each layer's grid is now turned its own way and one place in eight is empty.
- **The sheet's hazel.** Its leaves are all discs. A beech's sprig stands for it.
- **Grass lit as the ground is.** Against a low sun every clump was dark on a lit field, in frame `x1_low_sun_field`. A blade now turns towards the sun and is lit through.
- **Sheen on the cards.** Towards a low sun it drew every leaf white.
- **Trees in Ultra's occlusion.** That pass draws with a stock material, so it saw each tree unshaped beside the one in the picture and blackened the trunks. Trees are left out of it.
- **The sheet's palm.** It is a fan palm; the Gardens' are Cordylines.

## What it costs

Draw calls and triangles in a whole frame, before to after. The steps were built together after the first, so I have no honest figure for each step alone.

| Frame | Smooth | Balanced | Ultra |
| --- | --- | --- | --- |
| `c1_edge_into_sun` | 229, 1.68 M → 230, 1.59 M | 436, 2.80 M → 437, 2.69 M | 885, 5.60 M → 725, 4.25 M |
| `c2_edge_sunlit` | 230, 1.70 M → 231, 1.62 M | 533, 3.95 M → 534, 3.76 M | 1079, 7.89 M → 876, 5.73 M |
| `c5_hedge_gate` | 310, 2.38 M → 311, 2.32 M | 610, 4.77 M → 612, 4.65 M | 1232, 9.54 M → 1024, 7.23 M |
| `c6_castle_turf` | 679, 4.34 M → 680, 4.15 M | 1219, 8.62 M → 1220, 8.20 M | 2432, 17.23 M → 2181, 13.33 M |
| `c7_gull_meadow` | 220, 1.69 M → 221, 1.63 M | 440, 3.24 M → 441, 3.15 M | 892, 6.47 M → 708, 4.74 M |
| `c9_lane_trees` | 205, 1.78 M → 208, 1.68 M | 416, 3.67 M → 417, 3.40 M | 839, 7.34 M → 721, 5.09 M |
| `c11_food_in_grass` | 873, 4.19 M → 866, 4.18 M | 1411, 7.55 M → 1420, 7.50 M | not taken → 2594, 12.65 M |
| `09_castle_mouth` | 229, 1.90 M → 227, 1.75 M | 472, 4.15 M → 472, 3.84 M | 949, 8.29 M → 804, 5.77 M |
| `10_wood_field` | 194, 1.22 M → 195, 1.18 M | 397, 2.27 M → 398, 2.22 M | 807, 4.54 M → 648, 3.46 M |
| `x1_low_sun_field` | 242, 1.87 M → 243, 1.81 M | 455, 3.52 M → 456, 3.43 M | 905, 6.91 M → 726, 5.15 M |

- **Title on Smooth** (`gate`): 7,508,751 vertices of 7,730,000; 53 programs of 56, as before. No cap was raised.
- **Texture units:** the close trees with leaves use 7 and the hedges 8 at most on Balanced, of the 16 that every card must have. One sampler more than before in each on Balanced and Ultra, none on Smooth.
- **Texture readings a pixel:** at most three more on a sprig's pixel, on a near hedge's face and on a near crown's lumps; at most two on a blade. None on Smooth.
- **Instructions on Smooth (E):** about three more on a near crown's pixel. The bark's ridges and the ivy are dearer, up to four readings of the noise more, on a near trunk's pixels only.
- **On the card:** the leaves' sheet is 5,592,404 bytes with its smaller copies, on Balanced and Ultra only.
- **Load to the title**, median of three here: 20.6 s before, 20.9 s after. The runs of each spread by about 1 s and 0.5 s, and Noss is in the second.
- **Not measured:** a frame's time on a real graphics card. All of this ran on a software renderer. Nor did I time the grass being planned as the eye moves.

## How it was checked

**The browser suites ran on CI**, not here, but for `gate` and `budget` before I began.

| Suite | Before | After |
| --- | --- | --- |
| `gate` | passed (31 of 31, here) | passed |
| `budget` | passed (35 checks, here) | failed once, on its count of photographs (see the marks below); passed since |
| `settings`, `launch`, `a11y` | passed on `lead/b10` at ecc6d84 | passed |

One unit test failed once on CI: `solids.test.ts`, on how long a thousand steps take (457 against a limit of 454). It had passed on the run before, it passes here, and nothing of mine is in what it times.

**Unit tests**, each alone, all with exit code 0: `treeKinds` 6, `treeShapes` 2, `hedgebank` 12, `placeGreen` 10, `shade` 10, `tufts` 5 (new), `finish` 9, `skylight` 8, `grassOver` 4, `photographs` 26, `camera` 27, `m6pilot` 6. `npm run typecheck` and `npm run lint`: 0. In `treeShapes.test.ts` I changed one figure, the near broadleaf's 188 triangles to 155.

**The pictures' builds.** After most of the last pictures I made two small changes: Smooth's crowns less dark, and the grass on a hedge's bank less pale. The pairs those touch were taken again, except Smooth's `c11_food_in_grass` and Ultra's.

I looked at every step on Balanced and Smooth, and on Ultra in the near frames `c5_hedge_gate`, `c7_gull_meadow` and `c9_lane_trees` and the hazy evening `x1_low_sun_field`. At night I looked at `19_m6_night`, from the air over the town only: I took no picture of a near wood or of near grass at night.

**The bake.** I ran none, as told. The bake leaves out the woodland's group, which all of this is in, and takes the trees from the plan, which I did not touch. The Yacht Club's four pines are the exception, baked as drawn: their points are the same, number for number, as before.

## For whoever comes next

- `src/render/green/leafCards.ts` holds the sheet and three ways to read it: `leafSpray` (a card of sprigs), `leafFan` and `bladeFan` (a small card from its foot) and `leafSkin` (over a surface near to). A new shader takes `LEAF_UNIFORMS` and asks `uLeavesOn` first.
- `src/render/green/tufts.ts` holds the grass. `growthAt` says what grows at a place; `Woodland.clear` says what it must stand back from.
- `tools/canopy/eyes.json` has eleven fixed eyes for `tools/cinema/frames.cjs`. Give each its own `fov`: the last one's stays.

`// handoff:` marks left, all `(canopy)`:

- `src/gull/app/game.ts`: the import of `ItemState`, the things grass keeps off, the leaves' fetch, the leaves' laying.
- `tools/cinema/frames.cjs`: waits for the photographs before it takes a picture.
- `tests/e2e/budget.e2e.cjs`: the check on photographs counted five; it now asks for the five grounds and then the leaves.

`src/render/green/ground.ts` (the litter) and `src/render/dart.ts` (the wind's bearing handed to the woods) are changed too, a few lines each.

## What is left, by how much a stranger would notice

1. **Beyond 55 m a crown is still a smooth lump**, and most of the woods in most pictures are beyond it. `09_castle_mouth` hardly changed. This is the largest thing left.
2. **A near crown in full sun** still shows its lumps behind the sprigs, greyer than the leaves.
3. **A wood's interior is dark.** It is meant to be, but no sun flecks fall on its floor.
4. **The hedge's face is flat** seen close along it: sprigs painted on a smooth body. The grass on a far hedge's bank is still a little pale (`10_wood_field`).
5. Not built from step 6: creeper, window boxes and Sandquay's weeds. The plan has no creeper and no window box to dress.
6. The brief asks for clipped garden hedges. The plan has none, only shrubs and painted lines, so there was nothing to clip.
7. The Yacht Club's pines keep their old shape. A bake would buy them needles on their outline.

## For the owner to decide

- **D472, how far leaves are drawn.** Built: 55 m on every preset. Farther costs triangles in every wood.
- **D473, how dark a wood is.** Built: the lower leaves at about half their open light. Darker is truer and harder to play in.
- **D474, ivy.** Built: on one tree in three.
- **D475, how long the grass is.** Built: about 9 cm grazed, up to about 33 cm where it is rank and 65 cm along a hedge.
- **D476, grass about food.** Built: none within 0.7 m of a thing that can be picked up, so a clear ring can be seen in long grass.

## Refused commands

None.

## A paragraph for CLAUDE.md

- **What grows is leaves near to, by one sheet and one rule.** Within 55 m (five under `CLOSE_M`, `src/render/green/treeShapes.ts`) a tree's cards, a hedge's shoots and face and the grass read the photographed sprigs (`src/render/green/leafCards.ts`), fetched after the title with the grounds and laid as a file starts, never on Smooth; until then the shader cuts its own leaves, so both ways must be looked at. A sprig's mean colour is divided out (`LEAF_MEAN`), so the kind and the place give a tree its colour. A tree's depth in its wood rides on `aShape.w` as a fraction under a half (`WOOD_PACK`) beside a pine's missing tier, a whole number; below 0 is the Yacht Club's pines, shaped already. Grass stands only about the eye (`Tufts`, `src/render/green/tufts.ts`), in the hedges' material so that it is no new program, and keeps 0.7 m off whatever can be picked up. Trees and grass are left out of Ultra's occlusion (`noAO`), which draws with a stock material and so sees them unshaped. All of it is drawing only: a change is no bake, but for the Yacht Club's pines. `tests/green/treeShapes.test.ts`, `tufts.test.ts`.
