# Round "solids": what is drawn solid is solid to the gull

The owner: "The gulls can fly through solid objects, for example, light poles, which should not happen." The lamps
were done in round "footing". This round covers the rest: parked cars and buses, moored boats and the vessels lying
still, fingerpost arms and pole crossarms, and File 2's masts. Branch `agent/solids`, from `origin/lead/oldtown`.

## What changed

**A second kind of solid in `World`: the scenery's** (`src/gull/game/world.ts`, `src/gull/game/scenery.ts`, pure).

- They are kept in a bucketed hash (`SolidHash`, 2 m buckets). They are apart from `world.solids`, which the
  controller clears for each file.
- A scenery solid can carry three things:
  - a `group`, which is the list's kind, or a vessel's name;
  - `float: {d0, d1, bed}`, for solids that lie afloat;
  - `off`, set when a file draws that vessel itself.
- `waterLevel` is now a setter. Setting it re-floats the afloat solids, each at max(water, bed).
- The scenery solids count in all of these:
  - `surfaceAt`, `supportUnder` (standable on top) and `collideSphere`. A cylinder tagged `post` (a mast) is met as a
    post and knocks the gull aside. Anything else stops it and lets it slide.
  - `lineOfSight` (any solid with `sight` set) and `raycast`.
- Sight lines and rays look up the scenery along the line once (`sceneryAlong`). They test each solid exactly with
  `segmentMeetsSolid`, which is analytic: height slab, then box slabs or circle.
  - The old `segmentHitsSolid` samples every 10 cm along the whole segment. Over the Boat Float's hulls it made File 3
    eight times slower (22.6 s against 2.9 s for one route). It is still used for the file's own solids, as before.
- `raycast` now gives a scenery hit at the solid's top, as a grid wall is given at its cell's top. The point is found
  to about a millimetre.
  - Without this, a look along a deck that met the bow or the next step up gave the landing assist a point on the
    side, and it found no spot.
- New methods:
  - `addScenery`
  - `setScenery(group, list)`
  - `hideScenery(groups)`
  - `sceneryNear`
  - `sceneryAlong`
  - `scenerySolids`

**Shapes read from the drawn models** (`src/gull/view/solidShapes.ts`, three.js, used at gather/bake time only).

1. Each model's triangles are sampled into a height map, plus a fill mask of height bins.
2. The bulk is that height map opened by a square kernel (`open`).
3. Posts are the cells that rise more than 1 m over the bulk with a filled run of at least 1.5 m. These are masts
   and poles.
4. The rest is cut into slices along the length. Each slice is split into runs of about one height, and each run is
   a box.

Results:

| Model | Solids | Tops |
| --- | --- | --- |
| Morris Minor-sized car | about 17 boxes | roof 1.37 m, bonnet 0.63 to 0.80 m, boot 0.77 m |
| Yacht | about 45 boxes and a mast post | deck 0.8 to 1.06 m, coachroof 1.21 m |

**The lists** (`sceneryLists` / `gatherScenery` in `src/gull/view/heightCapture.ts`):

| List | What is in it | Notes |
| --- | --- | --- |
| `cars` | The street's parked vehicles as drawn (`StreetLife.parkedRest`), and Sandquay's forecourt rows (`plannedCars`) | Tag `car`, sight on. 23 kinds. |
| `moorings` | 172 moored boats and the berths taken | The 12 period variants, picked by kind and seed as `berthed.ts` picks them. Afloat. |
| `boatfloat` | The Boat Float's 56 boats | On the mud at low water (`bed`). |
| `vessels` | The 7 vessels lying still (each its own group, by name), the moored ships, and the 11 channel marks | |
| `arms` | 142 arms (`FURNITURE_ARMS`) | Fingerposts: 3 turned boards, 3 cm drawn and met as 10 cm so a gull can stand on one. Telegraph poles: 2 crossarms up to the insulators' tops. Concrete columns: swan neck and lantern bowl. Float lamps: lantern arms. |

The scenery reaches the game in one of two ways:

- **From the bake.** The bake writes the lists into `collision.json` as `scenery`, the way the posts go. The game reads
  them from there.
- **Without the bake.** The game gathers the lists from the scene as drawn (`gatherScenery`).

The tests' real town reads the same manifest. Until the lead bakes, the tests add lists built from the same plans
without a browser (`tests/gull/sceneryPlans.ts`).

**Moorings that swing lie the same way for the whole file.**

- Boats on swinging moorings lie to the ebb or the flood as the file starts (`lieOf`), and stay that way.
  - The drawing is held to the same pose through `DartUpdate.mooredPose`.
  - By file: m1 flood, m2 flood, m3 ebb, m4 ebb, m5 flood, m6 ebb.
- Only the moorings up the river beyond the play area swing. Those in play are fore-and-aft trots and never swing.
- **Choice made.** Before, the drawing swung with the stream through a file. Now it lies one way per file, so that
  hull and drawing always agree.

**Both presets park the same cars** (`src/render/population.ts`). The performance preset used to draw only some of
the fitted cars. Now it draws all of them, so a player on either preset meets the same solid street. They are still
one instanced mesh: no new draw calls, but more instances on performance. That cost is not yet measured with
`tools/budget.cjs` (see "What is left").

**Berths are the June ones.** The occupancy uses June 1967, not the wall-clock month, so the boats in the berths do
not change with the date the game is played.

**File 2** (`src/gull/game/m2.ts`, `M2_MASTS`):

- The 10 banner masts, each a 6.5 m post with its arm over the road (a box at 5.9 m).
- The two 9 m flagstaffs.
- All are the file's own solids. A test holds them to the drawing's list (`OCCASION_M2`).

**File 6's eight lamps** (`src/gull/game/m6.ts`) were drawn but not solid. They are now posts, as File 1's lamp is.

**The camera** keeps out of the scenery near the gull as well (`solidAt` in `game.ts`).

## Interfaces others need

- `World`:
  - `addScenery(list)`
  - `setScenery(group, list)`
  - `hideScenery(groups)`
  - `sceneryNear(e, n, reach, out?)`
  - `sceneryAlong(a, b, reach, out?)`
  - `scenerySolids`
- `segmentMeetsSolid(s, a, b)` in `world.ts`.
- `src/gull/game/scenery.ts`:
  - `SceneryList`, `SceneryThing`
  - `addSceneryLists(world, lists, lie)`
  - `listSolids(list, lie)`
  - `poseOf(thing, lie)`
  - `lieOf(startMs, hwMs)`
- `Mission.hiddenVessels` is now a setter, and calls `world.hideScenery`. A file that draws a lying vessel itself (File
  5's Duke) sets it as before.
- `FURNITURE_ARMS` in `heightCapture.ts`. A new furniture piece that holds an arm out level is one line there.
- `DartScene.afloat` lists what floats for the gather. `boatfloat.laid`, `lying1967.vessels` and `berthed.slotsNow`
  are added getters.
- `Pilot.look(yaw, pitch, crab = true)` and `lookAt(p, crab = true)`. With `crab` false the view goes on the point
  itself, not into the wind. Use it for a small landing spot.

## Changes outside my files (handoffs)

- `src/gull/game/mission.ts`: `hiddenVessels` getter and setter, and the constructor clears the hidden list.
- `src/gull/game/m2.ts`: `M2_MASTS` and their solids.
- `src/gull/game/m6.ts`: the `lampProp` helper.
- `src/render/dart.ts`, `berthed.ts`, `boatfloat.ts` and `afloat/lying1967.ts`:
  - the getters above;
  - the channel marks added to `ships`;
  - the June berths.
- `src/render/population.ts`: the same parked cars on both presets, and the rest height and lean in `parkedRest`.
- `tools/bake-collision.ts` and `src/gull/view/collisionData.ts`: the bake writes `scenery` and the game loads it.
- Tests:
  - `tests/gull/townsfolk.test.ts`: the low preset's parked list is now asserted equal to the high preset's.
  - `tests/gull/wingbox.test.ts`: the run flies 2 m west of the column's line, not 6. From 6 m out, the Wing's
    right-hand file passed under the solid arm of the mast at n 316, and one drop came down on the arm.
  - `tests/gull/realtown.ts`: reads `scenery`.
  - `tests/gull/pilot.ts`: the `crab` option.

## Audit: what the bake leaves out, and what the files add

**Named out of the bake** (`notSolid` / `SKIP` in `heightCapture.ts`):

| Name | What it is | Verdict |
| --- | --- | --- |
| `cars` | Moving traffic (`population.ts` fleet) | Left non-solid: it moves. A gull flies through a moving car. |
| `parked-cars` | Sandquay forecourt mesh (`carparks.ts`) | **Solid now** (`cars` list). |
| parked vehicles in the street | | **Solid now** (`cars` list, at their drawn shape). |
| `walkers`, `townspeople*`, `people-on-quays`, `people-on-pontoons` | People | Left non-solid: they walk, and a file clears them. A gull passes through people. |
| `crowd-things` | What the crowd carries | Left: small and carried. |
| `woodland` | Trees | Left out of the grids by design (the wind and the perches use the canopy elsewhere). Out of scope. |
| `dressing` | Set-dressing: deckchairs, crates, pots | Left: drawing only, small. Benches are separate and solid. |
| `landmark-fine`, `layout67-fine` | Finials, vanes, fine trim | Left. Their posts (Kingswear's signals, lamps, water crane) are already `POSTS`. |

**Floating, never in the bake** (the `dart-floating` group):

| Thing | Verdict |
| --- | --- |
| Moored boats, berths, Boat Float boats | **Solid now** |
| Lying vessels, moored ships | **Solid now** |
| Channel marks | **Solid now** |
| Mooring buoys | Left: 0.3 m spheres at the water. |
| Ship buoys (MS1–5, tarred drums) | **Left.** Not done: they are one instanced group across the whole harbour. A gull meets the water. Next step. |
| Pontoon decks, RDYC pontoon gear | Unchanged by this round. Not audited further. |
| River traffic, ferries under way | Left non-solid: they move. Working boats in a file are that file's platforms (m5's ferries, m6's launch). |

**Furniture** (`FURNITURE_POSTS` already covered the uprights):

| Piece | Verdict |
| --- | --- |
| Fingerpost | **Arms now solid** |
| Telegraph pole | **Crossarms now solid** |
| Concrete column | **Swan neck and lantern bowl now solid** |
| Float lamp | **Lantern arms now solid** |
| Lamp box, Belisha beacon, signs, bus stop, bin | Already posts; nothing held out level. |

**Props each file adds** (solids per prop; `f` means afloat):

| File | Props | Verdict |
| --- | --- | --- |
| m1 | lamp 1, trawler 2f, crabber 2f, bench 1, sill 1, table 1, pump 1, field kitchen 1, barrel 1. Without solids: nest, lobster pot, friend, newspaper, chair, mugs | Fine: the items without solids are small or carried. |
| m2 | stand 8, pile 1, crabber 2f; **masts and staffs 22 now**. Banners and samovar have none | The banner cloth is soft and left. |
| m3 | 11 crabbers 2 each, trawler 3, ledge 1, bollards 1, case 1. Without solids: nets, peg, pot, nest | Fine. |
| m4 | submarine 82, fuel jetty 3, quay lamp 1, stores 1. Without solids: bucket, crate | Fine. |
| m5 | paddle steamer 4f, staff car 1, ferry gate 1, halt 1, quay lamp 1, sill 1, crabber 2f. Without solids: floating bridge (a platform), DMU (moving), bench (hidden), dog | Fine. |
| m6 | pavilion 17, jetty rail 1, winch 1, crabber 2f; **lamps 8 now posts**. Without solids: launch and submarine (under way), searchlight, boom (lowered and raised; check with the m6 owner), ferry gate, moon, paperweight | **Owner check**: m6's ferry gate and boom have no solids. |

## Sight

The cars, moored boats, Boat Float boats and vessels hide a gull from a guard (`sight` on). The arms do not.

- Every `tests/gull/m*pilot.ts` acceptance flight passed with the trial bake's scenery in place, without being
  rewritten (full suite: 1003 of 1003).
- So no kind had its sight turned off.

## Verification

- `npm run typecheck`: clean.
- `npm run lint`: clean.
- `npm run build`: clean.
- `npm test`:
  - before the round: 980 tests, 2 m 37.6 s;
  - after, with the trial bake's scenery: 1003 of 1003, 3 m 43 s real, 7 m 23 s user;
  - after, without the scenery (`GULL_GEO_DIR` at the old manifest): 3 m 16 s real, 6 m 49 s user.
  - All three ran at a load average of 5 to 8 on four cores, shared with other agents. Read the scenery's cost as
    about +8 % of CPU time across the suite, not as the difference in wall time.
- `tests/gull/solids.test.ts`, 23 tests, flown with `pilot.ts` inputs:

  | What is tested | Result |
  | --- | --- |
  | A car is hit from each of four sides at cruise | Never inside her, never past her |
  | Landing on her roof | Feet 0.000 m over it |
  | Walking her roof and off | On what is drawn, except at most 0.3 s on a step's edge |
  | Walking into her stern | Stopped 0.46 m short of the stern line, then slid past her quarter |
  | Sight behind a car | Blocked behind her, clear over her |
  | A drop over her | Lands on her roof |
  | A yacht at 0.6 m and at 2.4 m of water | Hull stops a gull at deck height; foredeck and coachroof landings with feet 0.000 m over the drawn tops (0.98 m and 1.26 m above the water); her mast knocks a gull aside, never closer than r + 0.27 m |
  | Floating | Rises with the tide |
  | Swinging moorings | Ebb and flood poses differ |
  | The two presets | Identical |
  | Bake against plan | The bake's cars, moorings and arms are the plans' |
  | Arms against the drawing | Every drawn vertex of a fingerpost (702), a pole (552) and a column (342) held out from the post is inside an arm or a post |
  | Fingerpost arm | A gull stands on one, and one flown at an arm is stopped |
  | File 2 | Masts placed as drawn and solid; gone in the next file |
  | Each file's needs (m1 35, m2 21, m3 54, m4 64, m5 32, m6 37, free 44 places) | Not one perch, item, drop, guard post or station inside or under a car or a boat |
  | Hidden vessels | Leaves a vessel the file draws itself out, then back |

  The bake has 2 more cars than the test plans, on the North Embankment at about (−274, 408). The game draws them,
  so they are solid in the game. The tests' street differs slightly from the game's here.
- **Cost of 1000 steps of free flight** (best of three):
  - over the Embankment car park: 22 ms before, 16 ms after;
  - over the moorings: 30 ms before, 24 ms after.
  - That is noise, not a gain. No cost shows.
- **Pictures** in `docs/screenshots/solids/{performance,balanced}/`, 960×540, chase camera, both presets. I looked at
  each one.
  - car on the South Embankment: on her roof;
  - `before_inside_car`: the cars taken out, walking straight through one;
  - `after_stopped_by_car`: stopped at her stern;
  - a Boat Float dinghy's foredeck;
  - a yacht's coachroof by her mast, off the Yacht Club;
  - `mast`: walked aft along her foredeck, stopped at the front of the coachroof under the mast (`tools/solids/steps-again.json`
    takes this shot and the File 2 arm again);
  - on a fingerpost's arm in Kingswear;
  - File 2's masts along the road;
  - on a File 2 mast's arm.
  - In each, the chase camera stood clear of the car or hull.
  - Three frames came out black or blank on their first run: File 2's arm (performance), and the stopped car and the
    fingerpost (balanced). This is the software renderer, not the game. Taken again, each was fine, with the camera
    clear of everything.

## The bake

**A bake is needed.** The lists live in `collision.json`.

The trial bake: build, then `bake:collision` (1 m 28 s), then `bake:diff`, then build, then `npm test`.

- `bake:diff`: **no cell changed in any grid** (town, north, college, kingswear, castle, harbour). Only
  `collision.json` changed.
- `collision.json` grew from 6.5 kB to 123 kB:

  | List | Things | Shapes | Boxes | Posts |
  | --- | --- | --- | --- | --- |
  | cars | 306 | 23 | 402 | 1 |
  | moorings | 172 | 12 | 551 | 12 |
  | boatfloat | 56 | 8 | 733 | 0 |
  | vessels | 18 | 18 | 557 | 55 |
  | arms | 142 | 9 | 9 | 0 |

- The grids and `collision.json` are restored. None of `public/geo/collision*` is committed.

Without the bake, the game still gathers the lists from the scene at load (`gatherScenery`). That costs shape
reading at load (not timed); the bake saves it.

## What is left

- **Ship buoys.** They need a per-buoy list from `ShipBuoysView`.
- **Draw cost.** Not measured with `tools/budget.cjs`: the performance preset now draws every parked car (one
  instanced mesh, so more triangles but no new draw calls). The `budget` e2e suite caps triangles. Read
  docs/perf/budget-after.md and run `node tools/budget.cjs <url> out.json performance s05_town_roofs_oblique` before
  merging.
- **Boom.** A yacht's boom is a box from the hull's bottom to the boom (0.3 m wide), so under the boom there is a
  wall where the drawing has air. The coachroof either side is right. A hanging-box rule in `solidShapes.ts` would
  fix it.
- **File 6.** Its ferry gate and boom have no solids (see the audit).

## For the owner to decide

1. **Sight.** Cars and hulls now hide the gull from guards. Every acceptance flight still passes. Say if that makes
   any file too easy.
2. **Moving traffic and people** stay non-solid: cars on the road, walkers, ferries under way. Making them solid
   would mean moving solids every step, and a gull knocked about by a passing car.
3. **Swinging moorings** now lie one way for a whole file, and the drawing follows. Only boats beyond the play area
   swing.
4. **The performance preset** now parks every car the balanced one does. The alternative was to keep fewer cars
   drawn there and have invisible solid cars, which is worse.
5. **File 2's banner arms** catch a drop that falls on one, as a roof does. The Wing's box test was moved 4 m east to
   keep clear of them. If drops should pass the arms, that is one tag in `raycast`.
