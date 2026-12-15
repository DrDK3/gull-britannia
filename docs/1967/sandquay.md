# Sandquay and Noss in June 1967

Work of the sandquay agent (branch `agent/sandquay`). What the game now draws at Sandquay, where File 4 is played, and
at Noss upriver, what each form rests on, and how sure we are. Positions are the game's local metres (e east, n north
of the Royal Dart Yacht Club). The data and the drawing are `src/render/sandquay67/` (`plan.ts`, `index.ts`); the
pictures are in `docs/screenshots/1967/sandquay/`.

## Sources

| Source | What it supports | How it was read |
| --- | --- | --- |
| [Dart Marina, "History"](https://dartmarina.com/history/) | The yard twinned with Noss under Philip & Son until 1958, when "a decision was made to move all of the shipyard's work to Noss and develop the Sandquay site as a marina" (a separate company, Dart Marina Ltd). The hotel: "work began to convert the once offices and workshops into a 3-star residential hotel"; 19 bedrooms, opened June 1961. Trust House managers appointed in 1967. Refurbishment of 1994–97 to 50 bedrooms, "a riverside terrace extending over the river", 110 serviced berths. In 2002 permission "to transform the north end of the site from a hard-standing winter boat storage area into a residential development"; built December 2003 to July 2006 with the "demolition of old offices, cottages, and marina facilities" and "reclaiming waterfront space and filling in two slipways" | Full page, fetched as text for this work |
| `reports/Dartmouth and the Dart in 1967.md`, section "The shipyard was at Noss, and Sandquay was already a marina", and its tables | The Devon Historic Coastal and Market Towns Survey (the conversion removed the unsuitable yard buildings, filled the dry dock, added single-storey service buildings; two slipways, cottages, old offices and a hard at the north end survived until 2003–06). A mid-1960s colour postcard on Simplon (the Higher Ferry pages): "a long three-storey cream building with a red roof, a pink gabled shed lettered '…T MARINA' in red, a yellow gabled shed, long grey and cream single-storey sheds, a tall masonry chimney beside a stone-and-brick engine house at the north end, and yachts along the quay". Noss at work as a repair yard; the apprentice's memoir (sheerlegs, steam cranes on rails, corrugated sheds, ships built "in the open, on inclined slipways" mostly at the north end) | The verified research report; the postcard's colours are a researcher's reading of a small picture |
| Ordnance Survey 1:10,560, National Grid sheet, about 1960 (`os/britain10knatgrid` tiles from the National Library of Scotland's public bucket, as in `docs/1967/layout.md`) | Sandquay: the yard's "Works", a long building along the river side of Sandquay Road where today's terrace stands, sheds out to a quay line about 22 m from the road, the shore turning west at the north end. Noss: "Works" with a large building between the railway and the river (e −230..−145, n 2010..2125), a "Jetty" at Higher Noss Point, "Quay" and "Mud" to the south, "Slips" by Lower Noss Point | Resampled into the game's frame (a plain projection from the RDYC origin; Sandquay Road and the house fronts line up with today's data to a metre or two). Read for positions only; nothing from the map is in the repository |
| Overture place for the Dart Marina Hotel (50.35719, −3.57733), already cited in `src/render/landmarks.ts` | Today's hotel stands at the south of the site, by the Higher Ferry's slip (about (−280, 1021)) | — |

Not reached: aerial photographs of the 1960s, the DHRG's Cyril King picture volumes and Derek Blackhurst's book on
Philip & Son (both listed in the research report as where the yard's 1960s look is recorded).

## The record, read again (agent sandquay-o49, 15 December 2026; backlog O-49)

Read for what each thing was; nothing copied. **E**: seen in a source of about the date; **A**: inferred.

| Source | What it gives |
| --- | --- |
| Devon Historic Coastal and Market Towns Survey: Dartmouth (PDF on dartmouthplan.org, read in full for Sandquay, HUCA 6 and 7) | Seale's quay of 1793 with "a large dry dock parallel with the waterfront, with a wet dock and four slips to the south"; Higher Sandquay to the north, the Admiralty's from the 1860s (a boat house, fives court, gymnasium and smithy by 1871; its wet dock and slips filled for a recreation ground by the 1880s); the Higher Ferry's terminus on the north side of Coombe Mud from 1831, a floating bridge on two chains; "terraced housing was begun on the west side of Sandquay Road in the early 20th century and by the 1950s it had been built at two different levels"; wartime corvettes and wooden minesweepers; light vessels and passenger ferries in the 1950s; **in 1958 the decision to convert the yard to a yacht marina, its offices and workshops converted to residential accommodation, the structures unsuitable for conversion removed, the dry dock filled and some single-storey service buildings put up** (E) |
| Air photograph EAW007575, "Dartmouth Harbour from the north-west", 1947 (britainfromabove.org.uk, the 580-pixel picture) | Sandquay in the foreground: Philip and Son's yard at work, a row of large dark-roofed gabled sheds along the river, vessels alongside; the College's Sandquay buildings at the north end at the water (a large gabled block and a long ridged range); Sandquay Road with its row of terraced houses on the west side; at the north end, west of the road among trees, a tall slender chimney; low buildings at the foot of the College's ground where the road turns up, **nothing tall** (E, for 1947) |
| Ordnance Survey six-inch National Grid sheet, about 1960 (NLS tiles, `tools/kingswear/sheet.py`, read in the game's frame) | The yard's sheds still standing (the sheet is from before the conversion's clearances); the long range on the river side of the road from the ferry to the north end; on the west side the terraces at two levels in today's outlines; at the foot of the College's ground a block of about 28 by 20 m on the level by the road, and nothing on the bank behind it; the College's Sandquay buildings as one large block from about n 1245 to 1335 behind a quay wall, "Pontoon" and "Quay" north of it (E) |
| OS 25-inch, second edition (about 1904; misregistered here by tens of metres) | "DOCK" at the north end along the road, "Engineering Works" to the south with a slip and a crane at the water, "P.H." at the head of the ferry and its "Chain Wells" (E, for 1904) |
| Wikipedia, "Dartmouth Higher Ferry" and "Philip and Son" | The floating bridge No. 7 of 1960, guided by cables and driven by paddle wheels, 18 cars (already drawn so); the firm "experienced a change in 1965 and in 1969"; ship and boat building at Noss to 1999 (E) |
| britishlistedbuildings.co.uk, entry 1297083 | The Floating Bridge: two houses and the inn, eighteenth and nineteenth century, painted rubble partly slate-hung, two storeys, a canted bay to the inn's first floor, slate roof with crested ridge tiles; built to serve the ferry of 1831 (E; already drawn so, `TOWN_BLOCKS`) |

Not read: dartmarina.com, francisfrith.com and dartmouth-history.org.uk each answered 403 to this session and were not
retried; their pages are known here only through the earlier research report.

**Where the hotel of 1961 stood (A, strong).** The hotel has run without a break since June 1961 (Trust House managers
in 1967, refurbished to 50 bedrooms in 1994-97) and today stands by the ferry; what came down at the north end in
2003-06 was "old offices, cottages, and marina facilities" (dartmarina.com, via the earlier report), not the hotel.
So the hotel's main house is the building by the ferry, and the range along the road to the north was more of the
yard's offices and workshops, converted in the same scheme. The game now draws the building by the ferry in the
hotel's cream (`dart-marina-hotel`, `src/render/landmarks.ts`); the north range keeps its form and File 4's roof, and
is described as part of the same conversion. Whether the north range should be renamed in File 4's words is the
owner's decision (`reports/agents/sandquay-o49.md`).

**D48, the yard at work (E for the marina, A for the work).** The record is firm that from 1958 to 1965 Sandquay was
made a yacht marina, with a hard and two slipways kept to 2003, and that the steel work went to Noss. A boatyard
for yachts and small craft (laying up, slipping, repairs to wooden boats, a lorry crane) is what the record supports;
shipbuilding and steel are not. The apron's stack of steel plate is now sawn planking (`APRON_WORK.planking`); the
crabber under repair, the yacht on her cradle, the mobile crane and the derrick by the engine house stay.

**The west side of the road (E for what stood, A for the form).** Two flat-topped outlines of today's data there were
drawn wrong for any date: 2886, at the foot of the College's ground, runs 44 m up a bank of one in two and took the
hill's top (28 m) as its own, so it stood as a block of eight storeys facing the road; the sheet hatches only its
first 20 m, on the level, and the photograph of 1947 has low buildings there. It is drawn as two ranges of two
storeys under slate on that level. 3017, the upper terrace on the bank (the survey's "two different levels"), was a
flat-topped block 13 m high; it is drawn as three blocks of three storeys under slate, stepping down as its lane
falls north. Both through `SANDQUAY_BLOCKS` (`src/render/sandquay67/plan.ts`), the mechanism of Kingswear's
flat-topped houses; their walling is still the town's rule (3017's is brick). Their use and storeys are A.

**Left as drawn, and why.** The chimney: the photograph of 1947 has a tall chimney at the north end west of the road,
where the game has the engine house's on the yard's river side (the postcard, via the earlier report, puts one "beside
an engine house at the north end"); a picture of 1947 at 580 pixels does not settle whether these are one chimney or
two, nor where it stood in 1967. The College's Sandquay buildings stand behind a quay wall on the sheet and do so in
the game: they are not in the water. Today's small building at the water's edge at (-434.6, 1363.1) is not hatched on
the sheet, but one sheet is not proof (`docs/1967/layout.md`). The tall gabled house at (-354.7, 1156.2) (4 storeys
to the road) and the College's flat-topped block at (-391.2, 1206.5) are left as the data has them.

## Sandquay: what is drawn, and how sure

The yard's frame (`sq(s, c)` in `plan.ts`): s metres along Sandquay Road (bearing about 334°) from the south-west corner
of today's terrace, c metres out from it towards the river.

| Form | Where | Confidence | Resting on |
| --- | --- | --- | --- |
| Today's terrace of houses (2003–06) and the block between it and the ferry's buildings, removed | Area `sandquay` (`src/render/layout67/plan.ts`), two footprints | Verified that they are later | dartmarina.com (the north end built over 2003–06) |
| The north range (drawn as the hotel's in File 4; the hotel's main house is by the ferry: see above): cream, three storeys under a red hipped roof, 41 m along the road, sash windows, a canopy over its door | s −17..24, c 0.3..13; eaves 12.6 m, ridge 15.9 m | Verified for its look; **inferred for its place** | The postcard; made from the yard's offices and workshops (dartmarina.com), which the c. 1960 sheet draws as a long range along the road. Today's hotel stands further south by the ferry, and the 1961 one may have stood there instead. It is drawn here so that File 4's roof is the hotel's |
| The hotel's wing: two storeys, flat roof with a cream parapet, large 1960s windows | s 24..58; roof 10.5 m (File 4's `M4.roof`, unchanged) | **Guessed** | That the conversion added single-storey (here two-storey) service buildings (Devon survey); it gives File 4 its flat roof |
| The yard's level ground behind a stone quay, concrete before the hotel, tar beyond, setts and a granite coping along the edge, weed below half tide | c −0.5..22.5, s −17..110; top 3.0–4.4 m, following the road | Inferred | The sheet's quay line, about 22 m from the road, and the hard at the north end (Devon survey; dartmarina.com). The ground under today's terrace is drawn by the 4 m survey as a bank into the water; the 1967 waterfront was reclaimed less than today's, but it was a yard, not a bank |
| Long grey and long cream single-storey sheds along the road | s 58.6..79.5 and 80..100.5, c 0.3..6.6 | Verified for their look; inferred for their place | The postcard; the service buildings (Devon survey) |
| The pink gabled shed, its gable and wide doors to the river | s 77..89, c 8.2..20.5 | Verified for colour; **guessed** for place and form | The postcard ("…T MARINA" in red: not lettered here, see below) |
| The yellow gabled shed | s 91..101.5, c 8.2..18.5 | Verified for colour; guessed for place | The postcard |
| The engine house, rubble stone and slate, and the tall chimney beside it (brick on a stone base, 22 m above the yard) | s 101.6..108.4; chimney at (−331.4, 1208.4) | Verified that they stood at the north end; height of the chimney guessed | The postcard |
| Two slipways from the quay into the river, one with a winch and rails; a cradle's sleepers on them | s 70 and s 84, out to c 35.4 (short of the marina's walkway) | Verified that there were two; place inferred | dartmarina.com ("filling in two slipways"); Devon survey |
| The hard: three yachts laid up on cradles (the fleet's own 1960s cutters and sloops), and one on the slip | s 61..75, c 13.6..14.5; s 70, c 29.5 | Verified that it was a hard for laid-up boats; boats guessed | dartmarina.com; Devon survey |
| A gangway from the quay to the marina's walkway, with a handrail, on two trestles | s 49.2, c 22.2..36.1: its far end at `M4.pontoon[0]` | Guessed | The walkway is the data's (kept as the 1965 marina's front, `src/gull/view/river1967.ts`); it needed a way ashore where File 4's Marshal sets out |
| Bollards, two quay lamps, three upturned dinghies | Along the quay | Guessed | — |
| The building by the ferry that today carries the hotel's balconies: drawn plain, rendered, sash windows, no balconies | (−290, 1033) | Inferred (the balconies are of 1994–97) | dartmarina.com |

**Not drawn, on purpose.** No real firm's name on a sign: the postcard's "…T MARINA" is left off the pink shed, and the
hotel has no name board (the research report clears neither). The college's tanker alongside at Sandquay is the
afloat agent's (`src/render/afloat/lying1967.ts`, at (−234.7, 1082)).

**File 4.** `M4.roof` (−305.5, 1150) lies on the wing's flat roof at 10.5 m, 8 m in from its river edge and 17 m from
the taller block; the loafer "on the hotel's roof" at (−300, 1135) sits on the hipped roof's north end. `M4.pontoon`
and the jetty are unchanged. Nothing in `src/gull/game/m4.ts` moved.

## Noss: what is drawn, and how sure

**Superseded by `noss.md`** (agent noss): the slip, the hull, the sheerlegs and the cranes below are no longer drawn so.

Seen from the river and the air only. When this was written it lay outside every collision grid and none of it was
solid; since the flight area was opened to it (O-21) it is inside the 'creek' grid of 2 m cells and all of it is solid
as baked. **The sheds in the table below were moved and added to by the lead, after the sheet of about 1960:
`docs/1967/creek.md` has the works as it is drawn now.** The slip, the hull, the sheerlegs, the cranes and the jetty
are as below.

| Form | Where | Confidence | Resting on |
| --- | --- | --- | --- |
| Two corrugated-iron sheds (machine shop, plate shed), grey, gabled, with the corrugations as dark stripes | (−222, 2063), (−196, 2048) | Inferred (footprint) / guessed (height) | The sheet's large building; the memoir's "corrugated steel sheets" |
| A building slip about 1 in 9 into the river, keel blocks, a plated hull on it in red lead with staging along her sides | From (−222, 2021) to (−284, 2011) | Guessed | "Ships built in the open, on inclined slipways", mostly at the north end (the memoir, pre-war); a hull on the slip is "plausible but unsourced for June 1967" (research report) |
| Sheerlegs at the water's edge | Foot (−257, 2062) | Inferred from the memoir (a 100-ton fixed sheerlegs), pre-war | The memoir |
| Two cranes with jibs over the slip and the quay | (−236, 2092), (−236, 2032) | Guessed (the memoir has steam cranes on rails) | The memoir |
| The jetty at Higher Noss Point, timber on piles | (−262, 2045) to (−272, 2140) | Inferred | The sheet's "Jetty" |
| Kept: the brick shipbuilding hall and its neighbours (today's data and looks); today's marina walkways and the 2023 lettering are already removed (`river1967.ts`, `dart.ts`) | — | — | — |

**Not drawn.** The sheet's "Slips" by Lower Noss Point lie on what today's ground model has as a wooded slope, and no
source dates them to 1967. A ship alongside for repair (the pilot's memoir) would rise and fall with the tide, so it
belongs with the boats afloat (`src/render/afloat/`), not in the fixed scenery: left for that agent. No lettering.

## What a photograph would settle

1. Whether the north range along the road was hotel rooms in 1967 or the marina's offices (the hotel's main house by
   the ferry is now drawn so), and its colours.
2. Whether its north end had a flat-roofed wing, and the pink and yellow sheds' places and gables.
3. The chimney's height and place (on the yard by the engine house, or west of the road as in the photograph of
   1947), and the yard's quay line.
4. What the two blocks on the bank west of the road looked like (walling, storeys), and what the College's buildings
   at the foot of its ground were.
5. Noss's sheds, slips and cranes in the 1960s.
