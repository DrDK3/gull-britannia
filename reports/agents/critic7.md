# critic7: the seventh fresh-eyes review (16 December 2026)

The review is `reports/reviews/fresh-eyes-2026-12-16-seventh.md`. Its rows X-1 to X-16 are at the top of `reports/backlog.md`, all Open. Nothing else in the backlog was changed, and no game code was changed.

## What I did

- **Played File 7 three ways:**
  - the competent pilot (`tests/gull/m7pilot.ts`) on 10 seeds;
  - the literal stranger (`tests/gull/stranger.ts`) on the review's 20 seeds;
  - two variants of the stranger: a smart dropper (1 seed, the other 9 stopped as identical), and a trackpad turn plus smart dropper (5 seeds).
- **Ran the hazards with the stranger:**
  - Files 1, 3 and 4 on 20 seeds each, as a first sitting;
  - free flight for 300 s on 11 sorties;
  - 15 later sorties of the files.
  - That makes 86 runs, with helicopters laid as the controller lays them.
- **Took the pictures:** 84 at 960×540 in `docs/screenshots/review-7/`, on all three presets (named by preset in the review). They cover:
  - first impressions;
  - File 7;
  - every owner row I could picture;
  - the sixth review's W-7 and W-15 retaken under their old names.
- **Read** every player-facing string added since 12 December (`57cd088c..HEAD`).
- **Ran** `tools/budget.cjs` on both presets at the budget suite's four views, and `tools/measure-load.cjs` three times.

## The numbers that matter

| What | Result | How it was got |
| --- | --- | --- |
| File 7, stranger | 0 of 20 finish; all compromised at 600 s; 131 to 134 hose sweeps on 17 seeds; no prompt for 353 to 365 s | scratch probe on `stranger.ts`, 20 seeds |
| File 7, pilot | 10 of 10 complete in 56.7 to 56.8 s, A or A+ | scratch probe on `m7pilot.ts`, 10 seeds |
| Hazards | 0 strikes, 0 chalkings, 0 rungs, 0 emptied beaks in 86 runs; the tank laid only in free flight | scratch probe, `layFile` plus `Helicopters` |
| Jets' hold-up | 12 to 25 s in File 1, 17 s in File 4, up to 27 s in free flight | the cue's length and the stranger's stalled time |
| Files' lengths, stranger | File 1: 105 to 132 s (98 s without jets). File 3: 61 s. File 4: 144 s. All 20 of 20 | the same runs |
| Budget, performance | All four views under their caps; m1_opening 572 of 595 calls | `tools/budget.cjs`, compared with `docs/perf/tilebox-after-*.json` |
| Budget, balanced | All four views under their caps; m6_opening 13.70 of 13.9 M triangles and m1_opening 11.44 of 11.65 M; +32 to +86 calls since 12 December, mostly shadow casters (`landmark-fine`, `cars`) | the same |
| Load to the title | Median 26.3 s (25.4 to 26.5 s) on SwiftShader | `tools/measure-load.cjs … 3` on this shared machine |

## What I could not do or judge

- **Things this machine cannot show:**
  - the frame clock on a real graphics card;
  - sound;
  - a controller;
  - a real trackpad's feel.
- **Pictures that did not show their subject:**
  - The higher ferry queue (O-24), the festival banner (O-58) and the platform under the canopy (O-45): my cameras missed them.
  - The hill battery's picture was underground and was deleted.
  - The O-26, O-35, O-38, O-46 and O-63 rows have no picture.
- **The medal toast and the files' own medals:**
  - The toast was not seen on a picture; my pictures are posed.
  - My probes stop at the file's end and do not reach the end sheet, so the file medals are inferred from `fileRule`.
- **W-4 (Mother's last ferry)** was judged from the code, not played.

## Questions for the owner, with my recommendation

1. **File 7's length (D63).** A competent player is done in under a minute.
   - *Recommended:* keep it a postscript, and say so on its sheet. Give the cruiser one more beat after the vent, so that the run is the middle and not the whole.
2. **The hazards (D59, D60).** As the stranger plays, they are scenery.
   - *Recommended:* let the tank's round cross each of Files 1, 3 and 4's own ground once, after the lessons.
   - Seed the jets by the mission's seed as well as the sortie, so that no two first sittings are the same.
   - Keep the coach's prompt for a gull that is perched and safe during the warning.
3. **Medals (D81).**
   - *Recommended:* no change to the medals themselves. The hazard forms will come within reach if the hazards are met.

## Interfaces

No interfaces changed. The tools for the next reviewer are in `tools/review7/`:
- `mk.cjs` writes the piece files;
- `run.sh <url> <piece…>` waits for the machine's browser and writes JPEGs;
- `helper.js` is the fourth review's helper.

## Checks

- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0. The first run failed on an unused variable in my own `tools/review7/mk.cjs`, which I removed.
- `npm test`, run whole once: exit 0. 202 files and 1763 tests passed in 1274 s.
- The scratch probes (`tests/gull/_probe*.test.ts`) were deleted before every commit.
