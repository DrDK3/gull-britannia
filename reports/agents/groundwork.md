# The open ground near to (agent `groundwork`)

Branch `agent/groundwork`, from 8704c63 of `lead/b10`.

## 1. Before a line was changed

Pictures: `docs/screenshots/groundwork/before_day_balanced.jpg`, `before_even_wet_night_balanced.jpg` (the chase camera behind a gull on its feet, `tools/groundwork/frames.json`, by `tools/cinema/frames.cjs`).

What the ground costs (`tools/groundwork/ground.cjs`: the terrain drawn alone, no shadow map and no mirror drawn, 960 by 540, Smooth, ms over a frame with no ground in it, median of 6, nobody else on the machine). It is drawn alone because in whole frames (N=2, `tools/proof/times.cjs`) the same frame's readings differed by a fifth and more, and no part of the program could be told from another.

| Frame | terrain | roads | without the shore's block | without the towns' paving | without the tussocks' bump |
| --- | --- | --- | --- | --- | --- |
| 02 File 1's opening | 402 | 49 | 368 | 368 | 395 |
| 03 Embankment | 455 | 128 | 416 | 398 | 413 |
| 08 College | 289 | 29 | 244 | 272 | 285 |
| 13 people close | 447 | 171 | 407 | 388 | 430 |
| 16 river, evening | 606 | 56 | 532 | 525 | 581 |
| x3 Embankment, night | 433 | 108 | 388 | 359 | 408 |

So the shore's rock, mud, wrack, rills and stones are 8 to 15 per cent of the ground wherever one stands, and are worked out for every fragment of it, on a hill as on the mud.

What says "computer picture", in the order I would mend it:

1. The tar of the quays (g_emb, g_nground) is one even grain from the gull's feet to the railing: its patches are too few and too faint to be seen.
2. Every setted street is a grid of dark lines round flat bricks (g_cove): black joints, square corners.
3. The lawns (g_rag) are an even green sheet to a straight edge; Coronation Park's edge (g_park) is a band of brown mist four metres wide.
4. By night (x3, g_emb_m6, g_cove_m6) the ground is a void. What it lost is the moon: the pale sheen of 29 December was the old night's light glancing off a pale paved way across the tar. The way is the tar's own now (`proof`), and File 6's sky has been late dusk by the owner's choice since D662, with a moon of 0.05. So no sitting broke the wet ground; it has nothing left to shine by but the sky and the lamps.
5. The mud at low water.
