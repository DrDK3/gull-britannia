# The small things the third review left (agent `oddments`, 1 January 2027)

Branch `agent/oddments` from `lead/b10`. Drawing only: nothing under `src/gull/game/` or `public/geo/` is changed, no plan is re-dealt, and nothing was baked. Pictures in `docs/screenshots/oddments/`: `before.jpg` (22 frames on Balanced, Smooth and Ultra, taken before anything was touched), `pairs_balanced.jpg` (before, after), `after_all.jpg` (after, on Balanced, Smooth, Ultra), `canopy_smooth.jpg` (item 18, before and after).

## Each item

| | Item | |
| --- | --- | --- |
| 1 | Item 16, the Old Battery's gun | **Done.** Its barrel is a picture of blacked iron (gleam on the shoulders, rings rubbed bright, rust from underneath, the founders' marks), its cheeks riveted and chipped plate, a rope breeching with its tail left over, a folded canvas. It was nearly black because its skin lay inside the box that stands for it in the room's light (`boxesOf(gun)`). The inside is under its cap of 6,000 triangles: faces nobody can see pay for the new ones (`withoutHidden`) |
| | the buses' flanks | **Done.** DEVON in letters, a black rail that stops at the wheels, panel joints, road dirt from the wheels. The dirt is faint at 10 m |
| | S-197's lockers | **Done.** Doors with a panel, slots, hinges, dents, a name crossed out, a number each from 1 to 12; levers, three padlocks, a kit bag, a rope's end, a blanket, a pair of boots. Nothing stands where a gull or a man goes; File 4's rules are untouched |
| 2 | The cruiser at 900 m | **Looked for, and left.** There is no jump: the middle of her hull is within 3 levels of 255 between the two models by day, and the same in the evening, on all three presets. Her funnels are about 10 levels brighter far off in a low sun |
| 3 | Item 13, File 1's first frame | **Done.** The orange roof (3118) is slate by its number (`SLATED_BLOCKS`), and the pink verges and white blocks were the painted gable of 3114 behind it, standing over the slopes: it is lead now (`LEADED_GABLES`). The pontoon's black roof is weathered sheet and the red ridge tiles are sooted. No number, height or outline changed |
| 4 | Item 21, light in the fort's shade | **Done, and it was not a gap.** The lines come from the soft shadow's own arithmetic: about 2.5 m in front of any tall wall it read the wall's foot as far from its shadow and let light in. `softHeads` (`src/render/sunlight.ts`) now takes the darker of its two readings there. So no caster was added to the fort, and the same lines are gone from other walls |
| 5 | Item 14, parapets and stains | **Done.** The merlons of the File 6 roof are cement in the coping's own skin; a coping's stains lie by length, one joint in three weeping |
| 6 | Item 17, bands in the sky | **Done on Ultra**, whose last pass had no noise (`src/render/post.ts`). Smooth and Balanced already had it on the sky's last line |
| 7 | Item 18, the canopy on Smooth | **Done.** The platform's paving, and it alone, asks whether the roof's plan stands between it and the sun (`ROOF_SHADE_GLSL`, `src/render/landmarks.ts`), only where there are no cascades. It agrees with the roof as built in 93 places of a hundred; the rest are at the valance's edge |
| 8 | Item 20's small ones | **Done:** the station's valance (boards with pointed feet, one in forty gone), the parquet and the tread plate at life's size, the leaded oriel's specks (a chance worked from a number that is interpolated: it differs in its last place from pixel to pixel). The door's step and the two butchers are left, as the brief says |

## Decisions, each open and built as recommended

- **D715** The cruiser's far model keeps plain paint (closes the question in D701).
- **D716** The fort's light is mended in the soft shadow, for the whole town, not by a caster at the fort.
- **D717** The house before the nest is slate, with a lead verge. An old, brown tile was the other choice.
- **D718** The merlons of the File 6 roof are cement, not painted render.
- **D719** The buses have a fleet name and no company: DEVON.
- **D720** The canopy's shade on Smooth comes from the roof's plan and has a sharp edge. People and seats beyond 12 m still take no shade there.

## Cost

The review's twenty frames, 960×540, software renderer, the two builds turn about, 4 readings of each a sitting, two sittings a preset. Milliseconds are medians.

| Preset | Sitting | Before | Now | Middle ratio | Others' share of the machine |
| --- | --- | --- | --- | --- | --- |
| Smooth | 1 | 1092 | 1088 | 1.007 | 31% |
| | 2 (8 readings together) | 1183 | 1145 | 1.005 | 4% |
| Balanced | 1 | 1683 | 1645 | 0.994 | 28% |
| | 2 (8 readings together) | 1657 | 1673 | 1.007 | 0% |

Nothing measurable. Single frames swing by up to 30 per cent either way and did not repeat: on Balanced the last four read dearer in the first sitting and level over both. **The steps were not timed one by one, and Ultra was not timed.** These readings are of the build before the buses' letters were raised (28 triangles a bus at most).

At the title on Smooth: 54 programs before and after (cap 56); 7,542,901 vertices to 7,546,126 (cap 7,730,000); 1,726 things. Load to the title, median of three: 26.0 s before, 21.0 s now; the machine was busier for the first (my own unit tests), so read it only as no slower.

## Verified

- Looked at on all three presets, every frame. On Ultra: near, the lockers, the gun and the oriel (c2, a2, j4); a hazy evening, File 4's roof and the cruiser (g2, d4); at night, File 6's opening (g1). No black speck, no unlit mesh, no shader warning in a log.
- The noise on Ultra is held by a test of the shader's text (`tests/gull/finish.test.ts`). The pictures are JPEG, which draws steps of its own, so they cannot prove it.
- New: `tests/gull/oddments.test.ts` (6 tests) and one test in `finish`. `LEADED_GABLES` and the slate are held by File 1's frame there.
- Run one at a time here, all passing, none edited but `finish`: the files of File 4 and File 6 (`m4`, `m4pilot`, `m6`, `m6pilot`, `m6end`), `bayards`, `cruiser`, `cruiserWear`, `station67`, `trainShed`, `passages`, `interiors`, `listed`, `facadeAudit`, `housesSame`, `roofs`, `signsFit`, `craft`, `carGlass`, `moverShapes` and others.
- CI found two faults in the first full run and both are mended: a type missing in the new test, and `signsFit`, which knows a fleet name by its thickness, so the letters are raised 6 mm. The next run was green throughout: 8 parts of the unit tests and every browser suite, with `gate` 31 of 31 and `budget` 51 of 51, no cap touched.
- The lead's trial bake was not run here (not mine to run). Nothing was meant to change a cell or a list: `moverShapes` and `housesSame` pass.

## Left

- The bus's road dirt could be stronger near to. People and seats on the platform take no shade beyond 12 m on Smooth. The door's step and the two butchers, as the brief says.
- No `// handoff:` was added. No command was refused.

## For CLAUDE.md

- **Small rules of the drawing that are easy to break.** A chance in a shader is never worked from an interpolated value as it comes: round it first (`kh1`, `src/render/landmarks67/surfaces.ts`), or a constant over a face gives a speckle. Two pictures on one sheet must not overlap: the later painted wins, and nothing warns (`tests/gull/oddments.test.ts` holds the battery's and S-197's sheets). A house is slated by its number in `SLATED_BLOCKS`, and a gable that stands over a neighbour's slopes is lead by `LEADED_GABLES` (`src/render/layout67/plan.ts`): colour only, no bake. A face of the platform's paving takes `UNDER_ROOF` on its surface number, and on Smooth asks the roofs' plan for its shade (`setRoofPlan`, `roofShade`, `src/render/landmarks.ts`): the function is in TypeScript and in the shader, and the two must stay the same. `softHeads` (`src/render/sunlight.ts`) never lets more light into a shadow than its deep reading allows (`SOFT_DEEP`): without it a thin line of sun runs along the foot of every tall wall. The sky's half level of noise is on the last line whichever pass draws it: the dome on Smooth and Balanced, the output pass on Ultra (`src/render/post.ts`).
