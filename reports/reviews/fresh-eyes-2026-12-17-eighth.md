# The eighth fresh-eyes review: File 8, the three endings, the hazards, the owner's rows of 16 December, and going home (17 December 2026, agent critic8)

Branch `agent/critic8`, from `lead/round5-start` (ecade92: `main` a09d878 with agent `coachwork` merged as handed back, not yet verified or baked by the lead). Built once into this worktree's `dist/` and served at the root on port 4295. No game code was changed. Pictures are in `docs/screenshots/review-8/` (960×540, JPEG at quality 85, SwiftShader). Pieces whose name starts `h` were taken on the higher preset (`?quality=high`), `w` at 1280×720 on the default preset, and the rest on the default (performance) preset; a picture under a seventh-review name sits beside its old one in `docs/screenshots/review-7/`.

The reader I had in mind: somebody who has lived in Dartmouth for years, was sent the link with the owner's one-minute film, and has never played a game like this. They know every roof. They do not know what "{scout}" means.

## How the numbers and pictures were got

- **Pictures**: `tools/review8/mk.cjs` writes the step files, `tools/review8/run.sh` runs them one browser at a time (it waits until no browser has run on the machine for 20 s). The page helper is the fourth review's (`tools/review8/helper.js`, unchanged).
  - Pieces `a` and `f` (first impressions) play as a stranger through real key events, with the game held still and stepped at 60 Hz from the page.
  - Every other picture is **posed**: a file is opened, its clock run, and a free camera put where its step says (an eye 1.8 m over the ground, or a height above the datum), or the gull stood where the file sends it (File 8's rooms). Pictures of the town are taken in free flight, so their HUD says "Survey 0 of 22" and the gull's own height.
  - `S.street` (new) moves an eye picked from the map to the nearest open ground within a few metres, so that it is not inside a wall; three cameras still missed (said where).
- **Play numbers** come from two scratch Vitest probes on the real, baked town (deleted before every commit; their output is in the scratch directory):
  - *The literal stranger* is `tests/gull/stranger.ts` as it stands, on the review's twenty starts (`REVIEW_SEEDS`). My probe lays every hazard the controller lays: `layFile` (traffic, people, the tank, the jets) **plus the helicopters and the batteries' practice** with the controller's own seeds (`game.ts` `layMovers`), and the batteries' solids where the bake has not got them. It records each objective's time, tumbles, beaks emptied, every hazard's counters (`m.jets.stats`, `m.helis.stats`, `m.sam.stats`, `m.garrison.stats`), the longest stretch in which any hazard's plate was up or the gull was tumbling, the longest stretch with no prompt, and in free flight when the gull first went into the Old Battery.
  - *Keyboard only* is the same stranger turning its view at the arrow keys' rate (1.6 rad/s both ways, `game.ts` step), and *trackpad* at `TRACKPAD_TURN`.
  - *The files' own pilots* (`m3pilot.ts` under the wall, `m4pilot.ts` with the stores, `m7pilot.ts` walk-in to the end, `m8pilot.ts`) on seeds 1 to 20, objective times read after every step.
- **A thing inferred and not seen** is marked *inferred*.
- **What I cannot judge**: the frame clock on a real graphics card (everything here is SwiftShader); sound (all of it is synthesised; I heard none); a controller; a real trackpad's feel; colour on a calibrated screen; the owner's film.

## 1. First impressions, and going home

### 1.1 Ten lines, before the documents

Written from pieces `a` and `f` (performance preset) and the title at 1280×720 (`w`), before I read the agents' reports.

1. The loading card is honest ("seconds on most computers, a minute or so on a slow one") and still (`a01_loading`). On this machine the title came at 28 s in the picture run; `measure-load` is in section 9.
2. The title is a clean dossier, and File 1 is plainly the thing to press: it is the one dark row with a red ring (`a02_title`). At 960×540 everything fits on one card.
3. **At 1280×720, the size of an ordinary laptop, the title card is one column and Free flight, Form 7G, Form 27G, Medal case, Controls, Settings and Credits are all under the fold**; with a found file its row is cut through at the bottom edge (`w01_title_1280`, `w04_title_found_1280`). A stranger on a laptop never sees Settings, and so never sees the assists or the sound, unless they think to scroll a paper card. At 960×540 the same card is two columns and nothing is hidden (`v01_title_found_960`). This is the first new finding (Y-3).
4. The Ready slip on the nest is still the best first screen in the game: four plain choices and one line of help (`a04_ready_m1`). Three clicks from the title to flying (File 1, Begin operation, Click to fly).
5. Scrumpy no longer wears a black outline. At the chase camera's distance he is a clean pale bird with a fine slate edge, and he reads against slate, water and sky (`a05_first_second`, `o76_scrumpy_flying_close`). Indoors, close to, the mantle reads blue rather than silver-grey (`h8_06_doorway_archivist`).
6. At 30 s on the South Embankment, at a gull's eye, the street is full: people of every colour of coat, a photograph clipped to the screen of "Mr Widger, Finance Section. Lunch in progress", the clock plate, the orders (`a06_m1_030s`). It is busy but it reads.
7. At 90 s, over the South Embankment's roofs, the old white office block is gone: pitched slate ranges stand there now (`a06_m1_090s`, and `x9_south_embankment` from the river). The jets' plate ("Jets up-river: go low · 4 s") came up at 88 s on the clock plate's own line, while the helper was flying to the dispatch's marker 97 m off with no prompt on the screen.
8. File 1 was finished in under three minutes again by the helper's stranger, and the intercepted incident report is still the funniest page in the game (`a06_m1_180s`).
9. Free flight: the helper's stranger (an older, simpler one than `stranger.ts`) was put down under the booking office's canopy at 25 s and stood under the survey's pin for **two minutes** with "The pin is on the roof above you. Hold {flap} to take off and climb over it." on the screen, taking off and landing again under the same roof (`f04_free_060s`, `f04_free_180s`). The help line X-11 added is there; what the helper does with it is the helper's fault (it holds {land} near any marker). What the line asks of a person (take off, come out from under the canopy, climb, then land on a roof one cannot see from below) is a lot for one line; `stranger.ts`, which flies out first, did not stick there (section 2.1).
10. The town from the air is a pleasure, the more so the lower one flies. Foss Street at 1.8 m is the best street in the game (`g1_foss_street_road`), and the booking office from the Embankment's lamp is a picture a townsperson would keep (`g4_station_perch`).

### 1.2 Going home: five addresses

The five places I would look for first if I lived there: my street, my pub, my church, the station and the ferry. Each from the road at 1.8 m and from a perch, on the higher preset.

| Address | From the road | From a perch | Would they know it? |
| --- | --- | --- | --- |
| **Foss Street** (about (−446, 432)) | `g1_foss_street_road`: a narrow street of three-storey fronts, shopfronts with fascias (NEWSAGENT, BUTCHER), goods in the windows, St Saviour's tower and its flag at the end. | `g1_foss_street_perch`: roofs, chimneys and the street's slot through them. | **Yes, at once.** The best place in the game. |
| **The Floating Bridge Inn** (−269, 957) | `g2_floating_bridge_road`: a white rendered house with its name board, a door, sashes, a chalked board (PASTIES, CRAB TEAS, FERRY QUEUE SERVED), a lamp on a bracket. | `g2_floating_bridge_perch`: the inn stands alone in **an apron of grey tarmac some 80 m across**, with the slip, the road, a garrison lorry and the bank. | The house, yes. Its setting, no: the hard round it reads as a lorry park. Pointer for agent `platforms`/the roads: the apron's extent and colour. |
| **St Saviour's** (−396, 346) | `g3_saviours_road`: the camera's open ground was in the churchyard against the east end: grey rendered walls and two great traceried windows, a white sky behind. It reads as a church; it does not read as St Saviour's (whose walls are stone, *inferred from memory, not looked up*). | `g3_saviours_perch`: the tower with its clock, pinnacles and the garrison's flag, the roof, the churchyard: **yes**, this is the view a townsperson knows. | From above, yes; from the lane, half. |
| **The station** (booking office, −277, 372) | `o23_booking_office_road`: the timber-framed booking office, cream and chocolate. | `g4_station_perch`: the booking office, its canopy, the covered way to the pontoon, the Embankment's cars and people, the river. | **Yes.** |
| **The Lower Ferry** (Dartmouth slip, about (−296, 104)) | `g5_lower_ferry_road`: **missed twice**: both eyes chosen by `S.street` ended against the brick flank of a house on the slip's road (the retake shows the wall, the pavement and a red car's tail). Not judged from the road. | `o59_permit_lower_ferry`: the slip, the tug beside the float's ramp and gantry, the Quay's houses behind, aerials on every chimney. | From the water's side, yes. |

The Dolphin (the Resistance's house, O-69) is also one a townsperson would walk to: `o69_dolphin_road` shows slate-hung upper storeys over a green ground floor, THE DOLPHIN on a board, a painted dolphin on a bracket, a lamp, the chalked board (DARTS THURSDAY, DOMINOES, NO WIRELESS) and a small notice by the door that cannot be read at 1.8 m. It is the best pub front in the game.

Where `platforms`' ground would be met on these walks: the wedges of earth on the tar at the Brixham Road junction and Kingswear's Fore Street are still there (`o73_brixham_junction`, `o73_fore_street_kingswear`): pointers, not findings.

## 2. File 8, "Casemate Closed", as three players

Never reviewed before. Played on the start branch, which has the lead's 64-pounder and the gun's swing (on `main` since 17 December).

### 2.1 Finding it

What on the screen points at the Old Battery, for a stranger in free flight:

- **Nothing names it before it is found.** The cabinet does not list File 8 until it is found (D121, as built). The medal case's two battery forms have no hint: `g.battery` ("Notice of Entry by an Embrasure") has `hint: null`, and `file.m8`'s hint is "Find a file, then close it", which says that a file is to be found and not where. No radio line, survey line or place line mentions the battery's embrasures before the gull is inside.
- **What brings a stranger near it**: the survey's station "Dartmouth Castle" at (531, −635) on the castle itself, 57 m north of the battery's middle embrasure. Its line ("Dartmouth Castle, at the harbour mouth, with St Petrox beside it. Every ship in or out passes under it. So do we.") does not mention the battery below.
- **What it looks like from outside**: from the sea at 100 m the battery is a low wall under the castle and the rocks; its three embrasures are dark slots that do not read as a way in (`h8_00_battery_from_sea`). From inside the first casemate, the find is plain: the garrison's medal toast, the offer on the prompt plate ("File 8 found: {signal} to open it now. Or fly on: it keeps in the cabinet."), and Mother's passages line (`h8_01_found_offer`). Her find line itself was not said in the 10 s I watched: it waits behind the passages line (the archive agent's own note).
- **Twenty strangers in free flight**: **none of twenty found it in ten minutes** (`passagesFound` watched every step). The stranger flies the survey's pins in their order and perched on 6 to 19 places on the way (median 19); two thirds of the survey was fixed on 18 starts. Dartmouth Castle is the last of the 22 stations. On two starts run on to 1,500 s, the stranger stood on the castle's station at 747 and 750 s, heard "That is the last of them. The survey is complete. Memorandum follows.", and **never found the battery 57 m below it**: the survey's last line, said in sight of the gunports, says nothing about them, and after it free flight has nothing more to point at (one of the two wandered out of the area and was told so 37 times in the next eight minutes). How long it takes a stranger to find File 8: longer than 25 minutes, if ever. A player who is told it is there (the film, a friend) finds it at once.

### 2.2 The file as played

| Player | Starts | Finished | File in the pot | File over | Caught (thanked) | How long the 15.28 van mattered |
| --- | --- | --- | --- | --- | --- | --- |
| The competent pilot (`m8pilot.ts`), seeds 1 to 20 | 20 | **20** (all A+) | (not read: the pilot steps the file its own way) | 68.1 to 68.2 s | 0 | never |
| The literal stranger, mouse | 20 | **20** | 55.6 to 55.7 s | 73.2 s | 0 | never: 55.7 s of 480 |
| The literal stranger, keyboard only (arrow keys' rate) | 20 | **20** | 51.6 to 51.7 s | 69.2 to 69.3 s | 0 | never |
| The literal stranger, trackpad's rate | 20 | **20** | 57.0 to 57.1 s | 74.5 to 74.7 s | 0 | never |

Every start of each player is **the same file to a tenth of a second**: the stranger looks at the archivist at 3.8 s, puts the gun out of true at 7.4 s, has the file at 23.0 s and the pot at 55.6 s, on all twenty seeds (keyboard: 4.5, 9.8, 26.0 and 51.7 s; trackpad: 4.3, 11.0, 27.0 and 57.0 s). Nothing in File 8 is drawn from the seed that the player meets: the archivist reads, goes, squares, enters and comes back in the same time every start, and Kulik and Osipov loaf where they loaf. The longest stretch with no prompt was 16.1 s, after the delivery, while the last words were said. The van leaves at 480 s; the slowest of these players is done at 74.7 s, with more than six and a half minutes in hand.

Keyboard only is *faster* than the mouse: the stranger turns more slowly at the arrow keys' rate and walks the passage in fewer corrections (*inferred* from the times; I did not watch it).

### 2.3 Its rooms, from the chase camera

- **The start** (`h8_05_start_chase`): the camera is low behind the gull in the south-west casemate; the 64-pounder fills the left half of the frame, dark and readable as a gun on a carriage; the walls are plain cream over a green dado, the floor flat grey. The way to go ("The archivist is next door. Walk there: hold {forward}.") is on the prompt; the doorway is off the right edge of the picture.
- **The doorway** (`h8_06_doorway_archivist`): the archivist at his table is seen through the doorway, small, and the gull's own back fills the bottom third of the frame. The table is a dark green block.
- **The gun put out of true** (`h8_07_gun_out_of_true`): the gun is plain to see, a turned barrel on its slide, and the prompt is "Wait. Let him by." I could not tell from a still that it had swung (the swing is 6 degrees; the toast says two).
- **At the table** (`h8_08_at_the_table`): **the chase camera shows the table's brown edge across the foot of the frame and a grey floor and wall; the file is not in the picture at all**, nor is the gull. The prompt says "Take the file: {interact}." A player is told to take a thing they cannot see. The status says "CONSPICUOUS: under the nose of the archivist" while he is at the gun in the next casemate (posed: I stood the gull at the table 4 s after the gun, before he had reached it).
- **The passage and the stair** (`h8_09_passage_to_stair`, `h8_10_stair_foot`): readable: grey steps, the gull on them, the prompt "Up the stair: hold {forward}. {flap} to hop."
- **The roof** (`h8_11_roof_kulik_osipov`): from above, grey slabs and the stair's head; Kulik and Osipov were not in the frame.
- **The Dorothy May off the castle steps** (`h8_12_dorothy_pot`): a red crabber with Mr Tozer on deck, the low rocks of the steps behind: good.

The rooms are bare boxes (item 3 of the archive brief, not built: brick vaults, the magazine's door, the filing, light through the embrasures). Indoors, the camera can show the player what to walk towards, but not what to take.

### 2.4 Its story, in the order it is heard

As the stranger hears it (the posed run's log and `src/gull/game/story/m8.ts`), with the times of a mouse start:

> (In free flight, at the embrasure) MOTHER: The Old Battery. Casemates, a passage, a magazine. The garrison keeps its archive in there. I shall want to hear about it. · There is a file in there with your name on it. I have put it in the cabinet. Open it now, or fly on. It keeps.
> (The briefing, a page and a half: the battery's lease, the archivist posted for a fortnight in March, Form 64/1861, the file is on you, the van at 15.28, "If he sees you with it, he will ask for it back, politely, and you will give it to him, because he will thank you. Do not let him.")
> 0 s MOTHER: The Old Battery. The garrison's archive. Nobody has visited since March, and it shows. · 6 s The archivist is next door, reading aloud. Have a look at him first. · There. Junior Sergeant Pichugin. Look at him: {scout}.
> 4 s (tagged) That is our file he is reading. It is on you. He has got as far as your weight, and it is wrong. · He minds the Ministry's gun too, by order. Put it out of true and he goes to it.
> 7 s PICHUGIN (aloud): The exhibit? Who has moved the exhibit? · MOTHER: Let him by. When he is at the gun, the table is yours. · He is at the gun, with the book. The table. Go.
> 23 s MOTHER: Got it. Out by the stair to the roof, then to Mr Tozer's pot. Before he has blotted his entry. · On the roof. Mr Tozer is off the castle steps, below the church. The pot is aft. · (skipper, colour) Bass are in. Don't drop it in the water.
> 56 s (the turn, at the pot) Mr Tozer has it. He is not reading it. · He is reading it. Your weight is wrong by a pound. They have you as two different gulls. Good. · Page one, in his hand: "The subject is very polite." Noted.

**Is it a file or a room with a prize?** As played, a room with a prize, beautifully written. It has a premise (your own file, read aloud by a lonely man), one decision (move the gun), and a punchline (very polite). It has no middle: no stranger was ever seen with the file, no van was ever close, and the one thing that can go wrong is never met. The best writing in it (the day book, the thanks, the personnel citations, Osipov's "Not my file. Not my gull. Not my arc.") is on the end sheet, which the player reaches 70 s after starting. D139 recommends it stay gentle; I agree it should stay gentle, but it wants one beat in which the player has to wait or watch, as Files 3 and 4 have (Y-6).

## 3. The three endings of 16 December

Each was flown by its file's own pilot on seeds 1 to 20 and by the literal stranger on the review's twenty starts. "Time added" is from the moment the file used to end (the hit on the vent, the tin in the beak, the wheel out of the boat) to the moment it now ends.

| Ending | Player | Finished | The old end | Home / delivered | File over | Time added | Where the last stretch is spent |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **File 7, the way home** (D94) | pilot (`m7pilot.ts`, seeds 1 to 20) | **20 of 20** (A+ 14, A 6) | hit at 36.7 to 36.9 s | home 37 to 40 s after the hit | 110.7 to 116.3 s | **74 to 80 s** | the six A's lost the optional "come back the colour you went out" (chalked by the Protokol's practice before the hit) |
| | stranger | **20 of 20** | vent hit at 56.5 to 97.6 s | home 40.0 to 45.8 s after the hit (median 41) | 120.2 to 161 s | **60 to 76 s** (median 64) | 4 to 13 tumbles a start (median 6.5), of which the Protokol's practice chalks were 1 to 10 (median 2.5), on the way in. After the hit the cooks came on every start and Baklanov saw them off 3 to 4 s after their first line; **they cuffed the stranger on one start of twenty** (twice, one tumble); then 12 to 30 s on the Dorothy May's deck with no prompt while the last words are read |
| **File 3, the way home with the tin** (D108) | pilot (`m3pilot.ts` under the wall) | **20 of 20** (all A+) | tin at 32.6 to 33.5 s | nest 23.3 s later | 93.7 to 94.7 s | **23 s** to the nest; the file runs 38 s more | the pilot waits on the bank's roof as it was taught |
| | stranger | **20 of 20** | tin at 10.4 s | nest at 31.5 to 31.6 s | 71.3 s | **21 s** to the nest; the file then runs 40 s more | the glint every start: the toast "The tin shines. The tower's glass is on it" and Mother at 10 s, behind the bank's roof at 16 to 17 s, **14 s of waiting** for the glass, home at 31.6 s (five starts read line by line; the twenty are the same to a tenth of a second); then 20 to 34 s with no prompt while the file ends |
| **File 4, the walk out over Ilyin's letter** (D109) | pilot (`m4pilot.ts` with the stores) | **20 of 20** (all A+) | wheel at 51.0 s | Mrs Wimbush at 114.9 to 117.8 s | 147.5 to 150.4 s | **64 to 67 s** carrying, then 32 s | out with the stores, as built |
| | stranger | **20 of 20** | wheel at 30.7 s | Mrs Wimbush at 127.4 to 135 s | 159.9 to 167.5 s | **about 100 s** carrying the wheel (96.7 to 104.3), then 32 s | the unseen order done on every start; the jets passed in 16 of 20 starts, the plate up about 17 s, no strike; 0 to 2 tumbles; 29.5 s with no prompt after the delivery |

**Do they read as endings?**

- **File 7**: yes, and it reads best of the three. The hit is the climax, and coming home to Mother aboard the Dorothy May is a landing you can see, with Baklanov's "PERMISSION TO COME ABOARD. HAVE BROUGHT NOTHING. AM HUNGRY." after it. But the new chase is not met as play: a stranger who fed Baklanov at the start (all twenty did) has him see the cooks off three or four seconds after their first line, before they are near, and the rule the file taught (under seven metres) is never needed on the way home. The chase is three good lines on the radio (Y-8).
- **File 3**: yes. The stranger meets the whole beat on every start: the tin shines, the glass goes to it, Mother says so, the stranger goes behind the bank's roof, waits fourteen seconds and goes home when told. It is the clearest new beat in the game: one rule, said once, met at once, and the wait is short enough to be tense rather than dull. What it is not is varied: every start is the same to a tenth of a second (Y-6).
- **File 4**: yes as a story (Ilyin's letter, the walk out past the sentries), but it doubles the file's length (wheel at 31 s, end at 163 s) with a stretch whose only event, for the stranger, was the jets' pass. A hundred seconds of carrying with no decision in it is the longest flat stretch of any file I measured (Y-7).

## 4. The hazards together

The literal stranger, twenty starts of each, with every hazard the controller lays (the jets, the helicopters, the tank and its gun, the batteries). "Blocked" is the longest unbroken stretch in which a hazard's plate was up or the gull was tumbling; a stretch of tumbling with no hazard cue is the town's people (a shove, a kick) or, in File 1, the sentry.

| File | Starts | Plates seen (starts) | Strikes / chalkings / marks | Tumbles a start | Beaks emptied | Rungs from hazards | Longest blocked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| File 1 | 20 | the jets in 8; the tank seen on 19, laid on none; no helicopter; no battery | 0 | 0 to 2 (people and the sentry) | 0 to 2 (people) | 0 | 25.3 s (the jets' plate, after the delivery: the file ends 5 to 8 s later on those starts) |
| File 3 | 20 | none | 0 | 0 | 0 | 0 | 0 |
| File 4 | 20 | the jets in 16 (17 s each) | 0 | 0 to 2 (people) | 0 | 0 | 17.5 s |
| Free flight (600 s) | 20 | all of them: the jets on 20 (38 passes, the wash on 4), the tank seen and laid on 20, a helicopter on the river on 20 (its plate on 1: the stranger was near it once), the batteries' siren and plate on 12 | 0 / 0 / **8** (a battery's round, one start in 2.5: 11 rounds fired at the gull, 8 marked it, 23 more at echoes over the water); the tank laid 20 times and fired none | 0 to 3 (median 1) | 0 | 8 (a mark is one rung, by the rule; the alert ended calm on 19 starts, suspicious on 1) | 25.4 to 26.2 s on every start |

**What the stranger meets.** In the files, the hazards are still the jets' plate and nothing else. In 20 starts of File 1, twenty of File 3 and twenty of File 4, nobody was struck, chalked or marked, the tank never laid its gun, no helicopter came and **no battery tracked the gull once**. File 3 met no hazard of any kind on any start. That is X-4 as it was: the batteries (O-74) are met in free flight and not in the files, because a file's stranger is in the town and over the water for two minutes at most, and the batteries' windows (a seeded schedule) do not fall in them (*inferred* from the counters: the batteries' `tracked` count stayed at 0). The tank is seen in File 1 on almost every start and lays on none (*inferred*: it never had the gull 14 to 80 m off and 3 m over its road for 1.2 s, the rule for a lay).

**Is each fair?** Where they were met, yes:

- *The jets*: the plate ("Jets up-river: go low · 4 s"), Mother's line and the roar give a stranger 12 s, and in File 4 the stranger was low and never touched. Fair, and now the least of the hazards.
- *The batteries* (free flight): fair, and the best of them. The siren, Mother ("That siren is the missile battery, and its radar has you. Get behind a roof…") and the plate's count come before every round; the stranger, who flies to the next pin whatever Mother says, was marked by 8 of the 11 rounds aimed at it, which is what should happen to a player who does not listen. A mark is a tumble and a form, and never ends anything. The rounds at echoes ("a gull that is not there") are the better joke and are said in the log, not shouted.
- *The tank's gun*: fair, perhaps too kind: the tank laid its gun on all twenty starts and stood down on all twenty ("target lost"), because the stranger kept crossing and never kept still for it; no round was fired. A player who perches in its view will meet the chalk; a player who keeps flying never will.
- *The helicopters*: met but never close: a machine stood over the river on every start, and the stranger came within the plate's 90 m once. No strike, no push.

The brief asked whether a hazard ever blocks a stranger's way: none held the stranger more than 26.2 s (free flight, the tank's lay and the jets' plate one after the other), and no hazard ended a file or emptied a beak that was wanted.

## 5. The owner's rows O-67 to O-76

Each against a picture, judged as the owner would: is it plainly true, partly true, or not yet? Hard on the fidelity rows. Where review 7 has a picture of the same name, it is in `docs/screenshots/review-7/` beside this one in `review-8/`.

| Row | Pictures | Verdict | What a townsperson sees |
| --- | --- | --- | --- |
| **O-67** A discoverable mission in the castle's passages | `h8_00` to `h8_12` | **Partly true** | The place is built and a pleasure to fly into; the file is complete, gentle and finished by every player I had (section 2). "Discoverable" is the weak word: nothing on the screen says the battery can be entered until the gull is inside, and no stranger of twenty found it in ten minutes, nor either of two in twenty-five, one of which stood on the castle above it |
| **O-68** Fidelity of boats, ships, cars and lorries | `o68_kerb_cars_near`, `o68_moving_car_near`, `o68_bus_near`, `o68_lorry_near`, `o36_tank_near` (and review 7's), `h8_12_dorothy_pot`, `o59_permit_lower_ferry` | **Partly true** | Close to, the cars are now cars of the period: turned tyres on rims with hubcaps, chrome grilles and bumpers, number plates, a red saloon with its round lamps; the green bus and the ZIL lorry with its planked bed are good. Two things a sharp eye stops at: the van's offside mirror is drawn on a black arm that runs from the roof down past the door to the wheel arch (`o68_moving_car_near`), and seen from a little above (`o36_tank_near`, the eye 1.8 m over a pavement higher than the bays) the near parked cars' glass reads as black holes cut in the roofs, where review 7's same view showed plain pale roofs and windows; at the kerb at eye level (`o68_kerb_cars_near`) the same cars are good. This is `coachwork`'s merge as handed back, not yet verified by the lead, so it may be met before it reaches `main`. Boats: the Dorothy May is good; the moored fleet and the ferries were not looked at close to in this review |
| **O-69** The Floating Bridge and the 1967 pubs; the Dolphin as HQ | `g2_floating_bridge_road`, `g2_floating_bridge_perch`, `p_g2_floating_bridge_perch`, `o69_dolphin_road`, `o66_george_dragon` | **Plainly true for the signs, partly true for the places** | Every pub I passed has a painted sign on a bracket, a lamp and a chalked board; the Dolphin is the best pub front in the game. But the Floating Bridge Inn stands alone in an apron of bare grey tarmac some 80 m across (`g2_floating_bridge_perch`): the inn is right and its setting is a car park nobody is parked in, and the George & Dragon is the same (X-8) |
| **O-70** Every path | `o70_above_town_path` | **Not judged** | The camera ended inside a hedge's crown (a white field under green branches). The agent's audit (`tests/fabric/wayAudit.test.ts`) is the evidence; I did not add to it |
| **O-71** Sunken houses | `o73_fore_street_kingswear` | **Partly true** (agent `platforms`' ground; a pointer only) | The count by house fell from 1,567 to 992 by the agent's own test; at Kingswear's Fore Street the houses under the road's bank are still sunk |
| **O-72** Defences round the College | `o72_college_gate`, `o72_parade_ground_air`, `o22_college_river` | **Plainly true** | From College Way the gate reads at once: the red and white sentry box, the barrier raised beside the drive, the flag, the order on its board and the sandbagged post (`o72_college_gate`). From over the playing field the parade ground is an occupied place: two watchtowers at its corners, the gun in its ring of sandbags, the mast, the banner КОМЕНДАТУРА across the front and portraits on the towers (`o72_parade_ground_air`). From the river (`o22_college_river`) the defences are small; that is right for 1967. (`o72_college_gate_air` missed twice: the eye ended in the avenue's crowns) |
| **O-73** Every road | `o73_brixham_junction`, `o73_fore_street_kingswear`, `o17_lower_contour_road`, `o52_chapel_lower_contour` | **Partly true** (the junction's wedge is `platforms`' ground; a pointer) | The country roads lie on the hill now. The Brixham Road junction still meets with a wedge of earth across the tar |
| **O-74** The batteries against gulls | free flight's twenty starts (section 4) | **Plainly true in free flight; not yet in the files** | In twenty free-flight starts the batteries opened 42 windows, held the stranger 12 times and fired 34 rounds (11 at it, 23 at echoes); it was marked on 8 starts, each after the siren, the plate's count and Mother's line. In sixty starts of Files 1, 3 and 4 no battery tracked the gull once (Y-2) |
| **O-75** Cars must not go through people | `c_people_embankment_5m`, `o68_kerb_cars_near` | **Plainly true where I looked** | Nobody stood in a car in any of my pictures; at the kerb people stand on the pavement beside the cars. I did not measure it; the lead's own count (one graze of 4 cm in twenty minutes) is the evidence |
| **O-76** Scrumpy at a higher fidelity, without the black outline | `o76_scrumpy_flying_close`, `o76_scrumpy_close`, `o76_scrumpy_chase`, `p_o76_scrumpy_close`, `p_o76_scrumpy_chase` | **Plainly true in flight; partly true on a roof** | In flight Scrumpy is a clean pale herring gull with a fine slate edge, grey mantle, black tips, yellow bill; the outline is gone and nobody would miss it. **On his feet at the chase camera's distance, at 960×540, the prompt plate and Mother's radio plate sit over him**: in `p_o76_scrumpy_chase` (the station roof, File 1 after the first landing) only the nest's rim shows between the two plates, and in `p_o76_scrumpy_close` the prompt covers his legs (Y-5) |

## 6. The seventh review's findings, retaken

Each retaken under its old name where it was a picture; each play finding measured again with the same stranger.

| Row | Retake | Verdict |
| --- | --- | --- |
| X-1 File 7's stranger finishes 0 of 20 | the stranger, twenty starts | **Done**: 20 of 20, the vent hit at 56.5 to 97.6 s |
| X-2 File 7 is short with nothing after the drop | the stranger, the pilot | **Done**: the way home adds 60 to 76 s (section 3) |
| X-3 The jets' warning holds the stranger in Files 1 and 4 | twenty starts each | **Done**: in File 1 the jets came on 8 of 20 starts, after the delivery (the plate up 15 to 25 s, the file over 5 to 8 s later than without); in File 4 on 16 of 20, 17 s, while the wheel is carried, and no strike. The seed is the file's now (every File 1 start without a pass is the same to a second) |
| X-4 The hazards are never met in the files | section 4 | **Same in the files**: Files 1, 3 and 4, sixty starts, no strike, chalking, mark, lay or battery; in free flight every hazard is met on every start and the batteries mark the stranger on 8 of 20 (section 4) |
| X-5 The files are short and calm | the stranger | **Better**: File 3 is 71 s (was 61), File 4 163 s (was 144), File 7 120 to 161 s (was 57 for the pilot); File 1 98 to 108 s (was 105 to 132: shorter, *inferred* to be the stranger's own changes since) |
| X-6 Lower Contour Road's hill cut | `o17_lower_contour_road` | **Better**: painted stone retaining walls in place of sheer green; they still lean back with the slope |
| X-7 The chapel on Lower Contour Road | `o52_chapel_lower_contour` | **Better**: the school's walls have the churches' kit; the road strip still stands a little proud |
| X-8 The George & Dragon's tarmac | `o66_george_dragon` | **Same**: the same wide empty sheet with painted islands |
| X-9 The South Embankment's white block | `x9_south_embankment`, `a06_m1_090s` | **Done**: pitched slate ranges, and a banner ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ |
| X-10, X-11 Free flight's station lines and the pin above | piece `f`, the helper's stranger | **Better, not done for this stranger**: the "pin is above you" prompt is said, but the helper's stranger stood under the booking office's canopy below the pin for about 130 s with it on the screen (it could not see that it had to come out from under the canopy before it could climb). The helper's stranger is simpler than `stranger.ts`; a player would fly out, I think (*inferred*) |
| X-12 to X-15 | pictures and lines | **Done** as their rows say (X-13's Voronova was not in my pictures; X-14's plate not met: I did not scroll an end sheet) |
| X-16 The hazard medals are never won | section 4 | **Better, in free flight only**: the batteries' mark (8 of 20 starts) and the tank's stand-down (20 of 20) are within a stranger's reach; no jets' strike, no tank's round and no rotor strike in twenty starts, so those three medals are still out of reach |
| X-17 File 3's pontoon on bare mud | `x17_pontoon_m3_low` | **Same**: the covered pontoon and the ferry stand on the mud at springs' low water |

## 7. Every player-facing line added since the seventh review

Read from `git diff fa154cc..ecade92` over `src/gull/game/story/`, `src/gull/game/*.ts` (prompts, toasts, the coach), `src/gull/app/briefings.ts` and `src/gull/ui/`: 52 radio lines, the new prompts and toasts, and the new sheets (File 8's briefing, dossier, intercept, Committee remarks and personnel citations; File 7's and File 3's and File 4's new endings and remarks; the batteries' and the gun's forms).

| Check | Found |
| --- | --- |
| Radio lines over 140 characters | **none** (read by eye in the diff, and held by `story.test.ts` and `text.test.ts`, which pass in this branch's `npm test`) |
| Key letters in a line | **none** in a line; the prompt plate fills the binding in as it should. The Controls list (not a line) shows **"Shift or Shift"** for dive: the two Shift keys are given the same label (`KEY_LABELS`, `src/gull/game/actions.ts:61`); "Left Shift or Right Shift", or one "Shift" |
| American spelling | none found (a search for -ize, -or for -our, gray, center, program as a noun outside code, color, honor, favor, traveled) |
| Section G exclamation marks | **none**. Pichugin ("Two degrees! Two degrees out of true!"), Kasha and Pelmen ("That is for the tea!") and the soldiers shout; they may |
| Jokes at Russians as people | none. The garrison is a lonely archivist who thanks people, cooks proud of a samovar, a signaller who speaks in capitals ("OFF. THEY ARE COOKS. I AM SIGNALS."); the target is their paperwork. "Dear Mama … we are not so different" is gentle |
| Real names or brands | none new. Mr Widger and R. Tozer are the game's own; "BRITISH RAILWAYS" on Kingswear's boards is older than this review and is the period's own public body; the Kommandatura's gate order reads КОМЕНДАТУРА, spelt as the word is |
| Lines that explain their own joke | one, mildly: the end of File 8, "Page one, in his hand: 'The subject is very polite.' Noted." is perfect; but the toast "The exhibit: two degrees out of true" says the joke before Pichugin shouts it |
| Lines that disagree with what is drawn | **"two degrees out of true"** (the toast, Pichugin, the day book) while the drawn gun swings **6 degrees** (`GUN_64.out`, `src/render/landmarks67/passages.ts:218`); the status plate's "CONSPICUOUS: under the nose of the archivist" at his table while he is at the gun in the next room (posed, `h8_08_at_the_table`); File 8's prompt "Take the file: {interact}" at a table the camera cannot show |

**What `story.test.ts` and `text.test.ts` do not catch.** They hold the length, the key letters, the tokens, Section G's exclamation marks, the cast and Cyrillic in what is said. They cannot hold: spelling (British or not); a line's facts against the drawing or the state of play (the two degrees; the status plate's "under the nose"); a line said at the wrong moment (Mother's find line queued behind the passages line); the Controls list's labels (it is interface, not story); whether a joke is at people or at paperwork; and the end sheets' and the dossiers' tone. A spelling check could be a word list in `text.test.ts`; the rest is a reader's job.

## 8. The title and the way in

Pieces `a` (960×540, the stranger's own keys and clicks), `w` (1280×720) and `v` (960×540, keyboard only from the title).

- **What to press first**: plain at both sizes. File 1 is the one dark row with a red ring and its one-line description; every other file is a dashed, greyed row. At 1280×720 there is also a line, "Finish the previous operation to open the next file." (it is hidden at 960×540).
- **At 1280×720 the card is one column and scrolls** (`w01_title_1280`, `w04_title_found_1280`): Free flight is cut by the card's foot, and Form 7G, Form 27G, Medal case, Controls, Settings and Credits are below it. The two-column card is given only to screens 600 px tall or less (`@media (max-height: 600px) and (min-width: 900px)`, `src/gull/ui/gull.css:457`), so the wider, more common laptop screen gets the narrower card. A stranger who does not scroll never sees Settings from the title. The `fold` suite checks the briefing and the end sheets, not the title (Y-3).
- **"Found, not issued"** (`v01_title_found_960`): the heading of the right-hand column once File 8 is found, over File 8's row. It is in the voice, and a stranger can work out that it is a file they found; but "issued" is also the word on the medal toast ("ISSUED Notice of Entry by an Embrasure") a few seconds earlier, where it means a medal given. Two meanings of one word in one minute. And **File 8 is listed where there is no File 7**: a townsperson sees 1 to 6, then 8, and wonders what they missed (Y-13).
- **Keyboard only** (`v02_first_tab_960`): Tab reaches File 1 first, the focus ring is the red ring and is plain, Enter opens the briefing, Enter again the Ready slip. Three key presses (or clicks) from the title to flying: File 1, Begin operation, Click to fly (or {flap}).
- **Pointer only**: the same three clicks; the Ready slip's "Click to fly" takes the pointer lock.
- **How to stop**: the Ready slip says so in its last line ("Esc pauses.", `a04_ready_m1`). Plain.
- **How to make it easier**: Settings → Assists ("Standard issue" flight, the drop help). Plain once found; reached only through Settings, which is under the fold at 1280×720.
- **How to mute**: **no quick way**. Sound is a tab of Settings (`w03_settings_1280`) with its sliders; I found no mute on the title, on the Ready slip or in the Controls list's keys. A townsperson playing in an office or on a train wants it in one press (Y-12).
- **Seconds from the link to flying**: the title at 25.8 s (median of three `measure-load` runs, section 9), then the briefing and the Ready slip: a stranger who reads nothing is flying about 5 s later, one who reads the briefing 30 to 60 s later (*inferred* from the briefing's 80 words and a reading speed, not timed).

## 9. How it runs

**The frame clock cannot be judged here.** Everything is drawn by SwiftShader on four shared cores; a frame of the town takes about a second. What can be measured is the work a frame asks for (draw calls and triangles, `tools/budget.cjs`, the budget suite's four views) and the load.

**Load** (`node tools/measure-load.cjs http://127.0.0.1:4295/ 3`, after the build): the title at 25.4, 25.8 and 25.9 s, **median 25.8 s** (the data 3.1 s, the scene 16.1 s, the collision grids 16.4 s, the shaders 25.8 s). The seventh review measured 26.3 s: the same within the machine's noise.

**A frame's work**, all passes, against the suite's caps and the last figures at the foot of `docs/perf/budget-after.md`:

| Preset | View | Calls | Triangles | Cap | Last | Change |
| --- | --- | --- | --- | --- | --- | --- |
| performance | s05_town_roofs_oblique | 406 | 3.584 M | 435 / 3.65 M | 406 / 3.568 M | +0 / +16 k; 98.2 % of the cap |
| performance | s08_lower_ferry | 668 | 4.132 M | 730 / 4.15 M | 665 / 4.116 M | +3 / +16 k; 99.6 % of the cap |
| performance | m1_opening | 573 | 4.066 M | 595 / 4.20 M | 573 / 4.050 M | +0 / +16 k; 96.8 % of the cap |
| performance | m6_opening | 481 | 3.981 M | 520 / 4.05 M | 481 / 3.965 M | +0 / +16 k; 98.3 % of the cap |
| balanced | s05_town_roofs_oblique | 927 | 8.598 M | 1000 / 8.80 M | 927 / 8.544 M | +0 / +54 k; 97.7 % of the cap |
| balanced | s08_lower_ferry | 1303 | 8.506 M | 1370 / 8.75 M | 1295 / 8.454 M | +8 / +52 k; 97.2 % of the cap |
| balanced | m1_opening | 1585 | 11.367 M | 1750 / 11.65 M | 1584 / 11.297 M | +1 / +70 k; 97.6 % of the cap |
| balanced | m6_opening | 1855 | 13.789 M | 1990 / 13.90 M | 1843 / 13.689 M | +12 / +100 k; 99.2 % of the cap |

No shader failed to compile on either preset (`shaderErrors` 0). Every view is inside its caps, and every one grew a little since the last figures: 16,000 triangles on every view of the lower preset, 52,000 to 100,000 on the higher. The same rise on every view of the lower preset points at something always in view, and the player's gull is 6,822 triangles a pass since O-76 rounded it (*inferred*: there is no group-by-group record of the last figures to compare with, only the totals). The higher preset's File 6 opening grew 12 calls and 100,000 triangles, which is where `coachwork`'s buses park (*inferred*). **The pinch is the same as the lead's note says, and tighter: the lower preset at the Lower Ferry is 4.132 M of 4.15 M, 99.6 per cent of its cap**, with 18,000 triangles left; the next change to anything near the Lower Ferry (the ferries' own detail is still to come) puts that view over (Y-11). The higher preset's File 6 opening is next, at 99.2 per cent of its triangles.

## 10. Findings, ranked

Size: S a day or less, M a few days, L a week or more (*inferred* from the code I read, not estimated by the owners of it).

| # | Finding | Where | How known | Size | What to do |
| --- | --- | --- | --- | --- | --- |
| Y-1 | **File 8 is not found by a stranger.** None of twenty strangers found it in ten minutes, nor two in twenty-five; one stood on the castle's survey station 57 m above the gunports, heard that the survey was complete, and flew on. Nothing on the screen points at the Old Battery before the gull is inside it: no medal hint (`g.battery` has none), no survey line, no place line, and its embrasures are dark slots from the sea | free flight; `src/gull/game/medals.ts`, `survey.ts`, `places.ts` | the stranger, twenty starts of 600 s and two of 1,500 s; `h8_00_battery_from_sea` | S | Give the castle's survey line a sentence about the battery's gunports ("The Old Battery under it has three gunports and no glass."), a medal hint that names the place, and, when the gull is within 40 m of an embrasure in free flight, one line from Mother. A lit doorway or a bird going in would do it without words |
| Y-2 | **The hazards are still not met in the files** (X-4): in sixty starts of Files 1, 3 and 4, no strike, no chalking, no battery tracked the gull, the tank never laid its gun and no helicopter came; File 3 met no hazard at all. In free flight they are all met (section 4) | Files 1, 3, 4; `GUN_POLICY`, `HELI_POLICY`, the batteries' schedule | the stranger, sixty starts | M | Decide whether a file should meet one: if yes, give each of Files 1 and 4 one seeded hazard inside its first two minutes (a battery window or the tank's lay over the stranger's own route); if no, say so in the backlog and close X-4 |
| Y-3 | **The title at 1280×720 is one column and scrolls**: Free flight is cut by the card's foot and Settings, Controls, the medal case and the forms are below it; the two-column card is given only to screens 600 px tall or less | `src/gull/ui/gull.css:457` | `w01_title_1280`, `w04_title_found_1280` against `v01_title_found_960` | S | Give the two-column card to wide screens up to 800 px tall (or by aspect ratio), and add the title to the `fold` suite at 1280×720 |
| Y-4 | **File 8 at the table: the camera cannot show the file the prompt asks for**, and the status plate says "under the nose of the archivist" while he is at the gun next door | File 8; the chase camera indoors; `Mission8`'s status | `h8_08_at_the_table` (posed) | S | Put the camera above and behind for the table (or lift the file onto a pile the camera sees), and take the status from where he is |
| Y-5 | **On a roof at 960×540 the prompt and radio plates sit over Scrumpy** | the HUD's foot; the chase camera's framing | `p_o76_scrumpy_chase`, `p_o76_scrumpy_close` | S | Lift the chase camera's aim on foot so the bird sits above the plates' band, or move the prompt to the side of the bird |
| Y-6 | **Every start of Files 3 and 8 is the same to a tenth of a second, and File 8 has no middle**: the archivist's round is fixed, the van is never under pressure (the file is over at 70 s of 480), nobody is ever thanked | File 8, File 3 | the stranger and the pilot, twenty starts each | M | Give the archivist's round a seeded start and length (the mission's own stream), and one beat that makes the player wait or watch: Kulik and Osipov on the roof turning, or Pichugin coming back for his pen |
| Y-7 | **File 4's walk out is a hundred seconds of carrying with no decision in it** for the stranger (wheel at 31 s, delivered at 127 to 135 s; the pilot 64 to 67 s); its only event was the jets | File 4 | the stranger and the pilot, twenty starts each | M | One beat on the way: a sentry turned to the letter's noise, or a place to wait while the guard passes, as File 3's glass does |
| Y-8 | **File 7's chase is not met**: the cooks come off the mainmast on every start and Baklanov, fed at the start, sees them off 3 to 4 s after their first line; they cuffed the stranger on one start of twenty. The way home is a flight with no one after you | File 7, `m7home.ts` (`CHASE.delay`, Baklanov's climb) | the stranger, twenty starts, the tally and the log | S | Let the cooks have their chase for ten or fifteen seconds before Baklanov reaches the ladder, so that the floor of seven metres is felt once |
| Y-9 | **The rooms of the Old Battery are bare boxes**: cream walls, a green dado, a grey floor; the 64-pounder is the only thing in them that is drawn with care | `src/render/landmarks67/passages.ts` | `h8_05` to `h8_10` | M | The archive's own brief, item 3: brick vaults, the magazine's door, shelves of box files, light through the embrasures |
| Y-10 | **The Floating Bridge Inn stands in 80 m of bare tarmac** (and the George & Dragon, X-8, the same) | Coombe Road's link, Mayor's Avenue | `g2_floating_bridge_perch`, `p_g2_floating_bridge_perch`, `o66_george_dragon` | M | Paint the open ground there as what the sheets show (yard, grass, set paving), or park the ferry's queue on it |
| Y-11 | **The lower preset at the Lower Ferry is at 99.6 per cent of its triangle cap** (4.132 M of 4.15 M) | `tests/e2e/budget.e2e.cjs` | `tools/budget.cjs`, both presets | S | Give the ferries their plain far shapes before their detail comes, as the lead's note says |
| Y-12 | **No quick mute**: sound is a tab of Settings | the title, Settings | `w03_settings_1280` | S | A mute toggle on the pause sheet and on the title, and a key |
| Y-13 | **File 8 is listed with no File 7 before it, and "issued" means two things in a minute** ("Found, not issued" over the file; "ISSUED" on the medal toast) | the title | `v01_title_found_960`, `h8_01_found_offer` | S | Call the column "Found" or "Found in the field", and give File 7's row its place (locked) when File 8 is shown |
| Y-14 | **"Two degrees out of true" is drawn as six** | `story/m8.ts:56, 177, 293`; `passages.ts:218` | reading | S | Say six, or draw two and add the chalk mark on the floor that shows it |
| Y-15 | **The Controls list says "Shift or Shift"** | `src/gull/game/actions.ts:61` | `w02_controls_1280` | S | "Left Shift or Right Shift", or show "Shift" once |
| Y-16 | **The van's mirror is on an arm that runs from its roof to the wheel arch; the near parked cars' glass reads as black holes from a little above** (`coachwork`'s merge, unverified) | the street's fleet | `o68_moving_car_near`, `o36_tank_near` beside review 7's | S | Look at both before the merge is verified |
| Y-17 | **Mother's find line for File 8 waits behind the passages line**, so the medal toast and the offer are on the screen before she says what it is | `passages.ts`, File 8's find | `h8_01_found_offer` | S | Say the find line first, or the two as one |
| Y-18 | **Every file now ends with 16 to 34 s of last words and no prompt** (File 8 16 s, File 3 20 to 34 s, File 4 29.5 s, File 7 12 to 30 s): the stranger stands still not knowing whether to do something | the files' endings | the stranger's longest stretch without a prompt, after the last order | S | A plate for the last words ("Debrief: stand easy") so that the player knows the file is ending |
| Y-19 | **Free flight's survey line for Sandquay says "a marina since 1965"** over the working yard the game draws there (D48) | `src/gull/game/survey.ts` (Sandquay) | the free-flight stranger's log | S | Say what is drawn: a yard still at work |

### My five, to do first

1. **Y-1**: make File 8 findable. It is the best-written file since File 3 and nobody will see it.
2. **Y-3**: the title at 1280×720. The commonest screen hides Settings and Free flight.
3. **Y-5**: Scrumpy under the plates on a roof. The new bird is the best thing in the game to look at; the HUD hides it where a player stops to look.
4. **Y-6** with **Y-7**: a middle for File 8 and a beat in File 4's walk. Both work as story and are flat as play.
5. **Y-2**: decide X-4 one way or the other. The hazards are good in free flight; in the files they are a plate and a noise.

### The three best things

1. **Foss Street at 1.8 m** (`g1_foss_street_road`), and the booking office from the Embankment's lamp (`g4_station_perch`): a townsperson would know both at once and would keep the picture.
2. **File 3's way home**: one rule (the tin shines), said once, met by every stranger at once, and fourteen seconds of waiting behind the bank's roof that are tense rather than dull. It is what Files 4 and 8 want.
3. **The writing**: File 8's archivist, his day book and "The subject is very polite", the cooks of the Protokol, and the Kommandatura's banner ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ. The satire is still aimed at paperwork and never at people.
