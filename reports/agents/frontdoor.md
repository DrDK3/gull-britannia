# frontdoor: the first three screens and the first minute

Branch `agent/frontdoor`, from `lead/polish` at 40e5a36. Brief: S-1, S-2, S-7, S-8, S-12, S-13 and S-15 of
`reports/reviews/fresh-eyes-2026-12-10.md`, the three voices of the first second, and the pale rings. Pictures in
`docs/screenshots/frontdoor/` (960×540 unless named; software rendering, as the review's).

## What a stranger meets now

1. **Loading card** (`f01_loading`). Paper card, a still bar in a few large steps, and a promise a slow machine keeps:
   "seconds on most computers, a minute or so on a slow one". Nothing on it moves.
2. **Title** (`f02_title`, `f18_title_after_file1`, `f18b_title_all_open`, `title_640`, `title_1280`). As the weather
   card (r19) was: the folder is a column on the left, about two-fifths of the width; the town fills the rest, and a gull
   glides beside the camera over it. The view is turned off the harbour by a share of the screen so that the town is on
   the right. On a short, wide screen (600 lines or fewer, 900 px or more across: 960×540) the folder takes three-fifths
   of the width in two columns, the files and the rest, and the view turns further to keep the town and the gull
   beside it. In that layout only the next file to play keeps its line of description, and the locked files' reason is
   for a screen reader only (the dashed rows say it to the eye). Every file and every button is in view at 960×540
   (`f02_title`, `f18_title_after_file1`). At 760 lines or fewer the lesser buttons are named only: Free flight;
   Form 7G | Form 27G; Controls | Settings; Credits. Everything hidden from the eye stays for a screen reader. Where a
   card still has more (the licence lines; 640×360; the staged "all open" picture, in which File 2 is still the next
   file), it scrolls inside its frame with a fade at its foot.
3. **Briefing** (`f03_briefing_m1`): the dossier as before, with the fade at the foot of what scrolls.
4. **Ready slip** (`f04_ready_m1`, `f2_ready_*`). A short slip at the top edge: the stamp and title, the dateline, the
   first order, one row of buttons (Click to fly, Keyboard only, Trackpad, Full screen) and two lines on how to steer.
   It ends 187 px down a 540-line screen; the gull and the file's subject stand below it in every file (camera test).
5. **The first second of File 1** (`f05_first_second`). The gate's view holds until the gull leaves the nest or the
   player looks about (`GateView.hold`). The picture is the gull on its nest beside the prompt, the roofs, the river and
   Kingswear. One voice says take off: the coach ("Hold {flap} to take off."). Mother now just says hello, and the slip
   says "Take off from the nest" before the player starts.
6. **The first minute.** The HUD is quiet by default (`f48b_hud_quiet_settled`):
   - the status plate is one line (beak and payload, height) with the place under it;
   - the order in hand is on one line, with "+N more · {orders}" under it;
   - the wind plate shows only when the wind is worth a decision;
   - the courier's clock and the radio stay as they were.

   A new order brings the whole bill for 8 s (`f48_hud_quiet`, staged just after take-off). `{orders}` (O, pad button
   10) calls the whole bill up for 8 s or puts it away (`f48c_bill_called`).

## What changed, finding by finding

**S-1 (the game hides until the third screen).**
- Title as above (`App.tsx`, `gull.css`, `game.ts titleCamera`).
- The loading card's promise is now honest.
- File 1's first sight is held into the first second (`GateView.hold`, `m1.ts`; `game.ts gateHeld`). The gate view is
  kept until the gull is airborne or scouting, or the look turns by more than 0.03 rad. The scene then glides to the
  chase camera over 0.6 s, or cuts under reduced motion.
- No spawn moved.

**S-2 (the HUD is never quiet).**
- `settings.fullHud`, default off. Settings, Display: "Full HUD: every plate, all the time".
- Quiet mode, in `Hud.tsx`:
  - The status plate is one line. Speed, the "just a gull" chip when it says nothing, and the town after a long place
    name go to `.gb-sr`.
  - The orders show the current order and "+N more · {orders}". The full bill shows on any order note, on `{orders}`
    for 8 s, and always with the full HUD.
  - The wind plate appears when the wind is worth a decision (`HudState.wind.worth`, `game.ts`): a gust coming;
    sheltered in the air; 25 kn or more; kiting; a kiting wind with the gull facing it; or the kite lesson on. It holds
    for 3 s after the last reason. Otherwise the wind is an sr-only `role=img` with the same label.
- Every tell, alert, banner, prompt, noticer and toast is untouched.
- A screen reader reads the same text as before: what is hidden is visually hidden, not removed.

**S-7 (File 6's gate looks like day).**
- Measured rather than changed: the gate and play two seconds in are the same picture (`f2_ready_m6` against
  `f2_m6_two_seconds_in`). The light, the lamps and the lit windows are the same. `lampLight` reaches the scene at the
  gate, and `applyWeather` reruns when it changes.
- What reads as "day" is the low sun (about 3° up at 21.04 BST, `skyRate` 1.6) lighting the east-facing fronts that the
  gate looks at. The review's dusk pictures (r31, r47) look the other way, or over the water.
- I searched for a gate facing the sunset and the College. From the Royal Castle's roof nothing is in plain view to the
  north-west (`gatesearch.ts`: "found nothing" for five aims). Only a cramped view north works.
- The owner's decision is below.

**S-8 (File 3's first sight is a roof).**
- `m3.ts gateView`: 12 m above and 12 m behind the gull, looking over the houses into the Boat Float at low water. The
  gull and nest are at the foot, the dry Float and its boats in the middle, and the river beyond.
- The search now insists the line to the mud clears the grid by 1.5 m (`CLEAR=1.5`). The first attempt passed the grid
  test, but the picture showed the mud behind a house, because the drawn houses stand a little proud of the grid.
- The camera test's File 3 subject is the far mud (−315, 410).

**S-12 (one lesson for ever).**
- `coach.ts`: a lesson may now say its words for `showFor` seconds, then rest. It returns only where its `spot` holds,
  after `restFor` seconds, at most `returns` times.
- The kite lesson: shown for 8 s, then back only when kiting or facing the wind (within 0.5 rad); at most 3 times, 30 s
  apart.
- The call lesson: shown for 8 s.
- Time is `m.elapsed`, so it stays deterministic. Tests are in `coachair.test.ts`.

**S-13 (small layout faults at 960×540).**
- The place line: the town is dropped when the place's name is long (it stays for a screen reader).
- The title's foot: fits at 960×540 (above).
- Cards that scroll (title, pause, weather, briefing body): a sticky fade at the foot of what is visible
  (`.gb-card::after`, `.gb-sheet-body::after`). The sheet body has padding at its foot, so the last button is clear of
  the footer.

**S-15 (the phone page has no picture).** `Landing.tsx`: one picture under the title, `shots/01_over_dartmouth.jpg`
(61 KB), `fetchPriority="high"`, with a caption. The other two pictures stay further down. `f50_landing_phone`, 390×844.

**Three voices in the first second.** Mother's opening line lost "Take off when ready." (`story/m1.ts`, `cast.ts`).

**The pale rings.**
- They were the drop marker (the only white ring in the scene): where a drop would land, drawn at the gull's feet on a
  perch, under it on the water, and ahead of it in flight.
- It now shows only in flight, with something to drop, from 3 m or more (`game.ts`). Red ON TARGET is unchanged and
  still shows everywhere.
- For its first 8 s in the picture in each file (operation time), the ring carries a plate: "A drop lands here"
  (`DROP_HINT_S`; the same anchored plate as ON TARGET, in the plate's plain ink).
- The lead, at the merge: no plain ring and no label during File 1's lessons (a drop is not one of them, and the label
  came up beside the first steering lesson); the label only while the ring itself is in the picture and clear of the
  radio's plate (it had stuck to the screen's edge, or sat beside a ring hidden under the plate), and the 8 s count only
  the time it is shown.

## Interfaces others need

- `GateView.hold?: boolean` (`mission.ts`): keep the gate's view into the first second. Use it only where the first
  second's plates stand clear of the gull. The camera test checks that the gull sits above the radio (y > −0.62) and
  beside or above the prompt.
- `Lesson.showFor`, `spot`, `restFor`, `returns` (`coach.ts`), for an optional lesson.
- `settings.fullHud`; action `orders` (key O, pad button 10, on the remapping screen); `HudState.bill`;
  `HudState.wind.worth`.
- `tests/gull/cameraFrame.ts`: `SLIP` (the Ready slip: |x| < 0.56, y > 0.3, measured), `underSlip()`, `GULL_BAND`.
- `tools/frontdoor/gatesearch.ts`: searches a gate view (`LOW=1`, `HIGH=1`, `CLEAR=<m>`). `tools/frontdoor/run.sh`
  takes the round's pictures.

## Handoffs (outside the brief)

- `src/gull/game/actions.ts`: the `orders` action.
- `src/gull/game/mission.ts`: `GateView.hold`.
- `src/gull/game/story/m1.ts`, `story/cast.ts`: Mother's first line.

All are marked `// handoff: (frontdoor)` where the file takes comments.

## Checks that changed, and why

- `tests/gull/camera.test.ts`: the Ready slip is now short. Subjects and gull must be clear of `SLIP` (it was "the
  upper half"). A held gate must keep the gull clear of the radio and prompt. File 3's subject is the mud.
- `tests/gull/input.test.ts`: the free pad button used by the test moved from 10 to 16, because 10 is now `orders`.
- `tests/e2e/onboarding.e2e.cjs` d: Mother's opening is matched by "on the nest" and must not say "take off".
- `tests/e2e/launch.e2e.cjs`: the phone page's pictures include the hero.
- `tests/e2e/padmenus.e2e.cjs` p2 and p7: on a short screen Form 27G and Settings share a row with Form 7G and Controls.
  The D-pad reaches them by going down and then right.
- `src/gull/view/gullScene.ts`: the glide from a gate starts only when the gate was over this gull (within 40 m).
  Otherwise it cuts. The budget suite's File 6 view had kept File 1's held gate (574 draw calls against a cap of 520).

## Verification

Run on the final tree (0a096f1 plus pictures and this report), each to a log and judged by its exit code:

- `npm run typecheck`: 0.
- `npm run lint`: 0.
- `npm test`: 0, with 89 files and 857 tests passing (four new tests in `coachair.test.ts`).
- `npm run build`: 0.

Browser suites, run here one at a time:

- `layout`: 37 of 37.
- `onboarding`: 47 of 47.
- `gate`: 28 of 28.

CI ran every suite at 30dbc90 and all passed. The earlier run at de2820e failed two suites, both fixed:

- `budget`: File 6's view kept File 1's held gate; fixed in `gullScene.ts`.
- `padmenus` p7: Settings now sits right of Controls; the check now steps right.

The run at 0a096f1 failed one check, padmenus p2 ("up comes back to File 1"). The suite runs at 800×450, where the
two-column title sent the D-pad across the columns. The two columns now start at 900 px across; padmenus here: 99 of
99.

The pictures (all looked at):

- At 960×540: the loading card; the title before and after File 1, and with all files open; File 1's briefing; every
  Ready gate (m1 to m6 and free flight); File 1's first second, its first steering lesson and its first landing; the
  quiet HUD just after take-off and settled; the bill called up; the busiest HUD, quiet and full; the pause card and its
  settings; the weather card.
- The phone page at 390×844.
- The title, File 1's gate and the quiet HUD at 640×360 and 1280×720.

What I saw, briefly:

- The slip is one row, with two lines under it.
- Every gate has the gull below the slip.
- File 3's gate shows the beached boats in the dry Float in the middle of the picture.
- The quiet HUD is three small plates, the radio, and an order on one line with "+2 more · O".
- The phone page has the picture under the title.
- The drop label "A drop lands here" was confirmed in the page's state (`hud.drop = {onTarget:false}`, the plate
  visible); my one picture of it was taken before the HUD mounted.

## Load time

`node tools/measure-load.cjs <url> 3`: time to the title, software rendering, with other agents' browsers on the same
four cores.

| Build | Runs (ms) | Median |
| --- | --- | --- |
| Base (`lead/polish` at 40e5a36) | 25 929, 20 942, 19 773 | 20.9 s |
| This branch | 18 510, 17 659, 19 842 | 18.5 s |

The difference is noise; nothing on the path to the title got heavier. The phone page's new picture is 61 KB.

## What is left

- File 6's gate (owner's decision, below).
- The busiest HUD (`f49_hud_busiest`) is still busy: alert, banner, two toasts, noticer card, wind with a gust, and the
  bill shown by an order note. Each is a real tell. The quiet mode helps only once they pass.
- On the two-column title (960×540) the D-pad moves by position: down from File 1, while the files below are locked,
  can go to the right-hand column. Every button is reachable; a pad player may want an explicit order there.
- At 640×360 the title and the pause card cannot fit; they scroll, with the fade.
- Screenshots are staged with `game.frozen`, so radio lines and order notes do not run out by themselves in the
  pictures. `f48b` steps the message clock by hand to show the settled state.
- A shared-scratchpad note: early on my `cp -r dist dist-before` landed inside another agent's `dist-before` folder in
  the shared scratchpad. Everything of mine since then is under `scratchpad/frontdoor/`.

## For the owner

1. **File 6's gate.** It already shows the light play has. To make the first sight a dusk, either start File 6 a few
   minutes later (`m6.ts` start time, or a faster `skyRate` in the first seconds), or turn the gate to the water with
   the town lit behind. Both change File 6 rather than the front door.
2. **Quiet HUD by default.** The quiet HUD is the default; testers who want everything tick "Full HUD".
