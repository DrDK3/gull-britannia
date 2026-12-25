# Storeys: each old street its own walling and its own storeys

Agent `storeys`, branch `agent/storeys`, from `lead/b10` at a506dc4 (merged to 78cee55). For O-104. Brief:
`reports/agents/briefs/storeys.md`; record: `docs/1967/buildings-record.md`. No word for the player, no texture, no cap raised in
a browser suite. The table before and after, street by street, is `docs/1967/storeys.md`.

## What was built

| Item | State |
| --- | --- |
| Measure first | **Done**: `docs/1967/storeys.md`, "Before". |
| Walling by street (R-5's shares, R-7, R-8, R-14, R-69 and the streets of §2) | **Built.** `STREETS_1967`, `src/render/fabric/streets67.ts`: 27 lines, each with its shares of paint, stucco, roughcast, rubble, brick and hung slate, its side walls and, for four, a make (`cottage`, `plain`, `row`). |
| The listed houses' slate (R-32 to R-37) | **Built** as a field, `slate`, on their lines in `listed.ts`. **Not built:** the stacks' stone bases on 2996 and 2987 (the stacks are the roofscape's), 2715 (one outline for two houses), 3520 (its entry does not say which end), and the strapwork frieze and words of R-35 (they need a texture). |
| Storeys (R-5, R-8) | **Built.** 321 ordinary houses raised. |
| R-7, Duke Street's north side | **Built**: brick or flat render, metal casements, no quoins, a flat roof 0.3 m over the old eaves. |
| R-26, the South Embankment | **In part.** 3123 has three storeys (8.5 m), and 3124, 3285, 3291, 3303 and 2975 with it. The bays and gables are not built (D345). |
| R-31, Mayor's Avenue's three low houses | **Built**: two storeys, 5.6 to 5.7 m. |

**How a house is raised** (`raiseTo`): an unlisted house with a street wall on a street with a least, showing fewer rows of windows
than it, takes the street's eaves, at a height of its own within the line's range. One already high enough has its floors set
closer and nothing more. Listed houses, landmarks, perches, garages, sheds and thirteen named low buildings (`KEEPS_HEIGHT`) are
left. No house is lowered. A terrace is planned again with the street's storeys. The roof keeps its form and pitch and the
stacks go up with it. **Floors meet**: before any house is built, `agreeFloors` (`rows.ts`) sets each raised house's floors to
its neighbours', street wall first, whichever has the lower number. A ground floor moves 0.6 m at most.

**Slate.** With more of it on the streets two faults showed, and both are mended: hung slate was near black, now a roof's grey, and
thin paint was drawn over the slates of a front plastered below, as pale blots.

**The hill's shelves are cut for the eaves as they were** (`housesToCut` is untouched), so no ground moves (D342).

## Street by street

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

Houses of one row of windows on streets of three storeys: **108 before, 2 after** (a garage and an industrial building). Houses
under their street's least: 323 before, 39 after: garages, stores, outhouses, a hall, two houses under a perch, and two of a stepped
terrace off Crowther's Hill (1165072, 1165073) whose ground floors are let into the hill.

**Inferred**: that an unlisted house had its street's storeys and walling, from the listed houses beside it and the appraisal.
**Guessed**: which house has which walling (a seeded draw by number), each eaves within its range, upper Victoria Road's brick,
which side walls were hung with slate, and the thirteen buildings left low.

## bake: where, by commit

| Commit | Bake |
| --- | --- |
| 4e90a89, c39de6f, c2512ee, 007c65c, 54bcf78 | none |
| **856ba9b** | **every street with a figure under "raised" above, and Duke Street's north side (three flat roofs)**. Nothing at Kingswear, Bayard's Cove, the College or Sandquay. |

`tests/fabric/housesSame.test.ts` has the solid commit's figures: walls, roofs and stacks moved, the landmarks' details did not.

## Perches, guards and lines near a raised house (30 m)

Distances to the raised house's wall; "+" is how much its eaves rose; ridge in m ODN. The perch's or the man's height is `h`.

| File | Place | Raised houses |
| --- | --- | --- |
| 1 | nest (-297, 303) h 16.3 | 3118 at 7 m, +4.6, ridge 15.4; 3102 27 m, +5.3, 13.7; 3073 27 m, +5.5, 14.8 |
| 1, 2 | St Saviour's roof (-396, 346) h 14.2 | 2904 21 m, +5.1, 22.0; 2900 21 m, +1.8, 17.6; 2915 28 m, +2.9, 14.8; 2836 29 m, +5.4, 25.1 |
| 1 | fort wall (-282, -15) h 6.8 | 3293 29 m, +5.8, 26.2 |
| 1 | baker (-312, 42), File 5's sill beside him | 3299 25 m, +5.3, 25.8; 3348 28 m, +0.8, 26.8 |
| 1 | corporal (-329, 79) | 3357 18 m, +5.7, 22.2; 3360 25 m, +4.5, 20.5; 3387 26 m, +3.6, 20.8; 3358 28 m, +5.4, 21.4 |
| 2 | roost (-372, 390) h 17.0 | 2930 12 m, +6.4, 16.4; 2946 12 m, +1.3, 12.7; 2915 16 m, +2.9, 14.8; 2941 17 m, +0.6, 12.0; 2899 19 m, +3.5, 13.6; 2898 21 m, +6.7, 16.7; 2903 29 m, +6.5, 16.4 |
| 2 | canopy (-280, 306) h 7.5; Voronova, Kulik, Osipov by it | 3118 14 to 21 m; 3102 29 m |
| 3 | nest (-321, 346) h 15.1, bank roof (-315, 347) h 13.8 | 3061 18 and 21 m, +6.3, 14.7; 3062 24 and 26 m, +3.7, 17.0 |
| 3 | roost (-362, 390) h 15.6 | 2946 16 m; 2941 18 m; 2930 21 m; 2915 25 m; 2899 29 m |
| 3 | Sorokin (-414, 346) h 29.1 | 2836 17 m, +5.4, 25.1; 2904 18 m, 22.0; 2900 23 m, 17.6; 2796 26 m, +4.6, 26.2; 2797 28 m, +2.9, 14.3 |
| 6 | nest (-375, 390) h 17.0 | 2930 9 m; 2946 12 m; 2915 13 m; 2899 16 m; 2898 18 m; 2941 18 m; 2903 25 m |
| **6** | **the Harbour Office's roof (-301, 182) h 14.2** | **3123 at 1 m, +5.6, ridge 15.9**; 3099 15 m, +5.5, 14.9; 3080, 3078, 3067, 3072, 3068, 3069, 3066 18 to 30 m, ridges 13.4 to 16.6 |
| free | market steps (-486, 408) h 4.6, gate (-488, 391) h 7.3 | 2624 17 m, +5.2, 14.0; 2732 19 m, +5.2, 12.7; 2724 19 m, +5.6, 15.1; 2702 19 m, +2.5, 12.6; 2638 23 m; 2760 27 m; 2637 29 m |
| free | survey: lower ferry (-299, 105) h 2.4 | 3285 20 m, +2.7, 16.1; 3291 22 m, +3.6, 13.2; 3303 24 m, +5.5, 15.8; 3124 27 m, +3.3, 16.7 |
| free | survey: Royal Castle (-375, 391) h 17.0 | as File 6's nest |
| free | survey: Butterwalk (-390, 422) h 17.5 | 2930 12 m, 16.4; 2898 15 m, 16.7; 2975 19 m, +4.7, 14.6; 2856 19 m, +4.3, 14.1; 2903 21 m; 2899, 2844, 2859 26 and 27 m |
| free | survey: St Saviour's (-411, 346) h 28.9 | as Sorokin's |
| free | survey: market (-474, 396) h 6.6 | 2702 12 m; 2724 14 m; 2760 15 m, +5.1, 15.1; 2732 18 m; 2754 20 m, +4.2, 13.2; 2638 27 m; 2624 29 m |
| free | survey: Guildhall (-630, 319) h 16.4 | 2425, 2408, 2430 28 to 30 m, +2.4 to 2.6, 23.7 to 25.0; 2483 30 m, +1.6, 12.0 |
| free | survey: Newcomen (-362, 471) h 7.7 | 2975 26 m, +4.7, 14.6 |

**Look first at File 6's perch on the Harbour Office**: 3123, asked for at three storeys by R-26, now stands 1.7 m over it at the
ridge, a metre to its south. Then File 1's nest: 3118's gable comes up between it and the shops, 0.9 m under its feet. The
roofs over which the rest look (the Butterwalk's, the hotel's) stay above every raised ridge.

**The sight lines** are cast over the houses as built in `tests/fabric/streets67.test.ts`, each raised roof taken as a block to its
ridge and half a metre more: Sorokin to the whole float and to the nest, the nest to the float, File 1's nest to its first perch, the
fort's wall to the table. No raised house stands in one. Two on Church Close (2941, 2946) did at the street's height and have
low eaves of their own for it (10.1 and 10.7 m ODN).

