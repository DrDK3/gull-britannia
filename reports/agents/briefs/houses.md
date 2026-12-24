# Brief: Dartmouth's buildings at a higher fidelity (agent houses)

Branch `agent/houses`, preview port 4369, decisions D305 to D309. Read `CLAUDE.md` and `reports/agents/briefs/dec14.md`
(the rules of the machine, how to verify and hand back: all of it binds) first, then `docs/1967/fabric.md`, then the
reports of the agents who were in these files before you: `reports/agents/surfaces.md`, `look3.md`, `look4.md`,
`shine.md`, `groundeye.md` and `signs.md` (what each drew, what each measured, what each left).

- Your ground: `src/render/fabric/facade.ts` (the wall's and the roof's shader), `bays.ts`, `roofscape.ts`, a new
  `src/render/fabric/` file or two of your own, and the town builder in `src/render/dart.ts` only where it hands
  the shader its attributes or builds a roof's or a stack's mesh (mark every change there `// Gull Britannia:
  (houses)`). Tests in `tests/fabric/` and `tests/gull/` of your own, `tools/houses/` of your own.
- Not yours: which house is which and what its list entry says (`src/render/fabric/listed.ts`: no line is added,
  taken out or changed), the landmarks' own kits (`src/render/landmarks67/`), the shops' trades, goods and
  lettering (`shops.ts`, `goods.ts`; `docs/signs.md` is the register and `tests/gull/signsFit.test.ts` holds it:
  run it after any change to a shop's floor), the ground and the roads, the people (agent `standing` is in
  `src/render/people.ts` and `population.ts`), the batteries (agent `sams`).

## Why

The owner, 25 December, in their own words:

> please improve graphic fidelity of SAM sights and Dartmouth buildings

(The missile sites are another agent's.) The town is what this game is about: "a real, solid Dartmouth", and the
owner has said "it is critical that this is identified as 1967 Dartmouth" and asked for "best-in-class graphics and
period architecture". The landmarks have had their turn, the listed houses have their storeys and their bays, the
boats, cars, aircraft and people have all been redrawn this month. What is left looking like a model is the thing
there is most of: the ordinary house, a few thousand of them, seen all day from a gull's height.

## What a gull sees today

Look first at `docs/screenshots/review-10/r_victoria_road_foot.jpg`, `r_victoria_road_air.jpg`,
`r_dartmouth_higher_street_foot.jpg`, `r_dartmouth_higher_street_air.jpg`, `r_clarence_street_foot.jpg`,
`r_clarence_street_air.jpg`, `r_above_town_foot.jpg` and `r_above_town_air.jpg` (24 December, Balanced), then take
your own "before" set from the eyes in the last section. What the lead sees in them:

1. **A house is a box with pictures of windows on it.** Windows, doors and shopfronts are painted per fragment on
   a flat wall (a good painting: sashes, glazing bars, nets, fanlights). Nothing is set back and nothing stands
   out: no reveal has a shadow in it, no sill casts one, the eaves throw no line of shade down the wall, a door is
   a flat coloured rectangle. In raking sun a real street is all small shadows; this one has none.
2. **From the air the town is grey planes.** A gull looks at roofs more than at anything, and a roof is one flat
   dark sheet with streaks, the same on every house, meeting its wall at a knife edge: no courses you can see from
   25 m, no verge, no gutter, no lead in a valley, no moss on the north side, no patch where six slates were
   replaced in 1952, no difference between the slurried roof of an old cottage and the clean slate of a villa.
3. **Whole walls are blank.** Gable ends, side walls and many backs are one unbroken colour for 60 square metres
   (Higher Street's foot is two doors and a window between two white cliffs). Backs seen from the air have no back
   door, no landing window, no pipe, nothing built on behind.
4. **The white is too clean and too even.** Painted render is most of the town and reads as fresh card: no
   limewash going thin, no patch of new render, no crack, no green at the foot of a north wall, no black tar band
   at the plinth, little between one house's cream and the next. The far town reads as white boxes on a hill.
5. **Nothing small stands on a house.** No gutter or downpipe, no doorstep, no boot scraper, no area railing, no
   milk bottles on a step, no washing in a back yard, no coal bunker: the things that say 1967 and say lived in.

## What to do, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Items 1 and 2 are the request;
do them well before you begin 3.

1. **Depth in the wall, for no triangles.** In the wall's shader, set every opening back into the wall and bring
   what stands out forward, by the view: the sash and its glass lie 0.10 to 0.15 m behind the wall's face (a shop's
   doorway deeper), so that from the side you see the reveal's cheek and lose the far edge of the glass, and from
   below you see the soffit of the head; a sill, a string course, a door's hood and a shop's fascia stand out and
   show their underside. Then light them by the sun as it is in the sky: the reveal's shadow across the top and
   one side of the glass, the shadow under each sill, the line of shade the eaves throw down the wall, a door in
   its own shadow with a lit step. You need the view and the sun in the wall's own frame per fragment (the wall's
   run and its normal; derivatives of what the shader already has will give them) and the sun's direction as a
   uniform (find how the stacks or the ground get theirs). It must hold at every distance the windows are drawn
   at: fade the effect out where a window is a few pixels (`farU`, `farV` are how the windows themselves fade) so
   that nothing shimmers, and measure the shimmer as `reports/agents/groundeye.md` did (frames a tenth of a metre
   apart, the pixels that change).
   Glass is glass: where the preset allows (`reports/agents/shine.md`, `src/gull/view/finish.ts`: a surface under
   0.55 rough takes the sky's mirror on Balanced and Ultra) give the glass its own roughness so that it takes the
   sky and the sun's glint as a car's does, and keep the painted sky for Smooth. Rooms behind: darker, with a net,
   a drawn blind, a lamp at dusk as now; the same window must not repeat down a street.
2. **Roofs a gull can read.** Slate in courses that diminish up the slope where the house is old, each slate a
   little its own colour and lifted at its tail (a normal's tilt and a thin shade line, as `BUMP_GLSL` does for
   walls; the courses fade to their mean before they alias); the kinds a Devon town has (`docs/1967/fabric.md`,
   and say what you add to it): clean blue-grey slate, old slate slurried with cement wash, the odd roof in
   asbestos sheet or corrugated iron on a shed or a store, clay tile where the outline already draws it
   (`terraceRoof`); ridge tiles and hips bedded in mortar, lead in the valleys and round the stacks (the stacks'
   own shader has theirs: make the two meet), a verge at each gable, moss and lichen by aspect (north and under
   trees), a patch of newer slate here and there, rust below an iron fixing. At the eaves, a gutter and its
   shadow and a fascia painted in the house's joinery colour: in the shader on the wall's top course, or as thin
   geometry in item 4, but not by moving the roof (see "What is solid").
3. **No blank wall, and walls that have weathered.** By rule from what the builder knows of each wall (street or
   not, a party wall or a free one, its length, its storeys, whether another building stands within a metre of
   it), give side and rear walls what such walls had: a landing window, a small larder or scullery light, a back
   door, a pipe from the eaves to a gully and a soil stack (painted in the shader with their shadow: thin
   uprights are cheap there), a blocked window on an old gable, a small light in the gable's peak. Party walls
   and walls a metre from a neighbour stay blank. The audit (`tests/fabric/facadeAudit.test.ts`) counts doors and
   windows and where they fall: run it before and after and explain every figure that moves; a new opening must
   never be cut by a corner or the ground, or stand on a wall inside another building.
   The surface: limewash and paint that has thinned in patches, a render patch, hairline cracks from the corners
   of openings, damp and green at the foot of a wall that faces north or stands in an alley, soot above a stack's
   side of a gable, a tarred or painted plinth band where the street is level, more difference between neighbours
   inside the 1967 palette (not a brighter palette). Rubble, brick and slate-hanging get the same care at 25 m:
   courses that read, not noise. Do not change how bright the town is as a whole: that is the lead's (tone was
   set with the water on 24 December); if you think the walls are too white, show a pair and put it as a decision.
4. **The small things, near only.** Within about 45 m of the camera, from a pool of instances that follows the
   gull (the fleet's deck gear does this: `src/render/afloat/nearDetail.ts`), drawing only: cast-iron gutters,
   hoppers and downpipes, sills and doorsteps where item 1's painted ones meet the eye too closely, a hood over
   a door, a boot scraper, an area's railings where a house stands back, a pair of milk bottles on one step in
   five, a dustbin and a coal bunker at a back door, a line of washing across a back yard that moves in the wind
   as the flags do (`CLAUDE.md`, "A flag is flown") and hangs still under reduced motion. Seeded by the building's
   number (`k`), never by its place in a list. Nothing of it is solid, nothing of it is in a road or on a path
   people walk, and nothing hangs in the air: test each kind on the real town
   (`tests/fabric/realData.ts`) as `tests/gull/additions.test.ts` and `monuments.test.ts` do.
5. **The far town.** From the Kingswear side and from 300 m up, the town should read as terraces stepping up a
   hill in slate and cream with dark windows, not as white boxes: check D54 in `reports/backlog.md` (windows at
   400 m on Smooth) and do the cheap thing it recommends if it now helps: darken a far wall by its share of
   window, and let a far roof keep its kind's colour.

Kingswear and the landmarks' plain walls use the same builder and shader and gain by the same work; look at both
before you hand back (Fore Street, the Square, the College's ranges, the Custom Houses' fronts whose windows are
geometry and must not get painted ones under them).

## What is solid: nothing of yours

The gull stands on these roofs and the bake has every one of them; twenty scripted flights land on them.

- **You do not bake**, you do not commit a file under `public/geo/`, and nothing of yours should need a bake: no
  wall, roof, stack, bay or dormer moves, grows or is added. `npm run bake:diff` is the lead's; your test is that
  the builder's solid meshes are what they were: write `tests/fabric/housesSame.test.ts` that hashes the positions
  of the town's wall, roof and stack meshes on the real town before your change (record the figure from the
  starting commit) and holds it after. Attributes, colours and normals may change; positions may not.
- If something you want needs geometry that would be solid (a real eaves overhang, a rear lean-to), do not build
  it: describe it in your report with a picture of the fake and a count of the houses, as a decision for the lead.
- A shader that does not compile draws no houses at all and only warns (`CLAUDE.md`, "A shader that does not
  compile fails silently"): after every shader edit look at a picture and read the log for "Shader Error" and
  "not valid". GLSL ES 3's reserved words are listed there. A number written into GLSL from a TypeScript constant
  is a float literal (`toFixed`).

## What it may cost

- **Triangles:** items 1, 2, 3 and 5 add none. Item 4's pool: 60,000 on Balanced, 20,000 on Smooth, at the
  densest street. The `budget` suite's caps are close in the town (`docs/perf/budget-after.md`; Smooth's town
  roofs are at 3.55 of 3.65 million): run it before and after on your own build and give both tables; you raise
  no cap.
- **The frame:** the wall's shader is already the dearest thing in a street on a software renderer, and Smooth is
  what a school laptop runs. Time it: the mean of 20 frames at three fixed eyes (a street, a gull's 25 m over
  roofs, the far town), before and after, on Smooth and on Balanced, alone on the machine as far as you can tell
  (say what the load was). Smooth may cost a twentieth more and Balanced a tenth: put the dear parts (the view's
  parallax, per-slate work) behind the preset, and keep Smooth's version the cheap one that still has the
  shadows, which are most of the gain.
- **The load:** no new texture file; what you need is worked in the shader or drawn once into a small canvas at
  load (say how long it takes: `node tools/measure-load.cjs <url> 3` before and after).

## History

`docs/1967/fabric.md` is the research the walls and roofs were drawn from, and `docs/1967/landmarks-audit.md` the
listed houses'. `britishlistedbuildings.co.uk` and `en.wikipedia.org` can be fetched from this machine if you need
what a Devon roof or wall was (no project or personal detail in a request; a generic client name; read for what
each thing is: no text, plan or picture copied). Add what you learn and how sure it is to `fabric.md`. June 1967:
no uPVC, no satellite dish, no roof window of the modern kind, no solar panel, no pastel "seaside" repaint (the
palette in `facade.ts` is the research's, with its shares: keep the shares).

## Pictures and the hand-back

Fixed eyes, before and after, on Balanced and Smooth, and the three marked * on Ultra too (thin dark things on
bright walls read differently there). JPEG, 960×540, in `docs/screenshots/houses/`, with a contact sheet of the
befores and one of the afters. In free flight, `S` being the review's helper (`tools/review10/pieces.cjs`,
`tools/review9/mk.cjs`: `S.road(a, b)` is an eye 1.8 m over the road at `a` looking at `b`, `S.roadAir` 25 m over
it, `S.cam2(eye, target)` a free eye in metres east, north and above datum):

| Eye | How |
| --- | --- |
| Foss Street * | `S.road([-441, 418], [-449, 500])` and `S.roadAir([-436, 400], [-450, 490])` |
| Victoria Road | `S.road([-470, 398], [-560, 370])` and `S.roadAir([-455, 405], [-560, 368])` |
| Higher Street | `S.road([-382, 262], [-376, 228])` and `S.roadAir([-383, 275], [-374, 225])` |
| Clarence Street | `S.road([-415, 588], [-340, 660])` and `S.roadAir([-425, 575], [-340, 670])` |
| Newcomen Road and Southtown | `S.road([-352, 172], [-368, 110])`, `S.road([-322, -35], [-300, -140])` |
| The roofs * | `S.cam2([-250, 250, 60], [-450, 380, 5])` and `S.cam2([-330, 330, 32], [-450, 420, 8])` |
| The town from the river * | `S.cam2([-200, 330, 14], [-380, 360, 8])` |
| The town from Kingswear | `S.cam2([60, 80, 30], [-380, 360, 10])` |
| One house and one roof near to | choose them; 6 m from a front in raking sun, 8 m over a roof |
| Kingswear | `S.road([30, 48], [44, 63])` and `S.cam2([-40, 140, 25], [40, 60, 5])` |

Take each street at two suns (the opening sky and File 4's evening: `S.sky()` in `tools/look3/helper.js` pushes
the sun for a frozen script) so that the shadows are seen to move with it, and one at night with the windows lit.

Run type check, lint, `tests/fabric/` (each file alone; `facadeAudit` and `hillCut` are long), your own tests,
`tests/gull/finish.test.ts`, `tests/gull/signsFit.test.ts`, `tests/gull/listed.test.ts`,
`tests/gull/shadowCull.test.ts` and the `budget` suite, and say what each said.

`reports/agents/houses.md` as `dec14.md` sets out, with: each numbered item built or not; how each is worked and
what it costs (frame times, triangles, the load); the audit's figures before and after; before and after pictures
by eye; what was read and what is assumed; every `// handoff:`; what still reads as a model and why; D305 to D309
as rows for `reports/backlog.md` (what you built, what you recommend); and a paragraph for `CLAUDE.md` ("A wall's
openings have depth, and …") that the lead can paste. The backlog's row for this request is O-103: write it.
