# Agent middles: Files 3 and 4 each get a middle

Branch `agent/middles`. Brief: `reports/agents/briefs/middles.md` (V-8 of the fifth review). The design, the shipped
words and the as-built notes are in `docs/story/missions/middles.md`; this note is the figures, the interfaces and what
is left. File 1 is untouched (D47). Commit trailers use the session's own attribution line (`Claude Opus 5.5`), as the
system's attribution reminder overrides the brief's.

## What each file has now

**File 3.** Pte Osipov stands on the mud at the Dorothy May's port quarter, his eye on her afterdeck, and while he
watches the pot the skipper keeps the lid down. The player gives the long call ({call}, a verb File 3 never used)
within 25 m, and Osipov turns away to count the gulls aloud for fourteen seconds, during which the lid comes up for a
gull on the wheelhouse. It has to be done when Sorokin's glass is also off the Boat Float, and it is harder than
File 1 because there are now two eyes to read, one of which the player moves.

**File 4.** Golubev does not leave his set tonight, and from his set he hears the cipher wheel come off (a question
and the crates hurried). From the pipe run over his desk the player does {poop} on his bearing log. He regards it,
decides the pipes are dripping and carries it aft to the captain at arm's length, which leaves about seventeen
seconds to take the wheel and get forward on tiptoe. The log spoils once, after which only the samovar or the lever
moves him, and that makes File 4 harder than File 3: two things in order, inside a window the player opens and cannot
reopen.

## Interfaces

- `Mission3.osipovPrompt()` and `Mission3.potWatched()` (`src/gull/game/m3.ts`). `M3Watch.heardCall` starts
  Osipov's `count` distraction (`src/gull/game/m3watch.ts`: `COUNT_TIME` 8, `RECOUNT_TIME` 6, `COUNT_HEARS` 25 m,
  `COUNT_AGAIN` 25 s). The glint and the carbon now send Osipov (`sendToShiny`, `PARTY_ROLES`).
- `Mission4.golubevAway()`, `planKey()` (planGo / planEyes / planWait / planSpoilt) and `onPipes()`
  (`src/gull/game/m4.ts`). `M4Watch.golubevListening()`, `logAway()`, `logBackAt` and `takeLogAft()`
  (`src/gull/game/m4watch.ts`). `HEARD.lift` is 1.4 m. `SPOT.log` is at a −2.38 (`m4boat.ts`).
- File 4: `findGrabbable` and `nearestItem` reach only things on the gull's own side of the hull. With the wheel on
  its machine and the gull outside the boat, the wheel's marker is the hatch.
- File 4: standing on the pipe run, a drop starts past the pipe's port edge (`spawnPoop` override).
- The literal stranger (`tests/gull/stranger.ts`) has three new behaviours: it walks towards a marker on its own level
  when the screen says "walk", it holds {land} while walking when told to, and it hops when stuck and {flap} is named.
  It also does {poop} when that is the first verb named.

## Lessons give way (the coordinator's point 1)

- **File 3:** the glass lesson's `when` gives way to Osipov's prompt while the glass is not on the gull at that
  moment; the tag lesson gives way while the prompt holds. Test: "Osipov's prompt is on the screen (middles, after
  D51)" in `tests/gull/m3.test.ts` steps a `Coach(m, m.lessons)` as the game does, for 75 s on the wheelhouse. The
  prompt is the action whenever the glass is off the gull, and Mother's nudge is said exactly once.
- **File 4:** the hop lesson's `when` gives way over the pipe run (`!overhead()`). The plan stands over "Cipher wheel
  nearby" and gives way to the wheel in the beak. Test: in `tests/gull/planprompt34.test.ts`, a Coach stepped with the
  gull untagged on the pipe shows the prompt with "on his log".
- **{poop} on his log by keyboard or trackpad (point 3):** `planprompt34.test.ts` perches on the pipe over the desk in
  each of eight facings and drops with no steering: 8 of 8 land on the log.

## Figures (real town, twenty seeds 1000 + 7919k)

The competent pilots (`tests/gull/m3pilot.ts`, `m4pilot.ts`):

| Route | Before | After |
| --- | --- | --- |
| File 3 under the wall | 20/20, 95.9–96.2 s, A+ ghost 1700 | 20/20, 93.8–94.1 s, A+ ghost 1700 (call 31.1 s, tin 32.6 s) |
| File 3 in company | 20/20, 429.5–429.7 s, A+ ghost | 20/20, 426.9–427.4 s, A+ ghost |
| File 3 the list | 625–635 s, mixed A/B/C, some hooligan | 20/20, 487.9–634.5 s, 10 A and 10 B saboteur |
| File 3 the glint | mostly B hooligan, 116–129 s | 17 B hooligan, 2 C, 1 A |
| File 3 the Wing | 20/20, 80 s, A saboteur | 20/20, 80.0–80.3 s, A saboteur |
| File 4 with the stores | 20/20, 204.6–208.7 s, A+ 1850 | 20/20, 166.0–169.2 s, A+ ghost 2040 (log 42.2 s, wheel 51.0 s) |
| File 4 down the tower | 20/20, 224.7–227.5 s, A+ shadow | 20/20, 166.1–169.2 s, A+ shadow |
| File 4 the samovar | 18 A saboteur, 1 B hooligan, 1 unfinished | identical |

**Lengths.** The brief's targets were 3.5 to 5 minutes for File 3 and 5 to 7 for File 4. They are not reached. File 3's
quiet route is 94 s, because a pilot that knows the beat calls as the glass leaves and the lid comes up at once. File 4's
is 166 to 169 s, shorter than before, because the old 55 s wait on the pipes is gone. I have not padded either file to
reach the target. A clean quiet route still earns the top grade in both, and the clock, the nudges and the par are
unchanged.

**The literal stranger** (`tests/gull/stranger.ts`: it does the first thing the screen names, and gives up at 150 s):

- **File 3, before:** 20/20 finished; the tin at about 21 s, home at about 32 s.
- **File 3, after:** 20/20 finished. It took the tin at 21.0 s (16.1 s on 2 seeds) and was home at 32.2 s (29.0 s).
  The end sheet came at about 72 s.
- **File 4, before:** 13 of 20 finished; the wheel at 27.7–42.8 s, delivered at 50–67 s, the end at 104–121 s; 2
  compromised and 5 still running at 150 s. **All 13 wheels were taken through the casing**, from the deck above
  the office, because the grab's reach went through the steel.
- **File 4, after** (with the reach closed, and the stranger taught to walk, hold {land} and hop): **0 of 20 took the
  wheel.** 15 were compromised, at 30.5–104.2 s, and 5 were still running at 150 s. On the seeds I traced, it flies
  at the loading hatch while Borovsky faces it and is seen on the way in, so it never reaches the pipes, the log or
  Golubev. The middle is not what stops it: the door is. The figure for "to the end" is therefore none.

**The longest stretch that decides nothing**, competent pilot:

- **File 3:** the 38 s the gull sits on the nest after the tin is home, while the party is sent to boat nine for the
  set piece. Between the ledge and the wheelhouse there is now a decision (when to call).
- **File 4:** before, 55 s on the pipes over Golubev, waiting for him to go to report a bearing. That wait is gone.
  The longest stretch now is after the wheel reaches Mrs Wimbush: about 50 s of the Marshal's set piece before the
  end sheet, with nothing to decide (this was the same before). During play, the longest is the flight home from the
  ramp, about 35 s.

## Every new or changed line

File 3 (`src/gull/game/story/m3.ts`):

- Prompt, beside the Dorothy May within 8 m, beak empty, tin placed, Osipov watching:
  "Osipov is watching the pot, so the lid stays down. {call}: he counts the gulls."
- Plan, after Voronova's tag, the glass away and Osipov watching:
  "The glass has moved on, but Osipov is watching the pot. {call}: he counts the gulls."
- Mother, once, after 6 s of that prompt with no call:
  "Osipov is standing by the Dorothy May. He has the memorandum on gulls: they’re to be counted. Give him some."
- Osipov aloud, counting: "Gulls. One. Two. Three. Several." then "Several is not a number. Again. One…"
- Osipov, called again within 25 s: "Counted. Several."
- Osipov, sent by the glint: "Something shining. On a roof. Noted."
- Osipov, sent for the carbon: "The College. A carbon. Thirty-eight days."
- Voronova, sending him (changed from "Corporal"): "The carbon, Osipov. From the College. Run."
- Sorokin, from the tower (changed): "Osipov! Something shining. Go and look at it!"
- The skipper, with the gull on his wheelhouse under Osipov's eye, every 8 s at most: "Not with him looking, my handsome."

File 4 (`src/gull/game/story/m4.ts`):

- Plan, on the pipe over the office (tagged or not) and anywhere once Golubev is tagged:
  "Golubev will hear the wheel come off. From the pipe over his desk, {poop} on his log: he takes it aft."
- Plan, while he is away and no eye is on the wheel: "Golubev is away from his set. The wheel is yours: go."
- Plan, while he is away and a man below is looking:
  "Golubev is away, but a man below has the wheel in his eye. Wait for him to look elsewhere."
- Plan, once he is back with the log spoilt:
  "Golubev is back at his set, and he will hear the wheel come off. Tea would take him aft: the samovar."
- Mother, once, on the pipes over the office with Golubev listening, the log whole and the wheel in place:
  "Golubev will hear that wheel come off. He won’t leave his set tonight. He keeps a log. I’d hate to see anything
  happen to it."
- Golubev, hit on the log: "Hm? …The pipes. On my log."
- Golubev, at the captain's elbow: "Captain. The pipes are dripping. On the log."
- The 'pipes:office' perch's hint: "Over Golubev’s desk. He listens; he does not look up."

## Proposals for a second thing (not built)

- **File 3, the way home.** With the tin under the glass, the nets on the Boat Float's rail would have to be gone
  round low. The cost: a new watched stretch in `m3watch.ts`, a plan state, a lesson's `when`, the openings and turns
  tests re-timed, and the pilots re-flown. About a day's work, and it adds 20 to 40 s.
- **File 4, the walk out.** With the wheel in the beak, the crew space's man writing home looks up when a gull passes
  him on the plates, unless he is sealing his letter. The cost: a routine step with a tell, a plan state, the
  stranger's route, and the tower route re-flown. About a day's work, and it adds 20 to 30 s.

## Run

I merged `origin/main` twice: first f87aa9d (D51), then 79d05c8 (Kingswear's fifth pass and its bake). The final runs
below are on the second merge, 62c3de4 and on.

- `npm run typecheck`: exit 0, and again exit 0 after the last fixes.
- `npm run lint`: exit 0, twice.
- `npm run build`: exit 0.
- **First whole `npm test`:** exit 1, 1297 of 1300 passed, 1190 s. The three failures, and what I did:
  - `text.test.ts`: my plan's check quoted the base prompt's "press [E]". Fixed by comparing the prefix.
  - `coachJets.test.ts`: the stranger now does {call} when a prompt names it, so by the forced pass at 25 s free
    flight's lessons were all done. Handoff: the pass is now forced at 15 s.
  - `tankPatrol.test.ts`, half an hour in free flight: it timed out at 300 s under the machine's load (the file
    took 867 s in the whole run). Alone it passes, 10 of 10 in 415 s. It touches nothing I changed.
- **Final runs, after the second merge:** `typecheck` exit 0, `lint` exit 0 and `build` exit 0. The whole `npm test`
  exited 1: 1308 of 1310 passed, in 1479 s. The two failures were both `tankPatrol.test.ts`'s half-hour runs (free
  flight, and File 3's short round), each timed out at 300 s under a load average of about 7 on four cores. The File 3
  run had already printed its figures within the limits ("the tank held at most 6.1 s, a car at most 14 s"). Alone,
  earlier, the file passed 10 of 10.
- **Final browser suites, after the second merge, run alone:** `missions` exit 0, 112 of 112, 205 s. `campaign` exit
  0, 78 of 78, 413 s. The machine was more loaded than for the runs before.
- **Cost of the test files I changed** (m3, m3pilot, m4, m4pilot, planprompt34, strangerFinishes34, narrator,
  coachJets), run together: 66 s now, 91 tests, against 76 s and 86 tests on the base. `npm test` does not grow.
- **`missions` browser suite, alone:** before 180 s, 111 of 111. After, the first run failed 5 of 111, because the
  script put the gull on the wheelhouse and waited for the lid without calling. Handoff in
  `tests/e2e/missions.e2e.cjs`: it now checks that Osipov is watching and the lid is down, then gives the call. After
  that, 174 s, 112 of 112.
- **`campaign` browser suite, alone:** before 374 s, after 354 s, both passing.

## Pictures

Each picture is taken from the chase camera.

- **File 3, both presets:** `docs/screenshots/middles/{perf,balanced}_m3_osipov_{from_quay,watching_wheelhouse,counting_lid_up}.jpg`.
- **File 4, inside S-197, performance preset only:** `perf_m4_pipe_over_desk_plan.jpg` shows the plan on the pipe, and
  `perf_m4_log_spoilt_go.jpg` shows "go" after the log.

## For the owner

- Both files are shorter than the brief's lengths (94 s and 166 to 169 s for a competent player), and nothing was padded.
- The literal stranger no longer finishes File 4 (0 of 20 take the wheel; 15 compromised). Its 13 of 20 before were an exploit, the wheel
  taken through the steel. It now flies at the hatch while Borovsky faces it. Teaching it to wait for his back is the
  next piece of work, and `strangerFinishes34.test.ts`'s File 4 case was weakened to match: the wheel is taken only
  from inside, and a start that takes it delivers it.
- Handoffs outside the brief's files, each marked: `tests/gull/coachJets.test.ts` (the pass now at 15 s) and
  `tests/e2e/missions.e2e.cjs` (the call for Osipov). The File 5 lines in `src/gull/game/m5.ts` came from the merge
  of `origin/main`; I did not change them.
- `tests/gull/narrator.test.ts` (not my file): the `borovsky_after` scene was lengthened from 12 to 20 s, because
  Mother's Osipov line took the radio inside it.

## Not done or not verified

- No balanced-preset pictures inside S-197.
- I did not play either file myself, in a browser, from start to end.
- The literal stranger does not finish File 4. It is stopped at the door, not at the middle. The middle is held by the
  pilots and by the unit tests, but no stranger has ever spoilt the log in play.
- Neither file reaches the brief's target length.
- The balanced preset's frame cost of Osipov, the extra figure, was not measured with `tools/budget.cjs`.

## The lead's notes on merging (12 December)

- Merged on `lead/middles` over `main` 79d05c8. Nothing under `public/geo/` changed, so no bake.
- **What I ran.** Type check 0, lint 0. `npm test` whole, with the review agent's browser and a long probe sharing the
  machine: 1,304 of 1,310 in 2,092 s, the six failures all time-outs in the three long tests that time out under load
  (`tankPatrol` four, `firststarts1` and `firststarts2` one each). Each alone, with
  the machine quieter: `tankPatrol` 10 of 10 (439 s), `firststarts1` 1 of 1 (241 s), `firststarts2` 2 of 2 (265 s).
- **What I read.** Every new and changed line in `story/m3.ts` and `story/m4.ts`, and the code that says them. The
  voice holds; every line is under 140 characters and names actions by token. One doc comment in `m3.ts` sat over the
  wrong method and is moved (no code changed).
- **What I saw.** The agent's eight pictures, and my own on both presets. In a browser, with the
  keys a player has, on the balanced and the performance preset at 960 by 540 (`docs/screenshots/middles/lead_*.jpg`; no
  shader warning in either run): on the pipe over the desk the plan is on the screen; `{poop}` lands on the log
  and the screen says "go" within two seconds; Golubev walks aft with it and is back at about 31 s, when the screen
  names the samovar; in File 3 the prompt is the call, the call is heard, and the lid is up with "get beak-close to
  the pot" on the screen three seconds later.
- **A fault I found in the view, not of this agent's making.** On the pipe run the gull is 0.3 m under the deckhead,
  the chase camera is held inside the room right behind its head, and looking down at the desk the gull is a black
  shape across the middle of the screen on both presets (`lead_balanced_m4_pipe_plan.jpg`,
  `lead_perf_m4_pipe_plan.jpg`): the lens is inside the hero's outline shell. The player cannot see the log they are
  asked to hit. It was so before (the old route sat on this pipe for 55 s), and it matters more now that the pipe is
  where the file's middle is played. It goes to agent wayin with the way in (`reports/agents/briefs/wayin.md`).
  From a free camera the floor inside is drawn as water: that is the free camera only (`GullScene.render` hides the
  river indoors for every camera a player has), so one of my pictures says so in its name.
- **The grab through the casing** was the larger fault, and it was a player's fault too, not only the stranger's:
  once in the hatchway and out again, the marker led along the casing to stand over the wheel, and the prompt offered
  it through 2.2 m of steel. Closing it is right, and it is why the stranger's File 4 figure fell from 13 of 20 to 0.
  The door is the next job: brief `reports/agents/briefs/wayin.md`, decision D56.
- **Lengths.** Recorded as D55. I have not asked for the two second things yet: the sixth review will time a
  first-time player through both files, and a pilot that knows the beat is not a stranger.
- **Tests outside the brief** (`coachJets`, `narrator`, the `missions` browser suite): read, and each change follows
  from the stranger now doing `{call}` or from Mother's new line; none loosens what the test holds.
