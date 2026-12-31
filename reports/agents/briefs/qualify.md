# Brief: `qualify` — the exercise after File 2, "Qualification, Low Flying (Vessels)" (O-130; D663, decided)

## Why

The owner, 29 December 2026, in the list kept word for word in `reports/agents/briefs/o128-owner.md`:

> A taste of the spectacle. File 7's run under the cruiser is locked behind six files, and its story gives away the
> ending. Do not unlock it. Propose a short, spoiler-free exercise built from the same run, for after File 2.

The proposal is `docs/design/exercise.md`. The owner read it and answered, 31 December 2026: **"Build the exercise"**.
So D663 is decided: build it as proposed. Read the proposal first; it is the design. This brief adds what the code
says, what must hold, and what is yours to decide.

## What is there to build from (checked in the code on `lead/b10`, 31 December)

- **File 7** is `src/gull/game/m7.ts` (`Mission7`), with its ship's gulls in `m7home.ts`, its story in
  `src/gull/game/story/m7.ts` and `docs/story/missions/m7.md`, and the cruiser's plan in `cruiser.ts`. Its header
  states the rule of the guns (`GUNS`: range 280 m; dead ahead within 16 degrees and under 7 m no gun bears; under her
  side within 7 m of her deck's edge and below it no gun bears; seen 1.5 s she fires, then every 1.3 s, each burst
  closer; within 2.0 m chalked, within 6.5 m shoved), the lane (`LANE_M` 9 m, `LIGHTERS`, `BOOMS`), the lee that gives
  the breath back (`LEE_BREATH_S`), and the start (`M7.dorothy`: the Dorothy May at anchor between the castles, dead
  ahead of the cruiser). `Mission7.cue()` is what the plate shows of the guns ("SEEN: chalk in N s").
- `Mission7.skipWalkIn()` exists for tests of the run. It is a test's door, not a player's: the exercise is a mission
  of its own and must not be File 7 with its story switched off by flags scattered through it.
- **The view draws by the kind of prop**, not by the file: `M7_PROPS.has(p.kind)` in `src/gull/view/missionView.ts`
  sends a lighter, a boom, the ladder and the rest to `buildM7Prop` (`src/gull/view/m7props.ts`, `m7craft.ts`); the
  bursts are drawn by the tank's gunnery view from `GarrisonPlay.shots`. A mission that lays the same kinds is drawn
  with no new drawing.
- **The cruiser is fixed scenery** (a lying vessel, in every file; `CLAUDE.md`, "The cruiser in the Range is one
  plan"), and the Range has its collision grid. Nothing in this work is baked.
- **Which operations exist**: `OPERATION_IDS`, `conditionsFor` and `createMission` in `src/gull/game/operations.ts`;
  the title's list is `OPERATIONS` in `src/gull/app/briefings.ts` (`playable`, `postscript`, `found`, `after`) and is
  laid out in `src/gull/ui/App.tsx` (`openAt`, `forThumb`, `fileRow`); which papers the title offers and when is
  `papersOffered` (`src/gull/app/papers.ts`: a stranger is offered the files and the harbour, and the papers come with
  File 1 done).
- **Many tables are keyed by a file's id.** A search for `m7:` and `'m7'` under `src/gull` finds, at least, in
  `src/gull/app/`: `briefings.ts`, `touch.ts` (`GLASS_FILES`), `sound/score.ts` (`SUITE_OF`, `ACTION`),
  `sound/scoreWatch.ts`, `sound/ledger.ts`, `sound/music/player.ts`; and in `src/gull/game/`: `awards.ts`, `jets.ts`
  (`NO_JETS_WHY`), `seaplanes.ts`, `samPractice.ts`, `photographs.ts`, `fieldbook.ts`, `medals.ts`,
  `wildlifePlan.ts`, `story/index.ts` (`STORY`), `story/types.ts`, `story/cast.ts`, `story/lastCarbon.ts`. Find every
  one yourself (the helicopters', the tank's and the orders' tables may not show in that search) and give each its
  answer for the exercise, on purpose.
- **A file's end is two pages** (`src/gull/ui/EndOfFile.tsx`): the intercept (the other side's memorandum about what
  just happened), then one results page; the record behind them is made in `src/gull/game/awards.ts`.
- **Reports by what the player did, in order**: the log is `src/gull/game/trouble.ts` (`TroubleLog`) and the reports
  written from it are in `src/gull/game/story/trouble.ts`; `tests/gull/troubleReports.test.ts` holds them. The
  exercise's gunnery log is the same idea and should use that mechanism, not a second one.
- **What is saved**: `Progress` (`src/gull/app/progress.ts`: `done`, `best`, `found`, `second`; `withRun`); a save
  from before must load, and be written back, exactly as it was. **The service record** is `src/gull/game/service.ts`
  (worked out from the records there are, kept nowhere itself; shown at the head of Form 7G by
  `src/gull/ui/OrdersPaper.tsx`).
- **The story's calendar** is in `docs/story/bible.md` ("Calendar, June 1967"): File 2 is Wednesday 7 June at 18.30,
  File 3 Saturday 10 June at 13.05. File 7's own day is Saturday 17 June at 10.50.
- **File 7's tests**: `tests/gull/m7.test.ts`, `m7pilot.test.ts` (with the pilot in `m7pilot.ts`), `m7walkin.test.ts`,
  `m7craft.test.ts`, `cruiser.test.ts`. The `campaign` browser suite plays into File 7 and counts the title's buttons
  (`.gb-menu-files > button`); `fold`, `layout`, the `a11y` suites and the `touch` suites read the title too.

## What to build

The proposal, whole. In short, and where the proposal leaves a thing open it is yours (next section):

1. **An exercise of its own**, offered on the title once File 2 is done, beside the files and not among them, with no
   number. Two to three minutes. It can be flown again. It cannot be lost.
2. **Mother's briefing**: a memorandum about a form, four or five lines. She does not explain why the form exists.
3. **The run**: from the Dorothy May, in over the cruiser's bows, low; down the port lane under the two booms; out
   past her stern to land on the examiner's mark (a new, small thing: yours to choose and to draw; if it floats and
   is solid it is the exercise's own prop and solid, as File 7's lighters are, and nothing is baked). The rule is told
   once as the examiner's conditions and is on the plate as File 7 shows it.
4. **What makes it a game**: File 7's rule of the guns and its chalk, unchanged; her lee gives the breath back; three
   grades by what happened (qualified; qualified, with chalk; qualified, by a route not on the form); a time kept and
   shown, with the best before it.
5. **The result is the enemy's**: an extract from the cruiser's gunnery log, in her gunnery officer's voice, by what
   the player actually did, in order, as the first of the end's two pages; then the form, with the grade and the time.
   **Three different runs give three clearly different logs**, and the same seed and the same inputs give the same
   log: put the three in your report in full, for the owner to read.
6. **The reward**: one line on the service record with the grade, and Mother's one remark. No new book, list or
   medal: the owner asked for no further collection.
7. **Tests** (next but one section).

## What must hold

- **File 7 is not unlocked, and it is not changed in play.** Its tests pass as they are; its pilot's flights and
  timings are as they were (say how you checked). Share its laying of the lane and its guns by moving them where both
  can use them, if that is the clean way; a move that changes no behaviour is welcome, a rewrite is not.
- **Nothing of File 7's story is said or shown**, in the briefing, the radio, the prompts, the plate, the log, the
  form, the title's line or a caption: that the Section is dissolved and Mother has resigned; why the cruiser is
  there and what happens at eleven (so not tea, not the samovar, not a practice over the town, and no hour that
  points at eleven: the proposal's sample log says 10.52, which does; choose another hour); the gull on the
  painters' punt and his signal; the ship's gulls and the friend at the gun tub; the ladder's climb, the tub and the
  ventilator as places that matter; where the run ends and what is let go there. None of File 7's own characters is
  in the scene. Hold this with a test: a list of words and names taken from File 7's story that no line of the
  exercise may hold, and a check that no line of File 7's is said in an exercise's run.
- **It sits in the story after File 2** (Wednesday 7 June) and can be flown at any time after, so nothing in it may
  depend on a later file or contradict one. Give it a day and an hour, add its row to the bible's calendar, and
  check the cast (`story/cast.ts`) before naming anybody aboard: a name already given in File 7 or File 9 must not be
  given to somebody else, and the officer's name is invented (no real person, no real unit).
- **The cruiser firing chalk at a gull must read as the garrison's habit, not as an attack**: the tank's practice
  rounds and the missile batteries' tests are already in the world. Nobody is hurt; the gunnery officer is a man
  with a ledger of chalk, bored, exact, and not a fool. The satire is of the form and the ledger, on both sides.
- **The rules of `CLAUDE.md` that touch this**: the radio's rule (every line through `Mission.say` or `sayLine`, a
  teaching line with its `moot`), the plates' arrival after the lessons, no key letters in a line (`{flap}`,
  `{land}`), a prompt that names the one thing to do, "A delivery lands" (a mark to land on needs something to stand
  on and the landing's look must find it), the HUD on solid plates at 4.5:1 and 16 px at 1080 lines, every objective
  by the keyboard alone and by a trackpad, reduced motion honoured, game logic deterministic and DOM-free with `Rng`.
- **No aircraft, no helicopter, no seaplane and no missile test comes into an exercise's run** unless you decide
  one should and say why; and the tank's gun has no business in the Range.
- **A stranger can do it.** The exercise is met by somebody who has played two files. The first thing on the screen
  after the briefing says where to go; the rule is said once and is on the plate; a gull that is chalked knows why
  and what to do instead (File 7's `LANE_SEEN` is the model: "Seen: too high. Down, below her deck…"); a gull that
  wanders off is brought back by the marker and one line, and the exercise still cannot be lost. If a player sits
  on the Dorothy May and does nothing, say what happens (a nudge, and then nothing worse).
- **The title still fits.** One more thing on the title at 1280×720 and at 960×540, and on a telephone at 844×390 and
  667×375, with every file and button in view as now; the `fold` and `layout` suites hold it. It is not offered to a
  fresh save, and an old save that has File 2 done sees it at once, with no "new" noise beyond one quiet mark.
- **By thumb.** Flying, steering and landing are all the exercise asks. Either it is offered to a thumb and you
  have flown it by the two-thumb player (`tests/e2e/thumbs.cjs`), or it is not offered there and the title says what
  it wants, as it does for a file (`forThumb`). Offered and unproved is the one answer that is not allowed.
- **Sound**: reuse File 7's (the bursts, the chalk, the whistle if it has one) and a suite of music that is there.
  Nobody building this can hear: make no new sound unless you must, and then by the ledger's rule with its caption.
- **Nothing is baked, and no file of the fixed scenery changes.** If you find you need one to, stop and say so.

## Yours to decide (D693 to D698; build what you recommend, record each as open)

- **D693** How it is built: its own id in `OPERATION_IDS` (and so a row in every table above), or a mode of File 7.
  *The lead's lean:* its own id and its own class, with the lane and the guns shared; say what you chose and why.
- **D694** The day and the hour, and the wind and tide with them (File 7's are a light south-westerly, two hours into
  the ebb, clear). The water's level decides how much of her side there is to hide under: fly it before you fix it.
- **D695** The mark astern: a dan buoy, a mooring's barrel, the Dorothy May brought round, or something better. It
  must be findable from the lane's end without the marker, and standing on it must end the exercise.
- **D696** What a chalking costs here. File 7's is a tumble, the breath gone and one rung on the alert ladder. An
  exercise has nobody to fool; whether the ladder shows at all, or the form's own count stands in its place, is
  yours. "One incident, one rung" is the rule of every file and is not to be changed in `alert.ts`.
- **D697** Whether qualifying is worth days of seniority (`DAYS` in `service.ts`), and how the line reads on the
  record; and whether the three grades can be bettered on a later flight, and which is "best".
- **D698** File 7's first briefing line for those who have qualified ("You have qualified for this. That is not the
  same as being ready." is the proposal's): add it or not. If you add it, File 7's briefing for everybody else is
  exactly as it was, and a test says so.

## Tests, and done when

- **A pilot that uses the player's inputs only** (`tests/gull/pilot.ts`; File 7's `m7pilot.ts` is the model) flies
  three routes on the real town: the lane, clean; the lane with a climb into the guns and back; round the outside of
  the lighters. Each ends on the mark with its own grade and its own log. The same seed gives the same log to the
  letter. Run it on at least eight seeds and say how many qualified, how, and in what time.
- **The literal stranger** (`tests/gull/stranger.ts`: it reads only the prompt and the marker) finishes it, on at
  least four seeds, and the reading waiting on the radio stays under 12 s (as `tests/gull/openings.test.ts` holds
  for the files).
- **It cannot be lost**: a gull that sits still for five minutes, one that flies to Dartmouth and back, one that is
  chalked ten times: none ends in a failure, and each can still finish.
- **The spoiler test** above. **The save**: an old save loads and is written back as it was; a qualification is kept,
  bettered and never lost; the service record's line is there with the grade.
- **The title**: not offered before File 2 is done; offered after; the `campaign`, `fold` and `layout` suites pass
  with it (change a count in them only where the count is the thing that changed, and say so).
- `tests/gull/story.test.ts`, `text.test.ts` and `playbill.test.ts` pass with the new lines; every File 7 test
  passes untouched; `npm run typecheck` and `npm run lint` are clean.
- A new test file that takes over a minute goes into `HEAVY` in `tools/unit-parts.cjs` with its seconds.
- **Pictures** at 960×540 from the player's camera, on Balanced and on Smooth: the title with the exercise offered;
  the briefing; the start, with the ship filling the view; in the lane under a boom; a burst close by; the mark
  astern; the log; the form. And the title at 844×390. Put them in `docs/screenshots/qualify/`.
- **Timings**: the exercise's first click to play in seconds, beside File 7's; a frame's time at the start view
  beside File 7's start (it should be the same scene; say if it is not).

## Hand back

`reports/agents/qualify.md`: what you built and where; the interfaces others need; the three logs in full; the
briefing and Mother's remark in full; every new player-facing line, listed; the pilots' and the stranger's tables;
the decisions D693 to D698 with what you built for each; what is left; anything the owner must decide; and, at the
foot, the paragraph for `CLAUDE.md` ("The exercise after File 2 is File 7's lane with none of its story…": what
binds whoever next touches File 7, the title or the cruiser). You do not edit `CLAUDE.md` or `reports/backlog.md`.
