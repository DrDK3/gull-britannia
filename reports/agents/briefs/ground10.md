# Brief: the tenth review's ground (agent ground10)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the tenth review, `reports/reviews/fresh-eyes-2026-12-23-tenth.md` (§3, the owner's rows O-83
to O-87; §4, "Twelve ways"; §9's rows B-10 to B-13 and B-16), with its pictures in `docs/screenshots/review-10/`
(`k03`, `k04`, `k08`, `k10`, `k17` to `k20` for Kingswear; `r_crowthers_hill_side`, `r_crowthers_hill_air`,
`r_clarence_street_air`, `r_kw_church_hill_air`). Then the reports of the rounds you build on:
`reports/agents/hollows.md`, `reports/agents/groundeye.md`, `reports/agents/shade.md`, and
`docs/1967/kingswear-third.md` for the wall.

- Branch: `agent/ground10`. Preview port: 4361. Scratch: the path the lead gives you.
- Your ground: Kingswear's retaining wall under Fore Street as drawn (`src/render/landmarks67/kingswear.ts`, the
  loop over `retainingWall`; `src/render/layout67/kingswearFormation.ts` for its plan), the roads' pavements at
  the foot of Fore Street (`src/render/roads.ts`), the ground's paint (`src/render/green/`,
  `src/render/ground67/paint.ts`, `src/render/layout67/ground.ts`), the Higher Ferry's toll board
  (`src/render/landmarks67/index.ts`), and their tests. The people, the props, the vehicles and the boats are
  other agents' this week.
- Decision numbers: yours are D242 to D245.

## Why

The owner's word on Kingswear (O-83): "Please investigate and correct this area, as well as the rest of
Kingswear, for historical accuracy." The tenth review walked it at 1.8 m and found the houses right and the
ground about them not:

> Fore Street's wall over Kingswear station is a flight of grey blocks. […] The pavement breaks into shards at
> the foot of Fore Street, with a black wedge of earth between. […] The hill behind the Yacht Club is bare turf
> from the houses to the road. […] Pale puddles of paving lie in the grass behind houses, joined to nothing.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Before and after pictures of
every item from the review's own eyes, on both presets.

1. **Fore Street's wall in one line (B-11).** From (72, 82) to (152, 134) the wall over platform 2's road is
   drawn in pieces 2 m long, each with its own level top (`w.top`), so its body's top, its string course and its
   parapet climb the street as a staircase of plain grey panels. Make the top one raking line: the pieces' ends
   meet at one height (take the tops along each unbroken run and smooth them over 8 to 10 m, never under the
   pavement as drawn: `street`), the string course and the parapet's coping rake with it, and the parapet is
   coursed stone on both its faces like the wall's face below it (`stoneShade`, the skin's quads), not a panel a
   shade apart from the next. The wall's ends have a face. Count the triangles before and after.
   - **It is solid by being drawn, so this is a bake, which only the lead does**: change the drawing, say in your
     report "bake: Kingswear", and do not commit baked files. The wall's face does not move (the trains' rule:
     nothing within 2.5 m of a running road's centre line to 4.2 m above the rail), and the fill still holds the
     pavement's edge up (`tests/gull/kingswear3.test.ts`; people's feet there are the bake's, so the lead runs
     `peopleTown` after the bake: keep the top within 0.15 m of where it is at each piece's middle).
2. **The pavement at the foot of Fore Street (B-13).** About (45, 60) the pavement ends in shards with a black
   wedge of earth between them (`k17_fore_street_up`, `k08_fore_street_foot`). Find which of the road network's
   rules leaves it (a junction's fan, a kerb's tuck, a pavement that is drawn only on one piece:
   `RoadNetwork.surfaceAt(e, n, true)`; `reports/agents/hollows.md` names the rules), carry the pavement round
   the corner and give the wedge the paving's colour. If the level of the drawn ground moves it is a bake: say so.
3. **The toll board clear of File 5's staff car (B-16's remainder).** The Higher Ferry's board at the head of the
   Dartmouth slip (`board(slipHead(higher.route, true, input.ground, 2.6), 1, …)`) takes the first clear spot
   4 m to one side, which is where File 5 stands the Marshal's car (`ROUTE.at(BERTH_D - 38, 3)`,
   `src/gull/game/m5.ts`): from the ferry the board covers the car's bonnet. Stand the board where a toll board
   would be read by a driver coming down to the slip, 3 m or more clear of the car's box, off the slip's own line,
   clear of the queue (`FERRY_QUEUES`) and of the tank's round. Its post is in the bake's list: a bake for the
   lead. File 5's solids and the car do not move.
4. **The hill behind the Yacht Club (B-12; O-83's remainder).** About (55, −15), from the Priory's and its
   neighbours' backs up to the road, is bare turf (`k03_club_priory_air`, `k04_priory_street`,
   `k20_priory_whole`). In 1967 it was gardens in terraces: the paint of `KINGSWEAR_GARDENS`
   (`src/render/layout67/plan.ts`, painted through `src/render/green/greenMask.ts` and the ground's shader: the
   green mask's alpha, nothing stands and nothing is solid; `tests/gull/kingswear5.test.ts`), two paths and a
   hedge line, after the sheets of about 1904 and 1960 (`maps.nls.uk` is reachable; read for what each thing is,
   copy no plan). A hedge that is drawn and not solid needs no bake; a tree that is planned is solid ("A tree is
   solid by its plan"): plan none.
5. **Paving that is joined to nothing (B-10).** Pale patches of paving lie in the grass behind houses at
   Crowther's Hill (−510, 251), Clarence Street, Kingswear's Church Hill and below the Priory. The ninth
   review's Z-20 was one such corner and was mended by name (`src/render/green/greenMask.ts`, D202). Find what
   paints them (the town's tar rule beside a road, the picture's own grey, a yard's mask) and give a rule: a
   patch of paving that touches no road, path, door or yard is grass (or, behind a house, a garden's paint).
   **Drawing only, and through the picture as drawn** (`drapeDrawn`, `grassedDrape`,
   `src/render/layout67/ground.ts`): the plans read the picture ("The satellite picture is today's, and the plans
   read it"), and a repaint that the plans can see moves trees, which is a bake. `tests/gull/grassOver.test.ts`
   is the model for a test. Say how many patches the rule takes, and show four of them before and after.

## What binds you

- Rule 2 of the machine: you bake nothing. Items 1 and 3 (and 2 if the ground moves) are bakes for the lead: keep
  them in commits of their own, so that the lead can bake once after merging.
- "A building's look is seeded by its number", "Every place of the people's plans has its own random stream",
  "The street's solid things must not depend on the preset": nothing you do renumbers a building, moves a bench
  or a parked car, or differs between presets. `tests/gull/townsfolk.test.ts`, `streams.test.ts`,
  `sandquay67.test.ts`, `tests/fabric/facadeAudit.test.ts` and `hillCut.test.ts` stay as they are.
- A rule for the ground goes in both places it is made (`src/render/dart.ts` and the tests' real town,
  `tests/fabric/realData.ts`).
- "A matt surface takes no mirror of the sky": stone, paving and turf at a roughness of 0.85 or more.
- The shader rule: look at a picture after any shader edit; GLSL's reserved words.
- The cost: read `docs/perf/budget-after.md`; the wall's stones and the gardens are the only triangles you add
  (give the count), and the ground's shader gains no texture fetch without saying what it costs on Smooth.

## Hand back

As `dec14.md` says: `reports/agents/ground10.md` (what changed, interfaces, how verified with numbers, which
commits want a bake and where, what is left, and "For the owner" with one plain question each), a row for this
round in `reports/backlog.md` (the lead will number it; four columns), your decisions D242 to D245,
before-and-after pictures in `docs/screenshots/ground10/` on both presets (one browser at a time, and expect to
queue for it), and CLAUDE.md notes for any rule the next agent must know. Merge `origin/main` before handing
back, push, and hand back without waiting for CI.
