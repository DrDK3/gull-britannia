# critic5: the fifth fresh-eyes review

Branch `agent/critic5` (from `lead/green3`, merged with `main` before hand-back). The review is
`reports/reviews/fresh-eyes-2026-12-11-fifth.md`; its findings are a new section at the top of `reports/backlog.md`
(V-1 onwards, all Open). No game code was changed.

## What was done

- **First impressions** (section 1), written before reading the earlier reviews: title, briefing, Ready gate and File 1's
  first two minutes played by the fourth review's literal stranger, with real keys.
- **Every file from its third minute to its end sheet** (section 2), from three kinds of evidence:
  - the competent pilots (`tests/gull/m1pilot.ts` to `m6pilot.ts`, the player's inputs only) on twenty seeds per file,
    on the real baked town (File 2's pilot exists only on the stand-in town);
  - a timeline of one pilot run per file (objective changes, every line said, who stood within 40 m);
  - the literal stranger (`tests/gull/stranger.ts`) playing whole files: twenty seeds of File 1, five each of Files 2 to
    5, two of File 6, capped at 20 minutes of the file's clock;
  - pictures of each file's middle (placed for the picture; see below) and of every end sheet, each file won through the
    campaign suite's hooks and File 1 also lost.
- **Yesterday's work retaken** under the fourth review's names (section 3), the ten ugliest and ten most modern things,
  and people's feet counted on both presets.
- **Kingswear against period photographs** (section 4) on both presets, from Britain from Above's 1928 and 1947
  obliques; nothing fixed.
- **The owner's sentences O-1 to O-10** (section 5), each against a named picture.
- **Findings** (section 6) ranked V-1 onwards with size and fix; my five for the next round; the three best things.

## The numbers, and how they were got

| What | Figure | How |
| --- | --- | --- |
| Pilots finishing | File 1: 18/20 (124–129 s); 3: 20/20 (96 s); 4: 20/20 (205–209 s); 5: 20/20 (555–557 s); 6: 15/20 (884–939 s); 2: the strike broke the parade 20/20 on the stand-in town | Scratch Vitest probe, seeds 1000 + 7919k, results in the scratch directory (`pilots.jsonl`) |
| Campaign length, played well | about 32 minutes of flying, more than half of it File 6 | Sum of the pilots' times, File 2 estimated at 110 s |
| Waiting in a file | File 3: 0; File 4: 52 s; File 5: about 340 s; File 6: about 300 s plus a 288 s flight home | Timeline probe, one seed per file |
| The literal stranger | 0 finishes in 42 runs: File 1 0/20 (never took the dispatch), File 3 0/5 (landed beside the nest), File 4 0/5 (stood 3 m off Mrs Wimbush), File 5 0/5 (missed the ferry), Files 2 and 6 unfinished at 20 minutes | Scratch probe of `stranger.ts`, whole files |
| Pictures | 105 in `docs/screenshots/review-5/` | `ls docs/screenshots/review-5 \| wc -l`; made by `tools/review5/run.sh` |

The scratch probes (`tests/gull/_probe*.test.ts`) were moved out of the tree before each commit and are not on the branch.

## Checks

After merging `origin/main` (which had changed no game code since my base): `npm run typecheck` exit 0, `npm run lint`
exit 0, `npm test` exit 0 (140 files, 1,236 tests). Each to its own log, judged by the exit code.

## What I could not do or judge

- **Sound, feel at a real frame rate, a controller, a real GPU.** Every picture is SwiftShader at 960×540.
- **The inside of S-197** (File 4): a gull placed at the wireless office stands on the casing; I did not find how the
  game shows the interior to a placed gull.
- **File 2 on the real town by a pilot**: none exists.
- **The files' middles were placed, not played**: the gull held on its start while the file's own clock ran, then put
  where a pilot was, so objectives in those pictures are not done. A parked File 5 is lost at 267 s; its gate picture is
  therefore at 255 s.
- **The end sheets were reached through the campaign suite's hooks**, so their times read 0:00 and File 2's grade is the
  hook's.
- **Kingswear in the 1960s**: no photograph of the 1960s could be read. Wikimedia's image host refused (403), so the
  photograph of the station in 1970 was not seen, only its page's text; per the brief, I did not look for it elsewhere.
  The photographs read (1928, 1947) are black and white: colour is not judged.
- **The survey** was not flown through; only its length was worked out (22 stations, about 5.4 km).
- **A train in the station**: none was in my pictures.

## Questions for the owner, with my recommendations

1. **How long should a file be?** Files 1, 3 and 4 take a competent player two to three and a half minutes; File 6
   takes fifteen, of which ten are waiting or commuting. *Recommendation:* aim for five to eight minutes each, with one
   obstacle in the middle of every quiet route, and cut File 6's tail (V-3, V-8).
2. **Should File 2 be losable?** It cannot be lost today. *Recommendation:* keep it unlosable (it is the bombing-run
   file and should be fun), but have Mother say how after two misses (V-9).
3. **Should a file have checkpoints?** Losing File 6 at minute 12 starts it at minute 0. *Recommendation:* one
   checkpoint in Files 5 and 6, at the half.
4. **Kingswear's next pass**: the station's roofs, dark slate and the modern slab are the loudest (K-1 to K-3).
   *Recommendation:* those three before any more detail elsewhere in Kingswear.
5. **What happens when File 6's last ferry leaves without the warrant?** Today the file goes on, plays its ending on the
   radio and never ends (V-4). *Recommendation:* it is lost there, with an intercepted carbon of its own, like the
   other files.
