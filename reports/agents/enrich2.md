# Agent `enrich2`: additions to the street and the working town (O-98, parts C and D)

Branch `agent/enrich2`, from `lead/b10` at `5d55844`, with `lead/b10` merged twice, last at `a3bb87b`. Research, sources, and what is certain, estimated or remembered: `docs/1967/additions-street.md` (16 candidates; the churns and the pigeons are part of the lorry's load).

## What was built

Six additions on agent `enrich`'s mechanism, each with a near and a far shape, its people, one line of Mother's in free flight and its place in the tests.

| Addition | Where (e, n) | Triangles near / far | People | Solid | Source of the thing; what is weak |
| --- | --- | --- | --- | --- | --- |
| Kvass barrel, its queue and board | (-281, 549), the New Ground | 11,446 / 1,134 | 9 | barrel, bar, counter, stool, crates, board | size sourced; the kvass pattern is dated to 1967 itself; yellow and all fittings from memory |
| Punch and Judy | (-347, 483), the Gardens' west lawn | 6,590 / 546 | 12, seven of them children | booth, forms, trunk | red and white stripes and the seaside show sourced; every size estimated |
| Premier Kipyatkov in bronze | (-277, 487), the Gardens' north lawn | 13,971 / 1,048 | 4 | steps, plinth, bust, hat (3.2 m, a perch); chain posts are posts | the habit from memory; the man is the game's own (`PREMIER`) |
| The railway's three-wheeled lorry: parcels, churns, pigeons | (27.5, 101.5), Kingswear's yard | 18,820 / 1,645 | 3 | cab, trailer, load, barrow, baskets | type, use and years sourced; yellow livery from forum accounts; trailer's length estimated |
| Road gang: steam roller, tar boiler, hut, brazier | (-358.5, 514.5), the New Ground | 19,646 / 1,932 | 6 | all but the new tar, shovels and lamps; two chimneys are posts | late survival of steam rollers sourced; proportions, paint, hut and boiler estimated |
| Two chess tables | (-287, 476), the Gardens' north lawn | 9,736 / 604 | 9 | slabs, legs, benches | tables in Soviet parks sourced in general, photographs only of the 1940s and 1950s |

The new drawing files are in `src/render/additions67/`: `kvass`, `punch`, `bust`, `mechanicalHorse`, `roadGang`, `chess`, and `lettering` (a small stroke alphabet, Latin and Cyrillic, laid on a model's skin). `kit67.ts` gained `turnedBox`, `roadWheel`, `mudguard`, and took `place` from `fieldKitchen.ts`. No earlier meaning changed.

## Outside the additions' own files

- `src/render/population.ts`, at the `ADDITION_FOLK` hook only: a person of an addition may be a child (`child`) and may have a dress's colour (`dress`).
- `tests/gull/realtown.ts`: `notBaked(list)` gives what of a planned list the bake has not got yet. Now that the first half is baked, both additions tests had been taking the list as whole, and mine would have been tried as air.
- No `// handoff:` was added.

## The bake

Nothing is baked here, so **in play the six are drawn but not yet solid**. A bake should lengthen one list, `additions` in `collision.json`'s `scenery`, by six things (`kvass`, `punch`, `bust`, `lorry`, `road-gang`, `chess`) and their shapes. `additions-afloat`, every other list, the posts and every cell should stay as they are.

For the guide's note: `ADDITION_FOLK` is now 66 (23 and 43), and the places above join the list there. I left CLAUDE.md alone.

## Checks

| What | Result |
| --- | --- |
| `npm run typecheck`, `npm run lint`, `npm run build` | exit 0 each, on the last tree |
| `additions` (extended), `additionsStreet` (new, 9 tests), `signsFit` | pass |
| `listed`, `kingswearHall`, `tests/fabric/sunken`, `tests/fabric/facadeAudit` | pass |
| `solids`, `townsfolk`, `peopleTown`, `streams` | pass |
| `tankPatrol` | pass, 11 (14 minutes) |
| `trains`, `platformFolk`, `kingswear3`, `kingswear4`, `battery`, `surveyPark`, `kommandatura`, `permits`, `lookouts`, `folkBand`, `motors`, `people`, `tests/green/placeGreen` | pass |
| browser suite `budget`, both presets, before and after | 35 of 35 each time |
| browser suite `gate` | pass; vertices before the title 7.45 M of 7.73 M |
| full `npm test`, the other browser suites, Files flown | not run here |

Each test file was run alone. After the lorry's last move and the merge of the signs' round (`a3bb87b`): type check, lint, build, both additions tests, `signsFit`, `townsfolk`, `peopleTown`, `streams`, `solids`, `trains`, `platformFolk` and `budget` were run again. `tankPatrol`, the four town-building tests, `gate`, `kingswear3`, `kingswear4` and the rest of the list above were not.

Budget, millions of triangles a frame, before the first of the six and after the last:

| View | Smooth before | after | cap | Balanced before | after | cap |
| --- | --- | --- | --- | --- | --- | --- |
| Town roofs | 3.54 | 3.55 | 3.65 | 8.60 | 8.62 | 8.80 |
| Lower ferry | 4.11 | 4.12 | 4.15 | 8.57 | 8.60 | 8.75 |
| File 1's opening | 4.06 | 4.07 | 4.20 | 11.47 | 11.51 | 11.65 |
| File 6's opening | 3.91 | 3.92 | 4.05 | 13.57 | 13.60 | 13.90 |

Draw calls went up by 2 to 5 on Smooth and by 13 to 20 on Balanced. No cap was raised.

## Pictures

`docs/screenshots/additions/`: `kvass`, `punch`, `bust`, `lorry`, `roadgang`, `chess`, each `_a` and `_b` in play on Balanced and `_smooth` on Smooth; `studio_<id>.jpg`: three-quarter, front, side, rear, top, and the far shape. The pictures in play are posed cameras in free flight, not flown.

## Every new word

- Painted: КВАС, KVASS, 3d, A CUP. PUNCH AND JUDY (far off, PUNCH). К. К. КИПЯТКОВ, K. K. KIPYATKOV, HE BOILS FOR US. PARCELS, 412. COUNTY ROADS 3, ROAD UP, WATCHMAN. The Russian is larger than the English under it each time.
- Mother, once each in free flight:
  - "Kvass. It is made from old bread, they drink it cold, and there is a queue. We have asked for the recipe, to be safe."
  - "Punch and Judy. The garrison has asked for the crocodile’s papers."
  - "Premier Kipyatkov, in bronze. He is washed at nine and again at two. We like to think that keeps a man in work."
  - "The railway’s three-wheeled lorry. The baskets are racing pigeons. They have the proper form for leaving. You have not."
  - "A road gang. One drives, one boils the tar, two are in conference. The garrison has sent a man to learn how it is done."
  - "Chess. The occupation is two games up. Our man says he is letting them."

## What is still wrong, and what was not reached

- Not solid until the bake (above).
- My words are strokes on a model's skin, so `signsFit` does not see them; `additionsStreet` holds eight of them to their boards.
- Nothing moves. The puppets hold one pose, the roller and the boiler give no smoke or steam, and the brazier does not flicker.
- Nothing can be stolen or scored: the sausages, the cups and the bust are drawing and stone.
- The kvass board and the lorry's side lose their words beyond 25 to 28 m, where the far shape takes over.
- The new tar's squares show faintly close to.
- Goods traffic at Kingswear had ended in 1965; that parcels and churns still came to the yard is the game's.
- Written up, not built: the ice-cream van, the onion seller, the two Russian saloons, the soda machine.

## For the owner

In the backlog as D280 to D285, all open.

| No. | Question | Recommendation, as built |
| --- | --- | --- |
| D280 | Yellow for the railway's lorry in 1967? | Yes. |
| D281 | A steam roller still at work in 1967? | Yes: true, though late. |
| D282 | A kvass barrel of the pattern dated to 1967 itself? | Yes. |
| D283 | The occupiers' bust and chess tables in the gardens of the war memorial, 74 m and 60 m from it? | Keep both there. |
| D284 | Things to steal, and a score for hitting the bust? | Yes, next, the bust first. Not built. |
| D285 | Which candidate next? | The ice-cream van. Not built. |
