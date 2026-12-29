# skies: the clouds (29 December 2026)

Branch `agent/skies`, from `lead/b10` at 7ecf201.

## 1. What gave the clouds away, worst first

![crops](../../docs/screenshots/skies/before-crops.jpg)

The crops are the old shader worked on the processor by `tools/skies/preview.ts` (the shader's own text, no town).

1. **Low down, streaks** (crop 1). A layer read in six slices and looked along at 5 to 10 degrees has nothing to show but slices: rows of dashes, crowding to a band over the horizon. No cloud there has a base, a flank or a top.
2. **Torn paper** (crop 2). Every edge is one hard, ragged cut, the same on the sunlit top as under the base. The rags run sideways, because the fine noise is squeezed along the look.
3. **No form** (crops 2, 3). A cloud is a white sheet with faint contour lines, the six levels showing through. It has no puffs and no side in the sun.
4. **All one size**, some two kilometres across, joined into each other; no small ones, and nothing higher behind them.
5. **By night** (crop 4) the clouds are lit by nothing: dark holes with contour lines, under a moon.
6. **The gale's lid** (crop 5) is one even marbled sheet, the same whichever way one looks.
7. **Into the sun** (crop 6) the cloud before the sun is as pale as the one beside it, and has no bright edge.

(The three fullest standing frames say the same in the game: `15_river_noon`, `19_m6_night`, `17_river_cloud`.)

## 2. What was built

Still one program and one draw, no pass and no target. `src/gull/view/skyDome.ts` is the sky, `cloudForm.ts` one new 256² picture made in the page (nothing fetched), about 0.1 s here.

- **The edge.** The near layer is marched in four steps. Each reads how high a heap stands there (the noise tile's red, smoothed) and the puffs on it, so an edge is a puff's edge. The last cut is made with small puffs high in the heap, which are hard, and with wisps under the base, which are soft and torn. The new picture is what buys this: round growths with creases between them, and which way each slopes, in one reading. The noise tile has no round thing in it; tried with it alone, the clouds were crumpled paper.
- **Low down.** Below some 13 degrees there is no layer. Four rows of heaps stand on drums 5.2, 7.9, 11.9 and 18.1 km round the middle of the river, each cloud seen from the side on its own flat base. Where the look meets the drum gives the bearing, so parallax is right as the gull goes, and nothing reads the camera's pitch. The near layer fades out by 4.6 km.
- **Kinds and sizes.** The clouds overhead are two thirds the size they were (`CLOUD_TURN`, 0.19 for 0.125), with crumbs and lanes between. Mares' tails eight kilometres up move at their own slow pace, in any weather that is not a lid. A near base is darker than a far one.
- **The lid.** A high sheet, a paler gap where it thins, and rags of scud under it at three and a half times the pace; darker the way the wind comes from.
- **Light.** The table's colours, no number of the table changed. A cloud is lit by how little cloud stands over it and towards the sun; with the sun behind, its body is dark and only its thin edge takes the glare. By night the light is the moon's, from the moon's own bearing (`MOON_ON_CLOUD`), with a faint ring round it.
- **Tried and taken out:** tall heaps overhead (0.95 of a cloud height: walls with contour lines); five and eight steps (no better than four); a third reading for the mares' tails; a moon's face (File 6 has its own).
- **Left:** stars; the sun's face reddening behind thin cloud.

## 3. Pictures (`docs/screenshots/skies/`)

Before left, after right, the same eyes: `noon.jpg`, `evening.jpg` (into the sun and with it), `lid-night-mist.jpg`, each on Balanced, Smooth and Ultra from top to bottom where it says so. `flying-and-turning.jpg`: the sky alone, eight frames 300 m apart up the river with the wind blowing, then a turn of 60 degrees with the head coming up. The far heaps keep their shapes and places; the near ones go by overhead.

## 4. Measured

**Share of the sky covered**, 12 looks a cover, the same places before and after, by the pixels that differ from the same look with no cloud (`tools/skies/preview.ts`):

| Cover | up to 27° before | after | 28 to 56° before | after |
| --- | --- | --- | --- | --- |
| 0.15 | 8 % | 14 % | 14 % | 11 % |
| 0.35 | 29 % | 35 % | 31 % | 26 % |
| 0.55 | 43 % | 46 % | 46 % | 45 % |

@@MEASURED@@

## 5. Handoffs

- `src/render/water.ts`, `skyIn`: the mirror's cloud lines read the noise at `CLOUD_TURN` (they read 0.15 where the sky read 0.125) and a third of a level softer; the lid's drift is the sheet's.
- `src/gull/view/gullScene.ts`: the moon's way, light and colour are given to `SkyDome.set`.
- `src/gull/view/cloudShade.ts` (`trifles`): `CLOUD_TURN` is the one number the sky, the shadows and the mirror share. A shadow is two thirds as wide as before, as its cloud is. `tests/gull/cloudShade.test.ts` reads the constant where it had 0.125 written out.

## 6. For the owner to decide

| Ref | Question | Built |
| --- | --- | --- |
| D585 | **Clouds two thirds the size?** One used to fill the view overhead. Their shadows on the hills are smaller with them. | Yes. Open: built as recommended |
| D586 | **The far clouds stand still in the wind.** At 5 to 18 km they would creep a tenth of a degree a second at most; the near ones do move. | Still. Open: built as recommended |
| D587 | **Mares' tails in every fair sky?** | Yes, faint. Open: built as recommended |
| D588 | **How bright are clouds under the moon?** Truer would be brighter; it drew the eye from the town. | Held down. Open: built as recommended |
| D589 | **The gale's scud darker towards the weather?** It gives the wind's bearing without a word. | Yes, by a quarter. Open: built as recommended |
| D590 | **Smooth has the same clouds as Balanced?** The cost is in section 4, and is in frames that are mostly sky. | The same. Open: built as recommended |

## 7. What is left, in order of notice

1. Mares' tails can look like rays where they meet the horizon.
2. Low in the evening sun's own bearing the far heaps are ghosts; real ones would be darker shapes.
3. A near cloud's flank straight overhead shows a faint grain across its slope.
4. The river mirrors the near layer only, not the rows on the horizon.
5. No stars.

## 8. For `CLAUDE.md`

- **The clouds are two things, and three readers share their place.** (`src/gull/view/skyDome.ts`, agent `skies`.) Near ones are a layer marched in four steps out to 4.6 cloud heights; below that, four rows of heaps stand on drums round the middle of the river (`NEAREST_ROW_KM`), fixed in bearing, with right parallax. `CLOUD_TURN` (`cloudShade.ts`) is the noise's scale for the sky, the shadows on the ground and the river's mirror: change it there or a shadow leaves its cloud (`tests/gull/clouds.test.ts`). The puffs are `cloudForm.ts`, made in the page. By night the clouds' light is the moon's (`uBy`). Try a change without a browser: `node_modules/.bin/tsx tools/skies/preview.ts <outdir> <views.json>` turns the shader's own text into C++ and draws a view in under a second; it needs `clang++`, knows no town and no grade, and is no proof that the card compiles the shader.
