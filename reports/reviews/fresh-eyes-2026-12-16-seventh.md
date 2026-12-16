# The seventh fresh-eyes review: File 7, the hazards and the owner's rows (16 December 2026, agent critic7)

Branch `agent/critic7`. Built from `origin/main` at fa154cc (Kingswear's platform roads on ash), served at the root on port 4272. No game code was changed. Pictures are in `docs/screenshots/review-7/` (960×540, JPEG at quality 85, SwiftShader). `h…` pieces were taken on the higher preset (`?quality=high`) and `d_…` pieces on the performance preset; the rest are on the default preset. Pictures that keep a sixth-review name sit beside their old one in `docs/screenshots/review-6/`.

## How the numbers and pictures were got

- **Pictures** were made by `tools/review7/mk.cjs` (it writes the piece files) and `tools/review7/run.sh`, one browser at a time. Before each piece the runner waits until no browser has run for 20 s.
  - Pieces `a` and `f` (first impressions) play as a stranger, using real key events and the fourth review's helper (`tools/review7/helper.js`, copied from `tools/review6/`).
  - Every other picture is **posed**: the file is opened, its clock run, and a free camera put at the coordinates given beside each picture. The owner's-row pictures are taken in free flight, so their HUD says "Survey 0 of 22".
- **Play numbers** come from scratch Vitest probes on the real, baked town. The probes were deleted before every commit; their output is in the scratch directory.
  - *The literal stranger* is `tests/gull/stranger.ts` as it stands. It steers at the marker, holds `{land}` within 20 m of it, presses what the prompt names first, and reads nothing else. It played on the review's twenty seeds (`REVIEW_SEEDS`).
  - *File 7's competent pilot* is `tests/gull/m7pilot.ts` (walk-in, read, run from the punt, climb and drop, then on to the end), played on ten seeds.
  - *The hazards*: the stranger's harness `layFile` does not lay helicopters, so my probe also laid `Helicopters` the way the controller does.
  - Every count below names its runs.
- **A thing inferred and not seen** is marked *inferred*.
- **What I cannot judge**:
  - the frame clock on a real graphics card (everything here is a software renderer);
  - sound (all of it is synthesised and I heard none);
  - a controller;
  - colour on a calibrated screen.

## 1. First impressions (ten lines, before reading the earlier reviews' verdicts)

1. The title is a clean dossier. Only File 1 is open, and the medal case shows "0 of N held". File 7 is not listed until the campaign is done, as D63 says (`a02_title`).
2. The ready gate on the nest is the best first screen the game has. The four choices are plain (`a04_ready_m1`).
3. At 10 s on the station roof, Mother says to go and scout the sentry at Bayard's Cove while the plate's order is Lunch: two instructions at once (`a06_m1_010s`).
4. At 60 s the street answers. A woman leans away from the gull, and people at eye level are boxy but varied (`a06_m1_060s`).
5. At 90 s, from 9 m over the South Embankment, a big flat white block with plain blue windows reads as an office of today. It is about (−285, 200 to 240), *estimated from the picture* (`a06_m1_090s`).
6. At 120 s the sentry's table and his red sight cone on the cobbles are legible at once (`a06_m1_120s`).
7. File 1 was done inside three minutes, even with the old helper fumbling the chips. The end sheet's incident report is still the funniest thing on the screen; its "More below" plate sits over the minute line (`a06_m1_180s`).
8. Free flight opens on a lovely river-level view of the town (`f03_first_second`).
9. In free flight the helper stood against the booking office's wall, 7 m under the roof's survey pin, from about 70 s to 180 s with no prompt: free flight has no help for "the pin is above you" (`f04_free_120s`, `f04_free_180s`).
10. Hazards arrive early. The tank lays its gun at 30 s into free flight and the jets come at 48 s, before a stranger has learnt to land.

## 2. File 7, "Elevenses", as three players

### 2.1 The competent pilot (ten seeds: `m7pilot.ts`, walk-in included)

| Seeds | Outcome | Walk-in done | Vent hit | File over | Chalked | Grade |
| --- | --- | --- | --- | --- | --- | --- |
| 10 of 10 | complete | 24.3 to 24.4 s | 36.7 to 36.8 s | 56.7 to 56.8 s | 0 (7 seeds) or 1 (3 seeds) | A+ 1981 (7), A 1781 (3) |

**A ten-minute file takes a player who knows the way under a minute.** The run itself, from the punt to the vent, is about 12 s. The drop is one press. After it comes a flight out ahead of her stem, and the file ends at 57 s with 543 s left on the tea clock.

Does the cruiser run feel like an ending? To the pilot it is a fine twelve seconds: the lane under her side, the booms, the ladder, a climb into her guns (`h7_13_the_lane`, `h7_14_ladder_to_vent`). But it is one pass, with nothing that changes when it is flown a second time, and nothing after the drop but flying away. It is a set piece, not an act.

### 2.2 The literal stranger (twenty seeds, the stranger's trial reader at the code wheel)

**0 of 20 finish.** All twenty are *compromised* when the tea clock runs out at 600 s.

| Act | Times on 20 seeds | What happened |
| --- | --- | --- |
| The chips | taken at 0 s | They are at the gull's feet at the start, and it picks them up on its first press |
| The punt (meet and read) | 24.6 to 24.7 s | Delivered, met and read in one look. The decode sheet opens and the trial reader is through it in 7 to 17 wrong tries (nothing is timed) |
| Down her port side | done 46.6 to 55.2 s | Chalked 0 to 3 times on the way (a "brushes off" toast). The alert climbs to Alarmed by about 73 s |
| The vent | **failed on 20 of 20** | See below |

**The rest of the file, on 17 of 20 seeds:**
- The stranger climbs at the ladder and holds `{land}` at the vent's marker, as every other file has taught it. The landing assist puts it down **on her deck**.
- 2.5 s later the boatswain's hose sweeps it off, and it does the same again: 131 to 134 sweeps a run.
- Each sweep is a toast, "Swept off her deck by the boatswain's hose".
- The prompt on her deck is **empty**: 353 to 365 s of the 600 have no prompt at all. The other ~222 s show "Seen. Get low, dead ahead of her, or under her side."

**On the other 3 seeds** (32676, 64352, 72271) it circles on the water under her side, swept 8 to 19 times. The prompt alternates between "Climb: {flap}. Over the gun tub, then {poop} on the ventilator." and nothing.

**Two variants change nothing:**
- *Smart dropper* (it holds `{poop}` whenever the game's own drop prediction is on the vent, seed 1000): the same 132 sweeps. It is never in the air over the vent with the prediction on target, because `{land}` has taken it down first. The other nine seeds of this variant were stopped as redundant.
- *Trackpad turn* plus the smart dropper (5 seeds, `TRACKPAD_TURN`): all 5 compromised at 600 s, swept 15 to 129 times, with no prompt for 344 to 364 s.

**The radio, on seed 1000:**
- Mother says nothing between 89 s and 300 s, and nothing between 300 s and 540 s.
- Her only words about the hose ("Do not stand on her. The boatswain has a hose, and feelings about paint.") come once, at 58.6 s. They are said in the same second as the landing coach's "Brake with {back} before you touch down, or hold {land} and let the wings do the work", which invites the very landing the hose punishes.

**Every line as heard (the stranger, seed 1000, in order, with times; each distinct line once, with a count where it repeated):**

```
  0.0  Mother   Morning, Scrumpy. Mother here. Privately. There is no Section. There is a wireless.
  0.0  Mother   At eleven she chalks the town. She will not go to stations without tea. One samovar. No tea, no practice.
  0.0  toast    Tea, then stations, at 11.00
  0.0  toast    Got it: Chips in newspaper
  0.2  Old Nelson   Enemy in sight. I took the left. Every gun she has was on the left.
  0.2  Mrs Wimbush  I left her something on the big turret, dear. It has not helped.
  0.2  The Padre    For what they are about to receive. They received it on the breakwater.
  5.9  Mother   A gull on the punt under her bows. One of hers. He has tapped at us since dawn, and nothing fires at him.
 13.3  Mother   Mr Tozer's chips are at your feet: {interact}. Take them to him. Low, and dead ahead of her.
 24.6  toast    Done: Take the chips to the gull under her bows: low, dead ahead of her
 24.6  toast    Chips: accepted. He is tapping again
 24.6  toast    Done: Find out what he is saying
 25.0  toast    Perched: The painters' punt
 26.8  Mother   Good. She cannot fire over her own bows. Stay under seven metres. Keep her stem dead ahead.
 27.3  Mother   So. Down her port side, below her deck, inside the lighters. Nothing bears there. Climb at the ladder.
 33.7  Mother   The galley ventilator is over the ladder, by the gun tub. One, before eleven. He will mind the chips.
 41.9  Mother   They have seen you. Down, and dead ahead of her. Chalk in a moment.
 43.9  banner   ALERT: SUSPICIOUS
 43.9  toast    CHALKED: marked by the cruiser. It brushes off            (x3)
 43.9  Mother   Marked. It brushes off. Get low, and dead ahead of her. Nothing fires there.
 47.2  toast    Swept off her deck by the boatswain's hose                (x132, to 600 s)
 49.3  banner   ALERT: SEARCHING
 54.6  toast    Chalk, close. Get low, or under her side
 55.2  toast    Done: Fly down her port side, under her deck, inside the lighters
 55.2  Mother   The ladder. Climb. Now.
 58.6  Mother   Steady. Brake with {back} before you touch down, or hold {land} and let the wings do the work.
 58.6  Mother   Do not stand on her. The boatswain has a hose, and feelings about paint.
 72.7  banner   ALERT: ALARMED
 72.7  Mother   She is at action stations for one gull. It is still only chalk. The clock is what loses this. Get low.
 89.3  toast    Alert: searching
300.0  Mother   Ten fifty-five. The samovar is on the boil. Five minutes.
540.0  Mother   One minute. This pass or none.
600.0  Mother   Eleven. She is firing. Come away. It is only chalk.
600.0  Mother   The town will be white until it rains. It rains on Tuesday.
600.0  banner   COMPROMISED
```

**Per act:**
- *Is the thing to do on screen?*
  - The walk-in: yes.
  - The read: yes. The note, the wheel, the crib and the mime are clear (`h7_06` to `h7_10`), and the transliterations can be guessed from "the signal so far".
  - The lane: yes.
  - The vent: **no, once the gull is on her deck**.
- *Is failing fair?* The chalk is fair and kind: it "brushes off", and a round never ends the file. The hose is not fair to this player: it is a loop with no words in it.
- *Is it funny?*
  - The Wing's three lines at 0.2 s are the best opening chatter in the game.
  - "Feelings about paint" and "It rains on Tuesday" land.
  - "Swept off her deck" a hundred and thirty times does not.
- *How long?* About 57 s for the pilot. For the stranger, 600 s, of which about 545 s are spent failing the same way.

**Two small faults in the lines:**
- The plate's generic delivery prompt reads "The chips in newspaper goes to the gull on the punt" (`src/gull/game/mission.ts:2453`: the verb does not follow a plural label). Listed, not fixed.
- Mother's "Mr Tozer's chips are at your feet: {interact}" is said at 13.3 s, when the chips were taken at 0 s.

### 2.3 Keyboard only and trackpad

- The decode sheet (`h7_06` to `h7_10`) is buttons and a range slider: Back one, On one, That is it, Ask Mother, Her note, Put it away. Nothing is timed, and the wheel itself is `aria-hidden` beside its buttons. Every step can be done from the keyboard. *Seen in the pictures and in `Decode.tsx`*; I did not tab through it in a browser.
- The trackpad turn rate (`TRACKPAD_TURN`) made no difference to the outcome (2.2). What fails is not the turning but the landing.
- I could not judge a real trackpad's feel.

## 3. The hazards together (Files 1, 3, 4 and free flight)

The stranger was run on twenty mission seeds with the first sitting's jets seed (`jetSeed(id, 0)`). Then one seed was run with later sorties' jets seeds:
- free flight: sorties 2 to 11;
- File 1: sorties 2 to 8;
- File 4: sorties 2 to 6;
- File 3: sorties 2 to 4.

That is 86 runs in all: 71 first sittings and free sorties, and 15 later sorties of the files.

**The jets' seed depends on the file and the sortie, not on the mission's seed.** So every first sitting of a file meets the aircraft at the same second: 92.3 s in File 1, 95.1 s in File 4 and 47.6 s in free flight. Free flight and File 4 are identical on all twenty seeds.

| | File 1 (20 seeds) | File 3 (20) | File 4 (20) | Free flight (11 sorties, 300 s) |
| --- | --- | --- | --- | --- |
| Outcome | 20 complete, 105 to 132 s | 20 complete, 61 s | 20 complete, 144 s | running at 300 s; 15 survey stations |
| Alert peak | suspicious (the theft) | calm | calm | calm |
| Warnings on the plate | jets once (12 to 25 s, at 92.3 s) | none | jets once (17 s, at 95.1 s) | jets once (9 to 27 s, 48 to 291 s); tank once (4 s, at 29.9 s); helicopter on 2 of 11 (5 s) |
| Strikes, chalkings | 0 | 0 | 0 | 0; the tank fired once every run, a near miss at 33.4 s |
| Tumbles (none by a hazard) | 0 to 2 | 0 | 0 to 1 | 1 |
| Beak emptied | 0 | 0 | 0 | 0 |
| Rungs from a hazard | 0 | 0 | 0 | 0 |
| Longest stretch held up | 12 to 25 s (the jets' warning) | 0 | 16.6 s (the jets' warning) | 9 to 27 s (the jets' warning) |
| Later sorties (seed 1000) | sorties 2 to 8: jets on 2 of 7 (25 s at 78.5 s; 12 s at 93 s); without them the file is over at 98 s, with them 105 to 112 s | sorties 2 to 4: nothing met, 61 s | sorties 2 to 6: jets on 5 of 5 (11 to 16 s, 61 to 126 s); 122 to 149 s; one run suspicious | (in the row above) |

**Hazard tumbles, emptied beaks and rungs** were 0 in every one of the 86 runs.

**Where the stranger is held up:**
- In File 1 it is perched on the Dorothy May's quarter when the warning goes up. The coach's prompt is hidden while the warning is on (`Coach.jetsOn`), and the stranger waits.
- On seed 16838 it perched at 94 s and delivered at 117.6 s. On the seeds where the cue ran 25 s, the file ended 20 to 27 s later than on the others (105 against 125 to 132 s).

**Is anything unfair?** No hazard cost a stranger anything but time. The jets' warning costs up to 25 s of File 1, a fifth of the file, and is the one thing that stands between the stranger and the table.

**Is any hazard never met?**
- In 86 runs: **the tank never laid its gun in a file**, no helicopter came near enough to strike, and nothing ever struck.
- The helicopter's line came in free flight at about 218 s, and its plate showed on 2 of 11 sorties for 5 s.
- In File 3, nothing at all was met.

**Does the first meeting teach its rule?**
- Tank, yes. "The tank has seen you and is laying its gun. Practice rounds, chalk. Get behind a roof, or keep moving across it." (29.9 s), then "It missed… Do not sit still and make it easy for them." (63.7 s). But its introduction, "Tank, medium, one, with L-plates… Ride it if you like", comes at 87 s, after it has already fired.
- Jets, yes. "When the flock goes low, go low. Or sit on something."
- Helicopter, yes, in words: "Go round it, never under it." But the stranger was never within 90 m, so the rule was never tried.

**Which files are harder than in the sixth review?**
- None.
- File 4 is *much easier for a stranger*. The sixth review had 0 of 20 finishing (W-2); now 20 of 20 finish in 144 s.
- File 3's tin is home at about 21 s, against 32 s then, and the file is over at 61 s.
- File 1 is 10 to 40 s longer than D47's 93 to 95 s, but only because of the jets' wait: on later sorties without jets it is 98 s.

## 4. Medals, as a player meets them

Medals were read off `MedalWatch` stepping beside the stranger in the hazard runs. The files' own medals are given when a file is closed, which my probes did not reach through the end sheet; *inferred* from `fileRule` that each completed run above would earn its file's medal.

**What a stranger earns, and when:**
- In File 3, every one of 20 seeds: *Census Return* (the garrison's Form 3/9, Osipov counted the gulls) at 7.5 s.
- In File 3, 10 of 20 seeds: *The Charitable Crumb* (fed by somebody), at 42 to 60 s.
- In free flight: *The Theodolite Medal*, Chainman at 95.4 s and Leveller at 244.6 to 248.2 s, on all 11 sorties.
- In Files 1 and 4 and in File 7: nothing during play.

**Do the toasts cover things?** I did not see a medal toast on a picture (my pictures are posed). From the record, the census return arrives at 7.5 s, inside File 3's opening lines. *Inferred*: it lands on a busy screen.

**Does the case make a player want another go?**
- The hints are the case's best feature: "Stand on the cupola of the College above the river. It is higher than it looks."; "Leave food lying in the town for a moment too long."
- A hidden hint (`hint: null`) keeps a few as surprises, which is right.
- Picture: `m01_medal_case` (taken from the title with no save, 0 of 27 held). The case is a typed Section G sheet. Each medal has a dashed outline of its shape, its rule ("Close File 1. Unseen, the Second Class; with no question raised, the First.") and where it is earned. It is clear and it does make the next class look worth the trouble. Its "More below" plate sits over the second row's top edge, as on the end sheets.
- A real mouse click on the title's "Medal case" timed out twice in Playwright on this software renderer, while a click from the page worked and the button was the element under its own centre. I take this to be the renderer's slow frames, not the game (*not judged*).

**Are the hints enough?** For the garrison's forms, yes: each names the thing. "Fly where Tank 217's commander can see you" is the one I would follow first. But in 86 runs nothing gave the stranger a chalking, a jet strike or a rotor, so those forms are reachable only by a player who goes looking.

## 5. The owner's rows marked built (O-14 to O-66)

All pictures are on the higher preset unless named `d_`.
- "From the road" means a camera at 1.8 m (`S.cg`).
- "Air" means a free camera above (`S.ca`). The coordinates are the camera's and its target's, from `tools/review7/mk.cjs`.

| Row | Picture | Verdict | What I see |
| --- | --- | --- | --- |
| O-14 Boat Float | `o14_boat_float_from_bridge` (−284, 392), `o14_boat_float_air`, `d_o14_…` | **Plainly true** | A walled trapezoid with boats on the mud, a rail and people; the best town picture of the set. The same on the performance preset |
| O-15 boat in the jetty | `o15_o23_station_pontoon` (−215, 330, 12 m) | **Plainly true** | No boat in the pontoon. Today's long pontoon and its roofed stage are still drawn (O-23's remainder, in hand) |
| O-16 roads | `o16_southtown_from_river` | **Partly** | Southtown's houses stand on a river wall, as the row says; I did not walk every road |
| O-17 contour roads | `o17_lower_contour_road` (451, 288 → 547, 295) | **Partly** | The road is there, but the hill cut behind the houses shows as two sheer green walls, 4 to 6 m high, one each side of a house (*the cut, inferred from `hillCut.ts`*). The ugliest picture in the set |
| O-18 track | `o18_track_air`, `k04_along_platform` | **Plainly true** | Rails on ash after fa154cc, platform, canopy, signals |
| O-19 station | `o19_kingswear_station_river`, `o19_o55_station_forecourt`, `d_o19_…` | **Plainly true** | Shed, canopy and goods shed; the forecourt has a bilingual "Lower Ferry vehicles wait here" notice |
| O-20 Victoria Road | `o20_victoria_road_eye` (−560, 330), `d_o20_…` | **Plainly true** | A terrace of coloured fronts and sashes, empty of people at the moment taken |
| O-21 Old Mill Creek | `o21_old_mill_creek` | **Plainly true** | Wooded creek in the flight area |
| O-22 BRNC | `o22_college_river` (−381, 903, 59 m) | **Plainly true** | Brick and stone front, towers, terrace, banner. The first take, from 25 m, was under the hill and is replaced |
| O-23 pontoon café | `o23_booking_office_road`, `o15_o23_…` | **Plainly true** (the building) | Cream and chocolate, canopy, lead flat. The pontoon beyond is today's: in hand with landmarks4, not ranked |
| O-24 higher ferry queue | `o24_higher_ferry_queue` (−205, 1005, 12 m) | **Not seen** | My camera did not catch the queue's cars; `tests/gull/ferryQueues.test.ts` holds them dry |
| O-25 Warfleet | `o25_warfleet_in_hand` | in hand (not ranked) | |
| O-26 jets' square | no picture | from the code and its test (`jetsLights.test.ts`) | Not seen in a picture by me |
| O-27 flags and ensigns | `o27_trots_ensigns`, `o27_o47_saviours_tower` | **Partly** | The tower's flag streams; at 10 m over the trots the ensigns are too small to read the direction |
| O-28 helicopters | no picture | **True, but rarely met** | 1 visit in each of 11 free sorties, plate on 2; none in the files' 75 runs (section 3) |
| O-29, O-43 deckchairs, band | `o29_o43_bandstand`, `o58_festival_banner` | **Plainly true** | Sitters in chairs the right way round; the band in the stand |
| O-30 tank fires | `o36_tank_near` | **True in free flight, never met in a file** | Every free sortie: one lay, one round, a near miss at 33.4 s. In Files 1, 3 and 4: 0 lays in 75 runs |
| O-31, O-32 the cruiser | `o31_cruiser_from_castle`, `h7_04`, `h7_12` to `h7_15` | **Plainly true** | She is the right silhouette on the horizon from the castle; close to, the lane and the ladder are a strong image |
| O-33, O-40 File 7 and the code | `h7_*` | **Built, and not finishable by a stranger** | Section 2 |
| O-34 beds off pavements | `o34_gardens_beds` | **Plainly true** | Beds on the lawn, palms, people on the grass |
| O-35 Comrade Coco | no picture | from the lines | Not pictured |
| O-36 tank commander | `o36_tank_near` | **Plainly true** | A figure in a padded helmet in the cupola; the number 217 on the turret |
| O-37 building in the road by Coronation Park | `o37_coronation_park_road` | **Plainly true** | No building in the road; the park holds the missile troop (O-54) |
| O-38 paddle steamer | no picture | not judged | |
| O-39 patrols | `o39_patrol_near` | **Plainly true** | A pair in khaki with rifles slung, walking the Embankment's pavement |
| O-41, O-50 RDYC | `o41_o50_rdyc_river` | **Plainly true** | |
| O-42, O-53, O-62 Spittis | `o42_o53_o62_spittis_air` (400, 150, 110 m) | **Plainly true** from above | Two terraces stepped on the hill. Not seen from the road |
| O-44 hillside houses | `o44_hillside_houses`, `o48_above_town_eye` | **Partly** | From the air the town is not buried. At 1.8 m above the town (−425, 180) a house's wall still meets a bank of turf at its back corner |
| O-45 under the canopy | `o45_platform_under_canopy` | **Not seen** | My camera, at 1 m, was inside a carriage standing at the platform |
| O-46 inside the train | no picture | from `carriage.test.ts` | |
| O-47 lookouts | `o27_o47_saviours_tower` | **Plainly true** | A man at the parapet of St Saviour's |
| O-48 roads | `o17`, `o52`, `o20` | **Partly** | Dartmouth's roads read well; Kingswear's Lower Contour Road has a strip floating over turf (below) |
| O-49 Sandquay | `o49_sandquay_yard`, `u05_sandquay_yard_eye` | **Plainly true** | Yard at work, a yacht on the slip, a crane |
| O-51 cars of the era | `o51_embankment_cars`, `o36_tank_near` | **Plainly true** | Rounded saloons and estates in period colours |
| O-52 the chapel | `o52_chapel_lower_contour` (330, 195 → 345.8, 210.1) | **Not yet** at the road | The road rises as a pale strip with its edges standing above the grass; the building beside it is a grey slab of roof and wall with no detail at this distance |
| O-54 missiles | `o54_battery_park`, `o37_coronation_park_road` | **Plainly true** in the park | Six launchers in sandbagged pits round a radar, fenced, on Coronation Park. The hill site's picture missed (the camera was underground) |
| O-55, O-56 notices and posters | `o55_o56_foss_street_bills`, `o19_o55_…`, `o34_…` | **Partly** | The notices are there; on Foss Street the shops' bills are colour blocks at 1.8 m, not readable posters |
| O-57 patrol vessels | `o57_chaser_kingswear`, `o57_torpedo_boat` | **Plainly true** at Kingswear | A grey chaser with a mast and a gun, crabbers alongside. The Dartmouth picture shows a white boat: I cannot tell whether it is the torpedo boat |
| O-58 festival sign | `o58_festival_banner` | **Not seen** | The banner was out of my picture |
| O-59 permits | `o59_permit_lower_ferry` (−262, 92, 9 m) | **Plainly true** | A barrier pole, red and white, at the lower ferry's slip, with people by it |
| O-60 Noss | `o60_noss_river` | **Plainly true** | |
| O-61 File 4's title | no picture | from commit 1481204 | "Watch Your Steppe"; not pictured |
| O-63 traffic | no picture | not judged | It needs a moving picture |
| O-64 medals | `m01_medal_case` | **Plainly true** | 27 honours, 20 of them Section G's; section 4 |
| O-65 market | `o65_market_yard`, `d_o65_…` (−476, 396) | **Partly** | The yard at 1.8 m is a clutter of eaves at eye height; my camera was too close to the north range to judge |
| O-66 George & Dragon | `o66_george_dragon` (−405, 520 → −393.5, 536.8) | **Partly** | A plain white two-storey box with a sign, beside a vast empty sheet of tarmac with painted islands. The pub is right; its setting reads as a car park of today |

### The ten ugliest things met

All seen in a picture.
1. The hill-cut walls on Lower Contour Road, Kingswear (451, 288) (`o17`).
2. The chapel's road strip on Lower Contour Road, its edges standing proud of the grass, with the grey slab beside it (330, 195) (`o52`).
3. The car-park tarmac beside the George & Dragon (−400, 530) (`o66`).
4. The market yard's eaves at eye level (−476, 396) (`o65`, `d_o65`).
5. The turf against a house's back wall above the town (−425, 180) (`o48`).
6. A long grey windowless block in the middle of the town seen from (−250, 250, 40 m). It is about 150 m out on the bearing to (−450, 330); its position is *inferred*, not looked up (`o44`).
7. The red deck around the galley ventilator, flat and unlit from above (`h7_15_vent_from_above`).
8. The cruiser from the castle: right in outline, but a grey cut-out with little shading at about 500 m (`o31`).
9. Bayard's Cove's shopfronts: their glass is one flat pale sheet behind green joinery (`o39`, the corner at about (−300, 200), *estimated*).
10. Foss Street's shop windows: flat colour blocks for goods and bills at 1.8 m (−446, 432) (`o55_o56`).

### The ten most modern-looking things met

1. The South Embankment's flat white block with plain blue windows, about (−285, 200 to 240) (`a06_m1_090s`).
2. The George & Dragon's open tarmac (−400, 530) (`o66`).
3. The roads' crisp white centre lines and wide grey tarmac on the Embankment (`c_people_embankment_5m`, `o39`).
4. Bayard's Cove's corner shop: half-timbering over one sheet of plate glass (`o39`).
5. The hill-cut retaining faces, which read as modern landscaping (451, 288) (`o17`).
6. The Pannier Market yard's paving: even grey slabs (`d_o65`).
7. Kingswear forecourt's printed council notice (28, 40) (`o19_o55`).
8. Victoria Road's houses on the performance preset: smooth flat render with no texture, like new-build (−560, 330) (`d_o20`).
9. The pontoon's railings and stage at Dartmouth station: today's pontoon (in hand, not ranked) (`o15_o23`).
10. The station's flat lead roof with its balustrade, seen from the road, reads as a modern parapet (−277, 372) (`o23`). This is the weakest of the ten.

## 6. The sixth review's open findings, retaken

| Finding | Picture or source | Verdict |
| --- | --- | --- |
| W-4 Mother's last ferry, never seen | `m6.ts` and its route, read; no commit since 12 December touches it | **The same** (*from the code, not played*) |
| W-5 the campaign short and never harder | the stranger: File 1 105 to 132 s, File 3 61 s, File 4 144 s, all calm or suspicious; File 7 is 57 s for a pilot | **The same**. File 4 is now finished (it was 0 of 20), which makes the campaign shorter still for a stranger |
| W-6 the town answers once in five minutes | people's stats in the hazard runs: File 1, 0 to 1 voices and no other answer; File 3, fed on 10 of 20 and ate on 7; File 4, none | **Better in File 3, the same in Files 1 and 4** |
| W-7 the men are one man; Voronova does not read as a woman | `p2_m1_borovsky_face`, `p2_m2_kulik_face`, `p2_m2_voronova_face` beside review-6's | **The same**. The pictures are the same pose and figure; Voronova is the same khaki figure among the officers on the stand |
| W-15 the ground reads as today | `c_people_embankment_5m`, `u05_sandquay_yard_eye`, `k04_along_platform` | **Better**. Sandquay's sky-blue puddle is gone and the yard's ground is speckled; Kingswear's track is on ash. The Embankment is still clean tarmac with white lines |
| W-17 nothing new for finishing the campaign | File 7 and the medal case | **Better in part**. There is a postscript and a case, but a stranger cannot finish the postscript (X-1) |

## 7. Every player-facing line added since 12 December

Taken from the diff `57cd088c..HEAD` over `src/gull/` (strings of 12 or more characters in the files that hold lines: `story/*.ts`, `m*.ts`, `free.ts`, `medals.ts`, `garrisonPlay.ts`, `jetsPlay.ts`, `helicoptersPlay.ts`, `cast.ts`, `briefings.ts` and the UI), then read.

| Check | Result |
| --- | --- |
| Radio lines over 140 characters | **None.** In play, 0 of 62 distinct lines heard in File 7 and 0 in the hazard runs. The longest strings added are briefings, end-sheet remarks and medal citations, which are not radio |
| Key letters in a line (rule 6) | **None.** The one "Enter it as marked" is prose about the code wheel |
| American spellings | None found in prose |
| Exclamation marks from Section G | None. Every "!" is a garrison or cruiser crew bark (`story/m7.ts`, `cast.ts`), as allowed |
| Jokes at Russians as people | None. The cruiser's crew are tired men with a hose and a samovar; the jokes are at forms and tea |
| Real people's or brands' names | The Beatles and the Rolling Stones on posters ("Comrade Pepper's…"): the owner's request (O-56), a known decision (D74). "Woofen SS" is the owner's own pun (O-35). No others found |
| Grammar | "The chips in newspaper goes to the gull on the punt" (`mission.ts:2453`, generic for a plural label) |

**The five best lines:**
1. "The town will be white until it rains. It rains on Tuesday." (File 7's end)
2. "Tank, medium, one, with L-plates. The garrison is learning to drive. Ride it if you like. Mind the commander."
3. "Do not stand on her. The boatswain has a hose, and feelings about paint."
4. "The lookout has logged you. One gull, bearing uncertain. He logs every gull. It is a long book."
5. "For a long time on the wing without sitting down, which the Committee has also attempted." (The Long Sortie's citation)

## 8. How it runs

`docs/perf/budget-after.md` was read first. `node tools/budget.cjs http://127.0.0.1:4272/ <out> <preset> s05_town_roofs_oblique,s08_lower_ferry,m1_opening,m6_opening` was run on both presets (one browser, the machine shared with two other agents' test runs).

| Preset, view | Calls (cap) | Triangles (cap) | On 12 December (`docs/perf/tilebox-after-*.json`) |
| --- | --- | --- | --- |
| performance s05_town_roofs_oblique | 408 (435) | 3.46 M (3.65 M) | 400, 3.54 M |
| performance s08_lower_ferry | 661 (730) | 3.99 M (4.15 M) | 671, 3.98 M |
| performance m1_opening | 572 (595) | 3.94 M (4.2 M) | 563, 3.95 M |
| performance m6_opening | 476 (520) | 3.87 M (4.05 M) | 464, 3.86 M |
| balanced s05_town_roofs_oblique | 934 (1000) | 8.44 M (8.8 M) | 878, 8.20 M |
| balanced s08_lower_ferry | 1282 (1370) | 8.32 M (8.75 M) | 1250, 8.09 M |
| balanced m1_opening | 1665 (1750) | 11.44 M (11.65 M) | 1604, 11.18 M |
| balanced m6_opening | 1843 (1990) | 13.70 M (13.9 M) | 1757, 13.61 M |

**Every view is under its cap.** The nearest are balanced m6_opening at 98.6 per cent of its triangles, balanced m1_opening at 98.2 per cent, and performance m1_opening at 96 per cent of its calls.

**Since 12 December** the balanced views have grown by 32 to 86 calls and 0.09 to 0.26 M triangles, most of it in the shadow cascades. The groups that grew most, as a mean over the four views (`tools/budget-table.cjs`):
- **balanced:** `dart-fixed/landmark-fine` +134 k, `dart-fixed/cars` +86 k, `dart-fixed/dressing` +38 k, `dart-fixed/sandquay67` +33 k, `dart-floating/lying-1967` +23 k (the cruiser and the patrol vessels);
- **performance:** `landmark-fine` +22 k, `cars` +20 k, `sandquay67` +17 k, `roads` +16 k, `game/trains` +8 k.

The woodland and the roofscape went down a little. Run on a machine shared with two other agents' test runs; the counts do not depend on the load.

Load: `node tools/measure-load.cjs http://127.0.0.1:4272/ 3`: the title came at 26.3, 26.5 and 25.4 s (median 26.3 s; data 3.4 s, scene 16.5 s, collision 17.1 s), on SwiftShader with the machine shared. That is the same as the 20 to 30 s earlier reviews measured here.

**The frame clock on a real graphics card cannot be judged here.** Everything is SwiftShader on four shared cores, where a frame of the town takes about a second.

## 9. Findings, ranked

X-n is ranked by how much it matters to a stranger finishing and enjoying the game. Sizes: S under a day, M a few days, L a week or more.

**X-1. The literal stranger finishes File 7 on 0 of 20 starts; it lands on her deck at the vent's marker and is hosed off about 132 times with no prompt.** Size M.
- *Where:* File 7, the vent objective, on the cruiser's deck by the gun tub (the `GALLEY_VENT`).
- *How I know:* the stranger on 20 seeds, plus the smart-dropper and trackpad variants (2.2). Lines, prompts and counts come from the runs.
- *What I would do:*
  1. Make the vent's marker a drop that is not landed on. File 5's chalk circle has `dropTakesNow`, so `{land}` at the marker should never choose her deck.
  2. Give her deck a prompt: "Off her deck: {flap}. Then {poop} from over the ventilator."
  3. After the second sweep, have Mother say how, once, as File 2's `STRIKE_HELP` does.
  4. Drop the landing coach's line on File 7's deck.
- Bears on D62 and D63.

**X-2. File 7 is a 57-second file on a 600-second clock for anyone who knows the way, and its ending is one drop.** Size M.
- *Where:* File 7, whole.
- *How I know:* the pilot on 10 seeds: 56.7 to 56.8 s, A or A+.
- *What I would do:* give the cruiser a second beat after the vent: the boatswain's hose turned on the gull as it leaves, or the samovar's lid to be knocked before the drop. Or shorten the clock to what the file is, and say "a postscript" plainly on its sheet. Bears on D63.

**X-3. The jets' warning holds a stranger up for up to 25 s in File 1, at the same second on every first sitting.** Size S.
- *Where:* File 1 at 92.3 s, perched at the Dorothy May; File 4 at 95.1 s; free flight at 47.6 s.
- *How I know:* the hazard runs (section 3). `Coach.jetsOn` hides the prompt, and the stranger waits.
- *What I would do:*
  - Seed the jets by the mission's seed as well as the sortie, so first sittings differ.
  - Keep the coach's prompt under the warning when the gull is already perched and under `SAFE_LOW`: it is safe and has a job to do.

**X-4. The hazards are almost never met and never bite.** Size M.
- *How I know:* in 86 runs of Files 1, 3, 4 and free flight (section 3) there were:
  - 0 strikes, 0 chalkings and 0 rungs from a hazard;
  - no tank lay in any file;
  - a helicopter's plate on 2 of 11 free sorties.
- *What it means:* the tank, the jets and the helicopters (O-28, O-30) are scenery to the player who plays the file. File 3 meets none of them.
- *What I would do:* let the tank's round pass the files' own ground at least once while the file is being played. File 1's early round (`TANK_EARLY`) leaves before the lessons end. Bears on D59 and D60.

**X-5. The files are still short and never alarming.** Size L.
- *How I know:* the stranger's runs:
  - File 3 is over at 61 s on 20 of 20 (tin home at about 21 s), calm;
  - File 1 takes 105 to 132 s, suspicious;
  - File 4 takes 144 s, calm;
  - File 4 is now finished on 20 of 20.
- This is W-5 again. Bears on D47 and D55.

**X-6. The hill cut on Lower Contour Road shows as sheer green walls.** Size M.
- *Where:* Kingswear (451, 288).
- *How I know:* `o17_lower_contour_road`.
- *What I would do:* draw the cut's faces as rubble walls, or batter them at about 45°, where `cutBehindHouses` lowers a point by more than 2 m. This changes the ground, so it needs a bake.

**X-7. The Lower Contour Road chapel's road floats over the turf, and the building reads as a grey slab.** Size S.
- *Where:* (330, 195).
- *How I know:* `o52_chapel_lower_contour`.
- *What I would do:* carve the strip into the ground there, and check the chapel's kit from the road.

**X-8. The George & Dragon stands beside a wide empty sheet of tarmac with painted islands.** Size M.
- *Where:* about (−400, 530).
- *How I know:* `o66_george_dragon`.
- *What I would do:* in 1967 this was the market's edge, not a coach park (*inferred*; the research is landmarks' to say). Break the tarmac up with a kerbed yard, cobbles and a few parked vehicles of the era.

**X-9. The South Embankment's flat white block reads as an office of today.** Size M.
- *Where:* about (−285, 200 to 240).
- *How I know:* `a06_m1_090s`.
- *What I would do:* give it the listed-house kit, or the facade audit's look, with a cornice, sashes with glazing bars and a slate roof.

**X-10. Free flight's survey tells each station 30 to 50 s late, and the tank's introduction comes after it has fired.** Size S.
- *Where:* free flight. For example, the Boat Float's description is heard at 44.2 s at the fifth station, and St Saviour's at 123.6 s, two stations on. The tank's "Tank, medium, one, with L-plates" is at 87 s; it fired at 33.4 s.
- *How I know:* the hazard runs' record.
- *What I would do:* say a station's description when it is fixed, and drop it rather than say it two stations later. Move the tank's introduction ahead of its first lay in free flight.

**X-11. In free flight a stranger stands under a roof's survey pin with no prompt.** Size S.
- *Where:* Dartmouth Station's roof (−277, 372). The helper stood 7 m under it from about 70 s to 180 s.
- *How I know:* `f04_free_120s`, `f04_free_180s`.
- *What I would do:* give free flight File 1's "the pin is above you: {flap}" help (LAND_CLIMB).

**X-12. Two small faults in File 7's opening lines.** Size S.
- *Where:* the start of File 7.
- *The faults:*
  - "The chips in newspaper goes…" (`mission.ts:2453`).
  - Mother's "chips are at your feet: {interact}" is said at 13.3 s, after they were taken at 0 s.
- *What I would do:* say the line only while they are still at the gull's feet (a `moot` test), and make the generic delivery prompt agree with a plural label.

**X-13. The garrison's men are still one man; Voronova still does not read as a woman.** Size M.
- *How I know:* `p2_m1_borovsky_face`, `p2_m2_kulik_face`, `p2_m2_voronova_face`.
- *What I would do:* this is W-7 unchanged.

**X-14. File 1's end sheet: the "More below" plate sits over the minute line.** Size S.
- *How I know:* `a06_m1_180s`.
- *What I would do:* add a bottom pad in `SheetBody` the height of the plate.

**X-15. The Embankment's ground is still today's at a gull's eye.** Size S.
- *How I know:* `c_people_embankment_5m`.
- *What I would do:* the rest of W-15: soften or remove the centre lines, and give the tarmac some patching and wear.

**X-16. The medals the garrison issues for hazards are out of a stranger's reach.** Size S.
- *How I know:* none of Certificate of Chalking, Bird Strike or Rotor Return was won in 86 runs (section 4).
- *What I would do:* nothing to the medals. X-4 would bring them in reach. Bears on D81.

### Your five to do first

1. **X-1** File 7's deck: a prompt, no landing at the vent, and Mother's "how". The postscript should be finishable.
2. **X-3** The jets' wait in File 1: seed them per start, and keep the prompt when the gull is safe.
3. **X-10** and **X-12** The radio's timing in free flight and File 7: small, and heard by everybody.
4. **X-6** The hill-cut walls on Lower Contour Road: the ugliest thing on the map.
5. **X-2** File 7's length: decide what it is, then make the clock say so.

### The three best things

1. **File 7's opening and its lane.** The Wing's three lines at 0.2 s, the punt, the decode sheet (`h7_06` to `h7_10`, no timer, no key letters), and the flight down her side under the booms (`h7_13`) are the most cinematic minute in the game.
2. **The Boat Float and Kingswear's railway** (`o14_boat_float_from_bridge`, `k04_along_platform`, `o18_track_air`) now look like a real place in 1967.
3. **The lines.** In more than 60 new radio lines there is not one over length, not one key letter, not one cheap joke, and "It rains on Tuesday" is as good as anything in the game.
