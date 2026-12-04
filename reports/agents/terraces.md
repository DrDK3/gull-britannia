# Terraces agent: hillside terraces that step down the hill (backlog E-25)

Branch `agent/terraces`. Status: IN PROGRESS (kept current as work goes, in case of a restart).

## Done so far

- `src/render/fabric/terrace.ts` (pure, no three.js/DOM): `planTerrace(building, surfaces, options)` returns either
  a refusal reason or the terrace's houses: outlines cut across the long axis (minimum-area rectangle), party-wall
  flags on the cuts, gable roofs with the ridge along the terrace, own base/eaves/top, numbers
  (`houseNumber(k, i)`: first house keeps `k`, others `1_000_000 + k*64 + i`), a stack flag per edge and, per cut,
  whether the wall is hidden (neighbour as tall) or shows above which neighbour's roof.
- `tests/fabric/terrace.test.ts`: the cut on made-up outlines, and a survey of the real town.
- Handoff: `src/render/dressing/plan.ts` exports `WALL_ANCHORS` (the wall pieces' and banners' anchors) so outlines
  the dressing hangs things on are never split.

## First measurement (real town, before drawing)

185 outlines split into 911 houses. Steps between neighbours' eaves: 354 under 0.5 m, 295 0.5-1, 56 1-1.5,
12 1.5-2, 6 2-2.8, 3 over 2.8 m.

## Still to do

dart.ts drawing, pictures, budget, report.
