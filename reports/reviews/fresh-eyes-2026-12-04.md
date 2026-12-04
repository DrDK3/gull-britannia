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

### Flight figures (`npx tsx tests/gull/flightmetrics.ts`, 4 December)

See the Numbers section.
