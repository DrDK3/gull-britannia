# UI, UX and onboarding: report

Branch `agent/ux`, with `main` merged in (the new gull, the new people, the stealth systems). Scope as narrowed by the coordinator: the owner's acceptance list for "the first 60 seconds of Mission 1" (items a to i), the generic input dispatch and binding labels that list needs, and the stealth systems put on screen. The remapping screen, gamepad, profiles, settings tabs, scaling, assists and the compass are left for a later round (see "Left over").

## What a player now sees

| Before | After |
| --- | --- |
| A dossier of about 170 words before flying | About 74 words (a short text and four orders), the whole dossier behind "Read full dossier", Begin always in view |
| A 14-line controls panel on the HUD | One prompt at a time, with the key drawn as a key cap, up until the player has done the thing. The full list is in the pause menu and on the title screen |
| Mother's lines for a fixed 5 to 8 s (200 to 350 words a minute), teaching five keys in one line | Radio at reading speed (15 characters a second, 3 s at least), one line at a time, queued by priority. `L` opens a log of everything said; `V` puts the last line up again |
| "Take off from the nest [Space]", "release with Q" | No key in any mission, coach or briefing string; text names actions and the interface draws the current binding |
| Radio, toasts, banners, prompts and labels each placed on their own, overlapping | One message system with a slot for each kind, in one HUD grid; labels pinned to the world are placed clear of the fixed boxes and of each other |
| The "Click to fly" card over the gull | The card at the top of the screen, over the sky |
| "0 m" on a roof 16 m up | Height above the river: "Height 15 m" on the nest |
| Nothing of the stealth systems on screen | The operation's clock, the alert ladder, "just a gull" with its reason, who is noticing (a ring of marks by bearing), and on a tagged guard his step, seconds left, whether he is watching and his tell |
| A lost operation saved as done | A Compromised review: not filed, not a best score, opens no file; "Try again" first. A success names its approach |

## The acceptance list

| | Item | Test | Result |
| --- | --- | --- | --- |
| a | Under 10 s from clicking "File 1" to the first possible input | `onboarding.e2e.cjs` | 0.2 s here, from a title screen that has been drawn (see below) |
| b | Briefing of about 80 words; full dossier behind a button; Begin in view | `text.test.ts`; `onboarding.e2e.cjs` at 1280×720, 1024×768, 800×450 | 74 words shown; 140 more behind the button |
| c | One verb at a time, each prompt up until done; a deterministic coach; the full list in the pause menu | `coach.test.ts` (11 tests, flown by the pilot); `onboarding.e2e.cjs` with real keys | take off, steer, flap, land, look, tag, snatch |
| d | Radio at reading speed, queued by priority, never overlapping; log on `L`, repeat on `V` | `messages.test.ts`; `onboarding.e2e.cjs` | 111 characters stay 7.4 s; "Better." stays 3.0 s |
| e | No key letters in mission text; a unit test fails on one | `text.test.ts` reads every string in the mission sources | 13 source files clean; `mission.ts` clean once translated (see handoffs) |
| f | One message system, fixed slots and priorities | `messages.test.ts` (11 tests) | radio, prompt, change of orders, toasts (three at most), alert over banner |
| g | No two HUD boxes intersect, all on screen, at 1024×768, 1280×720, 1920×1080 | `layout.e2e.cjs` | 13 boxes in the busiest state at each size; text 14 px at 720 and 768 lines, 16.2 px at 1080; every plate solid |
| h | axe-core: no serious or critical violation | `a11y.e2e.cjs` on title, settings, controls, briefing, Ready gate, four pause pages, restart confirmation, both reviews | no violation of any severity on the 13 screens |
| i | Ready card clear of the gull (F-1); altitude makes sense on a roof (F-2) | `layout.e2e.cjs` at the three sizes | card ends at y = 224 of 768, gull at 489; "Height 15 m" |

**Time to first input.** From clicking "File 1" on a drawn title screen to flying with the controls live: 0.2 s in the suite here; a separate probe gave 0.41 s (briefing up after 0.27 s, Ready gate after 0.30 s, mouse captured after 0.41 s; of that the game's own work is 0.23 s building the mission). It is three clicks with nothing to wait for. One caveat, measured before the suite let the title settle: a click in the very instant the title appears waited 5.5 s here and 6.1 s on CI, because the title's first frame holds the page while its shaders compile on a software renderer. That is load time, not the path to the mission, but a player on such a machine would feel it; backlog P-1 covers it.

## Tests

- Unit: 134 tests in 16 files pass (`npm test`). Mine are 46 of them in five files: `coach.test.ts` 11, `text.test.ts` 6, `messages.test.ts` 11, `labels.test.ts` 6, `input.test.ts` 12.
- Browser, each run alone here and passing: `onboarding` 44 of 44, `layout` 25 of 25 (run before the last wording fix to one check, which CI has since passed), `a11y` 19 of 19. `gate` (28) and `missions` (42) were last run on CI, where both pass. Five suites, 158 checks.
- `npm run typecheck`, `npm run lint`, `npm run build`: clean.
- CI on `agent/ux`: see the end of this report.

The frame rate of the software renderer on this machine was about one frame every 3.5 s at 800×450 during this work (the guide says a second at 1280×720). The game advances at most a tenth of a second a frame, so the suites that fly in real time are slow here; the onboarding suite therefore steps the game's clock itself while it holds real keys down.

## Interfaces for the others

**A mission teaches something** by listing lessons in `LESSONS` in `src/gull/game/coach.ts` under its id, or by having a `lessons` field (interface `Teaches`). A lesson is `{ id, text, done(m, sense), when?, optional?, air?, nudge?, patience? }`. Text is one short sentence about one verb, with `{action}` tokens. Lessons are tried in order; one that is not `optional` holds back those after it. `sense` tells `done` what the player has been doing since the lesson went up (seconds shown, how far the view turned, time flapping, braking, scouting, with the marker ahead).

**A mission's own prompt** is still `Mission.prompt()`; the coach passes it on when no lesson applies. Write it with tokens: `'{interact} Snatch chip'`.

**A mission says something** as before: `say`, `sayOnce`, `toast`, `banner`. The controller sends each to its slot:

| Mission call | Slot | Rule |
| --- | --- | --- |
| `say` | radio, bottom | reading time; `dur` is ignored. Urgent (said at once, interrupting) when it comes in the same step as a warning banner or a bad toast, or in the last two minutes of `mission.deadline`. An event may also carry `priority: 'urgent' \| 'normal' \| 'flavour'` |
| `banner` with tone `bad` or `warn` | stamp, top centre | an alert: shown at once |
| `banner` with any other tone | stamp | waits for an alert to clear |
| `toast` | feed, under the orders | three on show, repeats merge ("×2"). "Done: …" toasts are dropped: the orders card announces objectives itself |
| `completeObjective`, `setObjective` | orders card | "Done", "Failed" and "New order" notices, one at a time |

**A new action gets a key** by a line in `ACTIONS` (`src/gull/game/actions.ts`) with its default `keys`. Nothing else: the input map (`src/gull/app/input.ts`) is built from the table. A `control` sets the `GullControls` field of the same name; a `press` calls `mission.press(id)`; an `app` action needs an entry in `appActions` in `game.ts`; `{id}` in any text is drawn with its binding. `input.test.ts` adds an action at run time to prove it.

**A new HUD box** goes in one of the grid's columns in `Hud.tsx` and carries `data-hud="name"`: labels then keep clear of it and the layout suite measures it. Nothing in the HUD may be set smaller than 1em.

**Hooks kept** for `missions.e2e.cjs`: `game.startOperation`, `begin('keys')`, `frozen`, `step`, `state`, `mission`, `world`, `waterLevel()`, `toTitle()`, `view`. New: `game.input`, `game.messages` (`hold`, `log`, `view`), `game.coach`, `game.label(id)`.

## The stealth systems on screen

- **The clock**: `mission.deadline` and `deadlineLeft` at top centre while the operation runs ("Courier back from lunch 13.30 · 9:59"); bold, red and marked "!" in the last minute.
- **The ladder**: under the clock while `mission.alert.level` is above calm: a sign, "Alert: searching", and three rungs with the current one filled by `progress`. The mission's own "ALERT: …" banner goes to the stamp slot when it rises.
- **Just a gull**: the status chip shows `conspicuousLevel` in capitals with a shape (○ ◇ △ ▲) and `conspicuousReason` after it.
- **Who is noticing**: `mission.noticing()` as marks on a ring a fifth of the screen's height from the middle, at each man's `relBearing`: "?" growing with `strength`, "!" once he is sure, a dashed edge when he cannot see the gull. The pointer to a marker out of view is on the same ring; marks keep 0.42 rad apart.
- **A tagged guard's label**: the step he is on and its seconds (`stepTimeLeft`), what comes next, "Watching" or "Looking away" with `windowTimeLeft`, and his tell (`telling`) on a yellow strip.
- **The review**: `results.outcome`, `approach` and `alertPeak`. In `onFinished` a compromised result is not added to `done`, cannot be a best score and is not saved.
- **Text**: the Fort parapet's hint and Mother's line on the sentry's round are corrected in `m1.ts`; a covered dispatch gets its own prompt from the coach ("Tug the dispatch. The first pull only knocks the weight off, and not quietly.").

The ring and the raised ladder were looked at only in the staged state the layout suite builds (the noticers are set by the test). I have not seen them arise in a flown run.

## Handoffs: outside my files

1. **`src/gull/game/mission.ts`, not edited.** It still names default keys in `prompt()` (`[E]`, `[F]`) and in one line of Mother's ("Brake with S … hold R"). `tokenise()` in `coach.ts` translates them on the way to the screen, so they are correct for any binding, and `text.test.ts` checks that. Whoever next edits those strings should write `{interact}`, `{eat}`, `{back}`, `{land}`; the translation can then go.
2. **`MissionEvent` radio**: adding `priority?: 'urgent' | 'normal' | 'flavour'` to the type, and a fourth argument to `say`, would let a mission mark flavour (which the queue drops when stale). The controller already reads the field if it is there.
3. **`tests/e2e/gate.e2e.cjs`**: four waits that depend on real frames were given more time (for example 4 s of flight: 120 s to 600 s). No check changed.
4. **`tests/gull/m2pilot.test.ts`** timed out twice here at the default 5 s when the machine was loaded, before the stealth branch's 30 s limit arrived with the merge.

## Left over

- **Remapping screen.** `InputMap` binds, unbinds, reports clashes, keeps Escape for pause and saves with a version (tested), but no screen calls it and the controller never saves bindings.
- **Gamepad.** `readPad` and the pad's default buttons and labels exist and are tested; nothing polls a gamepad.
- **Profiles.** Mouse and keyboard-only work as before. The trackpad profile exists only as labels and a tap rule in `InputMap`.
- **Settings in tabs; text and HUD scale; subtitle size and background; assists; the compass strip; the distance on the marker itself** (the orders card shows it instead). Settings are saved under a versioned key (`gull-britannia.settings.v2`), and that is all that was done.
- **Hold or toggle** for scout and brake: in `InputMap` and tested, with no switch in Settings.
- **The period look in the HUD.** The HUD is still light text on dark plates; the paper slips of the review's Spec 8 were not started.
- **A keyboard-only run of all of Mission 1.** The opening is flown with real keys up to "fly to the marker"; the landing is flown by a script pressing the same keys through the input map, with the view turned for it.
- **Mission 2** has no clock and its lessons (tag, signal, strike) are tested only for the signal.
- **Score** is no longer on the HUD (it read 0 for most of a run); it is in the review.

## Screenshots

In `docs/screenshots/ux/`, headless Chromium with software rendering, all opened and looked at.

| File | What it shows |
| --- | --- |
| `1280x720_03_first_prompt.jpg` | On the nest: one prompt with its key cap, Mother's first line, the clock, the orders, the gull in view |
| `1280x720_04_in_flight.jpg` | Just airborne: the steering prompt, the distance to the station roof |
| `1280x720_05_busiest_hud.jpg` | The layout suite's busiest state: clock in its last minute, ladder at searching, an alert, three toasts, the ring, a tagged guard's label with his tell, prompt and radio |
| `1024x768_05_busiest_hud.jpg`, `1920x1080_05_busiest_hud.jpg` | The same at the other two sizes |
| `1280x720_08_compromised.jpg` | The Compromised review, "Try again" first |
| `1280x720_01_briefing.jpg`, `_02_ready_gate.jpg`, `_06_pause_controls.jpg`, `_07_radio_log.jpg` | The short briefing, the Ready card over the sky, the controls list and the radio log |

In the busiest-state pictures the game was stepped by a script and the gull placed; the noticers on the ring were set by hand.
