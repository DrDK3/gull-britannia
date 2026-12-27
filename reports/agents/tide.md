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
   mask and the bed; slick lanes along the stream; the ripples are one tile of short-crested waves (in the two bytes the clouds' tile left
   empty) laid at two sizes, three with detailed water; the chop's fronts are bent, which ended the lattice. A V and a smooth tail behind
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
- The sky's picture from the card (the environment map) in the water: not needed, and a sampler is saved.

## What it costs

@@COST@@

## How the next sitting takes part

- A thing under way that wants a wake: `GullScene.alsoUnderWay`, `kind` 0 screw, 1 paddles, 2 chain ferry, 3 File 9's feather.
- A new lamp given to `placeLamps` has its streak on the water with nothing more to do.
- What is drawn under shallow water shows: a slip or a wall's foot must be drawn to its end.
- `RUFFLE`, `GIVES` and `mirrorShare` are the knobs; hold a change to `tools/water` (shimmer) and `tools/tide/frames.json`.

## What is left, best first

1. The boats' contact (`src/render/afloat/skirt.ts`) still has its own noise and display colours; it sits well enough, but wants this light.
2. The moon's path was not seen in a picture: my frame of it (`t12`) looks where the moon is not.
3. The low swell does not move the hulls or the cruiser: it is slopes only.
4. A rowing boat's rings: the game has no rowing boat under way.

## Decisions for the owner (open; built as recommended)

- **D457** The river's own colour is a grey-green, browner by the banks and bluer at sea, and follows the sky. Recommended: keep.
- **D458** File 9's feather is brighter than life, so that it is plain in any light. Recommended: keep; it is the file's signal.
- **D459** The gusts drawn on the river are partly the game's puffs and partly drawing: a patch is not a promise of wind. Recommended: keep.
- **D460** Quay lamps lay streaks by their true places, about as long as the old pattern and more of them. Recommended: keep.
- **D461** Rain's rings wait in the shader for a file with rain. Recommended: keep, unseen, at no cost when dry.

## Outside my files

No other agent's file was touched. `src/render/scene.ts` (SailSim's, not in the game): takes the water's light from `skylight.ts`, marked `// Gull Britannia:`.
`src/gull/view/skyDome.ts`: the ripples in the clouds' tile, which is now readable. `lamplight.ts`: `lampsNow`, the list of lamps.
`steamerView.ts` and `m9effects.ts`: the `kind` of wake. No command was refused.

@@VERIFY@@

## For CLAUDE.md

> - **The river is in the scene's own light, from the one table, and its ripples are in the clouds' tile.** `src/render/water.ts` writes linear light
>   and is toned with everything else (no display colours, no exposure of its own): body by `GIVES`, mirror by `mirrorShare` over slopes from the wind
>   (`RUFFLE`), the sky by the same formula as `skyDome.ts` (a change to one is a change to both). What a pixel cannot show of the ripples goes into
>   the spread of what it mirrors: that is what keeps it from shimmering (O-94; `tools/water` measures it). It is blended with what is under it
>   by alpha, by custom blending in the opaque list: do not set `transparent`. What varies over tens of metres (waves' heights, gusts, the lee) is
>   worked at the vertices. Wakes take a `kind`, and File 9's feather is one of them (`signal`): it must stay plain at dusk from 60 m
>   (`tools/tide/frames.json`, `t07`). A lamp given to `placeLamps` lays its own streak (`lampCompass`). `tests/gull/waterTone.test.ts` holds the light.
