### balanced (bud-before-balanced.json → bud2-after-balanced.json)

| view | calls | triangles | main calls / tris | shadow0 calls / tris | shadow1 calls / tris | shadow2 calls / tris | reflection calls / tris | programs | submitted / drawn in view |
|---|---|---|---|---|---|---|---|---|---|
| s02_boat_float | 824 → 826 | 7.52 M → 7.59 M | 369 / 3.10 M → 371 / 3.12 M | 84 / 862 k → 84 / 877 k | 125 / 1.37 M → 125 / 1.39 M | 246 / 2.19 M → 246 / 2.20 M | – → – | 102 → 106 | 1245 / 385 → 1247 / 387 |
| s05_town_roofs_oblique | 942 → 944 | 7.87 M → 7.99 M | 424 / 3.37 M → 426 / 3.44 M | 102 / 753 k → 102 / 769 k | 131 / 1.21 M → 131 / 1.23 M | 285 / 2.53 M → 285 / 2.55 M | – → – | 102 → 107 | 1240 / 435 → 1242 / 437 |
| s08_lower_ferry | 1277 → 1279 | 7.48 M → 7.60 M | 671 / 3.42 M → 673 / 3.48 M | 119 / 628 k → 119 / 643 k | 147 / 1.17 M → 147 / 1.18 M | 340 / 2.27 M → 340 / 2.29 M | – → – | 108 → 113 | 1261 / 678 → 1263 / 680 |
| m1_opening | 1646 → 1650 | 10.21 M → 10.39 M | 552 / 3.11 M → 554 / 3.17 M | 107 / 751 k → 107 / 766 k | 125 / 1.17 M → 125 / 1.19 M | 306 / 2.09 M → 306 / 2.10 M | 556 / 3.09 M → 558 / 3.16 M | 116 → 127 | 1286 / 561 → 1288 / 563 |
| m6_opening | 1811 → 1813 | 12.45 M → 12.56 M | 499 / 3.25 M → 501 / 3.29 M | 278 / 1.99 M → 278 / 2.01 M | 417 / 2.88 M → 417 / 2.90 M | 617 / 4.33 M → 617 / 4.36 M | – → – | 120 → 131 | 1294 / 514 → 1296 / 516 |

Per group, mean over the 5 views above (calls / triangles, by pass):

| group | calls | triangles | main | shadow0 | shadow1 | shadow2 | reflection |
|---|---|---|---|---|---|---|---|
| dart-fixed/woodland | 348 → 348 | 3.91 M → 3.92 M | 105 / 1.18 M → 105 / 1.18 M | 30 / 363 k → 30 / 363 k | 60 / 782 k → 60 / 782 k | 134 / 1.41 M → 134 / 1.41 M | 19 / 181 k → 19 / 183 k |
| dart-fixed/terrain | 157 → 157 | 1.32 M → 1.32 M | 80 / 642 k → 80 / 642 k | 4 / 37 k → 4 / 37 k | 9 / 81 k → 9 / 81 k | 45 / 418 k → 45 / 418 k | 19 / 146 k → 19 / 146 k |
| dart-fixed/roofscape | 78 → 78 | 784 k → 784 k | 25 / 235 k → 25 / 235 k | 10 / 123 k → 10 / 123 k | 15 / 153 k → 15 / 153 k | 23 / 225 k → 23 / 225 k | 5 / 48 k → 5 / 48 k |
| dart-fixed/terrain-town | 131 → 131 | 474 k → 474 k | 34 / 113 k → 34 / 113 k | 15 / 87 k → 15 / 87 k | 26 / 112 k → 26 / 112 k | 47 / 136 k → 47 / 136 k | 9 / 26 k → 9 / 26 k |
| dart-floating/traffic | 117 → 117 | 354 k → 360 k | 37 / 150 k → 37 / 152 k | 22 / 51 k → 22 / 52 k | 20 / 45 k → 20 / 46 k | 30 / 79 k → 30 / 81 k | 8 / 29 k → 8 / 29 k |
| dart-fixed/cars | 4 → 4 | 293 k → 308 k | 1 / 73 k → 1 / 77 k | 1 / 51 k → 1 / 54 k | 1 / 78 k → 1 / 82 k | 1 / 75 k → 1 / 79 k | 0 / 16 k → 0 / 17 k |
| game/mission | 31 → 31 | 208 k → 208 k | 9 / 47 k → 9 / 47 k | 6 / 47 k → 6 / 47 k | 6 / 49 k → 6 / 49 k | 7 / 49 k → 7 / 49 k | 2 / 16 k → 2 / 16 k |
| dart-fixed/railway | 27 → 27 | 196 k → 196 k | 20 / 160 k → 20 / 160 k | 1 / 790 → 1 / 790 | 1 / 790 → 1 / 790 | 1 / 395 → 1 / 395 | 4 / 33 k → 4 / 33 k |
| dart-fixed/landmark-details | 13 → 13 | 182 k → 182 k | 4 / 52 k → 4 / 52 k | 2 / 27 k → 2 / 27 k | 3 / 40 k → 3 / 40 k | 4 / 56 k → 4 / 56 k | 0 / 7 k → 0 / 7 k |
| dart-fixed/buildings | 68 → 68 | 178 k → 178 k | 30 / 52 k → 30 / 52 k | 5 / 31 k → 5 / 31 k | 7 / 36 k → 7 / 36 k | 20 / 49 k → 20 / 49 k | 6 / 10 k → 6 / 10 k |
| dart-fixed/pontoons-fixed | 29 → 29 | 119 k → 119 k | 7 / 28 k → 7 / 28 k | 7 / 28 k → 7 / 28 k | 7 / 28 k → 7 / 28 k | 6 / 28 k → 6 / 28 k | 2 / 6 k → 2 / 6 k |
| dart-fixed/quay-walls | 7 → 7 | 115 k → 115 k | 2 / 28 k → 2 / 28 k | 2 / 27 k → 2 / 27 k | 2 / 27 k → 2 / 27 k | 1 / 27 k → 1 / 27 k | 0 / 6 k → 0 / 6 k |
| dart-fixed/layout67 | 4 → 4 | 103 k → 103 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 0 / 5 k → 0 / 5 k |
| dart-fixed/street-furniture | 4 → 4 | 101 k → 101 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 1 / 24 k → 1 / 24 k | 0 / 5 k → 0 / 5 k |
| dart-fixed/roads | 63 → 63 | 100 k → 100 k | 52 / 82 k → 52 / 82 k | – → – | – → – | – → – | 11 / 17 k → 11 / 17 k |
| dart-fixed/townspeople-far | 1 → 1 | 83 k → 83 k | 1 / 68 k → 1 / 68 k | – → – | – → – | – → – | 0 / 15 k → 0 / 15 k |
| water | 1 → 1 | 68 k → 68 k | 1 / 68 k → 1 / 68 k | – → – | – → – | – → – | – → – |
| dart-fixed/dressing | 10 → 10 | 67 k → 80 k | 3 / 16 k → 3 / 19 k | 2 / 16 k → 2 / 19 k | 2 / 16 k → 2 / 19 k | 2 / 16 k → 2 / 19 k | 1 / 3 k → 1 / 4 k |
| dart-floating/lying-1967 | 62 → 62 | 55 k → 55 k | 24 / 20 k → 24 / 20 k | 8 / 7 k → 8 / 7 k | 8 / 8 k → 8 / 8 k | 14 / 14 k → 14 / 14 k | 8 / 6 k → 8 / 6 k |
| dart-floating/berthed-boats | 35 → 35 | 51 k → 51 k | 29 / 42 k → 29 / 42 k | – → – | – → – | – → – | 6 / 9 k → 6 / 9 k |
| dart-floating/moorings | 1 → 1 | 47 k → 47 k | 1 / 39 k → 1 / 39 k | – → – | – → – | – → – | 0 / 8 k → 0 / 8 k |
| dart-fixed/landmarks67 | 8 → 8 | 45 k → 45 k | 2 / 10 k → 2 / 10 k | 2 / 11 k → 2 / 11 k | 2 / 11 k → 2 / 11 k | 1 / 10 k → 1 / 10 k | 0 / 2 k → 0 / 2 k |
| dart-fixed/parked-buses | 3 → 3 | 39 k → 40 k | 1 / 12 k → 1 / 13 k | 1 / 10 k → 1 / 10 k | 1 / 10 k → 1 / 10 k | 0 / 5 k → 0 / 5 k | 0 / 2 k → 0 / 3 k |
| dart-floating/boatfloat-boats | 2 → 4 | 34 k → 63 k | 1 / 26 k → 3 / 48 k | – → – | – → – | – → – | 0 / 9 k → 1 / 15 k |
| dart-fixed/coast-rocks | 5 → 5 | 30 k → 30 k | – → – | 2 / 9 k → 2 / 9 k | 2 / 12 k → 2 / 12 k | 1 / 10 k → 1 / 10 k | – → – |
| game/player-gull | 5 → 5 | 26 k → 26 k | 1 / 6 k → 1 / 6 k | 1 / 6 k → 1 / 6 k | 1 / 6 k → 1 / 6 k | 1 / 6 k → 1 / 6 k | 0 / 1 k → 0 / 1 k |
| dart-fixed/sandquay67 | 10 → 10 | 23 k → 23 k | 4 / 9 k → 4 / 9 k | – → – | 1 / 2 k → 1 / 2 k | 4 / 10 k → 4 / 10 k | 1 / 3 k → 1 / 3 k |
| dart-fixed/dressing-solid | 4 → 4 | 15 k → 53 k | 1 / 3 k → 1 / 13 k | 1 / 3 k → 1 / 13 k | 1 / 3 k → 1 / 13 k | 1 / 3 k → 1 / 13 k | 0 / 698 → 0 / 3 k |
| dart-fixed/boatfloat | 6 → 6 | 14 k → 14 k | 3 / 5 k → 3 / 5 k | 1 / 4 k → 1 / 4 k | 1 / 4 k → 1 / 4 k | 0 / 2 k → 0 / 2 k | 1 / 923 → 1 / 923 |
| dart-fixed/townspeople-near-1 | 1 → 1 | 14 k → 14 k | 1 / 12 k → 1 / 12 k | – → – | – → – | – → – | 0 / 2 k → 0 / 2 k |
| dart-fixed/townspeople-near-0 | 1 → 1 | 10 k → 10 k | 1 / 8 k → 1 / 8 k | – → – | – → – | – → – | 0 / 2 k → 0 / 2 k |
| dart-fixed/islets | 3 → 3 | 7 k → 7 k | – → – | 1 / 2 k → 1 / 2 k | 1 / 3 k → 1 / 3 k | 1 / 3 k → 1 / 3 k | – → – |
| dart-fixed/townspeople-near-2 | 1 → 1 | 7 k → 7 k | 1 / 6 k → 1 / 6 k | – → – | – → – | – → – | 0 / 978 → 0 / 978 |
| dart-floating/pontoons | 21 → 21 | 5 k → 5 k | 4 / 1 k → 4 / 1 k | 6 / 1 k → 6 / 1 k | 6 / 1 k → 6 / 1 k | 4 / 1 k → 4 / 1 k | 1 / 338 → 1 / 338 |
| dart-fixed/crowd-things | 1 → 1 | 5 k → 5 k | 1 / 4 k → 1 / 4 k | – → – | – → – | – → – | 0 / 763 → 0 / 763 |
| dart-fixed/rdyc-club | 7 → 7 | 5 k → 5 k | – → – | 3 / 2 k → 3 / 2 k | 2 / 1 k → 2 / 1 k | 2 / 1 k → 2 / 1 k | – → – |
| dart-fixed/dartmouth-station | 2 → 2 | 4 k → 4 k | 1 / 1 k → 1 / 1 k | 1 / 1 k → 1 / 1 k | 0 / 875 → 0 / 875 | 0 / 438 → 0 / 438 | 0 / 438 → 0 / 438 |
| dart-floating/ship-buoys | 5 → 5 | 4 k → 4 k | 4 / 3 k → 4 / 3 k | – → – | – → – | – → – | 2 / 1 k → 2 / 1 k |
| dart-fixed/royal-dart | 6 → 6 | 3 k → 3 k | – → – | 3 / 2 k → 3 / 2 k | 2 / 803 → 2 / 803 | 2 / 803 → 2 / 803 | – → – |
| clouds | 1 → 1 | 3 k → 3 k | 1 / 2 k → 1 / 2 k | – → – | – → – | – → – | 0 / 451 → 0 / 451 |

Memory (first view): geometry 238.3 → 243.9 MB in 1604 → 1606 geometries; textures 69 → 69 MB in 68 → 68.
Game JavaScript per frame outside renderer.render (mean, software renderer): 8.0 → 5.0 ms.
