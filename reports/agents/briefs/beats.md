# Brief: a beat in the middle (agent beats)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the eighth review, `reports/reviews/fresh-eyes-2026-12-17-eighth.md` (its sections on Files 1,
3, 4 and 7, on the hazards and on the endings), its rows Y-2, Y-6, Y-7, Y-8 and Y-18 in `reports/backlog.md` (and
X-4 under them), then `reports/agents/middles.md`, `reports/agents/walkout.md`, `reports/agents/homeward.md` and
`reports/agents/volley.md` (how a file's beats, hazards, prompts and tests are made here: copy the shape).

- Branch: `agent/beats`. Preview port: 4297. Scratch: the path the lead gives you.
- Your ground: the play of Files 1, 3, 4 and 7 (`src/gull/game/m1.ts`, `m3.ts`, `m3watch.ts`, `m4.ts`, `m4watch.ts`,
  `m7.ts`, `m7home.ts` and their story files), the hazards' policies and schedules where a file meets one
  (`garrisonPlay.ts`, `jetsPlay.ts`, `helicoptersPlay.ts`, the batteries' play), the mission's ending
  (`mission.ts`: the last words), the plate that shows it (`src/gull/app/game.ts`, `src/gull/ui/App.tsx`: that
  plate only), and the tests of all of them. File 8 and the castle are agent `finder`'s; no scenery, no ground and
  no bake are yours.
- Decision numbers: yours are D145 to D147.

## Why

Every file finishes for a stranger now, twenty starts of twenty. The eighth review's complaint is what happens in
between: the hazards the owner asked for (jets, helicopters, the tank's gun, the batteries) are met in free flight
and almost never in a file; File 4's walk out is a hundred seconds of carrying with no decision in it; File 7's
chase is over three seconds after it starts; File 3 is the same to a tenth of a second on every start; and every
file ends with sixteen to thirty-four seconds of last words in which the player stands still, not knowing whether
there is something to do.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **The last words have a plate** (Y-18). When a file's last order is done and its last words are being said, the
   screen says so in the game's voice (the review suggests "Debrief: stand easy"; yours to better, one short
   line), on a solid plate at 4.5:1, read once by a screen reader, in every file, and gone when the sheet comes.
   It is not shown while anything is still asked of the player. `turns.test.ts` and each file's ending tests hold.
2. **File 7's chase is felt once** (Y-8). The galley's gulls have their chase for ten to fifteen seconds before
   Baklanov reaches the ladder, so that the floor of seven metres is met and the player does something about it;
   nobody loses the file to it who was not told how. The stranger and the pilot still finish twenty of twenty
   (`m7.test.ts`, `m7pilot.test.ts`, `strangerFinishes7a.test.ts` and `7b`); say how many of twenty were cuffed before and after.
3. **File 4's walk out has a decision in it** (Y-7). One beat between the wheel and the pot, of the file's own
   people and place: a sentry turned by the noise the letter makes, a place to wait while a guard passes, a choice
   of two ways out with different risks. It is on the screen as a plan the way File 3's glass is ("wait" and "go"
   from the same test the guards' eyes use; `planprompt34.test.ts`), it never shows "go" while an eye is on the
   thing, and it can be lost only in a way the player was told of. Twenty of twenty for both the pilot and the
   stranger; say the stranger's time from the wheel to the pot before (about 100 s) and after.
4. **A hazard is met in a file** (Y-2, X-4). Decide it and say so: the lead's recommendation is that Files 1 and 4
   each meet one seeded hazard over the stranger's own route inside the first two minutes after the lessons (a
   battery's practice window, or the tank laying its gun), with the warning, the way out and the cost exactly as
   in free flight (a rung, never the end of a file), and that File 3 keeps its quiet. If your own play says a
   hazard spoils a file, leave that file out, say why, and close X-4 for it in the backlog. Sixty starts, as the
   review flew them: how many met a hazard before (none) and after, and how many finished.
5. **File 3 is not the same every start** (Y-6's other half). The sergeant's glass and Osipov's count take their
   starts from the mission's stream, within what the scripted flights and the plan's prompt can bear
   (`m3pilot.ts` on twenty seeds, `planprompt34.test.ts`, `strangerFinishes34.test.ts`).

## The rules of this ground

- Nothing here changes scenery, ground or a baked list. If you find you need to, stop and say so in your report.
- Game logic is deterministic: `Rng` on the mission's own stream, no wall clock. A jets' or a hazard's sitting
  seed is 0 under a web driver and in tests (`Jets.seedFor`): a test that wants a hazard forces it, as
  `jetsFiles.test.ts` does.
- Every line said goes through `Mission.say`, `sayLine` or `sayTurn`; the radio's rule holds (a line that tells the
  player what to do before colour; `openings.test.ts` under 12 s of reading waiting). No key letters in text:
  tokens. British English, dry; Section G never explains a joke; the garrison is human, a bit bored, fond of tea.
  After any change to player-facing text run `npx vitest run tests/gull/story.test.ts tests/gull/text.test.ts`.
- Accessibility: keyboard alone and trackpad alone still finish every file; reduced motion honoured; a new plate
  goes through the a11y suites' pattern (`tests/e2e/`, `scanner()`), and the `layout` and `fold` suites at
  1280×720 and 960×540.
- Agent `finder` may also touch `mission.ts` and `App.tsx` (File 8's status and the cabinet's row). Keep your
  changes there small and in one place each, so the two merge.
- The long tests are long: run a file's own tests and pilots after each item, and the full `npm test` once before
  you hand back.

## Hand back

`reports/agents/beats.md`: what was built and what was not, the figures for each item (of twenty or of sixty,
before and after; times; the longest stretch without a prompt), the tests added, and decisions D145 to D147 with
your recommendation for each.
