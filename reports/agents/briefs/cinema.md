# Brief: the picture, first sitting: light, air and lens (agent cinema)

Read `CLAUDE.md` in full ("The picture" at its head is why you are here), then `reports/agents/briefs/dec14.md`
(the rules of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is
history), then `reports/agents/light.md`, `shade.md`, `shine.md`, `finish.md`, `water2.md`, `night6.md` and
`budget.md` (how the picture is finished today, what each change cost, and what was tried and taken out), then
`docs/perf/budget-after.md`, and the code: `src/gull/view/finish.ts`, `src/render/post.ts`, `sunlight.ts`,
`weather.ts`, `graphics.ts`, `reflection.ts`, `water.ts`, and the sky, sun and lamps in `src/gull/view/gullScene.ts`
and `src/render/dart.ts`. Then this brief.

- Branch: `agent/cinema`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D449 to D456. Build what you recommend and record each as open.
- The owner's request this serves: O-118.

## Why

The owner, 26 December 2026, in their own words:

> From here on out, I need you to Achieve the highest possible graphical fidelity within the capabilities of
> available free development technologies and practical target hardware. The graphical ambition should be
> comparable to a modern, premium independent game. Prioritise photorealistic and cinematic presentation. Do not
> default to cartoon graphics or generic low-poly scenery simply because they are easier to generate.

Twelve reviews have made the town accurate. This asks for something else: that a frame of it be taken for a
photograph. The shortest road to that is not more triangles: it is the light that falls on what is there, the air
between the camera and it, and the lens it is seen through, because those touch every pixel of every frame. That
is this sitting. Materials, foliage, the ground, the water and the people each get a sitting after it, in the order
your own list gives.

## Part 1: look first, as a director of photography would (a day at most; commit it before you change a line)

Twenty fixed frames, each on Ultra, Balanced and Smooth: the title; File 1's opening from the nest; the Embankment
at a walker's eye; Bayard's Cove; the Boat Float at low water; Fairfax Place and the Butterwalk from the street;
Kingswear and its station from the river; the College from the water; the castle and the mouth; a wood's edge and
a field; the cruiser in the Range; the tank in a street; a group of people close to; the gull itself close to;
the river's length from 120 m up at noon, at a low evening sun and under cloud; File 4's dusk; File 6's night;
File 5's mist. Keep the eyes in a file in your tool directory so that every later sitting takes the same frames.

For each frame, write what a photographer would: what says "computer picture" first, second and third, and what a
photograph of that place in that light would have that this has not (the sky's brightness against the ground's,
the colour of shade, where the light bounces, how far the air lets one see, what the highlights do, where the
black is). Then one list for the lead, ranked by how much of the screen each fault spoils and how often, each
with: the frames it is seen in, the remedy, the sitting it belongs to (light and lens, which is yours; materials;
foliage; ground; water; people; effects), and what the remedy costs on each preset, measured where you can
(`tools/budget.cjs`) and estimated, marked (E), where you cannot. That list is the programme: write it to be
handed to five agents.

## Part 2: build the light, the air and the lens (yours; in this order, a commit for each, measured each time)

1. **Exposure and the sky.** A photograph of a sunlit town exposes for the ground and lets the sky run bright;
   a game often has both at mid-grey. Set the sun's, the sky's and the bounce light's strengths from real ratios
   for the hour (direct sun to sky light, the ground's albedo back into shade), one exposure for the frame, and
   let the tone curve (`finish.ts`: it is the game's own, keep its toe) carry the highlights. The sky itself
   (`CloudDome`, the gradient, the sun's disc and its glare): clouds that have form and are lit from the sun's
   side, a horizon that pales, a zenith that deepens, for every weather the game has. Nothing here may change
   what a guard sees or how dark File 6's logic says it is: drawing only.
2. **The air.** Aerial perspective that is physical in kind: distance takes contrast and adds the sky's light,
   more towards the sun, warmer low down, thicker over water in the morning (File 5's mist is a file's own and
   stays as it plays); the far bank is paler and bluer than the near one, the hill behind paler still. The option
   exists (`atmosphere`): make it earn its name on all three presets inside a few instructions a pixel.
3. **Shadow and contact.** Shadows that are sharp at the foot and soft at the head, with no stripes and nothing
   floating over its shadow; the cascades' reach and fade (a far town should not lose its shadows at a line);
   contact darkening where things meet (the occlusion pass is Ultra's: say what it costs and whether Balanced can
   have a cheaper one, at half or quarter size); shade that is lit by the sky and the ground and is never grey.
4. **The lens.** What a real lens and film add, kept quiet: highlights that bloom a little (the sun's glitter on
   the water, a lamp, a lit window, chrome), a soft fall of light to the corners, grain only if it is steady and
   only on Ultra. No chromatic fringes, no dirt, no flares drawn as stickers, no motion blur, and no depth of
   field in play (a player must read the ground): the end sheets' photographs and the title may have a lens's
   shallow focus if it can be had without a wait (CLAUDE.md, "Nothing may wait for the graphics card where a
   player waits"). Under reduced motion nothing here moves.
5. **Night and dusk.** Lamps that throw pools of light on the ground and the walls beside them, lit windows that
   light what is under them, a moon that gives the roofs an edge, water that carries the lamps. File 4's dusk,
   File 6's dark and the new file's dusk (agent `periscope` is building it) are where the game's story ends:
   they should be its best frames. Keep a file readable: a marker, a guard and the ground under the gull are
   seen at every hour.
6. **The grade.** "Period colour" is the game's own grade (a colour slide of the nineteen-sixties): after 1 to 5
   it will want setting again, by the same reference, on the same frames.

## What holds while you do it

- **Three presets, three budgets.** Ultra is the photograph and may have new passes if a real graphics card
  draws them in time (say for which card you reckon, and how you reckoned). Balanced is a laptop's built-in
  graphics: what you give it is folded into the shaders it already runs, or is measured to cost less than you
  can show it is worth. Smooth is a telephone and a software renderer: nothing new that costs, and its picture
  must still be the same picture, exposed and graded alike. The `budget` suite caps draw calls and triangles at
  fixed views and the `gate` suite the title on Smooth (56 shader programs, 55 used; vertices; things made): no
  cap is raised without the figures and the reason in your report, and a new program at the title on Smooth is
  not to be had.
- **Nothing solid, nothing moved.** No geometry of the scenery changes; the trial bake the lead runs must change
  nothing. The matt rule (`finish.ts`, `MATT`; `tests/gull/finish.test.ts`) stays unless your figures show a
  better one, and then the test is rewritten to hold the new rule, with the pictures in `docs/screenshots/`.
- **A shader that does not compile fails silently**: look at a picture after every shader edit, on both the
  cascades' path and the plain one, and keep `watchShaders` quiet.
- **The interface is read on it.** The HUD's plates are the page's own and are not yours, but markers, rings and
  splats are drawn in the scene: each must still be seen against the brightest and the darkest ground you make
  (the `a11y*` suites hold contrast on the page; say how you held it in the scene).
- Other agents are at work: `periscope` (a new file with its own props and effects at dusk), `orders` (the title
  and free flight's orders), and others on fields and on the street's people. Yours are the files named at the
  head of this brief; a change elsewhere is the smallest that will do, marked `// handoff:`.

## Verify and hand back

As `dec14.md`. The twenty frames before and after on all three presets in `docs/screenshots/cinema/` (JPEG,
side by side for the six that changed most); for each of the six steps, what it cost on each preset (draw calls,
triangles, passes, and a frame's time on this machine's software renderer as the only clock you have, said as
such); the `budget`, `gate`, `settings`, `launch` and `a11y` suites before and after; the load time before and
after; the unit tests your change reaches (`finish`, `shade`, `photographs`, `camera`, and any that read the
sun), each alone, with counts and exit codes; what your last commit's CI run said. Then
`reports/agents/cinema.md`: part 1's list in full, what you built and why, what you tried and took out, the
interfaces the next sittings need (how a material, a lamp or an effect takes part in the new light), what is
left, D449 to D456, every `// handoff:`, any command that was refused, and a paragraph for CLAUDE.md at its foot
(you do not edit CLAUDE.md).
