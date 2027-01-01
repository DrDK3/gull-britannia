# The gull's wings, and her back over roofs (agent `plumage`, O-118)

Branch `agent/plumage`, begun from `lead/b10` at 2a40dc9. Drawing only.

## 1. As she was (before a line was changed)

Her own poses are `tools/plumage/poses.json`, taken by `tools/plumage/see.cjs` with the chase camera's own picture at 960×540: she is 60 to 140
pixels across, and a pixel is 1 to 1.5 cm of her. Sheets: `docs/screenshots/plumage/first_*.jpg` (her own pixels enlarged).

L* hers, L* of the ring behind her, the whole difference (L*a*b*), the share of her outline within 10 of its ground, and **dash**: the
share of her pixels that are a light speck or stroke, 12 L* and more over what lies two pixels to both sides. Balanced:

| Place | hers | behind | apart | outline lost | dash |
| --- | --- | --- | --- | --- | --- |
| Custom House front (cove 1) | 76 | 54 | 23 | 18% | 3.0% |
| quay setts (2) | 77 | 48 | 29 | 7% | 1.0% |
| open water (3) | 76 | 58 | 18 | 26% | 0.3% |
| roofs from above (4) | 76 | 50 | 27 | 6% | 0.7% |
| cloud and far town from below (5) | 66 | 64 | 6 | 29% | 3.2% |
| Embankment fronts (6) | 76 | 44 | 33 | 10% | 1.0% |
| station (7) | 74 | 41 | 34 | 7% | 1.9% |
| fort (8) | 74 | 36 | 38 | 21% | 3.0% |
| roofs, 48 m, chase | 77 | 52 | 25 | 7% | 1.4% |
| roofs and the pale road, 85 m, chase | 74 | 55 | 20 | 6% | 1.9% |
| roofs at evening | 58 | 31 | 28 | 13% | 2.5% |
| the Embankment at evening | 57 | 27 | 30 | 9% | 2.8% |
| File 6, nest to College | 39 | 27 | 18 | 9% | 0.5% |
| File 6, up the river | 36 | 29 | 13 | 7% | 0.3% |
| File 6, College to jetty | 34 | 13 | 24 | 17% | 1.5% |
| File 6, by a lamp of the Embankment | **94** | 30 | 65 | 2% | 0.2% |
| File 6, down the river | 32 | 9 | 23 | 12% | 1.3% |
| File 6, the end | 28 | 9 | 20 | 24% | 4.3% |

What is wrong with her, worst first:

1. **The white dashes.** Every flight feather was cut from grey or black to white between two triangles, a centimetre or two from its end:
   one pixel. A row of them runs down the trailing edge and out round each wingtip, at noon as at dusk; at dusk they are the
   brightest thing in the picture after the lamps.
2. **Her wing is a streaked thing.** Each feather's own shade (a fifth either way), its dark edge and the long coverts' did not go when a
   feather was two pixels wide, so the wing is hatched and the hatching crawls through a beat.
3. **Her back is white by day.** In full sun the grey reaches L* 85 to 88 and the head and tail 95: two whites, and the back tells
   nothing of itself over pale render and road.
4. **By a street lamp at night she is burnt out** (L* 94, no feather, no colour): at 1.5 m from it the lamp's light has no limit.
5. Before the low sun's glare and cloud she is dark and whole: nothing wanted.

## 2. What was done

**The wings (step 2): done.** `src/gull/view/plumage.ts`, `gullRig.ts`.

- A feather of the player's wing is now one colour to a side in the geometry, and its pattern is laid on in the shader by its number
  (`FEATHER`, `WING_PATTERN`, `plWing`): the white trailing edge, the black outer six, the white tips, the two mirrors. An edge is never
  sharper than a pixel and a half; a mark by itself keeps all its white at six pixels long and a tenth (a tip) or three tenths (a mirror)
  at one and a half (`MARK`); the trailing edge, which is one band, keeps over half.
- A feather's own shade, dark edge, shaft and camber, and the long coverts', go between six pixels wide and two and a half
  (`FEATHER_PX`; the chase camera has a secondary at about two and a half). The camber was the worst of the crawl: each pixel took its light
  from whatever point of a vane it fell on. Below that size a feather is lit by the wing's own face (`vPlain`).
- Close to, every feather, edge, tip and mirror is as it was (`k1`, `k2` on the sheets).

**Her back (step 3): done by colour; the lens was not touched.** `PAL.mantleHers`, `#7d879b`, L* 56, for the player alone. By day the grey
stands at L* 76 to 77 beside a white head and tail at 95, where it was 80 to 81.

It does not widen her mean distance from what is behind her: that falls by 1 to 4 everywhere but before low sun and mist (the
table), as `nearlens` found it would. What it buys is the bird's pattern: white head, grey back, black ends, white tail. That is a judgement by
eye, and D709 is the owner's.

**Dusk and night (step 4): done in part.** The dashes are gone from every stop of File 6. Within 5 m of a street lamp its light on her
grows no more (`LAMP_NEAREST`): on the Embankment she was a white cut-out at L* 94 and is a lit gull at 78. Away from the lamps she is 2 to 3 L*
darker than she was, by the darker grey, 18 to 20 over the river and the trees.

**Step 5 (tail, feet, shadow on a roof): not begun.** Nothing in the frames asked for it before the rest.

## 3. Figures

Before → after, each the built game at 960×540 (`tools/plumage/see.cjs`; columns as in part 1, and `rough`: how much her own pixels jump
from one to the next).

**Balanced**

| Place | hers, L* | behind | apart | outline lost | dash | rough |
| --- | --- | --- | --- | --- | --- | --- |
| g1_white_fronts | 76 → 74 | 54 | 23 → 22 | 18% → 21% | 3 → 1.3% | 6.1 → 5 |
| g2_quay_setts | 77 → 75 | 48 | 29 → 27 | 7% → 8% | 1 → 0.7% | 2.9 → 2.1 |
| g3_glare | 76 → 74 | 58 | 18 → 16 | 26% → 28% | 0.3 → 1.5% | 2.8 → 3.9 |
| g4_roofs | 76 → 74 | 50 | 26 → 24 | 6% → 7% | 0.7 → 0.9% | 2.9 → 2.6 |
| g5_sky | 66 → 65 | 64 | 6 → 6 | 29% → 32% | 3.2 → 0.6% | 5.4 → 3.2 |
| g6_embankment | 76 → 74 | 44 | 33 → 32 | 10% → 10% | 1 → 1.6% | 3 → 3.5 |
| g7_station | 74 → 73 | 41 | 34 → 33 | 7% → 7% | 1.9 → 3.3% | 4.8 → 6.5 |
| g8_fort | 74 → 72 | 36 | 38 → 36 | 21% → 21% | 3 → 3% | 6.7 → 6.9 |
| r1_roofs_45 | 77 → 74 | 51 | 25 → 24 | 7% → 7% | 1.4 → 0.7% | 3.9 → 1.9 |
| r2_roofs_low | 76 → 73 | 31 | 45 → 43 | 9% → 8% | 2.1 → 0.7% | 4.8 → 2.3 |
| r3_roofs_high | 74 → 73 | 55 | 20 → 19 | 6% → 4% | 1.9 → 0.8% | 6 → 2 |
| r4_far_town | 75 → 74 | 45 | 32 → 30 | 3% → 8% | 1.3 → 0.8% | 3.1 → 2.3 |
| r5_pale_wall | 73 → 71 | 32 | 39 → 40 | 8% → 12% | 1.4 → 0.5% | 4 → 2.3 |
| r6_cloud | 56 → 53 | 81 | 25 → 28 | 16% → 10% | 3.6 → 4.7% | 8 → 8 |
| r7_river | 76 → 74 | 40 | 37 → 35 | 4% → 8% | 2.2 → 1.8% | 5 → 2.8 |
| v1_roofs_evening | 58 → 55 | 32 | 28 → 25 | 13% → 13% | 2.5 → 1.6% | 4.9 → 3 |
| v2_river_low_sun | 63 → 61 | 88 | 28 → 30 | 8% → 6% | 0.7 → 0.5% | 1.9 → 1.7 |
| v3_embankment_evening | 57 → 54 | 28 | 30 → 26 | 9% → 9% | 2.8 → 1.5% | 6.9 → 5.2 |
| o1_roofs_overcast | 57 → 54 | 31 | 26 → 24 | 9% → 7% | 2.3 → 1.3% | 6.5 → 4.1 |
| k1_close | 64 → 63 | 42 | 22 → 21 | 4% → 4% | 0.7 → 0.7% | 1.9 → 1.9 |
| k2_wing_close | 76 → 74 | 47 | 31 → 28 | 3% → 3% | 1.2 → 1.1% | 3.6 → 2.7 |
| n0_opening | 36 → 37 | 18 | 20 → 21 | 18% → 24% | 0.8 → 0.2% | 2.2 → 0.6 |
| n1_nest_to_college | 39 → 37 | 27 | 18 → 17 | 9% → 16% | 0.5 → 0.4% | 2.1 → 1 |
| n2_river_up | 36 → 33 | 29 | 13 → 13 | 7% → 6% | 0.3 → 0.4% | 1.6 → 1.5 |
| n3_climb | 39 → 36 | 24 | 17 → 15 | 26% → 26% | 0.6 → 0.4% | 2.4 → 1.3 |
| n4_to_jetty | 34 → 31 | 13 | 24 → 21 | 17% → 21% | 1.5 → 1.4% | 5.2 → 3.2 |
| n5_queue | 94 → 78 | 30 | 65 → 50 | 2% → 5% | 0.2 → 1.2% | 0.7 → 2.7 |
| n6_down_river | 32 → 29 | 9 | 23 → 20 | 12% → 19% | 1.3 → 0.2% | 4 → 1.8 |
| n7_castle | 30 → 27 | 8 | 23 → 21 | 22% → 24% | 1.4 → 1% | 3.5 → 2.4 |
| n9_end | 28 → 27 | 9 | 20 → 19 | 24% → 28% | 4.3 → 5.8% | 8.9 → 12.4 |

**Balanced, in the files with the interface on**

| Place | hers, L* | behind | apart | outline lost | dash | rough |
| --- | --- | --- | --- | --- | --- | --- |
| m1_cove | 76 → 73 | 43 | 32 → 30 | 8% → 10% | 1.9 → 1.2% | 4 → 2.8 |
| m3_float | 71 → 70 | 58 | 13 → 12 | 57% → 49% | 0.9 → 1.1% | 2.7 → 3 |
| m4_opening | 52 → 49 | 23 | 29 → 26 | 17% → 22% | 1.2 → 0.3% | 3 → 1.2 |
| m4_air | 50 → 47 | 34 | 20 → 18 | 6% → 8% | 1.6 → 0.7% | 4.5 → 1.6 |
| m5_mist | 67 → 64 | 70 | 9 → 12 | 21% → 17% | 0.8 → 0.4% | 2.5 → 1.3 |
| m7_lane | 72 → 70 | 39 | 33 → 31 | 8% → 8% | 1.4 → 1.4% | 4.4 → 3.6 |
| m9_bay | 55 → 52 | 19 | 37 → 33 | 16% → 15% | 9.3 → 1.8% | 17.1 → 7.4 |
| n4_to_jetty | 34 → 31 | 12 | 24 → 22 | 17% → 21% | 1.8 → 1.4% | 4.9 → 3.2 |
| n7_castle | 30 → 27 | 8 | 23 → 21 | 22% → 27% | 1.8 → 1.4% | 4.1 → 2.6 |

**Smooth**

| Place | hers, L* | behind | apart | outline lost | dash | rough |
| --- | --- | --- | --- | --- | --- | --- |
| g4_roofs | 74 → 72 | 53 | 22 → 20 | 9% → 7% | 0.9 → 1.7% | 4.4 → 4.9 |
| r3_roofs_high | 76 → 73 | 55 | 21 → 19 | 6% → 4% | 0.9 → 0.9% | 3.2 → 1.9 |
| r5_pale_wall | 76 → 74 | 40 | 37 → 35 | 10% → 10% | 1.6 → 0.4% | 3.8 → 2.3 |
| r6_cloud | 55 → 53 | 81 | 26 → 27 | 16% → 10% | 3.2 → 3.4% | 6.9 → 7.1 |
| v1_roofs_evening | 58 → 55 | 33 | 26 → 23 | 10% → 11% | 2.3 → 1.3% | 5.1 → 2.9 |
| v3_embankment_evening | 58 → 54 | 28 | 29 → 26 | 11% → 9% | 3.6 → 1.8% | 7.6 → 5.4 |
| k2_wing_close | 76 → 74 | 47 | 30 → 29 | 4% → 3% | 1.2 → 1.4% | 3.8 → 3.5 |
| n1_nest_to_college | 39 → 37 | 27 | 17 → 16 | 10% → 16% | 0.7 → 0.4% | 2.3 → 1.1 |
| n4_to_jetty | 34 → 31 | 13 | 23 → 21 | 18% → 19% | 2.1 → 1.4% | 5.8 → 2.9 |
| n6_down_river | 32 → 29 | 9 | 23 → 20 | 20% → 25% | 1.7 → 0.8% | 4.4 → 2.4 |
| n7_castle | 30 → 27 | 8 | 23 → 21 | 24% → 27% | 1.2 → 0.6% | 3.5 → 2.1 |

**Ultra**

| Place | hers, L* | behind | apart | outline lost | dash | rough |
| --- | --- | --- | --- | --- | --- | --- |
| g4_roofs | 78 → 75 | 50 | 29 → 26 | 5% → 8% | 0.7 → 0.9% | 2.7 → 1.4 |
| r3_roofs_high | 77 → 73 | 54 | 24 → 21 | 2% → 3% | 0.6 → 1% | 2.7 → 1.8 |
| v1_roofs_evening | 60 → 56 | 32 | 28 → 25 | 13% → 15% | 1.9 → 0.8% | 3.8 → 2.1 |
| v3_embankment_evening | 60 → 54 | 28 | 32 → 26 | 13% → 12% | 3.8 → 1.4% | 8.1 → 4.8 |
| k2_wing_close | 77 → 75 | 46 | 32 → 30 | 4% → 3% | 0.7 → 0.7% | 3.1 → 2.4 |
| n1_nest_to_college | 40 → 37 | 27 | 18 → 17 | 8% → 15% | 0.9 → 0.4% | 2.8 → 1.2 |
| n4_to_jetty | 34 → 31 | 13 | 24 → 21 | 14% → 17% | 2 → 1.5% | 5.6 → 2.8 |
| n6_down_river | 33 → 29 | 10 | 23 → 20 | 17% → 25% | 1.1 → 0.6% | 4 → 2.1 |

Through the beat and the bank (ten frames each, Balanced): evening, dash 2.1 → 1.7% and rough 5.7 → 4.3; File 6 by night, 2.1 → 0.8% and 5.8 → 2.7.

`dash` counts any light speck, so it cannot fall to nothing: on a wing seen edge on, one or two pixels deep, it counts the steps of the wing's
own outline (places 3, 6, 7, 8, and the far gull of File 6's end, where it did not improve).

## 4. Cost

Two builds turn about (`tools/proof/times.cjs`, the build I began from and this one; ms of a software renderer):

| | Smooth | Balanced |
| --- | --- | --- |
| the 23 frames (two readings each): the middle ratio | 1.004 (0.88 to 1.24) | 1.022 (0.70 to 1.11) |
| their sum, before → now | 25,627 → 26,542 | 37,221 → 37,033 |
| frames 14, 18 and x2, where she is largest (eight readings) | 1.015 (0.99 to 1.02) | 0.988 (0.96 to 1.00) |

No dearer than the readings' own spread; if anything is there it is 1 per cent of a Smooth frame with her large in it. The steps were not
timed apart: they are one shader. Ultra was not timed. The last shader line (the coverts' hind lip) came after these readings. To the title, three runs each: 21.8 s before, 21.8 s now (an earlier sitting read
21.1 and 23.2, with the town's untouched parts slower by as much). At the title: 1,359 made, 54 programs, 7,541,605 vertices (1,296 fewer), 347.6 MB.

## 5. Pictures (`docs/screenshots/plumage/`)

`first_*` as she was; `pairs_balanced`, `pairs_smooth`, `pairs_ultra` before and after, her own pixels enlarged; `strip_evening`, `strip_night` a
wingbeat and a bank, ten frames a twelfth of a second apart, before over after; `files_hud` Files 1, 3, 4, 5, 7, 9 and 6 with the interface on;
`ultra_whole` the hazy evening frame and the near frame looked at on Ultra (`v1_roofs_evening`, `k2_wing_close`).

## 6. Decisions (open; what I recommend is built)

- **D709, how grey her back is.** Built: L* 56, the middle of the species' range (about 50 to 68). The old grey (61) measures 2 to 3 further from a
  roof in the mean and reads as white in sun; a darker one (`#757e8f`, L* 53) shows its pattern a little more by day and loses 2 more. One number.
  The range is from memory of the grey-card scale ringers use, not from a source opened for this work.
- **D710, the lens.** Left alone. She is 90 to 140 pixels across at 960 wide and is found at once over the roofs; coming closer would cost sight of the
  ground ahead and the sense of height.
- **D711, the wingtip's white at a distance.** Built: nearly gone by a pixel and a half, as the eye has it. More white brings the dashes back.
- **D712, the other gulls.** The flock keeps the paler grey and its own pattern cut by triangles; it has the same dashes when near. Not done.
- **D713, D714:** not used.

## 7. Checks

Type check and lint: 0. Each alone, exit 0: `plumage` 12 (4 new), `gullView` 8, `closeup` 4, `camera` 27 (unedited), `propsView` 8, `figuresView` 10,
`faunaView` 4, `finish` 12, `skylight` 8, `nearlens1` 14, `nearlens2` 5, `nearlens3` 5, `nearlensflight` 2. CI run 53132131238 (the wings, the grey and the lamp) was green
in every job: `gate` 31 of 31 (programs 54 of 56, vertices 7.54 of 7.73 million), `budget` 51 of 51, `settings`, `launch` and the five accessibility suites
passed. `gate` and `budget` were not run by me before the first change; the figures at the title before it are from the load measure. The built
game was pictured on all three presets; the Ultra and Smooth sheets, the close pair and the interface's frames were taken one commit before the last
shader line, the rest of Balanced and the strips after it.

## 8. Next

The flock's wings by the same rule; her far figure at File 6's end (49 pixels across); the dark line where the long coverts meet the
secondaries, which is a pixel wide from behind.

No `// handoff:` marks, nothing under `src/gull/game/`, nothing solid (no bake), no new dependency, no cap raised. No command was refused.

## 9. For `CLAUDE.md`

- **The player's gull has her pattern by the pixels it has.** Her flight feathers are one colour to a side in the geometry (`PLAIN_BANDS`,
  `src/gull/view/gullRig.ts`); the white trailing edge, the black, the tips and the mirrors are `WING_PATTERN` in `src/gull/view/plumage.ts`, found by the
  feather's number (`FEATHER`), and every mark and every vane's own shade and camber fades before it is finer than a pixel (`MARK`, `FEATHER_PX`): cut by
  triangles they were white dashes down the wing at dusk. A new mark on her goes through `plEdge` and `plMark`. Her back is `PAL.mantleHers`, not the
  flock's `PAL.mantle`. `tools/plumage/see.cjs` takes her at play size and measures her against what is behind her, and with `NEW=1` puts the working tree's
  gull into a running build. `tests/gull/plumage.test.ts`.
