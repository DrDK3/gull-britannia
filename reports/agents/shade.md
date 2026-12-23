# Agent shade: the wood's floor, the castle's cliff and the engine house (Z-16, Z-20)

Branch `agent/shade`. Brief: `reports/agents/briefs/shade.md`. Pictures: `docs/screenshots/shade/`
(`<view>_<balanced|smooth>_<before|after>.jpg`; `smooth` is the Performance preset).

## What became of each item

1. **Wooded ground in shade: not cured; a small lift is built, and the cure is behind one constant (D199).** Mean colour
   of the bank under the wood, Balanced, `battery_from_sea`, with one term taken away at a time:

   | As it was | No sun shadow | No trees | Hemisphere's ground white | Hemisphere doubled |
   | --- | --- | --- | --- | --- |
   | 24, 28, 22 | 40, 45, 31 | 28, 33, 24 | 24, 29, 22 | 26, 31, 23 |

   From St Petrox the slope is 10, 31, 18, and with no shadow still only 15, 50, 26. So it is the ground's own albedo:
   the picture's dark pixels, at a quarter of their strength. The brief asked for the shade to be lifted and the sunlit
   ground left alone. The sunlit floor of a wood is nearly black too, so a shadow lifted alone comes out lighter than
   the sunlit floor beside it (seen, and taken out). What is built (`LITTER`, `src/render/green/ground.ts`) lifts shaded
   ground only, capped at three quarters of the sunlight it is without. `inSun: true` lifts both:

   | Balanced | Before | Built | `inSun` |
   | --- | --- | --- | --- |
   | Bank under the battery's wood | 24, 28, 22 | 28, 32, 24 | 49, 53, 35 |
   | Beside the church, from the castle's leads | 8, 24, 11 | 15, 29, 15 | 49, 60, 33 |
   | Slope below the wood, from St Petrox | 10, 31, 18 | 10, 32, 18 | 61, 76, 43 |

   On Performance the built lift does nothing at these eyes: that preset casts no shadow so far off. The `inSun`
   pictures (`*_balanced_insun.jpg`) are of an earlier build of the same rule, before a small change to the lichen on
   steep banks; `inSun` has not been pictured on Performance, nor since that change.
2. **The cliff: done.** Each facet of 3 to 8 m took one colour from waves shorter than itself, so neighbours were ochre,
   rust and green. The colour is now the material's (`coastRockMaterial`, `src/render/coastRocks.ts`): slate in beds
   across the facets, weed and wet below high water. A facet keeps only its own lightness, within 7 per cent, and its
   share of ledge grass. The shape and E-29's edge-on normal are as they were. It is every coast rock, not the
   castle's alone.
3. **The engine house: done.** The slivers were not `RAG_PAVING`: they were the low town's rule that ground within 4 m
   of a road is tar, showing between the lawn's ring and the New Ground. The corner is a ring in `VERGES`, painted only,
   which no plan reads. The corner lies at 2.35 m and lawns were painted from 3 m up, so the brown came through; that
   level is lowered in this corner only. The house has its openings (`newcomenDetails`,
   `src/render/landmarks67/details.ts`). No source read describes them: **every opening is an estimate**
   (`docs/1967/landmarks.md` §12).
4. **Quay stone: done, and small.** Joints 0.4 darker, not 0.6; stones nearer one another. On the wall from 3 m the
   spread of lightness goes from 36.4 to 32.9 and the mean from 110, 107, 95 to 112, 110, 97.
   **Not built: the water over the dredged berth.**

## Nothing solid

All of it is drawing only. A trial bake on the merged tree: `bake:diff` gives 0 cells changed in all nine grids and
"No list changed" (the file differed only by its date; put back, not committed). **No bake is needed.**

## Interfaces

`LITTER`, `litterShare`, `litterLight` (`green/ground.ts`); `coastRockMaterial`, `rockFacet` (`coastRocks.ts`: a facet's
vertex colour is now lightness in red and ledge in green, not a colour); `newcomenDetails`. `tools/shade/mk.cjs` writes the
step file for the eyes used here, and with `terms` the test that takes the terms away.

## How it was checked

- `npm run typecheck`, `npm run lint`: exit 0 after merging `origin/main` (7835bc8).
- After the merge: `tests/green`, `tests/ground`, `grassOver`, `finish`, `landmarks67`, `kingswear5`, `facadeAudit`:
  12 files, 97 tests, passed. `oldtown` passed before the merge. `monuments` timed out at 60 s under load, then passed alone
  (8 of 8). New tests: `tests/green/shade.test.ts` (9) and one in `tests/ground/groundeye.test.ts`. No limit was changed.
- The whole `npm test` was not run here, nor the scripted flights: CI has them.
- Open ground in the sun, before and after on Balanced: the same within 0.1 of 255 at three eyes, and 1.8 at St Petrox
  (76, 87, 75 to 78, 89, 76). That patch has some shade in it.
- `npm run e2e -- --only budget`: 35 of 35. File 6's opening on Balanced is at 13.73 M triangles of 13.90 M (98.8 per cent;
  the brief had 98.4, and how much of the rise is main's and how much the engine house's was not measured).
- Looked at: every pair in the folder. Not looked at: dusk and night (File 6), and Ultra.

## One mistake on the shared machine

For about three and a half minutes three browsers ran at once, two of them mine: an older queue of mine had not died with
its first step, and two waits saw the machine free in the same second. I stopped both of mine by their process numbers;
agent `ninth`'s was left alone, but its pictures or timings from 15:21 to 15:25 were taken under that load.

## Left

- The shade (D199), and the berth's water.
- Seen in `wood_floor`: the road by the telephone box above the castle has a grass-coloured hole in it, about the road's width.
  Not caused by a change of shape here (there is none); not looked into. No "before" was taken from that eye.

## For the owner

- D199: may the floor of a wood be lighter in the sun as well as in the shade? It is what stops the woods looking black.
  `castle_leads_balanced_after.jpg` beside `castle_leads_balanced_insun.jpg`. Recommended: yes.
- D201: does anyone have a photograph of the engine house in the 1960s? `engine_south_balanced_after.jpg`.
- D200, D202 and D203 are built as recommended and need no answer.

## Handoffs

None. `src/render/quays.ts` was in the brief's fourth item but not in my list of files.
