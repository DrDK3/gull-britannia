# Agent grounds: the College's grounds, the hills, the yards and the Guildhall (S-6)

Branch `agent/grounds`, from `origin/lead/figures2` (7c28d6e). `origin/main` was merged in before the final checks.
Sources and estimates are in `docs/1967/grounds.md`. Positions are metres east (e) and north (n) of the RDYC.

## What a stranger now sees

- **The College's grounds read as a naval college's.**
  - A tarred parade ground, 118 m by 40 m, in front of and below the main range, inside the service road's loop.
  - A white mast with a yard, a gaff and shrouds on the parade's river side, and a saluting base with steps and
    rails at the stair's foot.
  - Front and terrace lawns mown in 9 m stripes.
  - A cricket field on the level ground inside Raleigh Road. It has a mown outfield, a square, a straw pitch with
    creases, a boundary rope and two sight screens.
  - Avenues of parkland trees along Prince of Wales Drive and Flagstaff Road, and eight clumps.
  - Inside the estate the woodland no longer scatters garden and hedgerow trees.
  - The parade and lawns are clear from 30 m up (`docs/screenshots/grounds/`). Seen from the review's 45 m viewpoint
    across the river, the difference is modest.
  - Not done: gates on the drive, and hedgerows of the estate's own.
- **The hills: little changed.**
  - A wood's floor is now drawn darker and blotched under the crowns, where the picture is dark green outside the
    towns. It is drawing only.
  - Tried and taken out: sinking wood trees into their slopes (up to 4.5 m) so the crowns close over the banks.
    Crowns are solid. The bake changed 2,459 harbour squares, and File 6's searchlight then found Mrs Wimbush on the
    Wing's route (`m6pilot`, "Compromised: key").
  - The cone-on-facet look on the castle hill and Gallants Bower is therefore **still there**. Fixing it needs the
    missions' sight lines re-tuned at the same time, or crowns that change only in the drawing.
- **Kingswear's goods yard and wharf**, stored and idle as in 1967: goods traffic ended in June 1965, and the wharf
  closed to freight in 1964.
  - 21 wagons in rakes: empty wooden opens, sheeted opens, vans, and a brake van on each rake. None is loaded.
  - The turntable is drawn as one piece: a coping, a dark pit, a pivot, and a bridge with handrails.
  - Three coal bays, stacked sleepers, drums, crates, fish boxes and a barrow.
  - The full list for the next agent is below.
- **Cars at Sandquay.** Two rows of nine nose-in places on the Dart Marina hotel's forecourt, with about one place in
  six empty (E). They are drawing only.
  - Not done: cars on the Quay. No source shows parked rows there in 1967, and the people's standing plan, which I
    may not change, could put people where the cars would go.
- **The Guildhall as itself.** The listing describes an 1849 building in restrained Tudor. It is now:
  - limestone with Bath-stone quoins and a plinth, under a pitched slate roof (ridge 15 m ODN) where the data had a
    flat block 9 m high;
  - five bays of mullioned windows with hood moulds, front and back;
  - a Tudor-arch doorway with steps both sides and railings;
  - two ridge ventilators with spires, and an east gable stack.
- **Not done:** the market and Butterwalk survey stations (no time), and worked-quay clutter on the town's Quay.

## Kingswear's goods yard: exactly what is there (for the next agent)

All of it is in `src/render/layout67/`:
- the plan is in `plan.ts`: `WAGONS`, `WagonKind`, `WHARF_ROAD`, `YARD_THINGS` and `TURNTABLE`;
- the drawing is in `index.ts`: `wagon()`, `yardThing()`, `bufferStop()` and `turntable()`.

The sidings themselves (`SIDINGS`, `LAMPS`) are the earlier layout agent's. I did not move them.

**Lines**, as e,n points:

| Line | Points | Notes |
| --- | --- | --- |
| `wharf` | [118,160] [150,190] [176,224] [190,252] | |
| `turntable-road` | [198,207] [225,237] | |
| `carriage-1` | [220,254] [240,276] [256,296] [264,308] | |
| `carriage-2` | [232,267] [254,284] [274,302] | |
| `yard-1` | [244,279] [266,286] [288,306] | |
| `wharf-road` | [30,107] [52,123] [76,139] [100,153] [118,160] | New. Rails flush in the wharf road's setts (ground67 `WHARF_RAILS`). No track is drawn, and wagons stand 0.32 m lower on it. |

**Turntable.** Centre (232, 244), r 9.9 m. It has:
- a coping ring at r + 0.9, coloured 0xb3ada0;
- a pit, 0x2d2a26;
- a pivot;
- a bridge with handrails.

**Wagons** (siding, distance along it in m, kind, then about where):

| Siding | Wagons |
| --- | --- |
| `yard-1` | 20 open (263,285); 26.4 open (268,288); 32.8 van (273,293); 39.6 brake (278,297) |
| `wharf` | 30 open (140,181); 36.4 sheeted (145,185); 42.8 open (149,189); 49.2 sheeted (153,194); 60 open (160,203); 66.4 sheeted (164,208); 106 brake (185,241) |
| `carriage-1` | 12 van (228,263); 18.4 van (232,268); 24.8 van (237,272); 31.6 brake (241,277) |
| `carriage-2` | 14 sheeted (243,276); 20.4 open (248,279); 26.8 open (253,283) |
| `wharf-road` | 55 sheeted (75,138); 61.4 open (81,142); 67.8 open (86,145) |

Wagons have buffers. A brake van has verandas and a stove pipe. A `coal` kind (a loaded open) exists but is not
placed. Wagons are solid, in the main kit.

**Yard things** (line, distance along, metres to the side, then about where):

| Thing | Where | Kit |
| --- | --- | --- |
| Coal bay ×3 | wharf 76 / 83 / 90, side +6.5: (164,219), (169,225), (172,230) | Main kit, **solid**: a gull can stand on them |
| Drums | wharf 22, +5.5 (130,179); yard-1 46, −4 (286,298) | Fine kit |
| Crates | wharf 52, −4.5 (159,194); wharf-road 84, −4.5 (102,149) | Fine kit |
| Fish boxes | wharf-road 40, +4.5 (60,134); 46, +4.8 (65,137) | Fine kit |
| Barrow | wharf-road 78, +4.2 (93,154) | Fine kit |
| Sleepers | yard-1 10, +4.5 (252,286) | Main kit (solid) |

The fine kit is the mesh `layout67-fine`, which the bake skips by name (`heightCapture.ts`).

**Tests.** `tests/gull/layout67.test.ts` holds new points (lines, yard things) off roads and buildings, and the
group's three children: track and wagons, fine, and car parks.

## Bake

`npm run build`, `bake:collision`, `bake:diff`, `build`. The bake ended at 3,738 cells:
- town grid: 626 cells in 2 squares of 20 m, (-640,300) and (-640,320). That is the Guildhall's pitched roof and
  stack, up 7.4 to 8.9 m;
- harbour grid: 3,112 cells in 179 squares:
  - 7 at the Guildhall;
  - 154 in the College's estate: the avenues and clumps in place of the old scattered trees, up to +14.9 m and
    −9.7 m;
  - 20 in Kingswear's goods yard, up to +1.95 m: the coal bays and wagons.
- Nothing changed anywhere else. Every square was checked against those three areas.

The first bake, with the sunk woods, changed 2,459 harbour squares and broke File 6's Wing route. It was reverted
before the second bake (see above). `tools/grounds/area-diff.ts` prints one area's grid then and now.

## Tests

After the bake and the merge of `origin/main`:
- `npm run typecheck` exit 0, `npm run lint` exit 0;
- `npm test` exit 0, **875 of 875** in 92 files;
- no scripted flight moved, and no pilot was re-tuned by me.

The tests I changed:
- `tests/green/placeGreen.test.ts`: the lawn names now include the College's three.
- `tests/gull/layout67.test.ts`: covers the wharf-road line and the yard things; three children.
- `tests/gull/guildhall.test.ts` (new):
  - the Guildhall's footprint takes its own look;
  - the survey station sits on the gable stack.

`tests/gull/survey.test.ts` (real town) passes with the Guildhall station on the stack: landable, and the chase
camera is clear.

## Budget

`node tools/budget.cjs` at the four capped views and the two new ones (`g1_college_grounds`, `g2_kingswear_yard` in
`tools/budget/views.cjs`). Before is the base build (`lead/figures2`); after is this branch with `main` merged.
Calls and triangles per frame, all passes:

| View | Balanced calls | Balanced triangles | Performance calls | Performance triangles |
| --- | --- | --- | --- | --- |
| s05_town_roofs_oblique | 938 → 940 (cap 1000) | 7.91 → 7.87 M (cap 8.8) | 399 → 400 (cap 435) | 3.36 → 3.34 M (cap 3.65) |
| s08_lower_ferry | 1272 → 1280 (1370) | 7.48 → 7.57 M (8.75) | 663 → 666 (730) | 3.67 → 3.69 M (4.15) |
| m1_opening | 1682 → 1686 (1750) | 8.46 → 8.49 M (11.65) | 580 → 581 (595) | 3.20 → 3.22 M (4.2) |
| m6_opening | 1801 → 1811 (1990) | 12.69 → 12.74 M (13.9) | 452 → 454 (520) | 3.62 → 3.62 M (4.05) |
| g1_college_grounds | 731 → 734 | 6.83 → 6.70 M | 312 → 313 | 2.91 → 2.87 M |
| g2_kingswear_yard | 889 → 892 | 6.41 → 6.43 M | 447 → 447 | 2.79 → 2.80 M |

Every capped view stays under its cap on both presets. No cap was raised. By group, the mean over the six views is:

| Group | Balanced | Performance |
| --- | --- | --- |
| `layout67` (wagons, the fine kit, the car park) | 4 → 8 calls, 102 → 155 k triangles | 2 → 3 calls, 35 → 46 k |
| `landmark-details` (the Guildhall) | 188 → 195 k triangles | 79 → 83 k |
| `woodland` (the estate's trees replace the scattered ones) | 3.62 → 3.56 M triangles | 1.33 → 1.31 M |

Programs are up by 2 on Balanced (the ground shader's new branches). Figures are on the software renderer, at
480×270.

## Handoffs (outside my files)

- `src/gull/view/heightCapture.ts`: `layout67-fine` added to the bake's skip set.
- `src/gull/game/survey.ts`: the Guildhall station moved from (-655, 305) to (-630.4, 318.5), on the east gable
  stack. The old spot was the flat roof, which is now pitched. On the stack the station stays 15 m from the parade
  banner (the dressing test). Its id, name and lines are unchanged.

## Pictures

These are in `docs/screenshots/grounds/`: JPEG, 960×540, 54 to 86 KB, default preset, HUD not hidden (the distance
marker shows).
- `college_parade_mast_stripes.jpg`: the parade ground, mast, saluting base and striped lawns, from 30 m.
- `college_cricket_field.jpg`: the field, its boundary and the sight screens.
- `kingswear_goods_yard_60m.jpg` and `kingswear_goods_yard_approach.jpg`: the yard, the wagons and the turntable.
- `guildhall_gable_stack_station.jpg`: the Guildhall station on its stack.
- `sandquay_car_rows_60m.jpg`: the car rows.

**Caveat.** Every picture comes from the first-pass build (`dist1`):
- that build still had coal loads in some wagons and the sunk woods, both since removed;
- the College, the Guildhall and the cars are unchanged since then.

**Not done:**
- No true before/after pairs. A stale preview server meant my "before" set was the same build, so it is not used.
- No pictures on Balanced, and none of File 4's dusk. The corrected run was queued behind other agents' browsers and
  stopped at its time limit.
- In the pictures I did look at, the browser printed no "program not valid".

The ground shader's last edit (a lighter wood floor) has not been seen in a picture. The corrected budget run of that
build drew the terrain at its usual cost (about 1.16 M triangles on Balanced): a ground shader that failed to compile
would draw none. Its log has no warning, but I have not checked that `budget.cjs` reports shader warnings.

## Left, and for the owner

- **The woods.** The cone-on-facet hills remain. The owner must choose between two fixes:
  - lower the solid crowns and re-tune the missions' sight lines (the searchlight in File 6);
  - or keep the collision crowns where they are and change only the drawing, which needs a per-tree trunk extension
    in the tree shader.
- Not done:
  - the drive's gates;
  - the estate's hedgerows;
  - cars on the Quay;
  - Quay clutter;
  - the market and Butterwalk stations.
- **Estimates to check** (all marked E in `docs/1967/grounds.md`):
  - the cricket field's place;
  - the mast and saluting base;
  - the planting;
  - the Sandquay car park;
  - that a coal merchant stayed on the wharf.
- **Tooling.** My first pictures and budgets were taken against a stale server. Killing `npx vite preview` left vite
  serving an older build. `tools/grounds/run.sh` now runs vite itself and refuses a busy port. The budget figures
  come from the corrected runs; the pictures do not (see Pictures).
- **Left over:** the before/after picture pairs on both presets, and File 4's dusk. Run
  `W=960 H=540 tools/grounds/run.sh <build> <out> tools/grounds/pairs.json` (and `dusk.json`, with
  `QUERY='?quality=high'` for Balanced) against this branch's build and the base build.
