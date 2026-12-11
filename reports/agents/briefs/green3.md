# Brief: the hills, the woods and the pines (agent green3)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it), then `docs/1967/green.md` and
`docs/1967/grounds.md`, then the fourth fresh-eyes review's row U-13 (`reports/reviews/fresh-eyes-2026-12-11-fourth.md`,
and T-5 in the third review). Two reviews running have said the same thing: **the hills and woods are low-poly, and
the umbrella pines above Kingswear are in every view across the river.** That view is the game's backdrop from the
first second of File 1. Your job is to make it read as the wooded sides of the Dart in June 1967.

- Branch: `agent/green3`, from the ref the lead gives you. Push after each verified step. Never push to `main`.
- Preview port: 4253. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- Free assets only (rule 1). No new npm dependency. Research only on the hosts the lead lists; when the proxy refuses
  a host, do not look for the same thing elsewhere: say what you could not read.
- **Never run two browsers at once.** Before any picture run or bake, wait until `pgrep -f chrom | wc -l` is 0 and has
  stayed 0 for 20 s. Iterate at `W=640 H=360`; hand back pictures at 960×540 on both presets (`QUERY='?quality=high'`
  and the default).
- **Do not commit anything under `public/geo/`.** Trees are solid: the bake takes them as drawn. After your last
  change do a trial bake (`npm run build`, `npm run bake:collision`, `npm run bake:diff`, `npm run build`, `npm test`),
  report the diff's table and what the tests did, then `git checkout -- public/geo` and leave the real bake to the
  lead.
- The frame budget is capped (`tests/e2e/budget.e2e.cjs`; read `docs/perf/budget-after.md`). Trees are most of the
  triangles in the views across the river. Judge the caps with the suite itself (`npm run e2e -- --only budget`),
  once, at the end; a full run of `tools/budget.cjs` is not comparable.
- A shader that does not compile fails silently (a town with no trees): look at a picture after any shader edit, and
  mind GLSL's reserved words.

## Where the trees are made

`src/render/trees.ts` plans the woodland from the satellite picture in chunks (the same trees every time) and draws
them instanced: two unit shapes, a broadleaf and a conifer, each near, far and close (`src/render/green/treeShapes.ts`:
`broadleafShape`, `coniferShape`, the reshaping by kind in the vertex shader, `treeMaterial`). Which kind a planted
tree is comes from `src/render/green/treeKinds.ts` (`treeKind`: any tree the plan calls a conifer and 10 m or more is a
Pine). The towns' garden trees are `src/render/green/townGreen.ts`; the College's and the estates' grounds are
`src/render/green/grounds.ts`. Beyond the far shapes the terrain's picture ("the drape") stands for the woods.

## The rule for every item

Take the reviewer's own picture again first (the steps are in `tools/review4/`): `k06_flag_royal_dart` (the pines over
the Royal Dart), `t40_free_college`, `t41_free_castle`, `c26_st_thomas_kingswear_air`, and add three of your own that
you keep for the whole job: Kingswear's hillside from Dartmouth's South Embankment at a gull's height (20 m), the same
from mid-river at 40 m, and one pine from 15 m away at its crown's height. Change the thing, take each again from the
same place, and put the pairs in `docs/screenshots/green3/` (`before_…`, `after_…`). Then look at the after picture as
a stranger would. Say honestly where it still does not read.

## The job, in order

1. **The pines.** Today a pine is a flat green disc on a tall orange pole (`k06`): a parasol. The Dart's pines are
   Scots pines and Monterey pines: a trunk that is grey and furrowed below and red-brown only in the upper third, a
   few dead stubs of lower limbs, and a crown that is deep (the top 35 to 45 per cent of the tree), irregular and
   layered, dark blue-green, wider on one side than the other, never a disc. Give the conifer shape that crown, with
   enough variation from the tree's own place (`placeHash`) that no two neighbours are alike (lean, which side is
   heavy, how many tiers, the height of the first live limb). Keep each tree inside its planned crown and height, so
   that the bake changes as little as it can.
2. **How many pines, and where.** Look at what the plan calls a conifer on Kingswear's hill and above the castle and
   say whether 1967's hillside had that many: the research (`docs/1967/green.md`) and the photographs you can reach
   (britainfromabove.org.uk, francisfrith.com) are the test. If the hillside was gardens, sycamore and oak with a
   pine or a Monterey cypress here and there, change the rule that picks the kind, not the plan's places (a place
   that moves is a solid that moves). The yew and cypress kind is the dark column in a garden: check it reads as one.
3. **The woods as a canopy.** From the river and from the air the hanging woods read as separate cones on a faceted
   slope. Make the far and near forms sit together as one canopy with a lumpy top and a ragged edge: the broadleaf's
   far shape, the spacing and overlap the plan gives a closed wood, the tint's variation from tree to tree (a wood in
   June is several greens, the oaks yellower than the sycamores), and the shade under the edge. Where the slope itself
   is faceted, see whether its normals can be smoothed without touching the ground's heights (the heights are the
   collision's ground: do not move them).
4. **The College's lawn and the castle's wood.** `t40`: trees dotted evenly on the College's front lawn; the lawns
   were open, with specimen trees in groups and along the drives (`docs/1967/grounds.md`, `grounds.ts`). `t41`: the
   wood on Gallants Bower above the castle is a lump; it should be a wood of the same canopy as item 3, down to the
   rocks.
5. If there is time: the hedgerow elms across the fields behind both towns (June 1967: the elms are still standing,
   and they are the tallest thing in a Devon hedge: tall, narrow, billowing at the top).

## What must not break

- **The plan's places.** Trees are in the collision grids, and perches, scripted flights and the wind's shelter are
  measured against them. Do not move, add or remove a planned tree unless the research says so, and then say exactly
  where and how many. `npm run bake:diff` after your trial bake shows what moved.
- **Both presets.** The performance preset draws fewer, coarser trees; what is solid is the same on both. Check both.
- **Reduced motion.** Leaves sway unless motion is reduced (`uSway` 0): keep that.
- **The jets' line and the masts' ceiling** are not yours, but a tree by the water taller than before would be:
  do not raise any tree.
- **Files' own ground.** File 6 perches on St Petrox's tower and at the castle, under the wood; File 4 is on the
  river under both hillsides; File 5 is at Kingswear station. After the trial bake the whole of `npm test` must pass,
  or you say which scripted flight moved and by how much.

## Tests

Unit tests in `tests/gull/` or `tests/fabric/` for whatever rule you change (the kind rule: how many pines on
Kingswear's hill; that no two neighbouring pines have the same crown). The pictures are the acceptance test.

## Report

`reports/agents/green3.md`: what changed, with the before and after pictures named; the trial bake's table; the
budget suite's figures on both presets; what you could not read; what is left; anything the owner must decide.
