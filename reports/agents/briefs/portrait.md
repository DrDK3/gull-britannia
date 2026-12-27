# Brief: the picture, the gull, and people close to (agent portrait)

Read `CLAUDE.md` in full ("The picture" at its head is why you are here; "A person walks by the ground covered",
"A deckchair and the person in it are drawn from one side view" and "The street's people are solid, the same on
both presets, and answer the gull" bind every line you write), then `reports/agents/briefs/dec14.md` (the rules of
the machine, how to verify and hand back: all of it binds; its list of the owner's requests is history), then
`reports/agents/cinema.md` (all of it), `art.md`, `closeup.md`, `faces.md`, `figures2.md`, `people.md`, `cast.md`,
`crew.md` and `budget.md`, then `docs/perf/budget-after.md` and `docs/flight/herring-gull.md`, and the code:
`src/gull/view/gullModel.ts`, `gullRig.ts`, `skin.ts`, `palette.ts`, `rig.ts`, `figures.ts` (a file's own people),
`crewView.ts`, `src/render/people.ts` (the street's people and their shader), `gait.ts`, `sitting.ts`,
`src/gull/view/skylight.ts`, `air.ts`, `lamplight.ts` and `finish.ts`. Then this brief.

- Branch: `agent/portrait`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D477 to D481. Build what you recommend and record each as open.
- The owner's requests this serves: O-118, and two before it that still bind. Of the gull: "Please improve graphic
  fidelity for Scrumpy while maintaining character and appeal and playability for the player - the thick black
  outline is distracting". Of people: "please make people's movement more natural and less stunted", and that
  cars, boats and clothing are of the period. SCRUMPY is a herring gull and a character: an adult in June (white
  head and body, pale grey back, black wingtips with white mirrors, yellow bill with the red spot, pink legs,
  a pale eye with a yellow ring), and the same bird the player has flown since File 1.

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
new light) and part 5. Under a true light what is left shows more plainly than it did. Yours is number 10 on the list: **people and the gull close to.** The gull is in every frame of play, a metre or
two from the lens: its wing is flat panels with no light through it, and a hairline still runs round it (D456:
`cinema` made it lighter and left its removal to you). People close to have cloth without fold or weave, faces
without lids, and mittens for hands. Three sittings followed it, on the river (`tide`), the ground close to
(`paving`) and walls, panes and roofs (`patina`): where the lead has merged one, its report is in `reports/agents/`
and its work is in the branch you start from; read part 4 of each ("how the next sitting takes part") before you
touch a shader it changed.

## What to build (in this order, a commit for each, measured each time)

1. **The gull first: plumage.** Feather groups by the shader on the model that is there (primaries, secondaries,
   coverts, scapulars, the tail's twelve feathers; the breast's soft white): each group a shade apart, a feather's
   edge a fine dark line across the wing, never a panel's flat fill. The hairline goes (D456): the bird is held
   against the town by its own light and shade, a rim of sky on its back and a shade side under it, and you show
   that it still reads against a white wall, a dark roof, the river at noon and File 6's night before the line
   is gone on any preset.
2. **Light through the wing.** Against the sun the primaries and the tail are thin: lit through, warm and
   translucent at the tips, the bones' shadow along the leading edge. From `skyLight()`'s sun; no light of your
   own. The underside in shade takes the river's or the street's bounce, not a flat grey.
3. **The gull's face and feet.** The eye that looks where the player looks (the model reads look pitch already:
   `GullModel.watch`), a lid that blinks seldom, the bill that opens on the call and holds what is carried so
   that the thing is seen (File 1's sandwich, File 3's carbon, File 5's film: each must be as plain in the beak
   after you as before), webbed feet that take the ground's slope when standing and trail when flying. The
   states the player reads (flapping hard, the burst spent, braking, the tumble, afloat, eating) each still read
   at a glance from the chase camera: say how you held each.
4. **Cloth.** In the people's shader (`src/render/people.ts`: fifteen of its sixteen attribute slots are used and
   one is left; the walk is sixteen numbers a person a frame and the shader only turns the parts): a fold's
   normal where a limb bends and where a skirt or a coat hangs, weave or knit by roughness and a fine pattern by
   place on the body (tweed, serge, cotton print, oilskin, the garrison's greatcoat cloth), a hem's and a
   collar's shade, shoes that are leather. No new attribute unless the last slot buys more than anything else
   you could spend it on: say what you spent it on.
5. **Faces and hands near to.** Within 8 m: lids, a brow's shade, a mouth, ears, hair with a parting and a sheen,
   hats with a brim's shadow on the face; a hand with a thumb and closed fingers that holds what it holds (a
   cup, a ticket, field glasses, a tiller). The ferries' skippers and crew (`crewView.ts`), the files' own people
   (`figures.ts`: guards, the clerk, Tozer, Borovsky) and the street's, by one rule so that no two kinds of
   person meet at a kerb. Beyond 8 m nothing is added: a far person costs what it costs today.
6. **Under lamps and at dusk**, if you reach it: a face under a brim at night by `lampAt`, a guard's cigarette as
   the one warm point on a dark quay (drawing only: a guard's eye and the dark he sees by are the game's).
## A fault found on 27 December, yours to mend with step 4

On Ultra a person who has been dissolved beside the camera still shades the ground. The screen door
(`BESIDE_CAMERA_GLSL`, `src/render/people.ts`: whole at 2.2 m from the camera, gone at 1.2 m) is in the people's own
shader. The occlusion pass (`src/render/post.ts`) draws the scene again with a stock material to learn where surfaces
are, and to it nobody is dissolved: a figure the picture has cut away is a solid body, and the road within 2 m of its
feet is darkened by a quarter with a straight edge (78 against 106 of 255 at `p_car_g` of `tools/paving/frames.json`,
where three people stand within 2 m of the eye; the ground's agent found the patch and the lead found the cause). The
same pass sees every person in the standing pose the geometry is made in, because the walk and the seat are turned in
the shader: a sitter is a standing figure to it.

How to see it: on Ultra, in the page, `g.view.post.gtao.output = 5` shows the pass's own result, `= 3` the way it
takes each surface to face, `= 2` its depth, and `= 0` puts the picture back (`tools/cinema/frames.cjs` takes a `SWAP`
script that can set it).

What is wanted: nobody the screen door has taken away shades anything, and a sitter does not shade as a stander. The
pass leaves out a mesh whose `userData.noAO` is true and cannot leave out one instance of a mesh, so the choice is
yours: the people nearest the camera in a mesh of their own that the pass leaves out, or the people out of the pass
altogether (then look at a person standing before the foot of a wall on Ultra, where the wall's own shade must not be
drawn across their shins), or the pass given the people's own poses. Before and after at `p_car_g` on Ultra, and a
frame of the deckchairs in the park on Ultra, in your pictures.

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
- **Nothing solid, nothing moved.** A person's and the gull's solid shapes are the game's (`townsfolk.ts`, the movers, `moverShapes.json`) and are not
touched; no figure is made taller, wider or moved, and nobody's feet leave the ground they stand on
(`tests/gull/peopleTown.test.ts`, `filesFeet.test.ts`, `sitting.test.ts`, `gait.test.ts`). The lead runs a trial bake when you hand back, and it must change no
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
- **The game is read on it.** Markers, rings, splats, the drop's ring, chalk, a file's own signals (what the gull carries in its beak, the gull's own states (hard flapping, the burst spent, braking, the tumble,
eating, the call), a guard's head and where it is turned, a tagged man's marker, a townsperson's answer seen
coming (a kick, a throw, a hand held out with food)) are
  drawn in the scene: each must still be seen against the brightest and the darkest thing you make. Reduced motion
  is honoured: the blink, the feathers' ruffle in a gust and a coat's swing are small and stop under reduced motion; the walk
is `gait.ts`'s and is not yours to change.
- **Deterministic by place.** What varies from thing to thing takes its variation from where the thing is or from
  its number, never from the order things were made in and never from `Math.random`: two players see one town, and
  a picture taken twice is the same picture.
- Other agents are at work, each in its own files: the lead's launch text names who they are and which files are theirs. The people's walk and their seats are finished work (`gait.ts`, `sitting.ts`): you turn no joint. Yours are the files named at the head of this brief; a
  change elsewhere is the smallest that will do, marked `// handoff:` with a line of why, and listed in your report.

## Verify and hand back

As `dec14.md`. Take `cinema`'s twenty frames (`tools/cinema/quiet.sh node tools/cinema/frames.cjs …`, 960×540) on
all three presets before your first change and after your last, and your own close frames (the gull from the chase camera at noon over the river, against a white wall, against slate, into the sun with
the wings spread, standing on a rail at 1.5 m, at File 6's night under a lamp and in the dark; the deckchairs in
the park at 3 m; a guard at a post at 4 m and at 20 m; the clerk at File 1's table; a ferry's skipper through
his window; a walker passing at 2 m; the bandstand's players) the same way:
add their eyes to a file in your own tool directory, `tools/portrait/`. Before and after, side by side, in
`docs/screenshots/portrait/` (JPEG), for the six that changed most and for every one of your own. For each step, what
it cost on each preset: draw calls and triangles (`tools/budget.cjs`), programs, texture units, texture readings and
instructions a pixel (reckoned, marked (E)), bytes of texture memory, the time at the start. The `budget`, `gate`,
`settings`, `launch` and `a11y` suites before and after; the load time before and after; the unit tests your change
reaches (`gait`, `sitting`, `people`, `closeup`, `figures2`, `figuresView`, `crew`, `castleFolk`, `wingbox`, `wingframe`, `finish`, `skylight`, `photographs`, `camera`), each alone, with counts and exit codes; what your last commit's CI run said. Then
`reports/agents/portrait.md`: what you built and why, with the pictures; what you tried and took out; what it costs;
how the next sitting takes part in what you made; what is left, ranked as `cinema`'s list is; your decisions for the
owner (D477 to D481), each built as you recommend and recorded as open; every `// handoff:`; any command that was refused;
and a paragraph for CLAUDE.md at its foot (you do not edit CLAUDE.md).
