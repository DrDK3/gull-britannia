# Brief: the open ground near to (agent `groundwork`)

Branch `agent/groundwork`, port 4600 (a build to compare with on 4601), decisions D705 to D710.

## Why

The owner's standing direction for the picture (26 December 2026, in their own words): "From here on out, I need you to Achieve the highest possible graphical fidelity within the capabilities of available free development technologies and practical target hardware. The graphical ambition should be comparable to a modern, premium independent game. Prioritise photorealistic and cinematic presentation. Do not default to cartoon graphics or generic low-poly scenery simply because they are easier to generate."

The picture's third review (`reports/agents/proof3.md`, item 3, with items 15 and 19) ranked large plain ground near to third of what still says "computer picture": "a third to a half of every street picture" (its frames 03, 13, 05, d08, d16, and x3 by night). Its remedy, which is your order of work: "(a) tar with its real history, long seams and squares of trench, tar bands, drain falls, tyre polish on the ways in; (b) grass that ends ragged and worn, with a mown and a trodden tone (the polygons in 13 are the mask's own straight edges); (c) setts with rounded shoulders and joints filled with grit, not black; (d) by night, the ground's wet sheen under lamps back in x3. In the ground's shader, which is already a third of a frame (section 7): it must give back what it takes." On 31 December the owner chose this sitting, in their words: "Start open ground".

## What is there (checked by the lead)

- The ground's shader and its made layers: `src/render/ground67/` (`detail.ts`, `paint.ts`, `areas.ts`, `shelves.ts`, `grain.ts`, `pack.ts`, `mask.ts`, `uniforms.ts`) over `src/render/green/` (`ground.ts`, `lawns.ts`, `greenMask.ts`, `tufts.ts`). Earlier sittings on it: `reports/agents/paving.md` (six made layers, contact darkness), `swatch.md` (photographed CC0 grounds), `limewash.md` (lawns, the shore, a door's foot). Read their "left" lists before you start.
- The review's section 7 says where a frame's time goes and what the ground's program costs. Read it: you start from a program that is already dear.
- The guide's paragraphs that bind you: matt surfaces (`installFinish`), shaders that fail silently, "the river's program has no `discard`" (the same reasoning applies to the ground's), a pixel that is not a number, flower beds lie on grass, the satellite picture is today's and the plans read it (a repaint for looks goes in the picture as drawn, never where a plan reads it, or trees move and it is a bake).

## What to do, in this order

1. **Look and measure first.** The review's frames on three presets, and your own from the chase camera at a walking gull's height on the Embankment, in Royal Avenue Gardens, on Bayard's Cove's setts and in File 6's streets at dusk. What the ground's program costs now, by parts (`PARTS=` on `tools/proof/times.cjs`). Commit the sheet, the figures and a ranked list before a line is changed.
2. **Give back first.** Find what the ground's program can stop doing where it cannot be seen (far off, under water, on Smooth), so that the rest of your work is paid for. Timed, turn about.
3. **Tar** as the review says: seams, trench patches, bands, falls to drains, polish where wheels turn.
4. **Grass:** edges that end ragged and worn, a mown tone and a trodden one, no straight edge of the mask showing in the parks.
5. **Setts:** rounded shoulders, grit in the joints.
6. **By night:** the wet sheen under lamps, and ground between lamps that is dark but not black (File 6 plays under late dusk by the owner's choice: do not lighten the file, only stop the ground being a void).
7. **The mud** at low water (the review's item 15), if there is time.

## What must hold

- **Drawing only.** No height, kerb, bed, path or plan moves; nothing a plan reads is repainted. The lead's trial bake after you must change no cell and no list.
- **What it costs.** Over the review's twenty frames a frame costs no more than it does now on Smooth and on Balanced, builds taken turn about, and no single street frame more than 3 per cent more. The `budget` and `gate` suites' caps are not raised without the lead. Load to the title no slower; no new program if you can help it (the count is 54 of 56 the tools allow).
- **Three presets, noon, evening, dusk and wet.** Smooth has no mirror and one shadow map: it must gain too.
- **The gull and the markers read as before** on every ground you change: picture the chase camera with the interface on. A drop's ring, a food item and a splat on the ground are as easy to see as now.
- **O-94 binds the water's edge:** nothing shimmers. Look at your ground in motion (`tools/proof/motion.cjs`), not only in stills.
- Free tools only; an outside texture is CC0 with its line in `SOURCES.md`; no new dependency.

## Decisions that are yours (record each as open, built as you recommend)

D705 to D710: how patched the town's tar is for 1967; how worn the parks are; whether Smooth takes all of it; and whatever else you meet.

## Tests and done when

- A unit test for each rule you draw by that can be held without a browser (the same patch at the same place; nothing drawn where a plan reads).
- Pairs before and after on Balanced, after on Smooth and Ultra, by day, dusk and wet, and the chase views with the interface on, in `docs/screenshots/groundwork/`.
- The cost table, turn about, with how busy the machine was; load to the title before and after.
- Type check, lint, the ground's and the green's tests, the build, and your branch's CI run green.

## Hand back

`reports/agents/groundwork.md`: each step done or left and why; the decisions; the cost; what you would do next; a paragraph for `CLAUDE.md`; every `// handoff:` mark; any command that was refused.
