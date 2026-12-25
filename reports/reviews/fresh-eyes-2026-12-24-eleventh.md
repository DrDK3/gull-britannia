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

TRACKPAD_SECTION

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

