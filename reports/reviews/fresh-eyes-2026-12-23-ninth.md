# The ninth fresh-eyes review: the eight files in order, the second sittings, the hazards, the sound by measurement (23 December 2026, agent critic9)

Branch `agent/critic9`, from `lead/small22` (98114b9), built once into this worktree and served at the root on port 4323. No game code was changed. Pictures are in `docs/screenshots/review-9/` (960×540, JPEG at quality 85, SwiftShader). They are on **Balanced** unless the name starts `p_` (Smooth) or `w`/`v` (the way in, at 1280×720 and 960×540, on the preset the game chooses for itself).

The reader I had in mind is the one of the eighth review: somebody who knows every roof in Dartmouth, was sent the link, and has never played a game like this.

## How the numbers and pictures were got

- **Game logic** means a scratch probe (`tools/review9/probe9.ts.txt`, not part of the test run) on the real, baked town, on the review's twenty starts (`REVIEW_SEEDS`). *The stranger* is `tests/gull/stranger.ts` as it stands, with every hazard the controller lays. *The pilot* is each file's own pilot, with no hazards. Neither is a person: the stranger does what the prompt says and nothing else, does not tire, and does not look about.
- **Seen in a browser** means the built game: files played by that same stranger, its controls passed to the page's own step (`tools/review9/drive.js`), or posed cameras.
- **Read** means the code or the text. **Inferred** is marked as such.
- **What I cannot judge:** the frame clock on a real graphics card, the sound (I cannot hear), a controller, a real trackpad, a calibrated screen.

## 1. First impressions

1. The loading card is still and honest; the title is two columns with File 1 dark, ringed in red, and "Sound: on" at the top right (`a01`, `a02`, `w01_title`, `v01_title`). Nothing is hidden at either size.
2. Three presses from the title to flying: File 1, Begin operation, Click to fly.
3. The nest, the pink gable and the river behind the Ready slip are still the best first screen in the game (`a04`).
4. The street at 30 s is full of people and reads at once. **Under the parked cars of the South Embankment is a hard black strip** (`a06_m1_030s`; Z-4).
5. At Bayard's Cove the setts are beautiful, and then **a tagged sentry's sight cone bleaches them to flat white**, which I took for a hole in the ground (`a06_m1_050s`; Z-6).
6. The tank's ranging shot in File 1 now happens to everyone, at about 79 s, and misses.
7. File 1 finished in 98.5 s; the carbon and the review are still the funniest pages here.
8. Free flight gives eight stations in 139 s, then a memorandum that says what has been done and what a Chainman is. Good.
9. In free flight's first three minutes come a helicopter, a tank, a lookout and a band, each with one line. It is busy, and it is never confusing.
10. The first thing I wanted and did not get: to look at my own house for as long as I liked with the plates off the picture.

**Five addresses.** *The street* (Butterwalk, `g1_*`): from the road, shops one could walk into; from the perch, right. *The quay* (Bayard's Cove, `g2_*`, `n3_*`): the best ground in the game, at 0.3 m and at 1.8 m. *The church* (St Saviour's, `g3_saviours_south_road`): a real church. *The pub* (Dartmouth Arms, `g4_dartmouth_arms_cove`): name, sign and slate where they should be; a local will be pleased. The Royal Castle Hotel (`g4_royal_castle_road`) is the best front in the town. *The station* (Kingswear, `g5_*`): the platform and canopy are right; the yard beyond is a wide field of bare cinders.

## 2. The eight files in order

Times are to the review sheet; "tail" is from the last order done to the sheet. The eighth review's stranger is in brackets where it had one.

| File | Stranger finishes | Stranger's time (median) | Pilot finishes | Pilot's time (median) | Tail (stranger) | Longest single prompt |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 20/20 | 97 to 103 s (98) [98 to 108] | 20/20 | 126 s, all A+ | 7 s | none over 11 s; 25 to 28 s with no prompt at all |
| 2 | 20/20 | 68 to 68.5 s | 20/20 | 82 s, A or A+ | 24 s | none long |
| 3 | 20/20 | 71.4 s, every start [71.3] | 20/20 | 93 s, all A+ [94] | **40 s** | 14 s |
| 4 | 20/20 | 160 to 167.5 s (163.5) [160 to 167.5] | 18/20 by the stores; 40/40 by the letter | 148 s, A+ | 33 s | 35 s, the letter |
| 5 | 20/20 | 278 to 295 s (288) | 20/20 | 543 s, all A+ | 17 s | **139 s** |
| 6 | 20/20 | 653 to 696 s (675) | 17/20 | 652 s, A or A+ | 30 s | **61 to 160 s** |
| 7 | 20/20 | 125 to 166 s (138) [120 to 161] | 20/20 | 112 s, A or A+ [111 to 116] | 23 s | 24 s |
| 8 | 20/20 | 88 to 91 s (89) [73] | 20/20 | 93 s, all A+ [68] | 18 s | 16 s, of 37 s of waiting |
| 1, second sitting | **17/20** | 169 to 205 s (170) | 20/20 | 251 s, all A | 7 s | 45 s with no prompt |
| 3, second sitting | **17/20** | 95 to 102 s (97) | 20/20 | 158 s, A or A+ | **55 s** | |

- **Pilots that did not finish are the pilots' faults, as far as I can tell.** File 4's two (seeds 48514, 127704) are caught at the foot of the ramp at 81 s by their own timing; File 6's three stop on "not on the shelter" at about 216 s, warrant in beak, having missed a landing; nothing in the file was lost. I did not find a start of a first sitting that a person could not finish.
- **The curve.** Hardest: File 6 (the most to do, the wind, one to thirteen tumbles) and, for the stranger, the second sittings. Emptiest: File 5's first two and a half minutes, then File 6's wait for half past ten. Best ending: File 6, by a distance; a print says "The last ferry, 22.45. Mrs Yeo aboard. One suitcase.", and the Adjutant's memorandum is four lines.
- **Length.** The stranger's eight files are 26½ minutes, the pilot's 31; the two second sittings add 4½ and 7. File 6 is two fifths of the stranger's game.
- **One campaign or eight exercises?** One campaign. The wheel of File 4 is what File 5 exchanges and what File 7's cipher is read with; Borovsky goes from a table to a net to a ferry ticket; the carbons answer one another. What breaks it is pace, not story: Files 1 to 4 are over in under three minutes each, then two files make the player stand still for minutes.

## 3. The second sittings

**How a player learns of them.** Three ways, all plain: a box on File 1's or 3's review sheet ("The garrison has read the report on this file. It can be sat again: 'Second sitting', beside it in the cabinet."), the button in the cabinet, and a briefing headed SECOND SITTING (`s1_03`, `s1_04`, `s1_05`). First-sitting lessons do not get in the way: there are none. The record keeps the two grades apart. The review's main button afterwards is "Back to the files", and the second sitting has no medal (D175).

**File 1's is a proper second level.** A saucer on the tea, a mug on the dispatch, a corporal in the lane, two papers instead of one, and one idea: make a noise and they all come to it. The table waits for a trick the player already knows. It takes the stranger 170 s to the first sitting's 98, and it is played differently from start to end. I would replay for it.

**And it has the worst fault I found (Z-1).** Mother says: "A carbon can be put down on a roof for a minute, Scrumpy. Section G has no rule." Do so on the Custom House gutter, the perch over the table, and about seventeen seconds later a soldier has taken it back. On all twenty of the pilot's starts he took it from 12.66 m above datum. In the game logic he walks up to the wall of the Custom House, is at 3.4 m, and half a second later is standing at 11.4 m; he picks it up, crosses the roof, and is on the quay again. In the browser he took it standing at 3.2 m, against the wall, nine metres under it, and then said "Back on the table. We say nothing." (`z1_gutter_soldier`, `z2_gutter_soldier`). Mother then says it has been put back and to try again. The advice is the trap.

**File 3's is a harder first level, and shorter than one expects.** The tin is home at 40 to 47 s; the story is then over, and the sheet comes 54 s later. In those 54 seconds the plate says "The job is done. Stand easy while the file is closed.", beside **"!! ALERT: ALARMED"**, a red screen edge, soldiers throwing caps and a gull being tumbled (`s3_08_060s`, `s3_08_070s`, `s3_08_090s`; Z-2). On 19 of 20 starts the stranger was at the third rung. It is told to stand still and is being hunted.

**Where the six lost starts were lost.** File 1: seeds 80190, 135623 (168 s) and 103947 (230 s). File 3: 32676 (116 s), 88109 (109 s), 143542 (144 s). All six: the alert ladder ran to its top (Compromised). They are the same six the agent `sitting` reported. A person who hides when told "They are searching" should do better than the stranger, who does not.

## 4. What was added since the eighth review

| What | Met by the stranger | Verdict |
| --- | --- | --- |
| **File 8 found in free flight** | **19 of 20** in ten minutes, at 320 to 352 s [0 of 20]. The twentieth (seed 24757) stood on the rocks at (555, −704) for 257 s under "The next station is inside the Old Battery. {flap} to take off, and go in at a gunport from the sea." | Done. The prompt offers the file, {signal} opens it at once, and it does (`x1_battery_*`). But **a player who takes Mother at her word and flies on is left in the casemate** with no prompt (Z-3) |
| **The stand-easy plate** | On every file | Right in calm files; wrong under an alert (Z-2) |
| **File 7's chase** | 20 of 20, 17 to 22 s [cooks seen off in 3 to 4 s]; cuffed on one start | Done, and felt. Seen from low over the water (`q7_090s`) |
| **The town's answers in File 1** | 6 to 9 in 100 s (142 over twenty starts: shouts 33, guards 27, points 23, food offered 22, waves 21, shoos 8, salutes 5, throws 3) | A pleasure. One every fourteen seconds, half of them kind, and none empties the beak |
| **The tank's ranging shot in File 1** | 20 of 20: laid at 78.7 s, fired at 83.6 s, always a near miss | Seen by everyone, and understood: plate, Mother, bang, chalk. That it is the same second on every start shows only on a replay |
| **File 4's letter** | 20 of 20 waited; made impatient, 20 of 20 called | The prompt offers both plainly ("Wait until he seals it, or {call}: he will go and ask the captain."). Waiting costs 35 s and nothing else; calling costs a rung and saves 34 s. A real choice |
| **Mother at 22.45** | In play, a print at about 606 s (`q6_606s`), and on the sheet | Seen, if the player's eyes are on the left of the screen. The gull is over the harbour mouth by then, looking at the boom |

## 5. The hazards, twenty starts each

Totals over the twenty starts of the stranger; in brackets, how many starts met it.

| | File 1 | File 1, second | File 3 | File 3, second | File 4 | Free flight, 600 s |
| --- | --- | --- | --- | --- | --- | --- |
| Tank lays its gun | 20 (20) | 14 (14) | 0 | 0 | 0 | 20 (20) |
| Rounds fired | 20 (20), all near | 2 (2), near | 0 | 0 | 0 | **0**: stood down on all 20 |
| Jets' passes | 0 | 7 (7) | 0 | 0 | 16 (16) | 36 (20), no strike |
| Helicopters' visits | 0 | 0 | 0 | 0 | 0 | 21 (20), plate up on 7 |
| Batteries, practice rounds | 0 | 1 (1), at an echo | 0 | 0 | 0 | 25 (20), all at echoes |
| **Batteries, wakings** | 0 | 0 | 0 | 0 | 0 | **0** |
| Tumbles a start | 1.2 | 2.5 | 0 | 2.4 | 0.6 | 1.7 |
| Beak emptied | 0 | 9 | 0 | 2 | 0 | 0 |
| Highest rung | 1 | 3 | 0 | 3 | 0 | 0 |
| Longest blocked stretch | 4.9 s | 28 s | 0 | 2 s | 17.5 s | 27 to 38 s |

- **Files 1 and 4 and free flight: about right.** File 1 now has one hazard, once, survivable, explained. **File 3: none at all.** It has its own danger (the glass), and I would leave it.
- **The batteries that wake (O-79) were not met once.** I take it (inferred, not traced) that the survey's first stations keep the gull beyond the 330 m at which the park wakes; by 320 s the stranger has found File 8. The free-flight figures after that are of a gull standing in a casemate (Z-3), so they understate what a wanderer meets. Flown past on purpose, the park wakes as described (section 8).
- **File 1's second sitting is where they pile up**: tank, jets and a searching corporal together, up to 28 s with a warning up.
- **When a hazard speaks, the lessons keep talking.** With "Battery tracking you · get behind a roof · 2 s" on the plate, the prompt said "Wind enough to kite. Turn to face it, over a wall or a ridge if you can." (`b3_awake_player`). The coach falls silent for the jets and for nothing else (`Coach.jetsOn`; Z-9).

## 6. The look, on Balanced

- **Water.** Good from the quay, from the air and at the moorings; the mirror has the quay in it and no hard edge (`m1`, `m1b`, `m2`, `m3`). On Smooth the same views are softer and lose nothing that matters.
- **The river as one flat cream field (Z-5).** At one exact eye, (−40, 200) at 5 m looking to (30, 130), everything below the horizon was a single colour, boats and all (`m4_kingswear_moored`; every time I went back to it; two metres to a side it was gone). Hiding one mesh cures it: `water-far`, a 40 km sheet of two triangles centred on the camera (`src/render/water.ts`). The eye was looking exactly along the seam between the two. This is a draw that goes wrong at particular eyes, and very likely the cause of E-29, "a piece of the far water goes black for a single frame" (the link is inferred). Seen on a software renderer; a real card may not do it.
- **Patches for a single frame.** None found. The first four seconds of each file and three places in free flight, filmed on Balanced at 640×360 (660 frames, every second one of 30 a second), were searched for patches black or pale in one frame only (`tools/promo/glitch.py`, `tools/review9/flash.py`). The one hit, at File 7's first frame, was the camera moving. Smooth was not filmed.
- **Ground from 0.3 m and 1.8 m.** Setts at Bayard's Cove and Sandquay, flags on the Embankment and platform 1: all hold up (`n1_embankment_18`, `n2` to `n6`). The faults: the black strip in the nose-in bays, on both presets (`d1`, `p_d1`, `d3`; Z-4), and pale slivers of paving loose in the grass by the Memorial Engine (`y9_memorial_engine`, `z_newcomen_shards`; Z-20).
- **The far shore** reads well each way (`n7`, `n8`, `n9`).
- **The castle's leads look like two swimming pools** (`g3_petrox_perch`, `z_castle_leads`; Z-15). It is the first thing one sees from St Petrox.
- **Wooded ground in shade is nearly black**, and the cliff under the castle is a chequer of yellow, green and pink facets (`h8_00_battery_from_sea`; Z-16).
- **Balanced against Smooth**: no pair differed as a fault except the cream field, which Smooth did not show at that eye.

## 7. The sound, by measurement

**I cannot hear. These are figures, not opinions.** Sixty seconds of each place, rendered by the game's own mixer at the default volumes.

| Place | Loudness | Loudest voice | Its share | First exact repeat |
| --- | --- | --- | --- | --- |
| The quay | −25.6 LUFS, −3.0 dB peak | the town | 37 % (water 35 %) | a boot, after 2.6 s |
| A street | −29.8 | the town | 78 % | a boot, after 3.4 s |
| Mid-river | −30.3 | the wind | 74 % | a flap, after 14.2 s |
| The moorings | −33.5 | the wind | 58 % (gulls 21 %, halyards 12 %) | a lap, after 7.6 s |
| Under the cliff | −30.1 | the surf | 72 % | |
| A wood | −31.1 | the wind | 39 % (wood 32 %, trees 25 %) | |
| Night | −31.8 | the wind | 60 % (trees 38 %) | |

- **The places differ, on paper**: five different leading voices in seven places. The old complaint, bells and water everywhere, is not in these figures: halyards are 12 per cent of the moorings and nothing elsewhere.
- **Footsteps repeat soonest** (Z-21).
- **The controls do what they say** (seen in the page's own gain nodes). Master at half: 0.8 to 0.4. Music off: 0. Effects at a third: 0.9 to 0.3. Mute: master 0; unmuted, the levels come back. There are three sliders and a mute.
- **Nothing plays over a sheet.** Paused: effects at 0. End sheet, title and briefing: no bed running, music at 0.3.
- **Captions.** 149 sounds, 103 with no caption. Most need none. These do, and have none: `throw` (a cap on its way to you), `huh`, `alert`, `light_on`, `light_lost`, and the helicopter's approach (only its wash is captioned). The one caption test checks the spelling of those that exist, not that a warning has one (Z-14).
- `tools/measure-sound.cjs`: 214 sounds, beds and pieces measured, none failed. Loudest peaks: one-shots −3.0, beds −4.6, music −19.6, the worst mix it can make −3.3 dBFS, so nothing clips. As heard at the default volumes a jet's pass is −16.2 LUFS and the band beside its stand −21.1.

## 8. The owner's rows O-78 to O-82

| Row | Verdict | Why |
| --- | --- | --- |
| **O-78** the audio | **Partly** | Built, and the owner has said it can stay. What I can check (levels, controls, silence over sheets, music that rests) is so. Whether it is good I cannot say |
| **O-79** batteries that come to life | **Partly** | Flown past, plainly true: klaxon, lamp, launchers round and following, siren, plate, Mother, a chalk burst that marked the gull (`b3`, `b4`). A player who has read nothing would understand it from the plate and Mother's line; from the look alone, hardly: asleep and awake differ by a red dot on a cabin and which way the missiles face (`b2` against `b5`). And nobody following the survey met it (section 5) |
| **O-80** variety across land and water | **Partly** | The figures in section 7 support it; the owner's ear has approved the first step only |
| **O-81** the credits | **Plainly true** | At both sizes the first thing under Credits is "Designer and owner", the name, the address and the licence, with working links to the licence, the source and the notices (`w02_credits`, `v02_credits`). The wording agrees with `LICENSE`. It says anyone may "play it, copy it, change it and share it"; the licence also lets them sell it (D161) |
| **O-82** jets, band | **Plainly true** | The band moves: two stills 0.7 s apart differ at the arms and instruments (`o82_bandstand_1`, `o82_bandstand_2`). A jet's pass is −16.2 LUFS and the band −21.1, against about −26 for the quay |

## 9. The eighth review's findings, retaken

| Row | Verdict | Evidence |
| --- | --- | --- |
| Y-1 File 8 not found | **Done** | 19 of 20 |
| Y-2 hazards not met in files | **Better** | File 1's shot 20 of 20, File 4's jets 16 of 20; File 3 still none; no battery or helicopter in any file |
| Y-3 title in one column | **Done** | `w01_title` |
| Y-4 File 8's table | **Done** at the table; **the same fault is now at the gun** | `q8_025s`, `q8_035s`, `q8_045s` (Z-7) |
| Y-5 plates over Scrumpy | **Better** | Clear in play (`q3_040s`); in `o76_scrumpy_chase`, posed as before, the prompt still crosses the nest |
| Y-6 every start the same; no middle | **File 8 better** (88.1 to 90.6 s; the pen is a real beat); **File 3 the same** | 71.3 to 71.4 s on twenty starts |
| Y-7 File 4's walk out | **Done** | The letter |
| Y-8 File 7's chase | **Done** | 17 to 22 s |
| Y-9 bare rooms | **Better** | Vaults and box files in the archive (`x1_battery_120s`); the passage and stair are still cream and green boxes (`q8_055s`) |
| Y-10 inns in tarmac | **Better** | `g2_floating_bridge_perch`, `o66_george_dragon`: a yard, though still a wide one |
| Y-11 Lower Ferry's cap | **Done** | Section 12 |
| Y-12 mute | **Done** | Section 7 |
| Y-13 "issued" twice | **Done** | read: "Found in the field" |
| Y-14 six degrees | **Done** | read; and the carbon says six |
| Y-15 "Shift or Shift" | **Done** | `w06_controls` |
| Y-16 van's mirror, dark glass | **Done**, by a general look | Nothing wrong seen among the parked cars; no close picture taken again |
| Y-17 the find line's place | **Done** | It is the first thing said, with the offer |
| Y-18 last words with no prompt | **Better** | The plate is there; the tails are not shorter (File 3 40 s, File 4 33 s), and see Z-2 |
| Y-19 "a marina since 1965" | **Done** | read |

## 10. Every line added since the eighth review

523 strings, read in one go. No radio line is over 140 characters; no key letters; no American spellings; no brand or real person; no exclamation mark from Section G; nothing aimed at Russians as people. The writing is the best thing in the game and has not slipped: "Back on the table. We say nothing.", "The Marshal is at her hatch. He has asked the sentry whether he is happy. The sentry said no."

- Two prompts are too much to read in flight: "Nobody is in earshot. {flap} off, {land} on the table, {interact} twice: the mug, then the dispatch." and its sister in the air.
- File 2 gave a flying lesson after the job was done: "Steady. Brake with {back} before you touch down…" under "Stand easy" (`q2_080s`; Z-22).
- The tests hold length, key letters and voice. They do not hold American spelling, brand names, or how much one prompt asks. By reading only.

## 11. The way in, the cabinet and the way out

- **By the keyboard alone, at both sizes, nothing was out of reach**: Tab from the title, three presses to flying, a plain focus ring, and Escape back from Credits, Settings, the medal case and Controls. It took about 90 s here, nearly all of it this machine's drawing. By the pointer the same three clicks do it; I pressed the page's buttons from a script and did not test a real hand's aim.
- **Leaving in the middle** says what it costs: "Abandon the operation and go back to the title screen? This run's progress will be lost." and offers Cancel. Back at the title the cabinet is as it was (`w11_left`).
- **At 960×540, once files are finished, the cabinet's rows crowd**: the title and "Best: A+" touch, and the row in focus cuts the next one's edge (`s1_04`, `s1_11`, `s3_01`; Z-18).

## 12. How it runs

`tools/budget.cjs`, draw calls and triangles a frame, against the caps of the `budget` suite:

| View | Smooth | Cap | Balanced | Cap |
| --- | --- | --- | --- | --- |
| `s05_town_roofs_oblique` | 400, 3.52 M | 435, 3.65 M | 906, 8.51 M | 1,000, 8.80 M |
| `s08_lower_ferry` | 664, 4.07 M | 730, 4.15 M | 1,288, 8.45 M | 1,370, 8.75 M |
| `m1_opening` | 563, 3.99 M | 595, 4.20 M | 1,554, 11.23 M | 1,750, 11.65 M |
| `m6_opening` | 470, 3.91 M | 520, 4.05 M | 1,820, 13.68 M | 1,990, 13.90 M |

Every view is lighter than at the eighth review, on both presets, so no view grew; I did not compare the groups one by one. The nearest to its cap is `m6_opening` on Balanced, at 98.4 per cent of its triangles, then `s08` on Smooth at 98. Load to the title: 26.4, 29.8 and 32.1 s, median **29.8 s** [25.8], on a machine that others were using; I would not call it slower on that evidence.

I cannot judge the frame clock.

## 13. Findings, ranked

By how much each matters to a stranger finding, finishing and enjoying the game.

| # | What | Where | How known | Size | To do |
| --- | --- | --- | --- | --- | --- |
| Z-1 | **A soldier takes the carbon off a roof nine metres up**, just after Mother says a roof is a safe place for it | File 1, second sitting, the Custom House gutter (−320, 59, h 12.7) | Logic, 20 of 20 pilots; browser (`z1`, `z2`) | S | A guard leaves alone what lies more than 1.5 m above the ground he stands on (`Guard.checkItems`, `doRecover`), and a test that sets the carbon on the gutter |
| Z-2 | **"The job is done. Stand easy" beside "!! ALERT: ALARMED"**, for 54 s | File 3, second sitting, from the tin's delivery; also over "SEARCHING" in File 6 | Browser (`s3_08_060s` to `_090s`, `q6_640s`); logic, 19 of 20 at rung 3 | S | When the last order is done the garrison stands down too (the ladder falls, nobody throws); and bring the sheet within 25 s |
| Z-3 | **Fly on from the Old Battery, as offered, and nothing says how to get out**: the pin is behind the brick, and there is no prompt | Free flight, the casemate (547, −690, h 18) | Logic: with the offer declined, the 3 starts run stood there for 275 to 280 s, to the end | S | After the offer lapses: "Out by the gunport: {flap}, and out to sea", until outside |
| Z-4 | **A hard black strip under the nose-in cars** | South and North Embankment bays, about (−286, 215); both presets | Browser (`a06_m1_030s`, `d1`, `d3`, `p_d1`); cause read, not tried: the tar's crown term goes below zero past the road's edge | S | Clamp `crown` to 1 (`src/render/roads.ts:2285`) |
| Z-5 | **At some eyes the whole river is drawn as one flat colour** | (−40, 200, 5) to (30, 130, 6), Balanced | Browser, every time; gone with `water-far` hidden. That it is E-29's black patch is inferred | S | A ring with a hole for the far sheet (the near mesh covers 1.8 km), not two triangles meeting under the eye |
| Z-6 | **A calm tagged guard's sight cone bleaches the ground white in sun** | File 1, the table | Browser (`a06_m1_050s`) | S | Blend it, do not add it (`coneMesh`), or a third of the strength by day |
| Z-7 | **File 8's waits are spent looking at the back of a gun**: neither the gull nor the man to let by is on the screen | File 8, by the 64-pounder, 37 s of an 89 s file | Browser (`q8_025s`, `q8_035s`, `q8_045s`) | S | Give the hiding place its own camera, with the doorway in it |
| Z-8 | **The batteries that wake are never met by a stranger** | Free flight; the park and the hill | Logic, 0 in 20 starts | S | A survey station by the park early in the route, or a line from Mother that sends one past |
| Z-9 | **The lessons talk over a battery's warning** ("Wind enough to kite" at 2 s to go) | The coach; free flight | Browser (`b3_awake_player`), code | S | Silence the coach for any hazard's plate, as for the jets |
| Z-10 | **Two long stands under one unchanging prompt**: File 5's 139 s, File 6's 61 to 160 s | File 5 to mid-river; File 6 before half past ten | Logic, every start | M | File 5: board later, or one thing to do on the way over. File 6: let the clock run on when she is in place |
| Z-11 | **File 3's second sitting is over in 43 s, and always in uproar** | File 3, second sitting | Logic, twenty starts; browser | M | One more place for the tin to go, or for the gull to wait, before home |
| Z-12 | **A print's quotation covers the first words of the prompt** at 960×540 | Any file with a tagged man's print; File 6 at 200 and 300 s | Browser (`q6_200s`, `q6_300s`) | S | End the print's plate above the prompt's band |
| Z-13 | **Some optional orders look out of reach**: File 7's "come back clean" and File 6's chip and blessing failed on every start | Files 6 and 7 | Logic, 0 of 20 each; the stranger does not try for them | S | Check each can be done by a person who tries |
| Z-14 | **Warnings with no caption**: a cap thrown, the alert, the searchlight on and lost, a helicopter coming | `fx/captions` | Read | S | Six captions, and a test that every warning has one |
| Z-15 | **The castle's lead roofs look like swimming pools** | Dartmouth Castle | Browser (`z_castle_leads`) | S | A greyer, rougher lead |
| Z-16 | **Wooded ground in shade is nearly black**, and the castle's cliff is a chequer | Hillsides; under the castle | Browser (`h8_00`, `g3_petrox_perch`) | M | Lift the shade; blend the cliff's facets |
| Z-17 | **25 to 28 s with no prompt in the first file** | File 1, about 24 to 52 s | Logic, 20 of 20 | S | One line towards the cove |
| Z-18 | **The cabinet's rows crowd at 960×540** once there are grades | The title | Browser (`s1_04`, `s1_11`) | S | Two pixels, and a narrower grade |
| Z-19 | **Captain Chaikin's print is a grey blur of water** | File 6 | Browser (`q6_640s`) | S | Wait for the conning tower |
| Z-20 | **Loose slivers of paving** in the grass by the Memorial Engine | Royal Avenue Gardens, (−361, 471) | Browser (`y9`, `z_newcomen_shards`) | S | Take them out of the mask |
| Z-21 | **The same boot is heard again within 3 s** | The quay, the streets | Measured | S | More takes, or no take twice running |
| Z-22 | **A flying lesson after the job is done** | File 2, about 80 s | Browser, once (`q2_080s`) | S | No teaching lines once standing easy |
| Z-23 | **File 7 opens on a mast drawn through Scrumpy and a sail cut into brown spikes** (found last; by weight it belongs beside Z-7) | File 7, the wheelhouse roof, the resting camera, from the second or so it settles | Browser (`r_m7_opening_4s`) | S | Rest that camera to one side of the mizzen, clear of the sail |

### My five, to do first

Z-1, Z-2, Z-3, Z-4, Z-6: all small, all on a first evening's play, and the first two are what a returning player meets.

### The three best things

1. **File 6's ending**, from the ring in the pot to "3. Leave him alone."
2. **File 1's second sitting** as an idea: the player's own first visit has become the garrison's new rules.
3. **The words**, everywhere, still.
