# firstminute: the first minute of File 1, the marker, the gull, the gates, the small screens

Branch `agent/firstminute`, from `main` at 9e931b4. Brief: ranks 1, 6 and 15, and parts of 5 and 9, of
`reports/reviews/fresh-eyes-2026-12-04.md`.

## What changed

1. **A quiet first minute.** In File 1's lessons the HUD shows the prompt and Mother, nothing else. The orders come in
   once the gull is airborne. The gull's status, the wind and the courier's clock come in when the lessons end (on the
   station roof, or `skipTutorial()`). Each new plate fades in over 0.6 s (`gb-arrive`), with no fade under reduced
   motion. The radio's "again / log" key hints are held back during the lessons and shown for the first two lines after
   them. An alert or a cue still shows at any time. Other files get the whole HUD at once. Plates stay solid, at the same
   sizes and contrast.
2. **The courier's clock starts when the lessons end** (`M1Watch.startClock`, called from the station-roof perch and so
   from `skipTutorial`). Until then he is at lunch with no clock, and nothing is on the HUD. If the ladder sends for him
   during the lessons, his clock starts then. `m1.before_pudding` is now judged on his own clock: the grab must come
   before `watch.billAt`, two minutes before he is back. The m1 pilot tests pass unchanged.
3. **The marker.** It is now a HUD element (`.gb-marker` in `Hud.tsx`, placed every frame by `game.ts placeMarker`)
   instead of the small 3D octahedron. On screen, a yellow pin with a dark outline stands on the target, with the
   distance on a solid plate. Off screen, the plate and a dark-rimmed arrow sit at the screen's edge, pointing the way.
   A pin that would fall under a fixed plate (orders, status) is moved clear and drawn as the arrow pointing to the
   spot. The marker is hidden within 6 m (`MARKER_NEAR`). It is told by shape, outline and the plate, not by colour
   alone. The ring's old arrow is gone; the ring now holds only the noticers.
4. **A gull that reads.** The hero gull's dark rim is wider (`GULL_RIM_PX` 2.2, was 1.25). It also has a soft contact
   shadow: a radial `DataTexture`, no canvas. The shadow lies on the roof, ground or water below the gull, grows and
   fades with height, and is gone above 14 m (`CONTACT_FADE`).
5. **The order follows the bill** in every file. `Mission.carriedOrder()` is the active required objective whose target
   is a drop that accepts the mission item in the beak. `currentOrder()` and `currentTarget()` use it first, so the
   marker, the HUD's ▸ order (`objectives[].current`) and the order notes follow it.
6. **File 1's Ready gate** (`Mission.gateView`, `GullPose.gate`). The camera stands 4.8 m behind the gull and 2.2 m above
   it, on the bearing to (−230, 250), and looks 5° down. The picture is the gull on its nest, the roofs, the river with
   its boats, and Kingswear. It eases back to the chase camera in 0.6 s when play begins, or at once under reduced
   motion. The nest and the perches are not moved. Bayard's Cove itself cannot be seen from anywhere near the nest
   (three rounds of trial shots). The Ready card is wider and shorter in every file: the three lesser buttons share one
   row. Files without a `gateView` keep their old camera.
7. **Title and end sheets.**
   - Locked files are one line each in dark ink: #4a4538 on #e6dfcb, 7.2:1. They were faded to 55% opacity before. The
     reason is said once, above the first locked file.
   - On short, wide screens (at most 760 px high and at least 900 px wide) the title has two columns: files on the left;
     Free flight, Form 7G, Controls, Settings and Credits on the right. At 960×540 and 1280×720 all of those are in view.
   - "Skip to the review" is gone wherever the next sheet is the review. The debrief without an epilogue now has one
     button forward.
   - On the review, the score table comes before the share row. On short screens the sheets are wider, with a one-row
     foot, so the total is not under the buttons.
8. **No bubble without a speaker.** A bark's bubble is drawn only when the speaker is within **40 m** of the gull
   (`BUBBLE_NEAR` in `game.ts`), his head is on screen, and the camera has a clear line of sight to it
   (`world.lineOfSight`). His label (name, ! or ?) and the radio are unaffected.
9. **Fourteen `when` notes corrected** in `story/m1.ts` (5) and `story/m2.ts` (9), against `beats.ts` and `m2.ts`.
   `m2.tagged_grushkov` now says why it is not wired. No line the player reads changed.

## Interfaces others may need

- `Mission.inLessons(): boolean`. It is false by default; `Mission1` returns true until the perch.
- `Mission.carriedOrder()` and `Mission.currentOrder()`. `currentTarget()` now prefers the carried order.
- `Mission.gateView?: { toward: {e, n}; dist; up; pitchDeg }`. Any file can set one for its own Ready gate.
- `M1Watch.startClock()`, `clockFrom`, `backAt` and `billAt`. `m.deadline` is undefined until the clock starts.
- `HudState.lessons?: { orders: boolean }`, `HudState.radioHelp`, and `objectives[].current`.
- `game.ts` exports `MARKER_NEAR` (6 m) and `BUBBLE_NEAR` (40 m).
- `GullModel.setGround(y)`, plus exports `GULL_RIM_PX` and `CONTACT_FADE`.
- The ring's `data-hud="arrow"` is gone; the marker is `[data-marker]` with `data-mode="pin" | "edge"`.

## Numbers

| | Before | After |
| --- | --- | --- |
| Plates in File 1's first second | 7: status, wind, courier's clock, orders, prompt, radio, the radio's key hints | 2: prompt, radio (orders once airborne) |
| Marker at 1080 lines | a 3D diamond about 10 px across | pin about 27×39 px, plate text 16.2 px bold; about 70 px in all |
| Gull rim | 1.25 px | 2.2 px, plus contact shadow (opacity 0.5 on the perch, nil above 14 m) |
| Bubble range | anyone with a label (up to 90 m, or a guard's sight range + 20 m), even behind a roof or off screen | within 40 m, on screen, in sight of the camera |
| Unit tests | 682 | 693, all passing (`tests/gull/carried.test.ts` 7, `m1.test.ts` 4 more) |
| Draw calls | marker octahedron 1 | contact shadow 1 (net nil) |

`npm run typecheck`, `npm run lint` and `npm test` passed (exit 0) before every push. I did not run the browser
suites locally, as the brief said. On CI, the run for 13c44fc was green except `onboarding`. That suite's new
first-second check expected only the prompt, but on a fast machine Mother is already speaking. The check now allows the
prompt with the radio, and nothing else (commit after b018b65).

## The pictures (`docs/screenshots/firstminute/{before,after}/`, 960×540 unless said)

- **fm01 title, 960.** Before: File 1 and five locked files, each with "finish the previous operation…"; Free flight is
  cut off at the bottom. After: two columns. Locked files are one line each, in readable ink, with the reason once.
  Free flight, Form 7G, Controls, Settings and Credits are all in view. The fine print at the foot is still cut off, and
  the card covers most of the screen at this size.
- **fm02 Ready gate.** Before: the gull on a grey roof, with the card covering the middle of the screen. After: the card
  is about 40% of the height instead of 52%. Below it are the river, the boats and Kingswear, with the gull plainly on
  its nest in the lower third. It is not Bayard's Cove (see below).
- **fm03 first second.** Before: seven plates. After: the prompt and Mother's line only. The gull on the nest shows its
  darker rim. (Taken once the gate's ease-out had finished; on this loaded machine that took about 60 s of wall time.)
- **fm04 steering lesson.** Before: a tiny yellow diamond over a chimney. After: a large pin with "81 m" on a plate over
  the station roof, and the orders now up with the take-off done.
- **fm05 title, 1280×720.** Before: Free flight cut off. After: two columns, everything in view including the fine
  print.
- **fm06 debrief.** Before: "On to the review", "Skip to the review", "Try again". After: "On to the review" and "Try
  again".
- **fm07 review.** Before: the table hidden under a two-row foot. After: every score line and the total in view; the
  share row, then a one-row foot.
- **fm08 File 2's opening.** Before: "Magnificent. The finest garrison in Devon." floats over the roofs with nobody under
  it. After: no bubble. The pin and "122 m" stand over the stand, and the contact shadow shows under the gull on the
  church roof.
- **fm09 slate.** The gull reads against the slate, a little better than before; the shadow is under it. The pin's spot
  lay under the status plate, so the marker shows as "123 m" with an arrow, clear of the plate.
- **fm10 river.** The gull read well before and still does. The marker is at the screen's edge, "23 m" with its arrow.
- **fm11 pale quay.** Before: the gull is nearly lost against the pale paving. After: a visibly darker outline
  separates it. The improvement is real but modest. At 7 m up the contact shadow is faint (opacity 0.13), so the rim
  does most of the work.

## New player-facing text (please read)

- "Finish the previous operation to open the next file." Shown once on the title, above the first locked file. It
  replaces "finish the previous operation to open this file" on every locked row.
- The marker's plate: "{n} m", the same as the distance on the orders.

No key letters, no new radio lines, and no story line changed.

## Changes outside the brief's file list

- The e2e suites `onboarding`, `layout` and `settings`, only where the quiet first minute is what they test.
  - `onboarding`: the first second shows the prompt and at most Mother; the orders appear once airborne, and status,
    wind and clock are not shown in the lessons.
  - `layout` and `settings`: they read the status plate, so they skip the lessons first; `layout` also checks it is
    hidden during them.
- `tests/gull/gullView.test.ts`: the hero gull is now two meshes (the bird and its contact shadow).
- `story/m1.ts` and `story/m2.ts`: `when` notes only (item 9).
- `tools/firstminute/` holds the steps that take the pictures. They press buttons through the DOM, because Playwright's
  real click timed out on the loaded machine.

No `// handoff:` markers were needed.

## Left to do, and for the owner to decide

- **Bayard's Cove is not in the first sight.** The nest sits among higher roofs, and the old town hides the cove from
  anywhere near it. To show the cove, either move the nest, which the brief ruled out, or open the gate on a short
  establishing view before settling on the gull.
- **There is no in-game "skip the lessons" control.** The lessons end on the station roof. `skipTutorial()` exists for
  tests and scripts only.
- **The par time (5:00) still counts from the start of the operation, lessons included.** Only the courier's clock
  waits for the lessons to end.
- **Barks beyond 40 m are now unseen**, e.g. File 3's spotter on the tower at 140 m (his label still shows). If a bark
  carries information, it belongs on the radio.
- **The gull on a pale surface** is better, not solved. A stronger rim would start to look drawn on. A fill light on the
  hero gull alone is the next thing to try.
- **The steering lesson's prompt** still says "face the yellow marker". It is still true.
- **Not done:** an e2e check of the marker's placement, and pictures at 1920×1080. Other files' Ready gates were not
  photographed; their camera code is unchanged, and their card is the new, shorter one.

## Lead's note, 8 December

Merged on `lead/firstminute`. Read the code and every picture. Three changes of mine on top:

- **The lessons also end by the gull's own road.** As delivered, a player who never landed on the station roof (a
  returning player flying straight to the cove) stayed in the lessons for the whole file: no status plate, no clock,
  the courier at lunch for ever, and the orders stuck on "Land on the station roof" (that last part is older than this
  round). `Mission1.endLessons(ownWay)` now ends them on the station roof as before, or when the gull comes within
  100 m of the courier's table (`OWN_WAY_M`), or takes anything in its bill. By its own road the station order is
  withdrawn, not ticked, and Mother says one new line (`m1.own_way`), then Standing Order 4 as usual. The coach's
  landing lesson ends with the lessons. Two tests in `tests/gull/m1.test.ts`; two scenes in `narrator.test.ts` that
  place the gull at the cove now start with the lessons over (`briefed`).
- **Bubbles to 60 m, not 40** (`BUBBLE_NEAR`). A figure at 60 m is about 14 px tall at 540 lines and still plainly the
  speaker; the garrison's talk is half the comedy, and a gull scouting from a roof across the cove sits at 40 to 60 m.
  The other two conditions (on screen, in sight of the camera) are what stop a line hanging over an empty roof.
- Two doc comments in `game.ts` put back over their own functions.

New line the player reads: Mother, "Never mind the station, then. Bayard’s Cove is just south of the ferry slip. Find a
roof with a view and scout the sentry." (122 characters.)

Not seen by me in a picture: the own-way path in the browser (unit-tested only), and the marker at 1920×1080.

Later the same day: **the review's time and its par count from the end of the lessons** (`Mission.timedFrom`, set in
`Mission1.endLessons`; `Results.time` is the time from there). A stranger who spends four minutes learning to fly is
no longer over par before the operation begins. One test in `tests/gull/m1.test.ts`.
