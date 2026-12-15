# Brief: Kingswear's contour roads, its lines, its station and platforms (agent kingswear6)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the owner's list, the rules of the machine, sources, how to
hand back: all of it binds and is not repeated here). Then what five passes found and left:
`docs/1967/kingswear-trains.md`, `kingswear-third.md`, `kingswear-fourth.md`, `kingswear-fifth.md`,
`reports/agents/trains.md` (the trains' envelope: its table binds), `reports/agents/kingswear5.md`, and the sections
"Sources you may fetch" and "Rules that bind" of `reports/agents/briefs/kingswear4.md`, which still hold.

- Branch: `agent/kingswear6`. Preview port: 4262. Scratch: the path the lead gives you.
- Your ground: everything inside `KINGSWEAR_BOX` (`src/render/layout67/plan.ts`) and the line north of it to
  Britannia Crossing and beyond.

## The owner's words, after five passes

> "Please ensure lower and higher contour roads in Kingswear are historically accurate in detail."
>
> "Train lines are not drawn or configured correctly."
>
> "The train station and platform area are not drawn correctly."

Take these as flat statements of fact by someone who knows the place. The earlier passes each mended what they could
see was wrong and kept the plan they inherited. **This pass begins from the record, not from what is drawn**: draw up
the station as it stood in June 1967 on paper first (a plan in your research file, in the game's metres, every road
of track, every point, each platform face, each building), from the sources, then set it against what the game has,
and only then decide what to keep.

## The work

1. **The track plan, from the record.** The sheets (the 25-inch of about 1904 and 1936 for the yard's structure,
   fitted at Kingswear by your own control points on things that still stand: the church tower, the hotel, the
   station building, the viaduct's abutments; the six-inch of about 1960; any National Grid 1:2,500 sheet of the
   1950s or 1960s that is scanned), the air photographs (EPW024180, EPW024210, EPW024212, EPW024214, EAW007575,
   EAW007576 on `britainfromabove.org.uk`), Wikipedia's article on the station and on the line, and
   `www.railcar.co.uk` for the stock of 1967. Settle, each with its source and E or A: the running line's course
   from Britannia Crossing along the shore and over Waterhead Creek (what the bridge was in 1967: the game has a grey
   plate girder; say what it should be); where the single line fans out; the platform roads and which face each
   train used; the run-round loop and its points; the bay; the carriage sidings; the wharf's lines and what was left
   of them in 1967 (freight ended on the wharf in 1964 and at the station in 1965); the turntable (there or gone by
   1967); the signal box, its place and which signals stood; buffer stops; the ground frame, water crane and
   loading gauge if they stood. Then the game's own: `src/render/layout67/kingswearTrack.ts`,
   `kingswearFormation.ts`, `plan.ts` (`SIDINGS`, `TURNTABLE`, `WHARF_ROAD`, `WAGONS`), the feature's `railway` in
   `public/geo/features.json`, and the trains' roads in `src/gull/game/trains.ts`. List every difference, loudest
   first, and mend the plan: rails where rails were, at the right gauge and spacing (standard gauge, 1.435 m; six
   foot between roads), sleepers and ballast as a branch terminus had them, points that look like points.
2. **The trains run on the mended plan.** `Trains` (`src/gull/game/trains.ts`) is a mover with a seeded timetable,
   the same on both presets: a unit and the summer's through train whose engine runs round. Its roads follow your
   plan; its envelope moves with them (the table in `reports/agents/trains.md`: rewrite the table if the roads
   move), the platform's people keep off them (`src/render/period/platformFolk.ts`, `keepOffTracks`), the signals'
   arms stand where signals stood, and Britannia Crossing's gates stay where the road crosses.
   `tests/gull/trains.test.ts`, `trainsPilot.test.ts`, `platformFolk.test.ts`, `kingswear3.test.ts` to
   `kingswear5.test.ts` pass, changed only where the record says the old figure was wrong (say each).
3. **The station and the platform area.** The same method: what stood, then what is drawn. The station building
   and its train shed over the buffer end (timber, of the line's opening: its length, its roof, its gable ends), the
   platform's true length and curve and its faces, the awning beyond the shed, the bay, the ramp ends, the
   platform's surface and edge, lamps, seats, nameboards (the station's own name is the game's to draw), the
   concourse and the way through to the ferry's pontoon and to the hotel, the forecourt and the Square, the goods
   shed (stood or not in 1967: `docs/1967/kingswear-fourth.md` assumed it), the footbridge at the north end if one
   stood, the fences along the river, the retaining wall under Fore Street. `src/render/landmarks67/kingswear.ts`,
   `kingswearPlan.ts`, `kingswearYard.ts`. The garrison's post and tower stand in the forecourt and behind the inn
   (`GARRISON_POSTS`): work round them or move them with their tests.
4. **Lower Contour Road and Higher Contour Road, in detail.** Both run north from the village along the hill above
   the line. From the sheets and the photographs: each road's line, width and gradient; where each begins and how
   it joins Fore Street, Church Hill, Brixham Road and the other; the retaining walls above and below; which houses
   stood on each in June 1967 (the villas of the 1890s to 1930s and what is later: `KINGSWEAR_LATER`, numbers kept;
   `docs/1967/kingswear-fifth.md` has the 38 houses already taken out), their heights from the road (a house below
   the road shows a storey less to it: `datum`, `src/render/fabric/listed.ts`), garden walls, steps down to the
   lower road and the station, and the view between the houses that the road is known for. Set the drawn roads
   against that (`public/geo/roads.json`, `RoadNetwork`, `src/render/roads.ts`; the road's carve into the hill),
   and mend line, width, walls and houses. The gardens of the slope are paint (`KINGSWEAR_GARDENS`).
5. With what is left: the creek's head at Waterhead (the mill, the bridge, the houses), Hoodown, and the shore
   road to the Higher Ferry.

## What will bite you here

- File 5 ends at this station (its own scripted 07.05, the gate, Krull: `src/gull/game/m5.ts`, `m5watch.ts`) and
  File 6 plays over the village; both files' flights and guards' feet (`tests/gull/filesFeet.test.ts`) pass after
  your trial bake. A platform face or a gate moved is File 5's ground moved: fly it.
- The formation is cut after the roads (`layKingswearFormation`), in the game and in the tests' real town
  (`tests/fabric/realData.ts`): a new rule for the ground goes in both.
- The driven roads feed the traffic and the kerb parking all over both towns (see `dec14.md`): a change to
  Kingswear's driven roads is made once, and you say what moved.
- Rails, sleepers and ballast are drawn in one merged mesh; keep the draw calls and triangles where they are or
  win them back (`s06_kingswear_station` on both presets).

## Since this brief was written (the lead, 14 December)

- The standing crowd is planned place by place now (`src/render/period/streams.ts`; `CLAUDE.md`, "Every place of the
  people's plans"): a change at the station moves only the people beside it. Walkers, vehicles and kerb parking are
  still picks over the whole road list.
- The crowd keeps off the goods shed by rule (`StreetLife.standAt`, `sheds`): a new structure of yours that the map
  has no outline for goes in the same list, or somebody will be stood in it.
- Nobody stands on Fore Street's level where it reaches out over the platforms (`STAND_OVER_M`).

## Since this brief was written (the lead, 15 December)

`CLAUDE.md` has grown by a dozen notes since the 14th: read it again from the top. What touches your ground:

- **The train shed and the canopy have air under them** (`trainShedSolids`, `SHED_FORM`, `CANOPY_FORM`,
  `src/render/railway.ts`): what is solid of them is a plan written to the bake's lists, not cells, and the gull
  flies and walks under both. A change to the shed, the canopy or the platforms under them changes that plan
  (`tests/gull/trainShed.test.ts`), and the data's two flat "roof" outlines there are landmarks that are not drawn.
- **A passenger vehicle is hollow, and to be carried off in one loses the file** (`src/gull/game/carriage.ts`): the
  doors open on the platform side, so which side a platform is on, and its height, are part of play now
  (`tests/gull/carriage.test.ts`).
- **Eleven people wait on the platform by a fixed plan** (`src/render/period/platformFolk.ts`), each 2.6 m from every
  road's centre line: a platform you move or a line you relay moves them (`tests/gull/platformFolk.test.ts`).
- **A lookout stands on St Thomas's tower** (`LOOKOUTS`, `src/render/period/lookouts.ts`), and the lychgate is on the
  churchyard path (`src/render/landmarks67/monuments.ts`): the tower's roof and that path are held by tests.
- **Houses on hills stand on shelves cut after the roads** (`cutBehindHouses`): a contour road you move or widen
  moves the shelves beside it, and the ground is made in `src/render/dart.ts` and again in
  `tests/fabric/realData.ts`. Platform 2's formation is cut after the roads too (`layKingswearFormation`).
- **The paddle steamer runs** (decision D66) and the Higher Ferry's cars queue in Bridge Road short of Britannia
  Crossing (`FERRY_QUEUES`), none within 9.5 m of a gate's hinge.

