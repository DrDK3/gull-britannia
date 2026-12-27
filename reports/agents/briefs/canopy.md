# Brief: the picture, woods, hedges and what grows (agent canopy)

Read `CLAUDE.md` in full ("The picture" at its head is why you are here; "A tree is solid by its plan and drawn by
its kind" and "The satellite picture is today's, and the plans read it" bind every line you write), then
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds; its list
of the owner's requests is history), then `reports/agents/cinema.md` (all of it), `trees.md`, `green.md`,
`green3.md`, `fields.md`, `habitat.md` and `budget.md`, then `docs/perf/budget-after.md`, and the code:
`src/render/trees.ts`, `src/render/green/` (`treeKinds.ts`, `treeShapes.ts`, `hedgeField.ts`, `hedgebank.ts`,
`townGreen.ts`, `placeGreen.ts`, `ground.ts`), `src/render/rdyc.ts` (the four pines), `src/gull/view/skylight.ts`,
`air.ts`, `lamplight.ts` and `finish.ts`. Then this brief.

- Branch: `agent/canopy`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D472 to D476. Build what you recommend and record each as open.
- The owner's requests this serves: O-118, and the standing one that this is identified as Dartmouth in June 1967:
  the valley's woods are oak, ash, sycamore and beech with elm in the hedges (the elms are still alive in 1967),
  Scots and Monterey pine on the headlands, and the gardens' palms, yews and cypresses. Nothing tropical, nothing
  autumnal: it is the last week of June.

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
new light) and part 5. Under a true light what is left shows more plainly than it did. Yours is number 8 on the list, with the grass of number 5 that `paving` left as paint: **woods and hedges.** Crowns
are smooth lumps of one green with hard outlines, a hedge is a painted skin, trunks stand bare under their crowns,
and the grass's far tufts stand dark and square against a lit field into a low sun (frame x1). The woods are a
third of the screen in every frame that looks across the river. Three sittings followed it, on the river (`tide`), the ground close to
(`paving`) and walls, panes and roofs (`patina`): where the lead has merged one, its report is in `reports/agents/`
and its work is in the branch you start from; read part 4 of each ("how the next sitting takes part") before you
touch a shader it changed.

## What to build (in this order, a commit for each, measured each time)

1. **A crown is leaves, not a lump.** Within 60 m of the eye a crown's outline is broken: leaf cards at the crown's
   edge that take the place of triangles of the smooth shape (Balanced had 230,000 triangles left at File 6's
   opening on `cinema`'s count, and a pine's near shape is 318: cards replace, they do not add). The card's leaf is
   made by the program at the start (an oak's lobed spray, an ash's and an elm's, a pine's needles in tufts), one
   small atlas, cut out by alpha that is tested, not blended (no sorting, no second pass). Beyond 60 m the smooth
   shape stays and must not pop as the eye crosses: fade by size on the screen, never by a clock.
2. **Light in a wood.** A crown is bright where the sun meets it, dark inside, and lit from behind when the sun is
   beyond it (light through leaves: the thin yellow-green of a crown's rim into the sun). Three greens a wood, by
   kind and by place (`crownShape`'s four numbers are there: use them), never by tree in turn; a dark interior
   under the canopy and between trunks; the wood's edge against a field as a wall of leaf with shade at its foot.
   All from `skyLight()`: no light of your own. On Smooth this step is the whole of your work there, in colour
   and light, at no more than a handful of instructions a pixel.
3. **Trunks and what is under them.** A trunk that carries bark's ridges by the shader, ivy on one in three by
   place, and a crown that comes down to meet it: no bare pole under a ball. Under a wood the ground is leaf
   litter and shade, not the field's green (the ground's shader is `paving`'s: ask it by the mask it has, with a
   `// handoff:`, and do not repaint the ground yourself).
4. **A hedge is a body.** The hedgebanks `fields` drew are a painted skin: give the near ones (within 40 m) a top
   and sides of leaf by the same cards, a ragged line against the sky, bramble and cow parsley at the foot in
   June, an elm standing in one where the plan has a tree. A garden's clipped hedge and a privet are different
   things from a field's: flat-topped, dense, darker.
5. **Grass that stands up.** Within 5 m of the eye the turf is paint. Real tufts: instanced blades in clumps on
   the fields, the verges, the churchyards, the castle's turf and the park's uncut edges, placed by the ground's
   own mask, bent by the wind as the flags are driven (the game's wind as drawn: read it, never set it), lit
   through when the sun is beyond them, and **never dark and square against a lit field** (x1 is the frame that
   holds it). Mown grass (the College's lawns, the bowling green, Royal Avenue Gardens) is short and striped, not
   tufted. A gull stands in it and a walker walks through it: nothing of it is solid and nothing hides a thing
   the player must pick up (thrown food, a dropped item, a file's marker: O-105 binds, "Please ensure the player
   can see food (e.g. chips) when it is thrown on the gorund").
6. **Gardens and the town's green**, if you reach it: the palms and beds of Royal Avenue Gardens, creeper on a
   wall where the plan has it, window boxes, the weeds in the yard at Sandquay; the four pines at the Yacht Club
   (fixed scenery, shaped on the CPU: a change to their shape is a bake, so change their colour and light only,
   or say what a bake would buy).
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
- **Nothing solid, nothing moved.** No tree, hedge or bed is added, taken away, moved or made taller or wider by plan (the bake raises cells from the
woods' plan, and File 6's sight lines go with it): what you change is what is drawn where the plan already has a
thing. The Yacht Club's four pines are fixed scenery: their shape is not yours to change. The lead runs a trial bake when you hand back, and it must change no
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
- **The game is read on it.** Markers, rings, splats, the drop's ring, chalk, a file's own signals (thrown food and dropped items on grass, a file's marker over a field or a wood, File 6's sight lines down through
the trees to the chain, the cattle and the animals `fauna` drew, the badges' rare finds in a hedge) are
  drawn in the scene: each must still be seen against the brightest and the darkest thing you make. Reduced motion
  is honoured: leaves and grass move with the wind only as far as today's trees do under that setting (say in your report what
that is), and stand still under reduced motion.
- **Deterministic by place.** What varies from thing to thing takes its variation from where the thing is or from
  its number, never from the order things were made in and never from `Math.random`: two players see one town, and
  a picture taken twice is the same picture.
- Other agents are at work, each in its own files: the lead's launch text names who they are and which files are theirs. The ground's shader (`src/render/ground67/`, `green/ground.ts`) was `paving`'s last sitting: read its
report before you touch it. Yours are the files named at the head of this brief; a
  change elsewhere is the smallest that will do, marked `// handoff:` with a line of why, and listed in your report.

## Verify and hand back

As `dec14.md`. Take `cinema`'s twenty frames (`tools/cinema/quiet.sh node tools/cinema/frames.cjs …`, 960×540) on
all three presets before your first change and after your last, and your own close frames (a wood's edge from a field at a walker's eye into the sun and away from it; the Kingswear bank's woods from the
Embankment across the river at noon and at evening; a hedgebank and a gate at 5 m; the castle's turf and the
wood behind St Petrox; a gull standing in a meadow from the chase camera; Royal Avenue Gardens from a bench;
a lane under trees; File 6's opening through the pines) the same way:
add their eyes to a file in your own tool directory, `tools/canopy/`. Before and after, side by side, in
`docs/screenshots/canopy/` (JPEG), for the six that changed most and for every one of your own. For each step, what
it cost on each preset: draw calls and triangles (`tools/budget.cjs`), programs, texture units, texture readings and
instructions a pixel (reckoned, marked (E)), bytes of texture memory, the time at the start. The `budget`, `gate`,
`settings`, `launch` and `a11y` suites before and after; the load time before and after; the unit tests your change
reaches (`treeKinds`, `treeShapes`, `hedgebank`, `placeGreen`, `shade` (these five are in `tests/green/`), `finish`, `skylight`, `grassOver`, `photographs`, `camera`, `m6pilot`), each alone, with counts and exit codes; what your last commit's CI run said. Then
`reports/agents/canopy.md`: what you built and why, with the pictures; what you tried and took out; what it costs;
how the next sitting takes part in what you made; what is left, ranked as `cinema`'s list is; your decisions for the
owner (D472 to D476), each built as you recommend and recorded as open; every `// handoff:`; any command that was refused;
and a paragraph for CLAUDE.md at its foot (you do not edit CLAUDE.md).
