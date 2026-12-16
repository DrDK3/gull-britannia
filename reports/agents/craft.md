# craft: boats, ships, cars and lorries at a higher fidelity (O-68)

The owner, 16 December 2026: "Please improve graphic fidelity of all boats, ships, cars and lorries." Brief:
`reports/agents/briefs/craft.md`. Branch `agent/craft`, from `lead/dec16b` (8b825f2), `origin/main` (d519d25)
merged in before the trial bake.

Everything here is drawing. No measured shape moved (`moverShapes.json` is unchanged, the bake's lists are
unchanged), no plan moved, and the grids' cells that the trial bake still changes are listed below.

## The list from the before pictures

Pictures: `docs/screenshots/craft/` (the in-game views before and after on both presets; the studio's sheets of the
vehicles before and after). Worst first, as I judged them at 3 m:

1. **Wheels.** Every vehicle's wheel was a black prism with a small grey hub: no tyre section, no rim, no disc. At
   a kerb at 1.8 m this is what reads as a toy first.
2. **The lorries** (flatbed, coal): a box cab on a box bed, naked wheels, no chassis, no mirrors, nothing on the bed.
3. **Moored boats** at 3 to 10 m: one flat paint from the boot top to the sheer, no rubbing strake, no planking, a
   bare deck, nothing on it, and the buoy floating a couple of metres ahead with **no line to her** (she reads as
   adrift).
4. **Buses and vans**: boxes with windows; no mirrors, no wipers, single rear wheels on a double-decker.
5. **Cars**: no door shut lines, no handles, no wipers or mirrors; glass is opaque dark paint (it takes the sky's
   reflection in the game, which reads well enough from outside).
6. **The patrol vessels** (torpedo boat 41, submarine chaser 138): plain grey hulls, no strake, no plating, no
   bollards or anchors, and the grey took the sky's whole mirror (`VMAT.paint` at roughness 0.55) and read white.
7. **The cruiser** from her forecastle: one flat red-brown deck, a slab breakwater, a cable that is a rod.
8. Not reached (see "What is left"): the military lorries' tilts, the tank, the ferries, the steamer, the river
   boats, S-197, lit lamps after dark, vehicle interiors.

## What changed, item by item

1. **Wheels** (`src/render/period/geom.ts`, `Kit.wheel`). Near: a turned tyre (a lathe of tread, shoulders and
   sidewalls, 14 sides, a corner on the road), a bright rim and a disc in the body's or the steel's colour, a chrome
   hubcap on a car; a heavy wheel has a boss and a band of nuts; the inner wheel of a twin pair is a plain drum of
   tyre (`innerTwin`). Far: as before, with a steel disc. A car wheel is about 240 triangles (it was about 130); a
   first version at 520 put the balanced preset over File 6's cap and was cut back.
2. **The lorries** (`vehicles.ts`: `lorryForm`, drawn; `lorryShape`, the old model, measured). A cab with its arch,
   split screen, side windows, grille slats, headlamps, indicators, bumper and plate; mirrors on arms, wipers, door
   lines, a handle and a step (`cabFurniture`); two chassis rails and cross-members, fuel tank, battery box, exhaust;
   a planked bed with hinges, corner posts, rope hooks and bearers; sacks of coal or crates under a roped tarpaulin;
   twin rear wheels under mudguards; lamp bar and rear lamps.
3. **Moored boats** (`src/render/afloat/fitOut.ts`, called from each type in `fleet1967.ts`). A rubbing strake (a
   band standing 3.5 cm proud), the seams of carvel or clinker planking, a weed line on a boat that never moves,
   fore-and-aft deck seams following the camber, a foredeck hatch on the cutter, sloop and motor-sailer, cleats,
   fairleads and a stem band. **A line from every buoy to her stem head** (`src/render/afloat/mooringLines.ts`): the
   buoy's own instanced mesh carries a rope as a unit cylinder that its instance matrix stretches to the stem head
   (no new mesh, no new draw call); a trot's two buoys each go to the nearer end; each of the 21 types has its own
   stem head's height (`STEM_HEADS_67`, held to the model by the test). The buoys are now placed every frame (the
   berths still every 2 s), so the line keeps to a boat as she swings.
4. **Buses and vans** (`busGear`, `busLoose`, `cabFurniture`): mirrors on arms, wipers, a rain strip and top-light
   vents, twin rear wheels, the decker's nearside mudguard and offside cab door, the single-decker's entrance leaves.
5. **Cars** (`carFromSpec`): door shut lines at the A and B pillars, chrome handles, two wipers, an offside wing
   mirror. Glass stays as it was (D114).
6. **Patrol vessels** (`patrol1967.ts` `navalFittings`): strake and plating (fitOut), pairs of bollards with a
   fairlead plate, an anchor in each hawse with its cable to the navel pipe; their paint and the picket boat's
   are matt (`VMAT.matt`, roughness 0.86, through a kit's `paint` override in `vessels.ts`). In the pictures the
   grey still reads pale in full sun: it is the colour itself (0x7b858b), which is agent `flotilla`'s choice, not
   the mirror; I left it.
7. **The cruiser** (`cruiser1967.ts`, drawing only: her solid shape is her plan's): deck plating seams across every
   3.2 m and fore and aft at 2.6 and 5.2 m out, brackets on the breakwater's after face, the anchor cables as links.

### How the solid shapes were kept (D112)

A vehicle's parts now carry a use (`Part.use` in `geom.ts`): none (both drawn and measured), `measure` (the old
model's part, measured but not drawn), `draw` (drawn, inside the envelope) and `loose` (drawn and standing proud of
it: mirrors, wipers, the bus's leaves). `vehicleParts(id, far, two, set)` takes `'draw'` (what the street draws),
`'measure'` (the old model exactly: `vehicleShapeGeometry`, which `moverShapes.ts` and `heightCapture.ts` now
measure) and `'fixed'` (drawn but nothing loose: the parked buses, which are baked into the grids). A vessel kit's
fittings are added in `Kit.drawing(...)`; `build` puts them after the solid parts and records
`userData.solidCount`, and `solidShapes.ts` reads only those first vertices. Sandquay's yard, whose boats are baked
as drawn, takes the fleet's models without their fittings (`solidOnly`, `src/render/sandquay67/index.ts`).

## Triangles of each model (near, built 10 m for a boat)

| model | before | after | | model | before | after |
|---|---|---|---|---|---|---|
| a car (ado16 … rover) | 2,080–2,306 | 2,732–2,958 | | flatbed lorry | 960 | 3,400 |
| Minor / Traveller | 4,616 / 4,784 | 5,268 / 5,436 | | coal lorry | 1,764 | 4,048 |
| Land Rover | 916 | 1,540 | | decker / single / coach | 2,294 / 2,068 / 1,844 | 3,610 / 3,112 / 2,708 |
| vans (Minor, Bedford, Thames) | 3,674 / 1,966 / 1,990 | 4,326 / 2,694 / 2,718 | | ZIL, GAZ (four) | 2,420–3,368 | 2,756–3,872 |
| milk float | 904 | 1,528 | | a moored boat (21 types) | 807–1,900 | 1,071–2,396 |

Far shapes grow by about 64 triangles (the steel disc). The tank, the bicycle, the pram and the handcart are
unchanged. `tests/gull/craft.test.ts` caps the near shapes by kind (car 7,000, van 6,000, lorry 6,000, bus 5,500,
small 4,000, military 5,500) and holds a far shape under 0.6 of the near for every type.

## Verification

- `npm run typecheck`: clean. `npm run lint`: clean (one unused variable of mine fixed on the way).
- The brief's list alone (before the merge, 24 files): 318 passed, 1 timed out (`tankPatrol`, under a browser's
  load); `tankPatrol` alone: passed. After the merge: `moverShapes`, `craft`, `street1967`, `solids`,
  `sandquay67`: 45 + 30 passed.
- Full `npm test` before the merge: 1,809 passed, 4 failed: `street1967` "published size" (mine: a van's mirrors'
  arms counted in its width; the test now leaves `loose` parts out) and three time-outs (`firststarts1`,
  `firststarts2`, `peopleTown`), each passed alone, as did `tankPatrol`. Full `npm test` after the merge (with every
  change above): 211 files passed, exit 0.
- `moverShapes.json` unchanged (the test passes without running `tools/movers-shapes.ts`), so nothing new for
  `carsAndPeople` and its neighbours to read; a probe compared every moored type's and every patrol vessel's
  measured shape with the baked `collision.json` and found them identical (deleted before commit).
- `npm run e2e -- --only budget`: every check passed (exit 0).
- New test `tests/gull/craft.test.ts` (6): caps, far shapes, every shape's lowest point on the road within 5 mm,
  the measured set made only of plain or `measure` parts and the drawing inside it but for `loose` parts, every
  moored type and patrol vessel carrying drawing-only fittings, every buoy's line from the buoy to the stem head,
  and each type's stem head within 6 cm of her model.

### Budget (`tools/budget.cjs`, lead/dec16b before; after on the branch before the merge)

| preset | view | calls | triangles | cap |
|---|---|---|---|---|
| performance | s05 town roofs | 406 → 406 | 3.46 M → 3.48 M | 435 / 3.65 M |
| performance | s08 Lower Ferry | 661 → 661 | 3.98 M → 4.01 M | 730 / 4.15 M |
| performance | m1 opening | 567 → 567 | 3.93 M → 3.95 M | 595 / 4.20 M |
| performance | m6 opening | 477 → 477 | 3.87 M → 3.89 M | 520 / 4.05 M |
| balanced | s05 town roofs | 934 → 934 | 8.43 M → 8.51 M | 1000 / 8.80 M |
| balanced | s08 Lower Ferry | 1298 → 1298 | 8.33 M → 8.43 M | 1370 / 8.75 M |
| balanced | m1 opening | 1636 → 1636 | 11.41 M → 11.54 M | 1750 / 11.65 M |
| balanced | m6 opening | 1843 → 1843 | 13.69 M → 13.85 M | 1990 / 13.90 M |

The e2e suite on the merged branch: balanced m6 13.83 M, m1 11.52 M; performance m1 567 calls. No draw call was
added anywhere; no cap was raised. Most of the balanced rise is the parked cars and buses in three shadow maps
(`dart-fixed/cars` 468 k → 507 k, `parked-buses` 47 k → 74 k, means over the four views). **File 6's balanced
opening now has 70 k triangles of room (it had 210 k)**; the next agent there should know.

### Load (`tools/measure-load.cjs`, 3 runs, medians, ms to the title)

| | title | scene | collision |
|---|---|---|---|
| before (lead/dec16b) | 20,795 | 12,261 | 12,568 |
| after (merged branch) | 19,357 | 11,067 | 11,403 |

No growth (the machine was shared; the difference is noise). Geometry in memory grew about 6 MB on balanced.

### Trial bake (`npm run build; npm run bake:collision; npm run bake:diff` on the merged branch, then `git checkout -- public/geo`)

| grid | cells changed | where |
|---|---|---|
| town (0.5 m) | 2 | (−480, 400) up 0.68 m; (−480, 440) up 0.78 m |
| north (0.5 m) | 1 | (−320, 700) up 0.78 m |
| kingswear (0.5 m) | 1 | (60, 60) up 1.25 m |
| all others | 0 | |
| lists | none changed | |

These four cells are not mine: they are at the inns of `main`'s O-69 (the Market Inn (−459, 402), the Dolphin
(−473, 444), the Ship in Dock (−303, 709), the Steam Packet and Ship Inn (41–76, 50–56)), which landed after
`main`'s last bake. My first trial bake changed 68 cells: Sandquay's boats on the hard took their new fittings into
the grids, and the parked buses' wipers and the single-decker's door leaves stood proud of the body. Both were
fixed (`solidOnly`; wipers and leaves made `loose`, and a heavy wheel's boss kept inside the tyre's face) and the
third bake left only these four.

## Handoffs (`// handoff: (craft)`)

- `src/gull/view/moverShapes.ts`, `src/gull/view/heightCapture.ts`: measure `vehicleShapeGeometry(id)` (the
  vehicle's solid parts), not `vehicleGeometry(id, false)`.
- `src/gull/view/solidShapes.ts`: a mesh's `userData.solidCount` limits the triangles measured.
- `tests/gull/street1967.test.ts`: a vehicle's published size is taken without its `loose` parts.
- Vendored, marked `// Gull Britannia: (craft)`: `src/render/dart.ts` (the buoys' lines, every frame),
  `src/render/vessels.ts` (`Kit.fine`, `drawing`, `paint`, `VMAT.matt`), `src/render/population.ts` (parked buses
  drawn from the `'fixed'` set), `src/render/period/cycles.ts` (`arcStrip` exported),
  `src/render/sandquay67/index.ts` (`solidOnly`).

## What is left

- **The garrison's lorries** (ZIL, GAZ) got only the new wheels: no tilt hoops, no sag in the canvas, no mirrors.
- **The tank** is unchanged (its figures are fixed by the gun's driver; its wheels are its own).
- **Lamps lit after dark**, interiors seen through the glass, a driver in a moving vehicle, wheels that turn with
  the ground covered and steer: none done. Wheels that turn would need the instanced fleet to carry a phase.
- **The ferries, the steamer, the river boats, S-197, the Dorothy May and the picket boat**: not touched beyond the
  picket boat's matt paint. The patrol vessels' grey is still pale in sun (a colour, not a finish).
- **A trot's stern line** is made fast at the stem head's height, a little high at a low stern.
- **Sandquay's laid-up and hard-standing boats** have no fittings (they are baked; giving them their fittings would
  need a drawing-only mesh beside them, one or two draw calls).
- **Pictures**: the in-game set is the twelve views on both presets, before and after, in two contact sheets; the
  studio's sheets of every vehicle at about 3 m and far. Boats were seen in the game at 3, 10 and 40 m (one type at
  each, a crabber alongside, the moorings from 15 m), not type by type. The "tank passing" view caught a GAZ lorry
  on the Embankment (the tank was elsewhere) and the "Embankment's parked cars" view a street of the town with one
  car: the tank itself is unchanged.

## Decisions for the owner

- **D112: drawing detail is kept out of the solid shapes by marking it, not by re-measuring.** A vehicle's detail is
  `draw` or `loose` and its old model is kept as `measure`; a vessel's fittings are `Kit.drawing`. So the gull
  stands on exactly what it stood on before, the measured shapes and the bake's lists do not move, and the cost is
  that a mirror or a cleat is not solid (they are thin; the rules make no post of them). Recommended: keep.
- **D113: a moored boat's line is drawn in her buoy's own instanced mesh and placed every frame.** No new mesh and
  no draw call; the cost is placing the buoys every frame (not timed on its own; the budget runs' JS time outside rendering stayed within their noise). Recommended: keep.
- **D114: car glass stays opaque and reflective; no interiors.** Interiors at a few hundred triangles a car would
  take File 6's balanced opening over its cap with today's budget. Recommended: revisit only with a cheaper
  shadow budget for parked vehicles (for instance, parked cars out of the farthest cascade).
