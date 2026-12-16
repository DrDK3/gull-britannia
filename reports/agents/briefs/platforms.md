# platforms: the houses that are still sunken, and the earth on the tar (O-71 and O-73, second round)

The owner flew the live game at 08:30 on 16 December 2026 and wrote, among ten things:

> Please check for 'sunken houses' and correct

> Please check every road in the game for graphic fidelity - many seem to have breaks in the road, too high above
> ground, too thick or disconnected.

Agent `ways` did the first round: read `reports/agents/ways.md` and its brief (`reports/agents/briefs/ways.md`)
before anything else, and these bullets of `CLAUDE.md`: "A house on a hillside stands on a shelf cut for it, and
the ground is made in two places", "Beyond the town grid a road lies on the hill as drawn", "A long outline on a
hill is drawn as several houses", "A house's storeys are counted from its street", "A house at the tide stands on
a river wall", "Kingswear's long outlines are houses on the level", "Kingswear's platform 2 lies on a formation",
"After a bake, run `npm test` again". `ways` took the audit's sunken houses from 1,567 to 992, and left this.

## What is yours

1. **The 992.** `tests/fabric/sunkenAudit.ts` counts a house as sunken by its worst wall of 3 m or more: the
   ground over the door's level (30 houses), turf more than 0.3 m over the ground the wall was drawn for (732),
   or under 1.8 m of wall showing (406). Run `npx vitest run tests/fabric/sunken.test.ts --silent=false`: it
   prints the places. Sort them by kind before you write a line of code, and say in your report how many are of
   each kind. `ways` named three:
   - **under a road's bank**, where the road has set the ground: Kingswear's houses under Fore Street at
     (333, −81) and (285, −69), where no wall shows over the street at all; Above Town, Clarence Hill, Townstal;
   - **at the towns' grid's edge**, where the terrain beyond the 4 m grid is not cut for a house: at (−986, 360)
     roofs show in the turf;
   - **a terrace's lower houses**, cut for the whole outline's eaves and not their own.
   The owner's word is "correct". A house whose back is in the hill wants what St Petrox was given
   (`reports/agents/castleway.md`, E-28/D98): a platform cut at its own floor's level with a wall or a bank drawn
   where the cut stands, reaching as far as it must and no further. A house under a road's bank wants either its
   ground floor lifted to the road (its `datum`: the builder's street fit) or a retaining wall drawn under the
   road and an area before the house. Choose by kind, not house by house; a rule that fixes two hundred is worth
   ten that fix twenty each.
2. **Earth on the tar** (the lead's parked trial: branch `lead/tar16`, one commit, read its message). Where two
   roads on different levels share a cell of the ground, a wedge of earth lies across the lower one's tar:
   Kingswear's Fore Street above the station about (140, 130), the Brixham Road junction about (225, 186). The
   trial lowered the ground in every road's strip and traded buried edges for edges in the air, because nothing
   draws a wall down the edge it leaves standing. Either draw that wall (the roads' mesh, a retaining face in the
   ground's stone) or keep the rule to named places.
3. **Steep country paths that float** (the hairpin at (−348, −351), 1.36 m), and **country junctions that meet
   with a seam** (526 m counted as gap; `ways` tried two patches and took both out: read why before a third).
4. **A draped lane tilts across its width as the hill does** (D115's cost, seen by the lead after `ways` went
   live): at (−1310, −80) the road is banked like a track and a parked Land Rover leans about 15° on it. A real
   lane is benched into its hill. Cap a draped road's fall across its width (no more than about 1 in 12), and
   draw the bank above it and the skirt below it so that no edge is left in the air; the parked cars and the
   traffic read `surfaceAt`, so they follow. Parked cars are solid: this is a bake of the `cars` list too.
5. **The Floating Bridge's bar** at (−269, 957): the turf is 0.7 m over its own ground. With its ground right, its
   `joinery` can come out of `INN_SIGNS` (`tests/gull/inns.test.ts`, `listed.test.ts`).

## The rules that bind this work

- **The ground is solid, and it is made in two places.** Every rule for the ground goes in `src/render/dart.ts`
  and in the tests' real town (`tests/fabric/realData.ts`), in the same order. A change to the ground is a bake
  with every scripted flight in hand: the lead bakes at the merge, but you run a trial bake
  (`npm run build && npm run bake:collision && npm run build`, then `npm run bake:diff`) and say where it changed.
  Do not commit a bake.
- **No house is renumbered, no shop made or unmade, no terrace made or unmade** (`streetGroundAt` is what those
  rules read: keep it so). No tree comes or goes with a cut (`WoodlandInput.planGroundAt`).
- **Keep off what plays.** The files' perches, the people's feet (`tests/gull/peopleTown.test.ts`), the trains'
  line and Kingswear's formation, the tank's round, the Boat Float, the fort's yard, the College's terrace (agent
  `ramparts` is at work in the College's grounds and agent `passages` at the castle: leave both places alone),
  St Petrox's yard. If a cut would move ground within 6 m of a file's perch or a guard's post, leave that house
  and name it.
- **The audits go down, never up**: `tests/fabric/sunken.test.ts`, `wayAudit.test.ts`, `roadAudit.test.ts`,
  `facadeAudit.test.ts`, `hillCut.test.ts`, `contour.test.ts`. Lower their `NOW` figures to what you reach.
- **The frame's budget**: a wall drawn under every road is triangles in every view. Read the bullet "What lies
  flat is not drawn into the water's mirror" and report the four capped views on both presets before and after.
- **Look at it.** Every kind you fix: a picture before and after from the road at 1.8 m and from a gull's height,
  on `?quality=high` and with no query. A number that went down with a picture that looks worse is not a fix.
- After your trial bake, each alone, and say what each returned: the audits above, `peopleTown`, `townsfolk`,
  `filesFeet`, `feet`, `patrols`, `tankPatrol`, `roadTraffic`, `ferryQueues`, `trains`, `trainsPilot`,
  `kingswear3`, `kingswear4`, `kingswear5`, `monuments`, `listed`, `inns`, and the files' pilots (`m1pilot` to
  `m7pilot`, `strangerFinishes1`, `strangerFinishes34`, `strangerFinishes5`).

## Hand back

As `dec14.md` sets out: `reports/agents/platforms.md` with the audit's table before and after by kind, the
pictures, the trial bake's table, the budget's table, every `// handoff:`, what is left and why, and decisions
D134 to D136 for the owner.
