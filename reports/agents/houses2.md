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

@@COSTS@@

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
- The newsagent's covers are pale mauve and green, brighter than print of 1967: that is the goods' atlas, not the depth.
- The lawns come to the wall's foot with a hard edge at many backs; the ground is not this sitting's.
- The pavement stops short of some corners, and loose kerbs lie in the road at the Pannier Market's corner, (−480, 385): the
  ground's, reported and not moved.

**Not built because it would have to be solid:** the bins, bunkers and railings are walked through (D320); nothing else was left out.

## Checks

@@CHECKS@@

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
