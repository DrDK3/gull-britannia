# Frame budget: before (main at 4a608f7, 3 December 2026)

Read with `node tools/budget.cjs` (the probe is `tools/budget/probe.js`, the views `tools/budget/views.cjs`) on this
machine's software renderer at 640×360. Counts do not depend on the machine or the picture's size. Each view is held
still (game frozen, frame clock held, dynamic resolution off), and the woods are planted round the camera before the
measured frame.

"Calls" and "triangles" are all the passes of one frame together: the view (main), the three shadow cascades (shadow0
nearest … shadow2) and the water's reflection where it is drawn. The operations' openings are in calm water, so the
reflection is drawn. Free flight's survey views are in a breeze, which turns it off. Balanced means `?quality=high` plus
Balanced's water and reflections. Performance is the software renderer's default: one shadow map round the gull and no
reflection.

The raw figures are in `budget-before-balanced.json` and `budget-before-performance.json`, beside this file. The
Performance figures were read before the tool planted the woods ahead of the frame; on Balanced that made no material
difference (s01: 1,352 calls and 11.38 M triangles without it, 1,352 and 11.29 M with it).

### balanced

| view | calls | triangles | main calls / tris | shadow0 calls / tris | shadow1 calls / tris | shadow2 calls / tris | reflection calls / tris | programs | submitted / drawn in view |
|---|---|---|---|---|---|---|---|---|---|
| s01_embankment_street | 1352 | 11.29 M | 568 / 3.39 M | 109 / 1.52 M | 220 / 2.54 M | 455 / 3.84 M | – | 103 | 1220 / 581 |
| s02_boat_float | 1069 | 11.44 M | 317 / 3.32 M | 104 / 1.77 M | 175 / 2.18 M | 473 / 4.17 M | – | 103 | 1220 / 331 |
| s05_town_roofs_oblique | 1254 | 12.69 M | 454 / 3.65 M | 113 / 1.92 M | 208 / 2.59 M | 479 / 4.53 M | – | 103 | 1220 / 465 |
| s06_kingswear_station | 1193 | 12.45 M | 417 / 3.42 M | 119 / 1.87 M | 235 / 2.97 M | 422 / 4.19 M | – | 104 | 1226 / 430 |
| s08_lower_ferry | 1600 | 13.36 M | 717 / 4.12 M | 157 / 1.67 M | 229 / 2.79 M | 497 / 4.78 M | – | 105 | 1234 / 724 |
| s11_trots_midriver | 1173 | 11.31 M | 435 / 3.42 M | 85 / 1.58 M | 181 / 2.28 M | 472 / 4.03 M | – | 105 | 1232 / 442 |
| s15_embankment_cars_close | 1226 | 11.12 M | 443 / 3.34 M | 109 / 1.50 M | 222 / 2.49 M | 452 / 3.79 M | – | 105 | 1232 / 456 |
| s16_bayards_cove | 1291 | 12.81 M | 474 / 3.79 M | 102 / 1.38 M | 232 / 2.82 M | 483 / 4.83 M | – | 105 | 1236 / 485 |
| m1_opening | 2116 | 17.03 M | 612 / 3.91 M | 113 / 1.75 M | 263 / 2.91 M | 514 / 4.61 M | 614 / 3.85 M | 115 | 1265 / 621 |
| m2_opening | 2226 | 15.53 M | 645 / 3.52 M | 203 / 2.25 M | 277 / 2.94 M | 456 / 3.38 M | 645 / 3.45 M | 118 | 1249 / 658 |
| m3_opening | 2212 | 17.74 M | 646 / 4.14 M | 135 / 1.79 M | 278 / 3.01 M | 505 / 4.64 M | 648 / 4.16 M | 126 | 1300 / 647 |
| m4_opening | 1278 | 11.60 M | 457 / 3.38 M | 150 / 2.01 M | 221 / 2.61 M | 450 / 3.60 M | – | 123 | 1280 / 472 |
| m5_opening | 1842 | 16.40 M | 443 / 3.34 M | 156 / 2.11 M | 256 / 3.14 M | 559 / 4.52 M | 428 / 3.30 M | 128 | 1304 / 453 |
| m6_opening | 1560 | 13.93 M | 427 / 3.70 M | 239 / 2.38 M | 347 / 3.23 M | 547 / 4.62 M | – | 128 | 1288 / 440 |

Per group, mean over the 14 views above (calls / triangles, by pass):

| group | calls | triangles | main | shadow0 | shadow1 | shadow2 | reflection |
|---|---|---|---|---|---|---|---|
| dart-fixed/woodland | 347 | 6.10 M | 89 / 1.28 M | 24 / 825 k | 53 / 1.43 M | 155 / 2.21 M | 27 / 348 k |
| dart-fixed/roofscape | 6 | 1.75 M | 2 / 409 k | 1 / 409 k | 1 / 409 k | 1 / 409 k | 1 / 117 k |
| dart-fixed/terrain | 169 | 1.44 M | 72 / 583 k | 5 / 46 k | 13 / 117 k | 56 / 511 k | 24 / 187 k |
| dart-fixed/terrain-town | 180 | 878 k | 34 / 163 k | 18 / 84 k | 40 / 202 k | 77 / 370 k | 12 / 59 k |
| dart-fixed/cars | 4 | 567 k | 1 / 63 k | 1 / 97 k | 1 / 164 k | 1 / 225 k | 0 / 19 k |
| dart-floating/traffic | 174 | 461 k | 40 / 149 k | 26 / 58 k | 40 / 83 k | 57 / 125 k | 12 / 46 k |
| game/mission | 53 | 262 k | 16 / 58 k | 8 / 55 k | 10 / 57 k | 10 / 57 k | 10 / 35 k |
| dart-fixed/landmark-details | 4 | 243 k | 1 / 57 k | 1 / 57 k | 1 / 57 k | 1 / 57 k | 0 / 16 k |
| dart-fixed/walkers | 5 | 220 k | 4 / 171 k | – | – | – | 1 / 49 k |
| dart-fixed/railway | 32 | 211 k | 19 / 160 k | 1 / 676 | 2 / 1 k | 3 / 2 k | 7 / 47 k |
| dart-fixed/buildings | 74 | 169 k | 27 / 44 k | 6 / 28 k | 9 / 35 k | 24 / 48 k | 8 / 13 k |
| dart-fixed/pontoons-fixed | 32 | 122 k | 7 / 28 k | 7 / 28 k | 8 / 28 k | 8 / 29 k | 2 / 8 k |
| dart-fixed/quay-walls | 8 | 118 k | 2 / 27 k | 2 / 27 k | 2 / 28 k | 2 / 28 k | 1 / 8 k |
| dart-fixed/layout67 | 4 | 105 k | 1 / 24 k | 1 / 24 k | 1 / 24 k | 1 / 24 k | 0 / 7 k |
| dart-fixed/coast-rocks | 25 | 103 k | 12 / 36 k | 1 / 6 k | 2 / 14 k | 7 / 38 k | 3 / 9 k |
| dart-fixed/street-furniture | 4 | 103 k | 1 / 24 k | 1 / 24 k | 1 / 24 k | 1 / 24 k | 0 / 7 k |
| dart-fixed/roads | 59 | 101 k | 45 / 78 k | – | – | – | 14 / 22 k |
| dart-floating/lying-1967 | 98 | 89 k | 16 / 13 k | 14 / 13 k | 25 / 24 k | 36 / 34 k | 7 / 5 k |
| dart-floating/berthed-boats | 38 | 71 k | 29 / 53 k | – | – | – | 8 / 17 k |
| water | 1 | 68 k | 1 / 68 k | – | – | – | – |
| dart-fixed/landmarks67 | 10 | 51 k | 3 / 11 k | 2 / 11 k | 2 / 12 k | 3 / 14 k | 1 / 3 k |
| dart-floating/moorings | 1 | 50 k | 1 / 39 k | – | – | – | 0 / 11 k |
| dart-fixed/parked-buses | 3 | 40 k | 1 / 6 k | 1 / 9 k | 1 / 11 k | 1 / 12 k | 0 / 2 k |
| dart-floating/boatfloat-boats | 57 | 27 k | 41 / 19 k | – | – | – | 17 / 8 k |
| game/player-gull | 4 | 27 k | 1 / 6 k | 1 / 6 k | 1 / 6 k | 1 / 6 k | 0 / 2 k |
| dart-fixed/people-on-quays | 5 | 22 k | 4 / 17 k | – | – | – | 1 / 5 k |
| dart-fixed/boatfloat | 6 | 16 k | 2 / 3 k | 1 / 3 k | 1 / 4 k | 1 / 4 k | 1 / 989 |
| dart-fixed/rdyc-club | 26 | 14 k | 4 / 2 k | 3 / 2 k | 7 / 4 k | 11 / 6 k | 1 / 442 |
| dart-fixed/royal-dart | 19 | 9 k | 3 / 1 k | 2 / 1 k | 5 / 3 k | 8 / 4 k | 1 / 298 |
| dart-fixed/islets | 3 | 9 k | 0 / 1 k | 1 / 2 k | 1 / 2 k | 1 / 3 k | 0 / 373 |

Memory (first view): geometry 210.9 MB in 1590 geometries; textures 48 MB in 67.
Game JavaScript per frame outside renderer.render (mean, software renderer): 5.1 ms.

### performance

| view | calls | triangles | main calls / tris | shadow calls / tris | programs | submitted / drawn in view |
|---|---|---|---|---|---|---|
| s01_embankment_street | 583 | 3.81 M | 543 / 3.27 M | 40 / 535 k | 57 | 1198 / 581 |
| s02_boat_float | 323 | 3.34 M | 282 / 2.80 M | 41 / 535 k | 57 | 1204 / 321 |
| s05_town_roofs_oblique | 460 | 3.69 M | 415 / 3.12 M | 45 / 569 k | 57 | 1204 / 454 |
| s06_kingswear_station | 440 | 3.60 M | 400 / 3.03 M | 40 / 562 k | 58 | 1210 / 428 |
| s08_lower_ferry | 721 | 4.31 M | 681 / 3.75 M | 40 / 562 k | 59 | 1210 / 716 |
| s11_trots_midriver | 437 | 3.41 M | 397 / 2.88 M | 40 / 535 k | 59 | 1216 / 435 |
| s15_embankment_cars_close | 451 | 3.23 M | 411 / 2.70 M | 40 / 535 k | 59 | 1216 / 452 |
| s16_bayards_cove | 477 | 3.81 M | 437 / 3.25 M | 40 / 562 k | 59 | 1222 / 476 |
| m1_opening | 613 | 4.35 M | 578 / 3.44 M | 35 / 902 k | 62 | 1251 / 615 |
| m2_opening | 665 | 4.51 M | 618 / 3.56 M | 47 / 953 k | 61 | 1231 / 656 |
| m3_opening | 653 | 4.57 M | 613 / 3.65 M | 40 / 927 k | 67 | 1286 / 642 |
| m4_opening | 461 | 3.81 M | 419 / 2.96 M | 42 / 849 k | 69 | 1238 / 459 |
| m5_opening | 437 | 3.82 M | 398 / 2.89 M | 39 / 932 k | 70 | 1262 / 436 |
| m6_opening | 427 | 3.89 M | 381 / 3.09 M | 46 / 802 k | 72 | 1258 / 419 |

Per group, mean over the 14 views above (calls / triangles, by pass):

| group | calls | triangles | main | shadow |
|---|---|---|---|---|
| dart-fixed/woodland | 85 | 1.40 M | 81 / 1.28 M | 4 / 122 k |
| dart-fixed/roofscape | 2 | 637 k | 1 / 319 k | 1 / 319 k |
| dart-fixed/terrain | 72 | 584 k | 72 / 583 k | 0 / 658 |
| dart-fixed/terrain-town | 38 | 182 k | 34 / 163 k | 4 / 19 k |
| dart-floating/traffic | 52 | 179 k | 40 / 149 k | 12 / 30 k |
| dart-fixed/landmark-details | 2 | 113 k | 1 / 57 k | 1 / 57 k |
| game/mission | 17 | 99 k | 16 / 58 k | 1 / 41 k |
| water | 1 | 68 k | 1 / 68 k | – |
| dart-fixed/walkers | 4 | 65 k | 4 / 65 k | – |
| dart-fixed/buildings | 28 | 61 k | 27 / 44 k | 2 / 16 k |
| dart-fixed/roads | 45 | 59 k | 45 / 59 k | – |
| dart-fixed/pontoons-fixed | 13 | 57 k | 7 / 28 k | 6 / 28 k |
| dart-fixed/railway | 18 | 56 k | 18 / 56 k | – |
| dart-fixed/quay-walls | 3 | 53 k | 2 / 27 k | 1 / 26 k |
| dart-floating/moorings | 1 | 39 k | 1 / 39 k | – |

Memory (first view): geometry 190.1 MB in 1568 geometries; textures 41.7 MB in 65.
Game JavaScript per frame outside renderer.render (mean, software renderer): 8.7 ms.
