# The small things the third review left (agent `oddments`, 1 January 2027)

Branch `agent/oddments` from `lead/b10`. Drawing only: nothing under `src/gull/game/` or `public/geo/` is changed, no plan is re-dealt, and nothing was baked. Pictures in `docs/screenshots/oddments/`: `before.jpg` (22 frames on Balanced, Smooth and Ultra, taken before anything was touched), `pairs_balanced.jpg` (before, after), `after_all.jpg` (after, on the three presets).

## Each item

| | Item | |
| --- | --- | --- |
| 1 | Item 16, the Old Battery's gun | **Done.** Its barrel is a picture of blacked iron (gleam on the shoulders, rings rubbed bright, rust from underneath, the founders' marks), its cheeks riveted and chipped plate, a rope breeching with its tail left over, a folded canvas. It was nearly black because its skin lay inside the box that stands for it in the room's light (`boxesOf(gun)`). The inside is under its cap of 6,000 triangles: faces nobody can see pay for the new ones (`withoutHidden`) |
| | the buses' flanks | **Done.** DEVON in letters, a polished rail that stops at the wheels, panel joints, road dirt from the wheels. The dirt is faint at 10 m |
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

COST

## For CLAUDE.md

- **Small rules of the drawing that are easy to break.** A chance in a shader is never worked from an interpolated value as it comes: round it first (`kh1`, `src/render/landmarks67/surfaces.ts`), or a constant over a face gives a speckle. Two pictures on one sheet must not overlap: the later painted wins, and nothing warns (`tests/gull/oddments.test.ts` holds the battery's and S-197's sheets). A house is slated by its number in `SLATED_BLOCKS`, and a gable that stands over a neighbour's slopes is lead by `LEADED_GABLES` (`src/render/layout67/plan.ts`): colour only, no bake. A face of the platform's paving takes `UNDER_ROOF` on its surface number, and on Smooth asks the roofs' plan for its shade (`setRoofPlan`, `roofShade`, `src/render/landmarks.ts`): the function is in TypeScript and in the shader, and the two must stay the same. `softHeads` (`src/render/sunlight.ts`) never lets more light into a shadow than its deep reading allows (`SOFT_DEEP`): without it a thin line of sun runs along the foot of every tall wall. The sky's half level of noise is on the last line whichever pass draws it: the dome on Smooth and Balanced, the output pass on Ultra (`src/render/post.ts`).
