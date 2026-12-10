# critic3: the third fresh-eyes review

Branch `agent/critic3`, from `origin/lead/oldtown` at 85f6e96. No game code changed.

## What I did

- Built the game, served it with `vite preview` on port 4229, and took **108 pictures** at 960×540 with real input
  through `tools/shoot.cjs` (97 on the default preset, 10 on the balanced preset, 1 phone page, plus the second review's
  views retaken under the same names). JPEG at quality 88 in `docs/screenshots/review-3/`.
- Wrote `tools/review3/mk.cjs` (makes sixteen step files), `tools/review3/run.sh` (one browser at a time, waits for any
  other Chromium, converts to JPEG, keeps a log per piece) and kept the logs in `tools/review3/logs/`: every state read,
  the glide figures, the lamp-post run, the walking run, each file's first two minutes with held keys.
- Wrote my first impressions and committed them before reading the two earlier reviews; then the ranked findings
  T-1 to T-15, the verdicts on S-1 to S-15, the owner's sentences one by one, and what is best:
  `reports/reviews/fresh-eyes-2026-12-10-third.md` (named so, as the lead asked, because the second review has today's
  date).
- Added "The third fresh-eyes review, 10 December 2026" to the top of `reports/backlog.md` (T rows, all Open). Nothing
  else in that file changed.

## Numbers

- Pictures: 108. Pieces: a b c d e f g k m n o x v w h phone (and p, state only).
- Time per picture: 25 to 65 s at 960×540 (median about 35 s); a piece of eight to twelve pictures took 6 to 9 minutes.
  The title took 26 to 58 s to come up each time.
- The game drew one frame every 3 to 10 s in these headless runs (counted with `requestAnimationFrame`).
- Glide (calm air, let go at 30 m): steady holds 30 m at 11.5 m/s until the shore (20.5 s, 248 m); natural about 10.8:1,
  sinking 0.7 m/s at 7.2 m/s.
- Lamp post at (−342.1, 391): flown at it level at 4.2 m, the gull stopped 0.37 m from its centre.
- Walking: two seconds of {forward} on the Quay moved the gull 5 m.

## What I could not do

- Judge anything on the frame clock (how long toasts, radio lines and lessons stay up; S-12), the flight's feel, sound,
  a controller or a real GPU.
- Reach the payoffs in play (File 2's break, inside S-197, File 5's exchange, File 6's searchlight and boom), the
  dachshund's face, a moored boat or a vessel's ensign close to, the premier's board close to.
- Tell from one picture whether the Smith Street wall that vanished (x01) is the camera's near plane or a gap.
- Check the street plan against 1967 maps.

## For the owner to decide

- T-8: whether the default steady flight should ease into a glide when left alone (the owner's glide sentence is right
  for the natural style and still true for the default one).
- T-12: the parade's banner design (it reads as a real state's flag at the size it is seen).
