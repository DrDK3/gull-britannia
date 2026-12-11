# Brief: the look, third pass (agent look3)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it), then the fourth fresh-eyes review,
`reports/reviews/fresh-eyes-2026-12-11-fourth.md` (sections 3, 4 and 6), and its rows at the top of
`reports/backlog.md`. Your job is six of the review's **look** findings: U-9, U-10, the sky half of U-11, U-14, U-16 and
U-18. Each is something a stranger sees in a picture and takes for a mistake.

- Branch: `agent/look3`, from the ref the lead gives you. Push after each verified step. Never push to `main`.
- Preview port: 4251. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- Free assets only (rule 1). No new npm dependency. Research only on the hosts the lead lists; when the proxy refuses
  a host, do not look for the same thing elsewhere: say what you could not read.
- **Never run two browsers at once.** Before any picture run or bake, wait until `pgrep -f chrom | wc -l` is 0 and has
  stayed 0 for 20 s. Iterate at `W=640 H=360`; hand back pictures at 960×540 on both presets (`QUERY='?quality=high'`
  and the default).
- **Do not commit anything under `public/geo/`.** Where a change moves something solid, do a trial bake (`npm run
  build`, `npm run bake:collision`, `npm run bake:diff`, `npm run build`, `npm test`), report the diff's table, then
  `git checkout -- public/geo` and leave the real bake to the lead.
- The frame budget is capped (`tests/e2e/budget.e2e.cjs`; read `docs/perf/budget-after.md`). Judge the caps with the
  suite itself (`npm run e2e -- --only budget`), once, at the end; a full run of `tools/budget.cjs` is not comparable.
- A shader that does not compile fails silently: look at a picture after any shader edit.

## The rule for every item

Take the reviewer's own picture again first (its steps are in `tools/review4/`; the picture's name is in the row),
change the thing, take it again from the same place, and put the pair side by side in
`docs/screenshots/look3/` (`before_…`, `after_…`). Then look at the after picture as a stranger would: does it now read
as the thing it is, in 1967, at a glance? Say honestly where it still does not.

## The job, in order

### 1. U-9: the boom and the watchtowers are painted like a modern barrier (decision D24, built with its default)

The boom off S-197's berth (`FIXED_AFLOAT_1967` in `src/gull/view/river1967.ts`: kind `'boom'`, 64 m from (-192, 1176))
is a line of red and white floats and reads as a swimming bath's lane line (`c07_boom_picket_low`). The watchtowers
(`GARRISON_POSTS`, drawn in `src/render/dressing/build.ts`) are striped red and white too (`c05`).

- The boom becomes a harbour boom of the time: dark steel floats (cylinders or drums, tar black and rust, a number or
  a mark on one or two), timber baulks or a wire between them, a net's head rope where it shows, a small lit or
  flagged dan buoy at each end. It must still read from 150 m as a barrier across the berth, and its picket boat as
  the garrison's.
- The towers: timber and garrison green, weathered; a searchlight; the flag stays. Stripes stay only on the barrier
  poles and the knife rests.
- Keep every solid shape where it is if you can (then no bake). If the boom's shape must change, its solid comes from
  the scenery lists (`src/gull/view/solidShapes.ts`): say so and trial-bake. `tests/gull/garrisonPosts.test.ts`,
  `jets.test.ts` and File 4's and File 6's flights must pass (S-197's track runs by the boom).

### 2. U-10: the jets' exhaust is drawn as hard grey rods

`src/gull/view/jetsView.ts` trails an instanced tube behind each aircraft (`j03_jets_overhead`, `j04`). It must read
as thin smoke: fading along its length and to nothing at its edges, a little uneven, drifting with the file's wind,
gone in a few seconds; and the aircraft themselves a tone darker so that they read against a pale sky from 700 m
(`j02`). One instanced draw, as now. No flashing, nothing that worsens reduced motion. Pictures against the sky and
against the hill, on both presets.

### 3. U-11, the sky: File 6's evening does not get darker

`o01_m6_2215` and `o02_m6_2230` are the same sky. `src/gull/game/m6.ts` (about line 72) says why the sky is set an
hour early. The file should move from sunset to deep dusk across its own length: the gold going, the blue deepening,
the town's windows and the lamps coming up, the castle and the river's mouth still readable at the end (File 6 ends
there), the gull never lost against the dark. Find how the scene takes its hour and whether it can be moved in play
without a wait: nothing may wait for the graphics card where a player waits, so move it in small steps the eye does
not catch, not in a rebuild. The game's logic does not read the drawn sky; if a guard's sight depends on the hour,
leave that alone and say so. Honour reduced motion (a slow change of light is not motion, but no flicker). Pictures at
the file's start, middle and end from the same place. (File 6's alert at the opening is another agent's.)

### 4. U-14: a few walkers walk in the air (the owner: "People are walking in mid-air at times")

Measured by the reviewer (`tools/review4/helper.js`, `feet3`; pieces `f`, `hf`, `f2`): 43 to 57 walkers more than
0.15 m above what is under them, nine in ten beyond the fine grids (worst 1.42 m at (205, -817) and 1.09 m at
(-1784, 3921)); inside the town two to seven at a time, up to 0.7 m (for example (343, -56), (-307, -5), (84, -63)).

- First find out what is true on the screen: for the ten worst, compare the person's feet with the **drawn** ground
  under them (a ray down through the scene from the page), not only with `World.footAt`. Then fix it at the root, in
  the game (`src/gull/game/townsfolk.ts`: a walker stands on the ground as it is drawn; the same on both presets) or in
  the view, whichever is wrong.
- Acceptance: the reviewer's count again at 0, 60, 120 and 181 s on both presets: nobody more than 0.15 m above the
  drawn ground anywhere, and nobody's feet below it by more than 0.1 m unless they are under a roof; a kept test on
  the real town where a unit test can see it. `tests/gull/townsfolk.test.ts`, `peopleTown.test.ts` and
  `filesFeet.test.ts` pass. A change to the people's plan must keep both presets alike and moves no bench (or: bake).

### 5. U-16: File 3's Ready view says nothing about low tide

`t21_ready_m3` is a field of roofs. File 3 is the file of the low tide and the mud. Its Ready view should show the
river at low water: the mud, the boats lying on it or to short scope, the thing the file is about. Change the Ready
gate's camera first; move the nest only if no camera can show it, and then re-fly File 3's acceptance flight
(`tests/gull/m3pilot.ts`) and say what shifted. Compare with Files 1 and 4, whose Ready views were made over after the
third review (`t04_ready_m1`, `t22_ready_m4`).

### 6. U-18: the Custom House at the gull's eye is flat

File 1's tag and theft happen in front of it at Bayard's Cove (`a06_m1_090s`): big pale walls, square windows, no
depth. Give its front what a building of its age has, from what can be read of it (Historic England's list entry;
`docs/1967/`), with the churches' kit as the standard (`src/render/landmarks67/churches.ts`): window reveals and
sills, the door case, the string course or cornice, the quay's bollards and the cobbles at its foot if they are
missing. File 1's perches there ("Quay lamp", "Custom House gutter") and the sentry's table must not move: details
that stand proud of the wall by less than a hand are drawing only (`landmark-fine`); anything more is solid and wants
a trial bake, and Files 1 and 6 must fly as before.

## What you must not break

- Every test in `tests/gull/` and `tests/fabric/` (count them before you start and say the count after).
- Both presets alike in everything solid. No building renumbered (`keepNumbers`; `tests/gull/sandquay67.test.ts`).
- Rule 3: no real people, no third-party marks. Rule 5: nothing here touches the HUD's contrast or size.

## Hand-back

- `reports/agents/look3.md`: for each item what changed, the before and after pictures by name, what you ran (with
  exit codes and counts) and what you saw; the trial bake's diff if any; the budget suite's figures; sources read for
  the boom and the Custom House (and added to `SOURCES.md` if an asset came from outside); what is left; anything the
  owner must decide, each with your recommendation.
- The U-rows you closed in `reports/backlog.md` marked with what was done (do not delete rows).
- Your branch pushed, with its CI green (say so with the run's id), `origin/main` merged in.
