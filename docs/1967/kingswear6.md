# Kingswear in 1967: agent kingswear6

Letters as elsewhere in `docs/1967/`: **V** verified in a source, **E** estimated from a map or a photograph, **A**
assumed. Positions are the game's metres east and north of the Royal Dart Yacht Club; building numbers are the raw
index in today's data, with the game's own number (`k`, `src/gull/view/era1967.ts`) after it.

## O-62: Spittis Park and Orchard Park

The owner: "Spittis Park and Orchard Park are terrace houses on the right hand side of lower contour road as you go up
the road away form the lower ferry. They were built in the 1930s and are still there today." Going up Lower Contour
Road from the village, the right-hand side is the uphill, south-east side.

### Which outlines

By today's postcodes, converted to the game's frame by the lead, and the owner's confirmation (**V** for which outlines):

| Name | Postcode's point | Outline | Size | What the addresses say |
| --- | --- | --- | --- | --- |
| Spittis Park (TQ6 0AP) | (400, 264) | 3773, k 3684, centre (405, 263) | 73.4 × 7.2 m, base 26.0, flat top 37.6 | Nos 1 to 11 seen, terraced |
| Orchard Terrace (the owner's Orchard Park; TQ6 0AW): the owner confirmed "Yes, Orchard Terrace is what I meant" | (356, 244) | 3759, k 3670, centre (358, 240) | 22.6 × 12.2 m, base 23.6, gabled to 33.3 | Nos 1 to 5 |

The maps agree (read through `tools/kingswear/sheet.py`, positions only):

| Source | Host | What it gave |
| --- | --- | --- |
| OS six-inch National Grid, about 1960 | mapseries-tilesets.s3.amazonaws.com, NLS layer `os/britain10knatgrid`, shift (+1, +1) | Both outlines hatched, on the uphill side of the road, with their plots ruled down to it (**E**, for about 1960) |
| OS six-inch, second and later editions (the 1900s) | the same bucket, `os/6inchsecond`, unshifted | Fields there; no contour roads (**E**, for the 1900s) |
| OS 25-inch, second edition, about 1904 | `25_inch/devon2nd` | The same (**E**) |

No 25-inch sheet revised in the 1930s is in the bucket (`25_inch/devon3rd` and its spellings answer 404), and no air
photograph reached shows the slope closely. So: built between the 1900s and about 1960 (**E**), in the 1930s by the
owner (**V**). Neither outline was in `KINGSWEAR_LATER`, so nothing was put back; the houses taken earlier for them
(3911, 3952, the run from 3789 to 3965, 3958) are left as they were.

### How they are drawn (**A** where not said)

As South Devon built terraces in the 1930s: two storeys of cream roughcast under red tile, a canted bay to each house
through both floors, each pair's doors together under one gabled hood, and a garden down the bank to the road with a
low rendered wall up each side of each plot, a wall along the road with a gate to each pair, and concrete steps up to
the doors.

- **Spittis Park** (k 3684) was one gabled block of three storeys (`KINGSWEAR_ROOFS` took it for a Victorian
  terrace). It is twelve houses of 6.1 m (Nos 1 to 11 are seen in the records; twelve fills the outline at a usual
  1930s frontage, **A**), drawn as three blocks of four under hipped roofs that step up the bank, their floors at
  28.0, 29.6 and 29.8 m, the ground at their fronts (`KINGSWEAR_HOUSES` in `src/render/layout67/plan.ts`;
  `thirtiesTerraces` in `src/render/fabric/listed.ts`). One level terrace of twelve could not stand on that bank: its
  lowest house hung 1.9 m over the ground at its corner. Its gardens run 10.7 m down to the road's tar (which begins 10.7 to 11.6 m from the front wall, at 22.7 to 24.3 m).
- **Orchard Terrace (the owner's Orchard Park)** (k 3670) was one gabled house. It is five houses of 4.5 m on one floor level (24.2 m, the bank
  at its front), two storeys to eaves at 29.6 m under the data's own gabled ridge (33.3 m), a bay to each house, the
  doors of Nos 1 and 2 and of Nos 3 and 4 in pairs and No. 5's alone, gardens 7.1 m down to the road at 22.2 m (the
  lead: first drawn 10.8 m deep, across half the road; the tar begins 7.2 m from the front wall).

The bays and hoods are solid (a bake); the gardens' walls and steps are drawing only, and follow the ground as drawn
(`Kit.ground`, set by the town's builder), each tread on the turf and each wall with its foot in it. A pair's hood has
its two doors side by side.
