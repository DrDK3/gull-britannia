# Ground agent: the towns' open ground of 1967

Branch `agent/ground`. Research and rules: `docs/1967/ground.md`. Code: `src/render/ground67/`.

## Things with height added or moved (for the bake)

1. **Kingswear railway wharf wall** (new): a quay wall along today's shore from (147.4, 210.8) to (12.4, 110.8)
   (eleven points, `KINGSWEAR_WHARF_WALL` in `src/render/ground67/areas.ts`), top 4.0 m ODN, foot -4 m ODN. Added to
   the town's quay walls in `src/app/geoLoader.ts` (`townQuays`), so it is drawn by `quays.ts` (rubble, coping,
   bollards, rings, ladders), is a fixed wall for the fleet, and **the ground is filled level to 4.0 m for 8 m behind
   it** in both the drawn town and the physics' finer ground (`fillBehindQuays`). Today's bank there rises from the
   water to about 4 m over 8 m, so the fill raises a strip of bank by up to about 3 m. No mission lands or walks
   there (File 6's last train runs on the running line, 20 m or more inland).
2. **Footpaths cut into the town ground** (changed): every footpath (`class f`) in the town grid now lowers the drawn
   ground within 2.6 m of its edges to 6 cm under its surface, and a footpath is never smoothed below the ground at
   its middle (`RoadNetwork` in `src/render/roads.ts`). Changes of a few centimetres to a few decimetres beside
   footpaths, all over both towns, the Royal Avenue Gardens and the Boat Float included. Drawn ground only (the
   physics' ground is not carved by roads), so it reaches the game through the bake.
3. **Kingswear wharf cleared** (`kingswear-wharf` in `src/render/layout67/plan.ts`): today's car park's small
   buildings, service lanes (their kerbs and their cut in the ground) and garden trees go between the train shed and
   the river (4–166, 89–214).
4. Flat only, no effect on the bake: the paint everywhere, and one line of rails laid 2.5 cm proud of the quay from
   (30, 107) to (118, 160).

The lead should run build, `bake:collision`, build, and re-check perches near footpaths and on the Kingswear wharf.

## What a player now sees

(filled in below)
- **The Boat Float**: tarred quay and roadway all round the basin to the streets, granite setts along the top of the
  walls the quay rule finds, the east side under the Embankment as pitched granite down to the bed. The 4 m zig-zag
  edges of the footpaths there (and everywhere) are gone: the paths' edges are straight.
- **The South and North Embankments** and every quay: a strip of setts behind the coping, tar behind that over the made
  ground (16 m), including where it falls to the coping or rises to the road.
- **The low old town** (below 8 m ODN): every bit of ground within 6 m of a house or 4 m of a road's edge is tar, with
  a 2.2 m strip of paving flags along the house fronts, whatever 2025's picture shows there (the olive strip in front
  of the Royal Castle in survey view 02 is now pavement).
- **Kingswear's wharf**: today's pale landscaped car park, its lanes, beds and trees are gone; dark cinders and ash,
  a band of setts along a new quay wall, one line of rails set flush in a band of setts running to the goods yard's
  siding.
- **The Market Square and the Pannier Market court**: granite setts. **Bayard's Cove quay**: setts. **The New Ground**
  (Mayor's Avenue car park): tar with patches and oil. **The four ferry slips**: ribbed concrete, weed-dark below 2 m
  (partly hidden under the ferry landings other agents draw).
- Elsewhere in the towns: the fabric agent's yards (4 m about each house, flags or tar by plot, gardens left green),
  now built into the same mask.
- Close to (high scenery detail): chippings, newer and older tar patches, oil stains, iron gully gratings, worn
  paler bands; setts each their own grey, domed, with dark joints; 900 × 600 flags with joints; cinders with grit,
  rust specks and damp patches. Edges are clean lines at any range, with a pale edging where paving meets earth and a
  dark joint where two pavings meet. At the low preset each surface is a flat tone with its edges.

## How it works (interfaces)

- `src/render/ground67/mask.ts` (pure): `buildGroundMask(input)` returns RGBA bytes over `GROUND_GRID` (2 m, e −720…420,
  n −220…1320): each channel (tar, setts, flags/concrete, loose) is a **signed distance** to that surface's edge,
  `byte = 128 + 32·d`, ±4 m. Rules by min/max of distances, so edges interpolate to sub-cell lines. `surfaceAt` for
  tests. Hand places in `areas.ts` (`GROUND_AREAS`, ordered, `wet` for slips); automatic rules only in `AUTO_BOXES`.
- `source.ts` (pure): the mask from plain data; `worker.ts` builds it off the main thread (about 0.5 s of one core in
  Node on the real town) while the rest of the town loads; `index.ts` `startTownGround()` posts the data and
  `setGroundMask()` puts the result in `GROUND_UNIFORMS` (until then nothing is painted).
- `paint.ts`: the GLSL, injected into the terrain's shader in `src/render/dart.ts` in place of the yard block; leaves
  `gPaved` and `gBumpH` for the bump (grass tussocks are flattened on paving, setts domed). `GROUND_FINE` is defined
  at 'high' scenery detail only.
- `rails.ts`: flush rails (one mesh, one draw call).
- `src/render/fabric/yards.ts` is no longer used by dart.ts (its rule lives in the mask); left in place for the fabric
  agent to remove or keep.

## Vendored changes (all marked `// Gull Britannia:`)

- `src/render/dart.ts`: imports; the ground mask started in `buildTerrain` (in place of `yardMask`); the picture's
  pixels read once and kept (`drapePx`, reused by the woods: one canvas read fewer at load); `terrainDetail` takes the
  fine switch, binds `GROUND_UNIFORMS`, includes `GROUND_HEAD`/`GROUND_PAINT`, bump flattened by `gPaved`; the rails
  mesh added in 1967.
- `src/render/roads.ts`: `PATH_CLEAR`, `PATH_UNDER`; footpath long profile never below the ground at its middle;
  footpaths lower the town ground beside them in `carve()`; footpath grit as smooth noise (was 7 cm squares that showed
  as blocks at the gull's eye); in the towns a road's side bank is drawn as a stone wall.
- `src/app/geoLoader.ts`: `townQuays` appends the Kingswear wharf wall.
- `src/render/layout67/plan.ts` (layout agent's): one new area, `kingswear-wharf` (ballast), marked `// handoff:`.

## Verified

- `npm run typecheck`, `npm run lint`, `npm test`: pass (60 files, 585 tests before the last area; `tests/ground/`
  15 tests: distances, the byte code, each rule on a stand-in harbour, edges falling between cells at the right
  place, hand places overriding, the slips below the tide, the real areas in the grid, the wharf rails on the cleared
  wharf, the picture's greenness, the whole mask from plain data). CI on the branch: green after the first push.
- No `Shader Error` or `program not valid` in any run after the first (which caught a `smoothstep` overload).
- Draw calls and triangles, performance preset (the software renderer's default), survey views 01, 02, 06, 08,
  after vs before: calls 583/581, 332/331, 442/441, 729/727 (+0.3%: the rails); triangles 3.50M/3.51M, 3.42M/3.43M,
  3.60M/3.62M, 4.24M/4.25M (−0.2%: the car park's lanes and trees gone). Frames counted in 4 s: 2/2, 3/2, 4/3, 3/2.
- Load to the title, three runs each on a machine shared with other agents (load average about 5 on 4 cores): after
  11.3 s median, before 12.6 s median (one quieter run each); the difference is noise, not a gain. The mask is built in
  a worker, so it adds no main-thread time; the main thread copies the town grid and the picture for it (a few ms).
- Pictures: `docs/screenshots/1967/ground/<view>_{low,high}_{before,after}.jpg`, 18 views (survey 01, 02, 06; the Boat
  Float, the South Embankment and Kingswear's wharf each at 0.35 m, 10 m and 50 m; the two Lower Ferry slips and the
  Higher Ferry; the Market Square at 0.35 m and 30 m; the New Ground). Steps: `tools/ground1967.json`; perf:
  `tools/groundperf.json`; `tools/ground-shoot.sh` waits for the shared browser.

## Still wrong, or not done

- **Never seen on a real graphics card.** The hashes use `sin` of large numbers (as the rest of the terrain's shader
  does): on a GPU with weak `sin` precision the chippings and setts' tones may band. Edge lines are anti-aliased by
  `fwidth`; a check at 1080p on a real card is needed.
- The Boat Float's east side: between the Embankment's road and the drawn basin wall an olive patch of the basin's
  bed shows at low tide (the basin walls of `boatfloat.ts` stand west of the bed's edge there). Not paint; for whoever
  owns the Boat Float.
- The ferry slips are mostly hidden under the ferry landings drawn by others; the paint shows only at their sides.
- The Embankment's promenade still has a narrow sloping strip by the road in places (the ground between the quay's
  fill and the road's carve is steeper than 1 in 3 there).
- Setts and flags courses run north on the Dartmouth side and north-east at Kingswear, not along each quay.
- Step 4 (bollards, chains, fish boxes, signs): not done. The wheels agent already places benches, bins, bollards and
  old and new signs (`src/render/period/`), and `quays.ts` bollards, rings and ladders; I added nothing to avoid
  duplicates.
- Today's New Ground car park keeps today's lanes (as road meshes) and trees: no evidence either way.

## For the owner to decide

- The Kingswear wharf wall (a quay where today there is a bank): kept, as the 1967 railway wharf; it changes the bake.
- Whether the Market Square should be setts (assumed, low) or tar.
