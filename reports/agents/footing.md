# Agent footing: what the gull stands on and runs into

Branch `agent/footing`, from `origin/main` at 58b8a22 (main has moved on since: merge with care, see the end).

## The owner's three faults (9 December)

1. On the edge of a roof the gull seems to float in mid-air.
2. The gull should be able to walk on the ground.
3. The gull flies through solid things, such as lamp posts.

## What a player now finds

- **On a roof the feet are on the slates.** A gull that lands on an eave or a ridge stands on the drawn surface. Across
  37 landings on 20 buildings, the median gap is 0.00 m, against 0.16 m before. If it walks out over an eave, it falls
  off the edge. It no longer stands a metre out in the air beyond the gutter.
- **Coming down to the street works in the default (steady) flight.** Look down, then just below level near the
  ground, and the gull touches down. It then runs out the last of its speed on its feet. Before, it skimmed along the
  street 0.5 m up, nine times in 12 s on the South Embankment, and never landed. The keyboard works too: the arrow
  keys tip the view, and {land} held brings it down.
- **The first time it is on its feet, Mother's coach says how to walk:** "On foot. Hold {forward} to walk where you
  look." In the picture this shows as "Hold W".
- **Walking works.** It goes up a 0.15 m kerb and a 0.18 m step, and takes off again with {flap}.
- **Lamp posts, poles, signs, bins and the club's flagstaff are solid, at their drawn thickness.** A gull flying into
  one is turned round it. It keeps 88% of its speed, with a feather and a sound. It is not stopped dead and does not
  tumble. A gull passing 0.3 m to the side is untouched, and a street lined with lamps can be flown down at lamp
  height.
- **The ambient gulls on the wing lift over roofs and posts** instead of flying through them.

Pictures, from the chase camera at 640 × 360 on both presets, are in `docs/screenshots/footing/`: `eave-`,
`ground-` and `post-`, each `-before-` and `-after-`, each `-balanced` and `-performance`. They are posed with the
player's inputs from the page (`.footing/pics.cjs` on the branch's scratch, not committed). What each pair shows:

- **eave:** before, the gull stands out over the quay beyond the Custom House gutter. After, it is on the slates.
- **ground:** before, it is still skimming 12 s after starting down. After, it is on its feet on the South
  Embankment, with the coach line showing.
- **post:** before, it has flown through the North Embankment lamp at (−252.5, 530), closest 0.08 m. After, it has
  been knocked aside beside the lamp, closest 0.41 m, which is the post's radius plus the gull's.

## Before and after

### Roofs: 20 buildings, an eave and a ridge each

The gull lands with the landing key and the view on the spot. It then walks out on tiptoe until it falls. The
browser probe casts rays straight down at the drawn fixed scenery (the bake's leave-outs left out) under each stance.
Both columns below were probed on the same drawing. "After" means the code and bake of this branch. The full table is
at the end of this note; its summary:

| | Before | After |
| --- | --- | --- |
| Feet over the drawn roof on landing: median | 0.16 m | 0.00 m |
| Feet over the drawn roof on landing: within 0.08 m | 14 of 36 | 29 of 37 |
| Feet over the drawn roof on landing: within 0.15 m | 18 of 36 | 31 of 37 |
| Drawn surface under the centre on landing: median | 0.23 m | 0.00 m |
| Drawn surface under the centre on landing: worst | 9.66 m | 6.19 m (a tree crown) |
| Centre past the drawn edge at the last standing step: median | 0.69 m | −0.04 m (inside) |

Notable sites:

| Site | Before | After |
| --- | --- | --- |
| Custom House eave | 0.47 m, 9.7 m of air under the centre | −0.02 m and 0.01 m |
| Kingswear station eave | 0.83 m | 0.00 m |
| The 363/390 eave | 1.21 m | −0.02 m |
| Higher Ferry inn ridge | 2.94 m | 0.00 m |
| College eave | 1.32 m | 0.00 m |
| Castle eave | 1.55 m | 0.00 m |

These areas had only the 2 m harbour grid before. Now they have their own 0.5 m grids.

**Still off:**

| Site | Feet over the drawn roof | Why |
| --- | --- | --- |
| Butterwalk eave and ridge | 0.68 / 0.51 m | The gull stands on something in the bake that the probe's rays do not hit (a face drawn single-sided seen from above, or a part named for the bake only). Not yet traced. |
| College ridge | 0.88 m | Not yet traced |
| Castle ridge | 0.65 m | Not yet traced |
| Kingswear house ridge | 6.2 m | A tree crown: the bake takes crowns as solid, the probe leaves woodland out |
| Custom House eave, last step before the fall | 2.24 m | The same: something in the bake that the probe does not hit |

### Coming down to the ground and walking

The trials are on the real town, with unit runs and the player's inputs (scratch scripts in `.footing/`, not committed: `walk.ts`, `come.ts`, `emb.ts`).

- **Before.** In eight trials (view 0.2 to 0.7 rad down, both flight styles) a gull looking down at the Embankment's
  quay never landed on the first touch. It skimmed, hopped or tumbled first and settled 2 to 6 s later. In the
  browser's free flight it skimmed nine times in 12 s without landing.
- **After.** In steady flight with the view at 0.2 rad down near the ground it touched down at once, with no skim
  and no tumble. It did so on the stand-in street and on the South Embankment in the browser (frame 267, then
  walking).
  - With the view at 0.1 rad down (inside steady flight's level margin) it holds its height, as designed.
  - Natural flight lands the same way.
  - Walking, then and now, covers 24 m in 10 s on a flat quay.

### Solid things

The census counts the 100 pieces of drawn street furniture on the balanced preset. "Before" counts the pieces that
stop a sphere probed 0.45 m from them. "After" counts the pieces that have a post within 0.6 m, or, for those still
in the grid, that stop a sphere probed 0.35 m from them. A post thinner than 0.05 m does not reach a sphere 0.35 m
away, so it is counted by its post.

| Kind | Before: solid / drawn | After |
| --- | --- | --- |
| Column (lamp) | 10 / 16, as 1 × 0.5 m boxes 10.5 m high | 16 / 16, posts r 0.11 m, lantern r 0.32 m |
| Pole | 13 / 43 | 43 / 43, posts r 0.115 m |
| Bin | 3 / 15 | 15 / 15 |
| Sign (new) | 0 / 2 | 2 / 2 |
| Sign (old) | 3 / 3 | 3 / 3 |
| Fingerpost | 0 / 2 | 2 / 2 |
| Bus stop | 0 / 1 | 1 / 1 |
| Lamps (float, Bayard), lamp box, belisha | 6 / 6 | 6 / 6, as posts |
| Phone kiosk, pillar box, placard | 10 / 12 | 11 / 12, still in the grid (finer now) |
| All street furniture | 45 / 100 | 99 / 100 |

- **Also posts:** the College's flagpoles and the Royal Dart Yacht Club's flagstaff. That makes 142 uprights in all,
  some pieces having two (a shaft and a lantern).
- **Not solid, unchanged:**
  - 292 parked cars (`SKIP`: their number depends on the preset).
  - 168 moored boats and the vessels lying still.
  - The mission-only masts.
  - Fingerpost arms and pole crossarms.
- **Trees:** 13,496 trees were already solid as crown columns, and still are.

### Load and size

| | Before | After |
| --- | --- | --- |
| Collision files | 1,147 kB | 2,044 kB (+897 kB) |
| Time to the title screen, median of 3 (`measure-load`) | 26.2 s | 29.4 s |
| Collision ready, median of 3 | 15.9 s | 18.7 s |

The after files break down as:

| Grid | Heights | Cover and drop |
| --- | --- | --- |
| Town | 473 kB | 259 kB |
| Harbour | 651 kB | 187 kB |
| Kingswear | 156 kB | 62 kB |
| North | 103 kB | 47 kB |
| College | 46 kB | 21 kB |
| Castle | 28 kB | 11 kB |

The load times come from this shared machine, with other agents running. Run 3 of the "before" set took 20.7 s, so
the spread is wide. The extra 2.8 s to collision is the grids being fetched and unpacked.

## The cause of each fault

1. **Floating on edges.**
   - The gull is a 0.3 m sphere, and the world held it up on anything under any part of it. The old
     `supportUnder` read five points (the centre, and four at 0.18 m). `collideSphere` took any cell within the
     disc as floor.
   - The bake kept the highest of 2 × 2 samples per cell, which made every eave 0.25 to 0.5 m wider than drawn.
   - So the bird stood with its centre up to a metre out past the gutter, on a roof that was not under its feet.
   - Where only the 2 m harbour grid covered a building (Kingswear, the College, the castle, the north embankment),
     it stood on a cell top up to 1.5 m above the slates.
2. **No landing on the ground.**
   - Steady flight cruises at 11.5 m/s, but a touchdown counted as a landing only at 11 m/s or less
     (`LAND_SPEED`). A gull let down from cruise skimmed off.
   - The lamp columns that were baked were 1 × 0.5 m boxes 10.5 m high, a hazard on every quay.
3. **Flying through posts.**
   - A post 0.22 m thick is narrower than a 0.5 m cell's 2 × 2 samples. The bake caught it or missed it by where it
     stood: 45 of 100 pieces were caught, as fat boxes, and the rest were absent.
   - The College's dressing (its flagpoles) is drawing only to the bake, so those poles were absent too.

## What changed

**The bake** (`src/gull/view/heightCapture.ts`, `tools/bake-collision.ts`, `src/gull/app/game.ts` `CAPTURE_AREAS`):

- Every grid now reads 4 × 4 samples a cell.
- New 0.5 m grids: north (Sandquay), College, Kingswear and castle.
- Each cell keeps a `cover` plane and a `drop` plane:

  | Cover | Meaning |
  | --- | --- |
  | 0 | Flat |
  | All 16 bits set | Sloping |
  | Some bits set | Two levels split by more than 0.3 m: the bits are the samples at the top, and `drop` is how far below the rest lie |

  Both are stored raw little-endian Int16, gzipped, beside each grid (`collision-<name>-cover.i16z`, `-drop.i16z`;
  `DETAIL_PACKING` in `collisionData.ts`).
- The street furniture with post specs, the College's poles and the club's flagstaff are taken out of the grid and
  written to the manifest as posts `[e, n, foot, top, r]`, from the scenery's own plans (`gatherPosts`,
  `FURNITURE_POSTS`).
- The bake reproduces from `npm run build && npm run bake:collision`.

**The world** (`src/gull/game/world.ts`):

- `footAt(e, n)` is the surface under the feet. It reads the sample for two-level cells, and rebuilds the slope from
  the neighbouring cells for sloping ones (ridges, valleys, pitches).
- `drawnTop(e, n)` is the drawn top to the sample, for sight lines and the camera tests.
- `standOn(e, n, h)` puts a perch set at a cell's top onto the drawn surface. If the slates are a little below, it
  moves down onto them; if they are beside, it moves a few centimetres in.
- `collideSphere` stands the sphere only on what is under its centre. A step up within reach (a kerb, the slates
  uphill) still lifts it.
- `supportUnder` reads the centre only. `floorNormal`, `raycast` and `surfaceAt` follow suit.
- Posts live in a 4 m spatial hash (`addPosts`, `postsNear`). A post is a floor only from above, and otherwise
  pushes the sphere out radially (`Contact.post`).
- Posts of radius 0.1 m or more (`POST_SIGHT_R`, a head's width) block a guard's sight.

**The gull** (`src/gull/game/gull.ts`):

- Steady flight touches down at up to 16 m/s if the touch is gentle (into the surface at no more than 5 m/s) and it
  is not diving, and runs out the rest on its feet at 3.2 m/s. The natural style is unchanged.
- A post knock turns the gull along the post's side, 30% outward, at 88% of its speed, with a 0.4 s gap between
  knocks.
- Just after landing, with no input, it steps back from a drop within 0.12 m of its feet (`edgeAway`).

**Elsewhere:**

- `ambient.ts`: birds on the wing look up to 15 m ahead and lift over `World.surfaceAt` with 1.2 m to spare.
- `coach.ts`: the 'onfoot' reminder.
- Handoffs, each marked in the code:

  | File | Change |
  | --- | --- |
  | `mission.ts` | `addPerch` uses `standOn`; the flock is given the clearance |
  | `free.ts` | Survey spots stand on what is drawn (the highest `footAt` within 0.25 m, then `standOn`) |
  | `m5.ts` | Gate camera 2 m back (was 3) |
  | `src/render/dart.ts` | `streetLife` getter |
  | `src/render/population.ts` | `furnitureStanding()` |
  | `src/render/dressing/plan.ts` | `POLES` exported |

## Moved flights, perches and tests

| What moved | Why |
| --- | --- |
| The m1 Custom House gutter perch, down 0.16 m onto the slates | Its spot was 0.16 m above the drawn pitch. The unseen route's drop to the table now takes 1.6 s, against 2.7 s before. |
| Survey spots: the bandstand, the Butterwalk and Bayard's Cove Fort | They were set at a cell's top. At the bandstand that is now the finial (10.0 m, against a lead roof at 9.4). At the Butterwalk it was a chimney stack's cell edge. At the fort the spot lies on the parapet's diagonal edge. Each now stands on what is drawn. |
| The m5 gate camera, 2 m behind (was 3), side −1.2, up 0.8 | The 0.5 m north grid draws the taller house south-west of the inn where it is, and 3 m back put the camera inside it. |
| `camera.test.ts`, `cameraFrame.ts`: sight and "buried" now read `drawnTop` | `cellTop` with 16 samples is the cell's highest corner, which blocked looks past an eave inside the eave's own cell. The chase-camera probes still read `cellTop`, as the game does. |
| `m3.test.ts`: the sardine lid is laid on `footAt`, not on the cell's top | On a sloping roof the cell's top is above the slates, and the lid slid. |
| `weather.test.ts`, "the gale … does not carry a gull off the map" | **Still fails**: 31.3 m past the edge, against a limit of 30. The 150 s flight downwind diverges from about 24 s in on the new bake. It then runs down the stand-in town's eastern edge at e 600, where the tests' world has no terrain beyond the grids (−50 m), and floats out to n 1381. The same code on the old bake passes (worst 4.8 m). I have not re-tuned it. The owner or the weather agent should decide whether the test world needs terrain beyond the grids. |

The `flightstyle.test.ts` figures are untouched and pass.

## Tests

`tests/gull/footing.test.ts` has 11 tests, all with the player's inputs only:

1. A post stops a gull flown straight at it, with a glancing knock that keeps more than 6 m/s and no tumble, in both
   styles.
2. A gull passing 0.3 m to the side is untouched, in both styles.
3. A street lined with lamps (posts and lanterns) can be flown at lamp height.
4. A post holds a gull on its top; a sign's post does not hide a man, and a pillar box does.
5. Landing on the Custom House eave leaves the feet within 0.08 m in both styles, and walking out over it falls.
6. Landing on the ridge leaves the feet within 0.08 m.
7. Steady style, view only (a mouse or a trackpad): down to the street with no tumble, 20 m walked up a kerb and a
   step, and off again.
8. The same in natural style.
9. The keyboard alone (arrow keys and {land}): down, then 20 m.
10. A walk off a 3 m ledge falls, and the centre is never past the edge while the gull stands.
11. An ambient gull circling where a 14 m house stands keeps above its roof.

The full suite is in the next section.

## Verification

Each command below was run to a log and judged by its exit code.

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed (exit 0) |
| `npm run lint` | Passed (exit 0) |
| `npm test` | 920 of 921 pass across 96 files; the gale test fails, as described above |
| `npm run build` | Passed (exit 0) |
| `npm run e2e -- --only budget` | Passed: 32 of 32 |
| `npm run e2e -- --only layout` | Passed: 37 of 37 |

`npm run bake:diff -- 58b8a22` changes cells everywhere, as expected when the sampling changes:

- 168,728 cells of 0.5 m in the town, in 633 squares of 20 m.
- 393,243 cells of 2 m in the harbour grid, mostly up by 0.07 to 0.18 m (sixteen samples find more of a cell's
  highest point than four did).
- The four new grids have no earlier frame to compare with.

`measure-load` and the pictures were taken as above. There is one more picture, `ground-after-balanced-1280.png`, at
1280 × 720: the gull walking on the South Embankment, clear of the coach plate.

## What is left

- **Parked cars and the vessels lying still are not solid.** The cars are left out because how many are drawn
  depends on the preset. The fix is to make the parked-car plan independent of the preset, then bake it or add the
  cars as boxes. Not done.
- **Not yet traced:** the Butterwalk's 0.5 to 0.7 m, and the College and castle ridges.
- **Fingerpost arms, pole crossarms and the mission masts** (File 2's) are not solid.
- **The ground picture at 640 × 360:** the coach plate covers the bird at the foot of the screen. At 1280 × 720 and
  above the plate is half the share of the screen. Worth checking with the HUD agent.
- **The gale test** (above).

## Merging

Main has moved on since 58b8a22 (now b04725f) and has rebaked its grids. `git merge-tree` shows:

- The code merges cleanly, including `heightCapture.ts`, `dart.ts`, `dressing/plan.ts` and `population.ts`.
- The grids conflict: `collision-harbour.i16z`, `collision-town.i16z` and `collision.json`.

To resolve: take either side's grids, then `npm run build && npm run bake:collision && npm run build`. Then run
`npm test`, because the wind reads the roofs and the scripted flights may shift again. Re-check the 'Moved flights'
list above.

## For the owner to decide

- **Load time.** The finer bake adds 0.9 MB and about 3 s to the load on this machine. The 2 m-only areas could go
  back to 2 m cells if that is too dear, at the cost of floating on Kingswear and the College roofs.
- **Steady touchdown.** Is landing straight from cruise, at up to 16 m/s with a short run-out, the feel you want?
  The alternative is to keep the brake as the only way down.
- **Sight past lamp columns.** A column (0.22 m thick) now blocks a guard's sight; a sign post does not. The
  threshold is a head's width.

## Appendix: every roof site

In metres. A negative "centre past the edge" means the centre was inside the drawn roof. "Stopped" means it did
not walk off in 6 s: a wall, a gable, or a ridge running across the way. A dash means it did not land there.

| Site | Kind | Feet over drawn roof, before (m) | after | Under the centre, before | after | Centre past the drawn edge, before (m) | after | Walking out, before | after |
|---|---|---|---|---|---|---|---|---|---|
| custom-house | eave | 0.47 | -0.02 | 9.66 | 0.01 | 1.00 | 0.30 | fell off | fell off |
| custom-house | ridge | 0.26 | -0.03 | 0.29 | 0.00 | 1.00 | -0.04 | fell off | fell off |
| station | eave | 0.20 | 0.06 | 0.23 | 0.09 | 0.82 | 0.08 | fell off | fell off |
| station | ridge | – | – | – | – | – | – | not landed | not landed |
| royal-castle | eave | 0.00 | 0.00 | 0.00 | 0.00 | 0.40 | 0.32 | fell off | fell off |
| royal-castle | ridge | 0.00 | 0.00 | 0.00 | 0.00 | -0.72 | -0.84 | stopped | stopped |
| butterwalk | eave | 0.49 | 0.68 | 0.56 | 0.75 | 0.90 | 1.00 | fell off | fell off |
| butterwalk | ridge | 0.42 | 0.51 | 0.49 | 0.59 | 0.90 | 1.00 | fell off | fell off |
| market | eave | 0.19 | -0.03 | 0.22 | 0.01 | 0.36 | -0.04 | fell off | fell off |
| market | ridge | 0.00 | 0.16 | 0.00 | 0.19 | 0.46 | 0.02 | fell off | fell off |
| perched-396-346 | eave | 0.09 | -0.02 | 0.11 | -0.00 | 0.56 | -0.08 | fell off | fell off |
| perched-396-346 | ridge | 0.14 | -0.01 | 0.15 | 0.00 | -0.30 | -0.06 | stopped | stopped |
| perched-330-298 | eave | 0.00 | 0.00 | 5.90 | 0.00 | 0.70 | -0.04 | fell off | fell off |
| perched-330-298 | ridge | 0.00 | 0.00 | 0.00 | 0.00 | 0.68 | -0.06 | fell off | fell off |
| perched-302-187 | eave | 0.00 | 0.00 | 0.00 | 0.00 | -1.00 | -1.00 | stopped | stopped |
| perched-302-187 | ridge | 0.13 | -0.00 | 0.15 | -0.00 | 0.56 | -1.00 | fell off | stopped |
| perched-363-390 | eave | 1.21 | -0.02 | 1.23 | 0.00 | 0.64 | -0.96 | fell off | stopped |
| perched-363-390 | ridge | 0.09 | -0.02 | 0.11 | 0.01 | -0.98 | -1.00 | stopped | stopped |
| perched-277-372 | eave | – | 0.00 | – | 0.00 | – | 0.02 | not landed | fell off |
| perched-277-372 | ridge | 0.00 | -0.01 | 0.00 | -0.01 | 0.70 | -1.00 | fell off | fell off |
| house-430-300 | eave | 0.03 | -0.01 | 0.04 | 0.00 | 0.54 | 0.00 | fell off | fell off |
| house-430-300 | ridge | 0.03 | -0.01 | 0.04 | 0.00 | -0.44 | -0.60 | stopped | stopped |
| house-350-230 | eave | 0.00 | -0.08 | 0.00 | -0.05 | -1.00 | 0.04 | stopped | fell off |
| house-350-230 | ridge | 0.08 | -0.10 | 0.12 | -0.07 | 0.82 | 0.06 | fell off | fell off |
| kingswear-station | eave | 0.83 | -0.00 | 0.85 | 0.00 | 1.00 | -1.00 | fell off | stopped |
| kingswear-station | ridge | 0.26 | -0.06 | 0.28 | -0.04 | 0.82 | 0.02 | fell off | fell off |
| royal-dart | eave | 0.26 | -0.00 | 0.27 | 0.03 | 0.78 | 0.20 | fell off | fell off |
| royal-dart | ridge | 0.28 | 0.00 | 0.29 | 0.00 | 0.74 | 0.00 | fell off | fell off |
| kingswear-house | ridge | 6.48 | 6.17 | 6.51 | 6.19 | 1.00 | 1.00 | fell off | fell off |
| sandquay | eave | 0.00 | 0.00 | 7.25 | 0.00 | 0.66 | 0.04 | fell off | fell off |
| sandquay | ridge | 0.00 | 0.00 | 0.00 | 0.00 | 0.22 | 0.02 | fell off | fell off |
| higher-ferry | eave | 0.22 | 0.00 | 0.24 | 0.00 | 0.18 | -1.00 | fell off | stopped |
| higher-ferry | ridge | 2.94 | 0.00 | 2.95 | 0.00 | 0.94 | -1.00 | fell off | stopped |
| college | eave | 1.32 | 0.00 | 1.32 | 0.00 | 0.86 | -1.00 | fell off | stopped |
| college | ridge | 8.00 | 0.88 | 8.00 | 1.09 | 1.00 | 0.74 | fell off | fell off |
| castle | eave | 1.55 | 0.00 | 1.55 | 0.00 | 1.00 | -1.00 | fell off | stopped |
| castle | ridge | 1.55 | 0.65 | 1.55 | 0.65 | 1.00 | 0.42 | fell off | fell off |
| goods-yard | ridge | 0.01 | -0.00 | 0.01 | -0.00 | -1.00 | -1.00 | stopped | stopped |
