# Helicopters and flags (the lead, 14 December 2026)

The owner's list of 14 December, O-27 ("Please ensure all flags and ensigns are consistent and change direction with
the wind") and O-28 ("I want to add historically accurate Russian helicopters to the air traffic"). Built by the lead
on `lead/dec14` while the agents' pool was spent.

## What changed

### Flags (O-27)

Three kinds of flag did not follow the wind; all now do, the same on both presets.

| Flag | Before | Now |
| --- | --- | --- |
| Towers (St Saviour's, the castle's, a church with `flag`) | a rigid cloth in the landmark's mesh, on one bearing | `towerFlag` draws the staff and its post and hands the cloth to the dressing's wind-driven mesh (`addTowerCloth` → `DressingInput.cloths`) |
| Moored boats' ensigns | part of each model, pointing wherever she lay | `ensignAft` records the hoist; `BerthedFleet` flies one instanced cloth a boat from the wind where she lies |
| File 2's corner pennants | fixed | `'flag'` patches of the parade's dressing |

The moored ensign is drawn once (`ensignGeometry`): the red flag with the Union canton (saltire and cross) and a gold
star over a gold bar, or the naval one in white with a red star and a blue foot. Its two skins are wound by rule
(`fan`): the first build had them inside out, and every ensign showed the far face's plain red.

### Helicopters (O-28)

| Piece | File |
| --- | --- |
| The driver (a `MoverDriver`, 'helicopters'): machines, stations, schedule, the visit, strike and downwash tests | `src/gull/game/helicopters.ts` |
| The mission's side: the warning, the strike, the downwash, the plate's cue, the review's remark | `src/gull/game/helicoptersPlay.ts` (`Mission.helis`) |
| The three machines, their rotors | `src/gull/view/heliModels.ts` |
| Drawing them: rotors turning, the disc, lights, spray on the water, a struck machine's smoke | `src/gull/view/helicoptersView.ts` |
| Sound: the loop `src_heli`, the one-shot `heli_wash` | `src/gull/app/sound/recipes.ts`, `src/gull/game/soundscape.ts` |
| Mother's lines and the Committee's remark | `src/gull/game/story/common.ts` (`heli.*`, `heli_strike`) |
| Research | `docs/1967/helicopters.md` |

The machines: the Mi-4 transport, the Mi-6 heavy, the Navy's Ka-15. The Ka-25 and the Mi-8 were left out as too late
for June 1967.

The rule the player is told: **go round a helicopter, never under it, and keep off the blades.**

- Among the blades or against the body, flying: struck, once a visit. A tumble, the beak emptied, the breath gone,
  one rung (never the end of a file), and the machine goes home climbing and smoking.
- Under the rotor, flying: pushed down and out. No incident, the beak kept, never into the water.
- On its feet or afloat: ruffled, once a visit. Nothing else.

## Interfaces others need

- `Helicopters.begin(ctx, { type, station, down, dwell })` begins a visit now (tests and picture scripts); every
  random draw is still made, so the seed's later visits are as they were.
- `HELI_STATIONS` are open water and must stay so; `hoverH(type)` is the pose's height in the hover.
- `HelicoptersPlay.about()` is true while a machine is in the air; `JetsPlay.allowed()` reads it.
- `HELI_PARTS` says where each type's rotors, lights and smoke are in the model's frame.
- `Builder`, `noseNumber` and `RGB` are now exported from `src/gull/view/jetModels.ts`, and `glowPoints` from
  `jetsView.ts`.
- A new flag: a pole's goes in the dressing's plan; a tower's through `towerFlag`; a boat's through `ensignAft`.
  Never a cloth built into a model.

## What is left, and what the owner must decide

- D59 (`reports/backlog.md`): whether a helicopter should watch (an eye on the alert ladder, a searchlight in
  File 4), land, come more or less often, or come in Files 2, 5 and 6.
- The Mi-6's length and wing span are from memory (`docs/1967/helicopters.md`): check against a printed source.
- Church weathervanes still point one way.
- The helicopters are not in the budget suite's fixed views (one machine is one body, two or three rotors, a disc:
  about 3,000 triangles while it is about).
