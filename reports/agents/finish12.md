# Night windows, small stone and loose ends (agent `finish12`)

Branch `agent/finish12`, from `lead/b10` at f6ef1a9, with `lead/b10` merged at 441d2a6 and a753048. Paint, a few lights and drawing only:
nothing solid, **no bake**, and `public/geo/` is the lead's.

## The brief's parts

| Part | State | What |
| --- | --- | --- |
| 1. A lit window is a room (H-15) | Done | The same windows are lit as before. By its own number one in three has drawn curtains in one of four dull colours, darker where they meet; about one in four is a dim landing; the rest are amber, brightest about the lamp. The landmarks' panes follow the same rule. In a lit shop the light comes round the goods, which stand dark before it |
| 2. The Butterwalk and the market at night | Done | Two lanterns under the walk (a pool on the paving, a faint glow on the shops behind), two of its four shops lit, three of its twelve upper windows; a lantern in the market's south gate, and its two windows lit. The market's ranges have no other window (its list entry: blind walls), so none was invented |
| 3. Spittis Park's front walls (H-16) | Done | Rubble along the road, roughcast between the plots, a coping 0.09 m deep; Orchard Terrace the same. The gateposts are the walls' own ends; the steps keep their concrete |
| 4. Grey teeth on the hills (H-12) | Done | From 22 to 60 m off the shelf's wall gives way, in broken patches, to the bank it stands in. Nearer it is a wall as before |
| 5. Shop goods | Done | By day half their colour and 0.74 of their light, in the shader. The Butterwalk's own near shops are geometry and were left as they were |
| 6. Loose kerbs and slabs | **Not built** | It is a bake. See below |
| 7. The chemist's word | Done | CHEMIST and WOOL SHOP were painted at 96 pixels to the metre, 24 pixels a board. Now 230, on a field 0.34 m high, in a darker paint. Read on Smooth |
| 8. The next worst thing | Not begun | |

**Part 6.** The rule is `pavedSides` (`src/render/roads.ts`): a pavement is drawn wherever it is kerbed and clear of any other road's
carriageway, sample by sample, with no least length. So at a corner of several roads a step or two passes between the gaps and stands
alone. There are 76 stretches under 6 m over the network; near the Pannier Market they are 2.9 m long at (-474.3, 376.8), (-462.4, 397.4),
(-469.7, 392.1) and (-467.2, 385.5), and by Victoria Road 3 to 6 m at (-429.5, 368.4), (-433.1, 355.6), (-430.1, 342.5) and
(-424.0, 370.2). The bake takes the roads (they are not in its `SKIP`), and people's feet read the same rule through `surfaceAt`, so taking
one out moves the grid by a kerb's 0.12 m. For whoever bakes next: drop a run under 6 m in `pavedSides`, then bake (D389).

## Guessed

How the Butterwalk and the market were lit; every share and colour of curtain; what Spittis Park's walls were built of. Nothing here is from
a record.

## Proof that nothing solid moved

`housesSame` (1) and `solids` (24) pass, and no file in `public/geo/` differs from the lead's. The new pieces are in meshes the bake leaves
out (`landmark-fine`, `near-things`), except that the thin lines on the Butterwalk's slate-hanging lost their back faces, inside the wall:
no height changes.

## Figures

CI's `budget` and `gate`: before is run 51906785589 (`agent/blocks` at 4efae31, which this branch has merged); after is run 51919042755
(415959b). Both passed whole, 35 of 35 in `budget`.

| | Before | After | Cap |
| --- | --- | --- | --- |
| Smooth, vertices at the title | 7,690,682 | 7,695,098 | 7,730,000 |
| Smooth, programs | 55 | 55 | 56 |
| Smooth, File 6's opening, draws | 440 | 441 | 520 |
| Smooth, File 6's opening, triangles | 3.93 M | 3.93 M | 4.05 M |
| Balanced, File 6's opening, draws | 1,719 | 1,720 | 1,990 |
| Balanced, the lower ferry, triangles | 8.49 M | 8.50 M | 8.75 M |
| To the title in `gate` (one run each, two machines) | 16.3 s | 17.9 s | |

The landmarks are at about 54,900 triangles of 55,000 (54,918 when last counted). `tools/measure-load.cjs`, three loads here: median 16.4 s
to the title. It was **not** run on the old build, so there is no local figure for the load before.

A frame on Smooth, ten of each turn about in one page, new wall shader against the old (the landmarks' and the ground's shaders are the new
ones on both sides, so their cost is not in this):

| View | New, median ms | Old, median ms |
| --- | --- | --- |
| Over the hotel's roof where File 6 opens, at night (a fixed eye there, not the game's own opening camera) | 795 | 799 |
| St Petrox's tower, night | 808 | 813 |
| Victoria Road, night | 759 | 741 |
| Under the Butterwalk, night | 746 | 724 |
| The wool shop, day | 839 | 804 |
| The chemist, day | 796 | 800 |

Between nothing and 4 per cent, on a software renderer whose frames differ by more than that.

An earlier timing run is thrown away: two of my own browser runs started in the same second (08:25 to 08:27), because `tools/houses/run.sh`
does not count a browser from its own worktree as a clash. That broke the rule of one browser at a time for two minutes. Start such runs
one after another.

## Tests

Each file alone, all exit 0, with 441d2a6 merged: `tests/fabric/` housesSame 1, facadeAudit 14, trades67 8, shops 6, hillCut 6, shelves 2,
nearThings 13; `tests/gull/` solids 24, listed 12, signsFit 12, fronts 9, landmarks67 6, oldtown 3, kingswear4 6, finish 8, market 8,
threeFronts 3, blocks 6, and nightLamps 3 (new: the lanterns hang under their ceilings, clear of the piers and over a man's head). With
a753048 merged, solids and housesSame again. Type check, lint and build clean. No shader error in any picture run. The rest is CI's.

## Pictures

`docs/screenshots/finish12/`: `*_pair.jpg` are the review's picture (left) and the same eye now (right), on Balanced; `smooth_*` and `ultra_*`
are after only, since no before was taken on Smooth. The eyes are in `tools/review12/finish12.cjs`. The day pairs of the hills and the shops
were taken before the last changes to the curtains, the lanterns and the words, which do not show in them.

## What still reads as a model

- The Court House's lit window is one plain sheet of light: bars would need triangles the landmarks have not got.
- The lanterns are drawn only at night: by day nothing hangs there.
- The market's yard is dark round its stalls at night, and the market day's people are still in it.
- The Butterwalk's tins, books and wool are bright blocks by day.

## Handoffs

None marked in the code.

## For the owner (open, in `reports/backlog.md`)

D386 (what is lit in the Butterwalk and the market), D387 (the curtains' and the landings' shares), D388 (Spittis Park's walls), D389 (the
loose pavements: a bake). D390 was not needed.

## A paragraph for CLAUDE.md

- **A lit window is a room, and a lantern is a glow in one mesh.** Which window is lit is the wall shader's old chance (`wh`, 0.6 and over,
  `src/render/fabric/facade.ts`); `litKind` then draws its curtains (under 0.34, on a wall that has cloth), makes it a dim landing (to 0.6)
  or leaves it amber, and the landmarks' panes do the same (`src/render/landmarks67/surfaces.ts`). A lit shop's light comes round its goods.
  `DRESS.shop` is a back that glows at night and keeps its builder's colour by day: the Butterwalk's lit shops (`WALK_LIT`) and the market's
  two windows. The Butterwalk's and the market gate's lanterns (`walkLamps`, `gateLamp`) join the station's in `stationLights`
  (`src/render/landmarks67/index.ts`): one draw, none by day, no scene light; a pool must lie over the pavement as drawn, not the plan's
  floor. A shelf's wall fades into its bank from 22 to 60 m off (`src/render/ground67/shelves.ts`). `tests/gull/nightLamps.test.ts`.
