# Round "trains": Kingswear's trains, June 1967

Branch `agent/trains`. The owner asked for "train movement for a provincial station". Kingswear now has a timetable
of trains on the movers' home: a three-car diesel unit and the summer through train behind a diesel-hydraulic, with
the engine running round; two moving signal arms, Britannia Crossing's gates, sound, a timetable board and a line from
Mother. Research: `docs/1967/kingswear-trains.md`.

## The envelope a train sweeps (for agent "garrison" and anyone dressing Kingswear)

Keep everything solid **2.5 m from the centre line** of these roads, from rail level to **4.2 m** above it (the stock
is 3.9 m; the exhaust rises above that but is not solid):

| Road | From | To |
| --- | --- | --- |
| Platform 1 road (the running line) | the buffers at (20.9, 72.3) | the edge of the file and on to Greenway tunnel |
| The crossover | (68.8, 104.4) | (103.2, 131.1) |
| The release road (3.4 m on the river side of platform 1's) | the crossover's end at (103.2, 131.1) | (226.5, 361.8), where the second road over the bridge begins |
| The road over the bridge | (226.5, 361.8) | (224.8, 451.9), on the Hoodown road |
| The Hoodown road | its points on the running line at (229.7, 408.6) | (220.9, 481.9), where the engine stops (the road runs on, 8 m off the running line, back into it at (233.2, 590.0)) |
| The wharf's line and its rails in the setts (goods, 28 December 2026: goods stock only) | (30, 107), in the setts | (100, 153), then (224, 320), where it joins the release road |
| The wharf-side siding, the goods train's road (goods) | the buffers at (82.1, 121.3) | (196, 230), on the release road |

The last two are the goods yard's (`src/gull/game/goodsYard.ts`): nothing solid within 2.5 m of their centre lines to
4.2 m over the rail either, and no person within 2.6 m (`tests/gull/goodsYard.test.ts`). A wagon is 2.5 m wide.

Gull Britannia (kingswear6): the roads of 1967 are laid by rule (`src/render/layout67/kingswearRoads67.ts`) and the
rows above are theirs; the release road no longer runs through the shed's outer wall.

The body is 2.94 m wide (1.47 m each side); on the station's curves a 20.4 m vehicle's middle or ends throw a further
0.4 m, so the swept edge is about 1.9 m from the centre line; 2.5 m leaves room for a sentry's elbow. Platform 1's
**edge** is already the train's: nothing on the platform within 0.6 m of its face. A train stands at platform 1 from the
buffers to (74.3, 108.0) (the unit) or to (192.1, 214.2) (the through train, its coaches beyond the canopy), and the
engine waits at (51.1, 92.5) before running round.

**Britannia Crossing** (20.6, 1332.8): two gates 9.0 m long, hinged at (21.1, 1338.1) and (20.1, 1327.5), swing
through a quarter circle each: keep a 9.5 m circle round each hinge clear, and nothing on the road between the gates.
The road's traffic stops 6 m short of the crossing's middle while the gates are across it.

`KEEP_CLEAR` (src/render/layout67/kingswearTrack.ts) is unchanged.

## What the player sees

- **A train within a couple of minutes, wherever a file starts.** Each file's seed puts the branch's train either on its
  way in along the river (six times in ten) or standing at platform 1. After that the timetable keeps Kingswear busy:
  a train arrives or leaves at least every 15 minutes (tested over four seeds and 75 minutes each).
- **The unit** (two in three trains): three green cars, a small yellow warning panel at each cab, comes in along the
  river at 25 mph, slows to 10 mph through the station, stops 3 m short of the buffers under the overall roof with a
  squeal of brakes. The doors open after 4 s; 2.5 min later they slam, the starter comes off, the guard's whistle,
  the horn, and it goes.
- **The through train** (one in three): a maroon diesel-hydraulic of the Warship type, six coaches (four maroon, two
  blue and grey) and a maroon van. It stops with its coaches clear of the crossover; the engine is uncoupled, draws up,
  crosses to the release road, runs north over the bridge into the Hoodown siding, comes back down the running line
  past the home signal and couples onto the van end. Fifty seconds later it leaves the other way.
- **Signals and the crossing.** The home signal and platform 1's starter drop to clear for each move and go back to
  danger behind it (lower quadrant, 1.5 s). At Britannia Crossing the two white gates swing across the road before each
  train and back after it; the road's cars queue at them (seen in the picture).
- **Sound.** Horn on leaving, at the whistle board 250 m before the crossing, and at a gull on the rails; rail joints
  under the train near the gull; doors slamming; the guard's whistle; brakes on arrival; the diesel's own engine as a
  bed within 400 m. Captions: "Train horn", "Train passing", "Doors slam", "Whistle on the platform".
- **Solid, and carries the gull.** Every vehicle and both gates are solid. The gull can land on a roof and ride. A gull
  walking on the rails is hooted at (up to four times, 6 s apart); the train stops 4 m short, and after 9 s comes on
  at a walk and shoves her off the line (the movers' own push; she is not hurt).
- **The end of a ride.** Riding out, she hops up and over the footbridge, going the train's way. At the first thing
  the grids hold over the line beyond the station (trees and the cutting's side, from about 470 m out along the
  river) or 30 m from the file's edge, she is put off the roof 1.2 m up into clear air, turned back along the line
  she came by (or, at the file's edge, towards its middle), and Mother says, once a file: "That train is going to
  Paignton, Scrumpy. You are not." She is never carried out of the file, into the hill or into the tunnel (the train
  also marks every car 150 m before the tunnel mouth, so she would be put off there too). The pilot flies both:
  down onto the through train's fifth coach at the platform, and onto the unit's trailer as it leaves; each rode more
  than 200 m, was put off inside the file and flew on.
- **Mother, near the platform while a train stands there, once a file:** "It is the 10.15. It has been the 10.15 for
  some time."
- **The garrison's timetable board** before the booking office: РАСПИСАНИЕ (Timetable), "KINGSWEAR · TRAINS", three
  trains all at 10.15 (Paignton, Newton Abbot, Paddington), each "ON TIME (PROVISIONAL)", then "ВОВРЕМЯ ·
  ПРЕДВАРИТЕЛЬНО" (On time, provisionally) and "For the Commandant: Movements Section".
- **At dusk (File 6)** the coaches' windows are lit warm.
- **File 5** runs its own scripted 07.05 to Britannia Halt, so the timetable keeps out of it (its group is hidden).

Pictures, 960×540, both presets: `docs/screenshots/trains/` (`bal_` balanced, `perf_` performance): the arrival in four
frames (two from over the river, two from the platform), the unit, the coaches, the engine running round, the van,
the gull on a coach's roof, the crossing shut to the road with the cars waiting, the timetable board, and dusk with lit
windows.

## The timetable as played, and what it rests on

Research in `docs/1967/kingswear-trains.md`, each fact marked verified, evidence or assumed. In short: in 1967 the
branch was a diesel-unit shuttle from Paignton with summer Saturday through trains from Paddington (loco-hauled,
usually a Warship); the signal box and Churston's loop worked until October 1968; goods had gone in 1965; Sunday
trains ran until September 1967. The game's liberties (assumed): every train is the 10.15; the service is compressed
to one about every ten minutes so that any file sees one; the through train runs on any day. Times in
`TIMES` (`src/gull/game/trains.ts`): unit stands 150 s; through train 40 s, then the run-round (release 8 s, two
turns of 8 s, coupling 15 s) and 50 s before leaving; a train is away 90 s between calls. Speeds: 10 mph in the
station (to 430 m from the buffers), 25 mph along the river (to 1520 m), 40 mph beyond; shunting 3 m/s.

## Stock and how it is solid

| Kind | Length | Model | Solid |
| --- | --- | --- | --- |
| `dmu-motor`, `dmu-trailer` | 20.4 m | green unit, cab with windscreens, headcode box, yellow panel | 28 / 35 boxes |
| `loco` | 18.3 m | maroon Warship type, raked noses, four-figure headcode, yellow panels | 25 boxes |
| `coach-maroon`, `coach-bg` | 20.4 m | maroon lined; blue with pearl-grey window band | 31 boxes each |
| `van` | 20.4 m | maroon, luggage doors, tail lamp | 17 boxes |
| `shunter` (goods) | 7.9 m | green diesel shunter, red coupling rods, striped ends | 29 boxes |
| `mineral`, `open`, `sheeted` (goods) | 6.2 m | steel mineral wagon with coal; plank-sided open with crates; the same under a roped sheet | 41 / 35 / 38 boxes |
| `goods-van`, `container` (goods) | 6.4 m | planked van; a box container on a flat | 23 / 14 boxes |
| `tank`, `bolster` (goods) | 6.6 m, 8.2 m | tank wagon; bolster wagon with timber | 48 / 51 boxes |
| `brake` (goods) | 8.4 m | brake van with a veranda and a stove pipe | 30 boxes |

The models are in `src/gull/view/trainModels.ts` (Kit geometry, no outside assets, no numbers, plates or emblems);
their shapes are measured into `src/gull/game/moverShapes.json` (`stock`) by `tools/movers-shapes.ts`. Each vehicle is
a `Mover` (`train:<kind>:<i>`, tag `train`, group `railway`) of the driver `Trains` ('trains'); the gates are two more
(`crossing:gate:a/b`). Each car stands on the chord between its bogie centres on the drawn rail at the rail's height
(within 0.45 m on the station's curve; the map's line has a kink at (-6, 1980), far outside the file, where a chord
is 1 m off). The body clears platform 1's top: nothing below 0.92 m reaches beyond 1.2 m of the centre line.

## Interfaces others need

- `world.movers.driver<Trains>('trains')`: `leg`, `rake`, `engine`, `formation`, `through`, `gate` (0 open to the road,
  1 across it), `arms`, `roadShut`, `crossingAt`, `call` (a `PlatformCall` while a train stands: `doorsOpen`,
  `alighting`, `boarding`, `at`, for the station's people if anyone wants them), `reset(seed)`.
- `RoadTraffic.barriers`: places a driver stops short of while they are shut.
- `MoverEvent` gains `{ type: 'horn', sound? }` and `{ type: 'line', line }`; `Mission.offTheTrain()`.
- `Mover.data.alight` on a train car: put a rider off.

## Every new line of text

- Mother: "It is the 10.15. It has been the 10.15 for some time." (`trains.ten_fifteen`)
- Mother: "That train is going to Paignton, Scrumpy. You are not." (`trains.off_the_train`)
- Captions: "Whistle on the platform", "Doors slam", "Train passing" (the horn's "Train horn" was there).
- The board (`timetable-kingswear` in `src/render/dressing/texts.ts`) as above; new `RUSSIAN` keys РАСПИСАНИЕ
  (Timetable) and ВОВРЕМЯ · ПРЕДВАРИТЕЛЬНО (On time · provisionally).

## Checks (exit codes)

After merging origin/main d294528: `npm run typecheck` 0, `npm run lint` 0, `npm test` 0: 124 files, 1120 tests
(trains: `tests/gull/trains.test.ts` 7, `tests/gull/trainsPilot.test.ts` 3). `npm run build` 0. CI on 6e70ec6: success.

The tests hold: the same seed gives the same trains; a train at Kingswear every 15 minutes or less over four seeds;
both trains and every leg of the run-round; no signal passed at danger; every vehicle on drawn rail and at its
height; never past the buffers; the engine never in its coaches; the gates across the road whenever a train is on
the crossing; the platform clear; a gull on the rails hooted at, stopped short of (between 2 and 8 m), then shoved;
doors slam before the whistle; every car marked before the tunnel; two rides flown to their end; cars held at a shut
barrier and away when it opens.

`node tools/measure-sound.cjs`: exit 0, nothing clips. Peak / RMS dBFS: train_horn -13.3 / -24.8, rail_joints -16.0 /
-35.1, doors_slam -9.2 / -27.7, guard_whistle -17.8 / -23.6, train_brakes -14.4 / -32.4, the diesel bed -18.9 / -29.8;
a soldier's `boot` -18.6 / -30.5. The joints and the diesel bed sit below a boot at its own distance (the boot's
reference is 12 m, the joints' 25 m, the bed is played at 0.7 and only within 400 m), and the bed is low-passed
under 820 Hz where the boot's click is not; I have not listened to the mix with a sentry beside a moving train.

## Budget and load (before: origin/main 886f664's build; after: this branch)

| View, preset | calls | triangles | JS outside render |
| --- | --- | --- | --- |
| s06_kingswear_station, balanced | 900 → 909 | 6.44 M → 6.45 M | 9.1 → 48.8 ms |
| g2_kingswear_yard, balanced | 881 → 894 | 6.31 M → 6.33 M | 16.5 → 12.5 ms |
| s06_kingswear_station, performance | 454 → 459 | 3.02 M → 3.02 M | 5.5 → 9.8 ms |
| g2_kingswear_yard, performance | 441 → 448 | 2.74 M → 2.75 M | 7.2 → 8.3 ms |

Programs 113 → 113 and 118 → 119 (balanced), 61 → 59 and 65 → 64 (performance). The JavaScript figure is one
sample on a shared machine and swings both ways; the trains' own step measures 5.7 µs (Node, 72,000 steps), so the
48.8 ms is not theirs. One instanced mesh per kind of vehicle, one for the gates, one for the arms, and the exhaust's
few sprites.

Load to the title screen, median of 3: performance 20.6 s → 16.9 s, balanced 22.4 s → 19.0 s (the machine was busy
with other agents' browsers throughout; read it as no change).

## Bake

Trial bake (build, `bake:collision`, `bake:diff`, build, `npm test`, then `git checkout -- public/geo`): all exit 0;
after the bake `npm test` 124 files, 1120 tests pass. `bake:diff`: 374 cells, all at platform 1 where the old static
unit stood (it was drawn for ever in 1967 and baked solid; it is now a moving train): Kingswear's fine grid 352 cells
in squares (40, 80), (60, 100), (60, 80), (40, 100), all down by 4.0 to 4.6 m; the harbour's 2 m grid 22 cells in the
same squares. **A bake is needed**: until then the gull meets an invisible unit at platform 1 where the trains now
stand.

## Every handoff

- `src/gull/game/movers.ts`: `MoverEvent` horn `sound?`, and `line`.
- `src/gull/game/mission.ts`: `stepMovers` passes a train's sound and radio line; `offTheTrain()` and `TRAIN_OFF_M`.
- `src/gull/game/story/common.ts`: the two beats.
- `src/gull/game/roadTraffic.ts`: `barriers`.
- `src/gull/game/m5.ts`: hides group `railway`.
- `src/gull/game/soundscape.ts`: the diesel bed for a unit or engine near the gull.
- `src/gull/app/sound/recipes.ts`: `guard_whistle`, `doors_slam`, `rail_joints`.
- `src/gull/app/game.ts`: builds the trains, their view, the crossing's barrier; resets them per file by its seed.
- `src/gull/view/heightCapture.ts`: `trains` not solid in the bake. `src/gull/view/moverShapes.ts`: stock shapes.
- Vendored, marked `Gull Britannia: (trains)`: `src/render/dart.ts` (no static unit), `src/render/landmarks67/kingswearYard.ts`
  (`MOVING_ARMS`, `semaphoreArms`; moving arms not drawn fixed), `src/render/dressing/texts.ts` and `plan.ts` (the board).

## What is left

- The bake (above).
- Bridge Road at the crossing has no planned traffic of its own; the cars in the picture are the road's along the
  shore. The barrier is tested on a lane in the town.
- Platform 1's drawn face is 1.23 m from the rail at its north end (the map's line; about 1.45 m is right). The stock is
  shaped to clear it, but the platform could be redrawn.
- The grids hold tall cells over the line out along the river (trees, the cutting's side; footAt 12 to 22 m on the
  rail's centre line from about 470 m out): the trains pass through them, which is why a ride ends there. Finer grids
  along the line would let a ride go on to the file's edge.
- The unit stands under the overall roof, so a gull can only board it outside (as it comes in or leaves).
- No passengers or staff on the platform; `call` is ready for agent "people" or the garrison.

## Questions for the owner

1. **How often should trains run?** The real shuttle was about hourly; the game runs one about every ten minutes so
   that a stranger sees one. Recommendation: keep it.
2. **Should the through train run on every file, or only on the Saturdays (Files 1 and 3)?** Recommendation: every
   file; it is the better show, and the run-round is the station's best minute.
3. **Should a ride carry the gull further?** It ends at the first trees over the line, about 470 m out. Recommendation:
   leave it; a longer ride takes her away from every objective.
