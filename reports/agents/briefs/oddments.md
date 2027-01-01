# Brief: the small things the third review left (agent `oddments`)

Branch `agent/oddments`, port 4610 (a build to compare with on 4611), decisions D715 to D720.

## Why

The owner's standing direction for the picture (26 December 2026, in their own words): "From here on out, I need you to Achieve the highest possible graphical fidelity within the capabilities of available free development technologies and practical target hardware. The graphical ambition should be comparable to a modern, premium independent game. Prioritise photorealistic and cinematic presentation. Do not default to cartoon graphics or generic low-poly scenery simply because they are easier to generate." On 1 January 2027 the owner said: "continue with backlog".

The picture's third review (`reports/agents/proof3.md`) ranked 21 things. Its large ones are live or in hand (the sky, the river, the searchlight, the cruiser's side by `strakes`, the open ground by `groundwork`, the gull by `plumage`, who is at work now). These small ones are nobody's, and each "fills a third of one picture". They are yours, in this order; the words in quotes are the review's.

1. **Item 16, what `strakes` left:** "the gun, the bus's flanks, the lockers: blank things that fill a third of one picture each (e06, d13, e01). Paint, dirt, a canvas and a rope's end." The Old Battery's gun (File 6 and the passages), the moving and parked buses' flanks (`src/render/period/vehicles.ts`), S-197's lockers (`src/gull/view/m4props.ts`: File 4's sound rules, routes and sight lines are not touched).
2. **The cruiser at 900 m** (`strakes`' D701): her far model is plain and her near one is now worn; look for a jump of tone where they swap (`CRUISER_FAR_M`, `src/render/afloat/cruiser1967.ts`) and mend it in the far model's colours if there is one.
3. **Item 13, File 1's first frame:** "the orange tile, the pink verges and white blocks in the first quarter of the first screen. Remedy: give that one house slate or an old tile's colour, and its verge lead" (`fabric/roofs.ts`, by its number; no building is renumbered and no height moves).
4. **Item 21, light through the fort's wall:** "two or three thin lines of sun run along the foot of the wall inside its shade. The wall's stretches meet with a gap the finer shadow maps see through. Remedy: close the wall's top or foot for the shadow map, or a caster a hand wider" (`src/render/bayards.ts`). Nothing solid may change: a caster that is not drawn and not baked, or it is a bake and the lead's.
5. **Item 14:** "White parapet ends in x2 and File 4's stains in 18. Remedy: the ends in the coping's own skin; the stain's place by length, not one a length."
6. **Item 17:** "Bands in a plain sky (20): steps of one level in 255. Remedy: half a level of noise on the sky's last line."
7. **Item 18:** "The canopy on Smooth beyond 12 m (n08). Remedy: the platform's paving asks whether the roof's plan stands between it and the sun; one test on the paving's pixels only."
8. **Item 20's small ones that are drawing only:** the station valance (12), parquet and tread plate "twice life's size" (e05, e01), the leaded oriel's specks (d15). Leave the door's step (solid) and the two butchers (a plan).

## What must hold

- **Look first:** each thing pictured on Balanced, Smooth and Ultra before it is touched, committed as one sheet.
- **Drawing only.** Nothing solid moves; nothing under `src/gull/game/` changes; no plan is re-dealt. The lead's trial bake after you must change no cell and no list. If a mend cannot be done without a bake, leave it and say so.
- **Keep out of the gull's files** (`src/gull/view/gullModel.ts`, `gullRig.ts`, `plumage.ts`, `skin.ts`, `palette.ts`, `chaseCam.ts`, `nearLens.ts`): agent `plumage` is in them now.
- **Cost:** nothing measurable; a frame over the review's twenty no dearer on Smooth or Balanced, builds turn about; no new program if you can help it.
- **Play:** every file these things stand in plays as before; the tests of Files 4 and 6, the fort's, the cruiser's and the station's pass unedited.
- The guide's paragraphs on shaders that fail silently, matt surfaces, no `discard` in a large program and a pixel that is not a number bind you.
- Free tools only; no new dependency.

## Decisions that are yours

D715 to D720, each recorded as open and built as you recommend.

## Done when

Pairs before and after on Balanced and after on Smooth and Ultra for each thing, in `docs/screenshots/oddments/`; a unit test where a rule can be held without a browser; the cost table; type check, lint, the tests named, the build and your branch's CI run green.

## Hand back

`reports/agents/oddments.md`: each item done or left and why; the decisions; the cost; a paragraph for `CLAUDE.md` if a rule is new; every `// handoff:` mark; any command that was refused.
