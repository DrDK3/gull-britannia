# cast: the people of the story in 1967 dress

Branch `agent/cast`. Research: `docs/1967/cast.md`. Pictures: `docs/screenshots/1967/cast/`.

## What a player now sees

- **Officers look like the 1960s, not the war.** Col. Grushkov, Lt Voronova and the generic staff officer wear the
  1958 open-collar tunic with shirt and tie (Grushkov in a white parade shirt, piped trousers and shoes; Voronova in a
  khaki skirt and boots with a map case). The Marshal keeps his greatcoat, now with gold on the peak of his cap.
- **The ranks** keep the stand-collar field shirt, side cap, breeches and boots, with the white collar liner, and
  their slung rifles have a curved magazine. Borovsky and Osipov have their caps pushed back (Borovsky's collar is
  undone, Osipov's sleeves rolled); stripes across the boards for Dunayev and Sorokin, who both carry map cases.
- **A band leads File 2's column**: side drum, cornet, bass drum, playing as they march (the front rank of marchers;
  view only, the game's marchers are unchanged).
- **The navy is the navy.** Chaikin in a double-breasted jacket with a white cap cover; Krull the same cut without
  the cover; striped vests below decks; the crew on the casing in File 6 in square collars and white-topped round caps
  with ribbons (they were drawn as civilians in flat caps before); Golubev with headphones round his neck.
- **The town in June 1967.** The skipper in a guernsey, sea boots, soft peaked cap and pipe (he had a jacket and a tie
  before); a fisherman in a barked smock; Mr Widger in a grey suit and trilby; the photographer in a polo neck; Mr
  Pinhay in a dust coat; Mrs Pascoe in a nylon overall and red headscarf; Mother in a grey tweed coat and felt hat
  (before, a military greatcoat with red facings, shoulder boards and a belt: a bug); the ferry queue in a raincoat,
  a mustard shift dress, a suit and trilby, a coat and headscarf with a basket. Older women's skirts now end below the
  knee instead of at the ankle.
- **Utkin, the despatch rider,** wears a black padded helmet with goggles instead of a side cap.

## Interfaces

- `src/gull/view/figures.ts`: `FigureLook` gains optional fields (`hem`, `hemline`, `tie`, `shirt`, `polo`, `crown`,
  `capBack`, `piping`, `shoe`, `seaBoots`, `stripes`, `mapCase`, `pipe`, `headphones`, `instrument`), new coats
  (`kitel`, `reefer`, `overcoat`, `jersey`, `flanelka`, `smock`) and hats (`helmet`, `trilby`, `felt`, `bescap`,
  `skipcap`). New looks: `staff`, `drummer`, `bugler`, `bassdrum`, `crew0` to `crew3`. `lookFor` maps `marcher-0-0..2`
  to the band. `capTop` knows the new hats. No signature changed.
- `src/gull/view/palette.ts`: new colours (navy, collar, smock, mac, mustard, vest stripe, collar liner, leather, band
  brass, drum shell).
- `cast.html` + `src/studio/castSheet.ts`: the cast sheet (dev server only; not in the build, not linked, no town).
  `?view=far` (everyone from 30 m), `?light=night|dusk`, `?only=a,b`, `?cols=`.
- `tools/castshots.json`: in-town pictures of each file's cast (`F.frame(id, angle, dist, up)` uses the game's free
  camera).
- `src/gull/game/` is untouched. No handoff edits outside my files.

## Numbers

Draw calls: unchanged. All the people of a file are still one skinned mesh (one draw call per pass).

Triangles in figures, every person each file creates (measured with the same code before and after):

| File | People | Before | After | Change |
| --- | --- | --- | --- | --- |
| 1 | 6 | 14,598 | 14,950 | +2.4 % |
| 2 (parade) | 19 | 45,500 | 45,984 | +1.1 % |
| 3 | 10 | 23,794 | 23,992 | +0.8 % |
| 4 | 17 | 38,728 | 39,104 | +1.0 % |
| 5 | 10 | 25,110 | 25,192 | +0.3 % |
| 6 | 24 | 54,728 | 55,422 | +1.3 % |

The budget was no more draw calls and at most +15 %; a unit test now holds File 2 under 45,500 × 1.15. Because the
cost barely moved, no plainer version was made for the Performance preset; it draws the same figures.

## How it was verified

- After merging `origin/main` at 80db5bd: `npm run typecheck`, `npm run lint` clean; `npm test` 54 files, 537 tests
  passed (195 s).
  `tests/gull/figuresView.test.ts` (7 tests) passes after every change.
- New tests: every person in every file gets a look from `LOOKS`; anyone the story names has a look of their own (not
  a generic soldier or townsman); garrison people wear boards unless in whites, vests or sailors' dress; the File 6
  crew are sailors; File 2 under budget; the band leads the column; `figures.ts` has no `Math.random` or clock, and two
  builds of the same people give the same colours.
- Looked at: the cast sheet by day, at night (`?light=night`) and from 30 m, before and after; each file's cast in the
  town at the software default and with `?quality=high` after.
- `npm run build`: passes.

## What still looks wrong, or was not done

- **Before pictures at `?quality=high` were not taken** (only at the software default): the old build was gone by the
  time I took the high set.
- Some before/after in-town pictures do not frame much: File 2's parade shot is through the Embankment railing, File
  6's crew are not yet on the casing at the file's start (`m6_crew` is empty water), and File 4's chain is far. Extra
  frames (`m2_band`, `m6_gate`) were added for the after set only. `m2_band` looks along the column from behind,
  so the band at its head is small; the sheet shows them better. The in-town pictures were taken before the
  80db5bd merge (it changes no figure code).
- At night the khaki ranks are dark: only faces, the buckle and the collar liner show. That is honest for khaki; if the
  owner wants them easier to see, a paler belt or webbing would do it.
- Headscarves read a little like coloured hair at the sheet's distance.
- No greatcoats or capes for the misty dawn or the night: the files are in June and the people in them were already in
  summer dress; adding cold-weather dress would change who is in them, so it was left.
- The constable, cadets, railwaymen, publican and children were researched only lightly: none is a character in any
  file, so none was drawn.
- Research: only Wikipedia could be fetched; many claims rest on search summaries, marked as such with a confidence.
  `undertheredstar.com`, `cia.gov` and `rmg.co.uk` did not resolve here.

## For the owner to decide

1. Is a three-man band at the head of File 2's column wanted, or should the front rank stay riflemen?
2. Grushkov in a white parade shirt in every file, or khaki on ordinary days?
3. Should the ranks carry a paler mark (belt, webbing) to be seen at night, against the honest dark khaki?
