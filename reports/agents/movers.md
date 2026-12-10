# Round "movers": what moves is solid, and the moorings follow the stream

Owner, 10 December 2026 (O-4): "Moving traffic, walkers and ferries under way should be solid." and "Moorings, boats
should change with the stream." Branch `agent/movers`.

## What a player will notice

- **Cars, vans, the buses and the milk float are solid.** The gull lands on a bus's roof and rides it, and takes off
  with the bus's speed. A gull flying into a vehicle's side is stopped by it. A gull standing in the road stops the
  traffic: the driver brakes and stops a metre and more short of it, sounds the horn after a moment (`car_horn`, the one
  new sound: two parps, captioned "Car horn"), and drives on when the gull has gone. The same vehicles move on both
  presets (58, among them both buses; the low preset used to have 22), and now in and about the play area, not in the
  lanes beyond the map (32 in play from the start, against 15).
- **The river's timetabled boats are solid and carry the gull.** These are the Lower Ferry's floats and their tugs,
  the Higher Ferry, the passenger ferry, the Dittisham launch and the Totnes boat. A gull can stand on the Lower Ferry
  and cross to Kingswear on her.
- **The moored boats move with the stream.** The harbour's boats lie on trots, by the owner's choice of 17 November
  (`src/sim/env/trots.ts`): made fast bow and stern, they do not swing. They now surge along their row with the stream
  (up to 0.7 m) and sheer a few degrees, each her own way, and lie where the bake put them at slack water. The boats on
  swinging moorings (the Noss and Distins moorings, above the Higher Ferry) come round about their buoys as the stream
  turns, each at her own pace, and keep the way they lay through the slack. `lieOf` (one lie for a whole file) is
  gone.

## The design: one home for movers

**`src/gull/game/movers.ts`** (pure, deterministic, DOM-free, stepped at 60 Hz).

- A `Mover` is one solid thing that moves. It has a `Shape` in its own frame (the scenery's kind, measured from the
  drawn model), its `pose` and `prev` (the step before), `vel`, `active` (about at all), `hidden` (a file draws its
  own), a plan `radius`, and a `platform`.
- A `MoverDriver` owns movers and sets their poses in `step(dt, ctx)`. `ctx` gives the movers' clock, the water level
  and the gull, and `emit` for a horn.
- `World.movers` holds the drivers. `Mission.step` steps it after `World.tick` and before the gull. Its solids join the
  scenery's in `World.sceneryNear`/`sceneryAlong`, so the following all meet a mover where its pose says:
  - collision, standing and sight lines;
  - drops: `raycast` allows for the mover's motion;
  - the chase camera.
- Carrying: each mover's platform is in `world.platforms`, and `Movers.step` sets its `delta`, `turn` and `vel`. So
  `Gull.riding`, `World.carried` and `Mission.carryOnPlatforms` work as they did for File 5's ferry. A move of more
  than 4 m in a step is a jump and carries nothing.
- Nobody is pinned. After the gull's step, `Mission.freeFromMovers` finds a gull caught well inside a mover and puts it
  up into the air above it, going the mover's way.
- The view draws from the game's poses, between the last two steps:
  - the street's vehicles: `StreetLife.driveFrom`;
  - the river: `DartUpdate.vessels` from `RiverMovers.drawnStates`;
  - the moorings: `DartUpdate.mooredPose` from `MooringMovers.drawnAt`.
- A coarse grid of the movers (32 m squares, refiled only when a mover leaves its squares) keeps the world's queries
  cheap.

### Interface for later rounds (a worked example)

```ts
class Trains implements MoverDriver {
  readonly name = 'trains';
  readonly dmu = new Mover({ id: 'dmu', kind: 'train', shape: DMU_SHAPE, tag: 'train', sight: true });
  readonly movers = [this.dmu];
  step(dt: number, ctx: MoverContext): void {
    const p = timetablePoint(ctx.t); // a pure function of the clock, or state stepped here
    if (!p) { this.dmu.active = false; return; }
    this.dmu.active = true;
    this.dmu.place(p.e, p.n, p.h, p.heading, p.pitch);
  }
}
world.movers.add(new Trains());
// The view draws each mover at m.drawn(alpha, out), as the gull is drawn.
```

To find a driver, use `world.movers.driver<T>(name)`. To leave one out for a file that draws its own, give it a
`group` and list it in `Mission.hiddenVessels` (`World.hideScenery` hides movers by group too). Shapes come from
`tools/movers-shapes.ts`, which writes `src/gull/game/moverShapes.json` (run it after changing a vehicle's or a
vessel's model; `tests/gull/moverShapes.test.ts` fails if they differ).

## The drivers

- **`roadTraffic.ts`** (`RoadTraffic`, 'road'). It drives the street's planned traffic (`StreetLife.trafficPlan`), the
  same on both presets, on the road as the street draws it. Each lane's road height is read once and kept.
  - Drivers keep their distance and yield to a vehicle across their way.
  - They take a junction (three roads or more) one at a time, by a claim on its node. Two that nose into the same
    corner are settled by name.
  - They look 22 m along their way for a gull on its feet. They stop 1.6 m short, sound the horn after 1.2 s (at most
    three times, 5 s apart), and go on when it has gone.
  - `reset(closed)` closes a file's own ground (`missionGround`, as the crowd is kept off it).
  - `StreetLife` now plans its traffic only on roads in and about the play area (play bounds plus 300 m).
- **`riverTraffic.ts`** (`RiverMovers`, 'river'). It reads SailSim's timetable (`RiverTraffic.states`, as the view did)
  at the file's own clock each step (`epoch0` plus the movers' clock times `Mission.skyRate`). The tug is a mover of
  its own. A cable ferry lies along her cables, as the view draws her.
- **`moorings.ts`** (`MooringMovers`, 'moorings'). Built from the bake's 'moorings' list; berths stay fixed scenery
  (`fixedPart`).
  - The game has no stream of its own (`current: none`), and turning on SailSim's Dart stream would change the view's
    wakes and tide marks. So the moorings take theirs from the tide (`streamFromTide`): along the bake's ebb line at
    each place, as strong as the tide is quick to rise or fall (rising, the flood; slack at high and low water; about
    a knot at half tide, E).
  - A swinging boat eases her heading round to the stream (time constant 90 to 240 s, at most a quarter turn a
    minute). A trot boat eases her surge and sheer (30 to 90 s).
  - Each boat is turned every sixth step, the boats taking turns.

### Ferries: what happens to a gull

- **On the slip:** a float coming in does not crush a gull standing on the slip. If the gull is caught inside her it
  is put up into the air above her (`freeFromMovers`), and in practice it lands on her deck.
- **In the water ahead of a ferry:** she shoulders the gull aside. In the test, a gull put 30 m ahead of the Lower
  Ferry under way ended 66 m on and 16 m from her middle, and was never inside her by more than a step.

### File 5's and File 6's ferries

- **File 6** hides every river boat (`hiddenVessels` lists all the services). Its movers are hidden with them: nothing
  to do.
- **File 5's floating bridge No. 7 is not under the movers' roof**, and on purpose:
  - She is the file's plot. She sails when the story says, her ramps go down on its cue, and she has perches, a chalk
    circle and Kulik's net that move with her (`src/gull/game/m5.ts`, `m5ferry.ts`).
  - She already uses the same carrying the movers use: a `world.ts` `Platform` with `Gull.riding` and
    `Mission.carryOnPlatforms`.
  - The timetabled Higher Ferry is left out of File 5 by group, so the river has one floating bridge, solid once.
  - Moving her stepping into a `MoverDriver` would change nothing a player sees, and it touches File 5's own scripted
    flights. It is a small job for whoever next works on File 5: wrap `watch.moveFerry` in a driver, and give her
    solids to a `Mover` with a shape built from `PARTS`.

### Walkers: (e), not done

Walkers are not done. (a) to (d) took the round. A walker would be a mover of kind 'person' driven from
`StreetLife`'s walk, as the cars are (`driveFrom`). It is cheap: a post each.

## Changed lines outside my files

- `src/gull/game/gull.ts`, three lines in `step()` only, marked `handoff: (movers)`: one before the mode switch
  (`const rode = ...`) and two after it (a gull leaving a moving deck takes its velocity). Nothing in the airborne
  flight, the take-off or the landing.
- `src/gull/game/world.ts`, `mission.ts`: the hooks above. `World.tick` makes new vectors only for platforms that
  moved.
- Vendored, each marked `// Gull Britannia: (movers)`:
  - `src/render/population.ts`: the same 58 vehicles on both presets; `trafficPlan`, `driveFrom`, `roadAt`;
    `driveWide`; the drive network cut to the play area.
  - `src/render/traffic.ts`: `vesselSeed` and `vesselModels`, for measuring shapes.
  - `src/render/dart.ts`: `DartUpdate.vessels`.
- `src/gull/game/scenery.ts`: `lieOf` removed.
- `src/gull/app/game.ts`:
  - `addMovers` and `layMovers`;
  - the moorings' stream;
  - the river and moorings drawn from the game;
  - `layMoorings`, `mooredAt` and `lie` removed.
- `src/gull/app/sound/recipes.ts`: `car_horn`.
- `tests/gull/m5pilot.ts`: `walkTo` brakes while in the air (stepping down off the paddle box onto the deck).
- Tests: `tests/gull/street1967.test.ts` expects 58 cars on both presets. `tests/fabric/parkedClear.test.ts` measures
  the whole map's roads (`driveWide`). `tests/gull/solids.test.ts` checks every file's places against the moored boats
  at a full ebb, the slack and a full flood, instead of `lieOf`.

## How it was verified

- Type check, lint, `npm test`: 117 files, 1069 tests, all passing after the merge of origin/main 060b41a (the
  m*pilot flights included).
- New tests:
  - `movers.test.ts` (8: determinism; solids and tops; sight lines; carry and take-off; turned on a swinging deck;
    never pinned; drawn between steps; hidden groups).
  - `roadTraffic.test.ts` (5: presets equal; determinism; on the road and solid; nobody runs into anybody and nobody
    stands more than 30 s in three minutes; a car stops short for a gull, sounds the horn and goes on).
  - `riverTraffic.test.ts` (6).
  - `moorings.test.ts` (5: at flood and at ebb each boat and her solids as the bake's; slack; the swing, each at her
    own pace; a gull carried round; trots surge and sheer).
  - `moverShapes.test.ts` (2).
- Acceptance flights with the player's inputs only (`tests/gull/moversPilot.test.ts`):
  - down onto a moving bus's roof, and a 50 m ride;
  - walked into the road ahead of a car, which stops, sounds its horn and goes on;
  - down onto the Lower Ferry at her slip, and carried more than 180 m east across the river.
- Cost of a game step in free flight over the harbour and the town, with all the movers (58 vehicles, 6 boats and 2
  tugs, 168 moored boats): about 0.4 to 0.45 ms, against 0.03 ms without them (Node, this machine, shared). It started
  at 0.9 ms and was brought down by the grid, the kept road heights and fewer allocations. Most of what is left is
  the first reading of each lane's road height, which is then kept.
- No new draw calls: the vehicles, vessels and moored boats were drawn before, and are now drawn where the game puts
  them.
- After the merge of origin/main 2b7f658 (24d60b8): type check 0, lint 0, `npm test` 117 files and 1070 tests, all
  passing. Build 0. CI on 24d60b8: success.

- After the merge of origin/main 35be448 (flight2's herring gull): it merged cleanly. Type check 0, lint 0, `npm test`
  118 files and 1082 tests, all passing, after the two changes below.
  - **A gull leaving a moving deck kept the deck's speed for one step only.**
    - The air step makes `vel` from the speed through the air (`airSpeed`, `flyDir`) and the wind. The line after
      the mode switch in `Gull.step` added the deck's velocity to `vel` alone, so the gull stopped dead over the road
      a step later.
    - The old test looked at the first step, and the gull faced the way the van went, so it never caught this.
    - Now the deck's velocity goes into the speed through the air as well (`src/gull/game/gull.ts`, marked
      `handoff: (movers)`). The test faces the gull across the van's way and checks 0.3 s later.
  - **`tests/gull/m5pilot.ts` `walkTo` brakes ({back}) while in the air.**
    - Walking off Mrs Pascoe's paddle box, the herring gull flies on towards its cruise. Before, the pasty route was
      saved only by a knock off the far rail back onto the deck (traced at 12 m/s). With the ferry's speed kept, it
      went over the rail into the river.
    - A player stepping down onto a deck brakes. Marked `handoff: (movers)`.
  - The other pilot flights, my three acceptance flights among them, passed unchanged with the new bird.

### Budget (`tools/budget.cjs`, before = origin/main 060b41a built, after = this branch)

| view | preset | calls | triangles |
| --- | --- | --- | --- |
| s01_embankment_street | balanced | 1111 → 1111 | 6.75 M → 6.76 M |
| s01_embankment_street | performance | 558 → 558 | 3.37 M → 3.37 M |
| s08_lower_ferry | balanced | 1278 → 1278 | 7.63 M → 7.66 M |
| s11_trots_midriver | balanced | 928 → 928 | 6.71 M → 6.72 M |
| s15_embankment_cars_close | balanced | 976 → 976 | 6.41 M → 6.43 M |
| m1_opening | balanced | 1682 → 1682 | 11.33 M → 11.35 M |

- No new draw calls, no new programs, no new geometries, and geometry memory is the same to 0.3 MB. Every
  remaining check passed.
- The only group that changed is `dart-fixed/cars` (the street's one instanced fleet, moving and parked), at about
  +10% triangles (187 k → 209 k, mean of four views). The moving traffic now keeps to the play area (it was three in
  four out in the lanes beyond the map), so more of it is in view. The parked cars are unchanged; the trial bake's
  scenery lists are identical.
- Game JavaScript per frame outside the renderer:
  - balanced: 12.9 → 14.0 ms (s01), and 9.5 → 10.1 ms (the four views);
  - performance: 9.5 → 9.9 ms (s01). A first run read 28.6 ms, but it overlapped my own `npm test`; the rerun with
    the machine otherwise free gave 9.9.

### Load time (`tools/measure-load.cjs`, 3 runs, medians, to the title)

- Before (060b41a): 17.7 s.
- After: 20.4 s on a first run, with one slow run of 23.9 s at load average 5 to 7. The rerun gave 18.6 s; its
  collision stage was 11.6 s against 11.3 s before.
- The movers are built after the collision data, in `addMovers` (plans only, no meshes). The difference is within
  what this shared machine wanders by, at most about a second.

### Trial bake

- `npm run bake:collision` on the merged branch, then `npm run bake:diff`: **no cell changed** in any of the six grids.
- In `collision.json` only the `generated` timestamp differs: the posts and all 5 scenery lists are identical.
- Reverted with `git checkout -- public/geo`; nothing of it is committed. The movers are not in the grids, as
  intended.

### Pictures (`docs/screenshots/movers/`, 960×540, `perf_*` and `bal_*`, taken by `tools/movers/shots.json`)

- `ferry_midriver_chase`, `ferry_midriver_side`: the Lower Ferry under way mid-river, with her tug, and a gull aboard.
- `bus_roof_chase`, `bus_roof_side`: a gull riding the double-decker's roof.
- `car_stopped_for_gull`: a van stopped short of a gull standing in the Embankment's lane.
- `gull_against_bus_side`: the gull held against the decker's side. No lorry moves in the 1967 mix; see below.
- `trot_flood`, `trot_ebb`: a gull on a trot boat's furled sail at flood and at ebb.
  - The camera rides with the boat, so the two pictures differ only slightly. The boat surges up to 0.7 m and sheers
    up to 4°; that small swing is the trot's whole movement.
  - The moorings tests measure it.

## Left for the owner or the lead

- **Trots or swinging moorings in the harbour.** The owner chose trots on 17 November, and boats on trots do not
  swing. Here they surge and sheer a little with the stream, and the swinging boats are all up-river, beyond where the
  gull may fly. If the owner wanted the harbour's boats to swing, that is a change to `TROT_AREAS`, then a bake.
- **The game has no tidal stream.** The moorings make their own from the tide. A real stream (SailSim's `dart` mode)
  would also drive the view's wakes and tide marks: a decision for the water's owner.
- **No lorry moves.** The 1967 mix's lorries are all parked, so the "gull against a lorry's side" picture is against
  the double-decker's.
- **No bake needed.** The trial bake changed no cell and no list (above). The movers are not in the grids: they are
  named in `notSolid` by the street's and the river's own meshes, as before.
- **The game's step cost rose** from 0.03 to about 0.4 ms (Node). That is a small part of a frame, but it is the
  price of 230 solid movers; a later round could step the far moorings less often.
