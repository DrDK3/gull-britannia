# closeup: the town at the gull's eye (R-13, second half of R-14)

- Branch: `agent/closeup`, with origin/main (d2471d0) merged in.
- Notes on period detail: `docs/1967/closeup.md`.
- Pictures: `docs/screenshots/closeup/`. Each place has a `before/` and an `after/` shot. Balanced-preset shots are in
  `before-balanced/` and `after-balanced/`. Also there: `survey_crops.jpg` (the ranked offenders, before | after),
  `sheet_top8.jpg` (8 views side by side), `sheet_air.jpg` (20, 40 and 60 m) and `budget/`.

## For the bake: solid shapes

I did not run `bake:collision`, and nothing under `public/geo/` changed. **One solid shape changed: the bench.**

- `benchGeometry` (`src/render/population.ts`; group `benches`, solid by design) keeps the same outline on plan,
  about 1.6 m by 0.45 m. Its seat top (0.475 m) and back top (0.9 m) are unchanged.
- It is now slatted, with gaps, and has a cast-iron arm at 0.65 m over each end.
- A bake would see the arms, and possibly the gaps. That is centimetres, on the benches only, so expect
  `bake:diff` to show changes in the benches' squares and nowhere else.

These changed but are not baked, so the grids are unaffected:

- Boat Float boats, rings and painters: the floating group is not baked.
- Bicycles, the pram and the hand cart: they are in the `cars` fleet, and the dressing's bicycles are in `dressing`.
  Both are listed in `notSolid`.
- Trees and flower beds: they are in the `woodland` group, which is skipped. Trees are baked from their own data
  (`addTrees`), not from a mesh.
- The flower beds' outline is unchanged: the same earth ring, 0.945 m by 2.31 m, now with 28 sides instead of 14.
  So main's `BED_HALF` (0.95 by 2.31) still matches.
- Mission boats and their collision were not touched.

## The survey (before), ranked

Places surveyed (`tools/closeup/mk.cjs`, pieces a–g). Each was shot from both the chase and first-person cameras,
at 960×540, on the performance preset (the default). Pieces a and g were also shot on balanced.

- **Quays and pavements:** the Quay by the Boat Float, the bandstand, the Embankment rail, the Boat Float's south
  quay, Bayard's Cove, the Lower Ferry slip, Duke Street and Kingswear station.
- **Gardens:** a flower bed in the Royal Avenue Gardens.
- **File 2:** the pavement among the crowd, the band, and two closer standing points.
- **File 3:** the Boat Float's mud and the steps perch.
- **File 1:** the Dorothy May's wheelhouse perch, plus air views at 20, 40 and 60 m.

What was crude close to, worst first (crops in `survey_crops.jpg`):

1. **The first-person bill.** A big flat yellow cone, a third of the way up the middle of every first-person
   picture.
2. **Parked cars at kerb height on the performance preset.** Hexagonal wheels and no chrome or plates. The fleet
   drew only far forms on that preset, at any distance.
3. **The hand cart and the bicycles.** Rings of ten to twelve sides with no spokes, read as a black hoop on the
   quay.
4. **Boat Float dinghies.** One lozenge shape, cream or with a box on top, all lying the same way, with no insides.
5. **Townspeople.** Flat colour blocks with no seams, no face and no hair, at 2 to 5 m.
6. **Benches.** A solid plank on legs.
7. **Flower beds.** Squares of yellow and green paint about 9 cm across on a 14-sided slab.
8. **The cast close to.** Smooth green cloth, at 3 to 5 m in File 2.
9. **Trees from below.** Bare poles running up into the clumps. Bark and leaf sprays were already there.

Not touched, because they belong to others: road surfaces and markings, the Cordyline palms' flat heads, and the
painted-flat grass.

## What changed

**The first-person bill** (`src/gull/view/gullRig.ts` `buildViewBill`, `VIEW_BILL_LENGTH`;
`src/gull/view/gullModel.ts` `fitViewBill`)

- It is life size, 5.4 cm, and shaped like a herring gull's bill: a hooked upper mandible, the gonys angle with its
  red spot, a slit nostril and a pale tip. It is lit by the scene.
- It is placed for the field of view in use: its base is below the frame and its hook 0.8 of the way down from the
  centre, so it stays clear of the prompts. It refits when the field of view changes.
- A darker culmen stripe showed as a zigzag in pictures, so it was removed.
- New setting: Settings, Assists, "Show the bill in the first-person view" (`showBill`, on by default; Settings
  and settings.ts; one line in game.ts).

**Bicycles, the pram and the hand cart** (`src/render/period/cycles.ts`, new; used by `period/vehicles.ts` and
`dressing/build.ts`)

- The roadster has 32 tangent-laced spokes a wheel (28 in the trade bicycle's small front wheel), round rims, a chain case, a sprung saddle, North Road bars, rod brakes
  with stirrups, mudguards with a white tip and a reflector, a bell, a lamp and a gold band.
- The tradesman's bicycle has a small front wheel, a carrier with a wicker basket and a frame plate. The
  dressing's baker uses it.
- The pram is coachbuilt: wire wheels, C-springs, a hood on irons and a coachline.
- The hand cart has iron-tyred wooden wheels, a slatted bed, shafts, a prop and a tarpaulin.

**Level of detail** (`src/render/period/fleet.ts`)

- Each vehicle now has its own near range: 16 m for the small ones on both presets (`SMALL_NEAR`). On performance,
  every other vehicle gets its detailed form within 14 m (`PLAIN_NEAR`); before, it never did. Balanced is
  otherwise unchanged.
- Tyres (`Kit.wheel`) have 16 sides near and 8 far.

**Boat Float boats** (`src/render/boatfloat.ts`, `src/render/vessels.ts` `Hull.along`)

- Eight kinds: two launches, two clinker dinghies, two tenders, a cuddy and a punt.
- The open boats show thwarts on knees, stern sheets, bottom boards, rowlocks, shipped oars (a quant in the punt),
  a bailer and a coiled painter. Clinker lands and rubbing strakes are drawn, and the covered boats have ridged
  canvas with lashings and hems.
- They are moored in runs of five: stern-to, bows-to and alongside. Each has a sagging painter to a ring in the wall.
- They still rest on the mud in File 3 (picture v13; `tests/gull/afloat.test.ts`).

**Figures close to**, in the material only: no triangles were added, and silhouettes and counts are unchanged.

- Townspeople (`src/render/people.ts` `personDetail`):
  - Cloth: weave or tweed, seams, cuffs, creases and turn-ups.
  - Jackets: lapels, buttons and pockets.
  - Dresses: plain, polka dot, gingham, striped or floral.
  - Shirts and jumpers: a placket, buttons, a collar, a check or ribs.
  - Hair: strands and a parting.
  - Faces: eyes with whites, irises and lids, brows, a nose shadow, cheeks and a mouth.
- The cast (`src/gull/view/rig.ts` `castMaterial`; the cloth tag `aCloth` comes from `RigBuilder.tagOf` in
  `figures.ts`): weave, arm creases, cuffs, seams, a trouser crease, knee folds and hair strands.
- How it fades: detail shows at about a centimetre a pixel, which is a figure a few metres off at 960 px wide or
  twice that at 1080p. It is gone by 3.5 cm a pixel. Lines thinner than a pixel are drawn a pixel wide and fainter,
  and the finest grain (weave and ribs) only appears closer still. This keeps it from shimmering.
- Program keys: `people-v7-<look>` and `-far` (was `people-v5`), and `rig-wrap-3-cast-2`.

**Trees** (`src/render/green/treeShapes.ts`)

- In the broadleaf's close form, each low clump has a bough off the nearest limb, with two twigs. That adds 100
  triangles to the close form, which only draws trees within 60 m.
- `tests/green/treeShapes.test.ts` now allows the close form 360 triangles over the near form, up from 260 (marked
  `handoff: (closeup)`).

**Flower beds** (`src/render/green/townGreen.ts`)

- The beds are 28-sided and mounded (the mound's top is 0.45 m, the old flat top 0.35 m; not solid).
- Close to, the bedding is close-set round blooms with darker eyes among shaded leaves. Past about a pixel per
  bloom it falls back to the old speckle.

**Benches** (`src/render/population.ts`): four seat slats and three back slats on cast-iron ends with scrolled arms,
and a front rail.

## Triangle counts per item (near / far)

| item | before | after |
| --- | --- | --- |
| bicycle (roadster) | 504 / 328 | 3366 / 678 |
| pram | 474 / 286 | 3286 / 530 |
| hand cart | 328 / 232 | 1466 / 452 |
| bench (one form) | 48 | 232 |
| broadleaf, close / near / far | 378 / 188 / 30 | 478 / 188 / 30 |
| first-person bill | 400 | 784 |
| Boat Float boats, by kind | 795–839 | 1037–1483 |
| townspeople, cast | unchanged | unchanged (detail is in the material) |

Near forms are drawn only within 16 m (small vehicles), 14 m (others on performance) or 60 m (close trees).
`tests/gull/closeup.test.ts` holds small vehicles to under 4200 near and under 700 far.

## Budget (the brief's five views; `docs/screenshots/closeup/budget/`, tables `table-*.md`)

Performance, before → after (caps: s08 730 / 4.15 M; m1_opening 595 / 4.2 M):

| view | calls | triangles |
| --- | --- | --- |
| s02_boat_float | 340 → 342 | 3.13 M → 3.14 M |
| s05_town_roofs_oblique | 398 → 400 | 3.33 M → 3.39 M |
| s08_lower_ferry | 664 → 666 | 3.67 M → 3.72 M |
| m1_opening | 546 → 548 | 3.79 M → 3.84 M |
| m6_opening | 495 → 497 | 3.66 M → 3.69 M |

Balanced, before → after:

| view | calls | triangles |
| --- | --- | --- |
| s02_boat_float | 824 → 826 | 7.52 M → 7.59 M |
| s05_town_roofs_oblique | 942 → 944 | 7.87 M → 7.99 M |
| s08_lower_ferry | 1277 → 1279 | 7.48 M → 7.60 M |
| m1_opening | 1646 → 1650 | 10.21 M → 10.39 M |
| m6_opening | 1811 → 1813 | 12.45 M → 12.56 M |

- Two more calls per view: the rings and the painters.
- All views are under their caps.
- Programs rise by 5 to 11, because there are now four people looks, a far people program and the cast program.
  They compile behind the loading screen like the rest; load time was not measured.
- Geometry memory rises by about 9 MB on performance, because the near vehicle forms are now loaded there too.
- Mipmaps and alpha test: no new textures or cut-out cards were added. All new detail is in geometry or procedural
  in the shader, faded by fwidth.

## How it was verified

- **Checks** (logs in `docs/screenshots/closeup/`): `npm run typecheck` exit 0 (`typecheck.txt`); `npm run lint`
  exit 0 (`lint.txt`); `npm test` exit 0, 809 tests in 88 files (`test.txt`). All three ran on the final tree,
  after the merge with main.
- **Shaders:** checked by eye after each edit. People, cast, beds and trees all draw. No "program not valid" lines
  appeared in any shoot log.
- **CI:** the last run to finish (7d3cc39) passed every job. The run before it (392fa62) failed only in the
  onboarding browser suite, which the coordinator says is a known flake. Later runs were cancelled by my own
  pushes. The final run is reported in the hand-back.

## What went wrong, and what is left

- **The after pictures were taken twice.** My first runs measured a leftover before-build server. `run.sh` killed
  `npx`, but the vite process under it kept running, so the second server never got the port. Those after
  pictures and budgets were thrown away and taken again.
  - `tools/closeup/serve.sh` now runs vite in its own process group and stops the whole group.
  - It refuses a port that is already taken.
  - It checks that the served `index.html` is the build it was given.
- **Pieces a–f are not held still.** The gull is unfrozen during each 9 s wait, so some before/after pairs differ
  in pose, crowd timing or where the gull ended up: v09 and v13 drifted. Piece g holds the game frozen, and its
  pairs (v15–v17) match exactly. Use g for the beds, the crowd and the cast.
- **Not all pictures are on the final build.** a–f "after" are on the pre-merge closeup build, so they lack two
  late changes: the figures' wider fade and the culmen and bedding fixes. g on performance, and a and g on
  balanced, were retaken on the final build (merged with main), so they also show main's own changes.
  In the final g pair, the gull stands on the bed in the after shot but not in the before, so the views differ a
  little.
- **The cast's detail is subtle** at 3 to 5 m at 960 px: seams, cuffs and creases show, the weave hardly. The
  townspeople's jackets read clearly (v11).
- **Painters at high water** rise to the wall as straight dark lines. At this size they can read as sticks.
- **Street furniture:** apart from the bench, none of it showed up as crude in the survey, so it was left alone.
- **Trees:** the boughs and twigs are done. The leaf masses still use agent trees' sprays; no new bark texture.
- **For the lead, merging with the water agent:**
  - `src/gull/app/game.ts`: one line, at the end of `applySettings`:
    `this.model.viewBeak().visible = s.showBill; // handoff: (closeup)`.
  - `src/render/boatfloat.ts`: the small boats were rebuilt.
    - New: `BoatKind` and `SMALL_BOATS` (8 kinds), and the helpers `shade`, `band`, `cover` and `openBoat`.
    - `smallBoat` is now exported (for counting).
    - The mooring style: runs of 5, `style = floor(k/5) % 3`.
    - `Slot.tie` and `Slot.ring`.
    - The meshes `boatfloat-rings` (in the floating group, y = −level) and `boatfloat-painters` (LineSegments,
      recomputed in `placeBoats`).
    - The `import type { Hull }` from vessels.
    - The basin walls, `BOATFLOAT_*` and the Boatfloat class's tide logic are unchanged.
