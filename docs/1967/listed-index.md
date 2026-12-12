# The listed buildings of Dartmouth and Kingswear, matched to the game's buildings

Made by `tools/listed/` on 12 December 2026 for the owner's request of that day ("All landmark old buildings in Dartmouth and
Kingswear need to be more accurate"). It is an index, not a copy: each row is a list entry's number, grade and name, where its
grid reference falls in the game's frame (metres east and north of the Royal Dart Yacht Club), the building of the game's data
it falls in or nearest to (its number `k`, how far outside its outline the point is, its base, eaves and top in m above datum)
and what the game draws there today: a landmark's id (`src/render/landmarks.ts` and `src/render/landmarks67/`), or nothing,
which means the town's own house generator by its rules. Read an entry at
`https://britishlistedbuildings.co.uk/10<number>` (the page's address ends with the name; the parish lists link each one) or at
`https://historicengland.org.uk/listing/the-list/list-entry/<number>`. No text, plan or picture of an entry is copied here.

**Where a grid reference falls.** National Grid north is 1.21 degrees west of true north at Dartmouth, so a plain shift of the
eastings and northings (as `docs/1967/oldtown.md` used, fitted on the Cherub) is 6 m out by Bayard's Cove. Here:
dE = E - 287876.95, dN = N - 51370.63; e = 0.999964 dE - 0.021172 dN - 281.84 - 5.7; n = 0.021172 dE + 0.999964 dN + 393.43 - 0.7.
The turn and scale are fitted on all 294 entries' own latitudes and longitudes; the last shift (5.7 m west, 0.7 m south) is the
mean of ten named footprints (the Cherub, St Saviour's, the Royal Castle, the Royal Dart, St Thomas's, St Clement's, St Petrox,
the Dartmouth Arms, Kingswear Castle, the Seven Stars), which scatter 3 to 6 m about it: a reference is a point somewhere in a
building, not its middle. So a row's building is a first guess to be checked against the entry's own words (its street, its
neighbours, its frontage), above all in a terrace.

**Counts.** 294 entries in the two parishes; 54 fall on a building drawn as a landmark, 206 on a building drawn by rule, 34 on
no building within 3 m (lamp posts, conduits, walls, kiosks, quays, and houses beyond the map).

## Bayard's Cove, Lower Street and the lower ferry

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1297099 | II | The Old Manse | -354, 169 | 2990 | 0.0 | 4.3, 8.1, 12.6 | 4.5 × 13.2 | by rule |
| 1297075 | II | The Old Chapel | -395, 135 | 3418 | 0.6 | 17.1, 21, 23.5 | 10.6 × 16 | by rule |
| 1297097 | II | 20, Newcomen Road | -375, 124 | 3392 | 0.8 | 9.7, 14.9, 19.4 | 20.7 × 9.3 | by rule |
| 1297081 | II | K6 Telephone Kiosk | -285, 123 | 3255 | 3.5 | 0.1, 5.1, 8.4 | 8.6 × 10 | - |
| 1197583 | II | Nos 1 and 2 Sunderland Terrace | -311, 116 | 3287 | 0.0 | 0.9, 5.9, 9 | 22 × 11.1 | by rule |
| 1292222 | II | 3 Houses Adjoining No 2 Hope Cottage No 3 Sunderland Terrace | -301, 116 | 3287 | 0.0 | 0.9, 5.9, 9 | 22 × 11.1 | by rule |
| 1209842 | II | Church of St John the Baptist | -373, 115 | 3389 "St John the Baptist" | 0.0 | 9.8, 18.7, 23.2 | 18.4 × 13.8 | `st-john-baptist` |
| 1197584 | II | No 4 Sunderland Terrace Tippers Quay | -286, 114 | 3255 | 0.0 | 0.1, 5.1, 8.4 | 8.6 × 10 | by rule |
| 1209857 | II | 21, Newcomen Road | -372, 107 | 3389 "St John the Baptist" | 0.0 | 9.8, 18.7, 23.2 | 18.4 × 13.8 | `st-john-baptist` |
| 1208930 | II | 3 and 5, Ferry Slip | -314, 100 | 3290 | 0.0 | 2.1, 7, 9.7 | 5.2 × 8.2 | by rule |
| 1197502 | II | No 22 Including Conduit | -370, 99 | 3390 | 0.0 | 11, 17.2, 18.9 | 8.1 × 6.3 | by rule |
| 1209678 | II | 21 and 22, Lower Street | -321, 99 | 3302 "Dart Optical" | 0.8 | 2.5, 6.7, 9.5 | 6.2 × 8.3 | by rule |
| 1209713 | II | Agincourt House | -343, 98 | 3341 "Bayards Cove Inn" | 0.0 | 3.3, 8.2, 12.7 | 18 × 10.2 | `agincourt-house` |
| 1197523 | II | The Running Tide | -307, 98 | 3289 | 0.0 | 1.2, 6.4, 9.2 | 5.3 × 8.2 | by rule |
| 1209867 | II | 26, Newcomen Road | -367, 95 | 3390 | 0.0 | 11, 17.2, 18.9 | 8.1 × 6.3 | by rule |
| 1292522 | II | 25 and 25A, Lower Street | -308, 94 | 3288 | 0.0 | -0.5, 3.5, 8 | 14.3 × 9 | by rule |
| 1197495 | II | Dartmouth Arms Public House | -335, 93 | 3341 "Bayards Cove Inn" | 0.0 | 3.3, 8.2, 12.7 | 18 × 10.2 | `agincourt-house` |
| 1297073 | II | 23 and 24, Lower Street | -320, 93 | 3302 "Dart Optical" | 0.2 | 2.5, 6.7, 9.5 | 6.2 × 8.3 | by rule |
| 1197503 | II | Harbour View | -365, 90 | 3384 | 0.0 | 10.3, 17.8, 21.6 | 11.5 × 7.9 | by rule |
| 1197534 | II | Lamp Post Approximately 0.4 Metres to East of the Newcomen Road Embankment | -346, 78 | 3338 "Dartmouth Arms" | 7.8 | 3.3, 7.6, 12.1 | 16.1 × 8.9 | - |
| 1293334 | II | Lamp Post Approximately 6 Metres to East of No 1 | -322, 78 | 3301 "Compass Books" | 7.5 | 2.1, 6.7, 9.4 | 6.2 × 8.3 | - |
| 1197570 | II | Conduit Approximately 2.5 Metres to East of No 1 | -327, 77 | 3336 | 6.5 | 4.1, 10.3, 12.6 | 8.1 × 7.9 | - |
| 1208052 | II | 1, Bayards Cove | -336, 71 | 3336 | 0.4 | 4.1, 10.3, 12.6 | 8.1 × 7.9 | by rule |
| 1297051 | II | Sabine House | -330, 65 | 3308 | 0.0 | 2.9, 11.1, 14.5 | 9.4 × 9.2 | by rule |
| 1209915 | II | 32, Newcomen Road | -361, 62 | 3366 | 0.0 | 11.7, 19.7, 23.4 | 12.6 × 10.5 | by rule |
| 1208079 | II | Custom House | -327, 59 | 3306 | 0.0 | 3, 12.4, 15.1 | 9.1 × 7.7 | `custom-house` |
| 1209931 | II | Front Boundary Walls to the Church of St Barnabas | -350, 55 | 3366 | 3.6 | 11.7, 19.7, 23.4 | 12.6 × 10.5 | - |
| 1197533 | II | Quay Walls | -309, 54 | 3304 | 8.3 | 3.4, 13, 15.8 | 11.7 × 14.4 | `old-custom-house` |
| 1197571 | II | The Old Custom House | -323, 50 | 3304 | 0.0 | 3.4, 13, 15.8 | 11.7 × 14.4 | `old-custom-house` |
| 1297098 | II | Church of St Barnabas | -370, 45 | 3396 "St. Barnabus" | 0.0 | 16.2, -, 31.6 | 31 × 25.2 | `st-barnabas` |
| 1197504 | II | Nos 35 and 36 Including Gateway Adjoining to North | -348, 42 | 3355 | 0.0 | 13.1, 18.2, 22.7 | 14.2 × 10.3 | by rule |
| 1293310 | II | Morocco House | -321, 42 | 3298 | 0.0 | 3.7, 16, 19.3 | 11 × 9.2 | by rule |
| 1293287 | II | Lamp Post Approximately 2.5 Metres to East of No 7 | -304, 37 | 3292 | 6.6 | 3, 13.8, 17.2 | 15.7 × 13.4 | - |
| 1197572 | II | 6, Bayards Cove | -319, 36 | 3300 | 0.0 | 3.6, 15.8, 19.1 | 11.2 × 9.8 | by rule |
| 1292387 | II | 37, Newcomen Road | -345, 31 | 3346 | 0.0 | 13.6, 20, 24.1 | 13.8 × 13.4 | by rule |
| 1208113 | II | Port View House | -319, 25 | 3292 | 0.0 | 3, 13.8, 17.2 | 15.7 × 13.4 | by rule |
| 1297052 | II | Holset House Including Barometer Fixed to North Wall | -307, 21 | 3280 | 0.0 | 2.4, 11.2, 14.7 | 11.4 × 9.8 | by rule |
| 1208147 | II | The Cobbles | -308, 15 | 3280 | 0.0 | 2.4, 11.2, 14.7 | 11.4 × 9.8 | by rule |
| 1197573 | II | 11, Bayards Cove | -306, 4 | 3265 | 2.9 | 2.7, 9.1, 12.1 | 10.2 × 8.9 | by rule |
| 1293299 | II | Lamp Post Approximately 2.5 Metres to East of No 11 | -291, 4 | 3265 | 3.2 | 2.7, 9.1, 12.1 | 10.2 × 8.9 | - |
| 1297053 | II | 12, Bayards Cove | -303, -3 | 3266 | 1.1 | 2.7, 12.6, 14.6 | 13.4 × 8.6 | by rule |
| 1208168 | I | Bearscove Castle | -291, -13 | 5315 "Bayard's Cove Fort" | 0.0 | -1.2, -, 8 | 13 × 13 | `bayards-fort` |
| 1197578 | II | Fairholme, Including Water Conduit | -330, -27 | 3313 | 0.0 | 16.3, 20.9, 24.4 | 10.9 × 9.4 | by rule |
| 1197579 | II | Manor House | -330, -96 | 3318 | 2.1 | 19.5, 30.7, 34.1 | 9.2 × 12.9 | by rule |
| 1217885 | II | Whiteknights | -326, -122 | 3324 | 1.9 | 20.1, 28.8, 31.9 | 11.7 × 12.4 | by rule |
| 1197580 | II | 17, Southtown | -325, -129 | 3323 | 0.0 | 20.2, 28.2, 30.4 | 17 × 9.4 | by rule |
| 1292229 | II | Conduit in North Wall of No 19, St Petrox (No 19 Not Included) Conduit in North Wall of St Petrox, No 19 Southtown | -314, -152 | 3295 | 3.5 | 23, 29.1, 32.2 | 10.3 × 7.5 | - |
| 1197581 | II | 20 and 21, Southtown | -314, -171 | 3273 | 0.6 | 22.5, 28.4, 31.2 | 9.6 × 8.9 | by rule |
| 1292235 | II | No 22 and Attached Front Wall and Gateway Adjoining to North | -312, -186 | 3276 | 0.9 | 22.5, 28.6, 32 | 17.3 × 15.4 | by rule |
| 1197582 | II | 23, Southtown | -306, -203 | 3268 | 5.6 | 23, 29, 31.7 | 10.8 × 11.9 | - |
| 1292240 | II | 24, Southtown | -293, -230 | 3246 | 0.0 | 26.9, 35.3, 37.9 | 15.5 × 10.5 | by rule |
| 1292204 | II | 25, Southtown | -289, -243 | 3247 | 2.6 | 26.9, 33.1, 35.9 | 12.4 × 15.3 | by rule |
| 1197568 | II | Conduit Adjoining North Side of No 148 (No 148 Not Included) | -290, -300 | 3249 | 11.3 | 44.8, 53.7, 57 | 16.3 × 14 | - |
| 1217976 | II | Summerhouse Approximately 75 Metres to South West of Stokecliff | -163, -418 | 3194 | 10.3 | 33.4, 39.5, 41.7 | 9.7 × 11.5 | - |
| 1218363 | II | Woodlands | -162, -784 | 3198 | 5.3 | 35, 41.1, 44.3 | 9.7 × 13 | - |
| 1197638 | II | Rock Cottage | -146, -851 | 3197 | 1.9 | 36, 41.1, 45.2 | 13.9 × 20.6 | by rule |

## Higher Street, Smith Street, Fairfax Place and the south of the Quay

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1208829 | II | Fairfax House | -362, 298 | 2985 "Fulfords" | 0.0 | 2.9, 5.7, 10.2 | 12.3 × 11.1 | by rule |
| 1292572 | II | The Shambles | -370, 297 | 2967 "Smith Street Delicatessen" | 0.0 | 4, 9.5, 12.9 | 7.6 × 10.3 | by rule |
| 1209616 | II* | 5, Higher Street | -368, 290 | 2963 "Inspire Beauty" | 0.0 | 4, 7.6, 12.1 | 16.5 × 10.6 | `tudor-house` |
| 1297105 | II | 7, Fairfax Place | -363, 288 | 2963 "Inspire Beauty" | 0.0 | 4, 7.6, 12.1 | 16.5 × 10.6 | `tudor-house` |
| 1208855 | II | 9, Fairfax Place | -367, 282 | 2963 "Inspire Beauty" | 0.4 | 4, 7.6, 12.1 | 16.5 × 10.6 | `tudor-house` |
| 1197530 | II | 7 and 9, Higher Street | -372, 281 | 2961 "Compass Art Supplies" | 0.0 | 5.1, 9.1, 12.7 | 10.7 × 5.3 | by rule |
| 1292539 | II | Cherub Cottage | -396, 278 | 2908 | 0.9 | 8.3, 13.9, 16.1 | 8.9 × 6.9 | by rule |
| 1197576 | II | The Old Post Office | -305, 277 | 3117 "RNLI" | 0.0 | 2.4, 8.7, 13.2 | 12.8 × 13.2 | `old-post-office` |
| 1208871 | II | 2, HORNHILL (See details for further address information) | -362, 276 | 2984 "Port of Call" | 0.0 | 2.9, 6.9, 10.3 | 10.2 × 6.3 | by rule |
| 1208881 | II | 16 and 17, Fairfax Place | -339, 274 | 3056 "The Leather Shop" | 0.0 | 2.6, 5.7, 9.4 | 10.6 × 5.4 | by rule |
| 1297072 | II | Cairn House | -392, 269 | 2910 | 1.9 | 8, 14, 15.4 | 7.3 × 5.8 | by rule |
| 1209644 | II* | The Cherub | -375, 269 | 2952 | 1.0 | 5.9, 11, 13.3 | 7 × 5.9 | by rule |
| 1197522 | II | 11 AND 12, FAIRFAX PLACE (See details for further address information) | -372, 268 | 2954 "The Cherub" | 0.9 | 6, 11, 13.5 | 7.4 × 7.1 | `cherub` |
| 1297071 | II | 12, Higher Street | -391, 263 | 2910 | 0.0 | 8, 14, 15.4 | 7.3 × 5.8 | by rule |
| 1197531 | II | 15, Higher Street | -378, 260 | 2953 "Cherub's Nest" | 0.0 | 6.5, 11.7, 13.8 | 5.7 × 8.3 | by rule |
| 1197496 | II* | The Mansion House | -338, 249 | 3053 | 0.0 | 2.5, 8.8, 12.4 | 12.6 × 8.9 | `mansion-house` |
| 1297093 | II | 1, Mansion House Street | -344, 239 | 3033 | 0.2 | 2.6, 6.4, 9.5 | 8.4 × 6.3 | by rule |
| 1209670 | II | 1, Lower Street | -351, 238 | 3033 | 0.9 | 2.6, 6.4, 9.5 | 8.4 × 6.3 | by rule |
| 1197532 | II | Gateway to Speedwell House, Adjoining Number 6 (No 6 Not Included) | -348, 204 | 3038 | 0.1 | 2.4, 13.8, 16.3 | 6.5 × 10.6 | by rule |

## The Quay, Duke Street, the Butterwalk and the Embankment

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1297107 | II | Flavel Memorial Chapel | -389, 457 | 2932 "Flavel Church" | 0.0 | 2.1, -, 8.6 | 26.8 × 20.7 | `flavel-chapel` |
| 1197506 | II | Bandstand | -309, 455 | 3111 | 0.0 | 2.8, -, 9.6 | 8.7 × 8.7 | `bandstand` |
| 1449537 | II | Dartmouth War Memorial Cross | -342, 454 | 2979 "Newcomen Engine" | 23.3 | 2.4, 6.8, 9.4 | 7.6 × 5.7 | `newcomen-engine` |
| 1197516 | I | The Butterwalk | -377, 431 | 2945 | 0.0 | 2, 8.4, 12.9 | 11 × 17.3 | `butterwalk-4` |
| 1197517 | I | The Butterwalk | -382, 428 | 2931 | 1.2 | 2, 11.4, 15.9 | 10.3 × 15.2 | `butterwalk-2` |
| 1197518 | I | The Butterwalk | -390, 427 | 2931 | 0.0 | 2, 11.4, 15.9 | 10.3 × 15.2 | `butterwalk-2` |
| 1197519 | I | The Butterwalk | -396, 426 | 2914 "Flamingo" | 0.0 | 2.1, 11.4, 15.9 | 10.1 × 15.1 | `butterwalk-1` |
| 1297058 | II | Two Adjacent Telephone Kiosks Approximately 2 Metres to North of the Boat Float | -341, 422 | 2975 "Trespass" | 20.0 | 2, 6.7, 9.9 | 14.3 × 21.2 | - |
| 1218121 | II | The Boat Float | -292, 413 | 3110 | 18.7 | 0.8, 7.2, 8.5 | 5.2 × 7.4 | - |
| 1292142 | II* | 13, the Quay | -372, 411 | 2943 "Warrens Bakery" | 0.0 | 2.2, 6, 10.5 | 13.9 × 8.4 | by rule |
| 1197514 | II | 1, Duke Street | -378, 410 | 2943 "Warrens Bakery" | 0.0 | 2.2, 6, 10.5 | 13.9 × 8.4 | by rule |
| 1197515 | II | 3, Duke Street | -384, 409 | 2944 "Fat Face" | 0.0 | 2.1, 5.5, 9 | 21.4 × 15.6 | by rule |
| 1197587 | II* | 12, the Quay | -375, 403 | 2944 "Fat Face" | 0.0 | 2.1, 5.5, 9 | 21.4 × 15.6 | by rule |
| 1218065 | II* | Royal Castle Hotel | -372, 392 | 2948 "Royal Castle Hotel" | 0.0 | 2.3, -, 9.4 | 28.5 × 22 | `royal-castle-hotel` |
| 1218145 | II | Lamp Post Approximately 1 Metre to West of the Boat Float Steps | -348, 392 | 2948 "Royal Castle Hotel" | 13.3 | 2.3, -, 9.4 | 28.5 × 22 | `royal-castle-hotel` |
| 1297057 | II | 10, the Quay | -369, 384 | 2948 "Royal Castle Hotel" | 0.0 | 2.3, -, 9.4 | 28.5 × 22 | `royal-castle-hotel` |
| 1218051 | II | 9, the Quay | -368, 378 | 2974 "Henri Lloyd" | 0.0 | 2.7, 9.7, 14.2 | 14.8 × 9.5 | by rule |
| 1197586 | II | 8, the Quay | -367, 373 | 2974 "Henri Lloyd" | 0.0 | 2.7, 9.7, 14.2 | 14.8 × 9.5 | by rule |
| 1293156 | II | Walls Around Churchyard of the Church of St Saviour | -401, 372 | 2857 "The Palladium Arcade" | 1.4 | 2.5, -, 11.3 | 23.5 × 26.8 | by rule |
| 1297055 | II | Former Dartmouth Station | -280, 372 | 3185 | 0.3 | 1.7, 8.4, 10.9 | 8.3 × 19.8 | `dartmouth-station` |
| 1197588 | II | Lamp Post Approximately 1 Metre to South of the Boat Float | -313, 363 | 3112 | 11.5 | 2.6, 12, 16.5 | 17.8 × 8 | `york-house` |
| 1293197 | I | Church of St Saviour | -400, 349 | 2913 "St Saviour's" | 0.0 | 6.3, -, 14.3 | 40.8 × 26.1 | `st-saviours` |
| 1197585 | II | 1, the Quay | -311, 349 | 3112 | 0.0 | 2.6, 12, 16.5 | 17.8 × 8 | `york-house` |
| 1197512 | II | York House | -304, 349 | 3112 | 0.0 | 2.6, 12, 16.5 | 17.8 × 8 | `york-house` |
| 1292174 | II | 5, the Quay | -363, 348 | 2981 | 0.0 | 2.8, 9.9, 14.4 | 15.1 × 13.6 | by rule |
| 1292198 | II | 2 The Quay | -323, 348 | 3084 "White Stuff" | 0.0 | 2.5, 6.7, 9.4 | 16 × 9.8 | by rule |
| 1297056 | II* | 4, the Quay | -342, 344 | 3057 "Dartmouth Trading Co" | 0.0 | 2.4, 5.8, 9.2 | 9.4 × 8.3 | by rule |
| 1297077 | II | Cross Shaft Approximately 300MM East of Vestry of the Church of St Saviour | -379, 343 | 2913 "St Saviour's" | 0.0 | 6.3, -, 14.3 | 40.8 × 26.1 | `st-saviours` |
| 1197574 | II | 2, South Embankment | -305, 341 | 3113 "The Angel" | 0.0 | 2.5, 8.9, 13.4 | 16.5 × 8.8 | `south-embankment-yellow` |
| 1208895 | II | Cranfords Restaurant | -338, 337 | 3059 "Kendricks" | 0.0 | 2.4, 11.8, 16.2 | 12.9 × 7.7 | by rule |
| 1297106 | II | 28, Fairfax Place | -338, 332 | 3060 "The Cornish Bakery" | 0.0 | 2.4, 4.8, 9.2 | 17.2 × 7.5 | by rule |
| 1297104 | II | 1, Fairfax Place | -363, 330 | 2973 "Dart Cafe" | 0.0 | 3.7, 10.2, 12.9 | 13.9 × 7.4 | by rule |
| 1293190 | II | 7, Church Close | -377, 328 | 2947 | 0.0 | 5.5, 9.2, 12.6 | 5.4 × 9.8 | by rule |
| 1197511 | II | 14, Smith Street | -416, 327 | 2849 | 0.0 | 8.8, 13.2, 16.9 | 7.5 × 10.7 | by rule |
| 1197544 | II | Rose Cottage | -383, 327 | 2927 | 0.0 | 6.2, 10.3, 13.3 | 5.8 × 8.4 | by rule |
| 1297054 | II | 4, South Embankment | -305, 326 | 3115 "The Seahorse" | 0.0 | 2.6, 5.3, 9.5 | 12.1 × 6.4 | `south-embankment-pink-2` |
| 1293160 | II | Seven Stars Public House | -389, 323 | 2929 "Seven Stars" | 0.0 | 6.8, 11, 15.5 | 8.8 × 17.6 | `seven-stars` |
| 1197520 | II | 2, Fairfax Place | -362, 323 | 2976 "Woodroast" | 2.0 | 3.7, 6.7, 11.2 | 10.8 × 13.7 | by rule |
| 1197575 | II | Raleigh Court Raleigh Court and the Raleigh Public House the Raleigh Public House | -305, 318 | 3114 "The Raleigh Court" | 0.0 | 2.5, 9.2, 13.4 | 12.2 × 6.4 | `south-embankment-pink-3` |
| 1197510 | II | 6, Smith Street | -384, 317 | 2926 "The Singing Kettle" | 0.0 | 5.9, 9.8, 13.2 | 7.4 × 10.6 | by rule |
| 1292318 | II | 9, Smith Street | -418, 314 | 2852 | 0.0 | 10.5, 14.4, 18.9 | 9 × 15.4 | by rule |
| 1197521 | II | 3, Fairfax Place | -362, 314 | 2976 "Woodroast" | 0.0 | 3.7, 6.7, 11.2 | 10.8 × 13.7 | by rule |
| 1292314 | II | 7, Smith Street | -409, 312 | 2906 "Inspire Hairdressing" | 0.0 | 9.1, 12.4, 16.9 | 9.1 × 14 | by rule |
| 1292331 | II | Lamp Post Approximately 1.25 Metres to South of No 4 | -376, 310 | 2951 | 0.0 | 4.9, 9.8, 12.2 | 7.8 × 7.4 | by rule |

## Foss Street, Market Street, Anzac Street and the old town west of the church

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1209015 | II | 17, Foss Street | -470, 469 | 2699 "Heavenly Feet" | 0.0 | 2.4, 6.6, 9.3 | 8.3 × 6.1 | by rule |
| 1297096 | II | 7, Market Street | -480, 464 | 2672 | 0.0 | 2.3, 6.6, 9.2 | 9.3 × 8.8 | by rule |
| 1197527 | II | 15, Foss Street | -469, 461 | 2734 "Weird Fish" | 0.9 | 2.3, 6.3, 9.1 | 9.2 × 7.4 | by rule |
| 1292484 | II | 6, Market Street | -480, 457 | 2671 | 0.0 | 2.2, 6.5, 9.1 | 10.7 × 12.4 | by rule |
| 1209003 | II | 13, Foss Street | -464, 455 | 2728 "Starburst Boutique" | 0.0 | 2.2, 6.2, 9 | 9.3 × 7.5 | by rule |
| 1297109 | II | 11, Foss Street | -461, 450 | 2726 "Simon Drew" | 0.0 | 2.2, 6.2, 9 | 9.2 × 7.5 | by rule |
| 1208994 | II | 10, Foss Street | -441, 449 | 2799 "House of Hawkins" | 2.6 | 2.2, 6.7, 9 | 14.8 × 10.4 | by rule |
| 1197500 | II | Old Country House Inn | -476, 442 | 2694 "The Dolphin Inn" | 0.0 | 2.1, 5.3, 9 | 14.1 × 11.3 | by rule |
| 1197526 | II | 8, Foss Street | -443, 438 | 2800 "No. 8 Brasserie" | 0.0 | 2.2, 6.6, 9 | 8.8 × 8.7 | by rule |
| 1197499 | II | 4, Market Street | -468, 434 | 2701 "Amber Honey" | 1.0 | 2.1, 7.1, 8.9 | 6.8 × 6.6 | by rule |
| 1355046 | II | 6, Foss Street | -438, 433 | 2800 "No. 8 Brasserie" | 0.0 | 2.2, 6.6, 9 | 8.8 × 8.7 | by rule |
| 1297095 | II | 3, Market Street | -466, 428 | 2698 "Richard Blake" | 0.0 | 1.9, 5.1, 8.8 | 12.8 × 11.4 | by rule |
| 1297076 | II | 6, Charles Street | -540, 425 | 2545 | 0.1 | 1.4, 5.3, 8.3 | 10.2 × 10.9 | by rule |
| 1025282 | II | 5, Foss Street | -453, 425 | 2756 "Triton Galleries" | 0.0 | 2.1, 5.5, 9 | 11.5 × 9.8 | by rule |
| 1208304 | II | 5, Charles Street | -539, 419 | 2563 | 1.3 | 1.2, 4.9, 8.1 | 11.3 × 10.7 | by rule |
| 1297108 | II | 3, Foss Street | -451, 419 | 2751 | 0.6 | 2.1, 6.6, 9 | 8.5 × 8.3 | by rule |
| 1297094 | II | The Pannier Market Buildings | -512, 417 | 2640 | 0.0 | 0.9, -, 6 | 46.1 × 42.5 | `pannier-market` |
| 1208977 | II | 1, Foss Street | -450, 413 | 2750 | 0.0 | 2.1, 5.2, 9 | 11.9 × 8.7 | by rule |
| 1197543 | II | 3 and 4, Charles Street | -534, 408 | 2585 | 0.0 | 1, 5, 7.8 | 14.3 × 12.6 | by rule |
| 1197497 | II | The Market Court | -498, 408 | 2641 | 0.0 | 0.9, 5.1, 7.9 | 15 × 12 | `market-court-house` |
| 1218164 | II | The Little Clock House | -446, 408 | 2752 "Roly's Fudge Pantry" | 0.0 | 2.1, 5.2, 9 | 11.9 × 8.8 | by rule |
| 1197498 | II | The Market House Inn | -459, 403 | 2719 "Market House Inn" | 0.0 | 1.9, 7.1, 10.3 | 12.9 × 15.4 | by rule |
| 1293211 | II | 1 and 2, Charles Street | -531, 398 | 2589 | 0.0 | 0.9, 3.3, 7.8 | 13.4 × 10.9 | by rule |
| 1208308 | II | Horse Trough Approximately 2 Metres to West of Pannier Market, Market Square | -513, 397 | 2640 | 2.5 | 0.9, -, 6 | 46.1 × 42.5 | `pannier-market` |
| 1279474 | II | No 1 Including Part of the Henley Collection Museum | -431, 393 | 2822 "A Little Gift" | 0.0 | 2.3, 5.3, 9.1 | 9.7 × 9.1 | by rule |
| 1297059 | II | 1 and 3, Victoria Road | -445, 392 | 2804 "Saveurs" | 0.0 | 2.3, 4.8, 9.3 | 11 × 15 | by rule |
| 1197569 | II | The Henley Collection Museum | -428, 389 | 2821 | 0.0 | 2.3, 6.5, 9.2 | 8.9 × 7.5 | by rule |
| 1197589 | II | Conservative Club | -527, 386 | 2598 "Conservative Club" | 0.0 | 0.9, 3.3, 7.8 | 16.9 × 18.6 | by rule |
| 1208039 | II | 5, Anzac Street | -427, 386 | 2838 "Dartmouth Flooring Company" | 0.0 | 2.4, 7.1, 9.3 | 6.9 × 4.3 | by rule |
| 1207986 | II | 2, Anzac Street | -441, 383 | 2804 "Saveurs" | 0.0 | 2.3, 4.8, 9.3 | 11 × 15 | by rule |
| 1297050 | II | 7 and 9, Anzac Street | -424, 379 | 2839 "Artmill Gallery 2" | 0.0 | 2.7, 6.6, 9.7 | 9.6 × 7.1 | by rule |
| 1218200 | II | 15, Victoria Road | -486, 376 | 2633 | 0.0 | 1.1, 4.6, 7.9 | 9.7 × 11.2 | by rule |
| 1218186 | II | 12, Victoria Road | -557, 373 | 2539 | 0.0 | 1, 4.7, 7.8 | 14.1 × 14.1 | by rule |
| 1197590 | II | 17, Victoria Road | -488, 366 | 2638 | 0.0 | 1.1, 4.2, 8 | 10.2 × 9.5 | by rule |
| 1297060 | II | 25 and 27, Victoria Road | -518, 359 | 2590 "Browns" | 0.0 | 1, 4, 7.8 | 19.1 × 15.5 | by rule |
| 1218211 | II | The Windjammer Public House | -508, 359 | 2608 "The Windjammer" | 0.0 | 1, 3.4, 7.9 | 14.4 × 17.7 | by rule |
| 1292086 | II | 35, Victoria Road | -555, 342 | 2546 | 0.0 | 1.1, 3.5, 8 | 14 × 13.9 | by rule |
| 1197551 | II | Collaford House | -442, 338 | 2794 | 0.0 | 6.9, 11.4, 15.3 | 12.1 × 8.2 | by rule |
| 1197545 | II | Town Cottage | -429, 335 | 2837 | 2.0 | 8.2, 13.2, 15.6 | 7 × 3.7 | by rule |
| 1197546 | II | Water Conduit Adjoining Rear Wall of No 16 Smith Street | -421, 334 | 2837 | 0.0 | 8.2, 13.2, 15.6 | 7 × 3.7 | by rule |
| 1208590 | II | Charity House | -443, 332 | 2795 | 0.0 | 8.8, 13.6, 17.4 | 11.6 × 7.5 | by rule |
| 1210155 | II | 16, Smith Street | -421, 328 | 2836 | 0.0 | 9.1, 13.5, 17.4 | 7 × 9.9 | by rule |
| 1297103 | II | Lamp Post Approximately 0.6 Metres to North of No 9 | -420, 319 | 2849 | 1.5 | 8.8, 13.2, 16.9 | 7.5 × 10.7 | by rule |
| 1208705 | II | Conduit Approximately 2.5 Metres to North of No 4 | -457, 315 | 2720 | 1.7 | 13.1, 19.1, 21.6 | 6 × 7.6 | by rule |
| 1210147 | II | 11, Smith Street | -424, 314 | 2835 | 0.0 | 11.8, 17.5, 19.8 | 8.6 × 12.3 | by rule |
| 1390879 | II | Captain Jagos House | -536, 294 | 2580 | 1.3 | 18.2, 25.8, 27.7 | 7.9 × 9.8 | by rule |
| 1197554 | II | Conduit Adjoining North East Corner of No 12 (No 12 Not Included) | -467, 280 | 2688 | 2.0 | 26.1, 32.3, 34.3 | 10.2 × 9.8 | by rule |
| 1197567 | II | 10, Above Town | -463, 252 | 2717 | 0.0 | 27.6, 33.5, 36.1 | 9.2 × 10.6 | by rule |
| 1197513 | II | Nos 31 and 33 and Attached Railings | -504, 250 | 2627 | 3.0 | 34.8, 41.2, 42.2 | 4.5 × 4.1 | by rule |
| 1297089 | II | 12 and 14, Above Town | -460, 247 | 2717 | 0.0 | 27.6, 33.5, 36.1 | 9.2 × 10.6 | by rule |
| 1297088 | II | 5, Above Town | -447, 246 | 2773 | 0.0 | 25.1, 31.3, 33 | 5.4 × 8 | by rule |
| 1207960 | II | Balmoral House | -475, 212 | 2705 | 0.3 | 29.9, 35.3, 36.9 | 13.1 × 6.5 | by rule |

## The north of the town: Clarence Street, Broadstone, Ridge Hill

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1210056 | II | Conduit Approximately 4.5 Metres to North of No 7 Conduit on Corner with Ridge Hill | -340, 723 | 3003 | 7.1 | 11.7, 17.9, 19.1 | 10.4 × 4.6 | - |
| 1297082 | II | Hospital at Britannia Royal Naval College | -1020, 712 | 2032 "Cadets Sick Quarters" | 0.0 | 82, -, 91.4 | 91.8 × 94.1 | by rule |
| 1297101 | II | Newcomen Cottage | -377, 712 | 2939 | 0.0 | 12.4, 19.4, 22.9 | 27 × 16.5 | by rule |
| 1210024 | II | Ship in Dock Inn | -314, 709 | 3139 "Ship in Dock Inn" | 0.0 | 5.1, 10.7, 13.2 | 20.2 × 8.6 | by rule |
| 1197507 | II | The Old Bakery | -305, 705 | 3134 | 0.0 | 5.1, 14.2, 16.4 | 12.6 × 7.4 | by rule |
| 1292356 | II | 5, Ridge Hill | -332, 703 | 3020 | 0.0 | 8, 16.4, 19.6 | 32.7 × 12.3 | by rule |
| 1210034 | II | 3, Ridge Hill | -324, 703 | 3020 | 0.0 | 8, 16.4, 19.6 | 32.7 × 12.3 | by rule |
| 1297102 | II | Nos 9, 11, 13 and 13A and Attached Front Boundary Railings | -344, 701 | 3020 | 0.0 | 8, 16.4, 19.6 | 32.7 × 12.3 | by rule |
| 1197508 | II | 7 and 7A, Ridge Hill | -340, 701 | 3020 | 0.0 | 8, 16.4, 19.6 | 32.7 × 12.3 | by rule |
| 1208548 | II | 16, Clarence Street | -317, 673 | 3090 | 6.8 | 7.1, 13.2, 14.7 | 8 × 7.8 | - |
| 1197549 | II | The Captains House | -318, 662 | 3090 | 0.6 | 7.1, 13.2, 14.7 | 8 × 7.8 | by rule |
| 1208563 | II | Southfleet House | -334, 647 | 3021 | 2.6 | 5.9, 10.5, 13.4 | 10.3 × 10.4 | by rule |
| 1297080 | II | 30 and 32, Clarence Street | -362, 635 | 3006 | 0.1 | 7.5, 13.8, 16.4 | 17.9 × 21.6 | by rule |
| 1292327 | II | 31 (Combecote) and Hill House and attached gateway, Ridge Hill | -512, 632 | 2606 | 0.0 | 34.3, 36.7, 40.3 | 22.5 × 19.2 | by rule |
| 1293072 | II | Colbourne House | -397, 609 | 2889 | 1.3 | 8.7, 16.7, 20.5 | 12.5 × 13.6 | by rule |
| 1293077 | II | Southernhay | -423, 597 | 2870 | 3.5 | 9.6, 19, 21.6 | 9.9 × 9 | - |
| 1209781 | II | 1-6 the Sail Loft | -341, 582 | 3024 | 0.0 | 2.4, 8.3, 11.8 | 23.9 × 41.7 | by rule |
| 1197550 | II | 41 AND 43, CLARENCE STREET (See details for further address information) | -398, 579 | 2896 | 0.0 | 4.1, 9.1, 13.1 | 13.2 × 10.9 | by rule |
| 1197536 | II | Broadstone Conduit, at West End of No 47 Clarence Street (No 47 Not Included) | -417, 577 | 2863 | 3.6 | 4.1, 10.3, 12.7 | 7 × 8.1 | - |
| 1253862 | II | Warehouse at SX 8780 5155, Western Warehouse of Hawke and Sons | -364, 572 | 3008 | 0.0 | 2.6, 5, 9.4 | 19.1 × 26.1 | by rule |
| 1197547 | II | Mount Galpine | -500, 555 | 2645 | 0.0 | 17.9, 23.4, 27.7 | 20.1 × 18.1 | by rule |
| 1218157 | II | Townstal Farmhouse | -1185, 553 | 1909 | 0.0 | 94.1, -, 99.5 | 25.7 × 30.1 | by rule |
| 1208484 | II | 16, Clarence Hill | -510, 551 | 2645 | 3.6 | 17.9, 23.4, 27.7 | 20.1 × 18.1 | - |
| 1209802 | II | Rear Boundary Wall Including Gateway to No 1 (No 1 Not Included) | -631, 535 | 2415 | 10.1 | 34.9, 38.6, 42.4 | 19.4 × 16.4 | - |
| 1197535 | II | Broadstone House | -459, 521 | 2735 | 2.5 | 2.6, 11.2, 14.2 | 9.9 × 8.6 | by rule |
| 1197537 | II | Grants Cottage | -484, 519 | 2665 | 1.0 | 2.3, 7.6, 9.6 | 14.4 × 11.4 | by rule |
| 1197501 | II | The Keep and Attached Walls to Service Yard | -784, 511 | 2185 | 0.0 | 58, 62.2, 65.7 | 26.6 × 20.8 | by rule |
| 1197548 | II | 34, Clarence Hill | -589, 511 | 2472 | 1.3 | 25, 31, 33.5 | 12.3 × 8.4 | by rule |
| 1197529 | II | The Sail Loft | -445, 505 | 2747 | 0.0 | 2.4, -, 11.3 | 28.9 × 27.6 | by rule |
| 1197541 | II | Mount Flagon House | -543, 503 | 2562 | 0.4 | 15.8, 22.9, 24.8 | 14.6 × 10.7 | by rule |
| 1208498 | II | No 27 and Attached Rear Boundary Railings | -559, 502 | 2515 | 0.0 | 19.6, 23.6, 26.9 | 31.8 × 13.8 | by rule |
| 1297079 | II | No 29 and Attached Rear Boundary Railings | -565, 500 | 2515 | 0.0 | 19.6, 23.6, 26.9 | 31.8 × 13.8 | by rule |
| 1208512 | II | No 31 and Attached Rear Boundary Railings | -570, 499 | 2515 | 0.0 | 19.6, 23.6, 26.9 | 31.8 × 13.8 | by rule |
| 1208253 | II | No 30 and Attached Rear Boundary Railings | -584, 498 | 2515 | 2.7 | 19.6, 23.6, 26.9 | 31.8 × 13.8 | by rule |
| 1293093 | II | No 33 and Attached Rear Boundary Railings | -576, 498 | 2515 | 0.0 | 19.6, 23.6, 26.9 | 31.8 × 13.8 | by rule |
| 1197540 | II | Alma Cottage | -594, 497 | 2482 | 0.4 | 22.6, 28.5, 31.6 | 28.9 × 13.7 | by rule |
| 1297078 | II | Fox Chest Tomb Approximately 10 Metres North West of Tower of Church of St Clement | -1253, 492 | 1837 | 9.8 | 103.2, -, 109.8 | 20.4 × 42.5 | - |
| 1209507 | II | 24, Foss Street | -463, 488 | 2727 "Gifts from the Heart" | 0.0 | 2.3, 6.6, 9.2 | 9 × 8 | by rule |
| 1210003 | II | Bells Court | -510, 487 | 2584 | 0.0 | 2.7, -, 14.8 | 57.3 × 44.1 | by rule |
| 1197539 | II | Alma and Attached Boundary Wall and Gateway Adjoining to South | -594, 486 | 2482 | 1.7 | 22.6, 28.5, 31.6 | 28.9 × 13.7 | by rule |
| 1297070 | II | 22, Foss Street | -462, 486 | 2727 "Gifts from the Heart" | 0.0 | 2.3, 6.6, 9.2 | 9 × 8 | by rule |
| 1209498 | II | 20, Foss Street | -452, 481 | 2722 "Candles and Soaps of Dartmouth" | 0.0 | 2.4, 6, 9.2 | 10.1 × 7.5 | by rule |
| 1197538 | II | Summerland | -569, 479 | 2518 | 0.0 | 18, 20.9, 23 | 10.4 × 8.4 | by rule |
| 1209982 | II | 11 and 12, Newport Street | -521, 479 | 2584 | 0.0 | 2.7, -, 14.8 | 57.3 × 44.1 | by rule |
| 1209972 | II | 8, Newport Street | -508, 477 | 2584 | 1.1 | 2.7, -, 14.8 | 57.3 × 44.1 | by rule |
| 1208447 | I | Church of St Clement | -1230, 475 | 1856 "Saint Clement's" | 0.0 | 105, -, 109.9 | 34.3 × 28 | `st-clements-townstal` |
| 1197528 | II | 19, Foss Street | -476, 474 | 2668 "Dartmouth Travel" | 0.0 | 2.5, 10.2, 13.3 | 7.8 × 10 | by rule |
| 1197505 | II | Newlands | -517, 471 | 2584 | 1.1 | 2.7, -, 14.8 | 57.3 × 44.1 | by rule |

## Victoria Road, Townstal and the west

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1197509 | II | Bay Tree Cottage | -563, 440 | 2550 | 0.9 | 2.1, 7.7, 9.8 | 25.8 × 16.2 | by rule |
| 1197591 | II | 37 and 39, Victoria Road | -563, 346 | 2517 | 0.0 | 1, 5, 8.4 | 7.8 × 10.7 | by rule |
| 1218252 | II | 41, Victoria Road | -574, 342 | 2521 | 0.0 | 1.1, 5, 8.4 | 11.9 × 12.1 | by rule |
| 1208943 | II | 1 and 2, Ford | -779, 311 | 2192 | 0.0 | 4.2, 6.6, 9.6 | 26.7 × 8.7 | by rule |
| 1208959 | II | 4, Ford | -799, 310 | 2192 | 0.4 | 4.2, 6.6, 9.6 | 26.7 × 8.7 | by rule |
| 1197524 | II | Blackberry Cottage | -792, 310 | 2192 | 0.0 | 4.2, 6.6, 9.6 | 26.7 × 8.7 | by rule |
| 1218299 | II | The Guildhall and Attached Boundary Wall to West | -655, 310 | 2401 "The Guildhall" | 0.0 | 1.6, -, 9 | 33.5 × 24.3 | `guildhall` |
| 1292066 | II | 63, Victoria Road | -682, 303 | 2356 | 0.0 | 2.5, 9.1, 13.6 | 13.1 × 15.7 | by rule |
| 1297043 | II | K6 Telephone Kiosk | -753, 299 | 2301 | 18.5 | 3.4, 11.5, 14.4 | 8.9 × 10 | - |
| 1197592 | II | 65-79, Victoria Road | -715, 291 | 2330 | 0.0 | 3, 9.5, 14 | 11.2 × 14.3 | by rule |
| 1218271 | II | 81, Victoria Road | -739, 283 | 2303 | 0.0 | 3.3, 9.8, 14.3 | 11.5 × 15 | by rule |
| 1197525 | II | 27 and 27A, Ford | -884, 282 | 2129 | 0.0 | 11.9, 16.8, 20.3 | 26.9 × 16.4 | by rule |
| 1197593 | II | Mariner's Homes | -774, 267 | 2198 | 2.5 | 5.2, 11.4, 12.9 | 10.2 × 5.5 | by rule |
| 1197577 | II | Conduit Under Front Wall of No 71 (No 71 Not Included) | -723, 267 | 2308 | 4.6 | 9.1, 16.6, 19.1 | 12 × 9.7 | - |
| 1197636 | II | 91 and 93, Victoria Road | -791, 265 | 2191 | 0.0 | 5.4, 10.4, 13.2 | 13.5 × 12.9 | by rule |
| 1297061 | II | Ford House and Attached Garden Railings | -871, 261 | 2145 | 1.3 | 9.1, 14.9, 17.6 | 14.5 × 13.6 | by rule |
| 1218293 | II | 99 and 99A, Victoria Road | -844, 251 | 2159 | 0.0 | 10.9, 16.8, 18.8 | 17.1 × 10.6 | by rule |

## Sandquay, the College and the north

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1208626 | II* | Britannia Royal Naval College, main complex and attached walls | -574, 1062 | 2381 | 0.0 | 55, -, 73 | 198.5 × 210.5 | `brnc` |
| 1297083 | II | NUMBERS 25, 25A and 26 (THE FLOATING BRIDGE PUBLIC HOUSE) | -279, 947 | 3177 | 0.0 | 2.8, -, 12.7 | 44 × 40 | by rule |
| 1208691 | II | Primrose House | -332, 929 | 3152 | 0.0 | 6.1, 9.7, 13.2 | 20 × 17.1 | by rule |
| 1197553 | II | 23, Coombe Road | -349, 914 | 3015 | 0.0 | 6.8, 9.6, 13 | 16.9 × 16.9 | by rule |
| 1208684 | II | Dartbank | -361, 898 | 3014 | 0.0 | 6.6, 10.5, 13.8 | 16 × 16 | by rule |
| 1197552 | II | 21, Coombe Road | -372, 884 | 2881 | 0.0 | 5.5, -, 13.9 | 39.5 × 52.6 | by rule |
| 1293043 | II | 13-20, Coombe Road | -385, 864 | 2881 | 0.0 | 5.5, -, 13.9 | 39.5 × 52.6 | by rule |
| 1208669 | II | Coombe Villa | -399, 844 | 2881 | 0.0 | 5.5, -, 13.9 | 39.5 × 52.6 | by rule |

## The castles and the mouth

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1391688 | II | Kingswear Torpedo Battery | 906, -602 | 3928 | 0.0 | -1.1, 6.3, 8.3 | 10.8 × 10.6 | by rule |
| 1197563 | I | Dartmouth Castle and Gun Platforms to West and South | 527, -629 | 3806 "Dartmouth Castle" | 1.5 | 1.2, -, 12.9 | 24.5 × 19.7 | `dartmouth-castle` |
| 1297086 | I | Church of St Petrox | 515, -651 | 3809 "St. Petrox" | 0.0 | 7.6, -, 23.3 | 26.5 × 20.3 | `st-petrox` |
| 1197564 | II | Cross shaft approximately 0.3 metres west of the tower of the Church of St Petrox | 507, -652 | 3809 "St. Petrox" | 0.0 | 7.6, -, 23.3 | 26.5 × 20.3 | `st-petrox` |
| 1197565 | II | K6 Telephone Kiosk in Dartmouth Castle Grounds | 476, -665 | 3809 "St. Petrox" | 27.5 | 7.6, -, 23.3 | 26.5 × 20.3 | `st-petrox` |
| 1108543 | I | Kingswear Castle | 960, -670 | 3923 "Kingswear Castle" | 0.7 | -0.4, -, 12.5 | 17.5 × 21.3 | `kingswear-castle` |
| 1297085 | II | Castle Tearooms | 532, -677 | 3807 "Castle Tea Room" | 1.9 | 16.9, -, 24.6 | 10.1 × 10 | `castle-tea-room` |
| 1297087 | II* | The Old Battery | 551, -681 | 3808 "Dartmouth Castle" | 0.1 | 8.6, -, 19.9 | 22.5 × 24.4 | `dartmouth-castle-battery` |
| 1197566 | I | Walls of the Ruined Fortalice | 489, -685 | 3809 "St. Petrox" | 33.6 | 7.6, -, 23.3 | 26.5 × 20.3 | `st-petrox` |

## Kingswear

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1146576 | II | Church Park Cottages | 523, 378 | 3820 | 0.0 | 14.6, 20.4, 23.1 | 28.7 × 23 | by rule |
| 1146653 | II | Ashleigh Flat | 232, 176 | 3637 | 0.0 | 17.1, 24.4, 26.8 | 37 × 20.2 | by rule |
| 1308783 | II | Kingswear Station | 28, 81 | 3513 | 0.0 | 3.6, -, 7.7 | 30.5 × 26.8 | `kingswear-shed-roof` |
| 1146644 | II | Royal Dart Hotel | 15, 55 | 3519 "Royal Dart Hotel" | 0.0 | -0.1, -, 16.1 | 25.5 × 16.2 | `royal-dart-hotel` |
| 1108544 | II | Church of St Thomas of Canterbury | 66, 45 | 3502 "St Thomas of Canterbury" | 0.0 | 11.8, -, 22.2 | 24.8 × 23.3 | `st-thomas-kingswear` |
| 1108545 | II | Mile Post Immediately South of Royal Dart Hotel | 19, 42 | 3519 "Royal Dart Hotel" | 3.8 | -0.1, -, 16.1 | 25.5 × 16.2 | `royal-dart-hotel` |
| 1108508 | II | K6 Telephone Kiosk | 6, 38 | 3531 | 7.4 | 2, -, 9.6 | 27.3 × 21.2 | `rdyc-north` |
| 1324861 | II | Lychgate South of Church of St Thomas of Canterbury | 56, 27 | 3509 | 8.4 | 8, 13.9, 17.4 | 14.5 × 21.7 | - |
| 1324862 | II | Gateway North of the Priory | 23, 23 | 3515 | 3.2 | 2.7, 6.7, 10 | 23.7 × 14.2 | - |
| 1108542 | II | Sarah Roope's Almshouses | 57, 12 | 3504 | 2.1 | 16, 22.2, 24 | 5.3 × 20.7 | by rule |
| 1308826 | II | Kittery Court Including Wall and Gateway Adjoining North West | 34, -50 | 3510 | 0.0 | 2.1, -, 13.4 | 30.6 × 31.8 | by rule |

## Kingswear side, outlying

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1292025 | II | Oriel House Paradise Point Paradise Point and Oriel House Including Front Boundary Wall | 11, -491 | 3520 | 0.0 | 13.9, 18.1, 21.6 | 26.6 × 19 | by rule |
| 1218349 | II | Warfleet House | -51, -526 | 3538 | 3.9 | 23.1, -, 33.3 | 19.1 × 22.3 | - |
| 1208259 | II | Gunfield and Attached Entrance Gateway to South | 291, -531 | 3753 | 0.0 | 10.5, -, 20.8 | 49 × 11.9 | by rule |
| 1297044 | II | Warfleet Lodge | -60, -543 | 3535 | 2.4 | 24.8, 28.2, 31.5 | 12.4 × 19.5 | by rule |
| 1208281 | II | Lime Kiln and Associated Quay at SX 8820 5037 | 66, -598 | 3526 | 70.5 | 1.1, 5.3, 8.6 | 16.2 × 18.4 | - |
| 1297074 | II | Bridge over Warfleet Creek Road | -25, -621 | 3544 | 5.8 | 5.1, 9.6, 13.1 | 18.2 × 21.1 | - |
| 1197542 | II | Lime Kiln and Associated Quay at SX 8813 5034 | -3, -625 | 3523 | 2.8 | 5.7, 10.2, 11.3 | 5.9 × 5.9 | by rule |
| 1197637 | II | Dartmouth Pottery | -57, -671 | 3541 | 0.0 | 8, -, 18.2 | 28.9 × 32.9 | by rule |

## Outside the town as drawn close to

| Entry | Grade | Name | e, n | Building `k` | Off (m) | Base, eaves, top | Outline (m) | Drawn as |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1146677 | II | Farm Buildings Immediately East of Greenway Farmhouse | -403, 4266 | 3158 | 1.1 | 40.9, -, 49.8 | 60.5 × 59.1 | by rule |
| 1108547 | II | Lower Greenway Farmhouse | -476, 4247 | 2461 | 0.5 | 39.2, 43.8, 47.3 | 29.9 × 17.6 | by rule |
| 1146707 | II | Lodge, Gatepiers and Railings Approximately 330 Metres North East of Greenway House | -831, 4080 | 2110 "Lodge" | 1.8 | 44.7, 50.6, 52.6 | 11.4 × 11.2 | by rule |
| 1146720 | II | Ferry Cottage | -1262, 3809 | 1866 | 0.5 | 3.7, 8.6, 9.9 | 4 × 10.2 | by rule |
| 1380154 | II | Stables and Coach Houses North West of Greenway House | -1099, 3804 | 1872 | 0.0 | 38.2, 42.5, 44.8 | 36.7 × 16.2 | by rule |
| 1108548 | II* | Greenway House | -1027, 3763 | 2105 "Greenway House" | 0.0 | 34.8, -, 45.1 | 37.3 × 33.4 | by rule |
| 1108549 | II | Bathhouse and Adjoining Boathouse Metres South East of Greenway House | -857, 3514 | 2113 "Boat House" | 0.0 | -0.3, 5.6, 8.1 | 14.9 × 15.2 | by rule |
| 1146675 | II | Greenway Viaduct | -327, 3457 | 2466 "Maypool Cottage" | 208.2 | 3.7, 7.9, 11 | 14.1 × 11.1 | - |
| 1108550 | II | Kennels to Lupton House | 1460, 3247 | 3970 | 1.6 | 151.7, -, 156.9 | 26.1 × 21.5 | by rule |
| 1108552 | II | Southdown Farmhouse Including Adjoining Wall to North East | 3545, 3040 | 5269 | 0.0 | 106.7, -, 114.1 | 26.6 × 32.1 | by rule |
| 1108553 | II | Limekiln Approximately 70 Metres North of Coastguard Cottages | 4029, 2496 | 5268 | 699.8 | 98.4, 104.6, 106 | 7 × 7.9 | - |
| 1308837 | II | Milestone Approximately 440 Metres South West of Pennhill | 1975, 2423 | 4105 | 22.8 | 160.2, 165.6, 167.2 | 7.5 × 11.2 | - |
| 1324860 | II | Nethway Cottage | 1557, 1842 | 4035 "Nethway Cottage" | 1.0 | 115.6, 118, 120 | 14.1 × 10.4 | by rule |
| 1146591 | II* | Nethway House | 2073, 1213 | 4080 "Nethway House" | 0.0 | 100.2, -, 109.7 | 51.8 × 21 | by rule |
| 1292377 | II | Hermitage Castle and Attached Retaining Wall Adjoining to South | -1604, 1150 | 1317 | 86.2 | -1.1, 4.5, 6 | 7.3 × 11.6 | - |
| 1108551 | II | Boohay Farmhouse | 1830, 1089 | 4026 | 0.0 | 118.3, 121.2, 124.7 | 35.2 × 19.3 | by rule |
| 1166379 | II | Kingston Farmhouse | 2225, 581 | 4059 "Kingston Farm" | 0.0 | 131.6, 134, 138.5 | 15.6 × 20.2 | by rule |
| 1218150 | II | Milestone at SX 859 509 | -2166, -103 | 571 | 44.5 | 141.8, 144.2, 145.9 | 18 × 9.7 | - |
| 1324859 | II | Coleton Fishacre | 2773, -103 | 4488 "Coleton Fishacre" | 0.0 | 103.9, -, 111.5 | 39.9 × 29.8 | by rule |
| 1308899 | II | The Mill at Mill Bay Cove | 1211, -535 | 3961 "Mill Bay Cove Folly" | 0.9 | 4.6, 12.2, 14.8 | 9 × 9.9 | by rule |
| 1108546 | II | The Tower | 2192, -643 | 4100 | 385.1 | 119.8, 124.6, 127 | 15.4 × 10.7 | - |
| 1218355 | II | Gothic Cottage | -505, -1119 | 2265 | 0.0 | 69, 73.6, 76.6 | 14.4 × 13.2 | by rule |
