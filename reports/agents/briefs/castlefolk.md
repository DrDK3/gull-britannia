# Brief: the castle's people move (agent castlefolk)

Branch `agent/castlefolk`, preview port 4373, decisions D266 to D269. Read `CLAUDE.md` and `reports/agents/briefs/dec14.md` first.

The owner, 24 December 2026 (O-96), in their words:

> In free flight, when entering the castle, I need people to be moving - at the moment they are like statues.

## Why

Dartmouth Castle is where the owner sent players to find a hidden file (O-67), and a player who goes in finds wax figures. In free flight the Old Battery's passages hold one soldier, the archivist, standing at the middle gunport with `anim: 'read'` and `moving: false` (`src/gull/game/free.ts`, where the passages' perches are added); about the castle the street's standing crowd stands. The street's people do have an idle movement in their shader (`src/render/people.ts`), but from where a gull looks it is not seen, and nobody at the castle walks anywhere, works at anything or turns to look at a herring gull that has just walked in at a gunport.

File 8, "Casemate Closed", plays in the same rooms with its own cast (`src/gull/game/m8.ts`: the archivist as a guard, the two at the gun, the skipper): it is finished and tested, and is not to be changed except where a shared piece of code must serve both.

## What to do, in this order

1. **See what the owner saw.** In free flight, on Balanced, come to the castle as a player does: over the river to the Old Battery, in at a gunport and through the casemates, out by the stair, over the gun tower's platforms, the tearooms and St Petrox's yard. For every person there, take three frames a second apart and say who moves and by how much (a difference of the frames over the figure will do). List them in your report: who they are, where the code puts them, how they are animated. This list decides the rest; do not assume it.

2. **The passages: a small cast at work.** Give free flight's passages three to five of the garrison's people with something to do, on routines that run by the mission's clock (deterministic; the file's seed may vary them): walk between two or three places and do a thing at each. The archivist files, carries a box from the shelves to the table, reads at the gunport and goes back; a gunner polishes the 64-pounder's breech and stands back to look at it; an orderly brings tea along the passage and takes the mugs away; someone winds the field telephone and waits. Ordinary men a bit bored and fond of tea, never grotesque (`CLAUDE.md`, rule 3). They walk with the game's gait (`src/render/gait.ts`: feet that keep the ground), turn before they walk, and stop for the gull: a head that follows it, a step back, a shoo with the papers. No alert exists in free flight and none is to be invented: nothing here ends or changes a flight, the survey's station and the found file (`Free.passagesFound`, the `m8.found` line) work exactly as now, and the ways a gull walks (the doorways' mouths, the gunports, the stair) are never blocked: a man who would stand in one waits or steps aside. Use what exists (the guards' routines, the `figures.ts` poses and held things, the passages' places in `src/gull/game/passages.ts`) before writing anything new.

3. **About the castle: people who go somewhere.** The Old Battery's roof, the gun tower's platform, the path to the tearooms and St Petrox's yard want two or three of: a sentry who paces a beat and turns about at its ends, a pair of the garrison's foot patrol whose round comes by (`src/render/period/patrols.ts` has the patrols' plans: a new beat is a plan there, the same on both presets), visitors who walk up to the tearooms and sit. A walker is a mover of the street (`CLAUDE.md`: the movers, the people's plans, each place its own random stream): nothing here may re-deal the town's people or move a bench, and the tests that hold that (`tests/gull/townsfolk.test.ts`, `peopleTown.test.ts`, `streams.test.ts`, `monuments.test.ts`, which walks the path past St Petrox's tower) must pass. File 6 plays at the castle by night with its own ground and File 8 by day: check both still open as before (`tests/gull/m6.test.ts`, `m6end.test.ts`, the `m8` tests).

4. **Standing people read as alive from a gull's distance** (if time allows, and only at the castle first). If item 1 shows the standing crowd's idle movement is too slight to see at 10 to 25 m, say by how much, and propose the smallest change that makes a standing person visibly a person there (a look round, a shift of weight you can see, a hand to the hat): **D266**, with frames. It is worked once a person a frame and not in the shader (`CLAUDE.md`, the gait's paragraph, says why), honours reduced motion as the idle clock does now, and costs nothing measurable in the `budget` suite.

## What binds you

- Game logic is deterministic and DOM-free (`src/gull/game/`), with Vitest tests in `tests/gull/`: add `tests/gull/castleFolk.test.ts` holding that every one of the passages' people moves within any 20 s, none ever stands in a way in or out, none walks through a wall, the gun or another, and free flight's survey and found file are as before.
- The same on both presets. Reduced motion: people still walk; nothing flashes or swings the camera.
- You bake nothing and move nothing solid. If someone must stand on something that is not there, say so and the lead will see to it.
- Any new line Mother or a soldier says goes through `Mission.say` in the game's voice, and `tests/gull/story.test.ts` and `text.test.ts` pass. You should need at most one.
- Other agents' ground, not to be edited: the water (`src/render/water.ts`), the vessels (`src/render/afloat/`), the jets (`src/gull/game/jets.ts`, `jetsPlay.ts`, the sound's recipes), Kingswear's buildings.

## Hand back

`reports/agents/castlefolk.md`: item 1's list, who now does what on which routine (with times), frames a second apart showing each one moving on Balanced and on Smooth, which tests you ran with their exit codes, the `budget` suite's result, every new line, what is still a statue and why, and D266 to D269.
