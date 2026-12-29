# Brief: the picture, a town of painted houses and the ground at its feet (agent limewash)

Read `CLAUDE.md` in full ("A matt surface takes no mirror of the sky", "A shop is a shop by rule, and its window is
drawn in the wall's shader", "A listed house is one line in a table", "A house at the tide stands on a river wall",
"A flower bed lies on grass", "A shader that does not compile fails silently", "A town-wide mesh is drawn in tiles"
and "Nothing may animate on the loading screen" bind every line you write), then `reports/agents/briefs/dec14.md`
(the rules of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is
history), then `reports/agents/proof.md` (all of it: it is why you are here, and its section 7 is how a frame's
cost is measured), `reports/agents/patina.md` (all of it: the sitting whose walls you follow), `paving.md`,
`swatch.md`, `tide.md` (the shore's part), `cinema.md` (parts 1, 4 and 5) and `farwood.md` (how a sitting of this
kind was costed and checked), then `docs/1967/fabric.md` (its section "What the sources say about colour" and its
conclusion for the palette: they bind you), and the code: `src/render/fabric/facade.ts` (`WALLS`, `paletteOf`,
`townFacade`, `facadeFor`, and in the wall's shader `age`, `coat`, `gone`, `flake` and every stain that `age`
scales), `src/render/patina.ts` (`stoneAge`, `patOpen`, `patSea`), `src/render/fabric/listed.ts` (a listed house's
own paints), `src/render/green/ground.ts` (the lawn, the plots, the shore: `lawn`, `lawnCol`, `mud`, `wetBand`,
`shoreK`), `src/render/ground67/detail.ts`, `paint.ts`, `areas.ts` and `shelves.ts`, `src/render/green/placeGreen.ts`
(Royal Avenue Gardens' plan), `src/render/quays.ts`, `src/gull/view/skylight.ts` and `finish.ts`, and the tests
`tests/fabric/facadeAudit.test.ts`, `tests/gull/finish.test.ts`, `tests/green/placeGreen.test.ts`. The tools:
`tools/cinema/frames.cjs` (read its header), `tools/proof/times.cjs` (read its header), `tools/proof/frames.json`,
`tools/patina/frames.json`. Then this brief.

- Branch: `agent/limewash`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D613 to D618. Build what you recommend and record each as open.
- The owner's words, 26 December, standing over everything drawn since: "From here on out, I need you to Achieve
  the highest possible graphical fidelity within the capabilities of available free development technologies and
  practical target hardware. The graphical ambition should be comparable to a modern, premium independent game.
  Prioritise photorealistic and cinematic presentation. Do not default to cartoon graphics or generic low-poly
  scenery simply because they are easier to generate." And the oldest of all: "it is critical that this is
  identified as 1967 Dartmouth".

## Why

The second review of the whole picture (agent `proof`, 28 December) ranked what still says "computer picture".
Its items 1 to 6 are mended or in hand (paths, the far woods, the clouds, the roofs a file opens on, shop
windows, aerials). **Items 7, 8, 11 and 12 are yours**, in its own words:

- 7: "One grey-cream town. 04, 07, 15, `h2`. New, from `patina`." And in its section 2: "The walls' dirt
  (`patina`) lies on every front to much the same degree, so from the river (04, 07, 15, `h2`) a town of painted
  houses is one grey-cream. Before, it was too clean; now few houses are plainly white, pink or blue."
- 8: "The park's greens (13): polygons of one dull green with ruled edges."
- 11: "The mud (n05): dry gravel." And of the frame: "Stone, weed and lichen good. The mud reads as a gravel yard:
  no wet, no shine, no line of wrack."
- 12: "A door's step, plinth and damp (n02), the platform's slabs (n08), moss that ignores the stones (n07)." Of
  the frames: "The step is a plain grey box; the damp is a flat dark shape with a flame-like edge; the black
  plinth is stepped"; "Slabs about two metres wide with thick black joints and no wear"; "Moss is soft green
  clouds that ignore the stones; the drain hangs clear of the wall".

A gull lives over the river and the town is what it looks at from there. Dartmouth from the water is the game's
postcard, and the review says the postcard is one tone.

## What the lead has checked, and what binds the colour

- A front's coat has an age by the house's number, spread evenly: `float age = 0.3 + fract(seed * 0.387 + 0.21);`
  ("0.3 last spring … 1.3 before the war"), and its colour moves `1.0 + 0.15 * coat` about the palette's own with
  a shade warmer or cooler (`src/render/fabric/facade.ts`, the wall's shader). Every stain is scaled by `age`.
  So no front is ever quite new, and the far view averages them all to one tone. That is a reading of the code,
  not a measurement: measure it first (step 1).
- **The research is against today's pastels** (`docs/1967/fabric.md`): "mostly off-white, cream, stone and pale
  grey render", with "a minority (about one front in six, E) in a pale colour wash", and that white paint stayed
  white for a season or two. The review's remedy ("spread its dirt wider by the house's number, so that one front
  in three is fresh paint, and raise the strength of the few pinks, blues and greens") is a remedy to try, and
  its second half is to be tried only inside what the research allows: the town of 1967 is cream, stone and
  white with a few pale washes, and what is missing is the difference between a front limewashed this spring and
  one not touched since before the war, not a street of ice-cream colours. If you conclude the shares themselves
  are wrong, that is a decision for the owner (one of yours), built only as far as the research goes.
- A lawn is already two greens by a mowing term (`lawnCol`, `mow`, `src/render/green/ground.ts`); the review's
  frame 13 (an eye 1.6 m over the Gardens' ground) shows none of it. Find out why before you add anything.
- The shore reads one of the made layers (`DETAIL.shingle`, `DETAIL.earth`) where `shoreK = max(mud, wetBand)`
  says it is shore; O-110 (a blue wet mud on Smooth, mended 26 December) is the fault that must not come back.

## What to build (in this order, a commit for each, looked at and timed each time)

1. **Look first, measure, and rank.** Before you change a line: the review's frames `04`, `07`, `13`, `15` and
   its near frames `n02`, `n05`, `n07`, `n08` (`tools/proof/frames.json`), and six of your own from where a
   player is: Dartmouth's front from a gull at 30 m over mid-river at noon and at a low evening sun; Kingswear
   from Dartmouth's Embankment; Bayard's Cove from the water; the Boat Float's mud at low water from the
   Embankment's rail (File 3's ground); Royal Avenue Gardens from 25 m up. On Balanced, Smooth and Ultra. For the
   town: read the pictures' pixels on the house fronts and give the spread of lightness and of hue across fronts
   as numbers (how many fronts in a hundred are within a tenth of the mean; how far the palest and the darkest
   stand from it), so that "one tone" is a figure you can move and the lead can check. Rank what you find, with
   a crop of each. This list is the first part of your report and the order of your work.
2. **A town of houses painted in different years.** From the river a row is: a front or two done this spring
   (clean, a little chalky, its joinery fresh), most of them some years on, one or two long neglected, and the
   stone and slate-hung fronts between them darker than any paint. Make the far view say so: the age's spread
   wider and not even (most middling, a few new, a few old), a new coat plainly cleaner from 300 m and not only at
   2 m, the pale washes the research allows holding their colour at distance under the day's haze. A terrace's
   houses differ house by house (`CLAUDE.md`: a long outline on a hill is drawn as several houses). The same
   house reads the same near and far. Night, mist and the wet town (`wetOf`) are looked at after it.
3. **The park's greens.** Lawns that are mown grass from a gull's height: stripes that follow the mower and not
   the map's north, a worn corner where people cut across, a paler ring round a tree or a seat, an edge to a bed
   and to a path that is a cut edge and not a ruled line. Royal Avenue Gardens, Coronation Park and the College's
   front first. Nothing is planted, moved or made solid: paint in the ground's shader only.
4. **The mud and the tide's line.** Mud that is wet: darker and smoother where the water has just left it, a
   sheen that takes the sky's light at a glancing angle by its height above the water (the tide moves: read the
   water's level, never a fixed height), drying paler up the bank, a line of wrack at the last high water, the
   Boat Float's floor and the creeks first. The review's small item "confetti at the tide line (09)" is this
   line seen from afar: find what it is before you paint over it. The river itself is not yours (O-94).
5. **A door's foot, the platform, the churchyard wall.** Damp that fades upward with a soft edge; a plinth that
   runs level; a step that reads as worn stone (colour, a lighter tread, a dark joint to the wall: its shape is
   solid and stays); Kingswear's platform in slabs of about 0.9 m with fine joints and wear along the edge and at
   the doors; moss in the joints and on the stones' tops, by the stones. The drain that hangs clear of the wall in
   `n07`: say what it is and mend it if it is drawing only.
6. **Then, if there is time, in this order:** the review's item 14 ("No shade under the canopy at Kingswear on
   Balanced and Smooth (n08): Ultra has it. Not looked into."): find the cause first and say it, and mend it only
   if it costs Smooth nothing it can measure; "black ground between lamps (19)" at night.

## What it may cost

- **Smooth pays nothing it can measure for you.** Time your branch against the build you began from with
  `tools/proof/times.cjs`, turn about, four readings a frame, on Smooth and on Balanced, at the review's twenty
  frames and at your own six, after each step that touches a shader. Over 3 per cent on Smooth, say what you
  give back, and give it back in the same sitting (the review's decision D533 is this rule).
- No new texture and no new program without the count before and after: the `gate` suite's title on Smooth
  stands at 53 programs of 56, and a wall already reads 6 of 16 texture units on Smooth and 9 on the others
  (`patina`'s table). The noise tile (`src/render/noiseTile.ts`) and the made ground layers are there to be read.
- Balanced and Ultra may pay for what a player sees: say what, per step, with the figure.

## What you must not change

- **Nothing solid.** No height, step, wall, bed or kerb moves; you bake nothing; the lead's trial bake after you
  must change no cell and no list.
- **A shop's front, its board, its lettering and its window** (O-97, O-126: `vitrine`'s work, live): no stain
  goes on them, and the shop floor of the wall's shader is read, not changed.
- **Panes** (`paneLight`, `paneFresnel`) and anything that reads the clouds: agent `skies` is in them now.
- **Flat roofs, the station's flat and the ground camera**: agent `leads` is in them now (`src/render/fabric/
  roofs.ts`'s flats, `src/render/station.ts`, `src/gull/view/chaseCam.ts`).
- **A listed house's recorded walling and paint** (`src/render/fabric/listed.ts`): its colour is its line's; its
  age is yours.
- **Which house is a shop, how many storeys it has, where its windows are:** `tests/fabric/facadeAudit.test.ts`
  holds the town and must read as it did, figure for figure.
- **The river** (O-94: "too shimmery and almost mirror like" must not come back): a wet shore is not a mirror.
  Measure the shimmer with `tools/water` before and after, as `farwood` did.
- **Reduced motion:** nothing of yours moves under it.
- **A number that is not a number** is a black speck on every preset (`CLAUDE.md`): no division or root in a
  shader without its guard.

## What to hand back

`reports/agents/limewash.md`: the ranked list of step 1 with its crops and its figures; what you built for each
step and what you tried and took out; before-and-after pairs at the same eyes on Balanced, Smooth and Ultra at
noon, at a low evening sun, under cloud, in File 5's mist, wet and at night (in `docs/screenshots/limewash/`,
JPEG, small); the spread of the fronts' lightness and hue before and after, by the same measure; the water's
shimmer before and after; what a frame costs by `tools/proof/times.cjs` on Smooth and Balanced after each step
and at the end, with how busy the machine was; programs, textures and vertices at the title before and after;
the start's time before and after; the `budget` and `gate` suites before and after, no cap raised without the
figures and the reason; a test of your own (`tests/fabric/limewash.test.ts`: the ages' spread over the real
town's houses is what you say it is; a listed house keeps its line's colour; no shop's front takes a stain; the
palette's shares are within what `docs/1967/fabric.md` allows); what is left, in the order a player would notice
it; your decisions D613 to D618 as open rows for the lead; every `// handoff:`; and at the foot a paragraph for
`CLAUDE.md`.

If time runs short: Dartmouth's front from mid-river at noon and at evening, a town of houses painted in
different years on all three presets, with the figures, pictured, timed and pushed, is worth more than every
step half done.
