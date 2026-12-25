# Houses, second sitting: the small real things, three fronts, the shop windows

Agent `houses2`, branch `agent/houses2`, from `lead/b10` at 02a04a5. For O-103. Nothing solid, nothing to bake, no word for the
player, no texture file, no cap raised. Brief: `reports/agents/briefs/houses2.md`.

## Where each item stands

| Item | State |
| --- | --- |
| 1. Small real things near the gull (D308) | **Built.** Gutters on brackets, hoppers, downpipes with shoes, soil stacks, hoods, doorsteps, scrapers, milk, area railings, dustbins, coal bunkers, washing that moves. |
| 2. Three fronts (C-5, C-10, C-13) | **Built.** The Butterwalk's fascias are blank (D319). |
| 3. Goods behind the glass | **Built**, Balanced and Ultra. Smooth keeps the flat picture. |
| 4. What the first sitting left | **Looked at, and mended**; two defects found and cured, and the dotted lines. One hairline is left (below). |

## How each is worked

**1. The small things.** `src/render/fabric/nearPlan.ts` says what a wall has, by the building's number, the wall and its plan: the
same pipes, hoods and stacks the wall's shader paints (`wallPlan.ts`), and what the shader never had. `nearWorld.ts` says where
nothing may stand: a carriageway, a way, another house, a landmark, 7 m round File 1's
table and the sentry's round to the bakery's sill, 6 m round an addition.
`nearThings.ts` is the pool: instanced meshes filled again as the camera moves, nearest first, to a budget of 56,000 triangles
(Balanced, Ultra) or 15,000 (Smooth), to 44 m (small things 20, slim ones 32; on Smooth 62 per cent of that). Over the last
3 m of its range a thing sinks into its wall or the ground while the painted one comes back (`painted`, `uNearEye`,
`facade.ts`). An end wall under a verge keeps its painted pipe at any distance: there is no gutter for a real one to serve.
The washing takes the wind at its place as the flags do, and hangs still under reduced motion.

**2. Fronts.** The Royal Castle Hotel (`castleGroundFloor`, `landmarks67/details.ts`) has a door right of the middle, an eared
surround under a frieze, two fluted columns, sashes left and a triple one right, on a coat laid round them. The Butterwalk
(`buildWalkShops`, `landmarks67/butterwalk.ts`) has four shopfronts at the back of the walk with stock on shelves, drawn within
70 m. The Pannier Market has sandstone rubble, brick shafts and slate in courses: the kit's surfaces can now be named by colour
(`Kit.named`, `src/render/landmarks.ts`), and every slate-coloured roof of the landmarks takes courses the same way (item 4).

**3. Shop windows.** The picture's bed is a floor 0.4 m deep behind the glass, the goods stand at its back and move against the
bars with the view, the gaps between them show the shop 1.6 m in, and the back is dimmer and greyer than the street, darkest
under the window's ceiling and at its cheeks (`DEPTH.goods`, `DEPTH.shop`).

**4. What was left.** Seen from 6 m in a raking sun: the peak light, stairs' windows, larder light, soil stack and blocked window
hold. Mended: a gable's low window whose sill had been lifted past its head was a sill and a rail with nothing over them (now no
window), and a blocked window in hung slate was a blue panel (now slate's colour). The breast on a plain gable has an edge, a
shade in its angle and soot from the pots.

**The dotted seam in Clarence Street** was two faults in the shader, neither in the geometry. The stones' length changes course by
course, and the course was read level while the drawn bed wavers, so the length changed a hand above or below its bed, through the
middle of a stone. And each pattern took its pixel's footprint from a number that jumps half a stone at every course, so the
pixels on the jump took the far pattern's mean: a dotted line. Both are read from the place itself now, in rubble, brick, slate
and ashlar. **Still there:** a dotted dark hairline where two houses of one row meet, seen from about 3 m by the yard at (−424,
557): two walls that do not share their corner to the last bit. The cure is in the vertices, which this sitting may not move.

## What it costs

**Frames.** The wall's material and the small things now, against the starting commit's material with the small things hidden, on one
build, frame about (software renderer, other agents at work on the machine). Means of 10 frames; a single eye wanders by 5 to 10
per cent, as the eyes with nothing near show. The landmarks' new surfaces (slate, rubble) are on both sides and so not in it.

| Eye | Smooth | Balanced | Shimmer, Smooth: before, after | Shimmer, Balanced: before, after |
| --- | --- | --- | --- | --- |
| Foss Street | ×1.04 | ×0.95 | 13.05, 13.13 % | 13.70, 13.40 % |
| Foss Street, 25 m up | ×1.02 | ×0.94 | 3.91, 3.91 % | 4.82, 4.84 % |
| Clarence Street, 25 m up | ×1.04 | ×0.99 | 2.96, 2.96 % | 3.29, 3.35 % |
| The roofs, 60 m | ×0.99 | ×0.94 | 3.07, 3.07 % | 3.51, 3.50 % |
| The roofs, 32 m | ×1.02 | ×0.93 | 4.66, 4.65 % | 5.10, 5.12 % |
| From the river | ×0.99 | ×0.99 | 1.67, 1.66 % | 1.80, 1.79 % |
| 300 m up | ×1.10 | ×0.99 | 1.22, 1.22 % | 1.25, 1.25 % |
| Mean | ×1.031 | ×0.962 | | |

Taken again on Smooth at 20 frames: Foss Street ×1.01, Clarence Street from 25 m ×0.96, 300 m up ×0.98. So the ×1.10 at 300 m,
where nothing of ours is near, was the machine; with the second readings in their places the Smooth mean is ×0.99. Shimmer is the share of pixels that change by more than 24 when the eye moves 0.1 m.

**Triangles.** The pool: Smooth 4,100 to 8,600, Balanced 12,800 to 29,500 at the eyes looked at (caps 15,000 and 56,000; the brief's
are 20,000 and 60,000). The three fronts are about 3,300, the Butterwalk's 1,930 of them only within 70 m.

**The budget suite**, 35 of 35 before and after, on both presets, no cap raised (calls / million triangles):

| View | Smooth before | after | Balanced before | after |
| --- | --- | --- | --- | --- |
| Roofs | 397 / 3.54 | 399 / 3.54 | 889 / 8.56 | 894 / 8.57 |
| Lower ferry (C-22) | 641 / 4.04 | 641 / 4.04 | 1214 / 8.39 | 1214 / 8.40 |
| File 1's opening | 552 / 4.03 | 560 / 4.04 | 1524 / 11.38 | 1551 / 11.40 |
| File 6's opening | 425 / 3.92 | 434 / 3.93 | 1646 / 13.60 | 1660 / 13.62 |

Nothing of this sitting shows at the lower ferry on Smooth, so nothing had to be won back there; it stands 2.7 per cent under its cap.

**Load** (`tools/measure-load.cjs`, three runs, median to the title): 19.5 s before, 16.2 s after. The gain is the machine's, not ours:
what is made at the title rose from 1,554 to 1,569 objects, 348.8 to 349.7 MB; textures 48 and programs 55, both unchanged.

## Pictures

`docs/screenshots/houses2/`: `befores.jpg` and `afters.jpg` are the sheets; single pictures are `<eye>_<preset>_before.jpg` and
`_after.jpg`, eyes in `tools/houses/views.cjs`. `small_wash` has a second `_after_1s` (the line moved) and a `_still` pair
(reduced motion: it did not). For the shop window, the cove and the washing the "before" is the starting commit's wall material
with the small things hidden on the new build (`OLD=`, `tools/houses/shots.cjs`); the rest are of the starting commit's own build.

## Read and guessed

In `docs/1967/fabric.md`, "The small things on a house, and three fronts", with how sure each is. Read: the list entries for the
three fronts. Guessed: every size and colour on them, what the four shops sold, and every share (how many hoods, scrapers,
railings). No web page was looked up for this sitting.

## Handoffs

- `src/render/roads.ts`: `onCarriageway`, so that no doorstep stands in a road.
- `src/gull/view/heightCapture.ts`: `near-things` in the bake's `SKIP`.
- `src/gull/view/gullScene.ts`: `near-things` left out of the water's mirror.
- `tests/fabric/facadeAudit.ts`: `Built.nearWalls`, for the tests.

## What still reads as a model, and why

- Doors on Smooth are one flat colour: the panels are not in its shader.
- Pale specks on net curtains and flaking paint near to (Bayard's Cove, `cove_five`; a green door on Smooth): the first sitting's
  noise, there before and after, seen late and not mended.
- The newsagent's covers are pale mauve and green, brighter than print of 1967: that is the goods' atlas, not the depth.
- The lawns come to the wall's foot with a hard edge at many backs; the ground is not this sitting's.
- The pavement stops short of some corners, and loose kerbs lie in the road at the Pannier Market's corner, (−480, 385): the
  ground's, reported and not moved.

**Not built because it would have to be solid:** the bins, bunkers and railings are walked through (D320); nothing else was left out.

## Checks

Each exit 0, on the merged tree: `npm run typecheck`, `npm run lint`, `npm run build`; each alone, every file of `tests/fabric/`
(`facadeAudit` 14, `hillCut` 6, `housesSame` unchanged, `nearThings` 13, new) and `tests/gull/` `threeFronts` (3, new), `finish`,
`signsFit`, `listed`, `shadowCull`, `landmarks67`, `oldtown`, `market`, `churches`, `additions`, `monuments`; the `budget` suite, 35 of 35. The
audit passes before and after with its limits unchanged; it reads positions, and `housesSame` holds those by hash. No shader
error or warning in any picture run. No command was refused.

## For the owner

D317 to D321 in `reports/backlog.md`, all "built as recommended" but D319 (names for the Butterwalk's shops: left blank).

## For `CLAUDE.md`

- **The small real things on a house stand only near the camera, and are drawing only.** Gutters, pipes, hoods, steps, railings,
  bins, bunkers and washing are a pool of instances that follows the camera (`NearThings`, `src/render/fabric/nearThings.ts`),
  planned by the building's number (`nearPlan.ts`) and kept off roads, ways, landmarks and File 1's table (`nearWorld.ts`). The
  wall's shader paints the same gutter, pipe and hood beyond, and the two change over the last 3 m of the range: a change to
  where one is drawn is a change to both (`NEAR`, used by the shader). The group `near-things` is in the bake's `SKIP`; nothing in
  it may become solid without the scenery's lists, the same on both presets. `tests/fabric/nearThings.test.ts` holds every kind
  on the real town. A coursed pattern in the wall's shader takes its pixel's footprint from the place (`courses(..., at)`),
  never from the staggered course, which jumps: that drew dotted lines along the beds. A landmark's kit names a surface by its
  colour (`Kit.named`; slate by `SLATE_HEX`, `src/render/landmarks.ts`).
