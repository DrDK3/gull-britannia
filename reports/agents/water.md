# Agent water: the River Dart seen from the air

Branch `agent/water`, from ca97db2. Builds on agent light's water changes (`reports/agents/light.md`): its warped ripples,
calm water by the quays, Fresnel rise, wet line and period grade are all kept.

## Design note

From 20 to 60 m up on a breezy June day a mile-wide tidal river is not a texture. What the eye reads, roughly in order
of scale:

- **The far river is a mirror of what stands round it.** Under wooded banks the water is dark green a long way out (the
  ripples smear the reflection of the hills down towards the viewer); in the middle it carries the pale sky. That,
  more than any ripple, is what makes the Dart look like the Dart in photographs.
- **The wind's own structure.** Gust patches a hundred metres and more across, drawn out downwind and running with it:
  rougher, darker. Calmer water in the lee of the banks and the town.
- **Slicks.** Long, meandering smooth lanes along the tide lines, bright because they mirror the sky.
- **Things in the stream.** Wakes behind boats under way (white close to, then a long smooth lane, and the Kelvin arms);
  a little broken V behind each moored boat when the tide runs.
- **Light.** A glitter path towards a low sun; at dusk and night the waterfront's windows drawn out into long, wavering
  streaks.
- **The edge.** A thin broken line of foam and scum at quays and beaches, darker water just off them, and the bed
  (mud, sand, weed) through shallow water.
- Fine ripples are only visible close to; further off they should become roughness, never rows.

## What a player now sees

**Every preset (Performance included)**

- **No more rows.** The ripple and chop trains now fade as the pixel's whole footprint grows, not only along each
  train, so the trains running across the line of sight no longer draw straight rows converging on the horizon. What
  they lose becomes roughness. The chop's eight trains also wax and wane from place to place (normals only; the
  displacement and `heightAt` are unchanged), so a strong breeze no longer lies in even rows across the river.
- **Gust patches** (100–250 m, drawn out downwind, drifting with the wind) rougher and darker; **slick lanes** along the
  stream, drifting with it, bright and smooth, fewer as the wind gets up and none in a gust.
- **The far shore in the water.** A per-direction skyline from the camera's place (`waterSkyline.ts`, 64 directions,
  rebuilt when the camera moves 15 m or every 30 frames) is compared with each reflected ray: below it the water mirrors
  wooded or built shore, hazed by its distance, darker at the foot, spread towards the viewer by the roughness and
  wavering with the ripples. No second render.
- **Night and dusk.** The built waterfront's lit windows draw thin, wavering streaks broken into glints (from the same
  skyline: distance to the shore, built or not). The river no longer glows teal at dusk and night: the light inside the
  water follows the sun's visibility and the dark; the sky it mirrors at the horizon now takes the haze's colour in the
  direction of view (golden towards the sunset, dark at night) instead of a fixed pale blue; white horses and foam are
  dimmed at night.
- **Glitter path.** The sun's glint is about three times stronger, so a low sun lays a real path down the water (File 4).
- **Wakes** behind the six vessels under way nearest the view: white wash astern, the Kelvin arms at 19.5°, a bow wave
  round the hull, and a long smooth lane that widens, meanders and fades over 50 m + 40 m per m/s.
- **Stream marks** behind the 16 moored boats nearest the view: a small broken V streaming downstream, longer and
  whiter as the stream runs harder, none at slack water.
- **The stream.** The game has no tidal stream (its conditions use `current: none`), so the water now draws one from the
  tide alone (`drawnStream`, drawing only): up the river on the flood, down on the ebb, up to 0.9 m/s at the fastest
  rise. Slicks, stream marks and the waves' advection follow it.
- **The edge.** A thin broken lapping line of foam at quays (the mask's outline) and at the tide line on shelving shores
  (the bed grid), and a darker margin for a few metres off the walls. **The bed** through shallow water is patchy mud,
  sand and weed, seen through up to about 2 m of water instead of 1.5.

**Balanced and Ultra only** (behind `WATER_HIGH`): a second, finer set of slick lanes, and the lee of the shore: the
water is calmer downwind of land (the mask read 50 and 160 m upwind: two texture reads). With planar reflections drawn
(only in calm air: see below), the mirror is now blurred by the roughness through mipmaps instead of fading out, and at
dusk and night drawn out vertically (three more reads) so lights become streaks.

**Reduced motion**: the large patterns (gust patches, slicks, lapping, streak wobble) drift at 0.3 of their pace.

**Mist (File 5)** still reads as mist (checked: `w09`).

## What each preset turns on (water)

| | Performance | Balanced | Ultra |
| --- | --- | --- | --- |
| `water` | low: sky gradient, 5 ripple trains | high: environment-map sky, 13 trains | high |
| `reflections` | off | low (1/3 resolution) | high (1/2) |
| New on all | rows gone, gusts, slicks, skyline mirror, lit-window streaks, wakes, stream marks, edge, bed, glitter, dusk/night colour | same | same |
| New, high only | | second slick set, lee of the shore, blurred mirror, night streaks in the mirror | same |

The planar reflection pass only runs when the wind leaves the water calm: `calm` in `Water.setWind` is 0 from about 7
m/s. Files 1, 2 (free "breeze" 7.2 m/s), 4 (8.7) and 6 (11.3) are above that, so on Balanced the reflection pass is
skipped there and the skyline mirror is what shows. File 3 (2.1 m/s) draws it.

## Numbers

Draw calls (main pass, `renderer.info`, 640×360, same views before and after; the water is still two meshes and no
pass was added):

| View | Performance before → after | Balanced before → after |
| --- | --- | --- |
| w01 mid-river | 689 → 690 | 1500 → 1500 |
| w06 lower ferry | 726 → 732 | 1598 → 1598 |
| w10 File 6 night | 487 → 483 | 1376 → 1376 |

Survey views 08, 09, 11 and 12 (`tools/waterperf.json`, 1280×720, frames drawn in a 20 s window, SwiftShader,
before and after served alternately from the same port, two rounds at Performance, one at Balanced):

| View | Calls before → after (Perf.) | Frames before (r1, r2) | Frames after (r1, r2) | Calls before → after (Bal.) | Frames before → after (Bal.) |
| --- | --- | --- | --- | --- | --- |
| 08 lower ferry | 720 → 720–721 | 7, 7 | 4, 6 | 1575 → 1574 | 3 → 5 |
| 09 higher ferry | 335 → 335–336 | 8, 11 | 8, 10 | 952 → 952 | 5 → 3 |
| 11 trots mid-river | 444–448 → 445 | 5, 7 | 7, 7 | 1150 → 1150 | 4 → 4 |
| 12 riverboat pontoon | 441–444 → 445 | 4, 7 | 6, 6 | 1202 → 1198 | 4 → 4 |
| total | | 56 | 54 | | 16 → 16 |

Draw calls are unchanged (well inside +3%). **The frame rate could not be measured cleanly**: a frame takes 2 to 6 s
here and the machine was shared, so a window holds 3 to 11 frames; the totals differ by 2 frames in 56 (4 %), inside
the spread between rounds of the same build (24 against 32). The new fragment work on Performance is about six value
noises and two short loops with early exits, for a few hundred instructions a pixel at most; time it on a real card.

Load to the title (`tools/measure-load.cjs`, 1280×720, alternately): before 10.58, 11.76, 11.01, 10.74 s (mean 11.02);
after 10.96, 11.75, 11.42, 10.06 s (mean 11.05). No measurable change (the water's fragment shader is a few kilobytes of GLSL longer).
Raw output: `docs/screenshots/1967/water/numbers.txt`.

Unit tests: 545 of 545 (56 files; four new, in `tests/gull/waterSkyline.test.ts`). Type check, lint and build pass. No
`program not valid` or shader errors in any run (five rounds of ten views at both presets). The branch's CI (run 47041510428 at 5ed5632)
passed: type check, lint, tests, build and every browser suite, which now fail on a shader that does not compile.

## Files

| File | Change |
| --- | --- |
| `src/render/water.ts` | `// Gull Britannia: (agent water)` everywhere. Shader: footprint fade for ripples and chop; chop varied per train; gusts, slicks, lee (high); wakes and stream marks (uniform lists); skyline mirror and lit-window streaks; blurred and streaked planar mirror (high); bed colours; edge foam and margin; dusk and night body, horizon and foam; glitter. Class: `setSkyline`, `setNight`, `setWakes`, `setTideMarks`, `setCurrent`, `setReducedMotion`; `uWindSpeed` from `setWind`; land colours from `setSky`; horizon mixed with the haze in `setFogColour`. Exports `N_WAKE`, `N_TIDE`, `SKYLINE_N`, `SKYLINE_TAN_MAX`, `SKYLINE_DIST_MAX`. |
| `src/render/reflection.ts` | `// Gull Britannia:` the reflection target is mipmapped (blur by roughness). Costs a mipmap build when the pass runs. |
| `src/render/dart.ts` | `// Gull Britannia: (agent water)` `vesselsNow` (the vessels drawn this frame) and `mooringSpots` (read only). |
| `src/gull/view/waterSkyline.ts` (new) | The skyline the water mirrors; `drawnStream(tideRate)`. |
| `src/gull/view/gullScene.ts` | Marked: `updateWaterMarks` (stream, skyline, wakes, stream marks, reduced motion), `setNight` beside the town's lights, `tideRate` in `GullSceneEnv`. |
| `src/gull/app/game.ts` | `// handoff: (water)` one line: `tideRate` passed to the view from the tide (drawing only). |
| `tests/gull/waterSkyline.test.ts` (new) | Skyline geometry, the land under the camera ignored, the built waterfront, the drawn stream. |
| `tools/watershots.json`, `tools/waterperf.json` | Ten river views (both presets via `?preset=`), each with uniforms read back; frame counts at survey views 08, 09, 11, 12. |

Nothing in `src/gull/game/` changed. `src/render/boatWater.ts` is not drawn in Gull Britannia (only SailSim's
`scene.ts` uses it).

## Still wrong, or not done

- **Nobody has seen this on a real graphics card.** Balanced here is SwiftShader. Most worth checking: the gust patches
  and slicks in motion (do they read as wind, or crawl?), the strength of the glitter path at noon, the lit-window
  streaks at File 6 on a big screen, and the mipmapped planar mirror on Ultra in calm free flight.
- **Moving vessels a mission draws itself** (`hideVessels`: File 5's Higher Ferry and other mission craft) leave no wake:
  they are not in the traffic states. A mission view could pass its own to `Water.setWakes`.
- **The lit windows in the water are a pattern, not the real windows**: one light every few metres along the built
  shore of Dartmouth and Kingswear (rough boxes in `waterSkyline.ts`). Ships' lights and the quay lamps do not have
  their own reflections on Performance (on Balanced they appear in the planar mirror only in calm air).
- **The skyline mirror is seen from the camera's place**, so a nearby boat, pontoon or building is not mirrored (only
  the far shore). The planar pass does that, in calm air, on Balanced and Ultra.
- **The Boat Float** still reads as one green: its bed in the 8 m grid seems to be deep, so the bed hardly shows. A
  finer bed for the basin would fix it.
- White horses in a strong wind (File 6) are SailSim's rounded-square patches; they are dimmed at night but their
  shape reads as blocks close to.
- A fast launch's wake lane can run 250 m nearly straight in the far water; it widens and meanders, but may still look
  ruled from some angles.
- The water's light at dusk is still light agent's (`day × sqrt(adapt)`); I darkened what the water itself does with
  it, not the adaptation.

## For the owner to decide

- How strong the gust patches (`0.14` darkening, `0.5 … 1.5` roughness) and slicks should be; how long wakes run.
- Whether planar reflections should survive stronger winds on Balanced (they would then run in most files: a second
  scene drawing at a third of the resolution, roughly doubling the draw calls of those frames).

## Pictures

`docs/screenshots/1967/water/{performance,balanced}/{before,after}/w01…w10.jpg`, 640×360: mid-river up-sun and
down-sun, across to Kingswear, the Boat Float, 60 m up, the Lower Ferry, File 3 at low water, File 4 at dusk, File 5
in mist, File 6 at night. Balanced = `?quality=high` with the Balanced preset (water high, reflections low).
