# critic6: the sixth fresh-eyes review

Branch `agent/critic6` (from `main` at 79d05c8, merged with `origin/main` before hand-back). The review is
`reports/reviews/fresh-eyes-2026-12-12-sixth.md`; its findings are a new section at the top of `reports/backlog.md`
(W-1 onwards, all Open). No game code was changed.

## What was done

- **First impressions** (section 1), written and committed before reading the earlier reviews: title, briefing, Ready
  gate and File 1's first two minutes, real key events in the page.
- **The campaign as three players** (section 2): the competent pilots once each with the narrator attached (every line,
  toast and banner timed, and how near each named person came); the literal stranger on the review's twenty seeds of
  every file, whole files on the real baked town, with two variants (`STRIKE`: it drops when the prompt names {poop};
  `LOOK`: its view held to the arrow keys' and the trackpad's turn rates); keyboard and trackpad read from the bindings.
- **The story in play** (section 3): each file's lines in order with time, speaker and do/colour; turns, silences and
  pile-ups measured.
- **The people** (section 4): nearest approach and time within 25 m from the pilots; pictures at 6 m and 25 m and a free
  camera at a man's eye; the town's answers, the tank and the jets from the stranger's records.
- **Every player-facing line** (section 5): 7,755 strings searched mechanically, then read by eye where a search hit.
- **The fifth review's V-1 to V-21** retaken under their old names and steps (section 6), Kingswear on both presets,
  the ten ugliest and ten most modern things, and the street at a gull's eye.
- **The owner's sentences O-1 to O-10** (section 7), each against a named picture.
- **Findings** W-1 onwards (section 8), ranked, with my five and the three best things.

## The numbers, and how they were got

| What | Figure | How |
| --- | --- | --- |
| Competent pilots, one seed each, narrator on | File 1 126 s, 2 59 s, 3 94 s, 4 167 s, 5 543 s, 6 652 s; all A or A+; about 27 minutes of flying | `_probePilot` on the real baked town |
| Literal stranger, 20 seeds a file | File 1 20/20 (93–95 s); 2 3/20 (no drop) and 4/20 (`STRIKE`); 3 20/20 (69–72 s); 4 0/20 (in, then stuck at the ramp); 5 20/20 (281–298 s); 6 0/20 (blown over the castle, lost at 607 s) | `_probeStranger`, capped at 900 s (1000 for Files 5 and 6) |
| File 1 at the devices' turn rates | arrow keys 20/20; trackpad 14/20 (5 stood under the station's roof with a landing prompt) | `_probeStranger` with `LOOK` |
| File 4 by keyboard, by the reviewer | not aboard after 91 s of the file's clock | `tools/review6/play.cjs`, 31 steps, pictures `kb_m4_*` |
| The town's answers | File 1: 1 a run; File 2: 8.5 a run in the first 5 minutes; File 5: 2.2; File 6: 0 | `TownsfolkPlay.log` in the stranger's records |
| Lines | 7,755 strings: no radio line over 140, no key letters, no American spellings, no Section G exclamation in the story (three in toasts), four lowercase speakers in File 6 | `_probeLines` dump, searched |
| Pictures | 140 in `docs/screenshots/review-6/` | `tools/review6/run.sh` pieces a, u, r2, k, hk, k2, hk2, e, m, p, p2, c, mm, and the keyboard play |

The scratch probes (`tests/gull/_probe*.test.ts`) were deleted before each commit and are not on the branch.

## Checks

After merging `origin/main` (66d70fc, the middles), with the probes out of the tree, each to its own log and judged by
the exit code: `npm run typecheck` exit 0; `npm run lint` exit 1 on the first run (an unused variable in my own
`tools/review6/mk.cjs`), mended, exit 0; `npm test` exit 1 with 1,307 of 1,310 tests passing: the three failures were
timeouts (`firststarts1`, `firststarts2` at 600 s, `tankPatrol`'s half hour at 300 s) on a machine shared with agent
wayin's long tests. Run alone afterwards, each file passed (exit 0).

## What I could not do or judge

Sound; feel at a real frame rate; a controller; a real graphics card (V-18); trains moving at Kingswear; people's feet
(not measured this round); the faces of Krull, Grushkov and Golubev (my placed camera was inside the ferry or behind a
wall); the survey; whether the fourth review's in-page stranger's chip loop (nine snatches and set-downs in File 1) is a
player's or that helper's. The end sheets were reached through the campaign suite's hooks, so they read 0:00.

## Questions for the owner, with my recommendations

- **D38 and D55 (file lengths), D47 (File 1 short).** The middles added a beat to Files 3 and 4 and no length: the stranger
  finishes File 3 in 69 to 72 s. *Recommended:* keep File 1 short and kind as D47 says; give File 3 a second thing
  between the pot and the nest (W-5); leave File 4's length alone until its way in is plain (W-2), then cut its last
  50 s (W-13).
- **D40 (checkpoints).** Not judged in play this round; the files a stranger loses (4 and 6) are lost early or not at
  all, so a checkpoint at the half would not have helped any stranger run. *Recommended:* leave it behind W-1 and W-2.
- **D49 (the Dorothy May off the castle).** It ends the file at the castle, where the chain is; Mother leaves from
  the Dartmouth pontoon, 1.2 km from every player at that moment (W-4). *Recommended:* keep the boat there and
  bring the last ferry past the castle steps, or end on a picture of the pontoon.
- **D50 (File 5's second crossing).** No stranger needed it: all 20 made the exchange on the first crossing (156 to
  159 s). *Recommended:* keep it; it costs nothing and catches the player who misses.
- **W-20, "Das Boot".** A novel's and a film's title, both after 1967. *Recommended:* "Das Gull" alone, or keep it as the
  owner's joke knowingly.
