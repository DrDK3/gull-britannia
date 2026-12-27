# Brief: the picture, walls, panes and roofs (agent patina)

Read `CLAUDE.md` in full ("The picture" at its head is why you are here), then `reports/agents/briefs/dec14.md`
(the rules of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is
history), then `reports/agents/cinema.md` (all of it), `walls12.md`, `roofs12.md`, `finish12.md`, `blocks.md`,
`level12.md`, `fabric.md`, `facades.md`, `shopfronts.md`, `finish.md`, `shine.md` and `budget.md`, then
`docs/perf/budget-after.md` and `docs/1967/landmarks-audit.md` (what is recorded and what is guessed about each
old house's walling and colour), and the code: `src/render/fabric/facade.ts` (the wall's shader: every house in
both towns is drawn by it), `goods.ts`, `shops.ts`, the roofs' drawing in `src/render/fabric/` and `src/render/dart.ts`,
the landmarks' materials (`src/render/landmarks.ts`, `src/render/landmarks67/`), `src/gull/view/skylight.ts`,
`air.ts`, `lamplight.ts` and `finish.ts`. Then this brief.

- Branch: `agent/patina`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D467 to D471. Build what you recommend and record each as open.
- The owner's requests this serves: O-118, and O-104 before it ("Please maxise graphic fidelity and accuracy of
  all buildings in the game"), whose fifteen sittings made the buildings right: you make them old.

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
new light) and part 5. Under a true light what is left shows more plainly than it did. Yours is number 6: **walls are clean.** A front is one flat paint from the pavement to the eaves, a roof one grey,
a pane black or one blue. Dartmouth in 1967 was a working port in a wet county with coal fires in every grate:
nothing in it was clean, and nothing in a photograph of it is one colour.

## What to build (in this order, a commit for each, measured each time)

1. **Weather, by rule, in the wall's shader.** Each from where the wall is and which way it faces, seeded by the
   building's number so no two fronts are alike and every player sees the same: the splash zone at a wall's foot
   (`FOOT_SHADE` in `facade.ts` is where `cinema` left the hook), streaks under every sill and from the ends of
   every coping, soot under the eaves and down from the chimneys, green on north faces and along the foot of
   walls that see no sun, salt and damp on fronts that face the river, rust under an iron bracket. Strength by
   the walling: render stains and crazes, limewash goes patchy, brick has bloom under the sills, slate-hanging
   has a slate or two of another colour, stone has lichen. Never over a sign's lettering, a shop's fascia or a
   notice (the owner asked that every sign fit and be read: O-97).
2. **Paint that was put on by a hand.** A tenth's difference of white or cream from house to house in a terrace
   (within what each house's recorded colour allows: a line of the listed table that gives a colour is not turned
   into another), a wall repainted to a man's reach and not above it, a patched render, joinery in a gloss that
   takes a highlight (by the matt rule, its roughness says so) against a wall that takes none.
3. **Panes.** The most telling thing in any photograph of a street. A pane is a dark mirror: it shows the sky
   above and the street's shade below, by the angle it is seen at, and old glass is not flat, so each pane of a
   sash turns the image a little and a row of windows glints one after another as the gull flies past. Behind
   the glass, by the building's number: nets, a blind half down, a curtain to one side, a plant, a dark room;
   here and there a sash open a hand. A shop's window shows its goods (`goods.ts`) behind a pale reflection. At
   dusk and at night `finish12`'s lit windows stay as they play (the files' evenings depend on what is lit): give
   the lit ones a room's depth (a curtain's edge, a lampshade's glow, warmer at one side) and the unlit ones the
   last of the sky. All in the wall's shader, where the windows are already drawn; the landmarks' windows that
   are geometry take part through the same few lines.
4. **Roofs.** The town from the air is slate, and the gull is in the air. Courses with each slate a little its own
   grey and purple, wet-dark and shining after rain and under File 6's lamps (roughness, by the matt rule), lichen
   in gold and grey patches on the old roofs and none on the new, moss in the lee of a chimney on a north slope,
   lead at the valleys and the flashings, soot round a pot, a slipped slate. Tile, where a roof is tile, the same
   way. Roofs are the nearest thing to the camera at every perch: check each file's perches from the chase camera.
5. **Stone.** The churches, the castle, Bayard's Cove Fort, the quay walls' heads and the river walls: courses
   that vary block by block, dark where water runs and pale where it does not, and on stone by the sea the
   orange and grey lichens that every photograph of Dartmouth Castle has. The landmarks' own materials take part
   through one shared piece of shader, not thirty copies.
6. **Timber and iron**, if you reach it: the station's and the Butterwalk's painted framing, weatherboard, a
   boathouse's tarred planks, the bandstand's and the rails' iron with paint worn at the hand's height.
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
- **Nothing solid, nothing moved.** No wall, roof, bay, dormer, chimney or sill moves or is added: everything here is colour, roughness and the
normal in shaders that exist. The facade audit (`tests/fabric/facadeAudit.test.ts`) and the listed houses' test
(`tests/gull/listed.test.ts`) must not change by a figure. The lead runs a trial bake when you hand back, and it must change no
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
- **The game is read on it.** Markers, rings, splats, the drop's ring, chalk, a file's own signals (a file's lit window that means something (File 6's, File 4's), a marker on a front, a splat on a wall or a
window, File 1's windowsill) are
  drawn in the scene: each must still be seen against the brightest and the darkest thing you make. Reduced motion
  is honoured: a pane's image turns only because the camera moves; nothing you add moves of itself.
- **Deterministic by place.** What varies from thing to thing takes its variation from where the thing is or from
  its number, never from the order things were made in and never from `Math.random`: two players see one town, and
  a picture taken twice is the same picture.
- Other agents are at work, each in its own files: `tide` (the river: `src/render/water.ts`, `reflection.ts`, wakes) and `paving` (the ground close to:
`src/render/ground67/`, `green/ground.ts`, `roads.ts`). Where a wall meets the ground its foot is yours and the
ground beside it is `paving`'s. `cinema` has just handed back and its work is in the branch you start from. Yours are the files named at the head of this brief; a
  change elsewhere is the smallest that will do, marked `// handoff:` with a line of why, and listed in your report.

## Verify and hand back

As `dec14.md`. Take `cinema`'s twenty frames (`tools/cinema/quiet.sh node tools/cinema/frames.cjs …`, 960×540) on
all three presets before your first change and after your last, and your own close frames (Fairfax Place and the Butterwalk from the street; Bayard's Cove's row from the quay; the Embankment's fronts
from the river at noon and with a low sun; Kingswear's terraces from the ferry; the roofs of the old town from
File 1's nest and from 60 m up, dry and after rain; a row of windows from three places along one flight past it;
Dartmouth Castle's and St Saviour's stone close to; a street at dusk with half its windows lit; File 6's
Embankment at night) the same way:
add their eyes to a file in your own tool directory, `tools/patina/`. Before and after, side by side, in
`docs/screenshots/patina/` (JPEG), for the six that changed most and for every one of your own. For each step, what
it cost on each preset: draw calls and triangles (`tools/budget.cjs`), programs, texture units, texture readings and
instructions a pixel (reckoned, marked (E)), bytes of texture memory, the time at the start. The `budget`, `gate`,
`settings`, `launch` and `a11y` suites before and after; the load time before and after; the unit tests your change
reaches (`finish`, `shade` (it is in `tests/green/`), `facadeAudit`, `listed`, `streetFit`, `photographs`, `camera`, `skylight`, `lamplight`,
`churches`, `college`, `bayards`, and any that read the wall's or the roof's drawing), each alone, with counts and exit codes; what your last commit's CI run said. Then
`reports/agents/patina.md`: what you built and why, with the pictures; what you tried and took out; what it costs;
how the next sitting takes part in what you made; what is left, ranked as `cinema`'s list is; your decisions for the
owner (D467 to D471), each built as you recommend and recorded as open; every `// handoff:`; any command that was refused;
and a paragraph for CLAUDE.md at its foot (you do not edit CLAUDE.md).
