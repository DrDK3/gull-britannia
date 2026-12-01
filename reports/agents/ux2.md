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

1. **The gale is flyable through the flight model, minimally** (`gull.ts`, marked `handoff: ux-2`): into a headwind above `kiteWind` the speed a wingbeat can add to rises by 0.6 per m/s of headwind beyond it (birds fly faster into wind); nothing changes in a breeze, and no existing test moved. Kiting's cap rose from 0.6 to 0.8 of top speed, so a gale can be hung in over open water.
2. **The play area's edge slackens the wind** (`world.windEdge`, set only by free flight's weather, 220 m): the part blowing out of the area fades, so a gull left to the weather is not carried off the map. `setWind` resets it, so the missions are untouched.
3. **The wind's name is the day's, the number is local** ("Wind 15 kn · Gale" in the lee). A gust cue needs the wind at the gull to rise by 12% and at least 1.2 m/s, so there is none in the lee of a roof, and none in the calm.
4. **Flags show the gull's air** in every operation with a wind (at 8 m above the water); the title screen keeps SailSim's.
5. **Assists** live in `src/gull/game/assists.ts`: `FixedClock` (game speed; same inputs per simulated second, same result), `assistControls` (auto-land: braking with a perch or landing spot within 14 m ahead presses {land}), `stickyScout` (scouting, the view turns at up to 1.2 rad/s towards a person within 0.18 rad of the middle, in sight). None touches scoring.
6. **The new screens' accessibility checks are a suite of their own** (`settings.e2e.cjs`), because the accessibility suite is near its time limit on CI; one page load visits every new screen.
7. **The pale gull in the gale** (coordinator's note): not fixed. The chase camera is already 4.2 m behind; what is missing is contrast (the model's white against white walls under a grey sky), which belongs to the model: darker wing tips or a faint rim. Left for the model engineer.

## Measured in the gale (unit tests on the baked town, `tests/gull/weather.test.ts`)

- Upwind, low over the water and flapping: 100 m made good in 13.9 s (7.2 m/s over the ground), then braked onto the Embankment in 2.2 s, no tumble. At 40 m up, flapping upwind still makes about 4.5 m/s while climbing.
- Downwind, flapping: 42 m/s over the ground after 5 s.
- Hands off from free flight's start: glides down onto the water within 20 s, about 280 m downwind, and floats there.
- Flapping downwind for 150 s with no steering, view level or 9° up: at most 4 m past the edge of the play area (test limit 30 m); the edge turns it back.
- Kiting head to wind over open water at 15 m: hangs within 6 m for 5 s with gusts of ±28%.
- Gust cue: more than three cues in 90 s; at least three in four come true along the gull's actual (wandering) path.

## Tests

- Unit: 266 tests in 29 files pass after the merge. Mine: `weather.test.ts` 10, `coachair.test.ts` 4, `assists.test.ts` 4, `cameraLean.test.ts` 2, `input.test.ts` +3 (pad polling, trackpad steering, the new settings).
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

- Whether the headwind speed-up (0.6) makes the gale too easy upwind: 7 m/s low over the water feels like work without being a wall.
- The default camera lean (50%).
