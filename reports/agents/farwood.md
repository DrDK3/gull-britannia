# The woods beyond the near leaves (agent `farwood`)

Branch `agent/farwood`, begun from `lead/b10` at 470cde9.

## 1. What gives a far wood away (looked at before a line was changed)

Eyes: `tools/farwood/eyes.json` (the review's `01`, `08`, `09`, `15`, `18`; the canopy's `c1`, `c2`, `c6`, `c9`; and mine: `f1` the
castle's hill and `f2` the Kingswear side from a gull at 32 m over the river, `f3` the castle's turf, `f4` Kingswear station at
evening, `f5` a wood's edge from 75 m, `f6` File 5's mist, `f7` night). Crops: `docs/screenshots/farwood/look_first_balanced.jpg`.
In the order a player would notice:

1. **A crown is a mushroom.** Flat on top, flat underneath, smooth all over, on a pole: the castle's hill (`f1`, `09`) is a slope of
   caps with bare ground and trunks between them, where a hanging wood shows no trunks and no ground at all.
2. **One tone to a crown.** The crown is lit as one ball: no bough has a lit side and a dark side, nothing is dark where two boughs
   meet, so at 80 to 600 m there is nothing in it but a slow gradient.
3. **The outline is the shape's own straight edges** (`f5`): a few facets against the sky. The leaves that are bitten out of the rim
   stop at 170 m, and before that are too fine and too few to hide a facet.
4. **The skyline is a row of equal flat caps**, one height and one width; the pines are too small to break it.
5. **One green** from the castle to Noss, but for the elms' bluer one: the oaks, ash and beech that differ close to are alike here.
6. **A grey sheen on the crowns in the sun**: it is what greys the lumps behind the near sprigs too (`c2`, `c6`).
7. **The join at 60 m**: leaves in front of it, a smooth ball with a dark underside behind (`c2`, `c9`, `f5`).

(Only the Balanced crops were committed before a line changed. The wait for the machine's one browser was long, so the Smooth set
of "before" pictures was taken an hour later from the starting build, and Ultra's at the end from `lead/b10` at e984bc6 without this
work. The three presets give themselves away in the same order.)

## 2. What was built

All of it is drawing: no tree added, moved, removed or made taller, no solid thing, no bake, no program, no triangle on a far tree.
Steps 2, 3 and 5 were built and committed together, because each look at them cost an hour's wait for the browser; so there is no
cost for each step apart, only the cost of the whole.

- **The outline (step 2).** The rim is eaten by the crown's own sprays (two noises in metres, worked already for its tone) from the
  end of the near leaves to 200 m, fading out by 420 m; it was a noise of its own that ended at 170 m. Alpha tested, by distance and
  never by the clock. **It is the shader's own leaves on every preset, not the photographed sheet**: at 100 m a sprig is two or three
  pixels, and the sheet would have put its reads into the material every wood is drawn with. Not tried, only reasoned.
- **Depth and tone (step 3).** A broadleaf's clump is round in its own right (`BOUGH_ROUND` 0.55, was 0.3) and dark where it goes
  in against the next (`betweenBoughs`): both are in the shapes' normals and colours, so they cost a frame nothing. In the shader the
  same two noises make boughs of 1.6 m and sprays of 0.6 m, dark between and light on top; the leaf-sized one reaches 210 m, by one
  noise instead of two beyond 60 m. No sheen on any leaf, not only on a card: that was the grey.
- **No trunks from across the river** (`SKIRT`). A wood's trees carry their leaves lower from 70 m, whole at 230 m: the bare ground and
  poles between the crowns are gone. Never near to, where the gull walks under them; the shadows do not know of it.
- **Kinds by stand.** The 40 m stands that choose a sycamore's sprig close to (sycamore, ash, beech) now choose its green too
  (`STAND_LEAF`, `standOf`, `src/render/green/treeKinds.ts`), in each tree's own tint, so it is the same near and far.
- **The skyline (step 5).** A head is domed and its boughs stand at different heights (`MORPH`: only ever lower than it was), and an
  oak is as deep below as it is wide. The pines stand out a little more for it; they are as few and as small as they were.
- **The join (step 4).** On Balanced and Ultra a tree's sprigs are grown by 42 m (32 before) and begin at 58 m (`CLOSE_FULL_M`): the
  dark smooth crown in `09` has leaves. The clumps behind the sprigs are no longer greyer than the leaves.
- **Given back.** Two rows of sprigs instead of three from 38 m and on the clumps under them (`leafRows`), cards on the far side of a
  crown not drawn, seven of 97 cards that stood inside the next clump not made, two rows of the shader's own leaves beyond 30 m on Smooth.

**Tried and taken out:** the crown's noise in the tree's own frame (on a flat oak it lay in level bands); a harder cut of the buried
cards (a bush by the church went bald in places); sprigs grown sooner on Smooth too (12 per cent dearer under the trees).

## 3. Pictures (`docs/screenshots/farwood/`)

`pairs_{balanced,smooth}_sun.jpg` (noon, evening, a wood's edge with the sun and into it), `_other.jpg` (cloud, File 5's mist, night,
the castle, dusk), `_near.jpg` (under and beside trees), `pairs_ultra.jpg`, and `flight_edge_balanced.jpg`: a gull at 12 m/s at a
wood's edge and over it, a frame each half second. I looked for a crown that jumps between two frames and found none; the sprigs
come in over a second or so as a tree nears, and that can be seen if one looks for it.
**On Ultra** I looked at the near frames `c2`, `c9`, `f5` and the hazy evening frame `f4`, with `f1`, `f2`, `f6`, `f7`.

## 4. What it costs

Turn about, four readings a frame, against `lead/b10` at e984bc6 without this work (`tools/farwood/times.json`):

| Preset | Frames | Median frame before, now (ms) | Ratio (middle; least, most) | Others had |
| --- | --- | --- | --- | --- |
| Smooth | the twenty, `c2`, `c9`, `c10` | 1,374, 1,356 | 0.97 (0.82, 1.09) | 54% of the processors |
| Balanced | ten of them | 1,994, 2,038 | 0.98 (0.70, 1.19) | 31% |

**The machine was busy: read this as "no cost that can be measured here", not as a gain.** Before the savings on Smooth the ratio
was 1.005, with `c2` and `c9` 11 to 13 per cent dearer (now 1.01 and 0.96). An earlier short reading of 0.88 on Smooth was against the
starting build, which still had the clouds' shade that `lead/b10` has since taken off Smooth, so it is not this work's and not to be quoted.
Ultra was not timed.

- **Triangles and calls** (the `budget` suite on CI, the lead's run of 9580975 and mine): the same triangles in all twelve views; the
  title's neighbour `m1_opening` 3.77 M on Smooth, 10.36 M on Balanced; File 6's opening 3.66 M and 11.68 M; draw calls the same but
  for 1 to 5 at two views, which are not the woods'. At wooded eyes, Balanced: `f1` noon 3.62 M, `f2` noon 4.56 M, `c2` 3.77 M, as before.
- **The title on Smooth:** 53 programs of 56, as before; 7,556,325 vertices of 7,730,000 (7,538,271 before the seaplanes came in).
- **Load to the title** (`tools/measure-load.cjs`, turn about, two runs each): 23.0 and 23.3 s before, 21.6 and 22.4 s now.
- **The water's shimmer** (`tools/water`, Balanced, breeze): `w2` 1.37 before and now, `w3` 0.30 and 0.30, `w9` 0.76 and 0.75 to 0.76.
  The mirror draws the woods on Balanced and Ultra (nothing of them is in `mirrorHidden`); on Smooth there is no mirror.

## 5. Checks

- `tests/green/farWoods.test.ts` (new, 5 tests): the plan's 26,917 trees number for number on both presets (the figure was taken with
  the starting commit's `trees.ts` and `treeShapes.ts` in place), the far shapes' triangles, the dark between boughs and the three
  forms' mean greens within a sixth, one green for a tree either side of `CLOSE_M`, the stands' greens.
- Type check, lint and build pass. `tests/green/` and `finish` (62 tests) pass here; the rest of the unit tests ran on CI.
- CI run 52469932145 on the merged branch: every job green: `gate` 31 of 31, `budget` 51, `settings` 28, `launch` 34, `a11y` 15 checks,
  the other browser suites, and the unit tests in eight parts. I did not run `gate` and `budget` here: the "before" is the lead's last
  green CI run (9580975, an ancestor of the commit I began from).
- **No bake is needed.** The Yacht Club's pines are untouched: the changes to the shapes are the broadleaf's alone.

`// handoff:` `tests/gull/realGreen.ts` gives the woods themselves as well (`realWoodland`).

## 6. What is left, in the order a player would notice

1. From 60 to 120 m a crown is still painted softly: boughs and sprays, but no leaf. The photographed sheet at that range is the next thing to try.
2. A lone tree in the open or a wood's edge under 70 m still stands on a bare pole (`f5`), with sky under it: a wood wants a hem of hazel and holly.
3. A gull that comes down on a crown can stand about a metre further over the leaves than it did (worked from the figures, nearly two at
   worst, on a tall tree; not seen in a picture): the heads are domed now and the solid under them is still flat, as it was.
4. Step 6, not begun: the hedge's foot and cut end in `10`, the turf's pattern going away and the grass in rows in `x1`, sun flecks on a wood's floor.
5. The pines on the headlands are too few and too small to break the skyline, which only the plan or `PINE_SHARE` can change.

## 7. For the owner

| # | Question | Recommended |
| --- | --- | --- |
| D579 | **No trunks in a far wood?** From 70 to 230 m its leaves reach lower than they do close to. | Yes. Open: built as recommended |
| D580 | **Three greens to a wood's sycamores, by the stand?** Sycamore, ash and beech. | Yes. Open: built as recommended |
| D581 | **Heads domed, so drawn about a metre lower than they were, over a solid that has not changed?** The other way is a bake with rounded crowns. | Yes, and leave the bake. Open: built as recommended |
| D582 | **The far leaves the shader's own on every preset, not the photographed ones?** | Yes for now. Open: built as recommended |
| D583 | **More pines on the headlands, for the skyline?** It moves no tree but changes what is drawn on the hills either side of the mouth. | A small number, by a rule for the headlands. Open: not built |
| D584 | **A hem of hazel and holly at a wood's edge?** It would cost triangles near to. | Yes, in the next sitting on the green. Open: not built |

## 8. For `CLAUDE.md`

- **A far wood is drawn from the same numbers as a near one.** A broadleaf's boughs are lit and shaded in its shapes (`BOUGH_ROUND`,
  `betweenBoughs`, `src/render/green/treeShapes.ts`: normals and colours, no triangle, no cost a frame), and two noises in metres
  (`leafB`, `leafT`) make its tone and eat its rim, out to 420 m; a new effect on a crown should read those two and not add a third.
  From 70 to 230 m a wood's crowns reach lower (`SKIRT`: no trunks from across the river; never near to, not in the shadows). Heads are
  only ever lowered from the plan's height (`MORPH`), since the plan is what is solid. A sycamore's green goes by its 40 m stand
  (`standOf`, `STAND_LEAF`, `treeKinds.ts`), which must stay the rule that picks its sprig in `GROW`. No leaf takes the sun's sheen.
  `leafRows` is how many rows of sprigs a card reads: a shader that sets it must not leave it lowered for a near card. The eyes are
  `tools/farwood/eyes.json`, `times.json` and `fly.json`; `tests/green/farWoods.test.ts` holds the plan number for number.
