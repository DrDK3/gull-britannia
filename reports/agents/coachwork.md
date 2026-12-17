# coachwork: curved car bodies, buses, the garrison's lorries and the tank (O-68, second round)

Brief: `reports/agents/briefs/coachwork.md`. Branch `agent/coachwork`, from `lead/round4-start` (1ad1831), with
`origin/main` (a09d878) merged in before the trial bake.

No measured shape moved: `tests/gull/moverShapes.test.ts` passes without `tools/movers-shapes.ts` being run, the
trial bake changes **no list**, and every vehicle's measured triangle count is what it was. What the bake does
change is 72 cells of the grids under the **parked buses**, which are baked as drawn (see "The trial bake").
`moverShapes.json` is not regenerated: its Lower Ferry floats' rows are main's after the merge.

## The list from my before pictures

Studio sheets (`wheels.html`) and the game at the kerb, a first-floor sill and 40 m (tools/motors views, both
presets). Worst first:

1. **Car bodies are slabs** (the lead's item 1): the flank and the roof meet at a hard edge, and every panel is
   lit as one facet, so a car reads as a box with a car's outline painted on it. Worst at 1.8 m on Victoria Road.
2. **The tilts** of the garrison's lorries: a rectangular block with stripes on its top. At the Kommandatura
   (the owner's own picture, O-51) this is what a stranger sees first.
3. **The tank's tracks**: a straight bar for the return run, wheels that are flat drums, no sprocket.
4. **Paint**: every vehicle one clean colour, army green as polished as a saloon's.
5. **Buses and vans**: square-edged boxes (the decker's roof is the profile's straight extrusion).
6. **Lamps and bumpers**: lamps are white discs, bumpers square bars.
7. Glass reads acceptably in the game (it takes the sky), dark in the studio (no environment there).

## What changed, item by item

New file `src/render/period/loft.ts` (mine): `loftProfile` takes a vehicle's side profile and draws a section at
each station along it (the foot tucked under, the flank, the shoulder rolled over, the top crowned) and joins them
into one surface with smooth normals; it stays inside the extrusion it replaces, and its top on the centre line is
the profile's own top (the crown falls `crown` m to each side: 0.02 to 0.03 m, inside the 0.05 m the brief allows
where a gull lands). `roadDirt` and `weather` darken the paint by vertex colour (`aTint`, read by `mergeParts`): no
triangle. `Kit.fine(plain, finer)` (`geom.ts`) is craft's `Part.use` in one call: near, the plain form is measured
and the finer one drawn; far, the plain one alone.

1. **Car bodies** (`carFromSpec`, `loftCar`): every saloon's body and its glasshouse are lofted. The body has a
   rolled shoulder (0.085 m), a crowned top, a tucked foot, ends rounded in plan, the spec's own taper; dense
   stations round each wheel arch. The glasshouse is lofted from the cabin with its belt let 4 cm into the body,
   drawn in (tumblehome 0.075 m), and cut into glass and body by quad: the roof, the A and C pillars, each B pillar
   0.09 m wide, the rear quarter behind the last side window. The Minor's (and Traveller's and van's) wings are
   lofted too (`wing`). The Farina's fins sit 0.09 m deeper into the rolled shoulder near, so they no longer float.
   Each car's marks (reverse rake, fins, the Minor's wings) come from its spec and survive the loft; I did not add
   new marks (Mini's seams, Cortina's round tail lamps, Rover's grille): see "What is left".
2. **Glass**: frames and pillars now have thickness and roll with the roof (the loft's classification), and the
   glazing's roughness was already 0.1 (`ROLE_FINISH.glass`), so it takes the sky. No interiors (D131).
3. **Brightwork**: headlamps are a turned bezel and a domed lens (`LENS`); bumpers are a round blade with rounded
   returns to the body and two overriders (`Kit.headlamps`, `Kit.bumper`, near only, measured as before). Lamps
   are not lit after dark (D132).
4. **Vans and buses**: the Bedford and Thames vans' bodies are lofted (`fcVan`: rolled roof edges, rounded nose in
   plan, road dirt) with two pressed ribs down each flank. The decker's upper deck, the single-decker and the coach
   are lofted (`busLoft`: a domed roof, rounded ends). The Land Rover, milk float, combination and scooter are as
   craft left them.
5. **The garrison's lorries** (`tilt`, `tiltCloth`, `cargoBed`, `zilFront`, `zilBox`): the canvas is lofted over
   its bows and sags 3.5 cm between each pair of them and draws in 1.8 cm at the sides, faded on top, darker at the
   foot, stained under each bow; the bows' sockets show along the foot with the tie rope; the back curtain is laced
   up a slit. The beds have their drop sides' hinges, stake pockets, tailgate chains and a towing hook; the ZIL kind
   has two towing hooks on its bumper, a blackout lamp hooded on its left wing and the starting handle's hole; the
   box body has its door's three hinges, handle, the aerial's insulator, rain strips and corner posts. Mirrors on
   arms and a jerrican were craft's. Not done: a spare wheel (no room on these chassis as modelled).
6. **The tank** (`tankHull`, `tankReturnRun`; drawing only, nothing moved: `TANK_GUN`, `TURRET_Z`, `TRUNNION`,
   `BARREL_M` and `tankParts` untouched, `tankGun.test.ts` 12 of 12): the return run is drawn lying on each road
   wheel's top and sagging between (4.5 cm over a full span) with its grousers moving forward a third of a link a
   phase (the bottom's lie still, as before); the sprocket has seven teeth turning with the phase, the idler a hub;
   each road wheel's five holes are dark faces on the disc (they were boxes: 600 triangles become 100) and a rubber
   tyre's ring shows on the face; a tow cable runs along each track guard. No IR lamp (the searchlight was there).
7. **Paint** (`weather`): every car, van, lorry and bus is darker and browner within 0.25 to 0.35 m of its lowest
   paint; the garrison's vehicles within 0.7 m and dulled and streaked 6 per cent; the tank's hull 1.4 m up from
   its foot. Lofted bodies carry their own dirt, fanned behind each wheel (`roadDirt`). No triangle.

One bug found and fixed on the way: the deck loads and the vessels merge a car's parts with three's
`mergeGeometries`, which fails when some have `aTint` and some do not; the first budget run showed it ("mergeGeometries
failed" and a TypeError in the console). `carParts` (`src/render/carShape.ts`, marked) now leaves the attribute out,
and `tests/gull/craft.test.ts` has a test that every car type merges (it fails without the fix).

## Triangles of each model, near (far and measured unchanged)

| model | before | after | | model | before | after |
|---|---|---|---|---|---|---|
| ado16 | 2,760 | 4,206 | | minorvan | 4,326 | 5,184 |
| minor | 5,268 | 6,124 | | bedford | 2,694 | 3,662 |
| traveller | 5,436 | 6,396 | | thames | 2,718 | 3,764 |
| anglia | 2,866 | 4,084 | | decker | 3,610 | 3,944 |
| mini | 2,820 | 4,052 | | single | 3,112 | 3,242 |
| cortina | 2,958 | 4,488 | | coach | 2,708 | 3,138 |
| farina | 2,880 | 4,402 | | tank | 5,264 | 5,928 |
| minx | 2,856 | 4,446 | | zil6 | 3,624 | 4,686 |
| imp | 2,732 | 4,202 | | zilbox | 3,872 | 4,132 |
| herald | 2,862 | 4,128 | | gaz66 | 2,828 | 3,794 |
| victor | 2,794 | 4,422 | | gaz69 | 2,756 | 2,776 |
| rover | 2,848 | 4,502 | | others | as before | |

All under craft's caps (car 7,000, van 6,000, bus 5,500, military 5,500, tank 6,000); no cap raised. The far
models are unchanged, so far < 0.6 × near holds with more room.

## The budget (this machine, `tools/budget.cjs`, totals over all passes)

| view | performance before → after | cap | balanced before → after | cap |
|---|---|---|---|---|
| s05_town_roofs_oblique | 406 / 3,595,283 → 406 / 3,595,283 | 435 / 3.65 M | 927 / 8,587,834 → 927 / 8,609,024 | 1000 / 8.8 M |
| s08_lower_ferry | 665 / 4,142,830 → 665 / 4,142,830 | 730 / 4.15 M | 1296 / 8,502,651 → 1296 / 8,516,547 | 1370 / 8.75 M |
| m1_opening | 573 / 4,077,165 → 573 / 4,077,165 | 595 / 4.2 M | 1585 / 11,367,680 → 1585 / 11,389,268 | 1750 / 11.65 M |
| m6_opening | 481 / 3,991,694 → 481 / 3,991,694 | 520 / 4.05 M | 1843 / 13,748,792 → 1843 / 13,799,928 | 1990 / 13.9 M |
| s15_embankment_cars_close | 525 / 3,460,359 → 525 / 3,461,215 | – | 1005 / 6,936,078 → 1005 / 6,940,226 | – |

No draw call added anywhere. Performance: the four capped views are unchanged to the triangle (its near models are
drawn within 14 m only); s15 +856. Balanced: +21 k, +14 k, +22 k and +51 k; of m6's +51 k, cars 31 k, the car
parks (`dart-fixed/layout67`) 14 k, parked buses 6 k. File 6's opening has 100 k left under its cap. Measured on
the branch before main's vessels round was merged; vessels changed no vehicle.

## The trial bake (`npm run build`, `bake:collision`, `bake:diff`, after merging main; then restored)

| grid | cells | where (20 m squares) | change |
|---|---|---|---|
| collision-town (0.5 m) | 66 | (-380, 540) 32, (-400, 540) 23, (-260, 520) 8, (-400, 520) 2, (-280, 520) 1 | all down: 0.06 to 2.63 m |
| collision-harbour (2 m) | 6 | (-280, 520) 2, (-400, 540) 2, (-260, 520) 1, (-380, 540) 1 | all down: 0.06 to 0.14 m |
| every other grid | 0 | | |

"No list changed." The files the bake wrote: `collision-harbour.i16z`, `collision-town.i16z`, `-cover`, `-drop`
and `collision.json`. These are the parked buses (the bus park and the stop): they are baked as drawn
(`population.ts`, set 'fixed'), and their lofted roofs fall away at the edges (the shoulder) and are rounded at the
corners in plan (0.2 m), so cells at a roof's edge lose up to 0.54 m and cells at a corner, which held the roof's
corner before, now hold what is under it (up to 2.6 m lower). Nothing rises. A gull standing on a bus's roof
stands where it stood; one landing on its very corner finds it rounded. D133.

## Verification

- `npm run typecheck` 0, `npm run lint` 0 (after the merge).
- Each alone, before the merge: craft 6/6 (7/7 with the new test), street1967 11/11, moverShapes 2/2 (not
  regenerated), solids 24/24, carsAndPeople 2/2, roadTraffic 5/5, ferryQueues 4/4, tankPatrol 11/11 (round 13.98
  min, car hits 0, folk hits 0), tankGun 12/12, tankEntrance 1/1, garrisonPosts 3/3, battery 7/7, permits 7/7;
  motors and closeup 10/10.
- `npm test` on the trial bake (after merging main): exit 0, 221 files, 1,912 tests passed. Then
  `git checkout -- public/geo` (exit 0): nothing of the bake is committed.
- `npm run build` 0. Budget as above, no shader warning, no console error after the fix.
- Not run: the `budget` browser suite (`npm run e2e -- --only budget`): the budget tool's figures above are the
  same views and caps; the lead should run the suite on merge. Load time not measured (the change adds geometry
  built at load for the fleet's near models only, cached per model).

## Pictures (`docs/screenshots/coachwork/`)

- `studio-cars.png`, `studio-vans.png`, `studio-buses.png`, `studio-military.png`, `studio-tank.png` (before /
  after side by side), `studio-tank-side-after.png`, `studio-zil6-rear-after.png` (the laced back and hinges).
- `game-quality-high.jpg` and `game-no-query.jpg`: the same six eyes before and after on each: the South
  Embankment from the pavement (2.2 m) and a sill (10 m), Victoria Road from the pavement, the Kommandatura's line
  from the pavement, a sill and 40 m. The Embankment's pavement view is 20 to 40 m from its cars and shows little;
  Victoria Road's (the Anglia at 2 m) and the Kommandatura's show the change best.
- `budget-views-perf.jpg`, `budget-views-bal.jpg`: the five budget views before and after (s15 is the kerb at
  1.8 m).

## Handoffs

- `src/render/carShape.ts`: `carParts` drops `aTint` (marked `// Gull Britannia: (coachwork)`): needed by deckLoad
  and vessels, which merge with three's `mergeGeometries`. No `// handoff:` elsewhere.

## What is left

- Each car's own marks beyond its profile: the Mini's external seams and hinges, the Cortina's round tail lamps,
  the Rover's upright grille, the Anglia's hooded lamps. The loft carries the profile's marks (fins, rake) but adds
  none.
- Quarter lights and a chrome screen surround; the Land Rover's cappings; the decker's stair seen through glass.
- Lamps lit after dark (D132), interiors (D131).
- The milk float, combination, scooter and Land Rover are not lofted.
- The tank's IR lamp; the lorries' spare wheels.

## Decisions for the owner

- **D131 Interiors behind the glass: not built.** Recommended: keep the glass opaque and reflective. Seen-through
  glass needs a second, transparent draw (the fleet is one batch), and seats and wheels in every near car cost
  1,000 to 1,500 triangles each where balanced File 6 has 100 k to spare.
- **D132 Lamps lit at dusk: not built.** It needs an emissive term in the shared paint shader by role (no draw
  call) switched by `setDaylight`; recommended for the next round, as a shader edit with its own pictures.
- **D133 The parked buses' rounded roofs are baked.** 72 cells under the parked buses fall (none rises; no list
  changes). Recommended: accept, and bake on merge. The other way is to keep the parked buses square (draw the loft
  only on the moving ones), which needs a new `Part.use` for "fixed and measured, not drawn on the move".
