# Agent light: how the picture is lit, coloured and finished

Branch `agent/light`. Merged with `origin/main` at 80db5bd (after the fabric, landmarks and route-test merges).

## What a player now sees

- **Dusk and night can be read (F-11).** File 4 opens on a roof that averages 27 of 255 instead of 12, and File 6 on
  one at 22 to 24 instead of 2. The town in File 4 is lit by a low gold sun under a deep blue sky. File 6 is a
  blue dusk going into night, with lit windows all over the town (they used to come on only near the end), ships'
  lights, and the lamps' pools. Land in File 6's view over the town averages 41 to 43 of 255 instead of 9 to 10.
- **A period grade.** A restrained "colour postcard of 1967" treatment: colours a little richer, blues deeper and
  purer, warm highlights, slightly cool shade, a gentle S-curve in the mid-tones, dense blacks that are not crushed.
  Nothing in it moves: no grain, no vignette, no flicker. It costs no pass of its own (details below), it is the
  same on every preset, and **Settings → Display → Period colour** turns it off.
- **Light that separates sun and shade.** A stronger sun against slightly less sky by day (3.9 against 3.5). The
  sky's light is blue from a clear sky and grey from cloud; the ground bounces a warm light. A low sun is golden.
- **Water that reads as a river.** The low-detail water's regular lattice of ripples (very visible from the air on
  the software default) is gone. So are the white streaks that radiated from the camera. The far river now reflects
  the pale sky with a proper Fresnel rise toward the horizon. The water is calmer close in under the quays and
  banks, and it takes the grade.
- **The wet line.** Everything at the water's edge (quay walls, slips, hulls, piles, the mud) is darker and glossier
  from just below the surface to about 0.4 m above it, so things sit in the water rather than on it. On level
  surfaces the band is only 0.12 m.
- **Shadows on Performance.** The software default had one 20 m shadow map round the gull, so from the air nothing
  was grounded. The map now grows with the camera's height: 10 m half-width at street level, 40 m from 85 m up. It
  is led a little ahead along the view, so the houses and people below cast shadows from the heights a gull flies at.

## How it works (files)

| File | Change |
| --- | --- |
| `src/gull/view/finish.ts` (new) | Patches three.js's shader chunks once, before anything is compiled. **Tone curve:** `RRTAndODTFit` is replaced by a fit that matches ACES from a quarter of white up (within 3 of 255), with a toe slope of 0.45 instead of about 0.1. Surfaces at 1% of white come out at 15 of 255 instead of 3, at 2% at 25 instead of 11. ACES's colour matrices are kept. **Grade:** `CustomToneMapping` = `periodGrade(ACES(x))`. **Wet line:** added to `roughnessmap_fragment` (standard material only). World height comes from the view position, because the scene's y = 0 is always the water's surface. A material can opt out with `defines.NO_WETLINE`. |
| `src/gull/view/gullScene.ts` | Tone mapping follows the setting (`setPeriodColour`). New sun, sky and bounce colours. A twilight fill on the hemisphere light when the sun is low. **Adaptation:** exposure rises as the light falls, by the light's ratio to a full day to the power 0.55, capped at 2.1. The sky's gain is lowered by about as much (adapt^-0.75), so the sky does not wash out. The environment intensity tracks the gain baked into its light map. Lit windows, ships' lights and the yacht club's night lights follow the square of the daylight, or the operation's darkness (`lampLight`), whichever is darker. The water's display light follows the adapted eye. |
| `src/render/scene.ts` | `// Gull Britannia:` `readHorizon` takes optional GLSL for the display map, so the haze matches the sky as it is drawn (curve and grade). |
| `src/render/water.ts` | `// Gull Britannia:` Ripple fronts are warped and their strengths varied from place to place (no lattice). Ripples, foam break-up and white-horse cells are laid on the undisplaced surface (no radial streaks). The ripples are calmer within 30 m of the edge. Fresnel tilt is weaker on a small sea, so the far river mirrors the sky; Start Bay keeps its own. Grade via `setGrade`, applied once, with env and mirror lookups using the ungraded curve. |
| `src/render/sunlight.ts` | `// Gull Britannia:` The single (software/low) shadow map is sized by the camera's height and led along the view. Normal bias scales with the texel size. |
| `src/gull/app/settings.ts`, `src/gull/ui/Settings.tsx` | `periodColour` setting (default on), with a checkbox under Display. |
| `src/gull/app/game.ts` | Handoff lines (marked `// handoff: (light)`): `v.setPeriodColour(s.periodColour)` in `applySettings`, and `v.lampLight = m.darkness() ?? 0` beside the mission view's lamp light. |
| `tests/gull/finish.test.ts` | The curve keeps ACES above a quarter of white, lifts the toe and only rises. The chunks are patched once. The setting's default and cleaning. |
| `tools/lightsurvey.json`, `tools/lightshots.json`, `tools/lightperf.json` | Six survey views; the six files' openings plus a view over the town at each file's own time. Each takes an in-page ray-marched sky/land/water mask (48×27) and `renderer.info` for the numbers. Frame counting for timing. |

Nothing in `src/gull/game/` was touched. Nothing in the others' files was touched apart from the two handoff lines in `game.ts`.

## Numbers

Luma (Rec. 709 weights on 8-bit sRGB) per region at 960×540, with the HUD hidden. Mean (5th–95th percentile).
"Roof" is the patch under and in front of the gull in each opening (x 38–62 %, y 72–97 %). Before = `origin/main`
4cf3933 built as is; after = this branch. Full tables: `docs/screenshots/1967/light/numbers.txt`.

**Software default (Performance)**

| View | Land before | Land after | Water before | Water after | Roof before → after | Exposure |
| --- | --- | --- | --- | --- | --- | --- |
| 01 Embankment street | 127 (62–205) | 140 (70–219) | 136 | 146 | | 0.90 → 1.04 |
| 05 Town roofs | 114 (62–198) | 126 (72–213) | 84 (59–146) | 79 (50–160) | | |
| 08 Lower ferry | 124 | 135 | 80 (56–123) | 79 (46–138) | | |
| 11 Trots mid-river | 99 | 109 | 91 (60–138) | 91 (51–156) | | |
| File 1 opening (13.20) | 119 | 132 | | | 101 → 113 | 0.90 → 1.04 |
| File 2 opening (18.30) | 75 | 86 | | | 32 → 42 | |
| File 3 opening (low water) | 127 | 134 | | | 120 → 126 | |
| **File 4 opening (dusk)** | **17 (7–39)** | **34 (25–62)** | 93 | 116 | **12 → 28** | 0.84 → 1.24 |
| File 4 over the town | 18 (3–43) | 40 (14–77) | 49 | 55 | | |
| File 5 opening (mist) | 73 | 113 | 155 | 176 | 63 → 70 | 0.90 → 0.94 |
| **File 6 opening (night)** | **8 (1–28)** | **37 (17–100)** | | | **1.9 → 23.5** | 0.80 → 1.77 |
| File 6 over the town | 10 (1–24) | 43 (14–104) | 32 | 44 | | |

The sky is 1 to 6 levels brighter by day (231 → 237 on view 05) and stays the same at dusk. The wider spread of the
water (lower 5th, higher 95th percentile) is the Fresnel rise: dark close water, bright far water.

**`?quality=high`** (cascaded shadows and high scenery): the same pattern. File 4's roof goes from 7 to 27, File 6's
from 1.3 to 22. File 4's land goes from 14 to 31, File 6's from 7 to 35. Day views' land is 10 to 12 levels brighter.

**Draw calls and triangles** (`renderer.info`, main pass) are unchanged within the noise of what is in view: for example
view 01 573 / 3.33 M → 573 / 3.33 M, view 05 444 / 3.54 M → 453 / 3.55 M, view 08 721 / 4.04 M → 722 / 4.04 M at
Performance; 1337 / 10.6 M → 1337 / 10.5 M, 1213 / 12.1 M → 1213 / 11.9 M, 1579 / 12.4 M → 1578 / 12.4 M at high.
No pass was added: the grade and the curve are in the tone mapping every material already runs, and the wet line is
a handful of instructions in the standard material. The single shadow map draws more casters when the camera is high
(that is its point). Those draws are not in the main-pass count above.

**Frame time.** Frames drawn in a 30 s window at 1280×720 under SwiftShader, before and after alternately, at three views. Under
software rendering here a frame of the town takes 3 to 30 s, so a window holds only 1 to 11 frames, and the machine
was shared (the first round ran while the unit tests used every core). Performance, frames per window, rounds 1, 2, 3:
view 01 before 10, 11, 8 / after 7, 8, 8; view 05 before 9, 9, 5 / after 6, 8, 5; view 08 before 8, 9, 5 / after 6, 7, 4. Balanced (`?quality=high` with the Balanced preset), rounds 1, 2: view 01 before 7, 5 / after 3, 7; view 05 before 5, 5 / after 4, 5; view 08 before 1, 1 / after 1, 3. **The frame rate could not be
measured cleanly here.** The spreads overlap, but the Performance rounds lean towards the after build being slower,
by up to about 20 %. If that is real, the likely cause is the larger single shadow map (it draws more casters from
height), not the grade or the curve, which add a few instructions a pixel. Its growth (`10 + 0.35 h`, capped at 40 m,
in `sunlight.ts`) is the knob. Time it on a quiet machine or a real card before cutting anything. Raw counts:
`docs/screenshots/1967/light/numbers.txt`.

## What each preset does now

- **Performance (software, CI):** the curve, the grade, adaptation, the wet line, and the water changes (simple
  water: sky gradient, five ripple trains, now warped). One shadow map round the gull that grows with height.
  Vehicles still cast no shadow on this preset (`population.ts` sets `castShadow = !low`; not my file).
- **Balanced:** the same, with cascaded shadows (unchanged settings: 3 cascades to 1.1 km, bias −0.0002, normal bias
  0.04), detailed water with environment reflections and planar reflections. The grade is applied once to the water
  (its env and mirror lookups use the ungraded curve).
- **Ultra:** as Balanced. Ambient occlusion goes through the composer, whose OutputPass applies CustomToneMapping, so
  the grade is the same there.

## Still wrong, or not verified

- **Nobody has seen this on a real graphics card.** What most needs that check: (1) the grade and curve on Balanced
  with planar reflections: the water's mirror must not look graded twice or brighter than the shore; (2) the wet
  line under cascaded shadows and at File 3's low water, where it should mark the edge, not every low road;
  (3) adaptation on Ultra through the composer (OutputPass).
- File 4's roof is readable now (28 of 255) but still a dull dark slate. A stronger twilight fill (0.32 now) would
  lift it further, at the cost of dusk looking less like dusk. Owner's call.
- **The frame rate could not be measured cleanly here.** The machine was shared, so read the timing section with
  that in mind. Draw calls and triangles are equal.
- File 5's mist is thicker in my "after" openings than in the "before" ones. The weather is only refreshed while the
  game runs unfrozen, and the two runs ran at very different frame rates, so I believe this is timing. It is not
  verified.
- A noisy black-and-white dither on some roofs at a glancing view (File 5's opening, visible before and after) is a
  roof material's aliasing (fabric's), not the light's. The "green dithered window" in landmarks' L05 I could not
  reproduce in my views.
- Slate courses still stripe at a distance (fabric's roof shader); render walls at noon are evenly lit because the
  sun is high (62°) and strikes them at a glancing angle. That is physically right; the stronger sun helps a little.
- Not done: an intertidal stain on quay walls at low water (needs a per-frame tide uniform), and fog shaped for
  aerial perspective (the haze is three.js's squared exponential and is weak inside 1 km).
- Unit tests: 539 of 539 pass on the merged branch. Type check, lint and build pass. The browser suites were not run
  locally (main's CI was red on the route tests while I worked; now fixed, so the branch's CI should run them).

## For the owner to decide

- Whether **Period colour** is on by default (it is). Off leaves the softer curve and the new light, without the grade.
- How dark dusk and night should be: the twilight fill (0.32), the adaptation exponent (0.55) and its cap (2.1) in
  `gullScene.ts`.

## Pictures

`docs/screenshots/1967/light/{default,high}/{before,after}/`, 960×540 JPEG: six survey views (01, 02, 05, 08, 11, 16)
in the free flight's breeze at 13.20, and each file's opening and a view over the town at its own time. Steps:
`tools/lightsurvey.json`, `tools/lightshots.json`. The HUD is hidden in these frames.
