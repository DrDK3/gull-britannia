# Brief: the buildings that were something else in 1967 (agent was67)

Branch `agent/was67`, preview port 4387, decisions D347 to D351. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then `docs/1967/buildings-record.md` (the agent `record`'s, 25 December): the rows named below are your work, and
each row's own words (where, what stood, what is drawn, what to do, how sure) are the brief for it. The paragraphs
of `CLAUDE.md` that begin "A building's look is seeded by its number", "A building taken out of a road opens the
road", "Kingswear's seven wide houses are drawn as their ranges", "The satellite picture is today's", "A listed
house is one line in a table" and "The street's solid things must not depend on the preset" are the rules you
work inside.

- Your ground: `src/gull/view/era1967.ts`, `src/render/layout67/plan.ts` (`BUILDINGS_1967`, `KINGSWEAR_LATER`,
  `KINGSWEAR_HOUSES`, `TOWN_BLOCKS` and what they need), `src/render/layout67/ground.ts` where a taken-out house's
  roof must be grassed over, one line each in `src/render/fabric/listed.ts` for the rows below that ask for a line
  (add yours together at the end of a section and touch no other line: agent `storeys` is in that file), tests of
  your own in `tests/gull/` and `tests/fabric/`, `docs/1967/was67.md`.
- Not yours: `src/render/fabric/` otherwise (agents `houses2` and `storeys`), the landmarks' files (agent
  `fronts`), shops' trades and lettering, roads and ground levels, the people.

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) The record found some forty outlines of today's data that were another building, or no building,
in June 1967: flats where a garage, a school or a removals store stood, houses on Kingswear's hill that the sheet
of about 1960 does not show, a hall that is missing. A stranger from Dartmouth who was there in 1967 sees these
at once.

## What to do, in this order (surest first; a commit for each row)

Do the rows the record marks **read** or **inferred**. Leave every row it marks **guessed** or "cannot be placed"
exactly as it is: the owner is being asked (the record's §6).

1. **R-16** the Kingswear house at (340.8, 134.8) put back (one line out of `KINGSWEAR_LATER`; no number moves).
2. **R-15** the Flavel church's hall of the 1950s, an entry in `BUILDINGS_1967` beside the church.
3. **R-67** Townstal Farmhouse as two gabled ranges with its line. **R-65** Kingswear Park's hotel as an L of
   two pitched ranges.
4. **R-13** Holdsworth House as the Higher Street school, **R-12** the removals store and yard on Mayor's
   Avenue, **R-11** the motor agent's garage: each recast on its own outline, its number kept (D337: recommended
   yes, built as recommended). No name of a real firm or make is drawn: MOTOR ENGINEERS, REMOVALS & STORAGE,
   COUNTY PRIMARY SCHOOL at most, by the signs' rule (`docs/signs.md`, `tests/gull/signsFit.test.ts`).
5. **R-29** the east stone warehouse (a line), **R-30** the sail loft's and the west warehouse's boarding,
   loading doors and hoist beams (drawing only, a hand proud of the wall).
6. **R-54** Warfleet's terrace recast as the pottery's stores.
7. **R-61, R-62, R-63** Kingswear's houses and garages that the sheet of about 1960 does not hatch, taken out
   with garden in their place (D338: recommended yes). File 5 passes the six of R-61: say so on that commit.
   A roof left in the picture is grassed over by `grassedDrape` so that no tree moves.

Not to do: R-27, R-28, R-43, R-44, R-47, R-55, R-64 (guessed), R-42, R-46, R-66 (cannot be placed), R-45 (the
plot is guessed), R-26 and R-31 (heights by the streets' rule: agent `storeys`).

## Rules for every row

- **Nothing is renumbered.** A building taken out or recast keeps its number or its area is marked
  `keepNumbers`; `tests/gull/sandquay67.test.ts` pins the count, and you change that pin only by the number of
  buildings you took out or added, saying so.
- **No shop is made or unmade**, no trade moves (`tests/fabric/facadeAudit.test.ts`), and the dressing's and the
  people's plans must come out the same beyond 40 m of what you changed (`tests/gull/streams.test.ts` is the
  pattern; `tests/gull/townsfolk.test.ts`, `peopleTown.test.ts`).
- **An outline taken out that closed a road goes into `ROAD_GHOSTS`** (`src/render/population.ts`, one line,
  marked `// handoff:`), so that the traffic, the parked cars and the tank's round are not re-dealt.
- **You bake nothing.** Every commit's message ends "bake: <where>" or "bake: none"; the lead bakes on the merge
  and flies the files again. Before a solid commit run a trial of the tests that would move with it and say
  which you ran: `tests/gull/solids.test.ts`, `townsfolk.test.ts`, `streams.test.ts`, `tankPatrol.test.ts`,
  `motors.test.ts`, `kingswear5.test.ts`, `grassOver.test.ts`, `tests/fabric/housesSame.test.ts` (changed on
  purpose only where you worked), `facadeAudit.test.ts`, `hillCut.test.ts`.
- **Nothing tall by the water** without the jets' and helicopters' tests (`tests/gull/jets.test.ts`,
  `helicopters.test.ts`); nothing over 12.7 m between St Saviour's tower or the bank's flat and the Boat Float;
  nothing solid added before the two Custom Houses or over a perch.
- What each thing looked like is mostly **not known**: draw the plain form the row gives, say in
  `docs/1967/was67.md` what is read, what is inferred and what is your guess, and copy no text, plan or picture.
- No download, no install, no new dependency. If a command is refused, stop that line of work and say so in the
  hand-back; do not work round it.

## Verify and hand back

Type check (it reads the tests), lint, your tests and the ones above; a build; pictures before and after of each
row from a gull's height and from the street, on Balanced and Smooth (one browser at a time, taking your turn:
`dec14.md`), kept small in `docs/screenshots/was67/`. Commit and push after every checked step: the machine has
been restarted twice today. Report in `reports/agents/was67.md`: each row as done, changed or left and why; the
bakes owed, by place; the tests run with their counts; what is guessed; rows D347 to D351 for anything the owner
must decide; and a paragraph for `CLAUDE.md` at the foot of the report (the lead adds it).
