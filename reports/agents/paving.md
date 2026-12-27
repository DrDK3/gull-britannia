# paving: the ground a gull stands on

The owner (O-118): the highest fidelity free tools and practical hardware allow. This sitting is the ground's: what lies
within 25 m of a gull on its feet, at `cinema`'s list's "tar and paving soft paint" (frames 03, 04, 05, 06, 10, 12).

## 1. What was built

**1. One detail set** (`src/render/ground67/detail.ts`). Six layers of 512² in one array texture, made by the ground's own
worker at the start: tar with its chippings, stone (granite, flags, concrete), loose ground (gravel, cinders), earth and silt,
turf (some 9,000 blades drawn one by one), shingle. A texel is the slope east and north, the height and the tone. The slope tilts the
normal, so the sun, the sky and every lamp light the ground as they light a wall. It is read at two scales turned against
one another and is gone by 25 m, where the paint of before takes over. Setts have domed faces, flags are a little out of plane with
worn arrises, kerbs have granite's speckle. It replaced the hashes and noises that drew round dots for stones. The Boat
Float's floor, which is its own material (`src/gull/view/mud.ts`), takes the silt, worm casts and hollows that hold the wet.
Which ground is where was not touched: it is the mask's and the roads'.

**2. Wet and dry** (`WET_GROUND`, `src/render/ground67/detail.ts`). The ground reads the town's one wetness, `PATINA.uWet`
(`src/render/patina.ts`), by reference, as the roofs and walls do: rain 1, File 5's mist to 0.7, a night's dew 0.6, a low lid 0.5. It takes it by a
curve of its own (`gDrench`): a trace of dew is nothing in a street, from 0.15 the hollows fill, and by 0.72 they are full. Wet ground is darker (most in
its hollows) and smoother, and by the matt rule it then holds the sky and the lamps. Water stands where the damp patches already were, in kerb channels
and in a lane's two tracks, level and with a ragged edge. So File 6 plays on wet streets though no file's sky has rain in it (D462).

**3. Contact.** The ground sees less sky by a wall: a third of it at the foot, all of it four metres out (`skySeen`), from
the wall distance the courses' field already held. It takes the sky's light and the sky's mirror only, never the sun's or a
lamp's, so it is shade and not dirt. Under every parked vehicle a second map (`parked.ts`, one byte a cell of 1.25 m) does the same;
nothing that moves has one. On Ultra it lies under the occlusion pass: no black line at the wall's foot (`p_foot_g`, `p_foot_g_low`).

**4. Edges and wear.** Tar and loose ground end ragged by a hand; a road without a kerb frays into its verge and a lane too
narrow for two cars has dirt down its middle; moss is wider and unbroken where a wall stands to the south; the wheel lanes are
worn smoother in the normal as well as the tone. Manholes, gratings, oil and the dark gutter were there and are kept.

**5. Turf.** Blades by place, shorter where mown; each mower's stripe leans and takes the sun by it; June's daisies in companies on
lawns. No ground stands up: that is the foliage sitting's (section 4).

**6. The far ground**: not reached as a step, but the worst of it is mended. The terrain's grass tussocks were a bump left in to 260 m however
small they fell on the screen, and a hillside under a low sun broke into black dashes (`x1_low_sun_field`, `10_wood_field`, on every
preset). Each size of tussock now fades before it is finer than a pixel (`tussockK`, `src/render/dart.ts`).

## 2. What was tried and taken out

- A second reading at 3.37 times the first: chippings as large as cobbles, and tar and cinders like crazy paving. It is 1.73.
- Stones packed edge to edge in the tar: fish scales. They are round and stand in their binder.
- Puddles along the noise's own contour: long straight sides and points. A finer fringe breaks the edge.
- The grain at full strength under a film of water: wet paving glittered. Water levels half of it.
- A silt with crumbs in it: scales again. Lumps and casts instead.
- A kerb channel's dark that went on growing where a road's mesh runs past its kerb line: a black band under Dartmouth station's wall (frame 12).
- Setts' slopes and the wet in their joints kept to half a sett a pixel: rings under a low sun on a wet day. Gone by a third.
- `cast` for a variable's name: reserved in GLSL, and the mud was not drawn. `tests/ground/detail.test.ts` now reads the ground's shaders for reserved words.

## 3. What it costs

| | Smooth | Balanced | Ultra |
| --- | --- | --- | --- |
| Draw calls, triangles, passes, programs (M) | none: `budget`'s four views and `gate`'s 53 of 56 programs at the title are the figures of before | none | none |
| Texture units (E) | terrain 10 of 16, roads 5 | terrain 13 of 16, roads 8 | as Balanced |
| Texture readings a pixel (E) | within 25 m, +2 (+3 by a wall that moss may stand on); in the towns at any distance, +2 (the courses' field, the parked); beyond the towns none | the same | the same |
| Instructions a pixel (E) | about +50 near, less the four hashes and the noises the stones took (some 60 to 90 for tar and cinders), so near even; setts and flags about +40; +15 far off in the towns | the same | the same |

Every step added readings and arithmetic only; no step added a draw, a pass or a program on any preset. By step (E): 1, two readings and the even trade
above; 2, one `if` on a dry day, some 25 instructions and two noises on wet ground; 3, two readings and 15 instructions; 4, one to three
noises within 25 m; 5, two readings on turf in place of none. Texture memory: 6.3 MB of detail and 2.1 MB of its mipmaps, 1.1 MB
of the parked: 9.5 MB. Time at the start: the layers take 0.6 to 0.8 s of the ground's worker (M, Node, one core), beside the page and not in its way;
until they come the array is one level texel a layer and the ground is the old paint. The parked map is some 20 ms on the page (E).

Load to the title. On CI's `gate` suite: 26.5 s before, 20.2 s and 17.8 s after (one run each; CI's machines differ from run to run). Here (median of three, `tools/measure-load.cjs`):
38.3 s before, 55.0 s after, and that is not a like comparison: the machine was far busier the second time, and steps this work does not touch slowed as much or more
(the ferries 2.7 to 5.1 s, the quays 1.1 to 2.1 s, the marks at the mouth 1.0 to 2.2 s). So no slowing by this work is shown, and none is ruled out from the local figures. What the page holds at the title is the same but for one
texture: 1,326 geometries, 7,338,994 vertices, 53 programs, 51 textures for 50.

`budget`, `gate`, `settings`, `launch` and the four `a11y` suites: see section 7.

## 4. How the next sitting takes part

- **A made or a photographed layer:** `packLayer(out, at, n, height, tone, tile, rise)` takes any height and tone. A CC0 photograph's
  height map can take a layer's place with no change to a shader.
- **Read the detail in another shader** (lead flats, platform slabs, felt: the landmarks' kit, `patina`'s): put `DETAIL_GLSL` in the head, `uDetail` and `uWet`
  in the uniforms (`GROUND_UNIFORMS`), then `${readDetail('stone', 'p', 'px', 'py')}` gives slope (xy), height (z) and tone (w), and
  `gTilt(normal, slope)` lays it on the normal. `src/gull/view/mud.ts` is the worked example, twelve lines. `p` is metres east and north.
- **Tufts that stand up:** the turf's blades lie by the company swirl of `turfLayer`; where a lawn is (`lawn`), a field (`open`) and rank ground (`rank`) is known in
  `src/render/green/ground.ts` just above the paving block. Tufts within 5 m should stand where `gHigh` is over a half, and take the tone from `dn.w`.
- **Rain:** a sky with `rainMmH` wets the streets already. Rings on the pools are not made: `gPool` is where they would go.
- **Something new that stands on the ground and never moves** can be given to `setParkedShade` (its place, yaw and half length and width).

### For the photographs

What a layer must be to stand in for a made one (`src/render/ground67/detail.ts`; the figures are measured from the made set at 512):

- **Size.** Square, `DETAIL_N` = 512 texels a side, the same for all six (one array texture), tiling at both edges, rows south to north, columns west to
  east. It covers `DETAIL[name].tile` metres: tar 1.0, stone 0.8, loose 1.2, earth 2.2, turf 1.1, shingle 1.7. The tile may be changed there and nowhere else;
  at 512 texels a tile over 2.5 m is soft at a gull's feet.
- **Height**, a `Float32Array` of n × n, 0 to 1 (a value outside is cut in the stored height, but still counts in the slope). One unit is `DETAIL[name].rise` metres: tar
  0.0034, stone 0.0016, loose 0.012, earth 0.03, turf 0.0085, shingle 0.022. `packLayer` works the slope from it in true metres (rise and tile), so a
  photograph's displacement map stretched to 0 … 1 needs its own real depth as `rise`. The slope is held to 1.2 either way (`SLOPE_MOST`).
  Made layers' mean and spread (standard deviation), and the slope's root mean square one way:

| | height | tone | slope |
| --- | --- | --- | --- |
| tar | 0.63 ± 0.26 | 0.50 ± 0.16 | 0.25 |
| stone | 0.55 ± 0.16 | 0.50 ± 0.16 | 0.05 |
| loose | 0.44 ± 0.19 | 0.50 ± 0.13 | 0.33 |
| earth | 0.48 ± 0.12 | 0.50 ± 0.11 | 0.06 |
| turf | 0.56 ± 0.18 | 0.50 ± 0.14 | 0.29 |
| shingle | 0.44 ± 0.22 | 0.50 ± 0.14 | 0.43 |

- **Tone**, a `Float32Array` of n × n: how light the place is beside its own ground's mean, no colour. `packLayer` moves its mean to 0.5 itself, so only the spread
  matters: keep it to 0.11 to 0.16. It is a photograph's luminance with every slow change taken out (nothing broader than about a third of the tile, or the tile shows as a
  grid) and with no light or shadow of its own in it: the slope brings those. The ground's colour is the paint's and is multiplied by 1 + k × tone, k from 0.7 to 1.9 by
  surface (`paint.ts`, `green/ground.ts`) and 3.4 for a road's tar (`roads.ts`), set for the spreads above. A layer with colour of its own would need more channels: none is free.
- **Where and when.** `buildDetail` calls `packLayer` for each layer in the ground's worker (`worker.ts`), after the mask has been sent; the bytes are
  handed over, not copied, and `setDetail` makes the texture on the page's thread (`index.ts`, the worker's `onmessage`, and the fallback without a worker just under
  it). `setDetail` may be called again at any time: it disposes the old array and every shader has the new one by reference. So photographs can be packed and set after the title and the
  made set stands until then. Packing one layer is about 10 ms, but upload and mipmaps (6 MB) are one hitch: do it at a loading screen.
- **What the shader assumes of a made layer.** No period and no direction: it reads twice, at `tile` and at 1.73 times it turned 0.71 radians, so a photograph with a strong grain or one
  conspicuous stone shows twice and crossed. That matters for turf (choose no combed grass) and stone (no bedding lines, no joints: joints, setts and flags are the paint's own).
  Height also decides where a wet ground is dark and shines (`gHigh`: low is wet), so its hollows must be its hollows. Rust on the cinders comes where the tone is over 0.02 to 0.16
  above the mean. The stones' real size matters to the eye: chippings 10 to 14 mm, cinders to 35 mm.

## 5. What is left, ranked by how much of the screen it spoils

1. **The far ground** (step 6): fields one tone beyond 300 m, no crop marks, no cloud's shadow on the hills. One reading for the cloud (E), and still under reduced motion.
2. **Lead and felt flats, and Kingswear's platform slabs**, are the landmarks' kit's and were `patina`'s this sitting: section 4 has the way in. File 1's flat is the first thing a player sees.
3. **Turf from standing height** is still a picture of turf: it wants tufts.
4. The Boat Float: a corner of the terrain's mesh stands grey through the mud by the slip (`p_mud_g`, lower right, as before). A change to the ground, so a bake.
5. Pavements meet across an angle at a hard arris with no worn corner (frame x3).
6. Joints between flags are the same width everywhere; no flag has sunk.
7. On Ultra the occlusion pass darkens a patch of open tar with a straight edge at the left of `p_car_g` (a gull's eye, 0.45 m; 78 against Balanced's 102 of 255). That pass draws with a stock material, so no paint of the
   ground's reaches it: it is the pass's own at very low eyes, and `src/render/post.ts`'s to mend. Read from the code, not proved by switching the pass off, and there is no Ultra picture of that eye from before.
8. Not seen on a real card: the wet street's glint in movement, and the anisotropy's worth (4).

## 6. Decisions for the owner (built as recommended, all open)

- **D462** Every night's streets stand wet, with water in their hollows, so that File 6's lamps lie in the street: more than a dew does, and no file's sky has rain. One curve
  (`gDrench`, `src/render/ground67/detail.ts`); starting it at 0.6 leaves nights dry and rain wet.
- **D463** File 5's mist wets the streets as far as rain does, by the same curve.
- **D464** The dark at a wall's foot is as strong as real shade (two thirds of the sky gone at the foot), not stylised stronger: `CONTACT`.
- **D465** The detail is the same on all three presets. Smooth could drop the second reading and gain two readings a pixel; the repeat would then show at 2 m.
- **D466** Daisies and mower's stripes on the lawns: June, and a garrison that has not yet forbidden them.

## 7. How it was verified

- **Suites.** Before: `budget` and `gate` here, passed; `settings`, `launch` and the four `a11y` suites passed in CI run 52042369103 (an ancestor). After: all browser suites and the unit
  tests passed in CI run 52082024327 (commit 6fde4d2). `budget`'s calls in its four views are the same before and after: Smooth 416, 665, 581, 459; Balanced 883, 1193, 1568, 1599. After that run
  the code changed once (the far tussocks, `src/render/dart.ts`) and `lead/b10` was merged; the CI run of the last commit covers both.
- **Unit tests**, each file alone, on the final ground code (before the last merge), every one exit 0: `tests/ground/` courses 11, detail 11, groundeye 11, mask 16; `tests/gull/` finish 9, skylight 8, lamplight 6,
  grassOver 4, photographs 26, camera 27, kingswear4 6, kingswear5 7, peopleTown 6; `tests/green/` shade 10, hedgebank 12; `tests/fabric/shelves` 2. Lint and type check: exit 0.
- **Pictures** (`docs/screenshots/paving/`, before on the left): cinema's seven frames that changed most, and my own eyes on Balanced, with some on Smooth. `after_*` have no before: the wall's foot, the wet streets
  and the marks are eyes added on the way. "Before" is from before `patina` was merged, so the walls and roofs in the pairs changed by its hand, not mine.
- **Ultra, looked at:** by a gull `p_emb_g`, `p_setts_g`, `p_foot_g`, `p_foot_w`, `p_foot_g_low`, `p_mud_g`, `p_night_g`, `p_night_w`, `p_lane_w`, `p_car_g`, `p_park_g`; wet, `p_wet_emb_w`, `p_wet_foot_w_low`; of cinema's, 02, 03, 04, 05,
  06, 10, 12 and 13. No black line at any wall's foot. One fault: section 5, 7. Cinema's night, dusk and mist frames (16 to 20, x1, x3) were not taken on Ultra.
- **Marks:** the splats read as before, dry by day and wet by night (`after_marks_smooth`).

## 8. Handoffs, and what was refused

`// handoff: (paving)`: `src/render/population.ts` (tells the ground what is parked). `src/gull/view/mud.ts` is
the Boat Float's floor and is marked `(paving)`. Vendored files changed carry `// Gull Britannia: (paving)`: `src/render/dart.ts`, `roads.ts`,
`green/ground.ts`, `ground67/*`. No command was refused. Nothing solid was touched and no vertex moved: a trial bake should change no cell and no list.

## 9. For CLAUDE.md

- **What a gull stands on is one array texture and four numbers.** `src/render/ground67/detail.ts` makes six grounds at the start in the ground's worker (slope, height and tone),
  read by the terrain, the roads, the slips and the Boat Float's mud through `readDetail`, within 25 m of the eye, the same on every preset; beyond, the old paint. A shader
  that reads it fills `gSlope` (the normal's tilt), `gHigh`, `gPool` (standing water) and `gContact` (how much of the sky a wall's foot or a parked car leaves), and every surface it draws must set them or leave them at their defaults.
  `gContact` takes the sky's light and never the sun's. Keep the second reading's scale near the first (1.73): at 3.4 chippings became cobbles. How wet the streets lie is
  `PATINA.uWet`, the roofs' and walls' own number, taken by a curve (`gDrench`): drawing only. The terrain's shader holds 13 of its 16 texture units on Balanced and Ultra. A road's mesh may run on past its
  half-width `w`: clamp whatever grows with `abs(v) - w`. `cast` is a reserved word in GLSL too (`tests/ground/detail.test.ts` reads for them). Eyes: `tools/paving/frames.json`, through `tools/cinema/frames.cjs`.
