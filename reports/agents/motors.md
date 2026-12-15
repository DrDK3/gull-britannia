# Agent `motors`: the town's cars told apart, and the garrison's motor transport (O-51)

Branch `agent/motors`, from `main` at 101c3a5 and merged again at 3765222 (the roads' re-deal, Noss's yard and the
kerb tuck are in). Brief: `reports/agents/briefs/motors.md`. Research: `docs/1967/wheels.md` §11.

## What changed

**The British cars' marks, modelled as shape** (`src/render/period/vehicles.ts`; both the near and the far model).
Every body is now rounded in plan and over its waist by its own measure (`taperGeometry`, `Taper` in
`src/render/period/geom.ts`), so a Minor no longer has a Cortina's slab sides.

| Model | Its marks now | Triangles near / far (main → now) |
| --- | --- | --- |
| Morris Minor | doors narrower than the humped front and rear wings (1.40 against 1.52 m), the ridge down the bonnet, round tail, strong taper | 3472 / 1020 → 4616 / 1344 |
| Minor Traveller | the same front, the ash frame | → 4784 / 1526 |
| Anglia 105E | long falling nose, hooded lamps, rear window raked forward under the roof's peak, small fins | 2154 / 638 → 2214 / 698 |
| Farina (Cambridge) | straight fins rising to 1.07 m at the tail, hooded lamps, side flash in the second tone | → 2228 / 688 |
| Mini | box on ten-inch wheels, the sill seam standing out (kept on the far model), door hinges, moustache grille | → 2168 / 632 |
| Cortina Mk 1 | round tail lamps standing out of the tail with a chrome ring, a crest along the rear wings | → 2306 / 684 |
| Herald | the bonnet's seam across the scuttle and down the flanks, canted fins | → 2210 / 712 |
| Victor FB | screen wrapped to an upright pillar, hooded lamps, flash | → 2142 / 662 |
| Rover P4 | tall grille standing proud in its chrome surround, strong taper, high roof | → 2196 / 652 |
| BMC 1100, Minx, Imp | each its own taper; the Minx and the Imp small fins | ado16 2084 / 624 → 2108 / 648 |

**Two tones** where the model had them: the Anglia, Mini, Farina, Minx, Herald and Victor are seen in some paints
with the roof (and the Farina's and the Victor's flash) in the model's `second` tone (`TWO_TONE` flag on a paint;
`bodyPaint`, `isTwoTone`; the fleet keeps a `<id>:two` geometry for those models, `src/render/period/fleet.ts`).

**More colours of the year** (`PERIOD_PAINT`): Monaco red, Pompadour blue, sea-foam, Spruce green, Signal red,
powder blue, Conifer green, Speedwell blue, Quartz blue, Snowberry white, tweed grey; each maker draws from its own
list. `paintFor` still takes one draw from the stream, so no car moved for a longer list. Two cars of the same model
within 12 m never wear the same paint: the second moves along its model's list after all the draws
(`src/render/population.ts`).

**Finish by part.** Chrome and glass now shine (roughness under 0.55, so they keep the sky's mirror under
`installFinish`), tyres, canvas and tilts are matt: `ROLE_FINISH` in `geom.ts`, carried as a per-vertex `aFinish`
(added to roughness and metalness in `paintMaterial`'s shader, cache key `period-paint-v2`). The shader compiles: the
studio sheets and the street pictures draw every vehicle.

**The garrison's motor transport**, four types at the end of `VEHICLES`, kind `military`, weight 0, garrison green,
the door numbers and the teal lozenge painted flat on the cab doors (`doorNumber`, `doorLozenge`):

| id | Kind of | In service | Size (m) | Stands |
| --- | --- | --- | --- | --- |
| `zil6` (142) | 6×6 GS lorry with tilt (ZIL-157) | September 1958 | 6.93 × 2.32 × 2.9 | across three bays on the South Embankment (-280.7, 167.8); two in the Kommandatura's line |
| `zilbox` (308) | the same chassis, box-bodied wireless lorry with a mast | 1958 (box guessed) | 6.93 × 2.32 × 3.15 (draws 3.40 with the mast) | the Kommandatura's line |
| `gaz66` (251) | 4×4 forward-control lorry (GAZ-66) | 1964 | 5.80 × 2.32 × 2.52 | across the North Embankment's bays by the mackerel trips (-252.6, 517.8); the Kommandatura; Sandquay's hard inside the gate (-351.5, 1192) |
| `gaz69` (057) | 4×4 field car with hood (GAZ-69) | 1953 | 3.85 × 1.75 × 1.95 | a South Embankment bay by the Harbour Master's boards (-281.3, 207.2); the bay at Dartmouth station's post (-272.6, 428.0); the Kommandatura; behind the Steam Packet at Kingswear (54, 54) |

Left out: the ZIL-131 (introduced 1966, called "a new vehicle" in April 1967: too new for an occupying garrison), the
Ural-375D (in service, but a third big lorry costs more than it shows), the UAZ-469 (1972). Sources and every guess:
`docs/1967/wheels.md` §11. No badge, maker's name or real plate is drawn; the names are in code and docs only.

**Where they stand**: `GARRISON_MOTORS` in `src/render/period/street.ts`, a fixed plan laid after every draw (bays
by `riverBays`, the Kommandatura's line of five on the parade ground's range side by `PARADE_AT`, the rest at fixed
points), the same on both presets: 11 vehicles. A planned British car whose footprint a garrison vehicle's meets
gives way (`vehiclesFitted.forGarrison`, recorded in `StreetLife.garrisonDisplaced`). **The cars that moved** (both
presets alike): a Land Rover (-280.7, 170.5) and two Cortinas (-280.7, 167.8 and 165.1) under the South
Embankment's lorry; a Mini (-281.3, 207.2) under the field car there; a Minor (-252.1, 520.5) under the North
Embankment's GAZ-66; a Mini (-272.6, 428.0) at the station's post. No other parked car moved, and the 58 moving
vehicles are unchanged (they do not drive: the owner's to decide).

**The "towbar"** (the roads agent's snag). The measured shapes kept a number plate, an over-rider or a spare wheel on
a tail as a narrow box a hand's breadth past the stern, and a walking gull caught on its corner. `trimEnds`
(`src/gull/view/solidShapes.ts`) now cuts every narrow box back to where the body is whole across (the union of the
boxes over a slice is 1.2 m wide or more), for parked cars (`heightCapture.ts`) and the moving ones
(`moverShapes.ts`; the tank and the small things are left as they were). What it cut: the Thames van's 0.15 m
plate box (the towbar of the report), the ZIL's and the box lorry's tails (0.15 and 0.20 m), the GAZ-66's (0.15) and
the field car's spare (0.20). The drawing is unchanged. `tests/gull/motors.test.ts` holds every road vehicle's bow and
stern to the 1.2 m rule; `solids.test.ts`'s `LONE` still passes over a car with a narrow stern (the roads' handoff),
which is now harmless.

## Interfaces

- `VehicleId` gains `zil6`, `zilbox`, `gaz66`, `gaz69`; `VehicleKind` gains `military`; `VehicleInfo.second`
  (the second tone), `VehicleInfo.since` (year into service).
- `TWO_TONE`, `isTwoTone(paint)`, `bodyPaint(paint)`; `vehicleParts(id, far, two)`, `vehicleGeometry(id, far, two)`.
- `Kit.profile(..., taper?)`, `taperGeometry`, `ROLE_FINISH`, `mergeParts(parts, paintWhite, finish)` (always adds
  `aFinish`).
- `GARRISON_MOTORS`, `garrisonMotors(roads, ground, paint)`, `footprintHalf(L, W, military)`, `footprintsMeet`
  (`street.ts`); `StreetLife.garrisonParked`, `garrisonDisplaced`, `vehiclesFitted.forGarrison`.
- `trimEnds(shape, narrow = 1.2)` (`solidShapes.ts`).
- Studio: `wheels.html?sheet=military`, `sheet=kerb`, `&paint=<hex>`.

## Verification

| What | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `tests/gull/motors.test.ts` (new: catalogue and draws unchanged, dates, silhouettes, two tones, ends, placement) | 5 of 5 |
| motors, moverShapes, parkedClear, ferryQueues, finish | 19 of 19 |
| street1967, closeup, solids, townsfolk, streams, tankPatrol, tankEntrance, tankGun, garrisonPosts (before the bake) | 75 of 79; the 4 failures were `solids.test.ts`'s parked cars against main's bake (see below) |
| full `npm test` with the trial bake in place | exit 1: 1687 of 1688 tests, 194 of 195 files; the one failure is below ("Still wrong") |

**CI on babfd00**: type check, lint and build, all 17 browser suites (`budget` among them) and unit parts 1 and 3
pass; unit part 2 fails on the four parked-car tests of `solids.test.ts` alone, as expected before the lead's bake.

**Outlines.** The test rasterises each car's far model at 5 cm from the side and from above and sums the cells that
differ: the least of any pair was 0.50 m² on main (Farina and Victor), 0.60 m² now (Farina and Victor; Minor and
Traveller 0.64, Cortina and Minx 0.67); the median pair 2.25 → 2.26 m². The test holds 0.55. That is a measure of
difference in outline, not of how recognisable a car is: the Farina and the Victor remain the closest pair.

**Placement** (`motors.test.ts`, both presets): the 11 garrison vehicles are the same on both, each drawn on its
ground (`off` ≤ 0.3 m), clear of every building, outside every file's `KEEP_CLEAR` ring by its own length, every
point of its footprint 3 m or more from a road's middle line (3.28 m the nearest, Kingswear's) and outside the tank's
sweep on every round (`TankPatrol.sweep` with 0.6 m). Counts (both presets alike): 305 parked things
(`parkedRest`, the garrison's 11 among them, 6 British cars having given way); `vehiclesFitted`
`{moved 2, dropped 23, onBends 2, offGround 5, forQueues 1, forTank 2, forGarrison 6}`. By model: Minor 49, BMC 1100
36, Anglia 33, Mini 27, Victor 22, Herald 21, Cortina 17, Minx 16, Land Rover 12, Farina 11, Rover 9, and the rest.

**Budget** (`tools/budget.cjs`, views s01, s15, s05, g1, x1, m1; main at 3765222's parent build against this branch):

| view | balanced triangles | performance triangles | calls |
| --- | --- | --- | --- |
| s01_embankment_street | 7.28 → 7.31 M | 3.48 → 3.50 M | unchanged |
| s15_embankment_cars_close | 6.71 → 6.74 M | 3.33 → 3.34 M | unchanged |
| s05_town_roofs_oblique | 8.52 → 8.57 M | 3.54 → 3.56 M | unchanged |
| g1_college_grounds | 6.54 → 6.56 M | 2.87 → 2.88 M | 702 → 703 (balanced) |
| x1_garrison_post | 7.83 → 7.86 M | 3.40 → 3.42 M | unchanged |
| m1_opening | 11.80 → 11.88 M | 4.11 → 4.13 M | unchanged |

The parked cars' group (`dart-fixed/cars`) is 203 k → 234 k triangles a frame on balanced (mean of the six views, all
passes) and 73 k → 85 k on performance; the traffic 311 k → 318 k. Programs unchanged. No cap was raised. My local
figures run above the `budget` suite's caps on main too (m1 balanced 11.80 M against 11.65 M), so the suite measures
differently: CI's `budget` job on this branch is the judge.

**Pictures** (`docs/screenshots/motors/`, 960×540, `{before,after}_{bal,low}_<view>.jpg`: main and this branch, the
balanced and the performance preset): the South Embankment (`emb_`), Victoria Road (`vic_`), Kingswear's square (`kw_`) and the
Kommandatura (`kom_`), each from the pavement (`pave`, eye 2.2 m up), a sill (`sill`, 10 m) and a gull's cruise
(`cruise`, 40 m up, 60 m off). The chase camera stands behind the gull, so every view is some metres farther back than
its name says. Studio sheets `studio_{before,after}_{cars,vans,military}_{side,three}_{near,far}.jpg`. Steps:
`tools/motors/mk.cjs`. Seen: the Kommandatura's line of five reads well from the pavement; the lorry across the South
Embankment's bays reads among the cars from the sill and the cruise; Victoria Road shows the new paints (a sea-foam
saloon, a cream one). Not seen: Kingswear's field car is behind the houses in all three Kingswear views (the views look
at the square, not at it).

## Trial bake

`npm run build` 0, `npm run bake:collision` 0, `npm run bake:diff` 0, `npm run build` 0; then `public/geo` restored.

| Grid / list | Changed |
| --- | --- |
| every collision grid (town, north, college, kingswear, castle, harbour, range, hill, creek) | 0 cells |
| `collision.json` scenery `cars` | shapes 18 of 27, things 147 of 306 |
| `moverShapes.json` (committed, `tools/movers-shapes.ts`) | the 18 road vehicles' shapes (new models; Thames's plate trimmed) |

The bake is the lead's to make. With it in place three of the four parked-car tests in `solids.test.ts` that fail
against main's bake pass; the fourth fails (below). Without the bake, on CI, all four fail: they compare the plans'
cars with the baked list, which is the point of baking.

## Handoffs

None outside the brief's files. Changes to vendored `src/render` are marked `// Gull Britannia: (motors)`.

## Still wrong

- **`solids.test.ts`, "stops a gull that walks into her, and lets it slide along her", fails after the bake.** The
  test's `LONE` takes the first car with a plain stern and clear level street behind her. Main's plates (the narrow
  boxes `trimEnds` now cuts) had kept many cars out of it, so it now finds a BMC 1100 at (-580.0, 547.1) where main
  found a car at (-554.0, 290.7). Walking square into her stern 0.35 rad to starboard, the gull stops at her stern
  face and creeps 0.03 m a quarter-second to port (across 0.66 → 0.29 m in 3.5 s) instead of sliding past her
  starboard quarter; the same walk mirrored, to port, slides past at once. Her stern is one box the full width
  (-0.77 to 0.78 m), there is no post and no raised cell within 1.5 m of her starboard quarter, and the street is
  level to 2 cm; a car at (-605.9, 426.7) does the same; the old car at (-554.0, 290.7) still slides past in this
  branch. So it is the walk's collision against some cars' sterns, which the plates had hidden from the test, not the
  shapes; I did not find the cause and did not change the test. For the lead or `footing`.

- The far models from the side show the taper as facets (the Minor looks crumpled at 30 m in the studio's side
  view); from a gull's height and three-quarter it reads as rounding.
- Glass now reads nearly black near to (it mirrors a dark sky in the studio); in the town it takes the sky.
- The Farina and the Victor are still the closest pair in outline (0.60 m²).
- Kingswear's field car stands up the slope behind the Steam Packet (h 10.75 m), on ground the probe found level and
  clear; no picture shows it.
- `docs/1967/wheels.md` §11's sizes for the box body are guesses (A).

## For the owner

- Which Soviet types: the four above, or a Ural-375D or a tanker in place of the box lorry.
- Whether any should drive: the 58 moving vehicles are seeded picks that must be the same on both presets, so a
  driving garrison lorry would be a new driver (a `Mover`), not one of the 58.
- Whether the garrison should take more of the bays (now 6 British cars give way, 11 vehicles in all).
