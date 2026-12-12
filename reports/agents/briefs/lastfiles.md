# Brief: the last files end well (agent lastfiles)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it), then the fifth fresh-eyes review,
`reports/reviews/fresh-eyes-2026-12-11-fifth.md`: its section 2 on Files 2, 5 and 6, "The campaign as one thing", and
findings V-3, V-7, V-9 and V-11 in section 6; then `reports/agents/finish.md` (the agent before you, who made File 6
losable at its last ferry and held the story's turns until the gull is on its feet) and decisions D38 to D40 in
`reports/backlog.md`.

The campaign is about 32 minutes of flying when played well, and more than half of it is File 6; File 6's climax is
at minute 10 and its end at minute 15, after a 1.4 km flight into the gale; File 5 is half waiting, and one missed
ferry loses it; a file lost at its twelfth minute starts again at its first. The story is the best thing in the game
and these two files carry its ending. Your job is that a player who has got this far enjoys the end and is not
punished by the clock. Do the items in this order, commit each on its own with its test, and stop when one is done
rather than leave two half done.

- Branch: `agent/lastfiles`, from the ref the lead gives you. Push after each verified step. Never push to `main`.
- Preview port: 4258. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- Free assets only (rule 1). No new npm dependency.
- **Never run two browsers at once.** Before any picture run, wait until `pgrep -f chrom | wc -l` is 0 and has stayed
  0 for 20 s. Prefer unit tests: this brief is game logic.
- Nothing here should move anything solid. **Do not commit anything under `public/geo/`.**
- Every new line a player reads is in the house voice (`CLAUDE.md`, "Writing for the player"); list every one in your
  report, with where it is said. No key letters: `{land}`, never a letter.
- The numbers to beat are the review's, by its method: the competent pilots (`tests/gull/m5pilot.ts`, `m6pilot.ts`;
  the player's inputs only) on twenty seeds, `1000 + 7919 k` for k = 0 to 19, and the literal stranger
  (`tests/gull/stranger.ts`). Write your measurements as kept tests where they hold a rule, sized so that `npm test`
  does not grow by more than a minute.

## 1. File 6's hand-over does not wait on the seed (V-11)

Five of twenty pilots gave up at Borovsky on the pontoon: seeds 1000 and 32676 (the queue never lined up by 325 s;
the gull was being questioned by the corporal at about 190 s) and 64352, 80190 and 96028 (he never faced the gull,
222 to 246 s). Run those five with a pilot that waits longer and find out whether the moment ever comes. If it can
fail to come, or come only after minutes, make it come (the queue's rule, Borovsky's turn, or a line that tells the
player where to stand); if it was only the pilot's patience, give the pilot and the player the same visible cue to
wait on. All twenty finish.

## 2. File 6 ends where its story ends (V-3)

Timeline (seed 1967): 139 s on the Harbour Office roof waiting for the broadcast, 156 s at the castle waiting for
S-197, the chain at 585 s, then a 1.4 km flight home into 34 knots, and Mother's last line at 879 s.

- **The waits.** Each wait either has something to do that the story wants done, or a plate that counts it down, or
  is cut to under a minute. Say which you chose for each and why. A wait that the story needs (the broadcast is the
  twist) keeps its length only if the player can see it coming.
- **The run home.** After the chain the story is over. End the file there, or within a minute of it, in a way the
  story already allows: read File 6's story and its debrief (`src/gull/game/story/`, `m6.ts`, `m6route.ts`) and choose
  between the Dorothy May coming out to meet the gull at the castle with the ring, the gale veering behind the gull
  for the run home, or the ring left where the gull already is. The owner has kept the gale's rule ("harder, with a
  50 per cent lean"): do not soften the gale during the file's work; after the chain it may turn.
- **The figure:** the pilots finish File 6 in under eleven minutes on twenty seeds of twenty, and the last line of
  the story is said within 90 s of the chain.
- File 6's sun runs ahead of its clock (`M6_SUN_RATE`): if the file is shorter, its dusk must still reach deep dusk
  at the last train. The guards' dark is `Mission6.darkness`: do not change what a guard can see when.

## 3. File 5 is not half waiting, and one missed ferry does not lose it (V-7)

The pilot stands 192 s on Kingswear's gate post (220 to 412 s) with nothing counted down; five strangers of five lost
the file at 267 s by missing one crossing of the Higher Ferry.

- A plate that counts what the player is waiting for (Krull's round with the dog, the ferry's next sailing), from
  the file's own clock (`m5watch.ts`, `m5ferry.ts`), as File 1's plate counts its sentry's routine.
- A second chance at the ferry: her return crossing, or the next sailing, before the file is lost. The file's limit
  is the train (07.05): say in your report what the last possible moment now is, and that a pilot who misses the
  first crossing on purpose still wins.
- The wait itself: if the story allows something to do in those three minutes (the Padre, the coat, the gate), give
  the player the choice; do not invent a new objective that the story does not want.

## 4. File 2 says how (V-9)

File 2 cannot be lost, and gives no help after a missed strike. Keep it unlosable (D39, the reviewer's
recommendation). After the second pass without a strike Mother says how, once, in her own voice (from above and
ahead of her; the action is `{poop}`); after the fourth, the marker on the reviewing stand shows where a drop will
land. Add a competent pilot that flies File 2 on the real town (`tests/gull/realtown.ts`), so that the file has a
figure like the others: twenty seeds, its time and its result.

## 5. A checkpoint at the half of Files 5 and 6 (D40)

A file lost at its twelfth minute starts again at its first. Give Files 5 and 6 one checkpoint each, at the half
(File 5: when the party is aboard for the crossing, or the wheel is set; File 6: at the broadcast), so that "Try
again" on a lost sheet offers the half as well as the start.

- Choose the way that is exactly right, not the way that is quick. Two ways: the mission builds its half-way state
  itself (objectives done, items where they would be, clocks and tide at that moment, guards on their rounds as the
  seed has them at that time); or the controller keeps the player's inputs and plays them again to the checkpoint
  under the loading screen (the game is deterministic by rule 4: prove that a replay ends in the same state, on both
  files, or do not use it). Nothing may wait where a player waits for more than a few seconds, and nothing may
  animate on the loading screen.
- The score is honest: what happened before the checkpoint (incidents, time, the approach) is kept; a file won from
  its checkpoint says so on its sheet in the house voice, and the records (`awards.ts`, progress) do not give a
  checkpointed run a record it did not earn. Propose the rule in your report; the owner decides.
- Accessibility: the choice on the lost sheet is two buttons, reachable by keyboard, with the focus on "from the
  half" first.
- Tests: a pilot that loses after the half and takes the checkpoint wins; the state at the checkpoint equals the
  state a continuous run had at that moment (positions, clocks, items, alert), on five seeds.

If the checkpoint cannot be made exact in the time you have, stop, leave Files 5 and 6 working as they are, and
report what you found: a wrong checkpoint is worse than none.

## What must not break

- Game logic stays deterministic and DOM-free (rule 4); every objective by keyboard and by trackpad (rule 5).
- The radio's rule (`Mission.say`), the plates' arrival, the plan prompts, the jets' policy (none in Files 2, 5, 6).
- Every scripted flight (`tests/gull/m*pilot.ts`), `openings.test.ts`, the stranger's tests agent finish added, the
  trains' timetable in File 5 (it runs its own 07.05 and hides the group `railway`), the tank's short round.
- The `campaign` and `missions` browser suites still pass and stay under their time (CLAUDE.md, "CI is your second
  machine"): run `npm run e2e -- --only campaign` once at the end, when no other browser is running.
- `npm run typecheck`, `npm run lint` and the whole of `npm test`, each to a log with its exit code; `npm run build`.

## Report

`reports/agents/lastfiles.md`: for each of the five, what changed, the figures before and after (pilots on twenty
seeds: finishes and times; the stranger; the waits in seconds), every new line a player reads, what is left, and
anything the owner must decide (the checkpoint's score rule above all).
