# trades: the record's shops and offices given their houses (O-104)

Branch `agent/trades`. Rows R-22, R-23, R-25, R-35, R-56 to R-59 of `docs/1967/buildings-record.md`. Words and drawing only:
nothing solid, nothing baked. Which house has which trade, and what is read, inferred or guessed: `docs/1967/trades.md`.

## The rows

| Row | State | What was done |
| --- | --- | --- |
| R-58 | Done | Duke Street: BUTCHER at No. 5, BANK at No. 9 (a corner) and No. 18, NEWSPAPER OFFICE at No. 13, GROCER at No. 15. Lower Street: ANTIQUES, CHANDLER, GROCER with a board ICES at No. 30, CHINA SHOP |
| R-59 | Done | LAUNDERETTE at No. 4 Oxford Street; RADIO AND TELEVISION at No. 24 Foss Street (the trade the town already had) |
| R-57 | Done but for the pump | MOTOR ENGINEERS at No. 53 Victoria Road, VARIETY STORE under a red board at No. 13. A pump is solid: the row for a later bake is at the foot of `docs/1967/trades.md` |
| R-25 | Done | PRIVATE HOTEL at No. 6 on both its streets, CAFE under STEAMER TICKETS at No. 8, TRAVEL AGENT at No. 24. No. 5 left to `fronts` |
| R-35 | Done, on another house | The entry gives the frieze and the oriel's slates to No. 29 Fairfax Place (3059), not No. 28 (3060) |
| R-56 | Done | Garage doors in No. 39's west bay under a fascia that runs on from No. 37's shop, in its colour |
| R-22 | Done, places a guess | POST OFFICE and TOBACCONIST on the long range's side to the Square (3515) |
| R-23 | Done, trade a guess | Ashleigh Flat's two shop windows: a GROCER, and one with its blind down and no word |

## How

- `src/render/fabric/trades67.ts` is the table, by building number. It is not in `listed.ts`: a line there makes a house "listed" and
  changes its storeys and its neighbours' eaves, which are solid.
- `Shops.take` deals as before, and the table is laid over the deal afterwards. So a house beside a named one is still dealt against
  what chance gave that house, and no other shop moves. A trade of weight 0 is never dealt (`NOT_BY_CHANCE` is a set).
- A house that is no shop by rule has its front in the wall's own shader (`faces`), for no triangles. The dressing's and the people's
  plans have their own copy of the shop rule and are not told, so no awning, bench or person moves. `shopsBuilt` is still 150.
- Two different fronts on one long wall are sheets 4.5 cm off it with the wall's own attributes (`src/render/fabric/tradeFronts.ts`,
  mesh `trade-fronts`); the boards are `trade-lettering`; doors, fascia, frieze and the oriel's roof are the fine kit's.
- One chance trade was moved for a named one: No. 14 Duke Street was a third BANK in the street, and is now RADIO AND TELEVISION, which
  the directory half supports.
- **One limit had to move.** The goods' sheet held 32 displays and was full, so it has two more rows (4 by 10 tiles). Every old tile
  is where it was, pixel for pixel. The texture is a quarter larger, on every preset.

**Every new word:** LAUNDERETTE, NEWSPAPER OFFICE, CHINA SHOP, VARIETY STORE, MOTOR ENGINEERS, PRIVATE HOTEL, TRAVEL AGENT on the shops'
sheet, which holds 32 and is now full; STEAMER TICKETS, ICES and STAMP OFFICE on boards. No firm, brand, make or person.

## Proof that nothing else changed

- `tests/fabric/trades67.test.ts` holds all 150 shops to `shopsDealt.json`, dumped from the lead's 3c22f9e without this branch: 136 have
  the same trade, look and door; the other 14 are the table's; the deal by chance is the same for all 150. None is made or unmade.
- `tests/fabric/streets67.test.ts`: the dealing's hash `fd53600bc6f78824` stands. `tests/fabric/housesSame.test.ts`: walls, roofs and
  solid details hash as they did.
- No file under `public/geo/` differs from the lead's.

## Cost

The fixed scenery has 238 more triangles: 228 in `landmark-fine`, 4 in `trade-fronts`, 6 in `trade-lettering`; two more meshes and no
more in the walls, stacks or solid details. Too few to show in the `budget` suite's figures (CI, both runs pass, no cap raised):

| View | Before (lead, 1c2906f) | After (merged with the landmarks) | Cap |
| --- | --- | --- | --- |
| Smooth, the town's roofs | 3.57 M | 3.54 M | 3.65 M |
| Smooth, the lower ferry | 4.07 M | 4.04 M | 4.15 M |
| Balanced, the town's roofs | 8.63 M | 8.58 M | 8.80 M |
| Balanced, the lower ferry | 8.47 M | 8.47 M | 8.75 M |

The fall is the landmarks' merge (`fronts`), not this branch.

## Verified

- Type check, lint and build: clean.
- Unit tests, each file alone, on the merge with the lead's 034e0e3, all passed: `tests/fabric/` trades67 (5), housesSame (1), facadeAudit
  (14), streets67 (8), shops (6), nearThings (13), terrace (14); `tests/gull/` solids (24), signsFit (12), text (6), story (16), oldtown (3),
  landmarks67 (6), kingswear4 (6), market (8), fronts (9), listed (12, before that merge), townsfolk (10), streams (4), peopleTown (6);
  `tests/dressing/` civic (3), plan (14), texts (11).
- CI: the run on d496476 passed whole. The run on b22d5ea failed one test of File 5's pilot, Mrs Pascoe's pasty, which came with the lead's
  bake 034e0e3: the lead's a62bee7 failed on the same line. It is mended in 85da1d6, merged here.
- Expectations changed, and why: `facadeAudit` counts 29 trades on shops by rule, not 24; `shops` reads a set of trades never dealt and the
  goods' new tiles; `streets67` hashes what chance dealt.
- `signsFit` reads the three new boards from the drawn town with the rest. All are flat on a wall: none has a back to read.
- The `budget` suite was not run on this machine: it waited over five minutes for the browser and gave its turn to the last pictures. The figures are CI's.
- Pictures, before on the left and after on the right, in `docs/screenshots/trades/`: every row on Balanced and Smooth (the Stamp Office and Ashleigh Flat from a gull's height on Balanced only), and twelve fronts
  on Ultra. The Ultra ones were taken before the washing machines' price card, the tyres' background and the red board were touched up.

## Handoffs

- `src/render/fabric/facade.ts` (agent `sides`), four small places: `goodsTile` (a trade's tile), the veiled tile's test by equality, and
  the variety store's red board. Marked `// handoff: (trades)`.
- `src/render/dart.ts`: `record`, `ruleEdges`, `dealt` where a shop is made; `TradeFronts` beside the kit. Marked `(trades)`.
- `src/gull/view/heightCapture.ts`: `trade-fronts` and `trade-lettering` in `SKIP`.

## Guessed

Which house the china shop, the newspaper's office and the travel agent were; Kingswear's three houses, and Ashleigh Flat's
trade; every display behind glass; the garage's boarded doors; the strapwork's pattern. The rest are counted along the street from a
house whose number is known, and may be one house out.

## For the owner

| | Question | Built, as recommended |
| --- | --- | --- |
| D352 | Kingswear's post office and tobacconist, and Ashleigh Flat's shops: which houses, and what trades (with D339)? | **As the record suggests**, on 3515 and 3637. Each is one line to move |
| D353 | The directory gives about twenty more trades by number (Foss, Smith, Market and Higher Streets, Fairfax Place). Give those houses theirs? | **Yes, at a later sitting.** Not built. The words' sheet is full, so a new word needs a third column |
| D354 | A petrol pump at No. 53 Victoria Road? | **Yes, with the next bake.** Not built |
| D355 | Two motor agents are now drawn, on Zion Place and at No. 53 Victoria Road, each from its own line of the record. Keep both? | **Yes** |

D356 is not used.

## A paragraph for CLAUDE.md

- **A house whose trade the record names has it from a table, laid over the deal.** `TRADES_1967` (`src/render/fabric/trades67.ts`) gives
  twenty-one buildings their trade of the 1960s by building number; `Shops.take` still deals every shop by chance first, against its neighbours'
  dealt trades, so naming one house moves no other's. A trade of weight 0 in `TRADE_LIST` is never dealt. `faces` gives a front to a house
  that is no shop by rule, on the walls that face those bearings, in the wall's shader and nowhere else: the dressing's and the people's
  plans must not hear of it, or awnings and benches move (a bake). `on` puts fronts on pieces of one long wall
  (`src/render/fabric/tradeFronts.ts`, which also draws the garage's doors, the boards over fronts and No. 29 Fairfax Place's frieze).
  The words' sheet (32) and the goods' sheet (40) are full. `tests/fabric/trades67.test.ts` holds every other shop to `shopsDealt.json`:
  a change to the deal, to a landmark's shop walls or to which houses are shops needs that file dumped again, with the reason.
  Which house is which, and how sure: `docs/1967/trades.md`.
