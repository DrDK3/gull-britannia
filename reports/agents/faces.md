# Agent `faces`: the people at the standard of the machines

Branch `agent/faces`, `origin/main` merged. Brief: `reports/agents/briefs/faces.md`. All four items are built.
Drawing only: nothing under `src/gull/game/` is touched, nobody stands anywhere else, and no bake is wanted.

## What changed

| Item | What a player sees |
| --- | --- |
| 1. The street near to | The shirt front, tie, lapels, collars and pocket flaps are painted into the trunk's own triangles. A skull with sockets, brow, nose, lips and ears; hair is the skull's surface from a hairline; every hat is cut for that head (all of today's options are kept). The trunk's shoulder runs into the sleeve, whose cap is round about the joint, so no act opens it. Hands with a thumb, shoes with a heel, hems that are turned in. The rifle's sling follows the body. The middle shape is cut from the same sections; the far one (108 triangles) is unchanged |
| 2. The named cast | The same kit: noses with a bridge, eyes in sockets, brows, a line of a mouth; straps, ribbons and boards lie on the cloth; sleeves meet their cuffs; piping, aprons and hems are clean edges |
| 3. Lookouts, patrols, crews | Seen on their own ground: St Saviour's tower, Fairfax Place, the hill battery's two men answering as they do at the klaxon. Mended there: a stride brought the thigh through the tunic's hem, and the eyes of a dark face were white dots. **No patrol walks Duke Street** (`PATROL_BEATS`), so the nearest beat was used |
| 4. Studio sheets | `studio.html?sheet=` `folk-looks`, `folk-walk`, `folk-answers`, `folk-seats`, `folk-faces`, `folk-far`, `cast-faces`, `cast`. The `folk:` subject is agent `critic10`'s, now on `main`. `cast.html` and `wheels.html` needed no change: they draw the new bodies |

Two old faults mended on the way: a woman's bare thigh came through her skirt at every stride (it is now drawn as the
skirt's cloth to the knee: D231), and in a deckchair her skirt stood up off her lap like a dish.

## Interfaces

- `src/render/bodyShape.ts` (new): sections, skins, limbs, heads, hair, hats, hands, shoes, straps. CLAUDE.md has the rule.
- `src/render/people.ts`: `personPartsGeometry` has the same signature. No attribute is added (15 of 16 as before). The
  vertex shader has one change: the deckchair's lean is taken off a woman's lap (one term, only when she is sitting).
  The face, buttons and lapel line are the fragment shader's.
- `src/gull/view/figures.ts`: `PLAIN` names the looks drawn with fewer sides (the ranks, the band, the deck party).

## Triangles

| The street | Near, before → now | Middle, before → now |
| --- | --- | --- |
| Suit | 2,765 → 4,307 | 553 → 553 |
| Woman | 3,167 → 4,074 | 561 → 543 |
| Shirtsleeves | 2,723 → 3,937 | 509 → 495 |
| Uniform (constable, postman, cadet) | 3,007 → 4,330 | 705 → 566 |
| Garrison | 3,007 → 4,422 | 705 → 694 |

These count every option of a look; about 3,400 to 4,000 of them are seen at once. The far shape is 108, as before.

The cast, before → now:
soldier 2,368 → 3,823, soldier2 2,368 → 3,823, soldier3 2,516 → 3,911, marcher 2,348 → 1,896, marcher2 2,348 → 1,896,
marcher3 2,360 → 1,928, drummer 2,364 → 1,940, bugler 2,310 → 1,826, bassdrum 2,388 → 1,924, band_cornet 2,414 →
1,839, band_cornet2 2,426 → 1,871, band_cornet3 2,414 → 1,839, band_tuba 2,692 → 2,129, band_tuba2 2,656 → 2,081,
band_drum 2,468 → 1,953, band_drum2 2,468 → 1,953, band_bigdrum 2,516 → 1,953, bandmaster 2,664 → 2,105, marcher4
2,348 → 1,896, marcher5 2,348 → 1,896, officer 2,404 → 3,981, staff 2,220 → 4,036, civilian 1,928 → 3,814, sailor
2,084 → 3,454, borovsky 2,508 → 4,019, corporal 2,448 → 4,429, voronova 2,394 → 4,268, grushkov 2,768 → 4,214, general
2,980 → 4,427, clerk 2,350 → 4,382, cook 2,380 → 3,754, courier 2,670 → 4,485, skipper 2,178 → 3,562, sorokin 2,760 →
4,493, archivist 2,652 → 4,115, photographer 2,032 → 3,755, borovsky_net 2,550 → 4,061, chaikin 2,244 → 3,928, golubev
2,036 → 3,483, krull 2,416 → 4,156, rating1 1,976 → 3,350, rating2 1,976 → 3,350, mess 1,988 → 3,398, helm 1,784 →
3,175, crew0 1,984 → 2,171, crew1 1,984 → 2,171, crew2 1,996 → 2,197, crew3 1,984 → 2,171, sinitsyn 2,244 → 3,928,
vorobyov 1,984 → 4,298, drozdov 2,060 → 4,392, kulik 2,410 → 3,865, kulik_chain 2,368 → 3,823, osipov 2,420 → 4,048,
mother 2,104 → 3,719, pinhay 2,208 → 3,908, orderly 2,560 → 3,704, passenger0 2,096 → 3,882, passenger2 1,814 → 3,223,
passenger3 2,350 → 4,382, passenger4 2,274 → 3,811, filin 2,488 → 4,229, filin_parade 2,432 → 4,147, lapin 2,312 →
3,851, lapin_parade 2,396 → 4,175, mayor 1,780 → 4,181, alderwoman 2,240 → 3,913, councillor 1,914 → 3,891, baker
2,762 → 4,421.

**How many near at once.** The near shape is drawn within 7 m. From the plan of who stands where, the most within 7 m of
any one person is 59, in File 2's crowd on the Embankment; without that crowd, 23 in the deckchairs round the bandstand,
21 in the Lower Ferry's queue and 13 on the Quay. So the worst view gains some 80,000 triangles a pass in File 2, and
30,000 at the bandstand. That is worked out, not measured in a frame. No look has a new draw call.

## The budget

`tests/e2e/budget.e2e.cjs`, both presets, every check passed. "Before" is CI's run on `main` 2269216.

| View | Smooth before | Smooth now | Cap | Balanced before | Balanced now | Cap |
| --- | --- | --- | --- | --- | --- | --- |
| The town over its roofs (s05) | 398 / 3.54 M | 398 / 3.54 M | 435 / 3.65 M | 899 / 8.56 M | 899 / 8.56 M | 1000 / 8.80 M |
| The Lower Ferry (s08) | 663 / 4.11 M | 663 / 4.12 M | 730 / 4.15 M | 1283 / 8.53 M | 1283 / 8.53 M | 1370 / 8.75 M |
| File 1's opening | 562 / 4.03 M | 562 / 4.06 M | 595 / 4.20 M | 1550 / 11.33 M | 1550 / 11.39 M | 1750 / 11.65 M |
| File 6's opening | 467 / 3.94 M | 467 / 4.01 M | 520 / 4.05 M | 1812 / 13.75 M | 1812 / 13.85 M | 1990 / 13.90 M |

Draw calls are the same to the call in all eight. **File 6's opening is now the pinch on both presets.** No cap is raised.

## How it was verified

- After the last merge of `origin/main`: `npm run typecheck`, `npm run lint` and `npm run build`, exit 0 each.
- The people's own files after that merge (`bodies`, `figures2`, `figuresView`, `lookouts`, `patrols`, `peopleTown`): 35 passed,
  exit 0. Before it, `gait`, `sitting`, `besidecamera`, `street1967`, `people`, `townsfolk`, `bandPlay` and `platformFolk` passed too.
  None of the standing or walking tests was edited.
- **`npm test` did not finish here.** Stopped after about 65 minutes on a machine three agents were testing on. By then three tests of
  `tankPatrol.test.ts` had failed, taking 485 to 640 s each; the one whose limit I checked is allowed 600. In the same crowd four
  of the people's tests ran out of their 60 s; run again with a longer limit they pass. The tank's have not been run again.
- CI passed whole on 651f45a (every unit part and browser suite), which had the new bodies but not the later changes (the
  shoulder, the skirts, the plainer hair, the eyes, the deck party). The last commit's run is the one to read.
- `budget` in the browser on the built game, exit 0, before the last merge (which touches no body).
- New: `tests/gull/bodies.test.ts` (shoulder caps round about the joint, paint in the chest's surface, hats outside the
  hair, ears clear, the ranks' cost). Edited: the cap on a figure in `figures2` and `figuresView`, 3,200 → 4,500, the brief's.

Pictures: `docs/screenshots/faces/`, 960×540, the same eyes before and after on Smooth and Balanced, one on Ultra, and
the studio sheets. The review's `c04` and `c12_lookout` eyes show nobody near enough to compare, so they are not kept.

## Handoffs

None: every file changed is in the brief's ground, but for the new `src/render/bodyShape.ts`.

## Left, and seen

- The shopping basket (`crowdProps.ts`, agent `things`) is placed at the middle of the body, inside the skirt, before and now.
- In a salute the street's hand stops beside the cap, not at the brow: the pose is as it was.
- On Smooth a pale face in full sun at 3 m still shows little of its eyes.
- The middle shape's shoulder is a corner, not a curve; the step to the near one at 7 m was not watched in motion.
- Commits carry the model that wrote them (Opus 5.6), not the name in the lead's note.

## For the owner

- **D230.** May a person near to cost up to 4,500 triangles, with File 6's opening left close under its cap? (Built so.)
- **D231.** Is a skirt that does not swing good enough? (Built so.)
- **D232.** Do you like the hatless men's new hair? (Built so.)
- **D233.** Should the street have more than one face? (Not built.)
