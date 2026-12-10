# frontdoor2: the first second, the HUD at the moments that matter, the camera in the streets, the end prints

Branch `agent/frontdoor2`, from `lead/solids` at 8fde557. Brief: T-1, T-2, T-4 and T-15 of
`reports/reviews/fresh-eyes-2026-12-10-third.md`, and its "smaller things". The "before" pictures are the review's
own (`docs/screenshots/review-3/`). The "after" pictures are in `docs/screenshots/frontdoor2/`: 960×540, software
rendering, the balanced preset unless the name ends `_hi` (`?quality=high`). The step files are in
`tools/frontdoor2/*.json`, written by `tools/frontdoor2/mk.cjs` and run one browser at a time by
`tools/frontdoor2/run.sh`. No bake.

## 1. T-1: the Ready gates and the first second of Files 1, 3 and 4

| File | Before | After | What changed |
| --- | --- | --- | --- |
| 1 | t04, t05: a flat grey roof over half the frame, the gull small in a corner | g01, g02 | The nest moves to its roof's north-east corner (−297, 303), on the same building (`M1.nest`). The gate is low behind the gull: the gull large, right of the middle (y −0.38, 12 % of the picture's height); beyond the roof's edge the Embankment, the station roof (the first order, near the middle), the pontoons and the river. |
| 3 | t21: the gull a speck on a roof, the mud and the *Dorothy May* not to be seen | g03 | The nest moves to the north edge of its roof (−330, 302.6). The gull is 2.7 times larger on screen than before (5.6 % of the height), and the old town and the river lie beyond it. **Not met:** the mud and the *Dorothy May* are not in the picture. See below. |
| 4 | t22: a dark flat roof, S-197 a grey bar | g04, g05 | The gull is set at the roof's east edge, on the boat's side (`M4_EDGE`, 3.2 m). The gate uses a longer lens (55°): the gull large, right of the middle (y −0.37, 15 %), with S-197 at the jetty in the middle of the picture under the slip. |

- The gate's view is the first second: `hold` keeps it until the gull moves or the player looks about (as before).
  The gate now looks down a few degrees more in Files 1 and 4, so that the gull stands clear of Mother's first line
  in the first second (g02, g05; before this, File 4's gull was under her plate).
- The nests stand on `World.top` or `standOn` as before. The new places were checked from the chase camera in g02 and
  g05.
- **File 3 cannot have both a large gull and its subject from this roof.** Between the nest roof (16.6 m) and the
  Float stands a terrace whose roofs are 18 to 22 m (n 344 to 351). From any low camera it hides the mud and the boat.
  From a camera high enough to see over it the gull is a speck (`tools/frontdoor2/gate.ts m3 - search`: nothing
  passes). A nest on that terrace's gable ridge, at (−304.75, 350), 17 m over the Float's south side, frames both
  (gull 21 % of the height at y −0.42, the *Dorothy May* and the mud at y −0.04 and 0.12). But it is 36 m from
  Voronova's post and changes the file's stealth, so I have not moved it. **Owner's decision.**
- Tests: `tests/gull/camera.test.ts` checks every gate (the gull in front, the subject beyond, both clear of the
  slip). File 1's subject is now the station roof. The Boat Float is mostly behind the Embankment's houses from any
  low view near the nest. `tests/gull/m1world.ts` (the stand-in town) carries the nest roof to its new corner. Two
  tests are adjusted for the new nest: `coach.test.ts` turns the gull west along the roof before its lesson take-off,
  and `voices.test.ts`'s "empty sky" stands at the west end of the roof, because the nest is now in earshot of the
  clerk on his bench. He talks to it, which is good. The pilots (`m1pilot`, `m3pilot`, `m4pilot`) pass unchanged.

## 2. T-2: the HUD at the moments that matter

What was wrong at t48 (seven lines): the quiet HUD showed the whole bill while a note of a change of orders was up.
Notes run on the frame clock, so on a slow or scripted clock the bill stuck. Now:

- On the quiet HUD the whole bill shows on `{orders}`, and for `BILL_CHANGE_S` (4 s) of **mission** time after a
  change of orders (done, failed, a new order in hand). In flight the plate is otherwise one order line and
  "+N more · {orders}". A "Done" note shows only while its bill is up (it had made the one line three, h02).
- **Toasts, one at a time** (`messages.ts`, `FEED_MAX` 1): the newest replaces the one shown once that has been up
  `TOAST_MIN_S` (1.5 s). If several come together, the last one waits and the ones between are dropped from the
  screen. Every toast goes into the radio log as it is raised (italic; the log's `kind: 'toast'`), so nothing is
  lost. Test: `messages.test.ts`.
- **The climax** (`HudState.climax`, `game.ts`): under a minute on the file's clock, or the garrison searching
  (alert 2 or more), or the mission's tension at its height. On the quiet HUD this leaves only the clock and alert,
  Mother, the banner, an action's prompt, the noticers and the pin. Put away: the status plate, the wind, the orders
  (still on `{orders}` and for a change of orders), the photograph, the toasts and a lesson's prompt. Everything put
  away stays in the page for a screen reader. The full HUD (Settings) is unchanged.
- No "Perched" toast when the perch was itself the order just done (`mission.ts`, marked handoff): the bill says it.

Plates at the four moments (fixed HUD plates on screen; the pin and labels pinned to the world are counted apart):

| Moment | Before (review) | After | After's plates |
| --- | --- | --- | --- |
| t08, File 1's first landing | 6 | 6 → 5 | status, clock, orders (bill up 4 s for the change), prompt, radio; the "Perched" toast went in the last commit and is not yet pictured (h01 still shows it) |
| t48, cruising | 4, bill 7 lines | 4, bill 3 lines → 1 line + "+2 more" | status, clock, orders, radio (h02; the last change, the "Done" note, is after the picture) |
| t49, the busiest | 12 | 5 (+2 pinned) | clock and alert, banner, radio, 2 noticers (h03) |
| o02 / o03, File 6's climax | 8 (o03) | 2 (o02), 3 (o03) | clock and alert, radio; banner (h06, h07) |

The `layout` suite's busiest state now uses the full HUD, where everything is still staged. It expects one toast,
not three. A new check **h** sets the same moment on the quiet HUD (the climax) and caps it: no status, wind,
orders, toast or print, the clock and Mother present, and at most five plates apart from the noticers.

## 3. T-4: the chase camera in narrow streets

The cause is not the camera. In k05, x02 and the Higher Street picture the review's script (`S.at`) put the gull
**inside the grid's buildings**. At (−340, 300), (−389, 336) and (−378, 262) the cell's top is 16.3, 11.3 and 16.1 m
ODN over a gull at 6 to 9 m (`tools/frontdoor2/column.ts`). The camera had no room and stood 0.57 m behind it. In
play the gull cannot be there: at x02 it tumbled on the wall. Retaken at the nearest streets, the gull 3 to 4 m above
the setts, the camera stands 4.8 m back and 2.2 m up, and the gull is 5 to 11 % of the frame's width (s11, s12, s14).
Without a renderer, at 968 poses round the five places where a gull can fly (0.5 m clear of the scenery, every way),
the camera never comes nearer than 3.1 m (`tools/frontdoor2/streets.ts`). A new test pins three metres or more
(`camera.test.ts`, "low in the old streets").

I tried a lift that draws the boom back over the eaves. It never acted at a real pose (the swings up already clear
the eaves), so I took it out again.

What did change:

- **The gull is never under the plates at the foot.** Where the chase camera's view would put the gull's feet below
  the top of the prompt or the radio, the view tips down until they stand just above it. Only the aim moves, not the
  camera. The floor is measured from the plates as they are (`game.ts` sets `GullScene.gullFloor` from the HUD's
  boxes, between −0.3 and −0.2 of the picture's half-height). Before, at t44 on the roof's edge over Duke Street, the
  gull was under the prompt; it now stands on it (s06). In flight it moves only when the plates are tall.
- The lamp-post tests (no flinch, a pole cleared within a second, the Embankment weave) all pass unchanged. Reduced
  motion: the tilt is a fixed function of the frame, not eased, so it adds no motion of its own.
- Smith Street's vanishing wall (x01) is not mine, as the brief says.

## 4. T-15: the end sheets' photograph

The end prints were taken after the results screen went up, so the photograph developed under the sheet for up to a
minute on a slow machine. Now they are taken in the last frame of play: `onFinished` draws each print and reads it
back at once (`GullScene.takePrint` → `PrintPending.now()`, a direct read without waiting for the fence; it stalls the
GPU for that one frame). The sheet goes up with the photographs in it. A print that cannot be read at once falls back
to the old path ("Developing"). In h04 and h05, after 900 scripted steps to the end of File 1, both prints were ready
(`url` set, `developing` false) when the intercept sheet went up. On a fast machine the cost is one frame. Nothing
new animates on the loading screen.

## 5. The small faults

- **The place line** no longer cuts. It wraps on its plate, and the town goes on the next line whole (`.gb-place`,
  24 em). f02 shows "The Boat Float · Dartmouth" at 960×540. I did not get the longest name in `places.ts` ("The
  Newcomen Memorial Engine") on screen. The page holds the text, but in both runs (960×540 and 1920×1080) the status
  plate was not up when the picture was taken. That picture is still to take.
- **The title card's licence lines** at 540 lines: they now run under both columns, and the card is a little wider
  on a short, wide screen (68 vw, was 62). In p01 all three lines are whole above the card's foot; before, t02.
- **The pin's distance tag on the gull**: the gull's own box on screen is now one of the places a label or the pin
  may not go (`game.ts`, `gullBox`). A pin that would sit on it is moved clear, as an arrow, the same way it moves
  clear of a fixed plate (f03: on the *Duke*'s deck the tag stands beside the gull).
- **The pale rings**, each found:
  - Under a flying gull with something to drop: **the drop ring**, where a drop would land (t45's pontoon, x08, m06).
    Kept. Its label ("A drop lands here") shows for its first 8 s in a file, and now again for 3 s when the ring
    comes back after 90 s away (`DROP_HINT_AGAIN_S`), so a stranger meeting it ten minutes in is told again (s12).
  - Under a gull on the water (n04, t45 swimming): **the water's own rings** and her meniscus (`gullScene.ts`
    `addRing`). Kept: they are the water, and they read as such.
  - On the station roof in File 1's first lesson: the **yellow perch ring**, the only highlighted perch, where the
    pin and Mother's "land on it" point. Kept.
  - The large white ring in m06 is the Kingswear turntable, scenery. Not mine.

## Player-facing text

No new dialogue. Changed:

- The quiet HUD at a climax keeps the status for a screen reader only: "Beak: {beak}. Height {n} m. {place}." This is
  the plate's own words, unchanged.
- "Perched: {perch}" is no longer shown when that perch completes an order.

## Verified

- After merging `origin/main` (a30fa71): `npm run typecheck` 0, `npm run lint` 0, and `npm test` 0 with 107 files and
  1008 tests. Before the merge it was 1004: the base's 1003 plus the new streets test. `npm run build` 0.
- Browser suites here, one at a time: `layout` 40 of 40 (the new check h passes at 1024×768, 1280×720 and 1920×1080:
  "watch stamp radio"), `gate` passed, `onboarding` passed, `a11yends` passed.
- On CI at 155ec4c every suite passed except `missions`: "m4: the chase camera stays inside the wireless office".
  The cause was File 4's held gate. The script moves the gull without stepping the controller, so the hold was never
  let go, and the camera started from the gate's view outside the office. Fixed in 519eec5: the hold now also goes
  when the gull is moved more than half a metre. The result of the CI run after that fix is under "CI" below.
- Picture runs (960×540, balanced): `hud`, `gates`, `streets`, `faults`, `place`. On the high preset: `gates`, `hud`.
  I looked at every picture.

## Handoffs

- `src/gull/game/mission.ts`, `onPerched`: the "Perched" toast is skipped when the perch completes an order. Marked
  `// handoff: (frontdoor2)`.

## Interfaces

- `MessageBus`: `FEED_MAX` 1, `TOAST_MIN_S`; log entries of `kind: 'toast'`.
- `HudState.climax`.
- `GullScene.gullFloor` (set by `game.ts`), `GULL_FLOOR_Y`.
- `PrintPending.now()`.
- `M4_EDGE`.
- Tools: `tools/frontdoor2/gate.ts`, `grid.ts`, `foot.ts`, `column.ts`, `streets.ts`.

## What is left, and what the owner must decide

- **File 3's nest** (above): a large gull and the mud cannot share a picture from this roof. The gable ridge at
  (−304.75, 350) is the candidate; it brings the nest within 36 m of Voronova. My recommendation is to move it. The
  first sight is the file's promise, and Voronova's sight lines can be checked with the m3 pilot. But it changes the
  file's stealth, so it needs the owner's word and a pass by whoever owns File 3.
- The picture of the longest place name on its plate (above).
- The staged t49 on the high preset shows the bill as well (6 plates): the staging skips the lessons, which is a
  change of orders, and the mission is frozen. In play the bill goes after 4 s. The layout suite clears it before
  counting.
- t08 still has five plates, because a change of orders shows the bill for 4 s. That is intended, but it could be
  shorter.
- The climax rule hides the orders while the garrison is searching (File 6 at 22.30, o02). The brief asked for that,
  but the owner may prefer it only in the last minute.

## CI

At 519eec5 (before the merge) every job passed: type check, lint, tests, build and all 15 browser suites (`missions` included). The merge with `origin/main` was pushed after that and its run is not checked here.
