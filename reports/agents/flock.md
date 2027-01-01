# The other gulls, and what the wings' sitting left of her (agent `flock`, O-118)

Branch `agent/flock`, begun from `lead/b10` at 2714a19. Drawing only.

## 1. As they were (before a line was changed)

Other gulls set about the player's at 3.6 to 40 m from the lens by `tools/plumage/flock.js`, in the poses of `tools/plumage/flock.json`, drawn by the game's own
flock mesh at 960x540 and measured as `plumage.md` measured her. Sheet: `docs/screenshots/flock/first.jpg`. `dash` / `rough`:

| Place | Smooth | Balanced | Ultra |
| --- | --- | --- | --- |
| a1_near_noon | 3.3% / 8.3 | 3.9% / 9 | 3.5% / 8.5 |
| a2_far_noon |  | 4.7% / 12.6 |  |
| a3_kinds_noon |  | 6% / 13.4 |  |
| a4_thief_noon | 1.3% / 2.9 | 1.1% / 2.7 |  |
| a5_perch_noon | 4.7% / 13.2 | 4.1% / 10.1 |  |
| a6_river_noon |  | 11.5% / 24.8 |  |
| b1_near_evening | 3.7% / 10.7 | 3.8% / 12.1 | 3.9% / 11.7 |
| b2_far_evening | 8.5% / 15.9 | 4.5% / 10.1 |  |
| b3_kinds_evening | 6.2% / 14.5 | 6.3% / 14.5 |  |
| b4_thief_evening | 1.3% / 2.7 | 1.3% / 3.7 | 1.2% / 3.6 |
| b5_perch_evening | 5.6% / 14 | 5.8% / 14.5 | 4.9% / 15 |
| c1_near_dusk | 2.8% / 8.7 | 2.8% / 8.6 | 2.5% / 8.2 |
| c2_far_dusk | 14.3% / 20.5 | 14.3% / 20.5 | 7.1% / 17.3 |
| c3_kinds_dusk | 3.4% / 8.1 | 3.4% / 8.1 |  |
| c4_thief_dusk | 1% / 2.2 | 1% / 2.2 | 1.1% / 2.7 |
| c5_perch_dusk | 4.1% / 8.8 | 4.1% / 8.8 |  |
| g3_glare |  | 1.5% / 3.8 |  |
| g7_station |  | 3.3% / 6.2 |  |
| g8_fort |  | 3% / 6.9 |  |
| n7_castle |  | 1.2% / 2.7 |  |
| n9_end |  | 5% / 12 |  |
| r6_cloud |  | 5.1% / 7.9 |  |

## 2. What was done

| Step | |
| --- | --- |
| 1. Look and measure first | Done: part 1 above, pushed before a line was changed |
| 2. The flock's wings by the same rule | Done. Their pattern is laid on in the shader by the pixels it has (`src/gull/view/fauna/flockSkin.ts`); it was cut by triangles |
| 3. Her far figure and the edge-on wing | Done for both gulls. A wing a few pixels deep is one tone with one light on it (`THIN_PX`). At File 6's end the specks on her wings are gone in the picture; the count there does not move (below) |
| 4. The coverts' dark line from behind | Done. Their hind lip turns over in a few millimetres and was lit as a face of its own; it is now of whichever face the lens is on |
| 5. Her tail, feet, shadow | Looked at (`k1_close`, the station's roof): her tail and feet show no fault. Her folded wing had white teeth, as the flock's did: mended for both. Her shadow is as it was: see "Left" |

Dash (share of a gull's own pixels lighter by more than 12 L* than what lies two pixels off on both sides) and roughness, before and after:

| Place | Smooth | Balanced | Ultra |
| --- | --- | --- | --- |
| a1_near_noon | 3.3% to **2.6%** / 8.3 to 5.7 | 3.9% to **3.1%** / 9 to 6.7 | 3.5% to **2.7%** / 8.5 to 6.1 |
| a2_far_noon |  | 4.7% to **3.1%** / 12.6 to 9.9 |  |
| a3_kinds_noon |  | 6% to **3.8%** / 13.4 to 8.8 |  |
| a4_thief_noon | 1.3% to **0.3%** / 2.9 to 1.2 | 1.1% to **0.4%** / 2.7 to 1.3 |  |
| a5_perch_noon | 4.7% to **3.4%** / 13.2 to 8 | 4.1% to **3.4%** / 10.1 to 8.1 |  |
| a6_river_noon |  | 11.5% to **12.2%** / 24.8 to 26.5 |  |
| b1_near_evening | 3.7% to **1.6%** / 10.7 to 5.9 | 3.8% to **2%** / 12.1 to 6.7 | 3.9% to **1%** / 11.7 to 5.4 |
| b2_far_evening | 8.5% to **6.3%** / 15.9 to 17.5 | 4.5% to **2.1%** / 10.1 to 7.7 |  |
| b3_kinds_evening | 6.2% to **2.9%** / 14.5 to 7.9 | 6.3% to **2.6%** / 14.5 to 7.2 |  |
| b4_thief_evening | 1.3% to **0.7%** / 2.7 to 2.1 | 1.3% to **0.8%** / 3.7 to 1.9 | 1.2% to **1%** / 3.6 to 2.4 |
| b5_perch_evening | 5.6% to **4.1%** / 14 to 9 | 5.8% to **3.2%** / 14.5 to 7.4 | 4.9% to **3.1%** / 15 to 7.2 |
| c1_near_dusk | 2.8% to **1.8%** / 8.7 to 5.5 | 2.8% to **1.8%** / 8.6 to 5.7 | 2.5% to **1.8%** / 8.2 to 5.1 |
| c2_far_dusk | 14.3% to **3.6%** / 20.5 to 9 | 14.3% to **3.6%** / 20.5 to 9 | 7.1% to **3.6%** / 17.3 to 6.7 |
| c3_kinds_dusk | 3.4% to **1%** / 8.1 to 3.1 | 3.4% to **1%** / 8.1 to 3.1 |  |
| c4_thief_dusk | 1% to **0.5%** / 2.2 to 1.5 | 1% to **0.5%** / 2.2 to 1.5 | 1.1% to **0.7%** / 2.7 to 1.7 |
| c5_perch_dusk | 4.1% to **1.4%** / 8.8 to 3.4 | 4.1% to **1.5%** / 8.8 to 3.4 |  |
| g3_glare |  | 1.5% to **1.2%** / 3.8 to 2.4 |  |
| g7_station | (after) 1.5% / 5.3 | 3.3% to **1.5%** / 6.2 to 3.6 | (after) 0.7% / 1.9 |
| g8_fort |  | 3% to **1.8%** / 6.9 to 3.5 |  |
| k1_close |  | 0.4% to **0.4%** / 1.5 to 1.4 |  |
| k2_wing_close |  | 1.3% to **1.3%** / 3.4 to 3.5 |  |
| n6_down_river |  | 0.4% to **0.4%** / 1.3 to 1.3 |  |
| n7_castle |  | 1.2% to **1.2%** / 2.7 to 2.9 |  |
| n9_end | (after) 1% / 3.1 | 5% to **5%** / 12 to 11.9 | (after) 0.9% / 2.7 |
| r3_roofs_high |  | 1% to **0.9%** / 2.2 to 2 |  |
| r6_cloud |  | 5.1% to **3.7%** / 7.9 to 5.8 |  |
| v1_roofs_evening | (after) 0.7% / 2.1 | 1.2% to **1.3%** / 2.7 to 2.8 | (after) 0.5% / 1.6 |

How to read it. `a` is noon, `b` evening, `c` File 6's dusk; the rest are her own places. What is still counted is mostly not a mark on a wing: a wing in front of a
body, a yellow bill and a white head before a grey mantle, and, in the far poses, a bird's whole white body, which is two or three pixels wide. `a6_river_noon` (gulls
afloat, 268 pixels in all) went up from 11.5% to 12.2%: the birds are 15 to 30 pixels long, a white neck beside a grey back, and the pictures before and after are alike.
Smooth's `b2_far_evening` fell only to 6.3% and its roughness rose, for the same reason (bodies against wings at 30 to 40 m). `n9_end` counts 5% both times: 142 pixels in
all, so five or so pixels make the figure; her wings in the picture are smooth (I did not map which pixels those are). "No dash within 40 m" is therefore met by eye in the pictures, and not as a figure of nought.
The birds look about by themselves, so two pictures of a perch have their heads turned differently, and the camera there settles a little differently.

## 3. What a frame costs

`tools/proof/times.cjs`, base and now turn about in one sitting, median of 8, software renderer, a quiet machine (others 0 to 1%). Milliseconds:

| Frame | Balanced base | now | Smooth base | now |
| --- | --- | --- | --- | --- |
| 16 gulls 3 to 7 m from the lens, over the Embankment | 1646 | 1774 | 1240 | 1292 |
| the same against the sky | 1903 | 1910 | 1193 | 1195 |
| 16 gulls 14 to 18 m off | 1887 | 1918 | 1218 | 1186 |
| the same against the sky | 1986 | 2000 | 1272 | 1288 |
| no gulls | 1833 | 1771 | 1331 | 1181 |
| no gulls, sky | 1861 | 1874 | 1229 | 1166 |
| the chase camera | 1923 | 1895 | 1232 | 1181 |

Frames with no gull in them differ by up to 3% on Balanced and 11% on Smooth, so that is the noise. The first frame, sixteen gulls filling the lens, was 8% slower on
Balanced, so it was read again, 16 readings of each build: 1777 ms before and 1790 now (1%), where the frame with no gull gave 1757 and 1813 (3%). Nothing that can be told
from the noise. The steps were not timed apart:
they are one shader for each bird. The flock has a shader program of its own where it shared the people's rig's; it is made with the file, not at the title.

## 4. Pictures (`docs/screenshots/flock/`)

`first.jpg` (as it was), `air.jpg`, `perch-thief.jpg`, `hers.jpg` (Balanced, before and after), `ultra-smooth.jpg` (rows 1 to 3 Ultra, row 4 Smooth), `strip-flock.jpg`
and `strip-hers.jpg` (through a wingbeat, before and after side by side; hers at evening and at File 6's night), `hud.jpg` (the interface on, Files 1, 3, 4 and 9).
On Ultra I looked at the evening, perch and dusk frames after the change and saw no black speck and no blank. The strips and the interface were taken on Balanced only.

## 5. Decisions (open; built as recommended)

- **D721.** The flock has its own shader program rather than the player's or the people's: one more program in a file, none at the title.
- **D722.** A wing edge on goes to one tone: its own grey from above, its underside's from below, the hand dark. It loses its pattern under about 8 pixels' depth.
- **D723.** The flock keeps its paler grey (`PAL.mantle`); hers stays `PAL.mantleHers`.
- **D724.** The folded wing's white tips go when they are finer than a pixel, hers too: a standing gull at play distance has plain black wing ends.
- **D725.** Young birds' mottle is the shader's and fades to its mean tone with distance; it was painted a triangle at a time.
- **D726.** Mr Baklanov is a coat of his own (`baltic-gull`) where he was a tint.

## 6. Left

- At noon a standing gull's shadow on the station's roof begins a hand's breadth from its feet, with a few light stripes across its near end. It was so before; I take it
  for the sun's shadow map (its offset and its grain) and did not trace it; a change there would be the whole town's.
- The white trailing edge of a near wing still steps by a pixel where it crosses a dark ground.

## 7. Checks

Each file run alone, all exit 0: `plumage` 18 (six of them new for the flock and the edge-on wing), `gullView` 8, `closeup` 4, `faunaView` 4, `finish` 12, `skylight` 8,
`figuresView` 10, `propsView` 8, `camera` 27, `nearlens1` 14, `nearlens2` 5, `nearlens3` 5, `nearlensflight` 2, `wildlife` 17, `m9view` 6. Type check, lint and build clean.
The full `npm test` was not run here; CI runs it.

Browser suites here, on the built game: `gate` 31 of 31, `budget` 51 of 51, no cap raised. At the title 1,359 made, 7,544,830 vertices and 54 programs, the same as the
base. `settings`, `launch` and the `a11y` suites were left to CI. Load to the title, medians of three, two sittings: base 24.5 and 20.6 s, now 20.7 and 21.4 s (unit tests
may have been running during the first).

No command was refused. No `// handoff:`. One line changed in another sitting's tool (`tools/nearlens/against.js`: the mask may be another bird's). Nothing under
`src/gull/game/`, nothing solid, no bake.

## 8. For `CLAUDE.md`

- **The other gulls have their pattern by the pixels it has, as hers.** `flockMaterial` (`src/gull/view/fauna/flockSkin.ts`) lays on the flight feathers, coverts, mantle, folded wing and a young bird's mottle from `aPlume`, whose fourth number is the part's kind plus 16 times the bird's coat (`COATS`, `coatNumber`; `GullFlock.wear` writes it): a new species is a line in `COATS` and a repaint in `flockPlumage.ts`, never a mark painted on a triangle. The wing's pattern itself is one piece of GLSL for both birds (`WING_GLSL`, `src/gull/view/plumage.ts`). A wing a few pixels deep is one tone under one light (`THIN_PX`, `wingShown`), and the long coverts' hind lip is of the face the lens is on (`vOver`): lit as its own face it was a dark line along her wing from behind. The flock's material is a program of its own, made with the file and not at the title. `tools/plumage/flock.js` and `flock.json` set real birds about her and measure them; `tests/gull/plumage.test.ts` holds the rule.
