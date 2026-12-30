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


---

# Second stage: fewer papers (O-130)

**The rule in one sentence:** the title offers a paper once File 1 is done, or as soon as that paper has something in it.

## The title before File 1 is done

- `papersOffered` (`src/gull/app/papers.ts`) is a pure function of the saves; the title, the results page and the added line all ask it. A first visit has the files, Free flight, Controls, Settings and Credits, and Free flight's line stops at "the harbour in the weather you choose".
- **"Something in it"** is a station fixed, a medal held, a creature entered other than the operative (who is on the book's first page from the start), and for Form 7G a file closed or any seniority, since the service record on it is reckoned from all of those.
- Orders of the day: unchanged. `hasOrders` shows them only when some are issued, and `openOrders` issues none before File 1 is done; "Orders of the day follow File 1." stays.
- **Where things stand:** the order and the column are the same. With two rows gone, Controls, Settings and Credits close up under Free flight rather than leave a hole. That is the one thing that moves, and only for somebody who has never seen it elsewhere.
- The weather card behind Free flight still names the survey, since it is what one finds in the air.
- Nothing is read again or written by any of this. It is worked out when the title is drawn, from what is already in memory.

## After a file

1. **The intercepted report**, as it was (its text untouched), with "On to the results" and "Try again".
2. **One results page**: the grade and how it ended; Mother's debrief with its photograph; the figures; the Committee's remarks; **New on file**, a line each for the medal case, Form 7G and the field book, each a button that opens its paper; any order carried out; the share row. One primary button with the focus on it. Nothing is called "skip".

What moved or went:

- A medal, a citation and a species are now named on the page, and what each says in full is in its paper, one press away. The page used to print it and then the paper printed it again.
- The page lists only medals **new** to the case. The buttons to the case and the book are there when there is something new in them; both are on the title always, after File 1. In the foot, Form 7G stays.
- A first File 1 that is lost offers no Form 7G: there is nothing on it.
- **File 6 when lost:** the brief says the epilogue is never shown then. The game has always shown a lost File 6 two lines of its own (`epilogue.compromised`: the ferry crosses, Voronova closes the file) and none of the ending's. That is kept, at the head of its results, and `papers.test.ts` holds it.
- File 6's credits are at the foot of its results page, after the buttons to share.

## The three small things from stage 1

1. **The telephone's front page** now has the sentence too, under the tag. It is in a file of its own (`src/gull/app/since.ts`), so that page still fetches none of the story. It fits: at 390×844 it is 72 px high, the film's whole frame is still on the first screen, nothing scrolls sideways and the text is 16 px. "Try anyway" was well below the first screen already and goes from 1,904 to 1,988 px down. The `launch` suite's checks of the page pass. In exchange, on a telephone on its side the title inside the game leaves the sentence out: the front page has just said it, and there it pushed File 1 under the fold.
2. **Handoffs** are marked `// handoff: (landfall)` in `gullRig.ts`, `gullModel.ts`, `recipes.ts`, `fx/defs/gull.ts`, `audio.ts` and `App.tsx`.
3. **The item's mark.** Kept as it is. The rule for the HUD is about words, and the mark's name is in the HUD's own type (16.2 px at 1080 lines, 14 px at 667×375). Measured in a browser at 4 m: at 1080 lines 17.8 × 22.7 px, its ring 11.3 px across; at 667×375, 15.4 × 19.6 and 9.7. From the stylesheet, not measured: within reach, or hidden by something, 24 × 31 and 21 × 27. The objective's pin beside it is a filled drop of 27.5 × 38.9 (23.8 × 33.6) with its distance, and hides within 6 m, where the mark takes over; the mark is an open ring. The two cannot be taken for each other. It is not something to press, so the least size of a target does not apply.

## Tests

- `tests/gull/papers.test.ts` (8, exit 0): the rule on the four saves, that it changes none, the added line, two pages for every file won and lost, one primary button on each with the focus, the order of the results, and File 6 won and lost. `text` 7, `story` 16, `playbill` 5, `withdrawn` 3, `medals` 17, `fieldbook` 18, `photographs` 27, `danger` 7, `coach` 16, `card` 11, `lastCarbon` 10, `ordersDesk` 4, `ordersPlate` 2: all pass, exit 0. Type check, lint and build: exit 0.
- `papers` (new browser suite, 44 checks): four saves as an earlier build left them, seeded in the browser. For each: the buttons and their order; every record compared before the title, after it, and after a finished File 1's two pages (byte for byte, or read through and found only added to). Tab reaches every button of the results; at 960×540 the first screenful has the ending, the debrief's first lines and the primary button.
- `papers2` and `papers3` (new; one round, `papersPress.cjs`): every button of both titles and of both pages, won and lost, pressed by the keyboard alone and by a tap alone, at 667×375. As one suite it passed, in 15.6 minutes on a slow runner, so it is two.
- `padmenus` gains a round of the D-pad over every button of the title before and after File 1, the report and the results (105 of 105 on CI). On this machine, with other agents' work running, a tap of the fake pad moved two places and some of the suite's checks failed, the settings' tabs among them, which this work does not touch; on CI's machines it has passed both times.
- `campaign`, `fold`, `a11y`, `a11yends`, `a11yfiles`, `a11ylast`, `book`, `medals`, `launch`: the steps changed, no check taken away. Those that were made of the debrief's own sheet are made of the results; `a11ylast` also holds the epilogue before the debrief and the debrief before the figures; `campaign` that only File 6 has one.
- **The onboarding check** (first possible input, under 10 s) read 5.1, 5.4 and 9.6 s on this branch's three full runs with the same source: the machine, not the game. Nothing was added between the title and that input.
- **CI:** run 52637210145 (the source as handed over) passed whole, the suites touched in 5 to 13 minutes. A later one drew slow machines: `a11y` took 24.5 minutes there and 10.8 before, on the same source and the same checks, every step at half speed. It gained no scan here, but has no room for one. The last run is named in the hand-back.

## Every line a player reads that is new or changed

- "On to the results" (was "On to the debrief", "On to the review", "Afterwards" and "Skip to the review").
- "Debrief", "Afterwards" and "New on file", as headings on the results.
- "Medal case: …", "Form 7G: Citation, …; Reprimand, …", "Field book: …. Badge earned: …", as lines.
- "Nothing this time. The Committee notes the operative’s attendance." (as before, now for the three papers together; "None this time. The case is not going anywhere." and "The operative was looking at the garrison." are no longer said).
- "Added to your folder, now that there is something to put in it: the orders of the day, Form 7G, Form 27G, the medal case and the field book." (Only what the title had not shown is named.)
- Free flight on the title, for a stranger: "— the harbour in the weather you choose".
- The front page: "The Soviet garrison came by treaty in 1963, to assist, and has stayed to finish the forms."

## Pictures

In `docs/screenshots/landfall/papers/`; those with `phone` are 667×375, the rest 1280×720.

- The title on a first visit: `before-title-first`, `after-title-first`, `before-phone-title-first`, `after-phone-title-first`; with File 1 done: `after-title-done`, `after-phone-title-done`.
- File 1 won: `after-file1-won-1`, `after-file1-won-2`, `after-file1-won-2-lower`; lost: `after-file1-lost-1`, `after-file1-lost-2`; and each with `after-phone-`.
- File 6's results with the epilogue: `after-file6-2`, `after-file6-2-lower`. The other way, with a page between: `after-file6-other-way-2of3` (a mock-up made in the page; its third page would be `after-file6-2-lower`). Each with `after-phone-` too.
- The telephone's front page: `landing-390`.

The points and times in them are a file finished by a script, not a flight.

## What is left

- On a telephone on its side the results' foot takes two rows, so little of the page shows at once, as with the sheets before it. "More below" says so.
- Old picture scripts under `tools/` still press "On to the debrief" and "Skip to the review"; they are not part of any check.
- `lead/b10` with the chains, the roofs and Bayard's Cove is merged (64389c3): `EndOfFile.tsx` had not moved there, and the report's new lines come through the record as before.
- No command was refused.

## Decisions, built as recommended and open

| | Question | Built | The other choice |
| --- | --- | --- | --- |
| D664 | A player who has used a paper before File 1 is done? | Sees that paper at once | Hold all of them back until File 1: a cleaner title, and a medal won that cannot be found |
| D665 | The orders of the day and Form 7G? | The same rule for Form 7G; the orders were already held back | Form 7G always there: one empty form on the first screen |
| D666 | How is their arrival told? | One sentence on File 1's results, the first time | Nothing said: they are simply there |
| D667 | Where is File 6's epilogue? | At the head of its results, in full | A page of its own between the two, for File 6 alone (pictured) |

## For CLAUDE.md

- **The title offers a stranger no paper, and a file ends in two pages.** `papersOffered` (`src/gull/app/papers.ts`) decides which of the orders, Form 7G, Form 27G, the medal case and the field book are offered: all once `m1` is done, before that only one with something in it. A new paper on the title goes through it. It decides what is shown and writes nothing. A browser test that wants a paper on a fresh profile publishes a save with something in it. The end of a file (`EndOfFile`) is the intercepted report, then one results page (sheet kinds `intercept` and `review` in `tests/e2e/lib.cjs`): something new earned in a run is a line under "New on file" that opens its paper, not a section or a sheet. File 6's epilogue heads its results. `tests/gull/papers.test.ts` and the `papers` suite hold the pages, the four saves and that no record loses anything.
