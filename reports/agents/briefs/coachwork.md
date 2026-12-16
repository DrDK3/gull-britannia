# coachwork: car bodies, buses, the garrison's lorries and the tank at a higher fidelity (O-68, second round, on wheels)

The owner flew the live game at 08:30 on 16 December 2026 and wrote, among ten things:

> Please improve graphic fidelity of all boats, ships, cars and lorries.

Agent `craft` did the first round. Read `reports/agents/craft.md` and its brief (`reports/agents/briefs/craft.md`)
before anything else: the brief's rules bind you too, and its report says how it kept every solid shape still.
On wheels it gave every vehicle a turned tyre, a rim and a disc, rebuilt the two civilian lorries, and gave cars
shut lines, handles, wipers and a mirror. Agent `vessels` has everything afloat. You have everything on wheels and
on tracks.

## What is still wrong (the lead's own pictures at 1.8 m and 3 m, both presets)

`craft` put good wheels under the same bodies. A stranger at a kerb still sees boxes that suggest a car:

1. **Car bodies are slabs.** Flat panels meeting at hard edges, lit as facets. A car of the 1950s and 60s is all
   curvature: a crowned bonnet and roof, tumblehome in the sides, wing tops that roll over, corners with a radius,
   a waistline. Give every car (`carFromSpec` and the marks in `src/render/period/vehicles.ts`: Minor, Traveller,
   Mini, Anglia, the Farina saloon, Herald, Minx, Cortina, Rover) sections that are curves and normals that are
   smooth across a panel and hard only at a real crease. Then the marks that make each one itself: the Anglia's
   reverse-raked rear window and hooded headlamps, the Farina's fins, the Mini's seams and outside hinges, the
   Minor's wings and its grille, the Cortina's round tail lamps, the Rover's upright grille. A stranger who knew
   the cars should name each from 10 m without its colour.
2. **Glass is dark paint.** Windows with frames and pillars that have thickness, quarter lights, a raked screen
   with a chrome surround; glazing that shines (roughness under 0.55: "A matt surface takes no mirror of the
   sky"). **Interiors near the eye** (D114, the lead's recommendation): seats, a steering wheel and a parcel shelf
   behind glass that can be seen through, in a car's near shape only, if and only if the budget below holds.
3. **Brightwork and lamps.** Bumpers as rounded bars with overriders, grilles with bars and depth, headlamps with
   a bezel and a lens (they are white discs), side lamps, tail lamps and indicators in their own colours, number
   plates in the game's invented form. Lamps lit after dark if it costs no draw call (`DartScene.setDaylight`
   lights the town's windows; File 6 plays at dusk).
4. **Buses, vans, the Land Rover, the milk float, the motorcycle combination and the scooter.** The decker's domed
   roof, window pillars, radiator, destination box, rear platform with its pole and the stair seen through the
   glass; the vans' rounded noses and ribbed sides; the Land Rover's galvanised cappings, hinges and spare wheel.
5. **The garrison's lorries and field car** (`zil6`, `zilbox`, `gaz66`, `gaz69`): `craft` gave them wheels only.
   Tilt hoops and a canvas with sag and lacing, drop sides with their hinges, mirrors on arms, towing hooks,
   jerrycans, a spare wheel, blackout lamps, the box body's door, ladder and aerial base. They park beside the
   Minors and the owner asked for exactly that picture (O-51).
6. **The tank.** Its running gear (road wheels, idler, sprocket, track links with sag over the return run),
   stowage, tow cables, the infrared lamp. Its figures are fixed by its driver (`TANK_GUN`, `TURRET_Z`,
   `TRUNNION`, `BARREL_M`, `tankParts`: read both of the tank's bullets in `CLAUDE.md`): draw on it, move nothing.
7. **Paint.** One flat colour a car. Road dirt along the sills and behind the wheels, a worn tilt, dull army
   green against polished civilian paint, by vertex colour or a shader term that costs no triangle.

That is the lead's list from the lead's pictures. Take your own "before" pictures of every type first (the street
studio and `tools/motors/`; in the game from a kerb at 1.8 m and from a gull's height at 3 m, 10 m and 40 m, on
`?quality=high` and with no query), and if they say something else is worse, do that.

## The rules that bind this work

Everything in `craft`'s brief, and these:

- **Solid shapes do not move.** Use `craft`'s mechanism and no other: a vehicle's part is `draw`, `loose` or
  `measure` (`Part.use`, `src/render/period/geom.ts`; `vehicleParts(id, far, two, set)`). The measured model is
  the one a gull stands on: where your curved roof is lower than the measured box by more than a few centimetres
  the gull will stand in the air, so either keep the crown within 0.05 m of the measured top where a gull lands
  (roof, bonnet, boot) or change the measured shape too, run `tools/movers-shapes.ts`, say which in your report,
  and expect the lead to bake (the parked cars are in the bake's `cars` list). Say which you chose for each type.
- **The frame's budget.** Read the bullet "What lies flat is not drawn into the water's mirror" in `CLAUDE.md` and
  the last section of `docs/perf/budget-after.md`. Vehicles are in every view: 58 driving and the kerbs' parked
  cars. The near shape is drawn within 45 m on the balanced preset and 14 m on the lower one
  (`src/render/period/fleet.ts`), the far shape beyond. The lower preset stands at 4.116 M of a 4.15 M cap at
  `s08_lower_ferry`. Plan on a near car of no more than about 5,000 triangles, smooth normals in place of more
  triangles wherever that will do, a far shape that stays as plain as it is, and no new draw call (the fleet is
  one `BatchedMesh`). `tests/gull/craft.test.ts` caps each near shape: raise a cap only with the figure and the
  reason beside it. Report your cost at `s05_town_roofs_oblique`, `s08_lower_ferry`, `m1_opening` and
  `m6_opening` on both presets, before and after (`node tools/budget.cjs`).
- **No makers' names, badges or real registrations**; no real unit's markings on the garrison's vehicles (their
  numbers and the lozenge are the game's own).
- **A shader that does not compile fails silently**: look at a picture after any shader edit.
- **The tests that drive these things**, each alone, and say what each returned: `craft`, `street1967`,
  `moverShapes` (without running the tool first), `solids`, `carsAndPeople`, `roadTraffic`, `ferryQueues`,
  `tankPatrol`, `tankGun`, `tankEntrance`, `garrisonPosts`, `battery`, `permits`, and the `budget` browser suite.

## Hand back

As `dec14.md` sets out: `reports/agents/coachwork.md` with before and after pictures of every type from the same
eye on both presets (one contact sheet a preset in `docs/screenshots/coachwork/`; say which views missed their
subject), the triangles of each model before and after, the budget's table, the trial bake's table, every
`// handoff:`, what is left, and decisions D131 to D133 for the owner.
