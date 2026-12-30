# Brief: what the first hour's play-through left, mended (agent secondlook)

Read `CLAUDE.md` in full, then `reports/agents/briefs/o128-owner.md` (the owner's list of 29 December after testing
with players, word for word), then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and
hand back: all of it binds; its list of the owner's requests is history), then this brief, then
`reports/agents/shakedown.md` in full (the play-through this brief follows: its notes, its ranked table of 28
faults, its "Three things next") and `reports/agents/briefs/shakedown.md` (what it was asked).

- Branch: `agent/secondlook`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions for the owner, only if you cannot avoid one: D679 to D684. **Do not add a feature, a system, a
  collection, a setting or a new joke.** Mend with what is there.

## Why you are here

On 30 December an agent played the first hour of the game as a stranger, found 28 faults and mended 17, each with
a test (`tests/gull/shakedown.test.ts`). Eleven were left (its rows 18 to 28), with three things it would do next
for a new player. Those are yours. Its pictures are in the scratch directory the lead's launch text names
(`shakedown/pics/`): read them as data.

One thing first, because it cannot be had twice.

## Part 0: the cove, before you read anything about it

The owner asked for "three discoveries found by curiosity and not by a marker" at Bayard's Cove. The play-through
found one of the three by walking up to it and did not find the other two; it then looked in the code, so its
trial was not a fair one. **Before you read `reports/agents/cove.md`, `docs/design/cove.md` or any of the cove's
code or tests**, build the game, start free flight, fly to Bayard's Cove along the river and look for the three,
knowing only that there are three: twenty minutes of play at most, a picture at each thing that drew you and each
place you gave up. Write down, before reading anything: what drew you, where you looked, what you tried, what you
found. Commit and push that note. Then read the cove's design and say, for each discovery you missed, what was
there to notice and why you did not notice it. Mend only by what the owner asked for there ("light, colour,
movement and sound so that a player is drawn from one place to the next"): a thing made easier to notice, a person
who looks at it, a movement, a line of Mother's after the first find that says there is more without saying
where. No marker, no list, no counter. The play-through's row 19 belongs here: in the fort, `{land}` held at the
yard put the gull on the wall over it, and a discovery is in the yard.

## Part 1: the three things next, in this order

1. **File 1, the table from a roof** (row 18). The report: `{land}` from 28 to 33 m takes the quay lamp, 9 m short
   of the table, and the plan's "go" lasts 3 to 5 s, so from a roof it cannot be used. Reproduce it as a test
   that plays by the player's inputs and reads the prompt (how often, over twenty seeds, does a player who presses
   what "go" names, when it is shown, come down at the table before the sentry looks back?). Then mend it by one
   of the two ways the report names, or a better one: `{land}` looking at the marker with the plan's "go" on the
   screen comes down at the table's own standing place (`CLAUDE.md`, "A delivery lands": `snatchPlace`,
   `Mission.findPerch`), or the first window is longer, or "go" is shown only where it can be used and the screen
   says to come nearer first. "Go" must still never be shown while an eye is on the thing
   (`tests/gull/planprompt34.test.ts`, and File 1's own rule in "After the tag, the plan is on screen"). The
   flights that rest on the landing assist are many: `m1pilot`, `m1take`, `delivery`, `strangerFinishes1`,
   `firststarts1`, `firststarts2`, `firstlanding`, `landhold`, `boldness`, `trouble1`.
2. **File 1, quiet after the theft** (row 21). The report: in the 25 s after the theft Mother has five things to
   say (the sentry, a seaplane, a tank, its gun), each right by its own rule. Between the table and the pot a
   player wants one line and the way home. Reproduce it as a test (lines said, and seconds of reading queued,
   between the take and the delivery, over twenty seeds). Mend it by precedence and by what already holds the sky
   (`Mission.quietSky`, the radio's rule in `CLAUDE.md`: colour is said only into a quiet radio), not by deleting
   lines: a first sight of the tank or the seaplane can wait for the pot.
3. **File 5's first two and a half minutes** (row 20). The report: 149 s from the start to the first thing to do,
   waiting on the paddle box on two prompts; and when "{land} in the chalk circle by the port paddle box" comes,
   the circle is not in the picture and the marker is behind the plates (`m5_10`). Read "File 5 has a second
   crossing, and every wait in it is counted" in `CLAUDE.md` first. Measure the wait as the literal stranger meets
   it (`tests/gull/strangerFinishes5.test.ts`, `stranger.ts`). Then either shorten it (the file's own clock: the
   steamer's timetable, the 07.05 and both crossings must still hold: `m5.test.ts`, `m5pilot.test.ts`, whose helper
   `m5second.ts` flies the second crossing) or give
   the wait what the file already has to do in it (the collar, the congregation, the plate that counts the wait
   down), and bring the circle into the picture when it is asked for (the chase camera, the marker's place). Say
   in your report which you chose and what the wait is now.

## Part 2: the rest, by how many players would meet it

Rows 22 to 28 of the report's table: File 4's bulkhead filling half the picture at the crate ramp (`m4_13`; the
close camera is `src/gull/view/chaseCam.ts`, and `reports/agents/nearlens.md` says how it avoids and fades);
File 6's full bill reaching down behind the prompt on the pontoon at 960×540 (`m6_14`); File 2's clove-hitch line
still being read with the Order in the beak (`m2_05`: a `moot` test on the line); the pasty offered while the chip
is being eaten (`z1_08`); "Come round" waiting up to 40 s for a player who holds take-off 6 s and never turns;
stale small prompts ("Mackerel nearby" under "Stand easy"; "Set down impound ticket" long after it has done its
work); a medal coming up at the cove for nothing just done. And from its notes: File 5's weathervane between the
camera and the gull on the Dorothy May (`m5_14`); "He threw his cap at you" said 8 s after the cap; the prompt
going back to "South along the river to Bayard's Cove" in the middle of the sentry's answers.

Then, if there is time, **look in play** at three of the play-through's own mends that are held by tests alone
(its numbers 2, 3 and 11: the dispatch knocked out of the beak, "You have it" and the cap's line, free flight's
marker on the tank): a picture of each as a player meets it, and a mend if the picture says otherwise.

## How to mend

A commit and a test for each. A test plays by the player's inputs (`tests/gull/pilot.ts`, `stranger.ts`) and is
seen to fail before the mend. After any player-facing line changes: `tests/gull/story.test.ts`, `text.test.ts`.
Before you hand back, each alone, to a log with its exit code: `shakedown`, the stranger's files
(`strangerFinishes1` to `9`), `openings`, `trouble1`, `trouble2`, `trouble4`, `troubleReports`, `boldness`,
`firstlanding`, `papers`, `cove`, `coach`, `m1`, `m1take`, `m1pilot`, `planprompt34`, `delivery`, `m5`, `m5pilot`,
`turns`, `jetsFiles`, `second`, `secondStarts1`, and whatever else your change touches.

## What you leave alone

- File 6's sky: the owner chose late dusk on 30 December and the lead has set it (`CLAUDE.md`, "A file's sky is
  the mission's").
- The sound's levels and recipes (nobody here can hear). A caption that never shows or a cue that never plays is
  yours to report, and to mend if it is a line of code.
- Fixed scenery, the bake, the roads, the people's plan. Nothing you do should move a cell or a list.
- File 4's sound rules, routes and sight lines.
- The taster exercise (`docs/design/exercise.md`) is a proposal waiting for the owner. Do not build it.
- The owner withdrew one joke completely (`tests/gull/withdrawn.test.ts`): nothing of it comes back.

## Hand back

`reports/agents/secondlook.md`: the cove's note as you wrote it before reading (what drew you, what you found, of
three); for each of the three things next, the figure before and after from its test (table from a roof: landings
at the table in twenty; quiet after the theft: lines and seconds queued; File 5: seconds to the first act); every
row of 19 and 22 to 28 as mended (commit, test) or left, and why; pictures' paths, the ten the owner should see;
which tests you ran with counts and exit codes; what your last commit's CI run said; any command refused; a
paragraph for `CLAUDE.md` at the foot; and the three things you would do next.
