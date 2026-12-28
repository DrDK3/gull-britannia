# Frame budget: after (agent/budget, 3 December 2026)

The same tool, views and conditions as `budget-before.md` (main at 4a608f7). Read on `agent/budget` after merging
main at 0384655, so the "after" figures carry the dressing too. `budget-main-*.json`, beside this file, are main at
0aa087f with none of this work: the dressing cost about 5 to 7 draw calls and 0.1 M triangles per frame, so nearly all
of each difference below is this work.

## What was cut

All of it is drawing only. Nothing in `src/gull/game/` changed, nor the collision grids (see the report,
`reports/agents/budget.md`, for why the bake is unaffected).

1. **Shadow casters drawn only where their shadow can land in view** (`src/render/shadowCull.ts`, wired in
   `src/render/sunlight.ts`). three.js puts every caster inside a cascade's box into that map; the box reaches 400 m
   towards the sun, round the whole slice. Each caster's bounding sphere is now swept down the sunlight to 40 m below
   the water, and drawn into a map only if that volume reaches the slice of the view the map is read in (with the fade
   between cascades, a 3% depth margin, 3.4° of slack on the sides, and the water's mirror counted while the reflection
   is drawn). The vehicles' BatchedMesh is culled per car the same way. This is the biggest saving: at the survey views the three
   cascades together went from 7.8 to 9.2 M triangles a frame to 3.3 to 4.7 M.
2. **Town-wide merged meshes cut into tiles** (`src/render/tiles.ts`, one line at the end of the `DartScene`
   constructor). A mesh over 200 m across with more than 30,000 triangles (the roofscape, the landmark details) is cut
   by a quadtree on triangle centres into tiles of at most 30,000 triangles: the same triangles, in the same order, on
   the same material. Each pass now draws only the tiles it sees. Roofscape: 1.75 M triangles a frame to 0.62 M.
3. **Near woods in 200 m blocks** (`src/render/trees.ts`), on Balanced only: each block is its own mesh, so the view
   and each cascade draw only the blocks they need. On Performance's single map the blocks only added calls, so a low
   detail town keeps whole chunks. No mesh is made for an empty list.
4. **The Boat Float's ninety small boats in two batches** (`src/render/batch.ts`, `src/render/boatfloat.ts`): one draw
   call per material instead of one per boat, each boat still placed and culled on its own; and placed only when the
   water level changes.
5. **The 1967 superyacht not built at all** (`src/render/mosaique.ts`): she was built and hidden. About 64 geometries
   and 3 MB of geometry memory, and her flags' and lights' work every frame.

## Pictures

Balanced, game frozen, the same camera and size (640×360), before (4a608f7) and after (cuts 1 to 4, before the second
merge, so the dressing is not in either), all fourteen views: `docs/perf/budget-pictures.txt`. No pixel differs by
more than 13 of 255 in any channel, the mean difference is under 0.01, and no pixel passes the threshold of 24. The
largest differences are single pixels at tile seams. A cut that showed (far-shape stand-ins casting the near trees'
shadows in the far cascade: speckle of up to 17 of 255 in distant woods) was taken out again.

Pictures can only be compared from runs that visit the same views in the same order: the water's ripples move on with
each frame the tool draws, so a run of a subset of views differs from a full run by up to 2.6 on average.

## Totals

| view | Balanced before | Balanced after | Performance before | Performance after |
|---|---|---|---|---|
| s01_embankment_street | 1352 / 11.29 M | 1103 / 6.49 M | 583 / 3.51 M | 547 / 3.08 M |
| s02_boat_float | 1069 / 11.44 M | 813 / 7.35 M | 332 / 3.42 M | 344 / 2.98 M |
| s05_town_roofs_oblique | 1254 / 12.69 M | 929 / 8.20 M | 470 / 3.77 M | 403 / 3.37 M |
| s06_kingswear_station | 1193 / 12.45 M | 899 / 6.75 M | 442 / 3.61 M | 452 / 2.99 M |
| s08_lower_ferry | 1600 / 13.36 M | 1263 / 8.11 M | 729 / 4.25 M | 670 / 3.86 M |
| s11_trots_midriver | 1173 / 11.31 M | 889 / 6.25 M | 443 / 3.48 M | 464 / 2.98 M |
| s15_embankment_cars_close | 1226 / 11.12 M | 976 / 6.31 M | 455 / 3.45 M | 481 / 3.02 M |
| s16_bayards_cove | 1291 / 12.81 M | 969 / 8.02 M | 485 / 3.88 M | 423 / 3.48 M |
| m1_opening | 2116 / 17.03 M | 1633 / 10.91 M | 619 / 4.40 M | 553 / 3.91 M |
| m2_opening | 2226 / 15.53 M | 2006 / 11.33 M | 667 / 4.07 M | 637 / 3.57 M |
| m3_opening | 2212 / 17.74 M | 1725 / 12.10 M | 657 / 4.62 M | 595 / 4.20 M |
| m4_opening | 1278 / 11.60 M | 1167 / 8.23 M | 473 / 3.85 M | 489 / 3.31 M |
| m5_opening | 1842 / 16.40 M | 1332 / 9.18 M | 453 / 3.81 M | 465 / 3.12 M |
| m6_opening | 1560 / 13.93 M | 1792 / 12.63 M | 447 / 4.08 M | 470 / 3.67 M |

Calls / triangles per frame, all passes. On Balanced at the survey views: calls down 18 to 26% (813 to 1263), triangles
down 35 to 46% (6.25 to 8.20 M). The targets (under 900 calls, under 6 M triangles) are met for calls at three of the
eight survey views and for triangles at none; see the report for what stands in the way. m6's opening (a high view
over the whole town, where little can be culled) has more calls than before (the tiles and blocks) and fewer triangles.
On Performance, triangles are down 9 to 18% everywhere; calls are within 6% of before (down at seven views, up by 10
to 26 at seven, mostly from the roofscape's tiles).

## The guard

`tests/e2e/budget.e2e.cjs` (in `npm run e2e`, and its own job on CI): s05, s08, m1 and m6 on both presets at 480×270,
caps about 10% above the figures here, a floor on what the view draws, three cascades on Balanced, and no page or
shader errors. Its own figures differ from the table by a few per cent (it visits fewer views first).

## In detail

The full before → after tables per pass, per group and for memory follow (from `tools/budget-table.cjs`).

### balanced (docs/perf/budget-before-balanced.json → docs/perf/budget-after-balanced.json)

| view | calls | triangles | main calls / tris | shadow0 calls / tris | shadow1 calls / tris | shadow2 calls / tris | reflection calls / tris | programs | submitted / drawn in view |
|---|---|---|---|---|---|---|---|---|---|
| s01_embankment_street | 1352 → 1103 | 11.29 M → 6.49 M | 568 / 3.39 M → 549 / 2.96 M | 109 / 1.52 M → 96 / 676 k | 220 / 2.54 M → 172 / 1.08 M | 455 / 3.84 M → 286 / 1.78 M | – → – | 103 → 106 | 1220 / 581 → 1235 / 560 |
| s02_boat_float | 1069 → 813 | 11.44 M → 7.35 M | 317 / 3.32 M → 367 / 3.04 M | 104 / 1.77 M → 83 / 835 k | 175 / 2.18 M → 120 / 1.31 M | 473 / 4.17 M → 243 / 2.16 M | – → – | 103 → 106 | 1220 / 331 → 1235 / 383 |
| s05_town_roofs_oblique | 1254 → 929 | 12.69 M → 8.20 M | 454 / 3.65 M → 424 / 3.49 M | 113 / 1.92 M → 102 / 793 k | 208 / 2.59 M → 126 / 1.27 M | 479 / 4.53 M → 277 / 2.64 M | – → – | 103 → 106 | 1220 / 465 → 1231 / 435 |
| s06_kingswear_station | 1193 → 899 | 12.45 M → 6.75 M | 417 / 3.42 M → 449 / 2.74 M | 119 / 1.87 M → 119 / 775 k | 235 / 2.97 M → 120 / 1.33 M | 422 / 4.19 M → 211 / 1.89 M | – → – | 104 → 107 | 1226 / 430 → 1246 / 460 |
| s08_lower_ferry | 1600 → 1263 | 13.36 M → 8.11 M | 717 / 4.12 M → 667 / 3.68 M | 157 / 1.67 M → 120 / 651 k | 229 / 2.79 M → 145 / 1.25 M | 497 / 4.78 M → 331 / 2.53 M | – → – | 105 → 108 | 1234 / 724 → 1260 / 674 |
| s11_trots_midriver | 1173 → 889 | 11.31 M → 6.25 M | 435 / 3.42 M → 466 / 2.93 M | 85 / 1.58 M → 60 / 462 k | 181 / 2.28 M → 98 / 895 k | 472 / 4.03 M → 265 / 1.97 M | – → – | 105 → 108 | 1232 / 442 → 1247 / 473 |
| s15_embankment_cars_close | 1226 → 976 | 11.12 M → 6.31 M | 443 / 3.34 M → 487 / 2.82 M | 109 / 1.50 M → 78 / 676 k | 222 / 2.49 M → 170 / 1.10 M | 452 / 3.79 M → 241 / 1.71 M | – → – | 105 → 108 | 1232 / 456 → 1249 / 498 |
| s16_bayards_cove | 1291 → 969 | 12.81 M → 8.02 M | 474 / 3.79 M → 440 / 3.54 M | 102 / 1.38 M → 102 / 714 k | 232 / 2.82 M → 142 / 1.18 M | 483 / 4.83 M → 285 / 2.59 M | – → – | 105 → 108 | 1236 / 485 → 1263 / 451 |
| m1_opening | 2116 → 1633 | 17.03 M → 10.91 M | 612 / 3.91 M → 550 / 3.32 M | 113 / 1.75 M → 107 / 774 k | 263 / 2.91 M → 122 / 1.22 M | 514 / 4.61 M → 299 / 2.29 M | 614 / 3.85 M → 555 / 3.30 M | 115 → 117 | 1265 / 621 → 1282 / 559 |
| m2_opening | 2226 → 2006 | 15.53 M → 11.33 M | 645 / 3.52 M → 618 / 2.91 M | 203 / 2.25 M → 153 / 1.23 M | 277 / 2.94 M → 210 / 1.69 M | 456 / 3.38 M → 405 / 2.65 M | 645 / 3.45 M → 620 / 2.85 M | 118 → 119 | 1249 / 658 → 1266 / 629 |
| m3_opening | 2212 → 1725 | 17.74 M → 12.10 M | 646 / 4.14 M → 595 / 3.70 M | 135 / 1.79 M → 130 / 956 k | 278 / 3.01 M → 117 / 1.29 M | 505 / 4.64 M → 286 / 2.47 M | 648 / 4.16 M → 597 / 3.69 M | 126 → 127 | 1300 / 647 → 1317 / 596 |
| m4_opening | 1278 → 1167 | 11.60 M → 8.23 M | 457 / 3.38 M → 490 / 3.05 M | 150 / 2.01 M → 92 / 651 k | 221 / 2.61 M → 160 / 1.50 M | 450 / 3.60 M → 425 / 3.03 M | – → – | 123 → 125 | 1280 / 472 → 1289 / 505 |
| m5_opening | 1842 → 1332 | 16.40 M → 9.18 M | 443 / 3.34 M → 472 / 2.91 M | 156 / 2.11 M → 113 / 796 k | 256 / 3.14 M → 106 / 1.08 M | 559 / 4.52 M → 183 / 1.52 M | 428 / 3.30 M → 458 / 2.87 M | 128 → 129 | 1304 / 453 → 1318 / 482 |
| m6_opening | 1560 → 1792 | 13.93 M → 12.63 M | 427 / 3.70 M → 464 / 3.28 M | 239 / 2.38 M → 283 / 1.99 M | 347 / 3.23 M → 412 / 2.86 M | 547 / 4.62 M → 633 / 4.50 M | – → – | 128 → 129 | 1288 / 440 → 1303 / 479 |

Per group, mean over the 14 views above (calls / triangles, by pass):

| group | calls | triangles | main | shadow0 | shadow1 | shadow2 | reflection |
|---|---|---|---|---|---|---|---|
| dart-fixed/woodland | 347 → 332 | 6.10 M → 3.61 M | 89 / 1.28 M → 106 / 1.07 M | 24 / 825 k → 23 / 302 k | 53 / 1.43 M → 49 / 694 k | 155 / 2.21 M → 124 / 1.27 M | 27 / 348 k → 30 / 271 k |
| dart-fixed/roofscape | 6 → 50 | 1.75 M → 622 k | 2 / 409 k → 17 / 180 k | 1 / 409 k → 7 / 112 k | 1 / 409 k → 9 / 121 k | 1 / 409 k → 13 / 160 k | 1 / 117 k → 5 / 49 k |
| dart-fixed/terrain | 169 → 145 | 1.44 M → 1.22 M | 72 / 583 k → 72 / 583 k | 5 / 46 k → 3 / 24 k | 13 / 117 k → 6 / 54 k | 56 / 511 k → 41 / 376 k | 24 / 187 k → 24 / 187 k |
| dart-fixed/terrain-town | 180 → 123 | 878 k → 575 k | 34 / 163 k → 34 / 163 k | 18 / 84 k → 12 / 56 k | 40 / 202 k → 22 / 105 k | 77 / 370 k → 44 / 191 k | 12 / 59 k → 12 / 59 k |
| dart-fixed/cars | 4 → 4 | 567 k → 225 k | 1 / 63 k → 1 / 63 k | 1 / 97 k → 1 / 42 k | 1 / 164 k → 1 / 56 k | 1 / 225 k → 1 / 46 k | 0 / 19 k → 0 / 19 k |
| dart-floating/traffic | 174 → 118 | 461 k → 352 k | 40 / 149 k → 40 / 149 k | 26 / 58 k → 21 / 50 k | 40 / 83 k → 22 / 51 k | 57 / 125 k → 23 / 57 k | 12 / 46 k → 12 / 46 k |
| game/mission | 53 → 42 | 262 k → 240 k | 16 / 58 k → 16 / 58 k | 8 / 55 k → 8 / 54 k | 10 / 57 k → 4 / 48 k | 10 / 57 k → 4 / 46 k | 10 / 35 k → 10 / 35 k |
| dart-fixed/landmark-details | 4 → 11 | 243 k → 145 k | 1 / 57 k → 3 / 38 k | 1 / 57 k → 1 / 23 k | 1 / 57 k → 2 / 32 k | 1 / 57 k → 4 / 43 k | 0 / 16 k → 1 / 9 k |
| dart-fixed/walkers | 5 → 5 | 220 k → 220 k | 4 / 171 k → 4 / 171 k | – → – | – → – | – → – | 1 / 49 k → 1 / 49 k |
| dart-fixed/railway | 32 → 28 | 211 k → 208 k | 19 / 160 k → 19 / 160 k | 1 / 676 → 1 / 423 | 2 / 1 k → 1 / 535 | 3 / 2 k → 1 / 506 | 7 / 47 k → 7 / 47 k |
| dart-fixed/buildings | 74 → 64 | 169 k → 151 k | 27 / 44 k → 27 / 44 k | 6 / 28 k → 4 / 25 k | 9 / 35 k → 6 / 31 k | 24 / 48 k → 18 / 38 k | 8 / 13 k → 8 / 13 k |
| dart-fixed/pontoons-fixed | 32 → 28 | 122 k → 122 k | 7 / 28 k → 7 / 28 k | 7 / 28 k → 7 / 28 k | 8 / 28 k → 6 / 28 k | 8 / 29 k → 6 / 28 k | 2 / 8 k → 2 / 8 k |
| dart-fixed/quay-walls | 8 → 6 | 118 k → 115 k | 2 / 27 k → 2 / 27 k | 2 / 27 k → 2 / 27 k | 2 / 28 k → 2 / 27 k | 2 / 28 k → 1 / 26 k | 1 / 8 k → 1 / 8 k |
| dart-fixed/layout67 | 4 → 4 | 105 k → 105 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 0 / 7 k → 0 / 7 k |
| dart-fixed/coast-rocks | 25 → 21 | 103 k → 81 k | 12 / 36 k → 12 / 36 k | 1 / 6 k → 1 / 4 k | 2 / 14 k → 1 / 7 k | 7 / 38 k → 5 / 25 k | 3 / 9 k → 3 / 9 k |
| dart-fixed/street-furniture | 4 → 4 | 103 k → 103 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 0 / 7 k → 0 / 7 k |
| dart-fixed/roads | 59 → 59 | 101 k → 101 k | 45 / 78 k → 45 / 78 k | – → – | – → – | – → – | 14 / 22 k → 14 / 22 k |
| dart-floating/lying-1967 | 98 → 47 | 89 k → 42 k | 16 / 13 k → 16 / 13 k | 14 / 13 k → 8 / 8 k | 25 / 24 k → 7 / 7 k | 36 / 34 k → 9 / 9 k | 7 / 5 k → 7 / 5 k |
| dart-floating/berthed-boats | 38 → 38 | 71 k → 71 k | 29 / 53 k → 29 / 53 k | – → – | – → – | – → – | 8 / 17 k → 8 / 17 k |
| water | 1 → 1 | 68 k → 68 k | 1 / 68 k → 1 / 68 k | – → – | – → – | – → – | – → – |

Memory (first view): geometry 210.9 → 210.6 MB in 1590 → 1592 geometries; textures 48 → 69 MB in 67 → 67.
Game JavaScript per frame outside renderer.render (mean, software renderer): 5.1 → 5.1 ms.

### performance (docs/perf/budget-before-performance.json → docs/perf/budget-after-performance.json)

| view | calls | triangles | main calls / tris | shadow calls / tris | programs | submitted / drawn in view |
|---|---|---|---|---|---|---|
| s01_embankment_street | 583 → 547 | 3.51 M → 3.08 M | 543 / 2.97 M → 502 / 2.83 M | 40 / 535 k → 45 / 247 k | 57 → 59 | 1220 / 581 → 1169 / 538 |
| s02_boat_float | 332 → 344 | 3.42 M → 2.98 M | 291 / 2.89 M → 309 / 2.74 M | 41 / 535 k → 35 / 240 k | 57 → 59 | 1220 / 330 → 1169 / 350 |
| s05_town_roofs_oblique | 470 → 403 | 3.77 M → 3.37 M | 425 / 3.20 M → 356 / 3.09 M | 45 / 569 k → 47 / 282 k | 57 → 59 | 1220 / 464 → 1169 / 395 |
| s06_kingswear_station | 442 → 452 | 3.61 M → 2.99 M | 402 / 3.05 M → 412 / 2.76 M | 40 / 562 k → 40 / 227 k | 58 → 60 | 1226 / 430 → 1175 / 438 |
| s08_lower_ferry | 729 → 670 | 4.25 M → 3.86 M | 689 / 3.69 M → 625 / 3.58 M | 40 / 562 k → 45 / 274 k | 59 → 61 | 1234 / 724 → 1183 / 660 |
| s11_trots_midriver | 443 → 464 | 3.48 M → 2.98 M | 403 / 2.94 M → 422 / 2.75 M | 40 / 535 k → 42 / 229 k | 59 → 61 | 1232 / 441 → 1181 / 460 |
| s15_embankment_cars_close | 455 → 481 | 3.45 M → 3.02 M | 415 / 2.91 M → 437 / 2.77 M | 40 / 535 k → 44 / 245 k | 59 → 61 | 1232 / 456 → 1181 / 476 |
| s16_bayards_cove | 485 → 423 | 3.88 M → 3.48 M | 445 / 3.31 M → 378 / 3.20 M | 40 / 562 k → 45 / 274 k | 59 → 61 | 1236 / 484 → 1185 / 417 |
| m1_opening | 619 → 553 | 4.40 M → 3.91 M | 584 / 3.50 M → 514 / 3.32 M | 35 / 902 k → 39 / 593 k | 62 → 64 | 1265 / 621 → 1214 / 551 |
| m2_opening | 667 → 637 | 4.07 M → 3.57 M | 620 / 3.11 M → 584 / 2.88 M | 47 / 953 k → 53 / 686 k | 61 → 63 | 1249 / 658 → 1198 / 620 |
| m3_opening | 657 → 595 | 4.62 M → 4.20 M | 617 / 3.69 M → 550 / 3.57 M | 40 / 927 k → 45 / 635 k | 67 → 69 | 1300 / 646 → 1249 / 579 |
| m4_opening | 473 → 489 | 3.85 M → 3.31 M | 431 / 3.00 M → 445 / 2.78 M | 42 / 849 k → 44 / 529 k | 69 → 71 | 1280 / 471 → 1230 / 485 |
| m5_opening | 453 → 465 | 3.81 M → 3.12 M | 414 / 2.87 M → 427 / 2.65 M | 39 / 932 k → 38 / 471 k | 70 → 72 | 1304 / 452 → 1254 / 465 |
| m6_opening | 447 → 470 | 4.08 M → 3.67 M | 401 / 3.27 M → 418 / 3.14 M | 46 / 802 k → 52 / 536 k | 72 → 74 | 1288 / 439 → 1237 / 458 |

Per group, mean over the 14 views above (calls / triangles, by pass):

| group | calls | triangles | main | shadow |
|---|---|---|---|---|
| dart-fixed/woodland | 92 → 92 | 1.40 M → 1.39 M | 89 / 1.28 M → 89 / 1.28 M | 4 / 122 k → 4 / 112 k |
| dart-fixed/roofscape | 2 → 16 | 637 k → 202 k | 1 / 319 k → 13 / 154 k | 1 / 319 k → 3 / 48 k |
| dart-fixed/terrain | 72 → 72 | 584 k → 584 k | 72 / 583 k → 72 / 583 k | 0 / 658 → 0 / 658 |
| dart-fixed/terrain-town | 38 → 37 | 182 k → 179 k | 34 / 163 k → 34 / 163 k | 4 / 19 k → 3 / 16 k |
| dart-floating/traffic | 52 → 52 | 179 k → 179 k | 40 / 149 k → 40 / 149 k | 12 / 30 k → 12 / 30 k |
| dart-fixed/landmark-details | 2 → 4 | 113 k → 57 k | 1 / 57 k → 3 / 38 k | 1 / 57 k → 1 / 19 k |
| game/mission | 17 → 17 | 99 k → 99 k | 16 / 58 k → 16 / 58 k | 1 / 41 k → 1 / 41 k |
| water | 1 → 1 | 68 k → 68 k | 1 / 68 k → 1 / 68 k | – → – |
| dart-fixed/walkers | 4 → 4 | 65 k → 65 k | 4 / 65 k → 4 / 65 k | – → – |
| dart-fixed/buildings | 28 → 28 | 61 k → 61 k | 27 / 44 k → 27 / 44 k | 2 / 16 k → 2 / 16 k |
| dart-fixed/roads | 45 → 45 | 59 k → 59 k | 45 / 59 k → 45 / 59 k | – → – |
| dart-fixed/pontoons-fixed | 13 → 13 | 57 k → 57 k | 7 / 28 k → 7 / 28 k | 6 / 28 k → 6 / 28 k |

Memory (first view): geometry 190.3 → 188.6 MB in 1590 → 1526 geometries; textures 41.7 → 62.8 MB in 65 → 65.
Game JavaScript per frame outside renderer.render (mean, software renderer): 4.5 → 4.4 ms.

## 12 December 2026: a tile is culled by its box (the lead)

three.js culls an object by its bounding sphere. A tile of a town-wide mesh is 150 to 400 m across and a few storeys
high, so its sphere stands as far above and below it as it is wide: tiles beside the view were drawn in it, and tiles
across the river were drawn into the shadow maps (Kingswear's new roofs were in Dartmouth's shadow map, which is how
agent kingswear4's houses took the lower preset's town view over its cap). `tileInFrustum`
(`src/render/shadowCull.ts`) now tests the tile's own box, 1.5 m larger all round, against the pass's frustum as
well, in every pass. The box is the triangles' own, so a tile left out has nothing in that pass.

Measured at 3ed302a (before) and with the change (after), the same five views in the same order, game frozen, 640×360
(`tilebox-*.json` beside this file):

| view | Performance calls | Performance triangles | Balanced calls | Balanced triangles |
|---|---|---|---|---|
| s05_town_roofs_oblique | 407 → 400 | 3.655 M → 3.537 M | 882 → 878 | 8.227 M → 8.203 M |
| s08_lower_ferry | 676 → 671 | 4.074 M → 3.977 M | 1256 → 1250 | 8.157 M → 8.093 M |
| m1_opening | 566 → 563 | 4.020 M → 3.955 M | 1608 → 1604 | 11.211 M → 11.175 M |
| m6_opening | 465 → 464 | 3.880 M → 3.862 M | 1759 → 1757 | 13.641 M → 13.607 M |
| s06_kingswear_station | 441 → 436 | 3.178 M → 3.078 M | 853 → 848 | 6.653 M → 6.625 M |

Most of it is the lower preset's one shadow map (s05: 368 k → 263 k). Pictures: no channel of any pixel differs by
more than 1 of 255 at any view on either preset, bar two pixels on the gull itself in File 1's opening on Balanced.
A trial collision bake with the change moved no cell of any grid and no list.

What the lower preset's shadow map still draws that it need not (s05): the cars on both ferries' decks, 31 k
(instanced, moved every frame, so never culled: `src/render/deckLoad.ts`); the trains, 5 k (the same reason); the quay
walls, 29 k, and the 1967 layout, 23 k (wide meshes under the tiling's 30,000 triangles, drawn whole). In the view,
the woods are 1.43 M of 3.27 M: near chunks are 400 m squares drawn whole at 188 triangles a tree out to 850 m.

## 16 December 2026: the mirror without what lies flat, the far shadow map without what is small (the lead)

Agent `ways` draped the country roads on the hill (the roads' mesh went from 131,000 to 219,000 triangles) and agent
`craft` gave every vehicle and boat its detail. Together they put the balanced preset over two caps: File 1's opening
at 11.72 M of 11.65 M and File 6's at 13.91 M of 13.90 M. Three things were drawn where they cannot be seen:

- **The water's mirror drew the roads, the sleepers and the check rails.** Its eye is under the water looking up, and
  a face that lies on the ground has its back to it. They are left out of that pass (`GullScene.mirrorHidden`,
  `src/gull/view/gullScene.ts`): 307,000 triangles at File 1's opening (the mirror's pass 3.607 M → 3.300 M).
- **`landmark-fine` cast into the third shadow map**, which is read beyond some 400 m at about a metre a texel:
  ironwork, glazing bars and notices. It casts into the two nearer maps only (`castOnlyInto`, `src/render/dart.ts`).
- **The gull flock and a file's own people cast into the third map too** (69,000 and 58,000 triangles at File 6's
  opening): each is one skinned mesh that is never culled by its bounds, so it was drawn whole in every map.
  `castWholeOnlyInto` (`src/render/shadowCull.ts`) keeps them to the two nearer maps.

The lower preset has one shadow map and no mirror's pass at these views, so nothing of this changes it; its figures
are `craft`'s models alone.

| view | Performance calls | Performance triangles | Balanced calls | Balanced triangles | Balanced cap |
|---|---|---|---|---|---|
| s05_town_roofs_oblique | 406 | 3.568 M | 927 | 8.544 M | 1000 / 8.80 M |
| s08_lower_ferry | 665 | 4.116 M | 1295 | 8.454 M | 1370 / 8.75 M |
| m1_opening | 573 | 4.050 M | 1654 → 1584 | 11.716 M → 11.297 M | 1750 / 11.65 M |
| m6_opening | 481 | 3.965 M | 1857 → 1843 | 13.909 M → 13.689 M | 1990 / 13.90 M |

(Before: `ways` and `craft` merged, the same build without the three changes; the same machine, game frozen,
640×360.) The pinch now is the lower preset at the Lower Ferry: 4.116 M of 4.15 M, with the ferries' own detail still
to come. A ship that is detailed needs a plain far shape, and on the lower preset the fleet's near range is 14 m.

## 28 December 2026: the lighter's frame is capped (agent encore)

`m9_lighter` (File 9: the frame the shot is watched in) is in the `budget` suite, 10% over what the suite measured on
CI, by the rule above. No other cap was touched.

| view | Performance calls | Performance triangles | cap | Balanced calls | Balanced triangles | cap |
|---|---|---|---|---|---|---|
| m9_lighter | 533 | 3.44 M | 585 / 3.78 M | 1882 | 13.33 M | 2070 / 14.65 M |
