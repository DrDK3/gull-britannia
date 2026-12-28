# trifles: smoke, a cloud's shadow, and the small things that gave the picture away

The owner (O-118): the highest fidelity free tools and practical hardware allow, photorealistic and cinematic, never cartoon.
`cinema` left a list; this sitting took what was on nobody's: smoke, the clouds' shade, panes, the nest, the beasts and the dust.
Pictures: `docs/screenshots/trifles/` (before left, after right). (M) is measured, (E) reckoned.

## 1. What was built, and why

1. **Smoke and steam with light in them** (`src/render/puff.ts`, `Puffs`). Every puff the effects draw was a shaded ball
   (gun, missiles, helicopters), a disc with a soft rim (the Duke, File 9) or a grey sphere (trains, kettles): beads on a string.
   All of them are now one quad each in one material: a torn body from the noise tile, a round normal lit by the
   table's sun on the side it faces and by the sky and the ground on the other, the sun coming through a thin edge towards an eye that
   looks into it, a cloud's shadow and the nearest lamp asked once a puff, and the haze. Each is drawn out along the line of its travel
   until it meets the next, so a trail is one thing. Smooth has the same rule and 0.7 of the puffs, each longer.

   | Plume | Before | After (Balanced, Ultra) | Smooth |
   | --- | --- | --- | --- |
   | PS Duke of Devonshire's funnel | 30 | 24 | 17 |
   | Tar boiler, field kitchen, watchman's fire | 24, 22, 16 | 15, 14, 10 (and 6 flames) | 11, 10, 7 |
   | File 7's vents | nine meshes | one mesh | one mesh |
   | A chimney | none | 8 | 6 |

   New where there was nothing: **a thin smoke from one stack in fifteen** (`src/gull/view/townAir.ts`), the nearest nine within 260 m,
   chosen by its place so the same few smoke in every file. Kingswear in the game's 1967 has diesel stock and no steam engine: what
   leaves a train is exhaust, and it goes down the wind now.
2. **A cloud's shadow on the hills and the river** (`src/gull/view/cloudShade.ts`). The sky draws its clouds from the noise tile's red;
   the ground now reads the same tile at the same place, a kilometre up along the sun's ray, and takes up to 82 per cent of the
   *sun's* light (never the sky's, never a lamp's) where a cloud stands. One reading, in every lit material, on all three presets, and in the
   water (its body and its glitter) and the smoke. The clouds were fixed to the eye; they are fixed to the ground now, or their
   shadows would have slid under a flying gull. Gone between 16 and 5 degrees of sun, under a lid and at night; still under reduced motion.
   Under the thickest of it the light is what an overcast already has, in which everything the player must see was proved to read.
3. **Glass** in part. Cars, lorries, buses and trains already had panes under 0.55, so nothing was owed there. The **garrison's
   patrol boats, the picket boat and the crabbers** had flat ones: `flat` kits are in the ships' material now, their paint as before, their
   panes and steel by their own finish (`FLAT_FINISH`, `src/render/vessels.ts`). A **ferry's cars** were trim's flat paint, glass and all: they are in
   the street fleet's own finish, in one draw a type where it was two (`src/render/deckLoad.ts`).
   *Not done:* the wheelhouses that are open holes with a man inside (the Lower Ferry's tug, the Higher Ferry, the river boats, the coasters).
   A pane one sees through is a transparent material: a draw more a vessel and one program more at the title on Smooth, and the brief
   allows none (D484). Nor does any car's glass show who is in it: it is opaque, as it was.
4. **The nest and the pantry** (`buildNest`, `src/gull/view/props.ts`). Eighty bent sticks two and three deep, wrack, an end of blue rope come
   apart, a cup of dead grass, down, a sardine tin rolled back on its key with three left, a crust. 7,640 triangles, one mesh and one draw as
   before; same place, same size, same things for the tests to find.
5. **Beasts in the round** (`src/gull/view/fauna/beasts.ts`). The squares were paint given a face at a time. `AddOptions.soft` (`rig.ts`) asks
   the coat at each corner and shares the corners, so the shape is smooth and the vertices are about a third of what they were. Shade under the belly, a sheen
   along the back, a cow with a level back, a brisket and a bag, a fleece in a fleece's own colour. No solid, place or habit touched.
6. **What a track and a wheel throw** (`townAir.ts`). The tank's exhaust; dust behind its tracks on a dry road and none on a wet one, by the town's
   one wetness (`PATINA.uWet`), never over a man's belt; a fine spray behind the four nearest vehicles' wheels on a wet road.
   *Not done:* a lorry on Kingswear's cinders. The 58 vehicles keep to the roads; none drives there.

## 2. Tried and taken out

- Smoke in its first strength: seven tenths as long, the Duke's trail came apart in the middle on Smooth. Each puff is drawn out by 0.86 of the way to the next now.
- Chimneys' smoke in soot's grey: at 40 m over slate nobody could see it. It is paler and twice as thick.
- A cloud's shade at 62 per cent: 11 per cent on the screen, which nobody would notice crossing a hill.
- The sky's box moved a hair inside the far plane, for a hole in the sky of my own File 9 frame. The hole was the frame's: an eye looking level at
  exactly 45 degrees puts the box's edge on the plane of the eye. It was there before this sitting, no player holds that look, and the change did not mend it: taken out, the frame turned a degree.

## 3. What it costs

All (M) unless marked. Before is main with the photographed grounds; after is this branch.

| | Before | After |
| --- | --- | --- |
| Title on Smooth: programs | 53 of 56 | 53 |
| Title on Smooth: vertices | 7,508,530 of 7,730,000 | 7,507,602 |
| Title on Smooth: things made | 1,328 of 1,726 | 1,330 |
| `budget`, Smooth, File 1's opening | 584 calls, 3.87 M triangles | 580, 3.89 M |
| `budget`, Smooth, the Lower Ferry | 668 calls | 661 |
| `budget`, Balanced, File 1's opening | 1,575 calls, 10.55 M | 1,567, 10.57 M |
| `budget`, Balanced, the Lower Ferry | 1,198 calls | 1,185 |
| `budget`, File 6's opening, Smooth and Balanced | 462; 1,605 calls | 463; 1,606 |
| Ultra (own frame, PS Duke of Devonshire at noon) | 2,350 calls, 15.24 M | 2,343, 15.25 M |
| Fullest material's texture units | not counted | 13 on Smooth, 15 on Balanced and Ultra (of the 16 every card has) |

No cap was raised and no program is new at the title. By step, on every preset:

- **Smoke**: one draw a set of puffs, as before; File 7's vents nine draws to one; the town's own one draw more where a chimney, the tank or a wet wheel is near. A puff is 2 triangles
  where it was up to 80. One texture reading and some 60 instructions a pixel of smoke (E), and fewer pixels, since fewer puffs lie over each other.
- **A cloud's shadow**: no draw and no triangle. One reading and some 15 instructions a lit pixel (E); one texture unit more in a lit material that had not the tile
  already (walls, roofs, stone and water had it).
- **Panes**: a ferry's cars two or more draws fewer a pass; the boats nothing.
- **The nest**: some 7,000 triangles more a pass that draws it. **Beasts**: triangles as before, about a third of the vertices.
- **Texture bytes**: none. Nothing is fetched.

The steps were not timed one at a time on a card: there is none here. The whole frame on the software renderer is within its own noise (own frames, Smooth and Balanced, same eyes: between x0.8 and x1.3).
The load to the title on CI's `gate` job: 17.0 s before, 16.6 s after. Here, three loads each, the title's median was 32.3 s before and 19.6 s after
(29 to 39 s, and 19 to 22 s): that difference is how busy the machine was, not this work; CI's is the fairer pair. After the merge of `canopy` the title holds 53 programs, 1,331 made and 7,507,823 vertices.
The cinema's 24 frames together: Smooth 10,907 calls and 77.16 M triangles before, 10,824 and 77.19 M after; Balanced 22,215 and 161.46 M, then 22,112 and 161.50 M.

## 4. How the next sitting takes part

- **Something new in the air**: a `Puffs` (`begin`, `put`, `end`), with `look.axis` half the way to the next puff. Never a new smoke material.
- **A new lit material** has the clouds' shade without asking (`installCloudShade`, from `installFinish`). A `ShaderMaterial` takes `CLOUD_PARS_GLSL` and `CLOUDS`. A shader that
  declares `uTile` itself wraps it in `#ifndef TILE_DECLARED`, or it will not compile.
- **A photograph** could take the place of the puff's torn edge or of the clouds: both read the one tile (`noiseTile.ts`), and nothing else knows its size.
- The frames: `SWAP=tools/trifles/helper.js tools/cinema/quiet.sh node tools/cinema/frames.cjs <url> <out> <preset> . tools/trifles/frames.json`. `z_units` says every program's texture units.

## 5. What is left, ranked by how much of the picture it spoils

1. The open wheelhouses' glass (D484).
2. A beast's legs and head are still few-sided within 5 m, and its coat has no hair at its edge.
3. A car is a block of dark glass: nobody sits in one that is parked or driven.
4. A chimney's smoke casts no shadow, and no plume darkens the ground under it.
5. The clouds' shade has one edge for every cloud; a real one is softer from a higher cloud.
6. The spray behind a wheel is faint at 7 m, and a standing puddle does not splash apart from the rest of a wet road.

## 6. For the owner to decide

| Ref | Question | Built |
| --- | --- | --- |
| D482 | **How many chimneys smoke in June?** One stack in fifteen, thin, always the same ones. More would say winter; none was today's. | One in fifteen. Open: built as recommended |
| D483 | **How dark is a cloud's shadow?** It takes 82 per cent of the sun's light at its middle. Less was not noticed; all of it would be a hole in the picture. | 82 per cent. Open: built as recommended |
| D484 | **Glaze the open wheelhouses?** It costs a program at the title on Smooth and a draw a vessel. The man at the wheel is plainly seen without it. | Left open. Open: recommended so |
| D485 | **A ferry's cars in the street's finish, one draw and not two?** They shine as the parked ones do. | Yes. Open: built as recommended |
| D486 | **Fewer, longer puffs on Smooth, not a plainer smoke?** The rule is the same on all three. | 0.7 of the puffs. Open: built as recommended |

## 7. Handoffs (outside this sitting's files)

- `src/gull/app/game.ts`: `TownAir` made beside the gunnery's view and its `sync`; the wind given to the trains' exhaust.
- `src/render/dart.ts`: `stackTops` kept as a field, so the smoke knows the chimneys.
- `src/render/water.ts` (`tide`'s): `cloudK` on the body's light and the glitter. `src/render/patina.ts`, `src/render/fabric/roofscape.ts` (`patina`'s): the guard round `uTile`.
- `src/gull/view/skyDome.ts`, `gullScene.ts` (`cinema`'s): the clouds' drift over the ground, and the two calls that hand the day's light to the shade and the smoke.
- `src/render/railway.ts`, `src/render/deckLoad.ts`, `src/render/vessels.ts` (vendored): marked `Gull Britannia:`.

## 8. How it was checked

- Type check, lint and build clean. CI green on 47503f5 (run 52174802670): all twenty browser suites, `budget`, `gate`, `settings`, `launch` and the four `a11y` among them, and the
  unit tests in eight parts. The same suites were green on main before (run 52161935785).
- Here, before and after: `gate` 31 of 31 both times; `budget` 37 of 37 both times.
- Unit tests, each file alone, all exit 0: puff 9, cloudShade 5, townAir 5, tankGun 12, jetsLights 5, moverShapes 2, solids 24, keepsakes 3, propsView 9, heldProps 8, faunaView 4, crew 17,
  afloat 11, fleet67 9, finish 9, skylight 8, photographs 26, camera 27, deckLoad 4, steamer 17, trains 7, helicopters 19, samCrew 7, samPractice 20, m9view 6, additionsAlive 13, vessels 10,
  afloatModels 4, flotilla 19, craft 12, fittings 11, flagsWind 5, looseCraft 11, cruiser 15, patina 5, waterSkyline 12, waterTone 7, cascadeShine 7, riverTraffic 8, m7walkin 12.
- `deckLoad.test.ts` was changed with the thing it holds: one mesh a type of car, not two.
- Nothing was baked, nothing solid touched, `moverShapes` as it was. The lead's trial bake should change no cell and no list.
- Pictures: `tools/trifles/frames.json`, a01 to a24 before and after on Smooth and Balanced, and a01 to a25 after on Ultra, with 13 of them before. The wet road (a25) has no before; the minute of cloud (m0 to m5) is on Balanced only. No shader warning in any run.
  On Ultra each was looked at: the ferry, the tug, the Duke at noon and dusk, the train, the chimneys at three hours, the hills, the tank, the nest, cow and sheep, the car park, File 9's shot and smoke, the gun, the wet road.
  The eyes of a06 to a09 and a16 to a19 were moved between before and after (the before of a06 missed the train, so only its after is kept), and the tank (a13) stands elsewhere on Ultra, so those pairs show the thing, not the cost. a22 on Balanced (1,328 calls, then 1,804) was the first picture of its run and has part of a second frame in its count: the mirror was copied twice in it. On Smooth it is 364, then 361. The grey wedge in a21's before is the frame's own fault (section 2).
- The cinema's frames: before and after on Smooth and Balanced, all 24, as above. On Ultra the before set is the lead's own (taken on the same main), and the after set was taken once
  `canopy` was merged, 21 of 24 (the last three ran out of time: `x2`, `x3`, `x4`). It is 50 M triangles lighter, which is `canopy`'s taking the trees out of Ultra's occlusion and not this sitting's: do not read it as my cost.
- After the merge of `canopy`: type check, lint, build, puff 9, cloudShade 5, townAir 5, finish 9 and CI (run 52202651833, commit f7b5d5b) all green; Ultra still has 15 texture units in its fullest material.
- `settings`, `launch` and `a11y` were run before and after on CI only, not here.
- `listed` 12 and `ferryQueues` 4 also pass alone. The other suites of the list above were run before the merge.
- No command was refused by a permission or safety check.
- Not seen in a picture: the additions' fires (the field kitchen in my frame has no smoke, before or after), the missiles', jets' and helicopters' smoke, File 7's vents, the
  HUD over any of it, and reduced motion, which is held by tests only.

## 9. A paragraph for `CLAUDE.md`

- **What hangs in the air is one material, and a cloud's shadow is in every light.** Smoke, steam, dust and spray are `Puffs` (`src/render/puff.ts`): laid afresh each
  frame, lit by `skyLight()`'s sun, sky and ground (`setPuffLight`), the nearest lamp and the haze, and drawn out along their way (`look.axis`) so that a plume is
  one thing; Smooth lays 0.7 of them (`PUFF_DETAIL`) by the same rule. Never add a smoke material. The town's own (one stack in fifteen by its place, the tank's exhaust and dust,
  spray on a wet road) is `src/gull/view/townAir.ts`, one mesh, nothing kept from frame to frame. A cloud's shadow (`src/gull/view/cloudShade.ts`) is
  read from the sky's own noise tile along the sun's ray and multiplies the sun's direct light only, at the head of `lights_fragment_end`, in every lit material (and by hand in the water and the puffs); the
  clouds are fixed to the ground (`SkyDome.over`), not to the eye. It costs a lit material one texture unit unless it has `uTile` already: a shader that declares `uTile`
  wraps it in `#ifndef TILE_DECLARED`. The fullest material has 15 of the 16 units a card must have. `tests/gull/puff.test.ts`, `cloudShade.test.ts`, `townAir.test.ts`.
