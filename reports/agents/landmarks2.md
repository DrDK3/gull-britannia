# Agent landmarks2: Form 27G's stations as themselves

Branch `agent/landmarks2`, from `origin/lead/survey`, with `origin/main` merged (8fff41b, then 8912361). The research
and the estimates behind each change are in `docs/1967/landmarks2.md`; pictures are in `docs/screenshots/landmarks2/`.

## 1. The survey, before any change: all 22 stations, worst first

Pictures at 960×540, balanced preset (`?quality=high`). For each station there is an approach (chase camera in the air
50 m off, 14 m up) and a standing shot (chase camera, the gull on the station). Contact sheets:
`docs/screenshots/landmarks2/survey-before-1.jpg` and `-2.jpg`. The tools are in `tools/landmarks2/`:
`mk.cjs` writes the steps files, `run.sh` serves a build on port 4219 and runs them, `sheet.py` makes the sheets, and
`grid.ts` prints the baked heights round a point.

| Rank | Station | What a stranger saw | Fixed here |
| --- | --- | --- | --- |
| 1 | goods-yard | A buffer stop on blank tarmac; you stand on the turntable's bridge under a huge plain range | no |
| 2 | guildhall | An anonymous flat-roofed block, 30 × 15 m; you stand on a roof with moiré | no |
| 3 | sandquay | You stand on the hotel wing's flat roof, which speckled grey and black (S-4) | **yes** (flat roofs) |
| 4 | duke | A plain cream slab with a tube of a funnel | **yes** |
| 5 | dartmouth-castle | A grey crenellated box (the battery) with a grey box beside it; the nave of St Petrox had house sash windows and stood as tall as its tower | **yes** |
| 6 | st-saviours | A plain grey tower of block merlons and box pinnacles, with no clock or belfry | **yes** |
| 7 | royal-dart | No clock tower, though Mother's line and the listing give it one | **yes** |
| 8 | college | A blue lump of a dome with a black pole through it | **yes** |
| 9 | station | A flat blue slab of a roof (the review's first-landing note) | **yes** |
| 10 | higher-ferry | You stand on a slate roof facing a blank cream gable wall | no (see 6) |
| 11 | pontoon | The pontoon shelter's roof, a pale flat card | **yes** |
| 12 | bayards-fort | A drum of brown pebbles with a grass hat | **yes** |
| 13 | market | Generic roofs; the market square does not read | no |
| 14 | butterwalk | You stand on a roof and cannot see the carved front | no |
| 15 | kingswear-station | Reads (the train shed and the platforms), but you stand on a plain roof | no |
| 16 | bandstand | Reads: the octagonal roof over the gardens and the deck chairs | no |
| 17 | north-embankment | A long wall and the car park; fair | no |
| 18 | newcomen | A small grey gabled house on the gardens; fair | no |
| 19 | custom-house | Reads: the quay front and its gutter | no |
| 20 | lower-ferry | Reads: the slip, the float and the tug | no |
| 21 | royal-castle | Reads: the white castellated front | no |
| 22 | boat-float | Reads: the enclosed harbour | no |

## 2. What changed

Nine landmarks and one shader. Everything new that is thin (finials, vanes, spirelets, ball and rod, the station's
slate lines and lead) is in a drawing-only kit named `landmark-fine`, which the bake leaves out.

- **The College** (`clockCupola`, `src/render/landmarks.ts`). The tower is now a brick shaft with Portland quoins and
  bands, a stone clock stage with a clock on each face, a balustrade, an open octagonal lantern on eight piers, a
  ribbed lead dome, and a small lantern on top that carries the station. From the river at 500 m the
  domed clock tower shows on the skyline where there was only a white lantern (`far-zoom-college.jpg`). The station
  is unchanged at (−640, 1001) and stands at 89.0 m (it was 87.6 m).
- **St Saviour's** (`pinnacledTower` with pinnacles). The tower now has a plinth, string courses, a corbel table, two
  pointed louvred belfry openings on each face, and dark clock faces with gilt hands on three faces. Its battlements
  have a coping, and its four corner pinnacles have spirelets, crockets and finials. The parapet and the merlon
  heights are unchanged, so the station is still at 28.9 m and File 2's perch is unchanged.
- **Dartmouth Castle and St Petrox:**
  - the castle's tower is drawn as a keep, with loops, a corbel table and coped battlements;
  - low dark gunports run along its walls on the water side;
  - the battery (the station) has casemates on its seaward walls and a coped parapet;
  - the tea room is a gabled cottage, where it was a flat box;
  - St Petrox has lost the house sashes, has round-arched windows and a low nave (eaves 12.4 m), and its embattled
    west tower (500, −645) is now the high point.
- **The Royal Dart** (`clockTower`, `src/render/royalDart.ts`). The wing's little lantern is replaced by the
  listing's tower. It has a rendered shaft with quoins, a clock on the river face, a louvred bell stage with round
  arches, a bracketed cornice and a hipped cap with a lead finial. It shows in the approach shot.
- **Dartmouth station** (`src/render/station.ts`). The roof is weathered slate grey (it was blue), with course lines,
  lead hip rolls and a ridge. These are drawing only and sit in their own `landmark-fine` mesh, so the baked roof is
  unchanged.
- **The Duke of Devonshire** (`buildSteamer`, `src/gull/view/m5props.ts`; only the steamer's own function).
  - Hull and decks: deck rails, sponsons, and paddle boxes with a black rim, nine slots, a boss and her name band.
  - Superstructure: a bridge across the boxes with a dodger and binnacle, a deckhouse, and the saloon with a brown
    dado and framed windows.
  - Rig and fittings: boats in davits, a buff funnel with a black top and a steam pipe, ventilators, a mast with a
    yard and stays, and a lifebelt.
  - Her collision boxes are unchanged, and the `m5*` tests pass untouched.
- **Bayard's Cove Fort** (`src/render/bayards.ts`). It has its own grey limestone-and-slate rubble texture in rough
  courses. It was the quays' brown pebbles. Drawing only.
- **The station pontoons' roofs** (`src/render/pontoons.ts`). They are now dark old corrugated iron with rust
  streaks and lapped sheets, where they were a pale even slab. Drawing only.
- **Flat roofs (S-4)** (`src/render/fabric/facade.ts`). A level roof no longer gets the slates' relief: the 0.1 m
  grain along a flat roof was never faded and crawled. The File 4 Ready gate, before and after, is in `roofs.jpg`:
  the hotel wing's roof is now an even felt. The standing shot at Sandquay is the same before and after.

### Interfaces

- `Kit.fine?: Kit` and `Kit.thin` (`src/render/landmarks.ts`): drawing-only detail. The town's kit sets `fine` and
  draws it as the mesh `landmark-fine`. A kit without one keeps the detail itself, as the studio page does.
- `Kit.add(geo, m, hex, smooth = false)`: with `smooth`, a geometry keeps its own normals (a dome).
- New `Extra` tower tops: `'pinnacles' | 'embattled' | 'keep'`. `Look.parapetCoping?: number` gives battlements a
  coping (the heights are unchanged).
- `heightCapture.ts` SKIP now has `'landmark-fine'` (`// handoff: (landmarks2)`).
- `buildStation` now returns a group when it has fine detail: `dartmouth-station` plus `landmark-fine`.

### Changes outside the brief's files (handoffs)

- `src/gull/view/heightCapture.ts`: `'landmark-fine'` is not solid.
- `src/gull/game/m6route.ts`: `M6.petrox` moves from (513.4, −646.9) to (500, −645), onto St Petrox's west tower.
  With the nave lowered, the old point was on the nave ridge, and `camera.test.ts` ("m6 petrox sees its subject")
  failed. With the move it passes. The perch's name and lines are unchanged.

## 3. The bake

Bake procedure: build, `bake:collision`, `bake:diff`, build. The final result, the same in commit fe4a94a and still
current (nothing solid changed after it, and the merge of main brought no grid changes):

- **Town grid (0.5 m): 34 cells in 1 square.** (−420, 340), up 19.8 m: St Saviour's tower; its string courses and
  corbel table stand a little proud.
- **Harbour grid (2 m): 208 cells in 19 squares:**
  - the castle and St Petrox, 182 cells: (500, −660) 67, (520, −660) 21, (520, −700) 14, (500, −640) 10,
    (520, −640) 10, (520, −680) 6, (540, −700) 4, (480, −660) 2, (540, −640) 1;
  - the College's towers, 64 cells: (−720, 920) 15, (−640, 1000) 14, (−580, 1040) 12, (−660, 1000) 9,
    (−560, 1040) 6, (−640, 980) 5, (−660, 980) 2, (−700, 920) 1;
  - the Royal Dart's tower: (0, 60), 5 cells, up 9.1 m;
  - St Saviour's: (−420, 340), 4 cells.

  These are all where I worked. A first bake also moved the station's roof by 0.1 m (31 cells), and that failed
  `m2banner` (the wind reads the roofs). The slate lines and lead were moved into `landmark-fine`, and the second
  bake leaves the station's cells untouched.

Survey stations: `tests/gull/survey.test.ts` passes. That test checks that every station is landable, is fixed by
standing on it, and is seen from the chase camera on at least 4 of 8 headings. No station was moved or renamed, and
no line of Mother's was changed.

## 4. Checks

All checks were run on the merged branch (main at 8912361), each to a log file and judged by exit code:

| Check | Exit code | Result |
| --- | --- | --- |
| `npm run typecheck` | 0 | |
| `npm run lint` | 0 | |
| `npm test` | 0 | 89 files, 858 tests pass |
| `npm run build` | 0 | |

Earlier, before the merge, `npm test` gave 89 files and 856 tests. On the first bake it failed two tests,
`camera.test` (m6 petrox) and `m2banner`; both are fixed as described in sections 2 and 3.

## 5. Pictures (`docs/screenshots/landmarks2/`, 960×540, balanced; before on the left)

| File | What it shows |
| --- | --- |
| `roofs.jpg` | The station roof, the pontoon, Sandquay's flat roof, and the File 4 and File 5 Ready gates |
| `st-saviours-college.jpg` | St Saviour's and the College: approach, standing, far |
| `castle.jpg` | The castle: approach, from the land side, standing, far, and the S-6 view |
| `kingswear-duke.jpg` | The Royal Dart: approach, standing, far; Kingswear far; the Duke: approach, standing, far |
| `bayards.jpg` | Bayard's Cove Fort |
| `far-zoom-college.jpg` | The College from 500 m, enlarged |
| `performance-st-saviours.jpg` | `?play` with no quality, the performance preset |
| `survey-before-1.jpg`, `-2.jpg` | The before survey, all 22 stations |

The far views show that at 300–600 m most of these landmarks are only a few pixels high at 960×540. They read by
silhouette: the College's domed tower on its range, St Saviour's pinnacles over the roofs, the castle as a grey
block on the point. Their detail shows at the approach.

## 6. Frame budget

Run with `tools/budget.cjs`, before and after, on both presets, at s05_town_roofs_oblique, s06_kingswear_station,
s16_bayards_cove and m5_opening.

Each figure is before → after; the calls and triangles are per frame, over all passes.

**Balanced**

| view | calls | triangles | main calls / tris | shadow0 calls / tris | shadow1 calls / tris | shadow2 calls / tris | reflection calls / tris | programs | submitted / drawn in view |
|---|---|---|---|---|---|---|---|---|---|
| s05_town_roofs_oblique | 932 → 938 | 7.87 M → 7.91 M | 422 / 3.41 M → 424 / 3.42 M | 102 / 757 k → 104 / 763 k | 131 / 1.23 M → 132 / 1.23 M | 277 / 2.48 M → 278 / 2.49 M | – → – | 107 → 107 | 1232 / 433 → 1235 / 435 |
| s06_kingswear_station | 891 → 893 | 6.30 M → 6.32 M | 444 / 2.59 M → 445 / 2.59 M | 118 / 737 k → 119 / 742 k | 119 / 1.24 M → 119 / 1.24 M | 210 / 1.74 M → 210 / 1.75 M | – → – | 112 → 112 | 1245 / 455 → 1248 / 456 |
| s16_bayards_cove | 969 → 974 | 7.60 M → 7.64 M | 437 / 3.38 M → 439 / 3.40 M | 102 / 697 k → 102 / 702 k | 143 / 1.10 M → 145 / 1.10 M | 287 / 2.42 M → 288 / 2.44 M | – → – | 112 → 112 | 1264 / 448 → 1267 / 450 |
| m5_opening | 1250 → 1253 | 8.96 M → 9.00 M | 446 / 2.79 M → 447 / 2.80 M | 97 / 809 k → 98 / 818 k | 99 / 1.08 M → 99 / 1.09 M | 174 / 1.49 M → 174 / 1.50 M | 434 / 2.79 M → 435 / 2.80 M | 132 → 132 | 1288 / 456 → 1291 / 457 |

**Performance**

| view | calls | triangles | main calls / tris | shadow calls / tris | programs | submitted / drawn in view |
|---|---|---|---|---|---|---|
| s05_town_roofs_oblique | 396 → 399 | 3.34 M → 3.36 M | 349 / 3.05 M → 351 / 3.06 M | 47 / 291 k → 48 / 296 k | 60 → 60 | 1160 / 388 → 1163 / 390 |
| s06_kingswear_station | 447 → 448 | 2.93 M → 2.94 M | 407 / 2.70 M → 408 / 2.70 M | 40 / 235 k → 40 / 240 k | 64 → 64 | 1164 / 433 → 1167 / 434 |
| s16_bayards_cove | 413 → 415 | 3.38 M → 3.40 M | 368 / 3.10 M → 370 / 3.11 M | 45 / 283 k → 45 / 287 k | 64 → 64 | 1174 / 407 → 1177 / 409 |
| m5_opening | 424 → 426 | 3.11 M → 3.12 M | 394 / 2.63 M → 395 / 2.64 M | 30 / 473 k → 31 / 478 k | 71 → 71 | 1214 / 432 → 1217 / 433 |

The extra cost is the landmark kit: `landmark-details` grows from 119 k to 148 k triangles (the mean over these
views, balanced), and `landmark-fine` costs one draw call where it is in view. The Duke adds about 5 k triangles to
`game/mission` in File 5. The caps hold. s05 on Performance is 399 calls (cap 435) and 3.36 M triangles (cap 3.65 M);
on Balanced it is 938 calls (cap 1000) and 7.91 M triangles (cap 8.8 M). The number of programs is unchanged.

## 7. What is left

- **The goods yard** is still the worst station: tarmac, a buffer stop, and a turntable pit drawn as a ring. It needs
  the sidings on cinders, wagons that show from the air, and something to stand on that is not a bridge in a hole.
- **The Guildhall** is still a flat box. The research (BLB 1218299) gives limestone rubble, Bath stone dressings, a
  slate roof and railings. Its station is on the flat roof, so a pitched roof means moving the station a few metres
  onto a flat (a ridge or a bellcote base) and baking.
- **The Higher Ferry**: you stand on a slate roof facing a blank gable. The File 5 gate's roof is pitched slate, not
  flat, so the flat-roof fix does not touch it. Its courses still shimmer a little in the low morning sun.
- **S-6, the castle's "square of blur"**: not reproduced from the review's viewpoint (380, −560) at 30 m
  (`castle.jpg`, last row). The ground there is drawn from the 4 m town terrain and the 10 m drape, like the rest
  of the hillside, so I changed nothing. The ground67 mask (`GROUND_GRID`, which ends at e 420 and n −220) does not
  cover the castle. If the blur is the drape's softness beside the painted town, extending that grid is the lever.
- **The castle from the north**, the station's usual approach, still shows mostly the battery. The keep and St Petrox
  show from the river and from the west.
- **The market and the Butterwalk** stand on roofs that hide what they are named for.

## 8. For the owner

- **St Saviour's clock faces**: dark with gilt figures, as in later photographs. Whether they were dark in 1967 is
  not known (A).
- **The College's station** stays where it was; it now stands on the cupola's small top lantern at 89 m. Say if it
  should be higher, on the vane's ball, or lower, on the lantern's gallery.
