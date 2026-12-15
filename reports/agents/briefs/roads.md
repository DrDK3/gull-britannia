# Brief: roads and paths, Victoria Road and upper Dartmouth (agent roads)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the owner's list, the rules of the machine, sources, how to
hand back: all of it binds and is not repeated here), then `docs/1967/layout.md` and `docs/1967/oldtown.md`.

- Branch: `agent/roads`. Preview port: 4261. Scratch: the path the lead gives you.
- Your ground: Dartmouth's side of the river, every road and path. Kingswear's roads are agent `kingswear6`'s;
  Warfleet and the way to the castle are `landmarks4`'s for buildings, yours for the road and the paths.

## The owner's words

> "Some roads are not drawn correctly, with buildings set in the road in places and roads left incomplete in others
> … Please check for accuracy, connect and correct all roads and paths."
>
> "Victoria Road and the upper end of Dartmouth are not historically accurately, please fix this."

(The houses in the water are mended: a house at the tide stands on a river wall, `CLAUDE.md`.)

## What is known

The roads are today's map (`public/geo/roads.json`: a class and a line each), drawn and carved into the ground by
`RoadNetwork` (`src/render/roads.ts`); 1967 takes some out by name or by a point on them (`MODERN_ROADS`,
`MODERN_ROADS_AT`, and the areas of `AREAS` that clear roads: `src/render/layout67/plan.ts`), and the buildings are
today's outlines less what 1967 removes (`src/gull/view/era1967.ts`, `features1967`). The widths are by class, not
by street: an old street that is 3 m between its houses may be drawn 6 m wide and so lie under its houses' fronts;
a road taken out for 1967 may leave the stub of the road that met it; a path may end short of the road it joined.
Nobody has ever gone over the whole network. The street's fit (`src/render/fabric/streetFit.ts`) and the people's
feet read the roads as drawn, so a mended road mends more than its own look.

## The work

1. **An audit that names every fault, as a test on the real town** (`tests/fabric/realData.ts` gives you the town
   as the game builds it). For 1967 as drawn: (a) every road or path whose drawn strip (carriageway and, where
   drawn, pavement) lies inside a drawn building's outline by more than 0.3 m, with the building's number, the
   overlap and the place; (b) every end of a road or path that is not a junction: classify it (a true dead end; a
   stub left by a road taken out; a gap of a few metres to the road it should meet; an end in the water, in a
   building or at the map's edge); (c) every stretch where the strip floats over or is buried in the ground by more
   than 0.3 m (`RoadNetwork.carve`; the country path's hairpin at (−348, −351) is a known one); (d) every place a
   walker's route (`pathLane`, the people's routes) crosses a wall. Print the lists with places; commit the test with
   its counts as they are, then drive them down. This is the measure of the job: before and after counts in your
   report.
2. **Mend by cause, not by case.** A building in a road is one of: a street drawn wider than it was (give old
   streets their own widths: a table by street name, from the sheet of about 1960 and the 25-inch; Foss Street,
   Higher Street, Smith Street, Anzac Street, Collaford Lane, Newcomen Road's steps, Above Town, the lanes up the
   hill); a building later than 1967 (taken out by its place, its number kept: `LATER_AT`, or an area with
   `keepNumbers`); a road later than 1967 (taken out by name or point, with the stub it leaves trimmed to the last
   junction); or the map's line a few metres off its street (move the line, not the houses). A gap is joined; a stub
   is trimmed or, where a road of 1967 ran on (the sheet of about 1960 shows it), drawn. Steps are steps (Dartmouth
   has many: Browns Hill Steps, Horn Hill, Cox's Steps, Castle Steps): if the map has them as paths, draw treads
   where a player sees them.
3. **Victoria Road and the upper end of the town.** Go up Victoria Road from the Market to Ford and Townstal Road,
   then the top of the town (Townstal Road, Mount Boone, Church Road and St Clement's, Yorke Road, Britannia Avenue's
   estate, Mayflower Close, Victory Road, Townstal Crescent and Pathfields as far as they stood in June 1967:
   `docs/1967/layout.md` has what the sheet of about 1960 shows and which estates are later). With your own pictures
   from the air and from the street, say what a person who knew it would call wrong: the road's line and width, the
   terraces' heights and steps up the hill (`src/render/fabric/terrace.ts`, `listed.ts`: Victoria Road's rows are
   lines there already), the chapels, schools and halls along it (a hall must not come out as a shop: `notAShop`),
   what stood on the valley floor (it is filled ground: the Mill Pool), garden walls and front steps, and what is
   there today that was not (take it out, numbers kept) or was there and is gone (draw it: `BUILDINGS_1967`).
   Mend the loudest things first and say what you left.
4. **Paths.** Every footpath that the map has is walked by the street's people; one that crosses a garden wall, a
   house or a cliff is wrong in play as well as in a picture. The paths to the castle, round Gallants Bower, up to
   Jawbones, the churchyards', the Embankment's steps and slips: each joins what it joined.

## What will bite you here

- **The driven roads feed the traffic and the kerb parking** (see `dec14.md`): a road added to or taken from the
  driven set reshuffles 58 vehicles and every kerb's cars. Widths and footpaths do not. Do the things that do not
  reshuffle first, and the driven set's changes together, once, saying what moved.
- **The tank's round** runs the A379, College Way, the back streets, the foot of Duke Street and the Embankment
  (`src/gull/game/tankPatrol.ts`): a narrowed street on its round must still pass it (it wants 6 m).
- **A road carved is the ground changed**: a bake, the people's feet (`tests/gull/peopleTown.test.ts`), the street's
  fit of every house on it (`tests/fabric/facadeAudit.test.ts` counts the fronts out of line: do not make it worse)
  and the scripted flights. Files 1, 2 and 3 play over the old town's streets.
- **The dressing and the people are planned on the roads** (`src/render/dressing/plan.ts`,
  `src/render/population.ts`): benches are solid and placed by the people's plan; say what moved.
- The Embankments' parking aprons (`layEmbankmentAprons`) and the ferry queues (`FERRY_QUEUES`, `FERRY_SLIPS`,
  `src/render/period/street.ts`) are the lead's of this week: read the note in `CLAUDE.md` before touching either.

## Since this brief was written (the lead, 14 December)

- **The people's plans are now local.** Every spot, line, square and group of the standing crowd decides on a random
  stream of its own place (`src/render/period/streams.ts`; `CLAUDE.md`, "Every place of the people's plans"): a road
  you move changes the people and the benches only beside it. The 300 walkers, the 58 vehicles and the kerbs'
  parked cars are still picks over the whole road list: any change to the roads reshuffles them everywhere, the
  parked cars are solid, so it is one bake at the end with every file's flights in hand. If you can give the kerb
  parking and the traffic a stream by road in the same way, do, and say so.
- **Nobody stands in the tank's reach** (`TankPatrol.sweep`): if its round moves with your roads, the crowd follows by
  itself, and `tests/gull/tankPatrol.test.ts` ("finds nobody standing") tells you.
- **Castle Steps** (found by a walker): the footpath goes down a bank that falls 4.7 m in 2 m at (-320, 27.5) behind
  Bayard's Cove with no steps drawn. It is yours: a flight of steps, solid, with File 1's flights in hand.
- The Boat Float (`src/render/boatfloatPlan.ts`) and Dartmouth station (`src/render/station.ts`) are done: leave their
  ground and walls as they are, and read their two notes in `CLAUDE.md`.

## Since this brief was written (the lead, 15 December)

`CLAUDE.md` has grown by a dozen notes since the 14th: read it again from the top. What touches your ground:

- **A building taken out of a road opens the road, and that re-deals the town** (`CLAUDE.md`, the note of that name).
  Today's sliver of a store in the road beside Coronation Park is out (`LATER_AT`) and is listed in `ROAD_GHOSTS`
  (`src/render/population.ts`), so the traffic still keeps off that road as before: opened, it gave the tank a round
  it could not finish in File 3. Every outline you take out of a road goes into `ROAD_GHOSTS` first; open the roads
  together, once, at the end, with the tank's round (`tests/gull/tankPatrol.test.ts`, `tankEntrance.test.ts`), the
  traffic's tests and the ferry queues (`tests/gull/ferryQueues.test.ts`) in hand, and say what moved.
- **Houses on hills stand on shelves cut after the roads** (`cutBehindHouses`, `src/render/layout67/hillCut.ts`):
  the cut never touches a point the roads reach (`RoadNetwork.carve` marks them in `reached`), so a road you move or
  widen moves the shelves beside it. The ground is made in `src/render/dart.ts` and again in the tests' real town
  (`tests/fabric/realData.ts`): a rule for the ground goes in both. `tests/fabric/hillCut.test.ts` and the facade
  audit hold it.
- **The flight area now reaches the top of the hill** (Townstal and the fields to e −2200, a 2 m grid `hill`;
  `reports/agents/creek.md`, decision D69) and Old Mill Creek. Townstal's estates of after 1967 are in play and are
  yours: what the sheet of about 1960 does not show comes out (numbers kept), with its roads. There is no moving
  traffic on the hill yet; if the driven set grows up there, that is the one re-deal.
- **Russian foot patrols walk the streets** (decision D67) on routes over the roads, and the garrison's tank fires
  practice rounds from its round (`sweepClear`): a narrowed or moved street on either's way is theirs too.
- **A ferry's queue waits above high water** (`FERRY_QUEUES`): the Higher Ferry's cars stand in Coombe Road's link
  and in Bridge Road; a kerb's car in a queue's place gives way after the draws.


## Since this brief was written (the owner, 15 December)

> "every road needs to be checked for completion - some roads are incomplete and lack graphic fidelity. Some are
> broken, incomplete and have bushes growing in them."

This is the owner's first item of a new list, and it is yours for Dartmouth's side. It adds to the work above:

- **Every road, not a sample.** The audit covers every road and path of Dartmouth's side that a gull can reach: the
  flight area now runs to the top of the hill at Townstal and north to Old Mill Creek and Noss (`PLAY_BOUNDS`,
  `src/gull/game/playArea.ts`), so the roads up there count too.
- **A fifth count: growth in a road.** Every tree, bush, hedge and flower bed of the plans (the woods'
  `Woodland.treesIn`, the gardens' trees and hedges and the beds in `src/render/green/`) that stands in a drawn
  carriageway, pavement or path, with its place. Mend the rule that put it there (the plans read today's satellite
  picture for green, and a road of 1967 under today's trees gets a wood), not the one bush. A change to which trees
  exist is a bake.
- **Fidelity is part of complete.** With pictures from the street and from a gull's height, on both presets: how a
  road meets the ground at its edges, its kerbs and pavements, how two roads join, what the surface is (tar, setts
  or cobbles where an old street had them in 1967, cinders, a country lane's earth), the markings of 1967 and no
  later ones. Say what a stranger would call broken, mend the loudest first, and keep the draw calls and triangles
  where the budget suite has them.
- Kingswear's roads are agent `contour`'s (it runs the same counts in a test of its own, inside `KINGSWEAR_BOX`): do
  not edit its test, and tell the lead in your report exactly which driven roads you opened, closed or moved, since
  the traffic, the kerb parking and the tank's round are dealt from the whole list and `contour` may be changing it
  across the river at the same time.
