# Gull Britannia: a fresh-eyes review, 4 December 2026

Reviewer: agent `critic`. No game code changed. Pictures in `docs/screenshots/review-1204/` (JPEG, 960×540, software
renderer; `-high` in a name means `?quality=high`). Steps files that took them: `tools/critic/`.

*Work in progress: this file grows as the pictures come in.*

## Notes as gathered

### Story in play (from the source)

- `beats.ts` `BEATS_NOT_YET` lists seven beats in Files 1 and 2 that nothing plays: the File 1 mackerel and hand
  from the wheelhouse, the sugar, the File 2 banner (two beats), the samovar, Grushkov's tag, File 2's lockdown.
  The File 1 debrief still says "The friend at the pot sent a mackerel and no message": the player never saw one.
- The `when` notes in `story/m1.ts` and `story/m2.ts` still say "Not yet wired" for fourteen lines that are now wired
  (`beats.ts`). Misleading for the next writer, harmless to the player.

### The front door (run 1, default preset, 960×540)

- `r1_01_loading`: cream card, still bar, "about ten seconds". The title came up 26 s after the page was opened
  on this machine, with another agent's browser running.
- `r1_02_title`: the card covers the left 55% and is cut off at the bottom: Free flight, Form 7G, Controls and Settings
  are below the fold at 960×540; five of the six files read "finish the previous operation to open this file" in grey
  at 3.9:1. Behind: a distant aerial of Dartmouth, the College on the skyline. Nothing in it says occupation or 1967.
- `r1_03_briefing`: 87 words before Begin, fine; the fourth order is cut by the sticky footer at 960×540.
- `r1_04_ready_gate`: the first sight of the game world is a featureless slate roof filling the lower 60% of the
  screen, the gull about 30 px tall in a nest. A big grey box at right (a chimney stack or gable wall) in blotchy
  noise. The gate card is a dark modern sans-serif plate; the menus are cream typewriter paper: two design languages.
- `r1_05_prompt1_takeoff`: seven plates on screen at the first second (beak and status, wind, courier clock, orders,
  prompt, radio with its V/L hints). The ten-minute courier clock is already running while the player is being taught
  to take off (`m1watch.ts`: COURIER_BACK counts from the operation's start, tutorial included).
- `r1_06_prompt2_steer`: "face the yellow marker": the marker is a yellow diamond about 10 px tall over a chimney,
  with no label or distance beside it. The gull, seen from above and behind, is pale on a pale pink wall and
  nearly vanishes (crop checked at 3×).
- `r1_07`: a red chimney stack fills a 70×110 px slab at the left edge, the camera all but inside it.
- `r1_08`: after a scripted glide the gull sat on the river (Height 0 m, 0 km/h, "The River Dart"). The water is a
  dark green plane with regular parallel ripples, no reflection of the hills. The radio's first line stayed up long
  after the take-off; "Airborne" came some seconds after the gull was airborne.

### File 1 at its key moments (run 2, posed: the gull placed, the rest as the player sees it)

(The radio box in these shows Mother's first line throughout: an artefact of posing with the clock stepped, not a
fault.)

- `r2_01_south_to_cove`: over the Embankment at 31 m heading south. Reads as a hillside town of slate roofs; good.
  But on the right a wide modern road with dashed centre lines curves past a row of identical pale three-storey
  blocks that read as 1960s–70s council flats, with a modern white hatchback.
- `r2_02_gutter_sentry`: on the Custom House gutter, the place the story calls "right above the table". The default
  view looks east over the river: Borovsky is not in the picture, nor is the table. Bayard's Cove below is a flat,
  even grey plane with a lamp, one gull and the *Brixham Lass*. No people, no setts readable at this distance.
- `r2_03_dispatch_taken`: on the quay by the table. Close to, the Custom House has a lettered "H.M. CUSTOMS AND
  EXCISE" board and panelled green doors (good). The setts are a regular brick-grid texture that reads as modern
  block paving. A guard stands in the left foreground: chunky, low-poly, peaked cap, toothbrush moustache. The
  dispatch is not visible in the gull's bill at this size (gull about 30 px). The prompt offers "E Set down
  courier's dispatch", not where to take it. **The orders panel keeps Lunch as the active order (yellow ▸, 19 m)
  with the dispatch in the bill; the marker leads to the chips, not the boat.**
- `r2_04_wheelhouse`: on the *Dorothy May*. The Boat Float's dinghies are plain hull shapes with flat tops; they sit
  on a water plane with no contact ring, wake or reflection. A red kiosk on the far quay (good).
- `r2_05_intercept`, `r2_06_debrief`, `r2_07_review`: the best-made screens in the game. Two faults: the debrief's
  foot has both "On to the review" and "Skip to the review", which do the same thing (`EndOfFile.tsx` `onward()`
  when there is no epilogue); at 960×540 the review's four buttons wrap to two rows and the sticky foot hides all
  but two lines of the score.

### Free flight, batch A (run 3, Breeze, first person on the ground, chase camera in the air)

- `r3_01` (not kept): the first-person camera was still easing down from the title's flyover 16 s after the switch
  (a frame is about a second here), so the "ground" shot came out as an aerial. An artefact of the slow renderer.
- `r3_02_embankment_bandstand_air` and the crop `r3_02b_embankment_crop`: **on the North Embankment at about
  (−255, 420) a pale, untextured, lumpy surface rises through the pavement and the road between the kerb and the river
  wall**, and a pale skirt shows in the water along the wall's foot. Plain at roof height, in daylight, on the main
  promenade. Otherwise: period cars and a blue lorry, bunting round the bandstand, lamps, a planted garden. No people.
- `r3_03_boatfloat_ground`: eye height on The Quay. A road with double yellow lines, railings, a lamp, the hotel
  front at right: fine. Close to the eye, a parked bicycle's wheels are bare black ten-sided hoops with no spokes,
  and a boat in the Float reads as a tan slab hanging behind the railing. The first-person bill is a tall yellow
  cone at the bottom of the frame (reads as a banana).
- `r3_04_boatfloat_air`: the Boat Float's dinghies are one hull shape, repeated, nose to the wall all round; the
  water is one flat dark green with no reflection or contact at the hulls.
- `r3_05_butterwalk_ground`: by the Butterwalk at eye height. A dark wavy seam snakes across the road surface; the
  road is a wide, plain grey area with no texture; no colonnade of granite pillars reads from here. No people.
- `r3_06_butterwalk_air`: the Royal Castle Hotel is good (castellated, gilt lettering, bay windows) and the jettied
  gables behind read. The junction in front is far wider and emptier than Duke Street and the Quay were. No people.
- Free flight has the town's vehicles but, in these six views, not one pedestrian.

### Free flight, batch B (run 4)

- `r4_01_bayards_cove_ground`: at the water's edge below Bayard's Cove, looking down river along Southtown. The best
  view in the set: colour-washed houses stepping up a wooded hill, plainly Dartmouth. The foreshore under them is a
  uniform grey band with a sawtooth outline; no weed line, no steps, no boats drawn up.
- `r4_02_bayards_cove_air`: Bayard's Cove from 13 m. A K6 kiosk and a striped barrier pole say "occupied town" in a
  small way. The quay is a blank pale plane. **Pale blotches show through the water along the quay's foot** (also in
  `r3_02b` and `r4_04`): the foreshore under shallow water reads as white stains.
- `r4_03_kingswear_station_ground`: the spot chosen was water, so this is what a swimming gull sees by the Royal Dart
  Hotel: the water at eye level is a blurred grey-brown smear with no ripple or reflection, against a flat cream wall
  and a ribbed blue wall. A gull spends real time on the water (Mother has a line for it); this is its worst view.
- `r4_04_kingswear_station_air`: Kingswear from 15 m: the Royal Dart Hotel, the covered pontoon, the Lower Ferry
  float with a car and a figure. Reads. The station's canopy and the train are hidden behind the hotel from here.
- `r4_05_higher_ferry_ground`: swimming off the Higher Ferry slip: ripples, a river boat, moored yachts as white
  dashes, a hill of identical round tree crowns. Acceptable.
- `r4_06_higher_ferry_air`: at 20 m over the slip the frame is half filled by a flat salmon-red plane (a roof) with
  blotchy texture, and the road beside it carries large white arrows and hatching: a modern ferry-queue layout. **The
  gull is not in the picture** (only the white landing ring on the roof): the chase camera was close against the roof.
- Mother and the coach repeat in free flight: "Wind enough to kite…" was on screen in five of the twelve shots.

### Files 2 and 3 (run 5)

- `r5_01_m2_opening`: File 2 opens on a dark slate ridge by St Saviour's. A speech bubble, "Magnificent. The finest
  garrison in Devon.", hangs in the middle of the sky with no tail and no speaker in view (seen again in `r5_04`;
  they are anchored to a person each frame, so on a slow machine this may be a first-frame artefact: check on a card).
  At the right edge a red van appears to sit in the eaves of the roof (`r5_01b_van_in_roof_crop`): the slate plane cuts
  through its body.
- `r5_02_m2_wing_over_parade` and `r5_02b_parade_crop`: over the South Embankment at 10 m, the Wing signalled ("4 gulls
  on your wing"). The parade is about a dozen soldiers in two small knots on a wide, empty road, and a little stand
  with a striped awning. **For the set piece of the campaign it is thin**: no band, no crowd lining the road (one
  passer-by), no flags along the route, and none of the four Wing gulls is in the frame with the leader.
- `r5_03_m3_opening`: File 3 opens on the same roof, the same nest and the same view as File 1. The low tide that the
  file is named for cannot be seen from it.
- `r5_04_m3_low_tide_ledge`: on the ledge under the Embankment wall at low water. Half the frame is a flat, even
  dark-grey plane (the mud): no sheen, puddles, weed, chains, or boats on their sides in view. The gull stands on a
  thin white line. Another unattributed bubble: "Gentlemen. No. 4 Section. Thirty-first of thirty-one."

### Files 4 to 6 (run 6)

- `r6_01_m4_dusk_opening`: File 4, "21.26", dusk at Sandquay. The sky is a bright blue with sunlit clouds; only the
  roof is darker. That is fair for 21.26 in June (sunset is about 21.30), but nothing warm, low or long in the light
  tells a stranger it is evening. S-197, the reason for the file, is not identifiable from the opening: a
  long thin jetty with a box on it and the yellow marker. The flat roof in the foreground crawls with a fine noisy
  check (also on the slate in `r5_01`, `r6_02`, and the red roof in `r6_03`).
- `r6_02_m5_opening`: File 5, 06.44, mist. Floating bridge No. 7 with its cabin, ramps and the black staff car aboard:
  the most period-true thing in the set, and the mist suits it. The roof ridge in the foreground is a coarse black and
  grey speckle that dominates the lower half of the frame.
- `r6_03_m5_approach`: over the hotel's red hipped roof towards the ferry. The roof's texture is a dense, noisy red
  speckle; the approach road beyond has broad modern white lane markings in sweeping curves.
- `r6_04_m6_night_opening`: File 6, 22.45. Lit windows across the town: good. The mid-blue sky is right for late June
  twilight. The flat roof at the gull's feet is speckled with warm tan dots in a grid, which reads as noise. The
  file opens with "ALERT: SEARCHING" already on the clock plate, and the first order is 724 m away.
- `r6_05_m6_approach`: the Colonel's block and the College lit at night: atmospheric. The ground between is a dark,
  noisy speckle. Coach and Mother say the same thing at once, in two plates ("After dark, fly low. Against the water
  you are nothing…" / "Against the sky you are a shape. Against the water you are nothing. Be nothing.").

### The higher preset, File 1 (run H1, `?quality=high`)

- `h1_01_south_to_cove-high` against `r2_01`: hard to tell apart at 960×540. Edges are a little cleaner; the town,
  the water and the trees are the same. The higher preset does not change what a stranger thinks of the look.
- `h1_02_clerk_face_first-high`: eye height on the South Embankment by the clerk's bench. The clerk is below the
  frame (the eye sits under his knee); what fills it is a wide, empty road, a white dashed centre line, one woman in
  red on the pavement, and the bill.
- `h1_03_sentry_close_chase-high`: in the lane at Bayard's Cove: a "FISH AND CHIPS" fascia in blue with lettering
  (good). The lane is asphalt with a modern dashed white centre line.
- `h1_04_table_chase-high`: the stealth read at its best: "? ALERT: SUSPICIOUS" banner, a "?" over the guard, "Hm? You
  again." in a bubble, the dispatch a pale square on the table. The guard shooing, close to: a smooth vinyl-toy
  figure with mitten hands and a peaked cap (crop checked). It reads, and it is a different art style from the
  textured, semi-real town behind him.

### The higher preset, free flight (run H2)

- `h2_01_embankment_air-high`: **the lump on the North Embankment is there on the higher preset too**, beside the
  Boat Float's arch, with the pale band in the water along the wall. The parked period cars along the Embankment are
  a pleasure.
- `h2_02_boatfloat_air-high`: chimney stacks are plain orange-red boxes, large and flat-faced at 10 m; the slate
  roof carries round pale blotches like spotlights (the weathering pattern), seen too on the nest roof in `r1_04`.
- `h2_03_bayards_cove_ground-high`: eye height on Bayard's Cove: setts, the river wall, colour-washed fronts with TV
  aerials and red pots. The nearest tree is a trunk with a few big flat polygon leaves. A good picture with no one in
  it.
- `h2_04_kingswear_station_air-high`: the Lower Ferry float under tow, Kingswear behind it: the Royal Dart Hotel, a
  red-brick block, palms. The float's wake is a broad pale smear. One of the better views.
- (h2_05, the river at the Higher Ferry, not kept: water and moored yachts, nothing new.)

### On the pavement (run 7, first person, default preset)

- `r7_01_embankment_bandstand_ground`: on the North Embankment road, looking at the bandstand. Deckchairs in stripes,
  flower beds, palms, the bandstand's dome: the right furniture for a resort in 1967. The lower half of the frame is
  an untextured grey road and the first-person bill is a smooth yellow cone (a banana). No one is in the gardens, on
  the deckchairs or on the pavement on a June afternoon.
- `r7_02_boatfloat_north_ground`: swimming in the Boat Float (the point was water). The best close view in the set:
  clinker-free but well-shaped hulls with sheer and rubbing strakes, real reflections in the water, the stone wall and
  railings. One boat's cabin is a plain tan box.
- `r7_03_kingswear_platform_ground`: at (60, 70), which the HUD calls Kingswear Station, the gull stands on a roof or
  bank 8 m up. **Large dark blue-black triangles lie across the road and the pavement** in front of a long, plain
  white wall of identical windows. I cannot tell from the picture whether they are a roof seen edge-on, shadow, or
  broken ground; whichever, they look broken. The station is not in view from the place named for it.
- (r7_04 not kept: the river again.)

### Flight figures (`npx tsx tests/gull/flightmetrics.ts`, 4 December)

| Measure | Value |
| --- | --- |
| Hands off, view level | 7.2 m/s (26 km/h), sinking 0.72 m/s, 10:1 |
| Best glide | 11.4:1 at 10.5 m/s, view 5° down |
| Stall speed / cruise the HUD names / flap top speed / dive top | 6.2 / 13 / 18.3 / 32 m/s |
| 180° turn at 13 m/s, flapping | 2.2–2.4 s, radius 11 m, 65° bank, ends at 18 m/s |
| 180° turn gliding from 8 / 13 / 20 / 28 m/s | 1.9 / 2.1 / 2.35 / 2.4 s; radius 4 / 6.5 / 12 / 17.5 m |
| Climb flapping for height / flapping for speed, view 20° up | 4.1 / 5.9 m/s |
| Stall (pulled up hard, no flap) | recovers 0.8 s after levelling, loses 9.4 m |
| Brake 15 → 4.5 m/s | 1.1 s, 10 m |
| Take-off, still air | 3.2 m after 1 s, 5.9 m after 2 s |
| Swoop, 45° dive 2 s then zoom | loses 29 m, regains 21 m (73%) |
| Crossing the river at the Lower Ferry (about 310 m) | 43 s hands off, 24 s at the HUD's cruise, 17 s flapping flat out |
| Nest to Bayard's Cove (about 240 m) | 33 s hands off, 18 s at cruise, 13 s flapping |

File 1 flown by the scripted player (`tests/gull/m1pilot.ts`, scratch logger, deleted): the unseen route takes
115 s on the real town (gutter at 43 s, a 7 s window at the river wall, snatched at 62 s, delivered at 101 s, chip at
111 s); the tea route 96 s, **with two tumbles on the real town and none on the stand-in**. The courier's clock is
600 s. A stranger has five times what an expert needs, which is right for a first file.

Judgement. The numbers are a faithful herring gull and a sensible point mass. Against arcade birds (the eagle in
*Assassin's Creed*, the birds of *Flock!* and *Aery*, the gull in *Untitled Goose Game*'s cousin genre) the gap is the
resting state: let go and this gull slows to 26 km/h, a whisker above its stall, and sinks; to hold height the
player must keep a second key down, and speed and height are on two different flap keys (W and Space) while look is
on the mouse. Arcade birds hold a comfortable cruise hands off and give one "flap" verb. The turn (2.2 s for 180°)
is real-bird slow; arcade birds turn in about 1–1.5 s at cruise. A stall costs 9 m, which near the roofs of a town is
a tumble. The model is good; the defaults ask a lot of a stranger's left hand. 17 actions have keys in play (look,
W, S, A, D, Space, Shift, R, T, Q, E, F, G, Y, C, and the app keys).

### The first minute, counted

| Measure | Value |
| --- | --- |
| Clicks from the title to flying | 3 (File 1, Begin operation, Click to fly or Keyboard only) |
| Time from Begin operation to the Ready gate | 1.1 s here (shots log); load to the title 20–30 s on this shared machine |
| Words before the player may act | title card about 120 (most of it the five locked files); briefing 87 (full dossier 260 more); Ready gate 41 |
| Plates on screen at the first second of play | 7 (status, wind, courier clock, orders, prompt, radio, V/L hints) |
| Tutorial prompts in File 1 | take off, steer, flap, land, look, tag, snatch. Not taught by a prompt: poop, eat, brake, dive, the long call |
| Briefings, short and orders | 87 to 93 words each file; full dossiers 224 to 279 words |
| Radio lines | 276 in all; none over 140 characters; 12 over 120; longest 131 (`m4.start`) |
