# Brief: the picture, the woods beyond the near leaves (agent farwood)

Read `CLAUDE.md` in full ("A tree is solid by its plan and drawn by its kind", "What grows is leaves near to, by
one sheet and one rule", "The satellite picture is today's, and the plans read it", "A matt surface takes no mirror
of the sky", "A town-wide mesh is drawn in tiles, and a tile is culled by its box", "A shader that does not compile
fails silently" and "Nothing may animate on the loading screen" bind every line you write), then
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds; its list
of the owner's requests is history), then `reports/agents/proof.md` (all of it: it is why you are here, and its
section 7 is how a frame's cost is measured from now on), `reports/agents/canopy.md` (all of it: the sitting you
follow), `cinema.md` (parts 1, 4 and 5), `trees.md`, `green.md`, `fields.md`, `trifles.md` and `budget.md`, then
`docs/perf/budget-after.md`, and the code: `src/render/trees.ts`, `src/render/green/treeShapes.ts` (`treeMaterial`,
`broadleafShape`, `coniferShape`, `WOOD_LIGHT`, `LEAF_NOISE`, `CLOSE_M`), `treeKinds.ts`, `leafCards.ts`,
`hedgeField.ts`, `hedgebank.ts`, `tufts.ts`, `ground.ts`, `src/render/rdyc.ts` (the four pines),
`src/gull/view/skylight.ts`, `air.ts`, `cloudShade.ts` and `finish.ts`, and the tests `tests/green/treeKinds.test.ts`,
`treeShapes.test.ts`, `tests/gull/shadowCull.test.ts`, `drawOrder.test.ts`, `finish.test.ts`. The tools:
`tools/cinema/frames.cjs` (read its header), `tools/proof/times.cjs` (read its header), `tools/proof/frames.json`,
`tools/canopy/eyes.json`. Then this brief.

- Branch: `agent/farwood`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D579 to D584. Build what you recommend and record each as open.
- The owner's words, 26 December, standing over everything drawn since: "From here on out, I need you to Achieve
  the highest possible graphical fidelity within the capabilities of available free development technologies and
  practical target hardware. The graphical ambition should be comparable to a modern, premium independent game.
  Prioritise photorealistic and cinematic presentation. Do not default to cartoon graphics or generic low-poly
  scenery simply because they are easier to generate." And the oldest of all: "it is critical that this is
  identified as 1967 Dartmouth": the valley's woods are oak, ash, sycamore and beech with elm in the hedges (the
  elms are alive in 1967), Scots and Monterey pine on the headlands, yews and cypresses in the gardens. It is the
  last week of June: nothing tropical, nothing autumnal.

## Why

The second review of the whole picture (agent `proof`, 28 December) ranked what still says "computer picture"
after two days of sittings. Its first item, paths across open tar, it mended itself. **Its second is yours**, in
its own words: "Woods beyond 55 m are smooth lumps. 09, 18, 08, 01, 15: a third of any view from the river."
`canopy`, which gave the near trees their leaves, says the same at the head of its own list of what is left:
"Beyond 55 m a crown is still a smooth lump, and most of the woods in most pictures are beyond it. `09_castle_mouth`
hardly changed. This is the largest thing left." A gull lives over the river, and from the river the two valley
sides are woods: this is the largest single surface in the game that still reads as modelled and not as grown.

What the review saw, frame by frame (its section 2): in `01` the far crowns stand as separate dots; in `08` and
`09` the woods' crowns are lumps, and in `09` one great dark crown stands near with a few pale sprigs on it; in
`18` the wood behind File 4's roof; in `10` the hedge's foot is a brown wall (Balanced, Ultra), the turf is a
pattern going away and the hedge ends in a cut; in `x1` the grass stands in rows.

## What to build (in this order, a commit for each, looked at and timed each time)

1. **Look first, and say what a far wood is made of.** Take the review's frames `01`, `08`, `09`, `15`, `18`, the
   canopy eyes `c1`, `c2`, `c6`, `c9` and four of your own from where a player is (a gull at 30 m over the river
   looking at each valley side; from the castle's turf up the wood behind it; from Kingswear's station across to
   the Dartmouth side at evening; a wood's edge at 80 to 150 m, where the near leaves have just ended) on
   Balanced, Smooth and Ultra, before you change a line. Write down, with a crop of each, what in a far wood
   gives it away: the outline against the sky, the outline of one crown against the next, the one tone, the
   highlights, the join at `CLOSE_M` where a near tree with leaves stands beside a far one without. Rank them.
   This list is the first part of your report and the order of your work.
2. **A far crown's outline is leaves, not a curve.** The review's remedy, which is a remedy to try and not an
   order: "not more cards. A crown's outline broken in the shader (the edge eaten away by the leaf sheet where the
   surface turns from the eye)", from the end of the near leaves to about 250 m, fading out by the crown's size on
   the screen and never by a clock. The alpha is tested, not blended (no sorting, no second pass; the trees cast
   shadows, and wherever the water's mirror draws them they stand in it: look at both after it). Where the sheet has not come (Smooth,
   a telephone, the first seconds of a file) the shader's own leaves do the same work: both ways are looked at.
   No tree may pop as the eye crosses a distance: fly the gull at a wood and through its edge and take a frame
   every half second (`tools/proof/motion.cjs` is how the review did it).
3. **A wood has depth and more than one tone.** The review: "its tone broken by clusters at two sizes". A crown
   beyond the near leaves is lit on its sun side and dark under and between; a wood is dark in its gaps and
   bright on its tops; sycamore, ash, beech, oak and pine are not one green, and `canopy` already deals the kind
   by the 40 m of wood a tree stands in (`WOOD_LIGHT`, `crownShape`'s four numbers): carry that light and those
   kinds out to the far trees, from `skyLight()` alone, with no light of your own. On Smooth this step, in colour
   and light at a few instructions a pixel, is the whole of your work.
4. **The join.** A tree at 50 m and its neighbour at 70 m are the same wood. Whatever you do in 2 and 3, the
   near trees' and the far trees' greens, darks and outlines meet at `CLOSE_M` with no line a player can find;
   `canopy`'s second item ("a near crown in full sun still shows its lumps behind the sprigs, greyer than the
   leaves") and the review's dark near crown in `09` are this join seen from the near side, and are yours.
5. **The skyline.** Where a wood's top meets the sky (both valley sides, the castle's hill, Kingswear's ridge)
   the line is treetops of different heights and kinds with sky between them, pines standing out of the
   broadleaves on the headlands, and no row of equal domes. This is drawing: you may not add, move or make
   taller a single tree of the plan (the trees are solid by their plan: see below), but what is drawn for a
   planned tree beyond the near leaves is yours to shape.
6. **Then, if there is time, in this order:** the hedge's foot and its cut end in `10`; the turf's pattern going
   away and the grass in rows in `x1`; sun flecks on a wood's floor (`canopy`'s third item).

## What it may cost

The review measured where a frame goes on a software renderer (its section 7): the woods are 13 per cent of a
frame on Smooth and 19 on Balanced, and the two days of sittings before you cost Smooth 39 per cent and Balanced
18, of which the review gave back about two fifths. So:

- **Smooth pays nothing it can measure for you.** Time your branch against the build you began from with
  `tools/proof/times.cjs`, turn about, four readings a frame, on Smooth and on Balanced, at the review's twenty
  frames and at three eyes close under trees (`tools/canopy/eyes.json`: c2, c9, c10), after each step that
  touches a shader. Over 3 per cent on Smooth, say what you give back, and give it back in the same sitting
  (decision D533 of the review is this rule).
- The review left two savings for you, untried: "fewer layers in `leafSpray` with distance, and leaving out the
  cards at a crown's back". Try them first: what they save is what you have to spend.
- **No triangle is added to a far tree** without the count before and after at the title and at File 6's
  opening (`CLAUDE.md`: a pine's near shape is 318 triangles and File 6's opening is close under the budget
  suite's cap). The `gate` suite's title on Smooth stands at 53 programs of 56 and 7,538,271 vertices of
  7,730,000: a new program for the far trees is one of three left, and you say so if you take it.
- Balanced and Ultra may pay for what a player sees: say what, per step, with the figure.

## What you must not change

- **The plan of the woods.** Which trees exist, where, how tall and how wide is `Woodland`'s plan
  (`src/render/trees.ts`), and the collision bake raises cells from it (`addTrees`): no tree added, moved,
  removed, made taller or wider. `PINE_SHARE` and `treeKind`'s rule stay. The Yacht Club's four pines
  (`buildRdycPines`) are fixed scenery baked as drawn: leave their points number for number as they are, or say
  plainly in your hand-back that a bake is needed and why. You bake nothing; the lead's trial bake after you
  must change no cell and no list.
- **The order of drawing** (`DRAW_ORDER`, `drawGroundLast`, `src/render/tiles.ts`): the trees are among what
  stands and are drawn before the ground and the sky. A cut-out crown still writes depth where it is solid, or
  the ground and the sky behind it are worked out for nothing: the review's largest saving was this order.
- **The trees take no mirror of the sky and are left out of Ultra's occlusion** (`CLAUDE.md`; `canopy` says why).
- **The river.** The owner's O-94 binds it ("too shimmery and almost mirror like" must not come back). Find out
  first whether the water's mirror draws the woods on each preset, and say; if a cut-out crown flickers in it, fix
  it at the crown. Measure the shimmer with `tools/water` before and after as the review did (its section 7, last
  paragraph).
- **Reduced motion:** nothing of yours moves under it.
- **Other agents' ground:** `vitrine` (shop windows: `src/render/fabric/goods.ts`, `shops.ts`, the shop floor of
  `facade.ts`, `depth.ts`, `tradeFronts.ts`, `patina.ts`'s pane) and `floats` (seaplanes: `src/gull/game/`,
  `src/gull/view/`, `src/render/afloat/`). The sky (`src/gull/view/skyDome.ts`) is the next sitting's: the
  clouds' edges are not yours, though you will want to mend them every time you look at a skyline.

## What to hand back

`reports/agents/farwood.md`: the ranked list of step 1 with its crops; what you built for each step and what you
tried and took out; before-and-after pairs at the same eyes on Balanced, Smooth and Ultra at noon, at a low
evening sun (into it and with it), under cloud, in File 5's mist and at night (in `docs/screenshots/farwood/`,
JPEG, small); the strip of frames flying at and through a wood's edge; the water's shimmer before and after;
what a frame costs by `tools/proof/times.cjs` on Smooth and Balanced, after each step and at the end, with how
busy the machine was; triangles and draw calls at the title, at File 6's opening and at three wooded eyes, before
and after; the start's time before and after; the `budget` and `gate` suites before and after, no cap raised
without the figures and the reason; a test of your own (`tests/green/farWoods.test.ts`: the plan's trees are the
same trees, number for number, before and after your work on both presets; the far shapes' triangle counts are
under caps you name; the near and far materials hand the same kind's green to a tree on either side of `CLOSE_M`);
what is left, in the order a player would notice it; your decisions D579 to D584 as open rows for the lead; every
`// handoff:`; and at the foot a paragraph for `CLAUDE.md`.

If time runs short: both valley sides seen from a gull over the river at noon and at evening, with broken
outlines, depth between the crowns and no line at the end of the near leaves, on all three presets, pictured,
timed and pushed, are worth more than every step half done.
