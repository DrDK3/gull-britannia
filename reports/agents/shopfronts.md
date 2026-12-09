# Shopfronts agent: shop windows with something in them (agent/shopfronts)

Status: started. This note is kept current.

## The owner's words (9 December)

> "All shop windows look the same and need to be improved - they are currently all blank slabs of grey."

## Plan

1. Every shop has a door: a shop's street front with no door bay that the ground allows gets one anyway, in the bay
   that suits best. The audit (`tests/fabric/facadeAudit.test.ts`) counts doorless shops and holds them at nought.
2. Trades chosen so that no shop matches its neighbour (`src/render/fabric/shops.ts`, pure). More trades on the
   fascias: greengrocer, fishmonger, bookseller, confectioner, post office, bootmaker, jeweller, radio, bank.
3. The shopfront drawn as one was in 1967 (`src/render/fabric/facade.ts`): stall riser (tiled, panelled or
   rendered), panes with a transom light, a recessed doorway with a glazed door, pilasters and consoles.
4. Goods in every window: one canvas-painted display per trade (`src/render/fabric/goods.ts`), behind glass that is
   darker inside than out, with the sky faint in it. A few lit at night.

## Views

`tools/shopfronts/mk.cjs` writes the steps: eight shop streets by day, two from the air, two close (one at half a
metre), and two streets by night (File 6).
