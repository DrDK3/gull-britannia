# Brief: the last of the fleet (agent craft3)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the tenth review, `reports/reviews/fresh-eyes-2026-12-23-tenth.md` (§2, the fidelity audit: the
table's rows for the Land Rover, milk float, scooter and combination, the trains, the moored types and the ferries;
its "worst twelve", numbers 6, 7 and 11), with its sheets in `docs/screenshots/review-10/` (`s_22`, `s_24`, `s_25`,
`s_26`, `c10`, `s_27` to `s_29`, the `u_*` pictures, `s_30`, `s_31`). Then `reports/agents/coachwork.md` and
`reports/agents/vessels.md`: the two rounds whose standard you are to reach, and whose kits you will use.

- If the review is not yet on your branch, read it with `git fetch origin agent/critic10`, then
  `git show FETCH_HEAD:reports/reviews/fresh-eyes-2026-12-23-tenth.md` (a sheet with
  `git show FETCH_HEAD:docs/screenshots/review-10/<name>.jpg > <your scratch>/<name>.jpg`). Never merge that branch.
- Branch: `agent/craft3`. Preview port: 4357. Scratch: the path the lead gives you.
- Your ground: the street fleet's four plain models (`landRover`, `milkFloat`, `scooter`, `combo` in
  `src/render/period/vehicles.ts`, with `geom.ts`'s kit); the moored fleet as drawn
  (`src/render/afloat/fleet1967.ts`, `fitOut.ts`, `deckGear.ts`; `src/render/vessels.ts`'s kit); the carriages and
  the engine as drawn (`src/gull/view/trainModels.ts`); the small faults the measure names on the river's boats and
  the helicopters (`reports/agents/briefs/loose.md`); their studio subjects and tests. The people are agent
  `faces`'s, and the things in the beak, File 7's craft, the paddle steamer as a set piece and the street's
  furniture are agent `things`'s.
- Decision numbers: yours are D238 to D241.

## Why

The owner asked three times in two days for more fidelity, each time of one thing (the helicopters and the Russian
ships, O-85 and O-86; "Please impropve the graphic fidelity of the Daschund", O-87), and each was redrawn; before
that, "Please improve graphic fidelity of all boats, ships, cars and lorries" (O-68), which two rounds answered. The
tenth review then looked at every model a player comes within 15 m of. Of the fleet it left these short:

> Land Rover, milk float, scooter, combination: 1,560; 1,548; 632; 964 triangles. Boxes; the combination is nine
> loose pieces.
>
> Trains: short inside, near outside. Seats are plain slabs; no racks, lamps or window trim; the engine's windows
> are black rectangles.
>
> Moored types (21): near far off, short on deck. Bare decks, no cockpits, boxes for hatches; the dinghies' rubbing
> strakes are straight bars beside a curved hull; the garrison launch's red band runs on past her bow.

A gull stands on a moored boat's deck in every file, walks a carriage's gangway in free flight, and meets the
Land Rover at every barrier.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Before and after pictures of
every item from the same eyes (the review's own eyes where it has them), on both presets.

1. **The four plain vehicles.** The Land Rover, the milk float, the scooter and the motorcycle combination at the
   standard of the fleet's cars (4,000 to 6,400 triangles each: lofted skins from `geom.ts`, wheels with tyres and
   hubs, glass, lamps, a seat one can see): a Series II Land Rover with its flat wings, the grille's recess, a
   canvas tilt or a hard top with its side windows and the spare on the bonnet; an electric float with its open
   cab, crates of bottles one can count and a canopy on stanchions; a scooter with its legshield, saddle and
   handlebars; a motorcycle with engine, tank, forks and spoked wheels, and a sidecar that is **joined to it** by
   its chassis (today it is nine loose pieces: take `combo` out of `NOT_YET` in `tests/gull/craft.test.ts` when it
   is whole). No maker's name or badge on any of them.
   - **The measured shape must not move** unless you bake nothing by it: each vehicle is solid through its measured
     shape (`moverShapes.json`, `vehicleShapeGeometry`), and a parked one is in the bake's `cars` list. Keep the old
     outline as the measured set (`k.as('measure', …)`) and draw the new one (`k.as('draw', …)`), as the coachwork
     round did; `tests/gull/moverShapes.test.ts` and `craft.test.ts` hold it. A rider's seat stays where the rider's
     figure sits (grep `combo` and `scooter` in `src/render/period/fleet.ts` and `street.ts` for where a rider is put).
   - Nothing of a vehicle hangs in the air: `looseClusters` (`tests/gull/looseParts.ts`) must find none, as for the
     rest of the fleet.
2. **The moored fleet's decks.** The 21 types of `FLEET_67`, at 1,071 to 2,380 triangles, read well from the
   quay and bare from on board. For each kind, what its deck has in 1967 (read `docs/1967/afloat.md`): a cockpit
   that is a well with coamings, thwarts or seats and a tiller or a wheel; hatches with a coaming and a lid, not a
   box; a coachroof with its handrails and round or oblong lights; a samson post, cleats, fairleads, a bow roller;
   a crabber's pot hauler, fish boxes and a net; bottom boards, thwarts and rowlocks in an open boat; the dinghies'
   rubbing strakes following the sheer (today straight bars beside a curved hull: `dinghy`, about line 30 of
   `fleet1967.ts`, and the measure's two 8 m bars on each `dinghy-*` type); the garrison launch's red band ended
   at her stem; and each kind's ensign staff and jackstaff standing in a socket (the measure finds five types'
   staffs clear of the deck).
   - **All of it is drawing only** (`Kit.drawing` in `src/render/vessels.ts`: what is added inside it is left out of
     the measured shape, as `fitOut.ts` does today), so no boat's solid moves and nothing is baked. A
     cockpit **well** cannot be cut that way (the deck is solid where a gull stands on it): draw the well's
     coamings, sole and seats standing on the deck as it is, or leave the deck whole; do not lower anything a
     gull stands on. A staff is in the measured shape: if one must move to meet its deck, say so and stop there,
     because that is a bake of the `moorings` list which only the lead does.
   - The fleet is drawn as one `BatchedMesh` a material (`src/render/berthed.ts`), near model and far-off model:
     keep the far model as it is, keep the count of materials, and say what the near models cost in the worst
     view (137 boats lie in the harbour; how many are within 60 m of a gull on the Embankment?).
3. **Inside a carriage, and the engine's cab.** `hollowBody` (`src/gull/view/trainModels.ts`) draws the unit's
   cars and the through train's coaches from the game's plan (`src/gull/game/carriage.ts`: `CAR`, `CARS`; NOT
   yours, and nothing solid changes). Near to, on the plan's own figures: seats with a cushion, a sprung back and
   a grab handle at the gangway's corner, their moquette in two tones; luggage racks of netting on brackets over
   the windows; ceiling lamps under shades; window frames with a top light and a leather strap or a catch; a
   communication cord's chain along the cornice; notices in frames between the windows (plain blocks or the
   game's own words through the texts' sheet if one is in reach; no railway's name, no real notice copied); the
   doors' inner panels with a handle and a droplight. The engine: cab windows that are glass in frames with a
   crew's seats and a regulator's handle seen through them, not black rectangles; the unit's cab the same, with
   a driver's desk.
   - Everything is drawing inside the plan's walls: no seat, wall or roof moves, the doors' leaves keep their
     swing (`Trains.ajar`), and `tests/gull/carriage.test.ts` and `trainsPilot.test.ts` stay green. After a change
     to a passenger model run `tools/movers-shapes.ts` and show that `moverShapes.json` did not change.
4. **What the measure still finds on the river and in the air** (`reports/agents/briefs/loose.md`): look at each
   before mending, because a flag on a halyard and a lifebuoy on a hook are in such a list too. Likely real: the
   Cardiff Castle's and the Greenway's pieces at the bulwarks, the paddler's and the coaster's lifebuoys off their
   rails, the picket boat's 3.6 m bar, the motor gunboat's three, the Mi-4's piece at her port side and the Ka-15's
   two. Drawing only; a vessel's or an aircraft's solid and measured shape do not move.

## What binds you

- Nothing of the game moves: no solid, no measured shape, no deck's height, no perch. `src/gull/game/` is not
  yours. If something you want needs a bake, write it down for the lead and do the rest.
- No brand, no trade name, no maker's badge, no real vessel's or person's name beyond those the game already has.
- "A matt surface takes no mirror of the sky" (`src/gull/view/finish.ts`): varnish, brass, chrome and glass under
  0.55; canvas, rope, teak left bare, paint that has weathered at 0.85 or more. On Balanced and Ultra a material
  now mirrors the sky and glints by its roughness (CLAUDE.md, the paragraph on the shine): look at your work on
  Smooth, Balanced and, once, Ultra.
- The draw counts stay: the fleet's batches, the street fleet's instanced meshes by role, a train's meshes.
- The shader rule (look at a picture after any shader edit).

## The cost

Read `docs/perf/budget-after.md` first. The room is small: about 40,000 triangles at the Lower Ferry on
Performance and 150,000 at File 6's opening on Balanced. The four vehicles are few (count them among the 58 and
the parked cars before you draw, and keep their far shapes). The moored fleet is the risk: 137 boats, with the
near model drawn inside 60 m; give the count in the worst view before you draw, set each type a budget from it,
and run the `budget` suite on both presets at the start and the end (both tables in your report). No cap is
raised without the lead.

## Hand back

As `dec14.md` says: `reports/agents/craft3.md` (what changed, interfaces, how verified with numbers, the triangle
counts before and after for each model, the budget's two tables, the measure's list before and after, what is
left, and "For the owner" with one plain question each), a row for this round in `reports/backlog.md` (the lead
will number it; four columns), your decisions D238 to D241, before-and-after pictures in
`docs/screenshots/craft3/` on both presets, and CLAUDE.md notes for any rule the next agent must know. Merge
`origin/main` before handing back, push, and hand back without waiting for CI.
