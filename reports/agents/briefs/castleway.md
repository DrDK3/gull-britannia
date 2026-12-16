# Brief: the way to the castle (agent castleway)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, the sources you may fetch, how to
verify and hand back: all of it binds), then `docs/1967/landmarks4.md` ("Not drawn, and why"),
`docs/1967/landmarks-audit.md` §17 (St Petrox) and `docs/1967/castle.md`.

- Branch: `agent/castleway`. Preview port: 4275. Scratch: the path the lead gives you.
- Your ground: the drawn country from Warfleet to the castle (`src/render/`, the ground's rules, the roads there) and
  its tests. No rule of play, no radio line, no HUD. Another agent has File 7, the coach and the radio.

## The owner's words that govern

> "Please ensure Warfleet and the area to the castle is historically accurate."
>
> "Some roads are not drawn correctly ... Please check for accuracy, connect and correct all roads and paths."
>
> "All landmark old buildings in Dartmouth and Kingswear need to be more accurate"
>
> "it is critical that this is identified as 1967 Dartmouth"

Warfleet was done in part (the west lime kiln, the listed houses). What is left is the ground itself, and it is what a
player sees in File 6's first minute and on any flight out to the cruiser.

## What to mend, loudest first

For each: your own picture from the road or path at 1.8 m and from a gull's height, on both presets, before you touch
anything and after; the record (the 25-inch sheet of about 1904 and the six-inch sheet of about 1960 through
`tools/kingswear/sheet.py`, the list entries, Britain from Above, `docs/1967/`); the mend.

1. **E-28. St Petrox stands in its hillside.** The data's base for the whole church is 7.6 m; the terrain climbs to
   13.5 m and 15.4 m at the tower's west corners with no shelf under the church. The tower shows 8 to 10 m of its
   height on the west, the west doorway's sill is where the turf happens to cross it, the south aisle's windows are
   behind the bank, and the footpath's strip floats about 0.75 m over the ground beside the tower. Cut a platform for
   the church and its yard at the level of its doors, with a retaining wall at its back where the record has one, and
   lay the path on it. The ground is made in two places (`src/render/dart.ts` and the tests' real town in
   `tests/fabric/realData.ts`): a new rule goes in both, after the roads have carved the ground, as
   `cutBehindHouses`, `layFortYard` and `layKingswearFormation` do. The trees' plan reads its slopes from the ground
   as the roads left it (`planGroundAt`), so that no tree comes or goes with a shelf: keep that. **File 6 stands
   here.** Its perches are on the Old Battery (540.03, −689.63, h 21.45) and on the tower (499.55, −648.19, h 24.85;
   `PETROX_TOWER`, `M6.petrox`), the Dorothy May lies at (485, −597) and Mr Widger stands on the bank below the
   castle: the tower's roof does not move, nothing is raised on a sight line, and `tests/gull/m6.test.ts`,
   `m6pilot.test.ts`, `m6end.test.ts`, `camera.test.ts`, `photographs.test.ts`, `filesFeet.test.ts`,
   `monuments.test.ts`, `churches.test.ts` and `landmarks67.test.ts` pass on your trial bake.
2. **The bridge of 1863 at Warfleet.** Castle Road crosses Warfleet Creek Road on a single tall round-headed arch of
   squared limestone with pilaster buttresses on its north-east side and steps down from its south-west end (list
   entry 1297074: read for what it is; no text copied). The game has Castle Road on an embankment and no road under
   it. Draw the bridge: the lower road cut through under the upper, the arch, the parapets, the steps. Say first what
   the road data has there (one junction at one level, or two roads that cross) and whether the lower road is in the
   list of driven roads; change that list only if you must and say so, because the 58 vehicles, the parked cars and
   the walkers are picks over it (`CLAUDE.md`, "A building taken out of a road opens the road";
   `tests/fabric/roadAudit.test.ts`, `tests/gull/smoothTurns.test.ts`, `roadTraffic` and `peopleTown`). Walls, arch
   and parapets solid; a gull flies through the arch (a height grid holds one height a cell: read how Kingswear's
   train shed and Bayard's Cove's doorways were given air under them before you choose).
3. **Steps and steep paths.** The footpath down the bank at the foot of Castle Steps falls 4.7 m in 2 m and wants its
   steps drawn (`addFlight`, `src/render/roads.ts`; O-16's leftover), and on steep country paths the strip floats over
   the carved ground: 1.36 m at the hairpin at (−348, −351) (`RoadNetwork.carve`). Mend the rule, not the two places,
   and make `roadAudit`'s floating figure smaller (it stands at 215 m against a cap of 218). Then walk every path
   from Warfleet to the castle and the Old Battery: `tests/gull/peopleTown.test.ts` holds everyone's feet.
4. **Warfleet's head of the creek.** The east lime kiln (list entry 1208281: a quay about 30 m long with the kiln at
   its east end, loaded from Castle Road; the data has no outline within 70 m of the list's point) and the boat house
   and slips the 1904 sheet shows. Find a closer source for each (the 25-inch sheet at the highest zoom; Britain
   from Above's views of Warfleet) and draw what the record supports, as the west kiln is drawn
   (`src/render/landmarks67/`); where the record does not place a thing, say so and leave it.
5. **D87, the later houses west of Castle Road.** About fifteen of today's outlines between (−175, −545) and
   (−95, −740) are open ground on the sheet of about 1960. `docs/1967/layout.md` wants a second dated source before a
   building is taken out. Look for one (an air photograph of the 1940s or 1950s; a planning date). With two sources,
   take them out by the mechanism that keeps every other building's number (`LATER_AT`, `keepNumbers`), and grass
   their roofs over in the picture as drawn (`grassedDrape`). Without, leave them and say what you found.

## Rules that bind this work

- **The lead bakes.** Anything that changes the ground, a roof, a wall or a parked thing is a bake: do a trial bake
  (build, bake, `npm run bake:diff -- origin/main`, build), put its table in your report, commit no
  `public/geo/collision*`. Expect changes only where you worked; say where and why for every square.
- **No building is renumbered, no shop made or unmade, no road taken out of or put into the list of driven roads**
  without saying so.
- **Trees.** A change to which trees exist, where, or how tall is a bake, and File 6's sight lines go with it. Say
  how many trees your trial bake moved (it should be none).
- **Draw calls and triangles are capped** (`tests/e2e/budget.e2e.cjs`; File 6's opening on the higher preset stands
  at 13.69 M of 13.9 M triangles: the tightest view in the game, and it is yours). New geometry joins an existing
  merged mesh (`landmark-details`, `landmark-fine`); measure with `tools/budget.cjs` before you hand back.
- A shelf's face is painted as a rubble wall by rule (`src/render/ground67/shelves.ts`): a platform you cut behind
  the church will take that paint if the rule knows of it. Use it, or draw the wall as geometry and say why.
- A shader that does not compile draws nothing and only warns: look at a picture after every shader edit.
- Every estimate is written down as an estimate in `docs/1967/castleway.md`, with its source; decision numbers from
  **D98** up. Sources are read for what each thing is; no text, plan or picture is copied into the repository.

## Hand back

`reports/agents/castleway.md`: for each item the picture before and after (yours, both presets, from the path and
from a gull's height, in `docs/screenshots/castleway/`), the record you found, what you drew, the audits' numbers
before and after (`facadeAudit`, `roadAudit`), the budget's figures for File 6's opening, the trial bake's table, what
is still wrong, and what the owner must decide. Then `npm run typecheck`, `npm run lint`, the tests you touched and
the scripted flights named above, each with its exit code.
