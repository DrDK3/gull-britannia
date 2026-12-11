# Brief: the first minutes (agent firstminutes)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it), then the fourth fresh-eyes review,
`reports/reviews/fresh-eyes-2026-12-11-fourth.md` (sections 1, 2 and 6), and its rows U-1 to U-19 at the top of
`reports/backlog.md`. Your job is the review's **play** findings: what a stranger meets in the first three minutes of
a file that hurts, confuses or is never seen. Another agent (kingswear3) is redrawing Kingswear at the same time; keep
out of `src/render/landmarks67/` and of Kingswear's plans.

- Branch: `agent/firstminutes`, from `origin/lead/next`. Push after each verified step. Never push to `main`.
- Preview port: 4250. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- No new npm dependency. Game logic stays deterministic and DOM-free (`src/gull/game/`, `Rng`, no clock).
- **Never run two browsers at once.** Before any picture run, wait until `pgrep -f chrom | wc -l` is 0 and has stayed 0
  for 20 s. Prefer unit tests: almost everything below can be measured with `tests/gull/pilot.ts` on the real town
  (`tests/gull/realtown.ts`), as the reviewer did. The reviewer's "stranger" (a literal player driven from the page) is
  in `tools/review4/helper.js`, with `mk.cjs`, `run.sh` and `summarise.py`; use it for the before and after counts.
- Each of `npm run typecheck`, `npm run lint`, `npm test` goes to a log file with its exit code checked; do not pipe
  through `tail` in an `&&` chain.

## The rule for every item

Measure it before you change anything (reproduce the reviewer's figure in a test you keep), change it, measure again,
and put both numbers in your report. A fix without a test that fails on the old behaviour is not done. Every new line a
player reads is in the house style (British English, dry, deadpan, no exclamation marks from Section G, no key letters:
`{land}`, `{scout}`; a radio line under 140 characters), and is listed in your report so the lead can read each one.

## The job, in order (the first six are the job; the rest only when those are done and verified)

### 1. U-1: the landing assist must not choose a head, and one fuss is one incident

Holding `{land}` near people puts the gull on a head ("That was a head, Scrumpy. Not a perch."); the person swats, the
cry is a fuss, and every cry a soldier hears is a rung (`TownsfolkPlay.onEvent`, case `'voice'`,
`src/gull/game/townsfolkPlay.ts`). File 2's stranger was swatted 10 times, soldiers heard 12 cries, and the file went
to ALARMED at about 60 s on the town's noise alone. In 20 seeded starts of File 1: 39 swats.

- `Gull.landingSpot` and the perch search under `{land}` (`src/gull/game/gull.ts`, about lines 905 and 1446) must never
  return a spot on a person (a `'people'` mover), nor on anything else alive. Find how the spot gets there (the ray, or
  `supportUnder`, or the platform a person carries) and close it at the root. A gull that comes down on a head by its
  own flying is still swatted: that joke stays.
- **One fuss, one incident.** The rule in force is "one incident, one rung in every file". Cries heard within 20 s of
  the last cry that counted are the same fuss and raise nothing more (they may still be heard as sound). Put the
  figure in a named constant. No special rule for the parade.
- Acceptance: the reviewer's File 2 run (`tools/review4`, piece `b`, File 2) no longer reaches ALARMED from the people
  alone; in 20 seeded starts of File 1 flown by the pilot with `{land}` held by the marker, the gull is put on a head
  by the assist 0 times; `tests/gull/townsfolk.test.ts` and `peopleTown.test.ts` still pass.

### 2. U-2: holding {land} must never climb

With the view on a spot 30 to 40 m off and below and `{land}` held, in free flight's breeze the gull rose from 15 m to
150 m in 90 s, in both flight styles; in calm air it lands at once. `{land}` is also the brake
(`this.braking = (c.back || c.land)`), and the brake in a headwind hangs and is lifted.

- While `{land}` is held the gull does not gain height beyond a flare of about a metre, in any wind the game has (each
  of free flight's winds, each file's wind plan, File 6's gale), in both styles; with nothing in view to land on it
  comes down onto whatever is below (ground, roof or water) as the file header of `gull.ts` says it should. `{back}`
  alone keeps its kiting: do not take the gull's hanging in a headwind away from the brake.
- Acceptance (a kept test): from 15 m and from 40 m, at four bearings to the wind, in every wind above, `{land}` held:
  never more than 1.5 m above where it began, and on its feet or the water within 25 s. All the scripted flights
  (`tests/gull/m*pilot.ts`, `herringgull.test.ts`, `flightstyle.test.ts`) still pass; if one shifts, say which and why.

### 3. U-3 and U-4: the openings paced

- **Radio.** File 2 queues nine lines in its first ten seconds (four speakers at 16.0 s). File 1: two at the lesson's
  end, two at 43.5 s, four in eight seconds at the cove. Read how lines are queued and drained (`Mission` events, the
  controller's message bus in `src/gull/app/game.ts`; messages run on the frame clock). Then make it a rule, not a
  retiming of two files: a line that tells the player what to do goes before a line that is colour; colour waits for a
  quiet radio and is dropped if it has waited so long that it no longer fits (a welcome said two minutes late is
  worse than none); nothing is spoken over a lesson's prompt that the lesson does not need. Then retime Files 1 and 2
  where the rule is not enough (the cast's welcome to File 2 can wait for the first strike).
  Acceptance (a kept test, per file, the first three minutes flown by the pilot): never more than 12 s of reading
  waiting (at 15 characters a second); no line that teaches arrives behind one that does not. Report each file's worst
  figure before and after. No line is cut from the story without being listed in your report.
- **The HUD after File 1's lesson** goes from one plate to five in a step. Bring them in one at a time over about ten
  seconds, in the order a player needs them (the orders first, the courier's clock last), each announced by nothing
  but its arrival. Reduced motion: they appear without animation, in the same order. The clock itself runs as now.
  The same in any file whose lesson ends the same way. The `layout` and accessibility suites read the HUD: run
  `npm run e2e -- --only layout` locally once, and let CI run the rest on your branch.

### 4. U-5: after the tag in File 1, the screen says what to do

After Borovsky is tagged, the plan ("wait for his back") is one radio line among four, and the prompt is the perch's
description; a literal stranger hopped between two perches for 90 s. While the dispatch is the next order and the
sentry is tagged, the coach's prompt says the plan in a line, and changes when his back is turned (it is now) and when
it is not (wait). Look for the same hole after the tag in Files 2 to 6 and say what you found.

### 5. U-6: Tank 217 is met

Nobody met the tank in the first three minutes of any file, or in 20 starts of File 1: it sets out 40 to 90 s in from
(-494, 731) among the trees and takes minutes to reach the water (`src/gull/game/tankPatrol.ts`: `FIRST_S`,
`PATROL_FROM`, `TURN_AT`; `garrisonPlay.ts`: `SEEN_M`). The owner asked to "see occasional Russian tanks patrolling
the streets"; Mother's line about it is one of the best in the game.

- In File 1 and in free flight the first round begins part of the way along, so that the tank comes past Dartmouth
  station and along the Embankment where the player is, inside the first two minutes, and is in the player's view
  when it does. Later rounds are as now (the backlog's D20 stands). In the other files, say how soon it can honestly
  be met and bring the first outing forward where the file's own ground allows; never on top of a lesson.
- Mother's line goes through the radio's new rule (item 3): said when the radio is quiet and the tank is in view.
- Acceptance: in 20 seeded starts of File 1 flown by the pilot, `garrison.stats.seen` rises inside 150 s in at least
  18; the same for free flight from its start; `tests/gull/tankPatrol.test.ts` and the files' acceptance flights pass.
  Take one picture of the tank passing as the File 1 player would see it (both presets).

### 6. U-7: the first lunch is not a brawl

At the clerk's bench the stranger was hit, shooed, fed and robbed in fifteen seconds (18 voices, 15 shoo sounds in
24 s) and could not tell which was their doing. The people's answers are the owner's own request and stay as varied
as they are; what is wrong is that they all come at once.

- One answer to the gull at a time: while one person is answering it, the others near by look, point or carry on, and
  the next answer waits a few seconds (a named constant). A thief takes the gull's food at most once a minute.
  This is a rule for every file, on the people's own seeded stream, the same on both presets.
- Acceptance: the reviewer's 20 starts of File 1 again, with the figures side by side (pelted, fed, stolen, shooed,
  voices in the busiest 20 s); every kind of answer still happens somewhere in the 20; the people's tests pass.

### 7. Then, each small: U-8, U-15, U-11 (the alert only), U-17

- **U-8.** With the file's own paper in the beak, the prompt never offers to set it down for food ("Beak full: the
  Order first." in File 2; the same rule in every file).
- **U-15.** "Perched: …" is said once for a perch, and not again for that perch within a minute.
- **U-11, the alert.** File 6 opens SEARCHING from the first second and nothing says why. Read `m6.ts` and the story:
  if the story needs it, the first line and the alert plate say why; if it does not, the file opens calm and the
  after-dark rule begins at its first warning. Say which you chose. (The sky is another agent's.)
- **U-17.** A one-line hook under each file on the title, as File 1 has, in the files' own voice; the briefing shows
  how many orders there are when its list runs past the card's foot.

## What you must not break

- The six files' acceptance flights and every test in `tests/gull/` (129 files, 1,193 tests on `main` today).
- Rule 5 (accessibility): HUD text on a solid plate at 4.5:1 or better, 16 px at 1080 lines; keyboard alone and
  trackpad; reduced motion honoured. Rule 6: no key letters in text.
- The owner's decisions in the backlog: one incident, one rung; a jet strike is one rung; the people answer a gull in
  varied ways; the tank never fires; Mother's dry voice.
- Nothing solid or drawn in the fixed scenery changes, so there is no bake. If you find you need one, stop and say so
  in your report instead.

## Hand-back

- `reports/agents/firstminutes.md`: for each item, the figure before and after and the test that holds it; every new
  or changed line a player reads, in full; every line cut or delayed; the interfaces others need; what you ran (with
  exit codes and counts) and what you saw; what is left; anything the owner must decide, each with your recommendation.
- The U-rows you closed in `reports/backlog.md` marked with what was done (do not delete rows).
- Pictures (960×540 JPEG, both presets where it shows) in `docs/screenshots/firstminutes/`: File 1 at 10, 20 and 30 s
  (the plates arriving), the prompt after the tag, the tank passing, File 2 at 60 s.
- Your branch pushed, with its CI green (say so with the run's id), `origin/main` merged in.
