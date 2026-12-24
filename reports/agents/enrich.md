# Agent `enrich`: additions to the river and the garrison (O-98, parts A and B)

Branch `agent/enrich`, from `lead/b10` at `4d2aef8`, with `b1ebc74` merged. Research, sources, and what is certain, estimated or remembered: `docs/1967/additions.md` (17 candidates, five chosen).

## What was built

Five additions, each with a near and a far shape, its people, one line of Mother's and its place in `tests/gull/additions.test.ts`.

| Addition | Where (e, n) | Triangles near / far | People | Solid |
| --- | --- | --- | --- | --- |
| Be-12 flying boat at a buoy, a launch alongside | (80, 335), off Kingswear | 24,253 / 4,713 | 3, one of them fishing | hull, wings, engines, tail, floats, launch, buoy |
| Salmon netsmen: a clinker boat shooting a seine from the beach | boat (-566, 1420), beach (-566, 1388), mouth of Old Mill Creek | 8,077 / 1,500 and 3,744 / 600 | 4 | the boat and two baskets; oars, net and rope are drawing |
| KP-125 field kitchen, its table, logs and bench | (-304, 757), Coronation Park | 7,052 / 1,970 | 9: cook, queue of six, two eating | trailer, table, logs, bench; the chimney is a post |
| A wartime motor gun boat as a houseboat | (-700, 1332), the creek's south bank | 16,133 / 1,841 | 2 | hull, houses, gun rings, plank; stove, mast and clothes post are posts |
| BTR-60PB | (-290, 890), the park's north end | 13,499 / 2,625 | 5, two of them on the roof | hull, wheels, turret, gun |

Sources and confidence, in short:

- **Be-12**: dimensions sourced. Its date is the weak point: one source has the formal order in November 1968, another service in the 1960s. The game has it early.
- **Netsmen**: the trade, crew and net are sourced for the Dart. The accounts put it up-river; this beach, the boat's lines and paint are estimates.
- **KP-125**: size from sellers' data sheets. The year, 1965, is from search summaries only.
- **Houseboat**: size and the type's service at Dartmouth and later life as a houseboat are from a historic ships register, but that houseboat lay at Gosport. That one lay here, and all above the deck but the wheelhouse, is an estimate.
- **BTR-60PB**: type, year (1966) and size sourced; stowage and number are estimates.
- **Colours** are from memory or estimated throughout.

## How it is made

- `src/gull/game/additions67.ts`: the plan. Places, figures, solid boxes, people, lines, and the two bake lists.
- `src/render/additions67/`: one file a model, `kit67.ts` (shared drawing), `index.ts` (which shape at which distance; `Additions67`).
- Hooks: `src/render/dart.ts` (builds them), `src/render/population.ts` (their people, the last of the standing people, on their own stream), `src/gull/view/heightCapture.ts` (lists and `SKIP`), `src/gull/game/free.ts` (the lines), `src/studio/subjects.ts` (`addition:<id>`, sheet `additions`), `tools/ships/preview.ts`.
- Near shapes are made through `later()`, after the title.
- No `// handoff:` was added.

## The bake

Nothing is baked on this branch, so **in play the five are drawn but not yet solid**. A bake should add two lists to `collision.json`'s `scenery`: `additions-afloat` (flying boat, net boat) and `additions` (net beach, kitchen, houseboat, carrier). No cell, no post and no other list should change. If any does, it is not from this work.

The lists were tried on a scratch copy of the baked files (`GULL_GEO_DIR`), not by a full bake, so the "no cell changes" is by design (`SKIP`) and not measured.

## Checks

| Check | Result |
| --- | --- |
| `npm run typecheck`, `npm run lint` | exit 0, exit 0 |
| `vite build` | exit 0 |
| On today's bake, each file alone: `additions permits lookouts folkBand kommandatura solids townsfolk streams afloat jets helicopters tankPatrol trains motors` | all exit 0 |
| The same, a second batch: `peopleTown battery samCrew survey surveyPark flightArea finder cruiser moorings patrols strangerFinds8 roadTraffic moversPilot inns market` | all exit 0 |
| On the scratch copy with the two lists: `additions feet filesFeet people peopleTown solids tankPatrol m5 m5pilot m6pilot m7pilot m8pilot strangerFinishes5` | all exit 0 |
| `budget` suite | exit 0, 35 checks, no cap raised |
| `gate` suite | exit 0, 31 checks |
| Full `npm test` | not run (the brief forbids it) |

`peopleTown` failed first: it took the four people on the houseboat's and the carrier's decks for people in the air. It now passes over anyone on an addition's deck, and `additions.test.ts` holds those feet to a solid's top. `permits`, `lookouts`, `folkBand` and `kommandatura` count back from the end of the standing people, so they now allow for the additions' 23.

Budget, nearest to its cap on each preset:

| Preset, view | Triangles | Cap |
| --- | --- | --- |
| Performance, lower ferry | 4.11 M | 4.15 M |
| Performance, town roofs | 3.54 M | 3.65 M |
| Balanced, lower ferry | 8.57 M | 8.75 M |
| Balanced, Mission 1's opening | 11.47 M | 11.65 M |

No run was made without the additions, so their own share is not measured. The performance lower ferry has 1 per cent to spare: the next agent to draw there should know.

## Pictures

`docs/screenshots/additions/`: `<name>_a.jpg` and `_b.jpg` in play on Balanced, `<name>_smooth.jpg` in play on Smooth, for `flyingboat`, `netsmen`, `kitchen`, `houseboat`, `carrier`; `studio_<id>.jpg`, three-quarter, front, side, rear, top, and the far shape.

## Every new word

- Painted: `31` on the flying boat, `431` on the carrier. No other lettering, in either language.
- Mother, once each in free flight:
  - "Their Navy’s flying boat. The Russian name for it means Gull. We have written to complain."
  - "Salmon netsmen, four of them, licensed. The fish is theirs until it is ashore. After that it is a matter of timing."
  - "A field kitchen. Buckwheat, for 125. The fifth in the queue is not one of theirs. He has brought his own mug."
  - "One of our motor gun boats, retired. She did forty knots. She now does geraniums."
  - "An armoured carrier. Eight wheels, two guns, and it floats. It has been told to wait for the ferry like everybody else."

## What is still wrong, and what was not reached

- Not solid until the bake (above).
- The salmon in the basket cannot be stolen, though the line hints at it: it is drawing only. So is the bread on the kitchen's table.
- The kitchen's chimney and the houseboat's stovepipe give no smoke; the washing and the net do not move.
- The houseboat's paint is patched in squares that show close to.
- Every number in the garrison is drawn in straight strokes, as the aircraft's are; on the carrier it reads a little like a clock.
- "Forty knots" is the class's usual figure from memory.
- Not built, but written up: the amphibious lorry, the motorcycle and sidecar, the whaler, the siren.

## For the owner

| No. | Question | Recommendation, as built |
| --- | --- | --- |
| D274 | Does the flying boat ever fly? | Not this round. It lies at its buoy. |
| D275 | The flying boat's formal order may be a year late for June 1967. Keep it? | Yes. The name is the joke and the aircraft existed. |
| D276 | No houseboat of this kind is recorded at Old Mill Creek. Keep it there? | Yes, as the game's own. |
| D277 | The netsmen worked further up-river. Keep them at the creek's mouth, where a player meets them? | Yes, until the river up to Dittisham opens. |
| D278 | Should the salmon and the kitchen's bread be real things to steal? | Yes, next: it is game logic, so not in this brief. |
