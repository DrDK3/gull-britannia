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

## The track plan

The owner's notes: "Train lines are not drawn or configured correctly." "The train station and platform area are not
drawn correctly." This round reads the station's roads from the record, lists where the game differed, and lays the
roads of 1967 by rule.

### Sources read

| Source | Host | What it gave |
| --- | --- | --- |
| OS 25-inch Devon, second edition, about 1904 | mapseries-tilesets.s3.amazonaws.com (NLS layer `25_inch/devon2nd`), registered to today's outlines with a shift of (−1, −2) m by `tools/kingswear/sheet.py` | The roads along the river wall converging with the rest at about n 290; the turntable at about (232, 250) with short spokes to its north-east; "S.B." at about (219, 257); the wharf's jetty and cranes (**E**, for 1904) |
| OS six-inch National Grid, about 1960 | the same bucket (`os/britain10knatgrid`), shift (+1, +1) | The turntable at (233, 243); the roads beyond it leaving its rim to the north-east at bearings of about 21°, 37° and 52° from its centre, ending about n 270 to 300; double track over the Waterhead bridge; one road beside the running line north of the creek, closing in about n 560 to 600 (**E**, for about 1960) |
| Historic England list entry 1308783 | read at britishlistedbuildings.co.uk (historicengland.org.uk refused earlier rounds) | "Train shed over platforms and line adjoining north west", boarded sides, timber trusses, corrugated asbestos with a glazed ridge; the platform "extends to north east" under a canopy on iron lattice piers (**V**) |
| Aerofilms EPW024180, EPW024210, EPW024212, EPW024214 (1928), EAW007575, EAW007576 (1947) | britainfromabove.org.uk, 580-pixel images | The shed, the yard full of wagons, the jetty; too small to count rails (**E**, form only) |
| Wikipedia, "Kingswear railway station" | read in earlier rounds (`docs/1967/kingswear.md`); refused this round (429) | The 1928 double bridge at Waterhead, Platform 2 lifted after 1968, goods ended 14 June 1965 (**V**) |

No source of the 1960s was found that counts the yard's roads in June 1967; the 1961 signalling diagram (RMweb) was
not reachable.

### The record's plan against the game's (before this round)

| What | The record | The game before | Now |
| --- | --- | --- | --- |
| Release road | Beside platform 1's road at the usual centres (about 3.4 m; **A** for the figure) | 3.06 to 3.12 m off it, and through the shed's outer wall for its first 31 m | 3.4 m off it from the crossover to the bridge (`TRACK_CENTRES`) |
| Crossover | Two turnouts of about 1 in 7 (**A**) | A straight diagonal | Eased in by a half-cosine over `easeLength(3.4, 7)` + 6 m |
| Wharf-side road | Roads along the wall (1904, **E**) | 1.61 m from the release road, joined to nothing | Two road widths out, easing in to 3.4 m and into the release road by a turnout |
| Yard roads | Spokes of the turntable (1904 and 1960, **E**) | Four roads in a fan, one beginning in mid-air, roads meeting at 10 to 25° with no points | Three spokes from the table's rim (21°, 37°, 52°), each to a buffer stop |
| Wharf line | Along the wall into the station's roads (1904, **E**) | Joined nothing | From the setts' last bend round onto the wall's line and into the release road (radius 150 m) |
| North of the creek | One road beside the running line, closing in about n 590 (1960, **E**) | Three of today's roads 1.8 to 7 m beside it | One: the Hoodown road, out of the running line at (229.7, 408.6), 8 m off it, back in at (233.2, 590.0); the second road over the bridge joins it |
| Corners | Railway curves | Kinks up to 24.6° between the map's points | The running and platform roads' corners eased (`easeMain`); every laid road 100 m radius or more, the wharf-side's 78 m |
| Buffer stops | At every dead end | None drawn | One at every road end that joins nothing (not at the turntable) |
| Turnouts | Long timbers under both roads, a crossing with check rails | Two sets of sleepers through each other | Long timbers under both roads where centres are under 3 m apart; check rails at the crossing (`src/render/railway.ts`) |

Rails are at 1.435 m gauge (**V**), sleepers 2.6 m every 0.75 m (**A**), on a ballast shoulder (as before).

### What was moved for it (each the least it takes)

- Yard lamps: three, to 2.8 m from every road (one stood in platform 2's four-foot, one beside the wharf's road).
- Discs: two, to 1.8 m from the release and wharf-side roads (they were 1.2 and 1.6 m off).
- Platform 1's starter: to the river side of the release road, 2.6 m from it (it stood between the two roads, 1.7 m
  from each; **A** where it stood).
- The home bracket: 1.5 m west, 3.0 m from the nearest road (it was 4.5 m from every road after the throat eased).
- The signal box: 0.2 m west of where the 1904 sheet writes "S.B.", 2.3 m clear of platform 2's road.
- The survey's goods-yard station: onto the stored van on carriage siding 1, 20.4 m from the table's rim.
- Wagons and yard things: onto the new roads, none within 5 m of the table's rim (where the spokes are closer than
  3.3 m).
