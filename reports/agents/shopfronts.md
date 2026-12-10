# Shopfronts agent: shop windows with something in them (agent/shopfronts)

Status: done, waiting for the lead. Branch `agent/shopfronts`, from main at b04725f, with main at ad51a37 merged in.
Nothing baked; nothing added proud of a wall.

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

After merging main at ad51a37 (clean, no conflicts; nothing in `src/render/dressing/` or `public/geo/` touched by
this branch): typecheck exit 0, lint exit 0, `npm test` exit 0 (103 files, 966 tests).

### Pictures

`docs/screenshots/shopfronts/`, 52 JPEGs at 960 by 540, each under 80 kB, named `<view>_<preset>_<before|after>.jpg`
(`high` is `?quality=high`, `low` the default preset). Eight shop streets by day (s1 Fairfax Place, s2 Duke Street,
s3 Foss Street, s4 Lower Street, s5 Higher Street, s6 the Quay, s7 Victoria Road, s8 Kingswear Fore Street) on both
presets; two from the air (a1, a2) and two close (k1 at about a metre, k2 at half a metre) on both; and two by night
(`s1_fairfax_place_m6`, `s2_duke_street_m6`, File 6, high). Steps: `node tools/shopfronts/mk.cjs` writes them;
`node tools/shoot.cjs <url> <out> tools/shopfronts/day.json`. "Before" is main at b04725f.

What I saw: before, every shop window was a flat blue-grey panel under a fascia. After, the baker's loaves, the
grocer's tins in pyramids, the newsagent's magazines and the antique dealer's candlesticks and plates read at 30 to
90 m; at half a metre the tiles of the riser, the glazing bars and the price cards read. The doors are there
(Fairfax Place's OUTFITTER and WOOL SHOP included). The low preset is the same, slightly softer. By night about a
quarter of the shops glow warm and the rest are dark glass.

### Load and frame budget

- Load to the title, `node tools/measure-load.cjs http://127.0.0.1:4238/ 3`, medians: before 29.8 s, after 31.1 s
  (after's runs were 31.4, 31.1 and 19.1 s). Two other agents were running browsers at the same time, so the spread
  between runs (12 s) is far bigger than the difference. The cost that is new is painting the goods atlas
  (2048 square on high, 1024 on low) once at start. Worth measuring again on a quiet machine.
- `tools/budget.cjs`, balanced, s01_embankment_street and s16_bayards_cove: draw calls, triangles and programs
  unchanged in every pass and every group (1111 / 6.64 M and 999 / 7.87 M, before and after). It adds one texture:
  about 22 MB of GPU memory with mipmaps on high, 5.5 MB on low.

### Nothing new for the bake

There is no new geometry: the riser, pilasters, consoles, doorway, blind box and goods are all drawn in the facade
shader on the existing walls. Nothing stands out from a wall, so nothing new is solid, nothing for `gatherPosts`, no
bake needed. The blind is shown rolled in its box only; a blind let down would be geometry proud of the wall (in the
`dressing` group), and I left it out.

## What is left, and for the owner

- **Blinds let down** on a sunny street (a sloped canvas over the pavement in `dressing`), if wanted.
- **Kingswear's Fore Street now has shops** (nine), some where there were house fronts with doors and windows. The
  rule is "the street edge is at the kerb"; say if Kingswear should stay residential.
- **The glass is a picture, not depth**: at a glancing angle the goods slide with the glass. Parallax in the shader
  would fix that at some cost; not done.
- The load difference wants a second measurement on a quiet machine.
