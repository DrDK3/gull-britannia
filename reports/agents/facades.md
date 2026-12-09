# Facades agent: whole windows on whole walls (agent/facades)

Status: drawing and audit done; pictures, budget and bake in progress (this note is kept current).

## The owner's words (9 December)

> "Across the game, windows do not line up with walls, some buildings have half windows on the corners, or
> misaligned across a row of buildings. Some buildings appear incompete with gaps in walls."

## What a stranger now sees

Every window is whole: each straight front is divided into a whole number of bays, a little wider or narrower than
3 m to suit, with solid wall between the last window and the corner. A wall too short for a window has none; one a
little longer has one, in its middle. A front with a vertex on it, and a gable end, carry one grid along their
length. Houses side by side on a street share their storey lines, stepped where the street rises. Walls that were
left out where a neighbour stood against them, and the eye saw into the house above the neighbour's roof, are drawn.

## The audit (no browser)

`tests/fabric/facadeAudit.ts` runs the buildings pass of `src/render/dart.ts` headless on the real town (the method
called on a stand-in object with the real data: about 7 s) and reads back the attributes the facade shader is given.
The windows are worked out from them by the same layout the shader is generated from (`src/render/fabric/bays.ts`),
and holes by testing every edge of every drawn outline, every 0.5 m, from the ground in front of it to its roof,
against the walls and roofs actually in the meshes (a neighbour's body counts as cover).
`npx vitest run tests/fabric/facadeAudit.test.ts --silent=false` prints the counts and where the faults are.
"Before" is main (4b7caaa) measured with the same audit: main's `dart.ts` built headless, read with main's layout.

### Counts, the towns (Dartmouth and Kingswear, `TOWNS`)

| Fault | Before | After |
| --- | --- | --- |
| Window columns cut by the end of their wall (of about 11,000) | 2,830 | 0 |
| Whole windows nearer than 0.3 m to a corner | 77 | 0 |
| Walls under 2.2 m given a window | 328 | 0 |
| Straight fronts of one building whose grid restarts at a vertex | 775 | 0 |
| Neighbours in a row whose storey lines differ by over 0.3 m, once the ground's step is taken off: street fronts | 37 | 18 |
| the same, all walls (back walls follow their house's front) | 125 | 85 |
| Outline edges with a hole (of 5,097) | 186 | 3 |
| Hole area (m²) | 1,542 | 4 |

### Counts, the whole map

| Fault | Before | After |
| --- | --- | --- |
| Cut windows | 13,909 | 0 |
| Near a corner | 388 | 0 |
| Short walls with a window | 2,240 | 0 |
| Restarts | 4,605 | 0 |
| Rows out of line (all walls; street fronts) | 300; 44 | 184; 19 |
| Holed edges; area | 324; 2,700 m² | 30; 78 m² |

The test holds cut, near-corner, short and restart at nought, street rows in the towns at 20 or fewer, holes at 3 in
the towns and 32 on the map.

## Causes found

1. **Half windows on corners.** Each wall piece centred a 3 m grid on itself, so a wall whose length was not a
   whole number of bays had part-bays at its ends, and a window in a part-bay over about 0.9 m was cut by the corner:
   a quarter of all window columns in the towns.
2. **Restarts along a front.** An outline with a vertex on a straight front, and every gable end (cut in two at its
   ridge for the roof), started the grid again at the vertex.
3. **A gable's small window** was clipped by a test on its distance from the piece's middle.
4. **Gaps in walls.** `buildingCover.wallHidden` left a wall out when the point just outside its middle lay inside
   another building whose data top (its ridge) was as high. A gabled or hipped neighbour is lower at its eaves, a
   neighbour may cover only part of the wall, and an outline drawn as a terrace's houses is lower than its data: in
   all three the eye saw into the house through the hole. Within a stepped terrace, a party wall marked 'hidden'
   (the neighbour's eaves as high) was left out though the neighbour's ridge could be lower.
5. **Rows out of line.** Each building counts storeys from its own datum (its pavement, or its base where it has no
   street) at its own storey height (from the data's floor count): neighbours' storey lines differed by part of a
   storey.

## What changed

- `src/render/fabric/bays.ts` (new, pure): `runsOf` (straight fronts: edges turning under 8° with the same party
  status), `baysFor(L)` (n = round(L / 3), at least 1 from 2.2 m, none under), `doorBaysOn` (doors by the run's bays),
  `openingSpans`, and `BAYS_GLSL`, the shader's bay count generated from the same constants.
- `src/render/fabric/facade.ts`: the openings are set out on the run's bays; window and door widths kept in metres
  (a 3 m bay's fractions scaled), clamped to leave 0.32 m of pier; a gable's small windows go in bays clear of the
  chimney breast; door bit k is the run's bay k; quoins, the breast and the fascia lettering measure from the run.
- `src/render/fabric/rows.ts` (new, pure): `Rows`, which lines a building's datum and storey height up with the
  neighbour its front goes straight on from (datum within 0.9 m, storey within 0.5 m). Drawing only.
- `src/render/fabric/terrace.ts`: `acrossCut`, the house on the other side of a cut.
- `src/render/dart.ts` (each change marked `// Gull Britannia: (facades)`): u is the distance along the run and
  aFace.z the run's length; doors by `doorBaysOn`; `Rows` before the walls; `wallHidden` needs the whole wall (every
  metre) inside one neighbour whose eaves reach the wall's top, and never hides behind a terrace-split outline; a
  terrace's 'hidden' party wall is built from the neighbour's roof up.
- Handoff `src/render/dressing/plan.ts` (`// handoff: (facades)`): `openings` follows the new layout (no windows on
  party walls), so notices still keep off the glass; `Footprint` gains `w`.

What did not change: no building is renumbered, no finish or colour, no roof, no height, no chimney (the roofscape is
untouched); `src/gull/game/` untouched.

## Tests

- New: `tests/fabric/facadeAudit.test.ts` (9 tests: bays, runs, and the audit's holds).
- Changed: `tests/fabric/streetFit.test.ts` counts doors with `doorBaysOn` (as drawn): no door on 19.4% of street
  faces (20.6% before).
- `npm test`: see below.

## For the shop-window round

Each run's bays are `baysFor(runLen)`; a shopfront fills the ground storey of its street run, its mullions at thirds
of each (stretched) bay, its door in a bay whose bit is set. The glass, riser and fascia are still drawn across the
whole wall regardless of bays (to the corners): the round can now set them out bay by bay (pilasters between bays,
`kB` already in the shader) without touching the layout.
