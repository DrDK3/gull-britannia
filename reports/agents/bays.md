# Bays: the solid pieces the record still asked for, and the landmarks that read as a model

Agent `bays`, branch `agent/bays`, from `lead/b10` at a62bee7. For O-104. Brief: `reports/agents/briefs/bays.md`.

**The next worst thing** (part 7, not begun, and named from the pictures taken for this work, not from a flight along both banks):
Dartmouth Castle's round tower, whose stone is drawn as thin upright streaks. After it: the plain flat-roofed blocks at the College
and Sandquay, and the shed at Noss that stands in the ground to its eaves (its data has the eaves at 1.74 m and the ground at 2.6 m).

## Where each part stands

| Part | State | Solid? Bake squares (20 m, south-west corners) |
| --- | --- | --- |
| 1. Floating Bridge Inn (R-38) | **Built.** The slates painted over (record), the old carriage arch, the crested ridge. One bay: the entry dates the other to the late 20th century (D362). | No: `bake: none` |
| 2. The Harbour Office's row (R-26, D345) | **Built.** Two canted bays on 3125, one each on 3127 and 3128, gables on the eaves of 3124 and 3285. | (-300, 120) (-300, 140) (-300, 160); the gables' backs may reach (-320, 120) |
| 3. Mount Boone's wall (R-50) | **Built.** 30 m from (-630.9, 533.8) to (-602.2, 542.3), 2 m high, battlemented, sandstone gate piers with balls. | (-640, 520) (-620, 520) (-620, 540) |
| 4. Temple summerhouse (R-52) | **Built** at (-164, -420), facing the river; ridge at 46.4 m. | (-180, -440) (-180, -420) |
| 5. East kiln and quay, Warfleet (R-53) | **Built.** Quay from (62.6, -594.3) to (34.6, -601.3), deck 3.82 m; the kiln behind it, two arches. The coast's rock is kept 7 m off the quay. | (20, -620) (40, -620) (60, -620) (20, -600) (40, -600) (60, -600) |
| 6. Landmarks that read as a model | **Built:** thirteen sheds at Sandquay, Noss and Old Mill Creek; the Royal Dart's and the Yacht Club's glass; the College's sash bars; the castle's joints and window ironwork; Kingswear's school in rubble. **Left:** Kingswear's chapel (its entry was already followed), Noss's shed and Philip hall. | No: `bake: none` |
| The petrol pump (R-57, D354; asked for by the lead at the end) | **Built** at (-602.97, 338.53), on the drawn pavement at the kerb before No. 53 Victoria Road, between the front's two bays. | A **post**, radius 0.25 m, 2 m high with its globe: the bake's posts list, no cell |
| 7. The next worst building | **Not begun.** See above. | |

**What is near.** The nearest point any file uses to a new solid is File 6's (-299.9, 182.7), 10.3 m from 3125's front; the next is
22 m off. Boone's wall is 169 m from any, the summerhouse 422 m, the kiln 450 m. The wall is 4.6 m from its lane's centre. No
mooring is within 30 m of the quay's edge. Nobody stands in any of the pieces, no walker's route and no tank's round reaches them, on
both presets (`tests/gull/bays.test.ts`).

**The pump** is a post because in half-metre cells it would be a block larger than itself. A gull flies into it and cannot stand on it.
The nearest walker's route is over 3 m off; nobody stands within 1 m; no parked car within 14 m; the tank's hull keeps 8 m
off on every round. Its globe is the lanterns' glass and lights at dusk. Its place at the kerb, size, green and price (5/3) are guesses.

## Record and guess

- **From the record:** the inn's paint, one bay, arch and ridge; that the row had bays and gables; the wall's battlements, granite coping
  and sandstone piers; the summerhouse's three bays and Doric columns; the quay's 30 m and the kiln's two arches; the school's rubble (its
  own source line).
- **Guessed:** which houses of the row had which bay; every size; the summerhouse's exact place; the kiln's place along the quay; every
  door, light, louvre and number on the sheds; three panes across in the College's sashes.

## How it is made

- `HUNG_HOUSES` (`src/render/fabric/listed.ts`): pieces hung on a house that is not listed, which stays its street's.
- `src/render/landmarks67/outworks.ts`: the wall, the summerhouse, the quay and kiln. `sheds.ts`: `SHEDS`, a line a shed.
- `clubGlass.ts`: gives a mesh of plain panes the landmarks' own glass and their material; no program is added.
- `collegeGlazing` (`college.ts`): bars in the near level at the wall shader's own windows and the ranges' floors as built.
- `Front.stand`: a box without the underside that is in the ground. Kingswear's garden walls use it, which paid for the new pieces under
  `landmarks67.test.ts`'s cap of 55,000 (57,341 at first; under by a few dozen now, so the next piece must save its own). The cap was not raised.
- `CoastRocks.cleared`: the rock left out at the quay still counts as cover for the trees' plan.

## Figures

| | Before | After (parts 1 to 6, before the last merge) |
| --- | --- | --- |
| Smooth, triangles: roofs / ferry / File 1 / File 6 | 3.54 / 4.04 / 4.02 / 3.92 M | 3.55 / 4.05 / 4.03 / 3.93 M |
| Balanced, the same | 8.58 / 8.47 / 11.45 / 13.69 M | 8.59 / 8.49 / 11.47 / 13.70 M |
| Draw calls, all eight views | | unchanged |
| `gate`: vertices (cap 7,730,000), programs (cap 56) | 7,670,971; 55 | 7,683,944; 55 |

`housesSame.test.ts`: buildings and stacks unchanged; details 331,764 to 333,228 vertices (part 2 alone). Nothing after part 2 moved it.
`facadeAudit.test.ts` passes with its limits as they were.

## Edits outside the brief's files

- `// handoff: (bays)` in `src/render/dart.ts`, twice: `hungHouse` where only a listed house's extras were read, and the College's bars.
- `src/sim/env/coastRocks.ts` (vendored, `// Gull Britannia: (bays)`): the rock kept off the quay.
- `src/render/landmarks67/kingswearWalls.ts`: three boxes lose their undersides.

## Left, and for the owner

D362 to D366 (`reports/backlog.md`), all built as recommended. No bake was run: until the lead bakes, the gull flies through parts 2 to 5, and
the scripted flights have not been flown on the new grids. Pictures: `docs/screenshots/bays/`.

## For CLAUDE.md

- **A bay on an unlisted house is `HUNG_HOUSES`, and a shed's door is a line in `SHEDS`.** `hungHouse` (`src/render/fabric/listed.ts`) hangs bays
  and gables on a house by its number without making it listed, so its heights, walls and shop stay its street's; they are solid: a bake.
  `src/render/landmarks67/outworks.ts` has Mount Boone's wall, the summerhouse on Swannaton Road and Warfleet's east quay and kiln, all solid;
  the coast's rock keeps 7 m off that quay (`WARFLEET_QUAY_LINE`, `src/sim/env/coastRocks.ts`) and still counts as cover for the trees' plan.
  `sheds.ts` dresses the working sheds, drawing only, nothing more than 0.2 m off a wall. The College's sash bars (`collegeGlazing`) follow
  the wall shader's window rule for the brick-and-stone style: change one with the other. A box whose foot is in the ground is
  `Front.stand`, without its underside: the landmarks are within 100 triangles of their cap. The petrol pump
  before building 2483 (`PUMP`) is a post and drawing only. `tests/gull/bays.test.ts`.
