# Brief: the walls and roofs that still read as a model (agent sides)

Branch `agent/sides`, preview port 4387, decisions D357 to D361. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then the three houses' sittings' reports: `reports/agents/houses.md`, `reports/agents/houses2.md` and
`reports/agents/storeys.md`, each of which ends with what its author still saw as a model; and `docs/1967/fabric.md`
and `docs/1967/storeys.md`. The paragraphs of `CLAUDE.md` that begin "An ordinary old house takes its walling and
its storeys from its street", "A listed house is one line in a table",
"A shop is a shop by rule", "A matt surface takes no mirror of the sky", "A shader that does not compile fails
silently" and "A building's look is seeded by its number" are the rules you work inside.

- Your ground: `src/render/fabric/facade.ts` (the wall's and the roof's shader), `wallPlan.ts`, `roofs.ts`,
  `depth.ts`, `nearPlan.ts`, `nearThings.ts`, `streets67.ts` (a street's walling only: no `least`, no eaves, no
  exception), the town builder in `src/render/dart.ts` only where it hands a wall or a roof to the fabric (mark
  every change there `// Gull Britannia: (sides)`), tests of your own in `tests/fabric/`, `tools/houses/`.
- Not yours: `src/render/fabric/shops.ts`, `goods.ts` and every `shop` field (agent `trades` is at work on the
  shops' trades and boards at the same time as you: if you must touch a shopfront in the wall's shader, make the
  smallest change and mark it `// handoff:`), `listed.ts` (leave it alone), the landmarks and every building with
  a file of its own (agent `fronts`: `src/render/landmarks67/`, `src/render/landmarks.ts`, `station.ts`,
  `bayards.ts`, `rdyc.ts`, `royalDart.ts`, `noss.ts`, `src/render/sandquay67/`; the Market Inn's door is its),
  the ground, the roads, the people.

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) Three sittings have given the ordinary houses depth in their openings, roofs in courses, small
real things at their doors, and now their streets' storeys and walling. The houses are taller, and what is still
a model shows more for it. A gull sees a town mostly from above and from the side: its side walls and its roofs.
The last sitting's own words: "the big blank side walls, hung with slate and without a window: the back of
Fairfax Place toward the river is the worst, then Duke Street and Clarence Hill"; "sheds and garages keep flat
grey roofs of one tone"; "two flat-topped blocks on the hill are hung with slate from top to bottom and look like
towers of it".

## What to do, in this order (surest first; a commit for each)

**Everything here is drawing only.** Nothing you do may change a height, an outline, a roof's form, a stack, or
anything the bake reads: every commit's message ends "bake: none", and you prove it (below). Where the right
answer is solid (a pitched roof on a flat block, a lean-to, a stack), do not build it: write it down as a row for
a later bake.

1. **Windows in the blank side walls.** A side wall, or the part of a party wall that stands clear of its
   neighbour (above a lower roof, or across a gap), is drawn today without one opening. Give such walls what real
   ones have, sparsely and by the house's number: a stair or landing light, one small sash to a floor at most on
   a long wall, a little attic light in a gable end, now and then a bricked-up window as a shallow recess, and on
   a slate-hung wall the same openings with their slate cut round them. Rules: an opening lines up with the
   house's own storeys (`rows.ts`, the storey lines the builder hands the wall); none is drawn where a
   neighbour's wall or roof covers it, or within 0.6 m of a corner, an eaves or the neighbour's roof line; none
   on a wall shorter than 3 m; a true party wall between two houses of one height stays blank. Start with the
   three places named above (`tools/houses/views.cjs`: `s_fairfax`, the Duke Street and Clarence Hill views) and
   let the rule run over the whole town and Kingswear. `tests/fabric/facadeAudit.test.ts` counts doors, windows
   and storeys out of line: keep it passing and say which of its figures moved and why.
2. **The roofs of sheds, garages and flat blocks.** From the air they are a large share of every picture, and
   they are one flat grey. `roofs.ts` already has kinds (`ROOF.asbestos`, `iron`, `flat`): make each read as what
   it is at a gull's height and near to. Felt in lapped strips with patches and a gutter's stain; corrugated
   sheet with its laps, its fixings' rust and its moss on the north side; lead with rolls; asphalt with standing
   water's mark. Tone, wear and kind by the building's number, so that no two neighbours are alike and nothing
   repeats in a row. The form stays as built.
3. **The two flat-topped blocks hung with slate from top to bottom** (`s_foss`, at the top of the picture, on the
   hill). Find which they are and say so. A street's share of hung slate should fall on houses with a roof over
   it: a flat-topped block takes render or its street's other walling instead (a rule in the walling, not two
   names). If either was in truth a pitched house, write the row for the bake; do not build the roof.
4. **Doors on Smooth are one flat colour**: their panels are not in its shader. Give the low preset's door its
   panels, its letter plate and its step's shade if that costs fragments only.
5. **The first sitting's noise**: pale specks on net curtains and on flaking paint near to (Bayard's Cove,
   `cove_five` in the houses' views; a green door on Smooth). Find the cause and mend it.
6. **About a dozen shop doors stand a bay along** from where they stood before the storeys (the front has more
   floors to fit). Look at each from the street; where the name is no longer centred over the door, or a door
   opens beside its step, put it right. No shop is made or unmade and no trade moves.
7. If time is left: what you yourself see as the next worst thing when you fly the town at a gull's height on
   Smooth, said first in your report before you build it.

## Rules for every commit

- **The budget is nearly spent on the low preset.** On the lead's last run the `budget` suite passed with Smooth
  at 3.57 M triangles of a 3.65 M cap over the town's roofs, 4.07 M of 4.15 M at the Lower Ferry and 3.96 M of
  4.05 M at File 6's opening; Balanced 8.63 M of 8.80 M. So what you add is drawn in the shader, or in the near
  shapes that exist only close to the gull. Run `npm run e2e -- --only budget` before you hand back and give its
  figures before and after; raise no cap. Measure the frame time and the load before and after on Smooth
  (`tools/measure-load.cjs`), and say what a fragment of wall costs now.
- **Look after every shader edit**, on Balanced and on Smooth (`performance`: what a school laptop runs), and
  once on Ultra: a shader that does not compile draws no houses and only warns.
- **Nothing solid moves.** Before you hand back, prove it: `tests/fabric/housesSame.test.ts` unchanged,
  `tests/gull/solids.test.ts`, `tests/gull/listed.test.ts`, `tests/gull/camera.test.ts`, and say that no file
  under `public/geo/` would change (you bake nothing: the lead runs a trial bake).
- A window is glass: under 0.55 rough, and it takes the sky's mirror on Balanced and Ultra as the others do
  (`src/gull/view/finish.ts`). Slate, render, felt, sheet and stone are matt.
- What any one wall or roof looked like in 1967 is **not known**: draw the ordinary thing, by rule, and say in
  your report that it is a rule and not a record.
- No download, no install, no new dependency, no words for the player. If a command is refused, stop that line
  of work and say so in the hand-back; do not work round it.

## Verify and hand back

Type check (it reads the tests), lint, your tests and the ones above; a build; pictures before and after from the
same eye at the same second, from a gull's height and from the street, on Balanced and Smooth (one browser at a
time, taking your turn: `dec14.md`), kept small in `docs/screenshots/sides/`, with the three worst places first.
Commit and push after every checked step: the machine has been restarted three times today. Report in
`reports/agents/sides.md`: each item as done, changed or left and why; the figures of the budget, the frame and
the load before and after; the tests run with their counts; what is a rule and not a record; the rows for a later
bake; rows D357 to D361 for anything the owner must decide; what you still see as a model; and a paragraph for
`CLAUDE.md` at the foot of the report (the lead adds it).
