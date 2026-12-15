# Kingswear in 1967: the sixth round (agent contour)

The owner's notes of 15 December 2026: the Royal Dart Yacht Club "is not historically accurate - this is an old
building", the buildings round it, "the church on lower contour road", "Spittis Park and Orchard Park on lower contour
road", the contour roads "in detail", and "every road needs to be checked for completion". What the sources say against
what the game drew. Letters as elsewhere in `docs/1967/`: **V** verified in a source, **E** estimated from a map or a
photograph, **A** assumed.

## Sources read

| Source | Host | What it gave |
| --- | --- | --- |
| OS 25-inch County Series, Devon, second edition (about 1904), and first edition (before 1881) | NLS map tiles (`mapseries-tilesets.s3.amazonaws.com`, read by `tools/kingswear/sheet.py`, shifts as kingswear2's) | The club's footprint as one long block with a slip on the hard south of it; "Methodist Chapel (Wesleyan)" and "School" on Lower Contour Road; before 1881 no club, an inn and the post office on the Square (**E**) |
| OS six-inch National Grid sheet, about 1960 | the same tile store (zoom 16 only) | Which houses stood along the contour roads; the club still one block; orchard symbols on the hill by Upper Wood Lane (**E**) |
| Aerofilms EPW024180, EPW024189, EPW024212, EPW024214 (1928); EAW007575, EAW007576 (1947) | britainfromabove.org.uk (the small pictures only: the zoom would not load) | The club from the river: its river gable, the turret's cone, a smaller gable facing south beside it, a dark open ground floor (a veranda) on the south, a flagstaff on the terrace (**E**, for 1928) |
| "Royal Dart Yacht Club" | en.wikipedia.org | Founded 1866 in rooms in the railway's hotel; Royal 1873; its own clubhouse finished 1881; freehold 1921; refitted 1974; rebuilt in part 1991 (**V**) |
| List entry 1146644 (the Royal Dart Hotel), 1308826 (Kittery Court), 1324862 (the gateway north of the Priory) | britishlistedbuildings.co.uk | The hotel: about 1850, Italianate, stucco, a low hipped roof, rusticated ground floor, round-headed recesses, a carriageway arch to the quay linking to the clock tower, a splayed bay to the river with an iron balcony, the north wing on iron columns as a covered way to the platforms; "formerly Royal Dart Yacht Club and Family Hotel" (**V**). Kittery Court and the gateway as kingswear5 had them (**V**) |

Refused and not tried again, as the brief says: francisfrith.com and dartmouth-history.org.uk (both answer an automated
reader with a bot check). Wikipedia limited the rate; one article was read. Nothing from a map, a picture or a list
entry is in the repository.

## The Royal Dart Yacht Club

| | 1967 | How known | Drawn before | Drawn now |
| --- | --- | --- | --- | --- |
| The house | The clubhouse of 1881 alone: one long block along the shore, the west wing to the river with its gable and the turret, the east range in line behind it | 1904 and 1960 sheets hatch one block, nothing south or north of it (**V** that it was one block; **E** its outline) | Today's club: the house with a white-rendered south wing over the hard and a north wing | The house alone (`src/render/rdyc.ts`, `CLUB_1967`), in red brick with stone dressings |
| The south front | A smaller gable to the south, east of the turret, over a veranda | EPW024180 (**E**) | A white wing | A cross gable over x 1.2 to 7.8 of the house's frame, windows paired on each floor and a door, an attic light; a veranda's roof along the west wing (**E** form, **A** sizes) |
| The ground south of it | The hard and the club's slips | 1904 letters "Slip" (**V**); four slips (**E**) | Today's south wing's footprint | Hard at the platform's level, 3.3 m; the slips are not drawn (they want the ground cut: still open) |
| The walls | Red brick | Kept from the game's model (**A**: the 1928 picture is too small to tell) | Red brick and white render | Red brick |
| The chimney | One stack | **A** | On the south wing | On the east range |
| The turret | As today | EPW024180 (**E**) | As today | As today, windows all round |

The 1974 refit and the 1991 rebuild are where today's wings and the white render come from (**E**: the dates are the
club's, the attribution is ours). Not settled: the walling colour, a porch, the veranda's depth, and whether the sign on
the bay's apron was there.

## The buildings round it

| | 1967 | How known | Change |
| --- | --- | --- | --- |
| Royal Dart Hotel and its tower | Italianate stucco under a low slate roof | List entry (**V**) | Its paint: the navy of today's front is now stone-coloured stucco, the sign dark on cream (`src/render/royalDart.ts`, `era1967`) |
| The Cottage (−3, 20), above the club | Standing, an L | 1904 (the west part) and 1960 sheets (**E**) | None (kingswear5 drew it) |
| The building on the Square (26, 32) | Standing; "P.O." in 1904 | 1904 sheet (**E**) | None |
| Kittery Court, the Priory's gateway | As kingswear5 | List entries (**V**) | None |
| The Ship Inn (D57) | Not settled | The 1904 sheet letters no inn by the club; before 1881 an inn is lettered on the Square, not by this name | None: D57 stays open |
| The K6 kiosk on the Square | Possible (the kiosk is of 1935 on) | List (**V** that it is listed; **A** that it stood in 1967) | Not drawn |

## The church on Lower Contour Road

The building the game drew as a cream cottage between Lower Contour Road and Wood Lane, at their foot (building at
(289, 198), its gable to the junction, about 17 by 11 m) is lettered "Methodist Chapel (Wesleyan)" on the 1904 sheet
(**E**: by position) and hatched on the 1960 sheet (**E**). It is not listed, and no photograph of it was reached. Drawn
now (`kingswear-chapel`, `src/render/landmarks67/kingswearPlan.ts`) as a chapel of its kind and date: grey slatestone
rubble with freestone dressings under slate, the eaves raised to 25.2 m (4.5 m over its floor, from a cottage's 3.3),
the front to the junction with a pointed door, a pair of pointed lights over it, a date stone and a round window in the
gable, pointed windows with hoods down the sides, copings (**A** all of the form; **E** the heights). One photograph would
settle the walling and the windows.

## Spittis Park and Orchard Park

Neither name is in the game's data, the list, the sheets as read, or any page reached; where they are is **not known
here**. Read as the owner's words for the houses along Lower Contour Road that the game drew and 1967 did not have, the
test was the 1960 sheet: sixteen of today's outlines along and between the contour roads are not hatched on it (nor on
the 1904 sheet) and are taken out (`KINGSWEAR_LATER`, `src/render/layout67/plan.ts`: numbers kept, roofs grassed over in
the drawn picture). The sheet shows orchard about Upper Wood Lane (e 640 to 690, n 215 to 270) (**E**), which may be the
Orchard Park of today. If the owner meant something else by either name (a field, a park, a terrace), it is still to do.

| Taken out | Where |
| --- | --- |
| 3779 | (422, 237) |
| 3906, 3911, 3915, 3923 | (517, 266), (548, 295), (564, 383), (597, 303) |
| 3933, 3934, 3940, 3942 | (611, 312), (623, 351), (631, 447), (648, 434) |
| 3946, 3949, 3951 | (648, 281), (656, 471), (667, 278) |
| 3958, 3959, 3960, 3973 | (685, 430), (687, 311), (691, 415), (745, 296) |

Confidence: medium. A house the sheet does not hatch may be one too small for it, or one the sheet's revision missed.

## The contour roads, and every road on Kingswear's side

Lower Contour Road was there in 1904 at its west end and the whole length by 1960; Higher Contour Road is not on the 1904
sheet (Kingswear Wood) and is on the 1960 sheet (**E**). Both are kept as the data has them.

What was wrong with them was drawing: both run out of the town's 4 m grid 40 m before their junction at (835, 515), and
a road with an end out of the grid was not carved into the ground but rode on it, no lower than either edge: on the
hillside the strip stood up to 2 m over the slope below it for 600 m. A wood's tree, planted by the picture's canopy
over the road, stood in it (27 trunks: "bushes growing in them"). And a footpath beside Lower Contour Road kept the
height of the hill before the road was cut and stood 2.8 m over the cut.

Mended by rule (`src/render/roads.ts`, `src/render/trees.ts`): a road east of the river with 85 per cent of its length in
the grid is carved as one wholly in it (only these two); a footpath east of the river that crosses a carved road's
corridor comes down to the cut; no tree of any kind stands in a drawn road on Kingswear's hill (`KINGSWEAR_HILL`).
Dartmouth's roads, paths and trees are as they were. The counts are in `tests/gull/contour.test.ts`.

What is still wrong: the Square's road runs 8 m through the building on its east side; two lanes by the wharf run
through the station's buildings (the railway's ground: not this brief); Brixham Road stands about a metre over the
creek's edge for 100 m (it may be on a causeway there: not checked); Higher Contour Road north of the junction, which
leaves the grid for most of its length, still rides on the hill; steep footpaths still float (O-16); and of the fifteen
loose ends in Kingswear, two are streets that end at the waterfront (Fore Street at (16, 41), Priory Street at (16, −19))
and the rest footpaths and lanes that end at a door, a yard or a field (looked at on the map, not each on the screen).
