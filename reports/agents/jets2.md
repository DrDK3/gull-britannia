# Agent `jets2`: the Air Regiment's jets at the helicopters' fidelity

Branch `agent/jets2`, from `lead/small22`, with `origin/main` merged (f8d3d4c). Brief: `reports/agents/briefs/jets2.md`.
All four items are built. Drawing only: nothing in `src/gull/game/` is touched, and no bake is wanted.

## What changed

| Item | What a player sees |
| --- | --- |
| 1. The skin | Whole and facing outwards everywhere, so one face is drawn (it was both). What one looks into (an intake, a jet pipe, the inside of a canopy's frames) has faces of its own |
| 2. The three aircraft | Each lofted from its own table of figures: the MiG-21's cone, boom, delta and belly tank; the Su-7's cone, spine, spill doors and pair of tanks; the MiG-17's split intake, three fences a wing, high tail and wing tanks. Panel lines, wheel doors, guns with their soot, a browned engine end, a pipe one can look into, framed canopies, a pilot in a plain white helmet with no face. Stars on both faces of the wings and the fin, the number on both sides of the nose, all of it paint in the skin |
| 3. The view | A plain shape beyond 180 m; the lights, the lamp, the smoke and the exhaust take their places from the model; a flight is built a piece a frame (it had been all in one); a dull glow deep in the pipe after dark, which **no player sees today** (below) |
| 4. The studio | `jet:mig21`, `jet:su7`, `jet:mig17` (poses `far`, `dusk`), and the sheets `jets` and `jets-far`. Both render with no error (`studio-jets.jpg`, `studio-jets-far.jpg`); the studio's stand-in light shows the metal darker than the game's does |

## Found on the way: nothing shines on balanced

On balanced and up (`scenery: 'high'`) the aircraft were a dull blue-grey, and metal on performance, before this round
too. The cause is not in the jets. three.js 0.186 works out `material.dfg` and `material.multiScatteringCompensation` in
`lights_fragment_begin`; the CSM addon puts its own copy of that chunk in its place, without those lines; and every
mirror of the sky and glint of the sun is multiplied by them. A plain `MeshStandardMaterial` put on the aircraft in the
running game was as dull. So **every standard material set up for the cascades has the fault** (glass, chrome, wet
things); I read that from the shader and have not photographed the rest of the town for it. The jets' skin works the two out
for itself (`CASCADE_SHINE_GLSL`, `jetsView.ts`). I left the rest alone: it would change the look of the whole town on
the preset most people see (D224). A test fails when a new three.js mends its copy, and says so.

## Interfaces

- `src/gull/view/jetModels.ts`: `AIRCRAFT` (the figures), `jetModel(type, number)` (`body`, `glass`), `jetFar(type)`,
  `jetPoints(type)` (lights, lamp, pipe), `JET_FAR_M`, `GLOSS_METAL`. Gone: `jetGeometry`, `navLights`.
- `src/gull/view/jetsView.ts`: `jetMaterial()`, `METAL_ROUGH`, `METAL_SHARE`. `glowPoints` is as it was.
- `tools/jets2/shots.cjs`: the aircraft held still in the running game from 14 eyes; its header says how.

## Triangles and draws

For the number with the most strokes in it; "before" is number 27.

| Type | Before, at any distance | Near: body + glass | Beyond 180 m |
| --- | --- | --- | --- |
| MiG-21 | 1,080 | 6,611 + 209 = 6,820 | 1,242 |
| Su-7 | 1,198 | 6,733 + 212 = 6,945 | 1,356 |
| MiG-17 | 1,274 | 6,708 + 209 = 6,917 | 1,235 |
| Draws in the view | 1 (both faces) | 2 | 1 |

After dark there would be one draw more for all the pipes together. The body is also drawn in each shadow map it falls
in, as before. The plain shapes are over the brief's "about 1,100" by 135 to 256.

**Why 180 m.** Near and plain were drawn in a small rasteriser (no sky's mirror) at the size they have on a 1080-line
screen, from four sides: at 180 m the outlines differ in 1 to 7 per cent of the aircraft's pixels, and 0 to 7 per cent of
the pixels differ by more than 40 of 255. At 300 m it is no closer, so nothing is won by waiting. The step itself has not been watched in motion.

## The budget, before → after

"Before" is the same merged tree with only the jets' three files as they were.

| View | Balanced: draws | Triangles | Performance: draws | Triangles |
| --- | --- | --- | --- | --- |
| m1_opening | 1550 → 1550 | 11.31 M → 11.31 M | 562 → 562 | 4.02 M → 4.02 M |
| m4_opening | 940 → 940 | 7.64 M → 7.64 M | 397 → 397 | 3.04 M → 3.04 M |
| m6_opening | 1800 → 1800 | 13.89 M → 13.89 M | 433 → 433 | 3.90 M → 3.90 M |
| s02_boat_float | 726 → 726 | 7.65 M → 7.65 M | 314 → 314 | 3.14 M → 3.14 M |
| s06_kingswear_station | 731 → 731 | 5.82 M → 5.82 M | 382 → 382 | 2.74 M → 2.74 M |

No aircraft is in any of these views, so the tables say only that nothing else moved; near a flight the cost is the table
of triangles above. The `budget` suite: 35 of 35, no cap raised. File 6's opening on balanced is at 13.89 M of its 13.9 M.

## Against a pale sky

How much darker than the sky an aircraft is, summed over its pixels (before → after), at 960×540:

| | Balanced, 300 m | 600 m | Performance, 300 m | 600 m |
| --- | --- | --- | --- | --- |
| MiG-21 | 4464 → 4069 | 1328 → 1101 | 1948 → 3837 | 1147 → 1231 |
| Su-7 | 5520 → 5495 | 2019 → 2118 | 2885 → 5288 | 1548 → 2088 |
| MiG-17 | 3121 → 3316 | 1212 → 1007 | 1842 → 3111 | 1137 → 1086 |

One take each, and the measure is rough: the same model taken twice gave 4,937 and 4,069. So: plainly better at 300 m
on performance, and otherwise about as before. At 600 m the two MiGs may be a little paler; they still read as aircraft.

## How it was verified

- `npm run typecheck`, `npm run lint`, `npm run build` after the last merge: exit 0 each.
- `tests/gull/jetsSkin.test.ts` (8 tests): 26 directions of parallel rays 3 cm apart at each near and plain model, and none
  meets the back of a face first (allowed: 1 ray in 5,000, along an edge two parts share; and a back seen within 3 degrees
  of edge on); nose, tail and tips within 5 cm of `JET_TYPES`; lights and lamp on the skin; every marking the skin's own
  triangles; the caps on triangles and draws; a flight built a piece a frame.
- `jets`, `jetsFiles`, `jetsLights`, `helicopters`, `finish`, `jetsSkin`: 89 of 89, exit 0. The whole of `npm test` was not run.
- Pictures: 14 eyes of each type on both presets, before and after, no console error. The pairs are in
  `docs/screenshots/jets2/`, before on the left (`sky300` and `sky600` are cut out and enlarged four times).
  `mig21_pipe-dark-balanced.jpg` is File 4 with the dark forced by the tool.
- After merging f8d3d4c the type check, lint, build and the 89 tests were run again; the pictures, the budget suite and the
  tables were taken before it (it brought Comrade Coco and File 5's figures, nothing of the jets).

## Research

`docs/1967/jets.md` says which is which. Read (Wikipedia, the MiG-21, Su-7 and MiG-17): sweeps, spans, lengths, fences,
fins, brakes, guns, tanks. From memory: every section of the bodies between nose and tail, canopy frames, panel lines,
doors, where the guns sit, booms. Nothing is to a works drawing.

## Handoffs

- `src/gull/view/heliKit.ts`: `loft` has an optional `open` (no end caps). Without it nothing changes.
- `src/studio/subjects.ts`: the jets as subjects.

## Left

- D224, for everything but the jets.
- The navigation lights and the pipe's glow are never lit in play: they wait for a mission's `darkness`, which only File 6
  has, and File 6 has no jets. The lights were so before this round (D225).
- The panel lines break up into dashes at some angles on performance, which draws at three-quarter size.

## For the owner

1. D222: may a jet near you cost two draws, so that you see the pilot through the glass? Recommended: yes.
2. D223: shall the fighter stay the early MiG-21, with its boom under the nose? Recommended: yes.
3. D224: shall the rest of the town's glass, chrome and wet steel shine on balanced as it does on performance? It would
   change how the whole town looks. Recommended: yes, as a round of its own with pictures.
4. D225: shall File 4's evening count as dusk, so that the jets' lights show? Recommended: yes, later.
