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

**2. Wet and dry** (`WET_GROUND`, `src/gull/view/groundWet.ts`). One number a file, `uWet`: wet ground is darker (most in
its hollows) and smoother, and by the matt rule it then holds the sky and the lamps. Water stands where the damp
patches already were, in kerb channels and in a lane's two tracks, level and with a ragged edge. **No file's sky has rain in
it**, so File 6 plays after a shower (0.85), File 5's mist leaves a dew (0.3), a gale's lid wets by 0.6, and a sky that is one
day given rain wets the street by itself (D462).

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

