# landfall: the first minutes (O-128, parts 1a, 1b, 1c, 1e)

Branch `agent/landfall`, from `lead/b10` 9ef92eb. Part 1d (Coco) is the lead's and is not touched here.
Read in full: the owner's message, the rules, the brief, the bible, and CLAUDE.md's paragraphs on play, the HUD, the radio, the coach and sound; its paragraphs on the town's drawing by heading only.

## 1a. The landing lesson

**Reproduced** (real town, File 1, seed 1000, hands off after the hold, 45 s of flight each, on the code as it was):

| {flap} held 0.5, 1, 1.5, 2, 2.75, 3.5, 4.5, 6 s | Within 25 m of the station's roof | The landing instruction |
| --- | --- | --- |
| Not looking about | at 4.5 to 4.7 s, nearest 17.5 to 26.5 m at about 6 s | **never, at all eight holds**: "steer" stayed up for the 45 s |
| Looking about (0.5 rad each way) | the same | at 4.7 to 5.1 s; once over the roof, "Fly to the yellow marker", then "fly faster" while flying away |

This is wider than the owner's finding (they saw the short holds land): it locks at every hold for a player who never turns the view.

**Built** (`src/gull/game/coach.ts`). A lesson may say when it is for now (`Lesson.atOnce`): then it is shown whatever came before it, and stays until it is done. File 1's `land` does. **Within reach** is 25 m of the roof's marked spot on the plan, with the roof no more than 3 m above the gull (`LAND_REACH_M`, `ROOF_OVER_M`): 25 m at a cruise is about where `{land}`, held, has slowed the gull inside the landing assist's own 18 m by the time it has turned its look; named sooner, the brake stops it short, and from lower down the lesson is the climb. A gull that has been in reach and has the roof beside or behind it is told `You have gone over the roof. Come round with {look} to the yellow marker.`

**The lesson passed over** ("steer", and natural flight's "flap") is ticked off when the landing is done, not repeated: coming round to the roof *is* steering, taught when it matters, and a gull on the roof has shown it can steer (D625).

**The same lock elsewhere:** looked for in every file's lessons. Files 2, 3, 4, 5, 6 and free flight have only optional lessons, which nothing waits behind; Files 7, 8 and 9 have none. The one other case was File 1 in natural flight, where "flap" (optional, but always wanted) stood before "land" as "steer" did: the same rule mends it.

**After:** `tests/gull/firstlanding.test.ts`, 32 tests on the real town: eight holds, looking or not, hands off (told within 3 s of the reach; told to come round once over; never told to fly faster away from it), and the same sixteen then doing as told (down on the roof in under 30 s). The table is at the end of this section.

| {flap} held | Looking about | In reach at | Told to land, after that | Hands off: told to come round at | Doing as told: down on the roof at |
| ---: | --- | ---: | ---: | ---: | ---: |
| 0.5 s | no | 4.5 s | 0.00 s | 7.0 s | 6.6 s |
| 0.5 s | yes | 4.7 s | 0.00 s | 7.4 s | 6.8 s |
| 1 s | no | 4.6 s | 0.00 s | 7.1 s | 6.8 s |
| 1 s | yes | 5.0 s | 0.00 s | 7.5 s | 7.0 s |
| 1.5 s | no | 4.6 s | 0.00 s | 7.0 s | 6.8 s |
| 1.5 s | yes | 5.0 s | 0.00 s | 7.4 s | 7.0 s |
| 2 s | no | 4.6 s | 0.00 s | 7.0 s | 6.8 s |
| 2 s | yes | 4.9 s | 0.00 s | 7.3 s | 6.9 s |
| 2.75 s | no | 4.6 s | 0.00 s | 7.0 s | 6.9 s |
| 2.75 s | yes | 4.9 s | 0.00 s | 7.3 s | 7.0 s |
| 3.5 s | no | 4.7 s | 0.00 s | 7.0 s | 7.3 s |
| 3.5 s | yes | 5.0 s | 0.00 s | 7.4 s | 7.1 s |
| 4.5 s | no | 4.7 s | 0.00 s | 7.1 s | 9.1 s |
| 4.5 s | yes | 5.0 s | 0.00 s | 7.4 s | 8.0 s |
| 6 s | no | 4.7 s | 0.00 s | 7.2 s | 21.2 s |
| 6 s | yes | 5.1 s | 0.00 s | 7.5 s | 18.1 s |

`tests/gull/coach.test.ts`: in the stand-in town the roof is 40 m off, so natural flight's order there is now take off, steer, land, look; "flap" from further out has a test of its own.

## 1b. Snatching

**Reproduced** (the old code, stand-in town): 4 m from a chip, four presses: nothing held, nothing said, no sound. 1 m from it, two presses 0.12 s or 0.3 s apart: "Snatched: Chip", then "Set down: Chip".

**Built** (`src/gull/game/miss.ts`; small calls from `mission.ts`).

- **A miss is answered.** The bird pecks at once (a third of a second, drawing only: `Gull.peckTimer`); when the 0.45 s buffer runs out with nothing taken, the beak is heard to close on air (a sound of its own, `snap`, with a caption), once a second at most; and a word, once in three seconds at most: "Out of reach: the pasty, 4 m to your left." or "Nothing in reach." Not a word about a thing just set down. Nothing through a wall, and nothing a file hides (`nearestItem`, which File 4 answers by compartment).
- **The item is marked** (`itemToMark`, `placeMark` in `app/game.ts`, `.gb-mark-item`): inside 6 m, where the objective's pin goes out, a small ring with a point down to the thing, drawn over the scene so that no bench hides it. Open while out of reach, filled when a press would take it; larger, and named, only when something stands in front of it. It never moves of itself.
- **A second quick press does not drop it.** A press sets the thing down only 0.8 s or more after the snatch and 0.4 s or more after the press before (`meansSetDown`). A delivery is never held back, and near a drop the old rule stands. Rejected: holding the button to set down (nobody would find it, and it is hard on a trackpad and on glass); a second, confirming press (it is the accident); a dearer key of its own (there is none to spare on a pad or the glass).

**After:** `tests/gull/beak.test.ts`, 22 tests: each of a miss, the buffer and the double press on the keyboard, the mouse (the key, and a mouse button given the action), the trackpad, the controller and the glass, each through that device's own code in `InputMap`; the words; the mark.

## 1c. A calmer screen under alert

**Counted** when File 1's sentry first grows suspicious, lunch a few metres off (Balanced, quiet HUD; `docs/screenshots/landfall/`):

| Element | Where drawn | Before, 960×540 | After | Before, 667×375 | After |
| --- | --- | :-: | :-: | :-: | :-: |
| Beak and breath | `Hud.tsx`, status plate | yes | yes | yes | yes |
| Height and speed | status plate (`gb-nw`) | yes | **away** | yes | **away** |
| CONSPICUOUS | status plate | yes | yes | yes | yes |
| Place | status plate (`gb-place`) | yes | **away** | yes | **away** |
| The courier's clock | watch plate | yes | yes | yes | yes |
| Ladder, "Alert: suspicious" | watch plate (`gb-warn`) | yes | yes | yes | yes |
| Stamp, "ALERT: SUSPICIOUS" | `gb-stamp`, from `Mission`'s toast | yes | **to the log** | yes | **to the log** |
| Orders | orders plate | yes | yes | yes | yes |
| Prompt, "Get beak-close…" | coach's `snatch` lesson | yes | **away** | yes | **away** |
| Mother's line | radio | yes | yes | yes | yes |
| The sentry's "?" | the noticers' ring | yes | yes | yes | yes |
| The baker's words | label over her head | yes | yes | covered | yes |
| **In all** | | **12** | **8** | **11** | **8** |

The glass's five buttons are extra, before and after alike. Counted in the browser from the visible elements, and checked against the pictures. A second stamp, "SUSPICIOUS", was queued behind the first (seen in the code's events, not in the picture). The wind was not up in this scene, so its going is held by the unit test alone. Smooth shows the same 12 and 8.

**The danger, and when it has passed** (`src/gull/game/danger.ts`, one test for every file): it is on when a soldier is roused (suspicious, looking into it, searching, sure) or an incident reaches the ladder; it **has passed when nobody has been roused and nothing has happened for 6 s**. Not the rung: the ladder remembers a mistake for the rest of the file, and File 6 stands on "searching" all night. A mere glance has its mark on the ring; a long call is what the player means to do.

- **Each alert once.** `ALERT: SUSPICIOUS` and `SUSPICIOUS` were stamped under a ladder plate that said the same. A banner or a toast that only repeats the rung is marked `rung` and goes to the log; the ladder's plate is outlined for a moment on a new rung (not under reduced motion) and is said once to a screen reader (`data-alert-said`). "SPOTTED", "LINE OF SIGHT BROKEN" and "THEFT DISCOVERED" say something the ladder does not, and stay.
- **A lesson that no longer fits** is put away while the danger lasts, and comes back when it has passed if it still fits and was never learnt; so are reminders, "nearby, get closer", a perch's description and the way to the next order. What is in reach or in the beak is still prompted. An order's own next step stays (`Lesson.pressing`): File 2 `strike`; File 3 `glass`, `tin`, `annex`, `shiny`, `peg`; File 4 `hatch`, `hop`, `tiptoe`; File 5 `circle`, `nose`, `collar`; File 6 `upwind`, `low`, `light`, `ring`. No award comes up in it either.
- **Height, place and wind** are put away on the quiet HUD and fade back; they are still read aloud. A gust on its way is still shown. A player who asked for the full HUD keeps them.

**After:** `tests/gull/danger.test.ts`, 7 tests (the test itself; File 1's lunch lesson away and back; the HUD as drawn, in danger and out of it).

## 1e. Who, and since when

1. "The Soviet garrison came by treaty in 1963, to assist, and has stayed to finish the forms." **(used)**
2. "In October 1962 somebody blinked; it was us, and the Soviet garrison has been assisting since 1963."
3. "Since the Treaty of Torbay (1963) the Soviet garrison has been here as fraternal assistance, which nobody can find the request for."

On the title, under the line that raises the question (`WHO_AND_SINCE`, `src/gull/app/briefings.ts`): the title is where a stranger asks it, and somebody who goes straight to free flight never opens a briefing. The first is used because it says who, by what and since when, and the joke is the forms. The bible has the treaty, 1963, the paper and the assistance; nothing in it is contradicted. It began as "by the Treaty of Torbay": two lines at 960×540, where the `fold` suite then found the last file's row cut off with the campaign complete. Shortened, it still wraps to a second line of three words at 960×540, so it is also taken away once File 6 is done, when the title needs the room for its later files; `fold` and `campaign` pass so. Nothing else on the title is changed. `text.test.ts` holds it.

## Handoffs

- `src/gull/view/gullRig.ts`, `gullModel.ts`: the peck (`GullAnim.peck`).
- `src/gull/app/sound/recipes.ts`, `fx/defs/gull.ts`, `audio.ts` (the sounds made ready first): one new sound, `snap`, −27 LUFS, 4 dB under `grab`; measured, in `docs/sound/effects.md`. It is in the ledger's family "the gull"; no level of any other sound is touched.
- `src/gull/ui/App.tsx`: the title's one line.

## Decisions, built as recommended and open

| | Question | Built |
| --- | --- | --- |
| D625 | What becomes of the steering lesson a player flies past? | Ticked off by the landing; coming round teaches it |
| D626 | What is "within reach" of the roof? | 25 m on the plan, the roof no more than 3 m above |
| D627 | How is a miss answered? | A peck, a tock, and a few words with the distance and the way |
| D628 | When is the item's name on its mark? | Only when something hides the thing |
| D629 | What stops the accidental drop? | Time: 0.8 s from the snatch, 0.4 s from the last press; not a hold |
| D630 | When has the danger passed? | 6 s with nobody roused and nothing happening |
| D631 | Does the full HUD go quiet too? | No: whoever asked for everything keeps it; only the double alert goes |
| D632 | Where does the sentence of 1e stand? | On the title, not in File 1's briefing |

## Checks

- Type check, lint and build: exit 0.
- Each alone here, all exit 0: `firstlanding` 32, `beak` 22, `danger` 7, `coach` 16, `coachvoice` 1, `landlesson` 3, `coachJets` 3, `coachair` 7, `text` 7, `story` 16, `landhold` 10, `roofLanding` 10, `openings` 11, `delivery` 6, `beakfull` 2, `messages` 15, `foley` 14, `sound` 37, `audioLedger` 7, `m1` 16, `m1sugar` 6, `night6` 13, `standdown` 4, `stray1` 4, `m4` 25, `stealth` 32, `keptcolour` 8, `withdrawn` 3.
- CI's first run (cc1f1f0) failed, and rightly: five unit parts, on tests that snatched and set down again within 0.2 s; `layout`, whose staged worst case wanted a prompt during an alert; `fold` and `campaign`, on 1e's two lines.
- **Tests changed for that:** `m1`, `m1sugar`, `night6`, `standdown`, `stray1`, `m4`, `stealth` now wait 0.9 s before setting down (no expectation changed). `layout.e2e.cjs` holds `Mission.danger` off in its staged state, so that it still measures the fullest screen there can be: the prompt with the alert's plates, which play no longer shows together.
- CI's second run (8971ff3, 52577714931): **success**, every unit part and browser suite.

## Pictures

`docs/screenshots/landfall/`: `before-` and `after-`, `balanced` and `smooth` at 960×540, `phone` at 667×375 on Balanced: `suspicious` for each, `near-lunch` (the item's mark) for Balanced and Smooth, `title` after only, and `after-phone-passed`, the plates back. Smooth's were taken under reduced motion.

## Left

- The browser crashed on the last Balanced picture ("Target crashed", at the danger-passed scene; the software renderer on a shared machine). The same scene came out on the telephone's size, so it was not taken again.
- No picture of 1a (it is timing: the table is its evidence), nor of the item's mark behind something: that has unit tests only.
- The devices of 1b are tested through their input code, not on real hardware.
- The Landing page (`src/gull/ui/Landing.tsx`) has the title's tag line and not the new sentence.

## For CLAUDE.md

- **The first minutes have rules of their own.** A lesson whose place is within reach goes before whatever it waited behind (`Lesson.atOnce`, `src/gull/game/coach.ts`): File 1's landing comes up within 25 m of the station's roof, and a gull that has flown over it is told to come round (`COME_ROUND`); the lessons passed over are learnt with it (`tests/gull/firstlanding.test.ts`). A press of `{interact}` that takes nothing is answered (`src/gull/game/miss.ts`: a peck, `snap`, a toast with how far and which way), the thing itself is marked inside 6 m (`itemToMark`; hidden things stay hidden because it asks `nearestItem`, so a file that hides a thing overrides that), and a press sets a thing down only 0.8 s after the snatch and 0.4 s after the last press: a test that snatches and sets down must wait. `Mission.danger` (`src/gull/game/danger.ts`) is the one test of trouble in every file: a soldier roused, or an incident, until 6 s after the last of either. While it is on the coach shows only lessons marked `pressing` (an order's own next step: mark a new one that is), the mission's prompt keeps to what is in reach, and the quiet HUD puts away height, place and wind. A banner or toast that only names the ladder's rung carries `rung: true` and goes to the log: the ladder's plate says it, once.
