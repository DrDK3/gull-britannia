# secondlook: a second look at the first hour

## Part 0: the cove, looked for before reading anything about it (30 December 2026)

Free flight, Balanced, 640×360, by keys only, about twelve and a half minutes of the game's own time in five short
sessions (the browser is shared). I knew that there were three discoveries and nothing else. Not wholly blind:
`CLAUDE.md`, read while the browser was in other hands before the last two minutes, says in a line about sounds that
the cove has a red cloth that "warns" and a lieutenant with boots. I had seen the cloth and gone up to it before that.

**What drew me, in order**

1. From the air over the river, the quay with its row of people, and the fort. Nothing else reads at 60 m.
2. On the quay, at once and strongly: the draughts board on the upturned red, white and blue boat, a man in a jersey
   and a soldier playing. The best thing in the cove to look at. I went to it five times.
3. The cat beside the angler and his bucket; the washing and the woman at it; milk bottles on two steps.
4. A plain red cloth beside the balcony, over the washing. Bright, the only red thing on that wall, there on some
   visits and gone on others. Seen from the water, from 30 m.
5. In the fort: from the wall, nothing but two strollers. Only on the yard's own floor, turning right round, an
   officer sitting on a crate with his face to a gunport and his back to everybody.
6. Small white things on the water in a line off the fort. I took them for gulls three times from the air. On the
   fourth look, low, they were paper boats.

**What I tried**: `{interact}` and the long call at the board, the washing, the doorsteps, the cat, under the cloth and
behind the officer ("Nothing in reach" each time but one); a drop near the board; scouting the officer; standing still
beside him for fifteen seconds; walking right round the yard; sitting on the water under the wall.

**What I found, of three**

- *Found*: the officer in the gunport folds paper boats. Nothing said so until I walked round his crate to his front
  (his hands are hidden from every side a gull comes in by), 40 s after I first stood near him. Mother then said he
  had found the cove satisfactory, and a paper boat could be snatched. I connected the boats on the water with him
  only afterwards.
- *Half found, by accident*: with the red cloth up the soldier had left the board, and the man in the jersey was on
  the bench as if they had never met. I was beside the boat for some other reason. Nobody said anything and I would not
  have known that I had found something.
- *Not found*: the third. I have no guess.

**What got in the way**

- People on the quay throw, shoo and offer crusts so often that every wait beside something was broken by a rolled
  newspaper, a squawk or "Bread crust nearby": seven interruptions in twelve minutes, two of which knocked me into the
  river from beside the board.
- `{land}` looking at the fort's yard put me on its wall; at the boat, on the coping (three times of three).
- Mother's permit queue, seaplane and cat lines were said over the cove; none was about what I was looking at.
- "The pin is on the roof above you" stood on the screen the whole time I was at the fort's door.
- The soldier who had left the board sits on nothing, near the wall.

Pictures: `/tmp/claude-0/s/115872963749/scratchpad/agents/secondlook/pics/` (sheets `c1` to `c24`, `d1` to `d8`, `e1` to `e3`).

(End of the note as written before reading. `CLAUDE.md` I have read by its headings and in the parts on play, the radio,
the marker, the camera and tests, not every line of it; `o128-owner.md` most of the way.)

### What each missed one offered, and why I did not notice it

| Discovery | What was there | Why I missed it | Mended with |
| --- | --- | --- | --- |
| 1. The draughtsman in the nest on the ridge over the game | A bottle top among the red men; the boatman turning it over and glancing up now and then; from the roofs a red dot in an old nest | I looked at the board five times and never up. The glance was a tilt of the head too small to see from a gull's height, and the bottle top reads as a man at 640×360 | A movement: at the start of each round the private sits back and points up at the nest with his whole arm for about four seconds, until the piece is found (`roofward`) |
| 2. The ticket at the dinghy's stern | A white card with a red seal | I saw the card. I pressed at the bow end, and once while his hand was over it, and was told "Nothing in reach" as if there were nothing to have | Words where there was a wrong answer: pressed under his hand, "The private has a hand on it. He needs that hand to play." |
| 3. The lieutenant's paper boats (found, late) | Boats on the water off the fort; him behind his crate | White on glare: gulls, three times from the air. And `{land}` at the yard stood me on the wall | Colour: half of each sail is the form's red. `{land}` looking at the yard's floor comes down in the yard (row 19); looked at itself, the wall is still a perch |

And after the first find, once, twelve seconds later: "That cove is not finished with you, Scrumpy. The Section declines
to be more specific." No marker, list or counter. The soldier who "sits on nothing" I could not make happen again: with
the cloth up he is on his feet at attention, at the wall. Commit `540de26`, `tests/gull/secondlook.test.ts` (four tests).

## Part 1

| | Before | After | Held by |
| --- | --- | --- | --- |
| 1. The table from a roof (row 18): twenty seeds, what "go" names pressed while it is shown | 0 of 20 at the table (on the lamp, or in the air 14 to 19 m short) | 20 of 20, the dispatch in the beak and nobody's eye on it | `secondlook.test.ts`; `540de26` |
| 2. Quiet after the theft (row 21), theft to pot, 30 to 35 s | 4 to 7 lines (5.5 on average over 20 starts), 28 to 50 s of reading, up to 12 s of it waiting | 4 lines (one start in nine: 5), 26 to 27 s of reading (33 in that one), 6 to 7 s waiting | `quietHome.test.ts`; `ffaa3dc`, `ba68443` |
| 3. File 5's first act (row 20) | Mid-river at 149 s, the long call's moment at about 78 s; the circle out of the picture | Mid-river at 120 s, the literal stranger's exchange at 131 s, the long call's moment at 54 s; the gull is turned to the circle and the marker stands on it | `secondlook.test.ts`, `crossing5.test.ts`; `ffaa3dc`, `98596b9` |

1. With "go" on the screen, `{land}` looking at the marker reaches 36 m instead of 18 and comes down at the table's own
   place (`TABLE_REACH`, `snatchPlace`'s `reach`), and a long glide is flown faster (9 m/s at least). "Go" is shown when it
   was, never under an eye.
2. The first sight of a seaplane, a helicopter, the steamer, the band or the tank waits for the pot and eight seconds more
   (`Mission.quietSky`). "Has noticed it's gone" is said to a gull still on its feet near him; the banner tells one on the
   wing. What is left is the theft's own line and the ranging shot's three (the tank, its gun, "It missed"). **It is still
   more than the brief's one line**: the shot belongs to the way home by an earlier decision (D163), and its introduction
   to an earlier review (X-10). To get lower the owner would have to give up one of them.
3. Of the ways offered I shortened the wait by the file's own clock: on the way out the exchange opens a quarter of the
   way over instead of a third (`MID_OUT`), with Kulik's net and the plate's countdown moved with it. The return and the
   second sitting keep the thirds, since each has its own work before mid-river. The turn to the circle happens once; the
   look is the player's after that.

## Part 2

| Row | | What |
| --- | --- | --- |
| 19 | Mended, `540de26` | Above, with the cove |
| 22 | Left | File 4's bulkhead at the crate ramp. The lens is outside it and the gull is in the picture; the near-lens rule knows "inside" and "hidden" and has no measure of how much of the frame a wall fills. One would move the lens in all twelve measured walks, which is a job of its own |
| 23 | Mended, `ffaa3dc` | The full bill is not brought up unasked while the gull is in trouble (it stood behind the prompt under "SEARCHING"). Asked for, it still comes, and at 960×540 can still reach the prompt. **No test and no picture of it** |
| 24 | Mended, `ffaa3dc` | A line on the air whose point has gone comes down once it has been up two seconds; it is in the log. `secondlook.test.ts` |
| 25 | Mended, `ffaa3dc` | The pasty is not offered to a gull with food in its beak or lunch done. `secondlook.test.ts` |
| 26 | Left: nothing found to mend | Take-off held for 2, 3.5, 5, 6 and 8 s and no turn: "Come round" is on the screen from 7.0 to 7.2 s in all five and stays. The player who waits 40 s is reading it |
| 27 | Mended, `ffaa3dc` | Nothing is "nearby" under "Stand easy"; a thing nobody wants is offered to be set down for 10 s on the wing, and on the ground. Both in `secondlook.test.ts` |
| 28 | Mended, `ba68443` | The medal was for the creature entered that moment, and pushed that creature's own plate off the screen. The plate comes first now. **No test**: it is the controller's order, and the `book` suite runs over it |
| Note | Mended, `ffaa3dc` | The mast through the gull on the Dorothy May: File 7's camera to one side is every file's that has the boat. `restview.test.ts` |
| Note | Mended, `ba68443` | "South along the river to Bayard's Cove" does not come back within 80 m of a cove already reached. `secondlook.test.ts` |
| Note | Nothing to do | "He threw his cap" late: the play-through's own mend covers it |

**Looked at in play**, of the play-through's mends: 2 (the dispatch knocked out: "below you, at the marker", with the
marker 10 m off) and 11 (the marker on the paper and not on the tank, 392 m) are as the tests say. 3 I saw only in part:
"You have it" was not on the radio after the loss; the cap's line I did not stage. All three were set up by script.

## Four tests changed

- `shakedown.test.ts`, "There's your sentry": the radio is free sooner after lunch, so she now says it on the way in, with
  him in the view. The test sets the gull down with its back to him to ask its question.
- `m5pilot.ts`, the second chance: one seed (32676) failed. The pilot walked round the loose dog past the film's prompt; it
  now takes the prompt when it is offered. Eight seeds of eight are won. With mid-river put back at a third that seed
  failed as well, so the shorter wait is not the cause; I did not find which change moved it.
- `jetsFiles.test.ts`: with a pass due at 50 s File 1's unseen route used to meet the jets, and now does not. The way home
  is quiet for them too, and none begins once the dispatch is in the pot (an older rule). **What this costs**: by the
  schedule's own figures (the first pass is due 70 to 140 s into the time it is allowed) somebody quick with File 1 will
  not see the jets there at all. Files 3 and 4 and free flight are as they were. If the owner wants them on File 1's way
  home, `JetsPlay.allowed` is the one place to say so, at the price of a line and a plate.
- `keptcolour.test.ts`: File 5's wait has room for three of its four asides now, not four; the last (the Marshal in the
  staff car) is heard after the exchange, before the film is home.

**What the build machine caught, and I had not.** With mid-river at 120 s the whole wait fell inside "the clock's last two
minutes", when every line is urgent, and Mother's first two lines of File 5 were pushed off the radio unheard. The rule's
stretch is now the mission's to give (`Mission.clockUrgentS`), and File 5's wait begins it when it always did, 24 s in.
Held by `secondlook.test.ts` ("the briefing is read out all the same").

## Tests

Each alone, to a log, exit code read. Passed: `secondlook` 13, `quietHome` 1, `shakedown` 12, `strangerFinishes1` 1, `2` 1,
`34` 2, `5` 1, `6` 2, `7a` 10, `7b` 10, `8` 2, `9` 1, `openings` 11, `trouble1` 27, `trouble2` 9, `trouble4` 5,
`troubleReports` 5, `boldness` 2, `firstlanding` 32, `firststarts1` 1, `firststarts2` 2, `papers` 9, `cove` 13, `coach` 17,
`m1` 16, `m1take` 4, `m1pilot` 6, `planprompt34` 16, `delivery` 6, `m5` 31, `m5pilot` 8, `crossing5` 1, `turns` 7,
`jetsFiles` 16, `jets` 49, `second` 28, `secondStarts1` 2, `ranging1` 3, `tankEntrance` 1, `tankGun` 12, `seaplanesFiles` 6,
`helicopters` 19, `messages` 15, `danger` 7, `story` 16, `text` 7, `tellers` 17, `restview` 3, `figuresView` 10, `medals` 17,
`fieldbook` 18, `playbill` 5, `streams` 4, `landhold` 10, `survey` 44, `beak` 22, `standdown` 4, `standeasy` 5, `camera` 27,
`keptcolour` 8, `m2` 6, `m2pilot` 5, `m2real` 3, `m3` 30, `m3pilot` 9, `m4` 25, `m4pilot` 7. Type check, lint and build pass.
Those of File 5, and `secondlook`, `quietHome`, `turns`, `openings`, `messages`, `second`, `secondStarts5`, `story` and
`text`, were run again after the last change to the game; the others before it.

The build machine, on `510316f`: every browser suite passed, seven of eight parts of the unit tests passed, and part 3 failed
on `keptcolour` as above. The run of the last commit is in the hand-back.

## Pictures

`docs/screenshots/secondlook/`, 960×540. Set up by script, the landings flown by keys:
`cove-pointing-balanced`, `cove-boats-balanced`, `cove-boats-ultra`, `cove-yard-smooth`, `table-go-balanced`,
`table-landed-balanced`, `circle-balanced`, `wheelhouse-balanced`, `dispatch-below-balanced`, `marker-paper-balanced`.
Smooth had the cove and the table, Ultra the cove only. In `circle-balanced` the camera is still easing round.

## What touches other people's files

`// handoff: (secondlook)` in `garrisonPlay.ts`, `helicoptersPlay.ts` and `seaplanesPlay.ts`: each asks `quietSky` first.
Nothing here is fixed scenery and nothing was baked. No command was refused. No decision number was used.

## Three things next

1. The ranging shot's three lines on File 1's way home: whether the tank can be introduced before the theft.
2. A measure of how much of the frame is wall for the near lens, with File 4's ramp as its first case (row 22).
3. The cove again, with a player who has not read this: whether the pointing arm sends anybody up to the ridge is a guess
   until somebody is watched.

## For `CLAUDE.md`

- **File 1's way home is quiet, and a line comes down when its point has gone.** From the theft until eight seconds after
  the pot `Mission.quietSky` is true (`src/gull/game/m1.ts`): the jets, helicopters and seaplanes begin nothing, and the
  first sight of the steamer, the band or the tank waits. A new first sight or a new visitor asks `quietSky` too. The
  ranging shot keeps its three lines. A radio line with a `moot` test is taken off the air once it has been up two seconds
  and the test is true (`MOOT_UP_S`, `src/gull/app/messages.ts`), so a `moot` must stay false while the line is still
  worth reading. With "go" on File 1's screen `{land}` looking at the marker reaches 36 m (`TABLE_REACH`; `SnatchPlace.reach`
  in `src/gull/game/mission.ts`). File 5's exchange opens a quarter of the way over on the way out of a first sitting
  (`T_MID_OUT`, `src/gull/game/m5ferry.ts`) and at the third everywhere else (`T_MID0`): read `Mission5.midStart`, never
  either constant. The camera to one side of the Dorothy May's mast (`restAside`) is every file's that has her.
  `tests/gull/secondlook.test.ts`, `quietHome.test.ts`, `restview.test.ts`.
