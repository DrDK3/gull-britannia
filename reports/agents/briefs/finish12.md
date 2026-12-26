# Brief: night windows, small stone and loose ends after the twelfth review (agent finish12)

Branch `agent/finish12`, preview port 4385, decisions D386 to D390. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then the twelfth fresh-eyes review, `reports/reviews/fresh-eyes-2026-12-26-twelfth.md` (all of it; section 5,
"By evening and by night", section 6, "The sittings' own lists", and findings H-12, H-15 and H-16 are yours;
its pictures are in `docs/screenshots/review-12/` and its eyes in `tools/review12/`), then the reports of the
sittings whose mechanisms you will use: `reports/agents/houses.md` and `houses2.md` (the wall's plan; the small
real things near the gull; depth behind shop glass), `reports/agents/fronts.md` (the landmarks' lit panes and
the near level), `reports/agents/trades.md` and `trades2.md` (the goods' sheet), `reports/agents/ground7.md`
if it is there, or the header of `src/render/ground67/shelves.ts` (the shelves' faces), and
`reports/agents/kingswear6.md` or the comments at `spittis` in `src/render/fabric/listed.ts` (Spittis Park).
The paragraphs of `CLAUDE.md` that begin "A shop is a shop by rule, and its window is drawn in the wall's
shader", "A house whose trade the record names", "A house on a hillside stands on a shelf cut for it", "A matt
surface takes no mirror of the sky", "A listed house is one line in a table" and "A shader that does not compile
fails silently" are the rules you work inside.

- Your ground: what a lit window and a lit shop look like at night in the wall's shader
  (`src/render/fabric/facade.ts`: `winLit`, `litCol`, `shopLit` and the lines that set them, and nothing else
  of that shader: agent `walls12` is at work in the rest of it), the landmarks' lit panes
  (`src/render/landmarks67/surfaces.ts`, `paneColour` in `src/render/landmarks.ts`), the Butterwalk and the
  Pannier Market after dark (`src/render/landmarks67/butterwalk.ts`, `market.ts`), the goods' sheet
  (`src/render/fabric/goods.ts`), the shelves' faces (`src/render/ground67/shelves.ts` and its paint in the
  terrain's shader), Spittis Park's front walls, gateposts and steps (the `extras` of its line in
  `src/render/fabric/listed.ts`), the small things near the gull (`src/render/fabric/nearPlan.ts` and what
  draws it), tests of your own in `tests/fabric/` and `tests/gull/`, `tools/fronts/`, `tools/houses/` and
  `tools/review12/` for pictures, a folder `docs/screenshots/finish12/`, and your report.
- Not yours: anything solid (you bake nothing and nothing you draw is solid); a wall's windows, doors and
  walling by day (`walls12`); roofs, stacks and what stands at Townstal (`roofs12`); the four blocks, the sheds
  and the yards' moss (`blocks`); `TRADES_1967` and which house is a shop; words for the player; the game in
  `src/gull/game/`.

## Why

The owner asked: "Please maxise graphic fidelity and accuracy of all buildings in the game." A stranger then
reviewed the buildings alone. File 6 is played at night, and its verdict on the night was: "One flat near-white
pane, every one alike: no curtain, no lamp, no yellow one and no dim one", a lit shop "a solid white slab with
nothing in it", and "the Butterwalk and the Pannier Market are black boxes: the two best buildings of the old
town have no light on or in them". By day it named a handful of small things that give the model away near to,
each of which is a paint or a few pieces and none of which is solid. They are this brief.

## What to do, in this order (surest first; a commit for each)

1. **A lit window is a room (H-15).** By the window's own number (the wall's shader already has a number for
   each opening: use it, add no attribute): about one in three has drawn curtains, in one of a few dull colours
   (the light comes through them, with a darker line where they meet); about one in four is dimmer (a landing, a
   lamp at the back of the room); the rest are the warm amber the Royal Dart's panes already have, a little
   uneven from top to foot. Glazing bars stay dark against the light. A lit shop shows its goods as dark shapes
   against its light, not a white sheet (the goods' tile is already sampled there: let the light pass round it).
   The evening (File 4's hour) was judged good: do not spoil it. Look at File 6's own perches at its own hour
   (`night_*` in the review) and at `night_victoria_perch`, `night_butterwalk_foot` and `night_kwsquare_perch`
   before and after, on Balanced and on Smooth. The emissive term must stay cheap on the low preset: no loop,
   no new texture, no new program.
2. **The Butterwalk and the Pannier Market at night.** A lamp under the Butterwalk's arcade (a glow on the back
   wall and the paving of the walk, and the shop fronts under it lit like any lit shop), and lit panes in a few
   of its upper windows by the landmarks' own mechanism (`fronts`' lit panes); the market's gate lamp and a few
   lit windows in the Court House and the ranges. Drawing only; a lamp is a glow sized as the jets' lamps are
   (`glowPoints`) or an emissive piece in the landmark's own mesh, not a new light in the scene (a light costs
   every material a recompile and the low preset a frame). D386: how many of the Butterwalk's upper windows
   are lit (they were offices and flats: a guess).
3. **Spittis Park's front walls (H-16).** "Plain grey card near to (`spittis_foot`)", on "the best new street
   in the game". Give the front walls, gateposts and steps a roughcast or rubble face and a coping line through
   the kit's own surfaces (`KIT_FACE`, the dressed surfaces `fronts` named), as Kingswear's roadside walls have.
   Their shape does not change (they are solid: a bake you do not have).
4. **Grey teeth on the hills (H-12).** Where a shelf was cut behind a house the face is painted as a rubble wall
   on the terrain's own facets, and from across the river the 4 m grid shows as a row of sharp grey triangles
   (`spittis_perch`, `clarence_perch`, `kwhill_perch`). Make the far reading the hill's own: beyond a distance
   the wall's paint fades to the earth and grass about it (or the wall's colour comes down to a weathered
   brown-grey with weeds at head and foot), and the saw's edge is softened by the paint's own mask rather than
   by moving a vertex (the ground is solid). Near to, the wall stays a wall. Pictures from the three perches
   before and after, and from a street beside one.
5. **Shop goods at half their colour.** "Goods in shop windows are bright flat tiles … the loudest thing in
   Foss Street (`c_hall`)": bring the goods' sheet's saturation and brightness down behind glass by day (in the
   shader's sample or in the sheet, whichever keeps the low preset as it is), so that a window reads as glass
   with things behind it. Retake `c_hall`, `c_shoprule` and the trades' own eyes (`reports/agents/trades2.md`).
6. **Loose kerbs and slabs.** "Slabs lie alone on the ground in seven of my pictures (`c_church`, `c_hall`)":
   at the Pannier Market's corner (−480, 385), by the Flavel church and in Clarence Street the pavement's near
   pieces stop short or lie in the road. Find the rule that leaves them (houses2's report names it) and either
   carry the pavement to the corner or take the orphan pieces out: a kerb or a slab is drawn only where the
   pavement under it is drawn.
7. **The chemist's word on Smooth.** Under the Butterwalk on the low preset CHEMIST is faint (the lead saw it
   on the trades' sheets); the lead has since added WOOL SHOP on No. 8 in its own colours. See both at the
   distance a gull reads them on Smooth and mend what is faint (contrast, or the distance the level goes away).
8. **If time is left**: the next worst thing you see at night or near to that is a paint and not a shape. Say
   what it was and show it.

## Rules for every commit

- **Nothing solid moves, and every commit's message ends "bake: none".** Prove it:
  `tests/fabric/housesSame.test.ts`, `tests/gull/solids.test.ts`. Also, each alone:
  `tests/fabric/facadeAudit.test.ts`, `trades67.test.ts`, `shops.test.ts`, `hillCut.test.ts`,
  `tests/gull/listed.test.ts`, `signsFit.test.ts`, `nearThings.test.ts`, `fronts.test.ts`,
  `landmarks67.test.ts`, `oldtown.test.ts`, `kingswear4.test.ts`, `finish.test.ts`, and any test of the
  shelves' faces.
- **The low preset has almost no room before the title**: 7,684,814 vertices of a 7,730,000 cap and 55 programs
  of 56 (`gate` suite), and the landmarks are within 100 triangles of their cap of 55,000
  (`tests/gull/landmarks67.test.ts`). Add no material, no program and no light. Two other agents share the
  45,000 vertices free: you may use 5,000; a piece that needs triangles in the landmarks' mesh saves them
  elsewhere first. Raise no cap. Run `npm run e2e -- --only budget` and `-- --only gate` before you hand back
  and give their figures before and after, and the load's (`tools/measure-load.cjs`).
- **A shader edit is looked at at once** on Balanced and on Smooth (a program that does not compile draws
  nothing, and the page only warns), and the frame's time at File 6's opening is measured before and after on
  Smooth (`tools/budget.cjs`; `tools/fronts/shots.cjs` with `TIME`).
- **Look after every change** by day, at File 4's evening and at File 6's night, from the street and from a
  gull's height, on Balanced and on Smooth, and once on Ultra. Pictures before and after from the same eye, and
  every picture the review took of the thing you mended, retaken.
- What is a record and what is a guess is said in the file beside the thing and in your report. No words for
  the player, no real person's name, no firm, no brand.
- No download, no install, no new dependency. If a command is refused, stop that line of work and say so in the
  hand-back; do not work round it.

## Verify and hand back

Type check (it reads the tests), lint, your tests and the ones above, each alone with its count; a build;
pictures before and after, kept small in `docs/screenshots/finish12/`. Commit and push after every checked
step. Report in `reports/agents/finish12.md`: each part as done, changed or left and why; the proof that nothing
solid moved; the figures of the budget, the gate, the frame's time and the load before and after; the tests run
with their counts; rows D386 to D390 in `reports/backlog.md` for anything the owner must decide (built as you
recommend, recorded as open); what you still see as a model; every `// handoff:`; and a paragraph for
`CLAUDE.md` at the foot of the report (the lead adds it).
