# patina: the town's walls, windows and roofs, made old

The second sitting after cinema's on the owner's O-118. Colour, roughness and the normal only: no vertex moved, nothing
solid, nothing for the bake. Pictures, before on the left and after on the right: `docs/screenshots/patina/`
(`balanced_*.jpg`, `smooth_*.jpg`, `ultra_*.jpg`). The close eyes are `tools/patina/frames.json`; take them with cinema's tool:

    tools/cinema/quiet.sh node tools/cinema/frames.cjs http://127.0.0.1:<port>/ <outdir> <preset> [pattern] tools/patina/frames.json

(a frame's `"wet": 1` is new there: the town after rain).

## What was built

One tile of noise, and one file of shader that every wall, roof and stone shares.

- **`src/render/noiseTile.ts`**: cinema's 256² tile of clouds, moved out of `skyDome.ts` with its two empty channels filled
  (round growths; grain). Its red and green are byte for byte what they were, so the sky is. One upload for all.
- **`src/render/patina.ts`**: `stoneAge` (a stone's runs, lime, green to the north, grey crusts, orange ones by the sea),
  `paneLight` and `paneFresnel` (what a pane mirrors), `patOpen` (does this front look over the river), `patSea` (salt in the
  air), and the uniforms: the day's sky as `skyLight()` has it, the way to the sun, and `uWet`.

1. **Weather, by rule** (`src/render/fabric/facade.ts`). By the house's number, the wall's place and which way it looks: broad
   stains; soot and gutter-spill from the eaves down; streaks from the two ends of every sill and thinner along it; the splash
   zone and rising damp with its line of salt; green on what looks north and at a wet foot; chalky paint over the river; rust
   under a pipe's collar; brick blooms where render stains; hung slate and stone take crusts. None on a shop's front, its
   board or its lettering (O-97), and signs are other meshes.
2. **Paint put on by a hand.** Each house 7.5 per cent either way about its own recorded colour, and a shade warmer or cooler;
   an age to each coat (0.3 to 1.3) that every stain is scaled by; limewash gone thin; flakes on the oldest; one plain front
   in six done again to a man's reach and no higher; joinery in gloss (roughness 0.62, doors 0.45) against a matt wall (0.92).
3. **Panes.** A pane works out what it mirrors from the way it is looked at: the sky (with its clouds), the fronts over the way
   with their windows, the road, or over the river the water, the far bank and the sky. Each light of a sash hangs a little
   off true and is a little uneven, so a row glints one after another. Behind: the nets, curtains and blinds that were
   there, a plant on some sills, a sash up a hand here and there. The same on all three presets: Smooth had a painted
   gradient and Balanced the sky's blurred picture, and both are gone. Shop glass and the landmarks' geometry windows take
   it by the same lines; a church's lozenges tilt one by one. Which windows are lit, and their light, are not touched.
4. **Roofs** (`roofs.ts`, `roofscape.ts`). Each slate its own grey, some purple, some green; houses further apart; stains and
   runs down the fall; moss on north slopes and along eaves; grey and gold lichen by the roof's age, none to speak of on a
   new slope; a slipped slate in some hundreds; soot below a stack; grit, moss and what gulls leave on flat roofs; soot in tongues
   on stacks and pots. Wet, slate darkens and its roughness falls to 0.46, so it takes the sky and the lamps.
5. **Stone.** `stoneAge` on the churches, the castle, every kit in rubble, brick, ashlar or dressed stone (`landmarks.ts`,
   `landmarks67/surfaces.ts`) and the quay and river walls (`quays.ts`). Bayard's Cove Fort's wall has left its repeating 3 m
   canvas for the landmarks' own material: the churches' rubble, stone by stone, and one texture fewer.
6. **Timber and iron**, in part: the landmarks' painted kits, boards and sheet dulled, streaked and flaked.

**How wet the town is** (`wetOf`): rain 1; File 5's mist up to 0.7; a low lid of cloud up to 0.5; the night's dew 0.6 (File 6).
No file has rain today, so "after rain" is only seen where a picture asks for it.

## Tried and taken out

- Flakes at first strength: the Cove's first house read as camouflage. Fewer, fainter, with crumbled edges.
- Round spots of lichen straight from the tile: polka dots on slate and on the quay's coping. Now broken by the rags and the grain.
- Flat roofs read in the pitched roofs' frame: white bands across the nest's roof. They read by place.
- A new texture for the masks, and a baked photograph's tile: neither was needed; the tile had two channels empty.

## Cost

| | Smooth | Balanced | Ultra |
| --- | --- | --- | --- |
| Draw calls, triangles | the same to the last figure at every view of the `budget` suite | the same | the same by construction |
| Programs at the title | 53 of 56, as before | no new one | no new one |
| Texture units, a wall (E) | 6 of 16 (one more) | 9 of 16 (one more) | 9 of 16 (one more) |
| Texture reads a pixel (E) | 3 more on a wall or roof; 1 more on a pane | the same | the same |
| Instructions a pixel (E) | some 90 more on a wall, 120 more on a pane, about 20 saved where noise was worked out by hand | the same | the same |
| Texture memory | none added; the fort's canvas gone (about 0.17 MB with its smaller copies) | the same | the same |

The houses' material old and new, turn about on the same built town, nine frames each (Smooth, software renderer,
`tools/houses/shots.cjs` with `OLD` and `TIME`), by medians: Foss Street ×1.03, a wall at arm's length ×0.96, a roof near to
×1.02, Higher Street ×1.05, low over the roofs ×0.98, the Butterwalk ×1.09. Those compare the houses alone; the kits, quays
and stacks were not timed apart.

**The suites, on CI** (before: run 52048279528; after: run 52066305157; both green from end to end, unit tests included; that second
run is of everything here but the last change to the flakes, and the last commit's run is in the hand-back):

| | before | after |
| --- | --- | --- |
| `budget` | 35 of 35 | 35 of 35, and every draw call and triangle the same |
| `gate` | 31 of 31; 1326 made, 7,338,994 vertices, 53 programs | 31 of 31; the same three figures |
| `settings`, `launch`, `a11y`, `a11yends`, `a11yfiles`, `a11ylast` | all passed | all passed, the same counts |
| Load to the title, `gate` | 18.8 s | 21.0 s, on a runner that built every part of the town some 1.4 times slower |

`tools/measure-load.cjs` here, after: 22.6, 20.8 and 22.0 s (median 22.0). **There is no figure of mine for before**: the machine was
restarted before that run had its turn. Cinema's, on another day, was 20.8 s. So a second more is possible and not shown.

## Verified

Type check, lint and build: exit 0. Unit tests, each file alone, all exit 0: `facadeAudit` 14, `streetFit` 8, `roofs` 4,
`sideWalls` 8, `wallPlan` 7, `walls12` 6, `terrace` 15, `streets67` 8, `trades67` 8, `housesSame` 1, `shops` 6, `nearThings` 14, `shade` 10,
`finish` 9, `patina` 5 (new), `listed` 12, `photographs` 26, `camera` 27, `skylight` 8, `lamplight` 6, `churches` 7, `college` 5, `bayards` 9,
`besidecamera` 3, `kingswear5` 7, `creek67` 6, `mirrorShadows` 4, `oldtown` 3, `market` 8, `landmarks67` 6, `fronts` 9, `signsFit` 12,
`boatfloat` 8. After the last change to the flakes `patina`, `finish`, `skylight`, `bayards` and `facadeAudit` were run again.

Pictures. Smooth: all 44 frames before and after. Balanced: before, my 20 and cinema's 01 to 06; after, my 20 and cinema's 01 to 11.
Ultra: before, my p01 to p14; after, all of mine and cinema's 01, 02, 04, 06, 16, 18, 19 and 20. The browser's queue on this machine did not
allow the rest. On Ultra every one of mine but p03, p12, p15 and p18, and cinema's 01, is from before the last change to the flakes. No shader warning on any preset.

**Looked at on Ultra**, for its occlusion and bloom: p01 to p03, p05, p07, p09, p10b, p10c, p11, p12, p13, p15, p18, and cinema's 02, 04, 06, 16, 18 and 19. No pane bloomed by day; the lit shop and windows at dusk bloom as they
did before.

## How the next sitting takes part

`patinaUniforms(shader)` in the material's `onBeforeCompile`, `PATINA_PARS_GLSL` among its functions, and the tile read **outside
every branch** (a reading inside one has no footprint and sparkles) at the place in metres: `* 0.19` for patches, `* vec2(0.27,
0.019)` for runs down a wall, `* 0.037` for broad stains. The ground's wetness should be `uWet` too (paving's), so that
a wet roof stands over a wet road. A photograph's layer could replace a mask by changing only those readings.

## What is left, ranked by how much of the picture it spoils

1. The ground's wetness does not yet read `uWet`: after rain the roofs shine over a dry road (paving).
2. A pane's street is a rule (8.5 m wide, eaves 7.2 to 10.8 m), not the street that is there; a wide square shows it. (E) none to
   mend by a width a wall.
3. Fronts are still flat where shadow would tell: string courses, quoins and surrounds are paint.
4. The far town's walls lose their streaks at about 150 m (they are under a pixel) and go back to tone alone.
5. The station's framing and the bandstand's and rails' iron have their old materials: no wear at a hand's height.
6. St Petrox's and the castle's lead takes gulls' leavings and a skin, not the drips at its rolls.
7. Copings throw no streaks of their own on a gable: the soot there is by the verge.

## Decisions, built as recommended and open

- **D467** How old is the town? Shabby at its worst and kept at its best, by the house's number: built as a spread, not a level.
- **D468** Panes mirror a little more than glass does square on (0.13 for 0.08), because the picture is set for the walls.
- **D469** The town is damp under File 6's dew, in File 5's mist and under low cloud, though no file has rain.
- **D470** Listed houses weather as their neighbours do; none is kept fresh for its colour's sake.
- **D471** Bayard's Cove Fort in the churches' rubble rather than its own canvas.

## Handoffs

Two, marked `// handoff: (patina)`: `src/gull/view/skyDome.ts` (the tile moved to `noiseTile.ts`) and
`src/gull/view/gullScene.ts` (one call in `applyWeather`; `GullWeather.wet`). Also touched: `tools/cinema/frames.cjs` (`wet`).

No command was refused by a permission or safety check. Nothing here changes the bake: no position, name or visibility of a mesh.

## For CLAUDE.md

- **A wall's age, a roof's and a pane's image come from one tile and one file.** `src/render/patina.ts` (`stoneAge`, `paneLight`,
  `uWet`) is shared by the houses, the landmarks' kits, the quay walls and the stacks, and reads `noiseTile.ts`, the clouds' own tile
  (red and green are the sky's: change neither). Read the tile outside every branch. A pane's image is worked out from the angle by
  the day's one table of light and added as light, so the environment's mirror is taken off it: do not add a second. Which windows
  are lit is `winLit` in `facade.ts` and is not patina's. Weather keeps off a shop's floor (`shopZoneK`). How wet the town is, is
  `wetOf`: no file has rain, so a picture asks for it with `wet` in `tools/cinema/frames.cjs`. `tests/gull/patina.test.ts` holds the
  tile, the one sky by reference and the three readings.
