# Interface, round 2: report

Branch `agent/ux-2` (main merged in after File 3's story follow-up). All six steps are done, each tested and pushed in order.

## What a player now sees

| Before | After |
| --- | --- |
| Free flight started at once, in File 1's 9-knot breeze | "Free flight" offers **Calm** (3 kn, hazy), **Breeze** (14 kn, fair cumulus) and **Gale** (34 kn, overcast). The choice sets the gull's wind, the sea state, the flags (which now stream in the gull's own air, gusts and lee included), the sky and the wind sound together. The last choice keeps the focus |
| Wind invisible | A **wind mark** under the status plate: a dial whose arrow shows which way the air goes past the gull (up is ahead), "Wind 27 kn · Gale", the side in words ("Ahead, left"), and **"» GUST IN 3 S · 30 KN"** with a heavy edge a second or more before a gust arrives, heard as a swelling rush. Gusts are drawn on the water as darker cat's paws from the same field, so a gust can be seen upwind before it hits. Shown above 6 knots and always in free flight |
| Kiting and the long call untaught | Coach lessons: kiting (face the wind, over a wall if you can; hold {back}; "Hanging. Tilt the view to rise or sink"), offered on any operation whose day's wind is 12 kn or more, after its own lessons; the long call in free flight |
| A flat camera | The camera leans a little with the gull's bank (`gull.roll`), half as much in the chase camera; off with reduced motion; a comfort slider |
| No remapping screen | Settings, Controls: every action with two keyboard-and-mouse slots and a controller slot; press to rebind, Delete clears, Escape cancels; clashes warned of on both rows and in words; Escape always pauses; reset to defaults; saved with a version. Hold or toggle for scout and brake (a toggled brake switches off on landing) |
| No gamepad | The first pad is polled each frame through the input map; sticks steer; A or Menu takes control at the Ready gate; Menu resumes from pause; prompts show pad labels ("A", "LB") once the pad was used last and key labels again after a key. The long call has R3 |
| Trackpad only as labels | "Trackpad (point to steer, tap to act)" on the Ready card: no capture; the pointer's place on the picture steers (dead zone in the middle); taps toggle controls |
| One settings list | Six tabs (Controls, Camera and comfort, Display, Sound, Accessibility, Assists), the ARIA tab pattern, the same on the title and in the pause menu. New: HUD size (100–150%), text size (100–150%), subtitle size (100–175%) and background (dark plate, solid black, paper), game speed (70–100%), auto-land, sticky scout. Sizes never go below the designed size, so the 16 px rule holds |

## Decisions

1. **The gale is shaped through the flight model, minimally** (`gull.ts`, marked `handoff: ux-2`): the speed a wingbeat can add to follows `flapLimit`, a curve of the local headwind (see below); nothing changes in a breeze, and no existing test moved. Kiting's cap rose from 0.6 to 0.8 of top speed, so a gale can be hung in over open water.
2. **The play area's edge slackens the wind** (`world.windEdge`, set only by free flight's weather, 220 m): the part blowing out of the area fades, so a gull left to the weather is not carried off the map. `setWind` resets it, so the missions are untouched.
3. **The wind's name is the day's, the number is local** ("Wind 15 kn · Gale" in the lee). A gust cue needs the wind at the gull to rise by 12% and at least 1.2 m/s, so there is none in the lee of a roof, and none in the calm.
4. **Flags show the gull's air** in every operation with a wind (at 8 m above the water); the title screen keeps SailSim's.
5. **Assists** live in `src/gull/game/assists.ts`: `FixedClock` (game speed; same inputs per simulated second, same result), `assistControls` (auto-land: braking with a perch or landing spot within 14 m ahead presses {land}), `stickyScout` (scouting, the view turns at up to 1.2 rad/s towards a person within 0.18 rad of the middle, in sight). None touches scoring.
6. **The new screens' accessibility checks are a suite of their own** (`settings.e2e.cjs`), because the accessibility suite is near its time limit on CI; one page load visits every new screen.
7. **The pale gull in the gale** (coordinator's note): not fixed. The chase camera is already 4.2 m behind; what is missing is contrast (the model's white against white walls under a grey sky), which belongs to the model: darker wing tips or a faint rim. Left for the model engineer.

## Measured in the gale (unit tests, `tests/gull/weather.test.ts`)

Retuned at the owner's request (the first tuning made 7.2 m/s upwind, too easy). The headwind help in `gull.ts` is now a
curve of the headwind where the gull is (`flapLimit`): nothing to 5 m/s, most (+3.6 m/s on the flap limit) at 11, +0.9
from 13.2 on, and flapping hard always holds the gull to within 1 m/s of the headwind. Made good upwind, flapping hard
with the view level, over flat ground at a fixed height (lab, gusts as in free flight):

| | 3 m | 5 m | 8 m | 15 m | 30 m | 45 m | 60 m |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Gale, 34 kn | 6.4 | 4.0 | 2.2 | 0.5 | −0.2 | −0.2 | −0.3 |
| File 4, 17 kn | 12.5 | 12.3 | 11.9 | 11.4 | 10.3 | 8.2 | 6.6 |
| Breeze, 14 kn (unchanged within 0.2) | 13.0 | 12.8 | 12.5 | 12.1 | 11.6 | 11.3 | 10.9 |

- Upwind low: about 4 m/s at 5 m (mean 4.2 over 3, 5 and 8 m); lower is better, the air being slower near the water.
- Upwind high: a standstill, slipping back at 0.2–0.3 m/s at 30 m and above.
- Upwind in the lee: 5 m up, 8 to 50 m downwind of a 14 m wall, 6.0 m/s against 4.1 m/s in the open (the help follows
  the air the gull is in, so the wind field's lee does the rest).
- 17 knots: 6.6 m/s at 60 m, the worst case; 10 m/s or more below 30 m.
- The 100 m upwind flight on the baked town (low over the river, then braking onto the Embankment): 23.2 s (was 13.9 s),
  no tumble.
- Unchanged: downwind flapping 42 m/s over the ground; hands off, it glides onto the water within 20 s, about 280 m
  downwind; flapping downwind 150 s unsteered, at most 4 m past the edge of the play area; kiting over open water at
  15 m holds within 6 m for 5 s (the brake is not touched by the curve).
- The Gale's card now says: "Grey, wild and loud. Upwind only low over the water or in the lee: up high you stand
  still. Home fast." The kiting lesson needed no change.

## Tests

- Unit: 271 tests in 29 files pass after the merge (five gale-band tests added with the retuning). Mine: `weather.test.ts` 10, `coachair.test.ts` 4, `assists.test.ts` 4, `cameraLean.test.ts` 2, `input.test.ts` +3 (pad polling, trackpad steering, the new settings).
- Browser, run here against `dist/` on port 5350: `layout` 28 of 28 (the wind mark measured at three sizes, staged with a gust), `onboarding` 44 of 44, **new** `keyboard` 13 of 13 (File 1 from the title through take-off, steering and the landing on the station roof with real key events: Enter, Tab, Space, arrows, W, R; 8 s of game time), **new** `settings` 22 of 22 (axe on the weather choice, six settings tabs, the remapping screen with a clash and two pause-menu tabs: no serious or critical violation; tab keys, clash warnings, Escape, saving, reset, HUD and subtitle sizes). `a11y`, `missions` and `gate` were left to CI.
- `npm run typecheck`, `npm run lint`, `npm run build`: clean.
- CI on `6be53b4` (run 46725415681): type check, lint, tests, build and all seven browser suites (a11y, gate, keyboard, layout, missions, onboarding, settings) pass. The settings suite first failed on CI because Playwright's own clicks stall after an axe scan; it now clicks from inside the page, as the other suites do.

## Screenshots (`docs/screenshots/ux2/`, 1280×720, all opened and looked at)

`01_weather_choice`, `02_gale_wind_mark` (a gust cue up, the sea rough), `03_hud_scaled_paper_subtitles` (HUD at 130%, subtitles on paper at 130%, the kiting lesson), `04_remap_clash`, `05_tab_camera`, `06_tab_display`, `07_tab_sound`, `08_tab_accessibility`, `09_tab_assists`, `10_tab_controls`.

## Edits outside my files

- `src/gull/game/gull.ts`: the headwind speed-up and the kiting cap (decision 1).
- `src/gull/game/world.ts`: `windEdge`, `gustFactor`. `src/gull/game/flight/wind.ts`: `gustFactor` and the veer moved out of `at` unchanged.
- `src/gull/game/free.ts`, `operations.ts`: the weather argument.
- `src/gull/view/gullScene.ts`: puffs on the water, the camera lean (`cameraLean.ts`).
- `src/gull/app/audio.ts`: a `gust` sound.

## Left over

- Trees do not sway; SailSim's woodland has no wind. Flags, the sea and the cat's paws carry the weather.
- Gamepad navigation of the menus (the cards take keyboard and mouse); the pad drives play, the Ready gate and pause.
- The wind mark is not on the title's free-flight preview; the HUD appears once flying.
- The gull's contrast in grey weather (decision 7).
- Files 5 and 6 need a wind that changes during a level without restarting the gusts (the bible says so); `World.setWind` still restarts them.

## For the owner

- Decided: the camera lean stays at 50%; the gale retuned as above. Nothing else outstanding from this round.

## Browser suites on CI: the accessibility suite split

The accessibility suite had grown to 49 minutes on CI (main, ba47e00). The time was almost all in the axe scans:
about two minutes each, because every round trip axe makes to the page waited for the frame of the town in hand
(locally a scan is 4 to 6 s). Two test-only changes, nothing in the game:

- `tests/e2e/lib.cjs`: `still(page, fn)` asks the game's frame loop for no frame until `fn` is done; `scanner(page,
  check)` runs an axe scan that way and reports it as the same check as before ("h. <name>: no serious or critical
  violation"); `sheet` and `sheetIs` are shared by the suites that read the end of a file.
- The suite is in three, each one page load, each building at most the one operation it needs: `a11y` (title,
  settings, controls, Form 7G, File 1's briefing, Ready gate, pause pages, restart), `a11yends` (File 1 lost and won,
  Form 7G from the review and from the title) and `a11yfiles` (Files 3 and 4). Every check keeps its name; each suite
  adds its own "no page errors". `settings` uses the same scanner.

| Suite | Checks before | Checks after | Minutes on CI before (main) | After (agent/ux-2, fbc101c) |
| --- | --- | --- | --- | --- |
| a11y | 53 | 13 | 49.0 (ba47e00; still running past 30 on 005fa6c) | 7.5 |
| a11yends | (in a11y) | 27 | | 5.1 |
| a11yfiles | (in a11y) | 15 | | 6.8 |
| settings | 22 | 22 | 11.4 | 6.7 |
| gate | 28 | 28 | 7.5 | 5.9 |
| missions | 74 | 74 | 4.8 | 1.8 |
| onboarding | 44 | 44 | 3.6 | 3.6 |
| layout | 28 | 28 | 2.4 | 2.1 |
| keyboard | 13 | 13 | 1.8 | 2.1 |

The accessibility checks: 53 before, 55 after (the same 53, and two more "no page errors"). The browser jobs' limit is
back to 30 minutes.
