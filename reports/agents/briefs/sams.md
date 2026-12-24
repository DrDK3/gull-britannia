# Brief: the missile batteries at full fidelity (agent sams)

Branch `agent/sams`, preview port 4385, decisions D300 to D304. Read `CLAUDE.md` and `reports/agents/briefs/dec14.md`
(the rules of the machine, how to verify and hand back: all of it binds) first, then `docs/1967/sam.md` and the three
reports of the agents who built the batteries: `reports/agents/battery.md`, `volley.md` and `launchers.md`.

- Your ground: `src/render/battery/` (split `index.ts` into files as you need), `src/gull/view/samView.ts`, the
  batteries' part of `docs/1967/sam.md`, their tests (`tests/gull/battery.test.ts`, `samPractice.test.ts`,
  `samWake.test.ts`, `samCrew.test.ts`) and a `tools/sams/` of your own. `src/gull/game/battery.ts` is the plan both
  the drawing and the solids are made from: read the last section of this brief before you touch it.
- Not yours: the crews' figures (the street's people: agent `standing` is in `src/render/people.ts` and
  `population.ts` now), the garrison's lorries (`src/render/period/vehicles.ts`), the sounds, the play
  (`samPlay.ts`, `samPractice.ts`: what a battery does when a gull passes stays exactly as it is).

## Why

The owner, 25 December, in their own words:

> please improve graphic fidelity of SAM sights and Dartmouth buildings

("Sights" is the sites: the two batteries. The buildings are another agent's.) The owner asked for the batteries on
15 December ("historically accurate Russian surface to air missile batteries in strategic locations"), then for them
to come to life with test firing, then for a more realistic alarm: this is the fourth time they have looked at them,
so they are a thing the owner flies to. They were drawn on 15 December from the kit of that week: cylinders and
boxes, 15,700 triangles for the whole hill site and 10,100 for the park, before the helicopters, the jets, the
ships and the fleet were redrawn as lofted bodies with cut-in paint. Beside a helicopter of 40,000 triangles
standing over the river, a missile that is five cylinders with twelve rectangular plates for fins is the oldest
thing in the sky's business. A stranger who flies up to a battery should see a missile site of 1967 that could be
a photograph's subject: that is the standard, and the helicopters (`src/gull/view/heliModels.ts`), the jets
(`src/gull/view/jetModels.ts` or where `reports/agents/jets2.md` says) and the ships (`src/render/afloat/shipwright.ts`)
are how it was reached elsewhere. Read how they did it before you draw.

## What a gull sees today (the lead's pictures, 24 December, Balanced)

In `reports/agents/briefs/sams-before/` if the lead has added them by the time you start; take your own "before"
set first in any case, of every piece from 6 m, 25 m and 80 m and of each whole site from the air, on Balanced and
on Smooth, and keep them: your report shows each piece before and after from the same eye.

## What to do, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Every piece keeps its place, its
size and its bearing in the plan; this is a redraw, not a new layout.

1. **The missiles.** The V-750 on the hill's six launchers and two transloaders, the V-600 in the park's four pairs:
   lofted bodies (an ogive nose with its fuze aerials' bands, the sustainer, the interstage, the booster with its
   nozzle seen from astern), fins with their true plan and a section that has thickness at the root and an edge at
   the tip (the booster's big cropped deltas, the sustainer's wings, the small noses' canards, the control surfaces
   as separate panels), the launch lugs that sit on the rail, cable ducts along the body. Paint cut into the skin,
   not hung over it: bands, an invented stock number in stencil digits, a practice round still told from a live one
   at a glance as it is today (`practice` in `missileMesh`). No real unit's marking and no real serial.
2. **The launchers.** The hill's single-rail launcher (the plan's `SM63`) and the park's twin (`P71`): the cruciform
   base and its four outriggers with screw jacks and pads on the ground, the turntable and its ring, the cheeks and
   trunnion, the launch beam as the girder it is with its rail and its end stop, the elevating ram and its cylinder,
   the blast deflector, the cable drum and the junction box with the cables into it, a step and a hand wheel. They
   train and lift with the practice driver exactly as now (`buildLaunchers`, `PracticeDrawn`: the parts that turn
   stay separate from the parts that stand; the missile rides its beam). Nothing new may be drawn where the beam or
   a missile sweeps as it trains right round and lifts to its top elevation: test it.
3. **The radars.** They are what makes a site read as a missile site from 200 m. The hill's fire-control radar on
   its cabin (two trough aerials, one lying and one standing, as ribbed troughs with their feeds and frames; the
   command dish and the two narrow-beam dishes with feed horns and stays; the turntable under it all) and its
   early-warning radar (a lattice mast with guys and an array of Yagi aerials whose elements are thin and many: the
   low preset may halve them, as now). The park's guidance radar on its trailer (the large dish, the two troughs
   set at an angle to one another, the command aerial, the camera's box) and its search radar on a van (two
   elliptical mesh reflectors one over the other with their feed horns on booms: mesh you can see sky through, by
   alpha test or drawn wires, not a solid plate). What turns today turns (`updateBatteries`, `P12_TURN`); under
   reduced motion nothing does.
4. **Cabins, vans, generators, transloaders.** Trailers on their wheels and landing legs with drawbars, chocks,
   doors with handles and steps, hatches, louvres, cable panels with the cables plugged in, roof ventilators, a
   ladder; generators with radiator grilles, exhaust stacks (a little heat haze or smoke from the one that runs is
   yours to decide: honour reduced motion), fuel drums beside them and the samovar where it is; the transloader as
   a semi-trailer with its cradle, the missile lashed on it under a canvas cover drawn back from the nose, its
   tractor where the plan stands one. Wheels are round with tyres that have a tread's shoulder and hubs with nuts,
   as the fleet's are (`src/render/period/vehicles.ts`: use its wheel if it can be used from here without moving
   it).
5. **The ground they stand on.** Revetments as banks of earth with a rounded crest and turf that is worn at the
   mouth, not two courses of boxes with hard edges (the solid stays the plan's boxes: draw over them, inside the
   tolerance in the last section); the park's sandbags as bags laid in bond, sagging, some split; the track with
   ruts where wheels go and worn turf where boots go; the cables as runs that lie on the ground with slack in them,
   in a board trough where they cross the track; duckboards at each cabin's door; a fire point (red bucket, sand
   box, shovels on a rail); a camouflage net on poles over the hill's cabins (see-through: alpha test; it must not
   hide the radars from the air, and it is drawing only: a gull flies through it; say if you would rather it were
   solid); the wire with concrete posts cranked at the top, three strands that sag and a coil along the foot, the
   gate's pole with its counterweight and the sentry's box beside it. The gate's board keeps its words
   (`gateBoard`; `docs/signs.md` is the register: run `tests/gull/signsFit.test.ts` after anything you do near it).
6. **Seen from far.** A site is first seen from 300 to 600 m as a gull crosses the town or comes over the hill.
   Three levels: near (to about 90 m) everything; middle (to `FAR_M`) the shapes without the small work, with the
   radars and the missiles still plainly themselves; far, as now. No level may pop: take frame pairs across each
   switch and look. The park's site is seen from the North Embankment, the river and File 4's ground at Sandquay;
   the hill's from the castle road and from the air.

## Triangles and the frame

The whole hill site may spend up to 140,000 triangles in its near level on Balanced and the park's 90,000, a third
of that on Smooth, and its middle level a fifth of its near. Those are ceilings, not targets: spend where the eye
goes (missiles, launch beams, radars), not on the underside of a trailer. Instance what repeats (six launchers,
eight wheels a trailer, a hundred fence posts, every sandbag). Raise the caps in `tests/gull/battery.test.ts` to
what you built plus a tenth and say so. Run the `budget` suite (`npm run e2e -- --only budget`, on your own build,
waiting your turn for the browser) before and after and give both tables: no cap of that suite is to be raised by
you; if a view goes over (File 4's opening looks up the river from Sandquay, 370 m from the park; free flight's
views over the North Embankment), cut the middle level until it does not, and say which view was nearest its cap.
`docs/perf/budget-after.md` is the law there. Matt paint is matt (`CLAUDE.md`, "A matt surface takes no mirror of
the sky"): a missile's skin, a cabin's side and a net are 0.85 and over; only glass and a polished ram shine.

## History

`en.wikipedia.org` can be fetched from this machine (send no project or personal detail in a request; a generic
client name). Read the articles on the two systems, their radars and their missiles **for what each thing is**: no
text, plan or picture is copied, no file downloaded into the repository. `docs/1967/sam.md` records what was read
and how sure each drawn thing is (E from the record, A assumed, the game's own): keep that table true as you redraw,
and where you draw from memory of photographs, say so, as it does. June 1967 is the date: nothing of the 1970s
(the four-rail launcher, later radars) however good it would look. No real unit, no real person, no real serial.

## What is solid, and the bake (read before touching `battery.ts`)

The gull meets the plan's boxes and posts (`pieceSolids`, `batteryList`: the bake's `battery` list) and stands on
them: a launcher's base, a cabin's roof, a revetment's crest, a missile on its rail (the practice driver's movers).
Three rules:

- **You do not bake**, and you do not commit a file under `public/geo/`.
- What you draw must be what is solid there, to 0.15 m, wherever a gull can stand or strike: a roof drawn 0.3 m
  over its box is a gull standing in the air. Fit your drawing to the plan's figures; where a true shape cannot be
  drawn inside them (a cabin that should be taller, a revetment's crest that should be rounder), change the plan's
  figure in `battery.ts`, in a commit of its own that says "bake", and list every such change in your report with
  the piece and the old and new figure: the lead bakes with the scripted flights in hand. Keep that list short.
  Nothing may grow taller than `tests/gull/battery.test.ts` allows under the jets and the helicopters.
- New thin things (aerials, the net's poles, the fire point, the sentry's box, fence posts) are drawing only unless
  a gull would plainly land on them; one that should be solid is a post or a box in the plan, with the same rule.

A written test for each item: the missile's fins have area and thickness and none is a rectangle; the launcher's
swept volume is clear; every drawn top a gull can stand on is within 0.15 m of its solid (cast rays down through
the near level's meshes over each solid's top, as `tests/gull/vessels.test.ts` and `bayards.test.ts` do); the three
levels' triangle counts; nothing drawn below the ground or hanging over it (`battery.test.ts` has the pattern).

## Pictures and the hand-back

Before and after from the same eyes, on Balanced and Smooth, and the two whole-site views on Ultra (thin pale
things on a bright ground read differently there), in `docs/screenshots/sams/` as JPEG at 960×540; a contact sheet
of the befores and one of the afters; frame pairs across each level switch; a launcher trained and lifted with its
missile, and a practice round leaving it (`reports/agents/launchers.md` and `tests/gull/samPractice.test.ts` show
how a waking and a firing are brought on). After any shader edit
look at a picture and read the log for "Shader Error" and "not valid". Run type check, lint, the four tests named
above, `tests/gull/signsFit.test.ts`, `tests/gull/finish.test.ts`, `tests/gull/jets.test.ts` and
`tests/gull/helicopters.test.ts` (their clearances over the sites), each alone, and say what each said.

`reports/agents/sams.md` as `dec14.md` sets out, with: each piece before and after; what was read and what is from
memory; triangles by level and preset; the `budget` tables; every plan figure changed (for the bake); every
`// handoff:`; what is still below the standard; D300 to D304 as rows for `reports/backlog.md` with what you built
and recommend; and a paragraph for `CLAUDE.md` ("The missile batteries are …") that the lead can paste. The
backlog's row for this request is O-102: write it.
