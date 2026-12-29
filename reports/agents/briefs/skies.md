# Brief: the picture, the clouds (agent skies)

Read `CLAUDE.md` in full ("The light is one table, and the air is in three.js's own shaders", "A matt surface takes
no mirror of the sky", "A shader that does not compile fails silently", "A number that is not a number is a black
speck on every preset and was a blank screen on Ultra", "Nothing may animate on the loading screen" and "Messages
run on the frame clock" bind every line you write), then `reports/agents/briefs/dec14.md` (the rules of the
machine, how to verify and hand back: all of it binds; its list of the owner's requests is history), then
`reports/agents/proof.md` (all of it: it is why you are here, and its section 7 is how a frame's cost is measured
from now on), `reports/agents/cinema.md` (all of it: the sitting that made this sky and the table of light it is
drawn from), `tide.md` (how the river mirrors the sky, and how its shimmer is measured), `trifles.md` (the clouds'
shadows) and `budget.md`, then `docs/perf/budget-after.md`, and the code: `src/gull/view/skyDome.ts` (all 163 lines:
it is yours), `skylight.ts`, `air.ts`, `cloudShade.ts`, `src/render/noiseTile.ts`, `src/render/water.ts` (`skyIn`,
`shareSky`, `uCloud`, `uCloudAt`), `src/gull/view/gullScene.ts` (where the sky is set, moved, and drawn a second
time as the light of the town with the sun's face off: `sky.disc`), `src/render/tiles.ts` (`DRAW_ORDER`),
`src/render/post.ts` (Ultra's bloom and its guard), and the tests `tests/gull/skylight.test.ts`,
`cloudShade.test.ts`, `waterSkyline.test.ts`, `drawOrder.test.ts`, `finish.test.ts`. The tools:
`tools/cinema/frames.cjs` (read its header), `tools/proof/times.cjs` (read its header), `tools/water/` (the
shimmer's measure). Then this brief.

- Branch: `agent/skies`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D585 to D590. Build what you recommend and record each as open.
- The owner's words, 26 December, standing over everything drawn since: "From here on out, I need you to Achieve
  the highest possible graphical fidelity within the capabilities of available free development technologies and
  practical target hardware. The graphical ambition should be comparable to a modern, premium independent game.
  Prioritise photorealistic and cinematic presentation. Do not default to cartoon graphics or generic low-poly
  scenery simply because they are easier to generate." And the oldest of all: "it is critical that this is
  identified as 1967 Dartmouth": this is the sky of the South Devon coast in the last week of June, sea air from
  the south-west: fair-weather cumulus that builds over the land by day and thins over the sea, high cirrus
  before a change, a low grey lid with rags under it when the gale is on, mist in the valley at seven in the
  morning (File 5), and no vapour trail but the garrison's own aircraft's, which is not yours.

## Why

The second review of the whole picture (agent `proof`, 28 December) ranked what still says "computer picture".
Its first item it mended itself; its second, the far woods, is in hand (agent `farwood`). **Its third is yours**,
in its own words: "Clouds. Every outdoor frame. Torn edges with blue holes overhead; streaks near the horizon,
where the layer is seen almost edge on and shrinks one way only." And from its notes on the frames: "clouds
hard-edged, streaked low down" (the title), "cloud smears" (Kingswear), "clouds, the best and worst thing in it"
(the river at noon), "the lid's rolls all alike" (the river under cloud), "The clouds have form now (`cinema`),
and their edges are torn paper with blue holes. As blots they drew the eye less", and: "The eye goes to the
clouds first in every frame with sky in it." A gull spends its life looking at the sky: in most frames of this
game a third to a half of the screen is yours.

What is there (read it; these are the code's own words and numbers): one box round the camera, one program, one
draw (`SkyDome`); fair-weather cumulus worked as six levels (`LEVELS`) of a layer seen from below, each a look-up
in one small picture of noise (`noiseTile`), a level being inside a cloud where the noise stands higher than the
level; the side turned from the sun shaded by one more look-up towards it; the layer brought down to the horizon by
`1 / (up + 0.055)`; a closed sky (`uCloud.y`, the lid) as the same noise in long rolls; the cover capped at 0.75;
colours from the light's one table (`cloudLit`, `cloudShade` in `skylight.ts`). Since the review the sky is drawn
last, only where nothing hides it (`DRAW_ORDER.sky`).

## What to build (in this order, a commit for each, looked at and timed each time)

1. **Look first, and say what gives a cloud away.** Take the standing frames `01`, `03`, `07`, `08`, `11`, `15`,
   `16`, `17`, `19`, `20`, `x1`, `x2` and six of your own that are mostly sky (straight up from the river; the
   horizon out to sea between the castles at noon and at a low evening sun, into it and with it; over the town's
   roofs from a perch; a gale's lid; File 6's night) on Balanced, Smooth and Ultra, before you change
   a line. Write down, with a crop of each, what says "computer" in each: the edge, the holes, the streaks low
   down, every cloud one size and one kind, flat white tops, no depth from near cloud to far, the lid's rolls,
   what the night's clouds are lit by. Rank them. This list is the first part of your report and the order of
   your work.
2. **The edge.** The review's remedy, which is a remedy to try and not an order: "a softer edge that is widest
   where the cloud is thin". A cumulus has a hard, bright, cauliflower edge on its sunlit top and a soft, ragged,
   evaporating edge at its sides and under its base, and no blue pinholes through its body. Whatever you do is
   done in the one program and the one small noise picture; if you want a second picture of noise, say what it
   costs at the start (see "What it may cost").
3. **Low down.** The review: "far clouds drawn as standing heaps on a flat base in the sky's own coordinates
   (bearing and height), not as a layer going away." From a gull's height the lowest ten degrees of sky are
   where the eye rests: there a cumulus is seen from the side, with a flat grey base, a lit flank and a heaped
   top, smaller and paler and lost in the haze as it goes away (the haze is `air.ts`'s and the table's: use its
   colours, add none), and there must be no streak, smear or band. Overhead the layer may stay a layer.
   Whatever you choose, **a cloud keeps its place as the gull flies and turns**: nothing swims, slides against
   the land or changes shape with the camera's pitch. Fly the gull the length of the river and round a full
   circle and take a frame every half second (`tools/proof/motion.cjs` is how the review did it).
4. **Kinds, sizes and depth.** Not every cloud the same size and kind: cumulus of several sizes with clear
   lanes between them, higher thin cloud above them at a different speed where the weather calls for it, a
   near cloud's base darker than a far one's. The cover, the lid and the mist come from the weather
   (`uCloud`: cover, lid, mist; `sceneWeather` in `src/gull/app/game.ts`): every state of them is still drawn,
   and the same weather gives about the same share of sky covered as now (say how you measured it), because the
   light on the town is worked from the same cover.
5. **The lid.** "The lid's rolls all alike": a gale's sky is ragged layers at more than one height moving at
   more than one speed, darker towards the weather, with a paler gap somewhere. The standing frame `17` is free
   flight's gale; find out which files are given which sky (`sky` in each file's own settings; `presetSky`,
   `src/sim/env/sky.ts`) and look at each kind once.
6. **Light.** A cloud is lit by the table and by nothing else: the sun's colour on its lit side by the sun's
   height, the sky's own blue in its shade, the land's and the sea's light under its base, a silver edge only
   when the sun is behind it, the low sun's colours at evening without turning the whole sky orange, and at
   night whatever the table gives the night (File 6: `19`, `x2`, `x3`; `cinema` gave the night a moon: read how). If `cloudLit` and `cloudShade` are too few numbers, add to the table
   what a cloud needs and say what; change no other number in it (`tests/gull/skylight.test.ts` holds it).
7. **Then, if there is time:** the sun's and the moon's faces behind thin cloud; the stars, if File 6's sky has
   room for them and the lamps' glow allows.

## What must stay in step with the clouds as drawn

- **Their shadows** (`cloudShade.ts`): the shade on the hills and the river is worked from the same noise at the
  same place (`CLOUD_PER_M`, `SkyDome.over`, `moveCloudShade`). A shadow lies under the cloud that casts it, as a
  player would check it: by looking up. If you change where overhead clouds are, their shadows change with them,
  in that file's one function, and `tests/gull/cloudShade.test.ts` is kept true. Smooth draws no shade now
  (`shadeCover`, decision D531): leave that so.
- **The river's mirror** (`skyIn` in `src/render/water.ts`): the water mirrors the sky by a cheaper copy of your
  rule, blurred by its roughness, read at `uCloudAt`. A cloud in the river is the cloud over it. That function's
  cloud lines are the one place under `src/render/water.ts` you may change, as a `// handoff:`; the rest of the
  water is not yours. **The owner's O-94 binds the river** ("too shimmery and almost mirror like" must not come
  back): measure the shimmer with `tools/water` before and after as the review did (its section 7, last
  paragraph) on Balanced, and say the figures.
- **The light of the town.** The sky is drawn a second time, with the sun's face off, as the light the town
  stands in (`scene.environment`): brighter or darker clouds change the shade on every wall. Pick three of the
  standing frames with little or no sky in them, say which, and show that they do not shift in brightness or
  colour by more than you can state (mean colour before and after, to a level in 255), on all three presets.
- **Ultra's bloom** takes what is brighter than its threshold: a cloud's lit edge must not glow like a lamp.
  Look at every pair on Ultra.
- **Reduced motion:** the clouds stand, and so do their shadows (it is so now: `gullScene.ts`). Nothing of yours
  moves under it. **The title and the loading screen:** nothing new animates while the game loads.
- **A number that is not a number** in a sky's pixel would be a black speck on every preset (`CLAUDE.md`): no
  division by a thing that can be nought, no root or power of a thing that can be negative, no `normalize` of a
  vector that can be nought. The lead will look.

## What it may cost

The review measured where a frame goes on a software renderer (its section 7): the sky is "nothing measurable"
on Smooth and 3 per cent of a frame on Balanced, since it is drawn last and only where nothing hides it; but a
frame that is mostly sky pays for every pixel of it, and yours are those frames. So:

- **Smooth pays nothing it can measure for you** at the review's twenty frames, and you say what it pays at your
  six frames that are mostly sky. Time your branch against the build you began from with
  `tools/proof/times.cjs`, turn about, four readings a frame, on Smooth and on Balanced, after each step. Over
  3 per cent on Smooth at the twenty frames, say what you give back, and give it back in the same sitting
  (decision D533 of the review is this rule). The review reckoned its own remedy at "two noise readings fewer
  overhead and two more low down": a reckoning, to be measured.
- **One program, one draw, no new pass, no render target.** The `gate` suite's title on Smooth stands at 53
  programs of 56. A second small texture of noise made in the page (no download) is allowed if you show what it
  buys; nothing is fetched.
- Balanced and Ultra may pay for what a player sees: say what, per step, with the figure.

## What you must not change

- **The table of light** beyond what a cloud needs (above), the haze (`air.ts`), the sun's height by the file's
  clock, the weather a file is given, the exposure. The picture's rule in `CLAUDE.md` ("The light is one table")
  is the law here: the sky, the haze, the shade and the water agree because they read the same numbers.
- **The order of drawing** (`DRAW_ORDER`, `src/render/tiles.ts`): the sky is drawn last of what is solid.
- **Other agents' ground:** `farwood` (the far woods: `src/render/trees.ts`, `src/render/green/`), `vitrine`
  (shop windows: `src/render/fabric/goods.ts`, `shops.ts`, the shop floor of `facade.ts`, `depth.ts`,
  `tradeFronts.ts`, `patina.ts`'s pane). The jets' and the seaplane's own smoke and trails are their views'.
- Nothing of yours is solid, and you bake nothing; the lead's trial bake after you must change no cell and no
  list.

## What to hand back

`reports/agents/skies.md`: the ranked list of step 1 with its crops; what you built for each step and what you
tried and took out; before-and-after pairs at the same eyes on Balanced, Smooth and Ultra at noon, at a low
evening sun (into it and with it), under the gale's lid, in File 5's mist and at night (in
`docs/screenshots/skies/`, JPEG, small); the strip of frames flying the river and turning a circle; the river's
shimmer before and after; the share of sky covered before and after at three covers; the town's mean colour in
the frames with no sky before and after; what a frame costs by `tools/proof/times.cjs` on Smooth and Balanced,
after each step and at the end, at the twenty frames and at your six, with how busy the machine was; the start's
time before and after; the `budget` and `gate` suites before and after, no cap raised without the figures and
the reason; a test of your own (`tests/gull/clouds.test.ts`: whatever of your rule can be held without a
graphics card: the cover a weather gives, that the shade's and the mirror's rules read the place the sky's does,
that every constant handed to the shader is a finite number); what is left, in the order a player would notice
it; your decisions D585 to D590 as open rows for the lead; every `// handoff:`; and at the foot a paragraph for
`CLAUDE.md`.

If time runs short: the fair-weather sky at noon and at a low evening sun, seen from a gull over the river, with
edges that are cloud and not torn paper and no streak along the horizon, standing still as the gull turns, on
all three presets, pictured, timed and pushed, is worth more than every step half done.
