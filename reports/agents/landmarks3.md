# Agent landmarks3: the castle, the market, the Guildhall (U-12)

Branch `agent/landmarks3`, from `origin/main` at 40d8b4b, with `origin/main` merged again before the last checks. The
research is in `docs/1967/castle.md`; pictures are in `docs/screenshots/landmarks3/` (`before_…` from a build of
`origin/main`, `after_…` from this branch on the trial bake; `default` is the default preset, `balanced` is
`?quality=high`; all at 960×540). The steps that took them are `tools/landmarks3/mk.cjs <prefix>`.

## What changed

**Dartmouth Castle** (`src/render/landmarks67/castle.ts`, new; `dartmouth-castle` is now in `MODELLED_67`). Drawn from
the listing and Wikipedia (sources and every estimate in `docs/1967/castle.md`):

- the small round tower (r 4.7 m) and the square tower beside it to the south-east, merging higher, with a battered
  foot, the slate and limestone split, red sandstone dressings and quoins on the square tower;
- seven rectangular basement gunports near the water (five north, two east), three in the round tower, musket loops,
  small square-headed windows;
- the landward parapet raised, a machicolation over the south door, and the stair turret rising 5.5 m over the roof as
  a lookout, with the flag on a staff that is a post (`towerFlag`, read by `gatherPosts`);
- the low round gun platform on the rock to the east and the walled south platform with its brick-arched doorway;
- boulders round the water side, with weed below high water (drawing only); the path's wall to the south-west;
- a Ministry of Public Building and Works notice at the path (MINISTRY OF PUBLIC BUILDING AND WORKS / DARTMOUTH
  CASTLE / ANCIENT MONUMENT · OPEN DAILY / ADMISSION 1s · CHILDREN 6d).

The **Old Battery** (the survey's "Dartmouth Castle" station and File 6's castle perch) keeps its footprint and heights
and gains its three granite casemates facing south-east, granite quoins and the white 1940 octagonal emplacement
(`batteryDetails`), placed more than 6 m from the perch point so that `highestNear(546.1, −691.2, 6)` is unchanged.
The **tearooms** are the white castellated cottage of the listing with its lookout tower. St Petrox is untouched.

**The Pannier Market** (`src/render/landmarks67/market.ts`, new): the U of single-storey hipped ranges round the
square, granite arcades on the inner faces (blocked, three bays open on the north, as the listing has it), blind
panels outside, stacks; the gate from the street with its arch and gable; the Market Court House with its open
round-arched arcade, first-floor casement, steps and door on the east, bargeboards and pendants, and a NOTICE about
mules (1839, no name). The south range is still shops by rule (taking it out lost two shop doors in
`facadeAudit`), so no building is renumbered.

**The Guildhall** (`src/render/landmarks67/guildhall.ts`): a front cross-gable over the door, copings with kneelers
and a finial, the end gables coped, a date panel and an "1849" sign. The stack under the survey's station is untouched.

**The Seven Stars (T-10)** (`oldtown.ts`): a rendered front lined out as ashlar on both streets and a wrought-iron
bracket with a blue board of seven gilt stars (drawing only).

**The College's banner** (`src/render/dressing/texts.ts`, `// handoff: (landmarks3)`): the cloth deeper (3.6 m to
6 m) and two lines in place of three, the same size: ВОЕННАЯ КОМЕНДАТУРА / KOMMANDATURA. The words are the lead's to
approve. The atlas stays at 2048 px (28 px a metre). From 150 m across the hill it is still small; it reads from
about 100 m (see "Left").

## Interfaces

- `buildDartmouthCastle(kit, ground, board?)` returns `CastleStats` (the flagstaff's foot and top); `stats.castle`
  in `buildLandmarks67`.
- `MARKET_LANDMARKS`, `MARKET_MODELLED`, `buildMarket(kit, footprints, ground, signs)`.
- `guildhallGables(kit, ring, eaves, ridge)` as the Guildhall spec's extras.
- `landmarks67.html?show=dartmouth` and `?show=market` in the studio.

## How it was verified

- `npm run typecheck`, `npm run lint`: exit 0, after the merge of `origin/main`.
- Trial bake (build, `bake:collision`, build): `bake:diff` changed only the market (−520..−480, 380..420), the
  Guildhall (−680..−640, 300..320) and the castle (500..540, −720..−640): RESULTS_DIFF.
- `npm test` on the trial bake: RESULTS_TEST.
- File 6's perches, read in the game from both builds: castle (540.03, −689.63) h 21.45, St Petrox (497.23, −644.27)
  h 24.85, the same before and after on both presets; pictures `*_m6_perch_castle`, `*_m6_perch_petrox`.
- Triangles: `landmarks67` mesh about 50 k in the studio (the castle about 10 k solid, the market about 6.5 k); the
  caps in `tests/gull/landmarks67.test.ts` and `oldtown.test.ts` raised from 25 000 to 43 000 (measured 40 100 and
  29 654).
- Budget suite: RESULTS_BUDGET.
- CI: RESULTS_CI.

## Left, and for the owner

- **The banner's words** need approval. It is legible from about 100 m in front of it; from the river (300 m and
  more) no cloth of that size can be read at 960×540.
- **The survey's "Dartmouth Castle" station is on the Old Battery** (1861), not the castle. Recommendation: move it to
  the gun tower's roof, now that the tower is drawn; File 6 can keep its perch on the battery.
- **PS Duke of Devonshire** is meant to be the paddle steamer moored as File 5's sailing school
  (`buildSteamer`, `src/gull/view/m5props.ts`). From astern, as the survey approaches it, it reads as a white launch:
  the paddle boxes are hidden and the gull covers the funnel. Not changed (another agent's file). Recommendation: a
  taller funnel, and the station's approach from abeam.
- Not drawn: the fortalice ruins south-west of the castle (where they stand in the car park is not known from what
  could be read), and the Guildhall's taller left bay (it would move the survey's stack).
- Could not be read (refused): Historic England's pages, dartmouth-history.org.uk, francisfrith.com.
