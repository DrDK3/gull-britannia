# Brief: every landmark to the houses' standard, and true to its record (agent fronts)

Branch `agent/fronts`, preview port 4373, decisions D331 to D335. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then `reports/agents/briefs/houses.md` and `reports/agents/houses.md` (what the ordinary houses were given),
`reports/agents/briefs/houses2.md` (who is in which files now), and `docs/1967/landmarks-audit.md`,
`landmarks.md`, `churches.md`, `castle.md`, `kingswear-station.md`, `kingswear-hall.md`, `noss.md`, `sandquay.md`
and `rdyc.md`. The paragraphs of `CLAUDE.md` on churches, the castle, the fort, the College, the two stations,
the Custom Houses, the listed houses drawn by a kit, Kingswear's shed and goods shed, matt surfaces and a shader
that does not compile are yours in particular.

- Your ground: `src/render/landmarks67/` (all of it but `market.ts` and `butterwalk.ts`), `src/render/landmarks.ts`,
  `src/render/station.ts`, `bayards.ts`, `rdyc.ts`, `royalDart.ts` (but not its door and name on the Square's
  face: agent `ground11` has those), `noss.ts`, `src/render/sandquay67/`, the drawing in `src/render/railway.ts`
  (never `trainShedSolids` or the forms it reads), tests of your own in `tests/gull/` and `tests/fabric/`,
  `tools/fronts/`.
- Not yours: the wall's and the roof's shader and its plans (`src/render/fabric/`: agent `houses2`; if a kit
  needs one more thing from it, leave a `// handoff:` and say so, do not edit it), the Royal Castle Hotel, the
  Butterwalk and the Pannier Market (`houses2`), which house is which (`src/render/fabric/listed.ts`: propose a
  line in your report, change none), shop names and every other word on a board (`docs/signs.md`;
  `tests/gull/signsFit.test.ts`), the ground, the roads, the people, the additions, the garrison's posts.

## Why

The owner, 25 December, in their own words:

> Please maxise graphic fidelity and accuracy of all buildings in the game.

and, the day before: "please improve graphic fidelity of SAM sights and Dartmouth buildings". The first sitting
gave every ordinary wall depth in its openings, every ordinary roof its courses, and the backs their windows and
pipes. The landmarks were drawn earlier, each by its own kit, and many of them now stand beside houses that are
better drawn than they are: a church with flat lancets beside a cottage whose sashes have reveals. The best-known
buildings in the game should be its best. Agent `record` is reading the record for what is *wrong* across both
towns (`docs/1967/buildings-record.md`, when it lands on `lead/b10`: merge and use it); you make each landmark as
good to look at as it can be, and as true as its own entry lets you.

## What to do, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **Look first, at all of them.** Every landmark the game draws (the specs in `src/render/landmarks.ts`,
   `landmarks67/*Plan.ts`, and the buildings with files of their own: the fort, the two stations, the Yacht
   Club, the Royal Dart, the College, the castle, Kingswear's yard and Hall, Noss's and Sandquay's sheds, the
   bandstand, the inns, the boat house, Warfleet's kiln and bridge), each from three eyes on Balanced and on
   Smooth: 6 m from its door at a gull's standing height, 25 m off and up, and from where a file or the river
   shows it. A contact sheet a district. Then a table, `docs/1967/fronts.md`: each building, how it reads beside
   the ordinary houses next to it now (walls, openings, roof, what makes it itself), what its own entry or note
   says that is not drawn, and a rank. Commit the sheets and the table before you change anything: they are the
   befores.
2. **Work down the table, worst first, a whole building at a time.** A building is done when it is the best
   thing in its own picture. What to give it, as its record has it:
   - **Walls**: its stone as coursed, squared or rubble (D169's pattern for the churches), brick in its bond,
     render with its weathering and its plinth, slate hanging, weatherboard or corrugated iron on a shed, each
     with the stains a building of its age and place has (under sills and copings, at the foot, below a pipe).
   - **Openings with depth**: reveals, sills, heads and arches; a window's own glazing (a sash's panes, a
     lancet's tracery and leading, a mullion and transom, a warehouse's loading doors, a shed's sliding doors on
     their rail); a door with its panels, its furniture, its fanlight or hood and its step. Where a kit takes
     the builder's walls, the first sitting's depth is already there to be asked for; where it draws its own,
     draw them.
   - **Roofs**: slate in courses with ridge and hip tiles and lead in the valleys, lead in rolls on a flat or a
     tower, clay tile, corrugated iron or asbestos sheet on the yards' sheds; stacks with pots, flaunching and
     soot; rainwater heads and pipes; a skylight or a ventilator where the record has one.
   - **What makes it itself**: a clock's face and hands (standing at one time, never the wall clock), louvres, a
     bellcote's bell, a vane, a lamp over a door, a balcony's ironwork, a canopy's valance, a crane's or a
     slip's gear at a yard.
   Drawing only wherever it can be (the `landmark-fine` mesh, a hand proud of the wall at most), near detail in
   a level of its own (below, "What it may cost").
3. **True to its entry.** For each building as you reach it, read its list entry again where it has one
   (`britishlistedbuildings.co.uk` answers; the audit has the numbers) and its note in `docs/1967/`, and put
   right what is drawn against them. Known and not drawn: the Guildhall's buttresses and taller left bay; the
   blocked doorway in the north side of St Petrox's tower; St Petrox's west end, still in the old stone (D169's
   leftover); Kingswear Hall, whose look is a guess (`docs/1967/kingswear-hall.md`). Say in `fronts.md` what you
   read and what you guessed, building by building.

   **The record's rows that are yours** (`docs/1967/buildings-record.md`, written on 25 December by the agent
   `record` after this brief: read the row before the building, it names the entry, the file and line, and the
   one change). The first four are the worst the record found and are on the waterfront that Files 1 and 2 fly
   past, so do them first after the look round:
   - **R-1** York House: gables over the two outer bays only (three equal ones are drawn), the west 4 m, No. 1
     the Quay, a lower bay under a flat roof, panels hung in grey and purple slate, a brick and stone ground
     floor. **R-2** No. 2 South Embankment: no gable, a flat roof at the present eaves, a balcony of four bays,
     slate panels. **R-3** the Raleigh Hotel: a front of its own (two gables, two canted bays, a brick ground
     floor with two stone doorways). **R-4** No. 4: four storeys in the present height, a crested ridge. Today
     the last three are triplets. A gable or a bay taken off or put on is solid: one commit, "bake: the South
     Embankment and York House". Their paint is D340 (today's colours, or the entries' bare slate): build the
     entries' slate and brick, keep any colour you must guess quiet, and say so.
   - **R-48** the Guildhall, **R-49** St Petrox's doorway (both named above); **R-51** St Barnabas's front
     wall; **R-68** the castle's fortalice walls; **R-53** Warfleet's east lime kiln (File 6 passes: solid,
     with File 6's flights for the lead).
   - **R-32** the Dolphin's tiled front, **R-33** the Market Inn's lantern, **R-38** the Floating Bridge Inn
     (File 4 looks at it), **R-39** the Speedwell arch: drawing only.
   - **R-17** Bayard's Cove's conduit of 1857 (small and solid, on File 1's ground: keep it off the gull's
     landing places and say where it stands) and **R-40**, **R-41** the eight conduits in the streets and
     walls, where the row can place them: `monuments.ts` is their home.
   - **R-14** the North Embankment's shed is the town's clinic: windows, a door and a board (drawing and
     words; the board's words go through `docs/signs.md`'s rules, and no real person's name).
   Not yours: the rows about ordinary houses and streets (R-5 to R-10, R-18 to R-21, R-34 to R-37, R-69 to
   R-71: the next houses' sitting), the buildings that were something else in 1967 (R-11 to R-13, R-15, R-16,
   R-26 to R-31, R-42 to R-47, R-54, R-55, R-61 to R-67: a sitting of their own), and the trades' boards
   (R-22 to R-25, R-57 to R-60).
4. **After dark.** Files 4 and 6 are flown at dusk and at night. Each landmark's windows light with the town's
   (`DartScene.setDaylight`): find those that stay black, or glow where there is no window, and put them right.

## What is solid

- **You do not bake**, you commit no file under `public/geo/`, and you say at the head of each commit message
  whether it wants a bake and where ("bake: none", or "bake: St Petrox, File 6's flights"). Do the drawing-only
  work first. A change to anything solid (a wall, a roof, a tower's top, a porch, a step, a plinth) is its own
  commit, last, with the file whose flights pass it named from `CLAUDE.md`.
- **These do not move at all**: File 1's perches at Bayard's Cove and on the fort's wall head, on Dartmouth
  station's lead flat, and its lamp, gutter and windowsill at the Custom Houses; St Saviour's roof at
  (-396, 346) and its tower's leads; the bank's lead flat on the Quay; File 6's perches on the Old Battery
  (540.03, −689.63) and St Petrox's tower (499.55, −648.19), and nothing within 6 m of either; the College's
  clock tower at (-639.4, 1002.1); Kingswear's train shed and canopy as planned (`trainShedSolids`), and nothing
  within the trains' clearances (`reports/agents/trains.md`); the wing's roof at Sandquay from which File 4's
  guards look, and nothing new south of s 77 or nearer the road than c 8 in its yard.
- `tests/fabric/housesSame.test.ts` holds the town's solid meshes by their hashes. If a drawing-only commit of
  yours changes one, you have moved something solid: find it.
- A shader that does not compile draws nothing and only warns: after every shader edit look at a picture and
  read the log for "Shader Error" and "not valid". A number written into GLSL from TypeScript is a float literal.

## What it may cost

- **Triangles.** The far view must not grow: beyond about 70 m a landmark is drawn as it is today. Near detail
  is a level of its own (a `THREE.LOD`, or a pool that follows the gull as the fleet's deck gear does: grep
  `nearDetail`), at most 40,000 triangles more at any one eye on Balanced and Ultra and 15,000 on Smooth.
  `tests/gull/landmarks67.test.ts` (55,000) and `oldtown.test.ts` (43,000) cap the landmarks' meshes: the far
  level stays under them, and you may add a cap of your own for the near level. The `budget` suite's caps are not raised:
  give its table before and after on both presets (`docs/perf/budget-after.md` says how).
- **The frame.** Smooth 3 per cent and Balanced 5 at most, at seven eyes of your own among the landmarks, old
  against new turn about, alone on the machine as far as you can tell.
- **The load.** `node tools/measure-load.cjs <url> 3` at your first commit and your last; half a second at most.
  No new texture file, no outside asset.
- **Shimmer.** Tracery, leading, railings and slate courses crawl when they are a pixel wide: fade a thing out
  before it is.

## Pictures and the hand-back

Before and after, JPEG, 960×540, in `docs/screenshots/fronts/`, on Balanced and Smooth (and Ultra for anything
with glass, lettering or a custom shader): each building you worked from the three eyes of item 1, and from the
player's own chase camera where a file perches on it; one at dusk and one at night for item 4. A contact sheet
of the befores and one of the afters.

Run type check, lint, your own tests, `tests/gull/landmarks67.test.ts`, `oldtown.test.ts`, `churches.test.ts`,
`college.test.ts`, `bayards.test.ts`, `monuments.test.ts`, `listed.test.ts`, `finish.test.ts`,
`shadowCull.test.ts`, `signsFit.test.ts`, `trainShed.test.ts`, `kingswear4.test.ts`, `tests/fabric/
housesSame.test.ts` and `facadeAudit.test.ts` (long), each alone, and the `budget` suite, and say what each said.

`reports/agents/fronts.md` as `dec14.md` sets out, with: each numbered item built or not, and the table's
buildings done and not done; how each is worked and what it costs; **which commits want a bake and where**;
what was read and what is guessed; every `// handoff:`; what still reads as a model and why; D331 to D335 as
rows for `reports/backlog.md` (what you built, what you recommend, "Open: built as recommended"); O-104's row
brought up to date; and a paragraph for the foot of your report that the lead can paste into `CLAUDE.md` (you do
not edit `CLAUDE.md` yourself).
