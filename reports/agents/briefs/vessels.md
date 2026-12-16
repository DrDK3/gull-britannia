# vessels: the ships that move, the garrison's lorries and the tank at a higher fidelity (O-68, second round)

The owner flew the live game at 08:30 on 16 December 2026 and wrote, among ten things:

> Please improve graphic fidelity of all boats, ships, cars and lorries.

Agent `craft` did the first round (read `reports/agents/craft.md` and its brief, `reports/agents/briefs/craft.md`,
before anything else: the brief's rules bind you too, and its report says how it kept every solid shape still).
It reached the street's vehicles, the 21 moored types, the two patrol vessels, the picket boat and the cruiser's
decks. It did **not** reach what is below, and "all" is the owner's word. That is your brief.

## What is yours

Worst first, by your own "before" pictures (3 m, 10 m and 40 m, on both presets, in the game at a gull's height
and from a quay at 1.8 m, and in the studios `tools/afloat2/` and `tools/motors/`):

1. **The ferries.** The Lower Ferry's float and her tug, the Higher Ferry (the floating bridge), the passenger
   ferry to Kingswear. They cross in front of the player all day and a gull rides them. Rails with stanchions,
   ramps with their chains and prows, the tug's wheelhouse, funnel, towing gear, fenders of rope and tyre, bitts,
   lifebuoys in their racks, navigation lamps, the Higher Ferry's wires and her paddle or chain gear as 1967 had
   it (`docs/1967/` has the research; read it before you draw).
2. **PS Duke of Devonshire.** One ship in two files (the bullet in `CLAUDE.md`): `buildSteamer`
   (`src/gull/view/m5props.ts`) from `STEAMER_PADDLE`, `STEAMER_FUNNEL`, `STEAMER_MAST`. Paddle boxes with their
   vents and name boards, sponsons, the bridge between the boxes, saloon windows as openings with frames, deck
   seats, lifeboats in davits, rails, awning stanchions, the funnel's stays and band. Her solids are a function
   (`steamerSolids`) and File 5 perches on her box tops and her saloon roof: move none of them.
3. **The river boats and the timetabled traffic** (`src/render/afloat/`, `riverTraffic.ts`): the Totnes boat, the
   pleasure boats, the coaster, the tanker, the laid-up paddlers.
4. **S-197 and the Dorothy May.** The submarine is File 4's and File 6's (her casing, fin, hatch and the inside
   File 4 plays in are fixed: read "Files 3 and 4 each have a middle" and File 4's tests); the Dorothy May is File
   3's and File 6's and File 7's home. Detail as drawing only; nothing that File 3's pot, lid and glass or File 4's
   hatch and wheel stand on or look through may move.
5. **The garrison's lorries and field car** (`zil6`, `zilbox`, `gaz66`, `gaz69`): `craft` gave them wheels only.
   Tilt hoops and a canvas with sag and lacing, drop sides with their hinges, mirrors on arms, towing hooks,
   jerrycans, a spare wheel, blackout lamps, the box body's door, ladder and aerial base.
6. **The tank.** Its running gear (road wheels, idler, sprocket, track links with sag over the return run),
   stowage, tow cables, the infrared lamp. Its figures are fixed by its driver (`TANK_GUN`, `TURRET_Z`,
   `TRUNNION`, `BARREL_M`, `tankParts`: read both of the tank's bullets): draw on it, move nothing of it.
7. **What `craft` left on its own list**: Sandquay's boats on the hard have no fittings (they are baked: a
   drawing-only mesh beside them); a trot's stern line is made fast a little high; a mooring line is a straight
   rod (a slack curve of three or four pieces in the same instanced mesh would read as rope).
8. **Interiors for the cars near the eye** (D114): seats and a steering wheel behind glass that can be seen
   through, only in a car's near shape (within the fleet's near range), if and only if the budget below holds.

## The rules that bind this work

Everything in `craft`'s brief, and these, which are new since it was written:

- **Solid shapes do not move.** Use `craft`'s mechanism and no other: a vehicle's part is `draw`, `loose` or
  `measure` (`Part.use`, `src/render/period/geom.ts`; `vehicleParts(id, far, two, set)`), a vessel's fittings go
  through `Kit.drawing(...)` and `userData.solidCount` (`src/render/vessels.ts`, `src/gull/view/solidShapes.ts`).
  `tests/gull/moverShapes.test.ts` must pass **without** running `tools/movers-shapes.ts`, and your trial bake's
  lists must not change. If something must change, say exactly what and why, and expect the lead to bake.
- **A straight rod is not a curve.** `craft` drew a band down every stem as one rod from the stem head to the
  waterline; on a raked bow it stood off the hull like a pole into the water, and the lead took it out. Anything
  that follows a hull follows the hull's own lines (`Hull.along`, `sheerLine`, `curveAtY` in
  `src/render/afloat/fitOut.ts`). Look at every fitting from the side, from ahead and from 3 m.
- **The frame's budget.** Read the bullet "What lies flat is not drawn into the water's mirror" in `CLAUDE.md` and
  `docs/perf/budget-after.md`. The balanced preset's caps are the law (`tests/e2e/budget.e2e.cjs`): report your
  cost at `m1_opening`, `m5_opening`, `m6_opening` and `s08_lower_ferry` on both presets, before and after
  (`node tools/budget.cjs`), and plan on no more than 120,000 triangles a frame over all passes at any of them and
  no new draw call. A vessel far off is drawn plain (a `THREE.LOD`, as the cruiser is beyond 900 m): give every
  ship you detail a far shape. Fine detail should not cast into the far shadow map (`castOnlyInto(o, 0b011)`,
  `src/render/shadowCull.ts`, as `landmark-fine` does).
  **The pinch is the lower preset at the Lower Ferry** (`s08_lower_ferry`, performance: 4.116 M of a 4.15 M cap
  as you start, and the ferries are in that view): on the lower preset a ferry's new detail belongs to a near shape
  that is drawn only close to, or the cap is raised with the reason written in the suite and in your report.
- **No real names, brands or arms** on anything you draw; the invented ensigns and pennants stay as they are
  ("A flag is flown, not built into a model").
- **The files that play on these things** are flown by scripted pilots: after any change to the steamer, the
  submarine, the Dorothy May, a ferry or the tank run their tests alone (`m3`, `m3pilot`, `m4`, `m4pilot`, `m5`,
  `m5pilot`, `m6`, `m6pilot`, `m7*`, `riverTraffic`, `ferryQueues`, `tankPatrol`, `tankGun`, `tankEntrance`,
  `solids`, `afloat`, `cruiser`, `craft`, `moverShapes`, `carsAndPeople`), and say what each returned.

## Hand back

As `dec14.md` sets out: `reports/agents/vessels.md` with before and after pictures of every thing you touched (one
contact sheet a preset, in `docs/screenshots/vessels/`, and say which views missed their subject), the triangles
of each model before and after, the budget's table, the trial bake's table, every `// handoff:`, what is left, and
decisions D128 to D130 for the owner.
