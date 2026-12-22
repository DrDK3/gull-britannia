# critic8: the eighth fresh-eyes review (17 December 2026)

The review is `reports/reviews/fresh-eyes-2026-12-17-eighth.md`. Its rows Y-1 to Y-19 are a new section at the top of `reports/backlog.md`, all Open; nothing else in the backlog changed. No game code was changed. Pictures are in `docs/screenshots/review-8/`, the step files and the tools that took them in `tools/review8/`.

Branch `agent/critic8`, from `lead/round5-start` (ecade92: `main` a09d878 with agent `coachwork` merged as handed back), with `origin/main` merged before hand-back.

## What I did

- **First impressions** (pieces `a`, `f`, `w`, `v`): the title, the briefing, the Ready slip and File 1's first three minutes as a stranger with real keys and clicks; free flight's first three minutes; the title at 1280×720 and 960×540, by keyboard only.
- **Going home**: five addresses (Foss Street, the Floating Bridge Inn, St Saviour's, the booking office, the Lower Ferry), each from the road at 1.8 m and from a perch, on the higher preset, and the Dolphin.
- **File 8** as three players: the file's pilot on seeds 1 to 20; the literal stranger (`tests/gull/stranger.ts`) on the review's twenty starts, at the mouse's, the arrow keys' and the trackpad's turn; its rooms posed from the chase camera (13 pictures). Free flight's stranger, twenty starts of 600 s and two of 1,500 s, for whether it ever finds the battery.
- **The three endings of 16 December** (Files 7, 3 and 4): each file's pilot on seeds 1 to 20 and the stranger on twenty starts; File 3's and File 7's starts read line by line for what was said.
- **The hazards together**: the stranger on twenty starts each of Files 1, 3, 4 and free flight, with every hazard the controller lays (`layFile` plus the helicopters and the batteries, seeded as `game.ts` seeds them).
- **The owner's rows O-67 to O-76** and the seventh review's X-1 to X-17, each against a picture or a measurement; review 7's pictures retaken under their old names where there was one.
- **Every player-facing line** added since the seventh review (`git diff fa154cc..ecade92`).
- **How it runs**: `tools/budget.cjs` on both presets at the budget suite's four views; `tools/measure-load.cjs` three times.

## The numbers that matter

| What | Result | How it was got |
| --- | --- | --- |
| File 8, stranger | 20 of 20 at the mouse's turn (over at 73.2 s), 20 of 20 at the arrow keys' (69.2 s), 20 of 20 at the trackpad's (74.6 s) at the trackpad's; every start the same to a tenth of a second; never thanked; the van never close | scratch probe on `stranger.ts` |
| File 8, pilot | 20 of 20, A+, over at 68.1 to 68.2 s | scratch probe on `m8pilot.ts` |
| File 8, found in free flight | 0 of 20 in 600 s; 0 of 2 in 1,500 s, both of which stood on the castle's survey station (the last of 22, 57 m above the gunports) at about 750 s | scratch probe, `passagesFound` watched |
| File 7, stranger / pilot | 20 of 20 / 20 of 20; the way home adds 60 to 76 s / 74 to 80 s; the stranger was chalked by the Protokol 1 to 10 times on the way in, and cuffed by the cooks on one start of twenty (Baklanov sees them off in 3 to 4 s) | scratch probes |
| File 3, stranger / pilot | 20 of 20 / 20 of 20; the glint met on every start; 21 s / 23 s from the tin to the nest | scratch probes, five starts read line by line |
| File 4, stranger / pilot | 20 of 20 / 20 of 20; about 100 s / 64 to 67 s carrying the wheel | scratch probes |
| Hazards in Files 1, 3, 4 | sixty starts: no strike, chalking, mark, lay, helicopter or battery; the jets' plate on 8 of 20 File 1 starts (after the delivery) and 16 of 20 File 4 starts | scratch probe |
| Hazards in free flight | every hazard met on every start; the batteries marked the stranger on 8 of 20 (11 rounds at it, 8 hits, 23 at echoes); the tank laid 20 times and fired none; no jets' strike, no rotor strike; 0 to 3 tumbles, no beak emptied | scratch probe |
| Load | title at 25.8 s (median of three) | `tools/measure-load.cjs` |
| Budget | every view inside its caps; the lower preset at the Lower Ferry is 4.132 M of 4.15 M triangles | `tools/budget.cjs`, both presets |
| Checks | `npm run typecheck` exit 0, `npm run lint` exit 0, `npm test` exit 0 (221 files, 1,912 tests, 1,733 s), run once with the probes deleted | logs in the scratch directory |

## What I could not do or judge

- The frame clock on a real graphics card: everything here is SwiftShader on four shared cores.
- Sound: all of it is synthesised and I heard none, so "how to mute" was judged from the screens only.
- A controller, a real trackpad's feel, colour on a calibrated screen, the owner's film.
- Three cameras missed: the Lower Ferry from its road (twice, against a house's flank), the College's gate from the air (twice, in the avenue's crowns) and the path in Above Town (in a hedge). They are said where they missed and not judged.
- The free-flight helper of the picture runs (`tools/review8/helper.js`, the fourth review's) is simpler than `stranger.ts`, and stood under the booking office's canopy for two minutes; the play numbers come from `stranger.ts`, not from it.
- File 8's swing of the gun and the archivist's walk are seen in stills only.

## Notes

- The launch note gave `Co-Authored-By: Claude Fable 5.2`; the session's own instruction gave Opus 5.5. My commits carry the session's lines.
- The scratch probes (`tests/gull/_probe8.test.ts`, `_probe8p.test.ts`) were deleted before every commit; their output is in `/tmp/claude-0/s/115872963749/scratchpad/agents/critic8/` (`probe.jsonl`, `pilots.jsonl`).
- `tools/review8/mk.cjs` has two helpers beside the seventh review's: `open2` and `street`, which move an eye to the nearest open ground so that it is not inside a wall.

## Questions for the owner

- **Should File 8 be found by a player who is not looking for it?** I recommend yes, by one sentence: the castle's survey line is the last of the 22 and is said 57 m from the battery's gunports, and at present the survey's completion says nothing more. A line there ("Under it, the Old Battery: three gunports, and somebody's filing") would do it.
- **Should a file's stranger ever meet the batteries, the tank's gun or a helicopter?** Free flight has all of them and they are fair; Files 1, 3 and 4 have only the jets' plate. I recommend one seeded hazard in each of Files 1 and 4, early, on the stranger's own way, and none in File 3, which is better as the quiet one.
- **Should File 8 vary from start to start?** It is the same to a tenth of a second every time. I recommend a seeded round for the archivist, so that a second play is not the first one again.
- **The title at 1280×720**: I recommend the two-column card for every wide screen; it is a CSS change.
