# Agent photographs: the file's photographs (S-3, S-14) and the close camera (S-10)

Branch `agent/photographs`, from `origin/main` at 8912361, with `origin/main` merged at 31a1901 (landmarks2, dusk) and again at the end (figures2, people beside the camera, the flight correction, File 6's sunset).
Pictures are in `docs/screenshots/photographs/`. The step files and their maker are in `tools/photographs/`.

## What a stranger now sees

- **The people in the file have faces.** The first time one of a file's two or three people matters, their surveillance
  print slides into the left column under the status plate for about five seconds. "Matters" means the gull is within
  40 m with a clear line of sight. The print is black and white, with a white border, a little askew, a paper clip and
  a typed caption. Under it is one line in their own voice.
  - Borovsky's print: "Subject: BOROVSKY, Pte. Sentry. With tea." Under it: *Pte Borovsky: "Beautiful. Like Odessa, but
    wetter."*
  - Each print is taken from in front of its sitter, where the sitter faces a way.
- **Every intercept carries a print** of where the file ended, as the file left it: Borovsky standing by the table,
  the stand, the Dorothy May, S-197, the Floating Bridge, the harbour mouth. The caption differs between the two
  endings ("One dispatch short." and "Nothing missing.").
- **The debrief's reveal sits beside a print of what it reveals.** This applies to four files: Sandquay's berth, the
  Boat Float, the College, and the room above the Pannier Market.
- **Form 7G keeps this visit's prints** under each file: "Photographs attached (this visit only)".
- **On the ground or the water the camera comes down to her.** When the gull stands, walks or swims, the chase camera
  eases in to about her height, 2 m back, and she fills about a fifth of the screen. Before, it was about a tenth or
  less. It eases out again on take-off, and cuts under reduced motion.

## New player-facing text

Every caption ends with a full stop. None has an exclamation mark or a key letter, and each is 70 characters or fewer
(tested). Each line is under 140 characters (tested).

| File | Print | Caption | Line |
| --- | --- | --- | --- |
| 1 | borovsky | Subject: BOROVSKY, Pte. Sentry. With tea. | Pte Borovsky: Beautiful. Like Odessa, but wetter. |
| 1 | clerk | Subject: WIDGER, Mr. Finance Section. Lunch in progress. | (the clerk): I shall minute this. |
| 1 | courier | Subject: UTKIN, Lance-Corporal. Courier. Less lunch. | Utkin: Good day, madam. I should like one pasty, if you please. |
| 2 | voronova | Subject: VORONOVA, Lt. Adjutant. Good at her job. | That one has been on the same chimney for nine minutes. Gulls do not have nine minutes. |
| 2 | marshal | Subject: the MARSHAL. Greatcoat. June. | — |
| 2 | grushkov | Subject: GRUSHKOV, Col. Commandant. Six rows of ribbons. | Wind. It was wind. Write that down. |
| 3 | skipper | Subject: TOZER, master of the Dorothy May. Not leaving her. | Tide was wrong for parades. Could have told them. |
| 3 | sorokin | Subject: SOROKIN, Sgt. Binoculars. | Yellow leg. Yellow leg. Pink leg. That is a different sort. |
| 3 | photographer | Subject: Kommandatura photographer. Also on duty. | — |
| 4 | wimbush | Subject: Mrs WIMBUSH (herring gull). Heavy lifter. | I’ve been saving this since Tuesday, dear. |
| 4 | borovsky | Subject: BOROVSKY, Pte. Anti-Gull Section (strength: one). | I have a net. I have never been so unhappy. |
| 4 | marshal | Subject: the MARSHAL, inspecting. | I was a private once. I also blamed birds. |
| 5 | wimbush | Subject: Mrs WIMBUSH, with the wheel. | Walk it, dear. Nobody flies a tin. |
| 5 | oberst | Subject: OBERST (dachshund). Carries the post. | Krull: Oberst. Sitz. …Not you, Colonel. The dog. |
| 5 | skipper | Subject: TOZER, fisherman. Held for exchange. | — |
| 6 | mother | Subject: YEO, Third Officer, WRNS (retd). Known as Mother. | The Committee has no preference, provided the result is the same. Neither, this evening, have I. |
| 6 | pinhay | Subject: PINHAY, Mr. Keeper of the boom. | Greased every Friday since 1940. Nobody asked. Nobody said stop. |
| 6 | chaikin | Subject: CHAIKIN, Capt. Commanding S-197. Not amused. | There is no bird. There cannot be a bird. We are a submarine. |

The speaker's name on a line is the cast's own (`cast.ts`).

End sheets (complete / compromised):

- File 1: "The table, Bayard’s Cove. 13.30 hrs. One dispatch short." / "… Nothing missing."
- File 2: "The reviewing stand. Parade dismissed, in part." / "… Parade concluded as ordered."
- File 3: "The Dorothy May, low water. Tin recovered." / "… Tin removed."
- File 4: "S-197 alongside, Sandquay. One wheel short." / "… Complete."
- File 5: "The Floating Bridge. One fisherman returned." / "… One fisherman returned, regardless."
- File 6: "The harbour mouth. S-197 at the boom." / "… S-197 outward bound."

Debriefs:

- File 1: "Sandquay. Berth reserved: S-197."
- File 2: "The Boat Float. Every boat on the list."
- File 3: "The College. Mr Tozer within, with flask."
- File 5: "The Pannier Market. The room above it. Tuesdays."

Interface text:

- "Developing" (a print not yet back).
- "Photographs attached (this visit only)" (Form 7G).
- For a screen reader, once and politely: "Photograph. {caption} {speaker}: {line}".

## How it works

- **When a print is due is game logic** (`src/gull/game/photographs.ts`, DOM-free, tested).
  - The `Photographer` is a mission watcher. Every 0.25 s of operation time it looks for a cast member the gull is
    within 40 m of with a clear line. It does not look while the mission is not running or during File 1's lessons.
  - It sends at most one print every 15 s, each person once, as a `{ type: 'print', print }` mission event.
  - It also plans every shot from the height grid: a bearing that has a clear line to the subject and an eye above the
    roofs, with an overhead shot as the fallback. A portrait is taken from the sitter's front where they face a way.
  - `endPrints(outcome)` gives the end sheet's print and the debrief's.
  - No file plays or scores differently.
- **Taking a print** (`GullScene.takePrint`, `src/gull/view/gullScene.ts`).
  - It draws the scene once from the shot into a 480×320 corner of the screen's own buffer, before the frame's own
    drawing covers it. It hides the HUD's world props (cones, rings, the Wing's box) and, except on end sheets, the gull.
  - The pixels come back through a pixel buffer behind a fence, so nothing waits for the graphics card. The game polls
    the fence each frame and develops the print when it is ready, two or three frames later.
  - The camera is restored and the town's detail, sun and water follow it again on the next frame.
  - It touches neither `applyWeather` nor the sky.
- **Developing** (`src/gull/app/darkroom.ts`): panchromatic grey; an exposure from the frame's 2nd and 98th percentile
  (so evening files print; the stretch is at most four times); a film curve; hash grain; a vignette; warm paper. Then a
  JPEG data URL at quality 0.62, which is 10 to 29 KB.
- **When prints are taken** (`GullGame.takeDue` and `stepPrint`, `src/gull/app/game.ts`).
  - Cast prints are taken at the Ready gate once four frames have been drawn there.
  - A cast print still untaken when it is due in play is taken then; that costs one print's drawing.
  - End and debrief prints are taken as the sheet comes up, and show "Developing" until they are back.
  - A print in play waits while any rung of the alert ladder is up, a stamp (an alert or a banner) is up, anyone is
    noticing the gull, or File 1's lessons are running. A print already up gives way at once when one of those comes.
  - On a screen under 520 px high it also waits for the radio and the prompt at the foot, and gives way to them.
  - While a print is up, the drop's label is drawn above the HUD's plates, so a print never hides it.
  - The print sits in the left column under the status plate, a corner no plate shares. It is never drawn over the
    gull's place in the picture, which is the middle.
  - One print shows at a time, for 5.5 s. Under reduced motion it appears without the slide.
- **The close camera** (`chaseBoom` in `src/gull/view/chaseCam.ts`; `groundK` in `gullScene.ts`).
  - On the ground or the water the boom goes to 2 m back and 0.22 m above her target, scaled by the wheel zoom, never
    under 1.3 m.
  - With the Wing following, it comes in to 4 m back and 0.6 m up instead, so the wingmen stay in view.
  - Scouting keeps its own boom.
  - On open ground it aims at her feet's height, 3.2 m ahead rather than 8 (`groundAim`), so she sits just below the
    middle of the picture, above the radio. Where the boom has swung up over houses, it aims no lower.
  - It eases in at 2.5/s and out at 4/s, snaps under reduced motion, and snaps on the frame the Ready gate hands over.
  - The rig's collision and no-flinch swing are untouched, as are the perch looks (File 1's table is one: the camera
    goes to her eyes there, as before) and the gate hold.
  - The eye is held 0.25 m above the water when she swims.

## Interfaces

- `src/gull/game/photographs.ts`:
  - types `Print`, `PrintShot`, `PrintKind`;
  - tables `CAST_PRINTS`, `END_PRINTS`, `REVEAL_PRINTS`;
  - `Photographer` (`cast`, `shown`, `endPrints(outcome)`);
  - `whereIs`, `facingOf`, `findShot`, `clearLine`, `SIGHTED_M`, `GAP_S`.
- `src/gull/game/mission.ts`: `MissionEvent` gains `{ type: 'print'; print: Print }`.
- `GullScene.takePrint(shot, hide)` returns a `PrintPending` (`w`, `h`, `ms`, `calls`, `triangles`, `poll()`, `drop()`).
  `PRINT_W = 480`.
- `chaseCam.ts`: `chaseBoom()`, `groundAim()`, `GROUND_BOOM`, `GROUND_WING`, `CHASE_DIST`, `GROUND_IN`, `GROUND_OUT`.
- `GameState.prints: TakenPrint[]` (this visit's prints) and `GameState.print` (the one on screen). `GullGame.printLog`
  records what each print cost. `GullGame.photographer` is the photographer. `GullGame.printHold` (tests) keeps the
  print on screen whatever else comes.
- `src/gull/ui/Print.tsx`: `PrintFigure({ print, size: 'play' | 'sheet' | 'thumb', tilt, hud })`.
- Handoff outside my files: `MissionView.printHidden()` (`src/gull/view/missionView.ts`), marked
  `// handoff: (photographs)`. It lists the HUD's world props to hide from a photograph.

## Tests and checks changed

- New `tests/gull/photographs.test.ts` (18 tests):
  - every file has two or three sitters with sound shots, end and debrief prints, and the overhead fallback;
  - nothing during File 1's lessons, and Borovsky's print once;
  - the gap between prints;
  - determinism;
  - caption and line rules.
- New `tests/gull/groundcam.test.ts` (5 tests):
  - the air boom is unchanged;
  - the ground boom's figures;
  - gull share above 0.17 close and below 0.11 before, with her feet above the lowest quarter of the picture;
  - File 1's table: Borovsky's head and boots, and a point 15 m beyond, in frame;
  - swimming: the eye above the water.
- New `tests/gull/darkroom.test.ts` (3 tests): the curve, the row order, grey, determinism, and exposure for dusk and fog.
- `tests/gull/text.test.ts`: `photographs.ts` joins the files held to the strict text rules.
- `tests/e2e/layout.e2e.cjs`:
  - the busiest state now includes a print and its line, as `print` and `print-line`, held up with `printHold` (in
    play an alert or a noticer would send it away, so this is a harder test than play);
  - they are measured once the slide has come to rest;
  - they must be on screen, clear of every other box, on solid plates and large enough.

## Results

- `npm run typecheck`, `npm run lint`: pass.
- `npm test`: 94 files, 899 tests pass after the last merge of main (26 of them are new, in three new files). Typecheck, lint and build pass after that merge too.
- `npm run build`: passes.
- `npm run e2e -- --only layout`: 37 of 37 pass. `--only gate`: 28 of 28 pass, run twice, the second time on the final close camera (before the last merge of main).
  - CI failed on gate and layout before the readback went behind a fence and the print became its own HUD box.
  - CI was green on 1b73b0b; see the CI section below for later commits.

## What a print costs

Measured here on SwiftShader (software), four shared cores, 640×360, at File 1's Ready gate. "Draw" is the CPU time to
issue the print's drawing; the card's work then runs behind the fence and nothing waits for it.

| Preset | Ordinary frame (draw) | Calls / triangles | Print (draw) | Print calls / triangles |
| --- | --- | --- | --- | --- |
| performance | 23–49 ms | 577 / 3.19 M | 18–47 ms | 170–234 / 1.4–2.9 M |
| balanced (`?quality=high`) | 16–21 ms | 1100 / 5.83 M | 17–59 ms | 406–539 / 3.5–5.6 M |

- A print draws about a third (performance) to half (balanced) of a frame's calls. On a real GPU that is a fraction of
  a frame's time.
- Developing takes 8–50 ms. It used to take up to 45 s when the canvas was GPU-backed and waited for the card; it now
  uses `willReadFrequently`.
- The print comes back two or three frames later.
- Outliers of 5–47 s are this machine's card catching up. Ordinary frames show them too (one frame took 30 s), and they
  are not the print's own cost.
- Before the fence, `readPixels` held the frame for 2–20 s here.

## Load time to the title screen

`node tools/measure-load.cjs <url> 3`, median, same machine and port:

- Before (8912361): 20.3 s.
- After (this branch with main merged): 21.6 s.

The difference is within this machine's spread (18.2 to 23.5 s across the six runs), and the branch also carries main's
new landmarks. Nothing is taken or developed before the title, and nothing animates on the loading screen.

## Pictures

In `docs/screenshots/photographs/`, JPEG, each under 200 KB, at 960×540 on the performance preset unless named:

- `in_play_all_six_files.jpg`: a print in play in each file. It was taken before a print learned to give way to the
  alert ladder: File 6's panel shows one over "Alert: searching", which no longer happens.
- `m2_print_in_play.jpg`: Lt Voronova's print.
- `m1_print_in_play_balanced.jpg`: Borovsky's print and line, balanced preset.
- `m1_print_reduced_motion.jpg`: the same with reduced motion (it appears, no slide).
- `print_640x360.jpg`: at 640×360 the print sits beside its caption and the line goes to the screen reader. The radio
  was cleared for the picture; in play the print waits for it.
- `end_sheets_complete.jpg` and `end_sheets_compromised.jpg`: all six intercepts with their prints, both endings.
- `m1_intercept.jpg`, `m1_intercept_balanced.jpg`, `intercept_640x360.jpg`: File 1's intercept.
  `m1_intercept_1920_developing.jpg` is 1920×1080 (shown at 1280): the placeholder while the print comes back on
  this slow machine.
- `m1_debrief_sandquay.jpg`: the debrief beside its reveal.
- `form7g_prints.jpg`: Form 7G's prints for the visit.
- `ground_before_after_g42.jpg` to `g45.jpg`: before (left) and after (right) on the Quay, the roof by St Saviour's,
  the Butterwalk pavement, and swimming in the Boat Float. The after pictures set the scene's easing to where a second
  of play takes it; on this renderer a second of play is many seconds of frames.
- `ground_m1_table_borovsky.jpg`: on File 1's table with the chase camera; Borovsky in frame. The gull is under the
  prompt there, because the boom rises over the houses behind the table.
- `ground_roof_balanced.jpg`, `ground_quay_balanced.jpg`: the roof and the Quay, balanced preset.

## What is left

- File 6's sun now sets during the file (main, merged last). The printer sets its exposure from each frame, and the darkroom
  test covers a dusk frame, but I have not looked at a print taken after sunset in the browser since that merge.

- On File 1's table the chase camera rises over the houses behind her. She is then small and low, under the prompt
  and the radio, though Borovsky and a man 15 m beyond are in frame. The perch look, which is first person, is the view
  most players will have there.
- On this software renderer, the Ready gate draws only one to four frames in 30 s. The cast's prints are then mostly
  taken in play, at the cost of one print's drawing each, which is about a third of a frame's calls. On a GPU, all
  three are taken at the gate.
- At 1920×1080 here the end print is still "Developing" 40 s after the sheet comes up: the software renderer is that
  slow. The placeholder holds the place.
- Prints last only for the visit (data URLs in memory). Keeping them would mean storing about 20 KB a print.

## For the owner to decide

- Should prints be kept between visits (local storage, about 400 KB for every print in the game)?
- Is the in-play print welcome on every file, or should it stop after the first file once the device is known?
- The close camera in a narrow space (swimming by the Boat Float's wall) fills much of the screen with wall. Is that
  acceptable, or should the boom keep a longer least length there (now 1.3 m)?
- With the Wing following on the ground, I chose 4 m back rather than 2 m, so the wingmen stay in view. Is that right?
