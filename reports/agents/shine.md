# Agent `shine`: glass, chrome and wet things on Balanced and Ultra (D224)

Branch `agent/shine`, from `lead/jets2`, with `origin/main` merged. Brief: `reports/agents/briefs/shine.md`. All four items are
built. Drawing only: nothing in `src/gull/game/` is touched, no geometry moved, no bake is wanted.

## What changed

| Change | Where | What a player sees |
| --- | --- | --- |
| The cascades' lighting chunk has three.js's own lines for `material.dfg` and `material.multiScatteringCompensation` again, read out of three.js's chunk when the module loads, not copied out by hand | `shineLines`, `withShine`, `src/render/sunlight.ts` | Chrome bumpers, wheel trims, windscreens, the pools on File 3's mud and the sun on slate shine on Balanced and Ultra |
| The jets' own workaround is gone | `src/gull/view/jetsView.ts` | The jets shine by the game's rule |
| Under the cascades, what is mirrored from below the horizon is the ground's, not the sky's | `GROUND_MIRROR`, `src/gull/view/finish.ts` | Black hulls stay black |
| Under the cascades, paint takes half the sky's brightness in its mirror and 35 per cent of its colour; metal and clear glass take it all | `PAINT_MIRROR`, the same file | Red cars and telephone boxes stay red, black cars black |
| With no shadow cast (sun at 0.3 and under) one light is the sun, not three | `SunLight.set`, `src/render/sunlight.ts` | The end of File 6's sunset on those presets is a touch darker, as on Smooth |

**Two rules beyond the brief's mend, and why.** With the mend alone Balanced matched Smooth, and Smooth is wrong here: black
hulls came out slate blue, telephone boxes and red cars pink, maroon cars purple, varnished hatches mauve
(`steps-car_quay.jpg`, `steps-moored1.jpg`: before, the mend alone, as built). The sky's light map is horizon-white all the
way down below the horizon, so a hull's side mirrored a white sky where there is water; and by my estimate the mirrored sky is
some three times too bright against sunlit paint. So **Balanced and Ultra are not now the same as Smooth**: they have its
glints and not its wash. Both rules are compiled only under the cascades, because the brief says Smooth's picture must not
change (D227). No material's roughness was changed.

**The three suns** were an old fault found on the way. The cascades' chunk takes one cascade's light at each depth only while they
cast; without shadows it adds every light up. Read from the shader and seen in the lights (0.27 on three lights before, on one
after); in the pictures it is small (File 6 with the sun at 1 degree: mean brightness 79.5 before, 79.1 after).

## What shone before, and what does now

Display brightness, 0 to 255, in one box of a picture at 960×540 (`tools/shine/glints.py`):

| Box | | Balanced before | The mend alone | As built | Smooth |
| --- | --- | --- | --- | --- | --- |
| A red car's rear bumper (`car_tail`) | mean | 78 | 114 | 99 | 116 |
| | brightest 1 per cent | 121 | 233 | 221 | 232 |
| Its rear window | mean | 53 | 73 | 71 | 73 |
| | brightest 1 per cent | 61 | 122 | 115 | 120 |
| A crabber's blue transom (`patrol`) | mean | 87 | 103 | 90 | 103 |

- **Never had the fault:** the houses' and shops' windows, whose glass and sky are painted in the wall's own shader, and the
  water, which reads the sky for itself. Their pictures do not change.
- **Had it:** everything else in a standard material. Most of the fleet is satin paint, so it changes little; vehicles and wet
  mud change most.
- The physical materials' clear coat read its own table and shone already.

## The whole town

54 views on Balanced, before and after (`before | after | Smooth` in `docs/screenshots/shine/`; Smooth's third is left out where
its camera differed). Share of pixels more than 24 of 255 apart: under 1 per cent in 38 of them; the most are File 5's opening
(12.9: the low sun on wet-black slates, as Smooth has it), the cars near to (2 to 11), a moored yacht (9.9, nearly all of it the water's
own movement between runs) and File 3's mud (4.9).

- **No highlight clips.** Pixels with all three channels at 250 or more are 0.00 per cent of every picture, before and after, and the brightest 1 per
  cent moves by 6 of 255 at most, in File 5's opening. The grade is not touched and D226 is not needed.
- **Night does not glitter.** In File 6 at dusk, sunset and dark the brightest 1 per cent moves by 1.4 of 255 at most.
- People, the gull, slate by day, render and stone show no gloss.
- **Ultra** (six views, four of them paired with a "before") does as Balanced does.
- **Smooth** before and after: `car_quay` and `patrol` identical to the last bit; `s05_town_roofs_oblique` 4 pixels of 518,400 differ.
- **The jets**: a MiG-21's belly is darker than it was with its own workaround, since it mirrors the ground, so it stands out better
  against a bright sky (`jet-below.jpg`). The other two types were not photographed.

## The frame's time

`cars_row` and `s02_boat_float`, Balanced, 960×540, software renderer, nine frames a take, two takes each, other work on the machine:

| | Before: least, median (ms) | After: least, median (ms) |
| --- | --- | --- |
| `cars_row` | 1732, 1912; 1654, 2009 | 2059, 2337; 1741, 1978 |
| `s02_boat_float` | 1794, 2297; 1593, 2344 | 2095, 2464; 1994, 2150 |

The least of each take is 5 to 25 per cent more after; the medians overlap. The takes differ among themselves by as much, so
this says "perhaps a little dearer on a software renderer", not how much. It has not been measured on a graphics card. The
machines that draw in software are given Smooth, which runs none of it. No draw or triangle was added.

## How it was verified

On the branch with `origin/main` merged in, judged by exit code:

- `npm run typecheck`, `npm run lint`, `npm run build`: exit 0, all three.
- `npx vitest run` on `cascadeShine`, `finish`, `jetsSkin`, `jetsLights` and `helicopters`: 5 files, 44 tests, exit 0. The whole of
  `npm test` was not run here; CI ran it.
- CI run 51497632053 on `d262f24`: success. Its `budget` suite: 35 of 35, no cap raised.
- The before, after and Smooth pictures are from builds made before the merge. `car_quay`, `moored3` and `m3_mud` were taken again
  on the merged build: 0.01, 8.4 and 0.14 per cent of pixels more than 24 apart from the earlier "after" (the yacht's is the water,
  whose ripples differ from run to run).
- No console error and no shader warning in any picture run on any of the three presets.

## Interfaces

- `src/render/sunlight.ts`: `shineLines(chunk)`, `withShine(cascades, lines)`. If a new three.js moves the lines the page throws at
  load, and `tests/gull/cascadeShine.test.ts` fails first.
- `src/gull/view/finish.ts`: `GROUND_MIRROR`, `skyAbove`, `PAINT_MIRROR`.
- `tools/shine/shots.cjs` (its header says how), `glints.py`, `quiet.sh`.
- `CLAUDE.md`: a new paragraph on the shine, and the jets' one put right.

No `// handoff:` was left.

## Left

- **Nobody has seen any of it in motion**: stills only. Glints that crawl or sparkle as the gull flies would not show here.
- Not looked at near to: lorries, the through train, the Mi-6, the Su-7 and MiG-17, lamp glass, the insides of the carriages and
  of S-197, and any foreshore but the Boat Float's.
- A car in a narrow street mirrors open sky over its roof where there are houses: nothing in the town is in the mirror, only sky
  and a plain ground.

## For the owner (all open; what I recommend is what is built, but for D227)

1. **D226, the grade:** not needed; nothing clips.
2. **D227: shall Smooth take the same two rules?** Today its red cars and telephone boxes are pinkish and its black hulls blue-grey.
   Recommended: yes. It is taking `USE_CSM` out of one line in `finish.ts`, with a look at Smooth's pictures. **Not built**, because the
   brief holds Smooth's picture as it is.
3. **D228: may Balanced differ from Smooth here meanwhile?** The brief's target was "as Smooth does". Recommended: yes, as built.
4. **D229: may chrome and the pools on the mud be as bright as this?** They now carry the whole sky, and are what a stranger will notice.
   Recommended: yes.
