# castlefolk: the people at the castle move (O-96)

The owner, 24 December 2026: "In free flight, when entering the castle, I need people to be moving - at the moment
they are like statues." Branch `agent/castlefolk`. Free flight only; no bake; nothing solid moved.

## 1. What the owner saw

There was no standing crowd at the castle. Between (440, −780) and (620, −560) ten minutes of free flight on the real
town held two people:

| Who | Where the code put them | How they moved |
| --- | --- | --- |
| The archivist | `src/gull/game/free.ts`, one `Npc` in the middle casemate at (548.6, −692.2) | Not at all. His pose is `read`, which runs on `Npc.phase`, and nothing in free flight ever advanced it (every other file does so in its tick). Three Balanced frames a second apart, over his figure (60 × 155 pixels): 19 and then 3 pixels of 9,300 differ, which is the picture's own noise. |
| One woman of the street's walkers | `StreetLife`, the footpath by St Petrox | Walks its 142 m to and fro, at the game's gait, like any walker. She is alive, but is seldom in view. |

Nobody on the battery's roof, the gun tower, by the tea rooms or in St Petrox's yard. So the whole castle was one man
who was literally a statue. That decided the rest: people were wanted, not a better idle.

## 2. Who is there now

Ten people on rounds (`ROUNDS`, `src/gull/game/castleFolk.ts`, stepped by `FreeFlight.tick`; the seed says only where in
his first stay each is found). Times with no gull near:

| Who | Round | A lap | Longest stand |
| --- | --- | --- | --- |
| Pichugin, the archivist (middle casemate) | Reads a box file at the gunport 10 s, goes to the rack and files 8 s, reads at his table 8 s; the file goes with him | 39 s | 10.6 s |
| The gunner (south-west casemate) | Polishes the 64-pounder's breech 11 s, stands back to look at it 5 s, looks out at the sea 6 s | 33 s | 12.0 s |
| The tea orderly (magazine and passage) | Fills the pot at the samovar 7 s, along the passage, waits between two doors 5 s, on to the telephone with the tea 6 s, and back | 49 s | 7.8 s |
| The signaller (passage and north-east casemate) | Winds a field telephone 5 s, listens 9 s, goes to the forms next door 7 s | 38 s | 9.6 s |
| A sentry on the battery's roof | Paces 10.8 m behind the parapet, turns about, looks out | 31 s | 5.5 s |
| A lookout on the gun tower | Two ends of the river side, glasses up at each | 34 s | 8.7 s |
| A patrol pair | 40 m of the path through St Petrox's yard to the battery and back, side by side, leaving together | 90 s | 6.3 s |
| Two visitors | Sit on a bench above the river 24 s, look at the view, go to the tea rooms' door, come back | 76 s | 25 s |

- Each turns before he walks, slows into a place, and walks at the guards' gait (`phase` by the ground covered). It is
  the cast's own walk, so a foot slips a little, as every guard's does; the street's planted feet are another rig.
- **A gull.** Heads follow it: within 5 m and in sight indoors, 14 m outside. Within 1.7 m he stops, faces it, steps back up
  to 0.45 m where there is floor, and shoos it (the visitors point; a sitter only looks), then not again for 16 s.
- **The ways are clear.** No place of a round is in a doorway or its mouth, a gunport, a casemate's perch or the stair. A
  man does not set out through a gull in his way; one met on the way sends him back where he came from. Nobody is solid,
  so in no case can he hold a gull.
- No alert, no guard, no HUD plate, no speech. The survey's station, the found file and its line are as they were.
- **Drawing.** Eight new looks, five gestures (`polish`, `file`, `wind`, `pour`, `phone`), a box file and a handset in the hand
  (`Npc.held`), a telephone on the passage's wall. The bench is the game's own, solid as File 1's is, added by the mission.
- The cast's one mesh is no longer sent to the card when nobody of it is within 320 m of the camera, so free flight
  over the town costs a little less than before.

## 3. Pictures

`docs/screenshots/castlefolk/`. Each is a pair, `_0` and `_1`, one second of the game apart with the camera still, HUD hidden, 960×540: `b_` on Balanced, `p_` on Smooth,
`before_` the archivist as the owner met him. How far each had gone in that second (from the game's own positions; the same on both presets):

| Pair | What it shows | Moved in the second |
| --- | --- | --- |
| `gunner` | The cloth along the breech | Standing: 2,096 pixels of the picture changed on Balanced, 1,722 on Smooth |
| `files` | A hand going along the shelf | Standing: 2,075 and 5,194 |
| `archivist_walks` | Across the casemate with the file | 0.77 m |
| `phone` | The signaller with the handset | Standing: 2,530 and 2,834 |
| `samovar` | The pot under the tap | Standing: 1,235 and 3,211 |
| `passage` | The orderly coming along the passage | 1.00 m |
| `sentry` | The battery's roof | 0.91 m |
| `lookout` | The gun tower | 0.99 m |
| `patrol` | The pair in St Petrox's yard | 1.05 m |
| `bench`, `visitors` | Sitting down; walking off | 0.49 m, 0.56 m |
| `shoo` | The archivist and a gull at his feet | He waves; the feet stay |
| `sea` | The three gunports from outside | - |

The archivist's 3 to 19 pixels before are the comparison. The pixel counts are of the whole picture, so they take in any change of light on it.

## 4. What is still a statue

- Nobody at the castle.
- **The town's standing crowd** (D266) is close to one from the air. From the shader (`src/render/people.ts`): standing,
  the weight shifts 0.05 rad over 17 s, about 4 cm at the head; the arms swing 0.04 rad over 12 to 14 s, about 2 cm at the
  hand; the head turns up to 29 degrees, but over half a minute and for about a third of the time. The shift is some
  4 pixels on a 1080-line screen at 10 m and 2 at 25 m, spread over eight seconds.
  Only those who chat, hold or fish have more. Not built: it is not at the castle.

## 5. Checks

On the tree with `lead/b10` at 046520d merged, each command to a log and judged by its exit code:

- `npm run typecheck` 0, `npm run lint` 0, `npm run build` 0.
- `npx vitest run`, each file alone, 0: `castleFolk` 8, `figuresView` 9, `finder` 7, `passages` 18, `m8` 11, `m6end` 4, `monuments` 8,
  `photographs` 24.
- On the tree before that merge, 0: `m8pilot` 1, `strangerFinishes8` 2, `archiveFind` 3, `strangerFinds8` 1, `m6` 32, `townsfolk` 10,
  `peopleTown` 6, `streams` 4, `patrols` 5, `story` 16, `text` 6, `voices` 13, `filesFeet` 10, `bodies` 4, `survey` 44, `medals` 17,
  `surveyPark` 2, `footing` 12, `cruiser` 15, `samCrew` 7, `market` 8, `moversPilot` 3, `folkBand` 8, `smoothTurns` 4, `weather` 16,
  `coachair` 6, `jetsFiles` 16.
- `npm run e2e -- --only budget`: 0, 35 of 35. The nearest to a cap is `m6_opening` on Balanced, 13.60 of 13.90 million triangles.
- The full `npm test` was not run here, as briefed; on GitHub the branch at 49b13b0 passed every job (run 51685413817: the unit tests in
  five parts and every browser suite).

## New lines of text

None.

## Handoffs

None. `src/gull/view/missionView.ts`, `figures.ts`, `props.ts` and `mission.ts` (two optional fields on `Npc`) carry the
small changes above.

## Decisions (recorded as open in `reports/backlog.md`)

- **D266: should the town's standing people move more?** Recommended: yes, as a brief of its own: every 6 to 12 s, by the
  person's seed, one of a look round (the head 40 degrees each way), a full weight shift (12 cm) or a hand to the hat, worked
  once a person a frame beside the gait, only within 60 m, none under reduced motion. Not built.
- **D267: a patrol that is free flight's own, not a line in `patrols.ts`.** A beat there walks in Files 6 and 8 too, which were
  to open as they did. Recommended: as built.
- **D268: the castle's people never speak.** Recommended: keep; a remark each is one pool of lines, and File 8's voice is his.
- **D269: ten people, only in free flight.** Files 6 and 8 keep their own few. Recommended: as built.
