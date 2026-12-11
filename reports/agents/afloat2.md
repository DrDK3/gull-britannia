# Agent afloat2 (backlog O-9, review finding T-9, owner decision D4)

Branch `agent/afloat2`, from main d6d5550, merged with main 0e4bf2b (the jets' lamps; no conflict). The research, with sources and how sure each point is, is
`docs/1967/moorings.md`; the pictures are in `docs/screenshots/afloat2/`; the picture steps and runners are in
`tools/afloat2/` (`node tools/afloat2/mk.cjs views|tide|deck`, `bash tools/afloat2/run.sh <url> <out> <steps> [query]`).

**The bake is not committed** (the brief's rule). The game only plays and shows the new fleet and the new Sandquay once
the lead has baked: until then the browser's moorings come from the old list. With the bake, every test passes; without
it, `solids.test.ts` fails "as the bake has them" (see "Tests").

## What a stranger sees

From the air, the harbour is no longer a field of white hulls and pale masts in even rows heading one way.

- **A mixed fleet** of 21 period types (`src/gull/game/fleet67.ts`, drawn in `src/render/afloat/fleet1967.ts`): gaff
  cutters in black, green and white; Bermudan sloops in blue, varnish, grey and white; a cream yawl; a red ketch;
  varnished and green motor launches; a motor-sailer; three crabbers (blue, red, green) with wheelhouses and pot gear;
  varnished and white dinghies alone on moorings; a blue day-boat; the college's grey pinnace; and the garrison's two.
  Masts are varnished or dark, none pale, and their tops range from 10.8 to 12.8 m in a 10 m model. Lengths run from
  under 4.5 m (dinghies) to over 12.5 m (the big cutters).
- **Placed by the river's own sense** (`planFleet`): working boats and launches toward the town (the Mooring area
  below the Embankment), yachts off Kingswear and above the ferry, small craft in the shallows. No two boats within
  24 m alike. About one trot berth in sixteen left empty, six pairs rafted up, dinghies alone on their own buoys.
- **40 boats in the harbour swing** to a single buoy and come round when the tide turns, each at her own pace, a
  dinghy astern coming round with her. From the Lower Ferry and from Kingswear, a player sees them lying to the
  stream and turning.
- **Sandquay is a boatyard.** The apron that held about twenty-five pale cars in rows now holds three boats in cradles
  (a black gaff cutter of 9 m, a green launch of 7.5 m, a blue day-boat under a tarpaulin), spars on trestles, a stack of
  upturned dinghies, oil drums, a baulk of timber, and five period vehicles parked where a yard would have them
  (a Morris Minor, a Rover, a Bedford van, a flatbed lorry with a dinghy on it, an Anglia).

Pictures, 960×540, before (origin/main d6d5550) and after, default preset and `?quality=high`:

| View | Before | After |
| --- | --- | --- |
| The review's t38: above the higher ferry | `before/r38_higher_ferry.jpg` | `after/r38_higher_ferry.jpg` |
| The review's t06: over the station roofs | `before/r06_station_roofs.jpg` | `after/r06_station_roofs.jpg` |
| The review's t39: Sandquay | `before/r39_sandquay.jpg` | `after/r39_sandquay.jpg` |
| The Embankment, low | `before/v1_embankment.jpg` | `after/v1_embankment.jpg` |
| The Lower Ferry | `before/v2_lower_ferry.jpg` | `after/v2_lower_ferry.jpg` |
| Off Kingswear | `before/v3_kingswear.jpg` | `after/v3_kingswear.jpg` |
| Sandquay's yard, close | `before/v4_sandquay_yard.jpg` | `after/v4_sandquay_yard.jpg` |

The same with `-high` in the name for `?quality=high`. The turn: `after/t2_lower_ferry_{a_ebb,b_turning,c_flood}.jpg`
(and `t1_trots_embankment_*`, from farther off). On the garrison launch as she swings, from the chase camera:
`after/d{1,2,3}_on_deck_*.jpg`. The river turns half round behind her, and the gull stays standing at the same spot on her
cabin roof. The after pictures were taken on the trial bake.

## The fleet by area

`moorings1967` (`src/gull/view/era1967.ts`) plans 137 boats, where main had 168:

| Area | Boats | Swinging | Rafted pairs | Of which yachts |
| --- | --- | --- | --- | --- |
| Mooring area (DHNA), below the Embankment ("town") | 17 | 8 | 1 | 8 |
| Kingswear Trots, mid-river below the ferry ("mid") | 16 | | | 8 |
| Kingswear Trots, off Kingswear and above ("kingswear") | 67 | | | 42 |
| (Kingswear Trots together) | 83 | 32 | 5 | |
| Upriver: Noss (33, was 51) and Distins (4, was 5) ("upper") | 37 | all | | 22 |

The harbour has 100 boats, 40 of them swinging. Noss has fewer boats than before, because each now needs her whole
circle clear. About 23% of the boats are pale (white or cream; 31 of 137), and the test holds that share under 30%.

## The swingers

- **How many and where.** 40 in the harbour: 8 in the Mooring area below the Embankment and 32 on the Kingswear side
  (off the Lower Ferry, mid-river and off Kingswear), plus every boat at Noss and Distins (37) as before. `chooseSwingers`
  (`src/gull/view/river1967.ts`) takes only harbour trot boats, never a rafted pair or the requisitioned yacht. It
  prefers small craft, then the garrison's, launches and naval boats, then yachts under 9 m, and may move up to two trot
  boats off their berths to make room.
- **Proof their circles are clear.** `tests/gull/afloat.test.ts`, new test "swings every boat on a single buoy right
  round…": each swinger is taken right round in 24 steps (`swingPoses`, her dinghy astern included) and checked against
  the river's obstacles (piers, pontoons, the submarine, structures), the fixed boats (`FIXED_AFLOAT`), the Boat Float,
  ANNEX_A, the Dorothy May, the ferries' tracks over a whole day (every 30 s from 06:00 to 20:00), every other swinger's
  circle and every trot boat's sweep (surge 0.7 m, sheer 4°). The result is 0 clashes. The older river-boats test now
  uses the swing poses for swingers.
- **Deterministic.** The plan is seeded (`Rng(1967)`), the swing is the movers' rule (`MooringMovers`), and both are the
  same on both presets. `tests/gull/fleet67.test.ts` holds the plan.
- **Drawn where the game has them, every frame.** `src/render/dart.ts` posed the moored boats on a 2 s tick, so a gull
  standing on a turning boat would have seen her feet slide. Now the boats are posed from the game every frame, and
  only the buoys and berths keep the slow tick.

## The garrison afloat

Nothing armed, and nothing that fires.

- **Harbour launch "07"** (garrison-launch): grey, with a red band at her sheer, a searchlight, a larger naval ensign
  (white, a blue band at the foot, a red star) and her number on the bows. She swings off the Embankment at
  (−67, 338.8).
- **A requisitioned yacht** (requisitioned): a sloop with a number painted on her bow, the naval ensign, and the crew's
  washing on a line along her guard rail. She lies on the Kingswear Trots at (24.6, 775.4).

Both are well clear of Sandquay. Assumed about agent garrison's work: its report was not on its branch when I looked.
I took its boom at about (−192, 1176), its picket boat at about (−186.5, 1213), and its posts at about
(−340…−352, 1170…1191). My craft are in the harbour, far from all of them, and the Sandquay apron is clear of the posts.
If its picket boat lands elsewhere, `GARRISON_AFLOAT` in `fleet67.ts` is where mine are placed.

## Sandquay's yard

`src/render/sandquay67/plan.ts` (`APRON`, `APRON_BOATS`, `APRON_SPARS`, `APRON_DINGHIES`, `APRON_DRUMS`,
`APRON_TIMBER`) and `apronYard` in `src/render/sandquay67/index.ts`. The cars are `PARKED` in
`src/render/layout67/carparks.ts`, in place of the car rows. Everything sits inside the apron's aisle island, 6 m or more
from File 4's footway, and the cars stand clear of buildings on ground of about 3.6 to 5.7 m. The cradled boats' masts
are posts (`HARD_POSTS`, through `gatherPosts`). The laid-up yachts in the north yard now take a sailing yacht's model
only (`kind === 'yacht' && berth`), which changes a little of the grid by File 4's ground at (−300…−320, 1160…1180).
File 4's scripted flights pass on the trial bake.

## The tallest mast top

The tallest masthead is a black gaff cutter of 12.4 m on the Kingswear Trots at (9.5, 934.7): 15.1 m above the water,
about **18.1 m ODN** at the highest water. `MAST_CEILING_ODN = 26` (`fleet67.ts`) is held by `fleet67.test.ts` for every
type, and `jets.test.ts` now holds every aircraft's lowest point at 5 m or more over that ceiling, so more than 10 m over
any mast, wherever it passes within 25 m of a mooring. The lowest is 6.4 m over the ceiling.

## Budget and load

`node tools/budget.cjs` on origin/main d6d5550 (before) and this branch on the trial bake (after), at 960×540
on the software renderer. Draw calls, and triangles in millions:

| View | Balanced calls | Balanced tris | Performance calls | Performance tris |
| --- | --- | --- | --- | --- |
| s10_dart_marina | 775 → 755 | 6.37 → 6.23 | 356 → 342 | 2.74 → 2.72 |
| s11_trots_midriver | 983 → 962 | 6.93 → 6.83 | 498 → 500 | 3.33 → 3.31 |
| s17_noss_river | 679 → 647 | 4.55 → 4.45 | 301 → 292 | 1.95 → 1.93 |
| s08_lower_ferry (the nearest harbour view, and the capped one) | 1383 → 1363 | 9.05 → 8.98 | 695 → 697 | 4.45 → 4.44 |

Every view stays under the caps (balanced 1,370, performance 730). The near boats now draw as one batch per material,
holding every variant's near and far models (`BerthedFleet`, `src/render/berthed.ts`): `berthed-boats` fell from 32 to
4 calls in balanced (98 k to 31 k triangles), and the far `moorings` from 39 k to 26 k triangles. `sandquay67` rose
from 11 to 16 calls (25 k to 40 k triangles: the yard). Geometry memory is 263.3 → 262.2 MB (balanced) and
238 → 239.3 MB (performance). Game JavaScript per frame went 5.9 → 5.6 ms (balanced) and 5.9 → 5.8 ms (performance).

Load to the title screen (`node tools/measure-load.cjs <url> 3`, median of 3, default preset): **12.2 s before,
12.1 s after** (data 1.68 → 1.73 s, scene 7.29 → 7.63 s, collision 7.45 → 7.79 s). The runs vary by about a second
here.

## The trial bake

Build, `npm run bake:collision` (34 s), `npm run bake:diff`, build, `npm test`. Then `git checkout -- public/geo`.

- **Grids:** 522 cells in all, all at Sandquay.
  - `collision-north`: 464 cells in 7 squares of 20 m: (−260, 1000) 242 cells, up to 12.92 m (the cradled cutter);
    (−260, 1020) 107; (−260, 980) 37; (−280, 1040) 36; (−300, 1180) 15 (+4.88 / −9.48, the north yard's laid-up
    yachts); (−320, 1160) 14; (−320, 1180) 13.
  - `collision-harbour`: 58 cells in the same squares, at 2 m.
  - The town, college, Kingswear and castle grids are unchanged.
- **Lists:** cars 306 → 295; moorings 172 (56 swinging) → 141 (77 swinging); posts 167 → 168.

## Tests

Main had 126 files and 1,170 tests; this branch has 127 and 1,180 (the new `tests/gull/fleet67.test.ts` has 9, and `afloat.test.ts` one more: the swing right round).

- `npm run typecheck`: exit 0. `npm run lint`: exit 0.
- `npm test` **on the trial bake**: 127 files and 1,180 tests, all passing (after the fixes to `solids`, `moorings` and
  `jets` above). That includes every scripted flight in `tests/gull/m*pilot.ts`, File 4's among them.
- `npm test` **on the committed (old) bake**: 1,178 passing and 2 failing, both in `solids.test.ts`. They are
  "as the bake has them, are the ones the plans park" (the cars: the bake still holds the old rows) and "lie to the
  ebb or the flood…" (the plans now give the new fleet, so the old list's swinger is not in the world). Both pass once
  the lead bakes, and CI on this branch fails on them until then.

## Handoffs

- `src/gull/view/heightCapture.ts`: imports `HARD_POSTS` from `src/render/sandquay67/index` and adds them in
  `gatherPosts`, so the cradled boats' masts are posts.
- `tests/gull/jets.test.ts`: reads the bake's moorings and holds every aircraft 5 m over `MAST_CEILING_ODN` near them.
- Vendored code, marked `// Gull Britannia:`: `src/sim/env/trots.ts` (`mooringTrot`), `src/app/geoLoader.ts` (the
  moorings' `v`, `sw` and `rf`), `src/render/dart.ts`, `src/render/berthed.ts`, `src/render/afloat/fleet1967.ts`,
  `src/render/sandquay67/*`, `src/render/layout67/carparks.ts`.
- Tests changed for the new fleet: `tests/gull/solids.test.ts` (its moored yacht is a trot sloop), `moorings.test.ts`
  (fewer trot boats: more than 50), `sceneryPlans.ts` (plans through `moorings1967`).

No change to `movers.ts`, `mission.ts`, `game.ts`, `moverShapes.json` or `view/moverShapes.ts`.

## What is left

- **The bake.** The lead must bake (build, `bake:collision`, build, `npm test`) for the fleet and the yard to play.
- Noss has fewer boats (51 to 33), because each now needs her whole circle clear.
- The two boats of a rafted pair sheer each on her own, so in a strong stream they can open a little.
- The old laid-up yachts' masts in the north yard are not posts, as before.
- The `t1_trots_embankment` pictures are too far off to show the turn well. `t2_lower_ferry` shows it.

## For the owner

1. **Is 40 swinging boats in the harbour about right?** More would mean thinning the trots further. I recommend
   keeping 40: the turn reads from the Lower Ferry and from Kingswear, and the trots still look like the river's trots.
2. **Should Noss keep its thinner fleet (33), or go back toward 51 on trots?** I recommend keeping it swinging and
   thinner: it is outside the play area, and swinging boats are what was there.
3. **Should the garrison's launch carry a deck gun under a cover?** I recommend not: the brief says nothing that
   fires, and the searchlight and ensign read well enough.
