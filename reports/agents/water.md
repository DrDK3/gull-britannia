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

## Round 2

The lead's notes on round 1: ruled lines along the river, white horses as blocks (File 6, night), and turquoise
shallows with a white fringe along the Kingswear shore and in the Boat Float.

### What changed

- **Slicks** (`src/render/water.ts`). The across-stream coordinate now wanders at three scales (about 400 m, 120 m
  and 90 m, up to ±35 m). Each lane's width (5 to 13 % of the noise period) and its presence change along the
  stream, so a lane widens, fades, breaks and comes back. Lanes are broader and fainter (colour mix 0.5 → 0.35,
  capped at 1). The second lane (high water only) works the same way.
- **Wakes.** Length is now `min(50 + 30·sog, 160)` m. The wake's centre line meanders at two scales. The churned wash
  widens astern (0.55·beam + 0.14·astern). The calm lane behind a vessel fades out within 60 m and is broken by noise
  along its length. It calms the waves less than before (0.35, was 0.75) and is barely tinted (0.1, was 0.2).
- **White horses** no longer use cells. White water is now the high ground of three octaves of slow noise laid in the
  waves' frame. It is stretched downwind, drifts with the waves, and its threshold is set by the modelled cover. Torn
  downwind lace, on warped coordinates, breaks up the inside and edges of each patch. A patch too small to draw gives
  way to an even far whitening. All of it is dimmed at night. The crests' foam break-up uses two octaves turned off
  the world's axes (37° and −61°) and bent by slow noise. Wind streaks are 10 to 30 m long, wander at two scales and
  come in drifts with clear water between; they fade where a pixel spans too much.
- **The File 6 "white horse blocks" were not the water.** Hiding the mission's props removed them. They are the moon's
  path in `src/gull/view/m6props.ts` ('moonpath'), a textured glitter strip laid on the water whose cells read as pale
  rectangles. `gullScene.updateMoonPath` (a marked edit) now hides that strip and passes the moon's direction and
  brightness to `Water.setMoon(dir, strength)`. The water then draws the moon's path with its own highlight: GGX off
  the moon, a little rougher, in a cool colour, and only while the moon is up. The strip is found when a file loads,
  or within 60 frames otherwise. **Handoff for the m6props owner:** `buildMoon` could stop building the strip; until
  then it is built and hidden.
- **Shallows.** The bank colour is olive (0x46502f), the bed grey-brown (0x5a523c) and the shallow body 0x2b6555. The
  bed's sand factor is much lower. Water under 0.5 to 4 m, and within 3 to 30 m of the edge, is pulled towards the
  olive bank colour. Sun on the crests is held back where the bed shows. The edge foam is a thin, broken line (at most
  0.4), and the wash is narrower and fainter.
- **Free camera's sea** (`gullScene.ts`, marked). In the free camera the waves' lengths now follow the sea where the
  camera is, not where the gull was left. Survey views and screenshots of Start Bay had been showing the river's
  short chop.
- **Shot lists** `tools/watershots2.json` (w01, w02, w05, w09, w10, w11, w12, w13) and `tools/watershots2-sea.json`
  (w14, w15: a gale in Start Bay). `cam()` refills the sea field at once: it fills 96 cells a frame, and a software
  frame takes a second. Without the refill, a picture taken after a jump shows the sea from the place before; this
  is why m5 shot straight after the gale had shown the gale's streaks. The files now run first, and the gale runs
  last.

### Checked

- **Ruled lines** (w01, w02, w05, w09). The slick lanes are broad, soft and wandering, and break up within a few
  hundred metres. None reads as a straight line longer than a boat. A soft, broad band remains up-sun in w01 and w09 on
  Balanced only, where the planar reflection runs. It did not change when the wake's calm lane was shortened and
  weakened, so it is not the wake. It lies towards the sun, so it is most likely the sun's glitter path down a calm
  reach. It is soft-edged now, but worth a look on a real card.
- **White horses.** At night (w10), the moon strip's blocks are gone and the lit-window streaks remain. The mission's
  moon at that bearing sits behind the camera, so no path shows in that view. In a gale in Start Bay (w14, w15:
  Hs 1.85 m, 50 m waves, 6.6 % whitecaps), the patches are irregular, torn and streaked downwind, and no grid shows
  near or far. On the river in a gale (w11) there are only flecks and short streaks: the river's chop is 1 to 5 m
  long and carries no white horses (owner, 5 Nov: "disco ball").
- **Shallows** (w12 Kingswear shore, w13 Boat Float). The water is olive-green and darkens to the river's green with
  depth. The white fringe is now a thin, broken line.
- No `program not valid` or shader errors in any run (6 rounds; both presets each time).
- Type check, lint and build pass. Unit tests: 557 of 557.

### Cost

- No pass or mesh was added. Draw calls, before and after (`renderer.info`, 640×360):

  | View | Performance | Balanced |
  | --- | --- | --- |
  | w10 | 483 → 480 | 1373 → 1368 |
  | w11 | 467 → 467 | 1210 → 1220 |

  The moon strip is one draw call less. w11 on Balanced is within the spread between runs (1210 to 1216 for the same
  build).
- The new fragment work on Performance is about ten value noises a pixel. The white horses and the moon have early
  exits, so they cost nothing on the river by day.
- The frame rate cannot be measured here: SwiftShader takes 1 to 6 s a frame, and the machine is shared. Time it on a
  real card.

### Pictures

`docs/screenshots/1967/water/round2/{performance,balanced}/{before,after}/`, 640×360. "Before" is round 1 as merged
(c4d19ac); "after" is this branch.

- w01 up-sun, w02 down-sun, w05 60 m up, w09 File 5 in mist, w10 File 6 at night.
- w12 the Kingswear shore and w13 the Boat Float (the shallows).
- w11 a gale on the river; w14 and w15 a gale in Start Bay (white horses by day). Their "before" shows the
  river's chop, because round 1's free camera took the waves from where the gull was. That is the camera fix above;
  round 1's horse cells would have shown at sea in play.
