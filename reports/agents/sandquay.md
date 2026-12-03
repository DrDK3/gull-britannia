# Sandquay agent: Sandquay and Noss as in June 1967

Branch `agent/sandquay`. Sources and the confidence of each form: `docs/1967/sandquay.md`. Pictures, before and
after, on both presets: `docs/screenshots/1967/sandquay/{before,after,before-high,after-high}/`.

## What changed

- **Sandquay** (`src/render/sandquay67/plan.ts` for the data, pure; `index.ts` for the drawing). Today's terrace
  of houses and the block next to it are removed by a new area, `sandquay`, in `src/render/layout67/plan.ts`. In
  their place, on a yard level with the road behind a stone quay:
  - the hotel of 1961: cream, three storeys under a red hipped roof, with sash windows;
  - its flat-roofed wing, two storeys high: File 4's roof;
  - long grey and cream sheds;
  - pink and yellow gabled sheds;
  - the engine house and a 22 m brick chimney on a stone base;
  - two slipways, one with a winch and rails;
  - the hard, with three of the period's yachts on cradles and one on the slip;
  - a gangway to the marina's walkway;
  - bollards, lamps and dinghies.
  
  The buildings join the town's own data (`era1967.ts`, appended after `BUILDINGS_1967`) and take looks from
  `landmarks.ts`. So they are solid after a bake, drawn with the town's windows, and counted by the town's tests.
  Today's hotel by the ferry loses its 1990s balconies.
- **Noss**, seen from the river: two corrugated sheds, a building slip with a hull in red lead and staging, sheerlegs,
  two cranes and the jetty. They are drawn only, not solid, because Noss lies outside the fine grids.
- `src/render/dart.ts` adds the group in the 1967 branch (one line).
- New tests: `tests/gull/sandquay67.test.ts` (8 tests).
- New views: `tools/budget/views.cjs` gains `s10_dart_marina` and `s17_noss_river`.
- New shots: `tools/sandquayshots.json`.
- Backlog: E-10 moves to "fixed"; E-9 is reworded and shrunk to size S.

## What a player sees

- **File 4 opening.** The gull stands on the wing's mid-grey roof, which has a cream parapet. The hotel's red hip and
  its cream wall with sashes are at the right. Before, the gull stood on a black roof, which was the cause of F-11.
- **From the river.** A cream hotel with a red roof along the waterfront, sheds, the chimney at the north end, and the
  slips running down to the water.
- **Noss.** It reads as a working yard: grey sheds, two jibs, sheerlegs, and a hull on the slip.

## Interfaces

- `buildSandquay67({ ground, detail }) → { group, stats }`.
- `SANDQUAY_BUILDINGS`, `SANDQUAY_AREA`, `sq(s, c)`, `sqOf(e, n)`, `HOTEL`, `GANGWAY`, `SLIPS`, `CHIMNEY`, and the Noss
  constants, all in `plan.ts`.
- The scene group is `dart-fixed/sandquay67`, with two vertex-coloured meshes plus boats merged by material.

### Handoffs

- `src/render/layout67/plan.ts`: the new area, marked `// handoff: (sandquay)`.
- `tests/gull/m4pilot.ts` `downTheTower`: after the bake, the wind shifts the landing in the passage under the
  shaft. The pilot now walks to its middle first (`// handoff: (sandquay)`). It passes on the old grids and the new.
- **M4 is unchanged.** Nothing in `src/gull/game/m4.ts` moved. `M4.roof` (−305.5, 1150, 10.5) lies on the wing's
  roof.

## Verification

- `npm run typecheck` and `npm run lint` are clean.
- `npm test`: 66 files and 624 tests pass on the locally baked grids, and again on the committed grids.
- **Local bake** (build, `bake:collision`, build). The grids are **not committed**; a bake is needed on `main`.

  | Place | Height (m ODN) |
  | --- | --- |
  | Yard | 3.6–3.8 |
  | Wing roof | 10.50 (the roof perch reads h 10.50) |
  | Main block | 12.6–15.9 |
  | Lamp perch | 8.76 |
  | Crates perch | 6.36 |

- **Shoot logs.** All ten views on both presets, before and after, were looked at. Grep for
  `useProgram|Shader Error|not valid` finds nothing in any log.
- **Budget.** Calls and triangles in the main pass; the shadow passes are in brackets. The new group adds 2–6 calls
  and 3–13k triangles.

  | View | Preset | Before | After |
  | --- | --- | --- | --- |
  | `s10_dart_marina` | balanced | 338 / 2,649k (shadows 58/99/227) | 343 / 2,663k (61/103/229) |
  | `s10_dart_marina` | performance | 319 / 2,489k (shadow 30) | 324 / 2,503k (30) |
  | `m4_opening` | balanced | 478 / 2,983k (88/156/414) | 484 / 3,016k (91/161/421) |
  | `m4_opening` | performance | 433 / 2,710k (shadow 40) | 439 / 2,743k (44) |
  | `s17_noss_river` | balanced | 324 / 2,015k | 326 / 2,018k |
  | `s17_noss_river` | performance | 278 / 1,794k | 280 / 1,797k |

## What is still wrong

- The hotel's place is inferred. The wing, and the places of the pink and yellow sheds, are guessed.
- The yard's quay line comes from a c. 1960 sheet, not from a photograph.
- The pink shed is not lettered.
- At Noss, the southern slips are not drawn, there is no ship alongside, and nothing is solid. Positions there are
  mostly guessed.
- The Boatel behind the North Embankment is still a guess.

## For the owner to decide

1. Where the 1961 hotel stood. It is drawn along the road so that File 4's roof is the hotel's. Today's hotel stands
   by the ferry.
2. Whether to keep the guessed flat-roofed wing, which File 4 needs, and the guessed places of the pink and yellow
   sheds.
3. Whether the pink shed may carry "…T MARINA". It is a real firm's name, and the research report does not clear it.
4. Whether the afloat agent should add a ship alongside at Noss. It must follow the tide, so it cannot be fixed
   scenery.
5. Whether a bake should be run on `main` when this merges. It is needed for the yard to be solid.

## Lead's note on the merge (3 December 2026)

- **Baked and committed** on the merged tree. `npm run bake:diff -- e020721` (the commit before the merge): the
  town's fine grid has no changed cell; the harbour grid has 787 changed cells in 23 squares, all at Sandquay
  (e −360…−280, n 1020…1200). `npm test` after the bake: 632 of 632.
- **One fault found and put right before the bake was kept.** The two buildings the new area removes stood at places
  3211 and 3245 of 5404 in today's list, and `src/render/dart.ts` seeded each house's front, shop and chimneys from
  its place in the list. Removing them moved 2,171 later houses up one or two places: different chimneys, and 518
  changed cells in the town grid round Bayard's Cove, where File 1's perches are. Each building now carries its own
  number (`k`, set in `features1967`), and an area marked `keepNumbers` removes buildings without renumbering the
  rest. `tests/gull/sandquay67.test.ts` pins the count (5,315); `npm run bake:diff` shows where a bake changed the
  grids.
- **Seen from the chase camera** on the higher preset, after the bake: File 4's opening, the roof (both ways), the
  lamp and the crates; File 1's chimney and gutter. No shader warning in the log.
