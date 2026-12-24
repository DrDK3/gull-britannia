# The small things in the middle of the screen (agent `things`, 24 December 2026)

Brief: `briefs/things.md` (B-4, B-8, B-15, B-17, B-21 of the tenth review) and `briefs/loose.md`. Branch `agent/things`,
from `lead/b10`. All seven items are built. Drawing only: nothing solid moved, no bake is committed, no cap is raised.

## My own list, from the "before" pictures

From where a player's camera is, on the build I started from (the left half of every picture in `docs/screenshots/things/`; the right half is after), loudest first:

1. In the beak: a dispatch is a coloured slab with three dashes, a warrant a white one, a tin a disc.
2. File 7's lane: a green block of 22 m with yellow lines, over a hull with no planks; a whaler whose thwarts hang in her.
3. The market: a board with coloured boxes; a customer's basket sunk in the skirt.
4. The dog: boxes on box legs, beside a man with a face.
5. The kiosk without a door's handle or a floor; the pillar box a plain drum; the bin a bent plate; the bus stop's words dashes.
6. The band: the bayan a black brick, the contrabass a plank.
7. The lectern's badge in front of a lectern too narrow for it.

## Item by item

| Item | What it is now | Triangles before → after |
| --- | --- | --- |
| 1. In the beak (`src/gull/view/items.ts`) | Every kind drawn as itself: the fish head has an eye, a gill plate and a cut neck; the dispatch a flap, a seal and a ribbon; sheets hang when held and lie flat when not; the wheel has teeth to count; the crab stands on its legs | chip 44 → 96, crust 24 → 252, fish head 12 → 984, bun 244 → 406, dispatch 88 → 826, document 52 → 600, worm 80 → 504, crab 152 → 852, sandwich 36 → 768, tin 24 → 766, wheel 284 → 802, potato 90 → 224, film 40 → 532, biscuit 48 → 401, chips 168 → 784, dossier 48 → 772, annex 72 → 506, lid 64 → 720, warrant 72 → 504, carbon 96 → 608, a thrown paper 32 → 562, a sandal 12 → 568; the pasty (402), the mackerel (522) and the sugar (432) were the standard and stand |
| 2. The dog (`src/render/period/streetDog.ts`) | A terrier in four coats, on a lead that reaches the hand | 144 → 1,472 with its lead; 450 plain |
| 3. In the hand (`src/render/period/handThings.ts`) | Basket with a hoop and a shopping's worth in it, strapped case, cone, cup, reel and float, a bucket with a crab in it, keys, bellows and strings | basket 12 → 704 to 856, case 24 → 266, cup 52 → 246, cone 48 → 270, rod 28 → 416, bucket 84 → 308, ball 80 → 168, crabline 12 → 114, glasses 116 → 378, balalaika 116 → 225, bayan 120 → 488, contrabass 132 → 241, tambourine 168 → 316, permit 24 → 176, clipboard 36 → 168 |
| 4. The stalls (`src/render/landmarks67/stallGoods.ts`) | Greens, fruit, eggs, flowers, baskets and the inspection's one cucumber; scales, cash tin, prices; an awning that sags | about 300 → 1,536 to 4,146 a stall within 70 m; about 180 beyond |
| 5. The furniture (`src/render/period/furnitureDrawn.ts`) | Kiosk with a door, handle and sill; pillar box with cap, aperture, plate and door, no cipher; strap bin with a rim and litter; BUS STOP, SLOW and CROSS ROADS in letters; the fingerpost's names painted out (D236) | kiosk 726 → 942, pillar box 290 → 964, lamp box 60 → 256, bin 76 → 456, placard 24 → 256, bus stop 144 → 472, fingerpost 308 → 428, signs 84 and 276 → 266 and 474; telegraph pole made lighter |
| 6. File 7's craft (`src/gull/view/m7craft.ts`) | Three lighters with three cargoes one can name (beer and gas; cabbages and onions; tea) under lashed tarpaulins, planks, bitts, windlass, hut; a clinker whaler with risings, stretchers, oars, rudder; a stage with bridles, pots and the painters' tea | lighter 428 → 11,010, 11,272 and 8,686; whaler 676 → 3,130; stage 172 → 1,815 |
| 7. What hung in the air | The lectern is as wide as its panels; the ledge's ring hangs in its face; the Wendy's trawl doors hang by chains from their gallows; the halt's treads stand on strings; the Colonel's dinner is on his desk (it was outside, on the other side of the wall); the steamer's bell has an iron and her ventilators their mouths; the boom's ladder is hitched to the boom | the measure now finds none in any of them |

**Not touched: the bench.** The benches in the town are `benchGeometry()` in `src/render/population.ts` (232 triangles, with
slats, ends and arms already, and baked). `furniture.ts`'s own `bench` is drawn nowhere but in the studio.

## Sources and confidence

No source was fetched. The kiosk, the pillar box, the 1964 signs, the telegraph pole and a pulling boat's build are common
knowledge (**A**), as are a market stall's goods and prices for a June of the 1960s (**A**: prices are plausible, not
looked up). The lighters' cargo is the game's own joke.

## Interfaces the next agent needs

- `buildItem(kind)`, `holdItem(object, held)` and `GRIP_AHEAD`, all in `items.ts`. A kind may hold two meshes, lying and hanging.
- `smallShapes.ts`: `sheet`, `sweep`, `lettering` (English and the Russian letters it wants), `Pile` (many small things, one mesh).
- `furnitureGeometry(id, far, form)`: `'solid'` is what the bake reads and does not change; `'draw'` is what is seen.
- `crowdPropsGeometry(props, low, held)`: `held` says that the thing's holder is there, so the thing is placed clear of them.
- Studio: `item:`, `thing:<id>/<k>|held`, `stall:<goods>`, `gull:carry/<kind>`, `set:lighter|0..2`.
- Pictures: `tools/things/run.sh t1 t2 t3` (needs `RAW`, `OUT`; `DIST` and `GFX` optional).
