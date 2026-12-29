# Brief: the close camera, and a gull that can be seen (agent nearlens; O-131 part 5a, and one line of O-130)

The owner's message of 29 December is in `reports/agents/briefs/o128-owner.md`, word for word. Read all of it first.
Yours is **5a**, in the owner's words:

> Camera. Confirmed by picture: in File 5's chalk circle the camera stands inside the skipper, with his arm and legs
> filling the frame. A curtain did the same in the Colonel's office in File 6. src/gull/view/chaseCam.ts avoids
> scenery and mission solids, but I found no fading for people close to the lens.
> * Avoid people where there is room, and fade them where there is not. No snapping or jitter. Honour reduced motion.
> * Done when: a scripted walk through the ferry, submarine, office, battery, railway carriage and awnings finds no
>   frame inside a body or solid, and the gull is never fully hidden for more than half a second.

and one sentence of Phase 3: "the white gull can be lost against pale things. Fix [it] without losing truth."

## What the code says today (check each before you lean on it)

- `src/gull/view/chaseCam.ts` (about 320 lines) places the chase camera against the height grid, the scenery's
  solids and a mission's own solids. Agent `leads` has just changed its first second after a landing and the ground
  boom (`reports/agents/leads.md`): read that report and keep its tests (`tests/gull/camera.test.ts`,
  `besidecamera.test.ts`, `openingRoofs.test.ts`).
- The street's people already dissolve beside the camera through a screen door (`dissolveBesideCamera`,
  `src/render/people.ts`, about line 1114; the things they hold and lead go with them). **The files' own people**
  (`src/gull/view/figures.ts`, `missionView.ts`: guards, the skipper, Krull, the Colonel) and a file's props (a
  curtain) are other meshes: find out whether any of them fades, and say.
- A carriage the gull is in is a room of the world and the camera is kept inside its walls (`keepCarRoom`,
  `CLAUDE.md`, "A passenger vehicle is hollow by a plan"); the train shed and the canopy have air under them
  ("Kingswear's train shed and canopy have air under them"); a file's rooms are `World.addRoom`.

## What to build

1. **Reproduce both of the owner's pictures first** (File 5, standing in the chalk circle beside the skipper; File 6,
   in the Colonel's office by the curtain), from the chase camera in play, and keep the pictures.
2. **The walk that is the owner's test**, as a scripted flight and walk by the player's inputs through all six
   places: the ferry's deck (File 5), the submarine (File 4: down the hatch, the pipe, the wheel, out), the Colonel's
   office (File 6), the Old Battery's casemates (File 8 or File 6's way through), a railway carriage at Kingswear (in
   by a doorway, along the gangway, a seat, out), and the awnings (find them: the market's, the shops', the
   station's canopy and the train shed). Two measures a frame, both without a human eye: **is the camera inside a
   body or a solid** (from the game's own shapes: people's capsules, movers, rooms, solids, the grids; a DOM-free
   test in `tests/gull/` that runs the camera's own placing over the walk), and **how much of the gull is seen** (in
   the browser: draw the gull alone and the gull in the scene to a small target and count; say how you count, and
   keep the cost out of play: this is a tool, not a thing the game does). Run it on today's code and give the
   table: frames inside something, and the longest run with the gull fully hidden, by place.
3. **Avoid people where there is room**: a person (a file's or the street's) is something the camera goes round
   like a post, easing, never snapping, with a preference that does not flip from side to side frame by frame (keep
   the side until it is clearly worse); under reduced motion the camera's own moves are the gentle ones the setting
   already asks for (find how `chaseCam.ts` and `cameraLean.ts` honour it).
4. **Fade them where there is not**: one mechanism for a file's people, a file's soft things (a curtain, a hanging
   flag, washing) and the street's, by distance from the lens and from the line between the lens and the gull, the
   way the street's people already do it. No popping: the fade has a width. It must be right on all three presets
   and in the occlusion pass on Ultra (`reports/agents/portrait.md` mended a shade left by a dissolved walker: do
   not bring it back).
5. **Solids**: no frame inside a wall, a deck, a hull or a roof on the walk. Where the grid is the cause (a cell is
   one height; a room has air under a roof), say so and mend it in the camera's reading, not in the grids.
6. **The gull against pale things.** Measure first: from the chase camera, over the lower town, the Embankment and
   the river in sun, overcast and mist, on Balanced and Smooth, the difference in brightness and colour between the
   bird and the ring of picture round it, frame by frame along a flight; say where and how often it falls under
   what an eye can pick out. Then mend it **truthfully and without an outline** (the owner had the black outline
   taken off: "the thick black outline is distracting"): a herring gull has a grey mantle, black wingtips with white
   mirrors, a yellow bill and pink legs, and it casts a shadow; light falls on its back and not its belly. What the
   camera can do counts too (where it sits against the sun; how far it stands off). Show before and after on the
   same flight with the same numbers, and three alternatives if more than one is good, for the owner to choose.

## What it may cost, and what must not change

- Nothing a guard sees, hears or does changes: the camera and the fade are drawing only. No solid, perch, route or
  sight line moves.
- The frame: no new pass in play. A fade is a discard in a shader that is already there or a cheap one beside it;
  count with `tools/budget.cjs` before and after at a view with people close to (add one), and the `budget` and
  `gate` suites pass with no cap raised.
- Agent `interiors` is at work in the same four rooms on materials, light and things: you touch none of its files
  (`m4props.ts`, `m6props.ts`, `m5props.ts`, the rooms' materials) beyond the one line that lets a soft thing fade,
  marked `// handoff:`.
- The `a11y`, `layout`, `touch` and `settings` suites pass; reduced motion is tried on the whole walk.

## Hand back

`reports/agents/nearlens.md`: the two reproductions; the walk's table before and after (frames inside a body or a
solid; the longest run with the gull hidden; by place and by preset); what goes round, what fades and by what rule;
the gull's contrast before and after with the pictures; what it cost; what is left; the decisions you took for the
owner (D658 to D661), each built as you recommend and recorded as open; a paragraph for `CLAUDE.md` at the foot.
Pictures in `docs/screenshots/nearlens/`.
