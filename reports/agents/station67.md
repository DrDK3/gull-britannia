# Agent station67: Kingswear station as it stood in June 1967

The owner: "The train station and platform area are not drawn correctly" and "Kingswear is still very inaccurate". The
record of what stood there, item by item with its source and its mark (V, E, A), is `docs/1967/kingswear-station.md`.
Pictures, before and after on both presets (960×540): `docs/screenshots/station67/` (`<view>-<low|high>-<before|after>.jpg`).

## What was wrong (from the before pictures)

- The booking office's road front was a cream box with dark slots for windows and no doors you could read; the platform
  side had no openings at all.
- The platform was one flat grey top with a heavy white kerb drawn as 41 separate meshes along every edge, faces of
  nothing in particular, no ramp, no paving, no number.
- The canopy's piers were plain green posts; its soffit a flat sheet.
- The footbridge of 1895 was a block in the baked grids from its deck to the yard over five roads: no gull could fly
  under it, nor a ride on a train pass beneath it.
- Seats, lamps, barrows, the water crane and the platform's eleven people stood on the rail's level plus 0.92 m, up to
  0.28 m in or over the drawn paving.
- "Ghosts of lifted sidings" painted on the cinders, though no road at Kingswear is known to have been lifted by 1967.

## What changed

- **Booking office** (`buildBookingOffice`, `BOOKING_OFFICE`, `src/render/landmarks67/kingswear.ts`), after list entry
  1308783: boarded walls on a rendered plinth, hipped corrugated roof 0.45 m over the walls with its cornice, two rendered
  stacks, ten openings to the road (eight tall two-light casements with bars, architraves and aprons, two pairs of
  panelled and glazed doors under fanlights), eight to the platform (six casements, two doors on the platform's level),
  the flat wooden canopy over the doors with its zigzag fascia and boarded soffit, the BRITISH RAILWAYS / KINGSWEAR
  STATION board as before (words only, no emblem), and the garrison's board СТАНЦИЯ / КИНГСУИР over KINGSWEAR, the
  Russian larger. Walls, roof, stacks and the canopy's roof are solid as before; joinery, boards and signs are
  `landmark-fine`.
- **Platform** (`src/render/landmarks67/kingswearPlatform.ts`, new): coursed stone faces on both running faces, stone
  coping 0.6 m deep and 0.15 m proud with its joints (solid, as the white kerb it replaces was: without it the grids'
  edge of the platform came in by a cell and trainShed's paving test failed) and a 0.12 m white edge line, paving in two shades under the shed
  and the canopy, a 5 m ramp at the north end (solid; clear of every road by more than the end's own corner and of the
  signals), and a back-to-back platform number board (1 and 2). The vendored white kerb meshes are no longer drawn at
  Kingswear (`src/render/railway.ts`).
- **Canopy** (`src/render/railway.ts`, drawing only): lattice piers (two flat bars laced, base, capital, beam, braces),
  a paler boarded soffit with joints. Its solids are unchanged.
- **Footbridge** (`footbridgePlan`, `FOOTBRIDGE_FORM`, `buildFootbridge`, `src/render/landmarks67/kingswearYard.ts`):
  two lattice girders on two braced trestles with stone footings, a stone landing in the bank and a stair to the shore.
  Drawn in `landmark-fine` (not baked) and solid by a plan with the air under it, the shed's mechanism: the plan's boxes
  join the bake's `station` list (tag `roof`), its trestle legs and landing legs are posts. Deck 9.6 m, girders' foot
  9.05 m, 4.8 m over the rails it crosses. It stood in 1967 (built 1895, still standing: V).
- **Feet on the drawn platform**: `kingswearPlatform`'s level is now `platformLevel` (the drawn top), so seats, lamps,
  barrows and people stand on the paving.
- **Ground paint**: the ghosts of lifted sidings are taken out (`src/render/ground67/paint.ts`).
- **A ride under the bridge**: `Mission.offTheTrain` now also reads roof-tagged scenery solids whose underside the
  riding gull would meet, so a gull on a carriage's roof is hopped over the footbridge as it is over a grid's block.

Nothing was changed of the rails, turnouts, signals, timetable, GARRISON_POSTS, the permits barrier, St Thomas's lookout,
the goods shed, the wharf jetty or the survey stations; nothing new stands between the gate, the platform and the ferry
slip, nor near the flotilla's vessels at the jetty's head (the nearest new thing, the footbridge's shore stair, is
about 150 m from them).

## Interfaces

- `footbridgePlan(ground) → { boxes: BridgeBox[], posts }`, `FOOTBRIDGE_SOLIDS` (filled when the landmarks are built),
  `FOOTBRIDGE_FORM` (`kingswearYard.ts`).
- `buildPlatformDetail(kit, features, frame, top, ground, buildings, signs) → { edges, ramp }`, `platformEdges`,
  `platformRamp`, `PLATFORM_FORM` (`kingswearPlatform.ts`).
- `buildBookingOffice(kit, ring, ground, top, signs, platformTop?) → { front, platform, doors }`, `BOOKING_OFFICE`.
- `buildKingswearRailway(..., street?, buildings = [])` takes the buildings' rings (to tell a platform's wall from its
  face).

## Every handoff (outside the brief's files)

- `tests/gull/landmarks67.test.ts`: the 1967 landmarks' triangle cap 43,000 → 46,000 (`// handoff:`): main stood at
  42,288 and this work adds about 2,800 after its flat faces were cut to two triangles each (it was 10,000 before).
- `src/gull/game/mission.ts` `offTheTrain`: roof-tagged scenery solids end or hop a ride as the grids do (`// handoff:`).
- `src/gull/view/heightCapture.ts`: the footbridge's plan joins the bake's `station` list (`// handoff:`).
- `tests/gull/sceneryPlans.ts`, `tests/gull/trainShed.test.ts`: the tests' town plans the same boxes; the station list's
  count is the shed's and the bridge's (`// handoff:`).
- Vendored, marked `// Gull Britannia: (station67)`: `src/render/railway.ts` (no per-edge kerb at Kingswear; lattice
  piers; soffit), `src/render/ground67/paint.ts` (no ghosts), `src/render/dressing/texts.ts` (the two Russian words'
  glosses), `src/render/landmarks67/index.ts` (the platform's top and the buildings handed to the railway).

## Verification

- `npm run typecheck`: exit 0. `npm run lint`: exit 0 (after the merge of main at d86c698).
- Before the bake (merged): station67, trainShed, kingswear 1–5, platformFolk, flotilla: 78 pass, 3 fail, all three on
  the bake (the `station` list's count 587 against 672, and the flight under the bridge).
- Trial bake, then the whole of `npm test` on it: 1,745 of 1,748 in 200 files (1,689 s). The three failures, all mine,
  then fixed: the landmarks' triangle cap (above), the deck landing (the test flew across the 1.9 m deck and the look
  missed it: it now comes in along the span) and trainShed's paving test at the platform's edge (the kerb's removal;
  the coping is now solid). Second trial bake with those fixes, then station67 (9 of 9), trainShed, landmarks67,
  kingswear 1–5, platformFolk, trains, trainsPilot, carriage, ground/courses, solids, m5pilot, strangerFinishes5,
  keptcolour, flotilla, garrisonPosts: 176 of 176 in 19 files (102 s). `public/geo/` restored; not committed.
- Budget (`tools/budget.cjs`, main d86c698 against this branch merged):

| View | Preset | Calls main → branch | Triangles main → branch |
| --- | --- | --- | --- |
| s06_kingswear_station | balanced | 855 → 834 | 6.62 M → 6.68 M |
| g2_kingswear_yard | balanced | 850 → 829 | 6.44 M → 6.49 M |
| m1_opening | balanced | 1676 → 1676 | 11.46 M → 11.52 M |
| m6_opening | balanced | 1844 → 1844 | 13.70 M → 13.76 M |
| s06_kingswear_station | performance | 441 → 420 | 3.05 M → 3.08 M |
| g2_kingswear_yard | performance | 447 → 426 | 2.85 M → 2.88 M |
| m1_opening | performance | 576 → 576 (cap 595) | 3.94 M → 3.97 M (cap 4.2 M) |
| m6_opening | performance | 475 → 475 | 3.87 M → 3.89 M |

  Measured before the last trims (flat faces as two triangles; the coping solid), which take triangles off and add no
  mesh. Every addition joins `landmark-details` or `landmark-fine`; the 21 fewer calls at Kingswear are the vendored kerb's
  meshes. The railway landmarks are under 75,000 triangles and the booking office under 8,000 (`station67.test.ts`).
- Pictures: `docs/screenshots/station67/`, both presets, before (main before this work) and after, from the platform at
  1.8 m (three), the road before the booking office, a gull's height over the river and the yard, and three of the
  footbridge. No picture from a carriage's window: no train stands at the platform at the pictures' clock.

## What the bake must change

`collision.json`: the scenery's `station` list gains the footbridge's 85 boxes (587 → 672 things; 5 of 62 shapes),
and `posts` 202 → 208 (the trestles' four legs and the landing's two). The grids (`bake:diff`, second trial):

- `collision-kingswear` (0.5 m): 993 cells in 22 squares. Under the footbridge, the block gone: (160, 220) 246 cells
  down 7.46 m, (180, 200) 244 down 7.15, (180, 180) 123 down 7.05, (200, 180) 117 down 6.49, (160, 200) 15 down 7.20,
  (180, 220) 3 down 7.17. The ramp at the north end: (200, 240) 86 cells up 1.23 m, (200, 220) 16 up 1.24. The booking
  office's new roof, overhang, stacks and canopy: (20, 60) 76 cells up 5.16 / down 4.29, (40, 60) 17 up 4.33. Along the
  platform's faces a handful each (1 to 13 cells, down about 1.1 to 1.5 m: the coping is a little narrower than the
  kerb in places).
- `collision-harbour` (2 m): 101 cells in 15 squares, the same places.
- Every other grid: no cell. The `-cover` and `-drop` of Kingswear changed with it: commit every file the bake changes.

## Still wrong, and left

- The back siding's end climbs the bank (its rail at 5.2 m at the end): kingswear6's track, not touched.
- Today's outlines 3346 (a small building beside the booking office) and 3355 (over the buffers, the hotel's covered way)
  are drawn as the town's builder draws them.
- The platform side's openings, the paint, the surface and where seats and numbers stood are assumed (no photograph of
  the 1960s reached).
- The flight under the bridge and the station list's count (station67, trainShed) fail until the lead bakes.
- No picture from a carriage's window.

## For the owner to decide

- **D90**: the footbridge's form. Drawn as lattice girders on braced steel trestles at a 9.6 m deck; whether its
  girders were lattice or plate and its height are not recorded.
- **D91**: the platform's finish. Stone faces and coping, a white edge line, paving under the roofs and tarmac beyond
  are assumed from British Railways' practice; a photograph would settle it.
- **D92**: the booking office's platform side. Six windows and two doors are assumed; the list entry does not describe
  it.
- **D93**: the ghosts of lifted sidings are taken out because no lifting by 1967 is known; if the owner has a source for
  one, it can come back under that road alone.

## The lead's pass (16 December)

- **Merged** on `lead/o19-station`, on top of the market's branch (`main` 65bd27c now): no conflict. Read: the report,
  the research note, every handoff (`Mission.offTheTrain`, the bake's `station` list, the tests' scenery plans, the
  triangle cap, the vendored railway and ground paint) and every new word: BRITISH RAILWAYS / KINGSWEAR STATION on the
  road front; the garrison's СТАНЦИЯ / КИНГСУИР over KINGSWEAR, the Russian the larger; KINGSWEAR on the platform's
  board; the platform's numbers. No emblem, no brand, no name of a person.
- **Baked** (lint, build, `bake:collision`, `bake:diff`, build): exactly the agent's trial. `collision-kingswear` 993
  cells in 22 squares of 20 m: under the footbridge down 6.5 to 7.5 m in six squares (the block gone), the ramp at the
  north end up 1.2 m, the booking office's roof, stacks and canopy, and one to thirteen cells along the platform's
  faces; `collision-harbour` 101 cells in the same places; posts 202 to 208; the scenery's `station` list 587 to 672
  things. No other grid and no other list.
- **Checks** (each to a log, by its exit code): `npm run typecheck` 0, `npm run lint` 0, `npm run build` 0; 28 test
  files one at a time on the bake, all 0: station67 (9), trainShed, landmarks67 (under the cap of 46,000 with the market
  merged), oldtown, kingswear, kingswear2 to kingswear5, platformFolk, carriage, solids, garrisonPosts, permits,
  lookouts, monuments, survey, photographs, market, tideMask, trains, trainsPilot, flotilla, keptcolour, townsfolk,
  m5pilot, strangerFinishes5, peopleTown.
- **Pictures** (mine, with a free camera and no gull in the frame, 960×540, both presets; the higher preset kept as
  `docs/screenshots/station67/lead_high_*`): Fore Street at 1.8 m before the booking office; the platform at 1.8 m
  under the canopy and under the shed; the platform's far end to the footbridge; from the footbridge's deck; from
  under it on the platform; from a gull's height over the bridge and over the yard. The building reads as a boarded
  railway office with its casements, doors and toothed canopy; the platform as paved stone with a white edge; the
  bridge as an open lattice with the sky through it.
- **The platform roads' beds** (after the station went to `main`, on `lead/polish-dec16`): the track bed under the
  shed was drawn as paving slabs, and a picture from beyond the gable showed why and how far: the ground's rule for a
  yard beside a house (`src/render/ground67/mask.ts`) takes the island platform's outline for a house and lays flags
  or tar for 4 m round it. Platform 1's bed was paved on the platform's side from the shed to 103 m from the buffers,
  and platform 2's on both sides for 67 m. Two ground areas (`kingswear-platform-1-road`, `kingswear-platform-2-road`,
  `src/render/ground67/areas.ts`) lay ash along both roads from the buffers to the yard's own ground; platform 2's
  reaches under the retaining wall, because the bank the 4 m grid leaves at the wall's foot, pale beside a dark bed,
  showed its foot as a row of teeth. Drawing only: no bake. `tests/gull/station67.test.ts` holds both beds.
- **Still wrong, seen in the pictures**: a
  knot of the street's people stands on the yard's cinders beyond platform 1's road (they were there before, 2.6 m and
  more from every road by rule), and from the platform they read as passengers waiting in the goods yard; the bridge's
  deck is a plain brown plank with no boards drawn.
