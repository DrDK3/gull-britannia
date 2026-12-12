# The sixth fresh-eyes review: the game as one thing (12 December 2026, agent critic6)

## 1. First impressions (written before reading the earlier reviews or any agent's report)

Built from `origin/main` at 79d05c8, served at the root, opened at 960×540 on the lower preset by `tools/review6/run.sh … a` (the fourth review's stranger in the page, `tools/review6/helper.js`: real key events, the game stepped at 60 Hz while frozen, steering at the marker and doing what the prompt names). Pictures `docs/screenshots/review-6/a01` to `a06`.

- **The title** (`a02_title`) is a cream Most Secret file over a live view of the town and a drawn gull. It says what the game is in one line ("The town is under occupation. The gulls are not.") and offers six files, five of them visibly locked by a dashed border only; a stranger cannot tell locked from merely unselected until they click.
- **The briefing** (`a03_briefing_m1`) is short, funny and clear: one sentry, one dispatch, one lunch, a courier back at half past one, and "To them you are just a gull. Behave like one, right up until you don't." The "More below" plate sits on the fourth order; nothing else hides.
- **The gate** (`a04_ready_m1`) is the best first screen the game has had in my reading of it: the nest on the station roof, the Embankment, the pontoon and the river in one look, and four plain choices (mouse, keyboard only, trackpad, full screen) with a sentence each.
- **The first minute** is well taught. Take off, steer, land on the station roof: three prompts, each one line, and a landing at 12.9 s. Then a pause: the gull stands on the roof with "Station roof — Bayard's Cove lies south along the river" and no lesson for about fifteen seconds while two lines from Mother arrive at once at 22 s (the chips and the pasty).
- **The street answers.** At the bench (`a06_m1_030s`) a photograph clipped to a card names "Subject: WIDGER, Mr. Finance Section. Lunch in progress" and he says "I shall minute this." At 60 s a speech bubble: "Twelve minutes for lunch. I take eleven." These are the first moments a character is met in play rather than on a card, and they land.
- **The lunch cost this stranger a minute.** From 33 s to 91 s the chip was snatched and set down nine times (`a06_m1_060s`, `a06_m1_090s`): `{interact}` is both "snatch" and "set down", and a player who presses the key they have just been taught a second time loses what they took. (The kept stranger in `tests/gull/stranger.ts`, which reads the prompt more strictly, ate its chip at 25 s; this is the older helper, so the weight is uncertain. Listed, measured below.)
- **The ground at a gull's eye is soft.** On the pavement (`a06_m1_060s`) the paving and road are a blur of grey at 2 m; the people beside it are crisp. At 10 m over Bayard's Cove (`a06_m1_120s`) the town reads well: coloured fronts, sash windows, chimneys, a church on the hill.
- **The radio arrives in pairs.** At 22 s, 94 s and 119 s two of Mother's lines went up in the same second; a new voice, "Gristle", comments on the landing ("Airborne. Untidy. Airborne, though.") and is the funniest thing in the first two minutes.
- By 120 s this stranger had the lunch, had not yet tagged the sentry, and was 14 m from the dispatch with 8:12 left on the courier's clock: no sense of danger yet, a strong sense of place.

## How this review got its numbers and pictures

- **Pictures** (`docs/screenshots/review-6/`, 960×540, SwiftShader, the default preset unless `h_`): made by
  `tools/review6/mk.cjs` and `run.sh`, one browser at a time, the machine's browser free for 20 s before each piece.
  Pieces: `a` (first impressions: real key events, the fourth review's stranger in the page), `u`, `r2`, `k`, `hk`, `k2`,
  `hk2`, `e` (the fifth review's step files, run unchanged, so each picture keeps its old name and sits beside its old one
  in `docs/screenshots/review-5/`), `p` and `p2` (the people: **placed, for the picture only**: the file opened with its
  lessons skipped, its clock run with the gull parked, then the gull or a free camera put 6 m or 25 m from the person).
  The end sheets (`e_*`) are **ended through the campaign suite's own hooks**, so their scores and times are the hook's
  (they read 0:00), not a played run's; the played figures below are the pilots' and the stranger's.
- **Numbers** come from scratch Vitest probes on the real, baked town (deleted before each commit; their output is in the
  scratch directory):
  - *the competent pilots* (`tests/gull/m1pilot.ts`, `m2real.ts`, `m3pilot.ts` to `m6pilot.ts`: each file's quiet route,
    the player's inputs only), once each on its default seed, **with the narrator attached as the controller attaches it**
    (`Narrator`, `src/gull/game/narrator.ts`), so that the Wing's chatter and the people's voices are in the record: every
    radio line, toast and banner with its time, and how near the gull came to each named person. The fifth review ran the
    pilots on twenty seeds each and found the seed moves the time by seconds; I did not repeat that;
  - *the literal stranger* (`tests/gull/stranger.ts`: steers at the marker, holds {land} within 20 m of it, presses what
    the prompt names first, waits when told to wait, reads nothing else) playing **whole files** with the game's movers
    laid as the controller lays them, on the review's **twenty seeds** (`REVIEW_SEEDS`), capped at 900 s of the file's
    clock (1000 s for Files 5 and 6). Recorded each run: the outcome, each objective's time, the prompt's every change, the
    last radio lines, the alert's peak, how often seen, the townspeople's answers, how near the tank came. Two variants:
    `STRIKE` (it also holds {poop} while the prompt names it: the kept stranger never drops) and `LOOK` (its view turns no
    faster than the arrow keys turn it, 1.6 rad/s, or than a trackpad at the picture's edge, 1.8 and 1.1 rad/s: the kept
    stranger turns at a mouse's 3.2);
  - *File 4 by hand*: `tools/review6/play.cjs` holds one browser open on the file while I choose keys from each
    picture (real key events, the game stepped while they are held); 31 steps, pictures `kb_m4_*`;
  - *Files 3 and 4* were run after merging the middles (`main` at 66d70fc), and their pictures retaken (`mm`, `m_m3_*`,
    `m_m4_*`, `e_m3_*`, `e_m4_*`); everything else is from 79d05c8, which the middles did not touch outside those files;
  - *the lines*: every string in `src/gull/game/story/`, `BRIEFINGS`, `OPERATIONS` and each file's lessons, dumped with
    its path (7,755 strings, 4,872 with a space in them) and searched.

## 2. The campaign in one sitting, as three players

### The one who reads everything: the competent pilot

| File | Quiet route | End sheet at (s) | Grade | New in this file (what the player does that they did not before) |
| --- | --- | --- | --- | --- |
| 1 A Chip Off the Old Block | the gutter, his back, the dispatch, the Dorothy May, lunch | 126 | A+, Ghost | take off, land, snatch, eat, tag, wait for a back, deliver |
| 2 The Inspection | the pile, Voronova tagged, the Wing signalled, one strike, the Order | 59 | A, Shadow | lead the Wing; drop on a column; a banner's rope |
| 3 Low Tide | under the wall, the glass away, the tin, home | 94 | A+, Ghost | a moving eye (Sorokin's glass) to time; the long call ({call}), which sets Osipov counting gulls so that the skipper lifts the lid |
| 4 Das Boot, Das Gull | in with the stores, the pipes, the wheel, out up the ramp, a swim | 167 | A+, Ghost | walk below decks; carry a heavy thing; spoil Golubev's log from the pipe over his desk, since he no longer leaves his set |
| 5 The Dachshund Exchange | the wheel to the chalk circle mid-river, the gate, the film, home | 543 | A+, Ghost | ride a moving ferry; a timed exchange; a dog |
| 6 The Last Ferry | the doze, the warrant into his hand, the moon side, the chain, the ring | 652 | A+, Ghost | night; a gale; escort Mrs Wimbush out of a searchlight |

**The campaign played well is about 27 minutes of flying** (the six end-sheet times added), and Files 5 and 6
are two thirds of it. With the briefings read, the lessons played and the six sets of end sheets read, a first sitting
is more like 45 to 60 minutes (inferred: about 2 minutes of reading a file, from the briefings' and sheets' lengths).

- **Does it get harder?** Not in what is asked of the hands. Files 1 and 2 are the shortest; Files 3 and 4 each gained one beat that must be done (Osipov, Golubev's log), but neither got longer for a player who knows it (94 s and 167 s, against 96 and 206 before), and the stranger finishes File 3 faster than the pilot;
  Files 5 and 6 are longer because of their waits and their distances, not because anything is harder to do. The
  stranger (below) says the same thing in reverse: it finishes Files 1 and 5 every time, and none of File 6.
- **What a player is given for finishing all six:** the title screen's line ("The campaign is complete. Section G was
  dissolved at ten o'clock, by minute. The gull was not consulted, and is still here."; `e_title_after`), the
  AFTERWARDS sheet (`e_m6_won3_afterwards`), File 6's review with "Distinguished Gull Cross" and three citations, and Form
  7G. There is still no seventh thing (no picture, no unlocked flight, no new weather); the fifth review said so too.

### The one who reads nothing: the literal stranger, twenty starts of each file

| File | Finished | In (s) | Where the others stopped, and what was on the screen |
| --- | --- | --- | --- |
| 1 | **20 / 20** | 93 to 95 | — . Seen once in every run (SUSPICIOUS, THEFT DISCOVERED, SPOTTED at 60 s, out of sight at 67 s, the search given up at 77 s); suspicion reached 100 every time; never alarmed |
| 2 (no drop) | 3 / 20 | 468, 866, 883 | 17 still running at 900 s, all at ALARMED, spotted 7 to 84 times each. It cannot drop, so it never strikes; three took the Order straight off the lectern when Voronova had gone (the strike objective ticks with it). The file cannot be lost, so a player who does not drop is harassed for ever |
| 2 (`STRIKE`) | 4 / 20 | 324, 377, 407, 506 | 16 still running at 900 s, all ALARMED, seen 4 to 81 times. **The formation never broke in any run**: every one dropped once, at 17.8 to 18.2 s, a few metres off the Wing's roof, the moment the coach's prompt named {poop}; that drop counts the lesson as learnt (`done: m.stats.drops > 0`, `coach.ts` 300), the Wing bombed the Embankment ("Go again"), and {poop} was never named again, so Mother's "how" (after a second missed pass) never came. 11 took the Order when Voronova left her post (the strike ticks with it); seven of those were then knocked out of the beak by thrown caps, again and again, and never got it to the boat |
| 3 | **20 / 20** | 69 to 72 | — . On every start the tin was home at 29 to 32 s: onto the Dorothy May's wheelhouse at 10.6 s, {call} the moment the prompt named it ("Osipov is watching the pot, so the lid stays down. {call}: he counts the gulls."), the lid up, the tin at 16 to 21 s. Read once by Sorokin's glass in 18 runs (SUSPICIOUS), never worse. The other forty seconds are the file's ending said over the nest |
| 4 | **0 / 20** | — | 18 went down the hatch at 8.4 to 9.0 s, onto the crate ramp inside. There it stood: the wheel's marker was within the 20 m at which it holds {land}, and the only words on the screen were the place's own: "The crate ramp — Inside the hatch. Walk up it to leave, while Borovsky has his back turned." Put out on the quay in a bucket at 30 to 104 s in 14 runs (seen 4 to 10 times) and when the hatch shut at 481 s in 6. None reached the pipes. (The lead's own twenty runs found it seen at the hatch; on mine it got in, and stopped inside.) |
| 5 | **20 / 20** | 281 to 298 | — . The exchange on the first crossing at 156 to 159 s in every run, the film at 178 to 190 s, home at 264 to 281 s. Seen 3 or 4 times, never past SUSPICIOUS |
| 6 | **0 / 20** | lost at 607 | **Never once reached the Colonel's window.** Every run: off the nest, climbing towards the marker (the window is 72 m up, 700 m north into the gale), it was carried backwards. At 30 s it was 90 m *south* of the nest; at 240 s over the castle at 150 to 190 m; at 600 s still there, the last ferry gone, the file lost. The prompts it had in that time: "After dark, fly low: a gull high over the roofs is looked at" (2.5 s), then **"Into the wind. Hold {back} to ease off and hang in it."** four times (7, 45, 83 and 121 s: the kite lesson), then nothing for four minutes |

How I read it:

1. **File 6 is the file a stranger cannot finish (W-1).** It is the last file, the longest, and the one the story ends
   in. The marker points at a window 72 m up across 700 m of gale; the stranger climbs to it and is blown out to sea,
   and the coach, which teaches kiting whenever the wind is strong, tells it to hold the brake into that wind. A person
   would see the ground going backwards and come down, perhaps; but the one line that says how ("fly low") is about
   being seen, not about the wind, and the screen never says that the wind is weaker low over the water, which is the
   whole of the pilot's route. The fifth review saw the same flight (two runs, 140 to 160 m over the castle) and read it
   as V-4, the ending; V-4 is closed and the flight is unchanged.
2. **Files 1, 3 and 5 are finished without ever being in danger (W-5).** File 3: the tin home at 32 s, read once. File 1: seen once, out of sight in six
   seconds, the search given up ten seconds later, A on every start, in a minute and a half. File 5: seen three or four
   times, never past SUSPICIOUS. Neither run ever came near losing. This is D47 and D38 again, now with File 5 beside
   File 1.
3. **File 2 does not teach the drop (W-3).** Its one prompt that names {poop} is up for a moment as the gull leaves
   the Wing's roof and is counted learnt by any drop, anywhere; after one wasted drop the screen never names it again
   (the `STRIKE` row).
4. **File 4 is the other file a stranger cannot finish (W-2):** it gets in and stops inside (the File 4 row).

### The one with a keyboard only, and the one with a trackpad

- **The bindings** (`src/gull/game/actions.ts`): every action has a key; the view has the arrow keys. No objective in any
  file needs a mouse. The arrow keys turn the view at 1.6 rad/s (`game.ts`, `step`), half the mouse rate the pilots and
  the stranger use; the trackpad profile turns at up to 1.8 rad/s across and 1.1 up and down at the picture's edge, and
  makes a mouse-button control a toggle (`input.ts`).
- **Two things at once.** The hard moments ask for at most one held key and the view: File 2's strike is {poop} held
  while steering (Q or the left button and the arrows or the pointer), File 5's snatch is {interact} on the ground, File
  6's hand-over is {land} and then {forward} to walk. On the keyboard alone {land} (R) and {flap} (Space) with the left
  hand and the arrows with the right is comfortable; {scout} (T) while turning is the same. Nothing needs three.
- **Measured:** the stranger with its view held to the arrow keys' rate, and to the trackpad's, on File 1's twenty starts:
  **with the arrow keys' rate, 20 of 20** (93 to 95 s, one at 135 s): no different from a mouse. **With the trackpad's
  rate, 14 of 20** (94 to 398 s; nine of the fourteen took 150 s or more, most of it lining up on the Dorothy May's pot
  with the slower up-and-down turn), one compromised at 122 s (the dispatch taken back), and **five still standing on
  the Embankment under the station's roof at 900 s**: the slower pitch brought them down short of the roof at about
  40 s, and on their feet the prompt still read "Hold {land} and look at the roof to land" (four of the five; the fifth
  "Hold {flap} to take off"). A person would flap up; the stranger, which holds {land} near the marker, did not. The
  part that is the game's: a landing prompt over a gull already on its feet (W-19). (File 6 was not run this way: the stranger fails it at any rate.)
- **What the suites cover:** the `keyboard` suite plays File 1 from the title to the first landing with real key events,
  and stops there. Nothing plays a later file with the keyboard alone, and nothing at all plays with the trackpad profile
  in the browser. The `a11y` suites scan the screens for contrast and labels; they do not play.

### Files 3 and 4's new middles

The middles went onto `main` while this review was being written (66d70fc); I merged it, rebuilt, and played Files 3
and 4 last, before reading the middles agent's notes. Three ways each: the competent pilot (its quiet route, narrator
on), the literal stranger (twenty starts), and, for File 4, myself with the keyboard alone, a few seconds at a time
from the picture (`tools/review6/play.cjs`: one browser held open, real key events, the game stepped while the keys
are held; pictures `kb_m4_*`).

**File 3, Osipov by the Dorothy May.** (`mm_m3_osipov_12m`, `m_m3_033_dorothy_may_search`: a soldier on the mud by the red crabber, Tozer on her deck: the clearest picture of a file's problem in the game.) Played well it is 94 s, the same as before: the pilot calls from the wheelhouse
as the glass leaves and the lid comes up at once. Played literally it is shorter still: the stranger lands on the
wheelhouse, presses {call} because the prompt names it, Osipov counts ("Gulls. One. Two. Three. Several."), the lid
comes up, and the tin is home by 32 s on every one of twenty starts, read once by the tower's glass and never worse
than SUSPICIOUS. **The new beat is well made and well told** (the prompt says what is wrong and what to do in one line,
and the counting is funny), **but it is not an obstacle**: it is one key pressed where the screen says, and it costs
nothing. The file still has nobody in it who can stop a gull that does what it is told. What is worse is the order of
the story: on the stranger's run the lines that set the file up arrive after the tin is home ("You have a ring on one
of yours … Don't let him read it" at 37.7 s, Gristle's "Stay under the wall" at 44.8 s, the landing lesson at 56 s,
"His name is Reuben Tozer" at 56 s, then the turn at 68.7 s), and on the pilot's "His name is Reuben Tozer. He won't
leave her." comes at 77 s, twenty seconds after "It's in my handwriting" (W-10). **Does it need a second thing?** Yes:
something between the pot and the nest that can go wrong (the search party turning towards the wall; the tin heavy, as
File 4's wheel is), or the file stays the shortest in the game for anyone who reads the prompt.

**File 4, Golubev's log.** The pilot is in at 20 s, spoils the log from the pipe at 42 s (Mother: "The bearings are now
illegible. I couldn't have put it better myself. I couldn't have put it at all."), has the wheel at 51 s and Mrs Wimbush
at 113 s; the file ends at 167 s, the last 50 s with nothing on the radio but "Crates left: 16" (the end waits for the
hatch). The 52 s over the office (V-12) is gone. The stranger, in twenty starts, never reached the pipes (the table
above): it gets in, and stops at the foot of the crate ramp with only "Walk up it to leave" on the screen.

**File 4 by keyboard, as a person who reads the screen** (91 s of the file's clock, about an hour of real time; I did not
get aboard):

1. From the hotel roof I took off (Space) and flew at the marker, 81 m. Holding {land} (R) with the marker in view put me
   on **S-197's bow, 13 m from the hatch** (`kb_m4_015_land_takes_the_bow`), not at the hatch.
2. The prompt said "Borovsky turns his back on the hatch to take each crate: drop in then." From the bow I could not see
   Borovsky or the hatch: the fin and the crate ramp stand between, and the marker hides behind them as I walk.
3. Walking towards it ({forward}) I went over the side twice and was flying over the water at 0 m
   (`kb_m4_029_walked_off_the_casing`). Flying back into a 14 to 16 kn headwind, holding R at 18 m from the marker
   carried me backwards and down onto the water (`kb_m4_051_land_into_wind_backwards`); holding R again took me back to
   the bow.
4. I walked aft past the ramp and found the hatch's coaming at my feet with Borovsky on the pontoon above it holding a
   crate, facing me (`kb_m4_064_at_the_hatch`). I waited for his back; he saw me (SUSPICIOUS, then SPOTTED,
   `kb_m4_065_borovsky_faces_the_hatch`). Nothing on the screen said when his back was turned or how one "drops in";
   walking forward took me over the far side.
5. Circling off, there were nine "?" marks over the casing (`kb_m4_076_nine_questions`); I hung in the wind until
   Borovsky gave up the search, came in again, held R looking down at the marker and landed on **the end of the boom of
   floats**, 35 m away (`kb_m4_091_land_takes_the_boom`). I stopped there.

What a person meets at the hatch, then: the landing assist chooses the bow or the boom over the hatch; the hatch is a
hole in a deck between a fin and a ramp that hides both it and its guard from every camera I had; "drop in then" names
no action and the prompt never changes to "now"; and the wind makes a slow approach go backwards. Inside I cannot judge
from play. From the pilot's record the inside is short and has a shape (the pipe, the log, the wheel, out on tiptoe,
"A dog. Asleep, on the only cushion in the Soviet Navy. Let him lie."), and the lines are among the file's best. The
lead knows the way in (D56, agent wayin); my figures are above. Two small things seen on the way: the hatch's clock
stood at 6:21 from 65 s to 85 s while the alert was up, and two identical bubbles ("Nobody mention this to the
Lieutenant.") stood one over the other (`kb_m4_076_nine_questions`).

**Does File 4 need a second thing?** Not until the first can be found: a stranger who gets in has nowhere to go, and a
reader who wants in cannot find the door. Once the way in is plain, the log and the wheel are enough for a file of three
minutes, and I would spend the next effort on the 50 s at the end, which is waiting for nothing.

**Timings for a first-time player:** File 3, 69 to 72 s to the end sheet (the tin home at 29 to 32 s) for a player who
does what the prompt says; File 4, not finished by the stranger in 20 starts, and not aboard after 91 s by me.

## 3. The story in play, file by file

The lines below are as the competent pilot heard them, with the narrator attached (time in seconds on the file's clock;
**do** = a line that tells the player to do something, *colour* = flavour; "aloud" lines are speech bubbles over the
speaker). The stranger's runs heard the same file lines in a different order; where it matters I say so. The full
records are in the scratch directory (`pilotN/*.json`).

### File 1, A Chip Off the Old Block (126 s; 23 lines)

0 Mother **do** "Afternoon, Scrumpy. Mother here. You're on the nest." · 0 Mother **do** station roof, then the cove ·
6 Gristle *colour* "Airborne. Untidy. Airborne, though." · 9 Mother **do** "Standing Order 4: no operative works on an
empty stomach. The clerk on the Embankment bench has chips." · 12 Mother **do** the pasty · 18 Mother *colour* the courier's
name · 20 Mother **do** "There's your sentry. Keep him in the middle of your view until he is tagged." · 25 Mother *colour*
the corporal off duty · 25 Gristle *colour* "On the roof. Feet first." · 25 Mother *colour* the whitewash ("Nobody
whitewashes for a colonel") · 27 Mother **do** No. 4 Section and the sergeant-major · 33 Mother **do** "Lovely spot … Wait
for his back." · 48 Mother *colour* Standing Order 1 · 63 Mother **do** "You have it. Boat Float, the Dorothy May" · 69
THEFT DISCOVERED, SUSPICIOUS, two lines · 82 Mother *colour* "Back to his rounds." · 111 Mother "Not a feather out of place"
· 114 "That hand belongs to a friend. The mackerel is yours." · 114 "Dispatch received. Now lunch. Regulations, I'm
afraid." · 124 "… Come home, Scrumpy. That was satisfactory." · 124 Gristle "Passed out. Just. Hotel roof, Wednesday."

- **The story from play alone:** a gull is sent to steal a soldier's paper from a table at lunchtime and drop it in a
  fisherman's pot, and a hand from the wheelhouse pays in mackerel. Somebody important (a Marshal) is coming, which is
  why they are whitewashing. That is the briefing's story, and the whitewash's set-up for File 2 is heard in play.
- **The turn:** the hand from the wheelhouse ("That hand belongs to a friend"), at the pot, with the gull on its feet:
  well placed. A stranger who finishes in 94 s hears it at 91 s with two other lines in the same second.
- **Silences:** the longest is 25 s (82 to 107 s), flying to the boat. **Pile-ups:** four lines (372 characters) queued in
  five seconds at 25 s, while the gull is on the station roof; the bus spreads them, and the worst reading waiting was
  15.5 s, at the end (the stranger, 92 s: three lines in one second at the pot).

### File 2, The Inspection (59 s; 24 lines)

0 Mother **do** "Bomber lead, Mother. Today you are the weather." · 0 Mother **do** the mooring pile · 0 Mother *colour*
the Marshal "would like his tea" · 0 Mother *colour* the column "have started singing" · 8 Mother **do** Voronova at the
lectern · 14 Gristle *colour* "Formed up. Try to hit Russia this time, Padre." · 14 the Padre *colour* "I aim, my son.
Providence disposes." · 15 Mother **do** signal the Wing · 23 Mother **do** fly along the column · 23 Mother *colour* Mrs
Wimbush "making a noise" · 30 Mother **do** "The marks on the road are where theirs will land." · 34 Mother *colour*
Borovsky with the mop ("That was us, Scrumpy") · 39 Gristle, Mrs Wimbush, Old Nelson ("Bear left, lad. I can only see the
left."), the Padre ("For what they are about to receive"), Mother on Mr Widger: five lines in one second · 39 FORMATION
BROKEN, Mother **urgent** "The Order, Scrumpy. Now." · 39 Old Nelson "England expects." · 44 Mother the banner's clove
hitch · 51 Mother **do** "To the Boat Float" · 56 Mother "The Order is aboard."

- **From play alone:** a parade for an old Marshal; you lead a flock to bomb it; in the confusion you take the Order
  from the lectern. Borovsky has been sent to the latrines because of File 1 ("That was us"): the one thread a player
  would notice from the last file.
- **The turn:** "Formation broken" at 39 s; the player is mid-pass at 10 m over the column and reads it as a banner.
- **Pile-up:** the worst in the game: **nine lines (483 characters) queued in five seconds from 34 s**, five of them in
  one second as the Wing drops; the bus drops the colour, so a player sees perhaps three. The best jokes of the file
  (Nelson, the Padre) are in that second.

### File 3, Low Tide and File 4, Das Boot, Das Gull

**File 3, Low Tide (94 s; 18 lines, after the middles).** 0 Mother **do** "Afternoon, Scrumpy. Low water. Every boat in
the Boat Float is on the mud, and the Kommandatura is reading them off a list." · 0 Mother **do** the tin in the
Dorothy May's pot · 8.6 the landing lesson · 16.3 Mother **do** the man on St Saviour's tower "looking at legs" · 16.5
Mother *colour* the sergeant-major and the camera · 22.9 Mother **do** "You have a ring on one of yours. Eleven pounds
four shillings." · 24.3 Gristle **do** "Stay under the wall." · 29.1 Gristle *colour* "We're in a net. I'd like that
minuted." · 30.1 Mother *colour* the nets · 31.5 Gristle *colour* "Lovely speech. I'd follow him into the mud. He's in
it." · 32.6 the tin · 36.1 Mother **do** "Home, Scrumpy. The nest." · 41.8 Mother "That's him. Don't stop to talk." ·
56.6 Mother "Received." / "I've seen their list. It's in my handwriting. I typed it in April, for the Committee's
auditors." · 77.4 Mother "His name is Reuben Tozer. He won't leave her."

- **From play alone:** a search of the boats at low tide, read off a list; you take a tin of everything the Resistance
  ever sent the Dorothy May before they reach her; the list turns out to be Mother's own typing. The skipper's name
  is said after the turn, so a player learns who "him" was after the file is over.
- **The turn:** "It's in my handwriting", at 56.6 s, on the nest with the radio quiet: well placed, as in File 5.
- **Silences and pile-ups:** none over 20 s; the stranger, who is home at 32 s, hears the file's set-up lines after it
  (section 2, the middles).

**File 4, Das Boot, Das Gull (167 s; 21 lines).** 0 Mother **do** the hatch and the twenty-four crates · 0 Mother **do**
the wheel ("a thing one can exchange. I mention it.") · 3.8 Mother *colour* the sergeant-major in Exeter · 4.2 Mother
**do** Borovsky on the casing · 7.8 Mrs Wimbush **do** "Walk it. Nobody flies a tin." · 20 Mother "You're aboard …
Standing Order 23. I wrote it for submarines. I never thought I'd use it." · 20 Old Nelson "I read German. That one
says: Smoking, Forbidden. Or: Fish, Thursday." · 29.7 Mother **do** "Golubev will hear that wheel come off … He keeps a
log. I'd hate to see anything happen to it." · 42.2 "The bearings are now illegible …" · 45.5 Golubev tagged, Mother
"He's had my set twice this week. He listens with his eyes shut." · 51 the wheel; Mother and Mrs Wimbush on walking it ·
54.4 Mother "A dog. Asleep, on the only cushion in the Soviet Navy. Let him lie." · 82 "Afloat." · 113 Mrs Wimbush "Give
it here, dear." / Mother "Received. And Borovsky has been given leave." · 116.5 "Nobody saw a thing. I shall write that
down, and then nobody will have read it." · then 50 s with nothing.

- **From play alone:** into a submarine with the stores, spoil the listener's log, take a wheel from the cipher machine
  and walk it out past a sleeping dog. That Golubev is hunting Mother's set by bearings, which is File 6's turn ("She
  signed it"), is set up here by "He's had my set twice this week": the best thread between two files in the game.
- **The turn:** none in play; the wheel's use is on the debrief. **Silence:** the last 50 s.

### File 5, The Dachshund Exchange (543 s; 24 lines)

0 Mrs Wimbush *colour* "Mind it, dear. I've grown fond of it." · 0 Mother **do** the chalk circle, "Paragraph six has a
net in it" · 0 Mother *colour* the staff car pushed aboard with the Marshal in it · 0 Mother *colour* the sergeant-major's
course in Initiative · 3 Mother **do** "There was a note in our pot. Typed. Addressed to the Dorothy May, both of her." ·
4 Mother *colour* "The Marshal is in the staff car. It hasn't started. He seems content." · 7 Mother **do** mid-river,
first crossing · 14 Mother **do** Krull and his dog · **134 s with no line** · 148 the Padre "Dearly beloved. We are
gathered here on a car ferry." / Gristle "Not now, Padre." / the Padre "Especially now." · 151 Done: the circle · 154
Mother **urgent** "Get out of the circle." · 154 "Now the dog." · 169 "One gull on its own, watching. That isn't a gull.
That's a policeman." · 182 Mother **do** Krull's gate or the pasty · **153 s with no line** · 373 Mother *colour* "He's seen
you. He's decided not to." · 398 *colour* "Among friends" · 407 the film · **119 s with no line** · 526 "Nobody saw a
thing." · 542 Mother: "Received." / "It isn't Kommandatura business. It's ours. The Committee's minutes for April. Item 7."
/ "Section G to be wound up as uneconomic …" / "Nobody sold us, Scrumpy. We were minuted."

- **From play alone:** you swap a stolen wheel for a fisherman held by the garrison, mid-river, by a written protocol,
  then steal a film from a dog's collar; the film turns out to be the Resistance's own minutes, which wind up Section G.
  It is the briefing's story, and the twist is heard in full.
- **The turn:** "We were minuted", at 542 s, with the gull home on its feet and the radio quiet: placed exactly right. The
  stranger hears it at 268 to 278 s, also on its feet. This is the best-placed turn in the game.
- **Silences:** three of over two minutes on the radio (134 s on the ferry before mid-river, 153 s at the gate, 119 s flying
  the film home). The plates count each wait (mid-river's clock, "Krull ashore", the train), so the screen is not empty;
  but the radio, which carries the story, is silent for 406 of the file's 543 s.

### File 6, The Last Ferry (652 s; 31 lines)

3 Mother **do** "Evening, Scrumpy. Section G is dissolved at ten tonight, by minute." · 3 Mother **do** "Three things first.
Borovsky's warrant is in the Colonel's in-tray." · 11 Mother **do** "They've ordered that any gull flying after dark is to
be regarded. Fly low." · 88 Mother **do** "Against the sky you are a shape. Against the water you are nothing. Be
nothing." · 152 the warrant: "Do not eat it. That one especially. The ferry pontoon." · 180 Mother *colour* the
sergeant-major back from Exeter · 183 Mother **do** the landing lesson, again · 228 the warrant into his hand · 231 Mother
*colour* "a sergeant-major on the pontoon has saluted a gull. I shan't ask which gull." · 234 "Delivered. On time, for once."
· 375 Mother **urgent** "All stations, this is Section G. Mr Pinhay, the instruction is: raise it. Signed, Dorothy May Yeo,
Third Officer." · 375 "That will have given them their third bearing. Never mind. I shan't be here." · 381 Mrs Wimbush
"I have it, dear." · 383 **"wimbush"** "The moon side. Very well, dear." · 395 Michman Golubev "Bearing. Third. She signed it.
…She signed it." · 399, 404 Mother on the Committee ("They minuted it. … They will.") · 425 Old Nelson, Gristle · 528 Mother
*colour* "I've made a pot of tea. I shall drink it. Then I shall worry." · 580 **"kulik"** "Madam. Ticket. …Go on." · 588
Mother "That's that, then." · 593 Gristle "Passed, that. Not 'just'." · 600 the skipper "Good evening, Dorothy. Sit down.
It's lumpy off the Castle." · 600 Pte Kulik "Was I meant to stop the lady? …Oh." · 616 RING RETURNED, Mother "Thank you."
· 645 the Marshal "I have inspected the district. There is nothing here to occupy." · 645 the Colonel "Marshal! Somewhere
inland, perhaps? With an opera?"

- **From play alone:** on the night Section G is shut down, you get a homesick private his leave warrant, help raise a boom
  that stops the submarine leaving, and return a ring; Mother signs her own name on the air and is not heard from again
  but for "Thank you." A player who listens hears "Madam. Ticket" and "Good evening, Dorothy" and may work out that
  Mother has left on the last ferry with the skipper.
- **The turn:** Mother's broadcast at 375 s, signed with her name, and the bearing it gives away ("She signed it"): heard
  on the radio while the gull escorts Mrs Wimbush. The campaign's last turn, **Mother leaving on the last ferry with the
  skipper, happens at the Dartmouth pontoon at 580 to 600 s, while every route has the gull at the castle, about 1.2 km
  away** (the pilot was nearest Sorokin, 47 m, at 595 s, and nowhere near the ferry after 230 s). It reaches the player as
  two radio lines, one of them labelled with a lowercase id ("kulik"), and is said plainly only on the debrief ("He said
  good evening. She sat down.") and AFTERWARDS ("a woman with one suitcase"). The best turn in the story is not seen (W-4).
- **Silences:** two of 90 s (255 to 345 s, flying to Mrs Wimbush; 439 to 528 s, under the light). **Pile-up:** three lines
  at 600 s while the gull is at the castle.
- **A defect in the labels:** four of File 6's radio lines go out with the cast's id as their speaker: "wimbush" (the moon
  side), "gristle" ("Lead. We follow."), "clerk" (the chip) and "kulik" (Mother's ticket) (`this.say('wimbush', …)`,
  `src/gull/game/m6.ts` lines 1068, 1076, 1213, 1437). Every other line in the game is labelled "Mrs Wimbush", "Pte
  Kulik" and so on (W-8).

### The six files as chapters

- **Each briefing picks up the last debrief.** File 1's debrief (a manifest with "one line in a different hand") names
  S-197; File 2's briefing opens "The dispatch you recovered names a submarine, S-197"; File 3 the list; File 4 the
  wheel; File 5 "a typed note in the Dorothy May's pot"; File 6 "The Committee met on Tuesday and resolved … to dissolve
  Section G". The chain holds on the cards, as the fifth review found.
- **In play, the thread a player could retell after the sixth** is the garrison's, not the plot's: Borovsky at his table
  (1), with a mop at the latrines because of the gull (2), at the stores (4), at Kingswear's gate (5), on the pontoon
  without a warrant (6), with his mug throughout; the sergeant-major sent to Exeter on a course in Initiative (3, 4, 5, 6);
  the Marshal's tea. Those are heard in play, in Mother's colour and in the men's own bubbles. The plot's thread (S-197,
  the cipher wheel, the minutes, Section G wound up) is told by Mother at the files' ends, and is followed by a player who
  reads the debriefs.
- **Does the campaign end?** Yes, and well, on the cards: the last thing said in play is the Marshal's "There is nothing
  here to occupy" and the Colonel's "With an opera?" (645 s); the last thing shown is AFTERWARDS ("The wireless was not
  handed in at midnight. There was nobody at it.") and the title's "The gull was not consulted, and is still here." In the
  world, the last thing a player sees is the castle at night and the ring going into a pot.

### The three funniest moments in play, and three jokes that are only on a card

Funniest, as heard or seen in a played run:

1. **The Wing's second over the column** (File 2, 39 s): "Bear left, lad. I can only see the left." / "For what they are
   about to receive." / "England expects." / "Lovely. Lovely." Spoilt only by arriving five at once.
2. **Gristle grading the new boy** (File 1): "Airborne. Untidy. Airborne, though." at take-off, "On the roof. Feet first.
   You'd be surprised how many don't." at the landing, "Passed out. Just." at the end, and in File 6 "Passed, that. Not
   'just'. Don't make me say it twice." A four-file running joke that a player hears without trying.
3. **The Padre's service on the car ferry** (File 5, 148 s): "Dearly beloved. We are gathered here on a car ferry." "Not
   now, Padre." "Especially now." The first line after two minutes of silence.

Told on a card and never seen happening (from the lines and the pictures; I did not see these in any picture or run):

1. **The Marshal in the staff car that was pushed aboard** (File 5's colour, its intercept and Section Orders): said three
   times, never seen; no picture of mine shows the car on the ferry with anyone in it (inferred from `p2_m5_*` and the
   stranger's runs, which never come near it).
2. **Oberst the dachshund, whom the Colonel has twice asked to have renamed** (the cast list): the dog is met in File 5, the
   joke is not.
3. **Mrs Pascoe's voice "like a ship's siren"** (File 1's radio): no stranger or pilot took the pasty, and nothing in the
   file's quiet route makes her use it.

## 4. The people

How near a typical run comes is the competent pilot's closest approach on its quiet route (`near` in the scratch record:
3-D distance, and seconds within 25 m). "Told apart" is from the pictures `p_*` (the gull placed 6 m and 25 m off) and
`p2_*` (a free camera at a man's eye 6 m off).

| Person | Files | Nearest (m) / s within 25 m | Seen doing | Told apart? | The player can … / they … | Who they are, as a player would put it |
| --- | --- | --- | --- | --- | --- | --- |
| Mother (Dorothy May Yeo) | all | never seen until File 6's ferry, 1.2 km off | a voice; boards the last ferry with a suitcase (off-screen) | — | — | "The brisk voice on the radio who runs us; she leaves at the end" |
| Gristle, Mrs Wimbush, Old Nelson, the Padre (the Wing) | 1, 2, 5, 6 | on the hotel roof; flying with the gull in 2 and 6 | radio lines; Mrs Wimbush carries things | as gulls, no (four grey-and-white gulls); by their lines, yes | signal them; lead them; carry for them | "Old gulls who comment: the gruff one, the kind heavy one, the one-eyed old one, the vicar" |
| Pte Borovsky | 1, 2, 3, 4, 5, 6 | 8.9 / 43 (1); 0.4 / 42 (5); 1.9 / 14 (6) | at his table with his mug; a mop; stores; a gate; the pontoon | at 6 m on the quay, by his place (`p2_m1_borovsky_face`); otherwise one of the garrison's identical men; a card names him (`p_m1_borovsky_25m`: "Subject: BOROVSKY, Pte. Sentry. With tea." and "Beautiful. Like Odessa, but wetter.") | steal from him, poop in his mug, give him his warrant / he searches, salutes nothing | "The homesick sentry with the mug, who gets his leave" |
| Mr Widger (the clerk) | 1, 2, 6 | on the bench in File 1 (the stranger's chips come from him) | eats chips; minutes things | yes, by the card that clips on as he comes into view (`a06_m1_030s`: "Subject: WIDGER, Mr. Finance Section. Lunch in progress"; "I shall minute this.") | take his chips / "Go on. State chips." | "The clerk with the chips who writes everything down" |
| Mrs Pascoe | 1 | 14.5 / 42 | at her door in a blue dress (`p2_m1_pascoe_face`) | yes, the only woman in blue on the cove | take the pasty (no run did) | "The baker" |
| Cpl Dunayev | 1, 3, 5, 6 | 17.9 / 41 (1) | drinking tea by the field kitchen beside the tank (`p_m1_dunayev_6m`) | only by his place | — / he watches when the garrison is nervous | none: a player would not name him |
| Lt Voronova | 2, 3, 5, 6 | 4.9 / 10 (2); 0.8 / 368 (5) | at the lectern; reading the protocol on the ferry | **no**: on the reviewing stand at 6 m three officers in green and a Marshal in grey stand together and none reads as a woman (`p2_m2_voronova_face`) | tag her; take the Order when she leaves / she counts gulls | "The officer who is good at her job" (from her memoranda on the sheets, not from play) |
| Pte Osipov, Pte Kulik, Pte Lapin | 2 to 6 | 12 to 16 (2); 1.2 to 8.6 (5) | in the column, on the ferry, at the gate | no: the same tunic, cap and rifle (`p2_m2_kulik_face`, `p_m2_osipov_6m`) | they shoo, throw caps, count | Kulik, from "Was I meant to stop the lady? …Oh." |
| Sgt Sorokin | 3, 6 | on his tower, 89 m at nearest (3); not met at 6 m by any route | on St Saviour's tower with his glass (`p2_m3_sorokin_face`) | yes, by his place: a man on a church tower under the garrison's flag | blind his glass with a lid / he reads gulls' legs | "The man with the binoculars on the tower" |
| Starshina Filin (sergeant-major) | 1 to 6 (spoken of) | not a guard; seen in File 6 on the pontoon (inferred) | saluting a gull (File 6's colour) | — | — | "The sergeant-major who was sent on a course" (from Mother's colour, heard in four files) |
| Col. Grushkov | 2, 6 | 2.4 / 26 (6) | at his window; on the stand | no (`p2_m6_grushkov_face` shows the College's wall, the camera behind it) | take his warrant while he dozes | "The Colonel who wants a posting inland with an opera" (heard at 645 s in File 6) |
| The Marshal | 2, 5, 6 | at the stand (2) | in a grey greatcoat on the stand | yes: the only grey greatcoat (`p2_m2_voronova_face`) | — | "The old Marshal who wants his tea" |
| Capt. Chaikin, Michman Golubev, Kptlt Krull and Oberst | 4, 5 | Chaikin 4.9 / 63, Golubev 2.2 / 76 (4); Krull 1.7 / 72 (4), 1.2 / 408 (5) | below decks; Krull with his dog on the ferry | the crew not reached by my camera: placed in the wireless office, it showed black (`m_m4_040_wireless_office`) or the pipes filling the screen (`mm_m4_golubev_3m`); Krull and the dog: not reached by my camera (`p2_m5_krull_face` is black: the camera was inside the ferry) | take the film from the collar / the dog follows food | Golubev, from "Bearing. Third. She signed it. …She signed it." |
| Mr Tozer (the skipper) | 1, 5, 6 | a hand from a wheelhouse (1) | a hand; "Good evening, Dorothy" | — | — | "The friend who leaves fish" |

**The townspeople, the tank and the jets, as a stranger meets them** (the stranger's twenty runs of each file; the answers
are `TownsfolkPlay.log`):

- **File 1:** one answer per run, a duck, in every one of twenty runs. No flee, kick, throw, feed or shoo. The stranger
  lands on a roof, a lamp, a table and a boat, never among people, and the town does not come to it. The tank passed
  within 19 to 20 m in every run; Mother's line about it ("Tank, medium, one, with L-plates") was heard at 39 s.
- **File 2:** 8.5 answers a run in the first five minutes (83 ducks, 28 feeds, 9 shoos, 4 points, 2 salutes, 1 throw over
  fifteen runs), because the stranger flies low along the crowd: here the town plainly answers.
- **File 5:** 2.2 a run (ducks and points); the tank never nearer than 151 m.
- **File 6:** none.
- **The jets:** no pass in any stranger run of Files 1 and 5 (`JET_POLICY` gives them to Files 1, 3, 4 and free flight; a
  file of 94 s is over before the first slot); the pictures of the warning and the pass (`j01`, `j03`, `j04`) are free
  flight's.

So **in a stranger's first five minutes the town answers it about once** unless it flies low along a crowd; the owner's
"people should act in random (real) ways to a gull approaching them" is built and is true when the gull goes to them, and
almost never happens on the files' own routes (W-6).

## 5. Every player-facing line, read in one go

Searched mechanically (7,755 strings from the story, the briefings, the operations and the lessons; and `toast(`,
`banner(` and bark strings in `src/gull/game/*.ts`), then read by eye where a search found something.

- **Radio lines over 140 characters:** none (the story test holds it).
- **Key letters (rule 6):** none in the story. In the game code, `Mission.prompt` writes "[E] Snatch", "[F] Eat … [E] Set
  down", "get closer and press [E]" (`src/gull/game/mission.ts` 2188 to 2208); the coach rewrites them to actions before
  they are shown (`coach.ts`, "Text that still names a default key"), so a player never sees them. Listed as a trap for
  the next person who shows `Mission.prompt` directly.
- **American spellings:** none found (searched -ize, -or for -our, center, gray, program, curb, check and twenty more).
- **Exclamation marks from Section G:** none in the story. Two in the interface, in Section G's voice: the toast "+25 CHIP
  BONUS!" and "+40 FROM A FRIEND!" (`+${it.bonus} ${it.bonusName.toUpperCase()}!`, `mission.ts` 1505), and "Crashed!
  Dropped: …" (`mission.ts` 2095). The garrison's 45 exclamations are theirs to make.
- **A joke explained:** none found in play. The closest is the Committee's "the 'S' in 'Section G' does not stand for
  'Seen'" (a remark on the review sheet when seen three times), which spells out its own joke.
- **Real people, films, brands, third parties' characters:** File 4's title, "Das Boot, Das Gull", is the title of a
  novel (1973) and a film (1981), both after 1967; Old Nelson's "England expects" and his one eye are Nelson's. Nothing
  else (searched forty brands, papers, leaders and films).
- **Contradictions between files:** none found in who has the ferry (Tozer is "the skipper at the wheel of the last
  ferry" in File 6's debrief and AFTERWARDS, and the Dorothy May lies on a buoy off the castle that night, as D49 says) or
  in ranks (each name keeps its rank everywhere it is used). One near miss: Mother's name is Dorothy May Yeo and the
  boat is the Dorothy May; File 5's note is "addressed to the Dorothy May, both of her", so it is meant.
- **Typos:** none found by the searches above; I did not read all 4,872 strings by eye.
- **The labels:** four radio lines in File 6 show a lowercase cast id as the speaker (section 3; W-8).

**The ten best lines, so that nobody cuts them:**

1. "Nobody sold us, Scrumpy. We were minuted." (Mother, File 5)
2. "Bear left, lad. I can only see the left." (Old Nelson, File 2)
3. "Twelve minutes for lunch. I take eleven." (Mr Widger on his bench, a bubble, File 1)
4. "Airborne. Untidy. Airborne, though." (Gristle, File 1)
5. "I have inspected the district. There is nothing here to occupy." (the Marshal, File 6)
6. "Dearly beloved. We are gathered here on a car ferry." (the Padre, File 5)
7. "1. There is one gull. 2. I have counted. 3. Leave him alone." (Voronova's memorandum, File 6's carbon)
8. "One gull on its own, watching. That isn't a gull. That's a policeman." (Mother, File 5)
9. "Back from Exeter. Initiative, Advanced. I passed it at breakfast." (the Starshina, File 6)
10. "The operative was struck by an aircraft of the Air Regiment. The aircraft came off worse, and has said so on Form
    AV-17." (the Committee's remark after a strike)

## 6. The fifth review's findings, looked at by someone who did not mend them

Each retaken under the fifth review's name and step (the pairs are `docs/screenshots/review-5/<name>.jpg` beside
`docs/screenshots/review-6/<name>.jpg`), or measured again with the stranger.

| Finding | Evidence today | Verdict |
| --- | --- | --- |
| V-1 a delivery lands | the stranger delivered in every run that had the thing: File 1 20/20, File 5 20/20; File 3 20/20 (the tin delivered at the nest); File 4: never had the wheel to deliver | **Done** |
| V-2 File 1's moment to steal | the stranger took the dispatch on 20 of 20 starts, 5 s after the tag, at 56 to 57 s | **Done** (the table is still out of the picture from the gutter; the stranger never uses the gutter) |
| V-3 File 6's long flight home | the pilot's quiet route ends at 652 s (was 884 to 939) | **Done** |
| V-4 File 6 lost when nothing is done | the stranger is lost at 600 s with "The ferry has gone, and Borovsky is still on the pontoon. That is that." on every start; but in the same second the radio still says Mother's broadcast ("All stations, this is Section G … raise it"), Golubev's bearing and her two lines on the Committee: the story's middle, said over the loss (W-9) | **Better** |
| V-5 turns wait for the gull's feet | File 5's "We were minuted" with the gull home on its feet (pilot and stranger) | **Done** |
| V-6 more below | the plate on the briefing (`a03_briefing_m1`) and every sheet (`e_m6_won3_afterwards`) | **Done** |
| V-7 File 5 half waiting, one miss loses it | the stranger finishes 20/20 at 281 to 298 s; the pilot's quiet route still has 406 s of its 543 with no line on the radio (plates count the waits) | **Done** for finishing; **the same** for the waiting |
| V-8 no obstacle; no rise in difficulty | File 3 94 s (was 96), File 4 167 s (was 206). Each has a beat that must be done, but neither costs a player who reads the prompt any time; the stranger takes File 3's tin at 16 to 21 s every start | **The same** in time and danger; **better** in what the player does |
| V-9 File 2 says how after a miss | Mother's "how" (`m2.how`) cannot have been said in any of the 40 stranger runs (no run dropped more than once; the two full line records have no "how"): it waits for a second missed pass, and a pass is counted only when the leader drops, so a player who drops once in the wrong place, or never, never hears it, and the ring and label (after four) never show. It cannot be lost: 33 of 40 runs were still being harassed at 900 s | **The same** for a stranger (W-3); built for a player who keeps dropping |
| V-10 Kingswear's modern white boxes | `k01`, `k08`, `k09`, `k10`, `k12` pairs: the terraces now read as coloured houses under slate, the yard's cinders are dark, the green slope has no pale blot; from the water (`k12`) it reads as a village. Left: the long white block over the yard is still the brightest thing on the shore (`k08`, left of the picture), the platform is a wide plain tarmac with a stack of cartons (`k04`), and at the Square the cottage that had a green door and a window in `k03` is now **a blank white wall** on both presets (`k03_square_slip_eye`, `h_k03_square_slip_eye`) | **Better**, with one regression |
| V-11 File 6's hand-over waits on the seed | the pilot hands over at 228 s | **Done** (one seed; the twenty were the lastfiles agent's) |
| V-12 File 4's 52 s of silence | the pilot: the log line at 29.7 s, the log spoilt at 42 s, the wheel at 51 s: no wait over the office. The file's last 50 s are now the wait (after Mrs Wimbush has the wheel) | **Done**; the waiting moved to the end |
| V-13 seven plates over the cove | at 90 s in the first-impressions run four boxes and the prompt (`a06_m1_090s`) | **Done** |
| V-14 moored boats trail wakes | `j03_jets_overhead`, `j04_jets_gone`: the marks are short and faint | **Done** |
| V-15 the jets' grey rods | `j04_jets_gone`: shorter, broken into puffs; still two straight grey streaks across the sky's corner at that moment | **Better** |
| V-16 the coach says climb during the warning | `j01_jets_warning_plate`: no prompt under the warning | **Done** |
| V-17 File 3's grey photograph | `e_m3_won2_debrief`: the College's front, banner and clock | **Done** |
| V-18 the black first second | `a05_first_second`: the nest and the Embankment, not black, in the same capture that was black before | **Done in a capture**; a real card not tried |
| V-19 two modern shopfronts | `u03_lower_street_low`: the tobacconist is navy with pilasters and a door; `u11_duke_street_eye`: the blue boards are dark green panels | **Done** (the tobacconist is still mostly glass from above) |
| V-20 Sandquay's bare yard | `u05_sandquay_yard_eye`: the same spot now has a cart and the yacht's cradle; the plain of tarmac in front of the gull is the same | **Better**, not done at a gull's eye |
| V-21 the wings fill the screen | `u09_north_embankment_low`: the same picture | **The same** (it was measured and left: a placed gull's camera) |

**Kingswear, against the period photographs** (the fifth review's references: Britain from Above EPW024180, EPW024214,
EAW007575 and EAW007576, read there; I did not fetch them again). `k09_as_EPW024180`, `k10_as_EPW024214`,
`k11_as_EAW007575`, `k13_as_EAW007576` and the `h_` set: from the photographs' angles Kingswear now reads as a hillside of
separate houses under slate, among gardens and trees, with the station's long roofs at the water: the shape is the
photographs'. What someone who knows the place would still see: the long pale block over the yard (E-26, `k08`); the
wide empty platform and its cartons (`k04`); the foreshore rocks towards the castle (K-7) and the pontoon's roof (K-5),
both known; the Square's blank wall (`k03`); and at the gull's eye the houses' fronts are flat walls with painted windows,
which from the photographs' distance is right and from 3 m is not. One of the fifth review's Kingswear views now puts the
camera inside a new house (`h_k06_up_fore_street`): the spot was open before the terrace was cut into houses; not a
defect, the view is stale (`u10_kingswear_hill_road` was inside something in the fifth review too, which kept no copy).

### The ten ugliest things left

From where a player would see them; each a picture taken this round.

1. **The garrison's men are one man** (`p2_m2_kulik_face`, `p_m2_osipov_6m`, `p2_m6_borovsky_face`): the same tunic, cap
   and face at every post in every file. It is ugly because it is the cast.
2. **Sandquay's apron at a gull's eye** (`u05_sandquay_yard_eye`): a plain of grey tarmac with a white line.
3. **Kingswear's platform** (`k04_along_platform`): a wide plain surface, a stack of cartons, one bench.
4. **The pavement at a gull's eye** (`a06_m1_060s`): paving and road a soft grey smear at 2 m while the people beside it are
   sharp.
5. **The quay wall from the water** (`p_m1_borovsky_6m`): a flat brick texture and a ladder, no weed, no tide line.
6. **The Square's blank wall at Kingswear** (`k03_square_slip_eye`).
7. **The College's wall by the Colonel's window** (`p2_m6_grushkov_face`): one flat brick plane with a door cut in it, at
   File 6's first objective.
8. **The long white block over Kingswear's yard** (`k08_wharf_jetty`).
9. **The reviewing stand from below** (`p2_m2_voronova_face`): a flat cream ceiling filling half the picture.
10. **The wings at slow speed among buildings** (`u09_north_embankment_low`), as before.

### The ten most modern-looking things

1. **The tobacconist's front** (`u03_lower_street_low`): still a wall of glass from above.
2. **The long white block at Kingswear** (`k08_wharf_jetty`, `k12_hill_from_water`).
3. **The white boxes of Townstal** (`u06_townstal_hill`): detached white houses with hipped grey roofs on open lawns read
   as a 1990s estate (whether they stood in 1967 I did not check).
4. **The Embankment's wide tarmac and white lines** (`a06_m1_060s`, `u02_embankment_eye`).
5. **Bright blue puddles on dry paving** (`c_people_embankment_5m`, the Embankment; `k04_along_platform`, Kingswear): flat blue decals that read as paint, not water.
6. **The station pontoon's glazing** (`a04_ready_m1`): long and bright.
7. **Kingswear's platform surface** (`k04_along_platform`).
8. **The car ferry** (`u08_higher_ferry`): a flat white deck with rails, which is right for the Higher Ferry's float, and
   reads as a modern pontoon from above.
9. **Sandquay's tarmac** (`u05`).
10. **The pale render of most of the old town** (`u12_old_town_from_west`): the same cream on every second house.

**People, cars, boats and clothes at a gull's eye** (`c_*`, a free camera 6 m off and 2 m up, in free flight after ten
seconds of traffic): **yes, they say 1967.** The cars are a pale Minor-like saloon on the Embankment and a red Cortina-like
saloon in the town (`c_car_embankment_6m`, `c_car_town_6m`), and the Lower Ferry's float carries the same (`c_boat_river_10m`);
a moored yacht is a white wooden sloop with a varnished coachroof (`c_boat_moored_6m`); the people are women in plain
dresses and coats, men in jackets and caps, a few soldiers in greens (`c_people_embankment_5m`, `c_people_town_5m`); the tank
by the Royal Castle with a family looking at it is the best single picture of the occupation I took (`c_tank_10m`). What
does not say 1967 at that distance is the ground: flat grey paving with blue puddles.

## 7. The owner's sentences, once more

| # | The owner's words | Plainly true in a picture a stranger would take today? |
| --- | --- | --- |
| O-1 | "Kingswear … correct for 1967" | **Nearly, from the air** (`k09`, `k10`, `k12`): a village of houses under slate at the water. **Not at a gull's eye** at the platform (`k04`) or the Square (`k03`) |
| O-2 | "train movement for a provincial station" | **Not in any picture of mine**: no train stood or ran in the Kingswear views (`k04` shows wagons). Not judged |
| O-3 | flags Russian with a Union canton; banners clearly Russian | **Yes**: St Saviour's tower (`p2_m3_sorokin_face`), the stand's banners with the hammer and sickle (`p2_m2_voronova_face`) |
| O-4 | traffic, walkers, ferries solid; moorings change with the stream | **Not visible in a picture**; the boats' marks are short and lie with the stream (`j03`) |
| O-5 | people not in mid-air; people answer a gull | **Feet: not measured this round. Answers: built, and rarely met**: one duck per run in File 1's twenty stranger runs, 8.5 answers a run in File 2 where it flies along the crowd |
| O-6 | tanks patrolling; the station and submarine defended | **Yes**: the tank by the field kitchen in File 1 (`p_m1_dunayev_6m`), passed within 20 m on every stranger run; the post at Dartmouth station (`c05_post_dartmouth_station_eye`) |
| O-7 | churches in greater detail | **Yes** at File 3's tower (`p2_m3_sorokin_face`: pinnacles, flag, parapet) |
| O-8 | a herring gull's real flight | **Not judged**: feel needs a real frame rate |
| O-9 | the marina's boats | **Yes** for the moorings (`j03`) and the Boat Float (`u04`) |
| O-10 | jets down the river, a risk | **Yes in free flight** (`j01`, `j03`, `j04`); **never met by the stranger** in Files 1 and 5, which are over before the first slot |

## 8. What to do next, ranked

Ranked by how much each matters to a stranger finishing and enjoying the game. Size: S under a day, M a few days, L a
week or more. "How known" says whether it was measured, seen in a picture, read in the code or inferred.

| # | What | Where, and how known | Size | What to do |
| --- | --- | --- | --- | --- |
| W-1 | **A stranger cannot finish File 6**: 0 of 20 starts reached the Colonel's window; every one climbed at the marker (72 m up, 700 m north into the gale), was blown south past the nest and hung over the castle at 150 to 190 m until the ferry went at 600 s. The coach told it four times to "Hold {back} to ease off and hang in it" (the kite lesson), and nothing told it that the wind is weaker low over the water, which is the pilot's whole route | `src/gull/game/m6.ts` (the first objective's marker), `KITE_LESSON` (`src/gull/game/coach.ts` 161, offered in every file whenever the wind is 6 m/s or more); measured, the stranger's 20 records | M | Give File 6's first leg a marker the gull can fly to low (a waypoint over the water under the College, as the pilot flies), keep the kite lesson out of File 6 (or out of any wind the gull cannot make ground into), and say once, as a "do" line, that the wind is less on the water. Then hold it with a `strangerFinishes6` test, as Files 1, 3, 4 and 5 have |
| W-2 | **A stranger cannot finish File 4, and a reader could not get in.** The stranger went down the hatch in 18 of 20 starts at 8.4 to 9.0 s and then stood at the foot of the crate ramp for the rest of the file: the wheel's marker was within reach of its {land}, and the only words on the screen were the place's: "Inside the hatch. Walk up it to leave, while Borovsky has his back turned." Put out in a bucket in all 20. Playing it myself by keyboard for 91 s, I was not aboard: {land} at the marker took me to the bow (13 m short) and then to the boom; walking from the bow went over the side; at the coaming Borovsky faced me and nothing said when his back was turned or what "drop in" means (`kb_m4_*`). The lead already knows the way in (D56, agent wayin) | measured (20 records) and played (`kb_m4_015_land_takes_the_bow` to `kb_m4_091_land_takes_the_boom`) | M | Inside: a prompt at the ramp's foot that names the way to the wheel ("Along the pipes, aft: {forward}") before the way out. At the hatch: make the hatch the landing assist's choice over the bow and the boom when the marker is on it, and say "now" when his back is turned, as File 1's "go" does |
| W-3 | **File 2 does not teach its strike, and its help never comes to the player who needs it.** The coach's one prompt that names the drop ("Fly along the column and {poop}: the Wing drops when you do.") appears as the gull leaves the Wing's roof and counts as learnt after **any** drop (`done: m.stats.drops > 0`): the stranger that drops when told dropped there and then, a few metres off the Wing's roof, the Wing bombed the Embankment, and {poop} was never named again. Mother's "how" waits for a second missed pass, and a pass is counted only when the leader drops (`passesMissed`), so it never came: 4 of 20 finished, in 324 to 506 s, none by a strike. Eleven took the Order off the lectern when Voronova left her post; seven of them were then knocked out of the beak by thrown caps as they lifted it, again and again, every run at ALARMED. The stranger that never drops does no worse: 3 of 20. | `src/gull/game/m2.ts` 805 to 826 (`passesMissed` counts only passes in which the leader dropped), the coach's prompt; measured, both sets of 20 stranger records | S | Mark the lesson learnt only by a drop over the column (or by the strike), not by any drop; count a pass when the Wing has flown the column behind the gull, dropped or not, so that "From above and ahead of them…" comes after the second; and when the alert is ALARMED and the Order is in reach, the prompt should say to come in from above, since every man throws |
| W-4 | **Mother leaves on the last ferry where no player is.** The campaign's last turn ("Madam. Ticket." at 580 s; "Good evening, Dorothy. Sit down." at 600 s) happens at the Dartmouth pontoon while every route, pilot's and stranger's, has the gull at the castle about 1.2 km off; a player gets two radio lines, one labelled "kulik", and the plain telling is on the debrief and AFTERWARDS | `src/gull/game/m6.ts` 1437 and the ending; measured (the pilot's positions at 580 to 600 s) | M | Either bring the gull to her (the ring's return, or a last order "see her off", at the pontoon) or bring her to the gull (the last ferry's run past the castle steps, or a held view of the pontoon as the file's last picture, taken under the `END_PRINT_MIN_FPS` rule). It should be seen, not reported |
| W-5 | **The campaign is short and does not get harder; Files 1, 3 and 5 are never in danger.** About 27 minutes of flying played well; Files 1 to 4 are one to three minutes each; the stranger finishes File 1 in 93 to 95 s, File 3 in 69 to 72 s (the tin home by 32 s) and File 5 in under 300 s on every start, seen once or a few times, never alarmed; File 3's new middle is one key pressed where the screen says; difficulty rises only as waiting (File 5) and wind (File 6) | measured (pilots and stranger); D38, D47, D55 | L | The owner's decisions D38, D47 and D55. My recommendation: File 3 gets a second thing between the pot and the nest (the tin heavy, as the wheel is, or the search turning towards the wall); File 1 stays short and kind; File 5's gate gets a guard who looks |
| W-6 | **The town rarely answers a gull on the files' own routes**: one duck per run in File 1's twenty starts, 2.2 answers a run in File 5, none in File 6; only in File 2, flying along the crowd, does it answer often (8.5 a run) | measured, `TownsfolkPlay.log` in the stranger's records | M | Put people where each file's route lands (File 1's table and the Boat Float's rail, File 5's gate, File 6's pontoon), or let one person in earshot of a perch answer each perch; the answers are built and good, they are just not met |
| W-7 | **The garrison's men are one man, and Voronova does not read as a woman**: the same tunic, cap and face at every post (`p2_m2_kulik_face`, `p_m2_osipov_6m`, `p2_m6_borovsky_face`); on the stand at 6 m three officers in green stand with the Marshal and none reads as her (`p2_m2_voronova_face`) | seen in pictures | M | Give each named man one thing seen at 6 m and at the chase camera's distance (Borovsky's mug is there: make it larger; Sorokin's glass; Kulik's height; Dunayev's apron) and Voronova a skirt, a different cap and her clipboard |
| W-8 | **File 6's lowercase speakers**: four radio lines go out labelled "wimbush", "gristle", "clerk" and "kulik"; one of them is Mother's departure | `src/gull/game/m6.ts` lines 1068, 1076, 1213, 1437 (`this.say('wimbush', …)`); read in the code and in the pilot's record | S | Say them through the cast's names as every other file does, and add a test that every radio event's speaker is a cast name |
| W-9 | **File 6's middle is said over its loss**: when the last ferry goes without the warrant, the broadcast ("All stations … raise it"), Golubev's "Bearing. Third. She signed it." and Mother's two lines on the Committee are still said, in the second after "That is that" | measured (the stranger's twenty records, 600 to 607 s) | S | Hold the broadcast and its followers to a file that is still running (`Mission6.lostAtTheFerry`), as V-4 did for the ending |
| W-10 | **File 3's story is said out of order**: on the stranger's runs the lines that set the file up arrive after the tin is home (the ring at 37.7 s, "Stay under the wall" at 44.8 s, the landing lesson at 56 s, "His name is Reuben Tozer" at 56 s); on the pilot's, Tozer's name comes at 77 s, after the turn | measured (stranger and pilot records) | S | Drop set-up lines whose objective is done (a `moot` test, as `Mission.say` allows), and say Tozer's name when the gull is on his wheelhouse |
| W-11 | **File 2's pile-up**: nine lines (483 characters) queued in five seconds from 34 s, five in one second as the Wing drops; the best jokes of the file (Old Nelson, the Padre) are in it and mostly dropped as colour | measured, the pilot's record | S | Spread the Wing's lines over the pass (one per second after the drop, Nelson's last), or give the Wing's bubbles, not the radio, the jokes |
| W-12 | **File 5's radio is silent for 406 of 543 s**: 134 s on the ferry before mid-river, 153 s at Krull's gate, 119 s flying home | measured, the pilot's record | S | A line of colour in each (the Padre's service is the model: it is the first line after two minutes and the funniest in the file) |
| W-13 | **File 4 ends with 50 s of nothing**: the wheel is with Mrs Wimbush at 113 s and the end sheet comes at 167 s, with "Crates left: 16" between | measured (pilot) | S | End the file when the wheel is home and the gull is clear, as File 6 ends 28 s after the ring |
| W-14 | **Kingswear's Square: a cottage that had a door and a window is now a blank white wall**, on both presets | `k03_square_slip_eye`, `h_k03_square_slip_eye` beside the fifth review's; seen | S | Find which of the seven houses or the terrace rule took its front (`KINGSWEAR_HOUSES`, `terrace.ts`), and give it back |
| W-15 | **The ground at a gull's eye says today**: flat grey tarmac and paving with white lines and flat sky-blue puddles on a dry day (`c_people_embankment_5m`, `u02_embankment_eye`, `u05_sandquay_yard_eye`, `k04_along_platform`) | seen | M | Setts or a coarser 1960s macadam with gutters and drains in the old town; puddles dull and few, darker than the sky; Kingswear's platform paved in slabs with a white edge |
| W-16 | **Section G shouts in the interface**: "+25 CHIP BONUS!", "+40 FROM A FRIEND!" and "Crashed! Dropped: …" | `src/gull/game/mission.ts` 1505, 2095; read | S | Drop the marks ("+25. Chip bonus.", "Crashed. Dropped: …") |
| W-17 | **Nothing new after the campaign**: the title's line, AFTERWARDS, a medal and Form 7G; no picture, no flight, no weather unlocked (the fifth review said so) | seen (`e_title_after`, `e_m6_won3_afterwards`) | M | One thing to keep: a night flight, the photographs from the six files as an album, or free flight with the Wing |
| W-18 | **Nothing plays a whole file at the keyboard's or the trackpad's turn rate**: the `keyboard` suite stops at File 1's first landing; `flightstyle` and `footing` test a turn and a landing at each device's rate, not a file | read (`tests/e2e/keyboard.e2e.cjs`, `tests/gull/flightstyle.test.ts`, `footing.test.ts`); the File 1 stranger with the arrow keys' rate finished 20 of 20 and with the trackpad's 14 of 20 (section 2) | M | A unit test that plays each file's stranger with its view held to the arrow keys' rate and to the trackpad's, which is cheap (the probe that measured it was 60 lines) |
| W-19 | **A landing prompt over a gull on its feet**: in four of the trackpad stranger's five stalls in File 1 the gull stood on the Embankment under the station's roof and the prompt read "Hold {land} and look at the roof to land" for 860 s | measured (`m1pad` records); the coach's landing lesson | S | When the gull is on its feet, the landing lesson gives way to "{flap} to take off" |
| W-20 | **File 4's title is a novel's and a film's** ("Das Boot", 1973 and 1981): both after 1967, and a third party's title | read | S | The owner's call; "Das Gull" alone keeps the joke |

**My five, if I could do only five:** W-1 and W-2 (the two files a stranger cannot finish; W-2 is in hand), W-3 (File 2
is where a player learns that they can bomb anything, and the game does not teach it), W-4 (the story's best turn is
told, not seen), and W-7 (the people are the cast, and a player cannot tell them apart). W-8 and W-9 are an hour each
and keep the ending's voice clean.

**Three things that are best, and must not be lost:**

1. **The Wing and Gristle's grading** ("Airborne. Untidy. Airborne, though." to "Passed, that. Not 'just'."): the
   only running joke a player hears without trying, and the only characters a player could name after one sitting.
2. **File 5's turn, "Nobody sold us, Scrumpy. We were minuted."**, said with the gull on its feet and the radio quiet,
   pilot and stranger alike: the story's best line in its best place.
3. **Dartmouth at a gull's eye with the occupation in it** (`c_tank_10m`: Tank 217 outside the Royal Castle with a
   family watching; `c_car_town_6m`; `a06_m1_030s`, Mr Widger's card clipping on as he comes into view): the town,
   the period and the joke in one picture.

## What I could not judge

- **Sound**: all synthesised, and I heard none of it.
- **Feel and frame rate**: software rendering runs at about a frame a second here; flight, the chase camera's lag and the
  wings at slow speed are judged from stills and from the pilots' numbers, not from flying.
- **A real graphics card**: V-18's black first second did not show in a capture; whether it does on a card I cannot say.
- **A game controller**: none here.
- **Kingswear's trains moving**: no picture of mine had a train in it (O-2).
- **People's feet**: not measured this round (the `peopleTown` test holds them).
- **The faces of Krull, Grushkov and Golubev**: my placed camera was inside the ferry or behind a wall (`p2_m5_krull_face`
  is black, `p2_m6_grushkov_face` a wall).
- **The fourth review's stranger in the page** (`a` piece) snatched and set down File 1's chip nine times between 33 and
  91 s; the unit-test stranger did not. Whether a player would loop the same way, or it is that helper's own logic, I
  could not settle.
- **The survey** (free flight's 22 stations) was not flown.
- **The inside of S-197 in play**: I did not get aboard by keyboard, the stranger never left the ramp, and a placed camera
  in the wireless office shows black or the pipes (`m_m4_040_wireless_office`, `mm_m4_golubev_3m`). What I say of the
  inside is from the pilot's record.
