# Art: report

# Round 4: the set pieces of Files 4, 5 and 6

Branch `agent/art-4`, `origin/main` merged (up to date at the start and at the end).

## What changed

1. **S-197** (`m4props.ts`). A hull lofted through real Type VII-like sections: saddle tanks bulging at the
   waterline, shoulders up to a casing with limber holes, a slatted deck, red below the water, a black boot-topping,
   grey above, rust running from every hole, draught marks at stem and stern, stencils on the planks (TORPEDOLUKE,
   NICHT BETRETEN). Conning tower with a flared foot, coaming with spray lip and drain holes, the number, an open aft
   platform with rail and light gun, periscope standards (one raised), the direction-finder's loop, binocular pedestal,
   compass, footholds; deck gun on its pedestal (cradle, recoil cylinders, tampion); bollards, jumping wires with
   insulators, net-cutter, stanchions, and four lines to the jetty (not drawn under way in File 6). All one painted mesh
   on a 2048 × 1024 skin. **Inside**: one lamplit mesh, walls of riveted plates with a dado, a frame every 1.2 m with
   knees, deckhead lagging, chequer plates, bulkheads with framed doors and dogs, the pipe run with flanges, hangers and
   valves, a starboard bundle with valves, cable tray, caged lamps whose pools are baked into the vertex colours,
   gauges where men read them (gauge board, planes' wheels, firing panel, tube doors), hammocks with a sleeper, lockers,
   the mess table, bench, books, the wireless sets, the cipher machine, chart table, galley range and pots, torpedo
   rail and hoist, escape trunk, and the ramp as a heap of crates. **The crew are lit like the rooms**: `RIG_LAMP` in
   `rig.ts` adds lamplight to rigged models inside a box round her rooms (set by File 4 only, reset by the view).
   **Looking down the hatch (or the tower's shaft) shows the ramp**, not the river: a stencil water mask over each
   opening, as SailSim's boats do. **The crates travel down the chain**: from the guards' routines alone, each man of
   the chain holds a crate (a new `carry` gesture) while facing the boat and hands it on in the last second of his
   turn; Borovsky holds his in both hands. The jetty is planked with joists, bracing, fender piles, bollards, the fuel
   line and a ladder; the stores are one instanced mesh.
2. **File 5** (`m5props.ts`, `mistLayer.ts`). The floating bridge white over mid-green with a red-oxide bottom:
   curved paddle-box casings with her name and an advertisement, wheels showing below them, the two-storey tower with
   glazed wheelhouse, fare board, ladder, horn, navigation lights and a Red Ensign, gallows at each end with the ramps'
   chains following the ramps, steel ramps, lattice gates, rails and lifebelts, the guide cables rising out of the
   river. Paddle wash and a wake while she moves (the effects pools). Britannia Halt: a timber platform on trestles,
   white palings, a shelter, a bench, the nameboard (BR Western Region brown). The 07.05: a three-car Class 116 in plain
   green, doors to every bay, cab ends with route indicator and small yellow panel, buffers, bogies, exhausts, marker
   lamps. The steamer, staff car and Kingswear gate rebuilt the same way. Mist: two drifting sheets on the water, warmer
   and brighter to the east, as thick as `Mist.thickness()`.
3. **File 6** (`m6props.ts`). The College wing in Flemish-bond brick over a rusticated Portland-stone ground floor,
   arched arcade, stone pilasters, quoins, window surrounds with keystones and cornices, a balustraded terrace and
   parapet, slate roof; inside, warm walls, rails, desks, his wing chair, bookcases. The searchlight: a finned drum on a
   yoke on its pedestal, a glow round the glass, and a cone of light (with a brighter core) whose every ray is cut where
   it meets the water, with a lit patch there; rewritten in place each frame. The boom: banded barrel floats, a heavy
   sagging chain, a red lamp with a halo on every third float, water splashing off it as it comes up. The winch under
   a lean-to with its chain to the water. The last ferry lofted, lit windows, masthead, side and stern lights with
   halos. A moon path on the water at night.
4. **Shared** (`art4.ts`): a painted atlas with named regions, a lamplit material that glows by its own colour, light
   baked into vertex colours, sagging ropes, lattices, lifebelts, handwheels, cell grids, the water mask.

## Draw calls (all passes of a frame, Smooth, 960 × 540, same camera; `origin/main` before, this branch after)

| View | Before | After |
| --- | --- | --- |
| File 4, the jetty at dusk (`m4_jetty`) | 672 | **339** |
| File 5, the ferry mid-river, gull aboard (`m5_ferry_mid_river`) | 617 | **381** |
| File 6, the searchlight (`m6_searchlight`) | 538 | **414** |

Studio: S-197 outside and in 13 calls with shadows (81,700 triangles); the ferry 16; the train 3; the College 15.

## Screenshots (`docs/screenshots/art4/`, all looked at)

Game pairs, before above and after below, from `tools/art4m4shots.json`, `art4m5shots.json`, `art4m6shots.json`
(the files' own scripts, cameras unchanged): `game_m4_*` (outside, quarter, jetty, down the hatch, bridge, bow, ramp,
every compartment, the chain), `game_m5_*` (opening mist, perches, exchange, ferry mid-river and from off, cast,
halt, the 07.05), `game_m6_*` (the College by night and wide, roof, ferry rail, searchlight and its lamp, S-197 aft,
St Petrox, castle, the chain and close, last ferry, ending). Studio: `studio_*` (submarine outside, tower, hatch,
compartments; ferry; halt; train; College by day and night; beam and lamp; boom; launch). New studio subject:
`show=set:<kind>` (poses `night`, `under_way`, `hatch_shut`, `samovar`, `turn`, `up`) and a hand-placed camera
`view=at:x,y,z,tx,ty,tz[,fov]`. The File 4 game pictures were taken before a last lightening of S-197's paint and
the jetty's plank gaps (darker than now).

## Verified

Typecheck, lint, `npm test` (411 tests; `tests/gull/setPiecesView.test.ts` is new: S-197 within her solids, casing at
the jetty's height, the hatch open onto the ramp, the crew's lamp box only in File 4; the jetty one mesh, the stack
shrinking; the ferry's deck, boxes and tower roof where the game has them, wheels and chains moving; the halt and a
three-car train; the beam cut at the water with its patch; boom, wing, ferry and moon building and syncing).

## Interfaces and hand-offs

- Nothing in `src/gull/game/`. `figures.ts` has a new gesture `carry`. `rig.ts` exports `RIG_LAMP`.
- `MissionView`: draws File 4's chain crates, the ferries' wash, the boom's drips and the mist layer from mission
  state it already had (`watch.chain`, `watch.borovsky`, `watch.crates`, `watch.carried`, `mist.thickness()`).

## Left over

- The skipper, the courier's crate and File 1's wake boat were modelled in rounds 2 and 3; nothing further was done.
- The College wing's back and the far side of S-197's interior frames are plain; the halt has no level-crossing gates
  or keeper's house; no low deckhouse on the ferry (it is not in her solids).
- The train is flat-fronted (the Class 116's front has a little curve); the halt shot from its perch shows the
  platform from above only.
- The moon's path does not shimmer (a fixed texture); the town's lit windows are SailSim's own (`uNight`), untouched.
- Only software rendering was seen; the mist sheets add two layers of transparent overdraw in File 5.

# Round 3: the gull against anything, File 3's mud and boats, the props, effects, lamplight

Branch `agent/art-3`, merged with `origin/main` at 005fa6c (File 4, the second interface round, the softened read).

## What changed

1. **The player's gull reads against anything** (`rig.ts`, `gullModel.ts`, `gullRig.ts`). The dark outline shell is
   now held at a steady width on screen (about 1.25 drawing-buffer pixels at any distance, never wider than 8 cm),
   in a material of the player's gull's own (`outlinedRigMaterial`, no new draw call); it now runs round the wing's
   leading edge too, and the black of the outer primaries reaches further in. Checked in the studio against a white
   house, the gale's grey sky, green hills and dark water, and in the game in a gale.
2. **File 3** (`mud.ts`, `props.ts`). The Boat Float at low water is mud: ripple marks faded out where they would
   alias, a channel winding from the arch, puddles that hold the sky at a low angle, weed and clumps at the wall
   foot, banks up to the walls, footprints behind anyone walking on it (the gull's too). Scenery only: no bake. The
   crabbers and trawlers are lofted wooden hulls (SailSim's `hull()`) with sheer, planking seams, a capping rail and
   rubbing strake, names painted on both bows and the transom with DARTMOUTH and a registration, a wheelhouse with
   windows, door and lifebuoy, mast and rigging, a pot hauler, tyres for fenders, pots, fish boxes, a dan buoy; the
   trawlers add gallows with doors, a winch, a net and a mizzen. On the mud they lie over on their bilges about the
   deck line (so deck and wheelhouse roof stay where the solids are); the town's own small boats do too
   (`boatfloat.ts`, vendored, two marked lines). One mesh a boat. The Dorothy May keeps her afterdeck clear for her pot.
3. **Props of Files 1 and 2** (`props.ts`): nest, lamp, lobster pot (netting, hoops, hinged hatch), bench (cast-iron
   ends, slatted back: the clerk shows through), chip paper, sill with cloth and rack, field table with telephone,
   in-tray, stamp and inkwell, chair, pump, the field kitchen (cauldron, tea boiler, chimney, wheels, drawbar, ladle,
   bucket), barrel with staves, enamel mug, the stand (pleated skirt, steps and rail, valance, bunting, badge, both
   banners painted in the shared texture), lectern with microphone and water, refreshments with a samovar, tea glasses
   and carnations, the pile with its weed line, bollard, case, ledge, and the courier's crate; and the main items
   (chips, pasty, saffron bun, crust, dispatch, Inspection Order). **The bench, the sill and the chair were drawn at
   right angles to their solids before; they now lie as the game has them.** Every prop keeps its solid's footprint
   and height (a test checks the boats). People have fingers; the tea towel hangs in folds.
4. **Effects** (`effects.ts`): pooled, instanced, nothing allocated once built; one draw call a kind while something
   of it is alive, none when idle. A splat bursts white, spreads in a fifth of a second and runs down a wall; a falling
   drop leaves a short trail; feathers on a bump or a hop; dust on a hard landing (mud-coloured on the mud); spray,
   droplets and rings on a splash; rings and a wake afloat; steam off the tea and the samovar, smoke from the field
   kitchen; wind streaks at the edge of the picture in a dive or a gale. Under reduced motion: fewer, slower, no
   streaks.
5. **Light**: shadows already reach the gull, people and props on every preset (`sunlight.ts` sets up every scene
   material); the new props cast and take them. `LampGlows`: a halo and a warm pool for each lamp, with no light
   source, `MissionView.lampLight` 0 by day to 1 at night (it also lights the lamp's glass). **File 4 does not use it:**
   it arrived with its own lantern glow and pool (`m4props.ts`), which I left alone.

## Draw calls (all passes of a frame, Smooth, 960 × 540, same camera, `origin/main` before and this branch after)

| View | Before | After |
| --- | --- | --- |
| File 3 from the Boat Float steps | 635 | **515** |
| File 3 from the hotel roof | 913 | **789** |
| File 2, the parade passing the stand | 592 | **572** |
| File 4, the jetty at dusk | 666 | 666 (none of its props are mine) |

People and gulls stay at their round-2 cost. A prop is one mesh (two for the mug and the pot, whose parts move);
all props of a mission share one material and one 1024² texture (`PropShop`: names, planking seams, white).

## Screenshots (`docs/screenshots/art3/`, all looked at)

Game pairs, before above and after below: `game_m3_steps`, `game_m3_roost`, `game_m3_dorothy_close`, `game_m1_tea`,
`game_m1_table`, `game_m1_bench_from_behind`, `game_m1_sill`, `game_m1_kitchen`, `game_m1_lamp`, `game_m2_parade`,
`game_m2_stand_close`, `game_m2_pile`, `game_gale_town`, `game_gale_water`, `game_m4_jetty` (unchanged, a check).
Studio: `gull_reads_studio` (before and after), `studio_boats`, `studio_mud`, `studio_props1`, `studio_props2`,
`studio_fx`, `studio_lamp`, `studio_hands`. Scripts: `tools/art3shots.json`, `tools/art3m4shots.json`.

New studio subjects: `boat:<name>` (pose `mud`), `mud:<n>`, `prop:<kind>` (mug `spilled`, pot `open`, lamp `lit`),
`fx:<kind>`, sheets `boats`, `props-1`, `props-2`, `effects`, `lamplight`, `gull-read`; per-cell backgrounds
(`show|pose@t|view|bg`, with `gale`, `hill`, `sea`, `mud`, `dusk`).

## Interfaces and hand-offs

- `game.ts`, three lines marked `// handoff: art`: `missionView.gullEvents(ev, gull)` before the gull's events are
  cleared; `missionView.reducedMotion` set when a mission starts and when the settings change.
- `MissionView`: `fx` (Effects), `lamps` (LampGlows), `lampLight`, `reducedMotion`, `gullEvents`. File 4's kinds
  (`M4_PROPS`) always go to `m4props.ts` first.
- Nothing in `src/gull/game/`.

## Verified

Typecheck, lint, `npm test` (318 tests after the merge; `tests/gull/propsView.test.ts` is new: boats one mesh and
within their solids, deck and roof heights, the heel, the shop without a page, mud coverage and prints, the gull's
shell, effects live and die and go quiet, lamplight only in the dark). CI on 741a731 (run 46849822172): unit tests and build, keyboard, missions, gate, layout, onboarding and settings
green; the accessibility suite (about 50 minutes) was still running and was not waited for.

## Left over, and found

- Before ~10 s after File 3 starts, SailSim's water draws over the Boat Float from the steps (the sea field fills
  over the first frames); it then clears. Vendored `water.ts`; not touched.
- A box floats above the field kitchen lane in File 1 (before and after alike): not a mission prop.
- Effects seen only in the studio: the game's screenshot scripts freeze the game, so short-lived effects are not
  caught in game pictures. Not seen on a real GPU.
- The skipper look (oilskins), the wake boat's collision, weathering on the other props, and a File 4 use of
  `LampGlows` (if wanted) are not done.

Branch `agent/art`. Round 1 was the studio page and the gull; round 2 is the people. The props, the effects and the
shadow work (steps 3 to 5 of the brief) are not started.

# Round 2: the people

Started from `origin/main` with `origin/agent/stealth` merged in (its tracked `node_modules` link is untracked again
on this branch).

## What changed

**The people are one mesh.** `src/gull/view/figures.ts` is rebuilt on `rig.ts`. A person is one merged,
vertex-coloured geometry on a twenty-bone rig, and all the people of a mission are one skinned mesh (`Cast`): one draw
call in each pass, whoever and however many they are. Mission 2's seventeen people, the twelve marchers among them,
are one draw call.

**They are characters.** Adult proportions (a 1.75 m reference, scaled to each person's height and build), hands with
a thumb, and a face made to carry: heavy brows set by temperament, eyes, a moustache where there is one. A 1960s
summer field uniform with nothing real on it: khaki tunic worn outside the breeches under a leather belt, boots, a
side cap for the ranks and a peaked cap for officers, plain coloured shoulder boards and collar tabs. The badge is
invented: a brass lozenge with a teal pip.

| Who | Silhouette and prop |
| --- | --- |
| Pte Borovsky | Short and stout, over his belt; mild brows, a clipped moustache; the enamel mug with a blue rim |
| Cpl. Dunayev | The tallest and leanest; a rifle on his back, a stripe on his sleeve, a scowl |
| Lt Voronova | Tall and straight-backed, a skirt and boots, her hair in a bun; the clipboard held to her chest |
| Col Grushkov | A barrel behind a grand moustache; six rows of plain ribbon bars on both sides of his chest |
| The Marshal (`general`) | A grey greatcoat to the calf with red lapels and two rows of buttons, even in June |
| The Clerk | Tweed jacket and tie, flat cap, round glasses, behind an open newspaper |
| The courier | A despatch rider: goggles pushed up on his cap, gauntlets, the satchel the dispatch goes into |
| Mrs Pascoe | Blue blouse with rolled sleeves, a long skirt, a white apron, a headscarf, a striped tea towel in her fist |
| The cook | Whites, a toque, a moustache, a ladle |
| The ranks | Three builds and faces, chosen by name, so the stand's sentries and the parade are not twelve of one man |

**Every gesture the game asks for**: `idle`, `attention`, `march`, `salute`, `sip`, `outrage`, `scrub`, `shoo`,
`look_up`, `look_around`, `point`, `throw`, `read`, `sit`, `flail`, `stir`, and the new `stretch` (Borovsky's tell:
arms up and out, back arched, up on his toes). A walk with hips, knees that bend as the leg comes through, and arm
swing; a run; a straight-legged parade step with the free arm across the belt and the other hand on the sling.
`flail` is three things: a panic run with the arms anywhere, a man keeping his place with his arms over his cap, and
the clerk on his bench with his newspaper over his head. Joints ease into a new pose over a third of a second instead
of snapping.

**The stealth states are drawn.**

- `stretch`, the `civilian` guard style (Mrs Pascoe), Cpl. Dunayev and the courier, as above.
- `ItemState.Taken`: the item is no longer drawn (it is in the satchel).
- `dispatch.covered`: the stealth branch shows its `paperweight` prop; it is drawn as the mug on the dispatch, and on
  its side once knocked off.
- `mission.watch.wake`: a crabber is drawn where the track is, turned the way it is going. It is the existing crabber
  prop and has no collision.
- Splats on caps are one instanced mesh that rides each cap (they were three meshes each). A drop that lands on a
  marcher's or a bystander's head now stays on him too.
- Anyone the mission sits down where there is no bench (the courier at his lunch) gets a crate.
- The ambient gulls now use the flock's own fields (`STAND`, `walking`, `walkPhase`, `bank`, `pitch`).

**Colours.** The game's sky light is strong and lifts every colour: a true khaki read as pale green, as the gull's
true grey read as white last round. The uniform, belts, tweed and Mrs Pascoe's blue are a shade darker for it, and
the studio's quick light is now matched to `light=game`.

## Draw calls

Measured in the built game (`renderer.info.render.calls`, all passes of a frame, with and without each mesh).

| | Before | Now |
| --- | --- | --- |
| A person | 25 or 26 meshes | a share of 1 mesh |
| Mission 2's 17 people, Smooth | about 425 meshes, each in the picture and in the shadow map | **2** draw calls (547 with them, 545 without) |
| Mission 2's people and gulls together, Smooth | about 2,070 added on Balanced by the review's count | **6** (547 against 541). The budget was 120 |
| The same with shadow cascades (`?quality=high`) | | **8** (1,490 against 1,482) |
| Mission 1's 6 people | about 150 meshes | 1 mesh: one draw call a pass |
| Mission group, visible meshes: Mission 1 / Mission 2 | 143 / 543 (review); 459 in Mission 2 after round 1 | 101 / 47 |
| Triangles | | about 2,200 a person: 37,094 for Mission 2's seventeen |

What is left in the mission group is props, items, markers and vision cones: next round's work.

## Screenshots (`docs/screenshots/art/`)

All looked at. Studio sheets are under the game's sky light where it says so.

| File | What it shows |
| --- | --- |
| `people_before_after.jpg` | The old box soldier above, the new below: standing, walking, saluting, at his tea, on parade |
| `before_people_old_figures.jpg` | Eight of the old figures (drawn from the code before this round) |
| `people_cast.jpg` | The cast in a row, at ease, one mesh, under the game's light |
| `people_cast_in_action.jpg` | The same, each doing what they are known for |
| `people_faces.jpg` | Ten heads and shoulders |
| `people_gestures_1.jpg`, `_2`, `_3` | Every gesture: 27 cells |
| `game_sentry_from_the_gutter.jpg` | Mission 1: Borovsky at his post from the Custom House gutter, chase camera |
| `game_sentry_scouted_from_the_gutter.jpg` | The same through the scouting view, tagged, his routine above him |
| `game_borovsky_at_his_tea.jpg`, `game_borovsky_stretch_tell.jpg` | His tea, and the tell at the river wall |
| `game_mrs_pascoe.jpg`, `game_courier_at_lunch.jpg`, `game_corporal_posted.jpg`, `game_clerk_on_his_bench.jpg` | The rest of Mission 1's cast where the game puts them |
| `game_dispatch_covered.jpg`, `game_dispatch_taken.jpg`, `game_wake_boat.jpg` | The mug on the dispatch; the table after the courier has taken it; the boat on the wake track |
| `game_parade_passing_the_stand.jpg`, `game_parade_close.jpg` | Mission 2: the parade passing the stand |
| `game_officers_on_the_stand.jpg` | Grushkov saluting, Voronova with her clipboard, the Marshal in his greatcoat |
| `game_formation_broken.jpg`, `game_stand_in_uproar.jpg` | The formation broken; Grushkov's outrage |

For the game before, compare `docs/screenshots/2.1/03_gutter_routine.jpg` and `08_formation_broken.jpg`.

## Interfaces

`MissionView`'s public interface is unchanged (`snapshot`, `sync`, `headOf`, `revealForWarmUp`, `onEvent`,
`dispose`). No edit outside my files this round.

`src/gull/view/figures.ts` is new inside:

- `LOOKS` and `lookFor(id, style)`: a person is drawn by a look of their own if `LOOKS` has their id (`borovsky`,
  `corporal`, `voronova`, `grushkov`, `general`, `clerk`, `courier`, `baker`, `cook`), otherwise by their style
  (`soldier`, `officer`, `civilian`, `cook`, `sailor`). **To give a new character a silhouette, add an entry to
  `LOOKS` under the id the mission gives them.** A `FigureLook` is plain data: height, girth, shoulders, belly, coat,
  legs, hat, colours, brows, moustache, and what is carried.
- `Cast(looks)`: `figures[i].pose(pos, yaw, FigurePose, dt)`, `.hide()`, `.hand` (where the right hand is),
  `.hatMatrix`; `commit()`, `dispose()`, `mesh`.
- `FigurePose` has two new optional fields, `mug` and `capOff`.
- `poseFigure`, `figureGeometry`, `FIG_RIG` for anything else that wants to pose one (the studio does).

For whoever writes missions: a new `anim` name that the view does not know is drawn as standing (or sitting, if they
were); nothing breaks. An `Npc` that moves faster than 2.6 m/s is drawn running.

The studio: `show=person:<who>` with `pose=` any of the game's `anim` values (or `walk`, `run`, `runflail`,
`marchhit`, `sitflail`), `show=cast` and `show=cast:action`, the sheets `gestures-1` to `gestures-3`, and two new
views, `face` and `ten` (ten metres away).

## How it was verified

- `npm run typecheck`, `npm run lint`, `npm test`: 88 tests in 11 files (83 before; 5 new in
  `tests/gull/figuresView.test.ts`: a cast is one mesh; every look builds, well formed and the height of a person;
  every gesture poses standing, walking and running without a NaN, for six looks; the named characters get their looks;
  sitting lowers the hips, the hand is where a carried thing should be, and a hidden figure is collapsed).
- The studio: the cast line-up, the faces, and all 27 gesture cells looked at and reworked (arms that crossed when
  raised, a stretch that read as a shrug, an apron that stood off the body, a skirt the legs came through, the
  parade's free hand up by the face, colours too pale under the game's light).
- The built game at 960 × 540 on Smooth: the sentry from the gutter (chase and scouting), his tea, his stretch, the
  baker, the courier and cook, the corporal posted, the clerk, the covered and the taken dispatch, the wake boat, the
  parade passing the stand, the officers on it, the formation broken. Once with `?quality=high`: the people draw and
  cast shadows correctly under the cascades.

## Left over

- **Step 3, the props; step 4, the effects; step 5, shadows.** Not started. The crate the courier sits on is a plain
  box, the clerk's bench hides most of him from behind, and the wake boat is the old crabber.
- **The Skipper** is not made: nobody in the game is him yet. An oilskin look is one entry in `LOOKS` when he is.
- From the gutter with the chase camera Borovsky is about 30 pixels tall: he reads as a stout soldier by his outline
  and his red boards, and his face only through the scouting view. That is the camera's distance, not the model.
- Hands are mittens with a thumb. The clerk's hand passes behind his newspaper when he reaches for a chip. Skirts and
  the greatcoat stretch rather than swing at a run. The tea towel is stiff.
- The marchers are three builds chosen by name; the thirteenth man would repeat one of them.
- Only a software renderer was available: nothing here was seen on a real GPU or with the Ultra preset's occlusion
  pass.
- The wake boat has no collision; the gull flies through it.

## For the owner to decide

- The invented badge (a brass lozenge with a teal pip) and the uniform's colours, which are darker than the cloth on
  purpose.
- The courier as a despatch rider and Mrs Pascoe's look are my inventions; the stealth and story branches describe
  neither.

# Round 1: the studio page and the gull

This round was narrowed by the lead to steps 0 and 1 of the brief: the studio page, and the gull (the player's, the
Bomber Wing and the town's other gulls).

## What changed

**A studio page** (`studio.html`, `src/studio/`), served by the dev server only and not part of the build. It draws
one model, or a contact sheet of poses, on neutral ground under the game's daylight, with camera presets (front, back,
side, three-quarter, rear, top, below, close, the game's chase camera, and 30 m away), the pose and its time chosen in
the address, and the draw calls and triangles of the frame printed on the page and in `window.__studio`. A page draws
in 0.15 to 0.45 s under software rendering and is ready in under a second. `light=game` builds the game's real sky as
the environment map (slower); the default is a stand-in matched to it by eye.

    npx vite --port 5310 --strictPort
    http://127.0.0.1:5310/studio.html?show=gull&pose=flap&t=0.3&view=side
    http://127.0.0.1:5310/studio.html?sheet=gull-ground&cols=4

**The gull**, rebuilt in code as one skinned mesh (`src/gull/view/gullRig.ts`, `gullModel.ts`):

- An adult herring gull in summer: white head, neck, body and tail; grey mantle and upperwing with a white trailing
  edge; black outer primaries with white mirrors and tips; a yellow bill with the red gonys spot; a pale eye in a
  yellow ring; pink legs and webbed feet. About 0.6 m long and 1.45 m across, as before.
- A real wing: upper arm, forearm, hand and outer primaries are separate segments, and every flight feather is its own
  blade (10 secondaries and 10 primaries a side). A tail of seven feathers that fans. A neck, a head and a lower
  mandible that opens. Legs with three joints. Standing, a folded wing lies along the flank with the black primaries
  crossed over the tail; the open wing and the folded one swap in the quarter second it takes to open or close.
- Poses from the existing `GullAnim` fields: glide (dihedral at the arm, hands drooped, tips flexed), a flap with a
  longer downstroke and a quicker recovery in which the wrist flexes and the hand trails, bank with the head held
  level, brake and flare (wings up and spread, tail fanned, legs down), dive tuck, tumble, walk with a head bob,
  floating, eating, and the long call. On a perch it looks about in quick turns, shuffles, preens over a shoulder and
  stretches both wings, by the clock.
- The head turns to where the gull is looking. The body is drawn trailing the view a little in a turn (and, standing
  still, does not turn until the head is turned far), and the neck takes up the difference. The head is aimed in the
  frame of the heading, not of the body, so it stays level through pitch and bank.
- What it carries is drawn exactly at the bill's grip point, pointing where the bill points, held by its near edge.
- The first-person bill is the same bill.
- A thin dark rim on the player's gull (the same triangles turned inside out, in the same draw call) so that it reads
  against white houses.

**The other gulls.** The Bomber Wing and whatever is in `Mission.ambient` are drawn by `GullFlock`: one mesh and one
draw call for up to twenty gulls (four of the Wing and sixteen of the town's), each with its own easing. They open
their wings, bank, stand on what is under them, float, walk and call.

**Under it**, `src/gull/view/rig.ts`: models as one merged, vertex-coloured geometry, posed by writing bone matrices
straight into a three.js `SkinnedMesh`'s skeleton (no Bone objects, no allocation per frame). Because it is three.js's
own skinning, the shadow passes, the cascades, the water's reflection and the ambient-occlusion pass pose the models
correctly with their stock materials. Any number of models can be merged into one batch, which is how the people can
become one draw call next round.

## Draw calls, before and after

| | Before | After |
| --- | --- | --- |
| The player's gull: meshes | 21 | 1 |
| The player's gull, studio (picture and one shadow map) | 26 flying, 30 standing | 2 |
| The four gulls of the Wing: meshes | 84 | 1, shared with up to 16 ambient gulls |
| Mission 2's five gulls, Smooth, all passes of a frame | about 130 (5 × 26) | **4** (measured in the game: 520 with them, 516 without) |
| The same with shadow cascades (`?quality=high`) | about 220 by count (5 × (17 + 9 × 3)) | **9** (measured: 2,664 with them, 2,655 without) |
| Mission 1 on the nest, Smooth, all passes of a frame: the gull's share | about 30 (21 + 9 in the shadow map) | **2** (measured: 751 with it, 749 without) |
| Mission 2's mission group: visible meshes | 543 | 459 |
| Mission 2's people | 17 × 25 meshes | unchanged: next round |

The brief's budget (Mission 2's people and gulls together at most 120 draw calls) is met for the gulls alone and not
yet for the whole, because the people are still the old figures. Triangles: the player's gull 5,878 with its rim, each
of the others 3,140. With no gull of the flock in sight its mesh is not drawn at all.

## Screenshots (`docs/screenshots/art/`)

All looked at. Studio pictures are 1440 × 810; game pictures are 960 × 540 on the Smooth preset.

| File | What it shows |
| --- | --- |
| `gull_before_after.jpg` | The old model above, the new below: glide, flap, standing, from above |
| `before_gull_old_model.jpg`, `after_gull_new_model.jpg` | The same eight views of each (the old model was drawn from `aa33a59`) |
| `gull_views.jpg` | Glide and standing from every side, the chase camera, and 30 m away |
| `gull_air.jpg` | Glide, five moments of a flap, bank, brake, dive, tumble |
| `gull_flap_cycle.jpg` | Ten moments of one wing beat, from behind |
| `gull_ground.jpg` | Stand, walk, look, shuffle, preen, stretch, float, eat, call, head turned |
| `gull_head_and_bill.jpg` | The head turned, preening, calling, eating, level in a bank; a close view; afloat |
| `gull_carrying.jpg` | The dispatch in the bill, standing, walking and on the wing |
| `gull_flock_one_draw_call.jpg` | Sixteen of the cheaper gulls as one mesh |
| `gull_first_person_bill.jpg` | The first-person bill |
| `gull_on_white.jpg` | New and old against a whitewashed wall |
| `gull_game_light.jpg` | Under the game's real sky light, including the chase camera's view |
| `game_on_the_nest.jpg`, `game_gliding.jpg`, `game_flapping_turn.jpg` | Mission 1 in the built game |
| `game_ambient_gulls.jpg` | Six gulls put into `Mission.ambient` by the screenshot script: three on the roof, three in the air |
| `game_wing_on_the_roost.jpg`, `game_wing_in_formation.jpg` | Mission 2: the Wing on the hotel roof, and on the wing |

For the game before, compare `docs/screenshots/2.1/07_wing_in_formation.jpg`.

## Interfaces

Unchanged for `game.ts`: `new GullModel()`, `root`, `pose(pos, yaw, pitch, anim, dt)`, `billPosition(out?)`,
`viewBeak()`; `MissionView`'s `snapshot`, `sync`, `headOf`, `revealForWarmUp`, `onEvent`, `dispose`.

New, in `src/gull/view/gullModel.ts`:

- `GullModel.watch(gull)`: the model reads from the game's gull what `pose` is not given. Every field is optional and
  checked: `pitch` (where it looks), `scouting`, `eatingTimer`, and for the flight engineer `roll` (rad, **positive is
  right wing down**; without it the bank follows the turn rate as before), `noise` (kept as `model.noise`, draws
  nothing yet), `airState` (a name containing brake, flare, hover or land spreads the wings; dive or stoop tucks
  them), and a call state (`calling: true`, a running `callTimer` or `call`, or a `callState` that is not idle).
- `GullModel.call(seconds)`: give the long call now.
- `GullAnim` has new optional fields: `roll`, `lookYaw`, `lookPitch`, `calling`, `eating`, `attentive`, `idle`,
  `idleT`. Existing callers need none of them.
- `PLAYER_BILL { yaw, pitch, holding }`: which way the player's bill points (set by `billPosition`), and whether it
  holds something (set by the mission view, so the gull does not preen with a dispatch in its bill).
- `GullFlock(capacity)`: `place(i, pos, yaw, pitch, anim, dt, scale?)`, `hide(i)`, `reset(i)`, `commit()`,
  `dispose()`, `mesh`.

For whoever fills `Mission.ambient`: the view draws the first 16, keeps each in its own slot by `id`, hides any beyond
450 m, and draws `calling`. An airborne gull's bank, pitch and speed are taken from its last two steps. A gull that is
not airborne stands on what is under it whether its `pos` is the middle of a 0.3 m ball (as the player's is) or the
spot it stands on, and floats if that is water.

Two one-line edits in `src/gull/app/game.ts`, both marked `// handoff: art`:

1. `this.model.watch(m?.gull);` in `renderFrame`.
2. In `onMissionEvent`, a `squawk` or `flock` sound with no position also calls `this.model.call()`, so the gull is
   seen to give the call that is heard.

One new test file, `tests/gull/gullView.test.ts`. No new dependency.

## How it was verified

- `npm run typecheck`, `npm run lint`, `npm test` (50 tests, 7 of them new: one mesh for the gull and one for the
  flock; both geometries well formed and the right size; every pose finite through a second of each state; the bill
  ahead of the body and pointing where it looks; the head turning before the body; the watched fields read and done
  without; flock slots drawn and hidden).
- The studio: every state above, looked at and reworked (the flap's timing, the brake, the stretch, the folded
  wing's white tips, the head's aim, the colours under the game's sky light).
- The built game (`npm run build`, preview on 5311, `tools/shoot.cjs` at 960 × 540): on the nest, flapping in a turn,
  gliding, with ambient gulls, the Wing on the roost, the Wing in formation, the signal call. Once more with
  `?quality=high` (cascaded shadows) at 640 × 360: the gulls draw and are lit correctly.
- The end-to-end suites were not run here; CI runs them on the branch.

## Left over at the end of round 1

Not started, by instruction:

- **Step 2, the people.** Done in round 2, above.
- **Step 3, the props**, **step 4, the effects**, **step 5, shadows and rim** for characters. `palette.ts` and the
  helpers in `shapes.ts` (`Parts`, `mergeColoured`) are there for them and unused so far.

Of the gull itself:

- At the default chase distance the gull is about 160 pixels across on a 720-line screen, and softer still on the
  Smooth preset's render scale. The model cannot fix that: the chase camera's owner might try 3.2 m.
- Only a software renderer was available. The ambient-occlusion pass (Ultra) and a real GPU were not seen.
- The wing stretch is both wings raised; a one-wing-and-leg stretch would be a better likeness.
- The others have one level of detail (3,100 triangles each). A far, coarser one would be cheap to add if sixteen of
  them ever cost too much.
- The open and the folded wing swap rather than fold feather by feather. It is over in a quarter of a second.

## For the owner to decide

- The mantle is a shade darker than a real herring gull's. Under the game's bright sky light the true pale grey read as
  white.
- The dark rim is on the player's gull only. It makes the gull read against white houses, and it is a small step
  towards a drawn look that the town does not have.
