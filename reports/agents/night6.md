# File 6 for a first-time player (the lead; the sixth review's W-1)

## The fault

The review's literal stranger (`tests/gull/stranger.ts`: it reads only the prompt on the screen and the marker)
finished File 6 on none of its 20 starts. It never reached the Colonel's window. Five things were wrong, in the order
a player meets them.

- The marker stood on the window itself, 72 m up and 700 m dead into 22 knots rising to 28. A gull that climbs at it
  is in the full gale, makes no ground and is blown south over the castle. Nothing on the screen said the wind is
  weaker near the ground.
- The coach's kite lesson then told it, four times, to hold `{back}`: the one thing that cannot be done on the way up.
- At the wing, `{land}` at the marker came down on the Adjutant's rail, not at the Colonel's window: the nearest perch
  in the landing assist's cone, while the window's own place was beyond its reach.
- The doze was taught by a lesson that was gone before the player was there. On the terrace nothing said whether the
  Colonel was asleep, how long for, or where the orderly was.
- **None of the file's lessons was ever drawn for a real player.** The quiet HUD (the default) puts a lesson's
  prompt, the wind mark, the orders and the toasts away at "the moment that matters", which was the last minute, a
  man after the gull, or the alert at "searching" or above. File 6 stands on "searching" from its first second, so
  its whole night was that moment. The review's stranger reads the coach's prompt and not the screen, and never knew.
  Found by the lead's first picture of the way up, which showed Mother's line and no prompt above it.
- With the warrant in the beak the prompt was "Set down leave warrant", and the one lesson about the hand-over named
  only `{interact}`. The stranger set the warrant down 50 m up and did not see it again. On the rail in front of
  Borovsky nothing said to wait for him to turn.

## What changed

| What | Where |
| --- | --- |
| The way up is marked low and up the wind: seven marks from the nest, over the low streets, up the valley behind the Embankment, round the south-west end of the College's front and up its lawn to the wing (lifted over the front it lost a minute in the gale). The marker goes on from mark to mark, by the nearest piece of the way, and comes back if the gull is blown down it | `M6_WAY`, `WAY` (`src/gull/game/m6route.ts`); `Mission6.tickWay`, `onTheWay`, `wayMark` |
| The screen says how: "Fly low to the marker and hold {forward}: the gale is weaker near the ground." It is the file's first lesson, on until the warrant is taken, and the same line comes back on any later leg flown into 6 m/s or more of headwind with the marker more than 25 m off (held 6 s, so that a gust does not flicker it) | `LESSONS.m6` `upwind` (`src/gull/game/coach.ts`); `UPWIND`, `Mission6.upwindNow`, `upwindShown` |
| No kite lesson in File 6 | `Teaches.noKite` (`coach.ts`), `Mission6.noKite` |
| The gale rises later: 22 knots until 150 s, 28 by 270 s (it was from 40 s over 200 s), so the one leg that must be flown upwind is learnt in the lighter wind. The later steps are as they were | `WIND_STEPS[0]` (`src/gull/game/m6.ts`) |
| In File 6 alone, flapping hard always makes way into a gale: 3.5 m/s over the ground into any headwind up to 18 m/s, tapering to slipping back 1 m/s at 23. It changes nothing under about 15 m/s of headwind. A game rule, not the bird's (decision D70). Free flight's gale is as it was: built for every file at first, the rule failed three of `tests/gull/weather.test.ts` on CI (low down 3.6 m/s made good where 3.5 is the most; at 30 m blown back 0.99 where it is to be more than 1; the lee no longer half as fast again as the open), so the mission sets it | `Gull.galeWay` (set in `Mission6`'s constructor), `GALE_WAY`, `headwindFloor`, `flapLimit` (`src/gull/game/gull.ts`) |
| `{land}` at the marker comes down at the Colonel's window: on his balustrade (`drop:rail`), and from there, when the way in is clear, on the floor at his sill (`drop:sill`). Near the wing with the marker in view the assist gives that place or none, never the Adjutant's rail. With the warrant in the beak it is the rail before Borovsky | `Mission6.findPerch`, `snatchPlace`, `steppingIn`, `MARK_LANDS`, `PLAN_6` |
| The plan is on the screen at the window, from the test the Colonel's own eyes use: in the air "Look at the marker and hold {land}…"; on the balustrade "The Colonel is awake. Wait here for his head to drop. Or spoil his tea." / "Not this doze: he wakes too soon, or the orderly is due with the tea. Wait for the next." / "His head is down. In at his window with {forward}, then {interact}: two pulls." (or, once he has gone to the station, the same with "The Colonel has gone to the station."); inside, "He is awake. Walk out by the window with {forward}." / "Walk out by the window with {forward}, and fly." "Go" is shown only with 9 s or more of the doze left and the orderly 10 s or more from the door | `Mission6.planKey`, `officeClear`, `Plan6`, `PLAN_6`; `planAir` … `planOut` (`src/gull/game/story/m6.ts`) |
| The hand-over is said step by step and the warrant is never offered to be set down: "The warrant goes into Borovsky’s hand, on the ferry pontoon. Hold {land} at the marker."; beside the rail "{flap}, then hold {land} at the marker: onto the rail in front of Borovsky."; on it "Wait on the rail. When the corporal reads a ticket, Borovsky turns to you" and then "{interact} Into Borovsky’s hand". Set down all the same, the warrant has the marker back and its own line | `Mission6.prompt`, `handKey`, `onQueueRail`, `givenMark`; `toBorovsky`, `hopRail`, `backToIt` |
| The waits are said: beside Mrs Wimbush before the broadcast, at the castle before the boat, at the Adjutant's window while she fetches the warrant; and the key's marker stays on the Harbour Office roof until Mrs Wimbush sets off (it flipped between her and the castle for 150 s) | `toOffice`, `waitKey`, `waitChain`, `errand`, `walkPin` |
| The HUD's moment that matters is a rung above where the file's alert stands: in File 6 the garrison alarmed, a man after the gull, or the ferry's last minute. Until then the lesson's prompt, the wind mark (the file is about the wind), the orders and the toasts are on the screen as in every other file. Files 1 to 5 and 7 are unchanged (they stand on calm) | `AlertLadder.standingLevel`, `roused`, `levelAt` (`src/gull/game/alert.ts`); `climax` in `publishHud` (`src/gull/app/game.ts`) |
| The `doze` and `hand` lessons are gone (the plan and the hand-over's own lines say it where it happens) | `LESSONS.m6` |
| The item is "Warrant" ("Leave warrant nearby" read as an order) | `src/gull/game/items.ts` |

## The stranger

`tests/gull/stranger.ts` learnt two readings, each what a person told the same words would do: a prompt that begins
"Fly" and says "hold {forward}" is flown with `{forward}` held; a prompt that begins "Fly low" is flown 2.5 m over
what is ahead, with the view pointed down far enough to leave steady flight's level band (it held 13.7 m over the
river for ever on a small correction).

## How it was verified

- **The literal stranger on the review's twenty starts: 20 of 20 complete** (it was 0 of 20). At the College in 105
  to 157 s; the warrant at 152 s on 18 starts (153, 156 and 234 s on the others), by the doze on all; into Borovsky's
  hand at 203 to 282 s (the last ferry is at 600 s); the key at 558 to 562 s by the moon side; the chain at 585 s; the
  ring at 616 to 656 s. The alert never rose on 14 starts, by one question on 2 and by two on 4; the optional
  `fasting` failed on 5.
- `tests/gull/night6.test.ts` (12 tests) holds the rules: the way is low and round the College's end; the marker goes
  on mark by mark; no kite; the gale's first step is not before 120 s; `flapLimit`'s figures; "go" only inside the
  window it promises, and a gull that goes in at "go" is unseen (three seeds); the landing's place at the wing and at
  the pontoon; the warrant never offered to be set down; the two waits.
- `tests/gull/strangerFinishes6.test.ts` plays one start to the hand-over (under 330 s) and one to the end.
- The HUD's rule: `night6.test.ts` holds `roused` on a calm ladder and on File 6's, and the `missions` browser suite
  checks that File 6 opens with no climax and its first lesson as the prompt. Pictures at 1280×720 on the higher
  preset: the way up with the prompt over Mother's line, "wait" and "go" from the balustrade (the chase camera clear
  of the wall), the tray, the way out, the rail before Borovsky.
- File 6's existing tests pass: `m6.test.ts`, `m6pilot.test.ts` (six routes), `m6end.test.ts`, `turns.test.ts`:
  63 tests in the six files. Three of them needed their scripts looked at, and none was a change of rule: the quiet
  route turns its back to the gate before it leaves the rail (Pte Kulik is 7 m off, and a leap his way on a gust was a
  question); the Adjutant's route turns right round before its leap (turned a third of a second, it leapt in at her
  open window when its half-turn was to the east); and the turns' test keeps its hands-off gull 25 m over the ground
  (the new wind took it onto the hill behind Kingswear, where "put back at 40 m" is on its feet).
- The other files' strangers, the openings, the coach's and the flight's tests: see the commit's checks.

## What is left

- The `light` lesson stays on the screen for two minutes over other prompts after the hand-over.
- The stranger takes the moon side at once on every start; the glass and the Wing are flown only by the scripted
  pilot.
- Asking the Adjutant is not played by the stranger (it takes the doze on every start).
- W-8 (four speakers in lower case) and W-9's remaining lines are untouched.
- A player who takes off from the Adjutant's terrace facing her open window flies into her room (the scripted pilot
  did). The way out is the window it came in by; the screen says so only in the Colonel's office.

## For the owner

Decision D70 in `reports/backlog.md`: the way up, the later gale, the minimum way into a gale, the plan on the
screen in place of two lessons, and File 6's HUD no longer stripped for the whole file (this narrows D8's "quiet HUD
at a file's climax", which stays as it was everywhere else).
