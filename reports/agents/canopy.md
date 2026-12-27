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

@@TABLE@@

- **Title on Smooth** (`gate`): 7,508,751 vertices of 7,730,000; 53 programs of 56, as before. No cap was raised.
- **Texture units:** the close trees with leaves use 7 and the hedges 8 at most on Balanced, of the 16 that every card must have. One sampler more than before in each on Balanced and Ultra, none on Smooth.
- **Texture readings a pixel:** at most three more on a sprig's pixel, on a near hedge's face and on a near crown's lumps; at most two on a blade. None on Smooth.
- **Instructions on Smooth (E):** about three more on a near crown's pixel. The bark's ridges and the ivy are dearer, up to four readings of the noise more, on a near trunk's pixels only.
- **On the card:** the leaves' sheet is 5,592,404 bytes with its smaller copies, on Balanced and Ultra only.
- **Load to the title**, median of three here: 20.6 s before, 20.9 s after. The runs of each spread by about 1 s and 0.5 s, and Noss is in the second.
- **Not measured:** a frame's time on a real graphics card. All of this ran on a software renderer.

## How it was checked

@@CHECKS@@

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
4. **The hedge's face is flat** seen close along it: sprigs painted on a smooth body.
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
