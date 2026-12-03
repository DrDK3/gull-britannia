# Dressing: who is in charge, and what year it is

Branch `agent/dressing`. This work is drawing only: one group named `dressing` with two meshes, built once at load. Nothing in `src/gull/game/` changed.

## What a player sees

- **The garrison's paperwork.** Glazed order cases from the Military Kommandatura at:
  - the Guildhall
  - the Market
  - the Lower Ferry
  - Kingswear ("TRAVEL BEYOND NEWTON ABBOT")
  - an Anti-Gull order case on the North Embankment

  There are also these posters:
  - "HAVE YOU SEEN THIS GULL?"
  - DO NOT FEED THE GULLS / НЕ КОРМИТЬ ЧАЕК
  - crumbs
  - ration
  - queue
  - carbon copies
  - lights out ("Wireless sets included. Gulls are presumed to be asleep.")
- **Banners.**
  - A 36 m banner on the College (ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ).
  - A tall МИР / ТРУД / ЧАЙ banner.
  - A Guildhall banner.
  - An Embankment banner that reads from the river.
  - A welcome banner strung on two poles over the way up from the Kingswear slip, at lorry height: ДОБРО ПОЖАЛОВАТЬ / WELCOME TO THE / SOUTH-WESTERN DISTRICT.
  - Garrison flags on the College poles.
- **Checkpoints.** There are three, at the Lower Ferry, the Kingswear slip and the North Embankment. Each has:
  - an empty sentry box with red and white slats, a mug, a stool and a folded newspaper;
  - a barrier raised at 80°;
  - a board reading "HALT! PERMITS, PLEASE." (one of the garrison's two allowed shouts);
  - a ПЕРЕРЫВ / AT TEA card.

  The checkpoints also have loudspeaker poles, and there are queue posts and ropes at the Guildhall.
- **British officialdom.** The Borough Council's gardens byelaws, "keep off the grass", deckchair hire, a dog licence at 7s. 6d., the harbour speed limit ("Persons feeding gulls from the quay will be spoken to."), tide tables, the regatta (24, 25, 26 August), the parish flower show, a jumble sale, and British Railways fares and a ferry notice.
- **1967 at street level.** Chalk boards with prices in old money. Enamel plates. A baker's delivery bicycle. Milk bottles on doorsteps. Coal sacks. Crab pots and nets on the quays. Cinema bills for three made-up films: TEA FOR FORTY, THE THIRD CARBON and NIGHT FERRY.
- **From the air.**
  - About 40 deckchairs in rings round the bandstand in the Royal Avenue Gardens.
  - GULLS / KEEP OFF / BY ORDER painted 13 × 14 m on the Boatel roof. It reads from the river and the air.
  - The banners.

Every text is in `src/render/dressing/texts.ts`, and also listed in `docs/1967/dressing.md` with a table of where everything goes. The Russian is limited to the checked list `RUSSIAN` in texts.ts, and a test enforces that.

## Code

| Path | What it does |
| --- | --- |
| `src/render/dressing/texts.ts` | Every face: its voice, style, size, lines, and whether it is read in flight |
| `src/render/dressing/plan.ts` | Where things go, with no DOM. Finds a wall or ground spot near each anchor, keeps clear of buildings, carriageways, water and `KEEP_CLEAR` |
| `src/render/dressing/atlas.ts` | Packs and paints the faces into one 2048 × 2048 canvas atlas, using system fonts only |
| `src/render/dressing/build.ts` | `buildDressing({buildings, roads, ground, surfaceAt?, low?}) → {group, stats}` |
| `tests/dressing/texts.test.ts`, `tests/dressing/plan.test.ts` | 15 tests (see Verification) |

**Vendored hooks**, all in `src/render/dart.ts`:
- one import, marked `// Gull Britannia:`;
- one line in `buildBuildings`, after the 1967 layout: `this.fixed.add(buildDressing({...}).group)`.

**Handoff.** `src/gull/view/heightCapture.ts` has `'dressing'` added to `SKIP`, marked `// handoff: (dressing)`. With this, a collision bake never sees the dressing. I did not run a bake, because the dressing changes no collision.

## Numbers

Build: **high** 181 pieces, 19.4k triangles; **low** 166 pieces, 16.2k triangles. Low drops the fine pieces and the milk bottles. Both use 2 draw calls and one 2048 × 2048 atlas, painted once. Nothing is animated, and nothing is on the loading screen.

Survey views on the low (performance) preset, at 1280 × 720, dressing off → on. These were measured before the merge of main; the dressing is the same.

| View | Draw calls | Triangles |
| --- | --- | --- |
| 01 | 581 → 584 (+0.5%) | 3.508M → 3.541M (+0.9%) |
| 02 | 331 → 334 (+0.9%) | 3.426M → 3.458M (+0.9%) |
| 05 | 469 → 472 (+0.6%) | 3.775M → 3.807M (+0.9%) |
| 15 | 452 → 455 (+0.7%) | 3.440M → 3.472M (+0.9%) |
| 16 | 486 → 489 (+0.6%) | 3.899M → 3.932M (+0.8%) |

The budget was +3% draw calls and +5% triangles. The cost is within it on every view.

**The higher presets.** On `balanced` and `ultra`, the dressing builds the full set: 181 pieces, about 19.4k triangles, still in 2 draw calls (plus the same 2 in each shadow pass, if the shadow map draws them). That is about +3.2k triangles over the low preset.

I tried to measure `ultra` at the five survey views, but `renderer.info` reads 1 call and 1 triangle there, because it only sees the final post-processing pass. A real figure needs `renderer.info.autoReset = false` around the whole composer.

## Verification

- `npm run typecheck`, `npm run lint`: clean.
- `npx vitest run tests/dressing`: 15/15. The tests check:
  - unique ids;
  - Russian only from the checked list, and only in the garrison's voice;
  - only the garrison shouts (at most two shouts);
  - no keys;
  - lines read in flight are 60 characters or fewer;
  - British spelling and old money;
  - the atlas packs with no overlaps;
  - letters are at least 12 px on the atlas, at least 2 cm in the world, and at least 18 cm on what is read in flight.

  On the real town data, they also check that:
  - nothing is missed;
  - nothing stands inside a building, on a carriageway or in water (including the gateway's poles);
  - every wall piece is on a wall and below its top;
  - every piece is more than 12 m from every guard and every point of his rounds (6 m for wall pieces), and more than 4 m from every perch, item and drop of m1 to m6 and free flight (15 m for banners);
  - the roof slogan lies flat on the collision roof to within 0.6 m;
  - the deckchairs face the bandstand;
  - `SKIP` holds `dressing`.
- Screenshots: `docs/screenshots/1967/dressing/`. They include before/after pairs at street, river and air height, close-ups at 1280 × 720 in which the texts can be read, and the opening view of each of the six files, checked for clashes. No `program not valid` or `Shader Error` appeared in any log.

## Still wrong

- From the gull's usual 20 to 30 m up, the deckchairs are a scatter of small stripes. They read as deckchairs only below about 15 m.
- The flags are static, with their folds baked in and all of them flying to the north-east. They do not follow the wind. Making them follow it would mean animating them, which needs reduced motion honoured and a per-frame update.
- Cinema bills: some anchors near the Flavel could not find an open wall, so only some of the bills are placed.
- On the new 1967 ground, the Kingswear sentry box stands at 1.6 m ODN, the lowest of the three. It is dry, but close to a spring tide.
- Some wall pieces hang over glazing. The Market's order case and its "HAVE YOU SEEN THIS GULL?" poster sit on the newsagent's shop window; that is plausible for a bill in 1967, but less so for a framed case. The Guildhall case overlaps a window frame. The wall check knows walls, not windows.
- I have no clean close-up of the parish flower show board at Kingswear: a parked van stood in front of the camera. The board is placed and was legible in earlier test views.
- The words in the atlas are painted with system fonts, so the lettering varies slightly from machine to machine. It always fits, because each line is measured and shrunk to its box.

## For the owner to decide

These are the jokes I was least sure of:
- "Wireless sets included. Gulls are presumed to be asleep." (lights-out poster)
- "The garrison's officer will judge the jam. His decision is final." (parish flower show)
- "Fish will be weighed. Gulls will be counted." (the garrison's notice to traders at the Market)
- "THE THIRD CARBON" (a film title, a play on *The Third Man*; the title alone is not a third-party character or logo)

These texts use real names: "BRITISH RAILWAYS" and "ROYAL REGATTA". They are period-true public bodies and events, not characters or logos, but you may prefer invented names.

## Worth making solid later

None of these is in the collision grids now, so the gull flies through them:

| Thing | Position (e, n) |
| --- | --- |
| Sentry boxes | (−298.6, 97.5), (2, 78), (−268, 736) |
| Barriers (raised boom) | (−291, 108), (11, 79), (−264.4, 729.2) |
| Kingswear gateway poles | about (7.5 ± 3.9, 69 ± 1), 8 m apart, facing 285° |
| Loudspeaker poles | beside each checkpoint |
| Deckchairs | rings of radius 7.5 to 12.5 m round the bandstand (−305.8, 451.8) |

The sentry box roofs would make good perches.

## Round 2 (after the merge at 0aa087f)

Pictures at 960×540, before and after: `docs/screenshots/1967/dressing/round2/`. No `program not valid` or `Shader Error` appeared in either shoot log. Type check and lint are clean (the only lint error was in a scratch file, now deleted), and `npm test` passes 607/607. The dressing suites are 22 tests across three files.

1. **Nothing on glass.** `plan.ts` now models where the facade shader draws windows and doors (`openings`): sash windows in the middle of each 3 m bay, gable ends split at the ridge, landmark window styles, and a whole wall blocked if `dart.ts` may give the building a shopfront (`mayHaveShopfront`). Cases, bills, plates and flag brackets go on the nearest blank pier, without overlapping each other. Five anchors in the shopping streets had no pier within reach: three moved to Victoria Road, one to the Cinema's side wall, and the fifth (a ration poster) is dropped. A test checks every wall piece against the window model and fails if one sits on a shopfront. Pictures: `guildhall_case_after.jpg`, `market_case_after.jpg`. The Cinema's name board sits as a fascia in the band between the ground floor and first floor windows, so it does cross bays.
2. **No shopfronts on civic buildings or public houses.** `src/render/dressing/civic.ts` `notAShop(name)` covers the Guildhall, clubs, inns, arms, hotels, the ten named public houses, cottages, courts, offices, stores, castles and the Newcomen Engine. Shops whose names merely contain one of those words stay shops ("Compass Office Shop", "Castle Tea Room"). It is applied to both `shop` and `shopFront` in `dart.ts` (two lines marked `// Gull Britannia:`). This is shader only, so no bake is needed. No names are painted on these buildings. Pictures: `guildhall_before/after.jpg` (the HAIRDRESSER shopfront has gone; plain sashes now), and `market_inn_before/after.jpg` (Market House Inn: the NEWSAGENT front has gone).
3. **Flags fly with the wind.** The garrison's flags on staffs (the College, the Lower Ferry and Kingswear) are one CPU-moved mesh, `dressing-flags`, built like the club's flags. Each flies downwind in the true wind where it stands, droops in a calm, and swings and ripples as it flutters. The Guildhall's wall flag ripples on its fixed staff. Reduced motion keeps the direction and cuts the flutter, using `flagMotion.ts`, as the other flags do. Banners are unchanged. In `dart.ts`, a field and one line in `update()` are marked `// Gull Britannia:`.
4. **Solid sentry boxes and barriers.** These now go in a sibling group, `dressing-solid`, which is not in SKIP:
   - the three sentry boxes, which now have flat lids, 1.46 m square;
   - the barriers, whose booms now lean back from the road;
   - the loudspeaker poles;
   - the Kingswear gateway's two poles (its cloth and cords stay in `dressing`).

   Everything else stays in `dressing`. I did not bake and committed no grids. The Kingswear box is now on the quay across the road from the slip, at 3.96 m (it was at 1.6 m). The North Embankment box moved 4 m to keep clear of the cottage wall. Tests check that:
   - each lid is level (the ground under its corners varies by less than 0.4 m), no wall is within 1 m of the lid, and the box stands above 2.0 m;
   - each box keeps more than 1.5 m (in fact more than 12 m) from every guard, perch, item and drop of every file;
   - no barrier post, boom tip, loudspeaker pole or gateway pole stands on a carriageway or within 1.5 m of any guard's round.

   Cost: about 3.5k triangles (high preset) and 1 more draw call; the flags add 1 more. In total the dressing now draws 4 calls where it drew 2.
5. **Cinema bills.** All five go on The Cinema, a test checks it, and the name board sits as a fascia. TEA FOR FORTY and THE THIRD CARBON are on the 134° front; NIGHT FERRY and the times are on the 44° face; lights out is on the side wall. Pictures: `cinema_front_after.jpg`, `cinema_side_after.jpg`.

**Perches to check from the chase camera after the bake** (m east, m north; heights in m ODN):

| Piece | Position | Ground | Top |
| --- | --- | --- | --- |
| Sentry box, Lower Ferry (Dartmouth), faces 0° | (-298.6, 97.5) | 2.22 | lid 4.62 |
| Sentry box, Kingswear quay, faces 262° | (14.5, 75.0) | 3.96 | lid 6.36 |
| Sentry box, North Embankment, faces 142° | (-265.0, 738.5) | 3.17 | lid 5.57 |
| Barrier | (-291.0, 108.0) | 2.41 | boom 8.63 |
| Barrier | (11.0, 79.0) | 3.73 | boom 9.95 |
| Barrier | (-264.4, 729.2) | 3.47 | boom 9.70 |
| Loudspeaker poles | (-287.0, 108.5), (-266.0, 744.0), (-292.0, 232.0), (-478.2, 400.0) | | ground + 6.5 |
| Kingswear gateway poles | (6.5, 65.1) and (8.5, 72.9) | 3.28 | 11.0 |

**Still to do or decide.** Seen edge-on, the Lower Ferry flag is a thin red line, because it is flying across the camera. I did not take a picture of a gull on a box lid: that needs the bake first.
