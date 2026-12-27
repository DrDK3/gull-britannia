# Brief: the picture, the small things that give it away (agent trifles)

Read `CLAUDE.md` in full ("The picture" at its head is why you are here), then `reports/agents/briefs/dec14.md`
(the rules of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is
history), then `reports/agents/cinema.md` (all of it: you are number 11 of its list, and two of the things it left),
`fields.md`, `edge.md`, `crew.md`, `fauna.md`, `fauna2.md`, `ships.md` and `budget.md`, then
`docs/perf/budget-after.md`, and the code: `src/gull/view/effects.ts` (every puff, spray, trail and splat: one
instanced mesh by kind), `gunneryView.ts`, `jetsView.ts`, `helicoptersView.ts`, `m9effects.ts`, `additionsView.ts`,
`props.ts` (File 1's nest and the files' props), `keepsakes.ts`, `fauna/beasts.ts`, `src/render/afloat/`
(`ferries1967.ts`, `paddlers1967.ts`, `riverboats1967.ts`, `patrol1967.ts`, `shipwright.ts`: wheelhouses and
funnels), `src/render/period/vehicles.ts` (cars, lorries and the tank), `src/gull/view/skylight.ts`, `skyDome.ts`,
`air.ts`, `lamplight.ts` and `finish.ts`. Then this brief.

- Branch: `agent/trifles`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D482 to D486. Build what you recommend and record each as open.
- The owner's requests this serves: O-118, and those before it that still bind: "Please improve graphic fidelity of
  all boats, ships, cars and lorries", "Please maximise the graphic fidelity of all animals and wildlife in the
  game", "The steam ferries need crew".

## Why

The owner, 26 December 2026, in their own words (O-118; it binds everything drawn from here on):

> From here on out, I need you to Achieve the highest possible graphical fidelity within the capabilities of
> available free development technologies and practical target hardware. The graphical ambition should be
> comparable to a modern, premium independent game. Prioritise photorealistic and cinematic presentation. Do not
> default to cartoon graphics or generic low-poly scenery simply because they are easier to generate.

The first sitting (agent `cinema`) looked at twenty fixed frames, ranked what in each says "computer picture", and
mended the part that was the light's: one table of a photographer's ratios for the sun, the sky, the bounce, the
haze and the exposure (`src/gull/view/skylight.ts`), air (`air.ts`), shadow maps that are sharp at the foot, lamps
that light what is near them (`lamplight.ts`), a quieter grade. Its report is `reports/agents/cinema.md`: read part 1
(the ranked list is the programme, and your part of it is named below), part 4 (how a material takes part in the
new light) and part 5. Under a true light what is left shows more plainly than it did. Yours is number 11 on the list, **the small things that give it away**, and two things the first sitting left: a
cloud's shadow on the hills, and smoke with light through it. Each is small in the frame and each says "computer
picture" the moment the eye lands on it: a funnel's smoke that is a string of grey discs, a wheelhouse with no
glass, a nest of planks, a cow in flat squares, a tank that raises no dust. Sittings followed it, on the river (`tide`), the ground close to (`paving`), walls, panes and roofs
(`patina`), woods and hedges (`canopy`) and the gull and people (`portrait`): where the lead has merged one, its
report is in `reports/agents/` and its work is in the branch you start from; read part 4 of each ("how the next
sitting takes part") before you touch a shader it changed.

## What to build (in this order, a commit for each, measured each time)

1. **Smoke and steam with light in them.** One rule for every puff the effects draw (`FX_KIND` Steam, Smoke,
   Dust; chimneys, funnels, the train's engine, a mug, the tank's exhaust, the gun's smoke, File 9's): a soft
   round body with no hard disc's edge, lit by `skyLight()`'s sun on the side it faces and shaded on the other,
   warm through its thin edge against a low sun, the sky's colour in shade, lamp-lit by `lampAt` at night, taking
   the haze as everything else does (`AIR_GLSL`), leaning and thinning with the wind the game gives it. A plume
   is one thing that rises, spreads and thins, not beads on a string: say how many puffs a plume costs before and
   after. Smooth, Balanced and Ultra alike; what Smooth cannot afford is fewer puffs, not a different rule.
2. **A cloud's shadow on the hills and the river.** The sky's own clouds (`skyDome.ts`) seen from the ground as
   slow patches of shade that cross the far hills, the town and the water with the wind: one reading in the
   shaders that already take the light (`cinema` reckoned one texture reading), from the same cloud field the
   sky draws so that a shadow lies under its cloud, fading out in overcast (the shade is everywhere) and at
   night. It must never dim a marker, a plate or the gull below what reads, and never flicker: show the far
   hills at noon in `breeze` before and after, and a minute's frames ten seconds apart.
3. **Glass where there is glass.** Wheelhouses of the ferries, the tugs, the paddlers and the patrol boats;
   windscreens and side lights of cars, lorries and buses; the train's cab: panes by the matt rule (roughness
   under 0.55 mirrors the sky), a figure seen through where one stands behind (the crew, a driver's dark shape),
   a glint from the sun at the right angle and none at the wrong one. No new mesh where a face can be given the
   pane's material; where a pane is missing altogether, the fewest triangles that close it. The solid shapes are
   measured from the drawn models (`tools/movers-shapes.ts`, `tests/gull/moverShapes.test.ts`): a pane inside a
   frame that is already solid changes no shape, and you show that the test still passes; if it cannot, leave
   that vehicle and say so.
4. **The nest and the pantry.** File 1's nest (`props.ts`) is where every player starts and where the keepsakes
   sit: sticks that are round and cross one another, wrack, rope, a lining that is grass and down, each with
   the light on it; nothing is taken away that a test or a file reads (the pantry's things, the keepsakes'
   places: `tests/gull/keepsakes.test.ts`).
5. **Beasts in the round.** The cow first (`fauna/beasts.ts`: `fields` left her faceted), then whichever of the
   farm's and the street's animals still shows flat squares at 10 m: smooth normals, a coat with a sheen along
   the back, a shade under the belly. A beast's solid shape, place and behaviour are the game's and stay.
6. **Dust, spray and what a wheel throws**, if you reach it: the tank's tracks on a dry road and none on a wet
   one, a lorry's on the cinders at Kingswear, a car's wheels through standing water. Never where it would hide
   a guard's eye or a thing to be taken.
## What holds while you do it

- **Three presets, three budgets.** Ultra is the photograph. Balanced is a laptop's built-in graphics: what you give
  it is folded into shaders it already runs. Smooth is a telephone and a software renderer: its picture must be the
  same picture, and what it pays is counted in instructions and texture readings a pixel, never in a pass. The
  `budget` suite caps draw calls and triangles at fixed views and the `gate` suite the title on Smooth (56 shader
  programs; vertices; things made): no cap is raised without the figures and the reason in your report, and a new
  program at the title on Smooth is not to be had. The texture units are nearly full on the cascades' presets
  (Balanced, Ultra): count them before you add a sampler, and say the count in your report.
- **The light is one table.** Ask `skyLight()` and the air (`AIR_GLSL`, `airBeta`, `hazeDisplay`) and the lamps
  (`lampAt`); add no second light, exposure or fog of your own. The matt rule (`src/gull/view/finish.ts`, `MATT`:
  roughness says whether a thing mirrors the sky) holds: wet things shine because their roughness says so.
- **Nothing solid, nothing moved.** Nothing here is solid. A vehicle's, a vessel's and a beast's measured shapes are not changed
(`tests/gull/moverShapes.test.ts`, `solids.test.ts`); a pane goes inside what is already solid. The lead runs a trial bake when you hand back, and it must change no
  cell and no list.
- **Made by the program, at the start, with nothing to download.** The game's download is 7.05 MB and its rule is
  free tools and assets only. Everything you add is worked out by the program (as `cinema`'s one 256² noise tile is:
  use that tile before you make another). The lead is asking the owner whether photographed CC0 material sets may be
  fetched for a later sitting; build so that a photograph could take a made layer's place, and do not wait for it.
- **Nothing may animate on the loading screen, and nothing may wait for the graphics card where a player waits**
  (CLAUDE.md). What you make at the start is made before the title or in a worker, and its time is in your report
  (`node tools/measure-load.cjs <url> 3`, before and after).
- **A shader that does not compile fails silently**: look at a picture after every shader edit, on the cascades'
  path (Balanced, Ultra) and the plain one (Smooth), and keep `watchShaders` quiet. The cascades' library puts its
  own copy of two of three.js's light chunks in their place: a uniform declared there is lost (cinema.md, part 8).
- **The game is read on it.** Markers, rings, splats, the drop's ring, chalk, a file's own signals (a guard's eye and where he looks, the tank's smoke and the round's streak before a shot (`GunneryView`), the
jets' and the helicopter's warning, a splat and its chalk, the thing in a beak, a marker and the drop's ring) are
  drawn in the scene: each must still be seen against the brightest and the darkest thing you make. Reduced motion
  is honoured: smoke drifts, a cloud's shadow crosses and dust rises: under reduced motion smoke and dust stand as still shapes
(as the gun's smoke does today) and a cloud's shadow stands still.
- **Deterministic by place.** What varies from thing to thing takes its variation from where the thing is or from
  its number, never from the order things were made in and never from `Math.random`: two players see one town, and
  a picture taken twice is the same picture.
- Other agents are at work, each in its own files: the lead's launch text names who they are and which files are theirs. The river's own wakes and spray are `tide`'s; the ground's own wet and dry are `paving`'s: ask the ground
whether it is wet by what `paving` left for it, and add no second rule. Yours are the files named at the head of this brief; a
  change elsewhere is the smallest that will do, marked `// handoff:` with a line of why, and listed in your report.

## Verify and hand back

As `dec14.md`. Take `cinema`'s twenty frames (`tools/cinema/quiet.sh node tools/cinema/frames.cjs …`, 960×540) on
all three presets before your first change and after your last, and your own close frames (the lower ferry and a tug from 30 m with the sun behind the funnel; the paddler under way at noon and at dusk;
Kingswear with the engine in steam; a street's chimneys from a roof at 20 m, at noon, at dusk and at night; the
far hills at noon in `breeze`, in `gale` and overcast; the tank on its round at 15 m; File 1's opening on the
nest; the cows' field at 10 m; a car park on the Embankment at 6 m into the sun; File 9 at the shot) the same way:
add their eyes to a file in your own tool directory, `tools/trifles/`. Before and after, side by side, in
`docs/screenshots/trifles/` (JPEG), for the six that changed most and for every one of your own. For each step, what
it cost on each preset: draw calls and triangles (`tools/budget.cjs`), programs, texture units, texture readings and
instructions a pixel (reckoned, marked (E)), bytes of texture memory, the time at the start. The `budget`, `gate`,
`settings`, `launch` and `a11y` suites before and after; the load time before and after; the unit tests your change
reaches (`tankGun`, `jetsLights`, `moverShapes`, `solids`, `keepsakes`, `propsView`, `heldProps`, `faunaView`, `crew`, `afloat`, `fleet67`, `finish`, `skylight`, `photographs`, `camera`; the effects have no test of their own: write one for the rule you give smoke), each alone, with counts and exit codes; what your last commit's CI run said. Then
`reports/agents/trifles.md`: what you built and why, with the pictures; what you tried and took out; what it costs;
how the next sitting takes part in what you made; what is left, ranked as `cinema`'s list is; your decisions for the
owner (D482 to D486), each built as you recommend and recorded as open; every `// handoff:`; any command that was refused;
and a paragraph for CLAUDE.md at its foot (you do not edit CLAUDE.md).
