# The river's surface (O-94, 24 December 2026)

The owner: "Please improve graphic fidelity of the river - at the moment it is a too shimmery and almost mirror like."

Left is before, right is after, from the same three eyes (low over mid-river looking north, the Dartmouth pontoon, the
moorings off Kingswear) at 960 × 540.

| | |
| --- | --- |
| An ordinary day (free flight, about 9 knots), Balanced | ![day](day-before-after.jpg) |
| A calm (3 knots), Balanced | ![calm](calm-before-after.jpg) |
| A breeze (14 knots), Balanced | ![breeze](breeze-before-after.jpg) |
| An ordinary day, Smooth | ![smooth](smooth-before-after.jpg) |

## What was wrong

The water had one kind of wave, the drawn ripples, and every one of them was a little mirror: each tilted a sharp
reflection of the sky and the far shore, so the surface was bands of light and dark that crawled at the ripples'
speed. Real wind does most of its work below what can be drawn: capillary ruffle a few centimetres long, which never
reads as waves and only makes the surface matt.

## What changed (`src/render/water.ts`, `RUFFLE`)

- The wind's ruffle is a mean square slope by wind speed (after Cox and Munk) and goes into the surface's roughness,
  not into more ripples. With it the mirror of the far shore fades out (most of it left in a calm, about half on an
  ordinary day, a fifth in a breeze, none in a gale) and the sky's reflection is a blurred patch of sky, not a line
  of it.
- The drawn ripples run at 0.65 of their natural pace and 0.7 of their steepness.
- The far shore's image is spread by the smooth water's roughness alone, so the hills do not smear into a bright band.
- The body colour is a little lighter and greyer (`uDeep`, `uShallow`), since the surface no longer borrows its
  brightness from a mirror of the sky.

## Measured

Shimmer is the mean change in brightness, pixel by pixel, between two frames a thirtieth of a second apart with the
game's clock stepped by hand, over the water of the first eye; contrast is the spread of brightness over the same water.
`tools/water/steps.cjs` writes the picture steps and `tools/water/shimmer.py` measures a folder of them.

| | Shimmer before | after | Contrast before | after |
| --- | --- | --- | --- | --- |
| Ordinary day, Balanced | 2.13 | 1.31 | 20.5 | 12.4 |
| Calm, Balanced | 1.38 | 0.76 | 33.5 | 26.6 |
| Breeze, Balanced | 3.34 | 2.75 | 17.5 | 16.2 |
| Ordinary day, Smooth | 1.49 | 1.15 | 11.9 | 11.2 |

## Ultra was another river

Ultra on the site as it was before any of this (left) and now (right), an ordinary day:

![Ultra before and after](ultra-before-after.jpg)

And the three side by side. Left: Balanced with the change above. Middle: Ultra with that change alone. Right: Ultra now.

![Balanced, Ultra with the ruffle alone, Ultra now](ultra-balanced-before-after.jpg)

The water's colours are chosen for the display, and it tones its sky and its mirror itself before it mixes them in.
Drawn straight to the screen (Smooth, Balanced) that is right. Ultra draws the scene into a picture first and tones the
whole picture afterwards (`src/render/post.ts`): there the curve was laid over the water a second time, and its sky and
its mirror went in as raw light. On Ultra alone the river was a bright, glossy blue: with the change above, shimmer 2.45
where Balanced had 1.31 and contrast 27.9 for 12.4; before it, 4.67 and 42.8. This was so before the change above, and
is the likeliest reading of "almost mirror like" for anyone who had chosen Ultra.

Now the water has the curve as its own (`toDisplay`, `fromDisplay`, `TONE_GLSL` in `src/render/water.ts`, from the
constants of `src/gull/view/finish.ts`) and, into a picture that is toned afterwards, writes its colour through the
curve's inverse, so the finishing pass gives back the colour meant. The screen's path is not touched.
`tests/gull/waterTone.test.ts` holds the round trip.

| Ordinary day | Shimmer | Contrast | Mean brightness |
| --- | --- | --- | --- |
| Balanced | 1.31 | 12.4 | 92 |
| Ultra before any of this | 4.67 | 42.8 | 126 |
| Ultra with the ruffle alone | 2.45 | 27.9 | 113 |
| Ultra now | 1.36 | 13.9 | 90 |

By evening (File 4) and by night (File 6) the two presets now give the same water to the digit: the mean colour of the
water's band in four views is the same on Balanced and on Ultra (for one, 40, 59, 57 on both).

## Not done, and not known

- Nobody has watched it move: the figures are from pairs of still frames on a software renderer.
- A calm is still glassy by design (a calm river is); if that is the mirror the owner meant, `RUFFLE.still` is the
  figure to raise.
- A gale was not re-photographed after the last tuning (it was matt before it).

**The river was worked again on 27 December 2026 (agent tide: `reports/agents/tide.md`): its surface is in the scene's own light now, and its
ripples come from a tile. The figures above are of the water before that; the new ones are in the report.**
