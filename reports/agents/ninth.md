# Agent `ninth`: the ninth review's rows in the game's logic

Brief: `reports/agents/briefs/ninth.md`. Branch `agent/ninth`, from `lead/small22` 6ab871c, `origin/main` 6b132fd
merged in. No scenery, no ground, no bake, no dependency.

| Item | State |
| --- | --- |
| 1. The tails under 25 s (Z-2) | **Built** |
| 2. File 8's waits have a view (Z-7) | **Built** |
| 3. File 7 opens clear of the mizzen (Z-23) | **Built** |
| 4. The two long stands (Z-10) | **Built**, both |
| 5. File 3's second sitting has a middle (Z-11) | **Built** |
| 6. A print's words never cover the prompt (Z-12) | **Built** |
| 7. The optional orders can be done (Z-13) | **Measured**: all three can; one order's words changed |
| 8. Z-17, Z-18, Z-19, Z-8 | **Built** |

## 1. What changed, and what a player sees

**1. The tails (D193).** From the last order that is not optional to the sheet. "Before" is one start (seed 1000)
at 6ab871c; "now" is the longest of the starts in section 3.

| File | Before | Now |
| --- | --- | --- |
| 1, and its second sitting | 7 s, 7 s | 7.2 s, 13.8 s |
| 2 | 24.4 s | 23.0 s |
| 3, and its second sitting | 39.8 s, 38.4 s | 24.5 s, 24.5 s |
| 4 | 32.5 s | 22.6 s |
| 5 | 17.0 s | 17.0 s |
| 6 | 29.5 s | 24.0 s |
| 7 | 21.4 s | 24.3 s |
| 8 | 17.5 s | 17.6 s |

- *File 3*: with the tin home the party calls and walks faster (`PIECE_HOME`, `TIN_HOME`, `m3watch.ts`), and
  `Mission3.tickLastWords` ends the file when the skipper is named and the turn about the list is read. Two lines of
  the second sitting are shorter ("Mr Tozer is going up with them again…", "They've typed the list afresh…").
- *File 4*: the Marshal comes on at a brisk walk once the wheel is home (`MARSHAL_HOME`), and the sheet waits for his
  leave to be read, not for the end of his drawn scene.
- *File 6*: the last train goes 13 s after the ring (`TRAIN_AFTER_RING`), or 8 s after the ferry, and not at 22.48;
  Mr Widger offers his chip 2.5 s after the ring, not 9.
- *File 7*: Mrs Wimbush's "Well done, dear. I shall want a bath." is passed over when the lead is home before it is
  due. It is colour. With it one start in eight took 29 s. Files 2, 3, 4 and 7 show the sheet 1.5 s after the last
  word, not 3.

**2. File 8's gun (D194).** `GUN_VIEW` (`m8.ts`): while the prompt says "Wait" and the gull is at the 64-pounder, the
camera is held on the seaward side with the gun, the gull and the doorway in it. It goes at "Go".

**3. File 7's opening.** `Mission.restAside()` (0 by default) moves the resting camera to one side of the gull.
File 7 asks for 1.75 m on the Dorothy May's wheelhouse (`REST_ASIDE`), and the mast is off the picture.

**4. The long stands (D195).**
- *File 5*, 139 s: Kulik, on the tower's ladder, folds his net; when it is folded the prompt says so and asks for the
  long call, which makes him lose count and begin again. His net then falls two seconds later in the circle. Not
  called, it falls when it always did, so nothing is harder. The call is no incident. No prompt now stands for 75 s
  before mid-river. The longest single prompt in the file is now 86 s: the flight home with the canister, not touched.
- *File 6*, 61 to 160 s: with the gull settled beside Mrs Wimbush the mission's clock runs five times faster (`RUN_ON`)
  until eight seconds before the broadcast. The longest the stranger now sits there is 47 s (twenty starts). The prompt says so, and taking off puts it back to its own pace.

**5. File 3's second sitting (D196).** The tin has been polished for its shelf at the College. The nest does not take
it so: it goes under the Embankment wall, onto the ledge, for nine seconds on the weed; then it is dull and the
tower's glass goes over it. A fourth order, "Take the shine off the tin". The stranger is home at 63 to 75 s, where it was home at about
43. The ledge gives the gull its breath back, because a spent gull could not climb from there to the nest (section 5).

**6. A print over the prompt.** On a screen of 620 lines or fewer the wind plate gives way while a print is up, and the
print's plate ends above the prompt. Words that do not fit whole are left out; they are in the file.

**7. The optional orders (D197).** The blessing's order now says "with Borovsky aboard", which was always the rule and was
said nowhere. Nothing else changed.

**8. Small ones.** Z-17: `Mission.wayPrompt()`, said by the coach only when no lesson, action or reminder is; File 1
uses it from lunch to the cove. Z-18: at 960×540 "Best:" goes to a screen reader only, and the rows are 6 px apart.
Z-19: a cast print the Ready gate had no time for is aimed again when it is taken (`Photographer.asNow`); Captain
Chaikin's was aimed at the berth he had left. Z-8: the survey's pin goes from the Memorial Engine to the North
Embankment and then to St Saviour's tower (`next`), which takes a stranger past the park's battery high enough for
its radar. It wakes at about 82 s. The Old Battery is found at 362 s, inside the 317 to 382 s of
`reports/agents/finder.md`.

## 2. Interfaces

`Mission.restAside()`, `Mission.wayPrompt()`, `Photographer.asNow(print)`, `Mission6.clockRunsOn`,
`Mission3.dulled` / `needsDull()` / `onLedge()`, `M5Watch.netFolded()` / `heardCall()`, `Stranger.tail` and `TAIL_S`
(`tests/gull/stranger.ts`), `theChip` (`tests/gull/m6pilot.ts`).

## 3. How it was verified

**The literal stranger, on the review's starts** (a throwaway probe, not in the repository):

| File | Finished | Tail, shortest to longest |
| --- | --- | --- |
| 1 | 20 of 20 | 7.1 to 7.2 s |
| 1, second sitting | 19 of 20 (80190 compromised) | 7.1 to 13.8 s |
| 2 * | 20 of 20 | 22.1 to 23.0 s |
| 3 | 20 of 20 | 19.5 to 24.5 s |
| 3, second sitting | 19 of 20 (32676 compromised) | 11.8 to 24.5 s |
| 4 | 20 of 20 | 22.6 s |
| 5 * | 20 of 20 | 16.9 to 17.0 s |
| 6 * | 20 of 20 | 24.0 s |
| 7 | 20 of 20 | 17.9 to 24.3 s |
| 8 * | 20 of 20 | 17.5 to 17.6 s |

Files marked * were flown before the last merge of `main`, which brought Kingswear's new bake; the others after it. On
the merged head they rest on CI, whose tests fly fewer starts of Files 2, 5 and 6. File 3's second sitting finished 19
of 20 before my work too. Free flight: the battery woke on six starts of six, all six the same flight.

**Pilots that try for the optional orders, twenty starts each**: File 6's blessing 17 and chip 17 (the three misses are
the pilot failing to land on the shelter, before either order comes up); File 7's "clean" 14.

**File 3's second sitting, the pilot that knows it**: 20 of 20, in 146 to 157 s.

**CI** run 51387537538, on the merged head a3257de (and 51374999533 on b348372): every job passed (type check, lint, build, the unit tests in five
parts, every browser suite). An earlier run (51347632384) failed two: File 7's tail of 29 s, which was mine and is
mended, and `gate`, where the browser did not give the mouse capture ("no capture given"); it has passed on each run since
with nothing changed for it. The `fold` suite also passed here, 49 of 49.

## 4. Pictures

`docs/screenshots/ninth/`, 960×540, each before and after on both presets.

- `cabinet_*`: the rows and the grades. `print_*`: a print over the prompt in File 1. `chaikin_*`: the captain's print,
  open water before. "Before" is the build of 6ab871c. The two prints were put up by a script, not met in play.
- `m7_opening_*`, `m8_gun_*`: "before" is this build with the new camera rule switched off.
- The review's own fault, words over the prompt, does not show in `print_before`; the `fold` case is what holds it.

## 5. What is left, and what I found

- **A gull gets no breath back on its feet (D198).** `Gull.breathe` runs only in the air, so a gull that lands spent takes
  off spent and climbs at about 1 m/s. I gave it back on File 3's ledge only. The general change touches every scripted
  flight.
- **A place where take-off fails**: on the bank's roof at (-327.6, 345.6, 12.7) the stranger held {flap} for six minutes
  without leaving. No route leads there now. I did not look for the cause.
- File 6's pilot misses the shelter on three starts of twenty (seeds 56433, 72271, 88109). It did the same
  at 6ab871c, before my work.
- File 6 still has a prompt that stands for up to 145 s: "Fly low to the marker", into the gale. It is a flight, not a
  wait, and I left it.
- Nobody has played any of this by hand from end to end.

## 6. For CLAUDE.md (proposed)

- **After the last order the sheet comes within 25 s** (`TAIL_S`, `tests/gull/tails.test.ts`; `TAILS=all` flies every
  start). A file that gains a last line gives one up or walks its scene faster (`MARSHAL_HOME`, `TIN_HOME`, `ENDING`).
- **File 6's bullet**: the file ends 22.5 s after the ring, and the last train goes 13 s after it, not at 22.48.
  Beside Mrs Wimbush the clock runs on (`RUN_ON`): nothing may be scheduled before the broadcast that a player
  sitting there would need real seconds for.
- **File 3's bullet**: in the second sitting the nest does not take the tin until `dulled`; `homeKey` is silent there.
- **A resting camera with something behind it uses `restAside`; a wait with nothing to see uses `closeView`.**

## 7. For the owner

1. D193: Is 25 seconds from the job done to the sheet right?
2. D194: At File 8's gun, do you mind that the view is held while you wait?
3. D195: Does File 6's clock running on beside Mrs Wimbush feel like time passing, or like a trick?
4. D196: Is the trip under the wall in File 3's second sitting worth its twenty seconds?
5. D197: Should the optional orders be easier?
6. D198: Should a gull get its breath back when it stands still?
