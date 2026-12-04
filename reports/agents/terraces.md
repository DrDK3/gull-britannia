# Terraces agent: hillside terraces that step down the hill (backlog E-25)

Branch `agent/terraces`. Status: done. CI run 47239304092 (commit 42d2546, the drawing change) passed: type check, lint, tests, build and every browser suite, budget included. Later commits touch only tests, pictures and this report.

## What changed

- **`src/render/fabric/terrace.ts`** (new, pure: no three.js, no DOM, no randomness). `planTerrace(building,
  surfaces, options)` returns a refusal reason (a string) or `{ houses, storeys, fall, length, shift, cap }`.
  - A **centre line** (`spineOf`) runs from the middle of one end wall to the middle of the other (the end walls are
    the shorter edge at each end of the outline's longest diagonal; the two long sides are walked together by
    fraction of their length and the midpoints smoothed). So a terrace that bends with its street (Crowthers Hill,
    k 2579; the curved Kingswear row, k 3873) is cut square to itself all the way round. I changed the brief's
    straight-axis design for this reason: the three worst outlines in the brief are all bent, and a straight axis
    refused them.
  - **Cuts** square to the centre line at even spacing (houses 4.5 to 7 m, aiming at 5.5 m, more of them where the
    street is steep, so a step is about 1.8 m at most). Each cut must cross the outline exactly twice and be between
    half and 1.6 times the mean depth; one that hits a jog or a passage moves up to 1.5 m along to clear it. Each
    house is the outline clipped to the two half-planes either side of it (Sutherland-Hodgman); a piece under 45% of
    the median is merged with its neighbour; the pieces must sum to the outline's area within 0.5%.
  - Edges on a cut are party walls (`w` '1'); other edges keep the parent's flag (nearest parent edge).
  - **Heights.** Each house's street level is the median of the ground 1.2 m outside its stretch of the street side
    (the side with more road along it, at least 30%; the road's own surface where the samples find it; else both
    sides). The levels are then made **monotone** along the terrace in the direction of the fall (weighted
    pool-adjacent-violators), so no house stands above the one uphill of it. Every house gets the same storeys at its
    front: counted at the highest house from the parent's eaves, at least two; eaves = level + storeys x storey
    height. The parent's storey height is kept (its `f`), and each house's `f` is set so the window grid matches.
  - **Never taller at the high end**: the cap is the parent's eaves as streetFit would raise them, less half a roof
    on a flat-topped parent (the data's flat top stands for the roofs' mean). If the high house would exceed it, the
    whole staircase is let down together (the steps stay), but never so far that a front's eaves fall within 3.2 m
    of its pavement (streetFit would raise it again). On 2579 the parent's flat top was only about 1 m above its
    high end's street, so there the top house does stand higher than the old slab's top: the slab was buried there.
  - **Roof**: a gable with its ridge along the terrace (bearing of the centre line at the house), rise = the parent's
    when its gable already ran along, else about 35 degrees over half the depth (1.5 to 4 m).
  - **Party walls and stacks**: per cut edge, `next` says 'hidden' (the neighbour is as tall or taller: that side of
    the wall is inside the neighbour and is not built) or the neighbour's index (the wall is built only from the
    neighbour's roof up: `roofAt`). One stack per party wall, on the taller house (the first on a tie); at the
    terrace's ends a stack on a gable that was a party wall in the data, or on the first end of a free-standing row.
  - **Numbers**: `houseNumber(k, i)`: the first house keeps `k`, the rest `1_000_000 + k*64 + i`. From the parent's
    number and place only; the list of buildings is not changed. `tests/gull/sandquay67.test.ts` passes unchanged.
- **`src/render/dart.ts`** (`// Gull Britannia: (terraces)`): before the building loop, each outline is either queued
  whole or as its houses (`terraceOf`, era 1967 only, not for outlines `cover` hides). The loop body is unchanged but
  for three things: a house's walls skip a hidden party wall and start a visible one at the neighbour's roof;
  a house's gable stacks follow `house.stack`; and the number is the house's. `cover.inside/wallHidden` still take
  the parent's list index. Each house goes through `fitBuilding` itself, so it gets its own datum and foot.
- **Handoff** `src/render/dressing/plan.ts`: `export const WALL_ANCHORS` (the wall pieces' and banners' anchor
  points), marked `// handoff: (terraces)`. Outlines within 25 m of one are never split.
- **`tests/fabric/terrace.test.ts`** (12 tests): the cut on a made-up outline (area exact, widths in range, numbers
  unique and stable, eaves step down and never exceed the parent's, one stack per cut, level/named/deep/church
  refused); and on the real town: area within 1% for every split outline, unique numbers, nothing named, landmark,
  given (1967 additions) or within 8 m of a `PERCHED` point split, every neighbour step under 2.8 m, no dressing wall
  piece or banner within 1 m of a split outline (runs `planDressing`), no mission perch of m1-m6 or free within 3 m of
  one, and a list of split outlines within 40 m of a perch, item, drop or guard's round.
- `tools/terraces.json`: the steps file for the pictures (a free camera, as tools/trees1967.json).

## Thresholds (`src/render/fabric/terrace.ts`)

| | |
| --- | --- |
| Length along the centre line | at least 14 m |
| Length / mean depth (area / length) | at least 1.8 |
| Mean depth | at most 14 m |
| Turn of the centre line (tangents at 15% and 85%) | at most 75 degrees |
| Fall along it (fitted slope x length, both sides falling the same way) | at least 1.8 m |
| House width | 4.5 to 7 m, aim 5.5 m; step aim 1.8 m |
| Neighbours' street levels differ by | under 2.8 m, else left whole ('steep') |
| Classes | none, house, terrace, residential, semidetached_house only |
| Never | named, landmarks or `notABuilding`, 1967 additions (BUILDINGS_1967, SANDQUAY_BUILDINGS), within 8 m of a `PERCHED` point, within 25 m of a dressing anchor |

## Counts on the real town (`npx vitest run tests/fabric/terrace.test.ts --silent=false`)

- **202 outlines split into 1,015 houses** (of 5,315 buildings).
- Refused: small 2,746, level 913, shape 450, class 406, irregular (turns) 279, named 241, deep 35, cuts 17,
  steep 14, anchor 13, landmark 8, perched 3.
- Steps between neighbours' eaves: 417 under 0.5 m, 280 0.5-1, 88 1-1.5, 16 1.5-2, 12 2-2.8, none 2.8 or more.
- Of the brief's worst: k 2579 (Crowthers Hill) split, fall 17 m; k 3873 (Kingswear) split into 20; k 2000 split
  into 12; k 2584 split (fall only 2 m by my measure); k 3494 left whole (a dressing anchor within 25 m).
- `npm run typecheck`, `npm run lint` clean; `npm test` 647 passed (635 before + 12 new; 68 files).

## Pictures (`docs/screenshots/1967/terraces/{before,after}/`, 960x540, `?quality=high`)

No shader warnings in either run (grep for `not valid|Shader Error|useProgram`: 0).

- c1 Crowthers Hill block: before, a five-storey slab on a rubble plinth; after, a row of two-storey houses stepping
  down the hill, each in its own colour, with stacks on the party walls. The low end still shows a tall blank wall
  below its windows (the ground falls away behind the street; E-24's retaining wall).
- c2 hill street: the slab that towered behind the houses is gone; nothing else changed.
- c3 Kingswear hillside: almost unchanged. The long white terrace over the goods yard is NOT split: its street is
  level along it; the fall is across it (that is E-24's retaining wall, not a staircase).
- c4 Warfleet: one distant building is now two houses; otherwise unchanged.
- c5 Southtown from the river: changes modestly: the cream house by the water is now two or three houses (one grey
  with a red-tiled stack corner), and a building in the upper rows. It reads acceptably but is the view that
  changed most where it was not wanted.
- c6 wide view: hardly different at that distance.
- c7 Kingswear k 3873: the long white slab through the trees is now a row with a stack and aerial on each party
  wall.
- c8 k 2000 and its neighbour: the four-storey slab is now a staircase of two-storey houses following the road;
  the right-hand long building is split but its houses pooled level (monotone fit) so it still reads as one row.
- c9 Crowthers from the south-east: the slab is gone; the street is a row of houses.
- Close views (not committed; iteration at 640x360): stepped roofs with the strip of party wall above each lower
  roof and a stack on it; houses' doors on the street; end gables with stacks. No gaps or floating walls seen.

## Other systems checked

- Dressing (`src/render/dressing/plan.ts`): wall pieces and banners use whole outlines, their windows (`openings`) and
  `t`. Outlines near their anchors are not split; the test proves no wall piece lands on a split outline. Milk
  bottles stand on the ground at a wall's foot (no wall height used).
- Green (`src/render/green/`), yards (`fabric/yards.ts`), `buildingCover`: read whole outlines only; outlines
  unchanged, so unaffected.
- `src/render/landmarks67/`: only landmarks (never split) and footprint clearance for boards (outline unchanged).
- Doors (`doorBays`) and the roofscape's stacks and aerials are made inside the dart.ts loop, so they follow the
  houses.

## Split outlines near the files (look here after the bake)

None is within 3 m of a perch (test). Within 40 m of a perch, item or guard's round:

- k 3178 at (-281, 999): 29 m from m5's perch `inn` and item `wheel-1`.
- k 3311 at (-327, -38): 37 m from m1's and free flight's perch `fort`.
- k 3387 at (-364, 76): 33 m from m1's perch `chimney`, 38 m from `gutter`, 26 m from Cpl. Dunayev's round.
- k 3629 at (32, 1358): 23 m from m5's perch `halt`, 30 m from `gate` and Pte. Borovsky's round.

## Still to do / still wrong

- Budget: measured locally with `tools/budget.cjs` at `s05_town_roofs_oblique`, balanced preset, before and after
  (same machine): 911 -> 932 draw calls (cap 1000), 8.07M -> 8.17M triangles (cap 8.8M); buildings 137.5k -> 152.9k
  triangles, roofscape (stacks, pots, aerials) 758k -> 835k; geometry 212 -> 222 MB. No cap raised. The other
  capped views: CI's `budget` suite passed on run 47239304092 (the jobs list API returned 502, so I have the run's conclusion, not each suite's figures).
- A terrace whose street is level along it but falls across it keeps its tall back wall (E-24), by design.
- Houses of one terrace now each take their own facade colour; a few red-brick or red-tiled ones stand out.
- The steep pieces (14 outlines) and turned ones (279, mostly not terraces at all) are left whole.

## For the owner

- Whether the high end of a terrace may stand higher than the data's flat top where the data buried it (2579).
- Whether every house in a terrace should vary in colour (now) or share the parent's front with small variations.

## Lead's note on the merge (4 December 2026)

- **The agent's two questions, decided.** (1) The top house of the Crowthers Hill terrace standing about a metre higher than the old slab's top is right: a house needs a ground floor on its street, and the slab was buried there. (2) Colours: the houses of one terrace now share the terrace's walling, roof and dressings (from the outline's own number) and only a painted front's colour is a house's own (`terraceFacadeFor` in `src/render/fabric/facade.ts`, with a test). Split, each house had taken a whole facade of its own, so a slate terrace had one roof of red tile in it and one front of brick.
- **Rebaked by the lead.** `npm run bake:diff`: 14,545 cells of the town grid changed in 58 squares of 20 m and 4,555 of the harbour grid in 230, 19,100 in all, spread over the hills as expected. `npm test` after the bake: 671 of 671, the scripted flights of all six files among them.
- **Seen by the lead** on the higher preset, after the bake (no shader warning): the three slab terraces at about (-1060, 220) as stepped rows of one walling each; Crowthers Hill; Southtown from the river (the house by the water is one grey-and-cream pair, not three colours); and the split outlines nearest the mission perches: the row behind File 1's roofs at (-364, 76), the row above Bayard's Cove at (-327, -38) and the row by File 5's inn at (-281, 999) all read as stepped terraces with doors on the street. The outline near File 5's halt could not be seen from my viewpoint (inside a tree).
- The "after" pictures were retaken with the shared walling; three stray "before" pictures of Kingswear station were removed.

