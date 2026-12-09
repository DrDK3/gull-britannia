# critic2: the second fresh-eyes review (10 December 2026)

Branch `agent/critic2`, from `origin/main` at 9e4d6a7. No game code changed.

## What I did

- Wrote step files for every view (`tools/review2/mk.cjs` writes `a`–`h`, `phone`, `x`; `tools/review2/run.sh <url>
  <pieces…>` waits for any other browser, takes the piece, and makes the JPEGs).
- Took 64 pictures through `tools/shoot.cjs` with real input, 960×540: 50 on the default preset (r01–r50), 6 on the
  balanced preset (h01–h06), and 8 follow-ups on both (x01–x04, hx01–hx04). All on the 9e4d6a7 build served on port
  4217; the served bundle was checked against `dist/` before the first picture. Committed in pieces as they landed.
- Wrote my first impressions (one line per picture) and committed them (a223016) before reading the first review, the
  backlog or other agents' notes; then read them and gave R-1 to R-15 a verdict each.
- The review: `reports/reviews/fresh-eyes-2026-12-10.md` (first impressions, S-1 to S-15 with pictures, places,
  reproduction, size and what good looks like; the R verdicts; what is best). A table of S-1 to S-15, all Open, at the
  top of `reports/backlog.md`.

## Numbers

- 64 pictures in about 52 minutes of browser time over 11 runs: about 49 s a picture, including a 27–54 s load to
  the title in each run. A cold load to the title took 54 s on this machine.
- File 1's first minute flown with keys alone: take-off after 0.3 s of {flap}; the steering lesson passed after a turn
  away and back (0.8 s each way); the station roof landed on 3.4 s after holding {land}.
- JPEG quality 88: 5.6 MB for the 64.

## What I could not do

- Judge the flight's feel (stills only), see File 2's column break (my scripted strike landed the gull on the
  pavement, r27), reach the story payoffs, pose the dachshund closer than 10 m, or tell whether Mother's line lags in
  real play (messages run on the frame clock; I stepped the game frozen).
- No controller, no sound, no GPU: everything is software rendering.
- Free flight was reviewed before the survey (Form 27G) landed on main; when I last fetched, main was at c6c2195
  (benches and people on the performance preset only), and the survey was not on it.

## For the owner

- S-2 and S-1 are design choices as much as faults: how much HUD a stealth game about watching should carry, and
  whether the title should be a picture of the town rather than a folder.
- The Royal Castle Hotel's name is painted on its front (r33) and used in the story; the place-names rule
  (`src/gull/game/places.ts`) names no firm. Probably intended (a building's historic name); worth a decision.
