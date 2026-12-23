# Brief: the ninth review's waits, views and plates (agent ninth)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the ninth review, `reports/reviews/fresh-eyes-2026-12-23-ninth.md` (sections 2, 3, 5, 9 and 13),
its rows Z-1 to Z-23 in `reports/backlog.md`, then `reports/agents/beats.md`, `reports/agents/sitting.md`,
`reports/agents/finder.md` and `reports/agents/farewell.md` (how a file's beats, prompts, prints, cameras and tests
are made here: copy the shape).

- Branch: `agent/ninth`. Preview port: 4335. Scratch: the path the lead gives you.
- Your ground: the play, the prompts and the cameras of the files (`src/gull/game/m1.ts` to `m8.ts`, their watch and
  story files, `free.ts`, `coach.ts`, `mission.ts`), the photographs (`photographs.ts` and the prints' plate), the
  HUD's plates and the cabinet's rows (`src/gull/ui/`, `gull.css`), the chase camera where a file rests it
  (`src/gull/view/gullScene.ts`), and the tests of all of them. No scenery, no ground and no bake are yours: the
  agents `warfleet` and `kingswear7` are in the scenery now.
- Decision numbers: yours are D193 to D198.

## Why

Every file finishes for a first-time player, twenty starts of twenty. The ninth review's complaints are about what
the player looks at and waits through: two files make the player stand still for minutes under one prompt; File 8's
waits are spent looking at the back of a gun; File 7 opens with a mast drawn through the gull; three files go on
for 33 to 55 seconds after the job is done; a print's words cover the prompt; and some optional orders look as if
nobody could do them.

## Already done by the lead: do not redo, and build on it

On `lead/small22`, in the commits named "Review 9": Z-1 (`Guard.canReach`: a soldier tidies only what a man
could pick up), Z-2 (the garrison stands down while `Mission.standingEasy()` is true: `AlertLadder.standDown`,
`Guard.standDown`), Z-3 (free flight's `WAY_OUT_PROMPT` in the Old Battery), Z-4 (the tar's crown term), Z-6 (the
sight cone is laid over the ground), Z-9 (`Coach.hazardOn`: no lesson or reminder under a hazard's warning), Z-14
(captions) and Z-22 (no landing lesson once standing easy). `tests/gull/standdown.test.ts` holds the first two;
CLAUDE.md has a bullet on them. Z-5, Z-15, Z-16 and Z-20 are drawing and are not yours; Z-21 is sound and nobody
here can hear.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **The tails (review, sections 2 and 3; the owner keeps the default: 25 s at most).** From the last order done to
   the sheet: File 3 is 40 s, File 4 is 33 s, File 3's second sitting 55 s, File 6 30 s, File 2 24 s. Bring every
   file and both second sittings to 25 s or less on all twenty of the review's starts, by moving words, never by
   cutting a line the story needs: a line that is only colour can go to the sheet or the carbon, and a story's turn
   (`Mission.sayTurn`) is never dropped. Hold it with a test over every file on the review's seeds
   (`tests/gull/standeasy.test.ts` has the shape).
2. **File 8's waits have a view (Z-7).** At the 64-pounder the player waits 37 s of an 89 s file with neither the
   gull nor the man to let by on the screen. Give the hiding place its own resting camera with the doorway and the
   gull in it (File 1's held view, Y-5, and File 8's table view, Y-4, are the precedents), check it from the chase
   camera on both presets, and hold it with a test that the gull and the doorway are both inside the view and no
   solid is within 2 m before the lens (`tests/gull/camera.test.ts`, `photographs.test.ts`).
3. **File 7 opens clear of the mizzen (Z-23).** From the second the resting camera settles on the wheelhouse roof
   the mast is drawn through Scrumpy and the sail is cut into spikes. Rest that camera to one side, clear of mast and
   sail; a picture before and after on both presets.
4. **The two long stands (Z-10).** File 5 holds one prompt for 139 s on the way to mid-river and File 6 for 61 to
   160 s before half past ten. File 5: give the crossing one thing to do or to watch that the exchange then uses, or
   board her later; File 6: let the clock run on once the gull is in its place (the sun already runs ahead of the
   clock: `M6_SUN_RATE`). Neither file may get harder: the stranger and the pilot finish as they do now, and File 6's
   end (`tests/gull/m6end.test.ts`) is where the story ends. Say plainly which of the two you did not solve.
5. **File 3's second sitting has a middle (Z-11).** It is over in 43 s and always in uproar. One more place for the
   tin to go, or for the gull to wait, before home; the pilot still 20 of 20 and the stranger no worse than 17.
   With the garrison now standing down at the last order, measure first: the uproar's last 54 s are gone already.
6. **A print's words never cover the prompt (Z-12).** At 960×540 a tagged man's print and its quotation lie over
   the first words of the prompt (`q6_200s`, `q6_300s`). End the print's plate above the prompt's band at every
   size the `layout` and `fold` suites check, and add the case to one of them.
7. **The optional orders can be done (Z-13).** File 7's "come back clean" and File 6's chip and blessing failed on
   every one of the stranger's starts, and the stranger does not try for them. Fly each with a pilot that tries, on
   the review's twenty starts; where a person who tries cannot do it on most starts, change the order, not the
   count. A test for each.
8. **Small ones.** Z-17: File 1 has 25 to 28 s with no prompt at about 24 to 52 s; one line towards the cove, which
   gives way to any nearer prompt. Z-18: the cabinet's rows crowd at 960×540 once there are grades. Z-19: Captain
   Chaikin's print is a grey blur of water; wait for the conning tower, by the rule in `photographs.test.ts`. Z-8:
   no stranger meets a battery waking in free flight; a survey station by the park early in the route, or a line
   from Mother that sends one past (the route is the survey's own: change it only with `tests/gull/free*.test.ts`
   and the finder's tests in hand).

## What must not be broken

- The literal stranger finishes every file on twenty starts of twenty and the second sittings on seventeen or more;
  every pilot as now (`strangerFinishes*.test.ts`, `secondStarts*.test.ts`, the pilots).
- The radio's rule (`openings.test.ts`, `turns.test.ts`), the plan prompts (`planprompt34.test.ts`), the
  photographs' rule (`photographs.test.ts`), accessibility (plates at 4.5:1, 16 px at 1080 lines, keyboard and
  trackpad), no key letters in text, the house voice (`story.test.ts`, `text.test.ts`: run both after any line).
- The budget suite's caps: File 6's opening on Balanced is at 98.4 per cent of its triangles.

## Hand back

As `dec14.md` says: `reports/agents/ninth.md` (what changed, interfaces, how verified with numbers, what is left, and
"For the owner" with one plain question each), the Z rows in `reports/backlog.md` brought up to date (four columns),
your decisions D193 to D198, pictures in `docs/screenshots/ninth/` on both presets for anything seen, and CLAUDE.md
notes for any rule the next agent must know. Merge `origin/main` before handing back, and push.
