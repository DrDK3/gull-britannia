# Brief: the eleventh review's ground (agent ground11)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds; its list of the owner's requests is history), then the eleventh review,
`reports/reviews/fresh-eyes-2026-12-24-eleventh.md` (the table of places walked at 1.8 m, and its rows C-9, C-11,
C-14, C-17, C-18 and C-20), with its pictures in `docs/screenshots/review-11/` (`walk_coronation_3`,
`c04_embankment_people`, `walk_anzac_1`, `walk_anzac_perch`, `walk_castle_2`, `walk_kwfore_2`, `walk_kwsquare_1`,
`walk_kwsquare_2`, `k17_fore_street_up`). Then the reports of the rounds you build on: `reports/agents/ground10.md`
(Fore Street's wall and corner, loose paving), `reports/agents/groundeye.md` and `docs/1967/groundeye.md` (paving,
gravel and yards at a gull's eye; the New Ground made gravel), `reports/agents/hollows.md` (the roads' rules by
name), `reports/agents/castleway.md` (St Petrox's cut yard), and `docs/1967/ground.md`.

- Branch: `agent/ground11`. Preview port: 4357. Scratch: the path the lead gives you.
- Your ground: the ground's paint and grain (`src/render/ground67/`, `src/render/green/`,
  `src/render/layout67/ground.ts`), the roads' pavements and kerbs (`src/render/roads.ts`), the fixed parking plans
  (`src/render/period/street.ts`: `FLOAT_BAYS` and `FERRY_QUEUES` are the model), Kingswear's walls and the Royal
  Dart Hotel as drawn (`src/render/landmarks67/kingswear*.ts`, `kingswearPlan.ts`), St Saviour's ground
  (`src/render/landmarks67/churches.ts`, `churchPlan.ts`), and their tests. Agent `houses2` is at work on the
  town's walls and roofs (`src/render/fabric/`, `roofscape.ts`, the Royal Castle Hotel, the Butterwalk, the Pannier
  Market, and small things on a house near the gull): do not edit those files. The people's plan is yours only
  where item 5 says.
- Decision numbers: yours are D322 to D326.

## Why

The owner asked for a best-in-class game on a real, solid Dartmouth of 1967, and has twice asked that every road
and path be checked. The eleventh review walked the two towns at a person's eye and found the houses now ahead of
the ground they stand on:

> Half an acre of bare brown earth where the kvass stands. Our own note has "rolled gravel with grass at its
> edges", and a car park; there is neither gravel nor a car. […] The ground under the church is crumpled: steps
> that lead to tilted slabs, pieces of kerb in the air. […] The Royal Dart Hotel shows the Square a blank side:
> nine plain windows, no door, no name on that face.

Judge every item by: would a stranger walking or flying low past this place take it for a real place of 1967?

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Before-and-after pictures of
every item from the review's own eye and from a low gull's, on Balanced and on Smooth.

1. **The New Ground is a car park of 1967 (C-9).** About (−400 to −289, 474 to 566), beside the North Embankment.
   It was made rolled gravel on 22 December (`src/render/ground67/areas.ts`, `grain.ts`), and from 1.8 m it still
   reads as bare brown earth. Two things:
   - *The ground.* Make it read as rolled gravel near to: stones that hold at 2 m and do not shimmer at 60 m, wheel
     tracks in and out by its lanes, worn pale where cars stand and turn, puddles' dull dark patches, grass and
     weed only at its edges. Drawing only, in the ground's shader: say what it costs on Smooth (the shader gains no
     texture fetch without a figure), and look at a picture after every shader edit.
   - *The cars.* A dozen to sixteen cars of the town's own fleet parked in two or three loose rows, as a fixed plan
     (the mechanism of `FLOAT_BAYS`: on no stream, the same on both presets, each on the ground as drawn). **A
     parked car is solid: this is a bake, which only the lead does.** The 58 moving vehicles and the kerbs' parked
     cars are seeded picks over the roads: your plan must not change the number of those draws or which roads are
     driven, or the whole town is re-dealt. Every car keeps clear of what already stands there: the kvass barrel
     and its queue at (−281, 549), the road gang at (−358.5, 514.5), the warning siren at (−342, 524), Punch and
     Judy at (−347, 483), the chess tables at (−287, 476) and the bust at (−277, 487) (`ADDITION_PLACES`,
     `ADDITION_FOLK`, `src/gull/game/additions67.ts`: 2.5 m clear of every solid and every person), the people the
     crowd's plan stands there and their benches (`StreetLife.standAt` must be told of the cars, as it is of the
     tank's reach; **no bench may move**: `tests/gull/townsfolk.test.ts`, `streams.test.ts`), every walker's route,
     and the tank's round with its hull's reach (`TankPatrol.sweep`). `tests/gull/additionsStreet.test.ts` holds the
     additions clear of "what is parked": it must pass, and you add the like for your cars.
2. **The ground before St Saviour's (C-11).** About (−390, 338), in Anzac Street: steps that lead to tilted slabs
   and pieces of kerb in the air. Find which rules make it (the roads' corridor and kerbs against the church's own
   ground; the hill cut; a pavement drawn on one piece only) and give the church one paved apron at one level with
   its steps down to the street, the kerb whole round it. A churchyard wall or railing only if a source says so
   (`docs/1967/churches.md`; `britishlistedbuildings.co.uk` is reachable: read for what each thing is, copy no
   text). **The ground is solid: a bake for the lead**, and Files 1, 2 and 3 play over this church: its roof perch
   at (−396, 346) and its tower do not move, and nothing new stands more than 1.2 m over the ground there. A rule
   for the ground goes in both places it is made (`src/render/dart.ts` and `tests/fabric/realData.ts`).
3. **The Royal Dart Hotel's face to the Square (C-18).** About (15, 36) in Kingswear: nine plain windows, no door,
   no name. Give that face a door with its step and hood and the hotel's name on a board or in painted letters,
   after the building's list entry and whatever a source shows (say plainly what is a guess: D322), by the rule of
   "A house's storeys are counted from its street" (`boardFoot`, `innBoard`). Drawing only, nothing more than
   0.14 m proud of the wall unless you say "bake". And the queue before it stands in rank: vary the spacing, the
   facing and the stance of that one queue on its own place's stream (`placeRng`), so that it is a queue of people
   and not a file of soldiers; **no bench moves and nobody elsewhere moves** (`streams.test.ts` is the proof).
4. **Kingswear's upper Fore Street (C-17).** About (128, 118): a retaining wall of grey blocks as big as suitcases,
   a sheet of corrugated iron let into it, bare earth at its foot and a car's wheels at its top edge. Give it the
   stone of the lower wall that `ground10` drew (coursed, a coping, the ends with a face), close the gap, and carry
   a pavement or a gravel margin to its foot. If the wall's face or top moves it is a bake: say so, and keep the
   trains' rule (nothing within 2.5 m of a running road's centre line to 4.2 m above the rail).
5. **The kerb at the foot of Fore Street (C-20; B-13's remainder).** About (52, 62): the paving is whole now, and
   the kerb still breaks with a black hole behind the crossing's post. Close the kerb round the corner. Nothing
   within the 9.5 m circles round Britannia Crossing's gate hinges changes height.
6. **The slope of paving at the castle (C-14).** About (515, −664), beside the path to the battery: paving slabs on
   a slope steeper than a roof. Find which rule paves it (St Petrox's cut yard's bank, a path's strip, the
   picture's own grey) and make it turf, rock or a stone wall as the place wants. File 6's perches are on the Old
   Battery (540.03, −689.63) and St Petrox's tower (499.55, −648.19): the drawn ground within 6 m of either does
   not move, and paint alone is preferred here.

## What binds you

- **You bake nothing.** Items 1 and 2 are bakes for the lead, and 4 and 5 may be: keep each in commits of its own,
  say "bake: <where>" in your report for each, never commit a file under `public/geo/`, and take the lead's side
  of any file there when you merge. Until the lead bakes, your pictures show the old solids and people's feet are
  the old bake's: say so beside any picture where it shows.
- "The street's solid things must not depend on the preset", "Every place of the people's plans has its own random
  stream", "A building's look is seeded by its number", "A building taken out of a road opens the road, and that
  re-deals the town": nothing you do renumbers a building, moves a bench, changes the driven roads or differs
  between presets. `tests/gull/townsfolk.test.ts`, `streams.test.ts`, `peopleTown.test.ts`, `solids.test.ts`,
  `ferryQueues.test.ts`, `motors.test.ts`, `tankPatrol.test.ts`, `tankStarts.test.ts`,
  `tests/fabric/facadeAudit.test.ts`, `hillCut.test.ts` and `housesSame.test.ts` pass as they are (a test whose
  figure must move because of a car you parked on purpose: say which and why).
- "A matt surface takes no mirror of the sky": gravel, stone, paving and turf at a roughness of 0.85 or more.
- The shader rule: a shader that does not compile fails silently; GLSL's reserved words; a float literal has a
  point. Look at the picture and grep the picture log for "Shader Error" and "not valid".
- The cost: read `docs/perf/budget-after.md`; give the triangles you add and the frame time before and after at
  the New Ground on both presets; the `budget` suite passes on both.
- You add no words for the player beyond the Royal Dart's own name. No brand names, no real people's names.

## Hand back

As `dec14.md` says: `reports/agents/ground11.md` (each item built or not; what changed and by which rule; the
interfaces others need; how verified, with numbers; **which commits want a bake and where**; what still reads
wrong; and "For the owner" with one plain question each), the rows C-9, C-11, C-14, C-17, C-18 and C-20 in
`reports/backlog.md` brought up to date (a row is one line of six parts), your decisions D322 to D326 as rows,
before-and-after pictures in `docs/screenshots/ground11/` on both presets (JPEG, one browser at a time: expect to
queue for it), and a paragraph for `CLAUDE.md` at the foot of your report (you do not edit `CLAUDE.md`). Merge the
lead's branch before your last pictures, push, wait for your last commit's CI run and say what it said.
