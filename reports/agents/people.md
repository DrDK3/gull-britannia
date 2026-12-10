# Agent "people": the town answers the gull

Branch `agent/people`, from main at 5b14894. The owner's ask (O-5, and the walkers' half of O-4): walkers are solid,
and "people should act in random (real) ways to a gull approaching them, from running away, to trying to kick them,
throwing things at them, feeding them, or waving their arms to frighten them."

## What changed

- **The street's people are movers of the game's own** (`src/gull/game/townsfolk.ts`, driver `'people'`). Each of
  the town's 1,287 people (987 standing, 300 walking; 361 of the standing are File 2's crowd, away outside File 2) is
  a `Mover` of kind `'person'`. Each is one upright post, r 0.2 m, as tall as the person (sitting people at 0.75 of
  it), with `sight` false. The gull collides with them and goes round them; they hide nothing from guards.
- **The same people on both presets.** Walkers are planned on their own random stream (`createRng(seed + 404)`) and
  are 300 on both presets. Before, they were 380 on the higher preset and 160 on the lower, from the main stream. The
  occasion's crowd no longer skips people on the lower preset. Benches and standing people did not move: the CI
  budget suite's bench check passes on both presets (12 of 12 benches solid where drawn). **No bake is needed.**
- **They answer a gull that comes close** (within 4.5 m on foot, 6 m in the air). It is seeded and in character. It
  goes in four stages, each drawn: notice (the head turns, 0.35 to 0.7 s), a wind-up a player learns to read, the
  act, and a recovery. Nothing is random at play time: who answers how comes from `hash01(seed, person, meeting)`.
- **The drawing.** The shader-posed people (`src/render/people.ts`) gained ten poses: run, kick, throw, offer, wave,
  duck, point, salute, look, shield. They are driven from the game's pose (`posedAs` in `src/gull/app/game.ts`).
  Under reduced motion the idle clock stops, so waving arms hold still. The wind-ups and acts are slow and large
  enough to be read anyway.
- **Thrown things are drawn by kind.** A cap, a ball of paper, a sandal, a crust, a chip or a tea biscuit
  (`missionView.ts`). Never a stone.
- **Food can be eaten, carried, or lost to another gull.** The flock has a new `'thief'` behaviour
  (`ambient.ts`). The first food a file gives always draws a thief after 6 s if it is left lying. After that the
  chance is 0.6, after 4 to 8 s. If Scrumpy picks the food up first, the thief is called off.

## Who answers how

Each person has a nature (their usual answer, chosen 70% of the time) and a second answer (the rest). Both are drawn
by weight for their kind:

| Kind | Answers (weight) |
| --- | --- |
| child | chase .45, feed .25, point .2, flee .1 |
| in a deckchair | ignore .55, shoo .25, throw .2 |
| on a bench | feed .4, shoo .25, throw .15, ignore .2 |
| fisherman | guard .5, shoo .3, throw .2 |
| with a dog | dog .8, shoo .2 |
| with food | guard .55, flee .2, shoo .25 |
| with luggage | guard .35, flee .3, shoo .35 |
| garrison off duty | salute .45, feed .3, shoo .25 |
| uniformed civilian | shoo .6, point .25, salute .15 |
| man | kick .25, throw .25, shoo .25, duck .15, ignore .1 |
| woman | flee .3, feed .3, shoo .25, duck .15 |
| shirtsleeves | throw .3, feed .25, kick .2, shoo .15, point .1 |

An answer is fitted to what the gull is doing:

- A kick at a gull in the air becomes a duck or a shoo.
- A chase becomes a point.
- A throw from closer than 1.6 m becomes a kick or a shoo.
- A feeder who has fed twice this file points instead.

On the real town, with the gull going among the seven busiest places for 20 s each, on foot and in the air, 50
answers were given: shoo 30, duck 16, flee 10, point 10, throw 6, feed 5, guard 4, kick 3, chase 2, dog 1
(`tests/gull/peopleTown.test.ts`).

### What each does to the gull and to the score

| Answer | Wind-up a player sees | What happens |
| --- | --- | --- |
| kick | the leg drawn back (0.55 s, held up to 2 s more while the gull is still walking in) | a gull on its feet within 1.15 m is shoved about a yard and into the air (`Gull.shove`), and keeps what it carries. Never a tumble. Out of reach: a stomp at nothing |
| throw | the arm drawn back (0.7 s) | a lob at 9 m/s aimed where the gull will be. A hit (within 0.45 m) knocks it off its line, about 3 m/s sideways and 1.5 up, with a squawk; no damage, no tumble. A gull that moves at the wind-up is missed (counted as a dodge if it passes within 1.2 m). A crust or chip that misses lands as food |
| feed | the hand held out (1 s) | a crust (or a chip, one in four; a tea biscuit from the garrison) tossed gently short of the gull. It is a real item: crust 6, chip 15 (+25), biscuit 8 to the food score |
| shoo | both arms up (0.4 s) | a gull on its feet within 2.6 m is put into the air, gently |
| flee | a gasp | a walker turns and runs off along the pavement at 3.2 m/s; a standing person flinches back behind raised arms |
| chase (children) | a whoop | runs at the gull at 2.8 m/s, up to 5 m from where they stood, and puts it up if it is caught on its feet; then goes back |
| dog | a bark | the dog lunges; a gull on its feet within 2.2 m is put up |
| duck, point, salute, guard | the pose | nothing to the gull. They tell the player who is about |
| swat | at once | a gull put down on a head is swatted off |
| splatted | they look up | a dropping on them (or on their shoes) gets both fists at the sky and an "Oi" |

Nothing here costs score or the mission. Kicks, shoos and hits move the gull; food adds to the food score as any
food does.

## How the fuss meets the alert ladder

A kick, a throw, a shoo, a bark or an "Oi" is a fuss with a carry (8 to 22 m). If a soldier on duty (not a
civilian, not off duty) is within carry, the fuss raises the alarm through the house's own call:
`raiseAlert('shout', HEAT.shout)` and `emitNoise(at, carry, 'shout')`. That is one incident and one rung at most,
by the ladder's own rule (`alert.ts`). It is held by "a fuss in a soldier's earshot is one incident on the ladder"
in `tests/gull/people.test.ts`. The guards then come to see by their own hearing. Nothing about how a file's guards
or civilians see, hear or raise the alarm was changed. Every m*pilot acceptance flight passes.

## New lines of text

Mother, once a file each (`src/gull/game/story/common.ts`). All are under 140 characters, with no exclamation marks
and no key letters:

- `common.people_fed`: "A civilian has given you a crust. Accept it. The Section does not refuse rations."
- `common.people_kick`: "He kicked at you. Missed, of course. Keep a yard from the shoes."
- `common.people_hit`: "Hit by a %what%. A gull that keeps moving is a poor target. Be one."
- `common.people_shoo`: "Shooed. They wave, you leave. It is not personal."
- `common.people_swat`: "That was a head, Scrumpy. Not a perch. Not in any file."
- `common.people_stolen`: "Another gull had your crust. There will be a form."

Also:

- A toast: "Another gull had the crust" (or the chip, or the tea biscuit).
- Sound captions: "Shoo", "Oi", "Child whoops".
- New synthesised sounds in `recipes.ts`: shoo, oi, gasp, whoop, kick.
- A new item name: "Tea biscuit".

## Interfaces others need

- `Townsfolk` (`src/gull/game/townsfolk.ts`) is found with `world.movers.driver<Townsfolk>('people')`. It offers:
  - `folk[]`, each with its pose, progress and answer;
  - `reset(closed, occasion, waterLevel)`;
  - `splatAt(at)`;
  - `given`, a count of each answer;
  - `near`, the people thinking about the gull now;
  - `about`.
- `TownsfolkPlay` is `Mission.people`. It offers `stats` (fed, ate, kicked, pelted, dodged, shooed, swatted, stolen,
  voices, heard) and `log`.
- `MoverEvent` now includes `PersonEvent` (shove, throw, voice, answer). `MoverContext.gull.vel` is optional.
- `Gull.shove(push)` is a handoff in `gull.ts`: a gentle push, never a tumble.
- `Flock.sendThief(at, from)` and `callOff(t)` are in `ambient.ts`.
- `StreetLife.peoplePlan()`, `routeLength`, `routeAt`, `walkPlace`, `feetOfWalker` and `peopleFrom(fn)` are in
  `src/render/population.ts`, and are marked `// Gull Britannia:`. When `peopleFrom` is set, the street draws its
  people where the game says they are.
- `tests/gull/moverPlans.ts` `addTownsfolk(world, detail, closed, occasion)` builds the people as the game does.

## Feet: where people floated, and why

People's own feet: on the real town, the gull went among the seven busiest places, on foot and on the wing. There
were 9,954 looks at the people near it inside the half-metre grids, as they walked, ran off, chased and went home.
The worst was **0.22 m** above what is drawn, a man walking on Kingswear's front (`peopleTown.test.ts` holds it
under 0.3 m). A walker under the Butterwalk reads 13 m *below* `footAt`, because `footAt` is the floor above him
there. He is on the street, as he should be. `tests/gull/feet.test.ts` stays green.

**The files' own Guards** were measured over a minute of each file on the real town. They stand on `World.groundAt`,
which on the game's world is `cellTop`, the highest thing in the cell. They were checked against what is under them
(`supportUnder`: the grid, the files' solids, the decks, the water). Most stand true: m4's frigate crew, for
example, are on the frigate's deck. These do not:

| File | Who | Highest above what is under them | Where |
| --- | --- | --- | --- |
| m1 | the baker (civilian) | 1.55 m, at one point on his round | (−314.1, 42.1) |
| m3 | Pte. Borovsky (the net man) | 3.80 m, at one point | (−271.8, 378.5), on the rail's line |
| m3 | Sgt Sorokin (on the tower) | 1.55 m, all the time | (−413.6, 346.3), `groundOverride` = eye − 1.75 |
| m3 | corporal, Kulik, Osipov, Lapin | 2.0 to 3.3 m *below* the water there | the Boat Float, about (−305, 380): h 0.05 to 0.14 with the water at 2.06 |
| m5 | Kulik | 1.40 m | (−224.7, 979.6) |
| m6 | Sorokin | 2.60 m | (−224.1, 1177.0) |
| m6 | the orderly | 0.78 m (2 m grid) | (−753.2, 1004.2) |

The likely cause is `Guard.ground()` taking `world.groundAt`, which is `cellTop`: an eave, a rail or a tree in the
cell lifts the guard onto it. I did not change it. Moving a guard's feet moves his eyes and his sight lines, and the
brief kept those as they are. See the owner's questions.

## Budget and timing

Draw calls and triangles, all passes, from CI's budget suite (main at its latest green run, against this branch):

| Preset, view | main | people |
| --- | --- | --- |
| performance s05 | 409 / 3.44 M | 409 / 3.45 M |
| performance s08 | 668 / 3.80 M | 668 / 3.80 M |
| performance m1 | 560 / 3.83 M | 561 / 3.84 M |
| performance m6 | 456 / 3.68 M | 457 / 3.72 M |
| balanced s05 | 944 / 7.95 M | 945 / 7.94 M |
| balanced s08 | 1282 / 7.71 M | 1282 / 7.69 M |
| balanced m1 | 1640 / 10.98 M | 1642 / 10.96 M |
| balanced m6 | 1808 / 12.93 M | 1808 / 12.96 M |

All are within the caps. Performance m6 is 1% up from the extra walkers on the lower preset (160 to 300).

Step cost was measured in Vitest on the real town (machine shared, load average about 8 on 4 cores):

| What | Cost |
| --- | --- |
| The people's driver, gull far off | 0.10 to 0.15 ms a step |
| The whole movers step (all 1,287 people), gull far off | 0.28 to 0.41 ms |
| The whole movers step, gull on foot among the South Embankment's crowd (16 or 17 near) | 0.22 to 0.37 ms |

These figures come after cutting it down from 0.97 ms:

- walkers more than 50 m from the gull move every fourth step;
- their feet are read every metre, not every 0.2 m;
- the movers' index skips what has not moved;
- `prev` is copied field by field.

## Tests

`npm test` passes 1,096 tests in 120 files (main: 1,082). New:

- `tests/gull/people.test.ts` (12): flown with the player's inputs on a stand-in quay. It covers fed and eating it,
  kicked up and keeping the crust, a crust that hits a still gull and misses one that goes at the wind-up, shoo,
  chase, swat, solid, thief, splat, the alert rung, walkers waiting, and determinism.
- `tests/gull/peopleTown.test.ts` (2): the same people on both presets; feet on the drawn town while driven.

Two tests changed, with the reason in the test:

- `occasion.test.ts`: the occasion's crowd is now equal on both presets.
- `townsfolk.test.ts`: the totals are now equal on both presets.

`npm run typecheck` and `npm run lint` exit 0. CI on b01d19d: every job green.

## Pictures

All are at 960×540, posed with `tools/people/shots.json`, `shots-redo.json` and `shots-walker.json` (gull put in
place, then the game stepped).

- **`docs/screenshots/people/balanced/`: each answer caught in the act**, three frames each, on the default preset:
  - kick: the leg back, the swing, the gull in the air (Bayard's Cove);
  - throw: the wind-up, in the air, after;
  - feed: offered, tossed, the crust lying (Embankment);
  - shoo: both arms up, the gull lifting off;
  - flee: a standing woman flinching behind raised arms;
  - swat: a gull on a man's head and swatted off.

  A bystander joining in can be seen too: in the feed strip, a man in shirtsleeves kicks at the gull.
- **The gull stopped by a walker**, on both presets: `balanced/walker-*` and `high/walker-*`. A walker on the South
  Embankment comes up to a gull on its feet and stops 1.20 m short of it, for three seconds and more.
- **What I did not picture.** The before-and-after views of the worst mid-air places: both free-camera views I placed
  came out inside a balcony and a building, and I dropped them. The numbers above stand in for them, and the feet
  round's own pictures (`docs/screenshots/feet/`) show the places before. The answers were pictured on the default
  preset only. The drawing is the same on both, since the people and their poses do not depend on the preset.

## Handoffs (outside my ground)

- `src/gull/game/gull.ts`: `shove(push)`, marked `handoff: (people)`.
- `src/gull/game/mission.ts`:
  - routes the people's events;
  - steps `people`;
  - lets townsfolk throws hit or land as food;
  - sends a splat to the people.
- `src/gull/game/ambient.ts`: the `'thief'` behaviour.
- `src/gull/game/items.ts`: the tea biscuit.
- `src/gull/game/movers.ts`:
  - `PersonEvent`;
  - `gull.vel`;
  - index skip;
  - a post's `sight` only when thick enough.
- `src/gull/view/missionView.ts`: thrown things by kind; the biscuit model.
- `src/gull/app/sound/recipes.ts`: five sounds.
- `src/render/population.ts` and `src/render/people.ts` (vendored, marked `// Gull Britannia:`): the plan's
  interface, walkers on their own stream, new poses.

## What is left

- Traffic does not yet give way to a walker crossing; cars brake only for the gull.
- The answers are seen in the browser in the pictures here, but not yet in a browser suite.
- People outside the half-metre grids stand on the 2 m grid. By eye they look right in the views I took, but they are
  not measured.
- The guards' feet above (not changed).

## Questions for the owner

1. **Guards standing above the ground.** Six guards in four files stand 0.8 to 3.8 m above what is under them at some
   point, and four sailors in File 3 stand under the Boat Float's water. Should guards stand on what is drawn
   (`footAt`, as the people now do)? *Recommendation: yes, in a round of its own that re-flies every m*pilot. Their
   eyes move with their feet.*
2. **A kick that connects.** The kick never touches the gull: it is a shove into the air, by design. Is that the
   right side of family-friendly? *Recommendation: keep it so.*
3. **Food theft.** Food left lying draws another gull: always the first time in a file, then six times in ten. Should
   a stolen crust cost anything beyond the food? *Recommendation: no, the loss is the lesson.*
4. **More walkers on the lower preset** (160 to 300, so that both presets collide with the same people). It costs 1%
   of triangles on Performance. *Recommendation: keep it. The alternative is people a gull on Performance bumps into
   unseen.*
