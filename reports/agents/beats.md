# Agent `beats`: the files' middles and ends (Y-18, Y-8, Y-7, Y-2, File 3's Y-6)

Brief: `reports/agents/briefs/beats.md`. Branch `agent/beats`, from `lead/coach17` 5fa26f5, with `origin/main`
(ff86827) merged in.

| Item | State |
| --- | --- |
| 1. Y-18, the last words' plate | **Built** |
| 2. Y-8, File 7's chase felt once | **Built** |
| 3. Y-7, File 4's walk out has a decision | **Not built** (tried, dropped: below) |
| 4. Y-2 / X-4, a hazard met in Files 1 and 4 | **Decided for File 4** (none, X-4 closed for it); **File 1 not built** |
| 5. Y-6, File 3's seeded starts | **Built** |

## 1. The last words have a plate (Y-18, D145)

- `Mission.standingEasy()` (`src/gull/game/mission.ts`): running, not compromised, and every order that is not
  optional done (at least one). Optional orders (lunch, supper, the pasty) do not hold it off: on the stranger's
  endings they stay open to the sheet. Free flight has no such orders and never shows it.
- `STAND_EASY` (`src/gull/game/coach.ts`): "The job is done. Stand easy while the file is closed." While standing
  easy the coach shows no lesson and no reminder; the mission's own prompt (an action in reach) still shows.
- HUD: `HudState.debrief` (`src/gull/app/game.ts`), drawn in the watch column as `.gb-plate.gb-good.gb-debrief`
  with `role="status"` (read once) and the tick sign (`src/gull/ui/Hud.tsx`, `gull.css`: one rule, nowhere near
  the title's). It goes when the sheet comes, since the HUD goes with `flying`.
- Tests: `tests/gull/standeasy.test.ts` (unit, and the literal stranger through Files 1, 3 and 4 on seed 1000: the
  plate is up within 0.05 s of the last order, stays to the sheet, more than 2 s, nothing taught over it); in HEAVY
  at 130 s (84 s here). `tests/e2e/a11yends.e2e.cjs` waits for the plate in its won run and scans it with
  `scanner()`. **Not run in a browser by me** (CI runs it on the pushed branch); no picture taken of the plate.

## 2. File 7's chase (Y-8, D147)

`CHASE.bakAfter` (`src/gull/game/m7home.ts`, 6 s): fed, Baklanov finishes his chips before he leaves the punt
(`tickHome` in `m7.ts`; his line `m7.bakUp`, "CHIPS FINISHED. COMING UP.", colour). The "low, Baklanov is coming"
prompt waits until he is up.

Twenty stranger starts (`REVIEW_SEEDS`), before / after:

| | before | after |
| --- | --- | --- |
| chase, first line to seen off (s) | 7.3 / 12.3 / 13.3 (min / median / max) | 17.3 / 22.1 / 23.1 |
| seen off | 20 / 20 | 20 / 20 |
| cuffed | 1 of 20 (2 cuffs, 1 tumble) | 1 of 20 (2 cuffs, 1 tumble) |
| time over the 7 m floor in the chase (s) | 0.8 / 2.5 / 7.3 | 0.8 / 2.5 / 8.2 |
| file complete | 20 / 20 | 20 / 20 |
| longest reading waiting (s) | 11.8 | 11.8 |

The stranger obeys "fly low" at once, so it is chased for longer but no more often cuffed: the floor is now felt as
twenty seconds of being followed. 11 s gave 29 to 31 s of chase (two starts), which is too long. `m7.test.ts`,
`m7walkin`, `m7pilot`, `strangerFinishes7a`, `7b`, `story`, `text`: all pass (60 + 27 tests).

## 3. File 4's walk out (Y-7): not built

Tried: a second way past Ilyin's letter, down off the pipe run aft of him to the starboard plates on tiptoe (he
faces port; the plates pass 1.55 m off him, over the tiptoe's 1.4 m), to the torpedo room's door, then the ramp
when both ratings are at the tubes and Borovsky's back is turned (prompts `letterOr`, `platesOn`, `platesWait`,
`platesGo`, from the guards' own `watches`). On five stranger starts it was compromised every time: the stranger
stepped off the pipe at a 3.6 (short of the place), landed loud, the mess heard it, and Krull saw it. To work it
needs its own way down off the pipe (a perch or a hop target) and a lesson for it, and then the pilot and the
stranger at twenty. Reverted; the attempt is kept as a patch at
`/tmp/claude-0/s/115872963749/scratchpad/agents/beats/y7-plates-attempt.patch` (scratch: may not survive).
Stranger's File 4 timeline as it stands: wheel 30.7 s, waits for the letter 35.5 to 70.1 s, out of the hatch 76.6,
paddles 81.8 to 105.5, delivers 127.4.

## 4. Hazards in Files 1 and 4 (Y-2 / X-4, D146)

File 4: none can reach it and none should be moved there. The tank never goes north of n 931 (the file is at
n 1169); the park's battery is under 3 degrees from the hotel roof and never fires at a gull with the file's thing;
`HELI_POLICY` keeps helicopters off Sandquay that night; the jets already pass in 16 of 20 starts. X-4 closed for
File 4 in the backlog.

File 1: not built. Its early tank is 28 to 60 m from the gull only between 1 and 24 s (the lessons end about 6 s),
then 60 to 460 m. With `GUN_QUIET_S.m1` cut to 10 s it laid on none of three starts (seen once). A lay there needs
the tank's timing moved, which is the garrison's and wants the sixty starts I did not run.

## 5. File 3's seeded starts (Y-6, File 3's half)

`Spotter.startAt` (`src/gull/game/spotter.ts`); `M3Watch.countTime`, `recountTime` (`m3watch.ts`); in `Mission3`'s
constructor a stream of the file's seed (`missionSeed`, not the mission's own stream) puts the glass 0 to 3.6 s
into its first stop and Osipov's count at 7 to 10 s, recount 5 to 7. A start anywhere in the round (tried first)
failed two of `m3pilot`'s ways: the glint's lid was never seen, and under the wall met the search party. `m3`,
`planprompt34`, `m3pilot`, `strangerFinishes34`, `wayhome3`, `openings`, `turns`: all pass (66 + 52 tests).

## Verification

`npm run typecheck` 0, `npm run lint` 0. Full `npm test` here: exit 1, 1,918 of 1,919 tests pass; the one failure
is `firststarts1.test.ts` timing out (747 s against its 600 s limit, load average 6 on four cores shared with other
agents). It touches nothing changed here, and the same file passed on CI. CI on 75c7980 (every code change): all
jobs pass, including `a11yends` with the new plate scan, `layout` and `fold`. I ran no browser here and took no
picture of the plate.

## Notes

- No `// handoff:`, no scenery, no bake.
- The first commit carries the trailer "Claude Fable 5.2" from the launch file; later ones carry "Claude Opus 5.5"
  as the session's own attribution says.
