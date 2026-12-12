# Brief: the look, fourth pass (agent look4)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it), then the fifth fresh-eyes review,
`reports/reviews/fresh-eyes-2026-12-11-fifth.md`: its section 3 ("the ten ugliest things a stranger sees", "the ten
most modern-looking things") and findings V-13, V-15, V-17 and V-19 to V-21 in section 6, with their pictures in
`docs/screenshots/review-5/`. Then `reports/agents/look3.md` (the pass before yours).

Testers criticised the graphics first. The town is now right in its big shapes; what a stranger still sees wrong is
a short list of particular things, each of which looks modern, unfinished or in the way. Your job is that list. The
items are separate: do them in this order, commit each on its own with its before and after pictures, and stop when
one is done rather than leave two half done.

- Branch: `agent/look4`, from the ref the lead gives you. Push after each verified step. Never push to `main`.
- Preview port: 4259. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- Free assets only (rule 1). No new npm dependency. No real people, no third-party marks (rule 3).
- **Never run two browsers at once.** Before any picture run or bake, wait until `pgrep -f chrom | wc -l` is 0 and
  has stayed 0 for 20 s. Iterate at `W=640 H=360`; hand back pairs at 960×540 on both presets
  (`QUERY='?quality=high'` and the default) in `docs/screenshots/look4/`. On `?quality=high` wait 14 s a shot.
- **Do not commit anything under `public/geo/`.** Where a change moves something solid, do a trial bake (`npm run
  build`, `npm run bake:collision`, `npm run bake:diff`, `npm run build`, `npm test`), report the diff's table (cells
  and lists), then `git checkout -- public/geo`; the lead does the real bake.
- **A shader that does not compile fails silently**: look at a picture after any shader edit and search the shoot
  log for "program not valid".
- A matt surface takes no mirror of the sky (`MATT`, `src/gull/view/finish.ts`): a new material's roughness says
  whether it shines (CLAUDE.md).

## 1. Two shop fronts that read as modern (V-19)

The South Embankment's tobacconist has a full-width glazed blue and white front (`u03_lower_street_low`), and Duke
Street has a storey-high wall of pale blue horizontal boards with the shop's name running up it at a slant
(`u11_duke_street_eye`; the lead's `docs/screenshots/matt/balanced_duke_street_eye_before_after.jpg` shows it too).
Find the rule that draws each (`src/render/fabric/shops.ts`, `goods.ts`, the wall's shader in `facade.ts`) and how
many shops share it: count with `tests/fabric/facadeAudit.test.ts`. A shop front of 1967 in a Devon town is a shop
window over a stall riser between pilasters, a door, and a fascia board no more than a storey high with level
lettering; no boarded finish, no name at a slant. Mend the rule, not the two shops. No two neighbours alike still
holds; no building is renumbered.

## 2. Sandquay's yard is a working yard (V-20)

File 4's ground at a gull's eye is a bare grey plain with one painted white curve, a yacht on legs and a pergola
(`u05_sandquay_yard_eye`). Philip and Son's yard at Noss and Sandquay in 1967 built and repaired ships: slipway
rails running into the water, cradles, timber stacks, steel plate, drums, a crane, sheds with their doors open,
boats hauled out (`docs/1967/sandquay.md` has the research). Draw a yard that reads as one from the gull's height
and from S-197's berth. Mind: File 4 plays here (`m4.ts`: Golubev's round, the guards' eyes, the wheel's route and
its scripted flights in `tests/gull/m4pilot.ts`, `planprompt34.test.ts`); the garrison's post at (-350, 1181) and its
boom; the tank's round. Anything a guard could not see through changes the file: keep new solids out of every sight
line the file uses, and fly File 4's pilots on twenty seeds before and after (`1000 + 7919 k`). Solids are the same
on both presets; a bake is needed.

## 3. The camera low and slow among buildings (V-21)

At 5 m and a slow speed among buildings the chase camera sits so close that the wings hide the street
(`u03_lower_street_low`, `u09_north_embankment_low`); the reviewer placed the gull in the air, so first measure it
in real flight (a pilot down Lower Street and along the North Embankment at 5 m). If the wings do cover more than a
fifth of the picture's width, pull the camera back and up a little at low speed near the ground, as it does in the
open (`src/gull/view/chaseCam.ts`, `cameraLean.ts`; `tests/gull/camera.test.ts`, `besidecamera.test.ts`,
`cameraLean.test.ts` hold what must not change: every perch seen from the chase camera, the camera never inside a
wall). Honour reduced motion.

## 4. Seven plates at once (V-13)

File 1 at 90 s over the cove shows seven HUD plates (`a06_m1_090s`). The photograph card and its quote go after
4 s; the orders shrink to the current one while a routine's plate is up; nothing a player needs at that moment is
hidden, and everything stays reachable (`{log}` and the orders' own action). Accessibility is a rule: every text on
a solid plate at 4.5:1, at least 16 px on a 1080-line screen, and the `layout` and `a11y` browser suites pass
(`npm run e2e -- --only layout`, when no other browser is running).

## 5. Smaller things

- **The jets' exhaust (V-15)** still reads as four long straight grey rods close to (`j03_jets_overhead`,
  `j04_jets_gone`). It is thin smoke in its own shader (agent look3): shorten it to a few aircraft lengths, break it
  up sooner, and let it thin to nothing rather than end. One draw, as now.
- **File 3's debrief photograph (V-17)** "The College. Mr Tozer within, with flask." is a grey blur: its camera is
  against a wall (`e_m3_won2_debrief`). Set it back so that the College's front fills the frame, and add a check that
  each file's photographs look at something (the camera is outside every solid, and its subject is in the frame).
  The photographs are taken only above `END_PRINT_MIN_FPS`: do not make a player wait for one.
- **Shade is very blue.** In the lead's pictures a pavement in shade is sky blue
  (`docs/screenshots/matt/balanced_duke_street_eye_before_after.jpg`). Find what lights it (the environment's
  diffuse light and the hemisphere light may both be counted), and bring shade to a cool grey that still reads as
  shade under a blue sky; show eight views before and after on both presets, Files 5 (mist) and 6 (dusk) among them.

## What must not break

- Game logic stays deterministic and DOM-free; both presets alike in everything solid; the budget suite's caps
  (`node tools/budget.cjs` before and after at the views you changed; read `docs/perf/budget-after.md` before
  touching a cap); load time (`node tools/measure-load.cjs`).
- `npm run typecheck`, `npm run lint` and the whole of `npm test`, each to a log with its exit code; `npm run build`.

## Report

`reports/agents/look4.md`: for each item, what changed, the pairs' names, how it was verified (with numbers), any
trial bake's table, budget and load before and after, what is left, and anything the owner must decide.
