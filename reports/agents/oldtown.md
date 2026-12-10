# Agent "oldtown": Dartmouth's old town as itself (December 2026)

Branch `agent/oldtown`, merged with `origin/main` at 1a53289 (river wall and shop windows). The owner's note of
9 December: "two of the oldest pubs in Dartmouth are not represented (Seven Stars and Cherub)".

## What a stranger, and a Dartmothian, now sees

- **The Seven Stars** in Smith Street, beside St Saviour's: a tall cream inn of three storeys and attics, its
  narrow Smith Street front jettied out over the door on stone corbels and a black bressummer, an oak door under a
  four-centred head, SEVEN STARS on a black board. Its roof is hipped to Smith Street and half-hipped to Church Close
  on deep eaves with a plastered soffit. Two tall rendered stacks stand on the eastern party wall. The Church Close
  end has its canted bay with twelve-pane sashes, a casement under a pyramid head, and a second name board. Before
  this round it was a low two-storey cream box with no name.
- **The Cherub** at the corner of Higher Street and Hornhill Steps: a black-and-white timber-framed house jettied
  twice on both street fronts. It has joist ends, curved brackets at the corner post, braced framing, leaded
  mullioned windows, two Tudor doors with a four-light window between them, a cellar door down the steps, and a
  low hipped slate roof with a stone and red brick stack. THE CHERUB is on a board over the doors. It reads as the
  oldest thing in the street from anywhere on Higher Street. Before this round it was a plain slate-hung box.
- **Re-typed on the generic generator**:
  - Tudor House (5 Higher Street): a dark-timbered front with a slate-hung gable to the street.
  - The Shambles (1 Higher Street) and Agincourt House (27 Lower Street): dark-timbered fronts over shops.
  - The Mansion House (1736): plain stucco with sashes.
  - The Old Post Office (South Embankment): red brick and stone where a pale blue rendered front stood.
- **Inns under their 1967 names**, each on a plain board flat on its street wall:
  - MARKET INN (today's Market House Inn)
  - ROYAL UNION INN (today's Dolphin)
  - COMMERCIAL HOTEL (today's Windjammer)
  - SEALE ARMS
  - DARTMOUTH ARMS
  - SHIP IN DOCK
  - FLOATING BRIDGE INN

## The table

The research and the full table, with sources and confidence for each building, are in `docs/1967/oldtown.md`.
Summary:

| Building | Before | After |
| --- | --- | --- |
| Seven Stars | wrong type (plain two-storey box, unnamed) | **built as itself** (V form, E sizes and paint) |
| The Cherub | wrong type (slate-hung box) | **built as itself** (V form, E sizes and paint) |
| Tudor House, the Shambles | wrong type (rendered fronts) | re-typed: timber fronts (footprints matched by NGR, E) |
| Agincourt House | wrong type | re-typed: timber front over shops |
| Mansion House | generic | re-typed: stucco and sashes (plot by NGR, E) |
| Old Post Office | wrong type (pale render) | re-typed: red brick and stone (plot by NGR, E) |
| Seven inns | names missing or of today | 1967 names on boards |
| Pannier Market | wrong type | **left**: the survey's market station perches on the court house (−473.75, 395.5) |
| Flavel chapel, St John's | right type (generic church) | unchanged |
| St Barnabas | type right, twin turrets missing | left |
| Cottage hospital, Dartmouth Court, the Flavel's site | 1967 form not found | left (owner to check) |

## How it is built

- `src/render/landmarks67/oldtown.ts` holds `buildSevenStars`, `buildCherub`, `buildInnBoards` and `quadRoof`. The
  last draws a hipped, gabled or half-hipped roof over any four-cornered plan, with overhang, gable walls and
  soffit. It was needed because the Seven Stars' footprint is about 20° out of square.
- `src/render/landmarks67/oldtownPlan.ts` holds the data and no three.js:
  - `OLDTOWN_LANDMARKS` (looks for `LANDMARKS`)
  - `OLDTOWN_MODELLED` (taken out of the generic loop, added to `MODELLED_67`)
  - `INN_BOARDS`
- **Hooks, one block each:** `src/render/landmarks.ts` (an import and `...OLDTOWN_LANDMARKS`) and
  `src/render/landmarks67/index.ts` (the two builders and the boards; `stats.innBoards`). Studio subjects
  `sevenstars`, `sevenstarsnorth` and `cherub` are in `studio.ts`. No renumbering: the footprints stay in the list,
  and `num = k ?? idx` is untouched.
- **Interfaces for others:**
  - `quadRoof(kit, plan4, eavesY, rise, over, frontEnd, backEnd, slate, wall?, soffit?)`
  - `stats.innBoards`
  - `INN_BOARDS`
- **Tools:**
  - `tools/oldtown/near.cjs e n [r]` lists footprints near a point.
  - `tools/oldtown/views.cjs` writes shoot steps for fixed free-camera views and chase-camera perch checks, by day,
    dusk (File 4) or night (File 6).
  - `tools/oldtown/studio.sh` photographs the landmarks studio.

## Verification

- `npm run typecheck` 0, `npm run lint` 0, `npm test` **972 passed** in 105 files. Main had 969 after the river
  wall; the 3 new tests are in `tests/gull/oldtown.test.ts`. They pin each footprint and that the Seven Stars, the
  Cherub and Agincourt House are on their named footprints. They check that the two inns are drawn, that the
  landmarks stay under 25 000 triangles, and that each inn board is on its own wall of a building that `notAShop`
  keeps from being a shop.
- `npm run build` 0.
- **Bake (checked, not committed; grids put back):** build, `bake:collision`, `bake:diff`, build, then `npm test`
  again with the new grids: **972 passed**, so the scripted flights (`m*pilot`, survey) still pass. Changed squares
  are 20 m, south-west corner:
  - Town grid, 1790 cells in 16 squares:
    - (−380, 280) 766: Tudor House and the Shambles re-typed, roofs up to 7.7 m lower or 5.2 m higher
    - (−400, 320) 326 and (−400, 300) 253: the Seven Stars, up to 10.5 m higher at its stacks
    - (−380, 260) 250 and (−400, 260) 16: the Cherub
    - (−380, 300) 42: the Shambles
    - (−320, 260) 40 and (−300, 260) 20: the Old Post Office
    - (−340, 240) 34 and (−360, 240) 10: the Mansion House
    - (−340, 80) 26: Agincourt House
    - 1 or 2 cells each at (−520, 360), (−540, 360), (−480, 440), (−480, 400) and (−480, 420): the inn boards'
      backing
  - North grid: (−260, 940), 1 cell (Floating Bridge board).
  - Harbour grid (2 m): 148 cells in the same 11 squares.
  - College, Kingswear and castle grids: none.
- **Perches** checked from the chase camera, stood on what is drawn:
  - The Seven Stars' ridge at (−387, 321): the gull stands at h 18, beside the stacks.
  - The Cherub's roof at (−377, 265): the gull stands at h 17.
  - Both are shown in `docs/screenshots/oldtown/seven-stars-perch.jpg`. No existing perch is on a changed building.
- **Budget** (`tools/budget.cjs`, balanced, before = `main`'s hooks, after = this branch):

| view | calls | triangles | landmarks67 group (all passes) |
| --- | --- | --- | --- |
| s05_town_roofs_oblique | 939 → 939 | 7.89 M → 7.90 M | 37.4 k → 55.8 k |
| s02_boat_float | 838 → 838 | 7.64 M → 7.65 M | 37.4 k → 55.8 k |

  The cost is no new draw call, about 4.6 k triangles a pass, and no shader errors in either run. No cap was raised.
- **Pictures**, all looked at, at 960×540 in `docs/screenshots/oldtown/`:
  - The Seven Stars before and after on both presets, and at File 4's dusk
  - The Cherub before and after, from Higher Street (balanced), and at File 6's night
  - Agincourt House and the Old Post Office re-typed
  - The first survey of 20 views at 640×360 is in the scratchpad, not committed

## Thin posts

None. Every board is flat on its wall, 0.06 m proud at most: drawing only, nothing hangs out over a street. The
joist ends under the jetties sit inside the jettied cells.

## What is left, by street

- **Market Square:** the Pannier Market as itself (single-storey ranges, granite arcade posts, the court house).
  The court house's roof must stay where the survey's market station perches.
- **Higher Street:** Tudor House's oriels and the Shambles' corbelled side walls as real geometry; nos 7–15 one by one.
- **Newcomen Road:** St Barnabas's twin turrets and spires.
- **South Embankment:** the cottage hospital's form (1894); what stood where Dartmouth Court stands now.
- **Flavel Place:** what stood on the Flavel arts centre's site in 1967.
- **Clarence Street:** the George & Dragon (in the data under no name; its place not settled).

## For the owner to check and decide

1. **The Cherub's sign.** Sources conflict on its 1967 use. One set says it was a private members' club after the
   1958 restoration and a pub only from the 1970s (a Flickr caption, Pubs Galore, the Cherub's own site and a
   historian's blog, all via search). A 1966 directory row reads "Cherub Inn". It is signed **THE CHERUB** only,
   which is right either way. Do you remember it as a pub in 1967?
2. **Which footprints.** Tudor House, the Shambles, the Mansion House and the Old Post Office were matched to the
   data by their list entries' grid references, within about 5 m. Please check them against your memory of the
   streets.
3. **The 1967 inn names.** MARKET INN, ROYAL UNION INN and COMMERCIAL HOTEL come from the earlier research's audit;
   COMMERCIAL HOTEL is of medium confidence. SEALE ARMS, DARTMOUTH ARMS, SHIP IN DOCK and FLOATING BRIDGE INN are
   assumed to be names of long standing.
4. **The Old Post Office's date.** It is about 1890 by its list entry and 1908 (E. H. Back) by another source.
5. **Places for later rounds** (not added; `src/gull/game/` is not mine): "The Seven Stars" at (−387, 321) and
   "The Cherub" at (−376, 265) as HUD place names. Both roofs would make survey stations. Mother's line for the
   Cherub: "The Cherub. About 1380, or 1450, depending whom you ask. Restored in 1958. Members only, they say."

## The lead's changes on merging (10 December)

- **The seven name boards go through the rule Kingswear's use** (`innBoard`, `src/render/landmarks67/kingswearYard.ts`).
  They hung 3.1 m above each footprint's base on the longest wall facing the bearing given, in the solid mesh. Now each
  is on a wall that can be seen from its street, in the blank band between two rows of the house's own windows
  (`storeys`, handed over by the town's builder), and is drawing only. `buildInnBoards` takes `{ storeys, ground }`
  and returns the point 1.5 m in front of each board.
- **The Ship in Dock's board was against the house behind it.** The footprint's east end is a rounded corner of
  pieces under 3 m, so "facing east" fell to the south wall. Its bearing is 0 now: Ridge Hill's side. The Dartmouth
  Arms' is 60, so that its 3.8 m front on Bayard's Cove is taken and not the chamfered corner beside it.
- **The two inns' own boards are drawing only** (`boardOn` uses `kit.thin`), and **the Cherub's brackets are in the
  frame's oak**.
- **The test** now holds each board to a wall with nothing in front of it (the point 1.5 m out is inside no building).
- **The bake, committed:** town grid 1,783 cells in 11 squares, harbour 147 cells in the same squares, the others
  none; 154 posts. The five squares the trial bake listed for "the inn boards' backing" and the North grid's one cell
  are unchanged, since the boards mark no cell. 980 tests on this bake.
- **Pictures:** `docs/screenshots/oldtown/lead-*.jpg`: both inns from their streets on both presets, the Seven Stars'
  Church Close end, the gull on each roof from the chase camera, every board, Agincourt House and the Old Post Office.
- **Sources:** rows added to `SOURCES.md` for the two inns, the five re-typed buildings and the inn names.
