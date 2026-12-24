# The river's larger ships, second sitting (agent `ships2`, O-93)

The first sitting (`reports/agents/ships.md`) redrew five ships. This one did the rest of what sails: the Steamboat Company's boats,
the passenger ferry, both car ferries; a wave at each bow; the ships solid to what is drawn; two names. All five items of the
brief are built. **A bake is wanted** (section 5). Nothing under `public/geo/` is committed.

## 1. What was redrawn

| Vessel | Drawn | Near, before → after | Far, before → after |
| --- | --- | --- | --- |
| MV Dartmouth Castle | Full round stern, flare and sheer; a saloon of framed square lights that follows her side; teak wheelhouse one sees into; slatted benches on iron ends; canvas awning on hoops; cowls, lifebuoys, tyres on lanyards | 10,189 → 19,558 | 8,429 → 2,904 |
| MV Berry Castle | The same family | 9,031 → 14,962 | 7,671 → 2,176 |
| Cardiff Castle (under way) | The same, with passengers and a helmsman | 39,513 → 52,828 | 37,657 → 3,384 |
| The Greenway boat | The same, small | 18,009 → 24,316 | 16,793 → 2,072 |
| Passenger ferry (Humphrey Gilbert) | A long low launch: ten framed lights a side, half-doors, varnished band, wheelhouse, short buff funnel | 24,651 → 29,200 | 22,455 → 2,286 |
| Higher Ferry No. 7 | Prows and gates, plated deck with tyre tracks, slotted paddle boxes with the floats behind, a control tower with a man in it, guide wires and sheaves | 13,376 → 28,754 | 11,428 → 4,558 |
| Lower Ferry's float | Planked deck, bolted timber strake, steel angle, ramps and chains | 9,566 → 11,486 | 8,738 → 2,830 |
| Lower Ferry's tug | Buff belting, rope bow fender, framed wheelhouse, capstan, towing bitts | 12,809 → 11,018 | 11,385 → 1,772 |

The far shape is more than a tenth of the near one for the Dartmouth Castle (15 %), the Berry Castle (15 %), No. 7 (16 %), the float (25 %) and the
tug (16 %): the brief asked for a tenth. What is left in them is hull, houses and deck, and every one is well under half of what it was.
The five ships of the first sitting are unchanged but for names and a few stray triangles.

**Lettering.** The coaster's, the tanker's and every redrawn boat's name is painted in strokes on the shell itself; the cruiser's 412 and
name are laid on her plating's own triangles, 4 cm off (they stood on a flat strip off the flare). The toll board says the same words on three lines.
New words in the world: `PENDING REPLY`, `ЗАВАРКА`, `STRONG TEA`. Two web searches (24 December 2026) found no real ship of either name; Lloyd's Register was not searched.

## 2. Sources, and how sure

Read for what each boat is; nothing copied: Simplon Postcards' pages on the River Dart Steamboat Co, the Dartmouth ferries and British Rail's
Kingswear ferry; a colour photograph of the former Berry Castle of 1977; `docs/1967/afloat.md`. The table is in `docs/1967/ships.md`.

- **From a source:** Dartmouth Castle 1948, Berry Castle 1949, Cardiff Castle 1964, and what each carried; No. 7 of 1960, diesel-electric, paddles, on wires; Hauley IV and V of 1965 and 1966; two 55-foot wooden ferries by a Bideford builder, 1957 to 1972; the Berry Castle's stern, benches, cowls and wheelhouse.
- **Estimated:** No. 7's tower and her green in June 1967 (she was grey, green, red, then blue; no dates found); the layout inside the ferries; all small gear.
- **Known to be unlike:** the Berry Castle had a saloon of ten windows under a promenade deck. Ours keeps the old low deck, since the true one moves what a gull stands on (D286).

## 3. Under way

`bowWave` (`src/render/afloat/bowWave.ts`): foam along each vessel's own waterline, its height a share of v²/2g, for the Cardiff Castle, the Greenway boat,
the passenger ferry, the tug, the float, No. 7 (both ends, for she goes both ways) and the Duke. Its cost is one draw and under 260 triangles for a vessel that is moving, none for one
that is not. The long wake stays the water shader's; no number of `src/render/water.ts` is changed. The Duke, whom the traffic does not know of, now reaches it too. Under
reduced motion the foam stands still. A lying vessel has none.

## 4. How each measured shape was shown unmoved for items 1 to 3

`tools/ships/measure.ts` measures every vessel with the game's own `shapeOf` against the shapes as I was given them: all "same" before item 4 was begun.

## 5. Solid to what is drawn (item 4; its own commit, "Ships and river boats are solid to what is drawn (D258)")

What is drawn of a ship at every distance is now what is measured, 0.4 m at a time along her instead of 1 m. Done for the five ships and, since no
deck moves, the Castle boats, the Greenway boat and the passenger ferry. The Lower Ferry's float and tug and No. 7 keep their old shapes.

| Vessel | Solid boxes / posts, before → after | Solid and drawing agree (0.2 m, a pace of 0.25 m), before → after | Where the solid is |
| --- | --- | --- | --- |
| The coaster | 76/3 → 317/6 | 72 % → 89 % | bake, `vessels` |
| The tanker | 84/3 → 231/5 | 84 % → 94 % | bake, `vessels` |
| PS Kingswear Castle | 59/1 → 134/1 | 73 % → 89 % | bake, `vessels` |
| PS Totnes Castle | 51/0 → 137/0 | not measured → 92 % | bake, `vessels` |
| PS Duke of Devonshire, lying | 94/36 → 286/6 | not measured → 94 % | bake, `vessels` |
| MV Dartmouth Castle | 86/3 → 116/3 | 76 % → 88 % | bake, `vessels` |
| MV Berry Castle | 65/4 → 100/4 | 73 % → 86 % | bake, `vessels` |
| Cardiff Castle | 89/3 → 183/3 | 80 % → 91 % | `moverShapes.json`, committed |
| Passenger ferry | 44/5 → 62/5 | 78 % → 89 % | `moverShapes.json`, committed |
| Greenway boat | 49/4 → 93/4 | 67 % → 86 % | not in the game's lists today |

**What the bake should change: the scenery's `vessels` list in `collision.json`, those seven ships, and nothing else.** No cell of any grid, no post list, no
`moorings`, no `cars`. I ran no trial bake (the brief: I bake nothing), so this is by reading and by `measure.ts`. Until then the game stands gulls on the old shapes, and the tests' real town too.
Decks, roofs, hatches and box tops are within 0.13 m of where they were (`tests/gull/vessels.test.ts` holds 25 of them). New to a gull: small gear is solid (the coaster's windlass at 3.6 m on her 2.8 m forecastle, her bulwarks, boats on the coaster and tanker).

**`steamerSolids` is the lead's, and I have not touched it.** While a file draws the Duke herself (free flight, Files 1, 2, 3 and 5) she is solid by that function: a plain box 7.2 by 52 m
to 1.6 m, so there is up to 3 m of solid air beside her stem and stern, and her deck is flat where the drawn one sweeps up forward. What I would change: cut the hull's one box into slices to the drawn
beam and sheer (the measured shape in the bake's list has them), and leave the saloon roof (3.9 m), the box tops, the funnel and the mast exactly as they are, with File 5's flights in hand.

## 6. The budget

`npm run e2e -- --only budget`: exit 0, 35 of 35, both presets, no cap raised; before my first change the same. (The last build trims the tug by 400 triangles more.)

| Preset | View | Draw calls | Cap | Triangles | Cap |
| --- | --- | --- | --- | --- | --- |
| Smooth | s05_town_roofs_oblique | 394 → 399 | 435 | 3.54 M → 3.55 M | 3.65 M |
| Smooth | s08_lower_ferry | 649 → 643 | 730 | 4.11 M → 4.04 M | 4.15 M |
| Smooth | m1_opening | 550 → 554 | 595 | 4.06 M → 4.03 M | 4.20 M |
| Smooth | m6_opening | 425 → 427 | 520 | 3.91 M → 3.92 M | 4.05 M |
| Balanced | s05_town_roofs_oblique | 891 → 892 | 1000 | 8.60 M → 8.58 M | 8.80 M |
| Balanced | s08_lower_ferry | 1249 → 1217 | 1370 | 8.57 M → 8.41 M | 8.75 M |
| Balanced | m1_opening | 1514 → 1528 | 1750 | 11.47 M → 11.38 M | 11.65 M |
| Balanced | m6_opening | 1628 → 1648 | 1990 | 13.57 M → 13.60 M | 13.90 M |

The "after" figures also carry `lead/b10` as merged, the street additions of `enrich2` among it.

## 7. Verified

Every command by its exit code, all 0: `npm run typecheck`, `npm run lint`, `npm run build` (after the last merge of `lead/b10` for the first two), and one at a time with `npx vitest run`:
vessels, bowWave (new), afloatModels, fittings, looseCraft, craft, moverShapes, solids, afloat, shapeLevels, steamer, m5, additions, riverTraffic, garrisonPosts, flagsWind,
signsFit, cruiser, trafficView, movers, m5pilot, m6pilot, strangerFinishes5, strangerFinishes6. The full `npm test` was left to CI, as asked.

Pictures, `docs/screenshots/ships2/`, before on the left and after on the right from the same eye: `balanced_*`, `smooth_*`, `ultra_*`. The waves (`*_wave`, `*_dukeway_*`), names and the cruiser's lettering
have no before. The passenger ferry's before was only caught on Ultra (on the other two the eye found her away). The Greenway boat is not in the game's active traffic, so she was seen only in the
browserless drawing (`studio_greenway.jpg`).

## 8. Handoffs

- `// handoff: (ships2)` in `src/gull/view/gullScene.ts`: `alsoUnderWay` gives the water one more vessel, the Duke; `src/gull/app/game.ts` sets it.
- `tools/shine/shots.cjs`: a view may name `run`, seconds of the file to run first (not marked; a tool).
- `src/gull/view/solidShapes.ts` reads `userData.solidSlice` from a model.

## 9. Left, and still wrong

- Five far shapes are over a tenth of their near ones (section 1).
- The river boats' and the Kingswear Castle's solids still differ from the drawing at 9 to 14 % of places, nearly all one cell at an edge, a bulwark or a sloping roof.
- The float, the tug and No. 7 are still solid to their old outlines: their decks carry cars and people by it, and the tug's fits (84 %).
- Nobody has watched a bow wave move: still frames only. The foam's height at low speed is an estimate.
- `nameOnHull` (`src/render/afloat/ferries1967.ts`) has no caller left on the ships; it is kept, as asked.

## For the owner

1. **D286. Should the Berry Castle and the Dartmouth Castle have their true decks?** *Recommended: not now.* It moves the deck a gull stands on.
2. **D287. Are PENDING REPLY and ЗАВАРКА (STRONG TEA) the right names?** *Recommended: keep both.*
3. **D288. What colour was the Higher Ferry in June 1967?** *Recommended: keep the green until somebody has a dated photograph.*
4. **D289. Bake the ships to their new outlines?** *Recommended: yes, with the next bake.*
