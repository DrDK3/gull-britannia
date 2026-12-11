# critic4: the fourth fresh-eyes review, 11 December 2026

Branch `agent/critic4`, from `origin/main` at dff3393. No game code changed.

## What I did

- Played the game as a literal stranger from the page (held still and stepped at 60 Hz with the message bus beside
  it; keys as keyboard events; the view turned at a mouse's rate), and wrote first impressions before reading any
  earlier review or agent report (section 1 of the review).
- Played the first three minutes of Files 1 to 6 and free flight, one run each, reading the screen every 5 s and
  logging every radio line, toast, banner, sound and photograph with its time (section 2).
- Flew File 1 twenty times in a scratch Vitest on the real town with the game's traffic, people, tank and jets, by
  `tests/gull/pilot.ts` (player's inputs only), and counted what happened (section 2).
- Took the eight new things from a player's viewpoints on both presets, and read every person's feet against
  `World.footAt` at four moments a minute apart on both presets (section 3).
- Retook all 35 of the third review's views under their own names and judged T-1 to T-15 side by side (section 4).
- Judged the owner's ten sentences against pictures (section 5); ranked U-1 to U-19 (section 6).

The review is `reports/reviews/fresh-eyes-2026-12-11-fourth.md`; its rows are at the top of `reports/backlog.md`.

## The tools (kept, in `tools/review4/`)

- `helper.js`: the page helper (the stranger, placing, the feet count `feet3`).
- `mk.cjs`: writes the step files for each piece (a first impressions, b the files' three minutes, c and h4 the new
  things, j second looks, f, hf and f2 the feet, t the third review's views retaken).
- `run.sh`: waits for 20 s of browser quiet, runs `tools/shoot.cjs` at 960×540, converts to JPEG 85 into
  `docs/screenshots/review-4/`.
- `summarise.py`: turns a run's log into the counts in section 2.

The scratch tests (`_probe.test.ts`: File 1 in twenty seeds; `_probe2`: T-8 hands off; `_probe3`: the {land} climb)
were kept out of the repository.

## The numbers, and how each was got

- File 1 in 20 seeds (test): on the station roof at 15 s in 20 of 20; struck 0, washed 0; swatted 39 (18 starts);
  pelted 74; fed 135; food stolen 78; shooed 26; tank seen 0.
- File 2 (state, one run): swatted 10, 12 cries heard by soldiers, ALARMED from about 60 s to 155 s; nine radio lines
  in ten seconds at its opening.
- {land} held in free flight's breeze (test): climbs about 1.5 m/s, 15 m to 150 m in 90 s, both styles.
- Feet (state, free flight, both presets the same): 43 to 57 walkers more than 0.15 m above `footAt`, of which 2 to 7
  inside the half-metre grids (worst 0.69 m); worst overall 1.42 m at (205, −817), beyond the grids.
- T-8 (test): steady hands off leaves the air at 19.7 s (calm) and 14.9 s (breeze) on meeting the shore; natural
  glides about 11:1.

## What I could not do

Hear anything; judge flight feel or input devices; see the game on a real graphics card; reach an end sheet; see a
jet strike (two staged attempts missed); see a train through the crossing or the engine run round; judge Kingswear
against 1967. Two of the third review's poses (x02, n02) no longer land where they did, so those pairs do not compare.

## Questions for the owner, with my recommendation

1. **T-8: is it meant that the default (steady) flight holds its height hands off until it meets the shore?** I
   recommend yes, it is the assist, and the row is closed.
2. **Should a townsperson's swat count as an incident at File 2's parade?** I recommend no: the landing assist should
   never pick a head (U-1), and at the parade the crowd's noise should not be heard as a gull's.
3. **Should a stranger meet Tank 217 in the first two minutes of File 1?** I recommend yes (U-6): send its round along
   the South Embankment early and say Mother's line then.
4. **The boom and the watchtowers' red and white stripes**: keep them as the garrison's paint, or make them period
   (dark floats and a net)? I recommend period (U-9).
