# Brief: File 4 for a stranger, from the lamp to Mrs Wimbush (agent wayin)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it), then `reports/agents/middles.md`
(the agent before you in these files: read "The literal stranger" and "Not done or not verified" twice),
`docs/story/missions/middles.md` and `docs/story/missions/m4.md`, the header of `src/gull/game/m4.ts`, and
`reports/agents/finish.md` and `reports/agents/lastfiles.md` (the two agents who taught the stranger to deliver and to
walk aft). Decisions D38, D46, D47 and D51 in `reports/backlog.md` are the background.

**The fault.** `tests/gull/stranger.ts` is a dull, literal player: it reads only the coach's prompt and the HUD's
marker, and does the first thing the screen names. It finishes File 1, File 3 (20 starts of 20) and File 5. In File 4
it takes the wheel on **0 starts of 20**: 15 are compromised between 30 and 104 s and 5 are still running at 150 s.
The 13 of 20 that finished before agent middles all took the wheel through the casing, standing on the deck over the
wireless office, which is now closed. So no stranger has ever been inside S-197 and come out with the wheel, and
nothing on the screen has ever had to lead one. What the screen does today:

- The order "Get aboard S-197" puts the marker in the loading hatch, so the stranger flies straight at it and holds
  `{land}`, with Pte Borovsky facing the hatch for about fifteen seconds in every twenty. He sees it (the hatchway is a
  cordon: `restricted` in `M4Watch.setup`), the ladder climbs, the hatches are shut with the wheel aboard.
- The one line about the door is an optional lesson that never changes: "Borovsky turns his back on the hatch to take
  each crate: drop in then." It does not say whether his back is turned now, and it names no action.
- Inside, the lesson says "The wheel is aft, in the wireless office: walk there with `{forward}`", which is the deck
  plates, 24 m of them, past the crew. The quiet way (the pipe run, from the ramp's top step to over Golubev's desk)
  is in the briefing and in one line of Mother's after the first man has heard the plates ring.
- On the way out, "Up the ramp, while Borovsky has his back to the hatch." is said whether his back is turned or not.

**The job.** A newcomer who does what the screen says gets aboard unseen, along the pipes, spoils the log, takes the
wheel, walks it out and gives it to Mrs Wimbush, and the File 4 case of `tests/gull/strangerFinishes34.test.ts` is
made real again: the literal stranger finishes File 4. The file must stay File 4: harder than File 3, five ways in,
and a player who ignores the screen is still seen. The owner's test: would a stranger notice it, enjoy it, and finish
the level?

- Branch: `agent/wayin`, from the ref the lead gives you (it has agent middles' work in it). Push after each verified
  step. Never push to `main`.
- Preview port: 4261. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- Free assets only (rule 1). No new npm dependency.
- **Never run two browsers at once.** Before any picture run, wait until `pgrep -f chrom | wc -l` is 0 and has stayed
  0 for 20 s. Another agent (critic6, a review) is taking pictures on this machine. Prefer unit tests: this brief is
  game logic first.
- Nothing here moves fixed scenery. **Do not commit anything under `public/geo/`.**
- Your files: `src/gull/game/m4.ts`, `m4watch.ts`, `m4boat.ts`, `story/m4.ts`, `tests/gull/m4*.ts`,
  `planprompt34.test.ts`, `strangerFinishes34.test.ts`, `stranger.ts`, `docs/story/missions/m4.md` and `middles.md`.
  Anything else is a handoff: the smallest change, marked `// handoff: (wayin)`, listed in your report.

## 1. Measure first (no code but a probe)

With a temporary probe test (delete it afterwards), on the review's twenty starts (`REVIEW_SEEDS`):

- trace three of the stranger's runs second by second from the hotel roof: where it is when Borovsky first notices
  it, what the prompt and the marker were for the ten seconds before, and each rung after;
- time Borovsky's round as the game runs it (my reading of `M4Watch.setup`: 2.4 s at the plank with his back to the
  hatch, 3 s handing down, 9.2 s watching the hatch, and two walks of about 2.7 s, of which only the walk away has his
  back to it: about 5 s in 20; his eye reaches 10 m, 110 degrees). Give the real figures;
- time a player's way down: from the jetty's lamp (about 14 m in plan from the hatch and 4.4 m above the jetty) and
  from the bow perch (12.9 m forward of it, outside his 10 m) to below the hatch's coaming, flown with the player's
  inputs as the stranger flies (take off when told, steer at the marker, hold `{land}`). The competent pilot
  (`inWithTheStores`, `tests/gull/m4pilot.ts`) lands on the casing's edge first and its comment says why. If a literal
  player cannot make the window, that is a finding about the game, and section 2 is where it is answered.

Put the figures at the top of your report before you change anything.

## 2. The way in

The rule is the one in `CLAUDE.md`, "After the tag, the plan is on screen", as File 1 keeps it (`Mission1.prompt`,
`planGo`, `planGoAir`, `planWait`, `planSeen`, `backTurned`, `tableWatched`): the screen says "wait" or "go" from the
same test the guard's eyes use, "go" names the actions, and **"go" is never shown while an eye is on the hatch or on
the gull**. File 4's way in has never had it, because nobody must tag Borovsky to go in. What I think it needs (the
design is yours; say what you chose and why):

1. **A place to watch from, and the marker on it first.** While the gull has never been aboard and has not yet
   watched the hatch from somewhere safe, the order's marker is on a watching perch outside Borovsky's eye (the
   jetty's lamp or the bow: whichever a stranger reaches unseen and can make the hatch from), as File 1's first marker
   is its lookout. Once it has perched there (or anywhere it can see the hatch from, or has tagged Borovsky), the
   marker is the hatch.
2. **Wait and go.** From there until it is aboard: "wait" while his eye is on the hatch (with the word "Wait", which
   the stranger and a person both understand), "go" with the actions named when his back is turned and there is time
   to make it; not "go" in the last second of his back. On a perch and in the air (File 1 has a line for each). If he
   is tagged, his plate's "Watching / Looking away" must agree (`Mission.watchWindow`).
3. **A window a first-timer can make.** If section 1 shows the window is too short for a player who starts when told,
   change the game, not the stranger. In order of preference: `{land}` looking at the hatch from the watching perch
   comes down on the crate ramp in one (the ramp is a perch: `Mission.findPerch`, `standingPlace`, as a delivery
   lands); "go" shown from the moment he turns; then his round (a longer turn at the plank and a shorter watch, the
   20 s cycle kept: `CYCLE` runs the file's clock). Whatever you change, the five pilots are flown again on twenty
   seeds.
4. **The same on the way out.** With the wheel in the beak at the ramp's foot, the prompt says wait or go by the
   same test, and the ramp's perch hint says no more than is true.

## 3. The way through

Inside, the screen leads the quiet way, one thing at a time, and never says something the player cannot do:

1. On the ramp, the next thing is the pipe run, not the plates: a prompt that says so in a line and names the action,
   and the marker on the pipe over Golubev's desk (`pipes:office`) while he is at his set with his log whole. The
   lesson about walking aft on the plates (`HOP_FAR`) belongs to a player who is already down on them.
2. Over the desk the plan is already there (agent middles: `planWait`, `planGo`, `planEyes`, `planSpoilt`); see that a
   stranger who arrives by the screen reaches it, does `{poop}`, and has the marker and the prompt take it to the
   wheel while Golubev is aft. If it is too slow for the seventeen seconds, say what a person would do next and make
   the screen say that (the samovar is the file's own second chance: `planSpoilt` names it, and the marker should then
   be on it).
3. With the wheel in the beak: down to the plates softly, forward on tiptoe (the `tiptoe` and `heavy` lessons, which
   must give way to the action in reach by the rule of D51), up the ramp on "go", off the casing and home. Agent
   finish built the delivery; see that it still lands (`tests/gull/delivery.test.ts`).
4. A lesson comes before the mission's own prompt, so any optional lesson that can be on the screen when the next
   thing is in reach must give way in its `when` (`CLAUDE.md`: File 5's `collar`, File 4's `hop`, File 3's `glass`).
   Check every File 4 lesson against every new prompt.

**Do not** make the file a corridor. The tower, the samovar and the lever stay as they are; a player who walks the
plates is still heard; a player who goes at the hatch with Borovsky facing it is still seen, once, for one rung, as
everywhere. Do not weaken Borovsky's eye, Golubev's ears or the crew's rules to get a number.

## 3a. One thing in the view: the gull at the lens

On the pipe run the gull is 0.3 m under the deckhead. The chase camera is held inside the room right behind its head
(`GullScene.updateCamera`, `clampToRoom`, `src/gull/view/gullScene.ts`; the near plane is 0.25 m), and looking down at
Golubev's desk the gull is a black shape across the middle of the screen on both presets: the lens is inside the
hero's outline shell (`docs/screenshots/middles/lead_balanced_m4_pipe_plan.jpg`, `lead_perf_m4_pipe_plan.jpg`). The
player is asked to hit a log they cannot see. Find the cause and cure it in the smallest way that looks right (my
guesses: fade or hide the hero and its shell when the lens is within about half a metre of it; or, on the pipes, let
the camera sit out over the passage beside the gull so the desk is in the picture). It is a handoff into the view:
mark it, keep it to a room (the chase camera out of doors must not change: `tests/gull/camera.test.ts`,
`besidecamera.test.ts` and `cameraLean.test.ts` hold it, and the `layout` browser suite holds the gull clear of the
plates), and show a picture before and after on both presets from the pipe over the desk, pitched down at the log,
and from the ramp.

## 4. The stranger

`tests/gull/stranger.ts` may learn only what a screen says in words to a person (it already waits on its feet when
the prompt says "Wait", takes off at once when `{flap}` comes first, walks when told to walk, hops when stuck and
`{flap}` is named, and does `{poop}`, `{call}`, `{interact}`, `{eat}` and `{signal}` when named). If you teach it
anything, say in its header what the screen said that a person would have done, and run Files 1, 3 and 5's stranger
tests again (`strangerFinishes1.test.ts`, `strangerFinishes34.test.ts`, `strangerFinishes5.test.ts`,
`firststarts1.test.ts`, `firststarts2.test.ts`, `openings.test.ts`): a new habit must not change their figures for the
worse.

## 5. What is held, and the figures I want

- `strangerFinishes34.test.ts`, File 4: on a few of the review's starts, inside the suite's time (a test under five
  minutes here), the stranger gets aboard without a rung, takes the wheel from inside and delivers it. Keep the check
  that the wheel is never taken from outside the boat.
- `planprompt34.test.ts`: "go" at the hatch is never shown while Borovsky's eye is on the hatch or on the gull, on
  the way in and on the way out, over a whole round of his, on three seeds.
- On all twenty starts, in your report as a table: aboard unseen, over the desk, the log spoilt, the wheel taken,
  out of the hatch, delivered, the file complete, each with the time and the grade; and the rungs climbed. I want 15
  of 20 complete or better. Report the figure whatever it is, and what stops each start that fails. Do not tune a
  seed.
- The five pilots on twenty seeds, before and after (`m4pilot.ts`: with the stores, down the tower, the samovar, the
  lever, the loud run): none worse.
- `openings.test.ts` (reading waiting under 12 s in the first three minutes), `turns.test.ts`, `m4.test.ts`,
  `m4pilot.test.ts`, `coachJets.test.ts`, `narrator.test.ts`, and the `missions` and `campaign` browser suites (one at
  a time, `npm run e2e -- --only missions`).
- **Play it yourself once in a browser, with the keyboard only**, from the briefing to the end sheet
  (`tools/shoot.cjs` with real input; `window.__gull.game` only to read, never to place the gull), and say honestly
  how it felt at the hatch: whether "go" came with time to make it, and what you did the first time it did not.
  Pictures of each new prompt on both presets (`W=960 H=540`; inside the boat on the balanced preset too, which agent
  middles did not take) in `docs/screenshots/wayin/`.

## 6. Words

Every new line in the house voice (`CLAUDE.md`, "Writing for the player"): dry, short, British, no exclamation marks
from Section G, action tokens and never a key letter, a radio line under 140 characters. A prompt is one sentence or
two short ones and names one thing to do. Borovsky is a decent man counting crates and writing to his mother; nothing
here is at his expense. List every new or changed line in your report, with when it shows.

## 7. Hand back

`reports/agents/wayin.md`: the figures of section 1; what you built and why; the interfaces others need; the table of
section 5; every new line; what you ran, with numbers (type check, lint, `npm test` whole, the two browser suites,
each to a log with its exit code read, never through a pipe); what is not done or not verified; and anything the owner
must decide. Update `docs/story/missions/m4.md` and `middles.md` where the file as built differs. Commit trailers as
your session's attribution reminder gives them.
