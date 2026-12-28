# windscreen: road vehicles that are seen into

Branch `agent/windscreen`, from `lead/b10` at 63f27dd and merged with it since. The owner, 28 December: "Please improve graphics for car windows."

## What a player now sees

- **A car has an inside.** From above and at the kerb you see seats, a big thin wheel on its column, the dash with two dials, the parcel shelf, the mirror and the sun visors, and through the far windows the street beyond.
- **Somebody drives what drives.** One of four drivers has both hands on the wheel. One time in three somebody sits beside them, and now and then there is a child in the back. People sit waiting in the ferry queues' cars and on the ferries' decks. The driver of the garrison's lorry on the South Embankment is asleep under his cap. Parked cars are empty.
- **The two moving buses** have rows of seats, a driver and six passengers.
- **The glass is clear, dusty and framed.** The screens have two wiped arcs in the dust, black rubber and, where the model had one, a bright strip. The side windows have straight edges and quarter-light bars.
- **At a glancing angle the glass mirrors** the sky, the roofs and the road by the same law as the houses' panes. After sunset the insides are all but dark.
- **The wheel is on the right** in every British vehicle, and on the left in the garrison's and in File 5's staff car.

## What gave the glass away, ranked

1. Every pane was one opaque navy, and near to it read as a painted panel. At the New Ground the cars' windows were the darkest things on the ground.
2. Nobody drove the moving cars.
3. The upper edge of the side windows was a staircase, cut along the loft's quads (the Minor was the worst).
4. The glass did not change with the angle: the same navy from above and along the road.
5. There were no rubbers or surrounds, so the glass met the paint with nothing between them.

## How a pane is drawn, and why

| Way | Weighed | Result |
| --- | --- | --- |
| a. Transparent mesh for the panes | A second draw, a second program at the title, and sorting against the water | Not built |
| b. Opaque pane with an inside worked out in the shader | No cost in draws, but no driver, and no street seen through the far window | Kept for what is far or not cut open |
| c. The near model cut open, a real inside, the pane blended and drawn last | Triangles, near models only | **Chosen** |

- **One mesh, one program.** The fleet is still one `BatchedMesh`. Its material (`coachMaterial`, `src/render/period/geom.ts`) blends by the pane's own alpha but stays in the list of solid things and writes depth. The mesh is drawn after the water (`COACH_ORDER`).
- **Order inside the batch** (`Fleet`): insides and sitters first, then plain far models, then near ones from the farthest to the nearest. A shadow map leaves the insides out.
- **Insides and sitters are instances of the same batch.** They are made after the title and shown only while their vehicle is in its near form.
- **The solid pane** (far models, parked buses, coach, milk float, tank) has the same mirror over the mean tone of what is seen through a near one (`SOLID_TONE`). The first tone I tried was too dark: about 65 of 255 on the picture where the near Minor's windows were about 110. The test now holds the tone to within a factor of two of the inside's.

### What it costs

| | Before | After |
| --- | --- | --- |
| Programs at the title, Smooth (`gate`, cap 56) | 53 | 53 |
| Vertices at the title (cap 7,730,000) | 7,505,791 | 7,505,791 |
| Draw calls, the ten views `budget` already held | the same | the same in nine; `m9_lighter` on Balanced 1,832 here and 1,876 on CI |
| New Ground from a gull's height, Smooth | 472 calls, 3.01 M | 473, 3.02 M |
| The same, Balanced | 883 calls, 6.32 M | 885, 6.37 M |

- The "before" column is from this machine and the "after" from CI (the run on the commit that added the view). The counts are not supposed to depend on the machine, but `m9_lighter` is a moving scene and I have not run it both ways on one machine, so I cannot say what its 44 calls are.
- No cap was raised. `budget` gained one view, `x4_new_ground_near`, capped at 10% over what it cost before my change.

| Near model, triangles | Before | After | Its inside |
| --- | --- | --- | --- |
| Twelve cars | 4,052 to 6,396 | 4,547 to 6,860 | 1,167 to 1,361 |
| Minor van, Bedford, Thames | 5,184, 3,662, 3,764 | 5,496, 4,488, 4,737 | 897, 1,190, 1,289 |
| Flatbed, coal lorry | 3,492, 4,140 | 4,408, 5,056 | 1,339 |
| Land Rover | 6,708 | 6,818 | 694 |
| ZIL, ZIL box, GAZ-66, GAZ-69 | 4,806, 4,276, 3,866, 2,776 | 5,167, 4,637, 4,290, 2,969 | 933 to 1,111 |
| Single-decker, double-decker | 3,334, 4,058 | 5,028, 5,496 | 2,619, 3,226 |

A sitter is 1,038 to 1,182. A near car with a driver is therefore about 2,900 triangles dearer in the main view (an 1100: 4,206 before, 7,492 now). The new view has about 0.3 M triangles in hand on Smooth and 0.6 M on Balanced: room for some 100 and 200 more such cars. The far models have the triangles they had.

@@TIME@@

## Which vehicles

| | |
| --- | --- |
| Seen into, with an inside | The twelve cars, the Minor van, both other vans, both lorries, the Land Rover, the garrison's four types, the two moving buses, the ferries' deck cars within 40 m, File 5's staff car |
| Solid pane with the mirror | Every far model, the parked buses and coach, the milk float, the combination, the tank |

@@PICS@@

## Verified

- `npm run typecheck` and `npm run lint`: clean.
- `tests/gull/carGlass.test.ts` (new): insides under a named cap and within the measured shape, the wheel's side, a driver in all that drives, a look in at the screen that meets the pane first, the far tone, the buses.
- `moverShapes`, `solids`, `motors`, `craft`, `later`, `closeup`, `crew`, `deckLoad`, `street1967`, `signsFit`, `m5`, `finish`, `peopleTown`, `townsfolk`: all pass, each file run by name. I did not run the whole of `npm test` here; CI did, in its eight parts.
- **No measured shape changed.** `moverShapes.json` is untouched and `moverShapes.test.ts`, which measures every model again, passes. `tools/movers-shapes.ts` itself does not run here: it stops at `import.meta.env` in `src/render/photo/load.ts`, which came with the photographed grounds and is not in my change. The lead may want it mended.
- **Nothing here should change the bake.** The parked buses take a finish but keep their triangles, and no parked car's place, model or paint moved. I baked nothing, so this is argued from the tests and not seen in a bake.

**The start of a file.** The first two runs after the merge failed one check, `onboarding` a (File 1 to the first input, under 10 s): 10.8 s and 12.0 s, where some fifty runs without this work lie between 4.8 and 9.8 s. The near models are made in the moment before a file begins (`later.ts`), and this work had doubled that. The cuts, the rubbers and the merge now write straight into arrays of their size (every model hashed: not a bit of any differs).

@@CI@@

## What is left, in the order a player would notice

1. **The parked buses** (five in the bus park, one at the stop) still have solid panes. They are baked as drawn, so cutting them open wants a bake.
2. A near car's far window is seen through its near one, but where two panes of one car overlap only one of them is blended, so the second pane's mirror can be missing.
3. No rain stands on the glass. In the wet the dust thins and that is all.
4. No street lamp is mirrored in the glass by night beyond the glint the lights give any surface.
5. The milk float's cab is open-sided and nobody drives it.
6. I built nothing for the wheelhouses (D484) or the railway carriages. Both could take a pane marked with `markPane` under `coachMaterial`, but each is in a mesh of its own, so it would cost a program unless one is already in use, and a saloon window by the platform would need its carriage sorted among the others.

## Decisions for the lead

| | Question | What I did |
| --- | --- | --- |
| D548 | How a car's pane is drawn | Way c above: cut open near, solid far, one program |
| D549 | Whether to open the parked buses | Left: it wants a bake |
| D550 | Whether insides are drawn on Smooth | Yes, within its own near range of 14 m |
| D551 | Who is in the cars | A driver in all that drive, people in the ferry queues, one sleeping soldier; everything else empty |
| D552 | Whether the staff car is driven from the left | Yes, though its body is the street's saloon |

## Handoffs

- `src/render/traffic.ts`: one line, telling a deck's load where the eye is.
- `src/gull/view/m5props.ts`: the staff car takes `furnishedParts` and `coachMaterial`.
- `src/render/population.ts`: the fleet's lines only (who is aboard; the parked buses' finish).
- `src/render/carShape.ts`, `src/render/deckLoad.ts`, `src/studio/subjects.ts`, `src/render/period/studio.ts`: small changes to follow the new glass.
- `tests/e2e/budget.e2e.cjs` and `tools/budget/views.cjs`: the new view.

## For `CLAUDE.md`

- **A road vehicle is seen into near to, and its panes are the last triangles of its model.** A pane is role `'glass'` with an `aPane` attribute (`markPane`, `src/render/period/inside.ts`), let through under `coachMaterial` (`src/render/period/geom.ts`: blended, writing depth, drawn at `COACH_ORDER`); any other glass merged with a finish is a solid pane with the same mirror. What is behind it is a `Cab` (floor, roof, `drive` 1 for the right and -1 for the garrison's left) that `insideParts` furnishes, drawn as instances of the fleet's one batch and only while the vehicle is near (`Fleet.furnish`). A new car gets all of it from its `CarSpec`; a new van or lorry from a line in `SHELLS`; a moving bus from `BUSES` (`busGlass.ts`). All of it is drawing (`Part.use` 'draw'), so no measured shape moves; a parked bus is baked as drawn and keeps its closed body. A cut is a flat one (`split`, `windowed`): never an `|x|`, which a triangle can span. `tests/gull/carGlass.test.ts`.
