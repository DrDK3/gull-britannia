# Agent critic10: the tenth fresh-eyes review (23 and 24 December 2026)

Branch `agent/critic10`, from `lead/roads3` (0de7a14). **No game code was changed.** The review is `reports/reviews/fresh-eyes-2026-12-23-tenth.md`; its 24 findings are B-1 to B-24 at the top of `reports/backlog.md`.

## What I did

- Looked at every class of model on contact sheets (`s_*`, 39 sheets, three views each, triangles counted), then at the worst of them in the game, on Balanced.
- Wrote a tool that finds pieces of a model joined to nothing, or inside out, and ran it on 150 or so subjects.
- Went round Kingswear, and along twelve ways, from a person's height and from the air.
- Flew the eight files and the three second sittings in the game's logic, twenty starts each as the literal stranger and as the pilot; played Files 1, 2, 6 and 8, free flight and the second sittings of 1, 3 and 5 in the built game.
- Retook the ninth review's eyes under their old names where there was one; read the 273 strings added since.
- 236 pictures in `docs/screenshots/review-10/`.

## What I left behind

- `src/studio/subjects.ts`, `main.ts`: subjects for the classes the studio had none for (people of the street, their things, cars, trains, moored types, furniture, batteries, the files' props), and each label's triangles.
- `tools/review10/`: `sheets.cjs` (the sheets), `pieces.cjs` (the pictures), `run.sh` (one browser at a time), `loose.ts` (loose pieces), `lines.py` (new strings since a commit), `probe10.ts.txt` (the evening's probe: copy it to `tests/gull/_probe10.test.ts` to run it, delete it after).

## Checks

- After the merge with `origin/main` (2269216; one conflict, in `src/studio/subjects.ts`, where the jets' subject and mine were both added and both are kept): `npm run typecheck` exit 0, `npm run lint` exit 0, `npx vitest run tests/gull/setPiecesView.test.ts` passed. `npm run build` passed at the base, before the play; the merged studio was type-checked, not opened again.
- The full `npm test` was not run, by instruction.
- The budget is read from CI's own suite on the same code (965dce4), not run again here. Load to the title: 27.7 s, the middle of three, on software.

## What I could not check

- The frame clock on a real card, the sound, a controller, a trackpad. The jets, by instruction.
- Files 3 (first sitting), 4, 5 (first) and 7 were flown in logic only this time; Z-3, Z-8, Z-13, Z-14, Z-19, Z-21 and Z-23 were not seen again, and the review says so of each.
- How long the cars hang over the Higher Ferry's slip in real play (B-6): my page was stepped by a script. The cause was not traced.
- `loose.ts` cannot take the Floating Bridge, the gunboat, the cruiser or the Mi-6; those were judged by eye.
- The picture of the hill battery, the inside of Fore Street's houses and three other bad eyes were thrown away, not published. `r_higher_street_*` is Dittisham's street of that name, taken by mistake; Dartmouth's is `r_dartmouth_higher_street_*`.

## Things to know

- `main` moved while I worked. The lead's branch `lead/b10` already works on part of B-7; the rows are as I found the game at 0de7a14.
- Commits carry the trailer of the session's own instructions (Claude Opus 5.6), not the one in the brief.

## For the owner

- **People before places?** Recommended: yes. The town, the ships and the machines are now ahead of the people in them; the next large round should be faces, shoulders and hands (B-2, B-3).
- **Should File 3's first sitting take the second's stop under the wall (B-5)?** Recommended: yes. It is over in 56 seconds.
- **May the skipper's pasty start aboard the ferry in File 5's second sitting (B-9)?** Recommended: yes. It saves two lengths of the river.
