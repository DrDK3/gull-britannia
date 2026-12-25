# Houses: the town's fronts and roofs

Agent `houses`, branch `agent/houses`, from `lead/b10` at 1998b39. For O-103. No vertex moved, nothing to bake.

## Where each item stands

| Item | State |
| --- | --- |
| 1. Depth in the wall | Built and seen. Shop goods are still flat behind their glass (no parallax). |
| 2. Roofs | Built and seen. |
| 3. No blank wall, weathered walls | Built. Seen in the wide views and one lifted ground-floor window; no picture was taken of each kind (larder light, landing window, soil stack, peak light, blocked window). |
| 4. Small real things near the gull | **Not built.** Gutters, pipes and hoods are paint in the wall's shader and have no outline. D308. |
| 5. The far town | Looked at, nothing new built. D54 stands. |

## How it is worked

- `src/render/fabric/depth.ts`: how far sashes, doors, sills, hoods and eaves stand in or out. The shader draws each where the
  look meets its plane, and takes only the sun's direct light off what is in shade. Balanced and Ultra have smooth glass that
  mirrors the sky; Smooth keeps the painted sky and has the shadows without the shift.
- `roofs.ts`: slate in courses (diminishing on old roofs), cement-washed slate, sheet on about half the sheds, clay tile where it
  was; verges, hips, mortar, lead at gable stacks, moss by aspect.
- `wallPlan.ts`: by rule, for walls that are not a shop's, a landmark's or at the tide. On the real town, of 22,942 walls: 10,387
  have their ground-floor sills lifted clear of the ground, 4,128 a stairs' column, 5,432 a larder light, 3,348 a soil stack,
  16,442 rain pipes, 2,062 a light in the gable's peak. A wall with another building within a metre gets no new opening.
- One long back wall a house has a door where the ground lets it.
- `src/render/dart.ts` sets the attributes only. Its comments carry `// Gull Britannia: (houses)`. No `// handoff:`.
- Not there: valleys (the builder makes none), moss under trees, lead at a hipped roof's stack.

## What it costs

The new material against the old one, frame about, on the same built town (software renderer, other agents at work on the
machine, so single figures wander by several per cent):

| Eye | Smooth | Balanced |
| --- | --- | --- |
| Foss Street | ×1.00 | ×1.05 |
| Foss Street, 25 m up | ×1.05 | |
| Clarence Street, 25 m up | ×1.03 | |
| The roofs, 60 m | ×0.93 | |
| The roofs, 32 m | ×1.09 | ×0.99 |
| From the river | ×0.95 | |
| 300 m up | ×0.98 | ×1.01 |
| Mean | ×1.005 (10 frames an eye) | ×1.018 (20 frames an eye) |

The roofs at 32 m on Smooth are over the brief's 5 per cent; the mean is inside it. Triangles: the geometry is the same by hash.
No texture file was added.

Shimmer (the eye moved 0.1 m, share of pixels that change by more than 24): Foss Street 13.3 to 13.7 per cent, the roofs 4.6 to
5.1, 300 m up 1.29 to 1.25. So slightly worse near to, not "no shimmer".

Mean brightness of nine views: from 1.7 per cent darker (Foss Street) to 0.7 per cent brighter.


**Not measured:** the load time, before or after, and `tools/budget.cjs`'s own table: both waited for the browser until the job ran
out of time. The `budget` suite passed on CI with no cap raised. The walls' plan reads the ground along each wall once
more as the town is built, so the load is worth a measurement.

## Checks

- CI on 1e52240 (merged with `lead/b10` at 1e3683c): success, every browser suite and all unit tests.
- `npm run typecheck`, ESLint on what was touched, `npm run build`: exit 0.
- `tests/fabric/`, all 17 files, each alone: passed, before the last shader edit; `facadeAudit`, `housesSame`, `roofs` and
  `wallPlan` again after it.
- `tests/gull/finish`, `listed`, `shadowCull`, `signsFit`: passed after it.
- The facade audit's figures are the same before and after. It counts the builder's bays and does not know the plan's new
  openings; `wallPlan.test.ts` holds the rule for those, not every opening on the real town.
- `housesSame.test.ts` caught one fault of mine: the plan's extra ground readings had moved two triangles (`planKnown`).

## Pictures

`docs/screenshots/houses/`: `sheet_before.jpg` and `sheet_after.jpg` (Balanced, eighteen eyes, two suns and one at night), pairs near
to, and pairs on Smooth and Ultra. The befores on Smooth and Ultra are the old material on the new build, so they have its
new back doors; the Balanced ones are the build of 1998b39.

Looking at them mended: moss that read as camouflage, a black slab under each door hood, algae too green, single slates
speckled, and rows of orange glints on slate in the evening sun.

## What still reads as a model

- The shops' goods are bright flat tiles behind the glass.
- A big plain gable (Southtown) is still mostly one colour, with the breast as two faint stripes.
- The Pannier Market's roof is a landmark's and has none of this.
- A dotted seam crosses a rubble wall and window in Clarence Street. It is in the before picture too. Not looked into.

Everything about shares and colours of roofs is an estimate (`docs/1967/fabric.md`); no source was read for it.

Decisions: D305 to D309 in `reports/backlog.md`.
