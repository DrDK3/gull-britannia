# Brief: the tenth review's play (agent play10)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the tenth review, `reports/reviews/fresh-eyes-2026-12-23-tenth.md` (§5, "The evening", with its
table of twenty starts a file; §9's rows B-5, B-9, B-19 and B-23), with its pictures in
`docs/screenshots/review-10/` (`s5_*` for File 5's second sitting). Then the reports of the rounds you build on:
`reports/agents/sitting.md`, `reports/agents/sitting5.md`, `reports/agents/ninth.md`.

- Branch: `agent/play10`. Preview port: 4359. Scratch: the path the lead gives you.
- Your ground: `src/gull/game/` (Files 1, 3, 5 and 6 and their second sittings, the story's tables), their tests and
  pilots in `tests/gull/`, and the little of the view a new thing to carry or stand on needs. The people, the
  props' looks, the vehicles and the boats are other agents' this week (`faces`, `things`, `craft3`): if you need
  a new prop drawn, draw it plainly in a file of your own and say so.
- Decision numbers: yours are D246 to D249.

## Why

The review flew every file twenty times as the literal stranger and as the pilot. Four things in play came out of
it; the owner has not played them and will meet them as a stranger does.

> File 3 is now under a minute. The tin is in the beak at 10 s and home at 32 s. […] The second sitting is the
> file the first ought to be.
>
> [File 5's second sitting] is five lengths of the same reach of river. […] Worth replaying? Once, gladly, for the
> coat. Not twice, for the river.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Each item ends with its file
flown twenty times by the stranger and by the pilot, the figures in your report beside the review's.

1. **File 1's second sitting ends, and never leaves the player under a prompt that is no longer true (B-23).**
   Two things, the first a possible fault:
   - The review's two pilots that did not finish "end at 264 and 273 s with everything handed over and no sheet,
     which I did not follow up". Find those starts (`tests/gull/secondStarts1.test.ts`, `m1second.ts`; the
     review's own runner is in `tools/review10/`: `probe10.ts.txt`, `run.sh`), and say what happened: if every order was done and the file did
     not end, that is a fault to mend with a test that holds the start; if the pilot simply ran out of its own
     clock, say so with the figures.
   - Start 127704, the stranger: the dispatch is knocked out of the beak, and it stands 502 s under "They have
     seen you. {flap} off, and away over the roofs to the marker." Once nobody has the gull or the dispatch in his
     eye the prompt names the thing lying there and the one action that takes it (the rule of "After the tag, the
     plan is on screen": never "go" while an eye is on it); the marker goes back to it (`strayItem`). The stranger
     then picks it up or the review's figure is explained.
2. **File 3's first sitting has a middle a stranger meets (B-5).** Today the stranger has the tin at 10 s and is
   home at 32 s (median 56 s for the file, 71 s a week ago); the pilot takes 73 s. The reviewer's proposal, which
   the lead takes as the default: the first sitting takes the second's stop under the Embankment wall (D196: the
   tin goes to the ledge before the nest takes it), in a form a first-time player can do, with its own words; or
   the scout comes before the lid opens. Choose by what makes two to three minutes of play in which the player
   does something and watches something, not by what makes it longer: no wait under one prompt past 30 s
   (`openings.test.ts` holds the first three minutes; `tests/gull/stranger.ts` has `tail`). The second sitting
   must stay the harder of the two and never meet the first's words ("Files 1, 3 and 5 have a second sitting, and
   the first must never meet it"). Osipov's count, the glass, the plan's three states and "A delivery lands" all
   stay true (`m3.test.ts`, `planprompt34.test.ts`, `m3pilot.ts` on twenty seeds, `strangerFinishes34.test.ts`,
   `m3putback.test.ts`).
3. **File 5's second sitting flies the river three times, not five (B-9).** The first pasty is aboard the ferry:
   the reviewer's proposal is Mr Tozer's flask and his lunch. So the first button goes with something that is
   where the dog is, and the second lunch is still fetched from the other end of the river with Krull's eight
   seconds and Kulik's net as they are (`m5coat.ts`: `CoatPlan` is the plan, where the gull stands, the marker and
   the prompt; `m5second.ts`; `secondStarts5.test.ts`). Whose lunch it is and what Mother says of taking it are
   yours to write, in the file's voice. Fly it with the `Narrator` attached (`second.test.ts`). The stranger's
   477 s should come down towards the first sitting's 288 s, and the longest stand under one prompt (64 s) must
   not grow.
4. **File 6 says a second thing under a long prompt (B-19).** On 13 starts of 20 the stranger stands 58 to 143 s
   in the first two and a half minutes under the one prompt about the gale; at the end, start 48514 hangs 209 s
   over the Dorothy May under "Over the Dorothy May's pot, {interact}: leave the ring." and never drops it. For
   the gale: a second line after 30 s that says what else to try (lower, the lee of the roofs, the other bank:
   whatever is true of the wind's plan that night), through the mission's own prompt rule, not a new mechanism.
   For 48514: find why it never drops (the stranger presses what the prompt names; if `{interact}` there does not
   leave the ring, the prompt or the reach is wrong), mend it and hold the start in a test. The file's clock, the
   queue, the chain and the ending (`m6.test.ts`, `m6pilot.test.ts`, `m6end.test.ts`, `turns.test.ts`) stay as
   they are; start 8919 (the key to the light lost at 576 s) is to be explained, not necessarily mended.

5. **The staff car is where the words say it is (B-25, the lead's own finding).** The briefing ("The Colonel's
   staff car will be aboard, with the Marshal in it"), Mother ("The Colonel's staff car is aboard. It was pushed
   there"), the soldiers' line, the intercepted record ("06.31 Staff car embarked") and the second sitting's
   lines all put the car on the ferry; the game stands it, the Marshal and the Colonel on the Dartmouth slip
   (`ROUTE.at(BERTH_D - 38, 3)`, `src/gull/game/m5.ts`, `m5watch.ts`), where they stay as she leaves, and
   Mother's line is on the screen while the player looks at the car ashore. Make one true. The lead's default is
   the cheaper: the words (the car is pushed to the slip, by hand, engine not used; the record's 06.31 says so;
   the Marshal sends his instruction from there), every line still in the file's voice. Putting the car aboard
   is the better picture and the larger change (a prop that rides the ferry with its solid, the Marshal and the
   Colonel carried with her, the tail's `MARSHAL_HOME`): do it only if items 1 to 4 are done and it can be flown
   twenty times in both sittings.

## What binds you

- Rule 4: everything that affects play is deterministic and DOM-free in `src/gull/game/`, with tests. No
  `Math.random`, no wall clock.
- Rule 6: no key letters in player-facing text (`{flap}`, `{interact}`). British English; Mother is brisk and
  never explains a joke; a radio line under 140 characters; every line through `Mission.say`, `sayLine` or
  `sayTurn` ("The radio has a rule"). After any change to player-facing text run `tests/gull/story.test.ts` and
  `tests/gull/text.test.ts`.
- "After the last order the sheet comes within 25 s" (`tails.test.ts`), and the medals' figures
  (`tests/gull/medals.test.ts`) if a file's length or score moves: say what moved.
- A whole `npm test` is hopeless on this shared machine: run the files you touch and the ones named here, each
  to a log with its exit code, and let CI judge the rest. A test that times out under load is run again alone; a
  test that fails by its own numbers is a fault.
- Nothing is baked by you. A new thing to stand on is a prop of the file with something drawn under it
  (`tests/gull/filesFeet.test.ts`, `delivery.test.ts`: "A new drop needs something to stand on at it").

## Hand back

As `dec14.md` says: `reports/agents/play10.md` (what changed, interfaces, how verified with numbers: the
review's table again for Files 1 second, 3, 5 second and 6, before and after; what is left; and "For the owner"
with one plain question each), a row for this round in `reports/backlog.md` (the lead will number it; four
columns), your decisions D246 to D249, pictures of each new moment in `docs/screenshots/play10/` (one browser at
a time, and expect to queue for it), and CLAUDE.md notes for any rule the next agent must know. Merge
`origin/main` before handing back, push, and hand back without waiting for CI.
