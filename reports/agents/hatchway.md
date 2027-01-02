# Why File 4 by thumb failed on CI (agent `hatchway`, B-43)

Branch `agent/hatchway`, from `lead/b10` b12920a. Two things were at fault, one in the player and one in the game. No check, limit or retry was touched, nor `ci.yml`.

## 1. The two flights

**The player's thumb was not where the script said.** A browser gives a page a finger's slide (`touchmove`) with its next frame, and a tap at once; the protocol says "sent" before either. The clock was frozen and the script stepped it straight after sending, so:

- Here, and on a quick CI machine, every turn of the stick reached the page one step late (the page's own record of its events, stamped with the file's clock). The gull weaved, came down on the bow, watched, and went in on "go". It passed.
- On a machine that gave the page no frame for the first seconds, no turn arrived. The gull flew straight east off the roof and {land} took the nearest place in view, the open hatch, unwatched and with Borovsky looking. That it was the file's first frames still being drawn that held the page's frames back on CI is inferred, not measured: flooding the graphics process with 80 frames did not hold them back here.

With the CPU slowed six times the old script flew a different flight here too. The failing flight is made here every time by withholding the stick's moves for the file's first 8 s: in by the hatch at 15 s, the drop at 25 s, "Wait", on the quay at 50 s, lost at 56 s. That is the CI log's order of events and its places, 7 s later on the clock.

## 2. Between 19 s and 42 s

The game moved the gull; the player did as it was told and stood still on the pipe. (−228.7, 1158.3, 4.7) is the potato bucket on the quay: the alert ladder had reached its top, the hatches were shut and the crew put the gull out.

1. Borovsky sees the gull in the hatch's mouth: a question, then sure of it. One incident, one rung; fair.
2. His whistle carries 32 m and reaches every man below. For 20 s after a whistle `Guard.perceive` gave any gull within 18 m at least 0.45 of notice, whatever the mission said. File 4's own rule, that nobody looks up at the pipes below "searching", was overruled, while the screen said "Nobody below looks up. Onto the pipe run".
3. So Ilyin saw it as it walked over him (a second incident, "searching"). From there the crew do look up, and the gull, told to wait over the desk, was seen twice more.

The drop was not taken aft because the same whistle had Golubev off his set. B-41's `logUnseen` worked: he had not got back to his set, calm, before the file was lost.

## 3. What was mended

- **The game.** `Mission4.unnoticed` is the old rule by name (overhead, the boat not being searched, and he not already after the gull), and the whistle's floor in `Guard.perceive` now gives way to it (`GuardHost.unnoticed`, which no other file has). On the plates, on deck, in a search, or to a man already after the gull, nothing changes.
- **The player.** `step` in `tests/e2e/thumbs.cjs` waits for the page's next frame before it moves the clock, so the thumbs are where the page knows them to be. Every suite by thumb has it.

**Tests** (`tests/gull/planprompt34.test.ts`, 20 now; both new ones fail on the old rule): the literal stranger comes in by the hatch under his eye at three moments of his round, stands a second, does as the screen says and delivers the wheel with one incident on the ladder; and four seconds after a whistle nobody notices a gull on the pipes, while on the plates or in a search they do.

Ten starts through his round, seed 1967, the stranger pausing on the ramp before it does as told; wheels delivered:

| Pause | Old rule | New rule |
| --- | --- | --- |
| 0.5 s | 5 of 10 | 9 of 10 |
| 1 s | 4 of 10 | 9 of 10 |
| 2 s | 4 of 10 | 9 of 10 |

## 4. Proof

- The same flight: with the CPU at full speed and slowed six times, the first 60 s are the same to the last digit, every touch included (they were not before).
- Here: `touch3` 3 of 3 (complete, 156 s). The flight that failed, in by the hatch unwatched, 3 of 3 (complete, 157 s).
- CI, run 53228673805 (8118d1d): every job green at the first attempt. `touch3` 3 of 3 (the run's own, then that job run again twice), each 156 s and down at the same spot as here to the decimal. The run of the commit that adds this report comes after it, and its result is in the hand-back.
- Here: type check and lint clean; `planprompt34`, `m4pilot`, `m4` and `wayout4`, 59 tests, pass. The whole unit suite passed on CI, not here.

## 5. What is left

1. **File 4 cannot be played properly twice in one visit (new, not mended: outside the brief).** `Mission4` adds its eight rooms to the world and nothing takes them out, so on a second go `World.roomAt` finds the first go's room and `aboard()` is false inside the boat. Measured in the built game, by the title: 17 rooms, then 25, and `aboard()` on the crate ramp true, then false. The way's prompts stop and the crew ignore the gull. Any player who loses File 4 and tries again meets it. Mend: take a mission's rooms out with its solids in `buildMission` (`src/gull/app/game.ts`), keeping the scenery's own (`passageRooms`). File 6 adds rooms the same way.
2. **Swatted out of the hatch on to the casing, the screen says nothing.** This is most of what is still lost: at a 0.7 s pause, 10 of 40 starts on seeds 7 and 11 were not delivered, and in the two lost starts traced (seed 1967 at 16 s, seed 11 at 10 s) the gull stood on deck among the chain with no prompt and was seen again. A line for a gull on the casing with an empty beak would answer it.
3. B-42 (File 2 by thumb once ran past its limit) may have had the same late thumbs. Not tested.

## For `CLAUDE.md`

> - **A browser gives a page a finger's slide with its next frame, and the protocol says "sent" before that.** A script that steps the frozen game itself must wait for a frame after moving a thumb (`step` in `tests/e2e/thumbs.cjs` does), or each machine flies its own flight: File 4 by thumb failed on CI for it. In File 4 nobody below notices a gull on the pipes for a whistle (`Mission4.unnoticed`, which the whistle's floor in `Guard.perceive` gives way to): only in a search, or if he is already after it.

No decision is needed but the two above. No command was refused. The first commit (77ac134) is attributed to Claude Fable 5.2, as the lead asked; the later ones to Claude Opus 5.6, the model that did the work.
