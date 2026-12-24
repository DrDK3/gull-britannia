# The tenth fresh-eyes review: every model a player comes close to, Kingswear, twelve ways, and the eight files (23 and 24 December 2026, agent critic10)

Branch `agent/critic10`, from `lead/roads3` (0de7a14), built once into this worktree and served at the root on port 4349. No game code was changed. Pictures are in `docs/screenshots/review-10/` (960×540; the contact sheets, `s_*`, 1440×810; JPEG at quality 85; SwiftShader), all on **Balanced**.

The measure for a model is the one the brief gives: the new helicopters (13,554 triangles for the Mi-4), the naval vessels (35,501 for the submarine chaser) and Comrade Coco (7,596). Not the number: what the number bought. A round thing is round, a marking is on the skin, a thing with a face has one, and nothing is a box that was not a box.

## How the numbers and pictures were got

- **Seen, sheet**: the studio (`studio.html`), three views of each model under the game's own light, with its triangles counted from the drawn mesh. I added the classes the studio lacked.
- **Seen, play**: the built game, a camera posed at a gull's or a person's distance, or a file played by the literal stranger.
- **Measured, loose parts**: `tools/review10/loose.ts` cuts each model into its joined pieces and lists any piece whose nearest point is more than 5 cm from every other. It does not know what a thing hangs by, so each hit I report as a fault I say whether I also saw.
- **Game logic**: the ninth review's probe on the real, baked town and the review's twenty starts (`REVIEW_SEEDS`). *The stranger* does what the prompt says and nothing else, with every hazard laid. *The pilot* is each file's own. Neither is a person.
- **Read**, **inferred**: marked.
- **What I cannot judge:** the frame clock on a real graphics card, the sound, a controller, a trackpad, a calibrated screen. **Not judged by instruction:** the jets, which agent `jets2` has in hand.

@@FIRST@@

## 2. The fidelity audit

**In a line: the machines are at the standard, the people are not, and the small things in the middle of the screen are the worst.** The eye goes from an Mi-4 with two men behind glass to a soldier whose tie is a card hung in front of his chest.

### Class by class

| Class | Sheets | Triangles | Verdict | What is wrong |
| --- | --- | --- | --- | --- |
| Helicopters | `s_00` | 13,554 (Mi-4) | **At** | One 18-triangle piece at the Mi-4's port side and two on the Ka-15 stand clear of the skin (measured; not seen) |
| Naval vessels, S-197, cruiser | `s_33`, `c01`, `c03` | 35,501 to 89,383 | **At** | Nothing I would put a man on |
| Ferries, paddler, river boats | `s_30`, `s_31` | 9,546 to 38,765 | **At** | Kingswear Castle (7,270) near; her and the coaster's lifebuoys hang off the rail (measured) |
| Coco, carried and curled | `s_19` | 7,596; 3,592 | **At** | |
| Scrumpy | `s_10` | 6,822 | **At** | |
| Flock, Baklanov | `s_11` | (50,240 for the sheet's whole flock) | Near | Plain backs |
| **Named cast (32 looks)** | `s_01` to `s_03`, `s_38` | 1,780 to 2,980 | **Short** | Block noses, disc eyes; puffed shoulders that stand off the trunk; a band of bare skin between sleeve and cuff; zigzag hems and hair; rifle slings as straight bars off the chest; medals as tiles |
| **Street people, near to** | `s_04` to `s_07`, `m07`, `c14` | 2,723 to 3,179 (about 509 to 705 at middle distance, 108 far) | **Short** | The shirt front and tie are a card proud of the chest (`src/render/people.ts:186`); breast pockets the same; the garrison's side cap is a box with hair through it; hair is a hemisphere that cuts the ears; ball shoulders; a pushed-back cap hangs behind the head |
| Lookouts, patrols, battery crews | `s_38`, `c12` | as the street's | Short | The same bodies |
| **Things in the beak** | `s_08`, `s_09` | 12 to 522 | **Short** but the mackerel, pasty, sugar and bun | A fish head is a cone (12), a tin 24, a sandwich 36, a film 40, a chip 44, a dossier 48 |
| **The street's dog** | `s_36`, `m07` | 144 | **Short** | Boxes on box legs |
| Hand things (basket, case, cup, instruments) | `s_36`, `m09` | 12 to 168 | **Short** | The basket is one box, sunk in the skirt; the bayan is a black brick |
| **Dorothy May, Lady and Wendy** | `s_14`, `s_37`, `m01`, `m03` | 6,391 to 7,111 | **Short: a hole** | The stem is not drawn: from ahead there is a slot 0.4 m wide and one looks into the hull. The rest of her is at the standard |
| File 1's props | `s_12` | 116 to 1,444 | Near | Table plain, chair 116 |
| File 2's | `s_13` | 312 to 8,116 | Near | Samovar lumpy (532); the lectern's emblem stands off it (measured) |
| File 4: the inside of S-197 | `s_15` | – | Near | |
| **File 5's staff car** | `s_16`, `m04d` | 608 | **Short** | A black wedge with one window a side; every street car has 4,000 to 6,400 |
| File 6's | `s_17` | 1,268 to 9,682 | Near | The launch's lifebelt is sunk in her side, through the name |
| **File 7's** | `s_18`, `m05`, `m06` | lighter 428, whaler 676, stage 172 | **Short** | The lighter is two boxes; her cargo is one green block with lines on it; two of the whaler's thwarts touch nothing |
| File 8's: the casemate | `s_12`, `q8_*` | – | Near | |
| Cars | `s_20`, `s_21` | 3,980 to 6,396 | Near | Rear lamps clear of the body on five (measured; seen on the white Rover, `r_kw_church_hill_foot`) |
| Land Rover, milk float, scooter, combination | `s_22`, `s_24` | 1,560; 1,548; 632; 964 | **Short** | Boxes; the combination is nine loose pieces |
| Garrison lorries | `s_22`, `s_23` | 2,776 to 4,686 | Near | Rear lamps, badge and mirrors hang in the air (measured and seen, `s_23`) |
| Tank, bicycle, pram | `s_24` | 5,928; 3,366; 3,286 | Near to at | |
| Trains | `s_25`, `s_26`, `c10` | 1,108 to 2,328 | **Short inside**, near outside | Seats are plain slabs; no racks, lamps or window trim; the engine's windows are black rectangles |
| Moored types (21) | `s_27` to `s_29`, `u_*` | 1,071 to 2,380 | Near far off, **short on deck** | Bare decks, no cockpits, boxes for hatches; the dinghies' rubbing strakes are straight bars beside a curved hull; the garrison launch's red band runs on past her bow |
| Batteries | `s_34`, `c07` | 10,898; 17,714 | Near | The missiles are good; the earth walls are coarse rings, the cables and duckboards slabs |
| Watchtowers, barriers, bandstand | `s_35`, `c05`, `c06` | – | Near | The kiosk and tower read well |
| Street furniture | `s_35` | kiosk 726, pillar box 290, bench 108, bin 76, placard 24 | **Short** | Lettering is black blocks; the bench has no slats' ends; the placard a card |
| Market stalls | `m08` | – | **Short** | The goods are three coloured boxes on a board |

**Nothing was found inside out** in any subject the tool could take (closed pieces with a negative volume: none). The Floating Bridge, the gunboat, the cruiser and the Mi-6 were too big for it and were judged by eye.

### The worst twelve, by how often and how closely a player meets them

1. **The Dorothy May's missing stem.** She is the drop in Files 1, 2, 3, 5, 6 and 7, and the approach is often from ahead (`m01`, `m03`). The hull is whole: a ray meets it. The planking's picture is mapped to 0.2 m each side of the stem, the stem itself to a white spot elsewhere on the same sheet, and the triangles between run through the sheet's empty part, which `alphaTest` throws away (`src/gull/view/props.ts:349`, `:103`; read). S.
2. **The street's people**: 1,290 of them, met every minute. The tie first: it is one line. L for the whole.
3. **The named cast**: File 1's sentry and clerk are looked at through a scope. L.
4. **What is in the beak**: a metre from the camera for half of every file. S.
5. **The street's dog** beside the new Coco. S.
6. **Lamps, mirrors and strakes in the air** on cars, lorries, buses and dinghies. S.
7. **Boats on their moorings**, which a gull lands on. M.
8. **Market stalls and shopping baskets.** S.
9. **File 7's lighter and whaler**: the whole file is flown between them. M.
10. **File 5's staff car**, named in the radio's second line and parked beside the start. S.
11. **The inside of a carriage**, which exists to be walked into. M.
12. **Kiosk, pillar box, bench, bin.** S.

## 3. The owner's rows O-83 to O-87

| Row | Verdict | Seen |
| --- | --- | --- |
| O-83 Kingswear by the club | **Partly.** Plainly true: no slip on the left and the slip on the right of the club (`k01`), brick walls either side of it, the old white house on the sea wall, Kittery Court with its shutters and its wall (`k02`, `k06`), the Square (`k07`). Not yet: the hill behind them is one bare sheet of turf from the houses' backs to the road, with no garden, path or terrace on it (`k03`, `k04`, `k20`); a resident would ask whose field it is. | `k01` to `k07`, `k16`, `k20` |
| The rest of Kingswear | **Partly.** The hill roads with their stone walls are the best streets on that side (`k16`, `r_kw_church_hill_foot`). Fore Street's wall over the station is a flight of grey blocks, each a step lower than the last, where a coped wall runs down a hill (`k10`, `k18`, `k19`); at the foot of the street the pavement breaks into shards with a black wedge of earth between (`k17`); Lower Contour Road's villas stand on bare mounds with neither gate nor path (`r_kw_lower_contour_side`). | |
| O-84 the Steam Packet | **Plainly true** to the row it was asked for: one house of the terrace over the station, with board, sign, lamp and door, read from the street, the platform and the air (`k10`, `k18`). Which house is D210. | |
| O-85 helicopters | **Plainly true.** The star is in the skin (`s_00`, `h_*`). | |
| O-86 Russian ships | **Plainly true** (`s_33`, `c01` to `c03`). | |
| O-87 the dachshund | **Plainly true** for Coco (`s_19`). Her street cousin is still 144 triangles of boxes (B-6). | |

**Any other marking clear of a skin?** The street people's ties and pockets; the lectern's emblem; the lorries' badges; the garrison launch's band. The jets were not looked at.

## 4. Twelve ways, from 1.8 m and from 25 m up

Four town streets (Victoria Road, Clarence Street, South Ford Road, Dartmouth's Higher Street), three hill roads (Above Town, Crowther's Hill, Ridge Hill), two country ways (the wooded path above Warfleet, Swannaton Road), three in Kingswear (Lower Contour Road, Church Hill, Beacon Road). Pictures `r_<way>_foot`, `_air`, `_side`. (`r_higher_street_*` is Dittisham's street of that name, outside the play area; I took it by mistake and do not judge it.)

- **The roads themselves are good.** On eleven of the twelve I saw no turf on the tar, no strip in the air and no break. Crowther's Hill, Clarence Street and Kingswear's Church Hill could be photographs of a model town.
- **D212, too much wall? No.** Church Hill's stone walls look built, not propped (`k16`). Nothing looks like a town on stilts. The one wall that looks wrong is Fore Street's, for its steps, not its height.
- **What the audit's figures do not show** is what lies beside the road:
  - **Puddles of paving in the gardens**: pale, lobed patches of slab on the grass behind houses, joined to nothing (`r_crowthers_hill_side`, `_air`, `r_clarence_street_air`, `r_kw_church_hill_air`). Z-20 was one of these; there are many.
  - **Houses on mounds**: the turf runs up between two houses to the first floor's sill (`r_above_town_foot`, `_side`), and the shelves cut behind them show as great tilted slabs of grey from the air (`r_above_town_air`).
  - **Doors**: a street of closed white boxes with a door in one of four (`r_south_ford_road_foot`, `r_ridge_hill_foot`, `r_swannaton_road_foot`). Known (O-71, D217); seen again on five of the twelve.
  - Victoria Road's lower row has its eaves at the kerb (`r_victoria_road_foot`): the sunken houses, known.

## 5. The evening

Twenty starts each. The ninth review's median is in brackets.

| File | Stranger finishes | Stranger, s (median) | Pilot finishes | Pilot, median s | Longest one prompt (stranger) |
| --- | --- | --- | --- | --- | --- |
| 1 | 20/20 | 97 to 101 (98) [98] | 20/20 | 126 [126] | 32 s; no prompt at all 7 s [28] |
| 2 | 20/20 | 67 (67) [68] | 20/20 | 80 [82] | 10 s |
| 3 | 20/20 | 51 to 56 (**56**) [71] | 20/20 | 73 [93] | 14 s |
| 4 | 20/20 | 150 to 158 (154) [164] | 18/20 [18] | 139 [148] | 35 s |
| 5 | 20/20 | 278 to 295 (288) [288] | 20/20 | 543 [543] | 86 s; 72 s before mid-river [139] |
| 6 | **18/20** [20] | 650 to 676 (668) [675] | 20/20 [17] | 636 [652] | **58 to 209 s** [61 to 160] |
| 7 | 20/20 | 124 to 165 (136) [138] | 20/20 | 107 [112] | 24 s |
| 8 | 20/20 | 88 to 91 (89) [89] | 20/20 | 93 [93] | 16 s |
| 1, second | 18/20 [17] | 169 to 264 (171) [170] | 18/20 [20] | 248 [251] | 27 s; once 502 s |
| 3, second | 19/20 [17] | 87 to 99 (93) [97] | 20/20 | 155 [158] | 15 s |
| 5, second | 20/20 | 472 to 481 (477) | 20/20 | 549 | 64 s |

- **Where the others stop.** File 4's two pilots (48514, 127704) are caught at the foot of the ramp at 81 s, as before: the pilot's timing. File 6's strangers: 48514 hangs over the Dorothy May for its last 209 s under "Over the Dorothy May's pot, {interact}: leave the ring." and never leaves it; 8919 loses the key to the light at 576 s, and the file with it. File 1's second sitting: 111866 is caught carrying the dispatch; 127704 has the dispatch knocked out of its beak and stands under "They have seen you. {flap} off, and away over the roofs to the marker." for 502 s; the pilots' two end at 264 and 273 s with everything handed over and no sheet, which I did not follow up. File 3's second: 32676 never has the tin and is compromised at 187 s.
- **File 3 is now under a minute.** The tin is in the beak at 10 s and home at 32 s. The shorter tail (D192's round) took 15 s off a file that had none to spare. The second sitting is the file the first ought to be.
- **File 6 still opens on a wait**: on 13 of 20 starts the longest stand is 58 to 143 s in the first two and a half minutes, all of it under one prompt about the gale.

### File 5's second sitting, seen for the first time

@@G5@@

## 6. The ninth review's findings, retaken

@@Z@@

## 7. The words

`tools/review10/lines.py` lists every string added since 98114b9: 273, of which I read all.

- No radio line is over 140 characters (the long strings are briefings and debriefs). No key letters. No American spelling. Every exclamation mark is the garrison's. No joke is at Russians as people. No real name or brand that I know beyond those the owner has allowed.
- **"QUIZ FRIDAY"** on the Ship Inn's blackboard at Kingswear (`src/render/landmarks67/inns.ts:96`): a pub quiz is a thing of the 1970s, as far as I know; not looked up. "EUCHRE FRIDAY" would be Devon's (B-17).
- The best new line: "Walk it, dear. Nobody flies a tin."

## 8. How it runs

Draw calls and triangles are from CI's `budget` suite on this very code (965dce4, which differs from 0de7a14 by the brief alone), not run again here. In brackets, 16 December.

| View | Performance: calls | Performance: M triangles | Balanced: calls | Balanced: M triangles |
| --- | --- | --- | --- | --- |
| Town, oblique | 398 of 435 (406) | 3.54 of 3.65 (3.57) | 899 of 1,000 (927) | 8.56 of 8.80 (8.54) |
| Lower Ferry | 663 of 730 (665) | **4.11 of 4.15** (4.12) | 1,283 of 1,370 (1,295) | 8.53 of 8.75 (8.45) |
| File 1 opens | 562 of 595 (573) | 4.03 of 4.20 (4.05) | 1,550 of 1,750 (1,584) | 11.33 of 11.65 (11.30) |
| File 6 opens | 467 of 520 (481) | 3.94 of 4.05 (3.97) | 1,812 of 1,990 (1,843) | 13.75 of 13.90 (13.69) |

Every view is under its cap, and calls have fallen while the vessels and helicopters gained. **The room left is small: 40,000 triangles at the Lower Ferry on Performance, 150,000 at File 6 on Balanced.** The people's cure (B-2) must be paid for in the near shapes alone, which are few at a time. @@LOAD@@

**CI is red on this code**: `tests/gull/carsAndPeople.test.ts` fails at 965dce4, "road:18:landrover on walker 126 at (−350.3, 260.7), t 48 s, 0.19 m for 10" (B-19). Read from the run's log; the lead may know.

@@RANK@@
