# Brief: the picture, the river as a surface (agent tide)

Read `CLAUDE.md` in full ("The picture" at its head is why you are here), then `reports/agents/briefs/dec14.md`
(the rules of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is
history), then `reports/agents/cinema.md` (all of it), `water.md`, `water2.md`, `shine.md`, `waterside.md`,
`edge.md` and `budget.md`, then `docs/perf/budget-after.md`, and the code: `src/render/water.ts`, `reflection.ts`,
`boatWater.ts`, the wakes and the spray wherever they are drawn (`src/render/vessels.ts`, `src/gull/view/`),
`src/gull/view/skylight.ts`, `air.ts`, `lamplight.ts` and `finish.ts`. Then this brief.

- Branch: `agent/tide`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D457 to D461. Build what you recommend and record each as open.
- The owner's requests this serves: O-118, and O-94 before it, which still binds: "Please improve graphic fidelity
  of the river - at the moment it is a too shimmery and almost mirror like." Whatever you build, the river must not
  go back to a shimmer or a mirror: `water2.md` and `shine.md` say what was done about it and how it is held.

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
new light) and part 5. Under a true light what is left shows more plainly than it did. Yours is number 3 on the list, with the wakes of number 11: **the river is a colour, not a surface.** It is half
the screen in most frames of play, the same teal at noon, at dusk and under cloud, and darker than the woods beside
it.

## What to build (in this order, a commit for each, measured each time)

1. **The water's own light.** Water has almost no colour of its own at a glance: it is the sky's, darkened, and
   only looking steeply down does one see into it. Set the body (what is seen looking down: grey-green in the
   channel, brown-green over the mud by the banks and in the creeks, clearer and bluer past the castles) and the
   Fresnel (how much sky at each angle) from real figures, lit by `skyLight()` for the hour and the weather, so
   that at noon it is lighter than the woods and under cloud it is pewter. One exposure: the river must sit in the
   picture `cinema` made, not beside it.
2. **The surface.** A river in a valley is never one texture. Wind makes cat's-paws: patches of darker ruffled
   water that travel with the gusts, with slick lanes between them and glassy water in the lee of the hills and
   close under the quays; the stream draws lines off every buoy, pile and moored hull; the tide's edge on the mud
   is a wet line. Drive it from the game's own wind and stream as they are drawn (`Mission`'s wind, the tide:
   drawing only, the game's numbers are not yours to change), in the shader that is there. Past the castles, in
   the Range and Start Bay (File 9 plays there at dusk), a long low swell from the sea.
3. **What the water carries.** On Balanced and Ultra the mirror is there: break the banks' and the boats' image by
   the surface so that it is a reflection and not a copy (long vertical smears in a calm, broken to nothing in a
   breeze). On Smooth there is no mirror: the sky, and a darkness under the banks and the hulls that stands for
   their image, from what the shader already knows. The sun's path: a glitter that is long towards a low sun and
   a small bright patch under a high one, narrow in a calm and wide in a breeze, never a shimmer over the whole
   river. By night each lamp of the quays as a long broken streak towards the eye (`cinema` left this: the lamps'
   places are in its map), and the moon's path.
4. **Where water meets things.** A hull, a quay wall, a pile, the mud: a darker wet band at the waterline, weed
   below it where the wall is in the tide (the quay walls and the river walls are drawn with it already: meet
   them), a thin line of light where the surface climbs the wall. Shallow water shows what is under it: the Boat
   Float's mud at low water (File 3 plays on it), the slips, the foreshore at Bayard's Cove, with the surface over
   it only at a glance.
5. **Wakes.** Today a wake is two stripes. A vessel under way has a bow wave, a pattern that spreads behind her at
   its own angle whatever her speed, a churned core that is white where the screw or the paddles work and fades
   to a slick lane that outlasts it; the Higher Ferry draws her chains; a rowing boat leaves rings. Give each of
   the movers its wake from its own speed and size (`RiverMovers`, the ferries, the picket boats, the paddle
   steamer), within the triangles the wakes have now. **File 9's feather is a signal the player reads** (a
   periscope under way is a white line on the water, seen from high up: `src/gull/view/m9effects.ts`,
   `tests/gull/m9view.test.ts`): it is that file's own and must be seen as plainly after you as before, by
   pictures at dusk from 60 m up.
6. **Rain and mist on it**, if you reach it: rain's rings in the files that have rain, File 5's mist lying on the
   water rather than over it.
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
- **Nothing solid, nothing moved.** No geometry of the scenery changes, the water's level and the stream are the game's and are not touched, and
nothing a boat floats on moves. The lead runs a trial bake when you hand back, and it must change no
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
- **The game is read on it.** Markers, rings, splats, the drop's ring, chalk, a file's own signals (File 9's feather and its lights on the water, File 5's chalk circle and mid-river mark, the helicopters' ring of
spray, the jets' wash) are
  drawn in the scene: each must still be seen against the brightest and the darkest thing you make. Reduced motion
  is honoured: the water's motion keeps the rule it has today (say in your report what that rule is), and nothing new flashes.
- **Deterministic by place.** What varies from thing to thing takes its variation from where the thing is or from
  its number, never from the order things were made in and never from `Math.random`: two players see one town, and
  a picture taken twice is the same picture.
- Other agents are at work, each in its own files: `paving` (the ground close to: `src/render/ground67/`, `green/ground.ts`, `roads.ts`) and `patina` (walls, panes
and roofs: `src/render/fabric/`, the landmarks' materials); `cinema` has just handed back and its work is in the
branch you start from. Yours are the files named at the head of this brief; a
  change elsewhere is the smallest that will do, marked `// handoff:` with a line of why, and listed in your report.

## Verify and hand back

As `dec14.md`. Take `cinema`'s twenty frames (`tools/cinema/quiet.sh node tools/cinema/frames.cjs …`, 960×540) on
all three presets before your first change and after your last, and your own close frames (the Boat Float at low water from its rail; the Higher Ferry under way from 30 m up astern; the Lower Ferry's slip
at a walker's eye; the river's length from Bayard's Cove at noon in a breeze and in a calm; the mouth and the
Range in a swell; File 9's bay at dusk from 60 m up with the feather; File 6's Embankment at night with the lamps
on the water; File 5's mist; a moored yacht's waterline close to) the same way:
add their eyes to a file in your own tool directory, `tools/tide/`. Before and after, side by side, in
`docs/screenshots/tide/` (JPEG), for the six that changed most and for every one of your own. For each step, what
it cost on each preset: draw calls and triangles (`tools/budget.cjs`), programs, texture units, texture readings and
instructions a pixel (reckoned, marked (E)), bytes of texture memory, the time at the start. The `budget`, `gate`,
`settings`, `launch` and `a11y` suites before and after; the load time before and after; the unit tests your change
reaches (`waterTone`, `cascadeShine`, `mirrorShadows`, `finish`, `skylight`, `m9view`, `afloat`, and any that read the
water's drawing), each alone, with counts and exit codes; what your last commit's CI run said. Then
`reports/agents/tide.md`: what you built and why, with the pictures; what you tried and took out; what it costs;
how the next sitting takes part in what you made; what is left, ranked as `cinema`'s list is; your decisions for the
owner (D457 to D461), each built as you recommend and recorded as open; every `// handoff:`; any command that was refused;
and a paragraph for CLAUDE.md at its foot (you do not edit CLAUDE.md).
