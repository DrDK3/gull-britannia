# Agent "crew": the river's vessels are manned

Branch `agent/crew`. The owner (26 December 2026): "The steam ferries need crew" (backlog O-115). The people are in
`src/gull/game/crew.ts`, their drawing in `src/gull/view/crewView.ts`, the tests in `tests/gull/crew.test.ts` and the
pictures in `docs/screenshots/crew/`.

## The census

| Vessel | Aboard before | Aboard now |
| --- | --- | --- |
| PS Duke of Devonshire | nobody | 8 crew, 16 passengers (fewer in the evening) |
| Higher Ferry | a fixed man in the control room; a few plain foot passengers | 4 crew, two sets of foot passengers (9 in all) |
| Lower Ferry, two floats and their tugs | a fixed skipper; plain foot passengers | each: 3 crew, two sets of foot passengers (6 in all) |
| Passenger ferry | a fixed skipper and passengers | 2 crew, 6 passengers |
| Totnes boat | a fixed skipper and passengers | 2 crew, 18 passengers |
| Dittisham launch | a fixed skipper and passengers | 2 crew, 6 passengers |
| Patrol vessels, picket boat, S-197, dinghies | as their files have them | unchanged (part 6, not done) |

"Fixed" means built into the boat's model: they never moved a finger.

## Who stands where, and what each does

| Where | Who | Through the round |
| --- | --- | --- |
| Duke, bridge | master | telegraph while she lies and steams; out to the wing, looking aft, while she backs out and again as she comes in |
| | helmsman | hands follow the wheel; looks astern while she goes astern |
| Duke, forward | mate | watches the rope leaving and returning |
| | deckhand | hauls in, coils down, walks to the hatch and back, has the heaving line swinging for the return |
| Duke, amidships | engineer | at the skylight, wiping his hands |
| | stoker | up at the rail for air, back of the wrist to the brow, and below again by the deckhouse |
| | purser | at the gangway until she is off, then aft among the passengers with rack and satchel, and back |
| Duke, aft | political officer | greatcoat and clipboard; counts one side, then the other, then writes |
| | two garrison men off duty | talking |
| Duke, passengers | nine on the seats, a woman holding her hat on, a boy, three on the saloon roof | the boy points at the gull; a man on the roof points at the gull, and at the cruiser when the river opens |
| Higher Ferry | a man at each prow | the one at the slip lowers, waves the cars off and on, lifts; the other rests |
| | control room | a hand on each controller, eyes on the leading end |
| | collector | walks between the lanes and stops at each row, under way only |
| | foot passengers | walk off after the ramp is down, nearest first; the next set walks on |
| Lower Ferry | deckhand | winds the ramp, tends the rope while the tug swings, walks to the other ramp |
| | collector | works the float under way, faces the slip at it |
| | tug's skipper | turns the wheel hard over during the swing |
| Passenger ferry, Totnes boat, launch | skipper, boy with the bow rope, passengers | wheel, rope at the stage, sitting and standing |

Under reduced motion all but those who board and go ashore keep one place and one pose. A gull within 15 m turns heads
(those who can see it); one within 0.9 m is given room. Nobody is solid, speaks or draws a guard's eye.

## How it is built

- They are the **street's own figures**, put through the street's own draw (`StreetLife.aboardFrom`), not a new mesh. That
  was chosen because the title has 55 programs of 56: it adds no mesh, no draw call and no program, and they get the
  street's faces, walk and idling. What they hold is in the crowd's held-things mesh (four new props).
- Where each is and what they do is a function of the vessel's state and the mission's clock, with no memory, no random
  number and no wall clock. The steamer's people go by metres run; the ferries' by seconds since the slip.
- The view puts each on the vessel's model as drawn, bob and all. Nobody is drawn beyond 250 m.
- The figures once built into the boats are kept for the measured shapes only (`kit.solid`) and no longer drawn.
- In File 5 the ferry is built with the man it had, and the steamer there is not sailing, so nobody is added. The steamer
  does not sail in Files 4 to 6 (`STEAMER_POLICY`).

## Cost

| | Before | After | Cap |
| --- | --- | --- | --- |
| Title: vertices | 7,468,439 | 7,296,479 | 7,730,000 |
| Title: programs | 55 | 55 | 56 |
| Title: made | 1573 | 1573 | 1726 |
| Balanced, Lower Ferry: calls / triangles | 1231 / 8.47 M | 1225 / 8.42 M | 1370 / 8.75 M |
| Balanced, File 6's opening | 1737 / 13.85 M | 1737 / 13.84 M | 1990 / 13.90 M |
| Balanced, town roofs | 901 / 8.57 M | 895 / 8.53 M | 1000 / 8.80 M |
| Smooth, Lower Ferry | 644 / 3.99 M | 638 / 3.95 M | 730 / 4.15 M |
| Smooth, File 6's opening | 443 / 3.91 M | 443 / 3.89 M | 520 / 4.05 M |

It is cheaper than before because the built-in figures are gone. No cap was raised. These views were not chosen for the
steamer: a view close beside her with all 24 aboard has no budget figure. The gate and budget runs were made before the
last small changes to where the ferries' people walk, which add nothing to draw.

## Read and guessed

Read: the paddle steamer preservation society's page on Kingswear Castle (coal-fired, 1924, up to 400 passengers), and
Wikipedia on the Lower Ferry (floats worked by tugs) and the Higher Ferry (guided by cables, driven by paddles). Three
other pages did not serve and were left alone. **Guessed:** every crew's number, station, dress and duty, and that a
collector worked each ferry with a satchel and machine.

## What was run

- `crew` 15 tests: the roster; feet on the deck as drawn and clear of her fittings and of each other through the whole
  round and every stop; nobody quicker than a walk; nobody through a car in forty minutes of the timetable; reduced
  motion; the gull; the drawing. The car test found six people walking through cars; all six are mended.
- Alone, all passing: handThings 3, heldProps 8, moverShapes 2, solids 24, afloat 11, steamer 17, m5 31, jets 49,
  helicopters 19, medals 17, photographs 24, deckLoad 4, townsfolk 10, people 17, streams 4, vessels 10, looseCraft 11,
  bowWave 5, fittings 11.
- Pilots, before and after alike: m5pilot 8, strangerFinishes5 1, m4pilot 7, m6pilot 6, m6end 4. These ran before the
  ferries' last walking changes, which touch no file's play.
- `tools/movers-shapes.ts` rewrote `moverShapes.json` byte for byte. Nothing was baked and nothing under `public/geo/`
  changed. The whole `npm test` was not run here.
- The `gate` suite 31 of 31 and `budget` 35 of 35, before and after.

## Still open

- **The Higher Ferry's lattice gates** are drawn shut across both prows at all times. Her cars always drove through them
  and her foot passengers do too. The test excepts those 0.45 m. They want to run back with the ramp.
- **People of the street, not mine, seen standing over the water** at a slip beside the Dittisham launch
  (`dittisham_under_way.jpg`, a queue of five) and on the mud beside the Lower Ferry (`lower_at_slip.jpg`). I did not
  look into either.
- The skippers' heads are often hidden by the wheelhouse's window head and side-light screens from a gull's height.
- Part 6 (a watch on the patrol vessels and picket boat, a man sculling) is not done: D405.

## Decisions for the owner

- **D403.** The steamer's passengers are aboard while she lies at her buoy between rounds too. Built so; the other way is
  to have them come off by boat, which nothing draws.
- **D404.** A political officer counts the passengers and nobody remarks on it. Built so.
- **D405.** No watch on the garrison's vessels. A man there who looks like a guard but sees nothing would teach the player
  the wrong thing in Files 4 and 6. Recommended: leave them, or give them eyes as part of a file.
- **D406.** Fewer passengers in a file that starts at six or later by the summer clock (File 2). Built so.
- **D407.** Nobody aboard is solid; a gull that lands among them is given room instead. Built so.

## For CLAUDE.md

- **The river's vessels are manned by a plan, and drawn by the street.** `crews()` (`src/gull/game/crew.ts`) says who is
  aboard each vessel and `poseOf` where they stand and what they do, from her state (`steamerNow`, `riverNow`) and the
  mission's clock alone, in her model's own frame (x to starboard, −z the bow). `CrewView` (`src/gull/view/crewView.ts`)
  puts them on her model as drawn and hands them to the street's own people (`StreetLife.aboardFrom`, room for
  `ABOARD_MAX`), so they cost no mesh and no program; nobody is drawn beyond 250 m. They are not movers and not solid. The
  figures once built into the boats stay in `kit.solid`, for the measured shapes only: take one out and
  `moverShapes.json` changes. File 5's ferry keeps the man built into her (`buildFerry`'s `crewed`). A change to a deck's
  fittings, a seat, a wheel or a car lane must be followed in `crew.ts`: `tests/gull/crew.test.ts` stands everyone on the
  drawn deck for a whole round and holds them off the fittings, the cars and each other.
