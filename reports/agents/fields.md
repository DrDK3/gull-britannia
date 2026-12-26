# fields: what the animals stand in

Branch `agent/fields`. Hedgebanks, gateways, pasture and troughs. Drawing only: nothing solid, nothing baked, no
creature moved, no tree planned, no word added for the player.

## Before: what a stranger would call wrong

Twelve views on Balanced and on Smooth, `docs/screenshots/fields/before-*.jpg`. Most visible first in each.

| View | Wrong |
| --- | --- |
| hedge-3m, hedge-15m | A dark, flat-sided prism on a pale wedge, square at its ends; the field a smooth felt |
| junction | Prisms that do not meet: a notch at every bend; olive-brown ground |
| steep, lane | The bank juts at the pavement; one height and one green all the way |
| road | Half the picture one olive colour; no way into any field |
| wood | The hedge cut off square at the wood's edge |
| herd | Cattle on a snooker table, with green boxes behind them |
| kingswear-hill, creek-hill | From 60 m, fields are blobs of one colour each |
| hill-air | Hedges go in 10 m steps, like a staircase |
| embankment | Hedges cannot be told on the skyline (they still hardly can: they are 2 km off) |

## What changed

- **Hedgebanks** (`src/render/green/hedgebank.ts`, new, pure; `hedgeField.ts`, new). The plan's 1,469 lengths are
  joined into curves, eased (at most 3.3 m in the open, 0.9 m on the banks the herds know), 1.2 to 3 m high by place,
  dying away at a free end or stopping at a gatepost. The bank is earth and turf with lengths faced in dry stone.
  A plain form is drawn in 400 m tiles; within 48 m (30 m on Smooth) each length has a near form with leaf sprays,
  grass, bramble, fern, cow parsley and foxgloves. Near lengths are made two at a time in play.
- **Gateways**: 40, only where a road, lane or track passes within 14 m, 45 m apart at least. 3.3 m gap, granite or oak
  posts, a five-barred gate with strap hinges and a latch, the ground trodden to red earth.
- **Pasture** (`src/render/green/ground.ts`, paint): sward patches, buttercup meadows, blades, rank tufts, dung,
  daisies, damp places, beasts' paths, hay in windrows, long grass at a hedge's foot. **Texture reads added: none.**
  The mask's G, which meant a vegetable plot in the towns, means a hedge's foot or a gateway outside them.
- **Troughs**: six, at the foot of a bank beside a herd, inside the strip the beasts already keep their noses out of.
- **No field barn.** The gull would fly through it; made solid it is a bake.

## Interfaces

`TownGreen.field` (`lines`, `triangles`, `drawn`, `update(eye, most)`), `WoodlandInput.ways` (from `waysOf`),
`HedgeRules.beasts`. `hedgeFit` and `HEDGE_BENDS` are gone from `placeGreen.ts`, and their test with them.
`planHedges`, `HERDS`, `BANKS` and `wildlifeHerds.digest.json` are unchanged. No handoffs.

## Verified

- Type check and lint clean. Each alone, all passed: the five files in `tests/green/` (40 tests, 12 of them the new
  `hedgebank.test.ts`), `wildlifeHerds`, `wildlife`, `faunaView`, `grassOver`, `finish`, `kingswear5`, `backPlots`,
  `roadAudit`, `m1pilot`, `m6pilot`, `openings`; `creek67` passed too, before the last changes to the drawing.
- `gate` 31 of 31, `budget` 35 of 35, before and after. No cap raised, no shader warning.

| | Before | After | Cap |
| --- | --- | --- | --- |
| Programs at the title | 55 | 55 | 56 |
| Made at the title | 1,250 | 1,325 | 1,726 |
| Vertices at the title | 7.24 M | 7.33 M | 7.73 M |
| Smooth, s05: calls / triangles | 403 / 3.55 M | 417 / 3.47 M | 435 / 3.65 M |
| Smooth, s08 | 645 / 4.00 M | 664 / 3.92 M | 730 / 4.15 M |
| Smooth, File 1 | 565 / 3.91 M | **580** / 3.83 M | **595** / 4.20 M |
| Smooth, File 6 | 448 / 3.82 M | 460 / 3.73 M | 520 / 4.05 M |
| Balanced, s05 | 901 / 8.63 M | 941 / 8.57 M | 1,000 / 8.80 M |
| Balanced, s08 | 1,231 / 8.51 M | 1,250 / 8.43 M | 1,370 / 8.75 M |
| Balanced, File 1 | 1,562 / 11.24 M | 1,608 / 11.08 M | 1,750 / 11.65 M |
| Balanced, File 6 | 1,740 / 13.74 M | 1,784 / 13.67 M | 1,990 / 13.90 M |

The "after" build also holds two merges of `lead/b10`, so not every difference is mine. Triangles fall because the
hedges were 111,644 in every view and are now 71,739 in tiles; calls rise because of the tiles. A near length is 1,756
triangles on average and 2,641 at most, with 44,000 in all (18,000 on Smooth). None of the four budget views stands
beside a hedge. One near length takes about 1.5 to 2.3 ms to make here (timed before the last details were added).

After pictures: `after-balanced-*` (two in the evening, `eve-`), `after-smooth-*`, `after-ultra-*` (gate-1, herd).

**Not checked:** a trial bake (I bake nothing). The hedges are in the `woodland` group, which the bake skips, and the
ground's height is untouched, so none is expected. Frame time was not measured; the ground's shader has more noise in
it than it had. The beasts' paths and damp places are in the shader, but I did not find a clear beasts' path in any
picture, so take those as unseen. Wikipedia answered 429 three times and was left alone: the hedge rests on the notes
already in `docs/1967/green.md`, and everything new there is marked E.

## Where it falls short of a photograph

- **The turf within 5 m is still paint**, soft at a gull's eye level: the weakest thing in the close views. Real blades
  want instanced tufts round the camera, which `hedgeField.ts`'s near form could carry in the same material.
- The hedge's body is a skin with leaf painted on it; only its sprays are leaves. A photographed leaf atlas (CC0) would
  do more than more noise: a texture and a read.
- The bank's grass between the tufts is smooth from 2 m. The far form is plain from 48 m, and its change can be seen.
- Looking into a low sun the field goes nearly black: the whole scene's light, not the paint's.
- The South Devon cow close to is faceted, in flat squares of two browns. It is the animals' model, not mine.

## Decisions for the owner (open)

- **D428** Hay: a field the picture has straw-coloured is hay if a draw by 150 m squares allows it, about two in five.
- **D429** The hedges' 10 m steps are eased in the drawing only, by up to 3.3 m; the plan is as it was.
- **D430** Forty gateways by the rule above. No source for where the gates were.
- **D431** Should hedgebanks be solid? The gull flies through them. I recommend not yet: a bake and every file's flights.
- **D432** Pasture is painted greener than the July picture, and some of it in flower by a noise of the place.

Refusals by a permission or safety check: none.

## Proposed paragraph for CLAUDE.md

- **A hedgebank is planned in one place and drawn in another.** `planHedges` (`src/render/green/placeGreen.ts`) gives
  the lengths, and the herds' `BANKS` are frozen from it: do not change it for looks. `hedgeLines`
  (`src/render/green/hedgebank.ts`) joins and eases them for drawing, at most 0.9 m beside a herd, and chooses the
  gateways and troughs; `HedgeField` (`hedgeField.ts`) draws a plain form in tiles and a near one about the camera, all
  in the flower beds' material (`speckled`, `townGreen.ts`), so that there is no new shader program. None of it is
  solid. The green mask's G is a vegetable plot in the towns and a hedge's foot or a gateway outside them
  (`FIELD_MASK`). `tests/green/hedgebank.test.ts` holds it.
