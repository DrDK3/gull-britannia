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

## What changed in the solid town

Nothing. A trial bake of the finished build (`bake:collision`, then `bake:diff`): 0 cells changed in all nine grids, "No cell
changed. No list changed." It was put back (`git checkout -- public/geo`).

## The budget (`npm run e2e -- --only budget`, 35 of 35 before and after)

Draw calls / triangles a frame. "After" includes `lead/b10` as merged on 24 December, whose traffic change accounts for the fall
at File 6's opening; it is not this round's saving.

| View | Performance before → after | Cap | Balanced before → after | Cap |
| --- | --- | --- | --- | --- |
| town roofs | 398 / 3.54 M → 399 / 3.54 M | 435 / 3.65 M | 899 / 8.56 M → 901 / 8.62 M | 1000 / 8.80 M |
| Lower Ferry | 663 / 4.11 M → 663 / 4.12 M | 730 / 4.15 M | 1283 / 8.53 M → 1283 / 8.59 M | 1370 / 8.75 M |
| File 1's opening | 562 / 4.03 M → 562 / 4.04 M | 595 / 4.20 M | 1550 / 11.33 M → 1550 / 11.44 M | 1750 / 11.65 M |
| File 6's opening | 467 / 3.94 M → 430 / 3.84 M | 520 / 4.05 M | 1812 / 13.75 M → 1654 / 13.47 M | 1990 / 13.90 M |

The pinch is still the lower preset at the Lower Ferry: about 30,000 triangles of room.

## How it was verified

- **CI on 8d81a00** (all the work, before `faces` was merged): every job passed, that is type check, lint and build, the
  unit tests in five parts, and every browser suite.
- **The full `npm test` here did not finish.** Other agents shared the machine, and my own 90-minute limit stopped it. Until
  then seven tests in six files had failed (`peopleTown`, `trains`, `firststarts1` and `2`, `tankPatrol`, `patrols`), each
  having run past its time limit; no reason was printed, because the run was stopped. I began them again alone and stopped that
  too, to merge. All six files passed on CI.
- **After merging `lead/b10` with `faces`:** type check, lint and build exit 0; the 19 test files nearest this work, 234 tests,
  exit 0; the budget suite 35 of 35 (the pinches: Lower Ferry on Performance 4.12 M of 4.15 M, File 1's opening on Balanced
  11.49 M of 11.65 M); eight Balanced views looked at again, with the new people holding the new things. The full suite and the
  trial bake were not run again on the merge.
- Pictures: 30 pairs on Balanced and Performance, one on Ultra, in `docs/screenshots/things/`.

## Handoffs (marked `// handoff: (things)`)

- `src/gull/view/heightCapture.ts`: the bake asks for the furniture's `'solid'` form, and leaves out `market-day` by name.
- `tests/gull/landmarks67.test.ts`: the landmarks' cap on meshes goes from 7 to 9, because the stalls are two meshes of which
  one is drawn at a time.

Not marked, but touched outside my own files: `src/render/population.ts` (tells the props whose holder is there),
`src/render/landmarks67/index.ts` (the stalls' LOD), `src/studio/subjects.ts` (new subjects), and the mends of `loose.md` in
`src/gull/view/props.ts`, `m5props.ts` and `m6props.ts`.

## Left, and still wrong

- On Performance the furniture and the hand things are the plain forms, so the pillar box and the bin look as they did.
- The nest's own bits of rubbish and the goods painted in shop windows are at the old standard; neither was in the brief.
- The fingerpost was looked at in my own drawing tool and not in the town: no good eye was found for it.
- Load time was not measured.
- The scoped view was not looked at with the new hand things.
- For `faces`: nobody's arm hangs with a weight in its hand. So a basket sits on the arm that is held out, and a case or a
  bucket stands beside the right foot. An arm straight down at the side, with a closed hand, would let all three be carried.

## For the owner

- **D234.** Ten of the things in the beak have more triangles than the brief's 600 (up to 984). Keep them? I would.
- **D235.** The market's stalls are drawn whole within 70 m and plain beyond. All right? I think so.
- **D236.** The garrison has painted the place names off the old fingerposts and left the miles. Do you want that? I would keep it.
- **D237.** The lighters carry beer, cabbages and a great deal of tea, in Russian. Is that the cargo? I would keep it.
