# Brief: the picture, the ground close to (agent paving)

Read `CLAUDE.md` in full ("The picture" at its head is why you are here), then `reports/agents/briefs/dec14.md`
(the rules of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is
history), then `reports/agents/cinema.md` (all of it), `ground.md`, `ground7.md`, `ground10.md`, `ground11.md`,
`groundeye.md`, `grounds.md`, `surfaces.md`, `fields.md`, `finish.md` and `budget.md`, then
`docs/perf/budget-after.md`, and the code: `src/render/ground67/` (all of it: `paint.ts`, `grain.ts`, `mask.ts`
and its worker), `src/render/green/ground.ts`, the surfaces of roads, pavements and paths in `src/render/roads.ts`,
`src/render/farGround.ts`, `src/gull/view/skylight.ts`, `air.ts`, `lamplight.ts` and `finish.ts`. Then this brief.

- Branch: `agent/paving`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D462 to D466. Build what you recommend and record each as open.
- The owner's request this serves: O-118.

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
new light) and part 5. Under a true light what is left shows more plainly than it did. Yours are number 5 and the ground's half of number 7: **the ground close to is soft paint, and nothing touches
it.** Tar, paving, setts, lead, turf and mud are the lower half of every frame taken from a walker's height or a
gull's on its feet, which is where the player stands to read a file. A gull spends its life a hand above the
ground: no camera in any game looks at tarmac from closer.

## What to build (in this order, a commit for each, measured each time)

1. **One detail set, made at the start.** For each ground the town has (tar with its stone showing, the quays'
   setts, flagstone pavement with its joints, concrete slabs, cinders and ballast at Kingswear, lead and felt on a
   flat roof, turf, bare earth, the foreshore's mud and shingle): a height, a roughness and a tint that tile
   without a seam showing (two scales, turned against one another, so no repeat is seen from 2 m or from 40 m),
   512² or less a layer, in **one array texture** because the texture units are nearly full. The surface's normal
   comes from the height, so the sun and the lamps light it as they light everything: tar glints into a low sun,
   a slab's joint has a dark side, setts are round. It fades out by 25 m into the paint that is there now, with
   no line where it ends. Which ground is where is in the ground's mask and the roads' own surfaces already: read
   that, do not paint it again.
2. **Wet and dry.** The foreshore below the tide's line, a slip, a quay's edge, the gutters after rain in the files
   that have rain, puddles in hollows where they already are: darker and smoother, and so (by the matt rule)
   mirroring the sky. A wet street under File 6's lamps is the best frame the game could have.
3. **Contact.** Nothing touches the ground: there is no dark at a wall's foot, under a kerb, beside a car, under
   a bench. Work a darkness by nearness to what stands on the ground (the buildings' outlines, the kerbs, the
   quay walls: the plans have them all) once at the start into the mask or beside it, and lay it under
   everything in the ground's shader on all three presets: on Smooth it is the only contact there is beyond 40 m.
   It is shade, not dirt: it takes `skyLight()`'s shade colour, is gone at night under a lamp, and never goes
   under a thing that moves (a parked car is in the scenery's lists and stays where it is: it may have one; a
   moving one has its shadow from `cinema`).
4. **Edges and wear.** Where tar meets a kerb, where turf meets a path, where a pavement meets a wall: today a
   ruled line. An edge is ragged by a hand's width, a verge is worn to earth where people cut the corner, moss
   lies along the foot of a north wall, a gutter is darker than the crown, wheels have polished two lanes in a
   road and oil has marked where cars stand (the parking bays' plan), a manhole and a drain are where a street
   has them. Paint in the shader, by place: nothing here is geometry.
5. **Turf.** Within 5 m grass is paint (agent `fields` left it so). Make the paint good at a glancing angle:
   blades' direction and length by place, lighter where it is mown (the parks, the College's lawns), seeding and
   rank in the fields, daisies in June. Real tufts that stand up are the foliage sitting's: leave the hook.
6. **The far ground**, if you reach it: the fields' pattern and the satellite picture's blur beyond 300 m, where a
   gull at 100 m sees them (`farGround.ts`): crop marks, hedges' shadows, a cloud's shadow travelling over the
   hills (cinema.md, part 5: one texture reading).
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
- **Nothing solid, nothing moved.** The ground is solid by the baked grids and people's feet are on what is drawn (CLAUDE.md, "A person's feet are
on what is drawn"): so no vertex of the ground, a road, a kerb or a path moves by a millimetre, and what you add is
light and colour only. The lead runs a trial bake when you hand back, and it must change no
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
- **The game is read on it.** Markers, rings, splats, the drop's ring, chalk, a file's own signals (a splat on wet tar and on dry, File 5's chalk circle, File 2's chalk, the tank's practice round, a thrown chip or
crust on every ground you make (the owner asked that thrown food be seen on the ground: O-105)) are
  drawn in the scene: each must still be seen against the brightest and the darkest thing you make. Reduced motion
  is honoured: nothing you add moves except a puddle's image of the sky, which keeps the water's rule.
- **Deterministic by place.** What varies from thing to thing takes its variation from where the thing is or from
  its number, never from the order things were made in and never from `Math.random`: two players see one town, and
  a picture taken twice is the same picture.
- Other agents are at work, each in its own files: `tide` (the river: `src/render/water.ts`, `reflection.ts`, wakes) and `patina` (walls, panes and roofs:
`src/render/fabric/`, the landmarks' materials). Where the ground meets a wall the foot of the wall is `patina`'s
and the ground beside it is yours; where it meets the water the wet line on the mud is yours and the water's edge
is `tide`'s. `cinema` has just handed back and its work is in the branch you start from. Yours are the files named at the head of this brief; a
  change elsewhere is the smallest that will do, marked `// handoff:` with a line of why, and listed in your report.

## Verify and hand back

As `dec14.md`. Take `cinema`'s twenty frames (`tools/cinema/quiet.sh node tools/cinema/frames.cjs …`, 960×540) on
all three presets before your first change and after your last, and your own close frames (each from a walker's eye and from a gull's on its feet, at noon and with a low sun: the Embankment's tar and
kerb; Bayard's Cove's setts; the Butterwalk's pavement at the foot of its piers; the Boat Float's mud at low water;
Coronation Park's turf and path; Kingswear's cinders and platform; File 1's lead flat by the nest; a country lane
with its verge; a parked car's wheels on the tar; File 6's Embankment under the lamps) the same way:
add their eyes to a file in your own tool directory, `tools/paving/`. Before and after, side by side, in
`docs/screenshots/paving/` (JPEG), for the six that changed most and for every one of your own. For each step, what
it cost on each preset: draw calls and triangles (`tools/budget.cjs`), programs, texture units, texture readings and
instructions a pixel (reckoned, marked (E)), bytes of texture memory, the time at the start. The `budget`, `gate`,
`settings`, `launch` and `a11y` suites before and after; the load time before and after; the unit tests your change
reaches (`finish`, `shade` (it is in `tests/green/`), `grassOver`, `kingswear4`, `kingswear5`, `peopleTown` (feet), `photographs`, `camera`,
`skylight`, `lamplight`, and any that read the ground's paint), each alone, with counts and exit codes; what your last commit's CI run said. Then
`reports/agents/paving.md`: what you built and why, with the pictures; what you tried and took out; what it costs;
how the next sitting takes part in what you made; what is left, ranked as `cinema`'s list is; your decisions for the
owner (D462 to D466), each built as you recommend and recorded as open; every `// handoff:`; any command that was refused;
and a paragraph for CLAUDE.md at its foot (you do not edit CLAUDE.md).
