# Brief: the picture, the roofs a file opens on (agent leads)

Read `CLAUDE.md` in full ("A matt surface takes no mirror of the sky", "A shader that does not compile fails
silently", "A number that is not a number is a black speck on every preset and was a blank screen on Ultra",
"The camera collides with the height grid", "Dartmouth station is the booking office of 1967, and File 1's first
landing is on its roof", "A delivery lands", "Holding `{land}` never climbs, and never chooses a head", "After the
lessons the plates arrive one at a time" and "Messages run on the frame clock" bind every line you write), then
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds; its
list of the owner's requests is history), then `reports/agents/proof.md` (all of it: it is why you are here; its
sections 2, 4, 5 and 6 name your work and its section 7 is how a frame's cost is measured), `patina.md` (the
sitting that wore the roofs), `paving.md` and `swatch.md` (how the ground close to was made, and what its
textures are), `portrait.md` (the gull seen close from the chase camera) and `budget.md`, then
`docs/perf/budget-after.md`, and the code: `src/render/fabric/roofs.ts` (all 415 lines), `src/render/dart.ts`
(where a roof's faces are pushed: `ROOF.flat`, `flatOn.kind`, `roofSeed`), `src/render/station.ts` (the roof and
its flat), `src/render/landmarks.ts` and `src/render/landmarks67/surfaces.ts` (how a landmark's roof is
coloured), `src/render/fabric/listed.ts` (`BANK_FLAT`), `src/gull/view/chaseCam.ts` (all 314 lines),
`src/gull/view/gullScene.ts` (`updateCamera`, the perch's turn, `PERCH_TURN_S`), `src/gull/game/gull.ts`
(`look`, `faceSubject`, `FACE_PITCH`, the landing), `src/gull/game/mission.ts` (`addPerch` and its `look`,
`findPerch`, `gateView`), each file's opening in `m1.ts` to `m9.ts` and `free.ts`, and the prompt's place in
`src/gull/ui/` (`App.tsx`, `gull.css`). The tests: `tests/gull/camera.test.ts`, `besidecamera.test.ts`,
`cameraLean.test.ts`, `roofLanding.test.ts`, `landhold.test.ts`, `delivery.test.ts`, `m1take.test.ts`,
`perchtoast.test.ts`, `photographs.test.ts`, `finish.test.ts`, `station67.test.ts`, `roofs12.test.ts`. The
tools: `tools/cinema/frames.cjs` (read its header), `tools/proof/times.cjs` and `motion.cjs` (read their
headers). Then this brief.

- Branch: `agent/leads`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D591 to D596. Build what you recommend and record each as open.
- The owner's words, 26 December, standing over everything drawn since: "From here on out, I need you to Achieve
  the highest possible graphical fidelity within the capabilities of available free development technologies and
  practical target hardware. The graphical ambition should be comparable to a modern, premium independent game.
  Prioritise photorealistic and cinematic presentation. Do not default to cartoon graphics or generic low-poly
  scenery simply because they are easier to generate."
- Others at work while you are: `farwood` (the far woods: `src/render/trees.ts`, `src/render/green/`) and `skies`
  (the clouds: `src/gull/view/skyDome.ts`, `cloudShade.ts`, the cloud numbers of `skylight.ts`, the cloud lines of
  `skyIn` in `src/render/water.ts`; it reads `gullScene.ts` where the sky is set and drawn, and you change only
  that file's camera). The shop windows (`src/render/fabric/goods.ts`, `shopWindow.ts`, the shop floor of
  `facade.ts`) were merged on the branch you start from and are nobody's now: leave them as they are.

## Why

The second review of the whole picture (`reports/agents/proof.md`) ranked this fourth of what still says
"computer picture", and it is the first thing a player sees of four files:

> 4. **Flat roofs and leads at the openings.** 02, 18, x2 and File 1's first landing: the player's first sight of
> three files is a fifth to a half of a screen of blank grey.

and, in motion (its section 4):

> **The first landing looks at nothing.** On the station's roof, frames 18 to 26 (four seconds), the camera looks
> straight down at bare lead while Mother says to look south: the screen is flat grey, with the gull's head at
> its foot. The pilot was still looking down at its perch, as a player who has just landed on it is.

and, with the interface on (its section 5, the backlog's B-30):

> Standing on a perch, the prompt covers the gull (`h1`, `h3`): the bird is behind "On foot. Hold W".

Look at `docs/screenshots/proof/pair_02_ultra.jpg` (File 1's nest: a grey sheet with two wide dark seams and a
few white splashes, across the whole foot of the frame), `pair_18_smooth.jpg` (File 4's roof: a plain dark grey
with ruled lines and a plain cream band for a parapet, half the frame) and `motion_m1.jpg` (frames `m1_018` to
`m1_024`: the station's roof fills the screen, flat grey, with a white ventilator and the top of the gull's head).
A stranger judges the game in those seconds.

## What the code says today (checked by the lead on 29 December; check each again before you lean on it)

- **Where the files open.** File 1: the nest at `M1.nest` (−297, 303), "on a flat roof above the South
  Embankment, looking north to the station"; its first landing, where the lessons end, is `M1.stationRoof`
  (−277, 372), and File 2 starts there (`M2.spawn`, (−277, 365)). File 3: the bank's lead flat (`BANK_FLAT`,
  3.4 by 1.7 m, `src/render/fabric/listed.ts`). File 4: `M4.roof` (−305.5, 1150), "the hotel at Sandquay (the
  officers' mess), its flat roof". File 5: the roof of the inn by the Higher Ferry (`M5.inn`). File 6: the Royal
  Castle Hotel's roof (`M6.hotel`, (−375.2, 390.1)). The lead has not looked at where Files 7, 8 and 9 and free
  flight open: you do (step 1).
- **An ordinary flat roof is already painted by rule.** `ROOF.flat` with a covering from `FLAT` (felt, lead,
  asphalt, chippings, tarred; `flatKind` chooses by the building's number) in the roof's own frame (`flatFrame`:
  along its longest wall and across it). The shader in `roofs.ts` draws asphalt in bays, felt in strips, a patch
  or two of new felt, where the water stands, the gutter's side, the upstand round the edge, grit, moss in the
  corners and what gulls leave; an older branch below it ("Flat: felt in strips of 0.9 m, or lead with a roll
  every 0.7 m") still draws some roofs. So "blank grey" is not everywhere: find out which branch, or which
  landmark's own plain material, draws each roof a file opens on, and why it comes out blank from 2 m (the
  rule's scale may be right for 60 m and empty at the chase camera's distance; a landmark's flat "keeps its own
  colour").
- **The station's flat is one box in one colour.** `src/render/station.ts`: "The roof: hipped, slate, cut off
  level for the ventilators; lead on the flat", a box 0.05 m thick in the file's `LEAD` colour, with two louvred
  ventilators "clear of the middle (where a gull lands: `M1.stationRoof`)".
- **The camera on the ground.** `chaseCam.ts`: `GROUND_BOOM = { dist: 2, up: 0.22, least: 1.3 }`, and `groundAim`
  aims "nearer her and lower, at her feet's height, so that she sits a little below the middle of the picture and
  not at its foot, where the radio is". The look itself is the gull's (`Gull.yaw`, `Gull.pitch`: game state, set
  by `Gull.look` from the player's mouse, stick or keys, held to ±1.48 rad). A gull that settles on a perch which
  has a `look` (the fifth argument of `Mission.addPerch`: "what it is there to watch") turns to it once
  (`Gull.faceSubject`, pitch held to `FACE_PITCH`, −0.75 to 0.35 rad), and the view follows over `PERCH_TURN_S`
  (0.9 s; a cut under reduced motion), "after that the player's look is the player's own". File 1's `station`
  perch is added without a `look`.
- **The prompt.** A lesson's or a file's prompt is a plate in the middle of the lower screen; at 960 by 540 it
  lies where the ground camera puts the standing bird.

## What to build (in this order, a commit for each, looked at each time)

1. **Look first, and rank.** For every file (1 to 9) and free flight: the first sight under the Ready card (the
   gate's view), the first second of play, and the first landing the file asks for, each from the chase camera
   as the game gives it, on Balanced at 960 by 540, with the interface off and on. File 1's first landing is
   played with a player's inputs (`tests/gull/pilot.ts` shows how; `tools/proof/motion.cjs` made the review's
   strip), looking at the perch as a player who is told "look at the roof to land" does, not by placing the
   camera. Add your eyes to a frames file of your own (`tools/leads/frames.json`, read by
   `tools/cinema/frames.cjs`), so that the lead can take the same pictures. Rank what you see by how much of the
   screen it is and for how long; commit the list with its crops (`docs/screenshots/leads/`, JPEG, small) before
   a line is changed.
2. **The roofs under the gull, close to.** In the shaders that draw them and nowhere else: no new mesh, no new
   draw call, nothing that stands up from the roof (a perch takes its height from the bake, and you bake
   nothing). What a lead flat, a felt roof and an asphalt roof of 1967 look like from a gull's height on them,
   by kind:
   - *Lead:* bays between wood-cored rolls about 0.6 to 0.7 m apart running with the fall, a drip (a step) across
     every 2 to 2.5 m, each roll with a lit side and a shaded side by where the sun is (the roll is paint: its
     shade is drawn, and goes soft under cloud), the dull grey of old lead with paler runs below each roll's end
     and each drip, a lapped flashing at the upstand, silt and a green line where the water runs off.
   - *Felt:* strips with lapped, sealed joints, mineral grit that catches a low sun, blisters, a patch with its
     tarred edge, the tar fillet at the upstand.
   - *Asphalt:* its bays and their joints, fine crazing close to that is gone by 10 m, the paler worn path where
     a man walks to the tank or the flagstaff, the darker skirt at the edge.
   - *On all of them:* where the water stands (wet, it is the only thing on the roof that shines: see the matt
     rule in `CLAUDE.md`, and `uWet`), moss and lichen in the corner the sun does not reach, what gulls leave
     below where a gull would sit (the nest's rim, a chimney, the parapet), a feather or two never (it would be
     a mesh).
   Every mark has a size that reads at 2 m and fades to its mean tone before it can shimmer at 60 m (the file
   already does this with `aaLine`, `keep` and `fwidth`: do as it does, and look at a roof from the air in motion
   before you believe a still). The roofs a file opens on come first; the rule is for every flat roof of its
   kind, so look at the town from the air afterwards (the review's frames 01, 04 and 15) and show it has not
   turned into a pattern.
3. **The station's flat, and any other landmark's roof a file opens on,** which the roofscape's shader does not
   draw: bring it to the same picture by the cheapest honest means (the landmark's own material can carry the
   same paint; a new program is the last resort: the `gate` suite's title on Smooth stands at 53 programs of
   56). File 4's parapet is a plain cream band half a screen wide in `pair_18_smooth.jpg`: its top and inner face
   want a coping's joints, a drip's stain and the roof's flashing against it, in paint.
4. **The first second after a landing.** A player who has just landed is looking down at the perch, and the
   screen is roof. Mother then says where to look. Make the first sight after the feet are down the town, not
   the roof: your choice of means, recorded as a decision. The lead's reading of the code is that the cheapest
   is the one already there (a perch's `look`: File 1's station perch has none, and Mother's line names what to
   look at), and that a general rule (any landing with the look far below the horizon is brought up towards it,
   once, on arrival) is larger and touches every scripted flight. Whatever you choose:
   - the player's own look wins at once and for good: an ease is only an offset that shrinks, as the perch's
     turn is, and after it "the player's look is the player's own";
   - under reduced motion it is a cut, or nothing;
   - it never takes the eye off the thing the player came down for: a delivery's standing place, the thing to
     snatch beside the feet (`tests/gull/delivery.test.ts`, `m1take.test.ts`), a guard being scouted; show the
     first second after each of those landings too;
   - if it changes game state (`Gull.pitch` is game state) it is deterministic and tested in `tests/gull/`, and
     every scripted flight still passes: say which you ran. If it is the view's alone it changes no test of the
     game.
5. **The prompt and the bird (B-30).** At 960 by 540, standing, the lesson's prompt lies over the gull. Move the
   plate or the bird, not both: the plate a little lower or to one side while she is on her feet, or the standing
   camera a little higher. Plates may not overlap, the radio keeps its place, HUD text keeps its size and its
   solid plate (`CLAUDE.md`, rule 5), and telephones have their own layout (`glass.md`): check 960 by 540,
   1280 by 720, 667 by 375 and 844 by 390, and run the `layout` suite once at the end
   (`npm run e2e -- --only layout`; one browser at a time).

## What it may cost

- **Nothing a software renderer can measure at the twenty frames of the review**, and you say what it costs at
  your own frames, where a roof fills the screen: time your branch against the build you began from with
  `tools/proof/times.cjs`, turn about, four readings a frame, on Smooth and on Balanced, after steps 2 and 3. A
  roof that fills half the screen pays for every pixel of its paint: over 5 per cent at your own frames on
  Smooth, give it back (fewer noise readings beyond 10 m; the near detail behind the distance fade the file
  already has) and say what you gave.
- **No new draw call, no new pass, no render target, no download.** A texture the roofs' program does not
  already read costs a unit and a look at the `gate` suite: say what it buys before you add it.
- The `budget` suite's caps stand; no cap is raised without the figures and the reason.

## What you must not change

- **Anything solid.** No height, no upstand, no kerb, no ventilator moved: the perches, the nest, the bank's
  flat and File 3's sight lines stand on the bake. The lead's trial bake after you must change no cell and no
  list.
- **The chase camera in the air**, and the ground camera's place for a walking gull beyond what step 5 needs
  (`tests/gull/camera.test.ts`, `besidecamera.test.ts` and `cameraLean.test.ts` hold it: a test changed is
  changed because the rule changed, with the reason in your report).
- **The end sheets' photographs** (`tests/gull/photographs.test.ts`): a print must still look at something.
- **Other agents' ground** (above), the light's table, the weather a file is given, the order of drawing.
- **No word of the player's text** unless step 4 needs Mother's line to agree with where the camera now looks;
  then `tests/gull/story.test.ts` and `text.test.ts` after it.

## What to hand back

`reports/agents/leads.md`: the ranked list of step 1 with its crops; what you built for each step and what you
tried and took out; before-and-after pairs at the same eyes on Balanced, Smooth and Ultra, at noon, at dusk
(File 4), at night (File 6), wet, and with the interface on (in `docs/screenshots/leads/`, JPEG, small); a strip
of File 1's first minute played by a player's inputs, before and after (the review's `motion_m1`); the town's
roofs from the air before and after; what a frame costs by `tools/proof/times.cjs` on Smooth and Balanced at the
review's twenty frames and at your own, with how busy the machine was; the `budget` and `gate` suites before and
after; a test of your own (`tests/gull/openingRoofs.test.ts`: whatever of your rule can be held without a
graphics card: that every file's opening roof is drawn by a rule that knows its covering, that every constant
handed to a shader is a finite number, and the camera's rule of step 4); what is left, in the order a player
would notice it; your decisions D591 to D596 as open rows for the lead; every `// handoff:`; and at the foot a
paragraph for `CLAUDE.md`.

If time runs short: File 1's nest and File 1's first landing (the roof under the gull and the first second
after the feet are down), on all three presets, pictured, timed and pushed, are worth more than every step half
done.
