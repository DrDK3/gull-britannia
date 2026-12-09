# Shopfronts agent: shop windows with something in them (agent/shopfronts)

Status: done, waiting for the lead. Branch `agent/shopfronts`, from main at b04725f (main had not moved at the last
fetch, so there was nothing to merge). Nothing baked; nothing added proud of a wall.

## The owner's words (9 December)

> "All shop windows look the same and need to be improved - they are currently all blank slabs of grey."

## What changed

All of it is drawing. Nothing in `src/gull/game/`, the collision tools, `src/render/dressing/`, `roads.ts`,
`period/street.ts` or `population.ts` was touched.

1. **A door on every shop.** `src/render/dart.ts` (marked `// Gull Britannia: (shopfronts)`) now picks, before the
   walls are drawn, the one street edge and bay where each shop's door goes: a door bay the ground allows if there is
   one, else the bay whose ground is nearest the floor (`shopDoorBayOn` in `src/render/fabric/bays.ts`). A shop's
   street walls carry only that door, and the door bit is set on every wall piece the doorway overlaps (a gable split
   at its ridge used to lose it). Doorless shops: 16 of 162 on main, 0 of 161 now (OUTFITTER and WOOL SHOP in Fairfax
   Place and ANTIQUES in Lower Street among them). The count moved by one shop between the two runs of the audit; I did
   not chase which.
2. **Kingswear has shops.** The hillside rule (`b.b < 7`) had left Fore Street with none; a building whose street
   edge is at the kerb now qualifies whatever its height band.
3. **Trades and looks, no two neighbours alike** (`src/render/fabric/shops.ts`, pure, tested in
   `tests/fabric/shops.test.ts`). Twenty-five trades (nine new: greengrocer, fishmonger, bookseller, confectioner,
   post office, bootmaker, jeweller, radio and television, bank). Each shop's trade and look are seeded by its building
   number (`k`; nothing renumbered) and stepped past any neighbour's: a neighbour is a shop whose front is within 2.5 m
   and parallel within 35 degrees, or meets it at a corner. The look is five bits: stall riser (render, panelled,
   coloured tiles, white tiles; tiles kept for butcher, fishmonger and fish and chips), panes (plate, two lights, three
   lights, small panes), a blind box, and no name board (for the landmark fronts that carry their own lettering).
   Audit: 101 neighbouring pairs, 0 with the same trade, 0 with the same look, all 25 trades used.
4. **The 1967 shopfront, in the facade shader** (`src/render/fabric/facade.ts`, no new geometry): stall riser with
   a cill; window in lights with glazing bars, transom and transom lights; a recessed doorway with reveals, a glazed
   door over a panel and a tiled step; pilasters with consoles; fascia and cornice with the trade's name; a blind box
   on some. Plinth and house-window bands are kept off the shop floor.
5. **Goods in every window** (`src/render/fabric/goods.ts`): a canvas atlas of 32 displays (4 by 8 tiles of 512 by
   256), one per trade and seven alternates (a thin grocer, a second baker, greengrocer, newsagent, butcher and chemist,
   and frosted glass for the bank, hairdresser, tea rooms and cafe). Prices in old money on cards. The occupation shows
   lightly and never on the glass: the thin grocer's shelf has "NO SUGAR" and a ПЕРЕРЫВ card, the second newsagent an
   ОЧЕРЕДЬ card, both words from `RUSSIAN` in `src/render/dressing/texts.ts`. No brand, logo or person.
6. **Glass that reads as glass**: the display is lit at the front and darker towards the back and the top, with a
   fresnel sky reflection and a sheen. About a quarter of the shops are lit by night, in the colour of their goods.
7. **Low preset**: the same fronts and goods; the goods atlas is half size (1024 square).

## Interfaces

- `TRADES`, `LOOK`, `shopCode(trade, look)` and `Shops` from `src/render/fabric/shops.ts`. The shader reads
  `aFace.w = trade + 64 * look` (trade 0 is not a shop; the Royal Castle's navy front keeps 0 and shows frosted glass).
- `DartScene.shopsBuilt`: one entry per shop (`num`, `trade`, `look`, `edges`, `door`), for the audit and anyone else.
- `goodsAtlas(scale)`, `paintTile(g, k)` from `src/render/fabric/goods.ts`.

## How it was verified

- `npm run typecheck` exit 0, `npm run lint` exit 0, `npm test` exit 0 (101 files, 943 tests).
- `tests/fabric/facadeAudit.test.ts`: the facades' holds are still at nought, and two new ones: 'gives every shop a
  door' (more than 150 shops, 0 doorless) and 'makes no two neighbouring shopfronts alike' (more than 80 pairs, 0 same
  trade, 0 same look, 25 trades).
- Pictures: see below.

RESULTS_PLACEHOLDER
