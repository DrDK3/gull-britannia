# The fifth fresh-eyes review, 11 December 2026

Agent critic5, on `agent/critic5` (from `lead/green3`, which `main` is about to become). Pictures in
`docs/screenshots/review-5/`, made by `tools/review5/` (one browser at a time, 960×540, the default preset unless the
name starts `h_`). Numbers from scratch tests on the real town, deleted before each commit; each says how it was got.

## 1. First impressions (written before reading the earlier reviews)

Title, File 1's briefing, its Ready gate and its first two minutes, played by the fourth review's literal stranger
(held keys only; pictures `a02` to `a06_m1_120s`).

- **The title is quiet and confident** (`a02_title`): a stamped dossier over a real-looking town and river. Six files,
  five locked with dotted borders, a clear first button. Nothing tells me what kind of game this is (a gull, flying,
  stealth) except the strapline; the town behind the card does more of that work than the card does.
- **The briefing reads well** (`a03_briefing_m1`): one paragraph of premise, a joke at the end, four orders. The fourth
  order fades under the fold with no sign there is more to scroll; I nearly missed that there is a delivery.
- **The Ready gate is the best first picture the game has** (`a04_ready_m1`): the gull in a cartoon nest on a roof,
  the Embankment, the pontoons and the hill behind. A stranger knows at once they are a gull above a real town.
- **The first second is a black screen** with only "Hold Space to take off" (`a05_first_second`). The fourth review's
  picture is the same, so it may be the capture (the frame is taken from a frozen script); I cannot tell from here
  whether a player sees it.
- **The first minute works.** At 20 s the gull is up with a marker at 60 m and the gull's own chatter (`a06_m1_020s`).
  At 40 s it is on the pavement among other gulls eating a stolen chip, with a photograph card of the clerk ("Subject:
  WIDGER, Mr. Finance Section. Lunch in progress.") and his line "I shall minute this." (`a06_m1_040s`). That card is
  the first time a character is *someone*. The street at a gull's eye is flat grey planes and a blank grey wall.
- **By 90 s the screen is crowded.** Over the cove there are seven plates at once: status, clock, orders, wind, a
  photograph card, its quote, the sentry's routine, a prompt and Mother (`a06_m1_090s`). The sentry himself, the table
  and the dispatch are not in the picture: the stranger is on the Custom House gutter looking out over the river, and
  everything it needs is below and behind the camera. The routine plate ("post · 9 s, then tea; Watching · 13 s") tells
  me more than the world does.
- **At two minutes the stranger is waiting on a roof** for a back to be turned that it cannot see (`a06_m1_120s`). The
  writing is good ("Good day, madam. I should like one pasty, if you please."), and Mother is exactly the voice the
  owner likes. What I want, as a stranger, is to *see* the sentry turn his back.

One line: the first two minutes now teach, and the people are introduced with real wit; the danger has moved to the
middle of File 1, where the thing you are stealing is off the screen and the HUD has to tell you what the camera does
not.

## How this review got its numbers and pictures

- **Pictures** (`docs/screenshots/review-5/`, 960×540, SwiftShader, default preset unless `h_`): made by
  `tools/review5/mk.cjs` and `run.sh`, one browser at a time. Pieces: `a` (first impressions), `m` (the files'
  middles), `e` (the end sheets), `k`, `hk`, `k2`, `hk2` (Kingswear on both presets), `r1`, `r2` (the fourth review's
  views retaken under their names), `u` (the ugliest and most modern), `f`, `hf` (feet, counts only).
- **How each moment was reached.** File 1's first two minutes: real input (the fourth review's literal stranger,
  keys sent to the window). The files' middles (`m_*`): **placed, for the picture only**: the file opened with its
  lessons skipped, the gull held on its start while the file's own clock ran to the moment a competent pilot reached
  it, then put where that pilot was. The objectives in those pictures are therefore not done (their plates still show
  the first order); the people's rounds and the clocks are the file's own. The end sheets (`e_*`): **ended through the
  campaign suite's own hooks** (`win` and `lose` in `tests/e2e/campaign.e2e.cjs`), so their scores are the hook's, not
  a played run's; the played scores below are the pilots'.
- **Numbers** come from three scratch Vitest probes on the real, baked town (deleted before each commit; their output
  is in the scratch directory):
  - *the competent pilots* (`tests/gull/m1pilot.ts` to `m6pilot.ts`, each file's main quiet route, the player's inputs
    only) on **twenty seeds each**; File 2's pilot exists only on the stand-in town (`m2pilot.test.ts`'s `strike`), so
    its twenty are of the strike alone;
  - *a timeline* of each pilot's run (every objective change, every line said, who stood within 40 m), seed 7 or 1967;
  - *the literal stranger* (`tests/gull/stranger.ts`, the fourth review's: follows the marker, holds {land} within 20 m
    of it, presses what the prompt names, nothing clever) playing **whole files** with the game's movers laid as the
    controller lays them, capped at 20 minutes of the file's clock: twenty seeds of File 1, five each of Files 2 to 5,
    two of File 6 (the machine was shared; the rest did not fit).

## 2. Every file from its third minute to its end sheet

### The pilots' figures (twenty seeds each; lessons skipped, so add 15 to 25 s for a first play)

| File | Finished | Time to the end sheet (s) | Grade | Where the others stopped |
| --- | --- | --- | --- | --- |
| 1 A Chip Off the Old Block | 18 / 20 | 124 to 129 | A+ every time (1,590, Ghost) | 2 seeds (88109, 135623): seen climbing out of the cove at 72 s (suspicion 72), and the delivery to the Dorothy May did not happen by 161 s |
| 2 The Inspection | 20 / 20 strikes broke the parade | about 107 s to the break (stand-in town only) | — | none |
| 3 Low Tide | 20 / 20 | 96 every time | A+ (1,700, Ghost) | none |
| 4 Das Boot, Das Gull | 20 / 20 | 205 to 209 | A+ (1,850, Ghost) | none |
| 5 The Dachshund Exchange | 20 / 20 | 555 to 557 | A+ (1,850, Ghost) | none |
| 6 The Last Ferry | 15 / 20 | 884 to 939 | A+ 10, A 5 (Shadow) | 2 seeds: Borovsky's ferry queue "never lined up" by 325 s; 3 seeds: "he never faced the gull" at the pontoon rail (222 to 246 s). Both are the pilot giving up, by its own patience, on a moment the seed did not offer |

How I read it: a competent player finishes every file, and the seed barely moves the time (File 3 took 96 s on all
twenty). **The campaign, played well, is about 32 minutes of flying** (126 + about 110 for File 2 + 96 + 206 + 556 + 913
s), and more than half of it is File 6. Files 1, 3 and 4 are each over in two to three and a half minutes.

### The literal stranger, playing whole files

| File | Runs | Finished | What happened |
| --- | --- | --- | --- |
| 1 | 20 | 0 | Lunch in all 20, the sentry tagged in all 20; then it sat on the Custom House gutter or the quay 5 to 9 m from the table until the courier came back at 13.30 (18 runs, Compromised at 617 s), or was seen hanging there (2 runs, ALARMED, 153 and 164 s). It never took the dispatch. The prompt it was waiting on says "His back is turned. The table is yours: go." and names no action, and the marker is on a table that is not a perch |
| 2 | 5 | 0 | Tagged Voronova and signalled the Wing in every run (by 20 s), then never struck: the stranger does not drop on {poop}. The file has no clock and cannot be lost, so it ran the full 20 minutes and was still going |
| 3 | 5 | 0 | Reached the Dorothy May at 11 s in all five and took the tin in four (157 to 221 s). Then it held {land} at the nest's marker and landed, each time, on another perch 2 to 8 m from the nest at about 17.7 m (the nest is at 16 m), took off, and landed there again, for 17 minutes. Two runs ended Compromised by Lockdown (the search reached the gull); three were still going at 20 minutes, because once the tin is out of the pot the file has no clock |
| 4 | 5 | 0 | Aboard at 9 s in all five; the wheel taken in three (at 15 s); then it flew to Mrs Wimbush's marker on the hotel roof and stood 3 m off it, and never delivered; two runs were put out on the quay in a bucket at 481 s |
| 5 | 5 | 0 | Never landed on the moving ferry with the wheel; Compromised at 267 s in all five ("The Marshal has let the skipper go regardless. He wanted his tea.") |
| 6 | 2 | 0 | Rode the gale to 140 to 160 m over the castle; the warrant never taken; the hand-over, key and chain marked failed at 577 to 600 s while the ending was said on the radio; still going at 20 minutes (V-4) |

The stranger is dull on purpose, and a person would do better: they would see that they are 3 m from Mrs Wimbush and
hop. But two of its failures are the game's, not the stranger's, and they are the most useful numbers in this
review: **holding {land} at a marker lands the gull on the perch beside it** (Files 3 and 4, seven runs of ten that had
the item), and **the "go" moment in File 1 does not say what to do** (twenty of twenty). See V-1 and V-2.

### File 1, A Chip Off the Old Block: from the third minute

The competent route: on the Custom House gutter at 28 s, his back turns for the river wall at 60 s, the dispatch taken
at 63 s, THEFT DISCOVERED and SUSPICIOUS at 69 s, calm at 107 s, the Dorothy May at 111 s, lunch at 124 s, the end at
126 s (timeline).

- **Where it is and what it says.** On the gutter the radio says "Lovely spot. A calm sentry won't look up this
  high. … Wait for his back." and the prompt "He is watching the table. Wait for his back." The routine plate counts
  his round ("post · 9 s, then tea; Watching · 13 s"; `a06_m1_090s`). When it turns, the prompt becomes "His back is
  turned. The table is yours: go." It is the right line at the right moment, but from the gutter **the chase camera
  shows slates, not the table** (`m_m1_028_gutter_table`, `m_m1_060_window`: the gull is on the roof, the table is
  under the eaves and out of the picture). A stranger learns from the plate that his back is turned; they cannot see
  where "the table" is or what pressing what will take it.
- **Who is on screen.** Borovsky is plainly there at the gull's eye on the quay, in his greens by the lamp, with a
  speech bubble: "My dispatch is on the table. It is watched. I may be at ease." (`r_custom_house_front_eye2`). The
  photograph cards introduce the clerk, Borovsky and Utkin as they come into view (`a06_m1_040s`, `a06_m1_120s`).
  The courier is a card and a line ("Good day, madam. I should like one pasty, if you please."); he is never seen
  coming back unless the player loses.
- **Failing.** Two ways: hang about in sight (the alarm, about two and a half minutes in for the stranger) or wait
  (the courier at 13.30, ten minutes in). Both end the file with "He has it. That is that. Come home, Scrumpy." and a
  Compromised sheet whose first button is "Try again"; the second try starts from the nest, with the lessons skipped
  only if the player skips them. The clock is shown all along ("Courier back from lunch 13.30 · 9:12"). Fair.
- **The end.** The delivery ("That hand belongs to a friend. The mackerel is yours.") and lunch ("Regulations, I'm
  afraid.") come close together, then the sheets: see "The end sheets" below.

### File 2, The Inspection

- **The stand and Voronova read at once** (`m_m2_000_stand_voronova`): the reviewing stand dressed in red, the crowd
  along the Embankment, a card ("Subject: VORONOVA, Lt. Adjutant. Good at her job.") and her line "That one has been on
  the same chimney for nine minutes. Gulls do not have nine minutes." That is the best introduction of a character in
  the game.
- **The parade at the stand** (`m_m2_parade_at_stand`): the column in the street, question marks over the crowd,
  SUSPICIOUS. It reads as a parade from 16 m.
- **Failing.** File 2 has no clock and cannot be lost (the campaign suite says so: "File 2 cannot be lost in play").
  A player who cannot break the formation marches up and down with it for ever; the stranger was still there at 20
  minutes. That is kind, but there is no "Try again" and no hint after the third miss. (State: stranger, five runs.)
- **The pilot** breaks the parade on twenty seeds of twenty, but only on the stand-in town; no pilot flies File 2 on
  the real town, so its length there is not measured.

### File 3, Low Tide

The competent route: under the Embankment wall at 17 s, on the Dorothy May's wheelhouse at 33 s with five of the
search party within 31 m (Kulik, Osipov, Lapin, Dunayev, Voronova), the tin at 35 s, home at 58 s, the end sheet at
96 s.

- **It is the best-looking file** (`m_m3_017_wall_boat_float`, `m_m3_033_dorothy_may_search`): the Boat Float drained,
  twenty boats on the mud, the Dorothy May among them, the skipper's card ("Tide was wrong for parades. Could have told
  them."), and the plate "The tower reads the legs of a gull standing in his glass: fly while it is on you."
- **It is too short to be the file it promises.** The search party works "through them in the order of a typed list.
  The Dorothy May is ninth." The pilot is in and out before the list reaches boat two. The list, the twelve boats, the
  read on the leg-ring and the Wing in a net are all there in the radio (timeline), but a competent player meets none
  of them as an obstacle.
- **The landing at the nest** is where the stranger failed every time (above; V-1).
- **The end.** "I've seen their list. It's in my handwriting." at 58 s is the strongest turn of the story so far, and it
  arrives in a radio box while the gull is landing.

### File 4, Das Boot, Das Gull

The competent route: on the jetty's lamp at 6 s (Borovsky tagged), by the hatch at 19 s as he turns for a crate, aboard
at 20 s, over the wireless office at 31 s, waiting until Michman Golubev goes to report (85 s), the wheel, walked aft
past the dog and out, Mrs Wimbush at 153 s, the end at 206 s.

- **The approach reads** (`m_m4_018_hatch`): the jetty, the plate "Borovsky turns his back on the hatch to take each
  crate: drop in then.", his speech "Nine. Ten. Dear Mama, today I guard a boat that goes under the water."
- **Inside S-197 I could not photograph.** A gull placed at the wireless office's point stands on the casing beside the
  conning tower (`m_m4_040_wireless_office`, `m_m4_100_inside_walk`); I did not find how the game shows the interior
  to a placed gull, so I cannot say how the inside looks or whether the captain, the dog and Golubev are seen. The
  timeline puts six of the crew within 11 m of the gull in the office.
- **The long wait.** 52 s of the file's 206 are spent perched over the office waiting for Golubev to leave; the plate
  and the radio say nothing in that time (timeline: no line between 33 s and 85 s).
- **Failing.** The hatch shuts with the last crate (the plate counts them: "Hatch shuts (23 crates left) 21.26"); a
  gull caught aboard goes out on the quay in a potato bucket, which is the best Compromised in the game.

### File 5, The Dachshund Exchange

The competent route: on the paddle box at 6 s, the wheel in the chalk circle at 155 s (mid-river), the skipper freed at
156 s, the Padre's service done at 220 s, then **192 s on the Kingswear gate post** waiting for the dog (220 to 412 s),
the film at 412 s, a 984 m flight back to the Boat Float (126 s), the end at 555 s.

- **The ferry is a good set** (`m_m5_150_ferry_midriver`): the Higher Ferry under way, Mrs Wimbush's card ("Walk it,
  dear. Nobody flies a tin."), the plate "The ferry is a roof that moves. Land on her and she carries you."
- **The Kingswear slip at 255 s** (`m_m5_255_kingswear_gate_dog`, placed): a queue of cars down the slip to the water,
  the file's own countdown ("Mid-river ends 06.49 · 0:04") in red; Krull and his dog were not in the frame, so the
  gate's moment is not pictured. The last cars of the queue look to stand in the water; I did not check it.
- **Half the file is waiting.** Of 555 s, about 150 s are the ferry's crossing and 192 s the gate post. The waiting is
  watched (Krull, his dog, Borovsky at the gate within 2 m) and the lines are good, but nothing on screen counts it
  down or says "he will come to the gate".
- **The twist lands in a radio box during a flight home**: "Nobody sold us, Scrumpy. We were minuted." (538 s). It is
  the line of the campaign; it should not have to compete with flying.
- **Failing.** The stranger could not land on the moving ferry and lost the file at 267 s every time; the plate's
  instruction is right, but a player who misses the ferry once has lost the file (there is one crossing).

### File 6, The Last Ferry

The competent route: up-river into the gale to the Colonel's window (133 s), the warrant at 152 s, the pontoon and
Borovsky's hand at 209 s, **139 s on the Harbour Office roof** waiting for Mother's broadcast at 22.30 (236 to 375 s),
Mrs Wimbush's moon side to the castle (429 s), **156 s at the castle** waiting for S-197 to meet the chain (585 s), then
**a 1.4 km flight home into the gale with the ring: 288 s** (591 to 879 s), the end at 913 s.

- **Its middle, placed** (`m_m6_140_colonels_window`, `m_m6_205_pontoon_borovsky`, `m_m6_380_wimbush_key`,
  `m_m6_580_castle_chain`): the prompt at the Colonel's window reads well ("The Colonel dozes. When his head drops, in
  at the window: two pulls, as in File 1. Or spoil his tea."), and Borovsky, Kulik and Dunayev stand within 16 m of the
  pontoon at 205 s. Because the gull was held on its start, these pictures also show V-4: the story's lines ran on to
  "Leave the ring in the pot. Thank you, Scrumpy." with the warrant still in the in-tray.
- **The sky now does what the story does** (`o01`, `o02`, `o03`: from a lit evening to deep dusk with the town's
  windows lit), and the alert plate says why it is SEARCHING ("GULLS REGARDED AFTER DARK").
- **The last five minutes are a commute.** After the chain, the file's climax, the player flies 1.4 km against 34 knots
  to put the ring in the pot. The radio fills it ("Good evening, Dorothy. Sit down. It's lumpy off the Castle."; the
  Marshal's "There is nothing here to occupy."), but nothing happens to the gull, and a stranger at a real frame rate
  may not still be there for "Thank you", which is the payoff of six files.
- **Failing here is costly.** File 6 lost at minute 12 starts again at minute 0. Fifteen of twenty competent runs
  finish; the other five stalled on Borovsky (above).

### The end sheets

Every file ends on three sheets (four in File 6): the garrison's own paper (the INTERCEPTED carbon, with a photograph
taken in the file's last frame), Mother's DEBRIEF, and the PERFORMANCE REVIEW with the Committee's remarks; File 6 adds
AFTERWARDS. Pictures `e_m1_lost1_intercept` to `e_m6_won4_review` and `e_title_after`, each file won (and File 1 also
lost) through the campaign suite's hooks, so the times read 0:00 and File 2's review reads B with "0 hits on the
parade": those are the hooks', not a player's.

- **The intercepted carbons are the best writing in the game and the best idea in it.** Borovsky's incident report
  for a lost File 1 ("Gulls present (several). Gulls not given anything. RECOMMENDATION: None. A good day." with
  Voronova's minute "'Several' is not a number. See me.", `e_m1_lost1_intercept`); the same report for a won one ("Table
  present. Dispatch absent. … Perhaps fewer gulls."); Voronova's memorandum on THE GULL QUESTION (`e_m2_won1_intercept`);
  OTLIV's return ("Crabs: 1 (escaped)."); S-197's deck log ("21.20 No bird. 21.24 No bird (second occasion)."); and File
  6's three lines: "1. There is one gull. 2. I have counted. 3. Leave him alone." These are where the characters become
  people, and they are seen only by a player who finishes.
- **Each debrief hands on to the next file**: File 1's manifest names S-197 and sends for the Wing; File 2's Order names
  OTLIV and Annex A; File 3 reveals the list is Section G's own register and that S-197's set would take the third
  bearing; File 4 leaves Borovsky's leave in the in-tray; File 5 says "We were minuted" and that the Committee meets on
  Friday; File 6 closes every thread. The story holds together across six files, which few games of this size manage.
- **But the debriefs do not fit the sheet.** At 540 lines the long debriefs run under the button bar behind a fade, and
  the sentence that carries the next file is the one cut: in File 3, "S-197, which carries the set that would take the
  third, berths at Sandquay …" (`e_m3_won2_debrief`); in File 5, "The Committee meets on Friday to dissolve Section G.
  S-197 sails on Friday evening …" (`e_m5_won2_debrief`); the INTERCEPTED sheets lose their signature
  (`e_m2_won1_intercept`); the Compromised review's REMARKS OF THE COMMITTEE start under the bar
  (`e_m1_lost4_review`). The text scrolls, but nothing says so. At 1080 lines it may fit; I did not take it there. (V-6)
- **One photograph is a blur**: File 3's debrief, "The College. Mr Tozer within, with flask.", is a grey wall at close
  range (`e_m3_won2_debrief`). The others are good: the cove's table with Borovsky (`e_m1_lost1_intercept`), the stand
  with its flag (`e_m2_won1_intercept`), the Pannier Market (`e_m5_won2_debrief`).
- **The review sheets** read well and grade generously; the Committee's remarks are funny on every one ("The Committee
  is not clear what a cipher wheel is for, and does not wish to be told."). The Compromised review is kind ("The
  operation was lost. The operative was not.") and its first button is "Try again".
- **The end of the campaign** (`e_m6_won3_afterwards`, `e_title_after`): AFTERWARDS is five short paragraphs and lands
  ("Mr Widger offers a chip. He does not minute it."). The title then says "The campaign is complete. Section G was
  dissolved at ten o'clock, by minute. The gull was not consulted, and is still here." and shows each file's best grade.

### Free flight's survey

Twenty-two stations in four districts (`src/gull/game/survey.ts`); a nearest-neighbour tour from the nest is 5.4 km,
about seven and a half minutes of cruising, so the survey is a 12 to 15 minute errand with three memoranda (a third,
two-thirds, complete) and a line on the title screen when it is done. I did not fly it through; the survey's own test
flies two stations.

### The campaign as one thing

- **Length:** about 32 minutes of competent flying; a first play with lessons, briefings, failures and the sheets is
  more like 70 to 100 minutes (inferred: the stranger failed every file at least once).
- **Do the files differ in what the player does?** Yes, more than most games of this size: steal from a table (1), lead
  a bombing run (2), a stealth fetch under a glass (3), walk a heavy thing out of a submarine (4), ride a moving ferry
  and wait on a dog (5), a night errand in a gale with an escort (6). Each file has a new verb or a new rule.
- **Does the difficulty rise?** Not in the pilots' figures: Files 1, 3 and 4 are each two to three and a half minutes,
  File 3 the shortest of all. What rises is the *waiting*: 0 s in File 3, 52 s in 4, about 340 s in 5, about 300 s in 6.
- **What a player is given for finishing all six:** "Thank you." from Mother, the Afterwards sheet, the title's
  campaign-complete line, and Form 7G with six pages. There is no seventh thing.
- **What there is to come back for:** grades (every file has Ghost, Saboteur, Shadow and Hooligan ways through, and the
  pilots show at least three per file), the optional orders, the survey, and free flight. Good, if the player knows; the
  title does not say a file can be replayed for another approach.


## 3. Yesterday's work, retaken; the ugliest and the most modern; feet

### The fourth review's views, retaken under its names

Same step, same place, today's build (`tools/review5/mk.cjs`, pieces `r1`, `r2`; the fourth review's pictures are in
`docs/screenshots/review-4/` under the same names).

| Review 4 | What it was about | Picture | Verdict |
| --- | --- | --- | --- |
| U-9 | The boom across S-197's berth | `c07_boom_picket_low` | **Done.** Dark tar drums on timber, a dan buoy, the grey picket boat beyond |
| U-9 | The guard posts' towers | `c05_post_dartmouth_station_eye` | **Done.** A timber tower in garrison green over sandbags, the occupation's flag plain at a gull's eye |
| U-10 | The jets | `j01` to `j04` | **Better, not done.** The warning, the plate and Mother work; close to, the exhaust is four long straight grey rods (`j04`); far off the aircraft are pale specks (`j03`) |
| U-11 | File 6's sky | `o01_m6_2215`, `o02_m6_2230`, `o03_m6_2245` | **Done.** It goes from a lit evening to deep dusk with the town's windows lit, and the alert plate says why it is SEARCHING |
| U-12 | The castle | `m07_castle_st_petrox` | **Better.** The round tower reads as a round tower |
| U-12 | The Pannier Market | `m03_pannier_market` | **Slightly better** at this distance |
| U-12 | The Guildhall | `m02_guildhall` | **The same** at this distance |
| U-12 | The College's banner | `k11_college_banner` | **The same.** Unreadable from where a player flies |
| U-12 | The Seven Stars | `k01_seven_stars_air` | **The same** |
| U-13 | Pines by the Royal Dart | `k06_flag_royal_dart` | **The same** at this scale |
| — | The castle from the river | `t41_free_castle` | **The same** at this distance |
| U-6 | The tank in File 1 | `a06_m1_020s` | **There**, but at the frame's corner under the dialogue |
| U-18 | The Custom House front at a gull's eye | `r_custom_house_front_eye2`, `r_custom_house_front_low` | **Good.** Borovsky, the lamp, the small table and the quay read at a gull's eye |
| — | The College from free flight | `t40_free_college` | **Not retaken.** At the fourth review's place the picture is black: the camera is inside the hill (it came out black after a throwaway picture too, so it is not the first-frame fault). Left out |

### The ten ugliest things a stranger sees

Ugliest first, each from where a player would be.

1. **Sandquay's yard at a gull's eye** (`u05_sandquay_yard_eye`): a wide bare grey plain with one painted white curve, a
   yacht propped on legs and a lone timber pergola. It is File 4's ground.
2. **Kingswear's platform** (`k04_along_platform`): a very wide plain asphalt surface, a stack of plain brown boxes, two
   bright blue puddle decals, one bench.
3. **The roof the gull waits on in File 1** (`m_m1_060_window`): the chase camera on the Custom House gutter shows big
   flat slate planes and a corner of the cove; the most-seen view of the first file is a roof.
4. **The gull's own wings filling the screen** when it flies slowly at 5 m among buildings (`u03_lower_street_low`,
   `u09_north_embankment_low`): the camera is too close, and the street is hidden behind the bird.
5. **The jets' exhaust** (`j04_jets_gone`): four ruler-straight grey rods across the sky.
6. **Duke Street at a gull's eye** (`u11_duke_street_eye`): a whole storey-high wall of pale blue horizontal boards with
   a shop's name running up it at a slant, against the Butterwalk's good timber front.
7. **A street at a gull's eye in File 1** (`a06_m1_040s`): flat grey planes and a blank grey wall behind the people.
8. **Kingswear's Fore Street from above the line** (`k06_up_fore_street`): a long white wall with a few green windows
   over a flat grey pavement.
9. **File 3's debrief photograph** (`e_m3_won2_debrief`): a grey blur.
10. **The moored fleet's wakes** (`j03_jets_overhead`): every moored boat drags a white streak, so the harbour looks like
    a regatta under way.

### The ten most modern-looking things

1. **The long white slabs above Kingswear station** (`k08_wharf_jetty`, top right): three-storey blocks with identical
   rows of windows; the audit's E-26.
2. **The tobacconist on the South Embankment** (`u03_lower_street_low`): a full-width glazed front in bright blue and
   white like a convenience store of the 1990s.
3. **A louvred glass canopy and cable-and-slat railings at Kingswear** (`k14_platform_from_shed`, by the station's
   front at about (30, 70)): it reads as a balcony of the 2000s. I could not tell which building it belongs to.
4. **Kingswear's pale roofs and white walls together** (`k01_from_embankment`, `k12_hill_from_water`): a hillside of
   holiday flats.
5. **Townstal's houses** (`u06_townstal_hill`): detached houses spaced on lawns along curving roads, like a new estate.
   Townstal did have post-war estates by 1967 (inferred), but these read as bungalows of the 1990s.
6. **Kingswear's yard as a tarmac car park** (`k09_as_EPW024180`).
7. **Duke Street's blue-boarded front** (`u11_duke_street_eye`).
8. **The Kingswear platform's blue puddles and plain cartons** (`k04_along_platform`): a supermarket loading bay more
   than a railway platform.
9. **The quay's wide flat paving at Sandquay** (`u05_sandquay_yard_eye`): a marina hardstanding.
10. **The station road below Kingswear's hill** (`k05_station_from_hill`): a wide, smooth, kerbed road with even grey
    verges, like a modern bypass.

Nothing on this list is the garrison, the people or the boats, which all read as of their time.

### People's feet, both presets (U-14)

Counted in the browser (`S.feet2` in `tools/review5/helper.js`, pieces `f` and `hf`): free flight, a breeze, every
active person on the street at 0, 60, 120 and 180 s, each person's feet against the bake's `footAt` under them. This is
a stricter and cruder yardstick than the game's (beyond the fine grids the game stands people on the drawn ground, not
the grid), so it over-counts.

| Moment | People | On boats | More than 0.15 m above the grid | of which 0.5 to 1.5 m | over 1.5 m | More than 0.15 m below |
| --- | --- | --- | --- | --- | --- | --- |
| 0 s | 938 | 16 | 42 | 3 | 0 | 58 |
| 60 s | 938 | 16 | 43 | 6 | 0 | 62 |
| 120 s | 938 | 16 | 41 | 7 | 0 | 61 |
| 180 s | 938 | 16 | 41 | 4 | 0 | 60 |

**The two presets gave exactly the same counts at every moment**, as they should. Nobody stood more than 1.5 m over the
grid; the people "below" are walkers under a roof, a tree or an arcade, where the grid's top is the thing over their
heads (the worst, 16 m, is a walker under trees on the hill at (-396, -271)). No one in any of my pictures is in the air
(`u02_embankment_eye`, `a06_m1_040s`, `u04_boat_float_low`). **Verdict on U-14: done**, as far as a still and this count
can tell; the repository's own test (`tests/gull/peopleTown.test.ts`) holds the drawn foot more tightly.

## 4. Kingswear against the period photographs

**Sources I could read** (each fetched by its own address, nothing about the project in the request): Britain from
Above's oblique photographs **EPW024180, EPW024210, EPW024212 and EPW024214** (Kingswear, 1928) and **EAW007575 and
EAW007576** (the harbour mouth and Kingswear, 1947), and the text of the Wikipedia articles on Kingswear and its
station. **What I could not read:** the photograph of the station in 1970 on Wikimedia Commons (the host refused the
image, 403; only its page's description was read), and every photograph of the 1960s themselves: I found none I was
allowed to fetch. All six are black and white and 20 to 40 years before 1967, so below **colour is not judged**, only
tone and form, and anything that changed between 1947 and 1967 is marked as inferred.

**The game's pictures**, default preset and the balanced one (`h_`), at matching views where the photograph's place
could be found: `k09_as_EPW024180`, `k10_as_EPW024214`, `k11_as_EAW007575`, `k13_as_EAW007576` (free cameras set to
the photographs' standpoints by eye; `k05_station_from_hill`, `k06_up_fore_street` and `k14_platform_from_shed` are
free cameras too, at a gull's place, because the chase camera put the gull inside the hill or a wall), and from the gull: `k01_from_embankment`, `k02_midriver_low`,
`k03_square_slip_eye`, `k04_along_platform`, `k07_royal_dart_yacht_club`,
`k08_wharf_jetty`, `k12_hill_from_water`. **The two presets differ very little at Kingswear**: the balanced one has a
little more ground detail and the same buildings (`h_k08` beside `k08`); every difference below is on both.

Loudest first. "Sure" means the photographs show it plainly and nothing I know of changed it by 1967.

| # | What a 1967 eye would see and the game does not | The game's picture | Photograph | How sure |
| --- | --- | --- | --- | --- |
| K-1 | **The station's roofs.** The train shed and the goods shed have big pitched roofs that are the station's whole shape from the water: two long dark ridges along the shore. In the game the station reads from the river as a long grey wall and a pale flat box, with nothing above the eaves | `k08_wharf_jetty`, `k12_hill_from_water`, `k09_as_EPW024180` | EPW024180, EPW024212 | Sure of the form in 1928; the 1970 description still speaks of the overall roof, so likely in 1967 |
| K-2 | **The village's roofs are dark.** In every photograph Kingswear is dark slate roofs over pale walls, a mottled hillside. In the game nearly every roof on the hill reads pale grey or white, and with the white walls the whole hill reads as one pale mass of boxes, more like a modern holiday development than a Devon village | `k01_from_embankment`, `k08_wharf_jetty`, `k12_hill_from_water` | EPW024214, EAW007576 | Sure of the tone; colour not judged |
| K-3 | **A long modern slab over the yard.** The long terrace at about (273, 217) (building 3732) and its neighbours above the station read as three-storey slabs with identical rows of windows and flat white fronts, the most modern-looking thing in Kingswear (top right of `k08`). The audit already calls 3732 wrong (E-26) | `k08_wharf_jetty` | EPW024214 | Sure that nothing of that shape stood there |
| K-4 | **The yard is a car park.** From the air the reclaimed land beside the line reads as one dark tarmac surface with a few wagons. The photographs show sidings full of wagons, the coal jetty with colliers alongside and its cranes. By 1967 the colliers and cranes had probably gone (inferred: the line's goods traffic was cut back in the 1960s), but the sidings, ballast and sheds would still break the surface | `k09_as_EPW024180`, `k04_along_platform` | EPW024180, EPW024212 | Sure for 1928; the 1967 state inferred |
| K-5 | **The pontoon's barrel roof.** The ferry pontoon by the station has a curved roof that is the most distinctive shape on the shore in 1928; it is not prominent in the game | `k02_midriver_low`, `k12_hill_from_water` | EPW024180, EPW024210 | Sure for 1928; whether it lasted to 1967 not known |
| K-6 | **The slope's gardens.** Above the houses in 1928 are terraced gardens, allotments and glasshouses in strips; in the game the same slope is lawn and round trees | `k10_as_EPW024214`, `k12_hill_from_water` | EPW024214 | Sure for 1928; likely fewer by 1967 (inferred) |
| K-7 | **The rocks at the mouth.** Toward Kingswear Castle the 1947 photographs show a pale rocky foreshore; the game is wooded to the water | `k13_as_EAW007576` | EAW007576 | Fairly sure; tide not known |
| K-8 | **The platform is a sea of asphalt.** Along the platform the gull sees a very wide plain grey surface with a stack of plain brown crates, a bench and two blue puddles (`k04`); a 1960s platform would carry barrows, lamps, a fence, posters and edging. The station sign and the green lamp posts are right | `k04_along_platform`, `k14_platform_from_shed` | none (from knowledge of the period, not a photograph) | Fair |
| K-9 | **The Royal Dart Hotel** reads as a cream block from the water; its clock tower, which the audit says is drawn, was not clear to me in `k07` at this distance | `k07_royal_dart_yacht_club` | EPW024180 | Not sure: may be my view |

What matches: the shape of the hill and its fields and woods behind, the line along the shore, the jetty, the
church tower's place, the scale of the village against the river. The trains themselves I did not catch in a picture
(no train was in the station at the moments I took them), so I do not judge them; the trains' own report has pictures.

## 5. The owner's sentences, once more

For each: is it plainly true in a picture a stranger would take today? "Plainly" means without being told where to look.

| # | The owner's words | Plainly true in a picture? | Picture | What is missing |
| --- | --- | --- | --- | --- |
| O-1 | "Kingswear … correct for 1967" | **No, not yet.** The hill, the line and the jetty are in the right places; the look is still a pale modern waterfront | `k08_wharf_jetty`, `k12_hill_from_water`, `k09_as_EPW024180` | Section 4, K-1 to K-4: the station's pitched roofs, dark slate on the village, the long modern slab, the yard as sidings |
| O-2 | "train movement for a provincial station" | **Not in my pictures.** No train was in the station at any moment I photographed; wagons stand in the yard (`k04`). I did not wait for one | `k04_along_platform` (wagons only) | Not judged; the trains' report has its own pictures. A stranger who flies over in the first minutes may see the same empty platform |
| O-3 | Flags Russian with the Union Jack in the top left; banners clearly Russian | **Yes for flags, at a gull's eye.** The flag over Dartmouth station's watchtower is plainly red with the Union Flag in the canton and a gold hammer and sickle (`c05`). At 80 m (`k06_flag_royal_dart`) a flag is a red speck. **The banner is still unreadable** at the distances a player sees it (`k11_college_banner`) | `c05_post_dartmouth_station_eye`, `k06_flag_royal_dart`, `k11_college_banner` | The College's banner from where a player flies |
| O-4 | Traffic, walkers and ferries solid; moorings with the stream | **Partly, in a picture.** Solidity is not something a still can show (the tests hold it). The moored boats lie to the stream, but every one of them trails a long wake, so from the air the whole moored fleet looks under way | `j03_jets_overhead`, `j04_jets_gone`, `m_m5_150_ferry_midriver` | The wakes behind boats at moorings (V-14) |
| O-5 | People not in mid-air; people answer a gull | **Feet: yes.** Nobody in the air in any picture, and nobody more than 1.5 m over the grid in four counts on each preset (section 3). Reactions: a clerk with a speech line and a card at 40 s (`a06_m1_040s`); I did not catch a kick, a throw or a feed in a still | `u02_embankment_eye`, `a06_m1_040s`, counts in section 3 | A picture of a reaction; not judged |
| O-6 | Tanks patrolling; station and submarine well defended | **Tank: yes, but only just.** In File 1 at 20 s the tank's turret is a green shape at the bottom right corner, half under the dialogue (`a06_m1_020s`); a stranger may not see it. **Dartmouth station: yes**, a timber watchtower with the flag over sandbags (`c05`). **The submarine: yes from the water**, the boom of dark drums and the grey picket boat (`c07_boom_picket_low`). **Kingswear's post**: my picture (`c08_post_kingswear_air`) does not show it, so not judged | `a06_m1_020s`, `c05`, `c07`, `c08` | The tank's entrance framed so the stranger sees it whole |
| O-7 | Churches need greater detail | **Yes where seen.** St Petrox and the castle (`m07_castle_st_petrox`) and St Thomas's tower at Kingswear (`c08`) read as churches with towers and windows | `m07`, `c08` | Nothing at these distances |
| O-8 | Real herring gull flight | **Cannot be shown in a still.** The figures are pinned in tests; the feel needs a real frame rate, which I did not have | — | Not judged |
| O-9 | Boats in the marina | **Yes from the water**: a period fleet of mixed types, no two alike (`j03`, `j04`) | `j03`, `j04` | — |
| O-10 | Jets on a low pass, a risk for gulls, with humour | **Yes**: a plate with a countdown ("Jets up-river: go low · 10 s"), Mother ("They do not stop for gulls."), then "Jets passing: stay low" and two aircraft in the river's line (`j01` to `j04`). Two things spoil it: during the warning the free-flight coach's prompt says the opposite ("Wind enough to kite. Turn to face it, over a wall or a ridge", `j01`), and the exhaust is long straight grey rods (`j04`) | `j01_jets_warning_plate`, `j03`, `j04` | The coach's prompt held while a warning is up (V-16); the exhaust (V-15) |

## 6. Findings, ranked

V-n is the rank, by how much each matters to a stranger finishing and enjoying a file. Size: S under a day, M a few
days, L a week or more. "How known" says whether it was measured, seen in a picture or inferred.

### V-1. Holding {land} at a marker puts the gull on the perch beside it, and the hand-over does not happen

- **Where:** the last step of File 3 (the tin to the nest at (-331, 311), 16 m) and File 4 (the wheel to Mrs Wimbush on
  the hotel roof); likely wherever a delivery wants the gull on one exact perch among several.
- **How known:** measured. The literal stranger had the item in seven runs of Files 3 and 4 and finished none: in File 3
  it landed, every time, 2 to 8 m from the nest on another perch at about 17.7 m, took off on the marker's pull and
  landed there again for up to 17 minutes; in File 4 it stood 3 m off Mrs Wimbush. The competent pilots, which fly to
  the exact point, finished all forty.
- **Why it matters:** this is the end of a file, after the hard part. A player who has done everything and is standing
  next to the nest is told nothing; the marker still points at a spot they are almost on.
- **Fix (M):** when the gull carries the item the objective wants, let the landing assist prefer the marked perch within
  about 10 m, and accept a delivery from any perch within 3 m with a prompt ("{forward} to the nest") once the gull is on
  its feet near it. A `tests/gull/stranger.ts` run of Files 3 and 4 to the end is the acceptance test.

### V-2. File 1's moment to steal shows neither the table nor the way to take the dispatch

- **Where:** File 1 from about 28 s (on the Custom House gutter) to the snatch; pictures `m_m1_028_gutter_table`,
  `m_m1_060_window`, `a06_m1_090s`, `a06_m1_120s`.
- **How known:** measured and seen. The stranger, twenty seeds, never took the dispatch: 18 lost to the courier's
  return at 13.30, 2 to the alarm. From the gutter the chase camera looks over slates at the river, and the table is
  under the eaves behind it. The prompt when his back turns is "His back is turned. The table is yours: go.", which
  names no action and no direction.
- **Fix (S):** when the back turns, swing the camera's look to the table (or show a marker on it with its distance), and
  say the verb: "His back is turned. Down on the table, {land}." (whichever action the pick-up really needs) Hold it with the stranger: File 1 should finish on
  most of twenty seeds.

### V-3. File 6's last five minutes are a flight home after the story has ended

- **Where:** File 6 from the chain (585 s) to the ring in the pot (879 s), and its two waits: 139 s on the Harbour Office
  roof for the broadcast and 156 s at the castle for S-197.
- **How known:** measured (timeline, seed 1967; the twenty pilots took 884 to 939 s in all).
- **Why it matters:** File 6 is the finale and more than a quarter of the campaign's flying. Its climax is at minute
  10; Mother's "Thank you" is at minute 15, after 1.4 km against 34 knots. Lost at minute 12, the file starts again at
  minute 0.
- **Fix (M):** end the file where the story ends (the chain, or the Dorothy May coming out to meet the gull at the
  castle with the ring), or turn the gale behind the gull for the run home; and give each wait something to do or a
  visible countdown. Consider a checkpoint at the broadcast.

### V-4. File 6 plays its ending over a player who has done nothing, and then never ends

- **Where:** File 6, from about 577 s, whatever the gull has done.
- **How known:** measured. The literal stranger (two seeds, 1000 and 8919) never took the warrant; at 577 s the key and
  the chain were marked failed, at 600 s the hand-over and the blessing; the skipper's "Good evening, Dorothy. Sit
  down.", the Marshal's "There is nothing here to occupy." and Old Nelson's chain were said, and the file was still
  running at 20 minutes with its first order open. A parked gull in the browser heard Mother's "Leave the ring in the
  pot. Thank you, Scrumpy." at 580 s with the warrant still in the in-tray (`m_m6_580_castle_chain`).
- **Why it matters:** the finale's payoff is spent on a player who has failed it, and nothing tells them so; there is
  no Compromised sheet and no "Try again".
- **Fix (S):** when the last ferry goes without Borovsky's warrant, the file is lost, with its own intercepted carbon;
  the ending's lines wait on the objectives they belong to.

### V-5. The story's turns arrive in a radio box while the player is flying

- **Where:** File 3's "I've seen their list. It's in my handwriting." (58 s, on the flight home), File 5's "Nobody sold
  us, Scrumpy. We were minuted." (538 s, on a 984 m flight home), File 6's broadcast.
- **How known:** timeline (when each line is said, and what the gull is doing).
- **Why it matters:** these are the campaign's best lines and its plot. A line read at 15 characters a second while
  steering is a line half read. The debriefs do tell the turn again, but that is the text V-6 finds cut off.
- **Fix (S):** hold each turn until the gull is on its feet or the file ends (`Mission.radioQuiet` and a "landed" test).

### V-6. The story's long texts run under the fold: the briefing and the debriefs

- **Where:** File 1's briefing (its fourth order, `a03_briefing_m1`) and the end sheets: File 3's and File 5's debriefs
  lose exactly the sentence that sets up the next file (`e_m3_won2_debrief`, `e_m5_won2_debrief`), the INTERCEPTED
  sheets their signature (`e_m2_won1_intercept`), the Compromised review its remarks (`e_m1_lost4_review`).
- **How known:** seen at 960×540. The text scrolls behind a fade; nothing says there is more. At 1080 lines it may fit;
  not checked.
- **Fix (S):** a "more below" mark and a scroll shadow, or the photograph above the text at small heights; and a test in
  the layout suite that each sheet's last line is visible or scrollable at 1280×720.

### V-7. File 5 is half waiting, and one missed ferry loses it

- **Where:** File 5: 192 s on the Kingswear gate post (220 to 412 s) waiting for the dog with nothing counted down; one
  crossing of the Higher Ferry to set the wheel.
- **How known:** measured (pilot timeline; stranger, five runs, all lost at 267 s on the ferry).
- **Fix (M):** a plate that counts the dog's round ("Krull walks the dog to the gate · 2:40"), and a second crossing, or
  the ferry's return, before the file is lost.

### V-8. A competent player meets no obstacle in Files 1, 3 and 4, and the campaign does not get harder

- **Where:** File 3 finished in 96 s on twenty seeds of twenty, File 1 in about 126 s, File 4 in about 206 s. The search
  party's typed list in File 3 ("The Dorothy May is ninth") never reaches the boat before the pilot is gone.
- **How known:** measured (pilots, twenty seeds each).
- **Fix (L):** give each file one more beat in its middle that the quiet route must pass (in File 3, the search starting
  at the Dorothy May's end of the list on some seeds; in File 4, the wait for Golubev made a thing to do), and order the
  files so that difficulty rises. Decide first what length a file should be (see the questions in my report).

### V-9. File 2 cannot be lost and gives no help after a miss

- **Where:** File 2, the strike.
- **How known:** the campaign suite says File 2 cannot be lost; the stranger (which cannot drop) ran the file for 20
  minutes with the parade still marching. No pilot flies File 2 on the real town, so its length there is not measured.
- **Fix (S):** after the second or third pass without a strike, Mother says how ("From above and ahead of her.
  {poop}."); and add a real-town pilot to `tests/gull/` so the file has a figure like the others.

### V-10. Kingswear's waterfront still reads as modern white boxes

- **Where:** Kingswear from the river and the air; section 4, K-1 to K-4.
- **How known:** seen, against the 1928 and 1947 photographs.
- **Fix (L):** in order: the station's two pitched shed roofs, dark slate on the village's roofs, the long terrace
  (E-26) cut into houses or taken out, the yard's sidings and ballast in place of tarmac.

### V-11. File 6's hand-over waits on the seed

- **Where:** the pontoon, Borovsky's hand (about 209 s).
- **How known:** measured: five of twenty pilots gave up there (two: the queue never lined up by 325 s; three: he never
  faced the gull, 222 to 246 s). It may be the pilot's patience, not the game; I did not find out which.
- **Fix (S to investigate):** run the five seeds (listed in my report) with a longer wait and see whether the moment ever
  comes; if it can fail to come, make it come.

### V-12. File 4 has 52 s of silence over the wireless office

- **Where:** File 4, 33 to 85 s, waiting for Golubev to leave.
- **How known:** timeline (no line, no plate change).
- **Fix (S):** a plate for Golubev's routine as File 1 has for the sentry ("Golubev · reports to the captain in 0:40"),
  or a line from him.

### V-13. Seven plates at once over the cove

- **Where:** File 1 at 90 s (`a06_m1_090s`).
- **How known:** seen.
- **Fix (M):** the photograph card and its quote go after 4 s; the orders shrink to the current one while the sentry's
  routine plate is up.

### V-14. Every moored boat trails a wake, so the moored fleet looks under way

- **Where:** the harbour from the air (`j03_jets_overhead`, `j04_jets_gone`).
- **How known:** seen: each boat at a mooring has a long white streak astern, like a boat making way.
- **Fix (S):** a boat at a mooring gets a small ripple at the bow and buoy, or none; the streak is for boats making way.

### V-15. The jets' exhaust is long grey rods

- **Where:** `j03_jets_overhead`. **How known:** seen; review 4's U-10 is better but not done. **Fix (S):** a short,
  fading heat shimmer or a thin dark smoke that breaks up within a few lengths of the aircraft.

### V-16. The coach tells the gull to climb while the jets' warning tells it to go low

- **Where:** free flight, a jet warning (`j01_jets_warning_plate`): the plate "Jets up-river: go low · 10 s", Mother
  ("When the flock goes low, go low."), and under them the coach's "Wind enough to kite. Turn to face it, over a wall or
  a ridge if you can."
- **How known:** seen.
- **Fix (S):** hold the coach's prompts while a warning is up.

### V-17. File 3's debrief photograph is a grey blur

- **Where:** `e_m3_won2_debrief`, "The College. Mr Tozer within, with flask.": the camera is against a wall.
- **How known:** seen (the file ended through the suite's hook; a played ending may frame it differently).
- **Fix (S):** set the photograph's camera back from the College's front, and test that it sees the building.

### V-18. The first second of a file may be black

- **Where:** `a05_first_second` (and the fourth review's). **How known:** seen in a capture taken from a frozen script;
  the first picture after a file opens has come out black three times. Probably the capture, possibly a frame a player
  sees. **Fix (S to check):** look at it on a real GPU; if it is real, hold the last loading frame until the town has
  drawn once.

### V-19. Two shop fronts read as modern: the tobacconist and Duke Street's blue boards

- **Where:** the South Embankment's tobacconist (`u03_lower_street_low`), a full-width glazed blue-and-white front; and
  a storey-high wall of pale blue horizontal boards on Duke Street with the shop's name running up it at a slant
  (`u11_duke_street_eye`).
- **How known:** seen; one picture each, so I do not know how many other shops share the look.
- **Fix (M):** in `src/render/fabric/shops.ts`, keep glazing to a shop window with stall riser and pilasters, and a
  fascia board one storey high at most; take the boarded finish off. Count with `tests/fabric/facadeAudit.test.ts`.

### V-20. Sandquay's yard is a bare grey plain

- **Where:** File 4's ground at a gull's eye (`u05_sandquay_yard_eye`): wide flat grey, one painted white curve, a yacht
  on legs, a pergola.
- **How known:** seen.
- **Fix (M):** a working yard of 1967: slipway rails, timber stacks, a crane, cradles, drums, a shed door open; mind the
  bake.

### V-21. Flying slowly and low, the gull's wings fill the screen

- **Where:** `u03_lower_street_low`, `u09_north_embankment_low`: at 5 m and a slow speed among buildings the chase camera
  sits so close that the wings hide the street.
- **How known:** seen with a gull placed in the air (it may be wider at a placed start than in flight; not measured).
- **Fix (S):** pull the camera back and up a little at low speed near the ground, as it does in the open.

## My five for the next round

1. **V-1: make a delivery land.** Every file the stranger came close to finishing ended beside the nest or beside Mrs
   Wimbush. The cheapest fix in the review, and it decides whether a stranger finishes.
2. **V-2: show the table and say the verb** in File 1, the first file, where twenty strangers of twenty failed.
3. **V-3, V-4 and V-7: make the last two files end well**: cut the waiting and the commute out of Files 5 and 6
   (counted waits, the run home shortened or turned downwind, a checkpoint at the half), and let File 6 be lost, with
   its own sheet, instead of playing its ending to a player who has not done it.
4. **V-5 and V-6: let the story be read**: hold the turns until the gull is on its feet, and make the debriefs fit.
5. **V-10: Kingswear's station roofs, dark slate, and the slab** (K-1 to K-3), the owner's own first sentence.

## The three best things

1. **The intercepted carbons.** Borovsky's incident report, Voronova's memoranda, S-197's deck log and the three lines
   on THE GULL QUESTION are the best writing in the game, and they make the garrison into people (`e_m1_lost1_intercept`,
   `e_m2_won1_intercept`, `e_m6_won1_intercept`).
2. **A story that holds across six files.** Each debrief hands on to the next, the twist ("We were minuted") is earned,
   and AFTERWARDS ties every thread in five short paragraphs (`e_m6_won3_afterwards`).
3. **Dartmouth at a gull's eye and over the Boat Float** (`u02_embankment_eye`, `u04_boat_float_low`,
   `m_m3_017_wall_boat_float`, `m_m2_000_stand_voronova`): the station pavilion, the people and their flags, the drained
   Boat Float with its boats on the mud, and the reviewing stand. A stranger knows where they are and when.

## What I could not judge

- **Sound** (all of it is synthesised and none of it reaches a capture), **the feel of flight at a real frame rate**,
  **a controller**, and **a real graphics card**: every picture is SwiftShader at 960×540.
- **The inside of S-197**: not reached by placing the gull.
- **File 2 played on the real town**: no pilot exists, and the stranger cannot drop.
- **The files' middles as played**: they were placed (section on method); objectives in them are not done.
- **Kingswear in the 1960s and in colour**: the photographs I could read are from 1928 and 1947, in black and white; the
  1970 photograph on Wikimedia Commons could not be fetched (403).
- **A train at Kingswear's platform**: none in my pictures.
- **The survey flown end to end**: only its length worked out.
- **Whether the black first second and the black College view are a player's or the capture's**: the College view was
  black because the camera was inside the hill; the first second I cannot tell.
