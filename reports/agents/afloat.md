# Afloat: the river of June 1967

Branch `agent/afloat`. The aim: the Dart's water says 1967 at a glance. That means the floating bridge, the Lower Ferry's floats and tugs, British Railways' *Gilberts*, the white river boats at the Embankment and the idle paddle steamers. The piers are those of 1967, and the moored boats are wooden boats of the period. Nothing afloat lies through anything else.

## What a player now sees
- **Higher Ferry**: floating bridge No. 7 in every file, drawn with File 5's model (one model, `buildM5Prop`). Her paddle wheels turn with her way. The prow towards the slip comes down on its chains at a berth. She carries cars in three lanes. File 5 hides the traffic copy and draws its own, so there is only ever one. Her guide cables come from her model, so the traffic's modern cable rods are not drawn for her.
- **Lower Ferry**: a float of about six cars. It has a timber deck, black sides and white tubular rails. Each end has four white posts with a beam and a lattice gate, and the ramps hang on chains. The sides are lettered DARTMOUTH FERRY FLOAT II and hung with tyres. There are no chevrons, no DO NOT / BOARD boards and no radar. The tug *Hauley IV* or *Hauley V* lies alongside. She has a black hull, red boot-topping, a buff strake and a small buff wheelhouse, and her name is on her bows.
- **Passenger ferry**: *Adrian Gilbert* or *Humphrey Gilbert* (17.6 × 4.1 m). She is a long, low black launch with a cream saloon, a small varnished wheelhouse and a buff funnel with a black top. Her name is on her bows. She runs from the covered station pontoon to the Kingswear landing.
- **Totnes boat**: *Cardiff Castle*, white with a black rubbing band and red boot-topping. She has an open deck of benches under a white awning, a varnished wheelhouse on the forward saloon, two cowl ventilators and no funnel. A red R·D·S swallowtail pennant flies at the masthead and a Red Ensign aft. Her name is in black on her bows.
- **Lying still**, all in `FIXED_AFLOAT_1967`:
  - PS *Duke of Devonshire* off Kingswear, File 5's model.
  - PS *Totnes Castle* mid-river off the town, with the sailing school's two-storey shed and washing on a line.
  - PS *Kingswear Castle* laid up in Old Mill Creek: rusty, no people, no smoke.
  - A coaster on the buoys with timber on her hatches.
  - A small tanker alongside the Sandquay walkway.
  - MV *Dartmouth Castle* and MV *Berry Castle* against Town Jetty.
  
  Names are lettered where the research supports them. File 5 hides our *Duke*, and File 6 (at night) hides the two Castles.
- **Piers**: there is no mid-river Riverboat Pontoon, no Low Water Landing, and no walkway left in mid-river or at Noss's marina of 2023. Kingswear's T-head and its passenger pier are gone. Sandquay is reduced to its front walkway (the walkway File 4's Marshal uses is kept). There is a covered timber station pontoon at Dartmouth (21.3 × 9.1 m) and a smaller one at Kingswear, each on a dark green plate-girder bridge. Piles are timber, with green-brown weed up to about 1 m ODN.
- **Moored fleet**: 12 instanced variants.
  - Yachts: pre-war cutters with spoon bows, counters and bowsprits, and 1950s sloops with outboard rudders.
  - Motor boats: wooden cabin launches, a motor-sailer, and crabbers with a wheelhouse aft, a mizzen and pots.
  - The rig at rest: varnished spars, the main furled under a buff or green cover, and the headsail stowed below.
  - Each has a small Red Ensign. Some tow a clinker dinghy. A red burgee flies at the masthead in place of a windex.
  - No sprayhoods, guard wires, GRP or radar arches.
- **Boat Float**: wooden dinghies, open launches and cuddy launches in white, varnish, dark green, red-brown and dark blue, under buff, tan and green canvas.
- **Buoys**: mooring buoys are painted black, red or white. Starboard-hand marks are black, as under the UK's lateral system before 1977. Both are *assumptions* until a 1960s edition of chart 2253 is seen.

## Overlaps (the test `tests/gull/afloat.test.ts`)
- **Before: 25 clashes.**
  - 18 Boat Float boats lying on each other.
  - 1 Boat Float boat in the wall or bank.
  - 6 river boats berthed across their landings. The traffic ignored the piers.
- **After: 0.**
- **What is checked**:
  - Moorings in both their ebb and flood poses, the Boat Float slots, File 3's twelve boats, the *Dorothy May* and the vessels lying still.
  - Against: the piers, the ground above 2.3 m ODN, S-197's hull in File 4, and each other.
  - The river boats at their landings over a whole day.
  - Every ferry track against the vessels lying still.

  `clearMoorings` drops a mooring that clashes. At least 75% of the 1967 moorings are kept.

## Cost (survey views 05, 08 and 10; `renderer.info` over one frame, 640×360)
**Performance (the software default, detail 'low')**, final build:

| View | Draw calls before → after | Triangles before → after |
| --- | --- | --- |
| 05 town roofs | 544 → 434 (−20%) | 3.26 M → 3.09 M (−5%) |
| 08 Lower Ferry | 821 → 710 (−14%) | 3.81 M → 3.58 M (−6%) |
| 10 Dart Marina | 334 → 316 (−5%) | 2.65 M → 2.51 M (−5%) |

**`?quality=high`** (the owner's card defaults to Balanced; these are the highest settings):

| View | Draw calls before → after | Triangles before → after |
| --- | --- | --- |
| 05 town roofs | 1202 → 1181 (−2%) | 10.79 M → 9.84 M (−9%) |
| 08 Lower Ferry | 1561 → 1548 (−1%) | 11.01 M → 10.85 M (−1%) |
| 10 Dart Marina | 851 → 896 (+5%) | 8.66 M → 7.29 M (−16%) |

Within the budget (draw calls up at most 10%, triangles up at most 30%). The modern pontoons, marina arms and walkways that were removed cost more than everything added. Where the fleet's new vessels are in view, they add a few calls.

**Load time** (`measure-load.cjs`, title screen, median): it could not be measured fairly. Four agents shared the four cores (load average 8–18). The same "before" build measured 8.8 s, then 18.1 s, then 38.2 s. Interleaved A/B rounds gave before 18.1 s / 38.2 s and after 28.5 s / 51.0 s. Even the data phase, which this work does not touch, ranged from 1.0 s to 18.7 s. A steadier proxy: building every new model in node (the 1967 ferries, the seven vessels lying still and the twelve moored variants, `tests/gull/afloatModels.test.ts`) takes about 0.33 s. Nothing new animates on the loading screen. **Please re-measure on a quiet machine before merging.**

## Interfaces others need
- `src/render/traffic.ts`:
  - `TrafficView.models?: VesselModels` draws another fleet for the same services. It has `model(kind, …)`, `tug(seed)`, `sync(body, state, slipAhead, dt)` and `ownCables`.
  - It also exports the small helpers `addPerson`, `bench`, `deckHalfOver`, `ensign`, `lettering` and `wake`.
- `src/render/afloat/ferries1967.ts`: `FERRIES_1967`, the models (`tug1967`, `float1967`, `bridge1967`, `gilbert1967`, `rds1967`) and `nameOnHull`.
- `src/render/afloat/lying1967.ts`: `Lying1967` (`.group`, `.hide(names)`). Its vessels are listed in `FIXED_AFLOAT_1967` in `src/gull/view/river1967.ts`. A mission hides one by its `name` in `hiddenVessels`.
- `src/render/afloat/fleet1967.ts`: `VARIANTS_1967`, `MAST_TOP_1967` and `burgeeGeometry`. `BerthedFleet` takes a fourth argument, `era`.
- `src/gull/view/river1967.ts`:
  - The pier rules: `piers1967`, `ferries1967`, `STATION_PONTOON`, `KINGSWEAR_PONTOON`.
  - The geometry: `hullsOverlap`, `hullClash`, `afloatClashes`, `mooredPoses`, `clearMoorings`.
  - `FIXED_AFLOAT_1967`.
- `tests/gull/riverData.ts`: loads the real `public/geo` in node for tests.

## Edits outside my files (all marked `// handoff: (afloat)`)
- `src/render/dart.ts`:
  - Today's grey college training boats are left out in 1967.
  - `ferryStates` gets the piers, so the boats lie alongside.
  - `FERRIES_1967` and `Lying1967` are wired in `buildFerries`, and `lying.hide(hideVessels)` is called in `update`.
  - `BerthedFleet` gets the era.
  - Mooring buoy colours, and black starboard-hand marks in 1967.
- `src/gull/game/m5.ts`: `'PS Duke of Devonshire'` added to `hiddenVessels`.
- `src/gull/game/m6.ts`: `'MV Dartmouth Castle'` and `'MV Berry Castle'` added to `hiddenVessels` (the river boats are laid up for the night).
- Vendored code I own for this task, marked `// Gull Britannia:`:
  - `src/render/traffic.ts`, `src/render/berthed.ts`, `src/render/boatfloat.ts` and `src/render/pontoons.ts`.
  - `src/sim/env/traffic.ts`: services, sizes and labels of 1967, and no steamer sailings before 1985.
  - `src/sim/env/ferries.ts`: piers passed through.

## How it was verified
- `npm run typecheck`, `npm run lint` and `npm test` pass. Tests went from 489 in 48 files to 500 in 50 files. The new files are `afloat.test.ts` (7 tests) and `afloatModels.test.ts` (4 tests); `era1967.test.ts` was updated.
- `afloat.test.ts` also checks that no fixed walkway stands out in deep water except Sandquay's two, which File 4 uses.
- Each model is checked for broken vertices and kept within a triangle budget. No. 7's names must not clash with the traffic view's, her prow must lower towards the slip, and her wheels must turn under way.
- Screenshots at 960×540 (JPEG, quality 82), at the default (software) quality and again with `?quality=high`, are in `docs/screenshots/1967/afloat/` and `docs/screenshots/1967/afloat/high/`. They cover survey views 01, 05, 06, 08–14 and 16, and close-ups c01–c16. Survey 11, c14 and c16 were retaken after the last fix.
- Locally: build, `npm run bake:collision`, build, then `npm run e2e -- --only missions.e2e`: **111 of 111 passed**. The baked grids are not committed, and **a bake is needed on merge**, because fixed piers were removed (the Low Water Landing, Kingswear's T-head approach and passenger pier, Sandquay's arms, Noss's pier and marina walkways, the mid-river walkway).
- CI on the branch: green (run 46971939209 on 71a0e77; later pushes are checked in the hand-back).

## Decisions for the owner
- No. 7 is white over green, as File 5 draws her. A mid-1960s card shows her grey over red oxide, which would suit June 1967 a little better.
- The *Gilberts*' colours (black hull, buff funnel) are BR's livery before 1965, an assumption.
- The buoyage of before 1977 is an assumption, and the yellow ship buoys MS1–MS5 are of today. Do we keep them?

## What is left
- In detail 'low' (software), moored boats beyond 150 m are a plain white prism with a mast. Hull colours are seen only close to.
- The float's lettering is small and low on her side. It reads only close to.
- Kingswear's girder bridge is heavy close up. Its height could come down.
- The floating station pontoons and their roofs are not solid to the gull, because only fixed scenery is baked.
- Town Jetty's river strips are probably the 1986 widening. They are fabric's quay ground and are kept.
- The cars on the ferries' decks are the shared car shapes (`src/render/carShape.ts`), and close to they look modern. That belongs to whoever owns the street's cars.
- The *Duke of Devonshire* is File 5's simple model: no bridge, boats or davits. She could be built up like the other paddlers.
- At the Lower Ferry's survey view (08) neither unit was in frame at that moment; c02 and c16 show them.
