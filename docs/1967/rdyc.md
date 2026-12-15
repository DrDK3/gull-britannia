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
| The slips | Four in 1904 (V); about 1960 unknown | The quay is one wall; a ramp is drawn at the south end of the club's wall | **Open**: the slips at the club's north-west corner and between the two houses are not drawn |
| Kittery Court | The list entry (docs/1967/kingswear-fifth.md) | Drawn as its ranges | **Right** |
| The boat house on the shore at about (95, −100) | Lettered in 1904 with a slip (V); about 1960 a building stands there (E) | A house by rule | **Open** (small) |
| The Square's post office | "P.O." in 1904 at about (20, 38) (V) | Houses by rule (Kingswear has no shops by rule) | **Open**: which house in 1967 is not known |
| The telephone kiosk by the Square (list entry 1108508, a K6) | A K6 is of 1935 and later: standing in 1967 (E) | Not looked for in this round | **Open** |

## Left for the owner or another round

- The slips: a ramp through the quay wall is a change to the ground there (the terrace's platform and the foreshore
  are made in the builder and in the tests' real town) and a bake.
- What the terrace really held in 1967. A photograph of the club in the 1960s would settle it.
