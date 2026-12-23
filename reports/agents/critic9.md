# Agent critic9: the ninth fresh-eyes review (23 December 2026)

Branch `agent/critic9`, from `lead/small22` (98114b9). **No game code was changed.** The review is `reports/reviews/fresh-eyes-2026-12-23-ninth.md`; its 23 findings are Z-1 to Z-23 at the top of `reports/backlog.md`.

## What I did

- Played the eight files, both second sittings and ten minutes of free flight on the review's twenty starts, as the literal stranger with every hazard laid, and the files with each file's own pilot, in the game's logic on the real town.
- Played each file once, and the two second sittings twice each, in the built game in a browser with the same stranger or pilot at the controls, on Balanced.
- Took 236 pictures (`docs/screenshots/review-9/`, 960×540, JPEG 85, Balanced; `p_` is Smooth; `w` and `v` the way in on the preset the game chooses). The brief says `review-9` and the launch message `review9`: I kept the brief's name, which matches the earlier reviews'.
- Measured the sound, the captions, the volumes, the budget and the load. Read the 523 strings added since the eighth review.

## Tools left behind (`tools/review9/`)

`mk.cjs` and `pieces.cjs` write the step files, `run.sh` runs them one browser at a time; `drive.js` puts `tests/gull/stranger.ts` or a pilot at the page's controls; `probe9.ts.txt` is the scratch probe (copy it to `tests/gull/_probe9.test.ts` to run it, and delete it after); `sum.py` sums its output; `captions.ts` lists sounds with no caption; `openings.js` films each opening for `tools/promo/glitch.py`.

## Checks

- `npm run build`: passed (before the play). `npm run typecheck`: exit 0. `npm run lint`: exit 0.
- `npm test`, once, whole, on a machine another agent's tests and my browsers were sharing: 2,059 passed, **13 failed, every one a time-out** (at 60 to 600 s), in ten files. The ten files run again alone, one at a time: 54 of 54 passed (`firststarts1`, `firststarts2`, `keptcolour`, `lookouts`, `monuments`, `patrols`, `peopleTown`, `strangerFinishes34`, `tankPatrol`, `trains`).
- `tools/budget.cjs` on both presets, `tools/measure-load.cjs` three runs, `tools/measure-sound.cjs`: figures in the review, sections 7 and 12.
- `origin/main` had nothing this branch lacked.

## What I could not check

The sound by ear; the frame clock; a controller, a trackpad or a real hand's aim; any preset on a real graphics card (Z-5 may be the software renderer's alone); whether a person, rather than the literal stranger, can do the optional orders of Z-13. File 7's chase and the free-flight hazards are counted in logic and only glimpsed in pictures. Z-3 was run to the end on three starts, not twenty.

## Things to know

- In a second sitting a probe that opens File 1 or 3 must lay the movers afresh each time (`S.sit` in `drive.js`), or a replay of written-down controls drifts.
- The stranger's figures for free flight after about 320 s are of a gull inside the Old Battery: in the built game {signal} opens File 8 there and the flight is over. Do not read them as "no hazards".
- `S.hplay` stops at File 7's cipher sheet, which pauses the game; the page must work the wheel itself (piece `q7`).
- Faults on the ground of agent `waterside` were seen and not listed: the Higher Ferry slip's dark triangle under the water (`o24_higher_ferry_queue`) is theirs.

## For the owner

- **A medal for a second sitting (D175)?** Recommended: one ribbon for each, or a clasp on the first. The sheet after a second sitting now ends on "Back to the files", which is flat for the harder job.
- **Stand easy under an alarm (Z-2, D145).** Recommended: the garrison stands down with the player, rather than new words on the plate.
- **Should File 1's shot be the same second on every start?** Recommended: leave it. It is there for the first evening.
- **The ends of Files 3 and 4 (40 and 33 s after the job is done).** Recommended: no more than 25 s; the words are good and the sheet can carry the last of them.
