# The Royal Dart Yacht Club and its neighbours in June 1967

The owner, 14 December 2026: "Please ensure RDYC and surrounding buildings are historically accurate." (backlog O-41).
Frame: metres east (e) and north (n) of the club. **V** is read from a source, **E** is an estimate, **A** is assumed.
Nothing from a map or a photograph is in the repository: each was read for what each thing is.

## What was read

| Source | How | What it settles |
| --- | --- | --- |
| OS 25-inch County Series, about 1904 (the National Library of Scotland's tiles, layer `25_inch/devon2nd`, through `tools/kingswear/sheet.py`, shifted −1, −2 m) | Drawn in the game's frame with today's outlines over it | The club is lettered at the southern of the two buildings on the quay; the northern is lettered "The Cottage"; four slips are lettered: north of The Cottage (beside the hotel), on the quay's face between the two houses, at the club's north-west corner and at its south side; the quay's line; Kittery Court; a boat house and slip on the shore at about (95, −100); "P.O." and the milestone on the Square (V for 1904) |
| OS six-inch National Grid sheet, about 1960 (layer `os/britain10knatgrid`, shifted +1, +1 m) | The same | Both buildings and the quay's line as in 1904, and Kittery Court and Priory Street's houses as today's outlines have them (V for about 1960; the sheet is too coarse for slips and steps) |
| Wikipedia, *Royal Dart Yacht Club* | Read in full | Founded 1866 as the Dart Yacht Club, in rooms at the railway hotel; "Royal" from 1873 (V). It gives nothing on the clubhouse |
| The owner's photographs of October 2026 (not in the repository; `src/render/rdyc.ts` is drawn from them) | As the model's header records | The house: red brick west wing with its gable and bay to the river, the round turret, the rendered south wing, slate, the balcony (V for 2026; that the house is of 1881 and was not rebuilt is the Kingswear audit's reading) |

Not reached: the club's own history, any photograph of the terrace of the 1960s, the list entry (the clubhouse is
not listed).

## What the game drew before, and what it draws now

| Thing | 1967 | Before | Now |
| --- | --- | --- | --- |
| The clubhouse | The house of 1881 (A that it was as the photographs show it, less today's fittings) | As the photographs | Unchanged |
| A white frame marquee before the south wing | Today's (E: an aluminium-framed tent of this kind is of the 1980s and later) | Drawn | **Not drawn in 1967** |
| Parasols over the tables, and blue seats | Today's (E) | Drawn | **Not drawn**: four plain round tables with timber seats |
| The pontoon, its gangway, the racks of plastic dinghies and the safety boat | Today's: every floating pontoon of today is out of 1967's river (`KEEP_FLOATING_1967`) | Already gone; but the rail was left open where the gangway landed | **The rail is unbroken** |
| Members' dinghies | A club of 1967 kept its dinghies on the hard before the house and launched them down a slip (E: the kind and the date) | None | **Three clinker dinghies** where the marquee was: two on chocks with their spars along the thwarts, one turned over on trestles |
| The starting gun | Races were started from the club by gun (E: the general practice; nothing was read on this club's) | None | **A small brass signal cannon** on a stone block at the river rail before the gable |
| The ensign and burgee | In the game's 1967 every ensign is the occupation's invented one (the owner, earlier) | So | Unchanged |

All of the terrace is solid, so this is a bake (the cells of the terrace only).

## Its neighbours

| Thing | 1967 (source) | Game | Verdict |
| --- | --- | --- | --- |
| "The Cottage" (building 3531, the landmark `rdyc-north`) | A large house on the quay north of the club, lettered in 1904, standing about 1960 (V) | Drawn on its outline as a house in grey render under slate | **Right** as a house; its look is assumed |
| The slips | Four lettered in 1904 (V). **The owner, 23 December 2026 (O): there is no slipway north of the club; the slipway is on its south side** | The quay north of the club is one whole wall; where the sheet letters the southern slip there is a paved hard at the terrace's level | **Open** (O-83). The two northern ones were cut through the quay from the sheet by agent `waterside` and taken out by the lead before they were published; the southern one is still to build |
| Kittery Court | The list entry (docs/1967/kingswear-fifth.md) | Drawn as its ranges | **Right** |
| The boat house on the shore (its words are at about (95, −100); the building is at (115.5, −95.5)) | Lettered in 1904 with a slip (V); the building and the slip both on the sheet of about 1960 (V) | A house by rule | **Built** (agent `waterside`; below) |
| The Square's post office | "P.O." in 1904 at about (20, 38) (V) | Houses by rule (Kingswear has no shops by rule) | **Open**: which house in 1967 is not known |
| The telephone kiosk by the Square (list entry 1108508, a K6) | A K6 is of 1935 and later: standing in 1967 (E) | One of the street's six, at (13.8, 38.8), with a blank bar for its word | **Built** (agent `waterside`; below) |

## Left for the owner or another round

- What the terrace really held in 1967. A photograph of the club in the 1960s would settle it.

## The shore (agent `waterside`)

**Corrected, 23 December 2026.** The owner, on seeing pictures of this before it was published: "There is no slipway to the left of RDYC. The slipway is to the right." Left is north, as the club is seen from the river. So the two rows below for the club's north-west corner and for The Cottage record what the sheet of 1904 draws and nothing more: neither is in the game, and the quay there is one wall. What the sheet shows of 1904 may well be right for 1904. The club's slipway, at the south end of its hard, is the one to build (O-83).

Measured on the 25-inch sheet of about 1904 at its largest zoom (18), in the game's frame, by eye to about half a metre:

| Thing | On the sheet (V) | Drawn (`src/render/shoreSlips.ts`) |
| --- | --- | --- |
| "Slip" at the club's north-west corner | A band 1.8 to 2 m wide from the wall at (−19.8, 1.6) to the low water line at (−28, −0.5), 8.4 m, a little south of west; inside the wall it goes on as a double line 0.8 to 1 m apart along the club's north side for 9.5 m | **Not drawn: taken out (the owner, 23 December).** As it was cut: 1.8 m wide on that bearing, in line with the house (080 / 260 degrees); its head 9.8 m inside the wall at the quay's level, its foot 12.7 m outside. Its middle is 1.5 m north of the sheet's, to clear the club's wall as the model has it |
| "Slip" "between the two houses" | It is before The Cottage: a band 1.8 m wide due west from (−23, 20.1) to (−30.4, 20.1); inside the wall a strip 1.1 m wide from n 25.8 to 15.2, open in the middle | **Not drawn: taken out (the owner, 23 December).** As it was cut: 1.8 m wide due west at n 20; two flights of fourteen steps along the wall's back, 4.7 m each way, down to a landing at the slip's head (**A**: the sheet draws the strip, not what it is) |
| The boat house | A building at e 112.5 to 119, n −90 to −102.5; a slip 2.7 m wide, two solid lines, from its south gable to n −120.6, 17 m, bearing 183 to 185 degrees | The data's outline, 5.6 by 8.4 m, its number kept (3487); a slip 2.8 m wide bearing 183 degrees to n −123 |

The other two lettered slips are the Lower Ferry's (drawn already) and the one at the south end of the club's hard.
**The sheet's quay wall stands about 3.5 m further out before The Cottage than the game's** (e −22.5, not −18.9): the
game's comes from today's survey and was not moved, so the slips start that much further in.

Estimates (E): every height. The two at the club fall 1 in 4 from the quay (3.3 m above datum) to 1.6 m below it, about
low water springs, then 1 in 2 to the bed, which is drawn 3 m below datum off the club and was not so deep. Steps of
18 cm by 29 cm. The low rubble wall between the club's ground and The Cottage's, and a white rail on the club's side.

**The boat house** (all E but the outline and the slip): one storey, eaves 3.5 m over its floor at the quay's level;
rubble; a slate roof of 42 degrees with its gable to the water under tarred weatherboard; doors 3.2 by 2.9 m; a loft
hatch under a lifting beam; a small light each side; no chimney. The survey has a quay wall across its front, so the
slip goes down through a cut in it and the ground before the doors is a paved hard.

**The kiosk** was drawn already (from the entry's grid reference) as the K6 it is: red, domed, eight rows of three
panes. It has gained its word, TELEPHONE, on the four heads (all six kiosks), and the garrison's card in the glass to
the Square (D178). It is a **box** in the collision grid, not a post: it is 0.9 m square, and a post is for an upright
thinner than a half-metre cell. No crown is drawn, and no maker's name.
