# Brief: agent `motors` (the owner's list of 15 December 2026, item 4; backlog O-51)

Read `CLAUDE.md` first, then `reports/agents/briefs/dec14.md` (the rules of the machine, the sources you may fetch,
how to verify and how to hand back: all of it binds), then this.

## What the owner said

> "Please improve cars and lorries (colours and models) so players can recognise models from the era - at the moment
> they are all similar and need greater fidelity, if possible. For example, we should see Soviet military lorries
> parked alongside Morris Minors, Ford Anglias and Austin Cambridges."

Two faults, then. The catalogue already has the right names (`VEHICLES`, `src/render/period/vehicles.ts`: the Minor,
the Anglia, the Farina saloon that is the Cambridge, the Mini, the Cortina and twenty more), and a stranger still
cannot tell one from another: at the distances this game is played from (a gull at 15 to 80 m, and standing on a
roof over a kerb) they are the same lozenge in different paint. And the garrison has no motor transport at all but
one tank and File 5's staff car.

## What to build

1. **Silhouettes that can be told apart from a gull's height.** Work from `docs/1967/wheels.md` §3 ("What makes each
   silhouette") and from the record (Wikipedia's articles on each model are on the allowed hosts; read for the shape,
   copy nothing). The marks of each car must be modelled as shape, not as paint, and large enough to survive the
   far model: the Minor's separate humped wings, split-look bonnet and round tail; the Anglia's backward-raked rear
   window and hooded headlamps; the Farina saloon's tail fins and long boot; the Mini's box on ten-inch wheels; the
   Herald's fins and the bonnet's hinge line; the Victor's wrap-round screen; the Rover's upright grille and high
   roof; the Land Rover's flat panels and spare on the bonnet; the Cortina's round "ban the bomb" lamps as a shape
   in the tail; the Minor Traveller's ash frame; the vans' and lorries' cabs. Chrome bumpers and grilles as geometry
   that takes the light (roughness under 0.55: `installFinish`, `src/gull/view/finish.ts`), glass that is glass,
   wheels with hub caps. Two-tone where the model had it (the Herald, the Victor, the Farina's flash, a cream roof).
2. **Colours of the year, and more of them.** The paints are `PERIOD_PAINT`; the owner finds the street all alike,
   so check the mix as it is drawn on a whole street: enough saturated period colours (the reds, the blues, the
   greens, almond, the Anglia's primrose and turquoise) beside the greys and blacks, and no two neighbours at a kerb
   the same model in the same paint where the plan can help it.
3. **Soviet military motor transport of June 1967**, in the garrison's green, generic to type (no maker's mark, no
   badge): at least a 6×6 general-service lorry with a canvas tilt (the ZIL-157's kind), a 4×4 forward-control lorry
   (the GAZ-66's kind, in service from 1964), a light field car with a canvas hood (the GAZ-69's kind), and one
   heavier or special vehicle if the budget allows (a tanker, a radio van with a box body, or a 6×6 of the
   Ural-375's kind). Check each type's dates: nothing that entered service after June 1967 (the ZIL-131 is
   marginal: leave it out or say why). Military markings are the game's own (the garrison's lozenge, a white
   tactical number painted on the door as the tank's is on its dome, `src/render/period/vehicles.ts` `domePaint`).
   Write the research and every guessed dimension into `docs/1967/wheels.md` as a new section.
4. **Parked where a player meets them, beside the town's cars.** The owner's picture is a Soviet lorry at the kerb
   between a Minor and an Anglia. So: some in the Embankments' nose-in bays and at kerbs among the British cars
   (the kerb plan and the aprons: `src/render/period/street.ts`, `src/render/layout67/carparks.ts`,
   `src/render/population.ts`), a line of them at the Kommandatura (the College's parade ground or its drive), one
   or two at each guarded place (`GARRISON_POSTS`), and the field car where an officer would leave it. Moving ones
   in the road traffic only if the 58 vehicles' rules take them without change (`RoadTraffic`,
   `src/gull/game/roadTraffic.ts`): that the same 58 drive on both presets is law.

## What binds you here (beyond `CLAUDE.md`)

- **Parked vehicles are solid through the scenery's lists** (`sceneryLists`, shapes in
  `src/gull/view/solidShapes.ts` and `src/render/carShape.ts`), and moving ones through the movers
  (`src/gull/game/moverShapes.json`, made by `tools/movers-shapes.ts`: run it after any change to a model;
  `tests/gull/moverShapes.test.ts` fails if they differ). A gull lands on a roof, a bonnet, a tilt: check that the
  new shapes stand a gull where the drawing is (`tests/gull/solids.test.ts`). The lead bakes: do a trial bake, put
  `bake:diff`'s table in your report, and do not commit `public/geo/collision*`.
- **The kerbs' cars, the 58 vehicles and the queues are seeded picks.** A changed weight, a new id in the middle of
  `VEHICLES`, or a different number of draws re-deals every kerb in the town, and with it every file's ground. Add
  new types at the end, give the military ones weight 0 in the street's mix, and place them by a fixed plan of
  their own (as `FERRY_QUEUES` and `FLOAT_BAYS` are), after the draws, so that no British car moves unless you mean
  it to. Where a fixed military vehicle takes a kerb's car's place, that car gives way after the draws
  (`vehiclesFitted.forQueues` is the pattern). Say in your report exactly which cars moved.
- **The tank's round.** Anything new standing at a kerb on its round needs a `PULL_OUT`, or the tank stops behind
  it; nothing may stand in its hull's sweep (`TankPatrol.sweep`). Run `tests/gull/tankPatrol.test.ts`,
  `tankEntrance.test.ts`, `tankGun.test.ts`.
- **Every file's ground.** Nothing new within a file's set pieces, guards' rounds or sight lines: File 1 (Bayard's
  Cove, the Custom House, the station roof), File 2 (the South Embankment), File 3 (the Boat Float and the Quay),
  File 4 (Sandquay), File 5 (the Higher Ferry and Kingswear), File 6 (the castle), the trains' envelope and the
  crossing's gates, the ferry queues' dry ground. Run every file's pilots and the literal stranger's tests after
  the trial bake (`tests/gull/m*pilot*.test.ts`, `strangerFinishes*.test.ts`, `openings.test.ts`).
- **The budget.** Read `docs/perf/budget-after.md` before adding triangles. Each model has a near and a far shape
  (`vehicleParts(id, far)`); the far one must keep the marks named in 1 above, or the work is wasted at the
  distance it is seen from. Measure with `tools/budget.cjs` on both presets before and after; the `budget` suite's
  caps are not to be raised without a line in your report saying why.
- **No brand, badge, maker's name or real registration mark is drawn** (rule 3). The catalogue's names are for the
  studio and the docs. Number plates are of the period's form with invented marks (`docs/1967/wheels.md` §2).
- **File 5's staff car** (`src/gull/view/m5props.ts`) is that file's prop: leave it, unless your field car should
  share a shape with something there; then say so.

## How to show it

- A studio sheet of every model, near and far shape, side and three-quarter (`src/render/period/studio.ts`), before
  and after.
- Street pictures on both presets, before and after, from the pavement (3 m), from a first-floor sill (10 m) and
  from a gull's cruise (40 m up, 60 m off): the South Embankment's bays, Victoria Road, Kingswear's square, the
  Kommandatura's line.
- A test that holds what you built: every model's side outline differs from every other's by a stated measure (so
  nobody quietly makes them all alike again), the military types' dates, their fixed places the same on both
  presets, nothing of theirs in a carriageway, on a file's ground or in the tank's sweep.

## Hand back

`reports/agents/motors.md`: what changed, the interfaces others need, how it was verified with numbers (commands,
exit codes, counts before and after, the budget's table), the trial bake's table, every `// handoff:`, what is still
wrong, and what the owner must decide (for instance, which Soviet types, and whether any should drive).
