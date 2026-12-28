# encore: File 9's shot is seen, and the one thing to do is said under the jets

Branch `agent/encore`, 27 and 28 December 2026. Brief: `reports/agents/briefs/encore.md`. Pictures: `docs/screenshots/encore/`.

## 1. The shot (F-14)

**Before.** The careful pilot had his back to the lighter (178°) when she went up, on 20 seeds of 20, because the prompt had just
told him to fly clear. He turned in time for 2.7 to 2.9 of the next four seconds. The literal stranger saw it on all 20.

**What a player sees now.** The torpedo strikes and lies there ("Made in 1944"). The marker and the prompt say where to look, and she
goes up when the lighter has been well inside the picture for 0.7 s, 4 s after the strike at the soonest (`WATCH`,
`Mission9.watching`, `src/gull/game/m9.ts`). After 8 s Commander Merriman remarks on it, once. After 24 s she goes up whoever is
looking. A player who still has not looked 2.5 s later is given a photograph of it, with one line. The camera and the
controls are never taken.

**After.** The pilot sees her at the instant, and for 4 s of 4, on 20 seeds of 20; the wait is about 6 s in place of 4. The
stranger's wait is still 4 s, and File 9 is no longer for him (514 to 602 s; it was 521 to 618). `tests/gull/m9shot.test.ts` holds
it: twenty starts of the lighter's act each for pilot and stranger, all seen at the instant with no print needed, and a gull that
never looks gets the print. The stranger's "after" for seeing it is from those starts of the act, not from whole files; the
whole-file runs give his times.

**The photograph** has the lighter a second and a bit gone up, and in the foreground Private Kulik sitting in his dinghy with
his mug, well clear. That is how the picture says nobody was aboard. It is posed (`Mission9.moment`), taken at the Ready gate, and
kept on the end sheet for everyone who sank her. It stands still, so reduced motion has nothing to flash.

**Light and sound.** Nothing was added. The glow already reaches 240 m across the water and the report is already heard from its
direction, with a caption. A new light would have changed the town's shaders, which are not this agent's.

| seed | pilot sees it at the instant, before | after | pilot's file (s) | stranger, before | stranger's file (s) | F-15: File 9 prompt hidden (s) | File 3 | File 4 |
|---|---|---|---|---|---|---|---|---|
| 1000 | no, 2.9 s | yes, 4.0 s | 556 → 553 | yes, 4.0 s | 562 → 535 | 40 → 4 | 13.4 → 4 | 0 → 0 |
| 8919 | no, 2.7 s | yes, 4.0 s | 552 → 552 | yes, 4.0 s | 567 → 562 | 39.7 → 4 | 15.7 → 4 | 10.2 → 2.6 |
| 16838 | no, 2.7 s | yes, 4.0 s | 560 → 561 | yes, 4.0 s | 521 → 514 | 33.2 → 4 | 0 → 0 | 14.4 → 4 |
| 24757 | no, 2.9 s | yes, 4.0 s | 566 → 570 | yes, 4.0 s | 577 → 574 | 33 → 3.9 | 0 → 0 | 0 → 0 |
| 32676 | no, 2.7 s | yes, 4.0 s | 612 → 613 | yes, 4.0 s | 618 → 602 | 33 → 4 | 0 → 0 | 0 → 0 |
| 40595 | no, 2.7 s | yes, 4.0 s | 591 → 593 | yes, 4.0 s | 604 → 599 | 32.6 → 4 | 0 → 0 | 1.4 → 1.4 |
| 48514 | no, 2.8 s | yes, 4.0 s | 561 → 561 | yes, 4.0 s | 585 → 563 | 32.7 → 4 | 0 → 0 | 0 → 0 |
| 56433 | no, 2.7 s | yes, 4.0 s | 595 → 596 | yes, 4.0 s | 561 → 558 | 33 → 4 | 0 → 0 | 16.7 → 4 |
| 64352 | no, 2.7 s | yes, 4.0 s | 564 → 584 | yes, 4.0 s | 570 → 568 | 39.4 → 4 | 15.7 → 4 | 12.2 → 4 |
| 72271 | no, 2.8 s | yes, 4.0 s | 590 → 586 | yes, 4.0 s | 565 → 549 | 39.6 → 4 | 0 → 0 | 0 → 0 |
| 80190 | no, 2.9 s | yes, 4.0 s | 555 → 561 | yes, 4.0 s | 555 → 538 | 39.9 → 4 | 0 → 0 | 13.5 → 4 |
| 88109 | no, 2.8 s | yes, 4.0 s | 563 → 563 | yes, 4.0 s | 555 → 541 | 39.7 → 4 | 0 → 0 | 0.3 → 0.3 |
| 96028 | no, 2.9 s | yes, 4.0 s | 576 → 576 | yes, 4.0 s | 590 → 586 | 33.1 → 4 | 0 → 0 | 0 → 0 |
| 103947 | no, 2.7 s | yes, 4.0 s | 568 → 568 | yes, 4.0 s | 575 → 575 | 32.6 → 4 | 2.2 → 2.2 | 2.5 → 2.5 |
| 111866 | no, 2.8 s | yes, 4.0 s | 570 → 570 | yes, 4.0 s | 606 → 575 | 39.5 → 4 | 17.9 → 4 | 15.8 → 4 |
| 119785 | no, 2.8 s | yes, 4.0 s | 527 → 533 | yes, 4.0 s | 539 → 536 | 39.6 → 4 | 0 → 0 | 0 → 0 |
| 127704 | no, 2.9 s | yes, 4.0 s | 533 → 532 | yes, 4.0 s | 557 → 549 | 33.1 → 4 | 0 → 0 | 1.4 → 1.4 |
| 135623 | no, 2.9 s | yes, 4.0 s | 543 → 531 | yes, 4.0 s | 544 → 542 | 39.6 → 4 | 17.9 → 4 | 7.8 → 4 |
| 143542 | no, 2.7 s | yes, 4.0 s | 565 → 559 | yes, 4.0 s | 571 → 539 | 39.7 → 4 | 0 → 0 | 17.6 → 4 |
| 151461 | no, 2.8 s | yes, 4.0 s | 587 → 569 | yes, 4.0 s | 589 → 563 | 33.4 → 3.9 | 0 → 0 | 16.5 → 4 |

The seconds are out of the four after the instant.

## 2. Prompts under the jets (F-15)

The jets' warning hid the file's own prompt for as long as it lasted. Now it has the screen for 4 s (`JETS_READ_S`,
`Coach.jetsHold`), and then the file's prompt comes back beside it. Lessons and reminders still wait for the end of the pass.
The helicopters' warning already let the file's prompt through, and still does.

| file | seeds with a warning | longest hidden, before | after |
|---|---|---|---|
| Free flight | 20 of 20 | 0 s: it had no prompt then | 0 s |
| File 1 | 0 of 20: the stranger is home in 97 to 103 s | not met | not met |
| File 3 | 6 of 20 | 17.9 s | 4.0 s |
| File 4 | 13 of 20 | 17.6 s | 4.0 s |
| File 9 | 20 of 20 | 40.0 s | 4.0 s |

"Before" is how long the file had a prompt to show while the warning was on, which is exactly what the old rule hid. It was read in
the same runs as "after". File 9 by the pilot was up to 44 s. No run was struck by a jet. File 1 with a pass forced is held by
`jetsFiles.test.ts`. In free flight the prompt to climb is not shown while the plate says to go low (`src/gull/game/free.ts`).
`openings.test.ts` still has the reading waiting under 12 s.

## 3. File 9 looked at

Played through in the browser with real keys, the interface on, by a script that reads only the prompt and the marker:

| how | what was seen |
|---|---|
| Balanced, 960x540 | the whole file to the end sheet, and once more never looking at the lighter |
| Ultra, 1280x720 | the whole file as far as the last landing; the way out also in rain |
| Performance, 667x375, reduced motion | the whole file, with a real loss in each act (flood, flood, ebb) and "Try again" pressed after each |

The rain was staged through the scene's weather: a file's own weather cannot be chosen by a player.

"Try again" begins the act that was lost each time, with its own clock (14:00, 7:30 and 10:00) and orders.

**Trackpad.** Not flown in the browser. The literal stranger with a trackpad's turning rate finished the whole file on three seeds of
three (8919, 40595, 88109), saw the lighter go up on all three, and waited 4 s.

Found and mended:

- **Lost on the way out, the carbon's photograph said "One lighter, fines, intact" over paper on empty water.** It now says what is
  there (`lostLate`, `src/gull/game/photographs.ts`). `lost_out_before.jpg` is the fault; the mend is held by
  `photographs.test.ts` and has not been photographed.
- **Told to fly clear of the lighter, the player had the marker on the lighter.** It is now where clear is.
- **The first prompt ran to two lines** and, at 667x375, lay over the gull. It is one line.

Seen and left: at 667x375 a prompt over a radio line still covers a good part of the lower screen.

## 4. The cap

`m9_lighter` is in the `budget` suite at 585 calls and 3.78 M triangles on Performance, 2,070 and 14.65 M on Balanced: 10% over
what the suite measured on CI (533 and 3.44 M; 1,882 and 13.33 M). `firstweek` had read 513 and 3.24 M on Performance; the
difference is in the main view and came with the woods merged since. This is taken from the dates, not from a run of the older
build. No other cap was changed.

## 5. The empty plate

With nothing open the plate of orders is put away. Called up with {orders}, or on the full display, it says "Nothing
outstanding". `tests/gull/ordersPlate.test.ts`.

**File 2's drop ring at noon** (item 6): two pictures. Over water the ring and "A drop lands here" read clearly. Over the road
the pale ring shows against the tar, but in that picture Mother's plate covers half of it and the label is hidden, as the
rule has it. Nothing was changed. Over pale paving it has not been looked at.

## 6. Every line added or changed

- Prompt, too near her: "Fly clear of the lighter, back towards her, at the marker."
- Prompt, clear, before the strike: "Keep off. Then turn, and watch the lighter."
- Prompt, struck, not looking: "Turn, and look at the lighter, at the marker."
- Prompt, struck, looking: "Keep your eye on the lighter."
- Prompt, the search: "Fly high, towards the marker. Look for a white line." (was "...a white line on the water.")
- Merriman, 8 s into the wait: "Pilot is looking the other way. There is only the one. One would rather he saw it."
- Merriman, with the photograph: "The pilot was looking the other way. One has enclosed a photograph."
- Photograph: "Off Warfleet, 21.36. One lighter. Pte Kulik clear, with tea."
- Photograph, file lost afterwards: "Off Warfleet, 21.36. One lighter. The rest was entered as weather."
- End sheet, lost on the way out: "Off Warfleet, 21.45 hrs. Paper. One stick, still about."
- Orders plate, nothing open: "Nothing outstanding"

## 7. What is left, ranked

1. Nobody but scripts has played the shot. Watch a person at the wait: whether they turn before Merriman speaks.
2. At the very end of File 9 the closing lines queue: one waited 14.3 s to be read (seed 1000, at 518 s). It is outside the three
   minutes `openings` holds, was not looked at before this work, and was not mended.
3. File 9 on a trackpad and in rain from the start, in the browser.
4. The drop's ring over pale paving at noon.
5. The `padmenus` suite failed once on CI (27 December: a press of the D-pad passed over a row) and passed on the next commit.
   Nothing here touches those menus. It looks like timing, but the cause was not found.

## 8. For the owner (open; built as recommended)

- **D525** The torpedo waits to be watched, up to 24 s. It adds to D438: the shot still cannot miss.
- **D526** Whoever never looked is shown a photograph, and everyone who sank her has it on the end sheet, with Private Kulik in it.
- **D527** The jets' warning has the screen alone for 4 s, then the one thing to do comes back. In every file with jets.
- **D528** With no order open there is no plate of orders. Asked for, it says "Nothing outstanding".
- **D529** A file lost after the lighter has gone up says so on its photograph.

## 9. Handoffs, and anything refused

No `// handoff:` was left. Files outside File 9's own that were changed: `coach.ts`, `free.ts`, `photographs.ts` (a posed print may set
a prop's state and put a mug in a hand), `missionView.ts` (`stage(list, eye)`), one call in `app/game.ts`, and `Hud.tsx`. Nothing under
`src/render/` or `public/geo/` was changed, nothing baked, downloaded or installed. No command was refused.

## 10. For `CLAUDE.md`

- **File 9's shot waits for its spotter, and a warning is not a gag.** After the torpedo strikes, the lighter goes up when she has been
  well inside the player's picture for 0.7 s, or after 24 s (`WATCH`, `Mission9.watching`, `src/gull/game/m9.ts`); one who still has not
  looked gets the posed photograph (`moment`, `momentDue`), taken at the gate and kept on the sheet. A posed print may set a prop's own
  state (`Staged.data`), which `MissionView.stage` draws for the photograph's eye and puts back. The jets' warning hides a file's
  prompt for 4 s only (`JETS_READ_S`, `Coach.jetsHold`); lessons and reminders wait for the end of the pass (`jetsOn`). So a mission's
  prompt must be true with the jets about: free flight's climb gives way to `jets.cue()`. An end print whose place changes during the
  file has a caption for each state (`lostLate`). `tests/gull/m9shot.test.ts`, `coachJets.test.ts`.

## 11. Checks

Type check and lint: exit 0, after the last merge of `lead/b10` (`a3ca467`). Each alone, exit 0: `m9` 34, `m9pilot` 4, `m9view` 6, `m9shot` 25,
`strangerFinishes9` 1, `jets` 49, `jetsFiles` 16, `helicopters` 19, `openings` 11, `turns` 7, `photographs` 27, `story` 16, `text` 6,
`playbill` 5, `coach` 15, `coachair` 7, `coachvoice` 1, `coachJets` 3, `ordersPlate` 2, `farewell` 8, `arrival` 3, `orders` 19,
`ordersDesk` 4, `fieldbookAdded` 1. `m9`, `m9view`, `photographs`, `coachJets` and `ordersPlate` were run again after that merge;
the others before it. One test in `m9` was changed: it allowed 25 s for the shot and now allows 45, because its gull never looks.

CI on the commit before the merge (run 52205190675): every job passed, the eight unit parts and every browser suite, `campaign`, `budget`,
`a11y`, `layout`, `gate`, `settings` and `launch` among them. None of the browser suites was run on this machine.

**What each step costs.** The wait, the prompts and the plate draw nothing new. The photograph is one extra draw, at the Ready
gate on Balanced: 846 calls and 6.9 M triangles once, 0.9 to 3.2 s on this software renderer, before play begins. It is taken in play only
for a player who never looked and whose gate print had not come yet (934 calls, 1.1 s here).
