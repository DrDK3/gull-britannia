# Brief: Warfleet's bridge and the paths about it (agent warfleet)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify, how a trial bake is
done and how to hand back: all of it binds), then in `reports/backlog.md` the rows O-25, O-70, O-73 and O-16 and the
decisions D86, D87, D98, D99, D115, D116, D135 and D136, then `docs/1967/castleway.md` (§2 is the worked plan for the
bridge and is yours to carry out; §3 names a path found and not mended; §4 and §5 say what cannot be placed and why),
`docs/1967/landmarks4.md` (Warfleet's list entries as read), `reports/agents/ways.md` and
`reports/agents/platforms.md` (how a path's bench and a lane's bank are made, and the two audits), and in `CLAUDE.md`
the note on Kingswear's train shed (a solid with air under it is a plan, a scenery list tagged `roof`, and its drawn
mesh is in the bake's `SKIP`: the mechanism the bridge's deck wants).

- Branch: `agent/warfleet`. Preview port: 4327. Scratch: the path the lead gives you.
- Your ground: Dartmouth's south side from the foot of Weeke Hill to Warfleet Creek, and the paths between Above
  Town, Swannaton Road and Warfleet Road: the roads' profiles and the ground they carve (`src/render/roads.ts`), a
  new landmark file for the bridge under `src/render/landmarks67/`, the scenery's lists
  (`src/gull/view/heightCapture.ts`) and the ground's rules where a new one is needed (in `src/render/dart.ts` and in
  the tests' real town, `tests/fabric/realData.ts`: a rule for the ground goes in both, and in `physicsGround` if the
  water's edge moves). No play, no radio line and no file's rules are yours. File 6 plays at the castle and St
  Petrox, 500 m to the east: keep out of its ground, and have its flights in hand because the wind reads the
  ground (`tests/gull/m6pilot.test.ts`, `m6end.test.ts`).
- Decision numbers: yours are D182 to D185.

## Why

The owner asked for it twice. On 14 December: "Please ensure Warfleet and the area to the castle is historically
accurate", and "Some roads are not drawn correctly … Please check for accuracy, connect and correct all roads and
paths." On 16 December: "Please check every path in the game and improve graphic fidelity - many seem to be too high
above ground, too thick or disconnected."

Two passes have been at Warfleet. The west lime kiln is its list entry's kiln, St Petrox stands on its yard, and
footpath ends meet. What a gull flying the road to the castle still sees wrong is the road itself: Castle Road should
cross Warfleet Creek Road on the stone bridge of 1863, and instead it dips eight metres into the valley, down to
the lower road's level and across it, with no arch and no road under it. A hundred metres north a footpath beside
Warfleet Road stands 1.5 to 3 m in the air for 100 m.

Judge each by a picture from where a gull is: flying Castle Road at 15 m towards the castle; standing on the lower
road looking up at the arch; and from the creek.

## What to build, in this order

Finish one whole, with its pictures and its tests, before the next is begun.

### 1. The bridge of 1863 (D99)

Research first, and write it down (`docs/1967/warfleet-bridge.md`): the list entry's own words for the bridge (span,
arch, parapets, pilaster buttresses, the steps from its south-west end), and the sheets of about 1904 and 1960 for
its line and width. Read for what each thing is; no text, plan or picture copied. Hosts this machine reaches are in
`dec14.md`; a site that refuses is not tried again. Every dimension the sources do not give is an estimate, and the
file's header says which.

Then the worked plan of `docs/1967/castleway.md` §2, in its order:

- Castle Road's profile held at its own grade over the crossing (about 12 m: a straight fall from 14.5 m at Weeke
  Hill's foot to 10 m beyond), with made ground under its approaches as the survey's ground wants (an embankment with
  turf sides, or retaining walls where the list entry or the sheets have them: say which and why).
- Its corridor kept out of the span in `carve`, so that Warfleet Creek Road keeps its own ground under the arch, and
  the road's faces left out across the span.
- The bridge as a model: arch, spandrels, parapets, pilaster buttresses, abutments and wing walls in the local
  rubble (`KIT_FACE.rubble`), on both presets.
- What is solid of it as a plan: the deck seen from under as its underside (a scenery list tagged `roof`, as
  Kingswear's shed is), abutments and parapets as boxes, so that a gull flies under the arch, stands on the parapet
  and walks the deck. The deck's strip of the roads' mesh and the model go into the bake's `SKIP` where the plan
  stands in for them. The landing glide keeps out of a `roof` solid already.
- The walkers and the cars on Castle Road over the span stand on the deck (`drawnFootAt`, `RoadNetwork.surfaceAt`:
  the bake's `footAt` there would be the lower road), and whoever walks or drives the lower road goes under it.
- The flight of steps the data has from the lower road up to Castle Road ((−23.5, −623.1) to (−27.9, −610.5)) meets
  both roads at their new levels.

Tests (`tests/gull/warfleetBridge.test.ts`, on the real town): the deck's level along the span and no step over
0.3 m on or off it; clear air under the arch for the lower road's full width and a lorry's height; a gull flown
under the arch and landed on the parapet with the pilot (`tests/gull/pilot.ts`: no teleports); a walker taken over
the bridge and one taken under it, feet within the people's limits (`tests/gull/peopleTown.test.ts`'s figures); the
steps walked with no step over 0.4 m.

### 2. The footpath beside Warfleet Road

Profile 967, from (−50, −468) to (−145, −415): 1.5 to 3 m over the ground at its middle for about 100 m, because it
lies inside the road's own corridor and `carve` gives the road the ground there (`docs/1967/castleway.md` §3). Find
what the sheets have there (a raised pavement behind a retaining wall is common on these hills; if so, draw the
wall), and bring the strip and the ground together. Give the two audits' figures before and after
(`tests/fabric/roadAudit.test.ts`, `wayAudit.test.ts`).

### 3. Only if 1 and 2 are done and seen

In this order: the path up the bank from Above Town drawn as a leaning slab (about (−286, −301)); the bank beside
Swannaton Road's hairpin, still a flat earth wall some metres high (about (−158, −414)); the hairpin at (−348, −351)
if anything of it still floats. If you do not reach one, say so in one line; do not begin it to leave it half made.

### Not yours

The creek's head, the east kiln and the two boat houses of 1904 (no footprint can be placed without guessing it
whole: §4), and the later houses west of Castle Road (D87: the owner's to decide).

## What this must not cost

- **The roads' draws.** The 58 vehicles, the kerbs' parked cars, the ferries' queues and the tank's round are seeded
  picks over the list of driven roads, and a change to that list re-deals all of them over the whole town (parked
  cars are solid: every scripted flight moves). Do not add, remove, split or reorder a road. A profile changed and a
  corridor kept out of a span should move none of them: show it with a test that the vehicles' plan and the parked
  cars are the same before and after, on both presets, or say exactly what moved and why it had to. If the bridge
  cannot be drawn without re-dealing the town, stop and say so before you do it.
- **The traffic's tests** (`tests/gull/roadTraffic.test.ts`, `tankPatrol.test.ts`, `ferryQueues.test.ts`,
  `tests/fabric/parkedClear.test.ts`) and the people's (`peopleTown.test.ts`, `townsfolk.test.ts`, `streams.test.ts`) in hand
  before and after.
- **The budget.** Run the `budget` suite before and after and give both tables; no cap is raised.
- **The jets' line and the helicopters' stations** are over the river, not here; a bridge 12 m up is under both, but
  `tests/gull/jets.test.ts` and `helicopters.test.ts` say so, not this brief.

## Hand back

As `dec14.md` says: commit small, push after each verified step, a trial bake that is not committed, `bake:diff`'s
table (expect changes only at Warfleet and along the paths you mended, and say what the lists gained), pictures
before and after on both presets in `docs/screenshots/warfleet/` (the same eye for each pair; `tools/shoot.cjs`
takes `GFX=balanced`), the report in `reports/agents/warfleet.md` (what was measured first, what changed, the
interfaces, every estimate, what was run with its numbers, what is left, D182 to D185, and proposed text for
`CLAUDE.md`), and the backlog's rows brought up to date (rows are single lines of four columns).
