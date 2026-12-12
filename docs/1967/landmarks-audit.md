# The landmark old buildings, checked against what is written about them

Begun on 12 December 2026 for the owner's request of that day:

> All landmark old buildings in Dartmouth and Kingswear need to be more accurate - for example, and not limited to, Bayards Cove
> Fort, The Ship Inn and old buildings around the lower ferry.

**The method.** For each building: what its list entry and other sources say it is (read for what the building is; no text, plan
or picture is copied here or anywhere in the repository), what the game drew, what was wrong, what is drawn now, and what is
still a guess. The index of all 294 list entries in the two parishes, matched to the game's buildings, is
`docs/1967/listed-index.md`. A grid reference is a point somewhere in a building, 3 to 6 m out, so each match is checked against
the entry's own words (its street, its neighbours, its frontage).

**What counts as done.** A stranger who knows the building would know it: its plan, its height, its walling, its roof, what
opens through it and where. Not every stone.

## 1. Bayard's Cove Fort (done, 12 December)

| | |
| --- | --- |
| Sources | The list entry (Grade I, 1208168, "Bearscove Castle"); Wikipedia, *Bayard's Cove Fort*; the map's own paths |
| Drawn before | A round drum 13 m across and 9 m tall at the quay's end, with eleven round-headed ports painted on it all round and a door on its landward side. Judged from photographs of the river front alone |
| What it is | A platform cut out of the cliff at the south end of the town quay, enclosed by a thick curving wall of limestone rubble that stands out into the estuary; never roofed. About 17.7 by 21.3 m outside and 16 by 15.5 m inside; the river wall 1.8 m thick and 4.6 m high. Eleven gunports close to the water, splayed inside and rebated outside for shutters; one made into an entrance, one blocked. A plain doorway from the quay on the north under an uneven two-centred arch with a hood mould. A wall-walk whose parapet has mostly fallen, its lowest courses on small corbels; putlog holes; the remains of steps to the wall-walk; sockets in the cliff for the timbers of lean-to buildings that have gone |
| Drawn now | `src/render/bayards.ts`. A wall 1.8 m thick in twelve stretches from the cliff along the north side, round the river side and back to the cliff: 18.3 m from east to west and 19.3 m from north to south outside, its head 3.4 m above the yard with up to 1.2 m of parapet left on it and a stretch where none is left. The doorway from the quay (1.9 m wide, a pointed arch, a hood mould) and the way out to Castle Steps (a square-headed opening: the port that was made an entrance) are where the map's footpath goes through, 16.5 m apart; people walk through both. Nine open gunports with rebates outside and splays inside, which can be seen through from the yard to the river and back; the blocked port in the south wall. Corbels under the parapet, putlog holes in two rows, the weed the tide leaves at the wall's foot. The yard at the quay's level; the cliff at its back as bare rock with five sockets, a shelf of turf over it; seven steps left of the flight to the wall-walk |
| The quay's end | The quay's setts are carried on past the last house to the fort's wall and the foot of the steps (`bayards-cove-quay`, `src/render/ground67/areas.ts`: the ring stopped at n 24 and left a wedge of bare green before the doorway). Across the yard the map's footpath is drawn as the floor trodden a shade paler, not as the town's flags (`PATH_WORN`, `src/render/roads.ts`). The cliff is drawn as the rock itself, in thin beds dipping south with joints and seeps (as plain facets it read as cast concrete) |
| The ground | The town grid's five cells under the yard's landward end are cut down to the quay's level before the roads read the ground (`layFortYard`): the 4 m grid had the hillside running 5 m into the yard |
| In play | The gull's perch and the survey's station are on the wall's head where the parapet has gone, over the river (`M1.fortParapet`). The harbour's light stands on the wall-walk at the north-east corner, not in the yard |
| Estimated | The curve's exact line; which nine ports are where; the parapet's height stretch by stretch; the place of the steps and of the sockets; that the way out to Castle Steps is the port that was made an entrance; the doorway's size. That there was a light here in 1967 is the sailing simulator's, not checked |
| Checked by | `tests/gull/bayards.test.ts`: the size against the sources, the path through both ways, every face looked at from the side it is seen from, every port seen through, the wall-walk and the flat head |

## 2. Bayard's Cove, the row (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-row-before-after.jpg`.

**How.** Each house is one line in `src/render/fabric/listed.ts`, by its own number, with what its entry says: the walling
of its fronts and of its sides, its storeys counted from the street, its roof, and the one or two things that make it
itself. The town's builder (`src/render/dart.ts`) draws it by the rule it draws every house by, with those in place of the
rule's draw. Nothing is renumbered, no shop is made or unmade, and the dressing's and the people's plans read the data as
before. `tests/gull/listed.test.ts` holds every line to the house as built.

**A correction.** The first pass of this table matched several entries to the wrong outlines (a grid reference is a point
3 to 6 m out). Each was matched again from a plan of the outlines against the entry's own words (which way the front faces,
how many windows wide, what it adjoins): The Cobbles are two outlines of their own and Holset House a third.

From the fort northwards; every front faces the quay (about 070°).

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1297053 | No. 12 | 3266 | About 1839, built against the fort; its gable to the river; plastered below and slate-hung above; a canted bay through the first and second floors; plastered rubble sides | Pale paint all round, a rubble back | The front plastered at the ground floor and slate-hung above, a canted bay through two floors, bargeboards on the gable; three storeys counted to the eaves |
| 1197573 | No. 11 | 3265 | A three-window front; plastered ground floor with quoins, slate-hung first floor; the roof with the quay, a gabled dormer in its middle | Paint | Plaster and quoins below, slate above, the dormer |
| 1208147 | The Cobbles, Nos 9 and 10 | 3284, 3283 | A seventeenth-century pair behind plaster lined as ashlar, with quoins; first-floor canted bays; a double-gabled front with bargeboards | Two boxes with their roofs along the quay | Each with its gable to the quay, bargeboards and a finial, a first-floor bay, quoins |
| 1297052 | Holset House, No. 8 | 3280 | Seventeenth-century behind an early nineteenth-century plastered front; three storeys; a first-floor canted bay; the top window under a gable with bargeboards; rubble sides | Roof along the quay, rubble all round | Its gable to the quay with bargeboards, the bay, a plastered front and rubble sides, three storeys |
| 1208113 | Port View House, No. 7 | 3292 | Four storeys, two windows; roughcast over a timber-framed front; rubble sides; hipped | Bare rubble, gabled | Roughcast front, rubble sides, a hipped roof, four storeys |
| 1197572 | No. 6 | 3300 | Plaster lined as ashlar; twelve-pane sashes; a cast-iron balcony on the first floor; hipped. Once the Seamen's Mission | Paint, gabled | Lined plaster, small panes, the balcony (ironwork, drawing only), hipped |
| 1293310 | Morocco House, No. 5 | 3298 | About 1820 to 1830; plaster lined as ashlar; a full-width cast-iron balcony on the first floor; deep eaves, hipped | Paint, gabled | Lined plaster, the balcony, hipped. File 1's windowsill is on its ground floor: nothing solid is added there |
| 1197571, 1208079 | The Old Custom House, the Custom House | 3304, 3306 | Drawn as themselves in an earlier pass (`details.ts`) | - | - |
| 1297051 | Sabine House, No. 2 | 3308 | One window wide; plastered ground floor, slate-hung above; a plastered return; hipped | Slate above by the luck of its number, a lopsided gable | Slate above by its entry, the return plastered, hipped |
| 1208052 | No. 1 | 3336 | A small seventeenth-century house, plastered, under tile; its top window in a large tile-hung half dormer | Brick | Plastered, a tile roof, the tile-hung dormer |

Estimated: every colour; the bays' and dormers' sizes and places along each front; the bargeboards' colour; that the row's
heights are the data's (kept: they hold the storeys the entries count). The Cobbles' and Holset House's ridges are turned to
run back from the quay, as "gable to the front" requires; the data had them along it.

## 3. The lower ferry (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-ferry-before-after.jpg`.

**What was wrong.** The data has these houses' eaves three to five metres above the street, and they were drawn so: a row of
one-storey sheds under large roofs, where every entry counts three storeys. Each now has eaves and a ridge for the storeys its
entry counts, at about 2.6 m a storey from the street's level at its front (estimates: no measured height was found).

| Entry | House | Building | What the entry says it is | Drawn now |
| --- | --- | --- | --- | --- |
| 1197495 | The Dartmouth Arms | 3338 | A plastered public house of the mid or late nineteenth century; three storeys; a narrow front to the cove, a long side, a broad corner to Lower Street; the roof hipped to the street | Three storeys (eaves 11.4 m, top 14.0), cream paint, hipped; its name board as before |
| 1209713 | Agincourt House | 3341 | Drawn as itself (`agincourt-house`): timber-framed, three storeys and attics | Its heights raised to hold them (eaves 11.3, top 14.5) |
| 1209678 | 21 and 22 Lower Street | 3302 | A shop with a house over on the Ferry Slip's corner; three storeys; plaster lined as ashlar; twelve-pane sashes | Three storeys (eaves 11.2), lined plaster, small panes; the shop it already was |
| 1297073 | 23 and 24 Lower Street | 3301 | A shop with a house over; three storeys; roughcast | Three storeys, roughcast; the shop it already was |
| 1292522 | Island House, 25 and 25A | 3288 | Two houses, plastered, three storeys; the long entrance front to the south, the east end over the river | Three storeys (eaves 10.6), the ridge turned along its length, doors on the south front |
| 1197523 | The Running Tide, 1 Ferry Slip | 3286 | One room wide to the slip, plaster lined as ashlar; the long river side slate-hung above the ground floor with two first-floor canted bays | Three storeys, the river side slate-hung above with its two bays |
| 1208930 | 3 and 5 Ferry Slip | 3289, 3290 | A pair, each one room wide; three storeys; plaster lined as ashlar; twelve-pane sashes | Three storeys, lined plaster, small panes, one white and one cream |
| 1197583 | 1 and 2 Sunderland Terrace | 3287 | Sixteenth or seventeenth-century in origin; three storeys; a plastered front to the south, rubble behind | Three storeys, plaster to the south and west, rubble to the north |
| 1292222 | Hope Cottage, No. 3 | 3264 | Three storeys, a plastered front of three windows, rubble behind | The same |
| 1197584 | No. 4 and Tippers Quay | 3255 | A warehouse, probably eighteenth-century; two storeys and attics; plastered front, rubble behind; two gabled dormers front and back | Two storeys (eaves 7.9), the four dormers |

Estimated: every height in this table; every colour; that the Sunderland Terrace houses front south. Not drawn: the Running
Tide's jetty over the slip, the Dartmouth Arms's ground-floor bar front, Island House's hipped corner.

## 4. Kingswear: the Ship Inn (drawn as an estimate; the owner is asked which building it is)

Before and after: `docs/screenshots/dec12/listed-ship-inn-before-after.jpg`.

The Ship Inn (Higher Street, beside the church) has no list entry in the parish's list as fetched, and no source within
reach describes it or says which outline it is (Wikipedia's *Kingswear* names no inn; Frith's site refuses automated readers;
the 25-inch sheet of 1904 shows small buildings north-east of the church with no "Inn" or "P.H." in the piece read). The game
has its board on `k` 3499, an outline of 10.3 by 6 m south of Higher Street at the church's north-east corner (base 13.7,
eaves 18.5, top 22.2 m), next to 3497; the long terrace across the street (3494) is not taken as the inn, though from the
Square it hides it.

Drawn before: 3499 with its floor a metre above the pavement and no door on the street; 3497 in bare rubble. Drawn now
(`listed.ts`, both marked as estimates): both white-painted with dark joinery, 3499's two storeys counted from the street with
its door on it, the board on the blank band between its windows as before. The heights are the data's.

**Open, for the owner:** which building the Ship Inn is, and anything of how it looked in 1967 (a photograph would settle
it). Until then this is a village inn's plain front on the outline the board was already on.

## 5. Dartmouth's centre: the Quay, Fairfax Place, Higher Street (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-quay-before-after.jpg`, `listed-fairfax-before-after.jpg`,
`listed-higher-before-after.jpg`.

**What was wrong.** The same fault as round the lower ferry, in the middle of the town: the data has the Quay's west side,
Fairfax Place and Higher Street a storey or a storey and a half high (eaves 5.5 to 9 m over a street at 2.5 to 7.5 m), where
every entry counts three or four storeys. Nos 12 and 13 the Quay, two merchants' houses of 1639 beside the Royal Castle, were
a lean-to and a slate-hung shed. The three timber-framed shops of 1880 at the head of Fairfax Place were one-storey shops
under grey roofs. Tudor House's front on Higher Street was a wall a metre high.

**A correction to the index.** On the west side of Fairfax Place the entries' points fall about 8 m west of the fronts, on
the outlines behind, so `docs/1967/listed-index.md` has Nos 1 to 3 on the wrong buildings. Each house below was matched
again from a plan of the outlines against the entry's own words (which street, which corner, how wide, what it adjoins).
The index's number is not to be trusted where an entry's point is near an outline's edge.

**How.** As sections 2 and 3: one line a house in `src/render/fabric/listed.ts`. New for this batch: a front named by the
way it faces is a shop's front too, with the door on it (the Quay's west side is not a street wall by the road's line);
a line may give a shop its trade (`shop`: the bank) and show its framing above the shop (`timber`: a shop by rule only);
a listed house is never cut into houses by the terrace rule; jetties, cornices and porches join the kit. Heights are
estimates from the entries' storeys at about 2.8 m a storey; no measured height was found.

### The Quay's west side, from Duke Street south

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1292142, 1197514 | No. 13, with 1 Duke Street | 2943 | A merchant's house of about 1639, end on to the Quay with its side to Duke Street: plastered timber framing between stone party walls, each upper floor jettied, a plain tall gable | Eaves 6.0 m: one storey, slate-hung, its roof along the Quay | Three storeys and an attic (eaves 11.2, top 14.8), its gable to the Quay with bargeboards, jetties at both upper floors, cream; the shop it already was, now with its front and door on the Quay |
| 1197587, 1197515 | No. 12, with 3 Duke Street | 2944 | The pair to No. 13, of 1639: three storeys and attics, jettied, two canted bays on the first floor, a plain tall gable to the Quay; 3 Duke Street is the same outline's gabled front on Duke Street | Eaves 5.5 m: a lean-to | Three storeys (eaves 11.1), a gable over each front, the two bays on the Quay and one on Duke Street, jetties, white |
| 1297057 | No. 10 | 2942 | A narrow shop and house of the 1870s, end on to the Quay: painted brick, three storeys and attics, a canted bay through the first and second floors, hipped to the front with a gabled dormer | Eaves 5.9 m | Three storeys (eaves 11.4), the bay through two floors, the dormer, buff |
| 1218051 | No. 9 | 2974 | Painted brick of the 1870s, four storeys to a parapet, a stuccoed canted bay through the first and second floors | Three low storeys | Four storeys (eaves 12.7: see File 3, below), the bay, a cornice |
| 1197586 | No. 8 | 2977 | Painted brick of about 1900, four storeys to a parapet, a broad bay window across the first floor | Three low storeys | Four storeys (eaves 12.7), the broad bay, a cornice |
| 1292174 | No. 5 | 2981 | Red brick with painted dressings, probably late eighteenth-century: three storeys and attics, a band at the second floor, hipped to the Quay with a gabled dormer | Pale paint | Red brick with bands, three storeys (eaves 11.4), the dormer |

The Royal Castle Hotel (No. 11) between them is a landmark of its own (`docs/1967/landmarks2.md`). Nos 6 and 7 (2980, 2978)
are not listed and are drawn by rule.

### The Quay's south side, and Fairfax Place's east side behind it

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1297056 | No. 4 the Quay | 3057 | A merchant's house of 1664 on the corner of Fairfax Place: timber-framed on its two shown sides, jettied, oriels on the gabled front to Fairfax Place, three gabled dormers on the long side to the Quay; three storeys and attics | One storey of shops under a large grey roof | Three storeys (eaves 11.4, top 14.8) with its framing shown over the shops, jetties, the oriel on the gabled front, the three dormers |
| 1292198 | No. 2 the Quay, the bank | 3084 | A bank of 1911: red brick with Portland stone dressings over a rusticated ground floor, three tall storeys and attics, four dormers in a steep roof hipped at each end | One storey of shops by rule | Red brick with quoins and bands, three storeys (eaves 12.2, ridge 15.0), four dormers, a cornice; its front says BANK; a lead flat on its ridge (the game's own: see File 3, below) |
| 1208895 | 29 Fairfax Place, the Stamp Office | 3059 | A merchant's house refronted in 1901 in an Elizabethan manner: framed panels and an oriel on the first floor, slate-hanging above, three storeys and an attic | Paint | Framing shown over the shop, the oriel, jetties, a dormer |
| 1297106 | 28 Fairfax Place | 3060 | A merchant's house of about 1660, end on to the street: a narrow stuccoed front lined as ashlar, one sash to a floor, three storeys and an attic dormer in a hipped roof | Low | Three storeys (eaves 11.7), lined stucco, small panes, the dormer |
| 1208881 | 16 and 17 Fairfax Place | 3048, 3056 | A pair of the mid or late eighteenth century: painted brick fronts of three storeys with a band at the second floor | Low | Three storeys (eaves 11.7), buff, bands, small panes |

### Fairfax Place's west side, from Church Close south

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1297104 | No. 1 | 2995, and 2997 behind | One of three shops built in 1880 in an elaborate timber-framed manner: every floor jettied, three storeys and an attic, the middle of the front carried up into a gable; turns the corner into Church Close; the back part grey limestone with brick dressings | One storey of shops under a hipped grey roof | Three storeys (eaves 11.8, top 14.4), framing over the shop on both streets, jetties, a framed gable over the middle of the front; the back part in rubble |
| 1197520 | No. 2 | 2996 | The middle one of the three, built as a chemist: jettied, gabled, an oriel on the first floor, between stone party walls | The same | The same, with the oriel |
| 1197521 | No. 3 | 2987 | The third, turning the corner into Smith Street: jettied and framed like the others, its middle bay gabled | The same | The same, framed to Smith Street too |
| 1208829 | Fairfax House, Nos 5 and 6 | 2985 | A large stuccoed corner building of the mid nineteenth century in a modest Italianate manner: three storeys and attics, fronts to Fairfax Place and Smith Street | Low | Three storeys (eaves 12.0), stucco with quoins and bands, hipped |
| 1297105 | No. 7 | 2986 | Stucco of the mid nineteenth century: three storeys, four windows wide, a moulded eaves cornice, hipped at each end | Low | Three storeys (eaves 11.6), the cornice |
| 1208855 | No. 9 | 2984 | A seventeenth-century merchant's house end on to the street: a plastered, jettied front one window wide, three storeys, hipped to the front | Low | Three storeys, jetties, cream |
| 1208871 | No. 10, with 2 Hornhill | 2982 | A merchant's house raised to four storeys: plastered, the second floor jettied, hipped to the street, a painted rubble side to Hornhill | Low | Four storeys (eaves 14.0), white, its side to Hornhill a front too |
| 1197522 | Nos 11 and 12 | 2983 | Two shops of about 1864 made one: plastered, three storeys, two sixteen-pane sashes to a floor, a timber eaves cornice, hipped | Low | Three storeys (eaves 11.5), small panes, the cornice |

### Higher Street, Smith Street, Church Close, Lower Street

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1209616 | Tudor House, 5 Higher Street | 2963 (`tudor-house`) | About 1635: a one-bay timber front, jettied, with oriels and a slate-hung attic under a gable | Its eaves (7.6 m) half a metre over Higher Street's pavement: a wall a metre high under a gable | Three storeys and the attic gable on Higher Street (eaves 15.4, top 18.2), its floors counted from the street |
| 1292572 | The Shambles, 1 Higher Street | 2949 (`the-shambles`) | Early or mid seventeenth-century: a jettied shopfront between corbelled side walls, close studding on the second floor | Eaves 2.3 m over the pavement | Three storeys on Higher Street (eaves 15.0, top 17.4) |
| 1197530 | 7 and 9 Higher Street | 2961, 2950 | Two houses over shops, probably late eighteenth-century: roughcast, three storeys and attics, hipped to the street | One storey | Three storeys (eaves 15.8), roughcast, hipped |
| 1197531 | 15 Higher Street | 2953 | Probably early nineteenth-century, next above the Cherub: a plastered front over roughcast rubble, three storeys, a timber eaves cornice | Low | Three storeys (eaves 16.0), the cornice |
| 1197510 | 6 Smith Street | 2926 | A small seventeenth-century house end on to the street: a roughcast front one window wide, three storeys, hipped to the front under pantiles | Low, slate | Three storeys (eaves 15.2), roughcast, a tile roof |
| 1197544 | Rose Cottage, 5 Church Close | 2927 | A small house of the early or mid seventeenth century facing the church: a smooth rendered front, three storeys, a canted bay through the first and second floors | Low | Three storeys, the bay |
| 1293190 | 7 Church Close | 2947 | The house next to it, of the same age: jettied at every floor, its framing shown, canted bays, a full-width gable to the street over a jettied attic | Low, paint | Three storeys (eaves 14.8, top 17.3), framing over the shop, jetties, the bay, its gable to the street |
| 1209670, 1297093 | 1 Lower Street, with 1 Mansion House Street | 3033 | The front and back blocks of a seventeenth-century merchant's house: plastered and lined as ashlar, three storeys and attics, hipped to Lower Street | Low | Three storeys (eaves 11.6), lined stucco, hipped |

Estimated in this section: every height and every colour; the places of bays, dormers and gables along each front; that
No. 4 the Quay showed its framing in 1967 (it was repaired in 1979 to 1983, and how much showed before is not known); that
Tudor House and the Shambles go back at one height to their backs down the hill. Not drawn: Nos 8 and 9 the Quay's ground
floors as shops (their fronts are not on a street by the road's line, and they were not shops by rule: they stay houses);
carved brackets, pargeting and the oriels' glazing patterns; the Seven Stars and the Cherub are drawn as themselves
(`docs/1967/oldtown.md`).

## 6. Kingswear's other old buildings (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-kingswear-before-after.jpg`.

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1108542 | Sarah Roope's Almshouses | 3504 | Five almshouses and a schoolroom of 1840 on the island between the two roads above the church: slate rubble, three storeys to the lower road, slate-hung at its south end, a hipped roof | Cut into four painted houses stepping down the hill, in white and pale green | One building in slate rubble, three storeys from the lower road (eaves 24.6, top 26.2), slate-hung ends, hipped |
| 1146576 | Church Park Cottages | 3820 | Six coastguard cottages of 1866 above Waterhead Creek: stone rubble with dressed quoins, slate-hung ends, a steep slate roof with a gable over each first-floor window, four gabled porches | A plain rubble block standing 2.4 m above the bank at its front | Let down to a few steps above the bank (eaves 19.0, top 22.2); six gables over the first-floor windows, four porches, quoins |
| 1308826 | Kittery Court | 3510 | A stuccoed house on the edge of the river, three storeys, with an older and lower wing to the north | Its ranges already drawn (`KINGSWEAR_HOUSES`), in paint | The same ranges in cream stucco |

Not drawn: the church's lychgate and the Priory's gateway (two small listed structures with no outline in the data);
Ashleigh Flat (one house inside a terrace the rule cuts). The Royal Dart Hotel and the station are drawn as themselves
(`docs/1967/kingswear.md` and its four sequels).

### What the Quay's true heights did to File 3

File 3 was laid out over the town as the data had it, and two of its sight lines ran over houses that were drawn too low.

- **The sergeant's glass.** Sgt Sorokin reads the Boat Float from St Saviour's tower over the roofs of Nos 8 and 9 the
  Quay, sixty metres from him. At four full storeys (eaves 13.9 and 14.0, a stack on each ridge) they hid the middle of
  the float from him by a metre and a half and the feeding gulls beside the Dorothy May altogether: the glass passed
  over nothing, and the file's "in company" play was gone. They are drawn at four storeys of 2.5 m (eaves 12.7, ridge
  13.6, no stack), which gives his line to the float's middle the half metre it had before. A real four-storey house of
  the 1870s is nearer twelve metres to its parapet than ten: this is the game's compromise, and the estimate to change
  first if the tower's own height is ever looked at.
- **The nest.** The nest was on a flat roof above the South Embankment, and the file's first sight was the Boat Float
  from it, over a bank that the data drew as one storey of shops (ridge 9.4). Over the bank at its true three storeys
  and attics (ridge 15.0) that roof cannot see the float from any height under twelve metres, so the bank keeps its
  height and **the nest is on the bank's roof**: on a boxed lead flat 3.4 m by 1.7 m on its ridge (`BANK_FLAT`,
  `src/render/fabric/listed.ts`; `M3.nest`), twenty-five metres from the float's south wall and ten degrees from the
  nearest place the glass stops. A flat on the roof of a bank of 1911 is common enough; that this bank had one is the
  game's own. The bank's one stack stands at the east end of its ridge (`stackFar`) so that the tower is in plain view
  from the nest. The squabbling gulls keep the old roof (`M3.squabble`). The file's first sight from there:
  `docs/screenshots/dec12/file3-first-sight.jpg`.

## 7. Found on the way: every gable and dormer in the town

The kit's gable (`buildExtra`, `src/render/landmarks.ts`: used for every dormer and for the gables of York House, the
South Embankment's yellow and pink houses, the Yacht Club and Tudor House) drew its roof as one closed block that reached
0.4 m out over the gable's face, and the block's end hid the face: a white gable was a triangle of slate inside its
bargeboards, and York House's framed gables had no framing. The roof's end now stops behind the face and the verge is
carried over it as two slabs. And a listed front under its own gable (Holset House, No. 13 the Quay) had the wall
shader's eaves board across the gable's foot as a dark band: such a front now has none (`FLAG.noBoard`).

## 8. Foss Street, Market Street, Charles Street (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-foss-before-after.jpg`, `listed-market-before-after.jpg`,
`listed-charles-before-after.jpg`.

**What was wrong.** Foss Street was a street of one-storey shops under tall roofs: the data has nearly every house there
6.9 m from its base to its top, which is a default and not a measurement, with eaves three to four and a half metres over
the pavement. Every entry in the street counts three storeys. Market Street's inns and town houses were the same, and
Charles Street's pairs of small houses of the 1830s (two storeys and attics) were bungalows.

**The list's map points are offset, and the index with them.** Set against the outlines here, the entries' points lie
about four metres west and two metres north of the houses they belong to (measured on the 54 houses of sections 2 to 6,
which were matched by plan: with the points moved 4 m east and 2 m south, 43 fall inside their own outline; as given,
30). A house in a terrace is five metres wide, so along a street that runs north and south `docs/1967/listed-index.md`
is one house out about half the time. In Foss Street it had the Little Clock House one house north of the corner it
stands on, No. 11 away from the corner of Union Street its entry describes, and Nos 22 and 24 (a pair, three windows
wide between them) both in one outline 5.6 m wide. Each house below was matched by its place in the row, by the corners
and widths its entry gives, and by the moved point: all three agree. Four houses are two outlines in the data (Nos 15, 17 and 19 Foss Street, and No. 4 Market Street), and each outline has a line.

**Heights.** One house in the street has a measured height in the data: No. 19, 7.3 m from the pavement to its eaves and
10.4 m to its ridge, on three storeys. The others are given about that (7.0 to 7.9 m to the eaves by what each entry says:
an attic, a roof "between taller buildings"), not the 2.8 m a storey of the earlier sections. Charles Street's houses are
given 5.0 to 5.2 m to the eaves on two storeys.

### Foss Street's west side, from Victoria Road north

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1218164 | The Little Clock House, with 2 Victoria Road | 2802 | The corner shop of about 1825: plastered timber framing lined as ashlar, three storeys, the first floor jettied over the shop on both streets, hipped | A one-storey roughcast shop (eaves 3.9 m over the street) | Three storeys (eaves 10.2), lined stucco, the jetty on both streets, hipped |
| 1208977 | 1 Foss Street | 2752 | Late eighteenth-century: a plastered front lined as ashlar, three storeys, plain eaves, the roof along the street | One storey (eaves 3 m over the street) | Three storeys (eaves 10.2) |
| 1297108 | 3 Foss Street | 2750 | Eighteenth-century: three storeys and an attic, a timber cornice with a modillion frieze, a gabled dormer | One storey | Three storeys (eaves 10.4), the cornice, the dormer |
| 1025282 | 5 Foss Street | 2751 | Late eighteenth-century: a plastered front, three storeys, its roof between taller neighbours | A storey and a half | Three low storeys (eaves 9.7) |
| 1297109 | 11 Foss Street | 2723 | The corner of Union Street, of the 1820s: plastered fronts to both streets, the shop carried round the corner, a moulded timber cornice, hipped | A one-storey shop with a gable 8.5 m high at one end | Three storeys (eaves 10.1), a front to each street, the cornice, hipped |
| 1209003 | 13 Foss Street | 2726 | About 1800, one window wide: a plastered front over a shop, three storeys, a modillion cornice | A storey and a half, slate-hung sides | Three storeys (eaves 10.3), the cornice |
| 1197527 | 15 Foss Street | 2728, 2734 | Early nineteenth-century: a plastered front of sixteen-pane sashes, three storeys and an attic, the gable end and the back slate-hung | Two shops a storey and a half high | Three storeys (eaves 10.6), small panes, slate-hung behind |
| 1209015 | 17 Foss Street | 2700, 2699 | About 1800: a timber-framed front hung with slate over the shop, twelve-pane sashes, slate-hung behind; its roof between taller buildings | A storey and a half, painted | Three low storeys (eaves 9.7), slate-hung over a plastered shop floor |
| 1197528 | 19 Foss Street | 2697, 2668 | The corner on Broadstone, about 1800: plastered timber framing lined as ashlar, three storeys with a band at each floor, a front to each street, hipped towards Broadstone | Its true height (the data has it), roughcast | The same height, lined stucco with bands, a front to each street, hipped |

### Foss Street's east side

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1355046 | 6 Foss Street | 2827 | Probably eighteenth-century, the back rebuilt after the bombing: a plastered timber-framed front over a wide shop, three storeys, plain eaves | A storey and a half, gabled to the street | Three storeys (eaves 10.1), the roof along the street |
| 1197526 | 8 Foss Street | 2800 | Of the 1830s: three storeys and an attic, a bowed oriel on the first floor over the fascia, a modillion cornice, a gabled dormer | A storey and a half | Three storeys (eaves 10.4), the oriel (drawn canted), the cornice, the dormer |
| 1208994 | 10 Foss Street | 2799 | Dated 1839, once a hotel, on the corner of Flavel Street: plastered fronts, three storeys, a shop and a carriage way | A storey and a half | Three storeys (eaves 10.1), lined stucco, hipped |
| 1209498 | 20 Foss Street | 2722 | A seventeenth-century house behind a late nineteenth-century front: plastered, three storeys, a canted oriel over the shop, hipped | One storey, roughcast | Three storeys (eaves 10.4), the oriel, hipped |
| 1297070, 1209507 | 22 and 24 Foss Street | 2725, 2727 | A pair of the mid nineteenth century, a game dealer's and a baker's by their fronts: plastered timber framing between rubble side walls, three storeys, one roof hipped at each end | A storey and a half; No. 22 brick | Three storeys (eaves 10.3), lined stucco; one roof with a gable at each end (a hip over two outlines cannot be drawn) |

### Market Street's east side, Charles Street, Browns Hill

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1197498 | The Market House Inn, 1 Market Street | 2719 | Mid nineteenth-century: stucco on rubble, a square three-storey block, a timber box cornice and a parapet before low hipped roofs | Two storeys under a tall gabled roof | Three storeys (eaves 9.6), a low hipped roof, the cornice; its board (MARKET INN) between the upper windows |
| 1297095 | 3 Market Street | 2698 | A shop and house: a plastered front, three storeys and attics, deep eaves, a gabled dormer | One storey | Three storeys (eaves 10.1), the dormer |
| 1197499 | 4 Market Street | 2695, 2701 | A small elegant block on the corner of Union Street: stucco lined as ashlar, bowed between pilaster strips, three storeys, tall first-floor sashes, very deep eaves, hipped | Two cottages a storey and a half high | Three storeys (eaves 10.3), lined stucco, hipped (the bow, the pilasters and the little balconies are not drawn) |
| 1197500 | The Royal Union Inn, 5 Market Street | 2694 | About 1830: a ground floor fronted in pale and dark green glazed tile late in the nineteenth century, slate-hung above, hipped | One storey, gabled | Three storeys (eaves 10.1), pale green below and slate-hung above, hipped; its board between the upper windows |
| 1292484 | 6 Market Street | 2671 | A town house: a plastered ground floor and slate-hanging above, three storeys and an attic, French windows on a cast-iron balcony, deep eaves, a gabled dormer | A storey and a half, stucco | Three storeys (eaves 10.4), slate-hung above, the balcony, the dormer |
| 1297096 | 7 Market Street | 2672 | Its pair: roughcast over a plastered ground floor, the same balcony | A storey and a half | Three storeys (eaves 10.4), roughcast, the balcony |
| 1293211 | 1 and 2 Charles Street | 2589 | A pair of small houses of the 1830s: plastered rubble lined as ashlar, two storeys and an attic, two gabled dormers | One storey (eaves under 3 m over the street) | Two storeys (eaves 6.5), the two dormers |
| 1197543 | 3 and 4 Charles Street | 2585 | The next pair: lined plaster, two storeys and attics, pilasters with moulded strings, a gabled dormer to No. 3 | One storey | Two storeys (eaves 6.7), the dormer |
| 1208304 | 5 Charles Street | 2567 | One window wide: plastered rubble that has lost its stucco detail, two storeys and attics, a gabled dormer | A storey and a half, slate-hung | Two storeys (eaves 6.9), plastered, the dormer |
| 1297076 | 6 Charles Street | 2563 | Two small houses made one: plastered rubble, two storeys, a plain two-window front | One storey | Two storeys (eaves 6.9) |
| 1197537 | Grants Cottage, 6 Browns Hill | 2665 | Early eighteenth-century, done up in 1886: rubble with a stucco front lined as ashlar, three storeys, three windows, deep eaves, gabled | Two storeys, rubble | Three storeys (eaves 10.7), a stucco front to the hill |

Estimated in this section: every colour; every height but No. 19's; the places of oriels and dormers along each front;
that No. 6 Foss Street is the whole of outline 2827. Not drawn: shopfronts on Nos 3, 5 and 22 Foss Street and on No. 4
Market Street's front (the data has no name for those outlines, so the rule makes them houses, and a line makes no
shop); Nos 7 and 9 Foss Street and the houses between the listed ones (no entry: they stay as the data has them, a
storey and a half); the bow of No. 4 Market Street and of No. 8's oriel; carved brackets, tiled stallboards, lamps;
the brewery's panel on the Royal Union Inn (no trade names). Broadstone House (1197535) and the Sail Loft (1197529) are
one flat outline in the data (2747) and are not drawn apart: the index has Broadstone House on 2735, the next house up
the street, which is wrong.

## 9. Still to do

Duke Street beyond the Butterwalk, Anzac Street, the rest of Smith Street (Nos 7, 9, 11, 14 and 16), 12 Higher Street
and Cherub Cottage, 1 Hornhill, Above Town, Victoria Road, Clarence Street and Clarence Hill, Newport Street and the
north of the town: 120 or so entries on buildings drawn by rule. Each needs matching by plan before a line is written:
move the entry's point 4 m east and 2 m south first, then check the row and the entry's words.
