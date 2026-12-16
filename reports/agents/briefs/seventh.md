# Brief: a stranger finishes File 7, and the radio says things when they are true (agent seventh)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the seventh review, `reports/reviews/fresh-eyes-2026-12-16-seventh.md`: sections 2, 3, 7 and 9 in
full. Its pictures are in `docs/screenshots/review-7/` and its tools in `tools/review7/`: use them to retake its
numbers.

- Branch: `agent/seventh`. Preview port: 4273. Scratch: the path the lead gives you.
- Your ground: `src/gull/game/` (File 7, the coach, the jets' and the tank's play, free flight, the survey, the
  message rules), `src/gull/app/` where a rule of the radio or the HUD lives, `src/gull/ui/SheetBody.tsx`, and the
  tests of all of them. No scenery, no ground, nothing that needs a bake. Another agent has the look of the town.

## The owner's words that govern

> "I need to transform this project into a playable, extended, multi-level game ... this game really needs to be a
> best-in-class experience"
>
> "I want to create a bombing mission that mimics the Star Wars Episode IV attack on the death star."

(File 7 is that mission. Nothing of the film itself is taken: no name, line, sound or picture.)

## What the review found, in the order to mend it

Each has the review's number; retake its figure first, mend, then retake it. A finding is closed by a test that
plays it, not by a line in a report.

1. **X-1. The literal stranger finishes File 7 on 0 of 20 starts.** It holds `{land}` at the vent's marker, as every
   other file taught it; the landing assist puts it on her deck; the boatswain's hose (`DECK_S`, `src/gull/game/m7.ts`)
   sweeps it off 2.5 s later; it does the same again about 132 times, with no prompt for some 355 of the 600 s and
   Mother silent from 89 s to 300 s. Mend all four parts:
   - the vent is a drop that is not landed on (`Mission.dropTakesNow`, as File 5's chalk circle: `{land}` looking
     at its marker must never choose her deck);
   - on her deck, and swept off it, the prompt names the one thing to do (off her, up, over the gun tub, `{poop}`
     over the ventilator), from the same test the hose uses;
   - after the second sweep or the second pass without a drop Mother says how, once (File 2's `STRIKE_HELP` is
     the pattern), and after the fourth the drop's ring and label show whatever the setting (`Mission.dropHelp`);
   - the landing coach's line ("Brake with {back} before you touch down...") is not said on or over her: it invites
     the landing the hose punishes, in the same second as Mother's "Do not stand on her".
   Then a test like `tests/gull/strangerFinishes34.test.ts`: the literal stranger (`tests/gull/stranger.ts`, the
   review's trial reader at the code wheel: `tools/review7/`) finishes File 7 on 20 of 20 seeds, and the busiest
   20 s of the radio is under the 12 s of reading (`tests/gull/openings.test.ts` is the pattern). The competent
   pilot (`m7pilot.ts`) must still finish on its ten seeds.
2. **X-12. Two faults in File 7's opening lines.** "The chips in newspaper goes to..." (`src/gull/game/mission.ts`,
   the generic delivery prompt: make the verb agree with a plural label, for every file's things, and test each
   file's own label); and "Mr Tozer's chips are at your feet: {interact}" is said at 13.3 s when they were taken at
   0 s (a `moot` test on the line).
3. **X-3. The jets' warning holds a stranger 12 to 25 s in File 1, at 92.3 s on every first sitting** (File 4 at
   95.1 s, free flight at 47.6 s). Seed the jets by the mission's seed as well as the sortie, so that first
   sittings differ; and while the gull is on its feet or perched and under `SAFE_LOW` (it is never touched there),
   keep the coach's prompt and the plan's prompt under the warning (`Coach.jetsOn`). `tests/gull/jetsFiles.test.ts`
   and the first-starts tests (`firststarts1.test.ts`, `firststarts2.test.ts`) must hold; say what moved.
4. **X-10. Free flight's survey tells each station 30 to 50 s late, and the tank is introduced after it has fired**
   (the Boat Float's description at the fifth station; "Tank, medium, one, with L-plates" at 87 s, the first round
   at 33.4 s). A station's description is said when the station is fixed, or dropped: never two stations on. The
   tank's introduction comes before its first lay in free flight (hold the lay for it, or bring the line forward:
   `GarrisonPlay`, `GUN_QUIET_S`, `SEEN_FRESH_S`). Keep the radio's rule (`Mission.say`, colour only into a quiet
   radio).
5. **X-11. In free flight a stranger stands under a roof's survey pin with no prompt** (Dartmouth station's roof,
   7 m under it for 110 s). Give free flight File 1's "the pin is above you: {flap}" help.
6. **X-14. File 1's end sheet: the "More below" plate sits over the minute line.** A bottom pad in `SheetBody` the
   height of the plate; the `fold` suite holds it at 1280x720 and 960x540.
7. **X-2. File 7 is 57 s on a 600 s clock for a player who knows the way.** Do not build a new act in this sitting.
   Do two things: make the sheet and the briefing say plainly what the file is (the review's "a postscript"), with
   a par time that fits (`parTime`), and write up, in your report, one second beat for the cruiser that you would
   build next, with what it costs: the lead's own thought is that two of her ship's gulls give chase down the
   lane and Baklanov sees them off at the ladder, so that his recruiting pays; say whether you would build that or
   something better. It is decision D94 for the owner.
8. **X-4 and X-16, if time remains. The hazards are never met by a player who plays the file** (86 runs: 0 strikes,
   0 chalkings, no lay in any file, a helicopter's plate on 2 of 11 free sorties). Without making any file harder
   to finish: have the tank's round pass a file's own ground once while the file is played (File 1's early round,
   `TANK_EARLY`, is gone before the lessons end), and say what a stranger now meets on twenty starts of Files 1, 3,
   4 and free flight. No hazard ever ends a file; a strike is one rung and stops short of the ladder's top.

## Rules that bind this work

- Every line is said through `Mission.say`, `sayLine` or `sayTurn`. A line that teaches has a `moot` test if its
  order may already be done. Under 140 characters, British English, dry; Mother never explains a joke; no key
  letters (`{flap}` tokens).
- A lesson gives way to the action in reach (`CLAUDE.md`, File 5's `collar` lesson).
- Game logic is deterministic and DOM-free: no `Math.random`, no wall clock.
- A changed function's callers in `tests/` are found by grep: tests are not type-checked.
- Nothing you do needs a bake. If you find that something does, stop and say so in your report.

## Hand back

`reports/agents/seventh.md`: for each X, the figure before and after from the same tool, the tests that hold it,
every new player-facing line in full, what is still wrong, and D94 for the owner. Then `npm run typecheck`,
`npm run lint`, the tests you touched and the long ones named above, each with its exit code; the full `npm test`
once at the end if the machine is quiet, otherwise leave it to CI and say so.
