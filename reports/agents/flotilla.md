# Agent `flotilla`: the garrison's patrol vessels, with the town's crabbers alongside (O-57)

Branch `agent/flotilla`, from `main` at ef30e6b, merged with 40aa643 (Sandquay's west bank), 423d19b (Kingswear's track
plan of 1967) and e1203a9 (the missile batteries). Brief:
`reports/agents/briefs/flotilla.md`. Research: `docs/1967/patrol.md`.

## What was built

| Where | What lies there | Place (e, n), bow | Confidence |
| --- | --- | --- | --- |
| Dartmouth: the Embankment's wall north of the Boat Float's bridge, beside the garrison's post at the station | two crabbers abreast against the wall (pots on the inner, a heap of net on the outer), and outside them **torpedo boat 41**, Project 183 (P 6), her forward twin 25 mm under canvas, her brow onto the outer crabber's deck, the board at its head | patrol (−250.2, 438.6), bow 186°, 12.4 m from the wall | type E; place A |
| Kingswear: the railway's timber jetty, the outer face of its T-head | **submarine chaser 138**, Project 122bis (Kronshtadt), to the face, and two crabbers rafted outside her | patrol (25.0, 175.7), bow 228°, 3.8 m off the face | type E; place A |

The plan is `src/gull/game/flotilla.ts` (`FLOTILLA`, the types' figures `P122`, `P183`, the walls, the beds); the
vessels join `FIXED_AFLOAT_1967` (`src/gull/view/river1967.ts`, kind `flotilla`) and so are solid through the scenery's
`vessels` list, with shapes measured from the drawing (`src/render/afloat/patrol1967.ts`) like every lying vessel but
the cruiser. The crabbers are the moored fleet's own model (`crabber`, now exported from
`src/render/afloat/fleet1967.ts`), with more pots or a net, fenders, and the fleet's far shape.

**Why the crabbers are inside her at Dartmouth.** The game's ground has only 1.4 to 3.3 m under datum at the
Embankment wall's foot, from the Boat Float to Coronation Park (the bake; the 8 m survey has less), and a spring low
water is about −2.4 m. No patrol vessel can lie against that wall and float. So the group lies as crabbers did at a
wall that dries: they sit on the mud at low water (`bed`: the inner from −1.0 m ODN, the outer from −1.65 m; drawn
upright, a new `bed` on lying vessels, `Lying1967.update` and the bake's `vessels` list), and the torpedo boat floats
outside with 0.4 m under her keel at −2.4 m. Her sailors cross two crab boats to go ashore. At Kingswear the jetty's
head has 8 m under datum, so the submarine chaser lies to the jetty and the crabbers outside her: their crews cross
the warship. The board at her gangway covers both (Form 7-K and Form 7-L).

**Life**: washing on a line on each (a striped vest among it), the galley's stovepipe, rope fenders, the brow at
Dartmouth, and the board in the garrison's voice: ТРАП / GANGWAY, ПОСТОРОННИМ ВХОД ВОСПРЕЩЁН (the standard "no entry to
unauthorised persons"; both now keys of `RUSSIAN`, sure of both), then three lines of English forms. No rating: a
figure aboard would be one of the street's people, solid and counted on both presets (see "Left").

**Mother**, once a flight in free flight, within 70 m of either patrol vessel (`PLACE_LINES` in
`src/gull/game/free.ts`, `FLOTILLA_LINE`): "The garrison’s navy, moored to the crab boats. Their sailors need a form
to cross them. The crabs need none." (107 characters.)

**Ensigns**: the occupation's naval ensign on a staff aft, flown in the wind where she lies by `Lying1967` (a pivot
named `ensign`, as the cruiser's), 1.8 and 2.6 times the small boat's cloth. The crabbers fly none, as the fleet's.

## Kept clear of (each held by `tests/gull/flotilla.test.ts` or `afloat.test.ts`)

- Every mooring's swing and trot: none lies within 30 m of the Embankment's wall there, none within 120 m of the
  jetty's head; `afloat.test.ts` passes with the moored fleet still 137 (no mooring moved: the `moorings` list does
  not change).
- The ferries' and river boats' tracks on a summer's day (`afloat.test.ts`), S-197's way out (over 12 m), the
  helicopters' four stations (over 27 + 12 m), the station pontoons' rings (over 30 m), the Boat Float's bridge
  (over 15 m), the jetty itself (no hull point inside either of its rectangles).
- The jets' ceiling: masts 16.5 and 8.6 m over the water, under 26 m ODN at 2.8 m of tide.
- Nothing ashore: the groups are all afloat; nothing stands on the Embankment, the jetty or the wharf, so the crowd,
  the tank's round, the trains' envelope and the parked cars are untouched.

## Draws: what it cost, and what was done about it

The Dartmouth group lies in File 1's opening view (the nest looks north to the station, 141 m off). Measured with
`tools/budget.cjs` on this branch against the same build with `FLOTILLA` emptied (draw calls, then triangles):

| Preset | View | Calls | Triangles | Cap (`budget.e2e.cjs`) |
| --- | --- | --- | --- | --- |
| performance | s05_town_roofs_oblique | 425 → 429 | 3.449 M → 3.456 M | 435 / 3.65 M |
| performance | s08_lower_ferry | 705 → 718 | 3.967 M → 3.983 M | 730 / 4.15 M |
| performance | m1_opening | 585 → **594** | 3.929 M → 3.936 M | **595** / 4.2 M |
| performance | m6_opening | 475 → 475 | 3.867 M → 3.867 M | 520 / 4.05 M |
| performance | x1_garrison_post | 479 → 479 | 3.430 M → 3.430 M | – |
| performance | s06_kingswear_station | 444 → 445 | 3.037 M → 3.049 M | – |
| balanced | s05_town_roofs_oblique | 941 → 954 | 8.414 M → 8.427 M | 1000 / 8.8 M |
| balanced | s08_lower_ferry | 1305 → 1338 | 8.264 M → 8.308 M | 1370 / 8.75 M |
| balanced | m1_opening | 1675 → 1709 | 11.411 M → 11.439 M | 1750 / 11.65 M |
| balanced | m6_opening | 1800 → 1839 | 13.650 M → 13.672 M | 1990 / 13.9 M |
| balanced | x1_garrison_post | 1006 → 1008 | 7.989 M → 7.994 M | – |
| balanced | s06_kingswear_station | 862 → 864 | 6.607 M → 6.632 M | – |

As first built, the performance preset's File 1 opening was at 599, over its cap of 595. Three changes brought it to
594 without a far shape nearer than 350 m: a crabber's deck load goes into the fleet crabber's own kit (`crabber`'s new
`extra`), the patrol vessels' and these crabbers' glass, steel and rubber are drawn in the paint (`Kit.flat`, new in
`src/render/vessels.ts`: windows a dark band, no glass texture), and the pennant number on both bows is one mesh
(`pennant`). Each vessel near to is now two draws (paint, canvas) plus, on a patrol vessel, the board, the pennant and
the ensign. **The cap has one draw left in that view**: the next thing added to File 1's opening on the performance
preset will need a draw found or the cap raised.

Triangles near / far (FLOTILLA_FAR_M, 350 m): torpedo boat 3,991 / 62, submarine chaser 12,611 / 86, crabber 1,435 to
1,473 / 104. Load to the title screen (`tools/measure-load.cjs`, 3 runs, median, the machine shared): 24.4 s without,
18.6 s with: noise; nothing is loaded that was not (no texture but the board's and the pennants' canvases).

## Verified

- `npm run typecheck` 0, `npm run lint` 0, `npm run build` 0.
- `tests/gull/flotilla.test.ts`: 19 of 19 with the trial bake in place; without it 12 pass and the 7 that need the bake
  fail (the bake's list, and the six "is stood on"): they pass once the lead's bake is committed.
- `npm test` after the merges and with the trial bake: 1,719 passed, 2 failed of 1,721 (198 files): the two are
  `keptcolour.test.ts`'s File 4 and File 5 runs, timed out at 67 and 66 s of a 60 s limit with the machine at a load
  of 8 to 10; alone they pass (48 and 47 s), as on `main` (42 and 40 s). An earlier full run had the tank's and File 1's
  long runs time out the same way (all passed alone) and one real failure: `flightArea.test.ts` expects every
  `PLACE_LINES` line on its flight, so Mother's line is now `FLOTILLA_PLACE`, said from the same loop.
- After the last two drawing changes (flat kit, pennant): the plan's 11 tests again, `typecheck`, `lint`, the budget
  above and the pictures.
- Pictures, 960×540, both presets, in `docs/screenshots/flotilla/`: from 40 m over each group, from the Embankment and
  from the jetty's head at 1.8 m, and Dartmouth at −2.3 m (the crabbers on the mud against the wall, the torpedo boat
  afloat outside them). Looked at: the hulls sit at the water, the ensigns stream, the crabbers' sails, pots and net
  heap show, nothing stands through the jetty or the wall.

## The trial bake (after merging e1203a9; `public/geo` restored, not committed)

```
collision-town.i16z: 0 cells of 0.5 m changed since HEAD, in 0 squares of 20 m
collision-north.i16z: 0 cells of 0.5 m changed since HEAD, in 0 squares of 20 m
collision-college.i16z: 0 cells of 0.5 m changed since HEAD, in 0 squares of 20 m
collision-kingswear.i16z: 0 cells of 0.5 m changed since HEAD, in 0 squares of 20 m
collision-castle.i16z: 0 cells of 0.5 m changed since HEAD, in 0 squares of 20 m
collision-harbour.i16z: 0 cells of 2 m changed since HEAD, in 0 squares of 20 m
collision-range.i16z: 0 cells of 2 m changed since HEAD, in 0 squares of 20 m
collision-hill.i16z: 0 cells of 2 m changed since HEAD, in 0 squares of 20 m
collision-creek.i16z: 0 cells of 2 m changed since HEAD, in 0 squares of 20 m
No cell changed.
collision.json: the scenery's "vessels" changed since HEAD: shapes (17 of 27), things (17 of 27)
```

Compared list by list: `cars` 308, `moorings` 137, `boatfloat` 43, `arms` 142, `station` 587, `plant` 139, `battery`
386, the posts and the grids all as on `main`; `vessels` 21 → 27 (the six added after the cruiser, so the shapes after
the first 21 renumber; the 21 old things are unchanged). The two Dartmouth crabbers carry `bed` −1.0 and −1.65.

## Shared files touched (no `// handoff:` was needed)

`src/render/afloat/fleet1967.ts` (`crabber`, `crabberFar`, `farGeometry`, `FarPlan` exported; `crabber` takes `extra`
and `flat`; the fleet draws as before), `src/render/vessels.ts` (`Kit.flat`, off by default), `src/render/afloat/
lying1967.ts` (kind `flotilla`, `bed` and the tide in `update`), `src/render/dart.ts` (passes the water level to it),
`src/gull/view/heightCapture.ts` (`bed` in the `vessels` list), `src/gull/view/river1967.ts`, `src/gull/game/free.ts`,
`src/render/dressing/texts.ts` (two keys of `RUSSIAN`), `reports/backlog.md` (O-57 built, D80). Each vendored change is
marked `// Gull Britannia:`.

## Left

- The bake: the lead's, with this branch (the `vessels` list only).
- File 1's opening on the performance preset has one draw left under its cap (above).
- No sailor aboard (D80 (3)). No brow at Kingswear: the chaser lies against the head's timber.
- The torpedo boat has 0.37 m under her keel at a spring low water of −2.4 m; a lower tide in some file would put her
  on the mud (she has no `bed`: she would be drawn floating).
- The wharf wall at Kingswear was not measured against the track plan for a berth; the jetty's head was used.
- The windows of these six are a dark band, not the glass texture (the price of the draws).
- Everything but the types' published figures is from memory or inferred (`docs/1967/patrol.md`, A).

## For the owner (D80 in the backlog)

1. **The two types**: Project 122bis large submarine chaser (Kingswear) and Project 183 (P 6) torpedo boat
   (Dartmouth). *Recommended: keep.*
2. **Dartmouth's berth**: the Embankment's wall north of the Boat Float's bridge, the crabbers against the wall on the
   mud at low water, the torpedo boat outside them. *Recommended: keep.*
3. **Kingswear's berth**: the railway jetty's T-head, the chaser to the head and two crabbers outside her.
   *Recommended: keep.*
4. A sailor on deck, if wanted, as a fixed figure like the towers' lookouts.

## The lead's pass (15 December)

- **Merged** on `lead/flotilla` from `main` e1203a9, with the garrison's matt paint (`lead/matt-green`: the lorries and
  the tank took the sky's mirror and came out pale blue-green on the performance preset; `MATT_PAINT`,
  `src/render/period/geom.ts`).
- **The bake** (the lead's, committed): no cell changed in any grid; the scenery's `vessels` list 21 to 27, the 21 old
  things as they were, every other list and the posts unchanged; the two Dartmouth crabbers carry `bed` -1.0 and -1.65.
- **Checked**: `npm run typecheck` 0, `npm run lint` 0, `npm run build` 0. Targeted tests with the bake in: `flotilla`,
  `afloat`, `solids`, `motors`, `finish`, `flagsWind`, `ensigns` (7 files, 78 tests) and `flightArea`, `cruiser`, `jets`,
  `helicopters`, `photographs`, `kingswear3`, `garrisonPosts`, `boatfloat`, `survey`, `m1pilot`, `m5pilot`, `m5`, `m6`,
  `trains` (14 files, 236 tests): all passed. The full suite is CI's.
- **Pictures, the lead's own**, 960 by 540 on both presets (15 views each): the Embankment from the quay at 1.8 m
  looking north and south, from a gull's height, from the river, from the air and from File 1's station roof; the
  jetty's head at 1.8 m, a gull's height, the river and the air; each group from the other shore (350 m and more: the
  far shapes); and low water at -2.3 m (the crabbers upright on the mud against the wall, the torpedo boat afloat).
  The two presets agree. The gangway board reads (ТРАП over GANGWAY, the Russian the larger) from the outer crabber.
- **The budget, measured by the lead with the batteries in** (`tools/budget.cjs`): the agent's figures exactly
  (performance: s05 429, s08 718, File 1's opening 594 of 595, File 6's 475; balanced 954, 1338, 1709, 1839). One
  draw under a cap is no margin for the next agent, so the lead found draws: **the Boat Float's bridge**
  (`bridgeFace`, `src/render/boatfloat.ts`) was a mesh and a material for each layer of each face, 24 draws for under
  500 triangles; it is now one mesh a face with the layers' colours on its vertices (the flange and stiffeners 5 cm
  off the web, not 2, so the depth buffer tells them apart). After it: performance s05 **407**, s08 **696**, File 1's
  opening **572 of 595**; balanced File 1's opening 1665 of 1750, s08 1316 of 1370. A bake with the change: no cell
  and no list changed. Pictures of both faces from the basin and the river on both presets: as before.
- **Read**: the plan, the board's six lines, Mother's line (107 characters), the research note. Nothing changed in
  the words.
- **Guide**: a bullet in `CLAUDE.md` for the patrol vessels (the plan, the `bed`, `Kit.flat`, the budget's margin).

