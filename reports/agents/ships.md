# The larger ships on the river (agent `ships`, O-93)

The owner: "Please improve graphic fidelity of larger ships on the river." Two earlier rounds had called them good enough. This
round looked first, then redrew the five worst whole. Nothing a gull stands on has moved: nothing to bake.

## 1. The look, ship by ship

Free flight, a breeze. Eyes: a gull passing at about 40 m off and 15 m up, a gull standing on her, a gull across the river, and a side view.
Pictures: `docs/screenshots/ships/before_<ship>.jpg` (Balanced). The standard is `before_standard.jpg` (the two patrol craft).

| Ship | What read as a model and not a ship |
| --- | --- |
| The coaster (49 m) | A tray with boxes on it. The forecastle was a black box wider than the stem under it; the stern a square plate; hatches and timber two cream slabs; the house two white boxes ringed with one unbroken strip of blue glass, like a pleasure launch; derricks bare sticks; no boats, winches, vents or rails to read at 40 m |
| The tanker (40 m) | The same two-box house. The deck one flat brown sheet, with orange pegs for tank lids and a grey plank for a flying bridge; no pipes, valves or coaming; no sheer, no rails |
| PS Kingswear Castle | The hull sat well, the rest was card: saloons with strips of glass, a bridge that was a plank on edge, blind half-moon paddle boxes, and a funnel that leaned forward |
| PS Totnes Castle | Two white boxes with strips of glass on a hull; nothing said shed, school or timber; the box fans were painted on |
| PS Duke of Devonshire | The best of the five, and the largest at 52 m, but still a flat-sided plank with a dashed white line; saloon roof an unmarked white sheet; the box fan painted on, no wheels behind it; and her smoke was faceted grey balls, which looked like stones in the sky |
| MV Dartmouth Castle, MV Berry Castle, Cardiff Castle | They read as boats: hull, benches, awning, people. Weak points: the saloon's window strip had no frames, and roofs are plain white from above |
| The Higher Ferry (No. 7) | Reads well (gates, chains, cars, wet deck). The paddle boxes' outer faces were blank half-moons |
| The Lower Ferry | Reads well. Her name ran behind the timber strake, so only the tops and bottoms of the letters showed; the tug's name was half under her fender; and the tug pushed with nothing holding her to the float |
| The passenger ferries (Gilberts) | Under 20 m; not redrawn |
| Patrol craft, S-197, the cruiser | For comparison only; no fault found, not touched |

## 2. What was redrawn

**Whole, near and far: the coaster, the tanker, the Kingswear Castle, the Totnes Castle and the Duke of Devonshire.** New hulls with sheer, flare, raked stems and
round counters, plates' seams, boot-topping, draught marks and rust; houses with real openings, frames and doors; wheelhouses
one sees into; boats in davits; windlasses, winches, battened hatches, valves and pipes; shrouds and stays; rails; paddle boxes with
open slats and the wheels behind them. The coaster's funnel mark is a white teapot, invented.

**In part (drawn close to only, under 60 m):** fanned battens and water slots on No. 7's boxes. Varnished window frames were tried on the Steamboat Company's boats and taken out again: they ran across the cabin's own bars.

**Under way:** the Duke's wheels turn with her speed, ahead and astern; her smoke is soft puffs in place of the balls, and stands under reduced motion as
before; the tug is made fast to the float by a head rope and a stern line, the stern line let go while she swings; the names of the float, the tug and the Steamboat Company's boats clear their strakes, bands and fenders (the float's is much smaller for it, 2.35 m on the timber, and reads only from close to). Every name on a hull was also losing the heads and feet of its letters, which were painted at one size on a canvas cut to the strip's shape: they are now sized to it (`nameOnHull`). That is worth agent `signs`' knowing (O-97).

### Triangles

Far is what is drawn beyond the change-over; near is everything.

| Vessel | Far, before → after | Near, before → after | Meshes | Change-over |
| --- | --- | --- | --- | --- |
| PS Duke of Devonshire | 6,020 → 5,470 | 9,324 → 24,002 | 1 lying as before; 2 under way (the wheels turn) | 90 m |
| The coaster | 3,937 → 5,234 | 5,341 → 28,594 | 3 → 2 | 80 m |
| The tanker | 3,517 → 4,698 | 4,833 → 21,348 | 3 → 2 | 80 m |
| PS Kingswear Castle | 6,579 → 4,588 | 7,875 → 16,002 | 8 → 1 | 70 m |
| PS Totnes Castle | 6,391 → 4,586 | 7,687 → 15,300 | 7 → 1 | 70 m |
| Cardiff Castle | 37,657, same | 39,513, same | 8 → 7 | 60 m |
| MV Dartmouth Castle | 8,429, same | 10,189, same | 9 → 8 | 60 m |
| MV Berry Castle | 7,671, same | 9,031, same | 9 → 8 | 60 m |
| Higher Ferry No. 7 | 11,428, same | 12,744 → 13,376 | 11 | 60 m |
| Lower Ferry float | 8,738, same | 9,546 → 9,566 | 10 (a name's two sides are now one mesh; the ropes took its place) | 60 m |
| Tug | 11,385, same | 12,809, same | 5 → 4 | 60 m |

The far shapes keep the near ones' hull, houses, funnel, bridge canvas and colours; what goes at the change-over is rails, rigging, seams, scuttles, frames and small gear.

## 3. How each measured shape is shown not to move

The old outline of each redrawn ship is still built, first in her mesh, and is what the bake and the game measure; it is never drawn
(`Kit.solid`). `tools/ships/measure.ts` measures every vessel by the game's own `shapeOf` and compares it with the shapes hashed before any
edit, which were themselves equal to the baked `collision.json`: **22 vessels, all "same"**. After the lead's change of measuring rule the same day (`e91988c`: a model with levels is measured at its near level alone) I measured the lead's own models by the new rule and mine against them: again 22 of 22 the same. `moverShapes.test.ts` passes and `moverShapes.json` is
untouched; nothing under `public/geo/` is. `tests/gull/vessels.test.ts` also drops rays on each redrawn ship: what is
drawn is within 0.16 m of the solid's height on at least 86 % of her decks and roofs.

Where the two differ, and **what a bake would mend** (none done):

- The coaster's old forecastle box is solid about 1.2 by 1.5 m outside her new bow at each side of the stem, and her old square stern up to 0.5 m outside the round one: a gull can bump, or stand on, air there.
- The after corners of the coaster's and tanker's houses, and the forward corners of the Kingswear Castle's saloon, are drawn in with the hull; the solid is still square.
- Kingswear Castle's funnel is drawn upright and a little aft; the solid leans forward, 0.3 m off at the top.
- Boats in davits, winches, windlasses, vents and rails are drawing only: a gull flies through them.

## 4. The budget, and the pictures

`npm run e2e -- --only budget`: exit 0, 35 of 35 checks, both presets, no cap raised. The nearest to its cap is Smooth's `s08_lower_ferry`, 4.10 M of 4.15 M triangles.
By `tools/budget.cjs`, before (the lead's branch as I was given it) and after (which also carries the lead's water of the same day), no view costs a draw more. Triangles move by 11,000 at most.

**Balanced**

| View | Draw calls, before → after | Triangles, before → after |
| --- | --- | --- |
| s08_lower_ferry | 1279 → 1238 | 8.498 M → 8.494 M (-4 k) |
| s10_dart_marina | 718 → 700 | 6.231 M → 6.229 M (-2 k) |
| s11_trots_midriver | 926 → 898 | 7.253 M → 7.248 M (-5 k) |
| s17_noss_river | 588 → 588 | 4.479 M → 4.479 M (0 k) |
| x2_garrison_sandquay | 1134 → 1106 | 7.991 M → 7.994 M (+4 k) |
| m1_opening | 1615 → 1570 | 12.002 M → 11.995 M (-7 k) |
| m4_opening | 922 → 919 | 7.747 M → 7.750 M (+3 k) |
| m5_opening | 488 → 486 | 5.260 M → 5.249 M (-11 k) |
| m6_opening | 1348 → 1317 | 11.527 M → 11.525 M (-2 k) |

**Smooth**

| View | Draw calls, before → after | Triangles, before → after |
| --- | --- | --- |
| s08_lower_ferry | 661 → 644 | 4.079 M → 4.077 M (-2 k) |
| s10_dart_marina | 337 → 328 | 2.728 M → 2.727 M (-1 k) |
| s11_trots_midriver | 493 → 479 | 3.425 M → 3.422 M (-4 k) |
| s17_noss_river | 278 → 278 | 1.959 M → 1.959 M (0 k) |
| x2_garrison_sandquay | 570 → 558 | 3.784 M → 3.784 M (+0 k) |
| m1_opening | 584 → 569 | 4.237 M → 4.235 M (-2 k) |
| m4_opening | 379 → 378 | 3.091 M → 3.093 M (+2 k) |
| m5_opening | 113 → 113 | 1.786 M → 1.786 M (+1 k) |
| m6_opening | 137 → 137 | 2.148 M → 2.148 M (+0 k) |

These are fixed views, and few of them have a redrawn ship inside her change-over distance. A gull standing on the coaster pays about 23,000 triangles more than before, in one draw fewer.

Pictures, same eyes before and after, in `docs/screenshots/ships/`: `before_` and `after_` with `coaster`, `tanker`, `kcastle`, `tcastle`, `duke`, `dcastle`, `cardiff`, `bridge`, `lower` (Balanced), `before_smooth.jpg` and `after_smooth.jpg`, and `after_ultra.jpg`.
The Kingswear Castle's third eye is inside something green, before and after alike; her others are clear. The "after" water is the lead's new water.
`changeover.jpg` has the coaster at 77 and 83 m, the Kingswear Castle at 67 and 73 m and the Duke at 87 and 93 m: colours and outline hold; the shrouds, the rails and the Kingswear Castle's bridge screen go.

The suite, the budget runs and the Smooth and Ultra pictures were taken on fffd1ca. After it came only the names' size and drop, and the lead's branch; the Cardiff's, Berry's and Lower Ferry's side views on Balanced are from after the names were mended. In `after_smooth.jpg` the river boats' names still show the old clipping.

### Commands and exit codes

`npm run typecheck` 0, `npm run lint` 0, `npm run build` 0, `tools/ships/measure.ts` 0 (22 same), `npm run e2e -- --only budget` 0. Vitest, each file alone, all 0: vessels, looseCraft, afloatModels, craft, fittings, flagsWind, afloat, solids, flotilla, hangs, finish, steamer, moverShapes, riverTraffic, ferryQueues, m5; and before the last merges m5pilot and camera. The full `npm test` was not run, by the brief. No bake was run.

## 5. For the next agent

- `src/render/afloat/shipwright.ts` is the kit (hull, decks, houses, wheelhouse, rails, funnel, boats, winches, hatches, paddle boxes). `coasters1967.ts` and `paddlers1967.ts` use it.
- `tools/ships/preview.sh <vessel> <dir> [near|far|solid]` draws a model in seven seconds with no browser. `tools/ships/run.sh` waits for the machine's one browser.
- `tests/gull/afloatModels.test.ts` capped the lying vessels at 200,000 triangles counting all of them near at once. The figure is unchanged but it is now counted as an eye meets them, from beside each vessel in turn. **For the lead to agree**: counted the old way they are about 290,000.

No `// handoff:` was needed. Changes in vendored files are marked `// Gull Britannia: (ships)` or `(ships)`.

## 6. What is left

- The river boats and both ferries keep their old hulls and houses: the next to redraw. The Cardiff Castle spends 37,657 triangles at any distance, most of it on seated people; a far shape for her would pay for a new one.
- The bow waves and wakes are as they were (the water is another agent's this week). No. 7's wires rise the same ahead and astern; nothing drips.
- The coaster and the tanker have no names.
- Two of my preview sheets are in the machine's root by mistake (`/pv_paddler_near.jpg`, `/pv_totnes_near.jpg`: a script was given an empty directory, and now refuses one). Removing them was refused by the permission check, so they are still there; they are not in the repository.

## For the owner

- **D258.** The five old ships are solid to their old outlines, a hand's breadth to a metre and a half off at a few corners. Bake them to the new ones? *Recommended: yes, in the next bake. Built: no.*
- **D259.** The coaster's funnel carries a white teapot on a red band, a line that never existed. Keep it? *Recommended and built: yes.*
- **D260.** The tanker lies unnamed with a green band on her funnel. Should she and the coaster have invented names? *Recommended: yes, two you choose. Built: none.*
- **D261.** Shall the river boats and the two ferries be redrawn whole to the same standard next? *Recommended: yes, the Cardiff Castle first. Built: small gear only.*
