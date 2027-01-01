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

TABLE

`dash` counts any light speck, so it cannot fall to nothing: on a wing seen edge on, one or two pixels deep, it counts the steps of the wing's
own outline (places 3, 6, 7, 8, and the far gull of File 6's end, where it did not improve).

## 4. Cost

COST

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

CHECKS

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
