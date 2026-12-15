# File 1's "go", at either hand (the lead; review 6, W-18)

Branch `lead/pad`. Review 6 said nothing played a whole file at the trackpad's turn rate, and that File 1's literal
stranger then finished 14 of 20. This is what playing it that way found, and what was changed.

## What was wrong

The test stranger turned at 3.2 rad/s, a mouse's rate. Given the trackpad's (`TRACKPAD_RATE`, 1.8 rad/s, and 0.6 of it
up and down) and played through the whole of File 1 on the review's twenty starts:

| | Finished | Unseen | Notes |
| --- | --- | --- | --- |
| Before, trackpad | 19 of 20 | 0 of 20 | one compromised at 190 s (the dispatch never delivered); one took 277 s |
| "Take off" named first only | 20 of 20 | 0 of 20 | off the table at once, four metres from the sentry: heard |
| With the earshot rule, trackpad | 20 of 20 | 20 of 20 | "go" at 60.6 s, the dispatch at 61.3 s, done in 102 to 132 s |
| With the earshot rule, mouse | 20 of 20 | 0 of 20 | the straight way north passes 5.3 to 5.7 m behind the sentry: heard |
| With the river wall's hearing too, mouse | 20 of 20 | 20 of 20 | done in 104 to 132 s |
| With the river wall's hearing too, trackpad | 20 of 20 | 20 of 20 | done in 102 to 132 s |

The fault was not the hand. The plan said "go" the instant the sentry's back turned, and he turns at his post, four
metres from the table, then walks past it. A wingbeat is heard at six metres. So a player who did exactly as the plate
said was heard, seen with the dispatch and hunted, on every start at either rate; the mouse's rate only got away from
the thrown cap more often. On the two bad trackpad starts the gull was knocked down, told where the dispatch went,
stood 2.5 s, took off and was knocked down again, for two minutes.

## What changed

- **"Go" waits for his ears.** `Mission1.goNow()` (`GO = { earshot: FLAP_HEARING + 1, left: 3 }`,
  `src/gull/game/m1.ts`): every man on his round is 7 m or more from the table and has 3 s of looking away still to
  come; a man busy with something hears nothing. With his back turned and a man still near, the plate says
  `planSoon`: "His back is turned. Wait until he is out of earshot." With every man away but under 3 s left it says
  `planLate`: "He is about to look back. Wait for his next round." Through one round of 47.4 s the plate reads:
  wait 16.4 s, out of earshot 4.5 s, **go 5.2 s** (the river wall), too late 3.0 s, wait 9.9 s, out of earshot
  2.1 s, **go 3.4 s** (the fort side), too late 3.0 s.
- **At the river wall he listens to the river.** `RoutineStep.hears` (`src/gull/game/guard.ts`) is how much of a
  wingbeat's reach a man hears while he stands at a step; File 1's river wall has `RIVER_HEARS` (0.5: his plain
  hearing, 3 m). The straight line from the table to the teapot passes 5.2 m behind him there. Walking to the wall
  and everywhere else he hears as before, and no other file uses the flag.
- **On its feet with the thing, the first thing named is the take-off.** `Mission.prompt()`: "Hold {flap} to take
  off. The dispatch goes to the teapot." (before: "The dispatch goes to the teapot. Hold {land} at the marker.",
  which a gull standing on the table cannot do). In the air and on a perch the line is as it was. Inside a room a
  file's own prompt leads, as before.
- **The stranger has a hand.** `Stranger.turn`, `MOUSE_TURN`, `TRACKPAD_TURN`, and `wholeFile(…, { turn })`
  (`tests/gull/stranger.ts`). A landing it began at one marker is dropped when the marker moves 25 m or more away
  (it once held {land} on after recovering the dispatch and came down beside the sentry).

## How it was verified

- `tests/gull/unseen1.test.ts` (new): the stranger plays File 1 whole on starts 1, 4 and 18 at the trackpad's rate
  and 1, 4, 10 and 18 at the mouse's: complete, under 140 s, `stats.spotted` 0, the "ghost" approach, told to wait
  for his ears and then to go, and "go" never on the plate with a man on his round within 7 m of the table. And at
  the wall: a gull flapping 5.2 m behind him is not heard, one 2 m behind him is, and on his way there he hears at
  6 m.
- `tests/gull/planprompt.test.ts`: through a round the plate is wait, wait for his ears, go, by `backTurned()` and
  `outOfEarshot()`; "go" never within 7 m nor with under 3 s left.
- `npm run typecheck` and `npm run lint`: exit 0. The full unit tests: 188 of 190 files and 1,659 of 1,661 tests on
  the first run; the two failures were both File 4 and both from the change to the test player's landing, which
  was then narrowed to the one case it was made for; the fifteen files that use the test player then passed
  (one of them alone, after a time-out under load), and the branch's CI ran everything again.

## The other files at the trackpad's rate

Six of the review's starts each, the stranger turning at 1.8 rad/s, played to the end:

| File | Finished | Time | Notes |
| --- | --- | --- | --- |
| 2 | 6 of 6 | 74 to 97 s | unseen on all six |
| 3 | 6 of 6 | 61 s | unseen on all six |
| 4 | 6 of 6 | 144 s | unseen on all six |
| 5 | 6 of 6 | 292 s (three starts), 528 s (three, by the second crossing) | questioned four or five times on every start, as at the mouse's rate |
| 6 | 6 of 6 | 673 to 699 s | unseen on three, seen on three |
| 7 | 0 of 6 | lost at 607 s | not a matter of the hand: the test player cannot work the decoding card, so the file's clock runs out. File 7 has its own pilot (`tests/gull/m7*.test.ts`) |

So no file but the first was losing a trackpad player to the turn rate. One thing seen on the way: leaving S-197
with the wheel, a player who is told "over her port side into the river" and instead flies straight at the hotel
roof passes the men on the jetty and is seen on two starts in six. The prompt asks for the river and the next line
says flying with the wheel is loud, so this is the file as designed; it is noted because the test player's old
habit of holding {land} there is what keeps `strangerFinishes34.test.ts` unseen.

## Pictures

`go` and `too late` were looked at on the plate at 960 by 540 from the Custom House gutter, the sentry at the river
wall with seven and three seconds of his back left. The `out of earshot` line was not photographed (the shot landed
a second late, on "go"); the plate is the same one, and `planprompt.test.ts` holds its words and its moment.

## Left

- Files 2 to 6 were played at the trackpad's rate on six starts, not twenty, and none is held by a test at that rate.
- The literal stranger cannot play File 7 at all (the decoding card).
- A hunted gull whose dropped dispatch lies by the sentry is led back under his arm by the marker and the "Snatch"
  prompt. While a man has the gull in his eye the plate could say to put a roof between them.
- The keyboard's turn rate is not played either.
