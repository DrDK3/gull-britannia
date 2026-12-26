# The directory's other trades (agent `trades2`)

Branch `agent/trades2`, from `lead/b10`, with `lead/b10` merged at 9e1c418 and again at 12d9bc1 and 5c7446c. Drawing only: nothing solid, no bake.

## What was asked, and what was done

| Line of the brief | Done |
| --- | --- |
| The other houses the directory names given their trades | Thirty-one houses and one word on the Butterwalk. Each house, what is read, inferred or guessed: `docs/1967/trades.md`, "The second sitting" |
| No. 9 South Embankment, the post office | Nothing to do: it had its board already (R-24) |
| No. 8 Duke Street, the wool shop | Left: it is in the Butterwalk's own file, and its window shows china. See the handoffs (D367) |
| Foss Street No. 9, Duke Street No. 16, Smith Street No. 1 | Left: no sure trade, a query in the directory, and a house that cannot be told |
| New words and window goods | Eight of each: ESTATE AGENT, RESTAURANT, DRY CLEANERS, ELECTRICITY SHOWROOM, AUCTION ROOMS, CHILDREN'S WEAR, CARPETS, LADIES' WEAR |
| No other shop changed | Held by a test: see below |
| Ashleigh Flat's stall risers carried down to the ground | Done, and for every named front: on Smith Street the plain wall showed under three of them as a white wedge |
| TOBACCONIST on Kingswear's Square | Half as large again (`LOOK.large`), which its board holds |

Two houses changed trade because a named neighbour took theirs: No. 13 Foss Street (a grocer beside No. 11's, now BOOTMAKER) and No. 1 Victoria
Road (a baker beside No. 3's, now TOBACCONIST). They carry `movedFor` in the table.

## The proof that no other shop changed

- `tests/fabric/shopsDealt.json`, the deal of all 150 shops dumped before the first sitting, is unchanged, and
  `tests/fabric/trades67.test.ts` holds every shop not in the table to it, trade and look, and every shop in the table to its line.
- The facade audit's counts are as they were (150 shops, none without a door, no two neighbours alike in trade or in look), but for
  the number of trades: 37 where it was 29.
- `housesSame` passes: no house's storeys, walling or roof changed.

## The sheets, the budgets and the load

| | Before | After |
| --- | --- | --- |
| Words' sheet | 1024 × 1024, 32 cells, full | 1536 × 1024, 48 cells, 40 used |
| Goods' sheet | 2048 × 2560, 40 tiles, full | 2048 × 3072, 48 tiles, full (half that size on Smooth, as before) |
| Memory of the two, without mipmaps | 24.0 MB (9.0 on Smooth) | 30.0 MB (12.0 on Smooth) |

Every old word and tile is where it was, at the size it was. No new material or program.

The browser suites' figures are CI's: run 51881502276 (`lead/b10` at ce70177) before, run 51883370229 (this branch at c7e8092) after.

| | Before | After | Cap |
| --- | --- | --- | --- |
| Smooth, File 1's opening, draws | 568 | 569 | 595 |
| Smooth, File 6's opening, draws | 435 | 437 | 520 |
| Smooth, the oblique and the ferry, draws | 400, 644 | 401, 645 | 435, 730 |
| Balanced, File 1's opening, draws | 1575 | 1577 | 1750 |
| Balanced, File 6's opening, draws | 1711 | 1713 | 1990 |
| Balanced, the oblique and the ferry, draws | 900, 1227 | 901, 1228 | 1000, 1370 |
| Triangles, every view | | the same to the figure printed | |
| `gate`: geometries made at the title | 1579 | 1580 | 1726 |
| `gate`: vertices | 7,671,613 | 7,671,811 | 7,730,000 |
| `gate`: programs | 55 | 55 | 56 |
| `gate`: to the title | 23.0 s | 18.6 s | |
| `budget`: to the title, Smooth and Balanced | 18 s, 20 s | 19 s, 21 s | |

One run each, on different machines: the load's differences are inside the machines' spread and show no cost, not a gain.
`tools/measure-load.cjs` was not run here, because two other agents were drawing on the same four cores.

## How it was checked

Each file alone, all exit 0. "After the merge" is with `lead/b10` at 12d9bc1.

| Run | Result |
| --- | --- |
| `tests/fabric/`: trades67 8, shops 6, housesSame 1, facadeAudit 14, nearThings 13 | passed, after the merge |
| `tests/gull/`: signsFit 12, listed 12, solids 24 | passed, after the merge |
| `tests/fabric/`: streets67 8, sideWalls 8, terrace 14 | passed, before it |
| `tests/gull/`: text 6, streams 4, townsfolk 10, peopleTown 6, landmarks67 6, oldtown 3, kingswear3 12, kingswear4 6 | passed, before it |
| `tests/dressing/`: civic 3, plan 14, texts 11 | passed, before it |
| Type check, lint, build | clean, after the merge |
| `tests/gull/bays.test.ts` | 10 passed with `lead/b10` at 5c7446c. At 12d9bc1 one failed (Mount Boone's wall counted its own baked posts), with or without this branch's `src`; the lead has mended it |

The whole `npm test`, `budget` and `gate` were left to CI. CI on c7e8092 (all of the code here, before the second merge) passed whole. On 658eeb6
(after it) every job passed but the unit part with the `bays` failure above, since mended.

Pictures, looked at, in `docs/screenshots/trades2/`: nine streets before (left) and after (right) on Balanced and on Smooth
(`<street>_balanced.jpg`, `<street>_smooth.jpg`), every named front on Balanced (`front_*.jpg`), and one of each new word and the CHEMIST board on
Ultra (`ultra_*.jpg`). They were taken before the second merge. Most of the Balanced `front_*` pictures were taken before the risers were
carried down, and those show the old white wedge at a foot here and there; Smith Street's three and No. 1 Duke Street were taken again after.
The Butterwalk's street view does not show the CHEMIST board, which is under the arcade: see `front_chemist.jpg`. Victoria Road's street
view stood behind a corner and is not kept: see its three fronts.

## Handoffs

- `src/render/fabric/facade.ts` (agent `sides`), all marked `// handoff: (trades2)`: the words' third column (`TRADE_COLS`); a trade's tile
  (`goodsTile`); `LOOK.toGround` (a named front is a shop's front under its floor, and its riser and pilasters run to the ground); and
  `LOOK.large`.
- `src/render/dart.ts`: `walkBoards` beside the Butterwalk's shops, and `dealt` recorded when the look differs too. Marked `(trades2)`.
- `tests/fabric/facadeAudit.test.ts`: the number of trades.
- For the lead, or whoever has `src/render/landmarks67/`: to give No. 8 Duke Street its wool shop, exchange the `goods` of the third and
  fourth lines of `WALK_SHOPS` (`butterwalk.ts`: `china` and `wool`), then add `{ plot: 2, trade: 'WOOL SHOP' }` with its note to
  `WALK_TRADES` (`src/render/fabric/trades67.ts`). No. 12's window shows tins under the word CHEMIST; bottles would be a new `goods` there.

## Guessed

Every display behind glass. Which house on Hauley Road was the antique and coffee shop. The two trades that were moved. Counted from a
known number, and perhaps a house out: Nos 23, 25 and 26 Fairfax Place, No. 9 Market Street (it may be No. 8), No. 12 of the Butterwalk.
Undated in the record: Nos 20, 22 and 24 Duke Street.

## For the owner (all open)

| | Question | Built, as recommended |
| --- | --- | --- |
| D367 | The Butterwalk's shops: a word on No. 12 (CHEMIST) alone, or on No. 8 (WOOL SHOP) too, with its window's goods changed about? | **No. 12 alone**, and No. 8 when that file is next open |
| D368 | The antique and coffee shop on Hauley Road has no number in the record. Is 3076, the long house with two fronts, the one? | **Yes** |
| D369 | No. 9 Market Street, and Nos 23, 25 and 26 Fairfax Place, are counted along the street. Keep them? | **Yes**: each is one line to move |
| D370 | Nos 20, 22 and 24 Duke Street are undated in the directory, and two trades of chance were moved for a neighbour. Keep them? | **Yes** |

## A paragraph for CLAUDE.md, in place of "A house whose trade the record names…"

- **A house whose trade the record names has it from a table, laid over the deal.** `TRADES_1967` (`src/render/fabric/trades67.ts`) gives
  some fifty buildings their trade of the 1960s by building number (`docs/1967/trades.md` says which is read, inferred or guessed).
  `Shops.take` still deals every shop by chance first, against its neighbours' dealt trades, and the table is laid over afterwards, so
  naming one house moves no other's trade; a neighbour left with the same trade gets a line of its own (`movedFor`). A trade of weight 0
  in `TRADE_LIST` is never dealt. `faces` gives a front to a house that is no shop by rule, on the walls that face those bearings, in the
  wall's shader and nowhere else: the dressing's and the people's plans have their own copy of the shop rule and must not hear of it, or
  awnings, people and benches move (benches are solid: a bake). `on` puts fronts on pieces of one long wall
  (`src/render/fabric/tradeFronts.ts`, meshes `trade-fronts` and `trade-lettering`, both in the bake's `SKIP`; it also draws a garage's
  doors, the boards over fronts and No. 29 Fairfax Place's frieze), and `WALK_TRADES` hangs a word on a shop of the Butterwalk
  (`walkBoards`, a near thing). Every named front goes down to its ground (`LOOK.toGround`), so a street that falls away under it shows no
  plain wall; `LOOK.large` lets a short word fill its board. It is not in `listed.ts`, because a line there changes a house's storeys and its
  neighbours' eaves, which are solid. A board says a trade and no more: no firm, brand or person. The words' sheet has 48 cells, 40 of
  them used; the goods' sheet (48 tiles) is full, its tile 39 is the drawn blind, and a new trade goes at the end of both.
  `tests/fabric/trades67.test.ts` holds every other shop to `tests/fabric/shopsDealt.json`: a change to the deal, to a landmark's shop walls
  or to which houses are shops needs that file dumped again, with the reason. Still open: the
  wool shop at No. 8 Duke Street (D367).
