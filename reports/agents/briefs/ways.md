# ways: every road and every path, and every sunken house (O-70, O-71, O-73)

The owner flew the live game at 08:30 on 16 December 2026 and wrote, among ten things:

> Please check every path in the game and improve graphic fidelity - many seem to be too high above ground, too
> thick or disconnected.
>
> Please check for 'sunken houses' and correct
>
> Please check every road in the game for graphic fidelity - many seem to have breaks in the road, too high above
> ground, too thick or disconnected.

This is the third time the owner has asked about roads and paths (14 and 15 December: agents `roads`, `contour`,
`castleway`; read `reports/agents/roads.md`, `docs/1967/roads.md`, `reports/agents/castleway.md`). Each round made
the audit's numbers smaller and the owner still sees it. So this round is not another rule: it is **every one,
looked at**. The measure of success is that a stranger flying low along any road or path in the play area sees a
surface lying on the ground, joined to what it meets, with an edge no thicker than a kerb.

## 1. Find them all, by measurement and by eye

`tests/fabric/roadAudit.ts` counts what is wrong on Dartmouth's side: 209 m of strip floating, **787 m buried
(178 m of it by more than a metre)**, 33 ends that stop in a gap, 37 carriageways and 41 pavements in buildings,
11 stubs. It does not cover Kingswear's side, the hill, Old Mill Creek, Noss or the way to the castle, and it
does not measure three of the four things the owner names. Extend it first, to the whole play area
(`PLAY_BOUNDS`) and to these:

- **Too high.** At every metre of every strip, both edges and the middle: the strip's drawn top less the drawn
  ground beside it (`DartScene.drawnFootAt` in the game; the tests' town for the audit). More than 0.12 m is a
  fault a player sees as a ribbon in the air; say how many metres, and where the worst fifty are.
- **Too thick.** The faces drawn down a strip's edge (the rule is in `roads.ts`; the audit's header names it).
  A path is a worn line of earth or tar, flush with the turf; a road has a kerb of 0.12 m where there is a
  pavement and nothing where there is not. Measure the height of every edge face as drawn. A face taller than a
  kerb must be a retaining wall or a bank that is drawn as one (stone, or turf at a slope), never the strip's own
  side seen as a slab.
- **Breaks.** Two consecutive pieces of one strip, or two strips at a junction, whose drawn edges do not meet: a
  gap you can see the ground through, a step in level of more than 0.05 m, a wedge of grass in a junction's
  mouth, a strip cut off by a tile's edge or by a building's skirt. Measure it on the built meshes, not on the
  plan: build the road meshes in a test (as the bake does) and walk their triangles.
- **Disconnected.** An end that stops short of what the map joins it to (`end:gap`), a path that ends in a wall,
  a bank or the water, a flight of steps that does not reach both its levels.
- **Buried** (the audit has it): 787 m is a great deal. A road under the turf reads as a break.
- **Growth and buildings in the way** (the audit has both): hold them, and finish them where you can.

Then **look**. Fly every road and path: a script that puts the camera 1.8 m over each strip every 40 m, looking
along it, on the higher preset, and saves a picture (hundreds of pictures: a frame takes about a second at
640×360; run it in pieces, and never while another browser is up). Read them all. Put the worst hundred in your
report's list by place, with what is wrong in each. The owner's eye found these faults; yours must too.

## 2. Mend them by cause, in the order of what a player sees most

Likely causes, from the earlier rounds (check each; do not take them on trust):

- A strip's level is read from its own line and the ground is cut in 4 m cells: across a steep slope one edge
  floats and the other is buried. `RoadNetwork.carve` cuts a bench for a footpath; where the bench is narrower
  than the strip or two levels share a cell, it fails. A finer treatment of the ground under a strip (the strip
  drawn as the ground's own surface there: draped, with its own cross-fall; or the ground's cells under it set to
  the strip) is allowed, and is a bake.
- Edge faces were added to hide floating strips. Remove the cause and the faces go.
- Junctions are strips overlapping, each at its own level. A junction wants its own patch at one level, with the
  arms eased to it.
- A path on a slope steeper than about one in three wants steps (`addFlight`) or a zigzag as mapped, not a ramp.
- Country paths outside the town grid lie on 2 m terrain: they may need the terrain's own surface painted as a
  path (the gardens of Kingswear are paint in the ground's shader) in place of a strip.

**The road list is not to change** unless there is no other way: the 58 vehicles, the kerbs' parked cars, the 300
walkers and the tank's round are seeded picks over it, and one road in or out re-deals all of them over the whole
town (`CLAUDE.md`: "A building taken out of a road opens the road"). Levels, widths within a metre, edges, joins
and the ground under a strip are yours. If a road must come out or go in, compare `street().peoplePlan()`,
`roadPlan()` and `planScenery()` before and after and say what moved.

## 3. Sunken houses

O-44 (14 December) cut a shelf behind every house on a hill (`cutBehindHouses`, `src/render/layout67/hillCut.ts`)
and `ground7` painted the shelves' faces as rubble walls. The owner still sees houses sunk in the ground.
`tests/fabric/facadeAudit.test.ts` has 717 m of wall showing less than 1.8 m above the ground behind it; and
"what is left" in `CLAUDE.md`'s bullet names houses under a road's bank, a terrace's lower houses (cut for the
whole outline's eaves), and the churches.

- Make the count by house, not by metre of wall: for **every** building in the play area, on every wall, how much
  of the wall from its datum to its eaves is under the drawn ground, whether any door or window as drawn is
  under it or cut by it, and whether the roof's eaves meet the ground. A house is "sunken" if a door is below
  the ground outside it, a ground-floor window's sill is under the turf, or less than 1.8 m of any wall longer
  than 3 m shows. List them all by place, worst first, with a picture of the worst forty from the ground.
- Mend by cause. Under a road's bank: the road's fill laid over the house's ground (the fill wants a retaining
  wall at the back of the pavement, as Fore Street has over Kingswear's platforms, and the house its own level).
  A terrace's lower houses: cut for each house's eaves, not the outline's. A house whose street is higher than
  its data's base: its datum belongs at the street (the listed houses' `datum` is the mechanism), with the
  storey lines and the row's line-up kept (`facadeAudit` counts the pairs out of line: do not make that worse).
  A house in a hollow of the survey's ground: the shelf's rule, with a larger reach.
- The ground is solid and the houses' roofs are in the grids: every one of these is a bake, and every scripted
  flight is run again on your trial bake (`tests/gull/m*pilot.ts`, the strangers, `camera.test.ts`).

## The rules that bind this work

Read in `CLAUDE.md`, before anything: "A person's feet are on what is drawn", "A house on a hillside stands on a
shelf cut for it, and the ground is made in two places" (a new rule for the ground goes in `src/render/dart.ts`
**and** `tests/fabric/realData.ts`), "A house's storeys are counted from its street", "A long outline on a hill
is drawn as several houses", "A listed house is one line in a table", "The Boat Float is a plan, and its ground
is made twice", "Bayard's Cove Fort", "Kingswear's platform 2 lies on a formation", "The Embankments' parking is
an apron", "Every place of the people's plans has its own random stream", "The garrison's tank drives a fixed
round" (a kerb or a level changed on its round: drive it, `tests/gull/tankPatrol.test.ts`), "A ferry's queue
waits above high water", "A tree is solid by its plan" and "After a bake, run `npm test` again".

- The lead bakes. You do trial bakes, restore `public/geo`, and give `bake:diff`'s table. Expect it to be large;
  say which squares are which fix.
- File 1 plays on the South Embankment and before the Custom Houses, File 2 on the parade, File 3 over the Quay
  and the Boat Float, File 4 at Sandquay, File 5 at Kingswear's station, File 6 from the castle to the Embankment,
  File 7 from the Dorothy May to the cruiser. A level changed under any of them is checked with that file's
  flights and its photographs (`tests/gull/photographs.test.ts`).
- Agent `castleway` has just cut St Petrox's yard and eased the footpaths' ends where they meet another path
  (`pathLevelAt`, `src/render/roads.ts`); Warfleet's bridge of 1863 (D99) is **not** yours, but leave Castle
  Road's and Warfleet Creek Road's levels there so that it can be built. Profile 967 beside Warfleet Road, 1.5 to
  3 m over the ground in the road's corridor, is yours.
- Agent `craft` is re-modelling vehicles and boats (no ground). The lead is in `roadTraffic.ts` and
  `townsfolk.ts` (vehicles stop for people): keep out of both; the traffic reads your roads through its plan.
- The frame budget is a wall (`docs/perf/budget-after.md`): more road triangles are paid for elsewhere or not
  drawn. Measure before and after on both presets.
- Both presets: what is solid is the same on both; a strip may be drawn plainer on the performance preset, never
  at another level.

## Verify, and show it

- The extended audit's table, before and after, every count; none higher. `facadeAudit`'s numbers, before and
  after. The sunken houses' list, before and after.
- `npm run typecheck`, `npm run lint`, and with your trial bake the full `npm test` (say what failed and why).
- The fly-along again after your work, the same views: put twelve before-and-after pairs of the worst places in
  `docs/screenshots/ways/`, on both presets, and look at every one of the after pictures yourself.
- Three minutes of `tests/gull/peopleTown.test.ts` (people's feet on what is drawn) and the tank's half hour.
- The budget's table and the load time.

Decisions you must record for the owner are D115 to D117 (ask the lead for more). Your port is 4281.
