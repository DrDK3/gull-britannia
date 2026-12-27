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

**6. The far ground** was not reached.

## 2. What was tried and taken out

- A second reading at 3.37 times the first: chippings as large as cobbles, and tar and cinders like crazy paving. It is 1.73.
- Stones packed edge to edge in the tar: fish scales. They are round and stand in their binder.
- Puddles along the noise's own contour: long straight sides and points. A finer fringe breaks the edge.
- The grain at full strength under a film of water: wet paving glittered. Water levels half of it.
- A silt with crumbs in it: scales again. Lumps and casts instead.
- A kerb channel's dark that went on growing where a road's mesh runs past its kerb line: a black band under Dartmouth station's wall (frame 12).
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
of the parked: 9.5 MB. Time at the start: the layers take 0.8 s of the ground's worker (M, Node, one core), beside the page and not in its way;
until they come the array is one level texel a layer and the ground is the old paint. The parked map is some 20 ms on the page (E).

LOADTIME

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

## 5. What is left, ranked by how much of the screen it spoils

1. **The far ground** (step 6): fields one tone beyond 300 m, no cloud's shadow on the hills. One reading for the cloud (E), and still under reduced motion.
2. **Lead and felt flats, and Kingswear's platform slabs**, are the landmarks' kit's and were `patina`'s this sitting: section 4 has the way in. File 1's flat is the first thing a player sees.
3. **Turf from standing height** is still a picture of turf: it wants tufts.
4. The Boat Float: a corner of the terrain's mesh stands grey through the mud by the slip (`p_mud_g`, lower right, as before). A change to the ground, so a bake.
5. Pavements meet across an angle at a hard arris with no worn corner (frame x3).
6. Joints between flags are the same width everywhere; no flag has sunk.
7. Not seen on a real card: the wet street's glint in movement, and the anisotropy's worth (4).

## 6. Decisions for the owner (built as recommended, all open)

- **D462** Every night's streets stand wet, with water in their hollows, so that File 6's lamps lie in the street: more than a dew does, and no file's sky has rain. One curve
  (`gDrench`, `src/render/ground67/detail.ts`); starting it at 0.6 leaves nights dry and rain wet.
- **D463** File 5's mist wets the streets as far as rain does, by the same curve.
- **D464** The dark at a wall's foot is as strong as real shade (two thirds of the sky gone at the foot), not stylised stronger: `CONTACT`.
- **D465** The detail is the same on all three presets. Smooth could drop the second reading and gain two readings a pixel; the repeat would then show at 2 m.
- **D466** Daisies and mower's stripes on the lawns: June, and a garrison that has not yet forbidden them.

## 7. How it was verified

VERIFY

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
