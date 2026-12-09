# Facades agent: whole windows on whole walls (agent/facades)

Status: in progress. This note is kept current as the work goes.

## The owner's words (9 December)

> "Across the game, windows do not line up with walls, some buildings have half windows on the corners, or
> misaligned across a row of buildings. Some buildings appear incompete with gaps in walls."

## The audit (no browser)

`tests/fabric/facadeAudit.ts` runs the buildings pass of `src/render/dart.ts` headless on the real town (the method
called on a stand-in object with the real data: 7 s) and reads back the attributes the facade shader is given. The
windows are worked out from them in TypeScript by the same layout the shader uses (`src/render/fabric/bays.ts`), and
the holes by testing every edge of every drawn outline against the walls and roofs actually in the meshes.
`npx vitest run tests/fabric/facadeAudit.test.ts --silent=false` prints the counts and where the faults are.

## Causes found

1. **Half windows on corners.** Each wall piece centred a 3 m grid on itself, so a wall whose length was not a
   whole number of bays had part-bays at its ends, and a window in a part-bay longer than about 0.9 m was cut by
   the corner: a quarter of all window columns in the towns.
2. **Restarts along a front.** An outline with a vertex on a straight front, and every gable end (cut in two at its
   ridge for the roof), started the grid again at the vertex: two half windows side by side, or windows crowded.
3. **A gable's small window** was clipped by a test on its distance from the piece's middle.
4. **Gaps in walls.** `buildingCover.wallHidden` left a wall out when the point just outside its middle lay inside
   another building whose data top (its ridge) was as high. A gabled or hipped neighbour is lower at its eaves, a
   neighbour may cover only part of the wall, and a neighbour drawn as a terrace's houses is lower than its
   outline: in all three the eye saw into the house through the hole.
5. **Rows out of line.** Each building counts storeys from its own datum (its pavement, or its base where it has no
   street) at its own storey height (the data's floor count): neighbours' storey lines differed by part of a storey.
