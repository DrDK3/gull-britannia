# The open ground near to (agent `groundwork`)

Branch `agent/groundwork`, from 8704c63 of `lead/b10`.

## 1. Before a line was changed

Pictures: `docs/screenshots/groundwork/before_day_balanced.jpg`, `before_even_wet_night_balanced.jpg` (the chase camera behind a gull on its feet, `tools/groundwork/frames.json`, by `tools/cinema/frames.cjs`).

What the ground costs (`tools/groundwork/ground.cjs`: the terrain drawn alone, no shadow map and no mirror drawn, 960 by 540, Smooth, ms over a frame with no ground in it, median of 6, nobody else on the machine). It is drawn alone because in whole frames (N=2, `tools/proof/times.cjs`) the same frame's readings differed by a fifth and more, and no part of the program could be told from another.

| Frame | terrain | roads | without the shore's block | without the towns' paving | without the tussocks' bump |
| --- | --- | --- | --- | --- | --- |
| 02 File 1's opening | 402 | 49 | 368 | 368 | 395 |
| 03 Embankment | 455 | 128 | 416 | 398 | 413 |
| 08 College | 289 | 29 | 244 | 272 | 285 |
| 13 people close | 447 | 171 | 407 | 388 | 430 |
| 16 river, evening | 606 | 56 | 532 | 525 | 581 |
| x3 Embankment, night | 433 | 108 | 388 | 359 | 408 |

So the shore's rock, mud, wrack, rills and stones are 8 to 15 per cent of the ground wherever one stands, and are worked out for every fragment of it, on a hill as on the mud.

What says "computer picture", in the order I would mend it:

1. The tar of the quays (g_emb, g_nground) is one even grain from the gull's feet to the railing: its patches are too few and too faint to be seen.
2. Every setted street is a grid of dark lines round flat bricks (g_cove): black joints, square corners.
3. The lawns (g_rag) are an even green sheet to a straight edge; Coronation Park's edge (g_park) is a band of brown mist four metres wide.
4. By night (x3, g_emb_m6, g_cove_m6) the ground is a void. What it lost is the moon: the pale sheen of 29 December was the old night's light glancing off a pale paved way across the tar. The way is the tar's own now (`proof`), and File 6's sky has been late dusk by the owner's choice since D662, with a moon of 0.05. So no sitting broke the wet ground; it has nothing left to shine by but the sky and the lamps.
5. The mud at low water.

## 2. What was done

| Step | State |
| --- | --- |
| 1 Look and measure | Done (above). |
| 2 Give back | Done. The shore's rock, mud, wrack, rills and stones are worked out only under `max(3.3 m, the tide + 1.1 m)` by tidal water, the rock's colour only where there is rock, the tussocks' noises only where they show, a puddle's small noises only where the broad hollow is low enough to matter (`DIP_LEAST`), a road's paint wear only where there is paint. |
| 3 Tar | Done. `openTar` (`src/render/ground67/tar.ts`): strips as they were laid with ravelled joints, patches, trenches, bitumen bands run down, cracks, stains, tracks polished where wheels turn, falls to the gullies. The same function draws the quays (the terrain's shader) and the ways across them (the roads'), so no way shows. The carriageways got more and darker patches, a bitumen band round each cut, and run-in cracks. |
| 4 Grass | Done but for one place. A lawn ends within a metre, ragged, trodden inside its edge (`LAWN_EDGE`), and gives way to tar; two tones of wear. **Left:** in Coronation Park (g_park) the grass still passes to brown earth over a soft band. That band is the change from the towns' earth to the park in the ground's own weights, not the lawn's edge, and moving it means the weights the paving also reads. |
| 5 Setts | Done. Stones of their own length, wavering joints, rounded corners, grit in the joints (`settShape`), on the streets and the quays alike. New Ground's gravel lost most of its net of cells; a little is left close to. |
| 6 Night | Done, and modest. The wet film is smoother (`WET.low` 0.42 to 0.30), so lamps and the sky show in it, on Smooth only as the lamps come up (by day there the whole blue sky would be in it: `lowDay`); the towns' paving takes 45 per cent more of the sky's light with the lamps lit (`NIGHT_BOUNCE`). The sky, the walls and the guards' dark (`Mission6.darkness`) are as they were. The ground between lamps is now dark with something in it; it is not the sheen of 29 December, which was moonlight the file no longer has. |
| 7 Mud | Done. Estuary silt instead of beach sand, and a film of water from hollow to hollow (`src/gull/view/mud.ts`). The ripples are still rather regular. |

Drawing only: no height, plan, mask or list is touched; nothing under `public/geo` is changed; no new program, texture or dependency (the noise is the tile the clouds' shade already holds in every lit material). No `// handoff:` marks: the vendored lines are marked `// Gull Britannia: (groundwork)`. Outside my named files I changed `src/gull/view/mud.ts` only, for step 7.

## 3. Cost

Builds turn about, 640 by 360, whole frames (`tools/proof/times.cjs`, N=4), others on the machine 0 to 2 per cent. Totals in ms:

| | the twenty frames, before | after | my fifteen street frames, before | after | median ratio of all 35 |
| --- | --- | --- | --- | --- | --- |
| Smooth | 16,104 | 15,975 | 10,714 | 10,672 | 0.992 |
| Balanced | 27,586 | 27,549 | 15,759 | 15,568 | 0.993 |

One reading of a frame wanders by up to 8 per cent at N=4, either way, so the differences in the totals are "no more than now" and not a gain to be claimed. Frames that read over 3 per cent dearer were timed again:

| Preset | Frame | N | before | after | ratio, turn by turn |
| --- | --- | --- | --- | --- | --- |
| Smooth | g_nground | 10 | 880 | 856 | 0.970 |
| Smooth | g_cove_wet | 10 | 676 | 664 | 0.995 |
| Smooth | g_cove_m6 | 10 | 592 | 593 | 0.996 |
| Smooth | 02_m1_opening | 10 | 909 | 900 | 0.994 |
| Smooth | 05_float_low_water | 10 | 932 | 912 | 0.990 |
| Smooth | 14_gull_close | 10 | 878 | 868 | 0.991 |
| Balanced | g_nground | 10 | 1304 | 1312 | 1.007 |
| Balanced | g_rag_wet | 10 | 1202 | 1192 | 0.990 |
| Balanced | g_cove_m6 | 10 | 596 | 588 | 0.979 |
| Balanced | g_quay_m6 | 10 | 852 | 890 | 1.039 |
| Balanced | 02_m1_opening | 10 | 2014 | 1983 | 0.988 |
| Balanced | 04_bayards_cove | 10 | 1550 | 1550 | 0.990 |
| Balanced | g_cove | 12 | 1020 | 1020 | 1.000 |
| Balanced | g_quay_m6 | 12 | 830 | 860 | 1.006 |
| Balanced | 11_cruiser | 12 | 799 | 868 | 1.028 |
| Balanced | 13_people_close | 12 | 1622 | 1418 | 0.892 |

Turn by turn none is over 1.04; the two that stay above 1 on Balanced are g_quay_m6 and the cruiser. The ground of g_quay_m6 drawn alone is not dearer (terrain 499 before, 490 after; roads 154 and 154), and the cruiser's frame is open water, so I take both for the spread of the readings; I have not proved it. On Balanced the frames' first reading at N=4 that were within 3 per cent were not read again.

The ground alone (`tools/groundwork/ground.cjs`, ms, totals): Smooth, ten frames, terrain 4,201 before and 4,101 after, roads 920 and 954 (an earlier build of the sitting, before the night and the mud). Balanced, five frames, terrain 2,623 and 2,575, roads 659 and 677.

By step, on Smooth (five frames, the terrain 2,241 in all): without the tar's history 2,182, so it costs about 12 ms a frame; without the lawns' edge 2,208, about 7 ms; the setts and the carriageways are the roads' 34 ms over ten frames. The night and the mud were not timed by themselves. **No figures by step for Balanced or Ultra:** the tool's cuts did not reach Balanced's ground material (cutting all the paving changed nothing, and a cut that does not compile did not fail), so those readings say nothing and are not given. Ultra was looked at and not timed.

Load to the title (`tools/measure-load.cjs`, median of 3, this machine): 22.8 s before (22.2, 22.8, 22.9) and 23.6 s after (27.3, 23.6, 22.9); the first run of the "after" was the first load of all six, and the third is the same as before, so I read no difference, but the median is 0.8 s the worse. Vertices, things made, textures and programs at the title are the same to the last one (54 programs of 56).

## 4. Seen

Pictures in `docs/screenshots/groundwork/`: pairs on Balanced (`after_day_balanced.jpg`, `after_even_wet_night_balanced.jpg`), on Smooth (`after_smooth.jpg`), Ultra (`after_ultra.jpg`: twelve frames, among them the near ground and the hazy evening, x1), and the chase camera with the interface on (`chase_interface.jpg`: splats, a chip and its pin on the patched tar, the drop's ring over the lawn). All read as before. No shader error in any run.

In motion: the camera moved 6 cm at a time over each ground at a gull's height, and the part of each picture its two neighbours do not foretell was taken (of 255 levels, mean, before and after): tar 3.03 and 3.41, setts 7.79 and 6.62, grass 2.64 and 2.89. So the setts are calmer, and tar and grass move by less than half a level more, which is their new marks going by; I saw no sparkle. The proof's own Embankment flight was looked at too, but it is out over the river within seconds and shows little of the ground.

## 5. For the owner to decide (built as recommended, all open)

- **D705. How patched the tar is for 1967.** Two cells in five of about 6 by 5 m have a patch, half the trench lines are there. Recommended as built; `PATCH.share` and `TRENCH.share` are the two figures.
- **D706. How worn the parks are.** Trodden at the edges and the corners, mown in the middle. Recommended as built.
- **D707. Whether Smooth takes all of it.** It does, all but the smoother wet film by day. Recommended: yes, since it costs no more than before.
- **D708. How light File 6's ground is.** The paving alone takes 45 per cent more of the sky. More would begin to lighten the file, which the owner has settled. Recommended: leave it.
- **D709, D710.** Not used.

## 6. What I would do next

Coronation Park's band of earth; the mud's ripples broken up; a cut tool that reaches Balanced's material; and, if the owner wants the old sheen in File 6, more moon or more lamps, not more ground.

## 7. Checks

- `npm run typecheck:src`, ESLint on `src`, `tests/ground`, `tests/green`, `tools/groundwork`, and the build: clean.
- `npx vitest run tests/ground tests/green`: 13 files, 115 tests passed, `tests/ground/groundwork.test.ts` (new) among them. The full `npm test` was left to CI.
- Here, before and after: `budget` 51 of 51 and 51 of 51 (no cap changed), `gate` 31 of 31 and 31 of 31. Before only, on the base's build: `settings` 28 of 28, `launch` 34 of 34; after, they are CI's. `a11y` was not run on the base: `main`'s run at 8b78763, which is not the commit I began from, was green.
- CI on 9e7ecc1: one suite failed, `touch2`: "m2 is finished with two thumbs, at 667×375 (still flying, 500 s of the file's clock)". Nothing here touches the game. The same build passed it on this machine, 23 of 23, with File 2 done in 147 s of its clock; `main` took 366 s on CI. The emulated player's run is that different from one to the next, and its cap is 500 s. So I take it for chance, and a cap worth a look by whoever holds the suite; the run on this report's own commit is the second reading (in my message to the lead).
- No command was refused. The machine restarted once in the sitting; nothing was lost.

## 8. For `CLAUDE.md`

- **Open tar is one function in two shaders, and a lawn's edge is a rule in the shader alone.** `openTar` (`src/render/ground67/tar.ts`) draws the strips, patches, trenches, cracks and polished tracks of every quay and square, in the terrain's shader (`ground67/paint.ts`) and for a footpath across the tar in the roads' (`src/render/roads.ts`): change it there and nowhere else, or the ways show again. It takes the place alone, no derivative (it is called in branches) and its noise from `uTile`, the tile the clouds' shade already holds in every lit material (`gTile`, `TILE_HEAD`), so it costs no texture unit. A lawn is drawn to end within a metre of where its 4 m mask does (`LAWN_EDGE`, `src/render/green/lawns.ts`); the plans read the mask, which knows nothing of it. The shore's block of the terrain's shader runs only under `max(3.3, vTide + 1.1)`: something new on the shore above that needs the figure raised. At night the paving of the towns takes more of the sky (`NIGHT_BOUNCE`, `ground67/detail.ts`) and its wet film is smoother than by day on Smooth (`WET.lowDay`). All drawing only: no bake. `tests/ground/groundwork.test.ts`. What the ground costs is read by `tools/groundwork/ground.cjs`, which draws it alone: in whole frames the same frame's readings differ by up to 8 per cent.
