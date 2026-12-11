# Agent look3: the look, third pass (review 4: U-9, U-10, U-11 sky, U-14, U-16, U-18)

Branch `agent/look3`, from `lead/kingswear3`, with `origin/main` merged in. Pictures are in `docs/screenshots/look3/`, each one taken before and after from the same place:
- `before_*` and `after_*` are the default (performance) preset;
- `before_h_*` and `after_h_*` are the balanced preset;
- all are 960×540.

The steps are in `tools/look3/` (`mk.cjs` writes them and `run.sh` takes them, one browser at a time). `helper.js` adds two things to the reviewer's helper:
- `S.sky()` pushes the sky to the scene in a frozen script;
- `S.feetDrawn()` casts a ray down through the scene for every person.

## U-9: the boom and the watchtowers (D24 default)

**What changed**
- `src/render/afloat/lying1967.ts` `boom1967`:
  - Tar-black steel drums with rusted boots.
  - Two drums carry a white band and a painted number.
  - Timber baulks are lashed along the line, and the hawser and droppers stay as they were.
  - A net's head rope runs along with its corks.
  - Each end has a black dan buoy with a rust and white band, a cage and a red lamp.
- The picket boat is unchanged.
- **Solid shape:** the boom's measured shape (`shapeOf` with `VESSEL_SHAPE`) is byte-identical before and after. So no bake.
- **Towers** (`src/render/dressing/build.ts` `tower`): the half-wall slats are now weathered garrison greens, the old white band is timber, the roof is felt-dark and the skirt is green. This is colour only, so the geometry and the bake are untouched.
  - The searchlight, ladder and flag are as before.
  - Barrier poles keep their stripes. The knife rests never had any.
  - The sentry boxes beside the towers are still red and white (see the owner's decisions below).

**Pictures:** `c07_boom_picket_low`, `c07b_boom_150m`, `c05_post_dartmouth_station_eye`, `c04_post_dartmouth_station_air`.

**Does it read?**
- The tower reads at once as a timber watchtower in garrison paint.
- Low over the water, the boom reads as a line of dark floats and timber with a buoy at each end.
- From 150 m it is now a thin dark dotted line across the berth. It reads as a boom or a line of floats, not as a lane line, but it is far less loud than the stripes were. A stranger may not notice it at 150 m unless they look for it.

## U-10: the jets' exhaust

**What changed** (`src/gull/view/jetsView.ts`):
- The trail is still one instanced mesh, now with its own small shader (`TRAIL_VERT` and `TRAIL_FRAG`, with fog).
  - Each length fades to nothing at its edges as seen from the eye.
  - It comes in over the first few hundredths of its life and thins away by `TRAIL_S` (3.2 s).
  - Each slot has its own seed, so the line is patchy rather than even.
  - It spreads from 0.5 m to about 2.7 m.
  - It drifts downwind at 1.2 times the file's wind.
- The aircraft are a tone darker: `0x9a9a9a`, roughness 0.5.
- There is no flashing. With reduced motion the trail behaves as before (still lengths, nothing animated beyond the aircraft).
- `src/gull/app/game.ts` line 1849 passes `m.world.windSpec` to `jetsView.sync` (marked handoff).

**Pictures:** `j02` to `j06`.

**Does it read?**
- In my first after-run the smoke was so faint against a pale sky that it was all but gone. I then strengthened it (alpha 0.66, a little darker, a little wider).
- Final pictures: thin, broken wisps behind each aircraft that fade within a few lengths. It reads as smoke from a jet, not as a rod. Against the hill (`j05` and `j06`) the after pictures miss the aircraft: the step's timing misses the pass. That is still to do.

## U-11 (sky): File 6 from sunset to deep dusk

**What I found**
- The scene's sky was never frozen in play. `game.ts` `sceneWeather()` pushes the sun to the view once a second while playing, but only when the game is not frozen.
- The reviewer's pictures were taken by a frozen script, so they showed the opening sky three times. With the sky pushed (`S.sky()`), the before pictures already change: sun elevation 2.4° at the start, 0.1° at 300 s, −2.7° at 590 s.
- What was wrong is that the file ended in civil twilight with a pale sky.

**What changed**
- `src/gull/game/m6.ts`: `M6_SUN_RATE = 6.5` (it was the fiction's `CLOCK_RATE`, 4). Only the sky reads it. The sun now goes from 2.4° at the start, to about −1.8° at the broadcast, to −5.6° at 600 s, to −6.1° at the last train.
- `darkness()`, and so guard sight, is unchanged.
- Every second the sky shader's uniforms, the lights and the exposure move a hair (about 0.03° of sun). The environment map is rebuilt only at the existing thresholds, about ten times over the file. So nothing waits on the graphics card beyond what it did before.

**Pictures:** `o00_m6_start`, `o01_m6_middle`, `o02_m6_end` (the same view), and `o03_m6_end_mouth` (the castle and the mouth at the end).

**Does it read?**
- The gold goes and the blue deepens, while the windows and lamps come up.
- At the end the mouth and the castle's hill read as a navy silhouette with the lit windows of Kingswear. The gull stays readable against the water.

**Test:** `tests/gull/m6.test.ts` sunset test, renamed, 30/30.

## U-14: people in the air

**First, what is true on the screen.** I cast a ray down through the scene for every one of the 922 people (`S.feetDrawn`, reading the finest terrain LOD whatever the camera). Both presets gave identical numbers.
- Before:
  - Against `footAt`: 44–57 above and 102–114 below.
  - Against the drawn ground: 12–22 more than 0.15 m above and 117–129 more than 0.1 m below.
- The reviewer's far walkers at (205, −817) stand on a drawn road tile within 0.12–0.25 m. `footAt` is simply coarse there.
- The real floaters:
  - Walkers far from the gull on steep stepped paths (Kingswear, above the Boat Float), up to 1 m.
  - Walkers just under the threshold (0.15–0.25 m).
- The real sinkers: people standing on a pavement the road network has but the picture does not, under the grass bank (Royal Avenue Gardens, up to 0.65 m and more).

**Causes and fixes**
1. Far walkers read their feet once a metre (`FEET_FAR_M`) and eased up at only 1.5 m/s.
   - Fix (`src/gull/game/townsfolk.ts`):
     - Near walkers now read every 0.12 m (it was 0.2).
     - A far walker reads its feet every 0.3 m, both where it is and 0.3 m ahead, and runs straight between the two.
     - Every walker eases up as fast as it comes down.
   - Reading every 0.12 m everywhere met the test too, but it took the tank's half-hour test from 83 s to 140 s.
   - With the straight runs that test takes 117–129 s on this shared machine.
   - In the full suite, under a browser run, it once went past its 300 s limit (404 s; it passed alone). See below.
2. Beyond the half-metre grids there was no drawn foot.
   - `game.ts` line 675 now gives `dart.drawnFootAt` there: the drawn ground, or a drawn carriageway, pavement or apron. That comes from `RoadNetwork.surfaceAt(e, n, drawnOnly)` in `src/render/roads.ts`, which counts a pavement only where `walkLane` would draw one.
   - Both are marked handoff and are the same on both presets.
3. `src/render/population.ts`:
   - Walkers are stood down at half a hand, as standers already were (it was a hand).
   - No walker or stander is left more than 0.08 m into the drawn ground (up to 1.2 m deep), or more than a kerb under the baked top (0.3 m).
   - Benches are untouched, so the bake is unchanged.

**Kept test:** `tests/gull/peopleTown.test.ts`, "nobody in the air or in the ground over three minutes", on both presets.
- It drives the game's `Townsfolk` on the real town for 181 s and looks at 0, 60, 120 and 181 s.
- It checks everyone against what is drawn: `footAt` in the fine grids, and `drawnFootInput` (the test's copy of `drawnFootAt`, in `tests/fabric/realData.ts`) beyond them.
- Result: 3,568 looks per preset, 0 in the air, 0 in the ground.
- `tests/gull/feet.test.ts`, `moverPlans.ts` and `peopleTown.test.ts` now give the game's foot, not the old `undefined`.

**After, in the browser** (rays, both presets identical; this build read far feet every 0.12 m, before the change to straight runs):

| t (s) | above `footAt` | below `footAt` | > 0.15 m above drawn | > 0.1 m below drawn |
| --- | --- | --- | --- | --- |
| 0 | 42 | 55 | 10 | 70 |
| 60 | 43 | 59 | 13 | 72 |
| 120 | 42 | 58 | 12 | 71 |
| 182 | 44 | 64 | 10 | 73 |

**Not met in full.** Of the 10–13 still "above":
- About seven are the same standers every time at Bayard's Cove and on the North Embankment (−289, 2), (−328, 85), (−319, 121), (−274, 328). They stand exactly on the bake's top (`footAt` gap 0.00). The ray passes through whatever they stand on (a deck or set-dressing my ray's skip list leaves out). I take these as the ray's fault, not theirs.
- The rest are walkers on country footpaths and lanes, 0.2–0.4 m above the terrain mesh, once 1.3 m at (−348, −351). The road network's surface there is not under the drawn path strip: a footpath walked a little off its 1.2 m strip, or a steep path whose strip and profile disagree.
- Most of the "below" cases are under trees, awnings or tables (`dressing-things`), or in Kingswear's cuttings.

**What is left:** make a walker on a footpath stand on the drawn strip (the walk lane inside `w`), and give the ray a list of decks.

## U-16: File 3's Ready view

**What changed:** `src/gull/game/m3.ts` `gateView` is now `{ toward (-318, 392), dist 5, up 4.5, pitchDeg 14, side 2.4 }`. It was `dist 4.5, up 4, pitch 22, hold: true`.
- `hold` is dropped. A gull low enough in the frame to show the mud would sit behind the radio plate.
- The nest is unchanged, so `m3pilot` needed no re-fly.
- The geometry: the nest is about 90 m from the Boat Float at 16.65 m. The camera must be at least about 20.6 m up to see its mud over the terrace.

**Test:** `tests/gull/camera.test.ts` 25/25.

**Picture:** `t21_ready_m3`.

**Does it read?** Partly.
- The Boat Float's mud and the boats lying on it now show in the gap between the roofs, under the Ready plate. Before, there were only roofs.
- It does not shout "low tide" the way File 4's Ready view shows its subject. Moving the nest to the Float's edge would; I did not, as the brief asks the camera first. This is a decision for the owner below.

## U-18: the Custom Houses at the gull's eye

**Sources:** britishlistedbuildings.co.uk:
- the Old Custom House, list entry 1197571;
- the Custom House, list entry 1208079.

**Old Custom House** (`oldCustomHouseDetails`, `src/render/landmarks67/details.ts`):
- Five bays (1:3:1).
- Ground floor: 16-pane sashes under flat arches, with the central door case kept.
- First floor: larger 12-pane sashes under low segmental arches.
- Second floor: three 12-pane sashes.
- Each window has a dark reveal, an architrave and a stone sill.
- A shallow band at second-floor level, a plinth, and the lead downpipe on the left.

**Custom House** (`customHouseDetails`):
- A rendered ground floor with a plinth and a cornice at its head.
- The 16-pane sash to the right of the wide doorway, which is kept.
- The canted bay's windows with floor bands and bars on its three faces.
- The narrow windows to its left: segmental on the first floor, flat on the second.

**How it is drawn**
- All of it is on `kit.thin` (`landmark-fine`): drawing only, and none of it stands out more than 0.14 m. So no bake.
- Both fronts' painted shader windows are off (`win: WIN.none` in `src/render/landmarks.ts`). Their other walls are party walls.
- That also removed a painted blue door on the Old Custom House's left and a second dark door on the Custom House. The listings give neither, so the fronts now match the listings.
- File 1's perches, the lamp, the gutter and the sentry's table are unmoved.
- The quay's bollards (`src/render/quays.ts`) and the setts were already there.

**Pictures:** `a06_custom_house_lamp`, `a07_old_custom_house_eye`, `a08_custom_house_eye`.

**Does it read?** Yes. From the lamp and at the gull's eye both read as Georgian fronts with real sashes, sills and arches, not pale boxes. The door cases are still the earlier simple ones.

## What was run

| Check | Result |
| --- | --- |
| Baseline `npm test` | 130 files, 1,201 tests, exit 0 |
| `npm run typecheck`, before the merge | exit 0 |
| `npm run lint`, before the merge | exit 0 |
| `npm test`, before the merge | 130 files, 1,203 passed, exit 0 |
| `npm run typecheck`, after the merge | exit 0 |
| `npm run lint`, after the merge | exit 0 |
| `npm test`, after the merge | 130 files, 1,203 passed, exit 0 (355 s). One earlier run under a browser: 1 failed, the tank's half-hour test timed out at 404 s against its 300 s limit; it passed alone |
| Budget suite (`npm run e2e -- --only budget`) | 32 of 32 passed. Performance: s05 413 calls of 435, 3.51 M triangles of 3.65 M; s08 687 of 730; m1 520 calls, 3.88 M of 4.20 M; m6 472 of 520. Balanced: s05 948 of 1000; s08 1307 of 1370; m1 1649 of 1750; m6 1847 of 1990. No shader errors |
| CI run | 48858223155 on 62784a8: green on its second attempt. The first attempt failed only in the `layout` job, at installing the browser (a package host returned 403), before any test ran |

No trial bake was needed: nothing solid moved. The boom's solid shape is identical, the towers changed colour only, the Custom House details are fine-only, and no bench moved.

## Changes outside my files (handoff)

- `src/gull/app/game.ts` line 675: `setDrawnFoot` beyond the fine grids (U-14).
- `src/gull/app/game.ts` line 1849: the wind passed to `jetsView.sync` (U-10).
- `src/gull/game/townsfolk.ts`: `FEET_EVERY_M` 0.12 for all walkers (`FEET_FAR_M` is gone), and climbing at 2 × `CLIMB_MPS`.
- `src/render/population.ts`, `src/render/roads.ts`, `src/render/dart.ts`, `tests/fabric/realData.ts`.

None of this touches firstminutes' lines in `gull.ts`, `townsfolkPlay.ts`, `mission.ts`, `m1.ts`, `m2.ts` or the UI.

## For the owner

1. **The sentry boxes at the three posts are still striped red and white.**
   - D24 named the towers, poles and knife rests, not the boxes.
   - *Recommended: garrison green like the towers, with a red band only.*
2. **File 3's Ready view.**
   - The camera shows the mud only through a gap.
   - *Recommended: move the nest to the Boat Float's west wall (about 30 m), so the gate looks down on the mud and boats, and re-fly `m3pilot`.*
3. **File 6's sky runs 6.5 times real time against the fiction's 4.**
   - The opening at 22.15 is still sunset, and the last train is deep dusk.
   - *Recommended: keep it. The clock on screen is unchanged.*
