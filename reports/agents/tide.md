# Agent `tide`: the river as a surface

27 December 2026, branch `agent/tide`. Brief: `reports/agents/briefs/tide.md`. Drawing only: nothing solid, nothing moved, no scenery
geometry changed, the water's level and stream untouched. **No bake.** (E) marks an estimate.

## What was wrong

The water was painted in the display's colours: one teal, dimmed for the hour, with the sky mixed in by a rule of its own. So it was the
darkest and greenest thing at noon, the same teal under cloud and at sunset, and at a glance, where water is all sky, still teal. Its
ripples were thirteen straight waves (five on Smooth), which drew a lattice from the air; its quay lights were a made-up pattern.

## What was built

One shader, `src/render/water.ts`, on all three presets. It writes the scene's own light and is toned where everything else is, so there
is one exposure and one table of light (`skylight.ts`) and the inverse of the tone curve that Ultra needed is gone.

1. **Its own light.** The body is the share of the daylight that silty water gives back (`GIVES`: 5 per cent in the channel, 6 to 7 over the
   mud by the banks, 3 and bluer past the castles; E, from the usual measured figures). The mirror is Schlick's law averaged over the
   ripples' slopes (Cox and Munk's measured roughness by wind), and what it mirrors is the sky as it is drawn, clouds and all.
   `tests/gull/waterTone.test.ts` holds: the sky at a glance, its own colour looking down, lighter than the woods at noon, grey under a lid.
2. **The surface.** Gust patches drawn out along the wind and running down it; the game's own puffs; a lee behind hills and walls, from the
   mask and the bed; slick lanes along the stream; the ripples are one small tile of short-crested waves (`src/render/rippleTile.ts`)
   laid at two sizes, three with detailed water; the chop's fronts are bent, which ended the lattice. A V and a smooth tail behind
   every moored boat, buoy, pontoon and jetty pile. A long low swell past the castles. White horses come in drifts with the gusts.
3. **What it carries.** The mirror's image is drawn out in upright smears, five readings down it, and gone in a breeze; Smooth has the
   sky, the shore's skyline and the darkness under banks and hulls. The sun's path is Cox and Munk's glitter: long under a low sun, a
   patch under a high one, wide in a breeze. At night each lamp of the quays lays its own broken streak, from `lamplight.ts`'s own list.
   The moon by the same law.
4. **Where it meets things.** Shallow water lets what is drawn under it through (`through`: custom blending, still in the opaque list), a
   line of light and scum at walls and beaches, shade under them. The walls' and piles' wet band and weed were there and are met.
5. **Wakes.** Kelvin's pattern worked from each vessel's speed: the angle is always the same and the waves' length goes with the square of
   the speed; a churned core torn along the track, fading to a lane of flat water that outlasts it; paddles churn two lines; a chain
   ferry's chains break the water ahead of her; the track bends as she turned and is only as long as she has come. No triangle added.
   **File 9's feather** is drawn as a signal, brighter than whatever the water mirrors (`signal`).
6. **Rain's rings** are in the shader and were looked at by hand (`t13`), but no weather of the game has rain. File 5's mist lies on it as before.

Reduced motion keeps its rule: the gusts, slicks, swell and lapping go at 0.3 of the pace (`uDrift`). Nothing new flashes.

## Tried and taken out

- Foam as even streaks and flecks: white worms over the whole river from the nest. It comes in drifts now.
- The lamp nearest by bearing: hard upright edges between two lamps' streaks. Now the two that light a bearing most, each fading to its edge.
- The wake's lace from the fine noise: a net. It is torn along her track now.
- The feather as a plain wake: at dusk, from 62 m, it could not be seen at all. Hence `signal`.
- The ripples in the two spare bytes of the clouds' tile: agent `patina` needed them, so they have a tile of their own.
- Ripples at nearly their natural pace and steepness: handsome in a still, and by the measure below about three times the old
  river's change from frame to frame. That is the owner's "too shimmery" (O-94), and no still picture showed it.
- White crests on the small chop taken whole: hard bone-shaped blobs. They break into flecks now.
- The sky's picture from the card (the environment map) in the water: not needed, and a sampler is saved.

## What it costs

| | Before | After |
| --- | --- | --- |
| Draw calls, triangles | | the same on every preset: the `budget` suite's sixteen figures are identical, at c93dd4c |
| At the title (Smooth) | 1,326 made, 7,338,994 vertices, 53 programs | the same, to the last vertex |
| Texture units in the fragment | 4 Smooth, 6 Balanced and Ultra | 6 and 7 |
| Texture readings a pixel (E) | about 13, and some 50 calls of a sine hash | about 24 Smooth, 31 Balanced and Ultra, and one such call (rain) |
| Texture bytes | | +175 KB (the ripples, with their smaller copies), +23 KB (the lamps) |

By step, on every preset no draw call, triangle or program for any: light and mirror (1, 3) one texture unit and 23 KB; surface (2) one unit
and 175 KB, and one reading more on Balanced and Ultra; contact (4) blending, so the bed under the shallows is shaded too (E: a few per cent of a
frame at low water); wakes (5) two or three readings for each wake a pixel lies in; rain (6) nothing when dry. No figure from a real
graphics card: there is none here.

**Load to the title**, median of three: 20.8 s before, 20.1 s after my work, both on a quiet machine. After the merge of `patina`, 27.7 s on a
machine shared with others (every step of it slower, the data's download too), so that figure says nothing either way.

**Shimmer** (`tools/water`: mean change of brightness of the water in a thirtieth of a second, lower is stiller; the first eye). The
record is of 24 December; the last column is this river, the HUD hidden.

| | On record | Now | Contrast on record | Now |
| --- | --- | --- | --- | --- |
| Ordinary day, Balanced | 1.31 | 0.97 | 12.4 | 13.1 |
| Breeze, Balanced | 2.75 | 1.25 to 1.66 | 16.2 | 10.9 |
| Ordinary day, Smooth | 1.15 | 0.84 to 1.18 | 11.2 | 12.5 |

I also measured the old water in today's tree the same way, on Smooth only: 0.87 to 0.93 at the first eye, 0.12 at the Embankment's rail and 0.16
over the moorings, where the new is 0.84 to 1.18, 0.73 and 0.18. So on Smooth the new river is about as still as the old at two eyes and livelier at
the rail; it is also half as bright again, which this measure counts. The old water on Balanced was not measured again: only the record stands for
it. The measure was taken before the crests' flecks went in, which only take white away.

## How the next sitting takes part

- A thing under way that wants a wake: `GullScene.alsoUnderWay`, `kind` 0 screw, 1 paddles, 2 chain ferry, 3 File 9's feather.
- A new lamp given to `placeLamps` has its streak on the water with nothing more to do.
- What is drawn under shallow water shows: a slip or a wall's foot must be drawn to its end.
- `RUFFLE`, `GIVES` and `mirrorShare` are the knobs; hold a change to `tools/water` (shimmer) and `tools/tide/frames.json`.

## What is left, best first

1. The boats' contact (`src/render/afloat/skirt.ts`) still has its own noise and display colours; it sits well enough, but wants this light.
2. The moon's path was not seen in a picture: my frame of it (`t12`) looks where the moon is not. It has the sun's formula, untested by eye.
3. The low swell does not move the hulls or the cruiser: it is slopes only.
4. A gale on the river is grey and streaked but has hardly a white horse at the eye of `t14`; the open bay's were not looked at.
5. A rowing boat's rings: the game has no rowing boat under way.

## Decisions for the owner (open; built as recommended)

- **D457** The river's own colour is a grey-green, browner by the banks and bluer at sea, and follows the sky. Recommended: keep.
- **D458** File 9's feather is brighter than life, so that it is plain in any light. Recommended: keep; it is the file's signal.
- **D459** The gusts drawn on the river are partly the game's puffs and partly drawing: a patch is not a promise of wind. Recommended: keep.
- **D460** Quay lamps lay streaks by their true places, about as long as the old pattern and more of them. Recommended: keep.
- **D461** Rain's rings wait in the shader for a file with rain. Recommended: keep, unseen, at no cost when dry.

## Outside my files

No other agent's file was touched. `src/render/scene.ts` (SailSim's, not in the game): takes the water's light from `skylight.ts`, marked `// Gull Britannia:`.
`src/gull/view/skyDome.ts`: where the clouds have drifted to is readable. `tools/water/steps.cjs`: its header named a
setting that chooses no preset (`QUERY='?gfx='`); it is `GFX=`. `lamplight.ts`: `lampsNow`, the list of lamps.
`steamerView.ts` and `m9effects.ts`: the `kind` of wake. 

**One command was refused**: `rm $D/*`, to clear my own old sheets out of `docs/screenshots/tide/` before remaking them. The safety check said a
removal whose target is a shell variable can become `/*` when the variable is empty. I removed nothing: the new sheets have the same names and were
written over the old.

## Verified

Pictures in `docs/screenshots/tide/`, before on the left, after on the right: `balanced_cinema_1` to `3`, `balanced_own_1` to `3`, `smooth_1`,
`smooth_2`; `ultra_after` and `after_only` (rain, gale) have no before. My frames are in `tools/tide/frames.json`; run them with
`tools/cinema/frames.cjs`. **The before is the tree without `patina`**: the walls' and roofs' weathering beside the river is that agent's work.

- **Looked at on Ultra**: `02`, `04`, `15`, `16` (evening), `17` (cloud), `19` (night), `t02`, `t03`, `t04`, `t05` (calm, haze), `t07` (dusk), `t08` (night), `t09`
  (mist), `t10`, `t14` (gale). I took no before of my own on Ultra: `docs/screenshots/cinema/ultra_01-10.jpg` and `ultra_11-20.jpg` are of the same tree.
- Of the cinema's frames only those with water in them were retaken.
- One run of Balanced ended when its browser tab crashed at `15_river_noon`; Smooth and Ultra had drawn it, and Balanced drew it on the next run.
  I do not know why it crashed.
- Unit tests, each file alone on the last source, all exit 0: `waterTone` 7, `cascadeShine` 7, `mirrorShadows` 4, `finish` 9, `skylight` 8, `m9view` 6,
  `afloat` 11, `waterSkyline` 12, `farSea` 3, `trafficView` 1, `patina` 5. Type check, lint and build exit 0.
- CI on c93dd4c (the river before its calming and before `patina`): every job passed, `budget`, `gate`, `settings`, `launch` and `a11y` among them. The
  last commit's run is in my hand-back.

## For CLAUDE.md

> - **The river is in the scene's own light, from the one table, and its ripples are measured.** `src/render/water.ts` writes linear light
>   and is toned with everything else (no display colours, no exposure of its own): body by `GIVES`, mirror by `mirrorShare` over slopes from the wind
>   (`RUFFLE`), the sky by the same formula as `skyDome.ts` (a change to one is a change to both). What a pixel cannot show of the ripples goes into
>   the spread of what it mirrors: that is what keeps it from shimmering (O-94; `tools/water` measures it). It is blended with what is under it
>   by alpha, by custom blending in the opaque list: do not set `transparent`. What varies over tens of metres (waves' heights, gusts, the lee) is
>   worked at the vertices. Wakes take a `kind`, and File 9's feather is one of them (`signal`): it must stay plain at dusk from 60 m
>   (`tools/tide/frames.json`, `t07`). A lamp given to `placeLamps` lays its own streak (`lampCompass`). `tests/gull/waterTone.test.ts` holds the light.
