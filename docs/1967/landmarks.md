# The places that say "Dartmouth, June 1967"

A modeller's brief for the landmarks agent's work (December 2026). For each place: where it is in the game's frame
(metres **e**ast and **n**orth of the Royal Dart Yacht Club, heights in m above Ordnance Datum), the footprint in
`public/geo/features.json` it is drawn on, its size, its form in words a modeller can build from, its colours in
the 1960s, what was different in 1967 from today, the sources, and how sure we are.

**How sure.** *High*: a statutory list entry, read in full as reproduced on British Listed Buildings (BLB), or two
independent sources. *Medium*: one good source, or a dated inference. *Low*: a judgement. Anything marked **(A)** is
an assumption made to build the thing; **(E)** is an estimate of a size or colour. Most building facts come from the
list entries, which describe the buildings as seen between 1949 and 1994; the companion report
`reports/Dartmouth and the Dart in 1967.md` (cited as **R67**) is the period source for what changed. No dated 1960s
colour photograph of the town could be opened from here: `historicengland.org.uk` and `francisfrith.com` refuse
automated readers (R67, and again this round), so **1960s paint colours are, almost everywhere, a judgement**.

**Placing listings in the game.** BLB gives each entry's latitude and longitude to four decimals (about ±5 m) and a
10-figure NGR. Local metres follow from e = (lon + 3.5733937) × 71 030, n = (lat − 50.3480065) × 111 195, which puts
Dartmouth Castle within 2 m of its game position. Each listing was then matched to the footprint whose shape and
place fit its description (the bandstand's NGR, for example, falls on the data's one round footprint by the gardens).

## Which places, and why

Ranked by how much someone who knows the town would miss each one, and by how often the gull sees it in the six
files (File 1: Bayard's Cove and the Custom House; File 2: the Embankment, St Saviour's roof and the Royal Castle
roost; File 3: the Boat Float, its steps, the station roof and the hotel roof; File 4: the river and the
mouth; File 5: the Higher Ferry, Britannia Halt and Kingswear; File 6: the Royal Castle roof, the College, the
castles at the mouth).

| # | Place | Seen in | Why it identifies the town | State before this work |
| --- | --- | --- | --- | --- |
| 1 | **The Butterwalk**, Duke Street | 2, 3, 6 | The best-known building in Dartmouth: the timber front on granite piers is on every postcard | **Not modelled**: four plain boxes |
| 2 | **Royal Castle Hotel**, The Quay | 2, 3, 6 (the roost and the nest) | The castellated white front over the Boat Float | A white box with battlements, gold name |
| 3 | **The Boat Float** with York House and the Quay | 2, 3 | The enclosed harbour in the middle of the town | Modelled (boatfloat.ts, fabric's York House) |
| 4 | **Dartmouth station**, South Embankment | 1, 2, 3 (a perch) | The railway station that never had a train | Modelled, no lettering |
| 5 | **St Saviour's** tower | 1, 2 (a perch) | The tower over the Quay | Modelled as a landmark look |
| 6 | **Britannia Royal Naval College** | 6, and on the skyline everywhere | Aston Webb's brick and stone range above the town | Landmark look with towers |
| 7 | **Bayard's Cove**: the Old Custom House (1739), the Custom House, the fort | 1 (the gutter perch) | The cobbled quay, the brick Custom House | Fort modelled; houses plain |
| 8 | **Dartmouth Castle and St Petrox** | 4, 6 | The castle at the harbour mouth | Landmark looks |
| 9 | **Kingswear station** | 5, 6, the view from Dartmouth | A working BR terminus with a timber train shed | Shed modelled (railway.ts); booking office a box; **no train**, no names |
| 10 | **Royal Dart Hotel**, Kingswear | 5, 6 | The Italianate railway hotel at the ferry | Modelled, with today's "ROYAL DART BARS" sign |
| 11 | **Kingswear Castle** | 4, 6 | The second castle at the mouth | Landmark look |
| 12 | **The Newcomen engine house** (1963), Royal Avenue Gardens | 2, 3 | New in 1963: a date a gull can perch on | A plain box |
| 13 | **The bandstand**, Royal Avenue Gardens | 2, 3 | The iron octagon in the gardens | **A solid drum** |
| 14 | **The Lower Ferry slips**, both sides | 1, 5, 6 | Car ferry, tariff boards, the borough's ferry | Slips (quays.ts); no boards |
| 15 | **The Pannier Market** (1828) | town flights | The market square behind the Quay | Plain boxes |
| 16 | **The Guildhall** (1849) | town flights | The borough's hall | A plain box |
| 17 | **The Cherub**, Higher Street | 2 | The oldest building in the town | A plain box |
| 18 | **St Thomas of Canterbury**, Kingswear | 5 | Kingswear's church tower over the station | Generic church |
| 19 | **The Daymark** | 4, 6 | The stone beacon on the Kingswear headland | Modelled (daymark.ts) |
| 20 | **The Higher Ferry, Britannia Halt** | 5 | The paddle floating bridge and the halt | Props of File 5 (m5props.ts) |
| 21 | **Kingswear lighthouse (1864)** | 4 | Stood in 1967 (summaries only) | Today's small light (kingswearLight.ts) |

What follows is the brief for each, in that order.

---

## 1. The Butterwalk, 6–12 Duke Street, Dartmouth

- **Where.** The north side of Duke Street, facing south onto it, opposite the Royal Avenue Gardens end of the
  Boat Float. Four footprints side by side, west to east: (−392.6, 422.5) "Flamingo", (−386.0, 424.3), (−379.4,
  422.5) and the narrow (−374.9, 428.5). Their street fronts run from (−394.0, 415.0) to (−369.4, 421.7): **25.5 m on
  a bearing of 75°**, the outward face looking 165° (south-south-east). The data gives four floors and a top of
  15.9 m on a base of 2.0 m. BLB places the listing at 50.3519, −3.5786 (about (−370, 433), within the ±5 m of
  four decimals plus the datum shift). *Match: high* (Duke Street's line in `roads.json` runs from (−355, 421) to
  (−414, 407); the four plots are the only run of four-storey fronts on its north side at that place).
- **Form** (BLB 1197516, Grade I, "dated 1635 and 1640"; R67). A row of four merchants' houses with one unified
  timber front. **Three storeys and attics**. The ground floor is set back as a covered walk behind an **arcade of
  granite piers with moulded capitals** (eleven now, "down from thirteen"); the **first floor oversails the walk on a
  carved bressummer** carried by the piers; the **second floor is jettied again on carved brackets**; end posts
  "carved as paired Ionic pilasters on pedestals". "Front is an ornate display of timber-framing." Each house has
  a gable to the street over its attic. **Slate-hanging on Nos 6 and 8, plaster on Nos 10 and 12** (R67, quoting
  the group's entries); slate roofs; stone rubble side walls and stacks with rendered brick shafts. Windows: long
  mullioned and transomed lights in the timber fronts (E: in the manner of the restored front).
- **Sizes (E).** Walk 2.6 m deep, piers about 0.55 m square and 2.6 m to the bressummer; first-floor jetty 0.5 m
  out over the pier line; second floor 0.35 m further on brackets; storeys 2.9, 2.8, 2.7 m; gables of about 3.5 m
  rise; ridges running back into the block.
- **1960s colours (E).** Dark brown-black oak framing, the panels cream to ochre limewash, the slate-hung houses
  blue-grey, granite piers grey, slate roofs. **Different in 1967:** the 1950s restoration after the 1943 bomb was
  complete (BLB: "major renovation programme in the 1950s"); the museum had been upstairs at No. 6 since 1954
  (R67, Dartmouth Museum). Shopfronts were "mid-20th-century". Nothing about the front's look is known to differ
  from today. A museum board (DARTMOUTH MUSEUM) is plausible for 1967 (A: wording and place).
- **Not the Butterwalk.** Nos 14–24 Duke Street, west of it, were bombed and rebuilt plainly in the 1950s–60s
  (R67), so the row must stop at No. 12.
- Sources: [BLB 1197516](https://britishlistedbuildings.co.uk/101197516-the-butterwalk-dartmouth); R67. *Confidence:
  high for form and materials; medium for the four-plot match; low for colours.*

## 2. The Royal Castle Hotel, The Quay

- **Where.** Footprint (−375.0, 390.1), four vertices, its long front facing east over the Boat Float
  (`facing(ring, 30°, 130°)`). The data's top (9.4 m) is too low; the landmark look already gives base 2.3, eaves
  14.1, top 17.0 m.
- **Form** (BLB 1218065; R67). "A pair of merchants' houses dated 1639" behind a **stucco front of four storeys and
  attics**, with **two large curving bay windows of the late 18th century on the first floor** and, from the
  "extensive alterations in 1840", **a castellated parapet with machicolation and end turrets for flagpoles**. Sash
  windows; a slate roof behind the parapet with dormers and stacks (Geograph 940043, as used before).
- **1960s colours (E).** White or cream stucco, dark window surrounds (navy today: unknown then), gold name across
  the front. Kept by Mr and Mrs Powell 1950–70 (R67): the name ROYAL CASTLE HOTEL is right for 1967.
- **Game constraint.** File 2's roost (−372, 390), File 3's net (−374 ± 8, 390.5 ± 8.5) and its east-edge roost
  (−363, 390), and File 6's nest all sit on the flat top behind the parapet. That top must stay flat and at the
  same height.
- *Confidence: high for form (list entry); low for colours.*

## 3. The Boat Float, York House and the Quay

Owned by fabric and `boatfloat.ts`; recorded here for the names. The Boat Float was enclosed about 1889, with
steps on the west, a ramp on the east and an **open arch** under the road to the river (the tidal gate is of
1985–90). York House (1893, E. H. Back) is grey limestone rubble with red brick and black-and-white framing; 1 The
Quay has slate-filled framing panels "alternately grey and purple" (R67). *No change made here.*

## 4. Dartmouth station, South Embankment

- **Where.** Footprint (−276, 371); drawn by `src/render/station.ts`. File 1 and 2's station-roof perch (−277, 372).
- **Form** (BLB 1297055; R67). Opened 31 March 1890. Single storey, six bays, painted timber framing on a brick
  plinth; a canopy with a timber valance on cast-iron brackets; a hipped slate roof with a flat top ringed by an
  ornamental cast-iron balustrade "whose standards carry large stars"; at the south end a covered approach to the
  landing stage. The modern windows are the restaurant's.
- **1967.** A working British Railways booking office for the trains at Kingswear (inference, well supported: the
  ferry rights stayed with the railway until 1972). The building stood partly on oak piles over the river, and a
  covered pontoon lay off it (afloat's and the street-plan agent's work).
- **Lettering (A).** BRITISH RAILWAYS over the river door and DARTMOUTH on the fascia, in cream on chocolate brown,
  the Western Region's colours of the late 1950s and 1960s. No photograph of the 1967 boards was seen; the words are
  the only ones the building can have had, and their colours are the region's standard (assumption).
- *Confidence: high for form; medium for lettering.*

## 5. St Saviour's, Anzac Street

Footprint (−396.4, 346.1), 24 vertices; File 2's spawn and church perch at (−396, 346). "Tall unbuttressed west
tower, its upper stage from the C17 with embattled parapet and corner pinnacles", large 19th-century clock faces
(BLB 1293197). Already modelled to that description; left as it is so the perch keeps its height.

## 6. Britannia Royal Naval College

Landmark look 'brnc' (Aston Webb, 1899–1905, Flemish-bond brick with Portland stone dressings, slate roofs, a
central clock tower and cupola; BLB 1208626). File 6 flies to a wing of it. Unchanged in 1967 except that it was
named HMS *Dartmouth* (since 1953). Left as it is.

## 7. Bayard's Cove: the Old Custom House, the Custom House and the fort

- **Where.** The cobbled quay runs north–south at about e −315; the houses stand on its west side and face east.
  BLB puts both Custom Houses at 50.3485, −3.5779 (about (−322, 50)), and their NGRs put No. 3 **15 m north** of
  No. 4. On the quay front that gives:
  - **No. 4, the Old Custom House**: footprint (−320.8, 49.5), front (−315.0, 45.0) to (−319.4, 56.7), **12.5 m**,
    which fits a five-bay 1:3:1 front. Data: base 3.4, eaves 13.0, top 15.8, three floors.
  - **No. 3, the Custom House**: footprint (−324.0, 57.8), front (−319.4, 56.7) to (−321.3, 61.7), **5.3 m**: "one
    room wide". Data: base 3.0, eaves 12.4, top 15.1.
  - File 1's **Custom House gutter** perch (−320.6, 59) is on No. 3's front eaves, and its chimney (−325, 60) is No.
    3's "plastered brick chimneyshaft … at the right end" (the north end, seen from the quay). *Match: high.*
- **No. 4** (BLB 1197571). "Built 1737-39"; **painted Flemish-bond brick**, slate roof. Symmetrical front of 1:3:1
  bays, the **centre three set forward very slightly under a pediment**; 16-pane sashes below, 12-pane above. A
  **large central doorway with a double three-panel door under a segmental hood on shaped timber brackets**, an
  eared architrave, and **"the date 1739 is painted below" the hood**. Brick stacks at the front end. A third storey
  was added about 1930 and the eaves cornice replaced by a plat band; it became a house only about 1985, so in 1967
  it was **a three-storey building in Customs use**.
- **No. 3** (BLB 1208079). Probably 18th century, front "entirely C20 above first-floor level" (about 1930). Three
  storeys; plastered ground floor, painted Flemish brick above; **a central canted bay through the first and second
  floors**; a wide doorway to the left; deep eaves; a painted board reading **H.M. CUSTOMS AND EXCISE** (seen in
  1994) under a painted Royal Arms. In 1967 the building was in Customs use, so the board is right (A: that it was
  there then); **the Royal Arms are left out** (CLAUDE.md rule 3: no emblems).
- **1960s colours (E).** The listings say "painted brick" without a colour. Painted brick on this quay is cream or
  white today; **(A) cream for No. 4 and a pale stone for No. 3**, white joinery, black door, slate roofs.
- **The fort** (BLB 1208168): local limestone rubble, eleven splayed gunports, parapet mostly collapsed. Modelled by
  `bayards.ts`. The cove was a quiet working quay in 1967: *The Onedin Line* came in 1971.
- *Confidence: high for form; high for the plot match; low for colours.*

## 8. Dartmouth Castle and St Petrox

Footprints (529, −637), (544.5, −696.2) and (509, −648.1). Grey rubble artillery castle of 1481–94 and the church of
1641 with its two-stage tower. Unchanged since 1967 bar visitor fittings. Left as they are.

## 9. Kingswear station

- **Where.** Booking office footprint (36.9, 70.6), 6 vertices, base 3.7, top 11.1. The train shed is the data's
  "roof" footprint (29.7, 77.3), about 28 by 11 m, drawn by `railway.ts` with the canopy beyond it; the platform runs
  north-east from the buffers at about (23, 67) on a bearing of about 53°.
- **Form** (BLB 1308783; Wikipedia; R67). Opened 16 August 1864. A **single-storey building of painted horizontal
  timber boarding on a rendered plinth**, a **hipped corrugated-asbestos roof**, and a **flat-roofed wooden entrance
  canopy with a moulded cornice and a zigzag fascia**. Behind it "a rare wooden 100-foot (30 m) train shed" with
  boarded sides, timber trusses braced with iron rods and a glazed ridge; the platform (extended to 850 ft in 1929)
  continues north-east under a canopy on iron lattice piers.
- **1967.** A staffed British Railways terminus: a **Derby Class 116 three-car unit in plain unlined green with a
  small yellow panel on each cab end** on a Paignton shuttle (railcar.co.uk captions of October 1966 and April 1967;
  R67). **The signal box (1894, new frame 1960, closed 20 October 1968) was manned.** Its position is not settled by
  any page read: **(A) at the platform's country end, on the landward side, about 120 m from the buffers**, where a
  terminus box stands to see the whole layout; a GWR-style hipped box with a brick base and a glazed upper storey
  (A). The goods yard north of the station was idle (freight withdrawn 14 June 1965).
- **Colours (A).** Western Region stations in the 1960s: light and dark stone, or chocolate and cream, both in use.
  **(A) light stone boarding with dark brown trim** on the booking office; running-in boards in **chocolate with
  cream letters: KINGSWEAR**. A board at the ferry gangway: **FERRY TO DARTMOUTH** (A: wording).
- *Confidence: high for the building, shed and train; low for the box's position and the paint.*

## 10. The Royal Dart Hotel, Kingswear

- **Where.** (12.5, 53.5), drawn by `royalDart.ts`.
- **Form** (BLB 1146644). Italianate stucco of about 1850, three storeys and an attic, a tower on the north side with
  a clock face and a louvred bell stage, a splayed two-storey bay with a cast-iron balcony under a tented roof, a
  wing over the carriageway to the platforms.
- **1967.** Railway property, very probably still trading as **the Royal Dart Hotel** (passed with the line in 1972,
  sold 1979, a hotel still in 1985). Today's "ROYAL DART BARS" sign and "THE ROYAL DART" name are modern, and its
  zinc roof is of the recent conversion. **(A) For 1967: ROYAL DART HOTEL on the fascia, slate roof.**
- *Confidence: high for form; medium for the name in use; low for the fascia's colour.*

## 11. Kingswear Castle

(965, −668). 1491–1502; square, corbelled embattled parapet, octagonal stair turret on the north-west; slate rubble
with red sandstone dressings (BLB 1108543). **A private summer house in 1967** (Landmark Trust only from 1987), so
it should look lived in. Left as it is.

## 12. The Newcomen engine house, Royal Avenue Gardens

- **Where.** Footprint "Newcomen Engine" (−360.9, 471.0), about 7.5 by 3.5 m on a bearing of about 120°; base 2.4,
  eaves 6.8, top 9.4. The 1993 tourist office wrapped round it is already removed for 1967 (`era1967.ts`).
- **Form.** The atmospheric engine of about 1720 from Hawkesbury Junction, re-erected **in 1963** "where visitors
  could see it working", with a plaque in the gardens (Parks and Gardens UK, via search; Wikipedia). The building is
  described in one source as a former electricity substation; no description of its 1963 face was found. **(A)** A
  tall narrow house of local grey rubble under slate with a big glazed opening on the gardens' side, so the beam
  and cylinder show; a small plaque board. A beam engine house's proportions (tall, narrow, gabled) are the
  convention, and the data's heights agree.
- **As drawn (agent shade, December 2026).** The sources still conflict on what the house was (Wikipedia: a former
  electricity substation; a search's summary of the Dartmouth History Research Group: built for the engine) and none
  that could be read describes its walls or openings. So every opening is an estimate **(A)**: a glazed opening 3.0 by
  2.7 m on the gardens' side with the cylinder and beam behind it, green double doors under a louvre to Mayor's Avenue,
  three small high windows at the back and one tall one at the far end. Photographs of 1986 and 2011 are known to
  exist (Wikipedia's file pages) and were not looked at; one would settle it.
- *Confidence: high for the date; low for the look.*

## 13. The bandstand, Royal Avenue Gardens

- **Where.** The data's one round footprint by the gardens: centre (−305.8, 451.8), 11 vertices, about 8.5 m across,
  base 2.8, top 9.6. BLB's NGR (SX 87857 51433) is 69 m east and 22 m north of the Butterwalk's, which puts it there.
- **Form** (BLB 1197506, Grade II, "late C19"). Octagonal; **eight slender cast-iron columns with small capitals**
  on a raised plinth about 6.5 m across; a **low truncated-pyramid lead roof over a boarded ceiling in eight
  segments, an octagonal cast-iron dome with a pinnacle** on top; a continuous cast-iron balustrade open at the
  south-west steps, gate posts with ball finials; part-glazed timber sliding screens on two sides. 1967: standing
  (dated before 1911 on any reading). The Victoria fountain beside it was replaced in 2012 (R67): not drawn.
- **Colours (E).** Dark green ironwork (A), grey lead, white ceiling, stone plinth.
- *Confidence: high for form; medium for colours.*

## 14. The Lower Ferry slips and the borough

Dartmouth was a **municipal borough until 1974**, and the Lower Ferry was the **borough council's from 1946** (R67).
**(A)** A board at the head of each slip: DARTMOUTH BOROUGH COUNCIL · LOWER FERRY with a short tariff in pre-decimal
money (car 2s 6d, motor cycle 1s, foot passenger 3d: E, plausible for 1967, not sourced). A BOROUGH OF DARTMOUTH
board at the Embankment. The Higher Ferry was Philip & Son's: a toll board in their name is fine, as a firm, not a
brand mark (A: wording).

The harbour authority's title is unsettled (R67: four versions in the sources), so harbour notices are signed
**HARBOUR MASTER** only.

## 15–18. The Pannier Market, the Guildhall, the Cherub, St Thomas's

- **Pannier Market** (BLB 1297094): 1828, brown local sandstone with granite arcades round a cobbled square;
  renovated about 1975, so 1967 shows the earlier state. Footprints around (−474, 400). *Not modelled this round.*
- **Guildhall** (BLB 1218299): 1849, local limestone rubble with Bath stone dressings, slate roof, ornate cast-iron
  railings. Footprint (−644.9, 313.4). *Not modelled this round.*
- **The Cherub** (BLB 1209644): about 1380, timber-framed, jettied; restored about 1958; "Cherub Inn" in a 1966
  directory row. Sign it THE CHERUB, no brewery and no "free house" (R67). Footprint (−376.4, 264.5). *Not modelled
  this round.*
- **St Thomas of Canterbury, Kingswear** (BLB 1108544): a short 14th-century west tower of slate rubble with an
  embattled parapet; body of 1847 in limestone rubble. Footprint (69.7, 44.9). *Generic church; not changed.*

## 19–21. At the mouth and up the river

- **The Daymark** (BLB 1108546): 1864, slate rubble, 80 ft, octagonal, battered, on eight stilted piers. Modelled.
- **Higher Ferry No. 7 and Britannia Halt**: File 5's props (`m5props.ts`), from R67.
- **Kingswear lighthouse of 1864**: a white stone tower about 11 m high, demolished 1980, known only from search
  summaries (R67). Its place and shape are unsettled. **Not built**: too little to build from.

## The names of 1967

Where the game's data names a landmark with today's name, the 1967 name is (R67's audit table, high unless noted):

| Today's data | 1967 |
| --- | --- |
| The Royal Dart (former hotel, now apartments) | Royal Dart Hotel |
| Market House Inn | Market Inn |
| The Dolphin (Market Street) | Royal Union Inn |
| The Windjammer | Commercial Hotel (medium) |
| The Raleigh Court | Raleigh Hotel |
| Coastwatch Lookout Station | Brownstone Battery (disused) |
| Harbour Office | no label (the 1967 office is unknown) |
| Kingswear Railway Station | Kingswear (British Railways) |
| Dartmouth Tourist Information Centre / Newcomen Engine | Newcomen Memorial Engine (1963) |

The game shows no place labels in play (`showLabels: false` in `src/gull/app/game.ts`); the table is exported as
`NAMES_1967` in `src/render/landmarks67/names.ts` for any screen that does name a place.

## Assumptions, all together

1. The four plots at Duke Street are the Butterwalk's four houses, and their fronts face Duke Street.
2. No. 4 Bayard's Cove is the 12.5 m plot and No. 3 the 5.3 m plot north of it.
3. Paint: cream (No. 4) and pale stone (No. 3) brick; ochre and cream panels with dark oak on the Butterwalk; light
   stone and brown at Kingswear station; dark green bandstand ironwork.
4. Station lettering: BRITISH RAILWAYS, DARTMOUTH, KINGSWEAR in cream on chocolate; FERRY TO DARTMOUTH.
5. The signal box at the platform's country end, landward side, GWR hipped type.
6. ROYAL DART HOTEL on the Royal Dart's fascia; its roof slate in 1967.
7. The Newcomen engine house's look (grey rubble, slate, glazed front).
8. Ferry boards' wording and tariffs.
