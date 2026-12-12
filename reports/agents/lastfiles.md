# Agent lastfiles: the last files' endings, waits and help

Branch `agent/lastfiles`. Brief: `reports/agents/briefs/lastfiles.md`. Each item is its own commit with its test.
The review's twenty seeds are 1000 + 7919k, k = 0..19 (`REVIEW_SEEDS`, `tests/gull/stranger.ts`).

## 1. File 6: the hand-over no longer waits on the seed (V-11), commit 747850d

**Why it failed.** Borovsky's turn to the river and the corporal's ticket were two 24 s rounds side by side. A
question that held the corporal up moved the ticket out of Borovsky's turn for the rest of the file (seeds 1000
and 32676 could never hand over). Three more pilot seeds (64352, 80190, 96028) hit one of the Embankment's lamps
and lost the warrant.

**Change.** The ticket now starts Borovsky's turn, every round (`Guard.cutStep`, `src/gull/game/guard.ts`;
`QUEUE` and `ticketWas` in `src/gull/game/m6.ts`). The pilot waits on that cue and climbs over the lamps.

**Figures.** Pilot on the twenty seeds: 20/20 hand over (warrant given at 206.4 to 230.8 s), 20/20 complete. Before,
5 of the 20 failed. `tests/gull/m6.test.ts` holds the turn on the ticket.

**Lines changed (File 6):**
- Lesson `hand`: "When the corporal bends to a ticket, Borovsky turns to the river. Be on the rail in front of him, and {interact}." (was "Into his hand, not onto the boards: on the rail in front of him, while he faces you, {interact}.")
- Prompt with the warrant, near Borovsky, while he is not facing you: "Wait on the rail. When the corporal reads a ticket, Borovsky turns to you" (new).

## 2. File 6 ends where its story ends (V-3), commit 029ae0d

**Change.**
- Tonight Tozer has the last ferry, so the Dorothy May lies on a buoy off the castle steps (`M6.dorothy`, (485, -597),
  `src/gull/game/m6route.ts`). The ring goes into her pot about 100 m from where the gull watches the chain. Before,
  it meant a 1.4 km flight into the gale.
- From the chain the wind eases (`WIND_STEPS[2]`: 14 kn over 20 s, from `T_CHAIN + 2`). The gale is unchanged
  while the work is going on.
- The file ends 28 s after the ring (`AFTER_RING`), or with the last train (`TRAIN_WAIT` 50 s, `AFTER_TRAIN` 6 s)
  if that is under 50 s away. Dusk still reaches deep dusk by the last train. `Mission6.darkness` is unchanged.
- The boat's plate now counts S-197 right to the chain while she eases into the boom. Before, it fell back to
  "Last ferry" (`updateDeadline`, `boatMatters`).

**Figures.** Quiet route on the twenty seeds: 20/20 complete. The file now ends at 652.5 to 653.5 s (was 883.5 to
938.8 s), and the ring goes in 25 to 39 s after the chain (was 265 to 320 s). "Thank you." is said within 90 s of the
chain. New `tests/gull/m6end.test.ts` covers four seeds (1000, 32676, 64352, 111866). Each must be complete in under
660 s, with the ring within 60 s of the chain, "Thank you." within 90 s, `m6.marshal` played, and a countdown plate
over both waits.

**Lines changed (File 6):**
- Wind line (radio, at the chain): "The wind is easing. It usually does, afterwards."
- Toast `dorothy`: "The Dorothy May is on a buoy off the castle steps. The ring goes in her pot."
- Dossier: "Mr Tozer has the last ferry tonight. He has left the Dorothy May on a buoy off the castle steps, with her pot."
- `docs/story/missions/m6.md`: the map row is updated.

## 3. File 5: the waits are counted, and a second chance (V-7), commit 1599a14

**Change.**
- **Countdown plate for every wait** (`m5watch.ts updateDeadline`). Before the exchange it shows "Mid-river", then
  "Mid-river ends". On a second go it shows "Mid-river, on the return". After the exchange it counts Krull ashore at
  Kingswear, Krull at Borovsky's gate (a live estimate from his remaining walk), Borovsky holding the dog, Krull
  finding his papers, and then the train. It shows nothing once the film is taken.
- **Second chance at the Higher Ferry.** If mid-river passes on the way out without the wheel, paragraph nine puts
  the exchange to the return crossing. She turns round 30 s after she berths (`SECOND_DWELL`, `m5ferry.ts`). The
  return's middle third runs from 535.9 to 647.5 s (07.00 to 07.04), so it ends before the 07.05. Missing the
  return as well ends the exchange, as before.
- **The last possible moment is reported.** A warning toast comes near the end of mid-river on the way out. On the
  return the existing "or the exchange is off" toast is used, and the plate shows "Mid-river ends" with its clock.
- **The circle can be reached.** Mid-river, `{land}` comes down in the chalk circle (`dropTakesNow` lets the circle
  be landed in once it is mid-river). The prompt names `{land}` until the circle is in reach, then `{interact}`,
  and the way out names `{flap}`.
- **A choice in the wait.** This is allowed by the story, which already had the dog and Mrs Pascoe's pasty. Once the
  skipper is freed and the gull has been on its feet in a quiet radio for 30 s, Mother names both ways.

**Figures.**
- Pilot by Borovsky's gate: 20/20 (end 541.3 to 543.3 s).
- Pilot that misses the first crossing on purpose (`theReturn`): 20/20. The exchange is made at about 542 s, the
  film taken at 571 to 592 s, and the file ends at 703 to 726 s.
- Literal stranger, five seeds. Before: all five lost the exchange at 267 s. After: the exchange is made at 156 to
  159 s on 5/5, but the file is then lost to the train, because the stranger never finds a way to the dog (see
  "What is left").

**Lines new or changed (File 5):**
- Toast, mid-river nearly past on the way out: "Mid-river is nearly past. Miss it, and it is the return crossing." (warn; on the return the old "Mid-river is nearly past. The circle, or the exchange is off." stays).
- Toast `second`: "Mid-river is past. The return crossing, mid-river."
- Beat `m5.second`: Voronova, aloud: "Paragraph nine. If the wheel is not received mid-river, it is received mid-river on the return." Mother: "A second go. She turns round once Krull is off. Land on her at Kingswear while she’s still. The 07.05 still leaves at 07.05."
- Beat `m5.wait`: Mother: "Krull goes ashore at Kingswear, through Borovsky’s gate. Or the dog might like lunch. Mrs Pascoe is baking."
- Plate labels: "Mid-river, on the return", "Krull goes ashore at Kingswear", "Krull at Borovsky’s gate", "Borovsky holds the dog", "Krull finds his papers" (and the existing "Mid-river", "Mid-river ends", "Train leaves Britannia Halt").
- Prompts: "Hold on to the wheel until mid-river."; "{land} in the chalk circle by the port paddle box"; "{interact} Set the wheel in the chalk circle, then out of it"; "{flap} Out of the circle, smartly" (was "Out of the circle.").
- Lesson `circle`, out of reach: "Mid-river: {land} in the chalk circle by the port paddle box."
- `docs/story/missions/m5.md` is updated.

## 4. File 2 helps after a miss (V-9), commit 3c6d981

**Change.** File 2 still cannot be lost.
- After the second pass of the Wing without a strike, Mother says how, once (`STRIKE_HELP.how`, beat `m2.how`).
- After the fourth pass, `Mission.dropHelp()` is true until the strike. The drop's ring and its "A drop lands here"
  label then show whatever the drop marker setting, and the label is not capped (`src/gull/app/game.ts`).

**Figures.** New `tests/gull/m2real.ts` flies the whole file on the real town using the player's inputs only.
- On the twenty seeds: 20/20 complete. Nineteen seeds finish at 58.9 to 59.6 s, and 135623 at 124.0 s (two passes).
  Grades: A on 17, A+ on 3.
- Four passes wide on purpose: the line comes after the second pass and the ring after the fourth. The strike lands
  on the fifth, and the file completes at 357 to 359 s.

**Line new (File 2):** beat `m2.how`, Mother: "From above and ahead of them, Scrumpy. Along the column, between the white lines. {poop} when the marks are on the men."

## D46. A waiting story turn drops the colour ahead of it, commit 284a2c6

Sometimes a turn is waiting, the gull is down, and only colour stands between the radio and the turn. In that case
the mission now says the turn at once and sends `colourOff`. `MessageBus.dropColour` then drops the colour on the air
and in the queue; every line stays in the log. Lines that teach are never dropped and still go first, so the radio
rule is unchanged.

`tests/gull/turns.test.ts` checks Files 3, 5 and 6: a turn waits in flight with three lines of colour already said,
then the gull lands. Each turn reaches the bus within 10 s of landing. All three tests fail without the change.
No new player lines.

## File 4 stranger: why 7 of 20 never get the wheel, commit da6d739

The literal stranger was run over the twenty seeds for 150 s each. 13 get the wheel, at 15 to 28 s. The 7 that do
not fail for two reasons:

- **Five (1000, 32676, 48514, 111866, 151461) drop into the hatch and stop on the crate ramp's perch, 24 m from the
  wheel.** The only prompt there is the hop lesson, "Under the deckhead {flap} is a hop. Face a ledge to hop up onto
  it.", which names no way to the wheel. The perch's own hint, "Walk up it to leave", sends the player the wrong
  way. The stranger holds `{flap}` and sits there for over two minutes. Walking `{forward}` from the same spot
  (probe, seed 1000) reaches the wheel at 30 s.
- **Two (72271, 143542) are seen dropping in** and Borovsky compromises them at 42 and 50 s. This is about stealth
  timing, not words.

**What I mended (a lesson's words only).** If the gull is aboard with an empty beak and the wheel is out of reach,
the hop lesson now reads:
"The wheel is aft, in the wireless office: walk there with {forward}. Under the deckhead {flap} is a hop."
When the wheel is in reach, the lesson gives way to the snatch prompt. Before, it covered the snatch until two hops
had been made. The test is in `tests/gull/m4.test.ts`, "down the ramp with an empty beak…".

**What it does for the stranger.**
- The stranger, as finish wrote it, walks towards the marker only when the marker is within 12 m. So for its five
  ramp seeds nothing changes: the marker is 24 m away.
- With that limit raised to 30 m in a probe, 3 of the 5 then get the wheel at 21 to 22 s. The other two (1000, 151461)
  walk to the door in the bulkhead between the torpedo room and the crew space (a = 12, a 0.3 m sill) and stop
  there. A person would hop it, as the same lesson says; the stranger never presses `{flap}` while walking.
- So getting more of them through takes no further line. It takes a change to the stranger model (walk towards a
  far marker when told to walk; hop a sill) or a sill the gull steps over. Both are outside this item and are left
  for the owner or the lead.

## 5. Checkpoints at the half of Files 5 and 6 (D40): not built

I stopped and am reporting instead, as the brief says to when a checkpoint cannot be made exact:

- **Rebuilding the half by replay is too slow.** Replaying to the half under the loading screen would take about 25 to
  40 s on a software renderer. The stranger plays File 5's 720 s in about 70 s here, and the half is at 260 to
  375 s. That breaks the rule that nothing may keep a player waiting more than a few seconds.
- **Rebuilding the half from saved state is a large job.** It would need the exact state of every mover, every
  townsperson, every guard's routine and every seeded stream. I could not show it equal to a played half on five
  seeds in the time left.

## For the owner

- **Checkpoint scoring (D40, not built).** My recommended rule: a run resumed from a checkpoint keeps the first half's
  figures as played, its sheet says "from the half", and it earns no records or awards. Decide this before anyone
  builds it.
- **File 2's "marker shows where a drop lands"** is read as: after four passes the drop's ring and label show whatever
  the drop-marker setting says, until the strike. It is a recommended default. The alternative would be to show only
  the label.
- **File 6's Dorothy May now lies on a buoy off the castle steps** for the evening, so the ring is a short flight.
  This is a story change: Tozer has the last ferry. If the owner wants the old long flight back, `M6.dorothy` is the
  one place to change.
- **File 5's circle landing.** Mid-river, `{land}` now lands in the chalk circle. This changes the rule from agent
  finish that "the circle is never landed in". The exchange is still timed by mid-river. `SECOND_DWELL` is 30 s,
  chosen so the return's middle third ends by 07.04.
- **The literal stranger still loses File 5 to the train.** It makes the exchange but never finds the dog, because no
  prompt names how to get to the dog. Mother's `m5.wait` line names both ways in words, but neither the marker nor a
  prompt points there. Making that wait a marked objective would be a design choice.
- **File 4's mission prompt** still names "[E]" in its own text ("[E] Snatch cipher wheel", "get closer and press
  [E]"). The coach rewrites it for the screen, but the source breaks rule 6's spirit and is not mine to change here.
- **Merge commit 89a3b2a** (lead/stranger merged in mid-task) has no trailer lines. It was already pushed, and I would
  not rewrite history. The later merge of `origin/main` has them.

## What ran

See the hand-back for the final run after merging `origin/main`.
- Per item: typecheck 0, lint 0.
- Item 2: m6end, m6 and m6pilot 42/42; 13 related files 191/191.
- Item 3: m5, m5pilot and delivery 44/44; 12 related files 164/164.
- Item 4: m2real 3/3; related 79/79.
- D46: turns 6/6; related 135/135.
- File 4 change: m4, m4pilot, strangerFinishes34, openings, coach and planprompt34 59/59.

## The lead's notes on merging (12 December)

- Merged on `lead/lastfiles` on top of look4's work. `npm run typecheck` 0, `npm run lint` 0, `npm test` 0: 151 files,
  1,293 tests (898 s on a shared machine). CI on the branch: all 20 jobs passed. No bake: nothing in the fixed
  scenery moved.
- Every new and changed line read against the house voice and the 140-character limit: none changed. "Mr Tozer has the
  last ferry tonight" agrees with the cast's own arc for him ("At the wheel of the last ferry, where he says good
  evening").
- The Dorothy May's new place, probed against the river's plan: no mooring within 80 m, the bed 6 m under File 6's
  water, no lying vessel within 120 m, no clash with a pier, the bank or a structure. No jets fly in File 6 and the
  Castle Ferry is not in 1967's river.
- Pictures on both presets at 960×540 (`docs/screenshots/lastfiles/lead_*.jpg`): she reads off the castle's rocks at
  the opening and at 200 s; Mr Widger stands on the drawn bank below the castle, small and dark at dusk, with his
  chips; from her wheelhouse the castle and St Petrox are behind the gull.
- One comment in `mission.ts` put back over its method (`cue`) after the merge.
- Decisions recorded for the owner: D49 (her place), D50 (File 5's second crossing and the circle), D51 (the way to
  the dog is said, not shown); D40 (checkpoints) not built, with the reason.
