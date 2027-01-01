# Brief: the gull's wings, and her back over roofs (agent `plumage`)

Branch `agent/plumage`, port 4605 (a build to compare with on 4606), decisions D709 to D714.

## Why

The owner's standing direction for the picture (26 December 2026, in their own words): "From here on out, I need you to Achieve the highest possible graphical fidelity within the capabilities of available free development technologies and practical target hardware. The graphical ambition should be comparable to a modern, premium independent game. Prioritise photorealistic and cinematic presentation. Do not default to cartoon graphics or generic low-poly scenery simply because they are easier to generate."

Of the gull, earlier and still binding (16 December): "Please improve graphic fidelity for Scrumpy while maintaining character and appeal and playability for the player - the thick black outline is distracting". So: no outline, no halo, no glow round her. And from user testing (29 December): "From above the town can read as an even grey mass, and the white gull can be lost against pale things. Fix both without losing truth."

The picture's third review (`reports/agents/proof3.md`) has two items on her, and they are your work:

- Item 5: "Hard edges on the gull's wings. 18, x2, 14, File 6's stops: every chase view at dusk." Its remedy: "the pale tips of the secondaries drawn as one soft band beyond 1.5 m from the lens (`plumage.ts`: fade by pixel footprint), full feathers only on her close-ups."
- Item 2(b): "The player's bird lost … d06 on all (three metres of bird over a grey-white town), d04 (thin)." Its remedy: "her back a clear blue-grey and her underwing shade held against the haze within 15 m of the lens, or the chase lens a touch longer below 60 m".

On 1 January 2027 the owner chose this sitting, in their words: "Start gull's wings".

## What is there (checked by the lead)

- She is drawn by `src/gull/view/gullModel.ts`, `gullRig.ts`, `plumage.ts`, `skin.ts`, `palette.ts`; the close camera is `nearLens.ts` and `chaseCam.ts`. Sittings before you: `reports/agents/portrait.md` (feathers, light through the wing, the eye) and `reports/agents/nearlens.md`; `reports/agents/cove.md` measured her against eight grounds (decision D650 in `reports/backlog.md`: "A herring gull from above is a grey bird with black ends, so the truthful mend and the readable one are the same"). Read what each measured and left before you start, and use `cove`'s eight places again so your figures can be set beside its.
- The guide's paragraphs that bind you: two styles of flight and one bird; shaders that fail silently; a pixel that is not a number; matt surfaces.

## What to do, in this order

1. **Look and measure first.** The review's frames (14, 18, x2, d04, d05, d06, File 6's stops) and the chase camera in play at noon, evening and File 6's dusk, on Balanced, Smooth and Ultra, at the sizes a player has her (she is often 40 to 120 pixels across). Her contrast against what is behind her at `cove`'s eight places and over pale roofs from above. Commit the sheet, the figures and a ranked list before a line is changed.
2. **The wings' hard edges:** the secondaries' pale tips, the primaries' mirrors and any feather edge that turns into dashes or crawls when she is small. Soft by how many pixels a feather has, whole on her close-ups. Look at it in motion, through a wingbeat and a bank, not only in stills.
3. **Her back over roofs:** a herring gull's own blue-grey mantle and black ends, true to the bird (`docs/flight/herring-gull.md` and the research `portrait` used), read at once from the chase camera over slate, render, cloud and the far town. Then, only if the colours alone do not do it, the lens (the review's second remedy): say what it costs the player's sense of speed and height before you change it, and change no flight figure.
4. **Dusk and night:** she must read in File 6 from its first stop to its last without looking lit from nowhere.
5. **What else is stiff or wrong on her at play size**, if there is time: the tail's edge, the feet in flight, the shadow under her on a roof.

## What must hold

- **No outline, halo or glow**, and nothing that is not a herring gull. The truth of the bird is the remedy.
- **Play is untouched:** nothing under `src/gull/game/` changes; her size, her rig's poses that the game reads, the camera's collision and the landing assist are as they are. If you touch the lens, `tests/gull/camera.test.ts` and the close camera's tests pass unedited and the owner's rule from 29 December holds ("No snapping or jitter. Honour reduced motion").
- **What it costs:** nothing measurable. A frame over the review's twenty no dearer on Smooth or Balanced, builds turn about.
- **Three presets, and every file's own light:** picture her in Files 1, 3, 5 (mist), 6 (dusk), 7 (the lane beside the cruiser, just repainted) and 9, with the interface on.
- Drawing only: the lead's trial bake after you must change no cell and no list.
- Free tools only; no new dependency.

## Decisions that are yours (record each as open, built as you recommend)

D709: how grey her back is; D710: whether the lens changes; D711 to D714: yours.

## Tests and done when

- Unit tests for the rules you draw by (the fade by a feather's size on screen; her colours within the bird's range).
- Her contrast at `cove`'s eight places and over roofs, before and after, as a table.
- Pairs before and after on Balanced, after on Smooth and Ultra, at play size and enlarged, in `docs/screenshots/plumage/`; a strip through a wingbeat before and after.
- The cost table; type check, lint, the gull's view tests, the build, and your branch's CI run green.

## Hand back

`reports/agents/plumage.md`: each step done or left and why; the decisions; the figures; what you would do next; a paragraph for `CLAUDE.md`; every `// handoff:` mark; any command that was refused.
