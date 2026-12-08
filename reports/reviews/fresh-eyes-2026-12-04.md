# Gull Britannia: a fresh-eyes review, 4 December 2026

Reviewer: agent `critic`. No game code changed. Pictures in `docs/screenshots/review-1204/` (JPEG, 960×540, software
renderer; `-high` in a name means `?quality=high`). Steps files that took them: `tools/critic/`.

Pictures taken 4 December on the build of `e62606b`. Since then `main` has gained File 2's strike changes (a countdown
cue on the watch plate, marks where the Wing's drops will land, pennants at each end of the stretch by the stand, a
miss costing about 13 s). Everything said here about File 2 was seen before that change.

## The verdict

A stranger who gets past the first minute will finish File 1: it is short (an expert does it in two minutes, the clock
allows ten), the two ways through are clear once Borovsky is in view, and the end sheets are the best thing in the game.
The first minute is where they are lost: seven plates of HUD, a running clock, a ten-pixel marker and a pale gull on
pale walls, while they learn a flight model that slows to a near-stall and sinks the moment they let go.
What they will tell a friend is "a very funny idea, lovely writing, Dartmouth from the air is recognisable, but nobody
lives there": the town has its buildings, cars and bunting, and almost no people, and close to the ground it turns to
flat grey planes and crawling, noisy roofs.
The jokes they are promised in the dossier (the hand and the mackerel, the sugar, the samovar, the banner) are not on
screen, so the story is still read rather than seen.
It is a good game under a first-impression problem; the order below is the order in which a stranger meets it.

## The top fifteen, ranked by how much a stranger would notice and mind

Sizes: S under a day, M a few days, L a week or more. Backlog numbers are cited where an item overlaps one.

| # | Picture | Where | What is wrong | Why a stranger minds | Kind | Suggestion | Size |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `r1_05_prompt1_takeoff`, `r1_06_prompt2_steer` | File 1, the first 30 s | Seven plates at the first second (status, wind, courier clock, orders, prompt, radio, V/L hints). The ten-minute courier clock runs from the nest, through the flying lessons. "Face the yellow marker": the marker is a yellow diamond about 10 px high with no label. The gull, seen from above and behind, is pale on pale walls and all but vanishes | It looks like a cockpit before they can fly, a clock is ticking at them, and they cannot see either the thing they are told to face or themselves | Onboarding | Until the station roof: only the prompt and Mother. Start the courier clock at `m1.perched`. A marker three times the size with its distance beside it. A dark rim or soft shadow on the gull in the chase camera | S–M |
| 2 | `r7_01_embankment_bandstand_ground`, `h2_03_bayards_cove_ground-high`, `r3_06_butterwalk_air` | Everywhere, free flight most of all | A June Saturday with deckchairs, bandstand, bunting and period cars, and almost no one: three townspeople (one on the ferry) in about twenty town views. `src/render/population.ts` spreads 320 walkers (120 on the lower preset) over both towns' entire road network | A town without people reads as a model, not as 1967 Dartmouth; it also undercuts "to them you are just a gull" | Graphics, period, story in play | Concentrate people where a gull would be: the Embankment, the Quay, Duke Street, Bayard's Cove, the ferry queues, Kingswear's front. Sitters in the deckchairs, queues at the river boats, children, a dog. Three times today's count in those places | M |
| 3 | `r5_04_m3_low_tide_ledge`, `r2_02_gutter_sentry`, `r6_02_m5_opening`, `h2_02_boatfloat_air-high` | Quays, mud, roads, roofs | Ground near the eye is flat, even grey: the quay at Bayard's Cove from the gutter, the mud at low tide, the wide roads. Roofs in the foreground crawl with a fine noisy check (worst at dusk and night, `r6_04`), carry round pale blotches like spotlights, and chimneys are plain orange boxes | Roofs and quays are where the gull stands, so these fill the lower half of most frames | Graphics | Fade the roof courses to their mean colour where they get smaller than a pixel (the facade shader already uses `fwidth`); a broader, quieter weathering; setts that read at 20 m; sheen, puddles, weed and chains on the mud; caps and pots on stacks | M |
| 4 | Numbers below | Flight, all files | Let go and the gull slows to 26 km/h, just above its stall (22 km/h), and sinks. Speed and height are on two flap keys (W, Space) while the mouse looks; 17 keys in play. 180° takes 2.2 s. A stall costs 9 m | Arcade players expect to cruise hands off and turn briskly; this feels like work and ends in tumbles near roofs (the scripted player tumbled twice on the real town, never on the stand-in) | Flight | An "Easy flight" default: hands off holds the HUD's 13 m/s and level flight; one flap key; quicker turn at cruise; the present model as "Real gull" in settings | M |
| 5 | `r2_02_gutter_sentry`, `r6_01_m4_dusk_opening`, `r1_07_prompt3_flap`, `r4_06_higher_ferry_air` | Perches and openings | The camera on a perch looks the gull's way, not at what the perch is for: on the Custom House gutter ("right above the table") neither Borovsky nor the table is in frame. File 4's opening does not show S-197. The chase camera, against roofs, fills the frame with a chimney slab (`r1_07`) or loses the gull altogether (`r4_06`) | The key moments happen off screen; the player turns about hunting for the scene | Graphics, gameplay | Each perch gets a look direction at its subject; each file opens with a 3 s establishing view of its objective (skippable); pull the camera in front of a near wall rather than through it, and never lose the gull | S each |
| 6 | `r2_03_dispatch_taken`, `r2_04_wheelhouse` | File 1, dispatch in the bill, lunch not eaten | The marker and the orders' yellow ▸ stay on Lunch (the nearest chip, 19 m) while Mother says "Boat Float, the Dorothy May". `Mission.currentTarget()` takes the first active objective, and lunch comes before deliver. The best-scored route (the scripted unseen run) takes the dispatch first | The game's own pointer leads the player away from the drop at the tensest moment | Gameplay | With a mission item in the bill, point at its drop; make the prompt say where it goes, not "Set down" | S |
| 7 | `r3_02b_embankment_crop`, `h2_01_embankment_air-high`, `r4_02_bayards_cove_air` | North Embankment about (−255, 420); quay walls | A pale, untextured, lumpy surface rises through the pavement and road beside the Boat Float's arch, on both presets. Along the walls, pale blotches show through the water (also at Kingswear) | Broken geometry on the main promenade, in daylight, at roof height | Graphics (broken) | Clip the terrain under the Embankment's deck; darken or hide the foreshore under shallow water | S |
| 8 | `r4_03_kingswear_station_ground`, `r3_04_boatfloat_air`, `r1_08_hud_flight` | The river, the Boat Float | The water is one flat dark green with regular parallel ripples: no reflection of hills or houses in open water, no ring where a hull or wall meets it; at a swimming gull's eye it smears into grey-brown | Half of every river view, and the gull lands on it often | Graphics | Reflections of the shore and sky; contact foam at hulls and walls; vary the ripples; fix the grazing-angle smear | M |
| 9 | `r2_06_debrief`, `r5_01_m2_opening`, `r6_05_m6_approach` | Files 1 and 2; bubbles and radio | The friend's hand and mackerel are not built, yet the debrief says he "sent a mackerel"; the sugar, samovar, banner and File 2's lockdown are not built (`BEATS_NOT_YET`). Speech bubbles hang mid-sky with no speaker in view (twice). Coach and Mother say the same line at once in two plates (File 6) | The jokes the dossier sets up have no payoff on screen; a stranger reads the comedy instead of watching it | Story in play | Build the hand and the mackerel first (one prop, one animation, one line), then the samovar; give off-screen bubbles a name and an edge arrow; let the coach stay quiet when Mother covers it | M |
| 10 | `r5_02_m2_wing_over_parade`, `r5_02b_parade_crop` | File 2, the Embankment (seen before the strike changes) | The parade is twelve men in a 3 × 4 block (`m2.ts`), on a wide empty road, with a small stand; no band, no crowd, no flags on the route. None of the four Wing gulls was in frame with the leader | The campaign's set piece looks like a rehearsal | Gameplay, story in play | Forty men in two companies, a band at the head, a crowd behind ropes, flags along the route; keep the Wing in the camera's frame while formed up | M |
| 11 | `r2_01_south_to_cove`, `r4_06_higher_ferry_air`, `h1_03_sentry_close_chase-high` | Roads in both towns | Today's roads at today's widths: wide carriageways with dashed centre lines; the Higher Ferry approach with big arrows and hatching; the lane at Bayard's Cove in asphalt with a white centre line. Beyond E-7, which covers the Embankment only | They say "modern town" in nearly every aerial | Period | Narrow the town streets; setts or tar-and-chip on the quays and lanes; no lane markings in the old town; the ferry approach as a slipway and a queue | M–L |
| 12 | `r5_03_m3_opening`, `r6_01_m4_dusk_opening` | File openings | File 3 opens on File 1's roof, nest and view: the low tide it is named for cannot be seen. File 4's "dusk" is fair for 21.26 in June but has no warm or low light | Each new file should look new the moment it opens | Gameplay, graphics | Open each file somewhere that shows its premise (File 3 on the Boat Float wall above the mud); a warmer, lower sun for File 4 | S each |
| 13 | `r3_03_boatfloat_ground`, `r5_01b_van_in_roof_crop`, `h2_03_bayards_cove_ground-high` | At the gull's eye | A bicycle with bare ten-sided wheels; a tree that is a trunk and a few big flat leaves; a red van that appears to sit in a roof's eaves; the first-person bill a smooth yellow cone filling the bottom of the frame | The gull walks and stands at kerb height; this is where crude geometry shows | Graphics | A close-range pass on props within 5 m of perches and walking spots; a smaller, shaded bill (or none, with a setting) | M |
| 14 | `r1_04_ready_gate`, `h1_04_table_chase-high` | The interface; the cast | Menus are cream typewriter paper; the Ready gate and HUD are a dark modern sans-serif plate. The people are smooth vinyl toys with mitten hands; the town is textured and semi-real | Two looks in each frame makes it read as assembled rather than designed | Interface, graphics | One period HUD style (the dossier's paper and type on solid plates at 4.5:1); either more texture and detail on the cast or less noise on the town | M |
| 15 | `r1_02_title`, `r2_06_debrief`, `r2_07_review` | Title and end sheets at 960×540 | The title card is cut off: Free flight, Form 7G, Controls and Settings below the fold; five locked files in grey at 3.9:1. The debrief offers "On to the review" and "Skip to the review", which do the same (`EndOfFile.tsx`, `onward()`). The review's four buttons wrap and cover all but two score lines | Small, but the first and last screens should be faultless | Interface | Collapse the locked files to one line; drop the duplicate button; a two-column foot on the review | S |

## What is good, in one paragraph

The writing: the briefings, the intercepted report with Lt Voronova's minute, the debrief and the Committee's remarks
are funny, period and short. Floating bridge No. 7 in File 5's mist, the Royal Castle Hotel's gilt lettering, the
"H.M. CUSTOMS AND EXCISE" board, the "FISH AND CHIPS" fascia, TV aerials and red pots, the parked period cars, the
lit windows of File 6, and Southtown seen from the water (`r4_01`) all say Dartmouth. The stealth read at the table
(`h1_04`) is clear. Radio lines all keep under 140 characters.

## Period check

Five things in the pictures that do not say "1967" or "Dartmouth":

1. Wide carriageways with dashed centre lines and, at the Higher Ferry, big white arrows and hatching in queue lanes
   (`r2_01`, `r4_06`).
2. The lane at Bayard's Cove in asphalt with a white centre line (`h1_03`); the cove's quays and lanes were setts.
3. A row of identical pale three-storey blocks with a white hatchback beside them, west of the Embankment (`r2_01`):
   they read as later flats and a later car (inferred from the shape at this size).
4. The quays and the mud as blank, even grey planes (`r2_02`, `r5_04`): no setts, granite edges, bollards, chains,
   weed, nets, crab pots or boats on their sides.
5. The dark modern sans-serif HUD and Ready gate (`r1_04`, `r1_05`), against the dossier's typewriter paper.

Five things missing that would say it:

1. People in 1960s summer dress in numbers: holidaymakers on the Embankment, sitters in the deckchairs, a queue at the
   river boats' pontoon under a hand-lettered "Totnes" board (`r7_01` shows the empty chairs).
2. The Dartmouth Training Squadron: a grey frigate moored mid-river with the College's picket boats and whalers about
   it. Nothing naval is on the water in any picture, and nothing in `src` models it.
3. The Butterwalk as people know it: the 1635 timber front over its granite colonnade, readable from the pavement of
   Duke Street (`r3_05` shows no colonnade).
4. Enamel advertising and shop signs at eye height on Duke Street and Foss Street (tea, tobacco, ice cream, a garage's
   petrol pumps); today they are few and mostly fascia lettering.
5. A Brixham trawler or Dart crabbers alongside at Bayard's Cove with their gear on the quay: nets, pots, fish boxes.

## What the earlier reviews asked for that is still not done

From `research_notes/Game foundation review/` (design, engine, UX). Much was delivered: the input layer and tokens,
the Ready gate, the message bus and radio log, plates, the alert ladder and Compromised, ambient gulls and "just a
gull", the long call and kiting, the end-of-file sequence, Form 7G, assists, gamepad, baked collision, CI.

| Asked for | Where | State today |
| --- | --- | --- |
| Opportunities: sugar, the Brixham Lass's line, cap in the river, the mob (File 1); samovar, banner, paperweight, band, hat (File 2) | Design C1, C2; F3.2 | The baker's shout is built. Sugar, samovar and banner are written but not built (`BEATS_NOT_YET`); the rest not started. File 2 is still one route (backlog M2-5) |
| The exfil beat with the skipper: the hand and the mackerel | Design F4.3, top 15 #7 | Not built; the debrief describes it anyway |
| Gull verbs Swoop, Drop, Tug, Hitch, Loaf | Design B, top 15 #12 | Not built (`reports/agents/flight.md`) |
| Glance without steering | Design F1.3 | Not built: looking is steering |
| Navigation: compass ribbon, notebook map, landmark labels | UX H-7, H-8, top 15 #7 | An edge arrow and the place name on the HUD; no map, no compass ribbon. Mother's directions ("south along the river, past the ferry slip") assume a compass |
| Characters on SailSim's instancing, about 2,000 draw calls in File 2 | Engine R1 | Still open (backlog P-2) |
| Recorded gull calls and ambience | Engine S3 | All sound is still synthesised (not heard in this review) |
| Water contact and particles | Engine V4 | No contact foam at hulls or walls in any picture |
| Cold open on first launch | Design A1 | None: the title card is the first thing |
| The first ten minutes: one verb per beat, poop practised on the way | Design §6, top 15 #8 | Lessons are one at a time, but poop, eat, brake and dive are never prompted in File 1, and the tea route needs poop |
| Seen on a real graphics card | Engine R2; backlog E-23 | Still not; every picture here is software rendered |

## Numbers

The flight figures, the scripted player's File 1 timelines and the first-minute counts are in the notes below, under
"Flight figures" and "The first minute, counted". In brief: 3 clicks from title to flying; 87 words of briefing before
Begin; 7 plates at the first second; hands off the gull settles at 7.2 m/s (stall 6.2) sinking 0.72 m/s; 180° in
2.2 s at cruise; the Lower Ferry crossing takes 24 s at cruise; File 1's unseen route takes the scripted player 115 s
against a 600 s clock; 276 radio lines, the longest 131 characters.

## Broken outright

- Terrain pushing through the North Embankment beside the Boat Float's arch, about (−255, 420), on both presets
  (`r3_02b_embankment_crop`, `h2_01`).
- At (60, 70), named "Kingswear Station" by the HUD, large dark triangles across the road and pavement (`r7_03`):
  broken-looking; cause not identified from the picture.
- A red van appearing to sit in the eaves of a roof by St Saviour's at File 2's opening (`r5_01b`).
- The debrief's duplicate button ("On to the review" and "Skip to the review" do the same), `EndOfFile.tsx`.
- File 1's marker points to lunch while the dispatch is in the bill (`Mission.currentTarget()` order).
- Contrast: the locked files on the title card measure 3.9:1 (text 124,120,110 on 246,240,226); disabled, so exempt
  under WCAG, but they carry the only explanation of why the file is shut.
- No crash, no page error and no shader warning in any of the ten browser runs (each log grepped for
  `not valid|Shader Error|useProgram`: none).
- Stale notes, harmless to the player: fourteen radio lines in `story/m1.ts` and `story/m2.ts` say "Not yet wired"
  and are wired.

## Notes as gathered

(Pictures `r2_05`, `r4_05`, `r6_03`, `r7_02`, `h1_01`, `h1_02` were taken and are described below but were not kept,
to hold the set near forty.)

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
