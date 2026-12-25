# The eleventh fresh-eyes review: the gift arriving, the town at eye height, one game or eight files (24 and 25 December 2026, agent critic11)

Branch `agent/critic11`, from `lead/b10` (5d8c580), built once into this worktree and served at the root on port 4365. No game code was changed. Pictures are in `docs/screenshots/review-11/` (960×540, or the device's own size in CSS pixels; JPEG at quality 85; SwiftShader), on **Balanced** but where a line says Smooth. Tools are in `tools/review11/`.

**In a line: the game is good, and the door to it is a year behind the house. A telephone, which is what most of the town will open the link on, gets old pictures, no film, and then a game that no finger can play.**

## How the numbers and pictures were got

- **Seen**: a picture I took and looked at. **Measured**: a count in the page or the game's logic. **Read**: the code or a document. **Inferred**, **from general knowledge**: said where it is so.
- **A visitor** (`tools/review11/visitor.cjs`) is a Chromium set to a device's window, pixel ratio and touch, on this machine's processor. The seconds are this machine's, shared with other agents, and are not a device's. The emulated phone accepts the game's request for the mouse, which a real one does not.
- **The stranger** does what the prompt says and nothing else, with every hazard laid; **the pilot** is each file's own flight. Twenty starts each (`REVIEW_SEEDS`). Neither is a person.
- **The glass** (`tools/review11/glass.ts.txt`) is the stranger with only the named actions wired and the trackpad's turn rate: what a thumb would have.
- **What I cannot judge:** a frame clock on real graphics, a real telephone or tablet (its graphics, its memory, its browser's manners), the sound, a controller, a real trackpad under a real finger, the live site.

## 1. First impressions

1. The title is still quick and plain (`a02_title`): one dark button and a town behind it.
2. The briefing is short and funny, and at 960×540 its fourth order is under "More below" (`a03_briefing_m1`).
3. The nest over the pink gable is still the best first screen in the game (`a05_first_second`).
4. At 10 s I am off the station roof with the Embankment ahead; the town is the star (`a06_m1_010s`).
5. At 30 s Mr Widger has lost his chip and says "I shall minute this": the first laugh, and it is a person's (`a06_m1_030s`).
6. At 50 s, at the Cove, the plate, the routine and "Wait for his back" are clear. The table I am to rob is behind the lamp and the prompt (`a06_m1_050s`).
7. From 60 s it is a lot at once: a dispatch, an alert, a tank, its gun, a drop's label nobody asked for (`a06_m1_070s`, `a06_m1_090s`).
8. The carbon at the end, with its photograph and Lt Voronova's minute, is the best thing in the game that is not the town (`a07_m1_end`).
9. Free flight opens on the town from the river, and by 60 s I have four stations and a Certificate of Chalking. It does not say what for (`f*`).
10. The people are people now. In the tenth review I wanted to be charmed by a person; on the Embankment I was, twice.

## 2. The front door

| Visitor | What they see first | Seconds to it here | Reaches File 1? | Finishes it? | What stops them |
| --- | --- | --- | --- | --- | --- |
| Telephone, upright (390×844) | The landing page | 1.3 | Yes, by "Try anyway": title 51 s later (first run of the day), two scrolls and a tap | **No** | "Hold Space to take off." There is no Space, no button of any kind and no way to pause (`v_phone_06_click_to_fly`, `v_phone_08_after_taps`) |
| Telephone, on its side (844×390) | The landing page; both buttons below the fold | 1.3 | As above | **No** | The same |
| Tablet, upright (820×1180) | The landing page, "Copy the link" on the first screen | 1.4 | Yes: title 29 s after "Try anyway" | **No** | The same (`v_tablet_*`) |
| Tablet, on its side (1180×820) | The landing page; buttons below the fold | 1.4 | As above | **No** | The same |
| Tablet with a keyboard and trackpad case | The game | title 18 s | Yes | **Yes, with the keys** | Nothing found; a tap on the picture does nothing (`v_tabletcase_*`) |
| Tablet with a keyboard only | The landing page (read: `src/gull/app/device.ts`) | – | By "Try anyway", then "Keyboard only" | Yes | Nothing tells them their keyboard would do |
| Small old laptop, trackpad (1366×768) | The game | title 14 s | Yes | **Yes** (section 2.5) | It may be given a picture its graphics cannot draw (2.4) |
| Desk, mouse (1920×1080) | The game | title 25 s | Yes | **Yes** | Nothing |
| Narrow window on a desk (500 px) | The telephone's landing page (`v_narrow_01_landing`) | 1.3 | By "Try anyway" | Yes | Told "A phone has neither the keys…" with a keyboard under their hands; making the window wider changes nothing until the page is loaded again |

### 2.1 The landing page, read as somebody from the town

- **It makes me smile and does not make me want it.** "The town is under occupation. The gulls are not" is perfect. The picture under it (`shots/01_over_dartmouth.jpg`) is a small gull over dark water and a strip of white boxes. All eight pictures of the landing and press pages, and the share picture, **date from 9 December** (`git log`), before the painted shops, the people, the station, the College, the boats and the castle. The two worst are 04 and 05, whose own screens still show the withdrawn title DAS BOOT, DAS GULL under a caption that says Watch Your Steppe. **Nobody who is sent this link sees the game as it is.**
- **"Dartmouth" is in the first line, and nothing a neighbour would look for is.** Nothing says *Bayard's Cove, the Boat Float, the Lower Ferry, Kingswear station, as they were in 1967*. That sentence is the reason to open it, and it is missing.
- **"Send yourself the link" is right and works.** Copy puts the address on the clipboard and says so (measured). The mail button would open a message with the subject "Gull Britannia, for the computer", the body "Play this on a computer: https://drdk3.github.io/gull-britannia/" and no addressee (read, not pressed). Upright on a telephone both are below the first screen, under a paragraph on what a phone lacks.
- **The film is not on it** (O-77), nor on the press page: there is no film in the repository. For a telephone, the film *is* the gift.
- **The press page is out of date**: "3.0, the complete six-file campaign"; a download of "about 4 MB". There are six files, a postscript, one to be found and three second sittings, and the download is 6.4 MB (2.4).

### 2.2 The link when it is posted

Title "Gull Britannia"; the description ends "Six files. Free, in the browser, and deadly serious about lunch."; the picture is a wide 1200×630 of the old town (`public/og.jpg`). Would I tap it? For the words, yes. The picture looks like a model railway without the paint. One new picture (the gull on Bayard's Cove with the sentry at his tea) would do more for the gift than any other hour's work.

### 2.3 "Or try it here": what a finger can do today

Read from `src/gull/game/actions.ts` and `src/gull/app/game.ts`, and tried in the page.

| Action | By touch today | Needed for File 1? |
| --- | --- | --- |
| look | Only in Trackpad mode, which a tap can choose: the view then turns toward the last tap and goes on turning | **Yes** |
| flap | No | **Yes** (13 s of holding) |
| land | No | **Yes** (11 s) |
| interact | No | **Yes** (6 presses) |
| eat | No | **Yes** (once): without it the gull stands under "Eat chip" until the courier is back (measured: lost at 611 s) |
| scout | No | Wanted (1 s): without it 4 of 6 starts finish, at 153 to 226 s |
| forward (flap harder, walk) | No | No; Files 4 to 8 cannot be done without it |
| poop | In Trackpad mode a tap on the picture is a drop, which is a surprise | No; File 7 needs it, File 2 wants it |
| signal | No | No; File 2 needs it, File 6 uses it |
| call | No | No; File 3 needs it on 3 starts in 4 |
| dive, back, left, right, camera | No | No, in any file |
| pause | **No**: only by leaving the page | **Yes**, for a person |
| help, log, repeat, orders | No | No |
| mute | On the title, by its button; not in flight | No |
| accept, cancel | Yes: the cards are buttons | Yes |

**What a first version needs, by evidence.** The stranger with *look and five buttons* (flap, land, scout, interact, eat), turning at the trackpad's rate, finished File 1 on **20 of 20** starts in 97 to 101 s, as fast as with a mouse. With four more (forward, drop, signal, call) it finished every start tried of Files 2, 3, 4, 5, 7 and 8 (4 of 4 each) and 3 of 4 of File 6. With the five alone it finished none of Files 2 and 4 to 8, and 1 of 4 of File 3. So:

- *On the glass for File 1:* the left thumb looks; the right has **Flap**, **Land** and one button that is whatever the prompt names (**Take**, **Eat**, **Look closer**); **Pause** in a corner. That is three large buttons and not nine, because the prompt already knows the action.
- *Can wait:* forward and walking, drop, signal, call, dive, brake, camera, the log.
- *What stands in its way:* (1) every prompt draws a key; `{flap}` needs a fifth set of labels beside keys, mouse, trackpad and pad (`src/gull/app/input.ts`), which the design is ready for. (2) The HUD: on the telephone upright, prompts are 15.4 px and the plates of a file in full take the sky; on its side they would lie where the thumbs go. (3) Look is a rate, or an absolute place, or a captured mouse; a thumb wants the stick's rate, which the pad already has (`PAD_LOOK_RATE`). (4) The landing assist helps and needs nothing. (5) The picture, 2.4.
- **Recommendation: build it, for File 1 and free flight only, played on its side: M.** Until it is there, "Try anyway" on a touch screen should say plainly that the gull cannot take off without a keyboard, and offer the film: S.

### 2.4 The weight of it, and the picture it is given

| | Measured |
| --- | --- |
| Landing page | 1.95 MB in 12 requests, of which 1.68 MB is the whole game's code, read before anybody asks for it |
| To the title | **6.41 MB** in 49 requests, compressed as a server would (4.64 MB of it the town's grids and maps); 6.59 MB by way of the landing page |
| To File 1's first frame | 6.41 MB: nothing more is fetched but fonts |
| JavaScript heap at the title, on Smooth | 0.85 to 0.90 GB (1.5 once, before the browser tidied it) |
| A minute into File 1, on Smooth | 0.99 GB (phone), 1.25 (tablet), 1.06 (laptop), 1.08 (desk) |

- **The page promises "about 4 MB" twice; it is six and a half.** On a telephone's allowance that is a wrong promise.
- **A gigabyte of heap is more than a browser on an older telephone or tablet may be allowed** (general knowledge, not measured here); there the page would be closed without a word. The figure is what the engine holds, not all of it needed; nobody has looked at it as the load was looked at.
- **Every telephone, tablet and old laptop with any graphics at all is given Balanced** (`defaultPreset`, `src/render/graphics.ts`: only a software renderer gets Smooth), with the full scenery, the river's mirror and up to one and a half times the pixels. Nothing notices that it runs badly; Smooth is two screens away in Settings, under a name nobody would look for. The player with the weakest machine gets the heaviest picture and no advice.

### 2.5 The small laptop and its trackpad

- The game opens at once, the title fits, the briefing fits without scrolling, and the ready card offers **Trackpad** in words (`v_laptop_04_ready`). That is well done.
- **It does not say how at the moment it is needed.** The only help is one line of the ready card: "Trackpad: point to steer, tap to act." In the air the lesson says "Steer with [Trackpad] to face the yellow marker" and never that the pointer's place is a tiller: nothing in the middle, faster toward the edge, and it goes on turning until you bring it back (read: `trackpadSteer`, `src/gull/game/coach.ts:254`). A hand that strokes a trackpad as it would to scroll will spin.
- **"Tap to act" is not true.** A tap is a *drop*, and two fingers are the scout. The lessons themselves name keys, rightly.
- At the trackpad's turn rate the stranger finishes File 1 on 20 of 20 starts in 97 to 101 s (section 2.3), so the control is good enough. What is missing is one sentence.
- **Flown with a pointer** in the built game (`tools/review11/trackpad.cjs`: a real pointer and the keys the prompts name, the game stepped by a script, by a hand that knows the tiller): off the nest, round to the marker and down on the station's roof in **8 s**, the scout at 9 (`tp_01` to `tp_05`). The lesson's plate reads, word for word, "Steer with [Trackpad] to face the yellow marker" (`tp_02`).

## 3. The town at a resident's eyes

Twenty places, 1.6 m over what is drawn, and a perch at each (`walk_<place>_1`, `_2`, `_3`, `_perch`); the Butterwalk, Bayard's Cove and Fore Street again on Smooth (`smooth_*`). At most three things a place. Sources: the repository's own research (`docs/1967/`), and two list entries I read again: the Royal Castle Hotel (1218065) and the Butterwalk (1197516) on britishlistedbuildings.co.uk. francisfrith.com and dartmouth-history.org.uk refused me (403), so I saw **no photograph of 1967**, and what I say of memory is a resident's guess, marked G.

**What a resident would say first, and it is praise:** I know where I am. The Butterwalk, the Quay, the station, the Cove, the lower ferry's houses, the College, the Royal Dart and the market's court are each known at a glance from the pavement, and the river is where it should be behind all of them. The trap is that the same resident then looks at the one front they know best.

| Place | What they would call wrong first | How known | Size |
| --- | --- | --- | --- |
| **The Quay** (−372, 390) | **The Royal Castle Hotel has a shopfront and no door.** Under the gold name is one long blue shop window with a white blind from end to end. The list has a doorway under a leafy frieze, fluted Doric columns carrying the jetty, sashes to the left and a triple sash to the right: the way in that everybody in the town has used | Seen (`walk_quay_2`), read (list entry; `docs/1967/landmarks.md` says nothing of the ground floor; `src/render/dart.ts` calls it "the hotel's bar (veiled)") | S: drawing only, as the Custom Houses' fronts |
| | A **POST OFFICE** two doors along, and another in Duke Street 60 m away (−390, 408). The town's was on the Embankment, then in Victoria Road (G) | Seen (`walk_quay_2`, `walk_butterwalk_1`); chance by rule (`shops.ts`: weight 1) | S: one at most, or none |
| **Butterwalk, Duke Street** (−385, 415) | Behind the granite piers there is no shop: **dark blue boards in green frames**, in the most photographed walk in Devon. The entry has recessed shopfronts of the mid 20th century | Seen (`walk_butterwalk_1`, `_2`), read | S |
| | Single yellow lines on both sides of every street: allowed by 1965, not everywhere at once | Seen; `docs/1967/fabric.md` | S |
| | The goods are pictures of goods: a confectioner's window is a wall of coloured squares (`walk_butterwalk_3`) | Seen | M |
| **Fairfax Place** (−349, 285) | Nothing plainly wrong; the painted fascias and the wool shop are right for the year. Pavements empty of people but one | Seen (`walk_fairfax_*`) | – |
| **Lower ferry and Bayard's Cove** (−310, 55) | The best street in the game. Setts, iron balcony, a man fishing. The wall by the Custom House fades to white at its foot (−304, 40) | Seen (`walk_bayards_3`) | S |
| **Foss Street** (−445, 430) | Right in its width and its shops. No lamp, no bracket sign and nothing overhead in 60 m of it | Seen (`walk_foss_*`) | S |
| **The Pannier Market** (−480, 400) | The court inside is a pleasure. **The outside is bare brown board**: "brown sandstone rubble" by our own research, and no stone is drawn | Seen (`walk_market_2`), read (`docs/1967/market.md` 38) | S |
| | A row of kerb setts lies across the open road at its corner, joined to nothing (−480, 385) | Seen (`walk_market_2`) | S |
| **Anzac Street, St Saviour's** (−390, 338) | **The ground under the church is crumpled**: steps that lead to tilted slabs, pieces of kerb in the air, no churchyard wall or railing (G) | Seen (`walk_anzac_1`, `walk_anzac_perch`) | M; solid if walls are added |
| **South Embankment, the station** (−280, 370) | Right, and lovely. The covered pontoon is still today's (known, O-23) | Seen (`walk_station_*`) | – |
| **Royal Avenue Gardens** (−310, 460) | The bandstand, deckchairs and beds are the town's own postcard. A **big triangle of tar with patches** in the middle of the lawns (−322, 440) | Seen (`walk_gardens_1`, `_perch`) | S |
| **The New Ground, by the Embankment** (−290, 560) | **Half an acre of bare brown earth** where the kvass stands. Our own note has "rolled gravel with grass at its edges", and a car park; there is neither gravel nor a car | Seen (`walk_coronation_3`, `c04_embankment_people`), read (`docs/1967/ground.md` 58) | S |
| **Coronation Park** (−310, 770) | A park with a missile battery in it, which is the joke, and it works from the ground | Seen (`walk_coronation_2`) | – |
| **The Higher Ferry** (−262, 945) | The approach is a wide field of tar with **strips of grass growing in lines across it** (−262, 938); no kerb tells the road from the ground | Seen (`walk_higherferry_2`, `_perch`) | S |
| **Newcomen Road, Southtown** (−312, −90) | Right: the doors, the steps, the drop to the river. Pale doors on pale walls | Seen (`walk_newcomen_*`) | – |
| **Dartmouth Castle** (515, −664) | **A hillside of paving slabs, steeper than a roof**, beside the path to the battery | Seen (`walk_castle_2`); why, not looked for | S to M |
| | St Petrox is deep in the turf (known, E-28) | Seen (`walk_castle_1`) | known |
| **The College** (−610, 962) | At the standard. The town's own quarrel would be with the portrait | Seen (`walk_college_2`) | – |
| **Kingswear, the Square** (20, 40) | **The Royal Dart Hotel shows the Square a blank side**: nine plain windows, no door, no name on that face | Seen (`walk_kwsquare_1`, `_2`); that there was a door there, G | S |
| | The ferry queue is a rank: twelve people at one spacing, one pose, all in the road | Seen (same) | S |
| **Kingswear, Fore Street** (128, 118) | The upper street's retaining wall is **grey blocks as big as suitcases**, with a sheet of corrugated iron let into it, bare earth at its foot and a car's wheels at its top edge | Seen (`walk_kwfore_2`) | S |
| **The Yacht Club** (0, −2) | Right to anyone who has tied up there | Seen (`walk_kwclub_*`) | – |

**The first thing plainly after 1967:** I found none on foot. That is worth saying: twenty places, and no plastic, no satellite dish, no double yellow line. **Smooth** loses the slates' lines and some shadow, and keeps every shop, name, door and person: a resident would not know which they had.

**Real firms and people.** No shop carries a real firm's name. Section 7 has the one exception to decide.

**The people.** They stand, wait, fish, gossip and look at the river, and nobody shops: I did not see one person at a stall or going in at a door on the walk, and a queue is the only thing they do together.

### The six additions of the street

| Addition | Verdict |
| --- | --- |
| Punch and Judy (−347, 483) | **Earns its place, best of the six**: a ring of children on the grass, right for the year and for the town, legible from the air (`walk_gardens_3`) |
| Kvass barrel (−281, 549) | Earns it: the occupation in one object, with a queue. Hurt by the bare earth it stands on (`walk_coronation_3`) |
| The railway's three-wheeled lorry (27.5, 101.5) | Earns it: a resident of that age will point at it (`walk_kwyard_1`) |
| Road gang (−358.5, 514.5) | Earns it: hut, brazier, red lamps, nobody working (`walk_roadgang_1`). It is on open gravel; on a street it would be funnier |
| Chess (−287, 476) | Keeps its place: small, human, right (`walk_roadgang_2`) |
| The Premier's bust (−277, 487) | Weakest: from the path the newspaper kiosk stands before it (`walk_gardens_2`), and it is one more red thing where there are several |

## 4. One game or eight files

The story is told here from the lines and sheets the game shows, read in order as text; the title and the cabinet were looked at (`e_*`, `s5_01`).

**One story, well told, in six files; and then a shelf.** Until File 6 there is a next thing and a reason for it. After it there is a line and a cabinet.

**The story, from the screen and the radio only:**

1. Dartmouth, June 1967, occupied. You are a gull; Mother is a voice in a wireless; Borovsky is a homesick private with a mug.
2. You steal a dispatch off his table. A submarine, S-197, is coming.
3. You break up the Marshal's inspection and take the order: there is a list of Section G's helpers, and it came from Finance.
4. At low tide you take the list out of the lobster pot. Mr Tozer, whose pot it was, is arrested. The list is in Mother's handwriting: Section G's own register of assets.
5. You go inside S-197 for her cipher wheel. The Marshal asks Borovsky whether he is happy, is told the truth, and gives him leave.
6. The wheel is exchanged for Tozer at mid-river, from a dachshund. The film on her collar is our own Committee's minutes: Section G is to be wound up.
7. On the last night you carry Borovsky's warrant to him, raise the chain, and S-197 stops, gently.
8. Section G is dissolved at ten, by minute. "He said good evening. She sat down."
9. Next morning, after the end, a cruiser: you foul her samovar, for tea's sake.
10. And in a drawer at the castle there was a File No. 1, on gulls, which you were never told to look for.

That is a real plot with a turn in the middle (4) and an ending that is quiet and earned. **There is no contradiction I could find** between the files' dates, places and people. The weak hinge is 6 to 7: what the film *is* comes in a debrief, and a player who skips sheets reaches File 6 not knowing why Section G ends.

**Beginning.** Good: a title, one button, a nest.

**Middle.** Files 2 and 3 are thin beside 5 and 6: File 2 is over in 67 s, cannot be lost and has no second sitting; File 4 holds the story's kindest scene and is flown in 154. File 5 at 288 s and File 6 at 668 s are where a player settles in. The campaign is a crescendo, and its first half is an appetiser.

**End.** File 6 ends as a story should. The cabinet then says "The gull was not consulted, and is still here", offers a postscript, and puts **File 1 back as the dark button** when that is done (`e_title_after_all`). Nothing gathers the whole: no last sheet, no credits over the town, no word of how many files are left to find or that there *is* one to find. A finished player should be told so in one sheet.

**What is where, on a clean save.** File 1 is open and dark, 2 to 6 stand under it in grey with their names, and the line that explains the grey ("Finish the previous operation to open the next file.") is there on a tall screen and dropped on a short one (`a02_title`, `v_laptop_02_title`). Free flight, the survey (0 of 23), the medal case (0 of 30) and Form 7G are open from the first minute. File 7 is listed only after File 6; File 8 only when it has been found at the castle, in free flight, and until then nothing anywhere says there is such a thing (read: `App.tsx`). The second sittings of 1, 3 and 5 stand beside their files once done (`s5_01_title_before`, `e_title_after_all`: with everything closed the cabinet is a neat page of A's and says nothing of what it added up to).

**Whom a player could name afterwards.** Mother and Borovsky, certainly. Tozer and Coco, probably. Krull, the Marshal, Mr Widger and Mrs Pascoe if reminded. Voronova, Golubev, Osipov, Sorokin, Baklanov and Pichugin, no: they have one file each and a plate. Two people anyone would remember is more than most games have.

**How long it is** (reckoned, not measured on people). The stranger's first sittings add to 27 minutes and the second to 10. A person new to it flies at two to three times that, loses a file or two, and reads: about 3,900 words on the radio and, I reckon, four minutes of sheets a file. So **the campaign is about two hours, the second sittings half an hour, the survey's 23 stations twenty minutes to an hour, and the thirty medals another hour or two for whoever wants them: three to five hours in all.** For a free game about a gull that is generous.

**"Extended, multi-level": nearly.** Eight files, seven places, three second sittings, a survey: it is extended. What keeps me from "true" is that four of the eight are over in under two and a half minutes, and that the town's two best new things, **the Pannier Market and the running trains, are in no file at all**. The next level would be one of them: market day under the Kommandatura's prices, on foot and in the air, in by the arches and out by the 11.15 with the doors closing. The trains' doors, the ride and being carried off are all built. L. And before a ninth file, give File 2 the second sitting it lacks: M.

## 5. An evening in figures

Twenty starts each; median seconds, with the tenth review's beside it.

| File | Stranger, tenth | **Stranger, now** | Pilot, tenth | **Pilot, now** |
| --- | --- | --- | --- | --- |
| 1 | 20/20, 98 | **20/20, 98** (97 to 101) | 126 | **20/20, 126** |
| 2 | 20/20, 67 | **20/20, 67** | 80 | **20/20, 80** (77 to 146) |
| 3 | 20/20, 56 | **20/20, 119** (116 to 139) | 73 | **20/20, 95** |
| 4 | 20/20, 154 | **20/20, 154** | 18/20, 139 | **18/20, 139** |
| 5 | 20/20, 288 | **20/20, 288** | 543 | **20/20, 543** |
| 6 | 18/20, 668 | **19/20, 668** | 636 | **20/20, 636** |
| 7 | 20/20, 136 | **20/20, 132** | 107 | **20/20, 107** |
| 8 | 20/20, 89 | **20/20, 89** | 93 | **20/20, 93** |
| 1, second sitting | 18/20, 171 | **19/20, 170** | 18/20, 248 | **20/20, 248** |
| 3, second sitting | 19/20, 93 | **19/20, 93** | 155 | **20/20, 155** |
| 5, second sitting | 477 | **20/20, 358** | 549 | **20/20, 376** |

**Where the others stop:**

- *File 1, second sitting, 111866:* 58 s under "The table is being watched. Wait for both backs, or give them a noise to go to.", then the courier is back, at 251 s. The prompt offers a noise and does not say whose: Mother's one line about Mrs Pascoe and her pasty was minutes before.
- *File 3, second sitting, 32676:* in the water at 93 s under "Gulls float. Hold {flap} to take off from the water.", the tin not yet taken; the file is lost at 115 s.
- *File 6, 8919:* 158 s under one line about the harbour light, then the pot, then the water. The tenth review found the same start; it is explained and not mended.
- *File 4's pilot, 48514 and 127704:* seen by everybody at the foot of the ramp at 81 s with the wheel in its beak, as before.

**Are the three changes felt?** *File 3:* yes. It has a wait in the middle ("Wait here, under the wall. Home to the nest when his glass is off the way.", 20 s) and is a file now and not a snatch. *File 5's second sitting:* yes. A hundred and nineteen seconds of river are gone. It still holds its longest line, "She wants another lunch…", for 56 s. *File 1's second sitting:* in the figures (the pilots no longer lose, one stranger where two did); a player would feel nothing, which is right for a trap taken out.

"Felt" is judged from the scripted flights and the prompts they were shown, second by second. I did not watch these three played through on the screen: the pieces that would have shown it never got the machine's one browser.

## 6. The tenth review's findings, retaken

Seen in play on Balanced unless marked. "Read" and "measured" say I did not see it.

| # | Then | Verdict | Now |
| --- | --- | --- | --- |
| B-1 | The Dorothy May's bow | **Done** | A whole stem, planked and lettered (`m01_dorothy_bow_file1`) |
| B-2 | The street's people | **Better**, much | Ties, lapels and pockets lie on the chest; faces have a nose, a brow and a mouth; hair fits (`c14_ferry_queue`, `m07_street_dog`). Hands still end in mittens and everyone on a pavement stands alike |
| B-3 | The named cast | **Not seen close** | I had no scope picture of them this time |
| B-4 | What the gull carries | **Not seen** | In my File 1 the alert's badge lay over the beak and what was in it (`a06_m1_070s`) |
| B-5 | File 3 over in 56 s | **Done** | 119 s, with a wait in the middle (measured, 20 of 20) |
| B-6 | Cars in the air as File 5 opens | **Done** | No car hangs over the slip as the file opens (`m04b_file5_after_file3`) |
| B-7 | Parts clear of the body | **Better** | The Rover's rear lamps are on her body now (`r_kw_church_hill_foot`); the launch's red band lies on her side (`u_moored_garrison_launch`) |
| B-8 | The street's dog | **Done**, as far as seen | A terrier with a shape; it was half faded before the lens (`m07_street_dog`) |
| B-9 | File 5's second sitting | **Done** | 358 s for 477 (measured) |
| B-10 | Puddles of paving in the grass | **Better** | Gone on Crowther's Hill and Church Hill (`r_crowthers_hill_side`, `r_kw_church_hill_air`); behind Clarence Street's right-hand row it is as it was (`r_clarence_street_air`) |
| B-11 | Fore Street's wall in steps | **Done** | One sloped coping (`k18_fore_street_to_steam_packet`) |
| B-12 | The bare hill behind the Yacht Club | **Done** | Beds, paths and hedges (`k20_priory_whole`) |
| B-13 | Shards at the foot of Fore Street | **Better** | The paving is whole; the kerb still breaks, with a black hole behind the crossing's post (`k17_fore_street_up`): C-20 |
| B-14 | Moored boats bare on deck | **Done** | Cockpits, hatches, thwarts, cleats (`u_moored_*`): the best small things on the river |
| B-15 | File 7's two boxes | **Done** | A clinker whaler with thwarts and oars, a lighter with crates, bottles and a sheeted hold (`m05_whaler_file7`, `m06_lighter_file7`): the best before and after of the round |
| B-16 | File 5's staff car | **Done** | A saloon of the time, with a grille, a pennant and glass (`m04d_staff_car_other_side`) |
| B-17 | Market goods and baskets | **Done** | Cabbages, scales and a real basket (`m08_basket`) |
| B-18 | QUIZ FRIDAY | **Done** | EUCHRE FRIDAY (read) |
| B-19 | File 6's long prompts | **Better** | 19 of 20 for 18; the longest line stands 158 s on one start and 63 at the middle (measured) |
| B-20 | A carriage's inside | **Better**, from the platform | Seats and racks show through the windows (`walk_kwyard_2`); I was not inside |
| B-21 | Kiosk, pillar box, bench, bin | **Better** | The kiosk in the Square has its bars and reads as one (`walk_kwsquare_2`); not seen close |
| B-22 | Land Rover, milk float | **Done** | Both to the cars' standard, the float with her crates (`b22_land_rover`, `b22_milk_float`). Scooter and combination not seen |
| B-23 | File 1b's stuck prompt | **Done** | The start that hung (127704) finishes; one other is lost in another way (C-19) (measured) |
| B-24 | The credit cut on the title | **Done** for the tenth's case | Whole after five files (`s5_01_title_before`); with every file closed its last line is cut again at 960×540 (`e_title_after_all`). Small |
| B-25 | The staff car "aboard" | **Done** | Mother now says the car is "on the slip", and there it is (`m04b_file5_after_file3`) |


**Tally:** sixteen done, seven better, none the same or worse, two not seen (B-3, B-4).

## 7. Every player's line added since the tenth review

255 texts changed or added since `0de7a14`, all read.

| Looked for | Found |
| --- | --- |
| Over 140 characters | No radio line. Three long texts are a briefing's and sheets', where it is right |
| Key letters | None shown. `[E]` and `[F]` still stand in strings of `src/gull/game/mission.ts` and are turned into actions before anybody sees them |
| American spelling | None |
| Exclamation marks from Section G | None. The garrison's are the garrison's |
| Jokes at Russians as people | None. The new notices laugh at offices, on both sides |
| Real names and brands | **Two record bills** name THE ROLLING STONES and "THE COMRADE BEATLES", and the kiosk's papers have real titles. The lead has this as D272, passed by the owner's own request. I agree with invented bands: this is now a public gift, and rule 3 has no exception for records |
| Lines that explain their joke | None that I would cut. The Hall's notices are the best new writing in the game |

## 8. How it runs

- **The budget holds.** On this very commit the `budget` suite passed on CI: Smooth, town roofs 3.55 M triangles of 3.65, lower ferry 4.12 of 4.15, File 1 4.07 of 4.20, File 6 3.92 of 4.05; Balanced 8.62 of 8.80, 8.60 of 8.75, 11.51 of 11.65, 13.60 of 13.90.
- **It holds by a thread.** The lower ferry on Smooth has 0.7 per cent left. `tools/budget.cjs`, which visits 22 views in one page and so meets other traffic and people, read 4.21 M and 4.25 M there on Smooth, and 12.06 M for File 1 on Balanced: over the caps. The next thing added to the lower ferry breaks the build.
- **Loading** (`tools/measure-load.cjs`, three runs, median, this machine): title at **16.5 s** (data 2.4, sky 2.6, town raised 14.3, collision 14.5, everything placed 15.8, shaders 15.8, drawn 16.5), the first true picture at 23.2. Agent `loadtime` had 18.6 to 18.9 s after its work and 25.3 to 27.2 before; the machines' loads were not the same, so I claim only that it has not got worse. Geometry is 336 MB, up from its 316; programs 53.
- **What it left:** the houses are 38 per cent of raising the town, roads' ground 10, woods 9. Its exact short cut in the green mask (about 1.1 s) was proposed and not made.
- The frame clock on real graphics: cannot be judged here.

## 9. The findings, ranked

By how much each matters to a townsperson reaching the game, finishing it and enjoying it.

| # | Finding | Where | How known | Size | What I would do |
| --- | --- | --- | --- | --- | --- |
| **C-1** | **On a telephone or tablet "Try anyway" leads to a game no finger can fly**: "Hold Space to take off", no button, no pause | `Landing.tsx`, `game.ts`; `v_phone_06_click_to_fly`, `v_tablet_*` | Seen, measured | M (S for the words) | Look and three large buttons on the glass, for File 1 and free flight, on its side (2.3). Until then say so on the page |
| **C-2** | **Every picture anyone sees before the game is of the town of 9 December**: the share picture, the landing page's three, the press page's eight; two still show a withdrawn title | `public/og.jpg`, `public/shots/` | Seen, read (`git log`) | S | Take them again on Balanced; the share picture first: the Cove, the sentry, the gull |
| **C-3** | **The film is on no page**, and a telephone's visitor is offered nothing to watch | `Landing.tsx`, `public/press/` (O-77) | Read | S | The upright film at the top of the landing page, still until pressed |
| **C-4** | **The weakest machine gets the heaviest picture and no advice**: every device with any graphics starts on Balanced, and nothing offers Smooth when it runs badly | `src/render/graphics.ts:65` | Read | S to M | Smooth by default for touch; and after ten slow seconds in play, one plate: "Running badly? Smooth picture" |
| **C-5** | **The Royal Castle Hotel, the town's best-known front, has a shop window and no door** | (−372, 390); `walk_quay_2` | Seen, read (list 1218065) | S | Doorway, two columns, sashes left and right, in `landmark-fine` |
| **C-6** | The landing page never says what a neighbour would come for, and says six files and 4 MB where there are more of both (6.4 MB) | `Landing.tsx:83`, `index.html`, `public/press/index.html` | Seen, measured | S | One sentence with the Cove, the Boat Float, the Lower Ferry and Kingswear station in it; true figures |
| **C-7** | **The trackpad's player is not taught to steer.** One line on the start card; the lesson says "Steer with Trackpad"; "tap to act" is wrong: a tap is a drop | `App.tsx:448`, `coach.ts:254`; `v_laptop_04_ready`, `tp_02` | Read, seen | S | "Point where you want to go: the further from the middle, the faster it turns"; "tap drops, two fingers look closer" |
| **C-8** | Nothing marks the end of the whole: no sheet that gathers it, no word that a file is still to be found | The title after File 6 (section 4) | Seen, read | S to M | One last carbon: what you did, whom it moved, what is left in the drawer |
| **C-9** | Half an acre of bare brown earth beside the Embankment | (−290, 560); `walk_coronation_3`, `c04_embankment_people` | Seen | S | Rolled gravel, wheel marks, a dozen parked cars, as our own note has it (parked cars are a bake) |
| **C-10** | The Butterwalk has boards where its shops were | (−385, 415); `walk_butterwalk_1` | Seen, read (list 1197516) | S | The shops' own fronts behind the piers |
| **C-11** | The ground before St Saviour's is crumpled slabs | (−390, 338); `walk_anzac_1` | Seen | M | One paved apron with its steps; the wall and railing if a source is found |
| **C-12** | File 2 is 67 s, cannot be lost and has no second sitting | File 2 | Measured, 20 of 20 | M | A second sitting before any ninth file |
| **C-13** | The Pannier Market is bare brown board outside, with kerbs lying loose in the road at its corner | (−480, 385); `walk_market_2` | Seen, read | S | The rubble pattern the churches have |
| **C-14** | Paving slabs on a slope steeper than a roof, at the castle | (515, −664); `walk_castle_2` | Seen | S to M | Find which rule paves it; turf or a stone wall |
| **C-15** | A narrow window on a desk is told it is a telephone, and is not let in when it is made wider; a tablet with a keyboard only is not told its keyboard would do | `device.ts`, `main.tsx`; `v_narrow_01_landing` | Seen, read | S | Ask again on a resize; one sentence |
| **C-16** | About a gigabyte of JavaScript heap a minute into File 1 on Smooth; what a telephone allows is not known here | All | Measured on this machine | M | Look at it as the load was looked at, before promising phones anything |
| **C-17** | Kingswear's upper Fore Street: a wall of suitcase-sized blocks, a gap of corrugated iron, an earth strip | (128, 118); `walk_kwfore_2` | Seen | S | The lower wall's stone, a coping, a pavement to its foot |
| **C-18** | The Royal Dart shows the Square a blank side; the queue before it stands in rank | (15, 36); `walk_kwsquare_1` | Seen | S | A door and the name; vary the queue's spacing and stance |
| **C-19** | File 1's second sitting can still be lost under one prompt that says "give them a noise" and not how | File 1b, 111866, 58 s | Measured, 1 of 20 | S | Name it: Mrs Pascoe shouts over a pasty (Mother has said so once, minutes before) |
| **C-20** | A black hole in the kerb at the foot of Kingswear's Fore Street (B-13's remainder) | (52, 62); `k17_fore_street_up` | Seen | S | Close the kerb round the corner |
| **C-21** | Two POST OFFICES 60 m apart, neither where it was | (−390, 408), (−372, 400); `walk_quay_2` | Seen | S | One at most in the town |
| **C-22** | The lower ferry on Smooth is 0.7 per cent under its cap | `tests/e2e/budget.e2e.cjs` | Measured (CI) | S | Win some back before the next thing is put there |

### Five to do first

1. **C-2**, the pictures: an hour or two, and everybody who is sent the link gets it.
2. **C-3 and C-6**, the film and one true sentence on the landing page.
3. **C-1**, first as words, then as three buttons.
4. **C-5**, the hotel's door. It is the first thing the town will look for.
5. **C-4**, Smooth where it is needed.

### The three best things

1. **The town.** Twenty places on foot and I knew where I was in every one.
2. **The paper.** The carbons, the minutes in the margin and the notices: one voice, deadpan, kind to everybody in it.
3. **Borovsky.** A private with a mug who lets a gull go, is asked if he is happy, and gets home. The whole story hangs on him and it holds.
