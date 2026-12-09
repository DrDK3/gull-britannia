# closeup: the town at the gull's eye (R-13, second half of R-14)

Branch `agent/closeup`. Notes on period detail: `docs/1967/closeup.md`.

## For the bake: solid shapes

I did not run `bake:collision`, and nothing under `public/geo/` changed. One solid shape changed:

- **The bench** (`benchGeometry`, `src/render/population.ts`) is solid. Its outline on plan is the same (about 1.6 m
  by 0.45 m), and so are its seat height (0.475 m) and back height (0.9 m). It is now slatted, with gaps, and it
  gains cast-iron arms at 0.65 m over each end. A bake will see the arms and the gaps between the slats. The
  difference is centimetres, on the benches only; run `bake:diff` and expect changes in the benches' squares
  alone.
- **Not solid, so no change to the grids:**
  - Boat Float boats, rings and painters: the floating group is not baked.
  - Parked bicycles, the pram and the hand cart: the fleet and the dressing are listed in `notSolid`.
  - Trees and flower beds: the `woodland` group, with the town's green inside it, is skipped. Trees are baked
    from their own data (`addTrees`), not from any mesh.
  - Parked bicycles, the pram and the hand cart sit in the `cars` fleet.
  - The dressing's bicycles are in `dressing`.
- Mission boats were not touched, so their collision still matches what is drawn.

## The survey (before)

SURVEY_PLACEHOLDER

## What changed

- **The first-person bill** (`src/gull/view/gullRig.ts` `buildViewBill`, `src/gull/view/gullModel.ts`
  `fitViewBill`). It is now life size (5.4 cm) and shaped like a herring gull's bill: a hooked upper mandible, the
  angle of the gonys with its red spot, a slit nostril, a darker culmen and a pale tip. It is lit by the scene. It
  is placed for the field of view in use: its base is below the frame and its hook 0.8 of the way down from the
  centre, so it stays clear of the prompts in the middle of the picture. It is refitted when the field of view
  changes. Settings, Assists, "Show the bill in the first-person view" (`showBill`, on by default).
- **Bicycles, pram, hand cart** (`src/render/period/cycles.ts`, new). The roadster has tangent-laced spokes, round
  rims and tyres, rod brakes with stirrups, a chain case, cranks and pedals, a sprung leather saddle, North Road
  bars, mudguards with a white tip and a reflector, a bell, a lamp and a gold transfer band. The tradesman's bicycle
  has a small front wheel, a carrier with a wicker basket and a frame plate. The pram is coachbuilt, with wire
  wheels, C-springs, a hood on irons and a coachline. The hand cart has iron-tyred wooden wheels, a slatted bed,
  shafts, a prop and a tarpaulin load. The dressing's parked bicycles (`src/render/dressing/build.ts`) use the same
  builder.
- **Level of detail for vehicles** (`src/render/period/fleet.ts`). On the performance preset every vehicle used to
  draw only its far form, at any distance: that is where the hexagonal car wheels and the ten-sided bicycle wheels
  in the review came from. Now each vehicle has its own near range: 16 m for the small ones on both presets, and
  14 m for the rest on performance (balanced keeps its old range). `Kit.wheel` tyres have 16 sides near, 8 far.
- **Boat Float boats** (`src/render/boatfloat.ts`, `src/render/vessels.ts` `Hull.along`). There are eight kinds:
  launches, clinker dinghies, tenders, a cuddy and a punt. The open boats show their insides: thwarts on knees,
  stern sheets, bottom boards, rowlocks, shipped oars (a quant in the punt), a bailer and a coiled painter. Clinker
  lands and rubbing strakes are drawn; boats left for the week have canvas covers with ridges, lashings and hems.
  The boats lie in runs of five: stern-to, bows-to and alongside the wall. Each has a painter that sags to a ring
  in the quay wall (`boatfloat-rings`, `boatfloat-painters`). They still sit on the mud at low water (File 3;
  `tests/gull/afloat.test.ts` passes).
- **Figures close to** (`src/render/people.ts` `personDetail`, `src/gull/view/rig.ts` `castMaterial`). This is
  done in the material only: no triangles are added, and silhouettes and counts are unchanged. Townspeople get
  weave or tweed, seams, cuffs, creases, turn-ups, lapels, buttons and pockets. Dresses are plain, polka dot,
  gingham, striped or floral by seed. Shirts and jumpers get a placket, buttons, a collar, a check or ribbing.
  Hair has strands and a parting. Faces have eyes with whites, irises and lids, brows, a nose shadow, cheeks and a
  mouth. The cast (the mission figures, skinned) gets weave, arm creases, cuffs, seams, a trouser crease, knee
  folds and hair strands, through a new per-vertex cloth tag (`aCloth`, from `RigBuilder.tagOf`). Every detail
  fades out once it is under a pixel (fwidth), so nothing shimmers far off. The program keys are now
  `people-v6-<look>[-far]` and `rig-wrap-3-cast-1`.
- **Trees close to** (`src/render/green/treeShapes.ts`). In the broadleaf's close form, each low clump has a
  bough off the nearest limb, and each bough has two twigs reaching into the leaves. The bark furrows and leaf
  sprays were already there (agent trees).
- **Flower beds** (`src/render/green/townGreen.ts`). Beds are rounder (28 sides) and mounded. Close to, the
  bedding is drawn as round blooms with darker eyes among leaves in light and shade. Beyond about a pixel per
  bloom it falls back to the old speckle.
- **Benches** (`src/render/population.ts` `benchGeometry`). A period seaside bench: four seat slats and three
  back slats on cast-iron ends with a scrolled arm, and a front rail.

RESULTS_PLACEHOLDER
