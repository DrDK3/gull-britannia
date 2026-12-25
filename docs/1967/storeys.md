# The ordinary houses, street by street

Dartmouth and Kingswear as the town's builder draws them, against the record of June 1967
([buildings-record.md](buildings-record.md) §2). "Unlisted" is a house the rule draws: no line in
`src/render/fabric/listed.ts` and no landmark. "Least" is the storeys the record gives the street's houses at their
pavement. "On the street" has a wall the builder reads as a street wall: a house behind the row has none, and only its
walling is the street's. Eaves are over the pavement at the house's main street wall: median, least and most. Rows are
the whole rows of windows between that pavement and the eaves.

That an unlisted house had its street's storeys and walling is **inferred** from its listed neighbours and the
conservation area appraisal; no source gives any one of them. Garages and stores are counted here and keep their heights.

## Before (the town as it was at `a506dc4`)

| street | least | unlisted (on the street) | eaves over the street, m | rows 1 / 2 / 3 / 4 | listed there: eaves | rows |
| --- | --- | --- | --- | --- | --- | --- |
| Higher Street | 3 | 11 (11) | 3.7 (3.0 to 11.0) | 7 / 1 / 3 / 0 | 8.3 (5.1 to 8.5) | 0 / 1 / 6 / 0 |
| Market Street and Union Street | 3 | 6 (6) | 3.4 (2.9 to 5.8) | 5 / 1 / 0 / 0 | 7.9 (7.3 to 8.6) | 0 / 0 / 15 / 0 |
| Foss Street | 3 | 7 (7) | 3.1 (2.9 to 4.3) | 7 / 0 / 0 / 0 | 7.6 (3.6 to 8.0) | 1 / 0 / 16 / 0 |
| Lower Street and Newcomen Road | 3 | 87 (78) | 3.8 (2.9 to 13.5) | 48 / 13 / 12 / 5 | 7.6 (5.2 to 10.9) | 0 / 5 / 15 / 2 |
| Fairfax Place | 3 | 6 (6) | 6.5 (2.9 to 10.2) | 2 / 2 / 1 / 1 | 8.5 (8.4 to 8.7) | 0 / 0 / 8 / 0 |
| Smith Street | 3 | 8 (8) | 3.7 (3.1 to 5.1) | 7 / 1 / 0 / 0 | 8.1 (5.2 to 10.3) | 0 / 1 / 5 / 1 |
| Church Close | 2 | 12 (11) | 4.2 (2.9 to 5.3) | 8 / 3 / 0 / 0 | 7.4 (2.3 to 11.4) | 1 / 2 / 12 / 2 |
| Duke Street, the south side | 3 | 6 (6) | 3.0 (2.9 to 3.6) | 6 / 0 / 0 / 0 | 8.6 (8.5 to 8.6) | 0 / 0 / 2 / 0 |
| Duke Street, the north side | – | 3 (3) | 6.2 (6.2 to 6.2) | 0 / 3 / 0 / 0 | – | – |
| The South Embankment and the Quay | 3 | 13 (11) | 6.0 (2.9 to 8.5) | 4 / 3 / 4 / 0 | 7.9 (5.2 to 10.9) | 0 / 2 / 4 / 1 |
| Victoria Road, lower | 3 | 14 (11) | 3.7 (2.9 to 5.6) | 10 / 1 / 0 / 0 | 7.8 (5.7 to 7.9) | 0 / 2 / 8 / 0 |
| Victoria Road, upper | 2 | 16 (5) | 4.9 (3.0 to 14.0) | 3 / 1 / 0 / 1 | 5.6 (5.4 to 8.4) | 0 / 2 / 1 / 0 |
| Above Town | 2 | 111 (64) | 3.5 (1.3 to 12.0) | 42 / 16 / 6 / 0 | 8.5 (6.0 to 8.6) | 0 / 1 / 3 / 0 |
| Southtown, the hill side | 3 | 17 (15) | 8.6 (3.4 to 13.4) | 1 / 6 / 5 / 3 | 8.4 (7.4 to 9.5) | 0 / 0 / 10 / 0 |
| Southtown, the river side | – | 9 (8) | 3.4 (0.7 to 4.0) | 8 / 0 / 0 / 0 | – | – |
| Clarence Street, the south side | 3 | 11 (11) | 3.2 (2.9 to 4.8) | 11 / 0 / 0 / 0 | 7.1 (7.1 to 7.1) | 0 / 0 / 1 / 0 |
| Clarence Street, the north side | 2 | 7 (7) | 5.3 (3.8 to 6.1) | 3 / 4 / 0 / 0 | 7.7 (7.3 to 8.9) | 0 / 0 / 7 / 0 |
| Clarence Hill | 2 | 35 (33) | 5.5 (3.1 to 9.1) | 13 / 17 / 3 / 0 | 6.4 (5.0 to 9.0) | 1 / 1 / 3 / 0 |
| Crowther's Hill, Brown's Hill and Undercliff | 2 | 54 (44) | 4.7 (3.0 to 7.7) | 24 / 20 / 0 / 0 | 10.9 (8.7 to 13.2) | 0 / 0 / 1 / 1 |
| South Ford Road | 2 | 73 (54) | 3.2 (2.9 to 9.9) | 35 / 17 / 2 / 0 | 8.7 (8.7 to 8.7) | 0 / 1 / 0 / 0 |
| North Ford Road and Ford Valley | 2 | 48 (30) | 3.6 (2.6 to 14.0) | 21 / 7 / 1 / 1 | – | – |
| Lake Street, the south row | 2 | 37 (37) | 6.5 (5.6 to 10.2) | 2 / 31 / 4 / 0 | – | – |
| Lake Street, the corner house | – | 1 (1) | 6.2 (6.2 to 6.2) | 0 / 1 / 0 / 0 | – | – |
| Lake Street, the north side | 2 | 12 (12) | 3.3 (2.9 to 7.3) | 9 / 3 / 0 / 0 | 4.8 (4.6 to 7.7) | 0 / 5 / 2 / 0 |
| Roseville Street | 2 | 12 (11) | 4.4 (2.9 to 9.5) | 7 / 3 / 1 / 0 | 2.8 (1.6 to 6.8) | 0 / 4 / 0 / 1 |
| Mayor's Avenue and Flavel Street | 2 | 26 (24) | 3.5 (2.9 to 12.0) | 20 / 3 / 0 / 1 | 6.0 (4.8 to 7.6) | 1 / 1 / 1 / 0 |
| Kingswear, Fore Street and the Contour Roads | – | 74 (50) | 9.9 (2.9 to 15.3) | 2 / 3 / 23 / 22 | 7.6 (1.0 to 9.4) | 2 / 5 / 3 / 0 |

One-row houses on streets of three storeys: 108 
Below the least, all streets with one: 323 

## After (this sitting; the houses' eaves go up with their street, `raiseTo`)

A house whose storeys were fewer than its street's is raised to the street's eaves (a height of its own within the line's
range), and its floors are agreed with its neighbours' before any house is built (`agreeFloors`, `src/render/fabric/rows.ts`).
No house is lowered. "Raised" counts houses, a terrace's one by one.

| street | raised | by, m (mean) | eaves over the street, m | rows 1 / 2 / 3 / 4 |
| --- | --- | --- | --- | --- |
| Higher Street | 8 | 3.2 to 5.5 (4.8) | 8.4 (7.3 to 11.0) | 0 / 0 / 11 / 0 |
| Market Street and Union Street | 6 | 2.4 to 5.6 (4.2) | 8.1 (7.6 to 8.5) | 0 / 0 / 6 / 0 |
| Foss Street | 7 | 3.3 to 4.7 (4.1) | 7.6 (7.0 to 7.7) | 0 / 0 / 7 / 0 |
| Lower Street and Newcomen Road | 61 | 0.8 to 6.0 (4.7) | 8.5 (6.0 to 13.5) | 0 / 2 / 71 / 5 |
| Fairfax Place | 3 | 3.7 to 6.3 (5.1) | 9.3 (7.3 to 10.2) | 0 / 1 / 4 / 1 |
| Smith Street | 8 | 3.3 to 5.4 (4.4) | 8.4 (7.8 to 8.6) | 0 / 0 / 8 / 0 |
| Church Close | 7 | 0.6 to 3.5 (2.3) | 5.5 (4.5 to 6.5) | 1 / 10 / 0 / 0 |
| Duke Street, the south side | 6 | 5.9 to 6.7 (6.3) | 9.4 (9.2 to 9.7) | 0 / 0 / 4 / 2 |
| Duke Street, the north side | – | – | 6.2 (6.2 to 6.2) | 0 / 3 / 0 / 0 |
| The South Embankment and the Quay | 6 | 2.7 to 5.6 (4.2) | 8.5 (5.1 to 9.4) | 0 / 1 / 10 / 0 |
| Victoria Road, lower | 11 | 2.5 to 5.2 (4.4) | 8.1 (8.0 to 8.2) | 0 / 0 / 11 / 0 |
| Victoria Road, upper | 3 | 1.1 to 2.9 (1.8) | 5.9 (5.6 to 14.0) | 0 / 4 / 0 / 1 |
| Above Town | 39 | 1.4 to 4.5 (2.5) | 5.9 (1.9 to 12.0) | 12 / 44 / 8 / 0 |
| Southtown, the hill side | 8 | 1.3 to 5.2 (3.2) | 9.1 (8.1 to 13.4) | 0 / 0 / 12 / 3 |
| Southtown, the river side | – | – | 3.4 (0.7 to 4.0) | 8 / 0 / 0 / 0 |
| Clarence Street, the south side | 9 | 3.3 to 5.4 (4.5) | 8.1 (3.0 to 8.4) | 2 / 0 / 9 / 0 |
| Clarence Street, the north side | 3 | 0.9 to 1.8 (1.3) | 5.6 (5.3 to 6.1) | 0 / 7 / 0 / 0 |
| Clarence Hill | 21 | 0.6 to 2.5 (1.9) | 6.0 (5.2 to 10.3) | 0 / 22 / 11 / 0 |
| Crowther's Hill, Brown's Hill and Undercliff | 26 | 0.7 to 2.6 (2.1) | 6.5 (5.0 to 7.7) | 2 / 42 / 0 / 0 |
| South Ford Road | 30 | 1.8 to 2.8 (2.5) | 5.7 (2.9 to 9.9) | 5 / 47 / 2 / 0 |
| North Ford Road and Ford Valley | 34 | 0.6 to 2.8 (2.3) | 5.7 (2.6 to 14.0) | 0 / 27 / 2 / 1 |
| Lake Street, the south row | – | – | 6.5 (5.6 to 10.2) | 2 / 31 / 4 / 0 |
| Lake Street, the corner house | – | – | 6.2 (6.2 to 6.2) | 0 / 1 / 0 / 0 |
| Lake Street, the north side | 9 | 1.6 to 3.2 (2.7) | 6.0 (5.0 to 7.3) | 0 / 12 / 0 / 0 |
| Roseville Street | 7 | 1.0 to 2.7 (1.9) | 5.7 (5.4 to 9.5) | 0 / 10 / 1 / 0 |
| Mayor's Avenue and Flavel Street | 9 | 1.8 to 2.6 (2.2) | 5.4 (2.9 to 12.0) | 11 / 12 / 0 / 1 |
| Kingswear, Fore Street and the Contour Roads | – | – | 9.9 (2.9 to 15.3) | 2 / 3 / 23 / 22 |

321 houses are raised. Houses of one row of windows on streets of three storeys: 108 before, 2 after (a garage and an
industrial building on Clarence Street). Houses under their street's least: 323 before, 39 after. Those 39 are garages, stores,
outhouses and halls (`KEEPS_HEIGHT` and `NOT_HOUSES`, with a reason each), the two houses under a perch, and two houses of a
stepped terrace off Crowther's Hill whose ground floors are let into the hill.

Duke Street's north side (R-7) keeps its eaves and has a flat roof behind a parapet 0.3 m over them.
