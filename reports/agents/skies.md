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
- **Night, seen in the last pictures:** the far heaps were lighter than the afterglow behind them; by night they are now dark shapes before it.
- **Tried and taken out:** tall heaps overhead (0.95 of a cloud height: walls with contour lines); five and eight steps (no better than four); a third reading for the mares' tails; a moon's face (File 6 has its own).
- **Left:** stars; the sun's face reddening behind thin cloud.

## 3. Pictures (`docs/screenshots/skies/`)

Before left, after right, the same eyes: `noon.jpg`, `evening.jpg` (into the sun and with it), `lid-night-mist.jpg`, each on Balanced, Smooth and Ultra from top to bottom where it says so. `flying-and-turning.jpg`: the sky alone, eight frames 300 m apart up the river with the wind blowing, then a turn of 60 degrees with the head coming up. The far heaps keep their shapes and places; the near ones go by overhead.

## 4. Measured

**Share of the sky covered** (on the first build, of five steps; not read again since), 12 looks a cover, the same places before and after, by the pixels that differ from the same look with no cloud (`tools/skies/preview.ts`):

| Cover | up to 27° before | after | 28 to 56° before | after |
| --- | --- | --- | --- | --- |
| 0.15 | 8 % | 14 % | 14 % | 11 % |
| 0.35 | 29 % | 35 % | 31 % | 26 % |
| 0.55 | 43 % | 46 % | 46 % | 45 % |

**The town's colour** (mean red, green, blue of the lower part of the frame, before and after; the review's frames, measured before the last three small changes: the far mirror's mean, the shadow's softer edge, the night's far heaps):

| Frame | Balanced | Smooth |
| --- | --- | --- |
| `03_embankment_walker` | 122.3 115.4 109.2 → 123.2 116.2 109.9 | 123.8 116.9 110.7 → 124.6 117.6 111.3 |
| `05_float_low_water` | 135.4 130.0 121.9 → 136.2 130.7 122.5 | 138.2 132.7 124.4 → 139.0 133.4 125.0 |
| `06_butterwalk_street` | 99.1 97.8 93.7 → 100.1 98.7 94.5 | 120.3 117.4 110.1 → 121.0 118.1 110.7 |
| `10_wood_field` | 75.2 87.7 41.1 → 75.7 88.5 41.2 | 74.9 87.0 41.2 → 75.5 87.8 41.2 |

Within a level, a little lighter each time. On Ultra only `10_wood_field` was read (74.8 87.4 40.9 → 75.4 88.1 41.0): the other two street frames were not taken there. File 5's mist: the same on Smooth; on Balanced the lower part is 151.4 152.9 149.6 → 152.6 152.5 149.5 in the last pictures (an earlier pair read 3 to 4 levels darker on the water: the waves stand differently from run to run).

**Ultra's bloom:** no pixel with all three colours over 250 in the near frame `10_wood_field` or in the hazy evenings `16_river_evening` and `s4_evening_into`, before or after; `s4_evening_into`'s lower part, mostly river, is 3 to 4 levels lighter (169.0 156.2 135.3 → 173.5 160.4 138.7): more than the level asked of the town, and it is the water's mirror and the haze's glow, not the town, as far as I can tell.

**The river's shimmer** (`tools/water/shimmer.py`, Balanced, a breeze, the change between two moments):

| Eye | before | first build | as it is now |
| --- | --- | --- | --- |
| `w2_low_to_kingswear` | 1.37, 1.36 | 1.25, 1.24 | 1.25, 1.24 |
| `w3_embankment_rail` | 0.30, 0.30 | **0.90, 0.76** | 0.37, 0.37 |
| `w9_south_low` | 0.75, 0.76 | 0.78, 0.78 | 0.78, 0.78 |

The rail's 0.90 was no shimmer: a cloud's shadow with a sharper edge than before slid over the water, since clouds of two thirds the size have shorter edges. The shadow is now read as softly as the sky reads its heaps. What is left at the rail, 0.07, is the same thing.

**Costs**, milliseconds a frame on the software renderer, `tools/proof/times.cjs`, the median of four, the starting build against this one:

| Preset, frames | before, all | after, all | median ratio (least to most) | others on the machine |
| --- | --- | --- | --- | --- |
| Smooth, the review's (19 of 20) | 26,498 | 26,409 | 1.009 (0.89 to 1.12) | 2 to 46 % |
| Smooth, the same, an earlier reading of 20 | 29,288 | 29,510 | 1.046 (0.84 to 1.27) | 59 %: not to be trusted |
| Balanced, the review's 20 | 44,437 | 43,034 | 1.012 (0.64 to 1.16) | 0 % for sixteen frames, up to 58 % for the first four |
| Smooth, my seven sky frames | 6,531 | 6,890 | **1.047** (1.00 to 1.15) | 2 % |
| Balanced, my seven | 9,045 | 9,267 | **1.066** (0.95 to 1.10) | quiet |

The last Smooth reading was cut off at my own two-hour limit before frame 20. On Balanced `15_river_noon` read 1.16 (2,451 → 2,846) on a quiet machine; it is the dearest of the twenty and on Smooth it read 0.98. The seven sky frames are nearly all sky, and there Smooth does pay 4.7 %. The first build had five steps and worked the mares' tails under every cloud; both were given back. Ultra was not timed. The seven were timed before the last three small changes, none of which adds a reading.

What each step cost was not timed apart: steps 2 to 6 are one shader, and only the whole was measured.

**Load** (`tools/measure-load.cjs`, three runs each, one after the other): title 21.6 s before, 21.0 s after; the first picture 30.9 s and 29.9 s.

**On CI:** `gate` 53 of 56 programs before and after; 7,538,271 vertices at the run I started from and 7,556,367 now (the starting build measured here has the same 7,556,367, so none of them are mine); `budget` 51 of 51 both times. `onboarding` failed once on an earlier run of mine ("under 10 seconds", 11.1 s) and passed when run again (5.6 s; 4.5 s on the next run). The last run is in the hand-back.

**Tests by file, each exit 0:** `clouds` 7 (new), `cloudShade` 6, `skylight` 8, `drawOrder` 1, `waterSkyline` 12, `waterTone` 7, `finish` 10, `patina` 5; type check and lint clean.

## 5. Handoffs

- `src/render/water.ts`, `skyIn`: the mirror's cloud lines read the noise at `CLOUD_TURN` (they read 0.15 where the sky read 0.125) and a third of a level softer; the lid's drift is the sheet's. Far water fades to the clouds' mean and away from their lines, which drew white streaks on the sea.
- `src/gull/view/gullScene.ts`: the moon's way, light and colour are given to `SkyDome.set`.
- `src/gull/view/cloudShade.ts` (`trifles`): `CLOUD_TURN` is the one number the sky, the shadows and the mirror share. A shadow is two thirds as wide as before, as its cloud is, and its edge is read softer to match (at least level 2.2). `tests/gull/cloudShade.test.ts` reads the constant where it had 0.125 written out.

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

1. The open sea still has pale bands under the clouds on Balanced and Ultra, more than before (`evening.jpg`, the second and last rows). `smoothstep( 3.0, 9.0, inv )` in `skyIn` is the number to tighten.
2. Mares' tails can look like rays, from where they meet the horizon.
3. Low in the evening sun's own bearing the far heaps are ghosts; real ones would be darker shapes.
4. A near cloud's flank straight overhead shows a faint grain across its slope.
5. The river mirrors the near layer only, not the rows on the horizon.
6. No stars.

## 8. For `CLAUDE.md`

- **The clouds are two things, and three readers share their place.** (`src/gull/view/skyDome.ts`, agent `skies`.) Near ones are a layer marched in four steps out to 4.6 cloud heights; below that, four rows of heaps stand on drums round the middle of the river (`NEAREST_ROW_KM`), fixed in bearing, with right parallax. `CLOUD_TURN` (`cloudShade.ts`) is the noise's scale for the sky, the shadows on the ground and the river's mirror: change it there or a shadow leaves its cloud (`tests/gull/clouds.test.ts`). The puffs are `cloudForm.ts`, made in the page. By night the clouds' light is the moon's (`uBy`). Try a change without a browser: `node_modules/.bin/tsx tools/skies/preview.ts <outdir> <views.json>` turns the shader's own text into C++ and draws a view in under a second; it needs `clang++`, knows no town and no grade, and is no proof that the card compiles the shader.

## 9. File 6's night (5c, D662): three darker versions to choose from

**Nothing a player sees has changed.** The switch stands at today's sky (`tests/gull/night6sky.test.ts` holds it there). Pictures: `docs/screenshots/night6/` (`dusk.jpg`, `moon.jpg`, `dark.jpg`, each beside today's; `start.jpg`, the three at the start). They are the tests' pilot's own flight of the file, played again in the page, from the player's camera.

**The decision of 11 December (look3; T-14, U-11, D32).** The sun ran at the story's rate (4), and the town at the last train was barely darker than at the gate. It was made to run at 6.5: from 2.4° up at the start to about six under. That bought an evening that moves, with the castle and the river's mouth still to be read, and it touched nothing the guards see. It left the sun up for the first two and a half minutes, while the plate says "gulls regarded after dark". Two things are plainer now than then:

- The sky away from the sunset is a daytime blue with white clouds as late as 22.31, half way through the file (`dusk.jpg`, left, fourth row). The searchlight is pale against it.
- The sun does not hurry when the clock does (the wait beside Mrs Wimbush), so a quick player ends brighter: −4.7° on this flight, not −6.1°.

**The real sun.** The story opens at 22.05 (the brief says 22.15). At Dartmouth on 16 June 1967 the sun was then 5.2° under the horizon, in the north-west (317°). By 22.45 it was 9.1° under. Today's file opens where the real sun was an hour earlier: its starting time is 21.04 BST. The moon that night, by a short almanac, was two thirds lit, 32° up in the south-south-west at 22.05 and 28° by 22.48.

**The three versions.**

- **Late dusk.** The sun opens at its true place, 5° under, with a rose afterglow in the north-west and the windows lit. By the castle it is 11° under and only a violet edge is left. The moon is up but faint, so nothing casts a shadow.
- **Moonlight.** Night from the first second, with the last violet low in the north-west. The real moon stands high over the river's mouth: silver on the slates, the wet road and the clouds' edges, and hard shadows to hide in. It brightens as the dusk goes, and the sun ends 16° under.
- **Dark under cloud.** No moon. The lid thickens from seven tenths to all but whole by the castle, and the last mauve goes with it. The lamps, the windows and the searchlight do all the work.

**The gull and the route** (Balanced; `tools/night6/contrast.py`: CIE lightness, 0 to 100, of the bird less that of the ring round it; the lightest quarter of the bird, its head and tail, in brackets).

| Leg, from its first frame | Today | Late dusk | Moonlight | Dark | The next place read: today, dusk, moon, dark |
| --- | --- | --- | --- | --- | --- |
| The nest to the College | +24.5 (+40.1) | +20.1 (+34.1) | +22.4 (+38.4) | +20.0 (+33.2) | Yes, Yes, Yes, Yes |
| The river to the College | +9.2 (+24.5) | +18.8 (+33.3) | +23.9 (+41.5) | +18.3 (+32.5) | Yes, Yes, Yes, Yes |
| The hill to the Commandant's window | +19.0 (+36.7) | +16.0 (+32.2) | +14.7 (+31.7) | +14.2 (+29.1) | Yes, Yes, Yes, Yes |
| The College to the pontoon | +21.9 (+43.2) | +20.4 (+39.5) | +22.3 (+41.5) | +18.1 (+34.9) | Yes, Yes, Yes, Yes |
| The shelter to Borovsky | +26.8 (+50.0) | +21.7 (+42.3) | +20.0 (+40.2) | +19.6 (+37.9) | Yes, Yes, Yes, Yes |
| The rail to the Harbour Office | +19.6 (+36.5) | +14.2 (+28.9) | +11.5 (+24.7) | +13.2 (+27.1) | Yes, Yes, Yes, Yes |
| Mrs Wimbush and the moon side | +13.5 (+32.7) | +18.5 (+34.9) | +12.2 (+24.3) | +14.7 (+28.5) | Yes, Yes, Yes, Yes |
| The river to the castle | +21.0 (+38.8) | +22.9 (+38.9) | +26.5 (+45.2) | +16.0 (+28.1) | Yes, Yes, Yes, Hardly: a few lights at the mouth |
| The castle, the light coming down | +12.3 (+29.5) | +11.6 (+28.4) | +15.4 (+35.3) | +8.1 (+20.8) | Yes, Yes, Yes, Yes |
| The boat at the chain | +21.7 (+42.3) | +18.3 (+36.7) | +22.1 (+43.2) | +14.2 (+28.1) | Yes, Yes, Yes, Yes |
| The castle to the Dorothy May | +19.5 (+37.4) | +23.7 (+40.6) | +30.3 (+50.3) | +14.9 (+27.3) | Yes, Yes, Yes, Faintly |
| The end, up the river | +10.7 (+27.0) | +13.0 (+29.2) | +6.1 (+17.3) | +9.2 (+20.2) | Yes, Yes, Yes, Yes |

- **The least over the flight:** today 9.2 (against the sun's glitter on the river), late dusk 11.6 (the castle), moonlight 6.1 (the end), dark 8.1 (the castle). Moonlight's one weak frame is the last: the gull stands in the wheelhouse's moon shadow on the Dorothy May's pale roof. Its next lowest is 11.5, on the Embankment. No outline is used.
- "The next place read" is my own judgement of each frame without the HUD. With the HUD on, the marker names it in every version.
- **The searchlight** is a pale fan on a blue sky today. In all three versions it is the brightest thing in the picture, with dark on both sides of it (`10_chain`). Its cone shows as three stepped layers in every version, today's too.
- **The HUD** was on in two frames (22.05 and 22.31) in all four nights. Its plates are solid and look the same in each; I did not measure their contrast again.
- **Smooth** (four of the twelve frames): the same order. The least is 6.1 today, 8.4, 3.8 and 5.5, all four in the last frame, which holds two pale things in every version.
- **The evening moves** in all three: at the start the dusk has a rose horizon, the moon a violet one and the dark a mauve one, and all are gone or nearly so by the end. Late dusk moves most.
- **Ultra** (the start and the castle; the three versions, not today's): 11.6, 14.9 and 8.2 at the castle, as on Balanced. Measured with the bird's outline from the Balanced frames, because the marked bird's glow spreads on Ultra.

**What a frame costs** (Balanced, draw calls and triangles over all passes).

| Stop | Today | Late dusk | Moonlight | Dark |
| --- | --- | --- | --- | --- |
| The start | 1,615; 11.6 M | 454; 3.2 M | 976; 8.2 M | 454; 3.2 M |
| Over the town | 1,592; 10.2 M | 614; 3.3 M | 1,189; 7.6 M | 614; 3.3 M |
| Down river | 273; 1.8 M | 273; 1.8 M | 584; 4.8 M | 273; 1.8 M |
| The searchlight | 319; 2.2 M | 319; 2.2 M | 760; 6.0 M | 319; 2.2 M |
| Over the castle | 1,451; 8.1 M | 1,451; 8.1 M | 2,104; 13.1 M | 1,451; 8.1 M |
| The end | 1,430; 8.4 M | 1,430; 8.4 M | 2,031; 13.5 M | 1,430; 8.4 M |

Late dusk and dark cost the same as today once the sun is down, and about a third of it before (no sun, so no shadow pass). Moonlight pays for its shadows all through: about two thirds of today's cost at the start; once today's sun is down, 1.4 to 2.4 times its calls and 1.6 to 2.8 times its triangles. Its dearest frame (2,104 calls, 13.5 M triangles) is a little over today's dearest (1,615, 11.6 M). On Smooth it adds 5 per cent of calls and up to a fifth of the triangles. The page held 140 programs after today's first frame, 188 after dusk's and 194 after moonlight's; I did not find out how many of those today's file meets for itself when its sun goes down. These are counts, not times: the machine was shared.

**Not taken.** Mist and the gale's lid: File 6 has its own weather (fair, a gale easing), so it cannot have either; the dark version is its lid. The guards' dark (`Mission6.darkness`) is not touched, and nothing in `src/gull/game/` is changed.

**My recommendation: moonlight.** It is the only one where the dark is somewhere to hide and the picture is still full: the roofs, the road and the river's edges are drawn by the moon, the gull is pale against them, and the lamps are the only warm thing. It gives the gull its best contrast of the four on five of the twelve legs, all of them over water, roofs or the castle. The moon is where it stood that night. What it costs: its shadows, and one soft frame at the very end. **Late dusk** is the safe second: it is the true hour, it has the best least contrast, and it costs nothing; but at the start it is still an evening. **Dark under cloud** makes the best searchlight and the weakest river: the castle can hardly be picked out from up the river, and the picture is dull.

**How it is built.** `src/gull/view/night6.ts` has the three as rows of the sun, the cloud and the moon on the mission's own clock, so a night does hurry with it. `window.__gull.game.night6 = 'moon'` in the page shows one. To choose a version is one word in `src/gull/app/game.ts` (`night6: Night6 = 'today'`) and that test. The tools are in `tools/night6/` (`record.ts`, `shoot.cjs`, `contrast.py`, `sheets.py`).

**Checks.** With `lead/b10` merged: type check, lint and build, exit 0. `m6`, `m6pilot`, `m6end`, `turns`, `night6` and the new `night6sky`: 65 tests, all passed, exit 0. The pictures were taken before that last merge. For some hours this branch held my new test under the name `night6.test.ts`, over the lead's test of File 6's lessons; the lead's is back as it is on `lead/b10`, and mine is `night6sky.test.ts`.

| Ref | Question | Built |
| --- | --- | --- |
| D662 | **Which night for File 6?** Today's, late dusk, moonlight or dark under cloud. | Today's, until the owner chooses. Recommended: moonlight |
