# Brief: glass, chrome and wet things shine on Balanced as they do on Smooth (agent shine)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then `reports/agents/jets2.md` ("Found on the way: nothing shines on balanced"), which is why you are
here, and the header of `src/gull/view/finish.ts`.

- Branch: `agent/shine`. Preview port: 4351. Scratch: the path the lead gives you.
- Your ground: how a lit surface takes the sky's mirror and the sun's glint on the presets that use the cascaded
  shadows (`src/render/sunlight.ts`, vendored: mark every change `// Gull Britannia:`), `src/gull/view/finish.ts`,
  the jets' own workaround (`CASCADE_SHINE_GLSL`, `src/gull/view/jetsView.ts`) and its test, and the roughness of any
  material that turns out to shine wrongly once the mend is in. New tests in `tests/gull/`. Nothing in
  `src/gull/game/`. No geometry, no ground, no bake.
- Decision numbers: yours are D226 to D229.

## Why

The owner's standing request is "best-in-class graphics". Agent `jets2` found on 23 December that on Balanced and
Ultra (`scenery: 'high'`: the presets with cascaded shadows, and Balanced is what most players see) **no standard
material mirrors the sky or glints in the sun**. three.js 0.186 works out `material.dfg` and
`material.multiScatteringCompensation` in its chunk `lights_fragment_begin`; the cascades' addon
(`node_modules/three/examples/jsm/csm/CSMShader.js`) puts its own older copy of that chunk in its place, without
those lines, and every specular term is multiplied by them. The jets' skin was put right for itself alone
(D224: "shall the rest of the town's glass, chrome and wet steel shine on balanced as it does on performance?
Recommended: yes, as a round of its own with pictures"). The owner has said every open decision stands as
recommended. This is that round.

On Smooth (`performance`) there are no cascades, so surfaces there shine today as they were meant to, and the rule
for what may shine was set and tuned there (`installFinish`, `MATT`: the mirror whole at roughness 0.55 and under,
none at 0.85 and over; `CLAUDE.md`, "A matt surface takes no mirror of the sky"). So the target is plain:
**Balanced and Ultra take the sky and the sun as Smooth does**, and nothing matt starts to shine.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **Prove it, in numbers and pictures, before changing anything.** At one fixed eye with glass, chrome and a wet
   or varnished thing in it (a parked car near to, a shop window, a moored boat's varnish, the helicopters' and
   patrol craft's skins in the studio), take Balanced and Smooth and measure the specular's share (the brightest
   texels on a chrome bumper or a windscreen will do). Say in the report what does and does not shine on each
   preset today: the wall shader's windows, the water and the trees have shaders of their own and may not have
   the fault at all.
2. **The mend, in one place, for everything.** The cascades' chunk gains what three.js's own has (read both files:
   do not paste from memory). One place, applied once where the cascades are made, so that every standard and
   physical material in the scene has it; then the jets' own workaround goes, and its test (which fails "when a
   new three.js mends its copy") becomes a test that the game's chunk has the lines whatever three.js ships. A
   shader that does not compile draws nothing and only warns: look at a picture on Balanced, Ultra and Smooth
   after every shader edit, and run `npm run e2e -- --only budget` (it fails on that warning).
3. **Look at the whole town, before and after, and put right what is wrong.** The fixed views of
   `tools/budget/views.cjs` and the openings of every file, on Balanced before and after, with Smooth beside
   them as the reference; then, near to, the things a player flies past: parked cars and lorries, the buses, the
   tank, the trains, the moored fleet, the paddle steamer, the patrol craft and S-197, the helicopters, shop
   windows, lamp glass, the station's roof, wet mud and the foreshore at low water, slate after the mirror's fade,
   people (nobody's coat or face may shine), the gull. Anything that shines and should not is given the roughness
   its stuff has (`CLAUDE.md`: glass, chrome, varnish and wet things under 0.55; slate, render, stone, timber and
   the ground at 0.85 or more), or the finish's rule is tuned; anything that should shine and does not is found
   out and mended. Night and dusk too (File 6, File 4's evening): a lamp-lit street must not glitter.
4. **Ultra.** The same views on Ultra where they differ from Balanced.

## What must not change

- Smooth's pictures: the mend is in the cascades' chunk, which Smooth does not use. Show two views identical
  before and after.
- The frame's cost: draws and triangles cannot move (`budget` suite: 35 of 35, no cap raised), and the mend is a
  texture read and a few instructions a pixel. Measure a frame's time on Balanced before and after at two views
  with `tools/budget.cjs` or the game's own counter and report it; the software renderer here is slow and noisy,
  so say how many takes.
- `tests/gull/finish.test.ts`, `jetsSkin.test.ts`, `jetsLights.test.ts`, `helicopters.test.ts` pass.
- The tone curve and the period colour (`finish.ts`): if highlights now clip on white paint or water in full sun,
  say so with a picture and propose; do not retune the grade on your own (a decision: D226).

## Decisions

Build what you recommend and record each as open in your report (the lead writes the backlog's rows): D226 the
grade if highlights clip; D227 to D229 are yours to use for anything the owner would want to be asked (for
instance how bright chrome may be, or whether wet mud glints).

## Verify and hand back

As `dec14.md` sets out. Pictures in `docs/screenshots/shine/` as before-and-after pairs (Balanced), with Smooth
beside them where it is the reference; the numbers of item 1 again after the mend; the frame times; what you
looked at and did not. Say plainly what you saw only in stills and what nobody has seen in motion.
