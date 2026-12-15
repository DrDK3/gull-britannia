# Agent battery: the garrison's missile batteries (backlog O-54)

Branch `agent/battery`. The owner, 15 December 2026: "Install historically accurate Russian surface to air missile
batteries in strategic locations." Research: `docs/1967/sam.md`. Pictures: `docs/screenshots/battery/` (960×540;
`_high` is `?quality=high`, `_low` the default on a software renderer; each view also `-without`, the same frame with
the batteries' group hidden).

## What was built, and where

Two sites, one plan each in `src/gull/game/battery.ts` (DOM-free), drawn from the same figures in
`src/render/battery/index.ts`.

1. **An S-75 site on the hill** south-west of the town, centre (-1215, -350), 161 m over the sea, on the open field
   between the coast road ("The Ridges", 86 m off) and a ring of trees (84 m off). It looks down on the harbour's mouth
   and the sea. Six single-rail launchers on a ring of 52 m, all trained to bearing 150, each in a turfed earth
   revetment open to the middle; the flower track; the fire-control radar's antenna cabin (two troughs, the command
   dish, two narrow-beam dishes) on a turntable; three cabins; two generators (a samovar on one); the P-12's van with
   its mast and 6 × 3 Yagis, whose head turns once in 10 s by the scene's clock and stands still under reduced motion;
   two transloaders with a missile each; cables; the wire with a gate, a striped pole and the board. The lorry and the
   box body that serve it are the motors' `zil6` and `zilbox` (`GARRISON_MOTORS`, `src/render/period/street.ts`).
2. **An S-125 troop in Coronation Park**, centre (-292, 812), on the open lawn by the North Embankment, covering the
   reach to the College and Sandquay where S-197 lies. Four launchers of two missiles each, trained to bearing 165,
   in sandbags; the SNR-125's trailer, a control cabin, the P-15's van with its two elliptical dishes, a generator
   (with a samovar), the wire, the gate and the board.

No ground is levelled: every piece stands on the lowest ground under its footprint (`pieceBase`), and revetments sink
0.2 m. A third site was not built (the brief allowed up to three; two read well and a third would only repeat).

**Solid** (the scenery's new `battery` list, tag `roof`, written by the bake from `batteryList`): each launcher's base,
outriggers and turntable; every missile as a chain of boxes along its rail (as the tank's gun is); revetments as two
courses of boxes (earth) or one (bags); every cabin, van and trailer; the P-12's mast as a post. 386 things, 25
shapes. **Drawing only**: beams, rams, fins, aerials, troughs, dishes, Yagis, cables, the track, the wire and its posts,
the barrier. The drawn group is `battery` in the bake's `SKIP`.

**People**: nobody walks or stands inside the wire (`insideBatteryWire` in `walkKeepOut`, `src/render/dart.ts`). A crew
of five by a fixed plan (`BATTERY_CREW`: three on the hill, two in the park; field glasses or a clipboard, so they
point or salute), appended last to the standing people after the checkpoints, on a stream of their own
(`createRng(seed + 1754)`), the same on both presets. No bench moves.

**Words**: a bilingual board at each gate (`order-battery`, `src/render/dressing/texts.ts`): ЗАПРЕТНАЯ ЗОНА
("prohibited zone"; sure: it is the ordinary sign), "A MISSILE BATTERY · THE AIR DEFENCE TROOP", "Engages bombers.
Lesser aircraft: Form 9-PVO." / "Gulls are not aircraft, pending a ruling." / "Do not lean on the missiles." / "The
samovar is not part of the battery." Mother, once each, in free flight (`BATTERY_LINES`, through `Mission.say`):
- within 180 m of the hill: "A missile battery. Six missiles for bombers. You are not a bomber, Scrumpy, and there is a
  form to prove it."
- within 80 m of the park: "Missiles in Coronation Park, for low-flying aircraft. A gull is not an aircraft until a form
  says so."

The launchers do not fire and do not follow anything.

## What the record says, and how sure

In short (the tables are in `docs/1967/sam.md`): the S-75's flower layout, six single-rail launchers 60 to 100 m apart,
the transloaders near the middle, the SNR-75's aerials on a turning cabin and the P-12 as the battalion's warning radar
are read (E, Wikipedia's "S-75 Dvina"). The S-125's two or four missiles to a launcher, the SNR-125 on a trailer and
the P-15 on a van are read (E, "S-125 Neva/Pechora"); that June 1967 had the two-rail launcher is inferred from the
article's dates (the four-rail S-125M is 1970). Every size is from memory of published figures (A). **Drawn tighter
than the record**: the hill's ring is 52 m (record 60 to 100); the park's 22 m is the park's size. Too late for June
1967 and not drawn: SA-6, SA-7; the SA-4 and the Shilka are the army's on tracks. Colours: garrison green, missiles pale
grey, all matt. Five articles (the P-12, P-15, 2K11, 2K12, ZSU-23-4) were refused once by Wikipedia's rate limit and
not asked for again.

## Trial bake (after merging `origin/main` at 423d19b, Kingswear's track plan; first done on 40aa643 with the same result)

`npm run build`, `npm run bake:collision` (exit 0), `npm run bake:diff` (exit 0), `npm run build`:

| Grid | Cells changed |
| --- | --- |
| town, north, college, kingswear, castle (0.5 m) | 0 |
| harbour, range, hill, creek (2 m) | 0 |

| List in `collision.json` | Change |
| --- | --- |
| `cars` | 306 → 308 things (the hill's two lorries; `bake:diff` reports 7 of 308 things differ) |
| `battery` | new: 386 things, 25 shapes |

Not committed: `public/geo/` was put back with `git checkout -- public/geo` after the runs.

## Cost

Triangles a site (`tests/gull/battery.test.ts` caps them):

| | high near | high fine | far (beyond 520 m) | low near | low fine |
| --- | --- | --- | --- | --- | --- |
| S-75 | 8,064 | 7,594 | 824 | 7,424 | 6,808 |
| S-125 | 6,372 | 3,732 | 368 | 5,316 | 3,372 |

`tools/budget.cjs`, every view, after (the batteries' own share, all passes): the most is `m1_opening` on balanced,
26.6k triangles in 5 calls out of 11.99M (0.2 per cent); `x2_garrison_sandquay` 23.7k; `s11_trots_midriver` 16.5k;
everywhere else the far shape (368 or 824) or nothing. Performance: at most 9.5k (`x2`). Load to the title screen
(`tools/measure-load.cjs`, 3 runs, median): 30.5 s, while the machine was loaded (load average 9 on 4 cores); the
batteries load nothing and build in the scene's own build.

## How it was verified

- `npm run typecheck`: exit 0. `npm run lint`: exit 0 (after the probe tests were removed).
- `npm run build`: exit 0, before and after the trial bake.
- `tests/gull/battery.test.ts`: 7/7. It holds the plan's figures; every piece on the ground and none in the air, in a
  building or under a tree; each missile's chain continuous; the list as the bake writes it; 10 m from the files'
  ground, the survey's stations, the helicopters' stations (60 m), the garrison's posts, the checkpoints, the
  lookouts and the band, 150 m from the jets' line, out of the tank's reach on every round, and off every walker's
  route on both presets; nobody inside the wire and the crew inside on the ground; the boards present; the triangle
  caps; and the pilot flies a gull to land on a missile of the hill's launcher 4 and the park's launcher 2.
- `npm test` before the bake: 1694 passed, 2 failed: `solids.test.ts` "parked cars as the bake has them" (expected
  until the bake: the cars list changed) and `keptcolour.test.ts` File 5 (a 60 s timeout, the machine shared with my
  picture run).
- `npm test` on the trial bake: 1689 passed, 9 failed, every one a timeout (`firststarts1`, `firststarts2`, `keptcolour`
  ×2, `monuments`, `peopleTown`, `tankPatrol` ×3) while my budget run had a browser going beside it; `solids` passed.
  Re-run alone: 34 of 36 passed; `keptcolour` File 5 and `tankPatrol` free flight timed out again under other agents'
  load (89 s and 336 s against 60 s and 300 s). On the same machine back to back, `keptcolour` File 5 takes 44 to 52 s
  on `origin/main` and 44 to 45 s on this branch: the timeouts are the machine, not the batteries. After merging the
  smooth traffic (dcc35af), with the trial bake: `battery`, `townsfolk`, `people`, `peopleTown`, `tankPatrol`,
  `motors`, `solids`, `streams`, `monuments`, `folkBand`, `lookouts`, `permits` and the `free` tests, 111/111.
  After merging the track plan (423d19b) and baking again: `battery`, `solids`, `motors` 36/36.
- `npm run e2e -- --only budget` on the final tree with the trial bake: 32 of 32 (balanced `m1_opening` 11.41M
  triangles under 11.65M, 1675 calls under 1750; `m6_opening` 13.65M under 13.90M). `jets`, `helicopters`, `camera`, `photographs`, `cruiser`, `motors` and every
  file's scripted flights passed on the bake. No file's ground is within 300 m of either site (the nearest, File 3's
  Boat Float and File 2's station, are about 420 m from the park).
- Tests changed for the crew: `motors.test.ts` (13 garrison cars parked), and the standing-people index in
  `folkBand.test.ts`, `lookouts.test.ts` and `permits.test.ts` (the crew come last).
- Pictures: both presets, 60 m up, the nearest road at 1.8 m, a gull's height and from far; looked at each. From them I
  darkened the turf of the revetments (it read lime) and the wire's posts (they read white).

Neither site is within 30 m of Kingswear's railway or looks along it (both are on the Dartmouth side, the hill 1.3 km
from the river), so the track plan needed no other check.

## Handoffs (files outside the new ones, each named by the brief)

None is marked `// handoff:` in the code, since the brief named each place; they are listed here:
- `src/render/dart.ts` (vendored, marked `// Gull Britannia: (battery)`): builds and updates the group;
  `insideBatteryWire` in `walkKeepOut`.
- `src/gull/view/heightCapture.ts`: `battery` in `SKIP`; `batteryList` pushed in `sceneryLists`.
- `src/render/population.ts`: the crew, after the checkpoints.
- `src/render/period/street.ts`: two `GARRISON_MOTORS` on the hill.
- `src/render/dressing/plan.ts`, `texts.ts`: the boards and their Russian.
- `src/gull/game/free.ts`: Mother's two lines.
- `CLAUDE.md`: one bullet, before "The guarded places".

## What is still wrong

- The revetments are smooth prisms; real ones are rougher and grassed unevenly.
- The S-75's ring is a seventh tight, and the park's site is small against the record.
- At the far LOD the site is boxes and the revetments' rings only.
- File 6's dusk was not pictured: neither site is in File 6's view (the hill is 1.7 km west of the castle).

## What the owner must decide

1. **The places**: the hill field at (-1215, -350) for the S-75 and Coronation Park for the S-125. The park is public
   ground by the river, and a battery there says the occupation took the town's lawn; if the owner would rather keep
   the park, the S-125 could go to a hill above Kingswear when kingswear6's track plan is on `main`.
2. The S-75's ring drawn at 52 m against the record's 60 to 100.
3. The S-125's two rails (the four-rail launcher is later, by the article's dates).
4. Whether the launchers should follow the jets as they pass (left unbuilt: the tank already lays its gun on the
   gull, and one such joke is enough).

## The lead's pass (15 December)

- Baked on `lead/battery` (main 423d19b): no cell of any grid changed; `cars` 306 to 308 with none gone (the two
  lorries at (-1193, -358) and (-1241, -342)); `battery` new, 386 things, 25 shapes.
- The lead's own pictures on both presets: each site from its road at 1.8 m, from its gate, from a gull's height and
  from the air, and from inside the wire.
- Changed from them: the way in stopped 4 m outside the wire, in the grass. It now runs from the road (the hill, 13 m
  beyond the wire) or the park's path (13.5 m) through the gate to the ring (`BatterySite.way`; drawing only, no bake).

