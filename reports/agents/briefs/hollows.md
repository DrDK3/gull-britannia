# Brief: the ground under the roads and paths, third round (agent hollows)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then `reports/agents/ways.md`, `platforms.md`, `castleway.md` and `warfleet.md` (how the roads' ground
was made over three rounds, and what each round left), and the rows O-70, O-73 and Z-16 of `reports/backlog.md`.

- Branch: `agent/hollows`. Preview port: 4341. Scratch: the path the lead gives you.
- Your ground: the roads' and paths' levels and the ground cut for them (`src/render/roads.ts`: the long profiles,
  `carve`, `clearTar`, `meetRoadEnds`, the paths' benches), the tests' real town where a rule for the ground is made
  twice (`tests/fabric/realData.ts`), the ways audit (`tests/fabric/wayAudit.ts`, `wayAudit.test.ts`,
  `roadJoints.test.ts`) and, for item 4 only, the door rule (`src/render/fabric/bays.ts`). **Not yours:** a road's or
  a path's line in plan (the 58 vehicles, the kerbs' parked cars, the 300 walkers and the tank's round are seeded
  picks over the roads as they lie: move a line and the whole town is re-dealt), the houses' street fit beyond a
  `// handoff:`, anything of the play. Agents `ninth` (the play) and `airnavy` (helicopters, vessels) are at work:
  keep out of their files.
- Decision numbers: yours are D212 to D217.

## Why

The owner, 16 December (O-70, O-73), word for word:

> Please check every path in the game and improve graphic fidelity - many seem to be too high above ground, too
> thick or disconnected.

> Please check every road in the game for graphic fidelity - many seem to have breaks in the road, too high above
> ground, too thick or disconnected.

Three rounds have taken the worst of it out (faces over 0.3 m deep from 24 km to 5.4 km; steps between two pieces
of one road from 245 m to 116 m with `meetRoadEnds`). What a gull still sees, by the ways audit as it stands on
`lead/small22` (metres, both banks):

| Count | All | Roads | Paths |
| --- | --- | --- | --- |
| buried (the drawn ground over the top) | 1,245 | 962 | 283 |
| buried edge | 2,302 | 1,261 | 1,041 |
| high (an edge in the air, no face) | 3,826 | 2,624 | 1,203 |
| thick (a face over 0.3 m) | 5,404 (3,127 over 1 m) | 2,787 | 2,616 |
| gap, step, hole | 479, 116, 110 | | |

## What is already found

**The green patch in the castle lane** (the ninth review's picture of the wood above the castle; the lead's probe,
23 December). At (492.6, −668.7), by the telephone box above St Petrox, a patch of turf lies in the tar. Naming the
place in `TAR_PLACES` changes nothing: every grid point there is already at its own cross-section's level. The
lane's long profile has a hollow kink (level at about 18.4 m past the corner of St Petrox's cut yard, then up at 27
in 100 to 20.4 m), and the 4 m grid's triangles run straight from the point below the kink (18.26) to the point
above it (19.19): 0.16 m over the tar between them. A grid cannot follow a hollow in a road. That is most likely
the class behind the 962 m of buried road, and you are to find out whether it is.

**A step is a ramp now, and a door cannot stand on it.** With `meetRoadEnds` the lane by Warfleet's new arch is a
ramp of 3 in 10 for 7.5 m where it was a step of 1.27 m, and the house beside it (number 3526, about (−12, −606))
has no door on any wall: the door rule (`doorBaysOn`) wants a bay level within 0.3 m and from 0.05 m over to 0.65 m
under the house's datum.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Before and after pictures of
every item from the same eyes, on both presets (`tools/shoot.cjs`; iterate at `W=640 H=360`).

1. **No turf over the tar at a hollow.** First measure: of the audit's buried and buried-edge metres of road, how
   many lie at a hollow in the road's long profile, how many at two roads on different levels in one cell, how many
   at something else (say what). Then a rule in the ground's own making for the class that is most of it (for the
   hollow: cut the points round it lower by what the grid cannot follow, or ease the profile there, whichever
   leaves less of an edge in the air; you choose and say why). The castle lane's patch is gone, the buried metres of
   road fall by at least half, and "high" and "thick" do not rise by more than a tenth of what "buried" falls
   (the last round's trade was the wrong way: `TAR_PLACES` exists because the town-wide rule put Kingswear's contour
   roads 3 to 4 m in the air).
2. **A side road meets the middle of a main road at the main road's level.** `meetRoadEnds` joins ends to ends. An
   end that comes in at the middle of another road's piece is eased to that road's surface there by the same rule
   (and the same limits: none made steeper than its hill by its joints). `tests/fabric/roadJoints.test.ts` holds it.
3. **The steep paths the first rounds left** (O-70's row): the hairpin at (−348, −351), where the strip floats
   1.36 m over the carved ground; the path up the bank from Above Town at about (−286, −301), drawn as a leaning
   slab; the bank beside Swannaton Road's hairpin at about (−158, −414), a flat earth wall some metres high. Each
   by a rule, not by a named exception, unless you can show the place is one of a kind.
4. **A door on a ramp.** A house whose only street wall is on a ramp too steep for the door rule gets its door at
   the low end with steps up to it, or at the bay where the ground crosses the datum, whichever a mason would have
   built; the Warfleet house has a door again and no house in the town loses one
   (`tests/fabric/facadeAudit.test.ts` counts doors; the lead's count before you start: 7 walls lost every door to
   the road joints and 7 gained one).

## Rules

- **The ground is solid.** Every item but the fourth changes it, so every item is a bake, and the lead bakes. Run a
  trial bake to see that the change is where you worked (`npm run bake:diff`), then **put the baked files back and
  do not commit them**. Say in your report which grids you expect to change and by about how many cells.
- **Every scripted flight after a trial bake**, with the baked files in place: `tests/gull/m*pilot*.test.ts`,
  `m6end`, `stranger*`, `firststarts*`, the tank's round (`tankPatrol`, `tankEntrance`), the traffic
  (`roadTraffic`, `ferryQueues`), the people's feet (`peopleTown`), `monuments` (the paths by St Petrox and the
  lychgate), `trains`. A test that fails by its own numbers is a fault, not load.
- **The audits' pins move only with a reason written beside them** (`wayAudit.test.ts`, `facadeAudit.test.ts`,
  `sunken.test.ts`, `contour.test.ts`): what the rule moved, and why that is the better town.
- **A rule for the ground is made in two places**: `src/render/dart.ts` and the tests' real town
  (`tests/fabric/realData.ts`), in the same order.
- Both presets collide with one bake: nothing solid may depend on the preset.
- Hand back when an item is whole, without waiting for CI; the lead merges, bakes, tests, looks and publishes.

## Report

`reports/agents/hollows.md`: what each item changed and where, the audit's table before and after, the measured
answer to item 1's question, the grids you expect the bake to change, the tests run with their numbers, every pin
moved and why, what is not built, and the decisions (D212 to D217) with what you built and what you would
recommend.
