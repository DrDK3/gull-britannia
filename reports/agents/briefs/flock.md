# Brief: the other gulls, and what the wings' sitting left (agent `flock`, O-118)

Branch `agent/flock`, from `lead/b10`. Port 4615 (and 4616 for the build you compare with). Decisions D721 to D726. Drawing only.

## Why

The sitting before you (`reports/agents/plumage.md`, read it first; its paragraph is in `CLAUDE.md`: "The player's gull has her pattern by the pixels it has") took the hard white dashes off the player's gull: her flight feathers' pattern is laid on in the shader (`WING_PATTERN`, `plEdge`, `plMark`, `src/gull/view/plumage.ts`) and fades before it is finer than a pixel. It left, in its own words: the flock keeps the pattern cut by triangles and dashes when near (D712); her far figure at File 6's end (49 pixels across) still shows specks; a wing seen edge on, one or two pixels deep, still counts specks; the dark line where the long coverts meet the secondaries is a pixel wide from behind; and her tail, her feet and her shadow on a roof were not begun. On 1 January 2027 the owner kept her darker back (D709: "Keep darker back") and their standing word is "push and continue with backlog".

## Steps, in this order

1. **Look and measure, before a line is changed.** The other gulls (`src/gull/view/fauna/flockPlumage.ts`, `missionView.ts`, `gullRig.ts` with `hero` false) near the player at noon, evening and File 6's dusk, at play size, on all three presets: the flock about a perch, a thief coming in, gulls on the water and on a roof. Her own far figure at File 6's end and a wing edge on. Use and extend `tools/plumage/see.cjs` and `poses.json`; commit the sheet and the figures first.
2. **The flock's wings by the same rule.** No dash on another gull within 40 m at evening or dusk. The flock keeps its own paler grey (`PAL.mantle`): the player's gull must stay the one told apart at a glance. Mind the cost: there can be dozens of them; say what the flock costs in a frame before and after.
3. **Her far figure and the edge-on wing.** Specks on a wing one or two pixels deep, and at 49 pixels across.
4. **The coverts' dark line from behind.**
5. **Her tail, her feet, her shadow on a roof**, only where a frame shows a fault; say what you saw.

## Rules

- No outline, halo or glow on any gull. Nothing under `src/gull/game/`. Nothing solid: the lead's trial bake must change no cell and no list.
- Her back stays `PAL.mantleHers` as built; the lens is not yours.
- `tests/gull/plumage.test.ts` holds the rule for her: add the flock's to it.
- Each step looked at on Smooth, Balanced and Ultra, in motion (a strip through a wingbeat), and with the interface on in one file, before the next is begun.

## Report (`reports/agents/flock.md`)

Each step done or left and why; dashes and roughness before and after by place and preset; what a frame costs on Smooth and Balanced against the build you began from, with the flock large in view; pictures in `docs/screenshots/flock/`; decisions; a paragraph for `CLAUDE.md`; refused commands, if any.
