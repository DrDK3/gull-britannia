# Agent look4: the look, fourth pass (review 5: V-19, V-20, V-21, V-13, V-15, V-17, the shade)

Branch `agent/look4`, from `origin/main` at b52364a, with `origin/main` merged in at the end. The pictures are in
`docs/screenshots/look4/`:

- `before_*` and `after_*` are the default (Performance) preset, and `before_h_*` and `after_h_*` are Balanced;
- all are 960×540 SwiftShader, each pair taken from the same place;
- every "before" was taken on a build of b52364a.

The steps are in `tools/look4/`: `mk.cjs` writes them and `run.sh` takes them, one browser at a time. `PFX` gives the
prefix and `ONLY` gives the groups. Every shoot log was searched for "program not valid", and none had it.

## 1. Shop fronts (V-19)

**The rule.** Both of the review's modern fronts came from one rule in the wall's shader (`src/render/fabric/facade.ts`):

- a shop's front ran from one end of its wall to the other in a single sheet of glass, with pilasters only at the ends;
- 40% of shops had cream joinery;
- navy boards were nearly royal blue (0.05, 0.08, 0.2).

**How many shops it touched.**

| Count | Shops |
| --- | --- |
| Shops, in total | 151 (196 fronts) |
| Front 1 bay wide | 21 |
| Front 2 bays wide | 71 |
| Front 3 bays wide | 38 |
| Front 4 bays wide | 7 |
| Front 5 bays wide | 11 |
| Front 6 bays wide | 1 |
| Front 8 bays wide | 2 |
| Front of 3 bays or more | 59 |
| Of those, in single-storey buildings (where the shop is the whole wall: a long, low glass box) | 46 |
| With cream joinery: before | 40% |
| With cream joinery: after | about 6% |
| Hairdressers | 4 |

**What changed.**

- A long front is now cut into shopfronts of at most 7.5 m. Each has its own pilasters and consoles. The name sits
  over the shopfront with the door, level and centred between its consoles.
- The joinery is in the board's own dark paint. Cream joinery appears only on a few black boards, and a light board
  has dark joinery. The navy is darker: (0.035, 0.042, 0.07) for the board, and (0.04, 0.05, 0.09) where navy is
  chosen.
- The hairdresser's window (`goods.ts`) is a cream net in soft folds over the lower part. It used to be a pale blue
  curtain of even stripes, which read from the street as boarding.
- The Duke Street name was never at a slant: that was the perspective from a gull's eye a metre from the wall.
- No building is renumbered and no look bit changed, so neighbours stay unlike (`facadeAudit`).

**Pictures.** `s1_lower_street_low`, `s2_duke_street_eye`, `s3_tobacconist_front`, `s4_duke_street_front` and
`s5_duke_street_along`, on both presets.

**Verified.**

- `tests/fabric/`: 7 files, 49 tests, all pass.
- The change is in the shader only, so it costs no triangles.

## 2. Sandquay's yard (V-20)

**What changed.** The data is in `src/render/sandquay67/plan.ts` (`APRON_WORK`, `YARD_WORK`, and one more `LAID_UP` boat
and slip rails). The drawing is in `index.ts` (`yardAtWork`).

- **The apron (the review's grey plain):**
  - a blue crabber under repair, on keel blocks with shores, with staging (trestles and planks) along both sides and
    a ladder;
  - steel plate stacked askew on bearers, and timber baulks;
  - a yellow mobile crane, with her jib over a white sloop waiting on her cradle, and slings on the ground;
  - a dinghy on trestles, and a hand cart with a coil of rope.
- **The north yard:**
  - a derrick by the engine house, whose jib reaches over the yellow shed towards the second slip;
  - drums, and timber between the gabled sheds;
  - a yacht hauled up the second slip, which now has rails (its winch would have stood inside the pink shed, so a
    winch is drawn only where no shed is);
  - the pink and yellow sheds' river doors stand open on a dark shed, with their leaves swung out 25°.
- **Solid or not:**
  - Jibs, wires, guys, door leaves and slings are drawing only, in a mesh named `landmark-fine`, which the bake already
    leaves out. That mesh casts no shadow.
  - The derrick's mast and the waiting sloop's mast are posts (`HARD_POSTS`).
  - Everything else is solid, the same on both presets (nothing reads `detail`).
- **Where nothing new goes.** File 4 plays between the wing's roof (s 41, c 8) and S-197's berth, and its guards look
  along that line. So nothing new is south of s 77 or nearer the road than c 8 in the yard. On the apron, everything
  keeps off the quay's footway (v 13) and off the spot where the gull stands in the review's picture.

**Pictures.**

- `q1_sandquay_eye`: the review's `u05`.
- `q2_yard_from_roof`.
- `q3_yard_from_berth`.
- `q4_yard_air`.
- `q5_apron_along`.
- `q6_north_yard`.
- `q7_derrick`.

All are on both presets. q5 to q7 are new views; their "before" pictures were taken on b52364a too.

**Verified.**

- **File 4, twenty seeds** (1000 + 7919k), with the routes stores, samovar and tower flown by `m4pilot`, before and
  after (the after run on the trial bake). The results are identical seed for seed, including the times:

  | Route | Complete | Unseen | Grades |
  | --- | --- | --- | --- |
  | stores | 20/20 | 20 | all A+ |
  | samovar | 19/20 | 19 | 18 A and 1 B |
  | tower | 20/20 | 20 | all A+ |

  The one samovar failure is seed 16838, and it fails the same way before and after.
- **Movers.** A probe drove free flight and File 4 for 20 minutes each. No mover (the tank, cars, people, boats) came
  within 15 m of any new piece. The nearest parked car is 9.6 m away.
- **Tests on the trial bake:**
  - `m4pilot`, `planprompt34`, `garrisonPosts`, `tankPatrol`, `jets`, `sandquay67` and `solids`: 7 files, 90 tests,
    all pass;
  - `m4` and `townsfolk`: 34 tests, all pass.
- **Mesh count.** `sandquay67.test.ts` caps the yard at 10 meshes. My new boats are merged into the hard's meshes, so
  it is still 10.

**Trial bake** (`npm run build`, `bake:collision`, `bake:diff`), with the drawn dinghy that was later replaced. Then
`git checkout -- public/geo`. Cells changed only where I worked:

```
collision-north.i16z: 593 cells of 0.5 m changed, in 7 squares of 20 m
  (-320, 1180)  143 cells, up 15.85 m, down -0.59 m     the slip's yacht (her mast is cells, as the other laid-up yachts' are), the open doors
  (-260, 1020)  135 cells, up 11.52 m                   the waiting sloop, the staging, the crabber
  (-260, 1000)  115 cells, up 4.38 m                    the crabber, plate
  (-280, 1000)   83 cells, up 6.88 m
  (-280, 1020)   41 cells, up 1.13 m
  (-260, 1040)   40 cells, up 3.13 m                    the crane
  (-340, 1180)   36 cells, up 0.95 m                    drums, timber
collision-harbour.i16z: 59 cells of 2 m changed, in 8 squares of 20 m (the same places)
collision.json: "posts" 175 -> 177 (the derrick's mast, the waiting sloop's mast)
town, college, kingswear, castle: 0 cells
```

The bake must be taken again, by the lead.

**Budget.** The yard is drawn in every view: it is in `dart-fixed` and the shadow cascades. The figures below are after
I won back about 800 triangles a pass, by drawing the trestle dinghy in the yard's own kit, and the fine mesh's
shadow passes. Before is b52364a; after is the branch before the merge.

| View | Performance before | Performance after | Balanced before | Balanced after |
| --- | --- | --- | --- | --- |
| s05_town_roofs_oblique | 3.6373 M | 3.6396 M (+2.3k) | 8.3053 M | 8.3128 M (+7.5k) |
| s08_lower_ferry | 4.0547 M | 4.0614 M (+6.7k) | 8.1285 M | 8.1414 M (+12.9k) |
| m1_opening | 4.0013 M | 4.0079 M (+6.7k) | 11.2206 M | 11.2401 M (+19.5k) |
| m6_opening | 3.8695 M | 3.8761 M (+6.7k) | 13.6039 M | 13.6230 M (+19.1k) |
| s10_dart_marina | 2.8615 M | 2.8680 M | 6.3862 M | 6.4022 M |
| x2_garrison_sandquay | 3.8419 M | 3.8486 M | 7.8984 M | 7.9173 M |

Draw calls went up by one or two in each view. All of the difference is in the `dart-fixed/sandquay67` group.

## 3. The camera low and slow (V-21): measured, not changed

**How it was measured.** A unit probe flew real flight with the pilot's inputs (no placed gull) through 52 open
street segments in the old town:

- the area was e −420 to −280, n 0 to 720;
- it used the real town, `ChaseRig`, and the game's own camera probe (`cellTop`, solids and `sceneryNear` within
  42 m);
- the wings' span was 1.35 m, the picture 16:9, and the vertical field of view 70°.

**Results.**

| Case | Camera distance | Wings' width (median) | Frames with wings over a fifth of the width |
| --- | --- | --- | --- |
| 5 m up, slow (about 6.5 m/s) | 4.55 m | 12% (14% at the 95th percentile) | 0.7% |
| 5 m up, cruise | | 13% | 0.2% |
| 3 m up, slow | | | 0.0% |
| 8 m up, slow | | | 0.1% |

**Why the review saw something else.** Its pictures came from a gull placed by script into a frozen game. There the
chase camera updates only on frames that are drawn, with a step of nearly nothing, so it is left at its stale,
close-in position.

**Decision.** In real flight the wings do not cover more than a fifth of the width, so by the brief's rule the camera
is unchanged. The `camera`, `besidecamera` and `cameraLean` tests are untouched.

## 4. Seven plates at once (V-13)

**What changed.** This is limited to which plates show when (`src/gull/app/game.ts`). No prompt or radio line changed.

- A print and its quoted line stay 4 s in play, not 5.5 (`PRINT_S`). It stays in the file.
- While a routine's plate is up (a tagged man's post, then tea), the orders keep to the one to act on, with "+1 more".
  The whole bill shows only when the player asks for it with `{orders}`, not at every change of orders (`billShown`,
  `billAsked`). Everything is still one press away.

**Pictures.** `p2_m1_tagged_1s`, `_5s` and `_10s`: File 1 with the lessons skipped and the sentry just tagged. Before,
the new order opens the whole bill (two orders and a heading). After, it is one order with "+1 more".

The stranger's own run (`p1_m1_090s`) did not reproduce the review's moment: it had snatched a chip. So the scene is
staged. In the staged scene the gull lands and no print came; the layout suite stages the busiest state instead.

**Verified.**

- `npm run e2e -- http://127.0.0.1:4259/ --only layout`: 40 PASS, 0 FAIL. Lines include:
  - "the busiest state is on screen", with the status, wind, print, print-line, watch, stamp, orders, toast, prompt,
    radio and noticer plates;
  - "no two HUD boxes intersect (13 boxes)";
  - "HUD text is at least 16 px (smallest 16.2 px)";
  - "HUD text sits on a solid plate";
  - "at the climax … at most five plates".
- `--only a11y.e2e`: 13 PASS, 0 FAIL, with no serious or critical violation.

## 5. Smaller things

### The jets' exhaust (V-15), in `src/gull/view/jetsView.ts`

**What changed.**

- The trail lasts 0.9 s, not 3.2: about 100 m at 110 m/s, or six or seven aircraft lengths.
- Each length shrinks as it ages, so gaps open.
- Half the lengths, chosen by seed, thin out by half their life.
- The rest scatter up to 0.8 m either side and 0.6 m up or down as they thin.
- It is still one instanced draw in its own shader.

**Pictures.** `j02_jets_coming_700m`, `j03_jets_overhead` and `j04_jets_gone`, on both presets. The long dotted line
behind the third aircraft is now a short puff.

### File 3's debrief photograph (V-17), in `src/gull/game/photographs.ts`

**The cause.** The print found no clear eye on any bearing, so it fell back to looking straight down. That is the
grey blur.

**What changed.**

- File 3's print is now taken from 130 m out and 10 m up, on bearing 152, at the College's front (−631.2, 992.0,
  63). The front fills the frame. The College's parade flagstaff stands right of the clock tower.
- File 4's end print of S-197 fell back to straight down the same way. It now looks from 3 m up, not 2.
- Captions are unchanged.

**The new check.** `tests/gull/photographs.test.ts` gains `looksAtSomething` for every file's prints. It holds that:

- the eye is outside every solid and every piece of scenery within 12 m;
- the eye is not looking straight down;
- the first 2 m in front of the lens is clear at the frame's centre and its four corners.

18 tests pass; before the fix, File 4's print failed this check. Prints are still taken only above
`END_PRINT_MIN_FPS`, so no player waits for one.

**Picture.** `e1_m3_debrief`.

### The shade, in `src/gull/view/finish.ts`

**What lights it.** Shade is lit twice by the sky:

- the hemisphere light (`gullScene.ts`): `SKY_CLEAR` (0.82, 0.89, 1.0) above, the ground's bounce below, at
  intensity 0.4 by day;
- the environment's diffuse light: three.js's `iblIrradiance` from `scene.environment`, which is the PMREM of the
  whole sky, as saturated as the sky is drawn, at `envScale / envGain`. It reaches the standard material's indirect
  diffuse light through `RE_IndirectSpecular_Physical`.

**What changed.** The environment's irradiance keeps its brightness but only 30% of its colour (`SHADE.skyTint`, set
just before the indirect specular in `lights_fragment_end`). Shade takes its tint from the hemisphere light. The
sky's mirror on glass and water keeps its colour.

**Measured** (mean sRGB of a patch, from the pictures):

| Where | Before | After |
| --- | --- | --- |
| The Butterwalk, a pavement in shade, Performance | 98, 128, 163 | 123, 127, 133 |
| The Butterwalk, a pavement in shade, Balanced | 102, 132, 166 | 127, 130, 136 |
| The Embankment's pavement in sun, Performance | 160, 165, 171 | 186, 180, 171 |

The pavement in shade is now a cool grey of the same brightness.

**Pictures.** Eight views on both presets: `d1_embankment_eye`, `d2_fairfax_place`, `d3_bayards_cove`,
`d4_kingswear_fore_street`, `d5_town_from_river`, `d6_m5_mist` (File 5), `d7_m6_dusk` (File 6), and the Butterwalk
(`s2_duke_street_eye` before; `shade_s2_duke_street_eye` after). In s2 the wall on the left changes too: that is the
shop fronts of item 1, since the "before" predates them. At dusk and in mist the change is slight.

**Test.** `tests/gull/finish.test.ts` gains one test: the patch is applied once, before the indirect specular, and it
keeps brightness while cutting the blue to the tint.

## After merging origin/main

I merged `origin/main` at 3016441, which brings in Kingswear's fourth pass and its bake. The merge was clean. Each
check ran on its own and wrote to its own log:

| Check | Exit code | Result |
| --- | --- | --- |
| `npm run typecheck` | 0 | |
| `npm run lint` | 0 | |
| `npm test` | 0 | 143 files, 1255 tests, all pass |
| `npm run build` | 0 | |
| `npm run e2e -- http://127.0.0.1:4259/ --only budget` (no other browser running) | 0 | 32 PASS, 0 FAIL |

The `budget` suite's triangle lines:

| Preset | View | Triangles | Cap |
| --- | --- | --- | --- |
| Performance | s05_town_roofs_oblique | 3.66 M | 3.70 M |
| Performance | s08_lower_ferry | 4.08 M | 4.15 M |
| Performance | m1_opening | 4.03 M | 4.20 M |
| Performance | m6_opening | 3.89 M | 4.05 M |
| Balanced | s05_town_roofs_oblique | 8.23 M | 8.80 M |
| Balanced | s08_lower_ferry | 8.17 M | 8.75 M |
| Balanced | m1_opening | 11.23 M | 11.65 M |
| Balanced | m6_opening | 13.66 M | 13.90 M |

All draw-call lines pass too. "No page or shader errors" passes on both presets.

**`tools/budget.cjs` after the merge.** Performance s05 is 3.6574 M (b52364a: 3.6373 M). My own part of that is the
+2.3k from Sandquay; the rest is main's Kingswear pass. No cap was raised.

**Load to the title screen** (`tools/measure-load.cjs`, 3 runs, median):

| Build | Median to the title |
| --- | --- |
| b52364a | 13.9 s |
| The merged branch | 12.9 s |

The two are within noise: one run of the three was 16.7 s.

## What is left

- **The real bake** for Sandquay. My trial bake used the drawn dinghy, which is now the yard's kit dinghy. Its
  footprint is much the same, but the cells will differ slightly.
- **In q1** the gull still stands on open aisle. The yard is now around and behind it, but the foreground is the
  marina's tarmac.
- **The staged picture for V-13** shows the orders rule but not the print beside it; the layout suite holds the busy
  state.
- **The camera at low speed** is unchanged. If a player on a real graphics card still finds the wings too big, the
  measurement above is the place to start.

## For the owner

- **Sandquay as a working yard.** The research (`docs/1967/sandquay.md`) says Sandquay was a yacht marina from 1965,
  and that Philip and Son's working yard was at Noss. I drew the brief's working yard as the marina's own boatyard:
  repairs, a crane, slips in use. Shipbuilding (steel plate aside) is left to Noss. If you want it more industrial,
  the place for that is Noss.
- **The trial bake** is the table above. The bake must be taken again, by you.

## The lead's notes on merging (12 December)

- Merged on `lead/look4` on top of agent finish's work, the three-part unit tests in CI and the tiles' box test
  (`reports/backlog.md`, P-5). The merge was clean.
- **The bake, taken by the lead:** 587 cells of the north grid in 7 squares and 57 of the harbour's in 8, all in the
  yard and on the apron; posts 175 to 177; town, college, Kingswear and castle: no cell. The trial had 593 and 59: the
  difference is the dinghy on trestles, redrawn after it, as the report said it would be.
- **Checks on the baked tree:** type check 0, lint 0, build 0, `npm test` 0 (149 files, 1,278 tests, 891 s on a busy
  machine).
- **Pictures, the lead's own, both presets, 960×540, no "program not valid":** `lead_*.jpg` beside the agent's. The
  apron reads as a yard at work from above and from the ground; the north yard has its yacht on the slip and its
  derrick; the Embankment's and the Butterwalk's shade is a neutral grey; the lower street's and Duke Street's fronts
  are cut into shopfronts in dark paint.
- **The budget.** The agent's figures were taken before the tiles' box test: with it, Performance s05 was 3.54 M
  before Sandquay's 2,300, against a cap put back to 3.65 M.
- **For the owner:** D48 in the backlog (Sandquay as a working yard, against the research's marina).
