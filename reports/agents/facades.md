# Facades agent: whole windows on whole walls (agent/facades)

Status: done. Branch `agent/facades`, pushed.

## The owner's words (9 December)

> "Across the game, windows do not line up with walls, some buildings have half windows on the corners, or
> misaligned across a row of buildings. Some buildings appear incompete with gaps in walls."

## What a stranger now sees

Every window is whole. Each straight front is divided into a whole number of bays, each a little wider or narrower
than 3 m to fit, with solid wall between the last window and the corner. A wall too short for a window has none. One
a little longer has a single window in its middle. A front with a vertex on it carries one grid along its whole length,
and so does a gable end. Houses side by side on a street share their storey lines, stepped where the street rises,
except where that would cost a front a row of windows. Some walls were left out where a neighbour stood against them,
so the eye saw into the house above the neighbour's roof. Those walls are now drawn.

Before and after pictures are in `docs/screenshots/facades/` (960×540 JPEG, 44 to 60 kB each, high preset):

- `corner_house`: windows centred on their walls (they were cut at the corner).
- `hill_row`: a row on the hill with whole, even windows.
- `gap_in_wall`: a see-through hole closed.
- `higher_street`: the fronts are unchanged in kind, with no regressions.
- `kingswear_fore_street`: a long front with even bays.

## The audit (no browser)

`tests/fabric/facadeAudit.ts` runs the buildings pass of `src/render/dart.ts` headless on the real town. It calls the
method on a stand-in object with the real data, which takes about 7 s, then reads back the attributes the facade shader
is given.

- **Windows:** worked out from those attributes by the same layout the shader is generated from
  (`src/render/fabric/bays.ts`).
- **Holes:** every edge of every drawn outline is tested every 0.5 m, from the ground in front of it to its roof,
  against the walls and roofs actually in the meshes. A neighbour's body counts as cover.

`npx vitest run tests/fabric/facadeAudit.test.ts --silent=false` prints the counts and where the faults are.

"Before" is main (4b7caaa) measured with the same audit: main's `dart.ts` built headless and read with main's layout.

### Counts, the towns (Dartmouth and Kingswear)

| Fault | Before | After |
| --- | --- | --- |
| Window columns cut by the end of their wall (of about 11,000) | 2,830 | 0 |
| Whole windows nearer than 0.3 m to a corner | 77 | 0 |
| Walls under 2.2 m given a window | 328 | 0 |
| Straight fronts of one building whose grid restarts at a vertex | 775 | 0 |
| Street fronts in a row whose storey lines differ by over 0.3 m, once the ground's step is taken off (of 812 pairs) | 37 | 25 |
| The same, all walls | 125 | 96 |
| Outline edges with a hole (of 5,097) | 186 | 3 |
| Hole area (m²) | 1,542 | 4 |

### Counts, the whole map

| Fault | Before | After |
| --- | --- | --- |
| Cut windows | 13,909 | 0 |
| Near a corner | 388 | 0 |
| Short walls with a window | 2,240 | 0 |
| Restarts | 4,605 | 0 |
| Rows out of line (all walls; street fronts) | 300; 44 | 207; 27 |
| Holed edges; area | 324; 2,700 m² | 30; 78 m² |

The test holds these limits:

- Cut, near-corner, short and restart at nought.
- Street rows in the towns at 25 or fewer, and under 0.7 × before.
- All rows under 0.7 × before.
- Holes: 3 in the towns (10 m²) and 32 on the map.

## Causes found

1. **Half windows on corners.** Each wall piece centred a 3 m grid on itself. A wall whose length was not a whole
   number of bays had part-bays at its ends, and a window in a part-bay over about 0.9 m was cut by the corner. This
   was a quarter of all window columns in the towns.
2. **Restarts along a front.** The grid started again at every vertex. This hit any outline with a vertex on a
   straight front, and every gable end, which is cut in two at its ridge for the roof.
3. **A gable's small window** was clipped by a test on its distance from the piece's middle.
4. **Gaps in walls.** `buildingCover.wallHidden` left a wall out when the point just outside its middle lay inside
   another building whose data top (its ridge) was as high. In three cases the eye saw into the house through the
   hole:
   - a gabled or hipped neighbour is lower at its eaves;
   - a neighbour may cover only part of the wall;
   - an outline drawn as a terrace's houses is lower than its data.

   Within a stepped terrace, a party wall marked 'hidden' (the neighbour's eaves as high) was also left out, though
   the neighbour's ridge could be lower.
5. **Rows out of line.** Each building counts storeys from its own datum (its pavement, or its base where it has no
   street) at its own storey height (from the data's floor count). Neighbours' storey lines therefore differed by part
   of a storey.

## What changed

- **`src/render/fabric/bays.ts`** (new, pure):
  - `runsOf`: the straight fronts, as edges turning under 8° with the same party status.
  - `baysFor(L)`: n = round(L / 3), at least 1 from 2.2 m, none under 2.2 m.
  - `doorBaysOn`: doors placed by the run's bays.
  - `openingSpans`.
  - `BAYS_GLSL`: the shader's bay count, generated from the same constants.
- **`src/render/fabric/facade.ts`:**
  - The openings are set out on the run's bays.
  - Window and door widths are kept in metres (a 3 m bay's fractions, scaled), clamped to leave 0.32 m of pier.
  - A gable's small windows go in bays clear of the chimney breast.
  - Door bit k is the run's bay k.
  - The quoins, the breast and the fascia lettering measure from the run.
- **`src/render/fabric/rows.ts`** (new, pure):
  - `Rows` lines a building's datum and storey height up with the neighbour whose front its own continues (datum
    within 0.9 m, storey within 0.5 m). It changes drawing only.
  - `windowRows` gives the rows of windows a front shows. Alignment never lowers it for any of the building's fronts.
    Where the neighbour's exact line would cost a row, the datum is moved toward it by as much as the windows allow,
    within 0.28 m.
  - Without that guard a Southtown house (near e −285, n −80) lost its only row of windows: a 0.29 m shift pushed the
    heads over the eaves. I found it in the after pictures and fixed it. Over the map, window rows × length is back to
    111.5k m against main's 112.6k m. The guard costs 7 street rows in the towns (18 to 25).
- **`src/render/fabric/terrace.ts`:** `acrossCut`, the house on the other side of a cut.
- **`src/render/dart.ts`** (each change marked `// Gull Britannia: (facades)`):
  - u is the distance along the run, and aFace.z is the run's length.
  - Doors come from `doorBaysOn`.
  - `Rows` runs before the walls.
  - `wallHidden` needs the whole wall (every metre) inside one neighbour whose eaves reach the wall's top, and never
    hides a wall behind a terrace-split outline.
  - A terrace's 'hidden' party wall is built from the neighbour's roof up.
- **Handoff, `src/render/dressing/plan.ts`** (`// handoff: (facades)`): `openings` follows the new layout (no windows
  on party walls), so notices still keep off the glass. `Footprint` gains `w`.

What did not change:

- No building is renumbered.
- No finish, colour, roof, height or chimney changed; the roofscape is untouched.
- `src/gull/game/` is untouched.

## Bake

I ran build, `bake:collision`, `bake:diff`. No cell changed (0 squares in either grid), because walls are drawing
only and the roofs did not move. I restored `public/geo/collision.json` with git checkout. With nothing changed,
`npm test` did not need a second run for the bake.

## Budget (tools/budget.cjs, main 4b7caaa against this branch)

| Preset / view | Calls | Triangles | Buildings group (calls / triangles) |
| --- | --- | --- | --- |
| balanced s05_town_roofs_oblique | 938 → 938 | 7.91 M → 7.92 M | mean of both views: 49 → 49 / 162 k → 173 k |
| balanced s01_embankment_street | 1109 → 1109 | 6.61 M → 6.62 M | |
| performance s05_town_roofs_oblique | 399 → 399 | 3.36 M → 3.37 M | mean of both views: 26 → 26 / 72 k → 77 k |
| performance s01_embankment_street | 550 → 550 | 3.25 M → 3.26 M | |

- Geometry memory: 248.8 → 249.5 MB (balanced).
- No new draw calls and no new programs.
- The extra triangles are the walls that were missing, plus pieces split at the ground's profile.
- The shader compiles: no "program not valid" warning in any after run.

## Checks run

| Check | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm test` | exit 0, 93 files, 886 tests (was 92 files, 882, before `rows.test.ts`) |
| `npm run build` | exit 0 |

Pictures, at both presets, 640×360, on the same views as before:

- 18 street views;
- 8 close views of faults the audit found;
- dusk (File 4) and night (File 6) at 4 views;
- the 5 docs views at 960×540.

The lit windows at dusk and night fall on the new bays. Which windows are lit has shuffled with the bays, as expected.

## Tests

- New, `tests/fabric/facadeAudit.test.ts` (9 tests): bays, runs, and the audit's holds.
- New, `tests/fabric/rows.test.ts` (4 tests): window rows; alignment taken, refused, and never costing a row.
- Changed, `tests/fabric/streetFit.test.ts`: counts doors with `doorBaysOn` (as drawn). No door on 19.4% of street
  faces (20.6% before).

## What is left

**Street rows out of line (25 in the towns).** Most are on the hill west of Victoria Road: the upper end of Victoria
Road and the terraces above it, roughly e −720 to −580 m, n 260 to 410 m. The causes are:

- neighbours of another storey height (inns and banks of 3.5 to 4 m storeys beside 2.8 m houses);
- datums more than 0.9 m apart on a steep street;
- a few that would lose a row of windows.

Making them agree would need changing heights or storey counts in the data, which this round was not to do.

**Holes: 3 edges in the towns (4 m²).** They are near Clarence Hill (e −490, n 607), at Southtown above Bayard's Cove
(e −395, n −17), and at the north end of Kingswear (e 322, n 265). There are 30 over the whole map. Most are terrace
houses where one house's roof is drawn higher than its plan, or outlines that overlap in the data.

**Doors.** Shop fronts with a door: 191 of 240 pieces on main, 151 of 197 now, about the same share. Some shops in
the pictures (the OUTFITTER and WOOL SHOP in Fairfax Place, ANTIQUES in Lower Street) lost their door because the
bays moved and the door is chosen by hash per bay. The shop round could insist on one door per shop.

**Pieces with a window: 4,394 → 3,434 in the towns.** This is expected: a run's bays sit where the run's length puts
them, so a short piece in the middle of a run may hold no window column. Window rows × length over the map is within
1% of main.

## For the shop-window round

Each run's bays are `baysFor(runLen)`. A shopfront fills the ground storey of its street run, with its mullions at
thirds of each (stretched) bay and its door in a bay whose bit is set.

The glass, riser and fascia are still drawn across the whole wall regardless of bays, out to the corners. The round
can now set them out bay by bay (pilasters between bays; `kB` is already in the shader) without touching the layout.
It should also make sure every shop has a door: `doorBaysOn` gives the candidate bays, and dart.ts picks among them by
hash, so add a door at the shop's main front when none was chosen.

## For the owner to decide

- Whether a house may have its storey height or storey count changed so that the remaining rows on the hill west of
  Victoria Road line up. That changes heights, which this round left alone.
- Whether the shop round should guarantee a door on every shop front.

## Notes

- I may have wiped another agent's `scratchpad/dist-after` early on: a `vite build --emptyOutDir` was pointed at it.
  After that I used only the private `scratchpad/facades/`.
- Preview port 4231 was used and is now stopped.
