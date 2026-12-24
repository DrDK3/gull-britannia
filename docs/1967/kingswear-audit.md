# Kingswear and its station: the game against June 1967, thing by thing

Agent kingswear2, 10 December 2026. Written before anything in the town was changed (the game as on `origin/main`
4ea524e). Each item: what the sources say, what the game draws, a verdict (**right**, **wrong**, **missing**, **should
not be there**, **unknown**). Marks as in `docs/1967/kingswear.md`: **(V)** verified in a source read here, **(E)**
estimated from a source (a map read for a position, a size judged), **(A)** assumed. Positions are the game's frame:
metres east (e) and north (n) of the Royal Dart Yacht Club; heights m ODN. Building numbers are today's data's
(`public/geo/features.json`, index in `buildings`).

## The sources, and which could be reached

| Source | Address | Reached? | What it settles |
| --- | --- | --- | --- |
| OS six-inch National Grid sheet, about 1960 | NLS tile layer `os/britain10knatgrid` (mapseries-tilesets.s3.amazonaws.com) | Yes, resampled by `tools/kingswear/sheet.py`, registered to today's footprints within 2 m (shift +1, +1) | Which buildings stood about 1960; the yard's fan of sidings, the turntable, the station's outline |
| OS 25-inch County Series, about 1904 | NLS tile layer `25_inch/devon2nd` | Yes (shift −1, −2) | Buildings, names (chapel, school, Kittery Court, the Beacon, boathouses, lighthouses), S.B., the jetty, the cranes |
| Historic England list entry 1308783 (the station) | historicengland.org.uk/listing/the-list/list-entry/1308783 | Refused (403); its text read in full at britishlistedbuildings.co.uk/101308783-kingswear-station-kingswear | The booking office, shed and canopy (V) |
| Historic England list entry 1146644 (the Royal Dart Hotel) | britishlistedbuildings.co.uk/101146644-royal-dart-hotel-kingswear | Yes (the mirror) | The hotel's form, its carriageway, covered way and clock tower (V) |
| Kittery Court (1308826), Ashleigh Flat, Fore Street (1146653) | historicengland.org.uk (search extracts only) | Extracts | Kittery Court on Priory Street; Ashleigh Flat "formerly with shop premises" (E) |
| Wikipedia, *Kingswear railway station* | en.wikipedia.org/wiki/Kingswear_railway_station | Yes, read in full | Dates: wharf closed 4 May 1964, goods 14 June 1965, box closed 20 October 1968, shuttle from Paignton from 18 April 1966, Sunday trains withdrawn 24 September 1967, second platform road reinstated 1976 (V) |
| Wikipedia, *Torbay Express* | en.wikipedia.org/wiki/Torbay_Express (search extract) | Extract | The name dropped from the daily train in 1967 and moved to a Saturdays-only train (E) |
| RMweb, "Kingswear signalling" (topic 116328) | rmweb.co.uk | Not reachable from here (host not allowed); search extract only | The 1961 diagram: a starter part-way along platform 2 with a route indicator (main, sidings) and a disc to the turntable and carriage sidings (E) |
| railcar.co.uk, Paignton–Kingswear | railcar.co.uk/operations/western-region/paignton-kingswear | Not reachable; search extract only | A Class 116 set on the branch about April 1967 (E) |
| Signalling Record Society diagram S918 (1961); GWR Journal No. 25; Clarke and Cooke's layout books; Potts's history | — | Not reached (print) | Every signal, point and siding of 1961; would settle the yard |
| Britain from Above, Geograph, disused-stations, the Dartmouth Steam Railway's pages, the Francis Frith collection | britainfromabove.org.uk, geograph.org.uk, disused-stations.org.uk, dartmouthrailriver.co.uk | Not reachable (hosts not allowed) | Period photographs: colours, the shed's sides, what stood in the forecourt |
| Kingswear neighbourhood plan | neighbourhoodplanning.swdevon.gov.uk (search extract) | Extract | A post office, the village hall and a primary school "in the heart of the village" today (not dated) |

Nothing from a map or photograph is in the repository: the maps were read for positions and forms only.

## 1. Every building in the box (e −60 to 420, n −220 to 420)

Method (E): every footprint of today's data in the box (171) was laid on both sheets in the game's frame. For each, the
share of its inside that the c. 1960 sheet hatches as a building (thin lines filtered out) and the share the 1904 sheet
inks were measured (`tools/kingswear2/score.py`), and every doubtful one was looked at by eye on 3 px/m crops of both
sheets. A footprint the c. 1960 sheet leaves blank (under 0.22 of it hatched) **and** the 1904 sheet leaves blank (under
0.3 inked) is taken to be later than about 1960. The c. 1960 sheet's revision date is not printed on the tiles: a
house built between its survey and June 1967 would be counted as later here. That is the main doubt in this count.

| | Count |
| --- | --- |
| Footprints of today's data in the box | 171 |
| Already taken out for 1967 (the yard, the wharf, Marina View Apartments, the marina's sheds) | 12 |
| Drawn now | 159 |
| Drawn and on a sheet (right as buildings; their forms are judged below) | 121 |
| **Drawn but on neither sheet: should not be there** (E) | **38** |
| **On the c. 1960 sheet with no footprint drawn: missing** | **1** (the end of the terrace on Fore Street where Marina View Apartments stands, about (200–216, 150–168)) |
| Small hatched huts on the sheets with no footprint | not counted (under 20 m², not resolvable at the sheet's 1.5 m a pixel) |

### Drawn but not there about 1960 (38; verdict: should not be there, E)

All are detached houses, bungalows, garages and one block of flats on the hill above the station and along Higher
Contour Road, Wood Lane and Beacon Road, where the c. 1960 sheet shows gardens and the 1904 sheet allotments and fields.
By number, centre (e, n), area m², and today's tag:

| No. | Centre | m² | | No. | Centre | m² | |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 3874 | (202, −122) | 262 | | 3866 | (230, 43) | 229 | "Wayford" |
| 3857 | (234, −88) | 180 | | 3542 | (167, 58) | 97 | |
| 3879 | (191, −87) | 166 | | 3562 | (118, 60) | 126 | |
| 3840 | (292, −81) | 30 | | 3877 | (190, 61) | 262 | |
| 3557 | (133, −71) | 123 | | 3868 | (222, 73) | 100 | detached |
| 3835 | (303, −63) | 36 | garage | 3815 | (385, 78) | 210 | house |
| 3858 | (239, −60) | 284 | | 3554 | (142, 86) | 45 | |
| 3810 | (399, −51) | 47 | | 3555 | (139, 98) | 23 | |
| 3869 | (220, −45) | 25 | garage | 3548 | (158, 98) | 25 | |
| 3832 | (318, −44) | 200 | house | 3856 | (239, 109) | 116 | |
| 3811 | (402, −36) | 139 | house | 3837 | (300, 111) | 111 | |
| 3576 | (74, −24) | 28 | | 3804 | (410, 112) | 16 | garage |
| 3828 | (336, −23) | 23 | | 3854 | (256, 125) | 127 | |
| 3836 | (305, −11) | 175 | | 3847 | (274, 128) | 98 | |
| 3844 | (288, −1) | 108 | | 3845 | (289, 134) | 129 | |
| 3872 | (207, 11) | 36 | | 3754 | (341, 135) | 79 | |
| 3833 | (319, 22) | 246 | | 3721 | (218, 140) | 140 | |
| 3551 | (147, 40) | 125 | | 3769 | (391, 171) | 125 | |
| | | | | 3755 | (343, 176) | 126 | |
| | | | | 3766 | (380, 290) | 211 | apartments (by Waterhead) |

Kept although doubtful, and why: 3591 (the station's booking office: the c. 1960 sheet draws the station as one long
outline with the shed); 3843 (285, −69) (an older house under part of it on the sheet); 3609 (−18, 30) (a hut of 11 m²
on the slip); 3585 (48, 78) and 3727 (248, 393) (inked in 1904).

### Missing (1)

- **The end of the Fore Street terrace above the yard**, under today's Marina View Apartments (footprint 3717, taken out
  by an earlier round): the c. 1960 sheet hatches it solid from (200, 150) to (216, 168) as the continuation of the
  terrace 3549 to its south-west; the 1904 sheet has houses there too. Today the game leaves a gap in the terrace. (E)

### Already out, checked

3708, 3714, 3715, 3718 (the marina's sheds on the yard), 3716, 3728, 3733, 3734, 3740 (on the sidings), 3580 (60, 108)
(a small building on the wharf beside the shed: inked in 1904, faint about 1960: **unknown**: it may be the railway's
goods shed, which Wikipedia puts "on the river side of the train shed"; whether it stood in 1967 is not found), 3713
(a hut of 12 m² at the yard's edge: hatched about 1960, **unknown**), 3717 (Marina View Apartments: right to go; the
terrace end it replaced is missing, above).

## 2. Building types, named and distinctive buildings

| Building | 1967 (source) | Game today | Verdict |
| --- | --- | --- | --- |
| The Royal Dart Hotel (3596, (12, 54)) | The railway's hotel (opened 1866 as the Yacht Club Hotel; sold 1979: Wikipedia, V); c. 1850, Italianate, stuccoed, three storeys and attic, rusticated ground floor, round-headed recesses, low hipped slate roof on bracketed eaves, a great segmental carriageway on the north to the quay, a two-storey north wing on iron columns forming a covered way to the platforms, an Italianate clock tower with a louvred bell stage, a splayed bay with a cast-iron balcony to the river (list entry 1146644, V) | Drawn as itself (`src/render/royalDart.ts`): cream render, slate, ROYAL DART HOTEL, the bay, the tower with its clock | **Right** in form; the covered way's columns over the carriageway not checked closely (A) |
| The station's booking office (3591) | Single storey, painted horizontal boarding on a rendered plinth, eight tall two-light casements, two doors with fanlights, hipped corrugated-asbestos roof, rendered stacks on the ridge, a flat-roofed timber canopy over the front with a moulded cornice and a zigzag fascia (1308783, V) | Drawn so, in light stone with brown trim, a BRITISH RAILWAYS KINGSWEAR STATION board on the canopy | **Right**; no chimney stacks (**missing**, V that it has them); colours A |
| St Thomas of Canterbury (3578) | 1847 nave on the old slate-rubble tower (1108544, V via the first round) | Drawn as itself | **Right** |
| The Ship Inn, Higher Street (3575) | An inn on Higher Street by the church (pub directories via search, E) | Board on its front | **Right** (footprint A) |
| The Steam Packet Inn, Fore Street (3570, a house of the row; it was drawn on 3589, the corner house at the foot of the street, until 23 December) | At 3 Fore Street, in the row facing the station (E: three map positions, `kingswear.md`) | Board, hanging sign and lamp on that house's front | **Wrong until 23 December** (the owner, O-84); now on the row |
| The Wesleyan Methodist chapel | 1904 sheet: "Methodist Chapel (Wesleyan)" lettered between 3735 (289, 198) and 3736 (298, 177) on Brixham Road (E) | A generic house front on both | **Wrong** (a chapel drawn as a house); which of the two is **unknown** |
| The school | 1904: "School" beside 3756 (346, 210), 443 m², flat-topped in today's data; c. 1960: "Sch" by 3759 (358, 240) (E) | A generic flat-topped block | **Wrong** type (a school drawn as a block of houses); which footprint E |
| The smithy | Pre-1928 sheet: about (200, 175) (first round, E) | Nothing there now (the yard's edge) | **Unknown** for 1967 |
| The village hall | Kingswear Hall, Fore Street, of about 1925 (E): the west end of the row 3570, by a venue list's map point, the outline's bend and the fall of the ground (`kingswear-hall.md`) | Four houses of the row until 24 December (O-92); the hall now | **Right** as a hall; which plot E, its look A |
| The post office and shops of the Square and Fore Street | A post office and a tobacconist about the ferry square after the war (a reminiscence on francisfrith.com, search extract, E); Ashleigh Flat, Fore Street, "formerly with shop premises" (1146653, extract, E) | Houses, by rule (no shops at Kingswear) | **Unknown** which houses; the rule stays |
| Kittery Court (3587, (44, −50)) | Detached house by the river on Priory Street, with its wall and gateway (1308826, extract, V); "Kittery Court" lettered here in 1904 (V) | A generic house | **Right** as a house |
| The Royal Dart Yacht Club (3607) | Clubhouse of 1881 (V) | Drawn as itself | **Right** |
| The boathouses | 1904: "Boat House" at about (75, −95) and (150, −135) on the shore (E) | Not drawn as such | **Missing** (small; low priority) |
| The coastguard cottages | Not found in the box on either sheet | — | **Unknown** |
| Gas or electricity buildings | None found in the box | — | — |
| The Beacon, Ravensworth, Riversea | 1904: houses so named at about (300, −95), (110, −120), (160, −120) (E) | Houses | **Right** as houses |
| The old lighthouses | 1904: "Lighthouse (Fixed, Red, White)" on the station jetty at about (−30, 145) and another above the shore at about (380, −105) (E) | Not drawn | **Unknown** for 1967 (backlog E-15) |
| The long terrace over the yard (3732, (273, 217)) | A terrace of about nine houses between the railway bank and Lower Contour Road on both sheets (E) | One block 1074 m², base 10.8 m, top 26 m: a 15 m sheer pale wall over the yard with rows of windows: what the review calls "a modern-looking block" | **Wrong** in form (the houses face the road above; their backs step down the bank) |
| The terraces 3549, 3570, 3722, 3773 | Terraces on both sheets (E) | Terraces under pitched slate (the first round) | **Right** |

## 3. The station, part by part

| Part | Source | Game today | Verdict |
| --- | --- | --- | --- |
| Booking office | Above (V) | Above | **Right**; stacks missing |
| Train shed: length | "about 100 feet" (Wikipedia, V) | 31 m | **Right** |
| Train shed: frame and roof | Timber trusses braced with iron rods, corrugated asbestos, glazed ridge, boarded sides; over the platform and the line to the north-west (1308783, V) | Trusses and rods; the roof slopes a smooth grey that catches the sky; the glazed ridge; boarded sides only in their top 2 to 3 m, so the sides read as tall open panes | **Wrong** in its look: from the platform and from the air it reads as a glazed modern shed. The roof should read as matt grey corrugated sheet and the sides as boarded walls (V that they are boarded; how far down, A) |
| Train shed: colours in 1967 | Not found (no photograph reachable); the Western Region's 1950s–60s station scheme was light stone with dark brown (A) | Boards a brick red | **Wrong** (A) |
| Island platform | 259 m after 1929 (V); one island (GWRJ via the first round, E) | The OSM ring, tarred, white coping | **Right** in plan; edging white (A) |
| Canopy | On iron lattice piers (1308783, V); valance not described | Lattice piers and a flat sheet, no valance | **Wrong** in detail: a Western Region canopy of the period had a timber valance (A) |
| Running-in boards | Not found | Two, KINGSWEAR, cream on chocolate | **Unknown** (A) |
| Lamps | Gas or electric in 1967 not found | Seven Western Region posts | **Unknown** |
| Signal box | 1894, new frame 1960, closed 20 October 1968 (V); at "S.B." on the 1904 sheet (V) | There, brick base, glazed upper floor, nameboards | **Right** in place (for 1904; 1967 A) |
| Signals | 1961 diagram not read; a platform 2 starter part-way along with a route indicator and a disc to the turntable and carriage sidings (RMweb via search, E) | Home bracket, two starters at the island's north end, four discs | **Unknown**; platform 2's starter may stand further south (E) |
| Water crane | Not found | One at the north end | **Unknown** (A) |
| Turntable | The larger table of 1928 (V); at (232, 244) on both sheets (E); still there in 1967 not found | A pit and bridge there | **Unknown** for 1967; plausible |
| Carriage sidings, yard | On the c. 1960 sheet as a fan of five or six roads (E); goods ended 14 June 1965 (V); which were lifted by June 1967 not found | Three sidings and the turntable road, laid, with stored wagons | **Unknown** (the number of roads is fewer than the sheet's; none drawn lifted) |
| Wharf | Closed to freight 4 May 1964 (V); a jetty off the yard at about (100–115, 140–175) and two cranes on it in 1904 (E) | A wharf siding and flush rails; no jetty, no cranes | **Missing** (the jetty) / **unknown** (the cranes in 1967) |
| Footbridge | 1895, from the foot of Fore Street to the shore (V); line on the 1904 sheet (E) | Drawn | **Right** |
| Line north | Single beyond the creek; the 1928 steel bridge at Waterhead (V) | Drawn | **Right** |
| Britannia Crossing and the Higher Ferry's level crossing | A halt (removed 1988, E) and a level crossing with gates (V that there is one) | Outside this box (about (31, 1314)); not checked here | **Unknown** |
| Fences, gates, the yard's road entrance | Not found | None | **Missing** (A that there were) |
| Forecourt | Buses met the trains (not found which) | Ground only | **Missing**: a bus stop of the period (A) |

## 4. The trains of 1967 (for agent "trains")

- **Steam had gone.** The Western Region ended steam at the close of 1965; in June 1967 nothing at Kingswear ran on
  steam (V for the region's end of steam via the brief; no steam working to Kingswear in 1967 is recorded in any source
  read). The game's own steam train (the vendored railway's, "the steam railway dates from 1973") is rightly off.
- **The shuttle.** From 18 April 1966 most trains ran as a shuttle from Paignton (Wikipedia, V); Sunday trains were
  withdrawn from 24 September 1967 (V), so in June 1967 they still ran on Sundays. Diesel multiple units: a Class 116
  (three-car suburban set) on the branch about April 1967 (railcar.co.uk via search, E); Class 118 sets and single cars
  are likely too (A). Livery in June 1967: green with small yellow warning panels (the change to all-over blue came at
  works visits from 1967, so most units were still green that summer: A).
- **Through trains.** Summer Saturday trains from Paddington still ran to Kingswear in the mid 1960s (a 10.50 Paddington
  to Kingswear in September 1965: railforums via search, E); the *Torbay Express* name moved to a Saturdays-only train in
  1967 (E). Diesel-hydraulic locomotives (Warship, Western, Hymek classes) are the likely engines (A: railforums
  inference only).
- **How a train worked the terminus.** A unit came in to platform 1 under the shed, stood, and left from the same
  platform (no running round). A locomotive-hauled train came in, its engine was released by the crossover near the
  buffers to the release road, ran round, and either coupled to the other end or went to the turntable (A: the plan
  allows it; the 1961 diagram would settle it). The signalman in the box worked the points and signals and took the
  single-line token for the line to Churston (A).

## 5. The ground and the water

| Thing | 1967 | Game | Verdict |
| --- | --- | --- | --- |
| The Square and the Lower Ferry slip | The slip at the foot of the Square (V) | Drawn | **Right** |
| The station pontoon and its bridge | "Pontoon Landing Stage (G.W.R.)" on the pre-1928 sheet (E) | Drawn by `river1967.ts` | **Right** |
| Waterhead Creek | No marina (Darthaven is of the 1970s: its own pages say "over 50 years", E): mud at low water, a few moorings; the sheet letters "Mud" and draws the creek's channel and banks | The marina's sheds and pontoons are out; mud and water | **Right** |
| Fore Street, Higher Street, Church Hill, the Contour roads, Wood Lane, Beacon Road | All on the c. 1960 sheet | Today's roads | **Right** (lanes to the 38 later houses are driveways, not roads) |
| The woods above the village | Wooded on the sheet's east edge | Trees | **Right** |
| The forecourt and the yard's ground | Tarred forecourt, cinders and ballast in the yard (A) | A flat grey or speckled plain (the review's T-11) | For agent "streets" |

## 6. What a stranger would notice first (ranked for Part 2)

1. The train shed reads as glazed and new (from the platform, from above, from the river): roof sheeting and boarded
   sides in their true look and colours.
2. Later houses on the hill above the station (38 footprints, the hillside a stranger sees from the river and from the
   Dartmouth front).
3. The long pale block over the yard (3732): a terrace's back wall.
4. The terrace's missing end at Marina View's place.
5. The canopy without its valance; the booking office without its stacks.
6. The chapel and the school drawn as houses.
7. The forecourt without a bus stop; the yard without gates or fences; the wharf's jetty.
