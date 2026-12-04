# Trees: crowns close to, hedgebanks on the slope (agent `trees`, branch `agent/trees`)

Backlog item E-18. **The tree plan did not change and no rebake is needed.** `Woodland.plant()` and `treesIn()` are
untouched: same places, heights, crowns and conifer flags. Everything new is drawing only, under the woodland group,
which the collision capture skips. Hedgebanks were never solid.

Two container restarts killed my last browser runs. The lead is doing the rest of the browser work: the after pictures
on the high preset, the after dusk and night pictures, and the picture review. **What is unverified is listed below.**

## What changed, and why

### The close form (`src/render/trees.ts`, `src/render/green/treeShapes.ts`)

From 5 to 40 m, a crown was a dozen flat green polygons (`docs/screenshots/1967/trees/before/t1_crown_8m.png`).
Better shading alone could not fix that, because the straight edges are in the outline. So the trees nearest the eye
get a third form.

- **Which trees.** Every tree whose foot is within `CLOSE_M` = 60 m of the eye (3D distance, measured in the
  woodland's frame from the camera's world position). There are two instanced meshes, broadleaf and conifer, named
  `woodland-close`, each holding up to `CLOSE_MAX` = 400 trees. They are refilled when the eye has moved 4 m. The
  check sits on the woodland's every-eighth-frame update.
- **Each tree is drawn by exactly one form.** The CPU puts every tree within 62 m into the close meshes, a 2 m
  margin. The shaders then make the choice from one uniform, `uClose` = (eye x, y, z, 60²), and the same
  instance-matrix translation:
  - The near and far forms' colour shader drops any instance whose foot is inside the sphere: its vertices go outside
    the clip, so it is degenerate.
  - The close shader drops any instance whose foot is outside the sphere.

  Both shaders run the same comparison on the same float32 numbers, so the two sets complement each other. In theory
  two programs can round differently at the exact edge; I have not seen that happen.
- **When a mesh is full** (over 400 trees within 60 m, possible only in dense wood at ground level): radius² is set to
  0, the close meshes are hidden and every tree goes back to the near form. Nothing goes missing; you simply lose the
  close look there. I did not measure how often this happens; 60 m in closed wood at 8.5 m spacing is roughly 150 to
  200 trees.
- **Shape.** The close form is the near shape plus **leaf sprays**:
  - 12 cards per broadleaf clump (96 per tree, less a few buried in the middle) and 10 per conifer clump.
  - Each card's six corners sit at one point on the clump. The vertex shader spreads them in view space, so each card
    is a billboard, and the card follows the morph by kind and the sway exactly as the clump does.
  - The fragment shader cuts each card into a ragged round of pointed oval leaves. There are three staggered grids of
    leaves, each with its own angle, size and shade, thinning towards the edge.
  - Spray normals are bent halfway towards the eye. Without that, rim cards caught a grey grazing sheen from the sky.
  - The shadow lookup is moved 0.24 out of the clump, so a card's centre is not read as inside the crown's own shadow.
  - Close to, the trunk is 7-sided with smooth normals, flares into roots at the ground, and has 4-sided limbs.

  Triangles per tree: about 380 broadleaf and 230 conifer, against 188 and 122 for the near form.
- **No pop at the edge.** The sprays grow from nothing between 54 m and 36 m (`CLOSE_FULL_M`), measured as the eye's
  real distance to each card. At the handover radius a close tree is the near tree, apart from the trunk (7 sides
  against 5 at 54 m).
- **Shadows.** The close form casts none. The near form's depth material is not told about the close sphere, so it
  keeps casting every tree's shadow from the same clumps, and the shadow budget is unchanged. The sprays therefore
  cast no shadow of their own, so the shadow edge is a little rounder than the leafy outline.
- **Compiled at load.** The close meshes are made empty and hidden in the constructor, so the loading screen's
  `compileAsync` compiles their program. Under SwiftShader, which has no `KHR_parallel_shader_compile`, there is no
  warm-up at all, as for every other shader.

### Shading for every near tree (within about 170 m)

This is in the shared tree material, so it applies to the near and close forms alike:

- leaf-sized light and shade and a fine bump, in metres, taken from each tree's rested place in the world (so the
  pattern sways with the leaves);
- the crown's rim worn into ragged leaf sprays by `discard`, where the surface turns away from the eye, fading out
  between 70 and 170 m;
- the sun through the edge of the crown when it is behind the tree;
- bark furrows running up the trunk; bark a little darker and browner (`BARK` 0x2a2018).

The leaf noise no longer uses `sin`: it is a multiply-and-fract hash, and the per-tree offset is wrapped with
`mod(…, 89)`. Large-argument `sin` differs between graphics cards.

### Cordylines (`src/render/green/townGreen.ts`)

Each head now has 26 flattened sword leaves that arch over at the outside, plus a skirt of brown dead leaves under
the head. Before, each head was 12 sticks, and from a gull's height it read as a bare twig. There are 10 palms, so the
cost is negligible.

### Hedgebanks follow the ground (`placeGreen.ts`, `townGreen.ts`)

- Before, each 10 m length was a box rotated to the slope. It leaned, made sawteeth at the joints, bridged hollows and
  hung off side slopes.
- Now each length is **sheared, not rotated**. Its x runs from end to end and rises with the ground, it stays upright,
  and two lengths meet at the same height at their shared end.
- A new pure function, `hedgeFit(seg, groundAt)`, gives the ground at each end, three bends along the length (a
  quarter, a half and three quarters) and the slope across it. The vertex shader bends the shape along its four
  sections and tilts it across.
- The shape is now two battered prisms, a bank from 0.55 m below ground and a hedge rounded over the top. It has no
  floors: 76 triangles a length, where it was 36.
- The beds share that shader and get a zero `aBend` attribute.
- `TownGreen.hedges` exposes the lengths, for tools.

### Not done (chosen)

- Grass at the foot of trees; that is the vendored terrain shader.
- 1967's own hedges traced from the Ordnance Survey (still the owner's call, see `green.md`).
- Ragged tops on the hedges.
- Spray shadows.
- Sprays on the far side of the crown's core: the core hides them anyway.
- The yew column. It is stretched 2.7 times upright, so its sprays are sparser up its height.
- The near form itself is unchanged in geometry (188/122), so the woods out to 850 m cost what they did.

## Interfaces

- `TreeUniforms.uClose: { value: Vector4 }` (new, required). It is shared by the colour materials.
- `treeMaterial(u, close?)` sets `defines.TREE_CLOSE` for the close form. `CLOSE_M` and `CLOSE_FULL_M` are exported.
- `broadleafShape(near, close?)` and `coniferShape(near, close?)`: the close shapes carry `aCard` (u, v, half size,
  seed).
- `hedgeFit`, `HEDGE_BENDS`, `HedgeFit` (`placeGreen.ts`, pure). `TownGreen.hedges`.
- `tools/trees1967.json`: the picture poses. `tools/budget/views.cjs` gains `t1_crown_close`, a broadleaf from 8 m;
  it is not in the e2e caps.

## Verification

- **Tests, on the branch after merging origin/main (04b18ff and later):** `npm run typecheck` clean, `npm run lint`
  clean, `npm test` 67 files and 635 tests passed. The new tests are:
  - `tests/green/treeShapes.test.ts`: the near and far forms keep 188/122/30/22 triangles; the close form's cards have
    six corners at one point, aPart 1 and a size; more than 30 cards a tree; under near + 260 triangles.
  - `tests/green/placeGreen.test.ts`: hedgeFit puts the ends on the ground, dips into a hollow, reads a 1 in 2 side
    slope, and gives no step at a shared end.
- **CI:** run 47229084556 on 04b18ff, the merge with main. Type check, lint, tests and build passed, and so did every
  browser suite I saw finish, `budget` among them. Two suites (`a11yends`, `gate`) were still running when I last
  looked; the lead reports that the whole run passed. **No cap was raised.**
- **Budget, my own runs** (`node tools/budget.cjs`, 3 December, before main moved, so without Sandquay). Before means
  main at e020721; after means my branch at the commit with hedges as prisms and the close-only trunk. That is before
  the palm change, which adds a few hundred triangles at most. Calls / triangles per frame, all passes:

  | view | Balanced before | Balanced after | cap | Performance before | Performance after | cap |
  |---|---|---|---|---|---|---|
  | s05_town_roofs_oblique | 907 / 7.99 M | 907 / 8.05 M | 1000 / 8.8 M | 393 / 3.28 M | 393 / 3.34 M | 435 / 3.65 M |
  | s08_lower_ferry | 1243 / 7.94 M | 1243 / 8.00 M | 1370 / 8.75 M | 660 / 3.77 M | 660 / 3.83 M | 730 / 4.15 M |
  | m1_opening | 1593 / 10.59 M | 1593 / 10.71 M | 1750 / 11.65 M | 539 / 3.80 M | 539 / 3.86 M | 595 / 4.2 M |
  | m6_opening | 1752 / 12.28 M | 1752 / 12.34 M | 1990 / 13.9 M | 446 / 3.45 M | 446 / 3.51 M | 520 / 4.05 M |

  The extra 0.06 M is the hedgebanks (76 triangles a length instead of 36). Draw calls are unchanged: no close tree
  falls within 60 m at these views.
  - An earlier version that put the rounder trunk on every near tree cost +0.2 to +0.55 M. That is why the trunk is
    now on the close form only.
  - Where trees are close, the close form adds 2 draw calls in the main pass (none in the shadow passes) and about
    380 triangles per close broadleaf. That is roughly 30 to 70 k in a wood. **I did not get a measured figure:** the
    `t1_crown_close` run died in a restart.
- **Load time:** not measured. Both runs were killed. The extra load work is two small geometries and one more
  program (compiled lazily under SwiftShader).
- **Pictures I looked at** (640×360 and 960×540, default preset, my branch before the merge; the shoot logs had no
  `useProgram`, `Shader Error` or `not valid`):
  - **Crown at 8 m.** The outline now reads as leaves; before, it was flat polygons (compare `before/` and `after/`
    `t1_crown_8m`).
  - **From below against the sky.** A leafy fringe, with no grey sheen once the normals were bent.
  - **At 25 m.** A softer crown.
  - **Hill gardens.** Garden trees and shrubs with ragged outlines.
  - **Steep hedgebank.** It runs down the slope as one continuous bank, with no steps.
  - **Hanging woods from the river.** No change at that distance, as intended.
  - **Gardens with the new palms.** Heads visible.
  - **Dusk at 20:05 UTC.** Reasonable. My 20:55 UTC attempt was too dark to show anything, so the steps file now uses
    20:05 for dusk and 22:50 for night.
- **In the repo:**
  - `docs/screenshots/1967/trees/before/` and `before-high/`: all 11 views, from current main.
  - `after/`: t1 to t8, default preset, from my branch at 11f26ea, before the merge. The run was cut short after t8.

## Not verified (please look)

- The after pictures on the high preset, and the after dusk and night pictures (t9 to t11): not taken on the final
  build.
- **The handover seam.** Fly towards a tree from 70 m to 30 m and look for:
  - the trunk changing from 5 to 7 sides at 54 to 60 m;
  - sprays popping when the sphere is refilled (every 4 m of eye movement), rather than growing in;
  - any tree drawn twice, or missing, right at 60 m.
- **The cap in dense woods.** At ground level inside the hanging woods, does the close form switch off (radius² 0)?
  That shows as the whole close look vanishing at once. If it happens often, `CLOSE_MAX` could rise to 600 at little
  cost, or `CLOSE_M` could drop to 45.
- **Sway.** The sprays should move exactly with their clump; both run the same morph. Worth one look in motion with
  wind, and one with reduced motion on (both should be still).
- **Shadows.** Spray shadows are absent by design. Check that nothing looks wrong where a tree in sun casts its clump
  shadow onto its own sprays. The 0.24 offset of the shadow lookup is a guess that looked right in one view.
- **Rim wear on near trees between 70 and 170 m.** With `discard`, it might shimmer as the camera moves at low
  resolution. Stills looked fine.
- **On a real graphics card.**
  - The `discard`-heavy sprays cost overdraw.
  - The degenerate-vertex trick for skipped instances (gl_Position z = 2, w = 1).
  - `fract`-hash noise at world coordinates up to about 12,000 (fine in fp32, but worth a look for banding).
  - The derivative-based bump on the core, which is turned off on the sprays.
- **Hedgebank corners.** Where two lengths meet at an angle, their ends overlap by 3% and show a small dark wedge.
- **Palms** from the chase camera.

## For the owner

- The close look costs nothing far away, but it switches off in dense wood if more than 400 trees stand within 60 m.
  Whether to spend more there (a bigger cap) is a call to make once someone has flown through the woods on a real
  card.
- 1967's hedges (tracing the old Ordnance Survey) remain open, as in `green.md`.
