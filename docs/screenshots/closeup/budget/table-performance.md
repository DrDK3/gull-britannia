### performance (bud-before-performance.json → bud2-after-performance.json)

| view | calls | triangles | main calls / tris | shadow calls / tris | programs | submitted / drawn in view |
|---|---|---|---|---|---|---|
| s02_boat_float | 340 → 342 | 3.13 M → 3.14 M | 305 / 2.87 M → 307 / 2.88 M | 35 / 263 k → 35 / 264 k | 55 → 60 | 1169 / 346 → 1171 / 348 |
| s05_town_roofs_oblique | 398 → 400 | 3.33 M → 3.39 M | 351 / 3.04 M → 353 / 3.09 M | 47 / 291 k → 47 / 293 k | 55 → 61 | 1168 / 390 → 1170 / 392 |
| s08_lower_ferry | 664 → 666 | 3.67 M → 3.72 M | 619 / 3.39 M → 621 / 3.44 M | 45 / 283 k → 45 / 284 k | 60 → 66 | 1174 / 654 → 1176 / 656 |
| m1_opening | 546 → 548 | 3.79 M → 3.84 M | 507 / 3.18 M → 509 / 3.23 M | 39 / 604 k → 39 / 606 k | 63 → 70 | 1207 / 544 → 1209 / 546 |
| m6_opening | 495 → 497 | 3.66 M → 3.69 M | 443 / 3.09 M → 445 / 3.11 M | 52 / 576 k → 52 / 578 k | 67 → 74 | 1218 / 483 → 1220 / 485 |

Per group, mean over the 5 views above (calls / triangles, by pass):

| group | calls | triangles | main | shadow |
|---|---|---|---|---|
| dart-fixed/woodland | 89 → 89 | 1.44 M → 1.45 M | 86 / 1.34 M → 86 / 1.35 M | 3 / 97 k → 3 / 97 k |
| dart-fixed/terrain | 80 → 80 | 642 k → 642 k | 80 / 642 k → 80 / 642 k | – → – |
| dart-fixed/roofscape | 17 → 17 | 256 k → 256 k | 14 / 194 k → 14 / 194 k | 3 / 62 k → 3 / 62 k |
| dart-floating/traffic | 49 → 49 | 180 k → 183 k | 37 / 150 k → 37 / 152 k | 12 / 30 k → 12 / 31 k |
| dart-fixed/terrain-town | 37 → 37 | 142 k → 142 k | 34 / 113 k → 34 / 113 k | 3 / 29 k → 3 / 29 k |
| game/mission | 10 → 10 | 87 k → 87 k | 9 / 47 k → 9 / 47 k | 1 / 40 k → 1 / 40 k |
| dart-fixed/landmark-details | 5 → 5 | 71 k → 71 k | 4 / 52 k → 4 / 52 k | 1 / 19 k → 1 / 19 k |
| dart-fixed/buildings | 31 → 31 | 71 k → 71 k | 30 / 52 k → 30 / 52 k | 2 / 19 k → 2 / 19 k |
| water | 1 → 1 | 68 k → 68 k | 1 / 68 k → 1 / 68 k | – → – |
| dart-fixed/roads | 52 → 52 | 64 k → 64 k | 52 / 64 k → 52 / 64 k | – → – |
| dart-fixed/railway | 19 → 19 | 57 k → 57 k | 19 / 57 k → 19 / 57 k | – → – |
| dart-fixed/pontoons-fixed | 13 → 13 | 57 k → 57 k | 7 / 28 k → 7 / 28 k | 6 / 28 k → 6 / 28 k |
| dart-fixed/quay-walls | 3 → 3 | 54 k → 54 k | 2 / 28 k → 2 / 28 k | 1 / 27 k → 1 / 27 k |
| dart-fixed/townspeople-far | 1 → 1 | 53 k → 53 k | 1 / 53 k → 1 / 53 k | – → – |
| dart-floating/moorings | 1 → 1 | 39 k → 39 k | 1 / 39 k → 1 / 39 k | – → – |
| dart-fixed/layout67 | 2 → 2 | 35 k → 35 k | 1 / 17 k → 1 / 17 k | 1 / 17 k → 1 / 17 k |
| dart-fixed/cars | 1 → 1 | 33 k → 35 k | 1 / 33 k → 1 / 35 k | – → – |
| dart-fixed/dressing | 5 → 5 | 28 k → 28 k | 3 / 14 k → 3 / 14 k | 2 / 14 k → 2 / 14 k |
| dart-floating/boatfloat-boats | 1 → 3 | 26 k → 48 k | 1 / 26 k → 3 / 48 k | – → – |
| dart-fixed/landmarks67 | 3 → 3 | 20 k → 20 k | 2 / 10 k → 2 / 10 k | 1 / 9 k → 1 / 9 k |
| dart-floating/lying-1967 | 24 → 24 | 20 k → 20 k | 24 / 20 k → 24 / 20 k | 0 / 0 → 0 / 0 |
| game/player-gull | 2 → 2 | 13 k → 13 k | 1 / 6 k → 1 / 6 k | 1 / 6 k → 1 / 6 k |
| dart-fixed/sandquay67 | 4 → 4 | 8 k → 8 k | 4 / 8 k → 4 / 8 k | – → – |
| dart-fixed/street-furniture | 1 → 1 | 7 k → 7 k | 1 / 7 k → 1 / 7 k | – → – |
| dart-fixed/townspeople-near-1 | 1 → 1 | 7 k → 7 k | 1 / 7 k → 1 / 7 k | – → – |
| dart-floating/berthed-boats | 2 → 2 | 6 k → 6 k | 2 / 6 k → 2 / 6 k | – → – |
| dart-fixed/boatfloat | 4 → 4 | 5 k → 5 k | 3 / 5 k → 3 / 5 k | 0 / 883 → 0 / 883 |
| dart-fixed/dressing-solid | 2 → 2 | 4 k → 4 k | 1 / 2 k → 1 / 2 k | 1 / 2 k → 1 / 2 k |
| dart-fixed/parked-buses | 1 → 1 | 4 k → 4 k | 1 / 4 k → 1 / 4 k | – → – |
| dart-fixed/crowd-things | 1 → 1 | 4 k → 4 k | 1 / 4 k → 1 / 4 k | – → – |
| dart-fixed/townspeople-near-0 | 1 → 1 | 4 k → 4 k | 1 / 4 k → 1 / 4 k | – → – |
| dart-fixed/townspeople-near-2 | 1 → 1 | 4 k → 4 k | 1 / 4 k → 1 / 4 k | – → – |
| dart-floating/ship-buoys | 4 → 4 | 3 k → 3 k | 4 / 3 k → 4 / 3 k | – → – |
| clouds | 1 → 1 | 2 k → 2 k | 1 / 2 k → 1 / 2 k | – → – |
| dart-floating/pontoons | 8 → 8 | 2 k → 2 k | 4 / 1 k → 4 / 1 k | 4 / 1 k → 4 / 1 k |
| dart-fixed/islets | 1 → 1 | 2 k → 2 k | – → – | 1 / 2 k → 1 / 2 k |
| dart-fixed/dartmouth-station | 1 → 1 | 1 k → 1 k | 1 / 1 k → 1 / 1 k | – → – |
| dart-fixed/benches | 1 → 1 | 912 → 4 k | 1 / 912 → 1 / 4 k | – → – |
| dart-fixed/townspeople-near-4 | 0 → 0 | 242 → 242 | 0 / 242 → 0 / 242 | – → – |
| dart-fixed/ground67-rails | 0 → 0 | 168 → 168 | 0 / 168 → 0 / 168 | – → – |

Memory (first view): geometry 210.8 → 219.7 MB in 1528 → 1530 geometries; textures 62.8 → 62.8 MB in 66 → 66.
Game JavaScript per frame outside renderer.render (mean, software renderer): 7.7 → 5.0 ms.
